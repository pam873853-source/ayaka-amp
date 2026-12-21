// =====================================================================
// Login dengan Google & GitHub (OAuth 2.0, server-side)
// ---------------------------------------------------------------------
// GET /api/auth/google           → redirect ke halaman izin Google
// GET /api/auth/google/callback  → tukar code, ambil email, buat sesi
// GET /api/auth/github           → redirect ke halaman izin GitHub
// GET /api/auth/github/callback  → tukar code, ambil email, buat sesi
// Env yang dibutuhkan (Vercel → Settings → Environment Variables):
//   GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET
//   GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET
//   PUBLIC_URL (opsional, contoh: https://ayakasync-am.my.id)
// Redirect URI yang didaftarkan di Google / GitHub:
//   {PUBLIC_URL}/api/auth/google/callback
//   {PUBLIC_URL}/api/auth/github/callback
// =====================================================================
import { neon } from '@neondatabase/serverless';
import crypto from 'node:crypto';
import { ensureAccountTables, login, readCookie } from './_lib/account.js';

const sql = process.env.NEON_DATABASE_URL ? neon(process.env.NEON_DATABASE_URL) : null;
const STATE_COOKIE = 'ayk_oauth';

const PROVIDERS = {
    google: {
        label: 'Google',
        id: () => process.env.GOOGLE_CLIENT_ID,
        secret: () => process.env.GOOGLE_CLIENT_SECRET,
        authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
        scope: 'openid email profile',
    },
    github: {
        label: 'GitHub',
        id: () => process.env.GITHUB_CLIENT_ID,
        secret: () => process.env.GITHUB_CLIENT_SECRET,
        authUrl: 'https://github.com/login/oauth/authorize',
        scope: 'read:user user:email',
    },
};

export function oauthStatus() {
    return { google: !!(PROVIDERS.google.id() && PROVIDERS.google.secret()), github: !!(PROVIDERS.github.id() && PROVIDERS.github.secret()) };
}

function origin(req) {
    if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.replace(/\/+$/, '');
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    const proto = req.headers['x-forwarded-proto'] || 'https';
    return `${proto}://${host}`;
}
function redirect(res, url) { res.statusCode = 302; res.setHeader('Location', url); res.setHeader('Cache-Control', 'no-store'); res.end(); }
function back(req, res, params) { redirect(res, `${origin(req)}/?${new URLSearchParams(params)}`); }
function addCookie(res, c) {
    const prev = res.getHeader('Set-Cookie');
    res.setHeader('Set-Cookie', prev ? [].concat(prev, c) : c);
}

async function getJson(url, opts = {}) {
    const r = await fetch(url, { ...opts, headers: { Accept: 'application/json', 'User-Agent': 'AyakaSync', ...(opts.headers || {}) } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error_description || j.error?.message || j.error || j.message || `HTTP ${r.status}`);
    return j;
}

async function profileFromGoogle(code, redirectUri) {
    const p = PROVIDERS.google;
    const tok = await getJson('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ code, client_id: p.id(), client_secret: p.secret(), redirect_uri: redirectUri, grant_type: 'authorization_code' }),
    });
    const u = await getJson('https://openidconnect.googleapis.com/v1/userinfo', { headers: { Authorization: `Bearer ${tok.access_token}` } });
    if (!u.email || u.email_verified === false) throw new Error('Email Google belum terverifikasi');
    return { email: u.email, name: u.name || u.given_name || u.email.split('@')[0] };
}

async function profileFromGithub(code, redirectUri) {
    const p = PROVIDERS.github;
    const tok = await getJson('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ client_id: p.id(), client_secret: p.secret(), code, redirect_uri: redirectUri }),
    });
    if (!tok.access_token) throw new Error(tok.error_description || 'Gagal mendapatkan token GitHub');
    const auth = { headers: { Authorization: `Bearer ${tok.access_token}` } };
    const u = await getJson('https://api.github.com/user', auth);
    let email = null;
    try {
        const list = await getJson('https://api.github.com/user/emails', auth);
        const pick = list.find(e => e.primary && e.verified) || list.find(e => e.verified);
        email = pick?.email || null;
    } catch (e) { /* abaikan, coba email publik */ }
    email = email || u.email;
    if (!email) throw new Error('Akun GitHub tidak punya email terverifikasi');
    return { email, name: u.name || u.login || email.split('@')[0] };
}

export default async function handler(req, res) {
    const url = new URL(req.url, 'http://x');
    const qp = (k) => { const v = req.query?.[k]; return v != null ? String(Array.isArray(v) ? v[0] : v) : url.searchParams.get(k); };
    const provider = String(qp('provider') || '').toLowerCase();
    const step = String(qp('step') || '');
    const p = PROVIDERS[provider];

    if (provider === 'status') { res.setHeader('Cache-Control', 'no-store'); return res.status(200).json(oauthStatus()); }
    if (!p) return back(req, res, { login_error: 'Provider login tidak dikenal' });
    if (!p.id() || !p.secret()) return back(req, res, { login_error: `Login dengan ${p.label} belum diaktifkan admin` });

    const redirectUri = `${origin(req)}/api/auth/${provider}/callback`;

    if (step !== 'callback') {
        const state = crypto.randomBytes(16).toString('hex');
        addCookie(res, `${STATE_COOKIE}=${provider}.${state}; Path=/api/auth; Max-Age=600; HttpOnly; Secure; SameSite=Lax`);
        const q = new URLSearchParams({ client_id: p.id(), redirect_uri: redirectUri, scope: p.scope, state, response_type: 'code' });
        if (provider === 'google') q.set('prompt', 'select_account');
        if (provider === 'github') q.set('allow_signup', 'true');
        return redirect(res, `${p.authUrl}?${q}`);
    }

    // ---- callback ----
    addCookie(res, `${STATE_COOKIE}=; Path=/api/auth; Max-Age=0; HttpOnly; Secure; SameSite=Lax`);
    const err = qp('error');
    if (err) return back(req, res, { login_error: err === 'access_denied' ? `Login ${p.label} dibatalkan` : `Login ${p.label} gagal: ${err}` });
    const code = qp('code');
    const state = qp('state');
    const saved = readCookie(req, STATE_COOKIE) || '';
    if (!code || !state || saved !== `${provider}.${state}`) return back(req, res, { login_error: 'Sesi login kedaluwarsa, silakan coba lagi' });
    if (!sql) return back(req, res, { login_error: 'Database belum dikonfigurasi' });

    try {
        const prof = provider === 'google' ? await profileFromGoogle(code, redirectUri) : await profileFromGithub(code, redirectUri);
        await ensureAccountTables(sql);
        const name = String(prof.name).trim().slice(0, 40);
        const r = await login(sql, req, res, { email: prof.email, username: name.length >= 2 ? name : prof.email.split('@')[0] });
        if (r.status !== 200) return back(req, res, { login_error: r.body?.error || 'Login gagal' });
        return back(req, res, { login: provider, new: r.body.isNew ? '1' : '0' });
    } catch (e) {
        console.error('oauth', provider, e);
        return back(req, res, { login_error: `Login ${p.label} gagal: ${e.message}` });
    }
}
