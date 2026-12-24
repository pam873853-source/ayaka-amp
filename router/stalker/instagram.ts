/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Instagram User Stalker
 * Creator: AyakaSync (t.me/AyakaSync)
 * RestApis: ayakasync-am.my.id
 * Base: https://www.instagram.com/
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Saluran Info Endpoint: https://whatsapp.com/channel/0029VbENXAJIt5s512xENd0Z
 * Note: mengambil profil publik Instagram tanpa login (username / URL profil).
 *       Data lengkap diambil dari JSON xig_user_by_username jika tersedia, kalau tidak dari meta tag halaman.
 *       Instagram sering mengarahkan IP server ke halaman login, jadi request dicoba ulang dengan beberapa variasi.
 *       Foto profil dilewatkan server Ayaka sendiri: <baseUrl>/download/proxy?t=...&apikey=<api key kamu>.
 */
import { Request, Response } from '../_types';
import { CREATOR, CHANNEL, q, proxy } from '../_ayaka';

type Handler = (req: Request, res: Response) => any;

const SOURCE = 'https://www.instagram.com/';
const RESERVED = new Set(['p', 'reel', 'reels', 'stories', 'explore', 'accounts', 'direct', 'tv', 'tags', 'locations', 'about', 'legal', 'developer']);

const err = (status: number, message: string) => Object.assign(new Error(message), { status });
const fail = (res: Response, code: number, message: string) =>
    res.status(code).json({ status: false, creator: CREATOR, channel: CHANNEL, source: SOURCE, message });
const send = (res: Response, result: any) =>
    res.status(200).json({ status: true, creator: CREATOR, channel: CHANNEL, message: 'Sukses', source: SOURCE, result });
const wrap = (fn: Handler): Handler => async (req, res) => {
    try { return await fn(req, res); }
    catch (e: any) { return fail(res, Number(e?.status) || (e?.name === 'TimeoutError' ? 504 : 502), e?.message || 'Gagal mengambil profil Instagram'); }
};

function decodeHtml(t: string) {
    if (!t) return '';
    const cp = (n: number, raw: string) => { try { return String.fromCodePoint(n); } catch { return raw; } };
    return String(t)
        .replace(/&#(\d+);/g, (m, d) => cp(Number(d), m))
        .replace(/&#x([0-9a-f]+);/gi, (m, h) => cp(parseInt(h, 16), m))
        .replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
        .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
}
const decodeJsonString = (raw: string | null) => {
    if (raw === null || raw === undefined) return null;
    try { return JSON.parse(`"${raw}"`); } catch { return raw; }
};
function meta(html: string, key: string) {
    const k = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pats = [
        new RegExp(`<meta\\b[^>]*(?:property|name)=["']${k}["'][^>]*content=["']([^"']*)["'][^>]*>`, 'i'),
        new RegExp(`<meta\\b[^>]*content=["']([^"']*)["'][^>]*(?:property|name)=["']${k}["'][^>]*>`, 'i')
    ];
    for (const p of pats) { const m = html.match(p); if (m && m[1]) return decodeHtml(m[1]); }
    return '';
}
function balanced(text: string, start: number, open: string, close: string) {
    if (start < 0 || text[start] !== open) return null;
    let depth = 0, inStr = false, esc = false;
    for (let i = start; i < text.length; i++) {
        const ch = text[i];
        if (esc) { esc = false; continue; }
        if (ch === '\\' && inStr) { esc = true; continue; }
        if (ch === '"') { inStr = !inStr; continue; }
        if (inStr) continue;
        if (ch === open) depth++;
        else if (ch === close && --depth === 0) return text.slice(start, i + 1);
    }
    return null;
}
function jsonKey(text: string, key: string, open: string, close: string) {
    const marker = `"${key}":`;
    const idx = text.indexOf(marker);
    if (idx === -1) return null;
    const after = idx + marker.length;
    const start = text.indexOf(open, after);
    if (start === -1 || !/^\s*$/.test(text.slice(after, start))) return null;
    const raw = balanced(text, start, open, close);
    if (!raw) return null;
    try { return JSON.parse(raw); } catch { return null; }
}
const pick = (t: string, re: RegExp) => { const m = t.match(re); return m ? m[1] : null; };

function parseUsername(input: string) {
    const raw = String(input || '').trim();
    if (!raw) throw err(400, "Parameter 'username' wajib diisi (username atau URL profil Instagram)");
    let c = raw;
    if (/^https?:\/\//i.test(raw) || /^(www\.)?instagram\.com\//i.test(raw)) {
        let u: URL;
        try { u = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw); } catch { throw err(400, 'URL profil Instagram tidak valid'); }
        if (!/(^|\.)instagram\.com$/i.test(u.hostname)) throw err(400, 'URL harus berasal dari instagram.com');
        const parts = u.pathname.split('/').filter(Boolean);
        if (!parts.length || RESERVED.has(parts[0].toLowerCase())) throw err(400, 'URL harus berupa halaman profil Instagram');
        c = parts[0];
    } else c = raw.replace(/^@+/, '').trim();
    if (!/^[A-Za-z0-9._]{1,30}$/.test(c)) throw err(400, 'Format username Instagram tidak valid');
    return c;
}

function userScope(html: string, username: string) {
    const marker = '"xig_user_by_username":';
    const i = html.indexOf(marker);
    if (i !== -1) {
        const after = i + marker.length;
        const s = html.indexOf('{', after);
        if (s !== -1 && /^\s*$/.test(html.slice(after, s))) {
            const raw = balanced(html, s, '{', '}');
            if (raw) { try { return { xig: JSON.parse(raw), scope: raw }; } catch { return { xig: null, scope: raw }; } }
        }
    }
    const e = username.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const m = html.match(new RegExp(`"username":"${e}","(?:full_name|biography|pk|id|is_)`, 'i'));
    if (m && typeof m.index === 'number') return { xig: null, scope: html.slice(Math.max(0, m.index - 2500), m.index + 4500) };
    return { xig: null, scope: '' };
}

function bioLinks(raw: any) {
    if (!Array.isArray(raw)) return [];
    const out: { title: string | null; url: string }[] = [];
    for (const l of raw) {
        if (!l || typeof l !== 'object') continue;
        let url = l.url || null;
        if (!url && l.lynx_url) { try { url = new URL(l.lynx_url).searchParams.get('u'); } catch { url = null; } }
        if (url) out.push({ title: l.title || null, url });
    }
    return out;
}

// Variasi request: Instagram sering mengarahkan IP server ke halaman login secara acak,
// jadi dicoba beberapa request paralel per putaran (hanya query yang diterima Instagram tanpa redirect).
const UAS = ['Twitterbot/1.0', 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'];
const QS = ['?hl=en', '?hl=id', '?hl=en-gb', ''];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Try = { ok: true; html: string } | { ok: false; notFound?: boolean; msg: string };
async function tryOnce(url: string, ua: string, timeout: number): Promise<Try> {
    let r: globalThis.Response;
    try {
        r = await fetch(url, {
            headers: { 'User-Agent': ua, Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', 'Accept-Language': 'en-US,en;q=0.9' },
            redirect: 'manual', signal: AbortSignal.timeout(timeout)
        });
    } catch (e: any) { return { ok: false, msg: e?.name === 'TimeoutError' ? 'Instagram tidak merespons' : 'Instagram tidak terjangkau' }; }
    if (r.status === 404) return { ok: false, notFound: true, msg: 'Profil Instagram tidak ditemukan' };
    if (r.status >= 300 && r.status < 400) {
        const loc = r.headers.get('location') || '';
        return { ok: false, msg: /accounts\/login|challenge/i.test(loc) ? 'Instagram sedang membatasi akses (diarahkan ke login), coba lagi nanti' : 'Instagram redirect' };
    }
    if (!r.ok) return { ok: false, msg: `Instagram HTTP ${r.status}` };
    const html = await r.text();
    if (meta(html, 'og:description') || html.includes('"xig_user_by_username"')) return { ok: true, html };
    if (/Page Not Found|isn.t available|Halaman tidak tersedia|Sorry, this page/i.test(html.slice(0, 30000)) || !/profilePage_\d+/.test(html))
        return { ok: false, notFound: true, msg: 'Profil Instagram tidak ditemukan' };
    return { ok: false, msg: 'Halaman profil Instagram kosong, coba lagi nanti' };
}

async function fetchProfile(username: string) {
    const base = `https://www.instagram.com/${encodeURIComponent(username)}/`;
    const deadline = Date.now() + 22000;
    let last = 'Instagram sedang membatasi akses (diarahkan ke login), coba lagi nanti';
    let notFound = 0, round = 0;
    while (Date.now() < deadline - 1500) {
        const batch = [0, 1, 2].map((k) => {
            const i = round * 3 + k;
            return tryOnce(base + QS[i % QS.length], UAS[Math.floor(i / QS.length) % UAS.length], Math.min(8000, deadline - Date.now()));
        });
        const results = await Promise.all(batch);
        const hit = results.find((x) => x.ok) as { ok: true; html: string } | undefined;
        if (hit) return { html: hit.html, url: base };
        for (const x of results) if (!x.ok) { last = x.msg; if (x.notFound) notFound++; }
        if (notFound >= 2) throw err(404, 'Profil Instagram tidak ditemukan');
        round++;
        await sleep(300);
    }
    throw err(503, last);
}

const COUNT = /([\d.,]+\s*[KMB]?)\s+(?:Followers?|Pengikut),\s+([\d.,]+\s*[KMB]?)\s+(?:Following|Mengikuti),\s+([\d.,]+\s*[KMB]?)\s+(?:Posts?|Postingan)/i;
function toNumber(s: string | null) {
    if (!s) return null;
    const m = String(s).replace(/\s/g, '').match(/^([\d.,]+)([KMB]?)$/i);
    if (!m) return null;
    const mul = { '': 1, K: 1e3, M: 1e6, B: 1e9 }[m[2].toUpperCase() as '' | 'K' | 'M' | 'B'];
    const n = mul === 1 ? Number(m[1].replace(/[.,]/g, '')) : Number(m[1].replace(/,/g, ''));
    return Number.isFinite(n) ? Math.round(n * mul) : null;
}

async function stalk(input: string) {
    const clean = parseUsername(input);
    const { html, url } = await fetchProfile(clean);
    const desc = meta(html, 'og:description');
    const fullDesc = meta(html, 'description');
    const title = meta(html, 'og:title');
    const image = meta(html, 'og:image') || null;
    const stats = desc.match(COUNT) || fullDesc.match(COUNT);
    const { xig, scope } = userScope(html, clean);

    const num = (k: string) => (xig && typeof xig[k] === 'number' ? xig[k] : (scope ? pick(scope, new RegExp(`"${k}":(\\d+)`)) : null));
    const followerRaw = num('follower_count'), followingRaw = num('following_count'), postsRaw = num('media_count');
    if (!stats && !xig && followerRaw === null) throw err(404, 'Profil tidak ditemukan atau tidak publik');

    const fullName = xig && typeof xig.full_name === 'string' ? xig.full_name : (scope ? decodeJsonString(pick(scope, /"full_name":"((?:[^"\\]|\\.)*)"/)) : null);
    const fallbackName = title ? title.replace(/\s*\(@[^)]+\).*$/, '').replace(/\s*[•\u2022|·-]\s*(Instagram|Profil).*$/i, '').trim() : '';
    const descName = (fullDesc.match(/-\s*(.+?)\s*\(@[^)]+\)\s*(?:on|di) Instagram/i) || desc.match(/(?:from|dari)\s+(.+?)\s*\(@[^)]+\)/i) || [])[1] || '';

    let bio: string | null = null;
    if (xig && typeof xig.biography === 'string') bio = xig.biography;
    else if (scope) { const b = pick(scope, /"biography":"((?:[^"\\]|\\.)*)"/); bio = b !== null ? decodeJsonString(b) : null; }
    if (bio === null) { const m = fullDesc.match(/(?:on|di) Instagram:\s*"([\s\S]*)"\s*$/i); if (m) bio = m[1].trim(); }

    const rawLinks = xig && Array.isArray(xig.bio_links) ? xig.bio_links : (scope ? jsonKey(scope, 'bio_links', '[', ']') || [] : []);
    const id = xig && (xig.pk || xig.id) ? String(xig.pk || xig.id)
        : (scope && pick(scope, /"pk":"(\d+)"/)) || pick(html, /"profile_id":"(\d+)"/) || pick(html, /profilePage_(\d+)/);

    const hasJson = !!(xig || scope);
    const verified = xig && typeof xig.is_verified === 'boolean' ? xig.is_verified : (scope ? /"is_verified":true/.test(scope) : null);
    const isPrivate = xig && typeof xig.is_private === 'boolean' ? xig.is_private : (scope ? /"is_private":true/.test(scope) : null);
    const pic = (xig && xig.hd_profile_pic_url_info && xig.hd_profile_pic_url_info.url) || (xig && xig.profile_pic_url_hd) || (xig && xig.profile_pic_url) || image || null;

    const followersText = stats ? stats[1].trim() : null, followingText = stats ? stats[2].trim() : null, postsText = stats ? stats[3].trim() : null;
    return {
        data: {
            id: id || null,
            username: (xig && xig.username) || clean,
            name: fullName || fallbackName || descName.trim() || null,
            bio,
            verified,
            isPrivate,
            followers: followerRaw !== null ? Number(followerRaw) : toNumber(followersText),
            following: followingRaw !== null ? Number(followingRaw) : toNumber(followingText),
            posts: postsRaw !== null ? Number(postsRaw) : toNumber(postsText),
            followersText, followingText, postsText,
            links: bioLinks(rawLinks),
            url,
            dataSource: hasJson ? 'json' : 'meta'
        },
        pic
    };
}

const handler: Handler = wrap(async (req, res) => {
    const input = q(req, 'username', 'user', 'url', 'q', 'text');
    const { data, pic } = await stalk(input);
    return send(res, { ...data, profilePicture: pic ? proxy(req, pic, SOURCE) : null, profilePictureOriginal: pic });
});

export const instagramStalkRoutes: Record<string, Handler> = { 'instagram': handler, 'ig': handler };
