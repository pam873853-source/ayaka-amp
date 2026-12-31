// =======================================================
// Stok Akun Alight Motion Premium (diisi manual oleh admin)
// Dipakai fitur Bulk Akun (sidebar) + endpoint REST /api/v1/am/stock & /api/v1/am/bulk-stock
// Creator: AyakaSync · https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
// =======================================================
import { enforceExpiry, publicUser } from './account.js';

const PAID = ['pro', 'enterprise', 'max', 'ultimate'];
export const STOCK_MAX_CLAIM = 10;          // maks akun per sekali ambil
export const STOCK_MAX_ADD = 500;           // maks baris per sekali tambah (admin)
const EMAIL_RE = /^[^\s@|:;,]{1,64}@[^\s@|:;,]{1,190}\.[a-z]{2,24}$/i;
let ready = false;

export async function ensureStockTable(sql) {
    if (ready) return;
    await sql`CREATE TABLE IF NOT EXISTS am_stock (
        id          SERIAL PRIMARY KEY,
        email       TEXT NOT NULL,
        password    TEXT NOT NULL DEFAULT '',
        package     TEXT NOT NULL DEFAULT '1 Tahun Premium',
        note        TEXT,
        status      TEXT NOT NULL DEFAULT 'available',   -- available | claimed
        added_at    BIGINT NOT NULL,
        claimed_at  BIGINT,
        claimed_by  TEXT,                                -- email user / pemilik API key
        claimed_via TEXT                                 -- web | api
    )`;
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS idx_am_stock_email ON am_stock (lower(email))`;
    await sql`CREATE INDEX IF NOT EXISTS idx_am_stock_status ON am_stock (status, id)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_am_stock_claimed_by ON am_stock (lower(claimed_by))`;
    ready = true;
}

const pkgLabel = (v) => {
    const s = String(v || '').trim().toLowerCase();
    if (!s || ['1y', '1t', 'tahun', '1 tahun', 'annual', 'year'].includes(s)) return '1 Tahun Premium';
    if (['1m', '1b', 'bulan', '1 bulan', 'month', 'monthly'].includes(s)) return '1 Bulan Premium';
    return String(v).trim().slice(0, 40);
};

// Format per baris: email|password  ·  email:password  ·  email password  ·  email|password|catatan
export function parseStockLines(text, pkg) {
    const out = [], bad = [], seen = new Set();
    for (const raw of String(text || '').split(/\r?\n/)) {
        const line = raw.trim();
        if (!line || line.startsWith('#')) continue;
        const m = line.match(/^(\S+?@\S+?\.[a-z]{2,24})\s*(?:[|:;,\t ]\s*(.*))?$/i);
        if (!m || !EMAIL_RE.test(m[1])) { bad.push(line.slice(0, 80)); continue; }
        const email = m[1].toLowerCase();
        if (seen.has(email)) continue;
        seen.add(email);
        const rest = (m[2] || '').split('|');
        out.push({ email, password: (rest[0] || '').trim().slice(0, 200), note: rest.slice(1).join('|').trim().slice(0, 120) || null, package: pkgLabel(pkg) });
    }
    return { rows: out, bad };
}

export async function stockCounts(sql) {
    await ensureStockTable(sql);
    const r = await sql`SELECT
        COUNT(*) FILTER (WHERE status = 'available')::int AS available,
        COUNT(*) FILTER (WHERE status = 'claimed')::int AS claimed,
        COUNT(*)::int AS total FROM am_stock`;
    return r[0];
}

export async function addStock(sql, text, pkg) {
    await ensureStockTable(sql);
    const { rows, bad } = parseStockLines(text, pkg);
    if (!rows.length) return { added: 0, duplicate: 0, invalid: bad.length, invalid_lines: bad.slice(0, 10) };
    if (rows.length > STOCK_MAX_ADD) throw Object.assign(new Error(`Maksimal ${STOCK_MAX_ADD} akun per sekali tambah`), { code: 400 });
    const now = Date.now();
    const ins = await sql`INSERT INTO am_stock (email, password, package, note, added_at)
        SELECT x.email, x.password, x.package, x.note, ${now}
        FROM json_to_recordset(${JSON.stringify(rows)}::json) AS x(email text, password text, package text, note text)
        ON CONFLICT (lower(email)) DO NOTHING RETURNING id`;
    return { added: ins.length, duplicate: rows.length - ins.length, invalid: bad.length, invalid_lines: bad.slice(0, 10) };
}

export async function listStock(sql, { status = 'all', q = '', limit = 200 } = {}) {
    await ensureStockTable(sql);
    const st = ['available', 'claimed'].includes(status) ? status : null;
    const s = String(q || '').trim().toLowerCase();
    const like = s ? `%${s}%` : null;
    const n = Math.max(1, Math.min(500, Number(limit) || 200));
    return sql`SELECT id, email, password, package, note, status, added_at, claimed_at, claimed_by, claimed_via FROM am_stock
        WHERE (${st}::text IS NULL OR status = ${st})
          AND (${like}::text IS NULL OR lower(email) LIKE ${like} OR lower(coalesce(claimed_by, '')) LIKE ${like})
        ORDER BY id DESC LIMIT ${n}`;
}

// mode: ids (hapus id tertentu) | claimed (hapus semua yang sudah diambil) | available (hapus semua stok tersedia)
export async function deleteStock(sql, { ids, mode } = {}) {
    await ensureStockTable(sql);
    if (mode === 'claimed') return (await sql`DELETE FROM am_stock WHERE status = 'claimed' RETURNING id`).length;
    if (mode === 'available') return (await sql`DELETE FROM am_stock WHERE status = 'available' RETURNING id`).length;
    const list = (Array.isArray(ids) ? ids : [ids]).map(Number).filter(n => Number.isInteger(n) && n > 0).slice(0, 500);
    if (!list.length) return 0;
    return (await sql`DELETE FROM am_stock WHERE id = ANY(${list}::int[]) RETURNING id`).length;
}

// Kembalikan akun yang sudah diambil ke stok tersedia (misal akun salah / dobel)
export async function releaseStock(sql, ids) {
    await ensureStockTable(sql);
    const list = (Array.isArray(ids) ? ids : [ids]).map(Number).filter(n => Number.isInteger(n) && n > 0).slice(0, 500);
    if (!list.length) return 0;
    return (await sql`UPDATE am_stock SET status = 'available', claimed_at = NULL, claimed_by = NULL, claimed_via = NULL
        WHERE id = ANY(${list}::int[]) AND status = 'claimed' RETURNING id`).length;
}

export async function myStock(sql, email, limit = 50) {
    await ensureStockTable(sql);
    return sql`SELECT id, email, password, package, note, claimed_at, claimed_via FROM am_stock
        WHERE status = 'claimed' AND lower(claimed_by) = ${String(email || '').toLowerCase()}
        ORDER BY claimed_at DESC, id DESC LIMIT ${Math.max(1, Math.min(200, Number(limit) || 50))}`;
}

const pub = (r) => ({ id: r.id, email: r.email, password: r.password, package: r.package, note: r.note || null, claimed_at: r.claimed_at ? new Date(Number(r.claimed_at)).toISOString() : null });

// Ambil n akun dari stok untuk user (wajib plan berbayar aktif), potong limit sesuai jumlah akun yang didapat
export async function claimStock(sql, user, qty, via = 'web') {
    await ensureStockTable(sql);
    const err = (code, message, extra = {}) => Object.assign(new Error(message), { code, extra });
    if (!user) throw err(401, 'Login dulu untuk mengambil akun dari stok');
    ({ user } = await enforceExpiry(sql, user));
    const now = Date.now();
    if (!PAID.includes(user.plan) || Number(user.plan_expires_at || 0) <= now) throw err(403, 'Bulk Akun khusus Plan Pro, Enterprise, Max & Ultimate yang masih aktif');
    const n = Math.floor(Number(qty));
    if (!Number.isFinite(n) || n < 1 || n > STOCK_MAX_CLAIM) throw err(400, `Jumlah akun harus 1-${STOCK_MAX_CLAIM}`);
    const avail = (await stockCounts(sql)).available;
    if (avail <= 0) throw err(409, 'Stok akun premium sedang habis. Tunggu admin mengisi stok lagi.', { available: 0 });
    if (avail < n) throw err(409, `Stok akun tinggal ${avail}. Kurangi jumlah akun yang diambil.`, { available: avail });
    // 1) potong limit dulu (atomik), 2) ambil akun (SKIP LOCKED), 3) kembalikan limit bila akun yang didapat kurang
    const cut = await sql`UPDATE users SET
            remaining_limit = GREATEST(remaining_limit - ${n}, 0),
            addon_limit = addon_limit - GREATEST(${n} - remaining_limit, 0),
            updated_at = ${now}
        WHERE user_id = ${user.user_id}
          AND remaining_limit + CASE WHEN addon_expires_at > ${now} THEN addon_limit ELSE 0 END >= ${n}
        RETURNING *`;
    if (!cut.length) throw err(409, 'Sisa limit tidak cukup untuk jumlah akun ini', { remaining_limit: Number(user.remaining_limit || 0) });
    const who = String(user.email || '').toLowerCase();
    const got = await sql`UPDATE am_stock SET status = 'claimed', claimed_at = ${now}, claimed_by = ${who}, claimed_via = ${via}
        WHERE id IN (SELECT id FROM am_stock WHERE status = 'available' ORDER BY id LIMIT ${n} FOR UPDATE SKIP LOCKED)
        RETURNING *`;
    let u = cut[0];
    const miss = n - got.length;
    if (miss > 0) {
        const back = await sql`UPDATE users SET remaining_limit = remaining_limit + ${miss}, updated_at = ${Date.now()} WHERE user_id = ${user.user_id} RETURNING *`;
        if (back.length) u = back[0];
    }
    if (!got.length) throw err(409, 'Stok akun premium sedang habis. Tunggu admin mengisi stok lagi.', { available: 0 });
    const left = (await stockCounts(sql)).available;
    return { accounts: got.sort((a, b) => a.id - b.id).map(pub), requested: n, received: got.length, limit_used: got.length, stock_left: left, user: publicUser(u) };
}

export const stockPub = pub;
