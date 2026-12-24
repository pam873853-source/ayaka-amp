/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Scanly NSFW Scanner — deteksi gambar sensitif / NSFW dengan AI (model NSFWJS MobileNetV2)
 * Creator: AyakaSync (t.me/AyakaSync)
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * RestApis: ayakasync-am.my.id
 * Note: Semua proses jalan di server Ayaka (API key amk_ milik user), tidak ada gambar yang dikirim ke pihak lain.
 *       Model NSFWJS dibundel di /assets/models/nsfwjs (cadangan: diunduh dari scanly.co).
 *       Kelas: Neutral, Drawing, Sexy, Hentai, Porn. Input: url gambar, base64 (POST JSON) atau multipart.
 *       Format: JPG, PNG, WEBP, GIF (frame pertama), AVIF, TIFF.
 */
import type { Request, Response as Res } from '../_types';
import { CREATOR, CHANNEL, UA } from '../_ayaka';
import fs from 'fs';
import path from 'path';

const SOURCE = 'https://scanly.co/nsfw-scanner';
const MODEL_URL = 'https://scanly.co/assets/models/nsfwjs/';
const MAX_BYTES = 15 * 1024 * 1024;
const MAX_SIDE = 2048;
const SIZE = 224;
const CLASSES = ['Drawing', 'Hentai', 'Neutral', 'Porn', 'Sexy'];

type Handler = (req: Request, res: Res) => any;

const err = (status: number, message: string) => Object.assign(new Error(message), { status });
const fail = (res: Res, code: number, message: string) =>
    res.status(code).json({ status: false, creator: CREATOR, channel: CHANNEL, source: SOURCE, message });
const ok = (res: Res, message: string, result: any) =>
    res.status(200).json({ status: true, creator: CREATOR, channel: CHANNEL, source: SOURCE, message, result });

const wrap = (fn: Handler): Handler => async (req, res) => {
    try { return await fn(req, res); }
    catch (e: any) {
        const status = Number(e?.status) || (e?.name === 'TimeoutError' || e?.name === 'AbortError' ? 504 : 500);
        return fail(res, status, status === 504 ? 'Download gambar timeout (melebihi 25 detik)' : (e?.message || 'Gagal memindai gambar'));
    }
};

const formatBytes = (b: number) => {
    if (!Number.isFinite(b) || b < 1024) return `${b || 0} B`;
    const u = ['KB', 'MB', 'GB']; let v = b / 1024, i = 0;
    while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
    return `${v.toFixed(2)} ${u[i]}`;
};
const read = (req: Request, ...keys: string[]) => {
    for (const k of keys) {
        const v = (req.body && !Buffer.isBuffer(req.body) ? req.body[k] : undefined) ?? req.query?.[k];
        if (v !== undefined && v !== null && String(v).trim() !== '') return String(v).trim();
    }
    return '';
};

// Blok host lokal / private (anti SSRF)
function publicUrl(raw: string) {
    let s = raw.trim();
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = `https://${s}`;
    let u: URL;
    try { u = new URL(s); } catch { throw err(400, 'URL gambar tidak valid'); }
    if (!/^https?:$/.test(u.protocol)) throw err(400, 'URL gambar harus memakai http atau https');
    const h = u.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal') || h === '0.0.0.0' || h === '::1'
        || /^(127|10)\./.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h)
        || /^f[cd][0-9a-f]{2}:/i.test(h) || /^fe80:/i.test(h)) throw err(400, 'Host url tidak diizinkan');
    return u;
}

const nameOf = (u: string, fmt: string) => {
    try { const b = path.basename(decodeURIComponent(new URL(u).pathname || '')); if (b && b !== '/' && b !== '.') return b; } catch { /* abaikan */ }
    return `image.${fmt === 'jpeg' ? 'jpg' : fmt}`;
};

type Input = { buffer: Buffer; mode: string; fileName: string; sourceUrl?: string; resolvedUrl?: string };

async function getInput(req: Request): Promise<Input> {
    // multipart/form-data (field apa saja yang berisi file)
    const ct = String(req.headers?.['content-type'] || '');
    const body: any = req.body;
    if (/multipart\/form-data/i.test(ct) && (Buffer.isBuffer(body) || body instanceof Uint8Array)) {
        const form = await new globalThis.Response(body, { headers: { 'content-type': ct } }).formData();
        for (const [, v] of form.entries()) {
            if (typeof v === 'string') continue;
            const buffer = Buffer.from(await (v as any).arrayBuffer());
            if (buffer.length) return { buffer, mode: 'file', fileName: (v as any).name || 'image' };
        }
    }
    const b64 = read(req, 'file', 'base64', 'image');
    if (b64 && !/^https?:\/\//i.test(b64)) {
        const m = b64.match(/^data:([^;,]+)?(?:;[^,]*)?;base64,(.*)$/s);
        const buffer = Buffer.from((m ? m[2] : b64).replace(/\s+/g, ''), 'base64');
        if (!buffer.length) throw err(400, "Parameter 'file' bukan base64 yang valid");
        return { buffer, mode: 'file', fileName: read(req, 'filename', 'name') || 'image' };
    }
    const raw = read(req, 'url', 'link', 'image');
    if (!raw) throw err(400, "Parameter 'url' (link gambar) atau 'file' (base64 via POST JSON) wajib diisi");
    const u = publicUrl(raw);
    const r = await fetch(u, { headers: { 'User-Agent': UA, Accept: 'image/*,*/*;q=0.5' }, redirect: 'follow', signal: AbortSignal.timeout(25000) });
    if (!r.ok) throw err(400, `Gagal mengunduh gambar (HTTP ${r.status})`);
    if (Number(r.headers.get('content-length') || 0) > MAX_BYTES) throw err(413, `Gambar maksimal ${formatBytes(MAX_BYTES)}`);
    const buffer = Buffer.from(await r.arrayBuffer());
    if (!buffer.length) throw err(400, 'Gambar dari URL kosong (0 B)');
    const ctype = String(r.headers.get('content-type') || '').toLowerCase();
    if (ctype.includes('text/html') || /<(?:html|!doctype|head|body)\b/i.test(buffer.subarray(0, 1024).toString('utf8')))
        throw err(400, 'URL mengembalikan halaman HTML, bukan file gambar');
    return { buffer, mode: 'url', fileName: '', sourceUrl: u.href, resolvedUrl: r.url || u.href };
}

// ---------- model NSFWJS (dimuat sekali, disimpan selama instance hidup) ----------
let modelPromise: Promise<{ tf: any; model: any }> | null = null;

function modelDirs() {
    let here = process.cwd();
    try { here = path.dirname(new URL(import.meta.url).pathname); } catch { /* abaikan */ }
    return [path.join(process.cwd(), 'assets', 'models', 'nsfwjs'), '/var/task/assets/models/nsfwjs', path.join(here, '..', '..', 'assets', 'models', 'nsfwjs')];
}

async function readModelFiles(): Promise<{ json: any; weights: Buffer }> {
    for (const d of modelDirs()) {
        try {
            const json = JSON.parse(fs.readFileSync(path.join(d, 'model.json'), 'utf8'));
            const weights = Buffer.concat(json.weightsManifest.flatMap((g: any) => g.paths).map((p: string) => fs.readFileSync(path.join(d, p))));
            return { json, weights };
        } catch { /* coba lokasi berikutnya */ }
    }
    // cadangan: unduh dari scanly.co
    const jr = await fetch(MODEL_URL + 'model.json', { headers: { 'User-Agent': 'AyakaSync/1.0' }, signal: AbortSignal.timeout(20000) });
    if (!jr.ok) throw err(502, `Gagal memuat model NSFWJS (HTTP ${jr.status})`);
    const json: any = await jr.json();
    const parts: Buffer[] = [];
    for (const p of json.weightsManifest.flatMap((g: any) => g.paths)) {
        const wr = await fetch(MODEL_URL + p, { headers: { 'User-Agent': 'AyakaSync/1.0' }, signal: AbortSignal.timeout(30000) });
        if (!wr.ok) throw err(502, `Gagal memuat bobot model NSFWJS (HTTP ${wr.status})`);
        parts.push(Buffer.from(await wr.arrayBuffer()));
    }
    return { json, weights: Buffer.concat(parts) };
}

function loadModel() {
    if (!modelPromise) {
        modelPromise = (async () => {
            const tf: any = await import('@tensorflow/tfjs-core');
            await import('@tensorflow/tfjs-backend-cpu');
            const tfl: any = await import('@tensorflow/tfjs-layers');
            await tf.setBackend('cpu');
            await tf.ready();
            const { json, weights } = await readModelFiles();
            const weightData = weights.buffer.slice(weights.byteOffset, weights.byteOffset + weights.length);
            const model = await tfl.loadLayersModel(tf.io.fromMemory({
                modelTopology: json.modelTopology,
                weightSpecs: json.weightsManifest.flatMap((g: any) => g.weights),
                weightData,
            }));
            return { tf, model };
        })().catch((e) => { modelPromise = null; throw e; });
    }
    return modelPromise;
}

// ---------- scan ----------
async function scan(input: Input) {
    const sharp = (await import('sharp')).default;
    let meta: any;
    try { meta = await sharp(input.buffer, { animated: false }).metadata(); }
    catch { throw err(400, 'File bukan gambar yang didukung (JPG, PNG, WEBP, GIF, AVIF, TIFF)'); }
    const format = String(meta.format || 'unknown');
    if (!['jpeg', 'png', 'webp', 'gif', 'avif', 'heif', 'tiff'].includes(format))
        throw err(400, `Format gambar (${format}) belum didukung. Gunakan JPG, PNG, WEBP, GIF, AVIF atau TIFF`);

    let img = sharp(input.buffer, { animated: false }).rotate().removeAlpha().toColourspace('srgb');
    if (Math.max(meta.width || 0, meta.height || 0) > MAX_SIDE) img = img.resize(MAX_SIDE, MAX_SIDE, { fit: 'inside' });
    const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
    if (info.channels !== 3) throw err(400, 'Gagal mendekode data piksel gambar');

    const { tf, model } = await loadModel();
    const out = tf.tidy(() => {
        const px = tf.tensor3d(new Int32Array(data), [info.height, info.width, 3], 'int32');
        let x = tf.div(tf.cast(px, 'float32'), 255);
        if (info.height !== SIZE || info.width !== SIZE) x = tf.image.resizeBilinear(x, [SIZE, SIZE], true);
        return model.predict(tf.reshape(x, [1, SIZE, SIZE, 3]));
    });
    const probs: Float32Array = await out.data();
    out.dispose();

    const predictions = CLASSES.map((className, i) => ({ className, probability: probs[i] }))
        .sort((a, b) => b.probability - a.probability);
    const s: Record<string, number> = Object.fromEntries(CLASSES.map((c, i) => [c.toLowerCase(), probs[i]]));
    const explicit = s.porn + s.hentai;
    const verdict = explicit > 0.3 ? 'Explicit' : s.sexy > 0.3 ? 'Suggestive' : 'Safe';
    const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
    const fmtName = format === 'jpeg' ? 'jpeg' : format;

    const result: Record<string, any> = {
        mode: input.mode,
        fileName: input.fileName || nameOf(input.resolvedUrl || '', fmtName),
        format: fmtName,
        fileSize: input.buffer.length,
        fileSizeFormatted: formatBytes(input.buffer.length),
        width: meta.width,
        height: meta.height,
        verdict,
        label: verdict === 'Explicit' ? 'Eksplisit' : verdict === 'Suggestive' ? 'Sugestif' : 'Aman',
        description: verdict === 'Explicit'
            ? 'Gambar ini kemungkinan besar berisi konten eksplisit (NSFW).'
            : verdict === 'Suggestive'
                ? 'Gambar ini mungkin berisi konten sugestif / vulgar.'
                : 'Tidak terdeteksi konten eksplisit maupun sugestif.',
        isSafe: verdict === 'Safe',
        riskScore: Math.min(100, Math.max(0, Math.round(explicit * 100))),
        dominantClass: predictions[0].className,
        dominantProbability: predictions[0].probability,
        percentages: { neutral: pct(s.neutral), drawing: pct(s.drawing), sexy: pct(s.sexy), hentai: pct(s.hentai), porn: pct(s.porn) },
        scores: { neutral: s.neutral, drawing: s.drawing, sexy: s.sexy, hentai: s.hentai, porn: s.porn },
        predictions,
    };
    if (input.mode === 'url') { result.sourceUrl = input.sourceUrl; result.resolvedUrl = input.resolvedUrl; }
    return result;
}

// GET/POST /tools/scanly  (alias /tools/nsfw-scanner)
const scanly: Handler = wrap(async (req, res) => {
    const t = Date.now();
    const input = await getInput(req);
    if (input.buffer.length > MAX_BYTES) throw err(413, `Gambar maksimal ${formatBytes(MAX_BYTES)}`);
    const result = await scan(input);
    result.processTime = `${Date.now() - t} ms`;
    return ok(res, `Hasil scan: ${result.label}`, result);
});

export const scanlyRoutes: Record<string, Handler> = { 'scanly': scanly, 'nsfw-scanner': scanly };
