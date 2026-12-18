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

export function turnstileEnabled() {
    return Boolean(process.env.TURNSTILE_SITE_KEY && process.env.TURNSTILE_SECRET_KEY);
}

function sign(payload) {
    return crypto.createHmac('sha256', process.env.TURNSTILE_SECRET_KEY || '').update(payload).digest('base64url');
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

export function isHuman(req) {
    if (!turnstileEnabled()) return true; // belum dikonfigurasi → tidak memblokir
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

// Kembalikan true bila request diblokir karena belum lolos verifikasi Cloudflare
export function blockIfNotHuman(req, res) {
    if (isHuman(req)) return false;
    res.status(403).json({ success: false, status: false, human: false, error: 'Verifikasi Cloudflare diperlukan. Muat ulang halaman.' });
    return true;
}

export async function verifyTurnstileToken(token, ip) {
    const body = new URLSearchParams();
    body.append('secret', process.env.TURNSTILE_SECRET_KEY || '');
    body.append('response', String(token || ''));
    if (ip) body.append('remoteip', ip);
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
    return r.json();
}
