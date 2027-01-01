// =====================================================================
// Akun, sesi login real-time (server-side) & billing plan berdurasi
// ---------------------------------------------------------------------
// - Sesi login disimpan di tabel `sessions` + cookie HttpOnly `ayk_sess`.
//   Token acak 32 byte, yang disimpan di DB hanya hash SHA-256-nya.
// - Plan, sisa limit & masa aktif selalu dibaca dari DB (bukan localStorage).
// - Plan Pro & Max = 1 bulan, Plan Enterprise & Ultimate = 1 tahun (12 bill bulanan).
//   Lewat masa aktif → otomatis turun ke Free & sisa limit hangus (0).
// - Pro 100 / hari, Enterprise 200 / hari, Max & Ultimate 1000 / hari, reset otomatis tiap 00.00 WIB.
// - Tambah Limit (addon): +15 limit, berlaku 24 jam, dipakai setelah limit utama habis.
//   Selama aktif membuka fitur Custom Order ID di Profil.
// - Plan Free TIDAK langsung aktif saat login. User wajib klaim "Starter" di Profil:
//   1x klaim = 10 limit + akses API key selama 3 hari. Klaim bisa diulang seminggu sekali
//   (7 hari sejak klaim terakhir). Lewat 3 hari → sisa limit Free hangus (0).
// =====================================================================
import crypto from 'node:crypto';

export const SESSION_COOKIE = 'ayk_sess';
const SESSION_TTL_MS = 30 * 24 * 3600 * 1000;   // sesi berlaku 30 hari sejak terakhir aktif
export const ONLINE_WINDOW_MS = 30 * 1000;      // dianggap online bila heartbeat < 30 dtk
const WITA_OFFSET_MS = 8 * 3600 * 1000;
const WIB_OFFSET_MS = 7 * 3600 * 1000;
const DAY_MS = 24 * 3600 * 1000;
export const DAILY_LIMITS = { pro: 100, enterprise: 200, max: 1000, ultimate: 1000 }; // limit harian, reset 00.00 WIB
export const dailyLimitOf = (plan) => DAILY_LIMITS[plan] || 0;
export const ADDON_LIMIT = 15;           // Tambah Limit
export const ADDON_MS = 24 * 3600 * 1000; // berlaku 24 jam
// Tanggal kalender WIB (YYYY-MM-DD) & jam 00.00 WIB berikutnya
export const wibDay = (ts = Date.now()) => new Date(ts + WIB_OFFSET_MS).toISOString().slice(0, 10);
export const nextWibMidnight = (ts = Date.now()) => (Math.floor((ts + WIB_OFFSET_MS) / DAY_MS) + 1) * DAY_MS - WIB_OFFSET_MS;
export const STARTER_DAYS = 3;                              // Starter aktif 3 hari
export const STARTER_MS = STARTER_DAYS * DAY_MS;
export const STARTER_COOLDOWN_MS = 7 * DAY_MS;              // klaim ulang seminggu sekali
export const ORDER_PREFIX_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{1,23}$/;

export const PLAN_DEF = {
    free:       { key: 'free',       label: 'Plan Free',       limit: 10,   months: 0,  price: 0, days: 3 },
    pro:        { key: 'pro',        label: 'Plan Pro',        limit: DAILY_LIMITS.pro, daily: true, months: 1,  price: 10000 },
    enterprise: { key: 'enterprise', label: 'Plan Enterprise', limit: DAILY_LIMITS.enterprise, daily: true, months: 12, price: 15000 },
    max:        { key: 'max',        label: 'Plan Max',        limit: DAILY_LIMITS.max, daily: true, months: 1,  price: 25000 },
    ultimate:   { key: 'ultimate',   label: 'Plan Ultimate',   limit: DAILY_LIMITS.ultimate, daily: true, months: 12, price: 30000 },
    addon:      { key: 'addon',      label: 'Tambah Limit',    limit: ADDON_LIMIT, months: 0, hours: 24, price: 1000 }
};
const PAID = ['pro', 'enterprise', 'max', 'ultimate'];
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

// Tambah n bulan kalender (zona WITA). 31 Jan + 1 bulan → 28/29 Feb.
export function addMonths(ts, n) {
    const d = new Date(ts + WITA_OFFSET_MS);
    const day = d.getUTCDate();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() + n);
    const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
    d.setUTCDate(Math.min(day, last));
    return d.getTime() - WITA_OFFSET_MS;
}
function monthLabel(ts) {
    const d = new Date(ts + WITA_OFFSET_MS);
    return `${BULAN[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
function rand(n) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let r = '';
    for (const b of crypto.randomBytes(n)) r += chars[b % chars.length];
    return r;
}
const hashToken = t => crypto.createHash('sha256').update(String(t)).digest('hex');

export function readCookie(req, name) {
    const raw = req.headers?.cookie || '';
    for (const part of raw.split(';')) {
        const [k, ...v] = part.trim().split('=');
        if (k === name) return decodeURIComponent(v.join('='));
    }
    return null;
}
function appendCookie(res, c) {
    const prev = res.getHeader?.('Set-Cookie');
    res.setHeader('Set-Cookie', prev ? [].concat(prev, c) : c);
}
function setSessionCookie(res, token) {
    appendCookie(res, `${SESSION_COOKIE}=${token}; Path=/; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}; HttpOnly; Secure; SameSite=Lax`);
}
export function clearSessionCookie(res) {
    appendCookie(res, `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`);
}
function clientIp(req) {
    const xf = String(req.headers?.['x-forwarded-for'] || '').split(',')[0].trim();
    return xf || req.headers?.['x-real-ip'] || req.socket?.remoteAddress || '';
}

// ---------------- Schema ----------------
let ready = false;
export async function ensureAccountTables(sql) {
    if (ready) return;
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS plan_started_at BIGINT`;
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS plan_expires_at BIGINT`;
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar TEXT`;
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_updated_at BIGINT`;
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS cover TEXT`;
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS cover_updated_at BIGINT`;
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS daily_reset_day TEXT`;
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS addon_limit INTEGER NOT NULL DEFAULT 0`;
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS addon_total INTEGER NOT NULL DEFAULT 0`;
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS addon_expires_at BIGINT`;
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS custom_order_id TEXT`;
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT`;
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS starter_claimed_at BIGINT`;
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS starter_expires_at BIGINT`;
    await sql`ALTER TABLE sessions ADD COLUMN IF NOT EXISTS token_hash TEXT`;
    await sql`ALTER TABLE sessions ADD COLUMN IF NOT EXISTS end_reason TEXT`;
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token_hash) WHERE token_hash IS NOT NULL`;
    await sql`CREATE TABLE IF NOT EXISTS bills (
        id SERIAL PRIMARY KEY,
        bill_id TEXT UNIQUE NOT NULL,
        invoice_id TEXT NOT NULL,
        user_id TEXT,
        user_email TEXT NOT NULL,
        plan_key TEXT NOT NULL,
        plan_label TEXT NOT NULL,
        cycle_index INTEGER NOT NULL DEFAULT 1,
        cycle_total INTEGER NOT NULL DEFAULT 1,
        period_label TEXT,
        period_start BIGINT NOT NULL,
        period_end BIGINT NOT NULL,
        amount_num INTEGER NOT NULL DEFAULT 0,
        plan_limit INTEGER NOT NULL DEFAULT 0,
        order_id TEXT,
        source TEXT,
        status TEXT NOT NULL DEFAULT 'paid',
        created_at BIGINT NOT NULL
    )`;
    await sql`CREATE INDEX IF NOT EXISTS idx_bills_email ON bills(user_email, period_start DESC)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_bills_invoice ON bills(invoice_id)`;
    ready = true;
}

// ---------------- User helpers ----------------
const isPaidActive = (u, now = Date.now()) => !!u && PAID.includes(u.plan) && Number(u.plan_expires_at || 0) > now;
const addonActive = (u, now = Date.now()) => !!u && Number(u.addon_expires_at || 0) > now && Number(u.addon_limit || 0) > 0;
// Custom Order ID terbuka saat Tambah Limit aktif (atau Plan Pro / Enterprise aktif)
export const canCustomOrderId = (u, now = Date.now()) => isPaidActive(u, now) || (!!u && Number(u.addon_expires_at || 0) > now);
export const orderPrefixOf = (u) => (u && canCustomOrderId(u) && u.custom_order_id && ORDER_PREFIX_RE.test(u.custom_order_id)) ? u.custom_order_id : null;

// Status klaim Starter (Plan Free 3 hari, klaim ulang tiap 7 hari)
export function starterInfo(u, now = Date.now()) {
    const claimedAt = u?.starter_claimed_at == null ? null : Number(u.starter_claimed_at);
    const expiresAt = u?.starter_expires_at == null ? null : Number(u.starter_expires_at);
    const nextClaimAt = claimedAt ? claimedAt + STARTER_COOLDOWN_MS : null;
    const paid = isPaidActive(u, now);
    return {
        starterClaimedAt: claimedAt,
        starterExpiresAt: expiresAt,
        starterActive: !!expiresAt && expiresAt > now,
        starterNextClaimAt: nextClaimAt,
        starterCanClaim: !!u && !paid && (!nextClaimAt || now >= nextClaimAt),
        starterDays: STARTER_DAYS, starterCooldownDays: 7
    };
}

export function publicUser(u) {
    if (!u) return null;
    const now = Date.now();
    const base = Number(u.remaining_limit || 0), baseMax = Number(u.max_limit || 0);
    const on = addonActive(u, now);
    const addon = on ? Number(u.addon_limit || 0) : 0;
    const addonTotal = on ? Math.max(addon, Number(u.addon_total || 0)) : 0;
    const paid = isPaidActive(u, now);
    return {
        userId: u.user_id, username: u.username, email: u.email, plan: u.plan,
        // Total yang bisa dipakai = limit utama + Tambah Limit aktif
        remainingLimit: base + addon, maxLimit: baseMax + addonTotal,
        baseLimit: base, baseMaxLimit: baseMax,
        addonLimit: addon, addonTotal, addonExpiresAt: on ? Number(u.addon_expires_at) : null,
        dailyLimit: paid ? dailyLimitOf(u.plan) : null, nextResetAt: paid ? nextWibMidnight(now) : null,
        customOrderId: u.custom_order_id || null, customOrderIdAllowed: canCustomOrderId(u, now),
        hasClaimedFree: Boolean(u.has_claimed_free),
        ...starterInfo(u, now),
        // Foto tidak dikirim di setiap heartbeat; cukup versinya. Klien ambil via getAvatar bila berubah.
        avatarVer: u.avatar_updated_at == null ? 0 : Number(u.avatar_updated_at),
        coverVer: u.cover_updated_at == null ? 0 : Number(u.cover_updated_at),
        planStartedAt: u.plan_started_at == null ? null : Number(u.plan_started_at),
        planExpiresAt: u.plan_expires_at == null ? null : Number(u.plan_expires_at)
    };
}

// Turunkan plan yang sudah lewat masa aktif → Free, limit hangus.
// Juga memberi masa aktif ke data lama (plan berbayar tanpa tanggal kedaluwarsa).
export async function enforceExpiry(sql, user) {
    if (!user) return { user, expired: false };
    const res = PAID.includes(user.plan) ? await planExpiry(sql, user) : { user, expired: false };
    res.user = await refreshDaily(sql, res.user);
    return res;
}

// Reset harian Pro/Enterprise (00.00 WIB → 100 / 200 limit) + hanguskan Tambah Limit yang lewat 24 jam
async function refreshDaily(sql, user) {
    if (!user) return user;
    const now = Date.now();
    // Starter (Plan Free 3 hari) habis → sisa limit Free hangus
    if (user.plan === 'free' && user.starter_expires_at != null && Number(user.starter_expires_at) <= now && Number(user.remaining_limit || 0) > 0) {
        const r = await sql`UPDATE users SET remaining_limit = 0, updated_at = ${now}
            WHERE user_id = ${user.user_id} AND plan = 'free' AND starter_expires_at <= ${now} RETURNING *`;
        if (r[0]) user = r[0];
    }
    if (Number(user.addon_limit || 0) > 0 || user.addon_expires_at != null) {
        if (Number(user.addon_expires_at || 0) <= now) {
            const D = dailyLimitOf(user.plan);
            const r = await sql`UPDATE users SET addon_limit = 0, addon_total = 0, addon_expires_at = NULL, updated_at = ${now}
                WHERE user_id = ${user.user_id} AND (addon_expires_at IS NULL OR addon_expires_at <= ${now}) RETURNING *`;
            if (r[0]) user = r[0];
        }
    }
    if (isPaidActive(user, now)) {
        const today = wibDay(now);
        if (user.daily_reset_day !== today) {
            // Data lama (belum pernah reset): sisa hari ini tidak dikurangi bila masih di atas 100
            const D = dailyLimitOf(user.plan);
            const r = await sql`UPDATE users SET
                    remaining_limit = CASE WHEN daily_reset_day IS NULL THEN GREATEST(remaining_limit, ${D}) ELSE ${D} END,
                    max_limit = CASE WHEN daily_reset_day IS NULL THEN GREATEST(remaining_limit, ${D}) ELSE ${D} END,
                    daily_reset_day = ${today}, updated_at = ${now}
                WHERE user_id = ${user.user_id} AND daily_reset_day IS DISTINCT FROM ${today} RETURNING *`;
            if (r[0]) user = r[0];
            else { const again = await sql`SELECT * FROM users WHERE user_id = ${user.user_id} LIMIT 1`; if (again[0]) user = again[0]; }
        }
    }
    return user;
}

async function planExpiry(sql, user) {
    const now = Date.now();
    if (user.plan_expires_at == null) {
        const def = PLAN_DEF[user.plan];
        const exp = addMonths(now, def.months);
        const r = await sql`UPDATE users SET plan_started_at = ${now}, plan_expires_at = ${exp}, updated_at = ${now}
            WHERE user_id = ${user.user_id} RETURNING *`;
        return { user: r[0] || user, expired: false };
    }
    if (Number(user.plan_expires_at) > now) return { user, expired: false };
    const r = await sql`UPDATE users SET plan = 'free', max_limit = ${PLAN_DEF.free.limit}, remaining_limit = 0,
            plan_started_at = NULL, plan_expires_at = NULL, has_claimed_free = TRUE, updated_at = ${now}
        WHERE user_id = ${user.user_id} AND plan IN ('pro', 'enterprise', 'max', 'ultimate') AND plan_expires_at <= ${now} RETURNING *`;
    await sql`UPDATE bills SET status = 'expired' WHERE user_email = ${user.email} AND status = 'paid' AND period_end <= ${now}`;
    return { user: r[0] || user, expired: Boolean(r.length), expiredPlan: user.plan };
}

// Sapu semua user (dipakai panel admin)
export async function sweepExpired(sql) {
    const now = Date.now();
    await sql`UPDATE users SET plan = 'free', max_limit = ${PLAN_DEF.free.limit}, remaining_limit = 0,
            plan_started_at = NULL, plan_expires_at = NULL, updated_at = ${now}
        WHERE plan IN ('pro', 'enterprise', 'max', 'ultimate') AND plan_expires_at IS NOT NULL AND plan_expires_at <= ${now}`;
    await sql`UPDATE users SET addon_limit = 0, addon_total = 0, addon_expires_at = NULL, updated_at = ${now}
        WHERE addon_expires_at IS NOT NULL AND addon_expires_at <= ${now}`;
    await sql`UPDATE users SET remaining_limit = 0, updated_at = ${now}
        WHERE plan = 'free' AND starter_expires_at IS NOT NULL AND starter_expires_at <= ${now} AND remaining_limit > 0`;
    await sql`UPDATE bills SET status = 'expired' WHERE status = 'paid' AND period_end <= ${now}`;
}

// ---------------- Starter: Plan Free 3 hari (klaim di Profil) ----------------
// Plan Free TIDAK otomatis aktif. Bill Free 3 hari hanya dibuat saat user klaim Starter
// di Profil, dan bisa diklaim ulang seminggu sekali. Selama bill aktif: 10 limit aktivasi,
// boleh buat & ganti API key dan akses endpoint Free.
export const FREE_TRIAL_MS = STARTER_MS;
// Bill Free terakhir (tidak membuat bill baru)
export async function ensureFreeTrial(sql, email) {
    const e = String(email || '').trim().toLowerCase();
    if (!e) return { start: 0, end: 0 };
    // Hanya bill hasil klaim Starter (bill lama 'free-trial' otomatis saat login tidak dihitung)
    const rows = await sql`SELECT period_start, period_end FROM bills WHERE lower(user_email) = ${e} AND plan_key = 'free'
        AND COALESCE(source, '') <> 'free-trial' ORDER BY period_start DESC LIMIT 1`;
    if (!rows.length) return { start: 0, end: 0, unclaimed: true };
    return { start: Number(rows[0].period_start), end: Number(rows[0].period_end) };
}

// Klaim Starter dari Profil: +10 limit & akses API key 3 hari. Seminggu sekali.
export async function claimStarter(sql, req) {
    await ensureAccountTables(sql);
    const s = await getSession(sql, req);
    if (!s || s.ended) return { status: 401, body: { success: false, loggedIn: false, error: 'Sesi login berakhir. Silakan login lagi.' } };
    let { user } = await enforceExpiry(sql, s.user);
    const now = Date.now();
    if (isPaidActive(user, now)) return { status: 400, body: { success: false, error: `Kamu sedang memakai ${PLAN_DEF[user.plan].label}. Starter khusus Plan Free.`, user: publicUser(user) } };
    const info = starterInfo(user, now);
    if (!info.starterCanClaim) {
        return { status: 429, body: { success: false, error: 'Starter sudah diklaim minggu ini. Klaim lagi setelah 7 hari.', nextClaimAt: info.starterNextClaimAt, user: publicUser(user) } };
    }
    const end = now + STARTER_MS;
    const cooldownFrom = now - STARTER_COOLDOWN_MS;
    // Atomik: hanya lolos bila belum pernah klaim / klaim terakhir sudah >= 7 hari
    const r = await sql`UPDATE users SET plan = 'free', remaining_limit = ${PLAN_DEF.free.limit}, max_limit = ${PLAN_DEF.free.limit},
            has_claimed_free = TRUE, starter_claimed_at = ${now}, starter_expires_at = ${end}, updated_at = ${now}
        WHERE user_id = ${user.user_id}
          AND (starter_claimed_at IS NULL OR starter_claimed_at <= ${cooldownFrom})
          AND NOT (plan IN ('pro', 'enterprise', 'max', 'ultimate') AND COALESCE(plan_expires_at, 0) > ${now})
        RETURNING *`;
    if (!r.length) return { status: 429, body: { success: false, error: 'Starter sudah diklaim minggu ini. Klaim lagi setelah 7 hari.', user: publicUser(user) } };
    user = r[0];
    const d = new Date(now + WITA_OFFSET_MS);
    const invoiceId = `FREE.${String(d.getUTCFullYear()).slice(2)}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}${rand(5)}`;
    await sql`INSERT INTO bills (bill_id, invoice_id, user_id, user_email, plan_key, plan_label, cycle_index, cycle_total, period_label, period_start, period_end, amount_num, plan_limit, order_id, source, status, created_at)
        VALUES (${invoiceId + '-01'}, ${invoiceId}, ${user.user_id}, ${String(user.email).toLowerCase()}, 'free', ${PLAN_DEF.free.label + ' (Starter)'}, 1, 1, 'Starter 3 Hari', ${now}, ${end}, 0, ${PLAN_DEF.free.limit}, NULL, 'starter-claim', 'paid', ${now})
        ON CONFLICT (bill_id) DO NOTHING`;
    return { status: 200, body: { success: true, invoiceId, periodStart: now, periodEnd: end, user: { ...publicUser(user), freeTrialStartedAt: now, freeTrialEndsAt: end } } };
}

// Hak akses REST API untuk pemilik API key (berdasarkan email)
// Pesanan QRIS yang sudah ditandai LUNAS oleh admin tapi belum diterapkan → terapkan otomatis ke akun pembeli.
// Dipanggil saat admin menekan Lunas, saat cek akun (me) dan saat API key dipakai, jadi plan tidak
// lagi menunggu pembeli menekan "Cek Status".
export async function claimPaidOrders(sql, email) {
    const e = String(email || '').trim().toLowerCase();
    if (!e) return 0;
    let rows = [];
    try { rows = await sql`SELECT order_id FROM payments WHERE lower(user_email) = ${e} AND status = 'paid' AND applied = FALSE ORDER BY timestamp`; }
    catch (er) { return 0; }
    let n = 0;
    for (const { order_id } of rows) {
        const r = await sql`UPDATE payments SET applied = TRUE, updated_at = ${Date.now()}
            WHERE order_id = ${order_id} AND status = 'paid' AND applied = FALSE RETURNING *`;
        const o = r[0]; if (!o) continue;
        try {
            const u = await sql`SELECT * FROM users WHERE lower(email) = ${e}
                ORDER BY CASE plan WHEN 'ultimate' THEN 0 WHEN 'max' THEN 1 WHEN 'enterprise' THEN 2 WHEN 'pro' THEN 3 ELSE 4 END, updated_at DESC LIMIT 1`;
            if (!u[0]) throw new Error('Akun pembeli belum terdaftar');
            await applyPlan(sql, u[0], o.plan_key, { orderId: o.order_id, amountNum: o.amount_num == null ? null : Number(o.amount_num),
                limit: o.plan_limit == null ? null : Number(o.plan_limit), source: 'qris' });
            n++;
        } catch (er) {
            // gagal diterapkan → kembalikan supaya bisa diklaim ulang
            await sql`UPDATE payments SET applied = FALSE WHERE order_id = ${order_id}`;
            console.error('claimPaidOrders', order_id, er?.message);
        }
    }
    return n;
}

export async function apiAccess(sql, email) {
    await ensureAccountTables(sql);
    const e = String(email || '').trim().toLowerCase();
    try { await claimPaidOrders(sql, e); } catch (er) { /* lanjut cek plan */ }
    const now = Date.now();
    let rows = [];
    try { rows = await sql`SELECT * FROM users WHERE lower(email) = ${e}
        ORDER BY CASE plan WHEN 'ultimate' THEN 0 WHEN 'max' THEN 1 WHEN 'enterprise' THEN 2 WHEN 'pro' THEN 3 ELSE 4 END, updated_at DESC LIMIT 1`; } catch (er) { rows = []; }
    let user = rows[0] || null;
    if (user) user = (await enforceExpiry(sql, user)).user;
    if (user && PAID.includes(user.plan) && Number(user.plan_expires_at || 0) > now) {
        return { ok: true, plan: user.plan, pro: true, until: Number(user.plan_expires_at), user };
    }
    const t = await ensureFreeTrial(sql, e);
    return { ok: t.end > now, plan: 'free', pro: false, start: t.start, until: t.end, unclaimed: !!t.unclaimed, user };
}

// ---------------- Sesi ----------------
export async function getSession(sql, req) {
    const token = readCookie(req, SESSION_COOKIE);
    if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
    const now = Date.now();
    const rows = await sql`SELECT session_id, user_id, login_at, last_seen, is_active, end_reason
        FROM sessions WHERE token_hash = ${hashToken(token)} LIMIT 1`;
    const row = rows[0];
    if (!row) return null;
    if (!row.is_active) return { ended: true, reason: row.end_reason || 'logout' };
    if (now - Number(row.last_seen) > SESSION_TTL_MS) {
        await sql`UPDATE sessions SET is_active = FALSE, logout_at = ${now}, end_reason = 'expired' WHERE session_id = ${row.session_id}`;
        return { ended: true, reason: 'expired' };
    }
    const u = await sql`SELECT * FROM users WHERE user_id = ${row.user_id} LIMIT 1`;
    if (!u.length) return { ended: true, reason: 'deleted' };
    return { sessionId: row.session_id, loginAt: Number(row.login_at), lastSeen: Number(row.last_seen), user: u[0] };
}

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i;

export async function login(sql, req, res, data) {
    const email = String(data.email || '').trim().toLowerCase();
    const username = String(data.username || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    if (!EMAIL_RE.test(email)) return { status: 400, body: { success: false, error: 'Format email tidak valid' } };
    if (username.length < 2) return { status: 400, body: { success: false, error: 'Nama pengguna minimal 2 karakter' } };
    const now = Date.now();

    // Satu email = satu akun. Ambil akun lama (plan tertinggi / terbaru) bila ada.
    let rows = await sql`SELECT * FROM users WHERE lower(email) = ${email}
        ORDER BY CASE plan WHEN 'ultimate' THEN 0 WHEN 'max' THEN 1 WHEN 'enterprise' THEN 2 WHEN 'pro' THEN 3 ELSE 4 END, updated_at DESC LIMIT 1`;
    let user = rows[0];
    let isNew = false;
    if (!user) {
        // Akun baru → Plan Free BELUM aktif (0 limit). User klaim Starter dulu di Profil.
        const r = await sql`INSERT INTO users (user_id, username, email, plan, remaining_limit, max_limit, has_claimed_free, created_at, updated_at)
            VALUES (${crypto.randomUUID()}, ${username}, ${email}, 'free', 0, ${PLAN_DEF.free.limit}, FALSE, ${now}, ${now})
            RETURNING *`;
        user = r[0]; isNew = true;
    } else {
        const r = await sql`UPDATE users SET username = ${username}, email = ${email},
                plan = CASE WHEN plan IS NULL OR plan = 'none' THEN 'free' ELSE plan END,
                max_limit = CASE WHEN plan IS NULL OR plan = 'none' THEN ${PLAN_DEF.free.limit} ELSE max_limit END,
                updated_at = ${now}
            WHERE user_id = ${user.user_id} RETURNING *`;
        user = r[0] || user;
    }
    const exp = await enforceExpiry(sql, user);
    user = exp.user;

    const token = crypto.randomBytes(32).toString('hex');
    const sessionId = `SES-${now.toString(36).toUpperCase()}-${rand(4)}`;
    await sql`INSERT INTO sessions (session_id, user_id, email, username, login_at, last_seen, is_active, ip_address, user_agent, token_hash)
        VALUES (${sessionId}, ${user.user_id}, ${email}, ${username}, ${now}, ${now}, TRUE, ${clientIp(req)}, ${String(req.headers?.['user-agent'] || '').slice(0, 300)}, ${hashToken(token)})`;
    setSessionCookie(res, token);
    return { status: 200, body: { success: true, isNew, expired: exp.expired, ...(await sessionPayload(sql, { sessionId, loginAt: now, lastSeen: now }, user)) } };
}

// ---------------- Login / Daftar dengan sandi ----------------
// Sandi disimpan sebagai scrypt (salt acak 16 byte). Tidak pernah dikirim balik ke browser.
function hashPassword(pw) {
    const salt = crypto.randomBytes(16).toString('hex');
    const h = crypto.scryptSync(String(pw), salt, 64).toString('hex');
    return `scrypt$${salt}$${h}`;
}
function checkPassword(pw, stored) {
    const [alg, salt, h] = String(stored || '').split('$');
    if (alg !== 'scrypt' || !salt || !h) return false;
    const a = Buffer.from(h, 'hex');
    const b = crypto.scryptSync(String(pw), salt, a.length);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function authWithPassword(sql, req, res, data) {
    await ensureAccountTables(sql);
    const mode = data.mode === 'register' ? 'register' : 'login';
    const email = String(data.email || '').trim().toLowerCase();
    const password = String(data.password || '');
    if (!EMAIL_RE.test(email)) return { status: 400, body: { success: false, error: 'Format email tidak valid' } };
    if (password.length < 6) return { status: 400, body: { success: false, error: 'Sandi minimal 6 karakter' } };
    if (password.length > 128) return { status: 400, body: { success: false, error: 'Sandi terlalu panjang' } };

    const rows = await sql`SELECT * FROM users WHERE lower(email) = ${email}
        ORDER BY CASE plan WHEN 'ultimate' THEN 0 WHEN 'max' THEN 1 WHEN 'enterprise' THEN 2 WHEN 'pro' THEN 3 ELSE 4 END, updated_at DESC LIMIT 1`;
    const user = rows[0];

    if (mode === 'register') {
        const username = String(data.username || '').trim().replace(/\s+/g, ' ').slice(0, 40);
        if (username.length < 2) return { status: 400, body: { success: false, error: 'Nama pengguna minimal 2 karakter' } };
        if (user && user.password_hash) return { status: 409, body: { success: false, error: 'Email sudah terdaftar. Silakan pilih Masuk.' } };
        const r = await login(sql, req, res, { email, username });
        if (r.status === 200) {
            await sql`UPDATE users SET password_hash = ${hashPassword(password)}, updated_at = ${Date.now()} WHERE lower(email) = ${email}`;
        }
        return r;
    }

    if (!user) return { status: 404, body: { success: false, error: 'Email belum terdaftar. Silakan pilih Daftar.' } };
    if (!user.password_hash) return { status: 400, body: { success: false, error: 'Akun ini belum punya sandi. Pilih Daftar untuk membuat sandi, atau login dengan Google / GitHub.' } };
    if (!checkPassword(password, user.password_hash)) return { status: 401, body: { success: false, error: 'Email atau sandi salah' } };
    return login(sql, req, res, { email, username: user.username || email.split('@')[0] });
}

async function trialInfo(sql, user) {
    if (!user || PAID.includes(user.plan)) return { freeTrialStartedAt: null, freeTrialEndsAt: null };
    try {
        const t = await ensureFreeTrial(sql, user.email);
        return { freeTrialStartedAt: t.start || null, freeTrialEndsAt: t.end || 0 };
    } catch (e) { return { freeTrialStartedAt: null, freeTrialEndsAt: null }; }
}

export async function sessionPayload(sql, sess, user) {
    const now = Date.now();
    const dev = await sql`SELECT COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE last_seen > ${now - ONLINE_WINDOW_MS})::int AS online
        FROM sessions WHERE user_id = ${user.user_id} AND is_active = TRUE`;
    return {
        loggedIn: true,
        serverTime: now,
        user: { ...publicUser(user), ...(await trialInfo(sql, user)) },
        session: { sessionId: sess.sessionId, loginAt: sess.loginAt, lastSeen: now },
        devices: { total: dev[0]?.total || 1, online: dev[0]?.online || 1 }
    };
}

// Heartbeat real-time: validasi sesi + data terbaru akun
export async function me(sql, req, res) {
    const s = await getSession(sql, req);
    if (!s) return { status: 200, body: { success: true, loggedIn: false, serverTime: Date.now() } };
    if (s.ended) { clearSessionCookie(res); return { status: 200, body: { success: true, loggedIn: false, ended: true, reason: s.reason, serverTime: Date.now() } }; }
    const now = Date.now();
    await sql`UPDATE sessions SET last_seen = ${now} WHERE session_id = ${s.sessionId}`;
    try { if (await claimPaidOrders(sql, s.user.email)) { const u = await sql`SELECT * FROM users WHERE user_id = ${s.user.user_id} LIMIT 1`; if (u[0]) s.user = u[0]; } } catch (er) { }
    const exp = await enforceExpiry(sql, s.user);
    return { status: 200, body: { success: true, expired: exp.expired, expiredPlan: exp.expiredPlan || null, ...(await sessionPayload(sql, s, exp.user)) } };
}

export async function logout(sql, req, res, data = {}) {
    const s = await getSession(sql, req);
    const now = Date.now();
    if (s && !s.ended) {
        if (data.all) await sql`UPDATE sessions SET is_active = FALSE, logout_at = ${now}, end_reason = 'logout_all' WHERE user_id = ${s.user.user_id} AND is_active = TRUE`;
        else await sql`UPDATE sessions SET is_active = FALSE, logout_at = ${now}, last_seen = ${now}, end_reason = 'logout' WHERE session_id = ${s.sessionId}`;
    }
    clearSessionCookie(res);
    return { status: 200, body: { success: true, loggedIn: false } };
}

export async function mySessions(sql, req) {
    const s = await getSession(sql, req);
    if (!s || s.ended) return { status: 401, body: { success: false, loggedIn: false, error: 'Sesi tidak aktif' } };
    const now = Date.now();
    const rows = await sql`SELECT session_id, login_at, last_seen, user_agent, ip_address FROM sessions
        WHERE user_id = ${s.user.user_id} AND is_active = TRUE ORDER BY last_seen DESC LIMIT 20`;
    return { status: 200, body: { success: true, serverTime: now, rows: rows.map(r => ({
        sessionId: r.session_id, loginAt: Number(r.login_at), lastSeen: Number(r.last_seen),
        online: now - Number(r.last_seen) < ONLINE_WINDOW_MS, current: r.session_id === s.sessionId,
        userAgent: r.user_agent || '', ip: r.ip_address ? String(r.ip_address).replace(/\.\d+$/, '.xxx') : ''
    })) } };
}

export async function revokeSession(sql, req, data) {
    const s = await getSession(sql, req);
    if (!s || s.ended) return { status: 401, body: { success: false, loggedIn: false, error: 'Sesi tidak aktif' } };
    const now = Date.now();
    const r = await sql`UPDATE sessions SET is_active = FALSE, logout_at = ${now}, end_reason = 'revoked'
        WHERE session_id = ${String(data.sessionId || '')} AND user_id = ${s.user.user_id} AND session_id <> ${s.sessionId} AND is_active = TRUE
        RETURNING session_id`;
    if (!r.length) return { status: 404, body: { success: false, error: 'Sesi tidak ditemukan' } };
    return { status: 200, body: { success: true } };
}

// Kurangi limit secara atomik di server
export async function consumeLimit(sql, req, data) {
    const s = await getSession(sql, req);
    if (!s || s.ended) return { status: 401, body: { success: false, loggedIn: false, error: 'Sesi login berakhir. Silakan login lagi.' } };
    const n = Math.max(1, Math.min(1000, Math.floor(Number(data.amount) || 1)));
    const exp = await enforceExpiry(sql, s.user);
    const now = Date.now();
    // Limit utama dipakai dulu, sisanya diambil dari Tambah Limit yang masih aktif
    const r = await sql`UPDATE users SET
            remaining_limit = GREATEST(remaining_limit - ${n}, 0),
            addon_limit = addon_limit - GREATEST(${n} - remaining_limit, 0),
            updated_at = ${now}
        WHERE user_id = ${exp.user.user_id}
          AND remaining_limit + CASE WHEN addon_expires_at > ${now} THEN addon_limit ELSE 0 END >= ${n}
        RETURNING *`;
    if (!r.length) return { status: 409, body: { success: false, error: 'Sisa limit tidak cukup', user: publicUser(exp.user) } };
    return { status: 200, body: { success: true, user: publicUser(r[0]) } };
}

// ---------------- Billing ----------------
// Terapkan plan berbayar + buat bill per bulan.
// Perpanjang plan yang sama saat masih aktif → masa aktif disambung & limit ditambah.
export async function applyPlan(sql, user, planKey, { orderId = null, amountNum = null, limit = null, source = 'order' } = {}) {
    const def = PLAN_DEF[planKey];
    if (planKey === 'addon') return applyAddon(sql, user, { orderId, amountNum, source });
    if (!def || !PAID.includes(planKey)) throw new Error('Plan tidak valid');
    const now = Date.now();
    ({ user } = await enforceExpiry(sql, user));
    const planLimit = Number(limit) || def.limit;
    const renewing = user.plan === planKey && user.plan_expires_at && Number(user.plan_expires_at) > now;
    const start = renewing ? Number(user.plan_expires_at) : now;
    const end = addMonths(start, def.months);
    // 100 (Pro) / 200 (Enterprise) limit per hari. Perpanjang: sisa hari ini tetap, masa aktif disambung.
    const D = dailyLimitOf(planKey);
    const remaining = renewing ? Math.max(Number(user.remaining_limit || 0), 0) : D;
    const maxL = renewing ? Math.max(Number(user.max_limit || 0), D) : D;
    const planStarted = renewing ? Number(user.plan_started_at || now) : now;

    const r = await sql`UPDATE users SET plan = ${planKey}, max_limit = ${maxL}, remaining_limit = ${remaining},
            plan_started_at = ${planStarted}, plan_expires_at = ${end}, has_claimed_free = TRUE,
            daily_reset_day = ${wibDay(now)}, updated_at = ${now}
        WHERE user_id = ${user.user_id} RETURNING *`;

    // Bill bulanan: Pro = 1 bill, Enterprise = 12 bill (satu per bulan)
    const d = new Date(now + WITA_OFFSET_MS);
    const invoiceId = `INV.${String(d.getUTCFullYear()).slice(2)}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}${rand(5)}`;
    const total = Number(amountNum) || 0;
    for (let i = 0; i < def.months; i++) {
        const ps = addMonths(start, i), pe = addMonths(start, i + 1);
        const billId = `${invoiceId}-${String(i + 1).padStart(2, '0')}`;
        await sql`INSERT INTO bills (bill_id, invoice_id, user_id, user_email, plan_key, plan_label, cycle_index, cycle_total, period_label, period_start, period_end, amount_num, plan_limit, order_id, source, status, created_at)
            VALUES (${billId}, ${invoiceId}, ${user.user_id}, ${user.email}, ${planKey}, ${def.label}, ${i + 1}, ${def.months}, ${monthLabel(ps)}, ${ps}, ${pe},
                ${i === 0 ? total : 0}, ${i === 0 ? planLimit : 0}, ${orderId}, ${source}, 'paid', ${now})`;
    }
    return { user: r[0], invoiceId, renewing, periodStart: start, periodEnd: end };
}

// Tambah Limit: +15 limit selama 24 jam. Beli lagi saat masih aktif → limit ditambah & 24 jam dihitung ulang.
export async function applyAddon(sql, user, { orderId = null, amountNum = null, source = 'order' } = {}) {
    const def = PLAN_DEF.addon;
    const now = Date.now();
    ({ user } = await enforceExpiry(sql, user));
    const renewing = addonActive(user, now);
    const end = now + ADDON_MS;
    const r = await sql`UPDATE users SET
            addon_limit = CASE WHEN addon_expires_at > ${now} THEN addon_limit ELSE 0 END + ${def.limit},
            addon_total = CASE WHEN addon_expires_at > ${now} THEN addon_total ELSE 0 END + ${def.limit},
            addon_expires_at = ${end}, updated_at = ${now}
        WHERE user_id = ${user.user_id} RETURNING *`;
    const d = new Date(now + WITA_OFFSET_MS);
    const invoiceId = `ADD.${String(d.getUTCFullYear()).slice(2)}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}${rand(5)}`;
    await sql`INSERT INTO bills (bill_id, invoice_id, user_id, user_email, plan_key, plan_label, cycle_index, cycle_total, period_label, period_start, period_end, amount_num, plan_limit, order_id, source, status, created_at)
        VALUES (${invoiceId + '-01'}, ${invoiceId}, ${user.user_id}, ${user.email}, 'addon', ${def.label + ' +' + def.limit}, 1, 1, '24 Jam', ${now}, ${end},
            ${Number(amountNum) || 0}, ${def.limit}, ${orderId}, ${source}, 'paid', ${now})`;
    return { user: r[0], invoiceId, renewing, periodStart: now, periodEnd: end, addon: true };
}

function billRow(b, now) {
    const ps = Number(b.period_start), pe = Number(b.period_end);
    let phase = 'upcoming';
    if (b.status === 'expired' || pe <= now) phase = 'done';
    else if (ps <= now) phase = 'current';
    return {
        billId: b.bill_id, invoiceId: b.invoice_id, planKey: b.plan_key, planLabel: b.plan_label,
        cycleIndex: Number(b.cycle_index), cycleTotal: Number(b.cycle_total), periodLabel: b.period_label,
        periodStart: ps, periodEnd: pe, amountNum: Number(b.amount_num || 0), limit: Number(b.plan_limit || 0),
        orderId: b.order_id, source: b.source, status: b.status, phase, createdAt: Number(b.created_at)
    };
}

export async function myBills(sql, req) {
    const s = await getSession(sql, req);
    if (!s || s.ended) return { status: 401, body: { success: false, loggedIn: false, error: 'Sesi tidak aktif' } };
    await enforceExpiry(sql, s.user);
    const now = Date.now();
    // Bill Free lama (otomatis saat login, sebelum ada Claim Starter) tidak ditampilkan
    const rows = await sql`SELECT * FROM bills WHERE (user_id = ${s.user.user_id} OR lower(user_email) = ${String(s.user.email).toLowerCase()})
        AND NOT (plan_key = 'free' AND COALESCE(source, '') = 'free-trial')
        ORDER BY created_at DESC, cycle_index ASC LIMIT 60`;
    return { status: 200, body: { success: true, serverTime: now, rows: rows.map(b => billRow(b, now)).filter(b => b.phase !== 'upcoming') } };
    // Bulan prabayar 'Akan datang' disembunyikan dari respon (data bill tetap utuh di database)
}

// ---------------- Profil (nama + foto) ----------------
const AVATAR_RE = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/;
const AVATAR_MAX = 300 * 1024; // ~300 KB data URL (klien sudah kompres ke 256px)
const COVER_MAX = 700 * 1024;  // ~700 KB data URL (klien sudah kompres ke 1200x560)

export async function updateProfile(sql, req, data) {
    const s = await getSession(sql, req);
    if (!s || s.ended) return { status: 401, body: { success: false, loggedIn: false, error: 'Sesi login berakhir. Silakan login lagi.' } };
    const now = Date.now();
    let user = s.user;
    if (data.username !== undefined) {
        const username = String(data.username || '').trim().replace(/\s+/g, ' ').slice(0, 40);
        if (username.length < 2) return { status: 400, body: { success: false, error: 'Nama pengguna minimal 2 karakter' } };
        const r = await sql`UPDATE users SET username = ${username}, updated_at = ${now} WHERE user_id = ${user.user_id} RETURNING *`;
        await sql`UPDATE sessions SET username = ${username} WHERE user_id = ${user.user_id} AND is_active = TRUE`;
        user = r[0] || user;
    }
    if (data.customOrderId !== undefined) {
        const v = String(data.customOrderId || '').trim();
        if (v && !canCustomOrderId(user)) return { status: 403, body: { success: false, error: 'Custom Order ID hanya untuk pengguna Tambah Limit / Plan Pro / Enterprise yang aktif' } };
        if (v && !ORDER_PREFIX_RE.test(v)) return { status: 400, body: { success: false, error: 'Order ID 2-24 karakter: huruf, angka, titik, strip, atau garis bawah' } };
        const r = await sql`UPDATE users SET custom_order_id = ${v ? v.toUpperCase() : null}, updated_at = ${now} WHERE user_id = ${user.user_id} RETURNING *`;
        user = r[0] || user;
    }
    if (data.avatar !== undefined) {
        const av = data.avatar === null || data.avatar === '' ? null : String(data.avatar);
        if (av && (!AVATAR_RE.test(av) || av.length > AVATAR_MAX)) return { status: 400, body: { success: false, error: 'Foto tidak valid atau terlalu besar (maks 300 KB)' } };
        const r = await sql`UPDATE users SET avatar = ${av}, avatar_updated_at = ${now}, updated_at = ${now} WHERE user_id = ${user.user_id} RETURNING *`;
        user = r[0] || user;
    }
    if (data.cover !== undefined) {
        const cv = data.cover === null || data.cover === '' ? null : String(data.cover);
        if (cv && (!AVATAR_RE.test(cv) || cv.length > COVER_MAX)) return { status: 400, body: { success: false, error: 'Foto sampul tidak valid atau terlalu besar (maks 700 KB)' } };
        const r = await sql`UPDATE users SET cover = ${cv}, cover_updated_at = ${now}, updated_at = ${now} WHERE user_id = ${user.user_id} RETURNING *`;
        user = r[0] || user;
    }
    return { status: 200, body: { success: true, user: publicUser(user), avatar: user.avatar || null, cover: user.cover || null } };
}

export async function getCover(sql, req) {
    const s = await getSession(sql, req);
    if (!s || s.ended) return { status: 401, body: { success: false, loggedIn: false, error: 'Sesi tidak aktif' } };
    return { status: 200, body: { success: true, cover: s.user.cover || null, coverVer: s.user.cover_updated_at == null ? 0 : Number(s.user.cover_updated_at) } };
}

export async function getAvatar(sql, req) {
    const s = await getSession(sql, req);
    if (!s || s.ended) return { status: 401, body: { success: false, loggedIn: false, error: 'Sesi tidak aktif' } };
    return { status: 200, body: { success: true, avatar: s.user.avatar || null, avatarVer: s.user.avatar_updated_at == null ? 0 : Number(s.user.avatar_updated_at) } };
}

// ---------------- Auto Account Cleaner ----------------
// Akun FREE yang menganggur 7 hari dihapus otomatis.
// Aktivitas = hit API key, login / buka web (heartbeat sesi), aktivasi, klaim Starter, atau tanggal daftar.
// Aman dari penghapusan: Plan berbayar aktif (Pro, Enterprise, Max, Ultimate), Tambah Limit aktif,
// pesanan yang masih diproses / lunas belum diterapkan, dan email di env PROTECTED_EMAILS (admin).
export const IDLE_DELETE_MS = 7 * DAY_MS;
const IDLE_SWEEP_EVERY_MS = 6 * 3600 * 1000;

export async function sweepIdleFree(sql, { force = false, dryRun = false } = {}) {
    const now = Date.now();
    if (!force && !dryRun) {
        // Throttle lintas instance: maksimal 1x tiap 6 jam
        await sql`INSERT INTO site_settings (key, value, updated_at) VALUES ('idle_sweep_at', '0', 0) ON CONFLICT (key) DO NOTHING`;
        const lock = await sql`UPDATE site_settings SET value = ${String(now)}, updated_at = ${now}
            WHERE key = 'idle_sweep_at' AND COALESCE(NULLIF(value, '')::bigint, 0) < ${now - IDLE_SWEEP_EVERY_MS} RETURNING key`;
        if (!lock.length) return { skipped: true, deleted: 0 };
    }
    const cutoff = now - IDLE_DELETE_MS;
    const protectedEmails = String(process.env.PROTECTED_EMAILS || process.env.ADMIN_EMAILS || '')
        .split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
    const reg = await sql`SELECT to_regclass('public.api_keys') AS k, to_regclass('public.payments') AS p`;
    const hasKeys = !!reg[0]?.k, hasPay = !!reg[0]?.p;
    // Kandidat: tidak berbayar aktif & aktivitas terakhir sebelum batas
    const rows = await sql`SELECT u.user_id, lower(u.email) AS email, u.created_at, u.starter_claimed_at,
            (SELECT MAX(s.last_seen) FROM sessions s WHERE s.user_id = u.user_id) AS sess_t,
            (SELECT MAX(a.timestamp) FROM activations a WHERE a.user_id = u.user_id OR lower(a.user_email) = lower(u.email)) AS act_t
        FROM users u
        WHERE NOT (u.plan IN ('pro', 'enterprise', 'max', 'ultimate') AND COALESCE(u.plan_expires_at, 0) > ${now})
          AND COALESCE(u.addon_expires_at, 0) <= ${now}
          AND u.created_at < ${cutoff}
          AND COALESCE(u.starter_claimed_at, 0) < ${cutoff}
          AND u.updated_at < ${cutoff}
        ORDER BY u.updated_at ASC LIMIT 1000`;
    const victims = [];
    for (const r of rows) {
        if (protectedEmails.includes(r.email)) continue;
        if (Number(r.sess_t || 0) >= cutoff || Number(r.act_t || 0) >= cutoff) continue;
        if (hasKeys) {
            const k = await sql`SELECT MAX(COALESCE(last_used_at, created_at)) AS t FROM api_keys WHERE lower(owner_email) = ${r.email}`;
            if (Number(k[0]?.t || 0) >= cutoff) continue;
        }
        if (hasPay) {
            const p = await sql`SELECT 1 FROM payments WHERE lower(user_email) = ${r.email}
                AND (status IN ('pending', 'waiting') OR (status = 'paid' AND applied = FALSE)
                     OR COALESCE(updated_at, timestamp) >= ${cutoff}) LIMIT 1`;
            if (p.length) continue;
        }
        victims.push(r);
    }
    if (dryRun) return { dryRun: true, candidates: victims.length };
    let deleted = 0;
    for (const v of victims) {
        try {
            // Hapus ulang dengan syarat yang sama (atomik terhadap login / upgrade yang baru terjadi)
            const d = await sql`DELETE FROM users WHERE user_id = ${v.user_id}
                AND NOT (plan IN ('pro', 'enterprise', 'max', 'ultimate') AND COALESCE(plan_expires_at, 0) > ${now})
                AND COALESCE(addon_expires_at, 0) <= ${now} AND updated_at < ${cutoff}
                AND NOT EXISTS (SELECT 1 FROM sessions s WHERE s.user_id = ${v.user_id} AND s.last_seen >= ${cutoff})
                RETURNING user_id`;
            if (!d.length) continue;
            deleted++;
            await sql`DELETE FROM sessions WHERE user_id IS NULL AND lower(email) = ${v.email}`;
            const left = await sql`SELECT 1 FROM users WHERE lower(email) = ${v.email} LIMIT 1`;
            if (!left.length && hasKeys) await sql`DELETE FROM api_keys WHERE lower(owner_email) = ${v.email}`;
        } catch (e) { console.error('idle sweep', v.user_id, e.message); }
    }
    if (deleted) {
        await sql`INSERT INTO site_stats (key, value, updated_at) VALUES ('idle_accounts_deleted', ${deleted}, ${now})
            ON CONFLICT (key) DO UPDATE SET value = site_stats.value + ${deleted}, updated_at = ${now}`;
    }
    return { deleted, checked: rows.length };
}
