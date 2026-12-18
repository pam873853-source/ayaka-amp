/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Melolo search, home, download
 * Creator: ayakaapi
 * Base: https://melolo.com
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Note: JANGAN HAPUS WM SU, HARGAI YANG SCRAPE
 */
import { Request, Response } from '../_types';

const BASE_URL = 'https://melolo.com';
const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/139.0.0.0 Safari/537.36';

function decodePage(html: string) {
    return html
        .replaceAll('\\"', '"')
        .replaceAll('\\u0026', '&')
        .replaceAll('\\u003c', '<')
        .replaceAll('\\u003e', '>')
        .replaceAll('\\n', '\n')
        .replaceAll('&amp;', '&');
}

async function fetchPage(url: string) {
    const response = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT, Accept: 'text/html,application/xhtml+xml' },
        signal: AbortSignal.timeout(25000)
    });
    const html = await response.text();
    if (!response.ok) throw new Error(`Melolo HTTP ${response.status}`);
    return { response, html, decoded: decodePage(html) };
}

function cleanText(value: string) {
    return value.replace(/\\u[0-9a-f]{4}/gi, m => String.fromCharCode(parseInt(m.slice(2), 16))).trim();
}

function extractDramaItems(text: string) {
    const items: any[] = [];
    const pattern = /"cover_url":"(https?:[^"\\]+)"[\s\S]{0,12000}?"episode_list":(\[[\s\S]*?\])[\s\S]{0,4000}?"name":"([^"\\]+)","rating":"([^"\\]+)","series_slug":"([^"\\]+)"/g;
    for (const match of text.matchAll(pattern)) {
        let episodes: any[] = [];
        try {
            episodes = JSON.parse(match[2]).map((item: any) => ({ episode: item.episode_id, direct: item.url }));
        } catch {}
        items.push({
            type: 'drama',
            name: cleanText(match[3]),
            rating: match[4],
            slug: match[5],
            url: `${BASE_URL}/dramas/${match[5]}`,
            cover: match[1],
            episodes
        });
    }
    return items;
}

function extractNovelItems(text: string) {
    const items: any[] = [];
    const pattern = /"cover_url":"(https?:[^"\\]+)"[\s\S]{0,3500}?"name":"([^"\\]+)","rating":"([^"\\]+)","novels_slug":"([^"\\]+)"/g;
    for (const match of text.matchAll(pattern)) {
        items.push({
            type: 'novel',
            name: cleanText(match[2]),
            rating: match[3],
            slug: match[4],
            url: `${BASE_URL}/novels/${match[4]}`,
            cover: match[1]
        });
    }
    return items;
}

function uniqueItems(items: any[]) {
    const map = new Map<string, any>();
    for (const item of items) {
        const key = `${item.type}:${item.slug}`;
        if (!map.has(key)) map.set(key, item);
    }
    return [...map.values()];
}

function mapApiResult(item: any) {
    const type = item.type === 'series' ? 'drama' : 'novel';
    const slug = item.series_slug || item.novels_slug;
    return {
        type,
        name: item.name,
        rating: item.rating,
        slug,
        url: `${BASE_URL}/id/${type === 'drama' ? 'dramas' : 'novels'}/${slug}`,
        cover: item.cover_url,
        episode_num: item.episode_num,
        short_desc: item.short_desc
    };
}

function extractDirectUrls(text: string) {
    const urls = [...text.matchAll(/https?:\/\/[^"\\\s]+?\.mp4(?:\?[^"\\\s<]*)?/g)].map(m => m[0].replace(/\\u0026/g, '&'));
    return [...new Set(urls)];
}

const fail = (res: Response, code: number, message: string) => res.status(code).json({ status: false, message });

const MEDIA_HEADERS = { Referer: `${BASE_URL}/`, Origin: BASE_URL, 'User-Agent': USER_AGENT };
const isMelolo = (u: string) => /^https:\/\/([a-z0-9-]+\.)*melolo\.com\//i.test(u);

// Link download lewat server sendiri (video Melolo wajib header Referer, tidak bisa dibuka langsung di browser)
// Link video Melolo bertanda tangan & cepat kedaluwarsa, jadi proxy mengambil link baru dari halaman saat dibuka
function proxyUrl(req: Request, source: string, direct: string, episode: number) {
    const p = isMelolo(source) && !/\.mp4(?:\?|$)/i.test(source)
        ? new URLSearchParams({ url: source, episode: String(episode) })
        : new URLSearchParams({ src: direct, episode: String(episode) });
    if (req.apiKey) p.set('apikey', req.apiKey);
    return `${req.baseUrl || 'https://ayakasync-am.my.id/api/v1'}/download/melolo/stream?${p.toString()}`;
}

// GET /api/v1/download/melolo/home
export async function meloloHome(req: Request, res: Response) {
    try {
        const page = await fetchPage(BASE_URL);
        const items = uniqueItems([...extractDramaItems(page.decoded), ...extractNovelItems(page.decoded)]);
        return res.json({ status: true, result: { total: items.length, items, scrapedAt: new Date().toISOString() } });
    } catch (e: any) {
        return fail(res, 500, e?.message || 'Gagal mengambil beranda Melolo');
    }
}

// GET /api/v1/download/melolo/search?q=...
export async function meloloSearch(req: Request, res: Response) {
    const keyword = String(req.query.q || req.query.query || req.body?.q || '').trim();
    if (!keyword) return fail(res, 400, "Parameter 'q' diperlukan.");
    try {
        const pageSize = 20;
        const maxPages = 5; // batasi agar tidak timeout di serverless
        const items: any[] = [];
        let totalPages = 1;
        for (let page = 1; page <= Math.min(totalPages, maxPages); page++) {
            const apiUrl = `${BASE_URL}/api/novels/searchNovelsByQuery?language=id&query=${encodeURIComponent(keyword)}&type=all&page=${page}&page_size=${pageSize}`;
            const response = await fetch(apiUrl, { headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' }, signal: AbortSignal.timeout(20000) });
            const payload: any = await response.json().catch(() => null);
            if (!response.ok || !payload || payload.code !== 200) throw new Error(`Melolo search API HTTP ${response.status}`);
            totalPages = payload.data?.total_pages || 1;
            items.push(...(payload.data?.page_data || []).map(mapApiResult));
        }
        return res.json({ status: true, result: { keyword, total: items.length, results: items, scrapedAt: new Date().toISOString() } });
    } catch (e: any) {
        return fail(res, 500, e?.message || 'Gagal mencari di Melolo');
    }
}

// GET /api/v1/download/melolo?url=<url hasil search>&episode=<opsional>
export default async function meloloDownload(req: Request, res: Response) {
    const url = String(req.query.url || req.body?.url || '').trim();
    const episode = Number(req.query.episode || req.body?.episode || 0);
    if (!url) return fail(res, 400, "Parameter 'url' diperlukan (URL hasil search / home).");
    if (!/^https?:\/\/([a-z0-9-]+\.)*melolo\.com\//i.test(url) && !/\.mp4(?:\?|$)/i.test(url)) {
        return fail(res, 400, 'URL harus link Melolo (melolo.com) atau direct .mp4');
    }
    try {
        let directUrls: string[];
        if (/\.mp4(?:\?|$)/i.test(url)) directUrls = [url];
        else {
            const page = await fetchPage(url);
            directUrls = extractDirectUrls(page.decoded);
        }
        if (!directUrls.length) throw new Error('Direct URL video tidak ditemukan di halaman tersebut');
        const episodes = directUrls.map((direct, i) => ({ episode: i + 1, url: proxyUrl(req, url, direct, i + 1), direct }));
        if (episode > 0) {
            const one = episodes[episode - 1];
            if (!one) return fail(res, 404, `Episode ${episode} tidak ada (total ${episodes.length} episode)`);
            return res.json({ status: true, result: { source: url, totalEpisodes: episodes.length, episode: one.episode, downloadUrl: one.url, direct: one.direct, scrapedAt: new Date().toISOString() } });
        }
        return res.json({
            status: true,
            result: {
                source: url,
                totalEpisodes: episodes.length,
                downloadUrl: episodes[0].url,
                episodes,
                note: 'Buka downloadUrl / url episode di browser untuk download video (.mp4). Link "direct" butuh header Referer https://melolo.com/ dan cepat kedaluwarsa.',
                scrapedAt: new Date().toISOString()
            }
        });
    } catch (e: any) {
        return fail(res, 500, e?.message || 'Gagal mengambil video Melolo');
    }
}

// GET /api/v1/download/melolo/stream?src=<direct mp4>&episode=<n>
// atau  ?url=<halaman drama melolo>&episode=<n>
export async function meloloStream(req: Request, res: Response) {
    const src = String(req.query.src || '').trim();
    const url = String(req.query.url || '').trim();
    const episode = Math.max(1, Number(req.query.episode || 1) || 1);
    try {
        let direct = src;
        if (!direct) {
            if (!url || !isMelolo(url)) return fail(res, 400, "Parameter 'src' (direct mp4) atau 'url' (halaman Melolo) diperlukan.");
            const page = await fetchPage(url);
            direct = extractDirectUrls(page.decoded)[episode - 1];
            if (!direct) return fail(res, 404, `Episode ${episode} tidak ditemukan`);
        }
        if (!isMelolo(direct) || !/\.mp4(?:\?|$)/i.test(direct)) return fail(res, 400, 'src harus direct .mp4 dari melolo.com');
        if (!res.stream) return fail(res, 500, 'Streaming tidak didukung server');
        const range = String(req.headers?.range || '');
        const media = await fetch(direct, { headers: { ...MEDIA_HEADERS, ...(range ? { Range: range } : {}) } });
        if (!media.ok) return fail(res, 502, `Media HTTP ${media.status} (link mungkin sudah kedaluwarsa, ambil ulang dari endpoint download)`);
        const h: Record<string, string> = {
            'Content-Type': media.headers.get('content-type') || 'video/mp4',
            'Content-Disposition': `attachment; filename="melolo-episode-${episode}.mp4"`,
            'Accept-Ranges': 'bytes'
        };
        for (const k of ['content-length', 'content-range']) { const v = media.headers.get(k); if (v) h[k] = v; }
        return await res.stream(media.body as any, media.status, h);
    } catch (e: any) {
        return fail(res, 500, e?.message || 'Gagal streaming video Melolo');
    }
}
