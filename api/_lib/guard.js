// =====================================================================
// Guard server-side: status maintenance (Neon) + verifikasi manusia (Cloudflare Turnstile)
// =====================================================================
import crypto from 'node:crypto';
import { neon } from '@neondatabase/serverless';

const sql = process.env.NEON_DATABASE_URL ? neon(process.env.NEON_DATABASE_URL) : null;
let settingsReady = false;

export async function ensureSiteTables() {
    if (!sql || settingsReady) return;
    await sql`CREATE TABLE IF NOT EXISTS site_settings (
        key TEXT PRIMARY KEY,
        value TEXT,
        updated_at BIGINT NOT NULL DEFAULT 0
    )`;
    await sql`CREATE TABLE IF NOT EXISTS site_stats (
        key TEXT PRIMARY KEY,
        value BIGINT NOT NULL DEFAULT 0,
        updated_at BIGINT NOT NULL DEFAULT 0
    )`;
    settingsReady = true;
}

// ---------- Statistik aktivasi (berhasil / gagal) ----------
export async function bumpStat(key, n = 1) {
    if (!sql) return;
    try {
        await ensureSiteTables();
        const now = Date.now();
        await sql`INSERT INTO site_stats (key, value, updated_at) VALUES (${key}, ${n}, ${now})
            ON CONFLICT (key) DO UPDATE SET value = site_stats.value + ${n}, updated_at = ${now}`;
    } catch (e) { /* statistik tidak boleh menggagalkan request */ }
}
export async function getStat(key) {
    if (!sql) return 0;
    await ensureSiteTables();
    const r = await sql`SELECT value FROM site_stats WHERE key = ${key}`;
    return r.length ? Number(r[0].value) || 0 : 0;
}

// ---------- Maintenance ----------
export async function getMaintenance() {
    if (!sql) return { enabled: false, message: '', updatedAt: 0 };
    await ensureSiteTables();
    const rows = await sql`SELECT key, value, updated_at FROM site_settings WHERE key IN ('maintenance', 'maintenance_message')`;
    const map = Object.fromEntries(rows.map(r => [r.key, r]));
    return {
        enabled: map.maintenance?.value === '1',
        message: map.maintenance_message?.value || '',
        updatedAt: Number(map.maintenance?.updated_at || 0)
    };
}

export async function setMaintenance(enabled, message = '') {
    await ensureSiteTables();
    const now = Date.now();
    const val = enabled ? '1' : '0';
    const msg = String(message || '').slice(0, 300);
    await sql`INSERT INTO site_settings (key, value, updated_at) VALUES ('maintenance', ${val}, ${now})
        ON CONFLICT (key) DO UPDATE SET value = ${val}, updated_at = ${now}`;
    await sql`INSERT INTO site_settings (key, value, updated_at) VALUES ('maintenance_message', ${msg}, ${now})
        ON CONFLICT (key) DO UPDATE SET value = ${msg}, updated_at = ${now}`;
    return getMaintenance();
}

// Kembalikan true bila request diblokir karena maintenance (response sudah dikirim)
export async function blockIfMaintenance(res) {
    try {
        const m = await getMaintenance();
        if (m.enabled) {
            res.status(503).json({ success: false, status: false, maintenance: true, error: m.message || 'Website sedang maintenance. Coba lagi nanti.' });
            return true;
        }
    } catch (e) { /* DB error: jangan blokir */ }
    return false;
}

// ---------- Total pengunjung (unik per perangkat) ----------
// Satu perangkat/browser = 1 pengunjung. Refresh, buka tab baru, atau kembali besok
// TIDAK menambah angka. Identitas: cookie HttpOnly `ayk_vid` (1 tahun) + ID localStorage
// dari klien. Cadangan: sidik jari hash(IP + User-Agent) dalam 24 jam untuk browser
// yang menghapus penyimpanan setiap dibuka (mis. browser dalam aplikasi / mode incognito).
const VID_COOKIE = 'ayk_vid';
const FP_WINDOW_MS = 24 * 60 * 60 * 1000;
let visitorsReady = false;

async function ensureVisitorTable() {
    if (visitorsReady) return;
    await ensureSiteTables();
    await sql`CREATE TABLE IF NOT EXISTS site_visitors (
        visitor_id  TEXT PRIMARY KEY,
        fingerprint TEXT,
        first_seen  BIGINT NOT NULL,
        last_seen   BIGINT NOT NULL,
        hits        INTEGER NOT NULL DEFAULT 1,
        user_agent  TEXT
    )`;
    await sql`CREATE INDEX IF NOT EXISTS idx_site_visitors_fp ON site_visitors(fingerprint, last_seen)`;
    // Hitungan lama (site_stats.total_visits) tidak akurat → dihapus, mulai dari 0
    await sql`DELETE FROM site_stats WHERE key = 'total_visits'`;
    visitorsReady = true;
}

const cleanId = (v) => (typeof v === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(v) ? v : null);

function clientIp(req) {
    const xf = String(req.headers?.['x-forwarded-for'] || '').split(',')[0].trim();
    return xf || req.headers?.['x-real-ip'] || req.socket?.remoteAddress || '';
}

export async function registerUniqueVisitor(req, res, clientId) {
    await ensureVisitorTable();
    const now = Date.now();
    const cookieId = cleanId(readCookie(req, VID_COOKIE));
    const bodyId = cleanId(clientId);
    const ua = String(req.headers?.['user-agent'] || '').slice(0, 300);
    const fp = crypto.createHash('sha256').update(clientIp(req) + '|' + ua).digest('hex').slice(0, 32);

    // 1) Sudah dikenal lewat cookie atau ID localStorage?
    let id = cookieId || bodyId;
    let known = [];
    const ids = [cookieId, bodyId].filter(Boolean);
    if (ids.length) known = await sql`SELECT visitor_id FROM site_visitors WHERE visitor_id = ANY(${ids}) LIMIT 1`;
    // 2) Belum → cek sidik jari 24 jam terakhir (penyimpanan browser terhapus)
    if (!known.length) known = await sql`SELECT visitor_id FROM site_visitors WHERE fingerprint = ${fp} AND last_seen > ${now - FP_WINDOW_MS} ORDER BY last_seen DESC LIMIT 1`;

    let isNew = false;
    if (known.length) {
        id = known[0].visitor_id;
        await sql`UPDATE site_visitors SET last_seen = ${now}, hits = hits + 1, fingerprint = ${fp} WHERE visitor_id = ${id}`;
    } else {
        id = id || crypto.randomUUID();
        const ins = await sql`INSERT INTO site_visitors (visitor_id, fingerprint, first_seen, last_seen, hits, user_agent)
            VALUES (${id}, ${fp}, ${now}, ${now}, 1, ${ua})
            ON CONFLICT (visitor_id) DO UPDATE SET last_seen = ${now}, hits = site_visitors.hits + 1
            RETURNING (xmax = 0) AS inserted`;
        isNew = Boolean(ins?.[0]?.inserted);
    }
    if (res && cookieId !== id) {
        const prev = res.getHeader?.('Set-Cookie');
        const c = `${VID_COOKIE}=${id}; Path=/; Max-Age=${365 * 24 * 3600}; HttpOnly; Secure; SameSite=Lax`;
        res.setHeader('Set-Cookie', prev ? [].concat(prev, c) : c);
    }
    return { visitorId: id, isNew, totalVisits: await getTotalVisits() };
}

export async function getTotalVisits() {
    if (!sql) return 0;
    await ensureVisitorTable();
    const rows = await sql`SELECT COUNT(*)::int AS n FROM site_visitors`;
    return Number(rows?.[0]?.n || 0);
}

// ---------- Cloudflare Turnstile ----------
const COOKIE = 'ayk_human';
const TTL_MS = 12 * 60 * 60 * 1000; // 12 jam

// Bersihkan nilai env (spasi, tanda kutip, baris baru yang ikut tersalin)
function cleanEnv(v) { return String(v || '').trim().replace(/^['"]+|['"]+$/g, '').trim(); }
export const TS_SITE_KEY = () => cleanEnv(process.env.TURNSTILE_SITE_KEY);
const TS_SECRET = () => cleanEnv(process.env.TURNSTILE_SECRET_KEY);

// Cek sekali per cold start: apakah secret key diterima Cloudflare?
let secretCheck = null; // { valid, codes, at }
export async function checkSecret() {
    if (!TS_SITE_KEY() || !TS_SECRET()) return { valid: false, codes: ['not-configured'] };
    if (secretCheck && Date.now() - secretCheck.at < 10 * 60 * 1000) return secretCheck;
    try {
        const j = await verifyTurnstileToken('ayaka-selfcheck');
        const codes = j['error-codes'] || [];
        const bad = codes.includes('invalid-input-secret') || codes.includes('missing-input-secret');
        secretCheck = { valid: !bad, codes, at: Date.now() };
        if (bad) console.error('[turnstile] TURNSTILE_SECRET_KEY ditolak Cloudflare:', codes);
    } catch (e) {
        // Cloudflare tidak bisa dihubungi → anggap valid, verifikasi tetap jalan
        secretCheck = { valid: true, codes: ['selfcheck-unreachable'], at: Date.now() };
    }
    return secretCheck;
}

// Aktif hanya bila site key + secret ada DAN secret diterima Cloudflare
export async function turnstileEnabled() {
    if (!TS_SITE_KEY() || !TS_SECRET()) return false;
    return (await checkSecret()).valid;
}

function sign(payload) {
    return crypto.createHmac('sha256', TS_SECRET()).update(payload).digest('base64url');
}

export function issueHumanCookie(res) {
    const exp = Date.now() + TTL_MS;
    const payload = `${exp}.${crypto.randomBytes(8).toString('hex')}`;
    const token = `${payload}.${sign(payload)}`;
    res.setHeader('Set-Cookie', `${COOKIE}=${token}; Path=/; Max-Age=${Math.floor(TTL_MS / 1000)}; HttpOnly; Secure; SameSite=Lax`);
    return exp;
}

function readCookie(req, name) {
    const raw = req.headers?.cookie || '';
    for (const part of raw.split(';')) {
        const [k, ...v] = part.trim().split('=');
        if (k === name) return v.join('=');
    }
    return null;
}

function validCookie(req) {
    const token = readCookie(req, COOKIE);
    if (!token) return false;
    const idx = token.lastIndexOf('.');
    if (idx < 0) return false;
    const payload = token.slice(0, idx), sig = token.slice(idx + 1);
    const expected = sign(payload);
    if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return false;
    const exp = Number(payload.split('.')[0]);
    return Number.isFinite(exp) && exp > Date.now();
}

export async function isHuman(req) {
    if (!(await turnstileEnabled())) return true; // belum / salah dikonfigurasi → tidak memblokir
    return validCookie(req);
}

// Kembalikan true bila request diblokir karena belum lolos verifikasi Cloudflare
export async function blockIfNotHuman(req, res) {
    if (await isHuman(req)) return false;
    res.status(403).json({ success: false, status: false, human: false, error: 'Verifikasi Cloudflare diperlukan. Muat ulang halaman.' });
    return true;
}

export async function verifyTurnstileToken(token, ip) {
    const body = new URLSearchParams();
    body.append('secret', TS_SECRET());
    body.append('response', String(token || ''));
    if (ip) body.append('remoteip', ip);
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
    return r.json();
}
