// =====================================================================
// AYAKA SYNC REST API v1
// Base URL : https://ayakasync.biz.id/api/v1
// Auth     : header `X-API-Key: amk_xxx`  ATAU  `Authorization: Bearer amk_xxx`
// =====================================================================
import { neon } from '@neondatabase/serverless';
import crypto from 'node:crypto';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { sendMagicLink, verifyAndApply, bulkGenerate, PRODUCTS } from './_lib/am.js';
import { getMaintenance } from './_lib/guard.js';
import { stockCounts, claimStock, STOCK_MAX_CLAIM } from './_lib/amstock.js';
import { apiAccess, orderPrefixOf, getSession, ORDER_PREFIX_RE } from './_lib/account.js';
// Ayaka Motion Rest Api: router dari folder /router (hasil build: npm run build:routers)
import { routers as REST_ROUTERS, routePlans as ROUTE_PLANS, routeVersions as ROUTE_VERSIONS, routeAliases as ROUTE_ALIASES } from './_lib/routers.js';

const sql = process.env.NEON_DATABASE_URL ? neon(process.env.NEON_DATABASE_URL) : null;
const CREATOR = 'AyakaSync';
const CHANNEL = 'https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o';
const VERSION = '1.0.0';
const MAX_KEYS_PER_EMAIL = 3;
const DEFAULT_DAILY_LIMIT = 1000;
let ready = false;

async function ensureTables() {
    if (!sql || ready) return;
    await sql`CREATE TABLE IF NOT EXISTS api_keys (
        id SERIAL PRIMARY KEY,
        key_hash TEXT UNIQUE NOT NULL,
        key_prefix TEXT NOT NULL,
        owner_email TEXT NOT NULL,
        label TEXT,
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        daily_limit INTEGER NOT NULL DEFAULT 1000,
        usage_day TEXT,
        requests_today INTEGER NOT NULL DEFAULT 0,
        total_requests BIGINT NOT NULL DEFAULT 0,
        created_at BIGINT NOT NULL,
        last_used_at BIGINT
    )`;
    await sql`CREATE INDEX IF NOT EXISTS idx_api_keys_owner ON api_keys(owner_email)`;
    // Statistik real-time: jumlah request per menit per endpoint
    await sql`CREATE TABLE IF NOT EXISTS api_request_stats (
        bucket BIGINT NOT NULL,
        route TEXT NOT NULL,
        hits INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (bucket, route)
    )`;
    ready = true;
}

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
const B62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
function newKey() {
    const bytes = crypto.randomBytes(32);
    let out = '';
    for (let i = 0; i < 32; i++) out += B62[bytes[i] % 62];
    return 'amk_' + out;
}
const today = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10); // WITA
const isEmail = (e) => typeof e === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());

function send(res, httpCode, payload) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    return res.status(httpCode).send(JSON.stringify({
        status: httpCode < 400,
        code: httpCode,
        creator: CREATOR,
        channel: CHANNEL,
        ...payload
    }, null, 2));
}
const fail = (res, httpCode, message, extra = {}) => send(res, httpCode, { message, ...extra });

function readKey(req) {
    const h = req.headers || {};
    const x = h['x-api-key'] || h['x-apikey'];
    if (x) return String(x).trim();
    const auth = h['authorization'] || '';
    const m = String(auth).match(/^(?:Bearer|ApiKey)\s+(.+)$/i);
    if (m) return m[1].trim();
    const q = req.query?.apikey || req.query?.api_key;
    return q ? String(q).trim() : '';
}

async function authenticate(req, res) {
    const key = readKey(req);
    if (!key) { fail(res, 401, 'API key wajib. Kirim lewat header X-API-Key atau Authorization: Bearer <key>'); return null; }
    if (!KEY_RE.test(key)) { fail(res, 401, 'Format API key tidak valid (8-64 karakter: huruf, angka, _ atau -)'); return null; }
    const rows = await sql`SELECT * FROM api_keys WHERE key_hash = ${sha256(key)} LIMIT 1`;
    const row = rows[0];
    if (!row) { fail(res, 401, 'API key tidak ditemukan'); return null; }
    if (!row.is_active) { fail(res, 403, 'API key sudah dinonaktifkan'); return null; }
    // Masa aktif plan pemilik key (Free = bill 3 hari, Pro = 1 bulan, Enterprise = 1 tahun)
    const acc = await apiAccess(sql, row.owner_email);
    if (!acc.ok) { blocked(res, acc, row.owner_email); return null; }
    res.setHeader('X-Plan', acc.plan);
    if (acc.until) res.setHeader('X-Plan-Expires', new Date(acc.until).toISOString());
    const day = today();
    const used = row.usage_day === day ? row.requests_today : 0;
    if (used >= row.daily_limit) {
        fail(res, 429, `Limit harian API key habis (${row.daily_limit} request/hari). Reset jam 00:00 WITA.`);
        return null;
    }
    const upd = await sql`UPDATE api_keys SET
            requests_today = CASE WHEN usage_day = ${day} THEN requests_today + 1 ELSE 1 END,
            usage_day = ${day}, total_requests = total_requests + 1, last_used_at = ${Date.now()}
        WHERE id = ${row.id} RETURNING requests_today, daily_limit`;
    res.setHeader('X-RateLimit-Limit', String(upd[0].daily_limit));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, upd[0].daily_limit - upd[0].requests_today)));
    return { ...row, requests_today: upd[0].requests_today, access: acc };
}

// Normalisasi isian package: "1 y", "1Y", "1 tahun", "yearly", "1 bulan", "monthly" → 1y / 1m
function pkgKey(v) {
    const raw = String(v || '').trim();
    if (PRODUCTS[raw]) return raw;
    const s = raw.toLowerCase().replace(/[\s_+.-]+/g, '');
    if (/^(1?y|1?yr|1?year|1?tahun|12m|12bulan|annual|yearly|tahunan)$/.test(s)) return '1y';
    if (/^(1?m|1?mo|1?month|1?bulan|monthly|bulanan)$/.test(s)) return '1m';
    return s;
}

const KEY_RE = /^[A-Za-z0-9_-]{8,64}$/;
const fmtWita = (ts) => new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Makassar', dateStyle: 'long', timeStyle: 'short' }).format(new Date(ts)) + ' WITA';
function blocked(res, acc, email) {
    const msg = !acc.user
        ? `API key ini terdaftar untuk ${email}, tapi email tersebut belum punya akun di https://ayakasync.biz.id. Daftar/login dengan email itu, atau buat API key baru memakai email akun Pro / Enterprise kamu.`
        : acc.unclaimed || !acc.until
        ? `Plan Free untuk ${email} belum aktif. Login lalu klaim Starter (3 hari) di menu Profil https://ayakasync.biz.id, atau upgrade ke Plan Pro / Enterprise.`
        : `Starter Plan Free 3 hari untuk ${email} sudah habis (${fmtWita(acc.until)}). Klaim Starter lagi di menu Profil (seminggu sekali) atau upgrade ke Plan Pro / Enterprise di https://ayakasync.biz.id`;
    return fail(res, 403, msg, { result: { owner: email, akun_terdaftar: !!acc.user, plan: acc.plan, expired_at: acc.until ? new Date(acc.until).toISOString() : null, upgrade: 'https://ayakasync.biz.id' } });
}

// Endpoint khusus Plan Pro & Enterprise:
// - Alight Motion (magic-link, activate, bulk)
// - Kategori REST: ai, maker, sticker, stalker, amfinder
// - React Channel WhatsApp v3 & v4 (tools/reactch-v3, tools/reactch-v4)
const PRO_ROUTES = ['am/send', 'am/verif', 'am/bulk', 'am/bulk-stock', 'magic-link', 'send-magic-link', 'activate', 'verify', 'bulk', 'tools/reactch-v3', 'tools/reactch-v4'];
const PRO_FOLDERS = ['ai', 'maker', 'sticker', 'stalker', 'amfinder', 'canvas'];
export const isProRoute = (route) => PRO_ROUTES.includes(route) || PRO_FOLDERS.includes(String(route).split('/')[0]) || !!ROUTE_PLANS?.[route];
// Tingkatan plan per endpoint (Tools V3): pro = Pro/Enterprise/Max/Ultimate, max = Max & Ultimate, ultimate = Ultimate saja
const PLAN_TIERS = { pro: ['pro', 'enterprise', 'max', 'ultimate'], max: ['max', 'ultimate'], ultimate: ['ultimate'] };
const TIER_LABEL = { pro: 'Plan Pro, Enterprise, Max & Ultimate', max: 'Plan Max & Ultimate', ultimate: 'Plan Ultimate' };
function requireTier(route, key, res) {
    const need = ROUTE_PLANS?.[route];
    if (!need || need === 'pro') return true;
    const plan = String(key.access?.plan || 'free').toLowerCase();
    if (key.access?.pro && PLAN_TIERS[need].includes(plan)) return true;
    fail(res, 403, `Endpoint ini khusus ${TIER_LABEL[need]}. Upgrade plan akun ${key.owner_email || ''} di https://ayakasync.biz.id`,
        { result: { plan, required: PLAN_TIERS[need], upgrade: 'https://ayakasync.biz.id' } });
    return false;
}
function requirePro(key, res) {
    if (key.access?.pro) return true;
    fail(res, 403, 'Endpoint ini khusus Plan Pro & Enterprise. Upgrade plan akun ' + (key.owner_email || '') + ' di https://ayakasync.biz.id',
        { result: { plan: key.access?.plan || 'free', required: ['pro', 'enterprise', 'max', 'ultimate'], upgrade: 'https://ayakasync.biz.id' } });
    return false;
}

// ---------- Statistik request (per menit) ----------
const CORE_ENDPOINTS = ['status', 'keys', 'me', 'keys/revoke', 'keys/set'];
const AM_ENDPOINTS = ['am/send', 'am/verif', 'am/bulk', 'am/stock', 'am/bulk-stock'];
async function recordRequest(route) {
    const bucket = Math.floor(Date.now() / 60000) * 60000;
    const r = String(route || 'status').slice(0, 80);
    await sql`INSERT INTO api_request_stats (bucket, route, hits) VALUES (${bucket}, ${r}, 1)
              ON CONFLICT (bucket, route) DO UPDATE SET hits = api_request_stats.hits + 1`;
    // Bersihkan data lama (> 7 hari) sesekali
    if (Math.random() < 0.01) await sql`DELETE FROM api_request_stats WHERE bucket < ${Date.now() - 7 * 86400000}`;
}

async function getStats(minutes = 60) {
    const now = Date.now();
    const end = Math.floor(now / 60000) * 60000;
    const start = end - (minutes - 1) * 60000;
    const [totals, series, top, lastMin] = await Promise.all([
        sql`SELECT COALESCE(SUM(total_requests), 0)::bigint AS total,
                   COALESCE(SUM(CASE WHEN usage_day = ${today()} THEN requests_today ELSE 0 END), 0)::bigint AS today,
                   COUNT(*) FILTER (WHERE is_active)::int AS keys
            FROM api_keys`,
        sql`SELECT bucket, SUM(hits)::int AS hits FROM api_request_stats WHERE bucket >= ${start} GROUP BY bucket ORDER BY bucket`,
        sql`SELECT route, SUM(hits)::int AS hits FROM api_request_stats WHERE bucket >= ${now - 86400000} GROUP BY route ORDER BY hits DESC LIMIT 5`,
        sql`SELECT COALESCE(SUM(hits), 0)::int AS hits FROM api_request_stats WHERE bucket = ${end}`
    ]);
    const map = new Map(series.map(r => [Number(r.bucket), r.hits]));
    const points = [];
    for (let t = start; t <= end; t += 60000) points.push({ t, hits: map.get(t) || 0 });
    // Alias tidak dihitung (sama dengan endpoint utamanya) -> total = jumlah endpoint di menu Endpoint
    const routes = Object.keys(REST_ROUTERS).filter(r => !ROUTE_ALIASES?.[r]);
    const categories = {};
    for (const r of routes) { const c = r.split('/')[0]; categories[c] = (categories[c] || 0) + 1; }
    categories.core = CORE_ENDPOINTS.length;
    categories.am = AM_ENDPOINTS.length;
    return {
        total_endpoints: routes.length + CORE_ENDPOINTS.length + AM_ENDPOINTS.length,
        categories,
        total_requests: Number(totals[0].total),
        requests_today: Number(totals[0].today),
        active_keys: totals[0].keys,
        requests_this_minute: lastMin[0].hits,
        requests_last_hour: points.reduce((a, p) => a + p.hits, 0),
        series: points,
        top_endpoints: top.map(r => ({ endpoint: '/api/v1/' + r.route, hits: r.hits })),
        server_time: new Date(now).toISOString()
    };
}

// Jalankan router Ayaka Motion Rest Api (/api/v1/<folder>/<nama>) dengan format respon standar
async function runRouter(fn, route, req, res, t0) {
    let code = 200;
    const q = { ...(req.query || {}) };
    delete q.apikey; delete q.api_key;
    let b = req.body;
    if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
    const rreq = { method: req.method, headers: req.headers || {}, query: q, body: b && typeof b === 'object' ? b : {},
        apiKey: readKey(req), baseUrl: 'https://ayakasync.biz.id/api/v1' };
    const rres = {
        status(c) { code = Number(c) || 200; return rres; },
        set(f, v) {
            if (typeof f === 'object') Object.entries(f).forEach(([k, x]) => res.setHeader(k, String(x)));
            else res.setHeader(f, String(v));
            return rres;
        },
        json(obj) {
            const o = obj && typeof obj === 'object' ? obj : { result: obj };
            const { status: _st, message, result, data, creator, channel, ...other } = o;
            let out = result !== undefined ? result : data;
            if (out === undefined && Object.keys(other).length) out = other;
            const payload = { message: message || (code < 400 ? 'Sukses' : 'Gagal'), endpoint: '/api/v1/' + route };
            // Router boleh mengganti creator / channel (contoh: tools/getzip -> AyakaSync)
            if (creator) payload.creator = creator;
            if (channel) payload.channel = channel;
            if (out !== undefined) payload.result = out;
            if (code < 400) payload.time_ms = Date.now() - t0;
            return send(res, code, payload);
        },
        async stream(body, status, headers) {
            res.statusCode = Number(status) || 200;
            Object.entries(headers || {}).forEach(([k, v]) => { if (v != null) res.setHeader(k, String(v)); });
            res.setHeader('Cache-Control', 'no-store');
            if (!body) return res.end();
            await pipeline(Readable.fromWeb(body), res).catch(() => { try { res.end(); } catch (e) {} });
        },
        send(body) {
            if (Buffer.isBuffer(body) || body instanceof ArrayBuffer || ArrayBuffer.isView(body)) {
                res.setHeader('Cache-Control', 'no-store');
                return res.status(code).send(Buffer.from(body.buffer ? Buffer.from(body.buffer, body.byteOffset, body.byteLength) : body));
            }
            if (body && typeof body === 'object') return rres.json(body);
            return rres.json({ result: body });
        }
    };
    try {
        return await fn(rreq, rres);
    } catch (e) {
        console.error('REST router error:', route, e);
        if (res.headersSent) return;
        const up = e?.response?.status;
        return fail(res, up ? 502 : 500, e?.message || 'Gagal memproses permintaan', { endpoint: '/api/v1/' + route });
    }
}

function getBody(req) {
    let b = req.body;
    if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
    return { ...(req.query || {}), ...(b || {}) };
}

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-API-Key, Authorization');
    if (req.method === 'OPTIONS') return res.status(204).end();

    let route = String(req.query?.__route || '').replace(/^\/+|\/+$/g, '').toLowerCase();
    // /api/v2/... dan /api/v3/... (rewrite vercel.json -> __ver): tools/<nama> -> tools/<nama>-v<ver>
    const apiVer = String(req.query?.__ver || '').replace(/\D/g, '');
    if (req.query) { delete req.query.__route; delete req.query.__ver; }
    if (apiVer) {
        const GENERIC = ['', 'status', 'health', 'me', 'keys', 'keys/create', 'keys/set', 'keys/revoke', 'stats'];
        const versioned = `${route}-v${apiVer}`;
        if (ROUTE_VERSIONS?.[versioned] === apiVer) route = versioned;
        else if (!GENERIC.includes(route)) {
            return send(res, 404, { message: `Endpoint /api/v${apiVer}/${route} tidak ada. Lihat daftar endpoint di https://ayakasync.biz.id` });
        }
    }
    const t0 = Date.now();

    if (route === '' || route === 'status') {
        return send(res, 200, {
            message: 'Ayaka Sync REST API online',
            result: {
                name: 'Ayaka Sync API', version: VERSION,
                base_url: 'https://ayakasync.biz.id/api/v1',
                auth: ['X-API-Key: amk_xxx', 'Authorization: Bearer amk_xxx'],
                endpoints: ['GET /health', 'GET /stats', 'POST /keys', 'GET /me', 'POST /am/send', 'GET /am/verif', 'POST /am/bulk', 'GET /am/stock', 'GET|POST /am/bulk-stock', 'POST /keys/revoke', 'POST /keys/set', ...Object.keys(REST_ROUTERS).map(r => 'GET /' + r)],
                server_time: new Date().toISOString()
            }
        });
    }

    // ---------- HEALTH CHECK (publik): /health & /api/v1/health ----------
    if (route === 'health') {
        res.setHeader('Cache-Control', 'no-store');
        const db = { configured: !!sql, status: 'down', latency_ms: null };
        if (sql) {
            const d0 = Date.now();
            try { await sql`SELECT 1`; db.status = 'up'; } catch (e) { db.error = String(e.message || e).slice(0, 160); }
            db.latency_ms = Date.now() - d0;
        }
        const ok = db.status === 'up';
        return send(res, ok ? 200 : 503, {
            message: ok ? 'Server sehat' : 'Server bermasalah (database tidak terhubung)',
            result: {
                status: ok ? 'ok' : 'degraded', name: 'Ayaka Sync API', version: VERSION,
                uptime_s: Math.round(process.uptime()), node: process.version,
                region: process.env.VERCEL_REGION || null,
                database: db, response_ms: Date.now() - t0,
                server_time: new Date().toISOString()
            }
        });
    }

    if (!sql) return fail(res, 503, 'Database belum dikonfigurasi di server');
    try {
        const m = await getMaintenance();
        if (m.enabled) return fail(res, 503, m.message || 'Server sedang maintenance. Coba lagi nanti.');
    } catch (e) { /* abaikan */ }
    try { await ensureTables(); } catch (e) { return fail(res, 500, 'Gagal inisialisasi database: ' + e.message); }

    try {
        // ---------- BUAT API KEY (publik) ----------
        if (route === 'keys' || route === 'keys/create') {
            if (req.method !== 'POST') return fail(res, 405, 'Gunakan method POST');
            const { email, label } = getBody(req);
            if (!isEmail(email)) return fail(res, 400, 'Field "email" wajib dan harus valid');
            const owner = email.trim().toLowerCase();
            // Dari website (ada sesi login): key wajib dibuat untuk email akun yang sedang login
            let sess = null; try { sess = await getSession(sql, req); } catch (e) { sess = null; }
            const sessEmail = sess && !sess.ended ? String(sess.user?.email || '').toLowerCase() : '';
            if (sessEmail && sessEmail !== owner) return fail(res, 403, `Kamu sedang login sebagai ${sessEmail}. API key hanya bisa dibuat untuk email akun yang login.`, { result: { login_email: sessEmail, requested_email: owner } });
            const acc = await apiAccess(sql, owner);
            if (!acc.ok) return blocked(res, acc, owner);
            const cnt = await sql`SELECT COUNT(*)::int AS n FROM api_keys WHERE owner_email = ${owner} AND is_active = TRUE`;
            if (cnt[0].n >= MAX_KEYS_PER_EMAIL) return fail(res, 409, `Maksimal ${MAX_KEYS_PER_EMAIL} API key aktif per email. Revoke salah satu dulu.`);
            const key = newKey();
            const now = Date.now();
            await sql`INSERT INTO api_keys (key_hash, key_prefix, owner_email, label, created_at)
                      VALUES (${sha256(key)}, ${key.slice(0, 10)}, ${owner}, ${String(label || 'default').slice(0, 40)}, ${now})`;
            return send(res, 201, {
                message: 'API key berhasil dibuat. Simpan baik-baik, key hanya ditampilkan sekali.',
                result: { api_key: key, owner: owner, label: String(label || 'default').slice(0, 40), daily_limit: DEFAULT_DAILY_LIMIT, plan: acc.plan, active_until: acc.until ? new Date(acc.until).toISOString() : null, created_at: new Date(now).toISOString() }
            });
        }

        // ---------- STATISTIK (publik, untuk menu Statistik) ----------
        if (route === 'stats') {
            const minutes = Math.min(180, Math.max(10, Number(req.query?.minutes) || 60));
            return send(res, 200, { message: 'Statistik API', result: await getStats(minutes) });
        }

        const key = await authenticate(req, res);
        if (!key) return;
        try { await recordRequest(route); } catch (e) { /* statistik opsional */ }
        if (isProRoute(route) && !requirePro(key, res)) return;
        if (!requireTier(route, key, res)) return;

        switch (route) {
            case 'me': {
                return send(res, 200, {
                    message: 'API key valid',
                    result: {
                        key_prefix: key.key_prefix + '…', owner: key.owner_email, label: key.label,
                        active: key.is_active, daily_limit: key.daily_limit,
                        requests_today: key.requests_today,
                        remaining_today: Math.max(0, key.daily_limit - key.requests_today),
                        total_requests: Number(key.total_requests) + 1,
                        plan: key.access.plan, pro_access: key.access.pro,
                        active_until: key.access.until ? new Date(key.access.until).toISOString() : null,
                        created_at: new Date(Number(key.created_at)).toISOString()
                    }
                });
            }
            case 'keys/set':
            case 'keys/custom': {
                if (req.method !== 'POST') return fail(res, 405, 'Gunakan method POST');
                const b = getBody(req);
                const nk = String(b.new_key || b.newKey || b.key || '').trim();
                if (!KEY_RE.test(nk)) return fail(res, 400, 'Field "new_key" wajib: 8-64 karakter (huruf, angka, _ atau -)');
                if (nk === readKey(req)) return fail(res, 400, 'API key baru sama dengan key yang sekarang');
                const dup = await sql`SELECT 1 FROM api_keys WHERE key_hash = ${sha256(nk)} LIMIT 1`;
                if (dup.length) return fail(res, 409, 'API key itu sudah dipakai. Pilih key lain.');
                await sql`UPDATE api_keys SET key_hash = ${sha256(nk)}, key_prefix = ${nk.slice(0, 10)} WHERE id = ${key.id}`;
                return send(res, 200, {
                    message: 'API key berhasil diganti. Key lama tidak berlaku lagi.',
                    result: { api_key: nk, owner: key.owner_email, label: key.label, plan: key.access.plan,
                        active_until: key.access.until ? new Date(key.access.until).toISOString() : null }
                });
            }
            case 'keys/revoke': {
                if (req.method !== 'POST') return fail(res, 405, 'Gunakan method POST');
                await sql`UPDATE api_keys SET is_active = FALSE WHERE id = ${key.id}`;
                return send(res, 200, { message: 'API key berhasil dinonaktifkan', result: { key_prefix: key.key_prefix + '…', active: false } });
            }
            case 'am/send':
            case 'magic-link':
            case 'send-magic-link': {
                if (req.method !== 'POST') return fail(res, 405, 'Gunakan method POST');
                const { email } = getBody(req);
                if (!isEmail(email)) return fail(res, 400, 'Field "email" wajib dan harus valid');
                await sendMagicLink(email.trim());
                return send(res, 200, {
                    message: 'Magic link berhasil dikirim. Cek inbox / spam Gmail lalu salin link-nya.',
                    result: { email: email.trim(), next: 'GET /api/v1/am/verif', time_ms: Date.now() - t0 }
                });
            }
            case 'am/verif':
            case 'activate':
            case 'verify': {
                // Hanya GET dengan query (?email=&link=&package=&order_id=). POST ditolak (405).
                if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return fail(res, 405, 'Gunakan method GET dengan query ?email=&link=&package=&order_id='); }
                const b = { ...(req.query || {}) };
                const email = b.email; const link = b.link || b.oobCode;
                const productId = PRODUCTS[pkgKey(b.package || b.productId || '1y')];
                if (!isEmail(email)) return fail(res, 400, 'Field "email" wajib dan harus valid');
                if (!link) return fail(res, 400, 'Field "link" (magic link / oobCode) wajib diisi');
                if (!productId) return fail(res, 400, `Field "package" harus "1y" (1 tahun) atau "1m" (1 bulan), diterima: "${String(b.package || '')}"`);
                // Order ID opsional: atur prefix Order ID langsung per request (override Custom Order ID akun)
                const orderIdIn = String(b.order_id ?? b.orderId ?? b.order ?? '').trim();
                if (orderIdIn && !ORDER_PREFIX_RE.test(orderIdIn)) return fail(res, 400, 'Field "order_id" 2-24 karakter: huruf, angka, titik, strip, atau garis bawah (diawali huruf/angka)');
                let prefix = orderIdIn || null;
                if (!prefix) try { const ou = await sql`SELECT * FROM users WHERE lower(email) = ${String(key.owner_email || '').toLowerCase()} LIMIT 1`; prefix = orderPrefixOf(ou[0]); } catch (e) {}
                const r = await verifyAndApply(email.trim(), link, productId, prefix);
                try {
                    const now = Date.now();
                    // Dicatat terpisah: aktivasi via REST API tidak ikut total aktivasi website
                    await sql`CREATE TABLE IF NOT EXISTS api_activations (
                        id SERIAL PRIMARY KEY, key_prefix TEXT, user_email TEXT, package_type TEXT, timestamp BIGINT NOT NULL)`;
                    await sql`INSERT INTO api_activations (key_prefix, user_email, package_type, timestamp)
                              VALUES (${key.key_prefix}, ${r.email}, ${productId.includes('annual') ? '1 Tahun Premium' : '1 Bulan Premium'}, ${now})`;
                } catch (e) { /* log opsional */ }
                return send(res, 200, {
                    message: 'Aktivasi premium berhasil',
                    result: { email: r.email, package: productId.includes('annual') ? '1 Tahun Premium' : '1 Bulan Premium', product_id: productId, order_id: r.orderId, time_ms: Date.now() - t0 }
                });
            }
            case 'am/stock': {
                // Info stok akun premium (diisi manual admin) untuk Bulk Akun
                const c = await stockCounts(sql);
                return send(res, 200, { message: c.available ? `Stok akun premium tersedia ${c.available}` : 'Stok akun premium sedang habis',
                    result: { available: c.available, max_per_request: STOCK_MAX_CLAIM, next: 'GET /api/v1/am/bulk-stock?jumlah=1', time_ms: Date.now() - t0 } });
            }
            case 'am/bulk-stock': {
                // Ambil akun premium dari stok admin. Limit akun pemilik API key dipotong sesuai jumlah akun yang didapat.
                if (!['GET', 'POST'].includes(req.method)) return fail(res, 405, 'Gunakan method GET atau POST');
                const b = { ...(req.query || {}), ...(req.method === 'POST' ? getBody(req) : {}) };
                const qty = b.jumlah ?? b.amount ?? b.qty ?? b.count ?? 1;
                const owner = String(key.owner_email || '').toLowerCase();
                const u = key.access?.user || (await sql`SELECT * FROM users WHERE lower(email) = ${owner} ORDER BY updated_at DESC LIMIT 1`)[0];
                if (!u) return fail(res, 403, `Akun website untuk ${owner} belum terdaftar. Login dulu di https://ayakasync.biz.id`);
                try {
                    const r = await claimStock(sql, u, qty, 'api');
                    return send(res, 200, { message: `Berhasil mengambil ${r.received} akun premium dari stok`,
                        result: { accounts: r.accounts, requested: r.requested, received: r.received, limit_used: r.limit_used, remaining_limit: r.user?.remainingLimit ?? r.user?.remaining_limit ?? null, stock_left: r.stock_left, owner, time_ms: Date.now() - t0 } });
                } catch (e) {
                    if ([400, 401, 403, 409].includes(e.code)) return fail(res, e.code, e.message, { result: e.extra || null });
                    throw e;
                }
            }
            case 'am/bulk':
            case 'bulk': {
                if (req.method !== 'POST') return fail(res, 405, 'Gunakan method POST');
                const { orderId } = getBody(req);
                if (!orderId) return fail(res, 400, 'Field "orderId" wajib diisi');
                const data = await bulkGenerate(String(orderId));
                if (!data || data.status === false) return fail(res, 502, data?.error || data?.message || 'Bulk generator gagal', { upstream: data || null });
                return send(res, 200, { message: 'Bulk akun berhasil dibuat', result: data.result ?? data, time_ms: Date.now() - t0 });
            }
            default:
                if (REST_ROUTERS[route]) {
                    if (!['GET', 'POST'].includes(req.method)) return fail(res, 405, 'Gunakan method GET atau POST');
                    return await runRouter(REST_ROUTERS[route], route, req, res, t0);
                }
                return fail(res, 404, `Endpoint "/${route}" tidak ditemukan. Lihat GET /api/v1/status`);
        }
    } catch (e) {
        console.error('API v1 error:', e);
        const code = [400, 401, 403, 404, 409, 429, 502, 503].includes(e.code) ? e.code : 500;
        return fail(res, code, e.message || 'Internal server error');
    }
}
