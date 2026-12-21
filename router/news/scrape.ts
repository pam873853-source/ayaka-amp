/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Endpoint berita (padanan /api/news BetaBotz) — server Ayaka membaca RSS resmi portal berita
 * (cadangan: Google News RSS per situs). Tidak memakai API key pihak ketiga.
 */
import axios from 'axios';
import * as cheerio from 'cheerio';
import { ok, q, wrap, Handler, UA, proxy } from '../_ayaka';

type Src = { name: string; site: string; rss: string[] };
const SOURCES: Record<string, Src> = {
    cnn: { name: 'CNN Indonesia', site: 'cnnindonesia.com', rss: ['https://www.cnnindonesia.com/nasional/rss'] },
    cnbc: { name: 'CNBC Indonesia', site: 'cnbcindonesia.com', rss: ['https://www.cnbcindonesia.com/news/rss'] },
    detik: { name: 'Detik News', site: 'detik.com', rss: ['https://news.detik.com/rss'] },
    antara: { name: 'Antara News', site: 'antaranews.com', rss: ['https://www.antaranews.com/rss/terkini.xml'] },
    tempo: { name: 'Tempo', site: 'tempo.co', rss: ['https://rss.tempo.co/nasional'] },
    republika: { name: 'Republika', site: 'republika.co.id', rss: ['https://www.republika.co.id/rss'] },
    okezone: { name: 'Okezone', site: 'okezone.com', rss: ['https://www.okezone.com/rss'] },
    sindonews: { name: 'SINDOnews', site: 'sindonews.com', rss: ['https://sindonews.com/feed'] },
    inews: { name: 'iNews.id', site: 'inews.id', rss: ['https://www.inews.id/feed'] },
    indozone: { name: 'Indozone', site: 'indozone.id', rss: ['https://indozone.id/rss'] },
    koranfajar: { name: 'Fajar (Koran Fajar)', site: 'fajar.co.id', rss: ['https://fajar.co.id/feed/'] },
    daily: { name: 'Berita Harian Indonesia (Google News)', site: '', rss: ['https://news.google.com/rss?hl=id&gl=ID&ceid=ID:id'] }
};
const gnews = (site: string) => `https://news.google.com/rss/search?q=${encodeURIComponent('site:' + site)}&hl=id&gl=ID&ceid=ID:id`;
const clean = (s: string) => cheerio.load(`<x>${s || ''}</x>`)('x').text().replace(/\s+/g, ' ').trim();

async function readRss(url: string) {
    const { data } = await axios.get(url, { timeout: 15000, responseType: 'text', headers: { 'User-Agent': UA, Accept: 'application/rss+xml,application/xml,text/xml,*/*' } });
    const $ = cheerio.load(String(data), { xmlMode: true });
    const items = $('item').map((_, el) => {
        const it = $(el);
        const desc = it.find('description').first().text();
        const img = it.find('enclosure').attr('url') || it.find('media\\:content, content').attr('url') || it.find('media\\:thumbnail').attr('url')
            || (desc.match(/<img[^>]+src=["']([^"']+)/i) || [])[1] || '';
        return {
            title: clean(it.find('title').first().text()),
            link: it.find('link').first().text().trim() || it.find('guid').first().text().trim(),
            description: clean(desc).slice(0, 500),
            image: img,
            published: it.find('pubDate').first().text().trim() || it.find('dc\\:date').first().text().trim(),
            source: clean(it.find('source').first().text())
        };
    }).get().filter((x) => x.title && x.link);
    return items;
}

const news = (key: string): Handler => wrap(async (req, res) => {
    const src = SOURCES[key];
    const limit = Math.max(1, Math.min(50, Number(q(req, 'limit')) || 20));
    let items: any[] = [];
    let used = '';
    for (const u of [...src.rss, ...(src.site ? [gnews(src.site)] : [])]) {
        try { items = await readRss(u); used = u; if (items.length) break; } catch (e) { /* coba sumber berikutnya */ }
    }
    if (!items.length) throw new Error(`Gagal mengambil berita ${src.name}`);
    return ok(res, {
        portal: src.name, total: Math.min(limit, items.length), feed: used.includes('news.google.com') ? 'google-news' : 'rss',
        articles: items.slice(0, limit).map((a) => ({ ...a, image: a.image ? proxy(req, a.image) : '' }))
    });
});

export const newsRoutes: Record<string, Handler> = Object.fromEntries(Object.keys(SOURCES).map((k) => [k, news(k)]));
export const NEWS_SOURCES = SOURCES;
