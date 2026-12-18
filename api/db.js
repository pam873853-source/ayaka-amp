import { neon } from '@neondatabase/serverless';
import { ensureSiteTables, getMaintenance, setMaintenance, registerUniqueVisitor, getTotalVisits, isHuman } from './_lib/guard.js';
import { ensureAccountTables, login, me, logout, mySessions, revokeSession, consumeLimit, myBills, getSession, applyPlan, publicUser, sweepExpired, PLAN_DEF, updateProfile, getAvatar } from './_lib/account.js';

const sql = process.env.NEON_DATABASE_URL ? neon(process.env.NEON_DATABASE_URL) : null;
let tablesInitialized = false;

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
    // Kolom tambahan untuk sistem pesanan (Order ID GPA.)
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

    await ensureAccountTables(sql);
    tablesInitialized = true;
}


// ---------- Pesanan / Order ----------
const ADMIN_USER = (process.env.ADMIN_USER || 'OLPI STORE').toUpperCase();
const ADMIN_PASS = process.env.ADMIN_PASS || 'AYAKA12';
function isAdmin(data) {
    return String(data.adminUser || '').trim().toUpperCase() === ADMIN_USER && String(data.adminPass || '') === ADMIN_PASS;
}
const ORDER_RE = /^GPA\.[A-Z0-9]{6,24}$/;
function orderRow(r) {
    if (!r) return null;
    return {
        orderId: r.order_id, email: r.user_email, planKey: r.plan_key, planLabel: r.plan_label,
        amount: r.amount, amountNum: r.amount_num == null ? null : Number(r.amount_num),
        limit: r.plan_limit == null ? null : Number(r.plan_limit), status: r.status,
        applied: Boolean(r.applied), createdAt: Number(r.timestamp), expiresAt: r.expires_at == null ? null : Number(r.expires_at),
        updatedAt: r.updated_at == null ? null : Number(r.updated_at), dateString: r.date_string, notes: r.notes
    };
}

export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    if (!sql) return res.status(503).json({ error: 'Database not configured' });

    try { await ensureTables(); } catch (e) { return res.status(500).json({ error: 'Schema init failed', detail: e.message }); }

    const { action, data = {} } = req.body || {};
    const now = Date.now();

    // ---------- Status situs, maintenance & verifikasi ----------
    try { await ensureSiteTables(); } catch (e) { return res.status(500).json({ error: 'Site table init failed', detail: e.message }); }
    const PUBLIC_ACTIONS = ['getSiteStatus', 'leavePresence', 'updatePresence', 'getActiveVisitors', 'recordUptime', 'getUptimeStats'];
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
            case 'login':         { const r = await login(sql, req, res, data); return res.status(r.status).json(r.body); }
            case 'me':            { res.setHeader('Cache-Control', 'no-store'); const r = await me(sql, req, res); return res.status(r.status).json(r.body); }
            case 'logout':        { const r = await logout(sql, req, res, data); return res.status(r.status).json(r.body); }
            case 'mySessions':    { res.setHeader('Cache-Control', 'no-store'); const r = await mySessions(sql, req); return res.status(r.status).json(r.body); }
            case 'revokeSession': { const r = await revokeSession(sql, req, data); return res.status(r.status).json(r.body); }
            case 'consumeLimit':  { const r = await consumeLimit(sql, req, data); return res.status(r.status).json(r.body); }
            case 'updateProfile': { const r = await updateProfile(sql, req, data); return res.status(r.status).json(r.body); }
            case 'getAvatar':     { res.setHeader('Cache-Control', 'no-store'); const r = await getAvatar(sql, req); return res.status(r.status).json(r.body); }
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
                return res.status(200).json({ user: rows?.[0] || null });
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
                await sql`INSERT INTO visitors (visitor_id, last_seen, first_seen, user_email, user_agent)
                    VALUES (${data.visitorId}, ${now}, ${now}, ${data.email || null}, ${data.userAgent || null})
                    ON CONFLICT (visitor_id) DO UPDATE SET last_seen = ${now}, user_email = COALESCE(${data.email || null}, visitors.user_email)`;
                return res.status(200).json({ success: true });
            }
            case 'leavePresence': {
                if (data.visitorId) await sql`UPDATE visitors SET last_seen = 0 WHERE visitor_id = ${data.visitorId}`;
                return res.status(200).json({ success: true });
            }
            case 'getActiveVisitors': {
                // ping tiap 12 dtk → aktif bila terlihat dalam 30 dtk terakhir
                const cutoff = now - 30000;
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
                await sql`INSERT INTO payments (order_id, user_email, plan_key, plan_label, amount, amount_num, plan_limit, status, timestamp, expires_at, updated_at, date_string, session_id, notes)
                    VALUES (${id}, ${data.userEmail}, ${data.planKey}, ${data.planLabel}, ${data.amount}, ${Number(data.amountNum) || null}, ${Number(data.limit) || null}, 'pending', ${now}, ${Number(data.expiresAt) || null}, ${now}, ${data.dateString || ''}, ${data.sessionId || null}, ${data.notes || null})
                    ON CONFLICT (order_id) WHERE order_id IS NOT NULL DO NOTHING`;
                // QR lama milik user yang belum dibayar & belum dikirim bukti → expired
                if (data.replaceOrderId) {
                    await sql`UPDATE payments SET status = 'expired', updated_at = ${now}
                        WHERE order_id = ${String(data.replaceOrderId).toUpperCase()} AND user_email = ${data.userEmail} AND status = 'pending'`;
                }
                return res.status(200).json({ success: true, orderId: id });
            }
            case 'getOrder': {
                const r = await sql`SELECT * FROM payments WHERE order_id = ${String(data.orderId || '').toUpperCase()} AND lower(user_email) = ${String(data.email || '').toLowerCase()} LIMIT 1`;
                if (!r.length) return res.status(404).json({ success: false, error: 'Pesanan tidak ditemukan' });
                return res.status(200).json({ success: true, order: orderRow(r[0]) });
            }
            case 'getMyOrders': {
                const r = await sql`SELECT * FROM payments WHERE lower(user_email) = ${String(data.email || '').toLowerCase()} AND order_id IS NOT NULL ORDER BY timestamp DESC LIMIT 20`;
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
                return res.status(200).json({ success: true, order: orderRow(r[0]) });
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
                return res.status(200).json({ success: true, order: { ...o, limit: applied.user.remaining_limit }, user: publicUser(applied.user),
                    invoiceId: applied.invoiceId, renewing: applied.renewing, periodStart: applied.periodStart, periodEnd: applied.periodEnd });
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
                return res.status(200).json({ success: true, planKey: voucher.plan_key, maxLimit: Number(applied.user.max_limit), user: publicUser(applied.user),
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