/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * donghub atau apalah ini
 * Creator: AyakaSync
 * Base: https://anichin.moe
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Note: req scrape bawa url
 */
import * as cheerio from 'cheerio';
import { Request, Response } from '../_types';

const BASE_URLS = ['https://anichin.moe'];
const USER_AGENT = 'Mozilla/5.0 (compatible; AnichinCLI/1.1; +https://anichin.care/)';
const REQUEST_TIMEOUT_MS = 20000;
const MAX_RETRIES = 1;

function absoluteUrl(value: string | undefined | null, base = BASE_URLS[0]) {
    if (!value) return null;
    try { return new URL(value, base).href; } catch { return null; }
}

function clean(value: any) {
    return String(value || '').replace(/\s+/g, ' ').trim();
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function getHtml(url: string, timeoutMs = REQUEST_TIMEOUT_MS, retries = MAX_RETRIES) {
    let lastError: any;
    for (let attempt = 0; attempt <= retries; attempt++) {
        try {
            const response = await fetch(url, {
                signal: AbortSignal.timeout(timeoutMs),
                headers: {
                    'user-agent': USER_AGENT,
                    accept: 'text/html,application/xhtml+xml',
                    'accept-language': 'id-ID,id;q=0.9,en;q=0.8'
                },
                redirect: 'follow'
            });
            if (!response.ok) throw new Error(`HTTP ${response.status} saat mengambil ${url}`);
            return await response.text();
        } catch (error: any) {
            lastError = error?.name === 'TimeoutError' || error?.name === 'AbortError'
                ? new Error(`timeout ${timeoutMs / 1000}s saat mengambil ${url}`)
                : error;
            if (attempt < retries) await sleep(800 * (attempt + 1));
        }
    }
    throw lastError;
}

function looksLikeResult(text: string, href: string, query: string) {
    const haystack = `${text} ${href}`.toLowerCase();
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    return terms.length === 0 || terms.every(term => haystack.includes(term));
}

function searchResults(html: string, query: string, baseUrl: string) {
    const $ = cheerio.load(html);
    const host = new URL(baseUrl).host;
    const found = new Map<string, { title: string; url: string }>();
    $('a[href]').each((_, element) => {
        const href = $(element).attr('href') || '';
        const title = clean($(element).attr('title') || $(element).text());
        if (!href || !title || /^(javascript|#)/i.test(href)) return;
        const url = absoluteUrl(href, baseUrl);
        if (!url) return;
        const parsed = new URL(url);
        if (parsed.host !== host) return;
        const path = parsed.pathname;
        if (path === '/' || !looksLikeResult(title, path, query)) return;
        if (/^\/(anime|genre|genres|tag|author|category|wp-|page|schedule|ongoing|completed|drop|bookmark)\b/i.test(path)) return;
        found.set(url, { title, url });
    });
    return [...found.values()];
}

function decodeEmbeddedOption(value: string | undefined, baseUrl: string) {
    if (!value) return null;
    try {
        const decoded = Buffer.from(value, 'base64').toString('utf8');
        const $ = cheerio.load(decoded);
        return absoluteUrl($('iframe[src], video[src], source[src]').first().attr('src') || '', baseUrl);
    } catch { return null; }
}

function parseDetail(html: string, url: string) {
    const $ = cheerio.load(html);
    const title = clean($('h1.entry-title, h1').first().text()) || clean($('title').text());
    const poster = absoluteUrl($('.thumb img, .bigcover img, .poster img, img[itemprop="image"]').first().attr('src') || '', url);

    const downloads: { resolution: string; links: { label: string; url: string }[] }[] = [];
    $('.soraurlx').each((_, row) => {
        const resolution = clean($(row).find('strong').first().text()) || 'unknown';
        const links: { label: string; url: string }[] = [];
        $(row).find('a[href]').each((__, a) => {
            const href = absoluteUrl($(a).attr('href'), url);
            const label = clean($(a).text());
            if (href && label && !links.some(item => item.url === href)) links.push({ label, url: href });
        });
        if (links.length) downloads.push({ resolution, links });
    });

    const streaming: { label: string; url: string }[] = [];
    const addServer = (label: string, serverUrl: string | null) => {
        if (serverUrl && !streaming.some(item => item.url === serverUrl)) streaming.push({ label: label || 'Server', url: serverUrl });
    };
    $('iframe[src]').each((_, iframe) => addServer('iframe', absoluteUrl($(iframe).attr('src'), url)));
    $('select.mirror option[value]').each((_, option) => {
        addServer(clean($(option).text()), decodeEmbeddedOption($(option).attr('value'), url));
    });

    const navigation: Record<string, string | null> = {};
    $('a[rel="prev"], a[rel="next"]').each((_, a) => {
        const rel = $(a).attr('rel');
        if (rel) navigation[rel] = absoluteUrl($(a).attr('href'), url);
    });

    const episodes: { title: string; url: string }[] = [];
    $('.eplister li a[href], .episodelist li a[href]').each((_, a) => {
        const href = absoluteUrl($(a).attr('href'), url);
        const epTitle = clean($(a).find('.epl-title').text() || $(a).text());
        if (href && !episodes.some(e => e.url === href)) episodes.push({ title: epTitle, url: href });
    });

    const anime = clean($('.genres a, .seriestitle a, .series a').first().text());
    return { title, url, anime: anime || null, poster: poster || null, downloads, streaming, episodes, navigation };
}

async function searchWithFallback(query: string) {
    const failures: string[] = [];
    for (const baseUrl of BASE_URLS) {
        const searchUrl = `${baseUrl}/?s=${encodeURIComponent(query)}`;
        try {
            const html = await getHtml(searchUrl);
            return { baseUrl, searchUrl, html, failures };
        } catch (error: any) {
            failures.push(`${baseUrl}: ${error.message}`);
        }
    }
    throw new Error(`Semua domain gagal dicoba: ${failures.join(' | ')}`);
}

const fail = (res: Response, code: number, message: string) => res.status(code).json({ status: false, message });
const isAnichin = (u: string) => /^https?:\/\/([a-z0-9-]+\.)*anichin\.[a-z]+\//i.test(u);

// GET /api/v1/download/anichin/search?q=<judul>
export async function anichinSearch(req: Request, res: Response) {
    const query = String(req.query.q || req.query.query || req.body?.q || '').trim();
    if (!query) return fail(res, 400, "Parameter 'q' diperlukan.");
    try {
        const { baseUrl, searchUrl, html, failures } = await searchWithFallback(query);
        const results = searchResults(html, query, baseUrl);
        return res.json({
            status: true,
            result: { query, source: searchUrl, fallbackFailures: failures, count: results.length, results, scrapedAt: new Date().toISOString() }
        });
    } catch (e: any) {
        return fail(res, 500, e?.message || 'Gagal mencari di Anichin');
    }
}

// GET /api/v1/download/anichin?url=<url episode / series anichin>
export default async function anichinDownload(req: Request, res: Response) {
    const url = String(req.query.url || req.body?.url || '').trim();
    if (!url) return fail(res, 400, "Parameter 'url' diperlukan (URL episode hasil search).");
    if (!isAnichin(url)) return fail(res, 400, 'URL harus link Anichin (contoh: https://anichin.moe/...)');
    try {
        const html = await getHtml(url);
        const detail = parseDetail(html, url);
        return res.json({ status: true, result: { ...detail, scrapedAt: new Date().toISOString() } });
    } catch (e: any) {
        return fail(res, 500, e?.message || 'Gagal mengambil detail Anichin');
    }
}
