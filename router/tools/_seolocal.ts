/*
 * Ayaka Motion Rest Api | ayakasync.biz.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Tool SEO on-page yang diproses langsung di server Ayaka (tanpa SEOmator).
 * Dipakai karena API tools SEOmator sekarang mewajibkan Cloudflare Turnstile.
 */
import * as cheerio from 'cheerio';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36';
const GOOGLEBOT = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';
const MAX_HTML = 3 * 1024 * 1024;

const err = (status: number, message: string) => Object.assign(new Error(message), { status });

export function normUrl(raw: string) {
    let s = String(raw || '').trim();
    if (!s) throw err(400, "Parameter 'url' diperlukan.");
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
    let u: URL;
    try { u = new URL(s); } catch { throw err(400, `URL tidak valid: ${raw}`); }
    if (!/^https?:$/.test(u.protocol)) throw err(400, 'Hanya URL http/https yang didukung.');
    const h = u.hostname.toLowerCase();
    if (h === 'localhost' || /^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h)) throw err(400, 'URL lokal/privat tidak diizinkan.');
    return u.toString();
}

async function get(url: string, opts: { ua?: string; redirect?: RequestRedirect; method?: string; timeout?: number } = {}) {
    const t0 = Date.now();
    try {
        const r = await fetch(url, {
            method: opts.method || 'GET',
            redirect: opts.redirect || 'follow',
            headers: { 'User-Agent': opts.ua || UA, Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', 'Accept-Language': 'en-US,en;q=0.9,id;q=0.8' },
            signal: AbortSignal.timeout(opts.timeout || 20000),
        });
        return { r, ms: Date.now() - t0 };
    } catch (e: any) {
        throw err(e?.name === 'TimeoutError' ? 504 : 502, `Gagal membuka ${url}: ${e?.cause?.code || e?.message || e}`);
    }
}

async function readText(r: globalThis.Response) {
    const buf = Buffer.from(await r.arrayBuffer());
    return buf.subarray(0, MAX_HTML).toString('utf8');
}

const headersObj = (h: Headers) => { const o: Record<string, string> = {}; h.forEach((v, k) => { o[k] = v; }); return o; };

async function page(raw: string, ua?: string) {
    const url = normUrl(raw);
    const { r, ms } = await get(url, { ua });
    const ct = r.headers.get('content-type') || '';
    const html = await readText(r);
    if (!/html|xml/i.test(ct) && !/<html|<head|<body/i.test(html.slice(0, 2000))) throw err(415, `Halaman bukan HTML (${ct || 'tanpa content-type'})`);
    return { url, final_url: r.url, status: r.status, ms, headers: headersObj(r.headers), html, $: cheerio.load(html) };
}

const meta = ($: cheerio.CheerioAPI, key: string) =>
    ($(`meta[name="${key}" i]`).attr('content') ?? $(`meta[property="${key}" i]`).attr('content'))?.trim() || null;

// ---------- Meta Tags ----------
export async function metaTags(raw: string) {
    const p = await page(raw);
    const $ = p.$;
    const title = $('title').first().text().trim() || null;
    const description = meta($, 'description');
    const og: Record<string, string> = {}; const tw: Record<string, string> = {};
    $('meta').each((_, el) => {
        const k = ($(el).attr('property') || $(el).attr('name') || '').trim().toLowerCase();
        const v = ($(el).attr('content') || '').trim();
        if (k.startsWith('og:')) og[k] = v;
        if (k.startsWith('twitter:')) tw[k] = v;
    });
    const issues: string[] = [];
    if (!title) issues.push('Tag <title> tidak ada');
    else if (title.length > 60) issues.push(`Title terlalu panjang (${title.length} karakter, ideal 30-60)`);
    else if (title.length < 30) issues.push(`Title terlalu pendek (${title.length} karakter, ideal 30-60)`);
    if (!description) issues.push('Meta description tidak ada');
    else if (description.length > 160) issues.push(`Description terlalu panjang (${description.length} karakter, ideal 70-160)`);
    else if (description.length < 70) issues.push(`Description terlalu pendek (${description.length} karakter, ideal 70-160)`);
    if (!$('link[rel="canonical" i]').attr('href')) issues.push('Link canonical tidak ada');
    if (!og['og:title']) issues.push('Open Graph og:title tidak ada');
    if (!og['og:image']) issues.push('Open Graph og:image tidak ada');
    if (!meta($, 'viewport')) issues.push('Meta viewport tidak ada');
    return {
        url: p.url, final_url: p.final_url, status: p.status,
        title, title_length: title?.length || 0,
        description, description_length: description?.length || 0,
        canonical: $('link[rel="canonical" i]').attr('href') || null,
        robots: meta($, 'robots'), viewport: meta($, 'viewport'),
        charset: $('meta[charset]').attr('charset') || null,
        lang: $('html').attr('lang') || null,
        favicon: $('link[rel~="icon" i]').attr('href') || null,
        h1: $('h1').map((_, e) => $(e).text().trim()).get().filter(Boolean).slice(0, 10),
        open_graph: og, twitter: tw,
        hreflang: $('link[rel="alternate"][hreflang]').map((_, e) => ({ lang: $(e).attr('hreflang'), href: $(e).attr('href') })).get(),
        issues, score: Math.max(0, 100 - issues.length * 12),
    };
}

// ---------- Redirect Chain ----------
export async function redirectChain(raw: string) {
    let url = normUrl(raw);
    const chain: any[] = [];
    for (let i = 0; i < 15; i++) {
        const { r, ms } = await get(url, { redirect: 'manual' });
        const loc = r.headers.get('location');
        chain.push({ step: i + 1, url, status: r.status, status_text: r.statusText, location: loc ? new URL(loc, url).toString() : null, time_ms: ms });
        try { await r.body?.cancel(); } catch { /* abaikan */ }
        if (r.status >= 300 && r.status < 400 && loc) {
            const next = new URL(loc, url).toString();
            if (chain.some((c) => c.url === next)) { chain.push({ step: i + 2, url: next, loop: true }); break; }
            url = next; continue;
        }
        break;
    }
    const last = chain[chain.length - 1];
    return { url: chain[0].url, final_url: last.url, final_status: last.status ?? null, redirects: chain.length - 1, loop: !!last.loop, chain };
}

// ---------- HTTP Header / Bulk Status ----------
export async function httpHeader(urls: string[], ua?: string) {
    const results = await Promise.all(urls.map(async (raw) => {
        try {
            const url = normUrl(raw);
            const { r, ms } = await get(url, { ua, redirect: 'manual' });
            try { await r.body?.cancel(); } catch { /* abaikan */ }
            return { url, status: r.status, status_text: r.statusText, time_ms: ms, location: r.headers.get('location'), headers: headersObj(r.headers) };
        } catch (e: any) { return { url: raw, error: e?.message || String(e) }; }
    }));
    return { total: results.length, results };
}

// ---------- Internal Links ----------
export async function internalLinks(raw: string) {
    const p = await page(raw);
    const $ = p.$; const host = new URL(p.final_url).hostname.replace(/^www\./, '');
    const internal: any[] = []; const external: any[] = []; let nofollow = 0; let empty = 0;
    const seen = new Set<string>();
    $('a[href]').each((_, el) => {
        const href = ($(el).attr('href') || '').trim();
        if (!href || /^(#|javascript:|mailto:|tel:)/i.test(href)) return;
        let abs: string; try { abs = new URL(href, p.final_url).toString(); } catch { return; }
        const text = $(el).text().replace(/\s+/g, ' ').trim().slice(0, 120);
        const rel = ($(el).attr('rel') || '').toLowerCase();
        if (rel.includes('nofollow')) nofollow++;
        if (!text && !$(el).find('img[alt]').length) empty++;
        if (seen.has(abs)) return; seen.add(abs);
        const item = { url: abs, text: text || null, nofollow: rel.includes('nofollow') };
        (new URL(abs).hostname.replace(/^www\./, '') === host ? internal : external).push(item);
    });
    return {
        url: p.url, final_url: p.final_url, status: p.status,
        total_links: $('a[href]').length, unique_internal: internal.length, unique_external: external.length,
        nofollow, without_anchor_text: empty,
        internal: internal.slice(0, 300), external: external.slice(0, 200),
    };
}

// ---------- Keyword Density ----------
const STOP = new Set(('a an and are as at be by for from has have in is it its of on or that the this to was were will with you your we our not but can all more '
    + 'yang dan di ke dari ini itu untuk dengan pada adalah atau juga tidak akan ada kami kita anda saya dalam oleh sebagai bisa lebih sudah').split(' '));
export async function keywordDensity(raw: string) {
    const p = await page(raw);
    const $ = p.$;
    $('script,style,noscript,svg,iframe,template').remove();
    const text = $('body').text().replace(/\s+/g, ' ').trim().toLowerCase();
    const words = text.match(/[\p{L}\p{N}][\p{L}\p{N}'-]*/gu) || [];
    const total = words.length;
    const count = (n: number) => {
        const m = new Map<string, number>();
        for (let i = 0; i + n <= words.length; i++) {
            const g = words.slice(i, i + n);
            if (g.some((w) => w.length < 2) || STOP.has(g[0]) || STOP.has(g[n - 1]) || g.every((w) => /^\d+$/.test(w))) continue;
            const k = g.join(' '); m.set(k, (m.get(k) || 0) + 1);
        }
        return [...m.entries()].filter(([, c]) => c >= (n === 1 ? 2 : 2)).sort((a, b) => b[1] - a[1]).slice(0, 25)
            .map(([keyword, c]) => ({ keyword, count: c, density: total ? +((c * n * 100) / total).toFixed(2) : 0 }));
    };
    return { url: p.url, final_url: p.final_url, title: $('title').first().text().trim() || null, total_words: total, one_word: count(1), two_words: count(2), three_words: count(3) };
}

// ---------- Mobile Friendly ----------
export async function mobileFriendly(raw: string) {
    const ua = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36';
    const p = await page(raw, ua);
    const $ = p.$;
    const vp = meta($, 'viewport') || '';
    const checks = [
        { check: 'Meta viewport ada', pass: !!vp },
        { check: 'Viewport memakai width=device-width', pass: /width\s*=\s*device-width/i.test(vp) },
        { check: 'Zoom tidak dikunci (user-scalable)', pass: !/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0)?\b/i.test(vp) },
        { check: 'Tidak memakai plugin Flash/Java', pass: !$('embed,object,applet').filter((_, e) => /flash|java/i.test($(e).attr('type') || $(e).attr('classid') || '')).length },
        { check: 'Gambar punya atribut alt', pass: $('img').length === 0 || $('img:not([alt])').length / $('img').length < 0.2 },
        { check: 'Ada CSS responsive (media query)', pass: /@media[^{]*(max|min)-width/i.test(p.html) || $('link[media*="width"]').length > 0 },
        { check: 'Ukuran HTML wajar (< 1,5 MB)', pass: Buffer.byteLength(p.html) < 1.5 * 1024 * 1024 },
    ];
    const passed = checks.filter((c) => c.pass).length;
    return {
        url: p.url, final_url: p.final_url, status: p.status, viewport: vp || null,
        mobile_friendly: checks[0].pass && checks[1].pass && passed >= 5,
        score: Math.round((passed / checks.length) * 100), checks,
        html_size_kb: Math.round(Buffer.byteLength(p.html) / 1024), load_ms: p.ms,
    };
}

// ---------- Robots.txt ----------
function parseRobots(txt: string) {
    const groups: { user_agents: string[]; allow: string[]; disallow: string[]; crawl_delay?: number }[] = [];
    const sitemaps: string[] = [];
    let cur: any = null; let lastUA = false;
    for (const line of txt.split(/\r?\n/)) {
        const l = line.replace(/#.*/, '').trim(); if (!l) continue;
        const i = l.indexOf(':'); if (i < 0) continue;
        const k = l.slice(0, i).trim().toLowerCase(); const v = l.slice(i + 1).trim();
        if (k === 'user-agent') { if (!cur || !lastUA) { cur = { user_agents: [], allow: [], disallow: [] }; groups.push(cur); } cur.user_agents.push(v); lastUA = true; continue; }
        lastUA = false;
        if (k === 'sitemap') { sitemaps.push(v); continue; }
        if (!cur) continue;
        if (k === 'allow') cur.allow.push(v); else if (k === 'disallow') { if (v) cur.disallow.push(v); } else if (k === 'crawl-delay') cur.crawl_delay = Number(v);
    }
    return { groups, sitemaps };
}
const ruleMatch = (rule: string, path: string) => {
    const re = new RegExp('^' + rule.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$'));
    return re.test(path);
};
export function robotsAllowed(groups: ReturnType<typeof parseRobots>['groups'], agent: string, path: string) {
    const a = agent.toLowerCase();
    const g = groups.filter((x) => x.user_agents.some((u) => u.toLowerCase() !== '*' && a.includes(u.toLowerCase())));
    const use = g.length ? g : groups.filter((x) => x.user_agents.includes('*'));
    let best = { len: -1, allow: true, rule: null as string | null };
    for (const grp of use) {
        for (const r of grp.allow) if (ruleMatch(r, path) && r.length > best.len) best = { len: r.length, allow: true, rule: 'Allow: ' + r };
        for (const r of grp.disallow) if (ruleMatch(r, path) && r.length > best.len) best = { len: r.length, allow: false, rule: 'Disallow: ' + r };
    }
    return { allowed: best.allow, matched_rule: best.rule };
}
async function fetchRobots(origin: string) {
    const url = origin + '/robots.txt';
    const { r } = await get(url);
    const txt = r.ok ? (await readText(r)).slice(0, 500000) : '';
    if (!r.ok) { try { await r.body?.cancel(); } catch { /* abaikan */ } }
    return { url, status: r.status, found: r.ok && !/<html/i.test(txt.slice(0, 500)), txt };
}
export async function robotsTxt(raw: string) {
    const u = new URL(normUrl(raw));
    const rb = await fetchRobots(u.origin);
    const parsed = parseRobots(rb.found ? rb.txt : '');
    const path = u.pathname + u.search;
    return {
        robots_url: rb.url, status: rb.status, found: rb.found,
        tested_path: path,
        googlebot: robotsAllowed(parsed.groups, 'Googlebot', path),
        all_bots: robotsAllowed(parsed.groups, '*', path),
        sitemaps: parsed.sitemaps, groups: parsed.groups,
        content: rb.found ? rb.txt.slice(0, 20000) : null,
    };
}

// ---------- Sitemap Finder ----------
export async function sitemapFinder(raw: string) {
    const u = new URL(normUrl(raw));
    const rb = await fetchRobots(u.origin);
    const fromRobots = rb.found ? parseRobots(rb.txt).sitemaps : [];
    const guesses = ['/sitemap.xml', '/sitemap_index.xml', '/sitemap-index.xml', '/wp-sitemap.xml', '/sitemap1.xml', '/post-sitemap.xml', '/page-sitemap.xml', '/sitemap.txt'].map((x) => u.origin + x);
    const all = [...new Set([...fromRobots, ...guesses])].slice(0, 15);
    const found: any[] = [];
    await Promise.all(all.map(async (s) => {
        try {
            const { r } = await get(s, { timeout: 12000 });
            const body = r.ok ? (await readText(r)).slice(0, 2000000) : '';
            if (!r.ok) { try { await r.body?.cancel(); } catch { /* abaikan */ } return; }
            const isXml = /<(urlset|sitemapindex)\b/i.test(body); const isTxt = s.endsWith('.txt') && /^https?:\/\//m.test(body);
            if (!isXml && !isTxt) return;
            found.push({
                url: s, source: fromRobots.includes(s) ? 'robots.txt' : 'tebakan umum', status: r.status,
                type: /<sitemapindex\b/i.test(body) ? 'sitemap index' : isTxt ? 'text' : 'urlset',
                entries: isTxt ? body.split(/\r?\n/).filter((x) => /^https?:\/\//.test(x)).length : (body.match(/<loc>/gi) || []).length,
            });
        } catch { /* abaikan */ }
    }));
    return { domain: u.origin, robots_txt: rb.found ? rb.url : null, total: found.length, sitemaps: found };
}

// ---------- Crawlability ----------
export async function crawlability(raw: string) {
    const url = normUrl(raw); const u = new URL(url);
    const [rb, pg] = await Promise.all([fetchRobots(u.origin).catch(() => null), page(url, GOOGLEBOT)]);
    const groups = rb?.found ? parseRobots(rb.txt).groups : [];
    const robots = robotsAllowed(groups, 'Googlebot', new URL(pg.final_url).pathname + new URL(pg.final_url).search);
    const metaRobots = (meta(pg.$, 'googlebot') || meta(pg.$, 'robots') || '').toLowerCase();
    const xRobots = (pg.headers['x-robots-tag'] || '').toLowerCase();
    const canonical = pg.$('link[rel="canonical" i]').attr('href') || null;
    const checks = [
        { check: 'Status HTTP 200', pass: pg.status === 200, detail: String(pg.status) },
        { check: 'Diizinkan robots.txt untuk Googlebot', pass: robots.allowed, detail: robots.matched_rule || 'tidak ada aturan yang cocok' },
        { check: 'Meta robots tidak noindex', pass: !metaRobots.includes('noindex'), detail: metaRobots || '(tidak ada)' },
        { check: 'Header X-Robots-Tag tidak noindex', pass: !xRobots.includes('noindex'), detail: xRobots || '(tidak ada)' },
        { check: 'Canonical mengarah ke halaman ini', pass: !canonical || new URL(canonical, pg.final_url).toString().replace(/\/$/, '') === pg.final_url.replace(/\/$/, ''), detail: canonical || '(tidak ada)' },
    ];
    return { url, final_url: pg.final_url, crawlable: checks.slice(0, 4).every((c) => c.pass), indexable: checks.every((c) => c.pass), load_ms: pg.ms, checks };
}

// ---------- Fetch as Google ----------
export async function fetchAsGoogle(raw: string) {
    const p = await page(raw, GOOGLEBOT);
    const $ = p.$;
    $('script,style,noscript').remove();
    const text = $('body').text().replace(/\s+/g, ' ').trim();
    return {
        url: p.url, final_url: p.final_url, user_agent: GOOGLEBOT, status: p.status, time_ms: p.ms,
        headers: p.headers, html_size_kb: Math.round(Buffer.byteLength(p.html) / 1024),
        title: p.$('title').first().text().trim() || null, meta_robots: meta(p.$, 'robots'),
        text_length: text.length, text_preview: text.slice(0, 1500), html_preview: p.html.slice(0, 3000),
    };
}

// ---------- Schema Markup Generator ----------
export async function schemaGenerate(input: string, mode: 'url' | 'text', locale = 'en', canonical?: string) {
    if (mode === 'text') {
        const lines = input.split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
        const schema: any = { '@context': 'https://schema.org', '@type': 'Article', headline: (lines[0] || input).slice(0, 110), description: input.slice(0, 300), inLanguage: locale };
        if (canonical) { schema.url = canonical; schema.mainEntityOfPage = canonical; }
        return { mode, schemas: [schema], jsonld: `<script type="application/ld+json">\n${JSON.stringify(schema, null, 2)}\n</script>` };
    }
    const p = await page(input);
    const $ = p.$; const u = new URL(p.final_url);
    const existing = $('script[type="application/ld+json"]').map((_, e) => { try { return JSON.parse($(e).contents().text()); } catch { return null; } }).get().filter(Boolean);
    const title = meta($, 'og:title') || $('title').first().text().trim();
    const desc = meta($, 'og:description') || meta($, 'description');
    const img = meta($, 'og:image');
    const site = meta($, 'og:site_name') || u.hostname.replace(/^www\./, '');
    const url = canonical || $('link[rel="canonical" i]').attr('href') || p.final_url;
    const isArticle = (meta($, 'og:type') || '').includes('article') || !!$('article').length && u.pathname.length > 1;
    const schemas: any[] = [
        { '@context': 'https://schema.org', '@type': 'Organization', name: site, url: u.origin, ...(img ? { logo: img } : {}) },
        { '@context': 'https://schema.org', '@type': 'WebSite', name: site, url: u.origin, inLanguage: $('html').attr('lang') || locale },
        {
            '@context': 'https://schema.org', '@type': isArticle ? 'Article' : 'WebPage', [isArticle ? 'headline' : 'name']: title, url,
            ...(desc ? { description: desc } : {}), ...(img ? { image: img } : {}), inLanguage: $('html').attr('lang') || locale,
            ...(isArticle ? { mainEntityOfPage: url, publisher: { '@type': 'Organization', name: site } } : {}),
        },
    ];
    const crumbs = u.pathname.split('/').filter(Boolean);
    if (crumbs.length) schemas.push({
        '@context': 'https://schema.org', '@type': 'BreadcrumbList',
        itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: u.origin + '/' },
            ...crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 2, name: decodeURIComponent(c).replace(/[-_]/g, ' '), item: u.origin + '/' + crumbs.slice(0, i + 1).join('/') }))],
    });
    return { mode, url: p.final_url, existing_schema: existing, schemas, jsonld: schemas.map((s) => `<script type="application/ld+json">\n${JSON.stringify(s, null, 2)}\n</script>`).join('\n') };
}
