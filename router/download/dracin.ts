/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Dracinema - Drama China Sub Indo (sumber: www.dracinema.com)
 * Creator: AyakaSync (t.me/AyakaSync)
 * RestApis: ayakasync-am.my.id
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Note: Semua request lewat server Ayaka (base URL + API key amk_ milik user):
 *       /api/v1/download/dracin/search?q=
 *       /api/v1/download/dracin/detail?id=   (id / slug / url /movie/...)
 *       /api/v1/download/dracin/stream?id=&ep=  (atau url /play/<slug-id>/<ep>)
 *       Link video dibungkus proxy Ayaka (/download/proxy). Tidak ada data palsu:
 *       bila sumber gagal / diblokir, dibalas error apa adanya.
 */
import * as cheerio from 'cheerio';
import { Request, Response } from '../_types';
import { proxyUrl } from '../scrapr/_handler';

const CREATOR = 'AyakaSync';
const CHANNEL = 'https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o';
const ORIGIN = 'https://www.dracinema.com';
const SITE_KEY = 'xb3MdwdLrZrpaDXvrLLwfP==';   // X-API-Key publik frontend dracinema
const TIMEOUT_MS = 25000;

// Cloudflare dracinema memilih-milih header: endpoint /api lolos dengan UA Chrome/120
// sederhana, sedangkan halaman HTML butuh header client-hints. Dicoba bergantian.
const UA120 = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const UA131 = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const HINTS = { 'sec-ch-ua': '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"', 'sec-ch-ua-mobile': '?0', 'sec-ch-ua-platform': '"Windows"' };
const API_PROFILES: Record<string, string>[] = [
    { 'User-Agent': UA120, Referer: ORIGIN + '/', 'X-API-Key': SITE_KEY, Accept: 'application/json, text/plain, */*' },
    { 'User-Agent': UA120, Referer: ORIGIN + '/', 'X-API-Key': SITE_KEY },
];
const PAGE_PROFILES: Record<string, string>[] = [
    { 'User-Agent': UA131, ...HINTS, Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', 'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8' },
    { 'User-Agent': UA131, ...HINTS },
    { 'User-Agent': UA120, ...HINTS, Referer: ORIGIN + '/' },
];

type Handler = (req: Request, res: Response) => any;

const err = (status: number, message: string, extra: Record<string, any> = {}) => Object.assign(new Error(message), { status, extra });
const fail = (res: Response, code: number, message: string, extra: Record<string, any> = {}) =>
    res.status(code).json({ status: false, creator: CREATOR, channel: CHANNEL, message, ...extra });
const ok = (res: Response, message: string, result: any) =>
    res.json({ status: true, creator: CREATOR, channel: CHANNEL, message, result });

const pick = (req: Request, ...keys: string[]) => {
    for (const k of keys) {
        const v = req.body?.[k] ?? req.query?.[k];
        if (v !== undefined && v !== null && String(v).trim() !== '') return String(v).trim();
    }
    return undefined;
};

const isCfBlock = (status: number, text: string) =>
    status === 403 && /cloudflare|you have been blocked|Attention Required/i.test(text);

async function upstream(path: string, profiles: Record<string, string>[], init: RequestInit = {}) {
    let last = { status: 0, text: '', url: '' };
    for (const headers of profiles) {
        const h: Record<string, string> = { ...headers, ...(init.headers as any || {}) };
        let url = ORIGIN + path;
        let blocked = false;
        // redirect diikuti manual: header Location dracinema kadang dobel ("a, a")
        for (let hop = 0; hop < 4; hop++) {
            let r: globalThis.Response;
            try {
                r = await fetch(url, { ...init, headers: h, redirect: 'manual', signal: AbortSignal.timeout(TIMEOUT_MS) });
            } catch (e: any) {
                last = { status: 0, text: String(e?.message || e), url };
                break;
            }
            const loc = r.headers.get('location');
            if (r.status >= 300 && r.status < 400 && loc) {
                await r.arrayBuffer().catch(() => null);
                url = new URL(loc.split(',')[0].trim(), url).toString();
                continue;
            }
            const text = await r.text();
            last = { status: r.status, text, url };
            blocked = isCfBlock(r.status, text);
            break;
        }
        if (last.status !== 0 && !blocked) return last;
    }
    if (last.status === 0) throw err(502, `Gagal menghubungi dracinema: ${last.text}`);
    if (isCfBlock(last.status, last.text)) throw err(503, 'Request diblokir Cloudflare dracinema, coba lagi beberapa saat lagi.');
    return last;
}

const absUrl = (u?: string) => (!u ? null : u.startsWith('http') ? u : ORIGIN + (u.startsWith('/') ? '' : '/') + u);

// Ambil movieKey dari id / slug / url /movie/... /play/...
function parseKey(input: string) {
    let s = input.trim();
    let ep: number | null = null;
    try { if (/^https?:/i.test(s)) s = new URL(s).pathname; } catch { /* abaikan */ }
    s = s.replace(/^\/+|\/+$/g, '');
    const m = s.match(/^(?:movie|play)\/([^/?#]+)(?:\/(\d+))?/i);
    if (m) { s = m[1]; if (m[2]) ep = Number(m[2]); }
    s = decodeURIComponent(s.split(/[?#]/)[0]);
    if (!/^[\p{L}\p{M}\p{N}_-]+$/u.test(s)) throw err(400, 'Format id / slug / url dracinema tidak valid.');
    return { key: s, ep };
}

// slug lama/salah ketik "judul-ns-2064..." -> id asli "ns_2064..."
const fixKey = (k: string) => k.replace(/-([a-z]{2})-([A-Za-z0-9]+)$/, '-$1_$2');

/* ---------------- search ---------------- */
const search: Handler = async (req, res) => {
    const q = pick(req, 'q', 'query', 'keyword', 'text');
    if (!q) return fail(res, 400, "Parameter 'q' diperlukan.");
    const page = Math.max(1, Math.min(50, Number(pick(req, 'page')) || 1));
    const r = await upstream(`/api/search?keyword=${encodeURIComponent(q)}${page > 1 ? `&page=${page}` : ''}`, API_PROFILES);
    let j: any;
    try { j = JSON.parse(r.text); } catch { throw err(502, `Respon search dracinema tidak valid (HTTP ${r.status}).`); }
    if (r.status >= 400) throw err(r.status === 429 ? 429 : 502, j?.message || `Search dracinema gagal (HTTP ${r.status}).`);
    const items = (Array.isArray(j?.data) ? j.data : []).map((d: any) => {
        const id = d.originalBookId || d.id || d.bookId;
        return {
            id,
            title: d.bookName || d.title || null,
            cover: d.cover || null,
            synopsis: d.introduction || null,
            total_episode: d.chapterCount ?? null,
            url: id ? `${ORIGIN}/movie/${id}` : null,
        };
    }).filter((x: any) => x.id);
    if (!items.length) return fail(res, 404, `Drama "${q}" tidak ditemukan.`);
    return ok(res, 'Berhasil mencari drama.', { query: q, page: j.page ?? page, has_more: !!j.hasMore, count: items.length, data: items });
};

/* ---------------- detail ---------------- */
const detail: Handler = async (req, res) => {
    const raw = pick(req, 'id', 'slug', 'url');
    if (!raw) return fail(res, 400, "Parameter 'id' (atau slug / url) diperlukan.");
    const { key } = parseKey(raw);
    let r = await upstream(`/movie/${encodeURIComponent(key)}`, PAGE_PROFILES);
    const alt = fixKey(key);
    if (r.status === 404 && alt !== key) r = await upstream(`/movie/${encodeURIComponent(alt)}`, PAGE_PROFILES);
    if (r.status === 404) return fail(res, 404, 'Drama tidak ditemukan.');
    if (r.status >= 400) throw err(502, `Halaman detail dracinema gagal (HTTP ${r.status}).`);
    const $ = cheerio.load(r.text);
    const finalKey = (r.url.match(/\/movie\/([^/?#]+)/) || [])[1] || key;
    const title = $('h1').first().text().trim().replace(/\s+Sub Indo$/i, '');
    if (!title) return fail(res, 404, 'Drama tidak ditemukan / halaman kosong.');

    let series: any = null;
    $('script[type="application/ld+json"]').each((_, el) => {
        try { const j = JSON.parse($(el).html() || ''); if (j?.['@type'] === 'TVSeries') series = j; } catch { /* abaikan */ }
    });

    let synopsis = $('p[itemprop="description"]').first().text().trim();
    if (!synopsis) {
        const h = $('h2').filter((_, e) => /^Sinopsis/i.test($(e).text().trim())).first();
        synopsis = h.nextAll('p').first().text().trim() || h.parent().find('p').first().text().trim();
    }
    const genres = [...new Set($('a[href^="/genre/"]').map((_, e) => $(e).text().trim()).get().filter(Boolean))];

    const epMap = new Map<number, string>();
    $('a[href*="/play/"]').each((_, e) => {
        const href = $(e).attr('href') || '';
        const m = href.match(/\/play\/([^/?#]+)(?:\/(\d+))?/);
        if (!m || m[1] !== finalKey) return;
        const n = m[2] ? Number(m[2]) : 1;
        if (!epMap.has(n)) epMap.set(n, absUrl(href)!);
    });
    const episodes = [...epMap.entries()].sort((a, b) => a[0] - b[0]).map(([n, url]) => ({ episode: n, url }));

    const recommendations: any[] = [];
    const seen = new Set<string>([finalKey]);
    $('a[href^="/movie/"]').each((_, e) => {
        const href = $(e).attr('href') || '';
        const k = (href.match(/^\/movie\/([^/?#]+)/) || [])[1];
        if (!k || seen.has(k)) return;
        seen.add(k);
        const img = $(e).find('img').first();
        const t = (img.attr('alt') || $(e).attr('title') || $(e).text()).trim().replace(/\s+/g, ' ');
        recommendations.push({ id: k.match(/[a-z]+_[^-]+$/i)?.[0] || k, slug: k, title: t || null, cover: img.attr('src') || null, url: ORIGIN + href });
    });

    return ok(res, 'Berhasil mengambil detail drama.', {
        id: finalKey.match(/[a-z]+_[^-]+$/i)?.[0] || finalKey,
        slug: finalKey,
        title,
        cover: $('meta[property="og:image"]').attr('content') || null,
        synopsis: synopsis || $('meta[name="description"]').attr('content') || null,
        genres,
        total_episode: episodes.length || null,
        url: `${ORIGIN}/movie/${finalKey}`,
        date_created: series?.dateCreated || series?.datePublished || null,
        episodes,
        recommendations: recommendations.slice(0, 20),
    });
};

/* ---------------- stream ---------------- */
function decodeJwt(token: any) {
    if (typeof token !== 'string') return null;
    const p = token.split('.')[1];
    if (!p) return null;
    try { return JSON.parse(Buffer.from(p.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')); } catch { return null; }
}

const stream: Handler = async (req, res) => {
    const raw = pick(req, 'url', 'path', 'id', 'slug');
    if (!raw) return fail(res, 400, "Parameter 'id' (atau url /play/...) diperlukan.");
    const parsed = parseKey(raw);
    const ep = Number(pick(req, 'ep', 'episode') ?? parsed.ep ?? 1);
    if (!Number.isSafeInteger(ep) || ep < 1) return fail(res, 400, "Parameter 'ep' harus angka >= 1.");

    // movieKey harus slug lengkap; bila hanya id, ambil slug dari redirect halaman movie
    let key = fixKey(parsed.key);
    if (!/-/.test(key)) {
        try {
            const r = await upstream(`/movie/${encodeURIComponent(key)}`, PAGE_PROFILES, { method: 'GET' });
            key = (r.url.match(/\/movie\/([^/?#]+)/) || [])[1] || key;
        } catch { /* pakai id apa adanya */ }
    }

    const r = await upstream('/api/playback', API_PROFILES, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Referer: `${ORIGIN}/play/${key}/${ep}` },
        body: JSON.stringify({ movieKey: key, episode: ep }),
    });
    let j: any;
    try { j = JSON.parse(r.text); } catch { throw err(502, `Respon playback dracinema tidak valid (HTTP ${r.status}).`); }
    if (r.status === 429) return fail(res, 429, 'Terlalu banyak request ke dracinema, coba lagi sebentar.');
    if (r.status >= 400) throw err(502, j?.message || `Playback dracinema gagal (HTTP ${r.status}).`);

    const p = decodeJwt(j?.token);
    if (!p) throw err(502, 'Token playback dracinema tidak bisa dibaca.');
    if (p.kind === 'login_required') return fail(res, 403, `Episode ${ep} butuh login di dracinema.`);
    if (p.kind === 'vip_required') return fail(res, 403, `Episode ${ep} khusus VIP dracinema.`);
    if (p.kind === 'unreleased') return fail(res, 404, `Episode ${ep} belum tayang.`, { released: p.released ?? null });
    const urls: any[] = p?.data?.detail?.videoUrls || [];
    if (p.kind !== 'ok' || !urls.length) return fail(res, 404, `Video episode ${ep} tidak tersedia (${p.kind || 'unknown'}).`);

    const meta = p.data.meta || {};
    const referer = `${ORIGIN}/`;
    const fname = `${(meta.movieName || key).replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_')}_EP${ep}.mp4`;
    const videos = urls.filter((v) => v?.url).map((v) => ({
        quality: v.quality ? `${v.quality}p` : null,
        url: proxyUrl(req, v.url, referer, fname),
        original_url: v.url,
        type: /\.m3u8(\?|$)/i.test(v.url) ? 'hls' : 'mp4',
        encrypted: !!(v.kid || v.key),
    })).sort((a, b) => (parseInt(b.quality || '0') - parseInt(a.quality || '0')));
    if (!videos.length) return fail(res, 404, `Video episode ${ep} tidak tersedia.`);

    const total = meta.releasedEps || meta.totalEps || null;
    return ok(res, 'Berhasil mengambil link stream.', {
        id: key.match(/[a-z]+_[^-]+$/i)?.[0] || key,
        slug: key,
        title: meta.movieName || null,
        cover: meta.cover || null,
        episode: ep,
        episode_name: p.data.detail.chapterName || `Episode ${ep}`,
        total_episode: meta.totalEps ?? null,
        released_episode: meta.releasedEps ?? null,
        provider: p.providerCode || null,
        subtitle: p.subtitle || null,
        download: videos[0].url,
        videos,
        next: total && ep < total ? ep + 1 : null,
        prev: ep > 1 ? ep - 1 : null,
        expires_at: p.exp ? new Date(p.exp * 1000).toISOString() : null,
    });
};

const wrap = (fn: Handler): Handler => async (req, res) => {
    try {
        return await fn(req, res);
    } catch (e: any) {
        return fail(res, e?.status || 500, e?.message || 'Terjadi kesalahan.', e?.extra || {});
    }
};

export const dracinRoutes: Record<string, Handler> = {
    'dracin/search': wrap(search),
    'dracin/detail': wrap(detail),
    'dracin/stream': wrap(stream),
};
