/*
 * Ayaka Motion Rest Api | ayakasync.biz.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * MLBB Stalk (Mobile Legends: Bang Bang) — profil, rank, statistik, hero, match terakhir
 * Scraper: zeprhx — github.com/ZeroXinvictus/scrape (game/mlbb.js), fork gist renxdev / ayashiiiyo
 * RestApis: ayakasync.biz.id
 * Note: lewat protokol game resmi Moonton (login.ml.youngjoygame.com:30021), login tamu tanpa akun.
 *       Butuh Node.js 22.15+ (zlib.zstdCompressSync). Diproses langsung di server Ayaka.
 */
import { CREATOR, CHANNEL, q, Handler } from '../_ayaka';
import { Response } from '../_types';
// @ts-ignore modul CommonJS
import mlbb from './_mlbb.cjs';

const SOURCE = 'https://m.mobilelegends.com';
const SCRAPER = 'zeprhx';
const TIME_LIMIT = 52000;   // batas total (Vercel maxDuration 60 detik)
const AUTH_BUDGET = 34000;  // waktu maksimal untuk mencoba login tamu
const NET_TIMEOUT = 8000;   // timeout per request ke server game
const CACHE_TTL = 5 * 60e3; // hasil disimpan 5 menit supaya tidak login tamu berulang untuk ID yang sama
const cache = new Map<string, { t: number; v: any }>();

const fail = (res: Response, code: number, message: string) =>
    res.status(code).json({ status: false, creator: CREATOR, channel: CHANNEL, source: SOURCE, message });

const heroName = (id: number) => mlbb.HERO_NAMES[id] || (id ? `Hero ${id}` : null);
const modeName = (id: number | string) => mlbb.PVP_MODE_LABELS[Number(id)] || `Mode #${id}`;
const pct = (w: number, m: number) => (m > 0 ? Number(((w / m) * 100).toFixed(2)) : 0);
const iso = (s: number) => (Number(s) > 0 ? new Date(Number(s) * 1000).toISOString() : null);

function parseIds(req: any) {
    const id = q(req, 'id', 'userid', 'user_id', 'roleid', 'role_id', 'q', 'text');
    const zone = q(req, 'zone', 'zoneid', 'zone_id', 'server', 'server_id');
    if (!id) throw Object.assign(new Error("Parameter 'id' wajib diisi. Contoh: id=1114917746&zone=13486 atau id=1114917746 (13486)"), { status: 400 });
    try {
        return mlbb.parseTarget(id, zone || undefined);
    } catch {
        throw Object.assign(new Error("ID / zone MLBB tidak valid. Contoh: id=1114917746&zone=13486 atau id=1114917746 (13486)"), { status: 400 });
    }
}

async function once(roleId: number, zoneId: number, authDeadline: number) {
    const session = await mlbb.guestLogin({ timeout: NET_TIMEOUT, authAttempts: 10, authRetryDelay: 2000, deadline: authDeadline });
    try {
        let profile: any = null;
        try {
            profile = await session.profile(roleId, zoneId);
        } catch (e: any) {
            throw Object.assign(e instanceof Error ? e : new Error(String(e)), { profileFailed: true });
        }
        if (!profile || !profile.name) throw Object.assign(new Error('profil kosong'), { profileFailed: true });
        let stats: any = null;
        try { stats = await session.stats(roleId, zoneId); } catch { stats = null; }
        return { profile, stats };
    } finally {
        session.close();
    }
}

// Server Moonton kadang tidak merespon / memutus sesi tamu -> ulang dengan sesi baru selama waktu masih cukup.
// Akun dianggap tidak ada bila profil gagal diambil di 2 sesi yang berhasil login.
async function lookup(roleId: number, zoneId: number) {
    const start = Date.now();
    let last: any = null;
    let profileFails = 0;
    for (let attempt = 1; attempt <= 5; attempt += 1) {
        const left = start + TIME_LIMIT - Date.now();
        if (attempt > 1 && left < 15000) break;
        try {
            return await once(roleId, zoneId, Math.min(start + AUTH_BUDGET, Date.now() + left - 12000));
        } catch (e: any) {
            if (/Node 22/.test(e?.message || '')) throw e;
            last = e;
            if (e?.profileFailed && ++profileFails >= 2) break;
        }
    }
    if (profileFails >= 2) {
        throw Object.assign(new Error(`Akun MLBB ${roleId} (${zoneId}) tidak ditemukan. Cek lagi ID dan zone-nya`), { status: 404 });
    }
    throw last || new Error('server game tidak merespon');
}

function mapProfile(p: any) {
    return {
        role_id: p.roleId,
        zone_id: p.zoneId,
        name: p.name,
        level: p.level,
        rank: p.rank?.fullName || null,
        rank_level: p.rankLevel,
        country: p.countryCode ? String(p.countryCode).toUpperCase() : null,
        location: (p.location || []).filter(Boolean).join(', ') || null,
        signature: p.signature || '',
        followers: p.followers,
        following: p.following,
        likes: p.likes,
        hero_count: p.heroCount,
        skin_count: p.skinCount,
        total_matches: p.totalMatches,
        achievement_score: p.achievementScore,
        collection: p.collection
            ? { level: p.collection.level, points: p.collection.points, next_level_points: p.collection.nextLevelPoints, qualities: p.collection.qualities }
            : null,
        certified: p.certified
    };
}

function mapStats(s: any) {
    if (!s) return null;
    const heroes = (s.heroes || [])
        .filter((h: any) => h.matches > 0)
        .sort((a: any, b: any) => b.matches - a.matches)
        .slice(0, 10)
        .map((h: any) => ({ hero_id: h.heroId, hero: heroName(h.heroId), matches: h.matches, wins: h.wins, win_rate: pct(h.wins, h.matches) }));
    const modes = Object.entries(s.byType || {})
        .map(([id, m]: [string, any]) => ({ mode_id: Number(id), mode: modeName(id), matches: m.matches, wins: m.wins, win_rate: pct(m.wins, m.matches), mvp: m.mvp, avg_kda: m.avg?.kda ?? null }))
        .filter((m: any) => m.matches > 0)
        .sort((a: any, b: any) => b.matches - a.matches);
    const matches = (s.matches || []).map((m: any) => {
        const d = m.detail || {};
        return {
            battle_id: m.battleId,
            mode: modeName(m.pvpType),
            result: d.camp && m.winCamp ? (d.camp === m.winCamp ? 'Menang' : 'Kalah') : null,
            hero: heroName(d.heroId),
            kda: `${d.kills ?? 0}/${d.deaths ?? 0}/${d.assists ?? 0}`,
            gold: d.money ?? null,
            hero_damage: d.heroDamage ?? null,
            tower_damage: d.towerDamage ?? null,
            duration_sec: m.duration,
            played_at: iso(m.time)
        };
    });
    return {
        total_matches: s.totalMatches,
        wins: s.wins,
        losses: s.losses,
        win_rate: s.winRate,
        season_highest_rank: mlbb.rankOf(s.seasonMaxRankId)?.fullName || null,
        mvp: s.mvp,
        lose_mvp: s.loseMvp,
        kills: { double: s.kills?.double, triple: s.kills?.triple, quadra: s.kills?.quadra, penta: s.kills?.penta, savage: s.kills?.overFive },
        avg: { kda: s.avg?.kda, participation: s.avg?.join, gold: s.avg?.money, damage: s.avg?.damage, damage_taken: s.avg?.taken, tower_damage: s.avg?.tower },
        modes,
        top_heroes: heroes,
        recent_matches: matches
    };
}

// GET /api/v1/stalker/mlbb?id=<role id>&zone=<zone id>   (atau id=1114917746 (13486))
const handler: Handler = async (req, res) => {
    let ids: { roleId: number; zoneId: number };
    try { ids = parseIds(req); } catch (e: any) { return fail(res, 400, e.message); }

    const key = `${ids.roleId}:${ids.zoneId}`;
    const hit = cache.get(key);
    let d: any = hit && Date.now() - hit.t < CACHE_TTL ? hit.v : null;
    if (!d) try {
        d = await Promise.race([
            lookup(ids.roleId, ids.zoneId),
            new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error('Server Moonton terlalu lama merespon, coba lagi beberapa saat'), { status: 504 })), TIME_LIMIT + 3000))
        ]);
    } catch (e: any) {
        const code = Number(e?.status) || 502;
        if (code === 404 || code === 400) return fail(res, code, e.message);
        if (/Node 22/.test(e?.message || '')) return fail(res, 500, 'Server belum memakai Node.js 22.15+ (dibutuhkan untuk protokol game MLBB)');
        return fail(res, code === 504 ? 504 : 502, 'Gagal mengambil data MLBB: ' + (e?.message || e) + '. Coba lagi beberapa saat');
    }
    if (d.stats && !(hit && hit.v === d)) {
        cache.set(key, { t: Date.now(), v: d });
        if (cache.size > 500) cache.delete(cache.keys().next().value as string);
    }

    const result = {
        ...mapProfile(d.profile),
        stats: mapStats(d.stats),
        note: d.stats ? null : 'Statistik sedang tidak bisa diambil, coba lagi beberapa saat.',
        scraper: SCRAPER,
        timestamp: new Date().toISOString()
    };
    return res.status(200).json({ status: true, creator: CREATOR, channel: CHANNEL, message: 'Sukses', source: SOURCE, result });
};

export const mlbbStalkRoutes: Record<string, Handler> = { mlbb: handler };
