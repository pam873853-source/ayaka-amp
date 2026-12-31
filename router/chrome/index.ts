/*
 * Ayaka Motion Rest Api | ayakasync.biz.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Google Chrome — permukaan guest resmi Chrome (tanpa login / cookies akun), diproses server Ayaka sendiri
 * Scraper: ayashiiiyo — gist.github.com/ayashiiiyo/d18ed806f87706f9f432572f5c850a43 (google-chrome.mjs)
 * Note: gambar pihak ketiga (thumbnail YouTube, gambar Trends) dilewatkan server Ayaka: <baseUrl>/download/proxy?t=...&apikey=...
 *       Translate tidak dimasukkan karena endpoint Google Translate membalas 429 (/sorry/) saat diuji.
 */
import { CREATOR, CHANNEL, q, proxy, Handler } from '../_ayaka';
import { Request, Response } from '../_types';
// @ts-ignore modul ESM tanpa tipe
import * as chrome from './_google-chrome.mjs';

const SCRAPER = 'ayashiiiyo';
const MAX_IMAGE = 10 * 1024 * 1024;

class ChromeError extends Error { status: number; constructor(status: number, message: string) { super(message); this.status = status; } }
const bad = (m: string) => new ChromeError(400, m);

const send = (res: Response, source: string, result: any) =>
    res.status(200).json({ status: true, creator: CREATOR, channel: CHANNEL, message: 'Sukses', source, result: { ...result, scraper: SCRAPER } });

// Ubah error modul (BAD_INPUT: ..., CHROME_GATED: ..., dst.) jadi status HTTP + pesan Indonesia
function errorOf(e: any): { code: number; message: string } {
    if (e instanceof ChromeError) return { code: e.status, message: e.message };
    const raw = String(e?.message || e || 'Gagal memproses permintaan');
    const m = raw.match(/^([A-Z_]+):\s*(.*)$/s);
    const tag = m?.[1] || '';
    const msg = m?.[2] || raw;
    if (/^(BAD_INPUT|BAD_FORMAT|BAD_LANG|BAD_GEO|NOT_CALCULABLE|NOT_CONVERTIBLE)$/.test(tag)) return { code: 400, message: msg };
    if (tag === 'NOT_FOUND') return { code: 404, message: msg };
    if (/GATED$/.test(tag)) return { code: 429, message: 'Google sedang membatasi permintaan (captcha / rate limit), coba lagi beberapa saat' };
    if (e?.name === 'TimeoutError' || /timeout|aborted/i.test(raw)) return { code: 504, message: 'Google terlalu lama merespon, coba lagi' };
    return { code: 502, message: 'Gagal mengambil data dari Google: ' + msg };
}

const route = (source: string, fn: (req: Request, res: Response) => Promise<any>): Handler => async (req, res) => {
    try {
        const out = await fn(req, res);
        if (out === undefined) return;  // sudah dikirim (audio)
        return send(res, source, out);
    } catch (e: any) {
        const { code, message } = errorOf(e);
        return res.status(code).json({ status: false, creator: CREATOR, channel: CHANNEL, source, message });
    }
};

const need = (req: Request, label: string, ...names: string[]) => {
    const v = q(req, ...names);
    if (!v) throw bad(`Parameter '${names[0]}' wajib diisi${label ? '. Contoh: ' + label : ''}`);
    return v;
};
const lang = (v: string, def: string) => (v || def).replace(/[^A-Za-z-]/g, '').slice(0, 10) || def;
const limitOf = (req: Request, def: number, max: number) => {
    const n = Number(q(req, 'limit'));
    return Number.isFinite(n) && n > 0 ? Math.min(max, Math.floor(n)) : def;
};
const px = (req: Request, u: any, ref?: string) => (typeof u === 'string' && /^https?:\/\//i.test(u) ? proxy(req, u, ref) : u ?? null);

// gambar dari parameter url (dipakai Lens langsung) atau file base64 (POST JSON)
function imageInput(req: Request): { url?: string; bytes?: Buffer } {
    const b64 = q(req, 'file', 'base64', 'image');
    if (b64 && !/^https?:\/\//i.test(b64)) {
        const m = b64.match(/^data:[^,]*;base64,(.*)$/s);
        const bytes = Buffer.from((m ? m[1] : b64).replace(/\s+/g, ''), 'base64');
        if (bytes.length < 100) throw bad("Parameter 'file' bukan base64 gambar yang valid");
        if (bytes.length > MAX_IMAGE) throw bad('Ukuran gambar maksimal 10 MB');
        return { bytes };
    }
    const url = q(req, 'url', 'image', 'link');
    if (!url) throw bad("Parameter 'url' (link gambar) atau 'file' (base64 via POST JSON) wajib diisi");
    if (!/^https?:\/\//i.test(url)) throw bad("Parameter 'url' harus diawali http:// atau https://");
    return { url };
}

// ---------- GET /chrome/suggest?q=&vertical=web|videos|images&hl=id ----------
const suggest = route('https://suggestqueries.google.com', async (req) => {
    const text = need(req, 'q=google chrome', 'q', 'query', 'text');
    const vertical = (q(req, 'vertical', 'type') || 'web').toLowerCase();
    const hl = lang(q(req, 'hl', 'lang'), 'id');
    if (vertical === 'web') return { vertical, ...(await chrome.suggest(text, { hl })) };
    if (!['videos', 'images'].includes(vertical)) throw bad("Parameter 'vertical' harus web, videos, atau images");
    return await chrome.suggestByVertical(text, vertical, { hl });
});

// ---------- GET /chrome/ai-suggest?q= (kosong = ide prompt AI Mode) ----------
const aiSuggest = route('https://www.google.com/search?udm=50', async (req) => {
    const text = q(req, 'q', 'query', 'text');
    const hl = lang(q(req, 'hl', 'lang'), 'id');
    const r = await chrome.aiSuggest(text, { hl });
    return { ...r, suggestions: r.suggestions.map((s: any) => ({ ...s, ai_mode_url: chrome.aiModeUrl(s.text, hl) })) };
});

// ---------- GET /chrome/news?q=&hl=id&gl=ID&limit=20 (tanpa q = berita populer) ----------
const news = route('https://news.google.com', async (req) => {
    const text = q(req, 'q', 'query', 'text');
    const hl = lang(q(req, 'hl', 'lang'), 'id');
    const gl = lang(q(req, 'gl', 'country'), 'ID').toUpperCase();
    const limit = limitOf(req, 20, 100);
    const get = () => (text ? chrome.searchNews(text, { hl, gl }) : chrome.topNews({ hl, gl }));
    let r: any;
    try { r = await get(); } catch (e: any) {
        if (!/GATED/.test(e?.message || '')) throw e;
        await new Promise(ok => setTimeout(ok, 1500));
        r = await get();
    }
    return { query: text || null, type: text ? 'search' : 'top', channel: r.channel, total: r.count, count: Math.min(limit, r.items.length), items: r.items.slice(0, limit) };
});

// ---------- GET /chrome/trending?geo=ID ----------
const trending = route('https://trends.google.com', async (req) => {
    const r = await chrome.trendingSearches(q(req, 'geo', 'country', 'gl') || 'ID');
    return { ...r, items: r.items.map((it: any) => ({ ...it, picture: px(req, it.picture, 'https://trends.google.com/') })) };
});

// ---------- GET /chrome/tts?text=&lang=id -> audio/mpeg ----------
const tts = route('https://translate.google.com', async (req, res) => {
    const text = need(req, 'text=Halo, ini Google Chrome', 'text', 'q');
    if (text.length > 200) throw bad('Teks maksimal 200 karakter (untuk teks panjang pakai /api/v2/tools/tts)');
    const r = await chrome.tts(text, lang(q(req, 'lang', 'bahasa'), 'id').toLowerCase());
    if (!r.size || r.size < 100) throw new Error('Audio TTS kosong');
    res.status(200).set({ 'Content-Type': r.contentType || 'audio/mpeg', 'Content-Disposition': 'inline; filename="ayaka-chrome-tts.mp3"', 'X-Creator': CREATOR, 'X-Channel': CHANNEL });
    res.send(Buffer.from(r.audio));
    return undefined;
});

// ---------- GET /chrome/calc?expr=sqrt(144)+2*5 ----------
const calc = route('https://www.google.com', async (req) => {
    const expr = need(req, 'expr=sqrt(144)+2*5', 'expr', 'q', 'text', 'expression');
    if (expr.length > 200) throw bad('Ekspresi maksimal 200 karakter');
    return await chrome.calculate(expr);
});

// ---------- GET /chrome/convert-unit?value=10&from=km&to=miles ----------
const convertUnit = route('https://www.google.com', async (req) => {
    const raw = need(req, 'value=10&from=km&to=miles', 'value', 'nilai');
    const value = Number(raw.replace(',', '.'));
    if (!Number.isFinite(value)) throw bad("Parameter 'value' harus angka");
    const from = need(req, 'from=km', 'from', 'dari');
    const to = need(req, 'to=miles', 'to', 'ke');
    return await chrome.convertUnit(value, from, to);
});

// ---------- GET /chrome/youtube?q=&limit=10 ----------
const youtube = route('https://www.youtube.com', async (req) => {
    const text = need(req, 'q=lagu indonesia', 'q', 'query', 'text');
    const r = await chrome.searchYoutubeVideos(text, { limit: limitOf(req, 10, 20), hl: lang(q(req, 'hl'), 'id'), gl: lang(q(req, 'gl'), 'ID').toUpperCase() });
    return { ...r, videos: r.videos.map((v: any) => ({ ...v, thumbnail: px(req, v.thumbnail, 'https://www.youtube.com/') })) };
});

// ---------- GET/POST /chrome/lens?url=<gambar>&q=<kata kunci opsional> ----------
const lens = route('https://lens.google.com', async (req) => {
    const img = imageInput(req);
    const text = q(req, 'q', 'query', 'text');
    const hl = lang(q(req, 'hl', 'lang'), 'id');
    const r = img.bytes ? await chrome.searchImageByUpload(img.bytes, 'image.jpg', { hl }) : await chrome.searchImageByUrl(img.url, { hl });
    const tabs = Object.fromEntries(['all', 'visual', 'exact', 'products', 'videos'].map(t => [t, chrome.lensTabUrl(r.resultUrl, t)]));
    return {
        image_fetched: r.fetched,
        width: r.width,
        height: r.height,
        result_url: r.resultUrl,
        tabs,
        query_url: text ? chrome.lensQueryUrl(r.resultUrl, text) : null,
        note: 'Buka link di browser untuk melihat hasil visual Google Lens.'
    };
});

// ---------- GET/POST /chrome/ocr?url=<gambar> ----------
const ocr = route('https://lens.google.com', async (req) => {
    const img = imageInput(req);
    const hl = lang(q(req, 'hl', 'lang'), 'id');
    const full = /^(1|true|ya|yes)$/i.test(q(req, 'detail', 'full'));
    const r = img.bytes ? await chrome.extractImageText(img.bytes, 'image.jpg', { hl }) : await chrome.extractImageTextByUrl(img.url, { hl });
    if (!r.fetched && !r.text) throw new ChromeError(422, 'Gambar tidak bisa dibaca Google Lens (pastikan link gambar langsung JPG/PNG/WebP/BMP/TIFF)');
    return {
        language: r.language,
        text: r.text,
        width: r.width,
        height: r.height,
        blocks: full ? r.blocks : r.blocks.map((b: any) => b.text),
        ...(full ? { objects: r.objects } : {})
    };
});

// ---------- GET /chrome/app-info?country=id ----------
const appInfo = route('https://itunes.apple.com', async (req) => {
    const cc = q(req, 'country', 'cc', 'gl') || 'id';
    try {
        return await chrome.appInfo(cc);
    } catch (e: any) {
        if (/HTTP 400 dari iTunes/.test(e?.message || '')) throw bad(`Kode negara '${cc}' tidak dikenal App Store`);
        throw e;
    }
});

// ---------- GET /chrome/link?q=&type=web|images|videos|news|ai ----------
const link = route('https://www.google.com', async (req) => {
    const text = need(req, 'q=kucing&type=images', 'q', 'query', 'text');
    const type = (q(req, 'type', 'vertical') || 'web').toLowerCase();
    const hl = lang(q(req, 'hl', 'lang'), 'id');
    if (type === 'ai') return { query: text, type, url: chrome.aiModeUrl(text, hl) };
    if (!['web', 'images', 'videos', 'news'].includes(type)) throw bad("Parameter 'type' harus web, images, videos, news, atau ai");
    return { query: text, type, url: chrome.searchUrl(text, type, hl) };
});

export const chromeRoutes: Record<string, Handler> = {
    suggest,
    'ai-suggest': aiSuggest,
    news,
    trending,
    tts,
    calc,
    'convert-unit': convertUnit,
    youtube,
    lens,
    ocr,
    'app-info': appInfo,
    link
};
