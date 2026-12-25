/*
 * Ayaka Motion Rest Api | ayakasync.biz.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Endpoint tools V2 — padanan plugin bot WhatsApp dari tools.zip, dijadikan REST API.
 * Semua request diproses lewat server Ayaka sendiri (base URL ayakasync.biz.id + API key amk_ milik user).
 * Endpoint lama TIDAK diubah: semua nama di file ini memakai akhiran "-v2".
 */
import axios from 'axios';
import crypto from 'crypto';
import dns from 'dns/promises';
import net from 'net';
import sharp from 'sharp';
import FormData from 'form-data';
import { Request, Response } from '../_types';
import { CREATOR, CHANNEL, UA, ok, q, wrap, bad, Handler, getBuffer, sendImage, proxy } from '../_ayaka';
import { ezRoutes } from '../image/ezmaker';
import { web2apkRoutes } from './web2apk';
import * as fc from './_freeconvert';

const need = (req: Request, ...n: string[]) => { const v = q(req, ...n); if (!v) throw bad(`Parameter '${n[0]}' wajib diisi`); return v; };
const toUrl = (v: string) => (/^https?:\/\//i.test(v) ? v : 'https://' + v);
const needUrl = (req: Request, ...n: string[]) => {
    const v = toUrl(need(req, ...(n.length ? n : ['url'])));
    try { new URL(v); } catch { throw bad(`Parameter '${n[0] || 'url'}' bukan URL yang valid`); }
    return v;
};
const isTrue = (v: string) => /^(1|true|ya|yes|on)$/i.test(v);
const MAX_TEXT = 20000;

// Gambar dari ?url= atau POST JSON { image: "<base64 / data URL>" }
async function loadBuf(req: Request, names = ['url', 'image', 'img']) {
    const raw = q(req, ...names);
    if (!raw) throw bad(`Parameter '${names[0]}' (link gambar) wajib diisi`);
    if (/^https?:\/\//i.test(raw)) return getBuffer(raw);
    const b64 = raw.replace(/^data:[^;]+;base64,/, '');
    const buf = Buffer.from(b64, 'base64');
    if (buf.length < 100) throw bad(`Parameter '${names[0]}' harus link gambar (http/https) atau base64`);
    return buf;
}

// Tolak alamat lokal / jaringan internal (anti-SSRF untuk ssweb)
async function assertPublic(u: string) {
    const host = new URL(u).hostname.replace(/^\[|\]$/g, '');
    if (/^(localhost|.*\.local|.*\.internal)$/i.test(host)) throw bad('URL lokal / internal tidak diizinkan');
    const ips = net.isIP(host) ? [host] : (await dns.lookup(host, { all: true }).catch(() => { throw bad('Domain tidak ditemukan'); })).map(a => a.address);
    for (const ip of ips) {
        if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/.test(ip) || /^(::1|::|fc|fd|fe80)/i.test(ip)) throw bad('URL lokal / internal tidak diizinkan');
    }
}

// ---------- encode / decode ----------
const base64: Handler = wrap(async (req, res) => {
    const text = need(req, 'text', 'q');
    if (text.length > MAX_TEXT) throw bad(`Teks maksimal ${MAX_TEXT} karakter`);
    return ok(res, { text, base64: Buffer.from(text, 'utf8').toString('base64') }, 'Berhasil encode Base64');
});
const base64dec: Handler = wrap(async (req, res) => {
    const text = need(req, 'text', 'base64', 'q').replace(/\s+/g, '');
    if (!/^[A-Za-z0-9+/_-]+={0,2}$/.test(text)) throw bad('Teks bukan Base64 yang valid');
    return ok(res, { base64: text, text: Buffer.from(text, 'base64').toString('utf8') }, 'Berhasil decode Base64');
});
const hexdec: Handler = wrap(async (req, res) => {
    const hex = need(req, 'text', 'hex', 'q').replace(/\s+|^0x/gi, '');
    if (!/^([0-9a-f]{2})+$/i.test(hex)) throw bad('Teks bukan HEX yang valid (contoh: 48656c6c6f)');
    return ok(res, { hex, text: Buffer.from(hex, 'hex').toString('utf8') }, 'Berhasil decode HEX');
});

// ---------- kalkulator (parser sendiri, tanpa eval) ----------
function calcExpr(src: string) {
    const s = src.replace(/×/g, '*').replace(/[÷:]/g, '/').replace(/,/g, '.').replace(/\s+/g, '');
    if (!s || s.length > 300 || /[^0-9+\-*/().%^]/.test(s)) throw bad('Ekspresi hanya boleh angka dan + - * / % ^ ( )');
    let i = 0;
    const peek = () => s[i];
    const num = (): number => {
        if (peek() === '(') { i++; const v = add(); if (s[i++] !== ')') throw bad('Kurung tidak seimbang'); return v; }
        if (peek() === '-') { i++; return -num(); }
        if (peek() === '+') { i++; return num(); }
        const m = /^\d*\.?\d+(e[+-]?\d+)?/i.exec(s.slice(i)); if (!m) throw bad('Ekspresi tidak valid');
        i += m[0].length; let v = Number(m[0]);
        if (peek() === '%' && !/[\d(]/.test(s[i + 1] || '')) { i++; v /= 100; }
        return v;
    };
    const pow = (): number => { const b = num(); if (peek() === '^' || s.slice(i, i + 2) === '**') { i += peek() === '^' ? 1 : 2; return Math.pow(b, pow()); } return b; };
    const mul = (): number => { let v = pow(); while (peek() === '*' || peek() === '/' || peek() === '%') { const o = s[i++]; const r = pow(); v = o === '*' ? v * r : o === '/' ? v / r : v % r; } return v; };
    const add = (): number => { let v = mul(); while (peek() === '+' || peek() === '-') { const o = s[i++]; const r = mul(); v = o === '+' ? v + r : v - r; } return v; };
    const v = add();
    if (i !== s.length) throw bad('Ekspresi tidak valid');
    if (!Number.isFinite(v)) throw bad('Hasil tidak terdefinisi (misalnya dibagi 0)');
    return { expression: s, result: Number(v.toPrecision(15)) };
}
const calc: Handler = wrap(async (req, res) => ok(res, calcExpr(need(req, 'expr', 'q', 'text')), 'Berhasil menghitung'));

// ---------- generator ----------
const password: Handler = wrap(async (req, res) => {
    const len = Math.min(Math.max(parseInt(q(req, 'length', 'len') || '12', 10) || 12, 4), 128);
    const sym = q(req, 'symbols', 'simbol');
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789' + (sym && !isTrue(sym) ? '' : '!@#$%^&*-_=+?');
    let pass = '';
    for (let n = 0; n < len; n++) pass += chars[crypto.randomInt(chars.length)];
    return ok(res, { password: pass, length: len, symbols: !(sym && !isTrue(sym)) }, 'Password berhasil dibuat');
});
const uuid: Handler = wrap(async (req, res) => {
    const count = Math.min(Math.max(parseInt(q(req, 'count', 'jumlah') || '1', 10) || 1, 1), 50);
    const list = Array.from({ length: count }, () => crypto.randomUUID());
    return ok(res, { uuid: list[0], list, count }, 'UUID berhasil dibuat');
});

// ---------- random gambar / teks ----------
const cat: Handler = wrap(async (req, res) => {
    const { data } = await axios.get('https://api.thecatapi.com/v1/images/search', { timeout: 15000, headers: { 'User-Agent': UA } });
    const it = data?.[0]; if (!it?.url) throw new Error('Gagal mengambil gambar kucing');
    if (isTrue(q(req, 'direct', 'image'))) return sendImage(res, await getBuffer(it.url), /\.png$/i.test(it.url) ? 'image/png' : 'image/jpeg');
    return ok(res, { url: proxy(req, it.url), width: it.width ?? null, height: it.height ?? null }, 'Gambar kucing acak');
});
const dog: Handler = wrap(async (req, res) => {
    const { data } = await axios.get('https://dog.ceo/api/breeds/image/random', { timeout: 15000, headers: { 'User-Agent': UA } });
    if (data?.status !== 'success' || !data?.message) throw new Error('Gagal mengambil gambar anjing');
    const breed = String(data.message).split('/breeds/')[1]?.split('/')[0] || null;
    if (isTrue(q(req, 'direct', 'image'))) return sendImage(res, await getBuffer(data.message), 'image/jpeg');
    return ok(res, { url: proxy(req, data.message), breed }, 'Gambar anjing acak');
});
const faktaunik: Handler = wrap(async (req, res) => {
    const lang = q(req, 'lang') === 'de' ? 'de' : 'en';
    const { data } = await axios.get(`https://uselessfacts.jsph.pl/api/v2/facts/random?language=${lang}`, { timeout: 15000, headers: { 'User-Agent': UA } });
    if (!data?.text) throw new Error('Gagal mengambil fakta');
    return ok(res, { fact: data.text, lang, id: data.id || null }, 'Fakta unik acak');
});
const quotes: Handler = wrap(async (_req, res) => {
    try {
        const { data } = await axios.get('https://api.quotable.io/random', { timeout: 8000, headers: { 'User-Agent': UA } });
        if (data?.content) return ok(res, { quote: data.content, author: data.author, tags: data.tags || [] }, 'Quote acak');
    } catch { /* fallback di bawah */ }
    const { data } = await axios.get('https://zenquotes.io/api/random', { timeout: 10000, headers: { 'User-Agent': UA } });
    const it = data?.[0]; if (!it?.q) throw new Error('Gagal mengambil quote');
    return ok(res, { quote: it.q, author: it.a, tags: [] }, 'Quote acak');
});

// ---------- cuaca (wttr.in) ----------
const cuaca: Handler = wrap(async (req, res) => {
    const kota = need(req, 'kota', 'q', 'city', 'text');
    const { data } = await axios.get(`https://wttr.in/${encodeURIComponent(kota)}?format=j1&lang=id`, { timeout: 15000, headers: { 'User-Agent': 'curl/8.0' } });
    const c = data?.current_condition?.[0]; const area = data?.nearest_area?.[0];
    if (!c) throw bad('Lokasi tidak ditemukan, coba nama kota lain');
    const desc = (o: any) => o?.lang_id?.[0]?.value || o?.weatherDesc?.[0]?.value || '-';
    return ok(res, {
        lokasi: area?.areaName?.[0]?.value || kota,
        wilayah: area?.region?.[0]?.value || null,
        negara: area?.country?.[0]?.value || null,
        suhu_c: Number(c.temp_C), terasa_c: Number(c.FeelsLikeC), kondisi: desc(c),
        kelembaban: Number(c.humidity), angin_kmh: Number(c.windspeedKmph), arah_angin: c.winddir16Point || null,
        jarak_pandang_km: Number(c.visibility), curah_hujan_mm: Number(c.precipMM),
        prakiraan: (data.weather || []).slice(0, 3).map((d: any) => ({ tanggal: d.date, rata_c: Number(d.avgtempC), max_c: Number(d.maxtempC), min_c: Number(d.mintempC), kondisi: desc(d.hourly?.[4] || d.hourly?.[0]) }))
    }, `Cuaca ${area?.areaName?.[0]?.value || kota}`);
});

// ---------- QR code ----------
const qr: Handler = wrap(async (req, res) => {
    const text = need(req, 'text', 'q', 'data');
    if (text.length > 1500) throw bad('Teks QR maksimal 1500 karakter');
    const size = Math.min(Math.max(parseInt(q(req, 'size') || '400', 10) || 400, 100), 1000);
    const r = await axios.get(`https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=10&format=png&data=${encodeURIComponent(text)}`, { responseType: 'arraybuffer', timeout: 15000 });
    return sendImage(res, Buffer.from(r.data), 'image/png');
});

// ---------- emoji mix (Google Emoji Kitchen) ----------
const cp = (e: string) => [...e].map(ch => ch.codePointAt(0)!.toString(16)).filter(h => h !== 'fe0f').join('-');
const emojimix: Handler = wrap(async (req, res) => {
    let e1 = q(req, 'emoji1', 'e1'), e2 = q(req, 'emoji2', 'e2');
    if (!e1 || !e2) {
        const list = (q(req, 'emoji', 'text', 'q').match(/\p{Extended_Pictographic}(\u200d\p{Extended_Pictographic})*/gu) || []);
        [e1, e2] = [e1 || list[0], e2 || list[1]];
    }
    if (!e1 || !e2) throw bad("Isi 'emoji1' dan 'emoji2' (atau 'emoji' berisi 2 emoji), contoh: ?emoji1=😂&emoji2=😭");
    const { data } = await axios.get(`https://tenor.googleapis.com/v2/featured?key=AIzaSyAyimkuYQYF_FXVALexPuGQctUWRURdCYQ&client_key=emoji_kitchen_funbox&contentfilter=high&media_filter=png_transparent&component=proactive&collection=emoji_kitchen_v6&q=${encodeURIComponent(e1 + '_' + e2)}`, { timeout: 15000 });
    const url = data?.results?.[0]?.media_formats?.png_transparent?.url || data?.results?.[0]?.url;
    if (!url) throw bad(`Kombinasi ${e1} + ${e2} tidak tersedia di Emoji Kitchen, coba emoji lain`);
    if (isTrue(q(req, 'json'))) return ok(res, { emoji1: e1, emoji2: e2, code: `${cp(e1)}_${cp(e2)}`, url: proxy(req, url) }, 'Emoji berhasil digabung');
    return sendImage(res, await getBuffer(url), 'image/png');
});

// ---------- short URL (TinyURL) ----------
const shorturl: Handler = wrap(async (req, res) => {
    const url = needUrl(req, 'url');
    const alias = q(req, 'alias');
    const r = await axios.get(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(url)}${alias ? `&alias=${encodeURIComponent(alias)}` : ''}`, { timeout: 15000, validateStatus: () => true });
    if (r.status >= 400 || !/^https?:\/\//.test(String(r.data))) throw bad(alias ? 'Alias sudah dipakai, coba nama lain' : 'URL ditolak oleh TinyURL');
    return ok(res, { original: url, short: String(r.data).trim(), alias: alias || null }, 'URL berhasil dipendekkan');
});

// ---------- screenshot website (Chromium di server Ayaka) ----------
let browserPromise: Promise<any> | null = null;
async function getBrowser() {
    if (browserPromise) {
        const b = await browserPromise.catch(() => null);
        if (b?.connected) return b;
        browserPromise = null;
    }
    browserPromise = (async () => {
        const puppeteer = (await import('puppeteer-core')).default;
        const chromium: any = (await import('@sparticuz/chromium')).default;
        const executablePath = process.env.CHROME_PATH || await chromium.executablePath();
        return puppeteer.launch({ executablePath, headless: true, args: process.env.CHROME_PATH ? ['--no-sandbox', '--disable-dev-shm-usage'] : chromium.args });
    })();
    return browserPromise;
}
const DEVICES: Record<string, { width: number; height: number; mobile: boolean; scale: number; ua?: string }> = {
    desktop: { width: 1366, height: 768, mobile: false, scale: 1 },
    tablet: { width: 820, height: 1180, mobile: true, scale: 2, ua: 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' },
    mobile: { width: 390, height: 844, mobile: true, scale: 2, ua: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36' },
};
const ssweb: Handler = wrap(async (req, res) => {
    const url = needUrl(req, 'url');
    await assertPublic(url);
    const device = (q(req, 'device') || 'desktop').toLowerCase();
    const d = DEVICES[device]; if (!d) throw bad("Parameter 'device' harus desktop, tablet, atau mobile");
    const theme = (q(req, 'theme') || 'light').toLowerCase() === 'dark' ? 'dark' : 'light';
    const full = isTrue(q(req, 'full', 'fullPage', 'fullpage'));
    const browser = await getBrowser();
    const page = await browser.newPage();
    try {
        await page.setUserAgent(d.ua || UA);
        await page.setViewport({ width: d.width, height: d.height, isMobile: d.mobile, hasTouch: d.mobile, deviceScaleFactor: d.scale });
        await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: theme }]);
        await page.setRequestInterception(true);
        page.on('request', async (r: any) => {
            try { const h = new URL(r.url()); if (/^https?:$/.test(h.protocol) && r.isNavigationRequest() && r.frame() === page.mainFrame()) await assertPublic(r.url()); return r.continue(); }
            catch { return r.abort(); }
        });
        await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 }).catch(async (e: any) => { if (!/timeout/i.test(e?.message || '')) throw bad(`Website tidak bisa dibuka: ${e?.message || e}`); });
        await new Promise(r => setTimeout(r, 800));
        const buf = Buffer.from(await page.screenshot({ type: 'png', fullPage: full, captureBeyondViewport: full }));
        res.set({ 'X-Device': device, 'X-Theme': theme });
        return sendImage(res, full && buf.length > 4 * 1024 * 1024 ? await sharp(buf).jpeg({ quality: 82 }).toBuffer() : buf, full && buf.length > 4 * 1024 * 1024 ? 'image/jpeg' : 'image/png');
    } finally { await page.close().catch(() => {}); }
});

// ---------- gambar -> PDF (dibuat langsung di server, tanpa layanan luar) ----------
function buildPdf(pages: { jpg: Buffer; w: number; h: number }[]) {
    const parts: Buffer[] = []; const offs: number[] = []; let len = 0;
    const push = (b: Buffer | string) => { const x = Buffer.isBuffer(b) ? b : Buffer.from(b, 'binary'); parts.push(x); len += x.length; };
    const obj = (n: number, body: (Buffer | string)[]) => { offs[n] = len; push(`${n} 0 obj\n`); body.forEach(push); push('\nendobj\n'); };
    push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    const total = 2 + pages.length * 3;
    obj(1, ['<< /Type /Catalog /Pages 2 0 R >>']);
    obj(2, [`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`]);
    pages.forEach((p, i) => {
        const pg = 3 + i * 3, ct = pg + 1, im = pg + 2;
        const W = (p.w * 0.75).toFixed(2), H = (p.h * 0.75).toFixed(2);
        const draw = `q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q`;
        obj(pg, [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 ${im} 0 R >> >> /Contents ${ct} 0 R >>`]);
        obj(ct, [`<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`]);
        obj(im, [`<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpg.length} >>\nstream\n`, p.jpg, '\nendstream']);
    });
    const xref = len;
    push(`xref\n0 ${total + 1}\n0000000000 65535 f \n${offs.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}`);
    push(`trailer\n<< /Size ${total + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
    return Buffer.concat(parts);
}
const topdf: Handler = wrap(async (req, res) => {
    const raw = need(req, 'url', 'urls', 'image');
    const list = /^https?:\/\//i.test(raw) ? raw.split(/[\s,|]+/).filter(Boolean) : [raw];
    if (list.length > 20) throw bad('Maksimal 20 gambar per PDF');
    const pages = [];
    for (const u of list) {
        const buf = /^https?:\/\//i.test(u) ? await getBuffer(u) : await loadBuf({ query: { image: u }, body: {}, headers: {} } as any, ['image']);
        const { data, info } = await sharp(buf, { animated: false }).rotate().flatten({ background: '#ffffff' })
            .resize({ width: 2480, height: 3508, fit: 'inside', withoutEnlargement: true }).toColourspace('srgb').jpeg({ quality: 90 }).toBuffer({ resolveWithObject: true })
            .catch(() => { throw bad('Salah satu file bukan gambar yang valid'); });
        pages.push({ jpg: data, w: info.width, h: info.height });
    }
    const pdf = buildPdf(pages);
    const name = (q(req, 'filename', 'name') || `ayaka-${Date.now()}`).replace(/[^\w.-]+/g, '_').replace(/\.pdf$/i, '') + '.pdf';
    res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': `inline; filename="${name}"`, 'X-Creator': CREATOR, 'X-Channel': CHANNEL, 'X-Pages': String(pages.length) });
    return res.send(pdf);
});

// ---------- stiker WebP -> gambar PNG ----------
const toimg: Handler = wrap(async (req, res) => {
    const buf = await loadBuf(req);
    const out = await sharp(buf, { animated: false }).png().toBuffer().catch(() => { throw bad('File bukan gambar / stiker yang valid'); });
    return sendImage(res, out, 'image/png');
});

// ---------- stiker WebP bergerak -> video MP4 (dikonversi FreeConvert lewat server Ayaka) ----------
const tovid: Handler = wrap(async (req, res) => {
    const url = needUrl(req, 'url');
    const r = await fc.convert(url, { from: q(req, 'from') || 'webp', to: 'mp4', filename: 'sticker.webp', skipDownload: true, timeoutMs: 20000, pollTimeoutMs: 50000 });
    return ok(res, { from: r.from, to: r.to, filename: r.filename.replace(/^sticker/, 'ayaka-tovid'), url: proxy(req, r.url, undefined, 'ayaka-tovid.mp4'), expired: 'Link berlaku ±2 jam' }, 'Stiker berhasil diubah ke video');
});

// ---------- gambar -> URL (pixhost.to) ----------
const tourl: Handler = wrap(async (req, res) => {
    const buf = await loadBuf(req);
    const meta = await sharp(buf, { animated: true }).metadata().catch(() => null);
    if (!meta?.format || !['jpeg', 'png', 'gif', 'webp'].includes(meta.format)) throw bad('Hanya mendukung gambar JPG, PNG, GIF, atau WEBP');
    if (buf.length > 10 * 1024 * 1024) throw bad('Ukuran gambar maksimal 10 MB');
    const ext = meta.format === 'jpeg' ? 'jpg' : meta.format;
    const form = new FormData();
    form.append('img', buf, { filename: `ayaka-${Date.now()}.${ext}`, contentType: `image/${meta.format}` });
    form.append('content_type', '0');
    form.append('max_th_size', '420');
    const { data } = await axios.post('https://api.pixhost.to/images', form, { headers: { ...form.getHeaders(), Accept: 'application/json', 'User-Agent': UA }, timeout: 40000, maxBodyLength: 12 * 1024 * 1024 });
    if (!data?.show_url) throw new Error('Upload ke pixhost gagal');
    // th_url: https://t0.pixhost.to/thumbs/<dir>/<id>_<name>  ->  https://img0.pixhost.to/images/<dir>/<id>_<name>
    const direct = String(data.th_url || '').replace(/\/\/t(\d+)\.pixhost\.to\/thumbs\//, '//img$1.pixhost.to/images/');
    return ok(res, { url: direct || data.show_url, page: data.show_url, thumbnail: data.th_url || null, size: buf.length, format: meta.format, width: meta.width ?? null, height: meta.height ?? null }, 'Gambar berhasil diupload');
});

// ---------- text to speech (Google Translate TTS) ----------
function chunks(text: string, max = 190) {
    const out: string[] = []; let cur = '';
    for (const w of text.split(/\s+/)) {
        if ((cur + ' ' + w).trim().length > max) { if (cur) out.push(cur); cur = w.length > max ? w.slice(0, max) : w; }
        else cur = (cur + ' ' + w).trim();
    }
    if (cur) out.push(cur);
    return out;
}
const tts: Handler = wrap(async (req, res) => {
    const text = need(req, 'text', 'q');
    if (text.length > 1000) throw bad('Teks maksimal 1000 karakter');
    const lang = (q(req, 'lang', 'bahasa') || 'id').toLowerCase().replace(/[^a-z-]/g, '').slice(0, 8) || 'id';
    const slow = isTrue(q(req, 'slow'));
    const parts = chunks(text);
    const bufs: Buffer[] = [];
    for (let n = 0; n < parts.length; n++) {
        const u = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(lang)}&ttsspeed=${slow ? 0.24 : 1}&total=${parts.length}&idx=${n}&textlen=${parts[n].length}&q=${encodeURIComponent(parts[n])}`;
        const r = await axios.get(u, { responseType: 'arraybuffer', timeout: 15000, headers: { 'User-Agent': UA, Referer: 'https://translate.google.com/' }, validateStatus: () => true });
        if (r.status >= 400) throw bad(r.status === 400 || r.status === 404 ? `Bahasa '${lang}' tidak didukung` : `Google TTS menolak permintaan (HTTP ${r.status})`);
        bufs.push(Buffer.from(r.data));
    }
    const audio = Buffer.concat(bufs);
    if (audio.length < 100) throw new Error('Audio TTS kosong');
    res.set({ 'Content-Type': 'audio/mpeg', 'Content-Disposition': 'inline; filename="ayaka-tts.mp3"', 'X-Creator': CREATOR, 'X-Channel': CHANNEL });
    return res.send(audio);
});

// ---------- git clone -> link ZIP repository GitHub ----------
const gitclone: Handler = wrap(async (req, res) => {
    const raw = need(req, 'url', 'repo');
    const m = /(?:github\.com[/:])?([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:\/(?:tree|blob)\/([^?#]+))?\/?(?:[?#].*)?$/i.exec(raw.replace(/^https?:\/\//i, '').replace(/^www\./i, ''));
    if (!m || /[^\w.-]/.test(m[1])) throw bad("Parameter 'url' harus link repo GitHub, contoh: https://github.com/user/repo");
    const [, owner, repo] = m;
    const r = await axios.get(`https://api.github.com/repos/${owner}/${repo}`, { timeout: 15000, headers: { 'User-Agent': 'AyakaSync', Accept: 'application/vnd.github+json', ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}) }, validateStatus: () => true });
    if (r.status === 404) throw bad('Repository tidak ditemukan atau private');
    if (r.status >= 400) throw new Error(`GitHub API error (HTTP ${r.status})`);
    const d = r.data;
    const branch = q(req, 'branch') || (m[3] ? m[3].split('/')[0] : '') || d.default_branch;
    const zip = `https://codeload.github.com/${d.full_name}/zip/refs/heads/${encodeURIComponent(branch)}`;
    return ok(res, {
        repo: d.full_name, description: d.description, branch, stars: d.stargazers_count, forks: d.forks_count, language: d.language,
        size_kb: d.size, updated_at: d.pushed_at, html_url: d.html_url,
        filename: `${d.name}-${branch}.zip`, download: proxy(req, zip, undefined, `${d.name}-${branch}.zip`), original_url: zip,
        clone: `git clone ${d.clone_url}`
    }, `Repository ${d.full_name} siap diunduh`);
});

// ---------- HD / remove background / web2apk: pakai mesin Ayaka yang sudah ada ----------
const hd: Handler = (req, res) => {
    const s = q(req, 'scale');
    if (s && !['2', '3', '4'].includes(s.replace(/x$/i, ''))) return res.status(400).json({ status: false, creator: CREATOR, channel: CHANNEL, message: "Parameter 'scale' harus 2, 3, atau 4" });
    if (s) req.query = { ...req.query, scale: s.replace(/x$/i, '') };
    return ezRoutes.upscale(req, res);
};

export const toolsV2Routes: Record<string, Handler> = {
    'base64-v2': base64,
    'base64dec-v2': base64dec,
    'hexdec-v2': hexdec,
    'calc-v2': calc,
    'password-v2': password,
    'uuid-v2': uuid,
    'cat-v2': cat,
    'dog-v2': dog,
    'faktaunik-v2': faktaunik,
    'quotes-v2': quotes,
    'cuaca-v2': cuaca,
    'qr-v2': qr,
    'emojimix-v2': emojimix,
    'shorturl-v2': shorturl,
    'ssweb-v2': ssweb,
    'topdf-v2': topdf,
    'toimg-v2': toimg,
    'tovid-v2': tovid,
    'tourl-v2': tourl,
    'tts-v2': tts,
    'gitclone-v2': gitclone,
    'hd-v2': hd,
    'removebg-v2': ezRoutes.removebg,
    'web2apk-v2': web2apkRoutes['web2apk'],
};
