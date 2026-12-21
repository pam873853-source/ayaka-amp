/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * File Converter (video, audio, gambar, dokumen, ebook, arsip) + Compress + Merge PDF
 * Creator: AyakaSync (t.me/AyakaSync)
 * RestApis: ayakasync-am.my.id
 * Note: Semua proses lewat server Ayaka, hasil di-download lewat /tools/convert/download
 *       (link asli converter tidak pernah dikirim ke user).
 */
import { Request, Response } from '../_types';
import * as fc from './_freeconvert';

const CREATOR = 'AyakaSync';
const CHANNEL = 'https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o';
const BASE = 'https://ayakasync-am.my.id/api/v1';
// Batas waktu Vercel 60 detik -> polling maksimal ~48 detik
const RUN = { pollTimeoutMs: 48000, pollIntervalMs: 1500, timeoutMs: 25000 };
const MAX_B64_BYTES = 4 * 1024 * 1024; // batas body Vercel ~4.5MB
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

type Handler = (req: Request, res: Response) => any;

const fail = (res: Response, code: number, message: string, extra: Record<string, any> = {}) =>
    res.status(code).json({ status: false, creator: CREATOR, channel: CHANNEL, message, ...extra });

const ok = (res: Response, message: string, result: any) =>
    res.json({ status: true, creator: CREATOR, channel: CHANNEL, message, result });

const pick = (req: Request, ...keys: string[]) => {
    for (const k of keys) {
        const v = req.body?.[k] ?? req.query?.[k];
        if (v !== undefined && v !== null && String(v).trim() !== '') return v;
    }
    return undefined;
};

function statusOf(e: any) {
    const c = String(e?.code || '');
    if (c === 'FREECONVERT_INVALID_INPUT' || c === 'FREECONVERT_NOT_SUPPORTED') return 400;
    if (c === 'FREECONVERT_PREMIUM') return 413;
    if (c === 'FREECONVERT_LIMIT' || c === 'FREECONVERT_RATE_LIMITED') return 429;
    if (c === 'FREECONVERT_TIMEOUT') return 504;
    return 502;
}
const wrap = (fn: Handler): Handler => async (req, res) => {
    try { return await fn(req, res); }
    catch (e: any) { return fail(res, statusOf(e), e?.message || 'Gagal memproses file', e?.code ? { code: String(e.code).replace('FREECONVERT_', '') } : {}); }
};

// Opsi lanjutan: ?options={"image_custom_width":200} atau body.options (object)
function advanced(req: Request) {
    const raw = pick(req, 'options', 'advanced');
    if (!raw) return {};
    if (typeof raw === 'object') return raw;
    try { const o = JSON.parse(String(raw)); return o && typeof o === 'object' ? o : {}; }
    catch { throw Object.assign(new Error("Parameter 'options' harus JSON valid, contoh: {\"image_custom_width\":200}"), { code: 'FREECONVERT_INVALID_INPUT' }); }
}

// Ambil input: url publik ATAU file base64 (POST JSON: { file, filename })
function readInput(req: Request, key = 'url', fileKey = 'file') {
    const url = pick(req, key);
    if (url) {
        const u = String(url).trim();
        if (!/^https?:\/\/[^\s]+\.[^\s]+/i.test(u)) throw Object.assign(new Error(`Parameter '${key}' harus diawali http:// atau https://`), { code: 'FREECONVERT_INVALID_INPUT' });
        return u;
    }
    const b64 = pick(req, fileKey, 'base64');
    if (b64) {
        const s = String(b64);
        const m = s.match(/^data:([^;]+);base64,(.*)$/s);
        const buf = Buffer.from(m ? m[2] : s, 'base64');
        if (!buf.length) throw Object.assign(new Error(`Parameter '${fileKey}' bukan base64 yang valid`), { code: 'FREECONVERT_INVALID_INPUT' });
        if (buf.length > MAX_B64_BYTES) throw Object.assign(new Error('File base64 maksimal 4 MB, untuk file besar gunakan parameter url'), { code: 'FREECONVERT_PREMIUM' });
        return { buffer: buf };
    }
    throw Object.assign(new Error(`Parameter '${key}' (link file publik) atau '${fileKey}' (base64 via POST) diperlukan`), { code: 'FREECONVERT_INVALID_INPUT' });
}

// Token download = base64url dari link hasil; hanya host converter yang diizinkan (anti open-proxy)
const HOST_RE = /^[a-z0-9-]+\.freeconvert\.com$/i;
const encodeId = (url: string) => Buffer.from(url).toString('base64url');
function decodeId(id: string) {
    try {
        const u = new URL(Buffer.from(id, 'base64url').toString('utf8'));
        return u.protocol === 'https:' && HOST_RE.test(u.hostname) ? u.toString() : null;
    } catch { return null; }
}
const safeName = (s: string) => String(s || 'ayakasync-file').replace(/[^\w.\- ]+/g, '').replace(/\s+/g, '_').slice(0, 120) || 'ayakasync-file';

function downloadUrl(req: Request, url: string, filename: string) {
    const base = req.baseUrl || BASE;
    const key = req.apiKey;
    return `${base}/tools/convert/download?id=${encodeId(url)}&name=${encodeURIComponent(safeName(filename))}${key ? `&apikey=${encodeURIComponent(key)}` : ''}`;
}

const wantsFile = (req: Request) => /^(1|true|yes|ya|file)$/i.test(String(pick(req, 'direct', 'response') ?? ''));

async function streamResult(res: Response, url: string, filename: string) {
    const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(55000) });
    if (!r.ok || !r.body) return fail(res, r.status === 404 ? 404 : 502, 'File hasil tidak ditemukan atau sudah kedaluwarsa (±2 jam), ulangi konversi');
    const ext = fc.extOf(filename);
    const headers: Record<string, string> = {
        'Content-Type': fc.mimeOf(ext),
        'Content-Disposition': `attachment; filename="${safeName(filename)}"`,
        'X-Creator': CREATOR,
    };
    const len = r.headers.get('content-length');
    if (len) headers['Content-Length'] = len;
    if (res.stream) return res.stream(r.body as any, 200, headers);
    const buf = Buffer.from(await r.arrayBuffer());
    res.set(headers);
    return res.status(200).send(buf);
}

function shape(req: Request, r: any, extra: Record<string, any> = {}) {
    return {
        creator: CREATOR,
        operation: r.operation,
        from: r.from,
        to: r.to,
        filename: r.filename,
        mimetype: fc.mimeOf(fc.extOf(r.filename)),
        ...extra,
        download_url: downloadUrl(req, r.url, r.filename),
        expired: 'Link download berlaku ±2 jam',
    };
}

// GET/POST /api/v1/tools/convert?url=<link file>&to=<format>[&from=][&filename=][&options={json}][&direct=true]
export const convert: Handler = wrap(async (req, res) => {
    const to = fc.cleanFormat(pick(req, 'to', 'format', 'output'));
    if (!to) return fail(res, 400, "Parameter 'to' diperlukan. Contoh: ?url=https://.../foto.png&to=jpg");
    const input = readInput(req);
    const from = fc.cleanFormat(pick(req, 'from', 'input'));
    const filename = pick(req, 'filename') ? String(pick(req, 'filename')) : undefined;
    if (typeof input !== 'string' && !from && !(filename && fc.extOf(filename))) return fail(res, 400, "Upload base64 butuh 'filename' (mis. foto.png) atau 'from'");
    const r = await fc.convert(input, { ...RUN, to, from: from || undefined, filename, options: advanced(req), skipDownload: true });
    if (wantsFile(req)) return streamResult(res, r.url, r.filename);
    return ok(res, `Berhasil convert ${r.from.toUpperCase()} ke ${r.to.toUpperCase()}`, shape(req, r, { source: typeof input === 'string' ? input : 'upload' }));
});

// GET/POST /api/v1/tools/compress?url=<link file>[&from=][&options={json}][&direct=true]
export const compress: Handler = wrap(async (req, res) => {
    const input = readInput(req);
    const from = fc.cleanFormat(pick(req, 'from', 'input'));
    const filename = pick(req, 'filename') ? String(pick(req, 'filename')) : undefined;
    if (typeof input !== 'string' && !from && !(filename && fc.extOf(filename))) return fail(res, 400, "Upload base64 butuh 'filename' (mis. file.pdf) atau 'from'");
    const level = pick(req, 'level');
    const opts: any = advanced(req);
    if (level && !opts.pdf_compression_level) opts.pdf_compression_level = String(level);
    const r = await fc.compress(input, { ...RUN, from: from || undefined, filename, options: opts, skipDownload: true });
    if (wantsFile(req)) return streamResult(res, r.url, r.filename);
    return ok(res, `Berhasil compress file ${r.from.toUpperCase()}`, shape(req, r, { source: typeof input === 'string' ? input : 'upload' }));
});

// GET/POST /api/v1/tools/merge-pdf?urls=<link1>,<link2>  (atau POST { files: [{file, filename}] }) maks 15 file
export const mergePdf: Handler = wrap(async (req, res) => {
    let inputs: any[] = [];
    const urls = pick(req, 'urls', 'url');
    if (urls) inputs = (Array.isArray(urls) ? urls : String(urls).split(/[\s,|]+/)).map((u: any) => String(u).trim()).filter(Boolean);
    const files = req.body?.files;
    if (Array.isArray(files)) {
        let total = 0;
        files.forEach((f: any, i: number) => {
            const raw = String(typeof f === 'string' ? f : f?.file || f?.base64 || '');
            const m = raw.match(/^data:([^;]+);base64,(.*)$/s);
            const buffer = Buffer.from(m ? m[2] : raw, 'base64');
            total += buffer.length;
            if (buffer.length) inputs.push({ buffer, filename: (typeof f === 'object' && f?.filename) || `file-${i + 1}.pdf` });
        });
        if (total > MAX_B64_BYTES) return fail(res, 413, 'Total file base64 maksimal 4 MB, untuk file besar gunakan parameter urls');
    }
    for (const u of inputs) if (typeof u === 'string' && !/^https?:\/\//i.test(u)) return fail(res, 400, `URL tidak valid: ${u.slice(0, 80)}`);
    if (inputs.length < 2) return fail(res, 400, "Butuh minimal 2 PDF. Contoh: ?urls=https://.../a.pdf,https://.../b.pdf");
    const name = pick(req, 'filename') ? safeName(String(pick(req, 'filename'))).replace(/\.pdf$/i, '') + '.pdf' : 'ayakasync-merged.pdf';
    const r = await fc.merge(inputs, { ...RUN, from: 'pdf', to: 'pdf', outputFilename: name, skipDownload: true });
    if (wantsFile(req)) return streamResult(res, r.url, r.filename);
    return ok(res, `Berhasil menggabungkan ${r.inputs} PDF`, shape(req, r, { total_file: r.inputs }));
});

// GET /api/v1/tools/convert/formats?from=png  -> daftar format tujuan yang didukung
export const formats: Handler = wrap(async (req, res) => {
    const from = fc.cleanFormat(pick(req, 'from', 'format', 'input'));
    if (!from) return ok(res, 'Daftar semua format tujuan. Tambahkan ?from=png untuk format tujuan spesifik', fc.catalog());
    const op = fc.cleanFormat(pick(req, 'operation')) || 'convert';
    const r = await fc.formats(op, from, RUN);
    if (!r.supported) return fail(res, 400, `Format '${from}' tidak didukung`);
    return ok(res, `${r.targetCount} format tujuan untuk ${from.toUpperCase()}`, {
        from: r.inputFormat, type: r.type, default_target: r.defaultTarget, total: r.targetCount,
        targets: r.targets.map((t: any) => ({ slug: t.slug, name: t.name, category: t.category })),
    });
});

// GET /api/v1/tools/convert/options?from=png&to=jpg -> opsi lanjutan (resize, kualitas, codec, dll)
export const options: Handler = wrap(async (req, res) => {
    const from = fc.cleanFormat(pick(req, 'from'));
    const to = fc.cleanFormat(pick(req, 'to'));
    if (!from || !to) return fail(res, 400, "Parameter 'from' dan 'to' diperlukan. Contoh: ?from=png&to=jpg");
    const op = fc.cleanFormat(pick(req, 'operation')) || 'convert';
    const r = await fc.advancedOptions(op, from, to, RUN);
    return ok(res, `${r.optionCount} opsi untuk ${from.toUpperCase()} ke ${to.toUpperCase()}`, r);
});

// GET /api/v1/tools/convert/limits -> batas penggunaan gratis hari ini
export const limits: Handler = wrap(async (_req, res) => ok(res, 'Batas penggunaan converter', await fc.limits(RUN)));

// GET /api/v1/tools/convert/download?id=...&name=... -> stream file hasil lewat server Ayaka
export const download: Handler = wrap(async (req, res) => {
    const id = String(pick(req, 'id') || '').trim();
    const url = id ? decodeId(id) : null;
    if (!url) return fail(res, 400, "Parameter 'id' tidak valid (ambil dari download_url hasil /tools/convert)");
    const name = String(pick(req, 'name') || decodeURIComponent(url.split('/').pop() || 'ayakasync-file'));
    return streamResult(res, url, name);
});

export const convertRoutes: Record<string, Handler> = {
    convert,
    'convert/formats': formats,
    'convert/options': options,
    'convert/limits': limits,
    'convert/download': download,
    compress,
    'merge-pdf': mergePdf,
};
