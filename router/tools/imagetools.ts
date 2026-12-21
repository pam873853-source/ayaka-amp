/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Image Tools — edit, efek, transform, analisis warna, generator & katalog tool gambar
 * Creator: AyakaSync (t.me/AyakaSync)
 * RestApis: ayakasync-am.my.id
 * Note: Semua proses gambar jalan di server Ayaka sendiri (tanpa API pihak ketiga).
 *       Input bisa JPG/PNG/WEBP/GIF/AVIF/TIFF (otomatis diubah ke PNG dulu), output PNG.
 */
import sharp from 'sharp';
import { Request, Response } from '../_types';
import { ok, fail, q, bad, Handler, CREATOR, CHANNEL, getBuffer, svgToPng, esc } from '../_ayaka';
import * as it from './_imagetools';

const MAX_SIDE = 3000;             // sisi terpanjang input (otomatis diperkecil)
const MAX_B64 = 4 * 1024 * 1024;   // batas body Vercel ~4.5MB

const wrap = (fn: Handler): Handler => async (req, res) => {
    try { return await fn(req, res); }
    catch (e: any) {
        const up = e?.response?.status;
        const code = up && up < 500 ? 400 : e?.code === 400 || e?.code === 'IMAGETOOLS_FORMAT' ? 400 : e?.code === 404 ? 404 : up ? 502 : 500;
        const notImage = /unsupported image format|Input buffer contains unsupported|corrupt header|bad seek|Input file is missing/i.test(e?.message || '');
        if (notImage) return fail(res, 400, 'File bukan gambar yang didukung (JPG, PNG, WEBP, GIF, AVIF, TIFF)');
        const msg = e?.message;
        return fail(res, code, up ? `Gagal mengambil gambar dari URL (HTTP ${up})` : (msg || 'Gagal memproses gambar'));
    }
};

const num = (req: Request, name: string, def: number, min: number, max: number) => {
    const v = q(req, name);
    if (v === '') return def;
    const n = Number(v);
    if (!Number.isFinite(n)) throw bad(`Parameter '${name}' harus angka`);
    if (n < min || n > max) throw bad(`Parameter '${name}' harus antara ${min} sampai ${max}`);
    return Math.round(n);
};
const HEX_RE = /^#?([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
function hex(v: string, name: string) {
    if (!HEX_RE.test(v)) throw bad(`Parameter '${name}' harus kode warna hex, contoh: #ff0000`);
    let h = v.replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    return '#' + h.toLowerCase();
}
const rgba = (h: string): number[] => {
    const s = h.replace('#', '');
    return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16)).concat(s.length === 8 ? parseInt(s.slice(6, 8), 16) : 255);
};

// Ambil gambar dari ?url= atau POST { image: base64 } -> PNG RGBA 8-bit (orientasi EXIF dibetulkan)
async function inputPng(req: Request, opts: { flatten?: boolean; maxPixels?: number } = {}) {
    let buf: Buffer;
    const url = q(req, 'url', 'image_url');
    if (url) {
        if (!/^https?:\/\//i.test(url)) throw bad("Parameter 'url' harus diawali http:// atau https://");
        buf = await getBuffer(url);
    } else {
        const raw = q(req, 'image', 'file', 'base64');
        if (!raw) throw bad("Parameter 'url' (link gambar) atau 'image' (base64 via POST) wajib diisi");
        const m = raw.match(/^data:[^;]+;base64,(.*)$/s);
        buf = Buffer.from(m ? m[1] : raw, 'base64');
        if (buf.length < 50) throw bad("Parameter 'image' bukan base64 gambar yang valid");
        if (buf.length > MAX_B64) throw bad('Gambar base64 maksimal 4 MB, untuk gambar besar gunakan parameter url');
    }
    let img = sharp(buf, { animated: false, limitInputPixels: 100e6 }).rotate();
    const meta = await sharp(buf, { animated: false }).metadata();
    let w = meta.width || 0, h = meta.height || 0;
    if (meta.orientation && meta.orientation >= 5) [w, h] = [h, w];
    let scale = Math.min(1, MAX_SIDE / Math.max(w, h, 1));
    if (opts.maxPixels && w * h * scale * scale > opts.maxPixels) scale = Math.sqrt(opts.maxPixels / (w * h));
    if (scale < 1) img = img.resize(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)));
    if (opts.flatten) img = img.flatten({ background: '#ffffff' });
    return img.ensureAlpha().png({ compressionLevel: 1 }).toBuffer();
}

// Kirim hasil: gambar langsung (default) atau JSON base64 (?json=true)
async function output(req: Request, res: Response, buf: Buffer, type = 'image/png', name = 'ayakasync') {
    if (/^(1|true|yes|ya)$/i.test(q(req, 'json'))) {
        const m = await sharp(buf).metadata().catch(() => ({} as any));
        return ok(res, { mimetype: type, width: m.width ?? null, height: m.height ?? null, size: buf.length, base64: it.imageToBase64(buf, type) });
    }
    const ext = type === 'image/png' ? 'png' : type === 'image/bmp' ? 'bmp' : type === 'image/svg+xml' ? 'svg' : 'ppm';
    const headers = { 'Content-Type': type, 'Content-Disposition': `inline; filename="${name}.${ext}"`, 'X-Creator': CREATOR, 'X-Channel': CHANNEL, 'Content-Length': String(buf.length) };
    // Hasil > 4MB di-stream agar tidak kena batas respon 4.5MB Vercel
    if (buf.length > 4 * 1024 * 1024 && res.stream) return res.stream(new Blob([buf]).stream() as any, 200, headers);
    res.set(headers);
    return res.send(buf);
}
const op = (name: string, fn: (png: Buffer, req: Request) => Buffer | Promise<Buffer>, opts: { maxPixels?: number } = {}): Handler =>
    wrap(async (req, res) => {
        const png = await inputPng(req, opts);
        return output(req, res, await fn(png, req), 'image/png', `ayakasync-${name}`);
    });

// ---------- efek & edit ----------
const grayscale = op('grayscale', (p) => it.grayscale(p));
const invert = op('invert', (p) => it.invert(p));
const sepia = op('sepia', (p) => it.sepia(p));
const adjust = op('adjust', (p, r) => it.adjust(p, {
    brightness: num(r, 'brightness', 0, -255, 255), contrast: num(r, 'contrast', 0, -254, 254), saturation: num(r, 'saturation', 0, -100, 300),
}));
const threshold = op('threshold', (p, r) => it.threshold(p, num(r, 'level', 128, 0, 255)));
const blur = op('blur', (p, r) => it.blur(p, num(r, 'radius', 2, 1, 10)), { maxPixels: 1_000_000 });
const pixelate = op('pixelate', (p, r) => it.pixelate(p, num(r, 'size', 8, 2, 200)));
const circle = op('circle', (p) => it.circleCrop(p));
const border = op('border', (p, r) => it.addBorder(p, num(r, 'size', 10, 1, 500), rgba(hex(q(r, 'color') || '#000000', 'color'))));
const compress = op('compress', (p) => it.compressPng(p));

// ---------- transform ----------
const resize = op('resize', (p, r) => {
    const width = num(r, 'width', 0, 1, MAX_SIDE), height = num(r, 'height', 0, 1, MAX_SIDE);
    if (!width && !height) throw bad("Parameter 'width' atau 'height' wajib diisi, contoh: ?width=500");
    if (width) return it.resize(p, width, height || undefined);
    const src = it.decodePng(p);
    return it.resize(p, Math.max(1, Math.round(src.width * height / src.height)), height);
});
const crop = op('crop', (p, r) => {
    const src = it.decodePng(p);
    const x = num(r, 'x', 0, 0, src.width - 1), y = num(r, 'y', 0, 0, src.height - 1);
    const width = Math.min(num(r, 'width', src.width - x, 1, MAX_SIDE), src.width - x);
    const height = Math.min(num(r, 'height', src.height - y, 1, MAX_SIDE), src.height - y);
    return it.crop(p, { x, y, width, height });
});
const flip = op('flip', (p, r) => {
    const d = (q(r, 'direction', 'arah') || 'horizontal').toLowerCase();
    if (!/^(h|horizontal|v|vertical)$/.test(d)) throw bad("Parameter 'direction' harus horizontal atau vertical");
    return it.flip(p, d.startsWith('h'));
});
const rotate = op('rotate', (p, r) => {
    const d = (q(r, 'direction', 'arah') || 'cw').toLowerCase();
    if (d === '180') return it.rotate90(it.rotate90(p, true), true);
    if (!/^(cw|ccw|90|-90|270|kanan|kiri)$/.test(d)) throw bad("Parameter 'direction' harus cw (kanan), ccw (kiri), atau 180");
    return it.rotate90(p, /^(cw|90|kanan)$/.test(d));
});

// ---------- konversi ----------
const toBmp: Handler = wrap(async (req, res) => output(req, res, it.pngToBmp(await inputPng(req)), 'image/bmp', 'ayakasync-image'));
const toPpm: Handler = wrap(async (req, res) => output(req, res, it.pngToPpm(await inputPng(req)), 'image/x-portable-pixmap', 'ayakasync-image'));
const toBase64: Handler = wrap(async (req, res) => {
    const png = await inputPng(req);
    const src = it.decodePng(png);
    return ok(res, { mimetype: 'image/png', width: src.width, height: src.height, size: png.length, base64: it.imageToBase64(png) });
});

// ---------- analisis warna (transparan dianggap putih) ----------
const averageColor: Handler = wrap(async (req, res) => {
    const hx = it.averageColor(await inputPng(req, { flatten: true, maxPixels: 4e6 }));
    return ok(res, { hex: hx, rgb: it.hexToRgb(hx) });
});
const palette: Handler = wrap(async (req, res) => {
    const colors = it.palette(await inputPng(req, { flatten: true, maxPixels: 4e6 }), num(req, 'limit', 8, 1, 32));
    return ok(res, { total: colors.length, colors: colors.map((c: any) => ({ ...c, rgb: it.hexToRgb(c.hex) })) });
});
const histogram: Handler = wrap(async (req, res) => {
    const bins = it.histogram(await inputPng(req, { flatten: true, maxPixels: 4e6 }));
    const total = bins.reduce((a: number, b: number) => a + b, 0);
    const mean = bins.reduce((a: number, b: number, i: number) => a + b * i, 0) / (total || 1);
    return ok(res, { total_pixel: total, rata_rata_kecerahan: Number(mean.toFixed(2)), bins });
});
const ascii: Handler = wrap(async (req, res) => {
    const art = it.asciiArt(await inputPng(req, { flatten: true, maxPixels: 4e6 }), num(req, 'width', 60, 10, 200));
    if (/^(1|true|yes|ya|text)$/i.test(q(req, 'text', 'raw'))) { res.set({ 'Content-Type': 'text/plain; charset=utf-8', 'X-Creator': CREATOR }); return res.send(Buffer.from(art)); }
    return ok(res, { width: art.split('\n')[0].length, height: art.split('\n').length, ascii: art });
});

// ---------- alat warna ----------
const hex2rgb: Handler = wrap(async (req, res) => {
    const h = hex(q(req, 'hex', 'color') || '', 'hex').slice(0, 7);
    const { r, g, b } = it.hexToRgb(h);
    return ok(res, { hex: h, r, g, b, rgb: `rgb(${r}, ${g}, ${b})` });
});
const rgb2hex: Handler = wrap(async (req, res) => {
    const r = num(req, 'r', NaN, 0, 255), g = num(req, 'g', NaN, 0, 255), b = num(req, 'b', NaN, 0, 255);
    if ([r, g, b].some((v) => Number.isNaN(v))) throw bad("Parameter 'r', 'g', 'b' wajib diisi (0-255), contoh: ?r=255&g=136&b=0");
    return ok(res, { r, g, b, hex: it.rgbToHex(r, g, b) });
});
const contrast: Handler = wrap(async (req, res) => {
    const a = hex(q(req, 'color1', 'fg', 'foreground') || '', 'color1').slice(0, 7);
    const b = hex(q(req, 'color2', 'bg', 'background') || '', 'color2').slice(0, 7);
    const ratio = it.contrastRatio(a, b);
    return ok(res, { color1: a, color2: b, ratio, rasio: `${ratio}:1`,
        wcag: { aa_teks_normal: ratio >= 4.5, aa_teks_besar: ratio >= 3, aaa_teks_normal: ratio >= 7, aaa_teks_besar: ratio >= 4.5 } });
});

// ---------- generator ----------
const asSvg = (req: Request) => /^svg$/i.test(q(req, 'format'));
const gradient: Handler = wrap(async (req, res) => {
    const svg = it.gradientSvg({ width: num(req, 'width', 800, 1, 4000), height: num(req, 'height', 600, 1, 4000),
        from: hex(q(req, 'from') || '#6366f1', 'from'), to: hex(q(req, 'to') || '#ec4899', 'to') });
    if (asSvg(req)) return output(req, res, Buffer.from(svg), 'image/svg+xml', 'ayakasync-gradient');
    return output(req, res, await svgToPng(svg), 'image/png', 'ayakasync-gradient');
});
const placeholder: Handler = wrap(async (req, res) => {
    const width = num(req, 'width', 600, 1, 4000), height = num(req, 'height', 400, 1, 4000);
    const text = esc((q(req, 'text') || `${width}×${height}`).slice(0, 60));
    const svg = it.placeholderSvg({ width, height, text });
    if (asSvg(req)) return output(req, res, Buffer.from(svg), 'image/svg+xml', 'ayakasync-placeholder');
    return output(req, res, await svgToPng(svg), 'image/png', 'ayakasync-placeholder');
});

// ---------- katalog tool ----------
const catalog: Handler = wrap(async (req, res) => {
    const cat = q(req, 'category', 'kategori');
    const data = await it.catalog();
    const list = cat ? await it.tools(cat) : data.tools;
    if (cat && !list.length) throw bad(`Kategori '${cat}' tidak ada. Pilihan: ${data.categories.map((c: any) => c.id).join(', ')}`);
    return ok(res, { total: list.length, categories: data.categories, tools: list.map(({ url, ...t }: any) => t) });
});
const search: Handler = wrap(async (req, res) => {
    const query = q(req, 'q', 'query');
    if (!query) throw bad("Parameter 'q' wajib diisi, contoh: ?q=png");
    const list = await it.searchTools(query);
    return ok(res, { query, total: list.length, tools: list.map(({ url, ...t }: any) => t) });
});
const info: Handler = wrap(async (req, res) => {
    const slug = q(req, 'slug', 'tool');
    if (!slug) throw bad("Parameter 'slug' wajib diisi, contoh: ?slug=png-to-jpg (lihat /tools/image/catalog)");
    const d = await it.toolInfo(slug);
    return ok(res, { slug: d.slug, title: d.title.replace(/&#8212;/g, '—'), description: d.description, catalog: d.catalog ? (({ url, ...t }: any) => t)(d.catalog) : null });
});

export const imageRoutes: Record<string, Handler> = {
    'image/grayscale': grayscale, 'image/invert': invert, 'image/sepia': sepia, 'image/adjust': adjust,
    'image/threshold': threshold, 'image/blur': blur, 'image/pixelate': pixelate, 'image/circle': circle,
    'image/border': border, 'image/compress': compress,
    'image/resize': resize, 'image/crop': crop, 'image/flip': flip, 'image/rotate': rotate,
    'image/to-bmp': toBmp, 'image/to-ppm': toPpm, 'image/to-base64': toBase64,
    'image/average-color': averageColor, 'image/palette': palette, 'image/histogram': histogram, 'image/ascii': ascii,
    'image/hex2rgb': hex2rgb, 'image/rgb2hex': rgb2hex, 'image/contrast': contrast,
    'image/gradient': gradient, 'image/placeholder': placeholder,
    'image/catalog': catalog, 'image/search': search, 'image/info': info,
};
