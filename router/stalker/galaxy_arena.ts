/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Galaxy Arena (PlayFab title F69AF) — stalk pemain, cari nama, leaderboard, katalog, dll.
 * Server Ayaka login sebagai akun tamu (LoginWithAndroidDeviceID) memakai SATU device id tetap
 * (env GALAXY_ARENA_DEVICE_ID, default 'ayakasync-galaxyarena-server') agar tidak membuat akun tamu baru tiap request.
 * Session ticket di-cache & otomatis login ulang bila kedaluwarsa.
 */
import { ok, fail, q, wrap, bad, Handler } from '../_ayaka';

const TITLE_ID = 'F69AF';
const BASE = `https://${TITLE_ID}.playfabapi.com`;
const STATISTICS = ['ArenaScore', 'Level', 'Victories'];
const UA = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36';
const DEVICE_ID = () => process.env.GALAXY_ARENA_DEVICE_ID || 'ayakasync-galaxyarena-server';

let session: { ticket: string; at: number } | null = null;

class PfError extends Error { pf: string; status: number; constructor(pf: string, status: number, msg: string) { super(msg); this.pf = pf; this.status = status; } }

async function call(path: string, body: any, ticket?: string) {
    const headers: Record<string, string> = { 'content-type': 'application/json', 'user-agent': UA };
    if (ticket) headers['x-authorization'] = ticket;
    const r = await fetch(BASE + path, { method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) });
    const d: any = await r.json().catch(() => ({}));
    if (!r.ok || d.code !== 200) throw new PfError(d.error || 'PlayFabError', r.status, d.errorMessage || d.error || `PlayFab HTTP ${r.status}`);
    return d.data || {};
}

// Login yang sedang berjalan dibagi ke semua request paralel, supaya tidak ada beberapa
// LoginWithAndroidDeviceID bersamaan untuk device id yang sama (PlayFab membalas "conflict").
let pending: Promise<string> | null = null;

async function ticket(force = false) {
    // ticket PlayFab berlaku 24 jam; perbarui tiap 12 jam
    if (!force && session && Date.now() - session.at < 12 * 3600e3) return session.ticket;
    if (pending) return pending;
    pending = (async () => {
        try {
            const d = await call('/Client/LoginWithAndroidDeviceID', { TitleId: TITLE_ID, AndroidDeviceId: DEVICE_ID(), CreateAccount: true });
            session = { ticket: d.SessionTicket, at: Date.now() };
            return session.ticket;
        } finally { pending = null; }
    })();
    return pending;
}

async function authed(path: string, body: any) {
    try { return await call(path, body, await ticket()); }
    catch (e: any) {
        if (e instanceof PfError && (e.status === 401 || /NotAuthenticated|SessionTicket/i.test(e.pf))) return call(path, body, await ticket(true));
        throw e;
    }
}

const PROFILE = { ShowDisplayName: true };
const row = (x: any) => ({ position: x.Position + 1, playFabId: x.PlayFabId, displayName: x.DisplayName || x.Profile?.DisplayName || null, value: x.StatValue });
const stat = (s: string, def: string) => {
    const v = s || def;
    const m = STATISTICS.find((x) => x.toLowerCase() === v.toLowerCase());
    if (!m) throw bad(`Parameter "stat" harus salah satu: ${STATISTICS.join(', ')}`);
    return m;
};
const lim = (v: string, def: number) => Math.max(1, Math.min(Number(v) || def, 100));

// Error PlayFab -> respon JSON standar Ayaka
const w = (fn: Handler): Handler => wrap(async (req, res) => {
    try { return await fn(req, res); } catch (e: any) {
        if (e instanceof PfError) {
            if (e.pf === 'AccountNotFound') return fail(res, 404, 'Pemain tidak ditemukan');
            if (e.pf === 'InvalidParams' || e.status === 400) return fail(res, 400, e.pf === 'InvalidParams' ? 'Parameter tidak valid: ' + e.message : e.message);
            return fail(res, 502, 'Server Galaxy Arena error: ' + e.message);
        }
        throw e;
    }
});

async function findByName(name: string) {
    const d = await authed('/Client/GetAccountInfo', { TitleDisplayName: name });
    return d.AccountInfo || {};
}

async function profileOf(playFabId: string) {
    const [acc, prof, ...boards] = await Promise.all([
        authed('/Client/GetAccountInfo', { PlayFabId: playFabId }),
        authed('/Client/GetPlayerProfile', { PlayFabId: playFabId, ProfileConstraints: PROFILE }),
        ...STATISTICS.map((s) => authed('/Client/GetLeaderboardAroundPlayer', { StatisticName: s, PlayFabId: playFabId, MaxResultsCount: 1, ProfileConstraints: PROFILE }).catch(() => ({ Leaderboard: [] })))
    ]);
    const info = acc.AccountInfo || {};
    const statistics: Record<string, any> = {};
    STATISTICS.forEach((s, i) => {
        const r = (boards[i].Leaderboard || []).find((x: any) => x.PlayFabId === playFabId);
        statistics[s] = r ? { rank: r.Position + 1, value: r.StatValue } : null;
    });
    return {
        playFabId,
        displayName: prof.PlayerProfile?.DisplayName || info.TitleInfo?.DisplayName || null,
        avatar: info.TitleInfo?.AvatarUrl || null,
        created: info.Created || info.TitleInfo?.Created || null,
        statistics
    };
}

const isId = (s: string) => /^[0-9A-F]{14,16}$/i.test(s);

// /stalker/galaxy-arena?id=<PlayFabId> atau ?name=<DisplayName>
const stalk = w(async (req, res) => {
    let id = q(req, 'id', 'playfabid');
    const name = q(req, 'name', 'username', 'nama');
    if (!id && !name) throw bad('Isi parameter "id" (PlayFab ID) atau "name" (nama tampilan persis)');
    // PlayFab ID tidak valid (mis. teks "ID" / asal ketik): pakai nama bila ada, kalau tidak beri pesan jelas
    if (id && !isId(id)) {
        if (!name) throw bad('Parameter "id" bukan PlayFab ID yang valid (14-16 karakter hex, contoh BF1610692AC235F)');
        id = '';
    }
    if (!id && isId(name)) id = name.toUpperCase();
    if (!id) id = (await findByName(name)).PlayFabId;
    if (!id) return fail(res, 404, 'Pemain tidak ditemukan');
    return ok(res, await profileOf(id.toUpperCase()));
});

// /stalker/galaxy-arena/search?name=  (nama harus persis, PlayFab tidak mendukung pencarian sebagian)
const search = w(async (req, res) => {
    const name = q(req, 'name', 'username', 'nama', 'q');
    if (!name) throw bad('Parameter "name" wajib diisi (nama tampilan persis)');
    try {
        const info = await findByName(name);
        return ok(res, { found: true, playFabId: info.PlayFabId, displayName: info.TitleInfo?.DisplayName || name, avatar: info.TitleInfo?.AvatarUrl || null, created: info.Created || null });
    } catch (e: any) {
        if (e instanceof PfError && e.pf === 'AccountNotFound') return ok(res, { found: false, displayName: name }, 'Pemain tidak ditemukan');
        throw e;
    }
});

const leaderboard = w(async (req, res) => {
    const s = stat(q(req, 'stat', 'statistic'), 'ArenaScore');
    const start = Math.max(0, (Number(q(req, 'start')) || 1) - 1);
    const d = await authed('/Client/GetLeaderboard', { StatisticName: s, StartPosition: start, MaxResultsCount: lim(q(req, 'limit'), 20), ProfileConstraints: PROFILE });
    return ok(res, { statistic: s, entries: (d.Leaderboard || []).map(row) });
});

const around = w(async (req, res) => {
    const id = q(req, 'id', 'playfabid');
    if (!id) throw bad('Parameter "id" (PlayFab ID) wajib diisi');
    const s = stat(q(req, 'stat', 'statistic'), 'Level');
    const d = await authed('/Client/GetLeaderboardAroundPlayer', { StatisticName: s, PlayFabId: id.toUpperCase(), MaxResultsCount: lim(q(req, 'limit'), 10), ProfileConstraints: PROFILE });
    return ok(res, { statistic: s, playFabId: id.toUpperCase(), entries: (d.Leaderboard || []).map(row) });
});

const catalog = w(async (req, res) => {
    const d = await authed('/Client/GetCatalogItems', { CatalogVersion: q(req, 'version') || '1' });
    const items = (d.Catalog || []).map((x: any) => ({ itemId: x.ItemId, displayName: x.DisplayName || null, itemClass: x.ItemClass || null, description: x.Description || null, prices: x.VirtualCurrencyPrices || {} }));
    return ok(res, { total: items.length, items });
});

const titleData = w(async (_req, res) => {
    const d = await authed('/Client/GetTitleData', {});
    return ok(res, { keys: Object.keys(d.Data || {}) });
});

const time = w(async (_req, res) => ok(res, { time: (await authed('/Client/GetTime', {})).Time || null }));

export const galaxyArenaRoutes: Record<string, Handler> = {
    'galaxy-arena': stalk,
    'galaxy-arena/search': search,
    'galaxy-arena/leaderboard': leaderboard,
    'galaxy-arena/around': around,
    'galaxy-arena/catalog': catalog,
    'galaxy-arena/title-data': titleData,
    'galaxy-arena/time': time
};
