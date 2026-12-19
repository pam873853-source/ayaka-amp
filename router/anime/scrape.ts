/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Endpoint anime pindahan dari github.com/pam873853-source/Scrape (scrape/anime)
 */
import axios from 'axios';
import * as cheerio from 'cheerio';
import { Request, Response } from '../_types';
import { ok, fail, q, pick, proxy, wrap, bad, UA, Handler } from '../_ayaka';

const H = { 'User-Agent': 'AyakaSync/1.0 (+https://ayakasync-am.my.id)' };
const get = (url: string) => axios.get(url, { timeout: 12000, headers: H }).then((r) => r.data);

// Sumber gambar per jenis (dicoba berurutan, berhenti di yang pertama sukses)
type Src = { name: string; run: () => Promise<{ url: string; artist?: string; source?: string; tag?: string }> };
const waifuPics = (t: string): Src => ({ name: 'waifu.pics', run: async () => ({ url: (await get(`https://api.waifu.pics/sfw/${t}`)).url }) });
const nekosBest = (t: string): Src => ({
    name: 'nekos.best', run: async () => {
        const r = (await get(`https://nekos.best/api/v2/${t}`))?.results?.[0] || {};
        return { url: r.url, artist: r.artist_name, source: r.source_url };
    }
});
const waifuIm = (tags: string[]): Src => ({
    name: 'waifu.im', run: async () => {
        const tag = pick(tags);
        const d = await get(`https://api.waifu.im/search/?included_tags=${tag}&is_nsfw=false`);
        const img = d?.images?.[0] || d?.items?.[0] || {};
        return { url: img.url, artist: img.artist?.name, source: img.source, tag };
    }
});

const SOURCES: Record<string, { title: string; list: Src[] }> = {
    waifu: { title: 'Random Waifu', list: [waifuPics('waifu'), nekosBest('waifu')] },
    neko: { title: 'Random Neko', list: [waifuPics('neko'), nekosBest('neko')] },
    husbu: { title: 'Random Husbu', list: [nekosBest('husbando'), waifuIm(['waifu'])] },
    megumin: { title: 'Megumin', list: [waifuPics('megumin'), nekosBest('waifu')] },
    shinobu: { title: 'Shinobu', list: [waifuPics('shinobu'), nekosBest('waifu')] },
    waifu2: { title: 'Random Waifu v2', list: [waifuIm(['waifu', 'maid', 'uniform']), nekosBest('waifu'), waifuPics('waifu')] }
};

function randomImage(kind: string): Handler {
    return wrap(async (req: Request, res: Response) => {
        const s = SOURCES[kind];
        const errors: string[] = [];
        for (const src of s.list) {
            try {
                const r = await src.run();
                if (!r?.url) throw new Error('kosong');
                return ok(res, {
                    type: kind, title: s.title, provider: src.name,
                    url: proxy(req, r.url), direct: r.url,
                    ...(r.tag ? { tag: r.tag } : {}), ...(r.artist ? { artist: r.artist } : {}), ...(r.source ? { source: r.source } : {})
                });
            } catch (e: any) { errors.push(`${src.name}: ${e?.response?.status || e?.message}`); }
        }
        return fail(res, 502, `Gagal mengambil gambar ${kind} (${errors.join(', ')})`);
    });
}
export const animeWaifu = randomImage('waifu');
export const animeNeko = randomImage('neko');
export const animeHusbu = randomImage('husbu');
export const animeMegumin = randomImage('megumin');
export const animeShinobu = randomImage('shinobu');
export const animeWaifu2 = randomImage('waifu2');

const QUOTES = [
    { quote: "People's lives don't end when they die. It ends when they lose faith.", character: 'Itachi Uchiha', anime: 'Naruto' },
    { quote: "If you don't take risks, you can't create a future.", character: 'Monkey D. Luffy', anime: 'One Piece' },
    { quote: "The world isn't perfect. But it's there for us, doing the best it can.", character: 'Roy Mustang', anime: 'Fullmetal Alchemist' },
    { quote: 'Believe in yourself. Not in the you who believes in me.', character: 'Kamina', anime: 'Tengen Toppa Gurren Lagann' },
    { quote: 'No matter how hard or impossible it is, never lose sight of your goal.', character: 'Monkey D. Luffy', anime: 'One Piece' },
    { quote: 'A lesson without pain is meaningless.', character: 'Edward Elric', anime: 'Fullmetal Alchemist' },
    { quote: "If you don't like your destiny, don't accept it. Have the courage to change it.", character: 'Naruto Uzumaki', anime: 'Naruto' },
    { quote: 'The only ones who should kill are those prepared to be killed.', character: 'Lelouch Lamperouge', anime: 'Code Geass' },
    { quote: 'Fear is not evil. It tells you what your weakness is.', character: 'Gildarts Clive', anime: 'Fairy Tail' },
    { quote: 'Being weak is nothing to be ashamed of. Staying weak is.', character: 'Fuegoleon Vermillion', anime: 'Black Clover' },
    { quote: 'Sometimes the things that mean the most are the hardest to say.', character: 'Natsu Dragneel', anime: 'Fairy Tail' },
    { quote: "Hard work is worthless for those that don't believe in themselves.", character: 'Naruto Uzumaki', anime: 'Naruto' }
];
export const animeQuote = wrap(async (_req, res) => ok(res, pick(QUOTES)));

// ---------- Otakudesu ----------
const OTAKU = 'https://otakudesu.show';
const ohtml = async (url: string) => (await axios.get(url, { timeout: 20000, headers: { 'User-Agent': UA, Referer: OTAKU + '/' } })).data;
const slugOf = (u: string) => (String(u).match(/\/(anime|episode|lengkap|batch)\/([^/]+)\/?$/) || [])[2] || '';

export const animeOtakudesuSearch = wrap(async (req, res) => {
    const query = q(req, 'query', 'q', 'text');
    if (!query) throw bad("Parameter 'query' wajib diisi. Contoh: naruto");
    const $ = cheerio.load(await ohtml(`${OTAKU}/?s=${encodeURIComponent(query)}&post_type=anime`));
    const items: any[] = [];
    $('ul.chivsrc > li').each((_i, el) => {
        const a = $(el).find('h2 a');
        const set: Record<string, string> = {};
        $(el).find('.set').each((_j, s) => {
            const k = $(s).find('b').text().trim().toLowerCase();
            set[k] = $(s).text().replace(/^[^:]*:\s*/, '').trim();
        });
        const url = a.attr('href') || '';
        const poster = $(el).find('img').attr('src') || '';
        items.push({
            title: a.text().trim(), slug: slugOf(url), url,
            poster: proxy(req, poster, OTAKU + '/'),
            genres: (set.genres || '').split(',').map((x) => x.trim()).filter(Boolean),
            status: set.status || '', rating: set.rating || ''
        });
    });
    if (!items.length) return fail(res, 404, `Anime "${query}" tidak ditemukan di Otakudesu`);
    return ok(res, { query, total: items.length, items });
});

export const animeOtakudesuDetail = wrap(async (req, res) => {
    let slug = q(req, 'slug', 'url');
    if (!slug) throw bad("Parameter 'slug' wajib diisi (slug anime / episode dari hasil search). Contoh: borot-sub-indo");
    let url = /^https?:\/\//i.test(slug) ? slug : `${OTAKU}/anime/${slug}/`;
    let html: string;
    try { html = await ohtml(url); } catch (e: any) {
        if (/^https?:\/\//i.test(slug) || e?.response?.status !== 404) throw e;
        url = `${OTAKU}/episode/${slug}/`; html = await ohtml(url);
    }
    const $ = cheerio.load(html);
    const info: Record<string, string> = {};
    $('.infozingle p').each((_i, p) => {
        const t = $(p).text(); const i = t.indexOf(':');
        if (i > 0) info[t.slice(0, i).trim().toLowerCase().replace(/\s+/g, '_')] = t.slice(i + 1).trim();
    });
    const episodes: any[] = [];
    $('.episodelist ul li').each((_i, li) => {
        const a = $(li).find('a').first();
        const href = a.attr('href') || '';
        episodes.push({ title: a.text().trim(), slug: slugOf(href), url: href, date: $(li).find('.zeebr').text().trim() });
    });
    const downloads: any[] = [];
    $('.download ul, .download2 ul').each((_i, ul) => {
        const group = $(ul).prev('h4').text().trim() || 'Download';
        const items: any[] = [];
        $(ul).find('li').each((_j, li) => {
            const links: any[] = [];
            $(li).find('a').each((_k, a) => { links.push({ host: $(a).text().trim(), url: $(a).attr('href') || '' }); });
            items.push({ resolution: $(li).find('strong').first().text().trim(), size: $(li).find('i').last().text().trim(), links });
        });
        if (items.length) downloads.push({ group, items });
    });
    const title = $('.jdlrx h1, .venser h1, h1.posttl, .posttl').first().text().trim() || $('title').text().trim();
    const poster = $('.fotoanime img, .cukder img').first().attr('src') || '';
    const sinopsis = $('.sinopc').text().trim();
    if (!title && !episodes.length && !downloads.length) return fail(res, 404, 'Detail anime / episode tidak ditemukan');
    return ok(res, { slug: slugOf(url) || slug, url, title, poster: proxy(req, poster, OTAKU + '/'), info, sinopsis, episodes, downloads });
});
