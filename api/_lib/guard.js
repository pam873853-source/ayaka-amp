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

// ---------- Total pengunjung ----------
export async function incrementVisits() {
    await ensureSiteTables();
    const now = Date.now();
    const rows = await sql`INSERT INTO site_stats (key, value, updated_at) VALUES ('total_visits', 1, ${now})
        ON CONFLICT (key) DO UPDATE SET value = site_stats.value + 1, updated_at = ${now}
        RETURNING value`;
    return Number(rows?.[0]?.value || 0);
}

export async function getTotalVisits() {
    if (!sql) return 0;
    await ensureSiteTables();
    const rows = await sql`SELECT value FROM site_stats WHERE key = 'total_visits'`;
    return Number(rows?.[0]?.value || 0);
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
