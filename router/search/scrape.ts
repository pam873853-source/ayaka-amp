/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Endpoint search (pindahan plugin search): npm, google news, wikipedia, soundcloud,
 * pixiv, searchthatsong, nerdfont, lyrics, applemusic, spotify
 */
import axios from 'axios';
import * as cheerio from 'cheerio';
import { ok, q, wrap, bad, proxy, UA, Handler } from '../_ayaka';

const need = (v: string, name: string, ex: string) => { if (!v) throw bad(`Parameter '${name}' wajib diisi. Contoh: ${ex}`); return v; };
const upstream = (msg: string) => { const e: any = new Error(msg); e.response = { status: 502 }; return e; };
const notFound = (msg: string) => { const e: any = new Error(msg); e.response = { status: 404 }; return e; };
const media = (req: any, u: any, name: string) => (typeof u === 'string' && /^https?:\/\//.test(u) ? proxy(req, u, undefined, name) : u ?? null);
const lim = (req: any, d = 10, m = 30) => Math.min(m, Math.max(1, parseInt(q(req, 'limit')) || d));
async function html(url: string, headers: Record<string, string> = {}) {
    const r = await axios.get(url, { timeout: 25000, validateStatus: () => true, responseType: 'text', headers: { 'User-Agent': UA, 'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8', ...headers } });
    if (r.status >= 300) throw upstream(`Sumber sedang gagal (HTTP ${r.status})`);
    return String(r.data);
}

export const searchNpm = wrap(async (req, res) => {
    const query = need(q(req, 'q', 'query', 'text'), 'q', 'axios');
    const { data } = await axios.get('https://registry.npmjs.com/-/v1/search', { params: { text: query, size: lim(req) }, timeout: 20000 });
    const list = (data.objects || []).map((o: any) => ({
        name: o.package.name, version: o.package.version, description: o.package.description || '',
        author: o.package.publisher?.username || o.package.author?.name || '-', date: o.package.date,
        keywords: o.package.keywords || [], npm: o.package.links?.npm, repository: o.package.links?.repository || null,
        downloads_weekly: o.downloads?.weekly ?? null
    }));
    if (!list.length) throw notFound('Paket tidak ditemukan');
    return ok(res, { query, total: list.length, results: list });
});

export const searchGoogle = wrap(async (req, res) => {
    const query = need(q(req, 'q', 'query', 'text'), 'q', 'berita teknologi');
    const xml = await html(`https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=id&gl=ID&ceid=ID:id`);
    const $ = cheerio.load(xml, { xmlMode: true });
    const list = $('item').slice(0, lim(req)).map((_, el) => {
        const it = $(el);
        return { title: it.find('title').text(), source: it.find('source').text(), source_url: it.find('source').attr('url') || null, published: it.find('pubDate').text(), url: it.find('link').text() };
    }).get();
    if (!list.length) throw notFound('Hasil tidak ditemukan');
    return ok(res, { query, total: list.length, results: list });
});

export const searchWikipedia = wrap(async (req, res) => {
    const query = need(q(req, 'q', 'query', 'text'), 'q', 'Bali');
    const lang = /^[a-z]{2,3}$/.test(q(req, 'lang')) ? q(req, 'lang') : 'id';
    const api = `https://${lang}.wikipedia.org/w/api.php`;
    const h = { 'User-Agent': 'AyakaSyncBot/1.0 (https://ayakasync-am.my.id)' };
    const s = await axios.get(api, { params: { action: 'query', list: 'search', srsearch: query, srlimit: 5, format: 'json' }, headers: h, timeout: 20000 });
    const hits = s.data?.query?.search || [];
    if (!hits.length) throw notFound('Artikel tidak ditemukan');
    const title = hits[0].title;
    const d = await axios.get(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`, { headers: h, timeout: 20000, validateStatus: () => true });
    const p = d.data || {};
    return ok(res, {
        query, title: p.title || title, description: p.description || null, extract: p.extract || '',
        thumbnail: media(req, p.thumbnail?.source, 'wiki.jpg'), url: p.content_urls?.desktop?.page || `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title)}`,
        related: hits.slice(1).map((x: any) => ({ title: x.title, url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(x.title)}` }))
    });
});

export const searchSoundcloud = wrap(async (req, res) => {
    const query = need(q(req, 'q', 'query', 'text'), 'q', 'alan walker faded');
    const page = await html(`https://m.soundcloud.com/search?q=${encodeURIComponent(query)}`);
    const m = page.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
    if (!m) throw upstream('Gagal membaca hasil SoundCloud');
    const tracks = JSON.parse(m[1])?.props?.pageProps?.initialStoreState?.entities?.tracks || {};
    const list = Object.values(tracks).map((t: any) => t?.data).filter((d: any) => d && d.title).slice(0, lim(req)).map((d: any) => ({
        title: d.title, artist: d.user?.username || null, url: d.permalink_url, artwork: d.artwork_url ? media(req, d.artwork_url.replace('-large', '-t500x500'), 'artwork.jpg') : null,
        duration_ms: d.duration ?? d.full_duration ?? null, plays: d.playback_count ?? null, likes: d.likes_count ?? null, comments: d.comment_count ?? null, reposts: d.reposts_count ?? null, genre: d.genre || null
    }));
    if (!list.length) throw notFound('Lagu tidak ditemukan');
    return ok(res, { query, total: list.length, results: list });
});

const PIXIV_H = { Referer: 'https://www.pixiv.net/', 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' };
export const searchPixiv = wrap(async (req, res) => {
    const query = need(q(req, 'q', 'query', 'text'), 'q', 'hatsune miku');
    const mode = q(req, 'mode') === 'all' ? 'all' : 'safe';
    const { data } = await axios.get(`https://www.pixiv.net/ajax/search/artworks/${encodeURIComponent(query)}`, { params: { word: query, order: 'date_d', mode, p: 1, s_mode: 's_tag', type: 'all', lang: 'en' }, headers: PIXIV_H, timeout: 20000, validateStatus: () => true });
    if (!data || data.error) throw upstream('Server sumber sedang gagal');
    const list = (data.body?.illustManga?.data || []).filter((x: any) => x.id && x.xRestrict === 0).slice(0, lim(req, 15)).map((x: any) => ({
        id: x.id, title: x.title, author: x.userName, author_id: x.userId, tags: x.tags || [], pages: x.pageCount, created: x.createDate,
        url: `https://www.pixiv.net/artworks/${x.id}`, thumbnail: proxy(req, x.url, 'https://www.pixiv.net/', `pixiv_${x.id}.jpg`)
    }));
    if (!list.length) throw notFound('Karya tidak ditemukan');
    return ok(res, { query, total: list.length, results: list });
});

export const searchPixivdl = wrap(async (req, res) => {
    const raw = need(q(req, 'url', 'id'), 'url', 'https://www.pixiv.net/artworks/123456');
    const id = (raw.match(/(\d{5,})/) || [])[1];
    if (!id) throw bad('URL/ID Pixiv tidak valid');
    const [info, pages] = await Promise.all([
        axios.get(`https://www.pixiv.net/ajax/illust/${id}`, { headers: PIXIV_H, timeout: 20000, validateStatus: () => true }),
        axios.get(`https://www.pixiv.net/ajax/illust/${id}/pages`, { headers: PIXIV_H, timeout: 20000, validateStatus: () => true })
    ]);
    const b = info.data?.body;
    if (!b || info.data?.error) throw notFound('Karya Pixiv tidak ditemukan');
    if (b.xRestrict) throw bad('Karya ini ditandai R-18, tidak bisa diambil');
    const imgs = (pages.data?.body || []).map((p: any, i: number) => ({ index: i + 1, width: p.width, height: p.height, image: proxy(req, p.urls?.original || p.urls?.regular, 'https://www.pixiv.net/', `pixiv_${id}_${i + 1}.jpg`) }));
    return ok(res, {
        id, title: b.title, description: cheerio.load(b.description || '').text(), author: b.userName, author_id: b.userId,
        tags: (b.tags?.tags || []).map((t: any) => t.tag), views: b.viewCount, likes: b.likeCount, bookmarks: b.bookmarkCount, created: b.createDate,
        url: `https://www.pixiv.net/artworks/${id}`, total: imgs.length, images: imgs
    });
});

export const searchThatsong = wrap(async (req, res) => {
    const query = need(q(req, 'q', 'query', 'text'), 'q', 'lagu tentang hujan dan patah hati');
    const H = { 'Content-Type': 'application/json', 'User-Agent': UA, Origin: 'https://searchthatsong.com', Referer: 'https://searchthatsong.com/' };
    const r1 = await axios.post('https://searchthatsong.com/api/search/route-preview', { query }, { headers: H, timeout: 25000, validateStatus: () => true });
    if (r1.status !== 200) throw upstream(`Server pencarian lagu sedang gagal (HTTP ${r1.status})`);
    const cookie = ((r1.headers['set-cookie'] || []) as string[]).map(c => c.split(';')[0]).join('; ');
    const route = r1.data?.route || {};
    let a: any = route;
    try {
        const r2 = await axios.post('https://searchthatsong.com', { data: query, route_preview: route, search_mode: 'web_search' }, { headers: { ...H, Cookie: cookie }, timeout: 30000, validateStatus: () => true });
        if (r2.status === 200 && r2.data && typeof r2.data === 'object') a = r2.data.answer || r2.data;
    } catch (e) { /* pakai hasil route preview */ }
    const t = (k: string) => { const v = a?.[k]; return v && v !== 'n/a' ? v : null; };
    const song = t('song');
    if (!song) throw notFound('Lagu tidak ditemukan');
    return ok(res, {
        query, song, artist: t('artist'), album: t('album'), year: t('year_song_released') || t('year'), genre: t('genre'),
        confidence: t('router_confidence') || t('confidence'), message: t('message'), lyrics: t('plain_lyrics'), relevant_chunk: t('most_relevant_chunk'),
        preview_url: media(req, t('preview_audio_url'), 'preview.mp3'), album_artwork: media(req, t('album_artwork_url') || t('album_artwork'), 'cover.jpg'), youtube_url: t('Youtube_URL') || t('youtube_url')
    });
});

export const searchNerdfont = wrap(async (req, res) => {
    const query = q(req, 'q', 'query', 'text').toLowerCase();
    const $ = cheerio.load(await html('https://www.nerdfonts.com/font-downloads'));
    let list = $('div.item').map((_, el) => {
        const it = $(el);
        const name = it.find('span.nerd-font-invisible-text').text().trim();
        const info = it.children('div').first().text().replace(/\s+/g, ' ');
        const grab = (l: string) => { const m = info.match(new RegExp('• ' + l + ':\\s*(.*?)(?=•|$)')); return m ? m[1].trim() : null; };
        const style = it.find('a.font-preview').attr('style') || '';
        const pv = (style.match(/url\(['"]?([^'")]+)/) || [])[1];
        return { name, original_name: grab('Original Font Name'), version: grab('Version'), info: grab('Info'),
            download: it.find('a.nf-fa-download').attr('href') || it.find('a.font-preview').attr('href'), preview: it.find('a.nf-oct-link_external').attr('href') || null,
            preview_image: pv ? 'https://www.nerdfonts.com' + encodeURI(pv) : null };
    }).get().filter((x: any) => x.name);
    list = list.map((x: any) => ({ ...x, preview_image: media(req, x.preview_image, 'preview.svg'), download: media(req, x.download, x.name.replace(/\W+/g, '') + '.zip') }));
    if (query) list = list.filter((x: any) => x.name.toLowerCase().includes(query) || (x.original_name || '').toLowerCase().includes(query));
    if (!list.length) throw notFound('Font tidak ditemukan');
    return ok(res, { query: query || null, total: list.length, results: list });
});

const NEX = 'https://api.nexray.eu.cc';
async function nexray(path: string) {
    const { data } = await axios.get(NEX + path, { timeout: 40000, validateStatus: () => true, headers: { 'User-Agent': UA } });
    if (!data || data.status !== true || !data.result) throw upstream('Server sumber sedang gagal' + (data?.error ? `: ${data.error}` : ''));
    return data.result;
}
const nexSearch = (path: string, ex: string): Handler => wrap(async (req, res) => {
    const query = need(q(req, 'q', 'query', 'text'), 'q', ex);
    const r = await nexray(`${path}?q=${encodeURIComponent(query)}`);
    const MEDIA = /^(thumbnail|image|cover|artwork|preview|audio|download)$/i;
    const clean = (v: any): any => Array.isArray(v) ? v.map(clean) : v && typeof v === 'object'
        ? Object.fromEntries(Object.entries(v).filter(([k]) => !/^(author|creator|owner)$/i.test(k)).map(([k, x]) => [k, MEDIA.test(k) ? media(req, x, k + (/(audio|preview)/i.test(k) ? '.mp3' : '.jpg')) : clean(x)]))
        : v;
    const results = clean(Array.isArray(r) ? r.slice(0, lim(req, 20, 50)) : r);
    return ok(res, { query, total: Array.isArray(results) ? results.length : 1, results });
});

export const searchRoutes: Record<string, Handler> = {
    npm: searchNpm,
    google: searchGoogle,
    wikipedia: searchWikipedia,
    soundcloud: searchSoundcloud,
    pixiv: searchPixiv,
    pixivdl: searchPixivdl,
    searchthatsong: searchThatsong,
    nerdfont: searchNerdfont,
    lyrics: nexSearch('/search/lyrics', 'someone like you'),
    applemusic: nexSearch('/search/applemusic', 'about you'),
    spotify: nexSearch('/search/spotify', 'serana')
};
