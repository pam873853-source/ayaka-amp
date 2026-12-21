/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Image AI — remove background, enhance, upscale, hapus watermark, magic eraser,
 *            object remover & colorize foto
 * Creator: AyakaSync (t.me/AyakaSync)
 * RestApis: ayakasync-am.my.id
 * Note: Gambar diproses lewat server Ayaka, hasil dikirim langsung (PNG) atau
 *       lewat link /image/download (link asli tidak pernah dikirim ke user).
 */
import sharp from 'sharp';
import { Request, Response } from '../_types';
import { ok, fail, q, bad, Handler, CREATOR, CHANNEL, getBuffer } from '../_ayaka';
import * as ez from './_ezmaker';

const BASE = 'https://ayakasync-am.my.id/api/v1';
const MAX_SIDE = 2048;
// Batas Vercel 60 detik -> polling maksimal ~50 detik
const RUN = { timeoutMs: 45000, pollMs: 2500 };
const RESULT_HOSTS = /^(art-global|temp|oss-global|art)\.ezmaker\.ai$/i;

const wrap = (fn: Handler): Handler => async (req, res) => {
    try { return await fn(req, res); }
    catch (e: any) {
        const up = e?.response?.status;
        const notImage = /unsupported image format|Input buffer contains unsupported|corrupt header|bad seek/i.test(e?.message || '');
        if (notImage) return fail(res, 400, 'File bukan gambar yang didukung (JPG, PNG, WEBP, GIF, AVIF, TIFF)');
        if (up) return fail(res, up < 500 ? 400 : 502, `Gagal mengambil gambar dari URL (HTTP ${up})`);
        if (/usage limit|quota|come back tomorrow/i.test(e?.message || '')) return fail(res, 429, 'Kuota gratis harian tool ini sudah habis, coba lagi besok (reset jam 08:00 WITA)');
        const code = e?.code === 400 || e?.code === 'EZMAKER_BAD_TYPE' ? 400 : e?.code === 'EZMAKER_TIMEOUT' ? 504 : 500;
        return fail(res, code, e?.message || 'Gagal memproses gambar');
    }
};

const encodeId = (u: string) => Buffer.from(u).toString('base64url');
const decodeId = (id: string) => { try { return Buffer.from(id, 'base64url').toString('utf8'); } catch { return ''; } };
const dlLink = (req: Request, url: string) => {
    const key = (req as any).apiKey;
    return `${(req as any).baseUrl || BASE}/image/download?id=${encodeId(url)}${key ? `&apikey=${encodeURIComponent(key)}` : ''}`;
};
const wantsJson = (req: Request) => /^(1|true|yes|ya|json)$/i.test(q(req, 'json', 'response'));

// area: "x,y,lebar,tinggi" (pixel gambar asli), bisa banyak dipisah ";"
function parseAreas(raw: string) {
    return raw.split(';').map(s => s.trim()).filter(Boolean).map(part => {
        const n = part.split(',').map(v => Number(v.trim()));
        if (n.length !== 4 || n.some(v => !Number.isFinite(v)) || n[2] <= 0 || n[3] <= 0 || n[0] < 0 || n[1] < 0)
            throw bad("Format 'area' salah. Contoh: area=100,50,200,150 (x,y,lebar,tinggi) — bisa banyak dipisah ';'");
        return n;
    }).slice(0, 20);
}

// tandai area yang mau dihapus dengan kuas putih (sama seperti editor aslinya)
async function paintMask(buffer: Buffer, req: Request, origW: number, outW: number, outH: number) {
    const area = q(req, 'area', 'box');
    const maskUrl = q(req, 'mask');
    if (!area && !maskUrl) throw bad("Isi parameter 'area' (x,y,lebar,tinggi) atau 'mask' (link gambar mask: putih = dihapus) untuk menandai objek");
    const k = outW / origW;
    const layers: any[] = [];
    if (area) {
        const rects = parseAreas(area).map(([x, y, w, h]) => `<rect x="${Math.round(x * k)}" y="${Math.round(y * k)}" width="${Math.max(1, Math.round(w * k))}" height="${Math.max(1, Math.round(h * k))}" rx="${Math.round(Math.min(w, h) * k * 0.15)}" fill="#ffffff"/>`).join('');
        layers.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${outW}" height="${outH}">${rects}</svg>`) });
    }
    if (maskUrl) {
        const m = await sharp(await getBuffer(maskUrl)).resize(outW, outH, { fit: 'fill' }).flatten({ background: '#000' }).greyscale().threshold(128).toBuffer();
        // putih = area dihapus, hitam = dibiarkan -> jadikan lapisan putih dengan alpha dari mask
        const white = await sharp({ create: { width: outW, height: outH, channels: 3, background: '#ffffff' } }).joinChannel(m).png().toBuffer();
        layers.push({ input: white });
    }
    return sharp(buffer).composite(layers).jpeg({ quality: 92 }).toBuffer();
}

// ambil gambar dari URL, normalisasi (maks 2048px) -> JPG / PNG (jika transparan)
async function loadImage(req: Request, needMask = false) {
    const url = q(req, 'url', 'image', 'img');
    if (!url) throw bad("Parameter 'url' (link gambar) wajib diisi");
    const buf = await getBuffer(url);
    const img = sharp(buf, { animated: false }).rotate();
    const meta = await img.metadata();
    if (!meta.width || !meta.height) throw bad('File bukan gambar yang valid');
    const resized = img.resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true });
    if (needMask) {
        const flat = await resized.flatten({ background: '#ffffff' }).jpeg({ quality: 92 }).toBuffer({ resolveWithObject: true });
        const out = await paintMask(flat.data, req, (meta.orientation || 1) >= 5 ? meta.height : meta.width, flat.info.width, flat.info.height);
        return { buffer: out, mime: 'image/jpeg', filename: 'image.jpg', width: meta.width, height: meta.height };
    }
    if (meta.hasAlpha) return { buffer: await resized.png().toBuffer(), mime: 'image/png', filename: 'image.png', width: meta.width, height: meta.height };
    return { buffer: await resized.jpeg({ quality: 92 }).toBuffer(), mime: 'image/jpeg', filename: 'image.jpg', width: meta.width, height: meta.height };
}

async function sendResult(req: Request, res: Response, url: string, tool: string, extra: Record<string, any> = {}) {
    if (wantsJson(req)) return ok(res, { tool, ...extra, url: dlLink(req, url) }, 'Gambar berhasil diproses');
    return pipeImage(res, url, `${tool}-ayaka.png`);
}

// kirim gambar hasil; > 4MB di-stream agar tidak kena batas respon 4.5MB Vercel
async function pipeImage(res: Response, url: string, filename: string) {
    const r = await fetch(url, { signal: AbortSignal.timeout(25000) });
    if (!r.ok || !r.body) return fail(res, 404, 'Hasil gambar tidak ditemukan atau sudah kedaluwarsa, ulangi proses');
    const headers: Record<string, string> = { 'Content-Type': r.headers.get('content-type') || 'image/png', 'Content-Disposition': `inline; filename="${filename}"`, 'X-Creator': CREATOR, 'X-Channel': CHANNEL };
    const len = Number(r.headers.get('content-length') || 0);
    if ((res as any).stream && (!len || len > 4 * 1024 * 1024)) { if (len) headers['Content-Length'] = String(len); return (res as any).stream(r.body, 200, headers); }
    const buf = Buffer.from(await r.arrayBuffer());
    res.set(headers);
    return res.send(buf);
}

const tool = (name: string, run: (img: any, req: Request) => Promise<any>, extra?: (req: Request) => Record<string, any>, needMask = false) => wrap(async (req, res) => {
    const opts = extra ? extra(req) : {};
    const img = await loadImage(req, needMask);
    const out = await run(img, req);
    if (!out?.resultUrl) throw new Error('Hasil gambar kosong, coba lagi');
    return sendResult(req, res, out.resultUrl, name, opts);
});
const optsOf = (img: any, more: Record<string, any> = {}) => ({ ...RUN, mime: img.mime, filename: img.filename, ...more });

const creativeOf = (req: Request) => {
    const v = q(req, 'creative', 'level');
    if (v === '') return 0.35;
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0.01 || n > 1) throw bad("Parameter 'creative' harus angka 0.01 sampai 1");
    return Math.round(n * 100) / 100;
};
const scaleOf = (req: Request) => {
    const v = q(req, 'scale');
    if (v === '') return 2;
    const n = Number(v);
    if (![2, 3, 4].includes(n)) throw bad("Parameter 'scale' harus 2, 3, atau 4");
    return n;
};
const typeOf = (req: Request) => {
    const t = (q(req, 'type') || 'auto').toLowerCase();
    if (!ez.WATERMARK_TYPES.includes(t)) throw bad(`Parameter 'type' harus salah satu: ${ez.WATERMARK_TYPES.join(', ')}`);
    return t;
};

export const ezRoutes: Record<string, Handler> = {
    removebg: tool('removebg', img => ez.removeBackground(img.buffer, optsOf(img))),
    enhance: tool('enhance', (img, req) => ez.enhancePhoto(img.buffer, optsOf(img, { creative: creativeOf(req) })), req => ({ creative: creativeOf(req) })),
    upscale: tool('upscale', (img, req) => ez.upscaleImage(img.buffer, optsOf(img, { scale: scaleOf(req) })), req => ({ scale: scaleOf(req) })),
    'remove-watermark': tool('remove-watermark', (img, req) => ez.removeWatermark(img.buffer, optsOf(img, { type: typeOf(req), prompt: q(req, 'prompt') })), req => ({ type: typeOf(req) })),
    'magic-eraser': tool('magic-eraser', (img, req) => ez.magicEraser(img.buffer, optsOf(img, { prompt: q(req, 'prompt', 'object') })), undefined, true),
    'remove-object': tool('remove-object', (img, req) => ez.removeObject(img.buffer, optsOf(img, { prompt: q(req, 'prompt', 'object') })), undefined, true),
    colorize: tool('colorize', img => ez.colorizePhoto(img.buffer, optsOf(img))),
    download: wrap(async (req, res) => {
        const id = q(req, 'id');
        if (!id) throw bad("Parameter 'id' wajib diisi");
        const url = decodeId(id);
        let host = '';
        try { host = new URL(url).hostname; } catch { /* invalid */ }
        if (!/^https:\/\//.test(url) || !RESULT_HOSTS.test(host)) throw bad('ID download tidak valid');
        return pipeImage(res, url, 'ayaka-image.png');
    }),
};
