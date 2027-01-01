import { neon } from '@neondatabase/serverless';
import { ensureSiteTables, getMaintenance, setMaintenance, registerUniqueVisitor, getTotalVisits, getStat, isHuman, turnstileEnabled, verifyTurnstileToken } from './_lib/guard.js';
import crypto from 'node:crypto';
import { fluxpayEnabled, createQrisCharge, getTransaction, cancelTransaction, mapStatus } from './_lib/fluxpay.js';
import { stockCounts, addStock, listStock, deleteStock, releaseStock, myStock, claimStock, stockPub, STOCK_MAX_CLAIM } from './_lib/amstock.js';
import { ensureAccountTables, authWithPassword, me, logout, mySessions, revokeSession, consumeLimit, myBills, getSession, applyPlan, publicUser, sweepExpired, PLAN_DEF, updateProfile, getAvatar, getCover, claimStarter, claimPaidOrders, sweepIdleFree } from './_lib/account.js';

const sql = process.env.NEON_DATABASE_URL ? neon(process.env.NEON_DATABASE_URL) : null;
let tablesInitialized = false;

// IP disamarkan (oktet terakhir disembunyikan) sebelum disimpan
function maskIp(ip) {
    ip = String(ip || '').trim();
    if (!ip) return null;
    if (ip.includes(':')) return ip.split(':').slice(0, 3).join(':') + ':****';
    const p = ip.split('.');
    return p.length === 4 ? `${p[0]}.${p[1]}.${p[2]}.***` : null;
}
function decodeHdr(v) { try { return decodeURIComponent(String(v || '')).slice(0, 60) || null; } catch (e) { return String(v || '').slice(0, 60) || null; } }

async function ensureTables() {
    if (!sql || tablesInitialized) return;

    await sql`CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        user_id TEXT UNIQUE NOT NULL,
        username TEXT NOT NULL,
        email TEXT NOT NULL,
        plan TEXT NOT NULL DEFAULT 'free',
        remaining_limit INTEGER NOT NULL DEFAULT 0,
        max_limit INTEGER NOT NULL DEFAULT 0,
        has_claimed_free BOOLEAN NOT NULL DEFAULT FALSE,
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at BIGINT NOT NULL,
        updated_at BIGINT NOT NULL
    )`;
    await sql`CREATE TABLE IF NOT EXISTS sessions (
        id SERIAL PRIMARY KEY,
        session_id TEXT UNIQUE NOT NULL,
        user_id TEXT REFERENCES users(user_id) ON DELETE SET NULL,
        email TEXT,
        username TEXT,
        login_at BIGINT NOT NULL,
        logout_at BIGINT,
        last_seen BIGINT NOT NULL,
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        ip_address TEXT,
        user_agent TEXT
    )`;
    await sql`CREATE TABLE IF NOT EXISTS activations (
        id SERIAL PRIMARY KEY,
        user_email TEXT NOT NULL,
        package_type TEXT NOT NULL,
        timestamp BIGINT NOT NULL,
        date_string TEXT,
        sender_id TEXT,
        session_id TEXT,
        user_id TEXT,
        status TEXT NOT NULL DEFAULT 'success',
        notes TEXT
    )`;
    await sql`CREATE TABLE IF NOT EXISTS reports (
        id SERIAL PRIMARY KEY,
        category TEXT NOT NULL,
        description TEXT NOT NULL,
        timestamp BIGINT NOT NULL,
        date_string TEXT,
        sender_id TEXT,
        user_email TEXT,
        session_id TEXT,
        status TEXT NOT NULL DEFAULT 'open',
        admin_notes TEXT
    )`;
    await sql`CREATE TABLE IF NOT EXISTS visitors (
        visitor_id TEXT PRIMARY KEY,
        last_seen BIGINT NOT NULL,
        first_seen BIGINT NOT NULL DEFAULT 0,
        user_email TEXT,
        user_agent TEXT
    )`;
    // Kolom tambahan untuk daftar pengunjung real-time di Admin Panel
    await sql`ALTER TABLE visitors ADD COLUMN IF NOT EXISTS username TEXT`;
    await sql`ALTER TABLE visitors ADD COLUMN IF NOT EXISTS user_plan TEXT`;
    await sql`ALTER TABLE visitors ADD COLUMN IF NOT EXISTS page TEXT`;
    await sql`ALTER TABLE visitors ADD COLUMN IF NOT EXISTS ip_masked TEXT`;
    await sql`ALTER TABLE visitors ADD COLUMN IF NOT EXISTS country TEXT`;
    await sql`ALTER TABLE visitors ADD COLUMN IF NOT EXISTS city TEXT`;
    await sql`ALTER TABLE visitors ADD COLUMN IF NOT EXISTS hits INTEGER NOT NULL DEFAULT 0`;
    await sql`CREATE INDEX IF NOT EXISTS idx_visitors_last_seen ON visitors(last_seen DESC)`;
    await sql`CREATE TABLE IF NOT EXISTS uptime (
        id SERIAL PRIMARY KEY,
        check_at BIGINT NOT NULL,
        status TEXT NOT NULL DEFAULT 'up',
        response_ms INTEGER DEFAULT 0,
        app_version TEXT,
        node_version TEXT,
        region TEXT
    )`;
    await sql`CREATE TABLE IF NOT EXISTS payments (
        id SERIAL PRIMARY KEY,
        user_email TEXT NOT NULL,
        plan_key TEXT NOT NULL,
        plan_label TEXT NOT NULL,
        amount TEXT NOT NULL,
        proof_url TEXT,
        status TEXT NOT NULL DEFAULT 'pending',
        timestamp BIGINT NOT NULL,
        date_string TEXT,
        session_id TEXT,
        notes TEXT
    )`;
    await sql`CREATE TABLE IF NOT EXISTS vouchers (
        id SERIAL PRIMARY KEY,
        code TEXT UNIQUE NOT NULL,
        plan_key TEXT NOT NULL,
        max_limit INTEGER NOT NULL,
        used BOOLEAN NOT NULL DEFAULT FALSE,
        used_by TEXT,
        used_at BIGINT,
        created_at BIGINT NOT NULL
    )`;

    // Indexes
    // Kolom tambahan untuk sistem pesanan Plan (Order ID AYS.)
    await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS order_id TEXT`;
    await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS plan_limit INTEGER`;
    await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS amount_num INTEGER`;
    await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS expires_at BIGINT`;
    await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS updated_at BIGINT`;
    await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS applied BOOLEAN NOT NULL DEFAULT FALSE`;
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id) WHERE order_id IS NOT NULL`;
    await sql`CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_sessions_active ON sessions(is_active, last_seen)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_activations_timestamp ON activations(timestamp DESC)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_reports_timestamp ON reports(timestamp DESC)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_uptime_check_at ON uptime(check_at DESC)`;

    // Kode diskon (dibuat admin, dipakai saat membuat pesanan QRIS)
    await sql`CREATE TABLE IF NOT EXISTS ratings (
        user_id TEXT PRIMARY KEY,
        username TEXT,
        stars INT NOT NULL,
        comment TEXT,
        created_at BIGINT NOT NULL,
        updated_at BIGINT NOT NULL
    )`;
    await sql`CREATE INDEX IF NOT EXISTS idx_ratings_updated ON ratings(updated_at DESC)`;
    await sql`CREATE TABLE IF NOT EXISTS discount_codes (
        code TEXT PRIMARY KEY,
        amount INTEGER NOT NULL,
        created_at BIGINT NOT NULL,
        expires_at BIGINT NOT NULL,
        used BOOLEAN NOT NULL DEFAULT FALSE,
        used_by TEXT,
        used_at BIGINT,
        order_id TEXT
    )`;
    await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS discount_code TEXT`;
    await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS discount_amount INTEGER`;
    await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS user_hidden BOOLEAN NOT NULL DEFAULT FALSE`;
    // Payment gateway FluxPay (QRIS dinamis dari server)
    await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS gateway TEXT`;
    await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS gateway_trx_id TEXT`;
    await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS qr_string TEXT`;
    await sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS paid_at BIGINT`;
    // Kode AYK-E3ZN8P: berlaku 2 hari (sampai Minggu 20 Des 2026 22:22 WITA)
    await sql`INSERT INTO discount_codes (code, amount, created_at, expires_at)
        VALUES ('AYK-E3ZN8P', 5000, 1797603720000, 1797776520000)
        ON CONFLICT (code) DO UPDATE SET expires_at = 1797776520000`;

    await ensureAccountTables(sql);
    tablesInitialized = true;
}


// ---------- Pesanan / Order ----------
// Kredensial admin: utama dari database (site_settings.admin_credentials, password di-hash scrypt,
// bisa diganti lewat action adminSetCredentials). Env ADMIN_USER/ADMIN_PASS hanya dipakai bila belum ada di DB.
const ENV_ADMIN_USER = (process.env.ADMIN_USER || 'OLPI STORE').toUpperCase();
const ENV_ADMIN_PASS = process.env.ADMIN_PASS || 'AYAKA12';
let adminCreds = { loaded: false, row: null, at: 0, error: false };
const verifiedPass = new Map();   // cache hasil verifikasi scrypt (per instance)
async function loadAdminCreds(force = false) {
    if (!force && adminCreds.loaded && Date.now() - adminCreds.at < 30000) return adminCreds;
    try {
        const r = await sql`SELECT value FROM site_settings WHERE key = 'admin_credentials'`;
        const row = r.length ? JSON.parse(r[0].value) : null;
        if (JSON.stringify(row) !== JSON.stringify(adminCreds.row)) verifiedPass.clear();
        adminCreds = { loaded: true, row, at: Date.now(), error: false };
    } catch (e) {
        console.error('loadAdminCreds', e.message);
        adminCreds = { ...adminCreds, loaded: true, at: Date.now(), error: true, errorMsg: e.message };
    }
    return adminCreds;
}
function hashAdminPass(pass, salt) { return crypto.scryptSync(String(pass), Buffer.from(salt, 'hex'), 32).toString('hex'); }
function checkAdminPass(pass, row) {
    const k = row.hash + ':' + crypto.createHash('sha256').update(String(pass)).digest('hex');
    if (verifiedPass.has(k)) return verifiedPass.get(k);
    const a = Buffer.from(hashAdminPass(pass, row.salt), 'hex'), b = Buffer.from(row.hash, 'hex');
    const ok = a.length === b.length && crypto.timingSafeEqual(a, b);
    if (verifiedPass.size > 50) verifiedPass.clear();
    verifiedPass.set(k, ok);
    return ok;
}
// Sensor nama & email untuk feed publik aktivasi
function maskPart(t, keep = 2) {
    const c = [...String(t || '')];
    if (c.length <= 1) return c.join('') + '***';
    if (c.length <= keep + 1) return c[0] + '*'.repeat(Math.max(2, c.length - 1));
    return c.slice(0, keep).join('') + '*'.repeat(Math.min(5, c.length - keep - 1)) + c[c.length - 1];
}
function maskName(n) {
    const w = String(n || '').trim().split(/\s+/).filter(Boolean).slice(0, 2);
    return w.length ? w.map(x => maskPart(x, 2)).join(' ') : 'Pengguna';
}
function maskEmail(e) {
    const [u, d = ''] = String(e || '').trim().toLowerCase().split('@');
    if (!u) return '***';
    return maskPart(u, 2) + (d ? '@' + d : '');
}
function isAdmin(data) {
    const user = String(data?.adminUser || '').trim().toUpperCase();
    const pass = String(data?.adminPass || '');
    if (!user || !pass) return false;
    const row = adminCreds.row;
    if (row?.user && row?.hash && row?.salt) return user === String(row.user).toUpperCase() && checkAdminPass(pass, row);
    if (adminCreds.error) return false;   // DB gagal dibaca: tolak, jangan jatuh ke kredensial lama
    return user === ENV_ADMIN_USER && pass === ENV_ADMIN_PASS;
}
// Format kode diskon: AYK-XXXXX untuk kode otomatis (strip & spasi opsional saat diketik user).
// Kode manual buatan admin bebas tanpa awalan AYK: 4-16 huruf/angka, disimpan apa adanya (huruf besar).
function normDiscount(c) {
    const raw = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (/^AYK[A-Z0-9]{4,12}$/.test(raw)) return 'AYK-' + raw.slice(3);
    if (/^[A-Z0-9]{4,16}$/.test(raw)) return raw;
    return '';
}
function newDiscountCode() {
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    const b = crypto.randomBytes(6);
    for (let i = 0; i < 6; i++) out += abc[b[i] % abc.length];
    return 'AYK-' + out;
}
// Cari kode yang masih bisa dipakai user ini (belum dipakai, atau dipakai dia sendiri di pesanan yang belum lunas)
async function findUsableDiscount(code, email) {
    const r = await sql`SELECT d.* FROM discount_codes d
        LEFT JOIN payments p ON p.order_id = d.order_id
        WHERE d.code = ${code} AND d.expires_at > ${Date.now()}
          AND (d.used = FALSE OR (lower(d.used_by) = ${email} AND (p.order_id IS NULL OR (p.status IN ('pending', 'expired', 'cancelled') AND p.applied = FALSE))))
        LIMIT 1`;
    return r[0] || null;
}
async function discountError(code) {
    const r = await sql`SELECT * FROM discount_codes WHERE code = ${code} LIMIT 1`;
    if (!r.length) return 'Kode diskon tidak ditemukan';
    if (Number(r[0].expires_at) <= Date.now()) return 'Kode diskon sudah kedaluwarsa';
    return 'Kode diskon sudah dipakai';
}
// Order ID pembayaran Plan: AYS.xxxx (GPA khusus order Alight Motion Premium)
const ORDER_RE = /^AYS\.[A-Z0-9]{6,24}$/;
function orderRow(r) {
    if (!r) return null;
    return {
        orderId: r.order_id, email: r.user_email, planKey: r.plan_key, planLabel: r.plan_label,
        amount: r.amount, amountNum: r.amount_num == null ? null : Number(r.amount_num),
        limit: r.plan_limit == null ? null : Number(r.plan_limit), status: r.status,
        applied: Boolean(r.applied), createdAt: Number(r.timestamp), expiresAt: r.expires_at == null ? null : Number(r.expires_at),
        updatedAt: r.updated_at == null ? null : Number(r.updated_at), dateString: r.date_string, notes: r.notes,
        discountCode: r.discount_code || null, discountAmount: r.discount_amount == null ? null : Number(r.discount_amount),
        gateway: r.gateway || null, qrString: r.qr_string || null, paidAt: r.paid_at == null ? null : Number(r.paid_at)
    };
}

// Sinkron status pesanan FluxPay (cek langsung ke gateway). Lunas hanya bila nominal cocok.
async function syncFluxpayOrder(row) {
    if (!row || row.gateway !== 'fluxpay' || !row.gateway_trx_id || !['pending', 'waiting'].includes(row.status) || !fluxpayEnabled()) return row;
    let trx;
    try { trx = await getTransaction(row.gateway_trx_id); } catch (e) { console.error('fluxpay status', row.order_id, e.message); return row; }
    let st = mapStatus(trx?.status);
    if (st === 'paid' && Number(trx.amount) !== Number(row.amount_num)) { console.error('fluxpay amount mismatch', row.order_id, trx.amount, row.amount_num); return row; }
    if (st === row.status || st === 'pending') return row;
    const now = Date.now();
    const paidAt = st === 'paid' ? (Date.parse(trx.paid_at || '') || now) : null;
    const r = await sql`UPDATE payments SET status = ${st}, updated_at = ${now}, paid_at = COALESCE(paid_at, ${paidAt})
        WHERE order_id = ${row.order_id} AND status IN ('pending', 'waiting') RETURNING *`;
    return r[0] || row;
}
export { syncFluxpayOrder };

// Cron harian Vercel (GET /api/db?action=cronIdleSweep) → Auto Account Cleaner.
// Bila env CRON_SECRET diisi, Vercel mengirim header Authorization: Bearer <CRON_SECRET>.
async function handleCron(req, res) {
    const secret = process.env.CRON_SECRET;
    const auth = String(req.headers?.authorization || '');
    const ua = String(req.headers?.['user-agent'] || '');
    const okAuth = secret ? auth === `Bearer ${secret}` : ua.startsWith('vercel-cron');
    if (!okAuth) return res.status(401).json({ success: false, error: 'Unauthorized' });
    if (!sql) return res.status(503).json({ error: 'Database not configured' });
    try {
        await ensureTables(); await ensureSiteTables();
        const r = await sweepIdleFree(sql, { force: !!secret });
        return res.status(200).json({ success: true, ...r });
    } catch (e) { return res.status(500).json({ success: false, error: e.message }); }
}

export default async function handler(req, res) {
    if (req.method === 'GET' && String(req.query?.action || '') === 'cronIdleSweep') return handleCron(req, res);
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    if (!sql) return res.status(503).json({ error: 'Database not configured' });

    try { await ensureTables(); } catch (e) { return res.status(500).json({ error: 'Schema init failed', detail: e.message }); }

    const { action, data = {} } = req.body || {};
    const now = Date.now();

    // ---------- Status situs, maintenance & verifikasi ----------
    try { await ensureSiteTables(); } catch (e) { return res.status(500).json({ error: 'Site table init failed', detail: e.message }); }
    // Auto Account Cleaner cadangan (selain cron): jalan maksimal 1x / 6 jam, tidak menggagalkan request
    if (action === 'getSiteStatus' || action === 'getActivationFeed') { try { await sweepIdleFree(sql); } catch (e) { console.error('idle sweep', e.message); } }
    const PUBLIC_ACTIONS = ['getSiteStatus', 'leavePresence', 'updatePresence', 'getActiveVisitors', 'recordUptime', 'getUptimeStats'];
    await loadAdminCreds();
    const admin = isAdmin(data);
    if (!admin && !PUBLIC_ACTIONS.includes(action) && !action?.startsWith('admin')) {
        if (!(await isHuman(req))) return res.status(403).json({ success: false, human: false, error: 'Verifikasi Cloudflare diperlukan. Muat ulang halaman.' });
        const m = await getMaintenance().catch(() => ({ enabled: false }));
        if (m.enabled) return res.status(503).json({ success: false, maintenance: true, error: m.message || 'Website sedang maintenance.' });
    }

    try {
        switch (action) {
            // ---------- SITE STATUS ----------
            case 'getSiteStatus': {
                res.setHeader('Cache-Control', 'no-store');
                const [m, totalVisits] = await Promise.all([getMaintenance(), getTotalVisits()]);
                return res.status(200).json({ success: true, maintenance: m.enabled, maintenanceMessage: m.message, maintenanceUpdatedAt: m.updatedAt, totalVisits, serverTime: now });
            }
            case 'registerVisit': {
                // +1 hanya untuk perangkat yang belum pernah berkunjung (unik per perangkat)
                res.setHeader('Cache-Control', 'no-store');
                const r = await registerUniqueVisitor(req, res, data.visitorId);
                return res.status(200).json({ success: true, ...r });
            }
            case 'adminSetMaintenance': {
                if (!admin) return res.status(401).json({ success: false, error: 'Akses admin ditolak' });
                const m = await setMaintenance(Boolean(data.enabled), data.message || '');
                return res.status(200).json({ success: true, maintenance: m.enabled, maintenanceMessage: m.message, maintenanceUpdatedAt: m.updatedAt });
            }

            // ---------- USERS ----------
            case 'upsertUser': {
                // Plan & limit TIDAK bisa diubah dari browser. Hanya nama pengguna milik sesi aktif.
                const sess = await getSession(sql, req);
                if (!sess || sess.ended) return res.status(401).json({ success: false, loggedIn: false, error: 'Sesi tidak aktif' });
                if (data.username) await sql`UPDATE users SET username = ${String(data.username).slice(0, 40)}, updated_at = ${now} WHERE user_id = ${sess.user.user_id}`;
                return res.status(200).json({ success: true });
            }

            // ---------- AUTH / SESI REAL-TIME ----------
            case 'login': {
                // Login / Daftar: wajib lolos Cloudflare Turnstile + sandi
                if (await turnstileEnabled()) {
                    const token = String(data.turnstileToken || '');
                    if (!token) return res.status(403).json({ success: false, human: false, error: 'Selesaikan verifikasi Cloudflare dulu' });
                    const ip = String(req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim();
                    const v = await verifyTurnstileToken(token, ip).catch(() => ({ success: false }));
                    if (!v.success) return res.status(403).json({ success: false, human: false, error: 'Verifikasi Cloudflare gagal, coba lagi' });
                }
                const r = await authWithPassword(sql, req, res, data);
                return res.status(r.status).json(r.body);
            }
            case 'me':            { res.setHeader('Cache-Control', 'no-store'); const r = await me(sql, req, res); try { await sweepIdleFree(sql); } catch (e) { console.error('idle sweep', e.message); } return res.status(r.status).json(r.body); }
            case 'logout':        { const r = await logout(sql, req, res, data); return res.status(r.status).json(r.body); }
            case 'mySessions':    { res.setHeader('Cache-Control', 'no-store'); const r = await mySessions(sql, req); return res.status(r.status).json(r.body); }
            case 'revokeSession': { const r = await revokeSession(sql, req, data); return res.status(r.status).json(r.body); }
            case 'consumeLimit':  { const r = await consumeLimit(sql, req, data); return res.status(r.status).json(r.body); }
            case 'updateProfile': { const r = await updateProfile(sql, req, data); return res.status(r.status).json(r.body); }
            case 'getAvatar':     { res.setHeader('Cache-Control', 'no-store'); const r = await getAvatar(sql, req); return res.status(r.status).json(r.body); }
            case 'getCover':      { res.setHeader('Cache-Control', 'no-store'); const r = await getCover(sql, req); return res.status(r.status).json(r.body); }
            case 'claimStarter':  { const r = await claimStarter(sql, req); return res.status(r.status).json(r.body); }
            case 'myBills':       { res.setHeader('Cache-Control', 'no-store'); const r = await myBills(sql, req); return res.status(r.status).json(r.body); }

            case 'getUsers': {
                await sweepExpired(sql);
                const rows = await sql`SELECT user_id, username, email, plan, remaining_limit, max_limit, has_claimed_free, plan_started_at, plan_expires_at, created_at, updated_at
                    FROM users ORDER BY updated_at DESC LIMIT 100`;
                return res.status(200).json({ rows: rows.map(r => ({ ...r, created_at: Number(r.created_at), updated_at: Number(r.updated_at),
                    plan_started_at: r.plan_started_at == null ? null : Number(r.plan_started_at), plan_expires_at: r.plan_expires_at == null ? null : Number(r.plan_expires_at) })) });
            }
            case 'getUserByEmail': {
                const rows = await sql`SELECT * FROM users WHERE email = ${data.email} LIMIT 1`;
                const u = rows?.[0] ? { ...rows[0] } : null;
                if (u) delete u.password_hash; // hash sandi tidak pernah dikirim ke browser
                return res.status(200).json({ user: u });
            }

            // ---------- SESSIONS ----------
            case 'startSession': {
                await sql`INSERT INTO sessions (session_id, user_id, email, username, login_at, last_seen, is_active, ip_address, user_agent)
                    VALUES (${data.sessionId}, ${data.userId || null}, ${data.email || null}, ${data.username || null}, ${now}, ${now}, TRUE, ${data.ip || null}, ${data.userAgent || null})
                    ON CONFLICT (session_id) DO UPDATE SET last_seen = ${now}, is_active = TRUE`;
                return res.status(200).json({ success: true });
            }
            case 'endSession': {
                await sql`UPDATE sessions SET is_active = FALSE, logout_at = ${now}, last_seen = ${now}
                    WHERE session_id = ${data.sessionId}`;
                return res.status(200).json({ success: true });
            }
            case 'heartbeatSession': {
                await sql`UPDATE sessions SET last_seen = ${now}
                    WHERE session_id = ${data.sessionId} AND is_active = TRUE`;
                return res.status(200).json({ success: true });
            }
            case 'getActiveSessions': {
                const cutoff = now - 5 * 60000;
                const rows = await sql`SELECT session_id, user_id, email, username, login_at, last_seen
                    FROM sessions WHERE is_active = TRUE AND last_seen > ${cutoff}
                    ORDER BY last_seen DESC LIMIT 50`;
                return res.status(200).json({ rows: rows.map(r => ({ ...r, login_at: Number(r.login_at), last_seen: Number(r.last_seen) })) });
            }
            case 'getSessionHistory': {
                const rows = await sql`SELECT session_id, email, username, login_at, logout_at, is_active
                    FROM sessions ORDER BY login_at DESC LIMIT 100`;
                return res.status(200).json({ rows: rows.map(r => ({ ...r, login_at: Number(r.login_at), logout_at: r.logout_at ? Number(r.logout_at) : null })) });
            }

            // ---------- ACTIVATIONS ----------
            case 'addActivation': {
                await sql`INSERT INTO activations (user_email, package_type, timestamp, date_string, sender_id, session_id, user_id, status, notes)
                    VALUES (${data.user}, ${data.type}, ${data.timestamp}, ${data.dateString}, ${data.sender_id || 'anon'}, ${data.session_id || null}, ${data.user_id || null}, ${data.status || 'success'}, ${data.notes || null})`;
                return res.status(200).json({ success: true });
            }
            case 'getActivationDistribution': {
                // Distribusi status aktivasi: berhasil (riwayat aktivasi) vs gagal (dicatat server)
                res.setHeader('Cache-Control', 'no-store');
                const [c, failed] = await Promise.all([
                    sql`SELECT COUNT(*)::int AS n FROM activations WHERE COALESCE(status, 'success') = 'success'`,
                    getStat('act_failed')
                ]);
                const success = Number(c[0].n) || 0;
                return res.status(200).json({ success: true, ok: success, failed, total: success + failed });
            }
            case 'getActivationFeed': {
                // Feed publik "baru aktivasi Premium": nama & email disensor di server
                res.setHeader('Cache-Control', 'no-store');
                const since = Number(data.sinceId);
                if (!Number.isFinite(since) || since < 0) {
                    const t = await sql`SELECT COALESCE(MAX(id), 0) AS id FROM activations`;
                    return res.status(200).json({ success: true, lastId: Number(t[0].id), items: [] });
                }
                const rows = await sql`SELECT a.id, a.user_email, a.package_type, a.timestamp,
                        COALESCE(NULLIF(u.username, ''), NULLIF(s.username, '')) AS name
                    FROM activations a
                    LEFT JOIN sessions s ON s.session_id = a.sender_id
                    LEFT JOIN users u ON u.user_id = s.user_id
                    WHERE a.id > ${since} AND COALESCE(a.status, 'success') = 'success'
                    ORDER BY a.id ASC LIMIT 5`;
                const lastId = rows.length ? Number(rows[rows.length - 1].id) : since;
                return res.status(200).json({ success: true, lastId, items: rows.map(r => ({
                    id: Number(r.id), name: maskName(r.name), account: maskEmail(r.user_email),
                    type: r.package_type, timestamp: Number(r.timestamp)
                })) });
            }
            case 'getPlanFeed': {
                // Feed publik "baru beli Plan" (Pro / Enterprise / Max / Ultimate / Tambah Limit, via QRIS atau voucher).
                // Sumber: tabel bills (1 baris per pembelian = cycle_index 1), plan Free/Starter tidak ikut. Nama & email disensor.
                res.setHeader('Cache-Control', 'no-store');
                await ensureAccountTables(sql);
                const since = Number(data.sinceId);
                if (!Number.isFinite(since) || since < 0) {
                    const t = await sql`SELECT COALESCE(MAX(id), 0) AS id FROM bills`;
                    return res.status(200).json({ success: true, lastId: Number(t[0].id), items: [] });
                }
                const rows = await sql`SELECT b.id, b.user_email, b.plan_key, b.plan_label, b.source, b.created_at,
                        NULLIF(u.username, '') AS name
                    FROM bills b
                    LEFT JOIN users u ON u.user_id = b.user_id
                    WHERE b.id > ${since} AND b.cycle_index = 1 AND b.plan_key <> 'free'
                        AND COALESCE(b.source, '') <> 'starter-claim' AND b.status = 'paid'
                    ORDER BY b.id ASC LIMIT 5`;
                const t = await sql`SELECT COALESCE(MAX(id), 0) AS id FROM bills WHERE id > ${since}`;
                // Enterprise/Ultimate membuat 12 bill sekaligus: lompati bill lanjutan, tapi jangan lewati pembelian yang belum terkirim
                const lastId = rows.length >= 5 ? Number(rows[rows.length - 1].id) : Math.max(since, Number(t[0].id) || 0);
                return res.status(200).json({ success: true, lastId, items: rows.map(r => ({
                    id: Number(r.id), name: maskName(r.name), account: maskEmail(r.user_email),
                    plan: r.plan_key, label: (PLAN_DEF[r.plan_key]?.label) || r.plan_label,
                    via: String(r.source || '').startsWith('voucher') ? 'Voucher' : (r.source === 'qris' ? 'QRIS' : ''),
                    timestamp: Number(r.created_at)
                })) });
            }
            case 'getActivations': {
                const rows = await sql`SELECT user_email AS "user", package_type AS "type", timestamp, date_string AS "dateString", sender_id, session_id, status
                    FROM activations ORDER BY timestamp DESC LIMIT 100`;
                return res.status(200).json({ rows: rows.map(r => ({ ...r, timestamp: Number(r.timestamp) })) });
            }

            // ---------- REPORTS ----------
            case 'addReport': {
                await sql`INSERT INTO reports (category, description, timestamp, date_string, sender_id, user_email, session_id, status)
                    VALUES (${data.category}, ${data.description}, ${data.timestamp}, ${data.date_string}, ${data.sender_id || 'Anonymous'}, ${data.user_email || null}, ${data.session_id || null}, ${data.status || 'open'})`;
                return res.status(200).json({ success: true });
            }
            case 'getReports': {
                const rows = await sql`SELECT category, description, timestamp, date_string, sender_id, user_email, status
                    FROM reports ORDER BY timestamp DESC LIMIT 50`;
                return res.status(200).json({ rows: rows.map(r => ({ ...r, timestamp: Number(r.timestamp) })) });
            }

            // ---------- VISITORS ----------
            case 'updatePresence': {
                const vid = String(data.visitorId || '').slice(0, 64);
                if (!/^[A-Za-z0-9-]{8,64}$/.test(vid)) return res.status(400).json({ success: false });
                // Nama & email diambil dari sesi login di server (tidak bisa dipalsukan dari browser)
                let uname = null, uemail = null, uplan = null;
                try {
                    const sess = await getSession(sql, req);
                    if (sess && !sess.ended && sess.user) { uname = sess.user.username || null; uemail = sess.user.email || null; uplan = sess.user.plan || null; }
                } catch (e) { /* tabel sesi belum ada / error: anggap tamu */ }
                const page = String(data.page || '').replace(/[^a-z0-9_-]/gi, '').slice(0, 24) || null;
                const ua = String(data.userAgent || req.headers?.['user-agent'] || '').slice(0, 300) || null;
                const ip = maskIp(String(req.headers?.['cf-connecting-ip'] || req.headers?.['x-forwarded-for'] || req.headers?.['x-real-ip'] || '').split(',')[0]);
                const country = decodeHdr(req.headers?.['x-vercel-ip-country']);
                const city = decodeHdr(req.headers?.['x-vercel-ip-city']);
                await sql`INSERT INTO visitors (visitor_id, last_seen, first_seen, user_email, user_agent, username, user_plan, page, ip_masked, country, city, hits)
                    VALUES (${vid}, ${now}, ${now}, ${uemail}, ${ua}, ${uname}, ${uplan}, ${page}, ${ip}, ${country}, ${city}, 1)
                    ON CONFLICT (visitor_id) DO UPDATE SET last_seen = ${now},
                        first_seen = CASE WHEN visitors.first_seen = 0 THEN ${now} ELSE visitors.first_seen END,
                        user_email = COALESCE(${uemail}, visitors.user_email),
                        username = COALESCE(${uname}, visitors.username),
                        user_plan = COALESCE(${uplan}, visitors.user_plan),
                        user_agent = COALESCE(${ua}, visitors.user_agent),
                        page = COALESCE(${page}, visitors.page),
                        ip_masked = COALESCE(${ip}, visitors.ip_masked),
                        country = COALESCE(${country}, visitors.country),
                        city = COALESCE(${city}, visitors.city),
                        hits = visitors.hits + 1`;
                return res.status(200).json({ success: true });
            }
            case 'adminListVisitors': {
                // Daftar pengunjung untuk Admin Panel.
                // mode "all": semua pengunjung unik (sama dengan angka Total Pengunjung) + status online masing-masing.
                // mode "online": yang sedang membuka website (terlihat dalam 45 detik terakhir, ping tiap 15 detik).
                if (!admin) return res.status(401).json({ success: false, error: 'Akses admin ditolak' });
                res.setHeader('Cache-Control', 'no-store');
                const onlineCut = now - 45000;
                const mode = data.mode === 'online' ? 'online' : 'all';
                const total = await getTotalVisits(); // memastikan tabel site_visitors ada
                // Nama pengunjung lama (sebelum presence mencatat nama) dicocokkan dari riwayat login:
                // 1) sidik jari IP + user agent sama dengan sesi login (fp), 2) user agent persis sama (ua, perkiraan).
                const rows = mode === 'online'
                    ? await sql`WITH sfp AS (
                                SELECT DISTINCT ON (fp) fp, user_id, username, email, ip_address FROM (
                                    SELECT left(encode(sha256(convert_to(COALESCE(ip_address, '') || '|' || COALESCE(user_agent, ''), 'UTF8')), 'hex'), 32) AS fp,
                                           user_id, username, email, ip_address, last_seen FROM sessions) x
                                ORDER BY fp, last_seen DESC),
                            sua AS (SELECT DISTINCT ON (user_agent) user_agent, user_id, username, email, ip_address FROM sessions
                                WHERE COALESCE(user_agent, '') <> '' ORDER BY user_agent, last_seen DESC)
                            SELECT v.visitor_id, v.last_seen, COALESCE(NULLIF(s.first_seen, 0), NULLIF(v.first_seen, 0), v.last_seen) AS first_seen,
                                COALESCE(v.user_agent, s.user_agent) AS ua, v.page, v.ip_masked, v.country, v.city,
                                COALESCE(s.hits, 1) AS visits, v.last_seen AS p_last,
                                v.username AS v_name, v.user_email AS v_email, v.user_plan AS v_plan,
                                uu.username AS u_name, uu.email AS u_email, uu.plan AS u_plan,
                                f.username AS f_name, f.email AS f_email, a.username AS a_name, a.email AS a_email,
                                COALESCE(f.ip_address, a.ip_address) AS sess_ip, (f.fp IS NOT NULL) AS by_fp
                            FROM visitors v
                            LEFT JOIN site_visitors s ON s.visitor_id = v.visitor_id
                            LEFT JOIN sfp f ON f.fp = s.fingerprint
                            LEFT JOIN sua a ON a.user_agent = COALESCE(v.user_agent, s.user_agent)
                            LEFT JOIN users uu ON uu.user_id = COALESCE(f.user_id, a.user_id)
                            WHERE v.last_seen > ${onlineCut} ORDER BY v.last_seen DESC LIMIT 300`
                    : await sql`WITH sfp AS (
                                SELECT DISTINCT ON (fp) fp, user_id, username, email, ip_address FROM (
                                    SELECT left(encode(sha256(convert_to(COALESCE(ip_address, '') || '|' || COALESCE(user_agent, ''), 'UTF8')), 'hex'), 32) AS fp,
                                           user_id, username, email, ip_address, last_seen FROM sessions) x
                                ORDER BY fp, last_seen DESC),
                            sua AS (SELECT DISTINCT ON (user_agent) user_agent, user_id, username, email, ip_address FROM sessions
                                WHERE COALESCE(user_agent, '') <> '' ORDER BY user_agent, last_seen DESC)
                            SELECT s.visitor_id, GREATEST(s.last_seen, COALESCE(v.last_seen, 0)) AS last_seen, s.first_seen,
                                COALESCE(v.user_agent, s.user_agent) AS ua, v.page, v.ip_masked, v.country, v.city,
                                s.hits AS visits, COALESCE(v.last_seen, 0) AS p_last,
                                v.username AS v_name, v.user_email AS v_email, v.user_plan AS v_plan,
                                uu.username AS u_name, uu.email AS u_email, uu.plan AS u_plan,
                                f.username AS f_name, f.email AS f_email, a.username AS a_name, a.email AS a_email,
                                COALESCE(f.ip_address, a.ip_address) AS sess_ip, (f.fp IS NOT NULL) AS by_fp
                            FROM site_visitors s
                            LEFT JOIN visitors v ON v.visitor_id = s.visitor_id
                            LEFT JOIN sfp f ON f.fp = s.fingerprint
                            LEFT JOIN sua a ON a.user_agent = s.user_agent
                            LEFT JOIN users uu ON uu.user_id = COALESCE(f.user_id, a.user_id)
                            ORDER BY (COALESCE(v.last_seen, 0) > ${onlineCut}) DESC, GREATEST(s.last_seen, COALESCE(v.last_seen, 0)) DESC LIMIT 500`;
                const cnt = await sql`SELECT COUNT(*) FILTER (WHERE last_seen > ${onlineCut})::int AS online,
                        COUNT(*) FILTER (WHERE last_seen > ${onlineCut} AND user_email IS NOT NULL)::int AS online_users
                    FROM visitors`;
                return res.status(200).json({
                    success: true, serverTime: now, mode, total,
                    online: cnt?.[0]?.online ?? 0, onlineUsers: cnt?.[0]?.online_users ?? 0,
                    rows: rows.map(r => {
                        // Prioritas: nama dari presence (sesi aktif) > akun dari riwayat login (sidik jari) > user agent sama (perkiraan)
                        const live = r.v_name || null;
                        const matched = r.u_name || r.f_name || r.a_name || null;
                        const nameSrc = live ? 'live' : (matched ? (r.by_fp ? 'login' : 'guess') : null);
                        return {
                            id: String(r.visitor_id).slice(0, 8), lastSeen: Number(r.last_seen), firstSeen: Number(r.first_seen),
                            online: Number(r.p_last) > onlineCut,
                            name: live || matched, nameSrc,
                            email: r.v_email || r.u_email || r.f_email || r.a_email || null,
                            plan: r.v_plan || r.u_plan || null,
                            ua: r.ua || '', page: r.page || null, ip: r.ip_masked || maskIp(r.sess_ip) || null,
                            country: r.country || null, city: r.city || null, visits: Number(r.visits || 0)
                        };
                    })
                });
            }
            case 'leavePresence': {
                // Tandai offline (mundurkan 1 menit) tapi tetap muncul di riwayat 24 jam Admin Panel
                if (data.visitorId) await sql`UPDATE visitors SET last_seen = ${now - 60000} WHERE visitor_id = ${String(data.visitorId).slice(0, 64)} AND last_seen > ${now - 60000}`;
                return res.status(200).json({ success: true });
            }
            case 'getActiveVisitors': {
                // ping tiap 12 dtk → aktif bila terlihat dalam 30 dtk terakhir
                const cutoff = now - 45000;
                const rows = await sql`SELECT COUNT(*)::int AS count FROM visitors WHERE last_seen > ${cutoff}`;
                return res.status(200).json({ count: rows?.[0]?.count ?? 0 });
            }

            // ---------- UPTIME ----------
            case 'recordUptime': {
                await sql`INSERT INTO uptime (check_at, status, response_ms, app_version, node_version, region)
                    VALUES (${now}, 'up', ${data.responseMs || 0}, ${data.appVersion || '1.0.0'}, ${process.version}, ${process.env.VERCEL_REGION || 'unknown'})`;
                // Cleanup record >7 hari
                await sql`DELETE FROM uptime WHERE check_at < ${now - 7 * 86400000}`;
                return res.status(200).json({ success: true });
            }
            case 'getUptimeStats': {
                const since = now - 24 * 3600000;
                const rows = await sql`SELECT
                    COUNT(*)::int AS total,
                    SUM(CASE WHEN status = 'up' THEN 1 ELSE 0 END)::int AS up_count
                    FROM uptime WHERE check_at > ${since}`;
                const total = rows?.[0]?.total || 0;
                const upCount = rows?.[0]?.up_count || 0;
                const pct = total > 0 ? ((upCount / total) * 100).toFixed(1) : '100.0';
                return res.status(200).json({ total, upCount, uptimePercentage: pct });
            }

            // ---------- PAYMENTS ----------
            case 'addPayment': {
                await sql`INSERT INTO payments (user_email, plan_key, plan_label, amount, proof_url, status, timestamp, date_string, session_id, notes)
                    VALUES (${data.userEmail}, ${data.planKey}, ${data.planLabel}, ${data.amount}, ${data.proofUrl || null}, 'pending', ${now}, ${data.dateString || ''}, ${data.sessionId || null}, ${data.notes || null})`;
                return res.status(200).json({ success: true });
            }
            case 'getPayments': {
                const rows = await sql`SELECT user_email, plan_key, plan_label, amount, status, timestamp, date_string
                    FROM payments ORDER BY timestamp DESC LIMIT 50`;
                return res.status(200).json({ rows: rows.map(r => ({ ...r, timestamp: Number(r.timestamp) })) });
            }

            // ---------- ORDERS (QRIS dinamis) ----------
            case 'createOrder': {
                const id = String(data.orderId || '').toUpperCase();
                if (!ORDER_RE.test(id)) return res.status(400).json({ success: false, error: 'Order ID tidak valid' });
                const sess = await getSession(sql, req);
                if (!sess || sess.ended) return res.status(401).json({ success: false, loggedIn: false, error: 'Sesi login berakhir. Silakan login lagi.' });
                if (!PLAN_DEF[data.planKey] || data.planKey === 'free') return res.status(400).json({ success: false, error: 'Plan tidak valid' });
                data.userEmail = sess.user.email;
                // Harga dihitung di server; kode diskon divalidasi & dikunci ke pesanan ini
                const basePrice = Number(PLAN_DEF[data.planKey].price) || Number(data.amountNum) || 0;
                let amountNum = basePrice, dCode = null, dAmount = null;
                if (data.discountCode && data.planKey !== 'addon') {
                    const code = normDiscount(data.discountCode);
                    const email = String(sess.user.email || '').toLowerCase();
                    const d = code ? await findUsableDiscount(code, email) : null;
                    if (!d) return res.status(400).json({ success: false, discount: false, error: code ? await discountError(code) : 'Format kode diskon tidak valid' });
                    const claimed = await sql`UPDATE discount_codes SET used = TRUE, used_by = ${email}, used_at = ${now}, order_id = ${id}
                        WHERE code = ${code} AND (used = FALSE OR lower(used_by) = ${email}) RETURNING amount`;
                    if (!claimed.length) return res.status(409).json({ success: false, discount: false, error: 'Kode diskon sudah dipakai' });
                    dCode = code; dAmount = Number(claimed[0].amount) || 0;
                    amountNum = Math.max(1000, basePrice - dAmount);
                }
                const amountStr = 'Rp ' + amountNum.toLocaleString('id-ID');
                await sql`INSERT INTO payments (order_id, user_email, plan_key, plan_label, amount, amount_num, plan_limit, status, timestamp, expires_at, updated_at, date_string, session_id, notes, discount_code, discount_amount)
                    VALUES (${id}, ${data.userEmail}, ${data.planKey}, ${data.planLabel}, ${amountStr}, ${amountNum}, ${Number(data.limit) || null}, 'pending', ${now}, ${Number(data.expiresAt) || null}, ${now}, ${data.dateString || ''}, ${data.sessionId || null}, ${(data.notes || '') + (dCode ? ` · Diskon ${dCode} -Rp ${dAmount.toLocaleString('id-ID')}` : '') || null}, ${dCode}, ${dAmount})
                    ON CONFLICT (order_id) WHERE order_id IS NOT NULL DO NOTHING`;
                // QR lama milik user yang belum dibayar & belum dikirim bukti → expired
                if (data.replaceOrderId) {
                    const old = await sql`UPDATE payments SET status = 'expired', updated_at = ${now}
                        WHERE order_id = ${String(data.replaceOrderId).toUpperCase()} AND user_email = ${data.userEmail} AND status = 'pending'
                        RETURNING gateway, gateway_trx_id`;
                    if (old[0]?.gateway === 'fluxpay' && old[0].gateway_trx_id) cancelTransaction(old[0].gateway_trx_id).catch(() => {});
                }
                // Tagihan QRIS dibuat di server lewat FluxPay (bukan QR statis lagi)
                let charge;
                try {
                    charge = await createQrisCharge({
                        orderId: id, amount: amountNum,
                        description: `${PLAN_DEF[data.planKey].label} Ayaka Sync · ${id}`,
                        customer: { name: sess.user.username, email: sess.user.email },
                        metadata: { order_id: id, plan_key: data.planKey }
                    });
                } catch (e) {
                    // Gagal buat tagihan → batalkan pesanan & lepas kode diskon supaya bisa dipakai lagi
                    await sql`UPDATE payments SET status = 'cancelled', user_hidden = TRUE, updated_at = ${now} WHERE order_id = ${id}`;
                    if (dCode) await sql`UPDATE discount_codes SET used = FALSE, used_by = NULL, used_at = NULL, order_id = NULL WHERE code = ${dCode} AND order_id = ${id}`;
                    console.error('fluxpay charge', id, e.code, e.message);
                    const msg = e.code === 'not_configured' ? 'Pembayaran sedang tidak tersedia (gateway belum dikonfigurasi). Hubungi admin.'
                        : e.code === 'amount_not_supported' ? `Nominal ${amountStr} belum didukung QRIS gateway.`
                        : 'Gagal membuat tagihan QRIS: ' + e.message;
                    return res.status(e.httpStatus === 503 ? 503 : 502).json({ success: false, error: msg });
                }
                const qr = charge?.payment?.qr_string || '';
                const exp = Date.parse(charge?.expires_at || '') || (now + 30 * 60 * 1000);
                await sql`UPDATE payments SET gateway = 'fluxpay', gateway_trx_id = ${charge.id}, qr_string = ${qr}, expires_at = ${exp},
                    notes = ${'QRIS FluxPay' + (dCode ? ` · Diskon ${dCode} -Rp ${dAmount.toLocaleString('id-ID')}` : '')}, updated_at = ${now}
                    WHERE order_id = ${id}`;
                return res.status(200).json({ success: true, orderId: id, amountNum, amount: amountStr, discountCode: dCode, discountAmount: dAmount,
                    gateway: 'fluxpay', qrString: qr, expiresAt: exp, createdAt: now });
            }
            case 'checkDiscount': {
                const sess = await getSession(sql, req);
                if (!sess || sess.ended) return res.status(401).json({ success: false, loggedIn: false, error: 'Login dulu untuk memakai kode diskon' });
                const code = normDiscount(data.code);
                if (!code) return res.status(400).json({ success: false, error: 'Format kode diskon tidak valid (contoh: AYK-7KQ2MX atau JUMATBERKAH)' });
                const d = await findUsableDiscount(code, String(sess.user.email || '').toLowerCase());
                if (!d) return res.status(404).json({ success: false, error: await discountError(code) });
                return res.status(200).json({ success: true, code, amount: Number(d.amount), expiresAt: Number(d.expires_at) });
            }
            // ---------- RATING ----------
            case 'getRatings': {
                res.setHeader('Cache-Control', 'no-store');
                const [agg] = await sql`SELECT COUNT(*)::int AS total, COALESCE(AVG(stars), 0)::float AS avg,
                    COUNT(*) FILTER (WHERE stars = 5)::int AS s5, COUNT(*) FILTER (WHERE stars = 4)::int AS s4,
                    COUNT(*) FILTER (WHERE stars = 3)::int AS s3, COUNT(*) FILTER (WHERE stars = 2)::int AS s2,
                    COUNT(*) FILTER (WHERE stars = 1)::int AS s1 FROM ratings`;
                const recent = await sql`SELECT user_id, username, stars, comment, updated_at FROM ratings
                    ORDER BY updated_at DESC LIMIT 20`;
                const sess = await getSession(sql, req).catch(() => null);
                const myId = sess && !sess.ended ? sess.user.user_id : null;
                const mine = myId ? (await sql`SELECT stars, comment, updated_at FROM ratings WHERE user_id = ${myId}`)[0] : null;
                return res.status(200).json({
                    success: true, total: agg.total, avg: Math.round(agg.avg * 10) / 10,
                    dist: { 5: agg.s5, 4: agg.s4, 3: agg.s3, 2: agg.s2, 1: agg.s1 },
                    recent: recent.map(r => ({ id: admin ? r.user_id : undefined, name: r.username || 'Pengguna', stars: Number(r.stars), comment: r.comment || '', at: Number(r.updated_at), mine: r.user_id === myId })),
                    mine: mine ? { stars: Number(mine.stars), comment: mine.comment || '', at: Number(mine.updated_at) } : null,
                    loggedIn: !!myId
                });
            }
            case 'submitRating': {
                const sess = await getSession(sql, req);
                if (!sess || sess.ended) return res.status(401).json({ success: false, loggedIn: false, error: 'Login dulu untuk memberi rating' });
                const stars = Math.round(Number(data.stars));
                if (!(stars >= 1 && stars <= 5)) return res.status(400).json({ success: false, error: 'Pilih bintang 1 sampai 5' });
                const comment = String(data.comment || '').replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, 200);
                const u = sess.user;
                await sql`INSERT INTO ratings (user_id, username, stars, comment, created_at, updated_at)
                    VALUES (${u.user_id}, ${u.username || 'Pengguna'}, ${stars}, ${comment}, ${now}, ${now})
                    ON CONFLICT (user_id) DO UPDATE SET username = EXCLUDED.username, stars = EXCLUDED.stars,
                    comment = EXCLUDED.comment, updated_at = EXCLUDED.updated_at`;
                return res.status(200).json({ success: true, stars, comment });
            }
            case 'adminDeleteRating': {
                if (!admin) return res.status(403).json({ success: false, error: 'Khusus admin' });
                await sql`DELETE FROM ratings WHERE user_id = ${String(data.id || '')}`;
                return res.status(200).json({ success: true });
            }
            case 'adminLogin': {
                // Wajib lolos Cloudflare Turnstile setiap login admin
                if (await turnstileEnabled()) {
                    const token = String(data.turnstileToken || '');
                    if (!token) return res.status(403).json({ success: false, human: false, error: 'Selesaikan verifikasi Cloudflare dulu' });
                    const ip = String(req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim();
                    const v = await verifyTurnstileToken(token, ip).catch(() => ({ success: false }));
                    if (!v.success) return res.status(403).json({ success: false, human: false, error: 'Verifikasi Cloudflare gagal, coba lagi' });
                }
                if (!admin) return res.status(401).json({ success: false, error: 'Username atau Password Salah!' });
                return res.status(200).json({ success: true });
            }
            case 'adminCredStatus': {
                // Diagnostik tanpa data sensitif: sumber kredensial admin aktif
                const c = await loadAdminCreds(true);
                return res.status(200).json({ success: true, source: c.row?.hash ? 'database' : 'env', error: c.error ? (c.errorMsg || true) : false, user_set: !!c.row?.user, updated_at: c.row?.updated_at || null });
            }
            case 'adminSetCredentials': {
                // Ganti username & password admin (wajib kredensial admin saat ini)
                if (!admin) return res.status(401).json({ success: false, error: 'Username atau password admin saat ini salah' });
                const newUser = String(data.newUser || '').trim().replace(/\s+/g, ' ');
                const newPass = String(data.newPass || '');
                if (newUser.length < 3 || newUser.length > 40) return res.status(400).json({ success: false, error: 'Username baru harus 3-40 karakter' });
                if (newPass.length < 10 || newPass.length > 128) return res.status(400).json({ success: false, error: 'Password baru minimal 10 karakter' });
                if (!/[A-Za-z]/.test(newPass) || !/[0-9]/.test(newPass)) return res.status(400).json({ success: false, error: 'Password baru harus berisi huruf dan angka' });
                const salt = crypto.randomBytes(16).toString('hex');
                const val = JSON.stringify({ user: newUser.toUpperCase(), salt, hash: hashAdminPass(newPass, salt), updated_at: now });
                await sql`INSERT INTO site_settings (key, value, updated_at) VALUES ('admin_credentials', ${val}, ${now})
                    ON CONFLICT (key) DO UPDATE SET value = ${val}, updated_at = ${now}`;
                await loadAdminCreds(true);
                return res.status(200).json({ success: true, user: newUser.toUpperCase() });
            }
            case 'adminCreateDiscounts': {
                if (!admin) return res.status(401).json({ success: false, error: 'Akses admin ditolak' });
                const qty = Math.min(50, Math.max(1, parseInt(data.qty, 10) || 1));
                const amount = Math.min(14000, Math.max(1000, parseInt(data.amount, 10) || 5000));
                const days = Math.min(30, Math.max(1, parseInt(data.days, 10) || 2));
                const exp = now + days * 24 * 60 * 60 * 1000;
                // Mode manual: admin menentukan sendiri kodenya, tanpa awalan AYK-
                if (data.customCode != null && String(data.customCode).trim() !== '') {
                    const c = normDiscount(data.customCode);
                    if (!c) return res.status(400).json({ success: false, error: 'Kode manual harus 4-16 huruf/angka (contoh: JUMATBERKAH)' });
                    const r = await sql`INSERT INTO discount_codes (code, amount, created_at, expires_at) VALUES (${c}, ${amount}, ${now}, ${exp})
                        ON CONFLICT (code) DO NOTHING RETURNING code`;
                    if (!r.length) return res.status(409).json({ success: false, error: `Kode ${c} sudah ada, gunakan kode lain` });
                    return res.status(200).json({ success: true, codes: [c], amount, expiresAt: exp, manual: true });
                }
                const codes = [];
                while (codes.length < qty) {
                    const c = newDiscountCode();
                    const r = await sql`INSERT INTO discount_codes (code, amount, created_at, expires_at) VALUES (${c}, ${amount}, ${now}, ${exp})
                        ON CONFLICT (code) DO NOTHING RETURNING code`;
                    if (r.length) codes.push(c);
                }
                return res.status(200).json({ success: true, codes, amount, expiresAt: exp });
            }
            case 'getOrder': {
                const r = await sql`SELECT * FROM payments WHERE order_id = ${String(data.orderId || '').toUpperCase()} AND lower(user_email) = ${String(data.email || '').toLowerCase()} LIMIT 1`;
                if (!r.length) return res.status(404).json({ success: false, error: 'Pesanan tidak ditemukan' });
                // Lunas → plan langsung aktif di akun pembeli (tidak perlu menunggu pembeli menekan Cek Status)
                // FluxPay: cek status langsung ke gateway (tanpa perlu webhook)
                const row = await syncFluxpayOrder(r[0]);
                let activated = 0;
                if (row.status === 'paid' && !row.applied) { try { activated = await claimPaidOrders(sql, row.user_email); } catch (e) { console.error('auto-apply', e); } }
                const fresh = await sql`SELECT * FROM payments WHERE order_id = ${r[0].order_id} LIMIT 1`;
                return res.status(200).json({ success: true, activated: activated > 0, order: orderRow(fresh[0] || r[0]) });
            }
            case 'getMyOrders': {
                const r = await sql`SELECT * FROM payments WHERE lower(user_email) = ${String(data.email || '').toLowerCase()} AND order_id IS NOT NULL AND user_hidden = FALSE ORDER BY timestamp DESC LIMIT 20`;
                return res.status(200).json({ success: true, rows: r.map(orderRow) });
            }
            case 'markOrderWaiting': {
                const r = await sql`UPDATE payments SET status = 'waiting', updated_at = ${now}
                    WHERE order_id = ${String(data.orderId || '').toUpperCase()} AND lower(user_email) = ${String(data.email || '').toLowerCase()} AND status IN ('pending', 'waiting', 'expired')
                    RETURNING *`;
                if (!r.length) return res.status(409).json({ success: false, error: 'Status pesanan tidak bisa diubah' });
                return res.status(200).json({ success: true, order: orderRow(r[0]) });
            }
            case 'cancelOrder': {
                const r = await sql`UPDATE payments SET status = 'cancelled', updated_at = ${now}
                    WHERE order_id = ${String(data.orderId || '').toUpperCase()} AND lower(user_email) = ${String(data.email || '').toLowerCase()} AND status IN ('pending', 'waiting', 'expired')
                    RETURNING *`;
                if (!r.length) return res.status(409).json({ success: false, error: 'Pesanan sudah diproses, tidak bisa dibatalkan' });
                if (r[0].gateway === 'fluxpay' && r[0].gateway_trx_id) {
                    try { await cancelTransaction(r[0].gateway_trx_id); }
                    catch (e) {
                        // Sudah dibayar di gateway → kembalikan & proses sebagai lunas
                        if (e.code === 'transaction_already_paid') {
                            await sql`UPDATE payments SET status = 'pending' WHERE order_id = ${r[0].order_id}`;
                            const row = await syncFluxpayOrder({ ...r[0], status: 'pending' });
                            if (row.status === 'paid') await claimPaidOrders(sql, row.user_email).catch(() => 0);
                            const fresh = await sql`SELECT * FROM payments WHERE order_id = ${r[0].order_id} LIMIT 1`;
                            return res.status(409).json({ success: false, error: 'Pesanan ini sudah dibayar, plan sedang diaktifkan.', order: orderRow(fresh[0]) });
                        }
                    }
                }
                return res.status(200).json({ success: true, order: orderRow(r[0]) });
            }
            case 'deleteMyOrders': {
                // Hapus transaksi dari daftar "Pesanan Saya" (soft delete: riwayat tetap ada untuk admin & invoice)
                // Yang boleh dihapus: dibatalkan, ditolak, QR kedaluwarsa, atau lunas yang plan-nya sudah aktif.
                const sess = await getSession(sql, req);
                if (!sess || sess.ended) return res.status(401).json({ success: false, loggedIn: false, error: 'Sesi login berakhir. Silakan login lagi.' });
                const email = String(sess.user.email || '').toLowerCase();
                const all = data.all === true;
                const id = String(data.orderId || '').toUpperCase();
                if (!all && !ORDER_RE.test(id)) return res.status(400).json({ success: false, error: 'Order ID tidak valid' });
                const r = await sql`UPDATE payments SET user_hidden = TRUE, updated_at = ${now}
                    WHERE lower(user_email) = ${email} AND order_id IS NOT NULL AND user_hidden = FALSE
                      AND (${all} OR order_id = ${id})
                      AND (status IN ('cancelled', 'rejected', 'expired')
                           OR (status = 'paid' AND applied = TRUE)
                           OR (status = 'pending' AND expires_at IS NOT NULL AND expires_at < ${now}))
                    RETURNING order_id`;
                if (!all && !r.length) return res.status(409).json({ success: false, error: 'Transaksi ini masih diproses (menunggu bayar / verifikasi / belum diklaim), jadi belum bisa dihapus.' });
                return res.status(200).json({ success: true, deleted: r.map(x => x.order_id), count: r.length });
            }
            case 'claimOrder': {
                // Plan hanya boleh diterapkan sekali setelah admin menandai lunas, ke akun sesi yang login
                const sess = await getSession(sql, req);
                if (!sess || sess.ended) return res.status(401).json({ success: false, loggedIn: false, error: 'Sesi login berakhir. Silakan login lagi.' });
                const email = String(sess.user.email || '').toLowerCase();
                const r = await sql`UPDATE payments SET applied = TRUE, updated_at = ${now}
                    WHERE order_id = ${String(data.orderId || '').toUpperCase()} AND lower(user_email) = ${email} AND status = 'paid' AND applied = FALSE
                    RETURNING *`;
                if (!r.length) return res.status(409).json({ success: false, error: 'Pesanan belum lunas atau sudah diklaim' });
                const o = orderRow(r[0]);
                const applied = await applyPlan(sql, sess.user, o.planKey, { orderId: o.orderId, amountNum: o.amountNum, limit: o.limit, source: 'qris' });
                const pu = publicUser(applied.user);
                return res.status(200).json({ success: true, order: { ...o, limit: pu.remainingLimit }, user: pu, addon: !!applied.addon,
                    invoiceId: applied.invoiceId, renewing: applied.renewing, periodStart: applied.periodStart, periodEnd: applied.periodEnd });
            }
            // ---------- STOK AKUN ALIGHT MOTION PREMIUM (Bulk Akun) ----------
            case 'adminAmStockAdd': {
                if (!isAdmin(data)) return res.status(401).json({ success: false, error: 'Akses admin ditolak' });
                try { const r = await addStock(sql, data.text, data.package); return res.status(200).json({ success: true, ...r, counts: await stockCounts(sql) }); }
                catch (e) { return res.status(e.code === 400 ? 400 : 500).json({ success: false, error: e.message }); }
            }
            case 'adminAmStockList': {
                if (!isAdmin(data)) return res.status(401).json({ success: false, error: 'Akses admin ditolak' });
                res.setHeader('Cache-Control', 'no-store');
                const rows = await listStock(sql, { status: data.status, q: data.q, limit: data.limit });
                return res.status(200).json({ success: true, rows, counts: await stockCounts(sql) });
            }
            case 'adminAmStockDelete': {
                if (!isAdmin(data)) return res.status(401).json({ success: false, error: 'Akses admin ditolak' });
                const deleted = await deleteStock(sql, { ids: data.ids, mode: data.mode });
                return res.status(200).json({ success: true, deleted, counts: await stockCounts(sql) });
            }
            case 'adminAmStockRelease': {
                if (!isAdmin(data)) return res.status(401).json({ success: false, error: 'Akses admin ditolak' });
                const released = await releaseStock(sql, data.ids);
                return res.status(200).json({ success: true, released, counts: await stockCounts(sql) });
            }
            case 'amStockInfo': {
                res.setHeader('Cache-Control', 'no-store');
                const c = await stockCounts(sql);
                return res.status(200).json({ success: true, available: c.available, max_per_claim: STOCK_MAX_CLAIM });
            }
            case 'amStockClaim': {
                const s = await getSession(sql, req);
                if (!s || s.ended) return res.status(401).json({ success: false, loggedIn: false, error: 'Sesi login berakhir. Silakan login lagi.' });
                try {
                    const r = await claimStock(sql, s.user, data.amount, 'web');
                    return res.status(200).json({ success: true, ...r });
                } catch (e) {
                    return res.status([400, 401, 403, 409].includes(e.code) ? e.code : 500).json({ success: false, error: e.message, ...(e.extra || {}) });
                }
            }
            case 'amStockMine': {
                res.setHeader('Cache-Control', 'no-store');
                const s = await getSession(sql, req);
                if (!s || s.ended) return res.status(401).json({ success: false, loggedIn: false, error: 'Sesi login berakhir. Silakan login lagi.' });
                const rows = await myStock(sql, s.user.email, data.limit);
                return res.status(200).json({ success: true, rows: rows.map(stockPub) });
            }
            case 'adminListOrders': {
                if (!isAdmin(data)) return res.status(401).json({ success: false, error: 'Akses admin ditolak' });
                const r = await sql`SELECT * FROM payments WHERE order_id IS NOT NULL ORDER BY
                    CASE status WHEN 'waiting' THEN 0 WHEN 'pending' THEN 1 ELSE 2 END, timestamp DESC LIMIT 60`;
                return res.status(200).json({ success: true, rows: r.map(orderRow) });
            }
            case 'adminSetOrderStatus': {
                if (!isAdmin(data)) return res.status(401).json({ success: false, error: 'Akses admin ditolak' });
                const st = String(data.status || '');
                if (!['paid', 'rejected', 'pending'].includes(st)) return res.status(400).json({ success: false, error: 'Status tidak valid' });
                const r = await sql`UPDATE payments SET status = ${st}, updated_at = ${now} WHERE order_id = ${String(data.orderId || '').toUpperCase()} RETURNING *`;
                if (!r.length) return res.status(404).json({ success: false, error: 'Pesanan tidak ditemukan' });
                return res.status(200).json({ success: true, order: orderRow(r[0]) });
            }

            // ---------- VOUCHERS ----------
            case 'redeemVoucher': {
                const sess = await getSession(sql, req);
                if (!sess || sess.ended) return res.status(401).json({ success: false, loggedIn: false, error: 'Sesi login berakhir. Silakan login lagi.' });
                const code = String(data.code || '').trim().toUpperCase();
                const v = await sql`UPDATE vouchers SET used = TRUE, used_by = ${sess.user.email}, used_at = ${now}
                    WHERE code = ${code} AND used = FALSE RETURNING *`;
                if (!v || v.length === 0) return res.status(404).json({ success: false, error: 'Voucher tidak valid atau sudah dipakai' });
                const voucher = v[0];
                if (!PLAN_DEF[voucher.plan_key] || voucher.plan_key === 'free') return res.status(400).json({ success: false, error: 'Plan voucher tidak valid' });
                const applied = await applyPlan(sql, sess.user, voucher.plan_key, { limit: Number(voucher.max_limit), source: `voucher:${code}` });
                const pv = publicUser(applied.user);
                return res.status(200).json({ success: true, planKey: voucher.plan_key, addon: !!applied.addon, maxLimit: pv.maxLimit, user: pv,
                    invoiceId: applied.invoiceId, periodEnd: applied.periodEnd });
            }
            case 'createVoucher': {
                if (!admin) return res.status(401).json({ success: false, error: 'Akses admin ditolak' });
                await sql`INSERT INTO vouchers (code, plan_key, max_limit, used, created_at)
                    VALUES (${String(data.code || '').toUpperCase()}, ${data.planKey}, ${data.maxLimit}, FALSE, ${now})`;
                return res.status(200).json({ success: true });
            }

            default:
                return res.status(400).json({ error: 'Unknown action' });
        }
    } catch (e) {
        console.error(`DB ${action} error:`, e);
        return res.status(500).json({ error: e.message });
    }
}