/*
 * Ayaka Motion Rest Api | ayakasync.biz.id
 * ©Ayaka
 * SEOmator Free SEO Tools (sumber: seomator.com/free-tools)
 * Creator: AyakaSync (t.me/AyakaSync)
 * RestApis: ayakasync.biz.id
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Note: Semua request lewat server Ayaka (base URL + API key amk_ milik user):
 *       /api/v1/tools/seo/<nama-tool>
 *       Tool data (keyword, backlink, SERP, AI) memakai kuota gratis SEOmator yang dibagi
 *       ke semua pengguna -> bila penuh dibalas 429 + retry_after_ms (dicoba ulang otomatis
 *       sekali bila jedanya pendek).
 */
import { Request, Response } from '../_types';
import * as L from './_seolocal';

const CREATOR = 'AyakaSync';
const CHANNEL = 'https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o';
const BASE = 'https://ayakasync.biz.id/api/v1';
const TOOLS_API = 'https://seomator-geo-audit.emreelbeyoglu.workers.dev';
const SCHEMA_PROFILE_VERSION = '2026-07-26.2';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36';
const TIMEOUT_MS = 50000;     // Vercel maxDuration 60 detik
const AUTO_RETRY_MS = 8000;   // retry otomatis bila 429 dengan jeda <= 8 detik

type Handler = (req: Request, res: Response) => any;

const err = (status: number, message: string, extra: Record<string, any> = {}) => Object.assign(new Error(message), { status, extra });
const fail = (res: Response, code: number, message: string, extra: Record<string, any> = {}) =>
    res.status(code).json({ status: false, creator: CREATOR, channel: CHANNEL, message, ...extra });
const ok = (res: Response, message: string, result: any) =>
    res.json({ status: true, creator: CREATOR, channel: CHANNEL, message, result });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const pick = (req: Request, ...keys: string[]) => {
    for (const k of keys) {
        const v = req.body?.[k] ?? req.query?.[k];
        if (v !== undefined && v !== null && String(v).trim() !== '') return v;
    }
    return undefined;
};
const need = (req: Request, label: string, ...keys: string[]) => {
    const v = pick(req, ...(keys.length ? keys : [label]));
    const text = String(v ?? '').trim();
    if (!text) throw err(400, `Parameter '${label}' diperlukan.`);
    return text;
};
const num = (v: any, def: number, min: number, max: number) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : def;
};
const locale = (req: Request) => ({
    location_code: num(pick(req, 'location_code', 'location'), 2840, 1, 99999999),
    language_code: String(pick(req, 'language_code', 'lang') || 'en').trim().toLowerCase().slice(0, 8),
});
const device = (req: Request) => (String(pick(req, 'device') || 'desktop').toLowerCase() === 'mobile' ? 'mobile' : 'desktop');

async function callTool(name: string, body: Record<string, any>, retried = false): Promise<any> {
    let r: globalThis.Response;
    try {
        r = await fetch(`${TOOLS_API}/api/tools/${name}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                Origin: 'https://seomator.com',
                Referer: 'https://seomator.com/free-tools',
                'User-Agent': UA,
            },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(TIMEOUT_MS),
        });
    } catch (e: any) {
        throw err(e?.name === 'TimeoutError' ? 504 : 502, `SEOmator tidak terjangkau: ${e?.message || e}`);
    }
    const payload: any = await r.json().catch(() => ({}));
    if (r.status === 429 || payload?.code === 'daily_limit') {
        const wait = Number(payload?.retryAfterMs) || 0;
        if (!retried && r.status === 429 && wait > 0 && wait <= AUTO_RETRY_MS) {
            await sleep(wait + 300);
            return callTool(name, body, true);
        }
        const daily = payload?.code === 'daily_limit';
        throw err(429, daily
            ? 'Batas harian tool SEOmator tercapai. Coba lagi besok.'
            : `Tool SEOmator sedang penuh, coba lagi ${wait ? `dalam ±${Math.ceil(wait / 1000)} detik` : 'sebentar lagi'}.`,
        { retry_after_ms: wait || null });
    }
    if (payload?.code === 'challenge') throw err(503, `Tool SEOmator ${name} sekarang wajib verifikasi Cloudflare (Turnstile) dari browser, jadi belum bisa dipakai lewat API. Tool on-page (meta-tags, redirect-chain, http-header, internal-links, keyword-density, mobile-friendly, robots-txt, sitemap-finder, crawlability, fetch-as-google, schema-generate) tetap jalan.`);
    if (!r.ok) throw err(r.status >= 500 ? 502 : r.status, payload?.error || `Tool SEOmator ${name} gagal (HTTP ${r.status})`);
    return payload?.data ?? payload;
}

const wrap = (fn: Handler): Handler => async (req, res) => {
    try { return await fn(req, res); }
    catch (e: any) { return fail(res, Number(e?.status) || 502, e?.message || 'Gagal memproses tool SEO', e?.extra || {}); }
};

// ---------- definisi tool: route -> handler ----------
type Tool = { slug: string; name: string; route: string | null; live: boolean; reason?: string; params?: string };
const CATALOG: Tool[] = [
    { slug: 'free-domain-authority-checker', name: 'Domain Authority Checker', route: 'domain-authority', live: false, reason: 'API SEOmator sekarang wajib Cloudflare Turnstile dari browser', params: 'domain' },
    { slug: 'page-authority-checker', name: 'Page Authority Checker', route: 'page-authority', live: false, reason: 'API SEOmator sekarang wajib Cloudflare Turnstile dari browser', params: 'url' },
    { slug: 'free-backlink-checker-tool', name: 'Backlink Checker', route: 'backlink', live: false, reason: 'API SEOmator sekarang wajib Cloudflare Turnstile dari browser', params: 'target' },
    { slug: 'free-keyword-research-tool', name: 'Keyword Research Tool', route: 'keyword-suggestions', live: false, reason: 'API SEOmator sekarang wajib Cloudflare Turnstile dari browser', params: 'keyword, location_code, language_code' },
    { slug: 'free-keyword-competition-checker', name: 'Keyword Competition Checker', route: 'keyword-competition', live: false, reason: 'API SEOmator sekarang wajib Cloudflare Turnstile dari browser', params: 'keyword, location_code, language_code' },
    { slug: 'find-competitor-keywords', name: 'Competitor Keywords Finder', route: 'ranked-keywords', live: false, reason: 'API SEOmator sekarang wajib Cloudflare Turnstile dari browser', params: 'target, location_code, language_code' },
    { slug: 'organic-traffic-checker-free', name: 'Organic Traffic Checker', route: 'organic-traffic', live: false, reason: 'API SEOmator sekarang wajib Cloudflare Turnstile dari browser', params: 'target, location_code, language_code' },
    { slug: 'google-serp-rank-checker', name: 'Google SERP Rank Checker', route: 'google-serp', live: false, reason: 'API SEOmator sekarang wajib Cloudflare Turnstile dari browser', params: 'keyword, device, depth' },
    { slug: 'bing-serp-rank-checker', name: 'Bing SERP Rank Checker', route: 'bing-serp', live: false, reason: 'API SEOmator sekarang wajib Cloudflare Turnstile dari browser', params: 'keyword, device, depth' },
    { slug: 'youtube-rank-checker', name: 'YouTube Rank Checker', route: 'youtube-serp', live: false, reason: 'API SEOmator sekarang wajib Cloudflare Turnstile dari browser', params: 'keyword' },
    { slug: 'google-ai-overview-keywords-checker', name: 'Google AI Overview Checker', route: 'ai-overview', live: false, reason: 'API SEOmator sekarang wajib Cloudflare Turnstile dari browser', params: 'keyword' },
    { slug: 'google-ai-mode-checker', name: 'Google AI Mode Checker', route: 'ai-mode', live: false, reason: 'API SEOmator sekarang wajib Cloudflare Turnstile dari browser', params: 'keyword' },
    { slug: 'ai-brand-visibility-checker', name: 'AI Brand Visibility Checker', route: 'ai-brand-visibility', live: false, reason: 'API SEOmator sekarang wajib Cloudflare Turnstile dari browser', params: 'brand, limit' },
    { slug: 'meta-tags-checker', name: 'Meta Tags Checker', route: 'meta-tags', live: true, params: 'url' },
    { slug: 'url-redirect-checker', name: 'URL Redirect Checker', route: 'redirect-chain', live: true, params: 'url' },
    { slug: 'http-header-checker', name: 'HTTP Header Checker', route: 'http-header', live: true, params: 'url (boleh beberapa, pisah koma), user_agent' },
    { slug: 'internal-link-checker', name: 'Internal Link Checker', route: 'internal-links', live: true, params: 'url' },
    { slug: 'keyword-density-checker', name: 'Keyword Density Checker', route: 'keyword-density', live: true, params: 'url' },
    { slug: 'mobile-friendly-test', name: 'Mobile Friendly Test', route: 'mobile-friendly', live: true, params: 'url' },
    { slug: 'robots-txt-tester', name: 'Robots.txt Tester', route: 'robots-txt', live: true, params: 'url' },
    { slug: 'sitemap-finder', name: 'Sitemap Finder', route: 'sitemap-finder', live: true, params: 'url' },
    { slug: 'website-crawl-test', name: 'Website Crawl Test', route: 'crawlability', live: true, params: 'url' },
    { slug: 'website-crawl-test', name: 'Fetch as Google', route: 'fetch-as-google', live: true, params: 'url' },
    { slug: 'schema-markup-generator', name: 'Schema Markup Generator', route: 'schema-generate', live: true, params: 'input, mode (url|text), locale, canonical_url' },
    { slug: 'url-seo-slug-generator-tool', name: 'URL SEO Slug Generator', route: 'slug', live: true, params: 'text' },
    { slug: 'free-seo-audit-tool', name: 'SEO Audit Tool', route: null, live: false, reason: 'Memakai embed dengan Turnstile; tidak ada endpoint guest di API tools publik' },
    { slug: 'geo-audit-tool', name: 'GEO Audit Tool', route: null, live: false, reason: 'Memakai embed dengan Turnstile; tidak ada endpoint guest di API tools publik' },
    { slug: 'free-website-speed-test', name: 'Website Speed Test', route: null, live: false, reason: 'Memakai embed dengan Turnstile; tidak ada endpoint guest di API tools publik' },
    { slug: 'google-business-profile-audit', name: 'Google Business Profile Audit', route: null, live: false, reason: 'Butuh link Google Maps berisi business ID; belum terbukti jalan sebagai guest' },
];

const run = (label: string, tool: string, build: (req: Request) => Record<string, any>, check?: (data: any) => void): Handler =>
    wrap(async (req, res) => {
        const data = await callTool(tool, build(req));
        if (check) check(data);
        return ok(res, `Berhasil (${label})`, data);
    });

const local = (label: string, fn: (req: Request) => Promise<any>): Handler =>
    wrap(async (req, res) => ok(res, `Berhasil (${label})`, await fn(req)));

const urlTool = (label: string, tool: string) => run(label, tool, (req) => ({ url: need(req, 'url') }));
const kwTool = (label: string, tool: string) => run(label, tool, (req) => ({ keyword: need(req, 'keyword', 'keyword', 'q', 'query'), ...locale(req) }));
const targetTool = (label: string, tool: string, withLocale = true) =>
    run(label, tool, (req) => ({ target: need(req, 'target', 'target', 'domain', 'url'), ...(withLocale ? locale(req) : {}) }));
const serpTool = (label: string, tool: string) => run(label, tool, (req) => ({
    keyword: need(req, 'keyword', 'keyword', 'q', 'query'),
    ...locale(req),
    device: device(req),
    depth: num(pick(req, 'depth'), 10, 1, 100),
}));

function slugify(text: string) {
    return text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

async function seoTools(req: Request, res: Response) {
    const base = req.baseUrl || BASE;
    return ok(res, 'Daftar tool SEO (SEOmator) di server Ayaka', {
        total: CATALOG.length,
        live: CATALOG.filter((t) => t.live).length,
        tools: CATALOG.map((t) => ({
            name: t.name,
            live: t.live,
            endpoint: t.route ? `${base}/tools/seo/${t.route}` : null,
            params: t.params || null,
            reason: t.reason,
            source: `https://seomator.com/${t.slug}`,
        })),
    });
}

export const seomatorRoutes: Record<string, Handler> = {
    seo: wrap(seoTools),
    'seo/domain-authority': run('Domain Authority', 'domain-authority', (req) => ({ domain: need(req, 'domain', 'domain', 'url') }), (d) => {
        if (!d?.found) throw err(404, `Domain tidak ditemukan di data Moz: ${d?.domain || ''}`);
    }),
    'seo/page-authority': urlTool('Page Authority', 'page-authority'),
    'seo/backlink': targetTool('Backlink Summary', 'backlink-summary', false),
    'seo/keyword-suggestions': kwTool('Keyword Research', 'keyword-suggestions'),
    'seo/keyword-competition': kwTool('Keyword Competition', 'keyword-competition'),
    'seo/ranked-keywords': targetTool('Competitor Keywords', 'ranked-keywords'),
    'seo/organic-traffic': targetTool('Organic Traffic', 'organic-traffic'),
    'seo/google-serp': serpTool('Google SERP', 'google-serp'),
    'seo/bing-serp': serpTool('Bing SERP', 'bing-serp'),
    'seo/youtube-serp': kwTool('YouTube SERP', 'youtube-serp'),
    'seo/ai-overview': kwTool('Google AI Overview', 'google-ai-overview'),
    'seo/ai-mode': run('Google AI Mode', 'google-ai-mode', (req) => ({
        keyword: need(req, 'keyword', 'keyword', 'q', 'query'),
        location_code: locale(req).location_code,
        language_code: 'en',
    })),
    'seo/ai-brand-visibility': run('AI Brand Visibility', 'ai-brand-visibility', (req) => ({
        brand: need(req, 'brand'),
        limit: num(pick(req, 'limit'), 10, 1, 50),
    })),
    'seo/meta-tags': local('Meta Tags', (req) => L.metaTags(need(req, 'url'))),
    'seo/redirect-chain': local('Redirect Chain', (req) => L.redirectChain(need(req, 'url'))),
    'seo/http-header': local('HTTP Header', (req) => {
        const raw = pick(req, 'urls', 'url');
        const list = (Array.isArray(raw) ? raw : String(raw ?? '').split(/[\s,]+/)).map((u) => String(u).trim()).filter(Boolean);
        if (!list.length) throw err(400, "Parameter 'url' diperlukan (boleh beberapa, pisah koma).");
        if (list.length > 20) throw err(400, 'Maksimal 20 URL sekali cek.');
        const ua = pick(req, 'user_agent', 'userAgent');
        return L.httpHeader(list, ua ? String(ua) : undefined);
    }),
    'seo/internal-links': local('Internal Links', (req) => L.internalLinks(need(req, 'url'))),
    'seo/keyword-density': local('Keyword Density', (req) => L.keywordDensity(need(req, 'url'))),
    'seo/mobile-friendly': local('Mobile Friendly', (req) => L.mobileFriendly(need(req, 'url'))),
    'seo/robots-txt': local('Robots.txt', (req) => L.robotsTxt(need(req, 'url'))),
    'seo/sitemap-finder': local('Sitemap Finder', (req) => L.sitemapFinder(need(req, 'url'))),
    'seo/crawlability': local('Crawlability', (req) => L.crawlability(need(req, 'url'))),
    'seo/fetch-as-google': local('Fetch as Google', (req) => L.fetchAsGoogle(need(req, 'url'))),
    'seo/schema-generate': local('Schema Markup', (req) => {
        const mode = String(pick(req, 'mode') || 'url').toLowerCase() === 'text' ? 'text' : 'url';
        const canonical = pick(req, 'canonical_url', 'canonicalUrl');
        return L.schemaGenerate(need(req, 'input', 'input', 'url', 'text'), mode, String(pick(req, 'locale', 'lang') || 'en'), canonical ? String(canonical) : undefined);
    }),
    'seo/slug': wrap(async (req, res) => {
        const text = need(req, 'text', 'text', 'q');
        return ok(res, 'Berhasil (URL SEO Slug)', { text, slug: slugify(text) });
    }),
};
