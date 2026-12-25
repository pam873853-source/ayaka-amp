/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Uploader Chalxz — upload media (gambar, video, audio, dokumen, stiker, dll) jadi link files.chalxz.my.id
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * RestApis: ayakasync-am.my.id
 * Note: Semua request lewat server Ayaka (API key amk_ milik user).
 *       Alur server Chalxz terbaru: /api/upload/create -> upload ke signed URL Supabase -> /api/upload/complete.
 *       Input sama dengan /tools/uploader: url (bisa banyak dipisah koma), file/base64 (POST JSON),
 *       files: [{ file|url, filename }] (POST JSON), atau multipart/form-data.
 *       Diadaptasi dari scrape "uploader-chalxz" (codex.ataa.my.id) — terima kasih kreator aslinya.
 */
import type { Request, Response as Res } from '../_types';
import { CREATOR, CHANNEL, proxy } from '../_ayaka';
import { collect, formatBytes, type Item } from './uploader';

const BASE = String(process.env.CHALXZ_BASE_URL || 'https://uploader.chalxz.my.id').replace(/\/+$/, '');
const SOURCE = BASE + '/';
const UA = 'AyakaSync/1.0 (+https://ayakasync-am.my.id)';
const HARD_MAX_MB = 50; // batas Supabase Free di server Chalxz

type Handler = (req: Request, res: Res) => any;
type Cfg = { supabaseUrl: string; supabaseAnonKey: string; bucket: string; maxFileMB: number; expiryEnabled: boolean; expiryHours: number | null };

const err = (status: number, message: string) => Object.assign(new Error(message), { status });
const fail = (res: Res, code: number, message: string) =>
    res.status(code).json({ status: false, creator: CREATOR, channel: CHANNEL, source: SOURCE, message });
const ok = (res: Res, message: string, result: any) =>
    res.status(200).json({ status: true, creator: CREATOR, channel: CHANNEL, source: SOURCE, message, result });

const wrap = (fn: Handler): Handler => async (req, res) => {
    try { return await fn(req, res); }
    catch (e: any) {
        const status = Number(e?.status) || (e?.name === 'TimeoutError' || e?.name === 'AbortError' ? 504 : 502);
        return fail(res, status, status === 504 ? 'Upload timeout, coba lagi atau kecilkan ukuran file' : (e?.message || 'Gagal mengupload file'));
    }
};

async function getJson(url: string, init: RequestInit = {}, ms = 20000) {
    const r = await fetch(url, { ...init, headers: { 'User-Agent': UA, Accept: 'application/json', ...(init.headers as any || {}) }, signal: AbortSignal.timeout(ms) });
    const text = await r.text();
    if (/Just a moment\.\.\.|Attention Required!|cf-browser-verification|challenge-platform/i.test(text))
        throw err(502, 'Server Chalxz sedang memblokir permintaan (Cloudflare), coba lagi nanti');
    let data: any = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = null; }
    return { r, data, text };
}

// Konfigurasi publik server Chalxz (Supabase + batas ukuran), di-cache 10 menit
let cfgCache: { t: number; v: Cfg } | null = null;
async function config(): Promise<Cfg> {
    if (cfgCache && Date.now() - cfgCache.t < 10 * 60e3) return cfgCache.v;
    const [pub, set] = await Promise.all([getJson(`${BASE}/api/public-config`), getJson(`${BASE}/api/config`).catch(() => null)]);
    if (!pub.r.ok || !pub.data?.supabaseUrl || !pub.data?.supabaseAnonKey) throw err(502, 'Server Chalxz belum siap (konfigurasi tidak ditemukan)');
    const v: Cfg = {
        supabaseUrl: String(pub.data.supabaseUrl).replace(/\/+$/, ''),
        supabaseAnonKey: String(pub.data.supabaseAnonKey),
        bucket: String(pub.data.bucket || 'chalxz-files'),
        maxFileMB: Math.min(HARD_MAX_MB, Number(set?.data?.maxFileMB) || HARD_MAX_MB),
        expiryEnabled: !!set?.data?.expiryEnabled,
        expiryHours: set?.data?.expiryHours == null ? null : Number(set.data.expiryHours),
    };
    cfgCache = { t: Date.now(), v };
    return v;
}

// Upload satu file ke Chalxz, hasil: link https://files.chalxz.my.id/f/<id>
export async function uploadChalxz(it: Item) {
    const cfg = await config();
    const max = cfg.maxFileMB * 1024 * 1024;
    if (!it.buffer.length) throw err(400, `File ${it.filename} kosong`);
    if (it.buffer.length > max) throw err(413, `File ${it.filename} (${formatBytes(it.buffer.length)}) melebihi batas server Chalxz ${cfg.maxFileMB} MB`);

    // 1. Minta tiket upload
    const prep = await getJson(`${BASE}/api/upload/create`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: it.filename, size: it.buffer.length, contentType: it.type || 'application/octet-stream' }),
    });
    if (!prep.r.ok || !prep.data?.token || !prep.data?.path) {
        cfgCache = null;
        throw err(prep.r.status === 413 ? 413 : prep.r.status >= 500 ? 502 : 400, prep.data?.error || `Gagal menyiapkan upload (HTTP ${prep.r.status})`);
    }
    const { id, path, token } = prep.data;

    // 2. Kirim file ke signed URL Supabase Storage
    const form = new FormData();
    form.append('cacheControl', '3600');
    form.append('', new Blob([it.buffer], { type: it.type || 'application/octet-stream' }), it.filename);
    const encPath = String(path).split('/').map(encodeURIComponent).join('/');
    const put = await getJson(`${cfg.supabaseUrl}/storage/v1/object/upload/sign/${encodeURIComponent(cfg.bucket)}/${encPath}?token=${encodeURIComponent(token)}`, {
        method: 'PUT', body: form,
        headers: { apikey: cfg.supabaseAnonKey, Authorization: `Bearer ${cfg.supabaseAnonKey}`, 'x-upsert': 'false' },
    }, 90000);
    if (!put.r.ok) throw err(502, put.data?.message || put.data?.error || `Gagal mengunggah ke storage (HTTP ${put.r.status})`);

    // 3. Konfirmasi ke server Chalxz -> dapat link publik
    const done = await getJson(`${BASE}/api/upload/complete`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }),
    });
    if (!done.r.ok || !done.data?.url) throw err(502, done.data?.error || `Verifikasi upload gagal (HTTP ${done.r.status})`);
    return {
        id,
        name: done.data.name || it.filename,
        size: Number(done.data.size) || it.buffer.length,
        sizeFormatted: formatBytes(Number(done.data.size) || it.buffer.length),
        mime: it.type,
        url: String(done.data.url).replace(/^http:\/\//i, 'https://'),
        expiresAt: done.data.expiresAt || prep.data.expiresAt || null,
    };
}

// GET/POST /tools/uploader-chalxz
const uploaderChalxz: Handler = wrap(async (req, res) => {
    const items = await collect(req);
    const files = [];
    for (const it of items) {
        const f = await uploadChalxz(it);
        files.push({ ...f, proxyUrl: proxy(req, f.url, SOURCE, f.name) });
    }
    const totalBytes = items.reduce((a, it) => a + it.buffer.length, 0);
    const cfg = await config();
    return ok(res, `${files.length} file berhasil diupload ke Chalxz`, {
        totalFiles: files.length, totalBytes, totalSize: formatBytes(totalBytes),
        maxFileMB: cfg.maxFileMB, expiry: cfg.expiryEnabled ? `${cfg.expiryHours} jam` : 'permanen',
        files,
    });
});

// /tools/uploader lama ikut memakai alur baru (jalur /api/upload Chalxz sudah tidak ada)
export const uploaderChalxzRoutes: Record<string, Handler> = { 'uploader-chalxz': uploaderChalxz, 'uploader': uploaderChalxz };
