/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * CDN Uploader (DropToCDN) — upload file, dapat link CDN publik instan
 * Creator: AyakaSync (t.me/AyakaSync)
 * RestApis: ayakasync-am.my.id
 * Note: Semua request lewat server Ayaka (API key amk_ milik user).
 *       Upload memakai mode guest DropToCDN (retensi 1/3/7 hari).
 *       Isi env DROPTOCDN_API_KEY (dtc_...) untuk membuka: page (publish HTML),
 *       info, list, delete, retensi custom & never_expire (plan berbayar DropToCDN).
 */
import { Request, Response } from '../_types';

const CREATOR = 'AyakaSync';
const CHANNEL = 'https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o';
const API = 'https://api.droptocdn.com/v1';
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const MAX_B64_BYTES = 4 * 1024 * 1024;   // batas body Vercel ~4.5MB
const MAX_URL_BYTES = 50 * 1024 * 1024;  // file dari url maksimal 50 MB
const GUEST_DAYS = [1, 3, 7];

type Handler = (req: Request, res: Response) => any;

const dtcKey = () => String(process.env.DROPTOCDN_API_KEY || '').trim();

const fail = (res: Response, code: number, message: string, extra: Record<string, any> = {}) =>
    res.status(code).json({ status: false, creator: CREATOR, channel: CHANNEL, message, ...extra });

const ok = (res: Response, message: string, result: any, code = 200) =>
    res.status(code).json({ status: true, creator: CREATOR, channel: CHANNEL, message, result });

const pick = (req: Request, ...keys: string[]) => {
    for (const k of keys) {
        const v = req.body?.[k] ?? req.query?.[k];
        if (v !== undefined && v !== null && String(v).trim() !== '') return v;
    }
    return undefined;
};

const err = (status: number, message: string) => Object.assign(new Error(message), { status });

const wrap = (fn: Handler): Handler => async (req, res) => {
    try { return await fn(req, res); }
    catch (e: any) {
        const status = Number(e?.status) || (e?.name === 'TimeoutError' ? 504 : 502);
        return fail(res, status, e?.message || 'Gagal memproses CDN');
    }
};

const needKey = (res: Response) =>
    fail(res, 503, 'Fitur ini butuh DROPTOCDN_API_KEY di server Ayaka (belum diatur). Upload file tetap bisa dipakai.');

const safeName = (s: string) => String(s || 'ayakasync-file').replace(/[^\w.\- ]+/g, '').replace(/\s+/g, '_').slice(0, 120) || 'ayakasync-file';

// Blok host lokal / private (anti SSRF)
function publicUrl(raw: string) {
    let u: URL;
    try { u = new URL(raw); } catch { throw err(400, "Parameter 'url' tidak valid"); }
    if (!/^https?:$/.test(u.protocol)) throw err(400, "Parameter 'url' harus diawali http:// atau https://");
    const h = u.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal') || h === '0.0.0.0' || h === '::1'
        || /^(127|10)\./.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h)
        || /^f[cd][0-9a-f]{2}:/i.test(h) || /^fe80:/i.test(h)) throw err(400, 'Host url tidak diizinkan');
    return u;
}

function nameFromUrl(u: URL, ctype: string) {
    const last = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || '');
    if (/\.[a-z0-9]{1,8}$/i.test(last)) return safeName(last);
    const ext = (ctype.split(';')[0].split('/')[1] || 'bin').replace(/[^a-z0-9]/gi, '').slice(0, 8) || 'bin';
    return `ayakasync-${Date.now()}.${ext}`;
}

// Ambil file: url publik ATAU base64 (POST JSON { file, filename })
async function readFile(req: Request): Promise<{ buffer: Buffer; filename: string; type: string }> {
    const url = pick(req, 'url');
    const given = pick(req, 'filename', 'name');
    if (url) {
        const u = publicUrl(String(url).trim());
        const r = await fetch(u, { headers: { 'User-Agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(30000) });
        if (!r.ok) throw err(400, `Gagal mengambil file dari url (HTTP ${r.status})`);
        const len = Number(r.headers.get('content-length') || 0);
        if (len > MAX_URL_BYTES) throw err(413, 'File dari url maksimal 50 MB');
        const buffer = Buffer.from(await r.arrayBuffer());
        if (!buffer.length) throw err(400, 'File dari url kosong');
        if (buffer.length > MAX_URL_BYTES) throw err(413, 'File dari url maksimal 50 MB');
        const type = r.headers.get('content-type') || 'application/octet-stream';
        return { buffer, filename: given ? safeName(String(given)) : nameFromUrl(u, type), type };
    }
    const b64 = pick(req, 'file', 'base64');
    if (b64) {
        const s = String(b64);
        const m = s.match(/^data:([^;,]+)?(?:;[^,]*)?;base64,(.*)$/s);
        const buffer = Buffer.from(m ? m[2] : s, 'base64');
        if (!buffer.length) throw err(400, "Parameter 'file' bukan base64 yang valid");
        if (buffer.length > MAX_B64_BYTES) throw err(413, 'File base64 maksimal 4 MB, untuk file besar gunakan parameter url');
        const type = (m && m[1]) || 'application/octet-stream';
        const ext = (type.split('/')[1] || 'bin').replace(/[^a-z0-9]/gi, '').slice(0, 8) || 'bin';
        return { buffer, filename: safeName(String(given || `ayakasync-${Date.now()}.${ext}`)), type };
    }
    throw err(400, "Parameter 'url' (link file publik) atau 'file' (base64 via POST JSON) diperlukan");
}

async function call(path: string, init: RequestInit = {}, _auth = false) {
    const headers: Record<string, string> = { 'User-Agent': 'AyakaSync-RestApi', Accept: 'application/json', ...(init.headers as any || {}) };
    const key = dtcKey();
    // Key dtc_ dikirim juga saat upload agar file masuk akun (retensi custom / never_expire)
    if (key) headers.Authorization = `Bearer ${key}`;
    const r = await fetch(API + path, { ...init, headers, signal: AbortSignal.timeout(50000) });
    if (r.status === 204) return { status: 204, data: null };
    const text = await r.text();
    let data: any = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = { message: text.slice(0, 200) }; }
    if (!r.ok) {
        const msg = data?.message || data?.error || `DropToCDN error (HTTP ${r.status})`;
        throw err(r.status >= 500 ? 502 : r.status, msg);
    }
    return { status: r.status, data };
}

const shape = (d: any) => ({
    id: d?.id,
    url: d?.url,
    filename: d?.original_name,
    size: d?.size,
    mimetype: d?.mime_type,
    expires_at: d?.expires_at ?? null,
});

function retention(req: Request) {
    const raw = pick(req, 'retention_days', 'days', 'expire');
    const neverRaw = pick(req, 'never_expire');
    const never = /^(1|true|yes|ya)$/i.test(String(neverRaw ?? ''));
    let days = raw === undefined ? 7 : parseInt(String(raw), 10);
    if (!Number.isFinite(days) || days < 1) throw err(400, "Parameter 'retention_days' harus angka >= 1");
    if (!dtcKey()) {
        if (never) throw err(400, 'never_expire hanya untuk plan berbayar DropToCDN (DROPTOCDN_API_KEY belum diatur)');
        if (!GUEST_DAYS.includes(days)) throw err(400, "Parameter 'retention_days' harus 1, 3, atau 7");
    }
    return { days, never };
}

// GET/POST /tools/cdn — upload file ke CDN
const upload = wrap(async (req, res) => {
    const { days, never } = retention(req);
    const f = await readFile(req);
    const form = new FormData();
    form.append('file', new Blob([f.buffer], { type: f.type }), f.filename);
    form.append('retention_days', String(days));
    if (never) form.append('never_expire', 'true');
    const { data } = await call('/files', { method: 'POST', body: form });
    return ok(res, 'File berhasil diupload ke CDN', { creator: CREATOR, ...shape(data), retention_days: never ? null : days }, 201);
});

// POST /tools/cdn/page — publish HTML jadi halaman web publik (butuh DROPTOCDN_API_KEY)
const page = wrap(async (req, res) => {
    if (!dtcKey()) return needKey(res);
    const html = pick(req, 'html');
    if (!html) return fail(res, 400, "Parameter 'html' diperlukan");
    const { days, never } = retention(req);
    const { data } = await call('/pages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ html: String(html), retention_days: days, ...(never ? { never_expire: true } : {}) }),
    }, true);
    return ok(res, 'Halaman berhasil dipublish', { creator: CREATOR, id: data?.id, url: data?.url, expires_at: data?.expires_at ?? null }, 201);
});

const ID_RE = /^[a-zA-Z0-9-]{8,64}$/;
const fileId = (req: Request) => {
    const id = String(pick(req, 'id') || '').trim();
    if (!ID_RE.test(id)) throw err(400, "Parameter 'id' diperlukan (id file dari hasil upload)");
    return id;
};

// GET /tools/cdn/info?id= — metadata file (butuh DROPTOCDN_API_KEY)
const info = wrap(async (req, res) => {
    if (!dtcKey()) return needKey(res);
    const { data } = await call(`/files/${encodeURIComponent(fileId(req))}`, {}, true);
    return ok(res, 'Info file CDN', shape(data));
});

// GET /tools/cdn/list?limit=&cursor=&page= — daftar file (butuh DROPTOCDN_API_KEY)
const list = wrap(async (req, res) => {
    if (!dtcKey()) return needKey(res);
    const q = new URLSearchParams();
    const limit = pick(req, 'limit'); const cursor = pick(req, 'cursor'); const pg = pick(req, 'page');
    if (limit) q.set('limit', String(Math.min(100, Math.max(1, parseInt(String(limit), 10) || 20))));
    if (cursor && pg) return fail(res, 400, "Pakai salah satu: 'cursor' atau 'page'");
    if (cursor) q.set('cursor', String(cursor));
    if (pg) q.set('page', String(Math.max(1, parseInt(String(pg), 10) || 1)));
    const { data } = await call(`/files${q.toString() ? '?' + q : ''}`, {}, true);
    return ok(res, 'Daftar file CDN', {
        data: (data?.data || []).map(shape),
        has_more: !!data?.has_more,
        next_cursor: data?.next_cursor ?? null,
        ...(data?.total !== undefined ? { page: data.page, limit: data.limit, total: data.total } : {}),
    });
});

// GET/DELETE /tools/cdn/delete?id= — hapus file permanen (butuh DROPTOCDN_API_KEY)
const remove = wrap(async (req, res) => {
    if (!dtcKey()) return needKey(res);
    const id = fileId(req);
    await call(`/files/${encodeURIComponent(id)}`, { method: 'DELETE' }, true);
    return ok(res, 'File CDN berhasil dihapus', { id, deleted: true });
});

export const cdnRoutes: Record<string, Handler> = {
    cdn: upload,
    'cdn/page': page,
    'cdn/info': info,
    'cdn/list': list,
    'cdn/delete': remove,
};
