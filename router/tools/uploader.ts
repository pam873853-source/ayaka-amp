/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * File Uploader (Chalxz Uploader) — upload gambar, video, audio, dokumen, arsip, apk, dll
 * Creator: AyakaSync (t.me/AyakaSync)
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * RestApis: ayakasync-am.my.id
 * Note: Semua request lewat server Ayaka (API key amk_ milik user).
 *       Maksimal 20 file per request, total ±48 MB (batas server Chalxz ~50 MB).
 *       Input: url (link file publik, bisa banyak dipisah koma), file/base64 (POST JSON),
 *       files: [{ file, filename }] (POST JSON), atau multipart/form-data (field "files").
 */
import type { Request, Response as Res } from '../_types';
import { CREATOR, CHANNEL, UA, proxy } from '../_ayaka';

const SOURCE = 'https://uploader.chalxz.my.id/';
const UPLOAD_URL = 'https://uploader.chalxz.my.id/api/upload';
const MAX_FILES = 20;
const MAX_TOTAL = 48 * 1024 * 1024;

const MIME: Record<string, string> = {
    jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml',
    mp4: 'video/mp4', mkv: 'video/x-matroska', webm: 'video/webm', mov: 'video/quicktime',
    mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', m4a: 'audio/mp4', flac: 'audio/flac',
    pdf: 'application/pdf', zip: 'application/zip', rar: 'application/vnd.rar', '7z': 'application/x-7z-compressed',
    tar: 'application/x-tar', gz: 'application/gzip', txt: 'text/plain', json: 'application/json',
    js: 'application/javascript', html: 'text/html', css: 'text/css',
    apk: 'application/vnd.android.package-archive', jar: 'application/java-archive',
};
const EXT: Record<string, string> = Object.fromEntries(Object.entries(MIME).reverse().map(([e, m]) => [m, e]));

type Handler = (req: Request, res: Res) => any;
export type Item = { buffer: Buffer; filename: string; type: string };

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

export const formatBytes = (b: number) => {
    if (!Number.isFinite(b) || b < 1024) return `${b || 0} B`;
    const u = ['KB', 'MB', 'GB']; let v = b / 1024, i = 0;
    while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
    return `${v.toFixed(2)} ${u[i]}`;
};
const safeName = (s: string) => String(s || '').replace(/[^\w.\- ]+/g, '').replace(/\s+/g, '_').slice(0, 120);
const extOf = (n: string) => (n.match(/\.([a-z0-9]{1,8})$/i)?.[1] || '').toLowerCase();
const mimeOf = (name: string, given?: string) => {
    const g = String(given || '').split(';')[0].trim().toLowerCase();
    return MIME[extOf(name)] || (g && g !== 'application/octet-stream' ? g : 'application/octet-stream');
};
const withExt = (name: string, type: string) => extOf(name) ? name : `${name}.${EXT[type] || (type.split('/')[1] || 'bin').replace(/[^a-z0-9]/gi, '').slice(0, 8) || 'bin'}`;
const autoName = (i: number) => `ayakasync-${Date.now()}${i ? '-' + (i + 1) : ''}`;

const read = (req: Request, ...keys: string[]) => {
    for (const k of keys) {
        const v = (req.body && !Buffer.isBuffer(req.body) ? req.body[k] : undefined) ?? req.query?.[k];
        if (v !== undefined && v !== null && !(typeof v === 'string' && !v.trim())) return v;
    }
    return undefined;
};
const list = (v: any): string[] => (Array.isArray(v) ? v : String(v ?? '').split(','))
    .map((s: any) => String(s ?? '').trim()).filter(Boolean);

// Blok host lokal / private (anti SSRF)
function publicUrl(raw: string) {
    let u: URL;
    try { u = new URL(raw); } catch { throw err(400, `Url tidak valid: ${raw.slice(0, 80)}`); }
    if (!/^https?:$/.test(u.protocol)) throw err(400, 'Url harus diawali http:// atau https://');
    const h = u.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal') || h === '0.0.0.0' || h === '::1'
        || /^(127|10)\./.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h)
        || /^f[cd][0-9a-f]{2}:/i.test(h) || /^fe80:/i.test(h)) throw err(400, 'Host url tidak diizinkan');
    return u;
}

async function fromUrl(raw: string, i: number, given?: string): Promise<Item> {
    const u = publicUrl(raw);
    const r = await fetch(u, { headers: { 'User-Agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(25000) });
    if (!r.ok) throw err(400, `Gagal mengambil file dari url (HTTP ${r.status}): ${raw.slice(0, 80)}`);
    if (Number(r.headers.get('content-length') || 0) > MAX_TOTAL) throw err(413, `Total file maksimal ${formatBytes(MAX_TOTAL)}`);
    const buffer = Buffer.from(await r.arrayBuffer());
    if (!buffer.length) throw err(400, `File dari url kosong (0 B): ${raw.slice(0, 80)}`);
    const last = safeName(decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || ''));
    const base = safeName(given || '') || (extOf(last) ? last : autoName(i));
    const type = mimeOf(base, r.headers.get('content-type') || '');
    return { buffer, filename: withExt(base, type), type };
}

function fromBase64(s: string, i: number, given?: string): Item {
    const m = String(s).match(/^data:([^;,]+)?(?:;[^,]*)?;base64,(.*)$/s);
    const buffer = Buffer.from((m ? m[2] : String(s)).replace(/\s+/g, ''), 'base64');
    if (!buffer.length) throw err(400, "Parameter 'file' bukan base64 yang valid");
    const base = safeName(given || '') || autoName(i);
    const type = mimeOf(base, m?.[1]);
    return { buffer, filename: withExt(base, type), type };
}

async function fromMultipart(req: Request): Promise<Item[]> {
    const ct = String(req.headers?.['content-type'] || '');
    const body: any = req.body;
    if (!/multipart\/form-data/i.test(ct) || !(Buffer.isBuffer(body) || body instanceof Uint8Array)) return [];
    const form = await new globalThis.Response(body, { headers: { 'content-type': ct } }).formData();
    const out: Item[] = [];
    for (const [, v] of form.entries()) {
        if (typeof v === 'string') continue;
        const buffer = Buffer.from(await (v as any).arrayBuffer());
        if (!buffer.length) continue;
        const name = safeName((v as any).name || '') || autoName(out.length);
        const type = mimeOf(name, (v as any).type);
        out.push({ buffer, filename: withExt(name, type), type });
    }
    return out;
}

export async function collect(req: Request): Promise<Item[]> {
    const items: Item[] = await fromMultipart(req);
    const names = list(read(req, 'filename', 'name'));

    // files: [{ file|base64|url, filename }]
    const arr = read(req, 'files');
    if (Array.isArray(arr)) {
        for (const f of arr) {
            const idx = items.length;
            if (typeof f === 'string') items.push(/^https?:\/\//i.test(f) ? await fromUrl(f, idx) : fromBase64(f, idx));
            else if (f && (f.url || f.link)) items.push(await fromUrl(String(f.url || f.link), idx, f.filename || f.name));
            else if (f && (f.file || f.base64 || f.data)) items.push(fromBase64(String(f.file || f.base64 || f.data), idx, f.filename || f.name));
            if (items.length > MAX_FILES) throw err(400, `Maksimal ${MAX_FILES} file sekaligus`);
        }
    }
    const urls = list(read(req, 'url', 'urls', 'link'));
    const b64 = read(req, 'file', 'base64');
    const b64s = Array.isArray(b64) ? b64.map(String) : b64 ? [String(b64)] : [];
    if (items.length + urls.length + b64s.length > MAX_FILES) throw err(400, `Maksimal ${MAX_FILES} file sekaligus`);
    let n = 0;
    for (const u of urls) items.push(await fromUrl(u, items.length, names[n++]));
    for (const s of b64s) items.push(fromBase64(s, items.length, names[n++]));

    if (!items.length) throw err(400, "Parameter 'url' (link file publik, bisa banyak dipisah koma), 'file' (base64 via POST JSON), 'files' (array) atau multipart field 'files' diperlukan");
    const total = items.reduce((a, it) => a + it.buffer.length, 0);
    if (total > MAX_TOTAL) throw err(413, `Total file ${formatBytes(total)} melebihi batas ${formatBytes(MAX_TOTAL)}`);
    return items;
}

// GET/POST /tools/uploader
const uploader: Handler = wrap(async (req, res) => {
    const items = await collect(req);
    const form = new FormData();
    for (const it of items) form.append('files', new Blob([it.buffer], { type: it.type }), it.filename);

    const r = await fetch(UPLOAD_URL, { method: 'POST', body: form, headers: { 'User-Agent': 'AyakaSync/1.0' }, signal: AbortSignal.timeout(50000) });
    const text = await r.text();
    if (/Just a moment\.\.\.|Attention Required!|cf-browser-verification|challenge-platform|Verify you are human/i.test(text))
        throw err(502, 'Server upload sedang memblokir permintaan (Cloudflare), coba lagi nanti');
    let json: any = null;
    try { json = text ? JSON.parse(text) : null; } catch { json = null; }
    if (r.status === 413) throw err(413, 'File terlalu besar untuk server upload (maksimal ±50 MB per request)');
    if (!r.ok) throw err(502, json?.error || json?.message || `Server upload error (HTTP ${r.status})`);
    if (!json?.ok || !Array.isArray(json.files)) throw err(502, json?.error || json?.message || 'Upload gagal');

    const https = (u: string) => String(u || '').replace(/^http:\/\//i, 'https://');
    const files = json.files.map((f: any) => ({
        id: f.id,
        name: f.originalName,
        size: f.size,
        sizeFormatted: formatBytes(f.size),
        mime: f.mime,
        uploadedAt: f.uploadedAt,
        url: https(f.url),
        downloadUrl: https(f.downloadUrl),
        proxyUrl: proxy(req, https(f.downloadUrl), SOURCE, f.originalName),
    }));
    const totalBytes = items.reduce((a, it) => a + it.buffer.length, 0);
    return ok(res, `${files.length} file berhasil diupload`, { totalFiles: files.length, totalBytes, totalSize: formatBytes(totalBytes), files });
});

export const uploaderRoutes: Record<string, Handler> = { 'uploader': uploader };
