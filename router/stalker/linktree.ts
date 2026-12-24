/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Linktree Stalker
 * Creator: AyakaSync (t.me/AyakaSync)
 * RestApis: ayakasync-am.my.id
 * Base: https://linktr.ee/
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Saluran Info Endpoint: https://whatsapp.com/channel/0029VbENXAJIt5s512xENd0Z
 * Note: profil publik Linktree (username / @username / URL linktr.ee) diambil dari __NEXT_DATA__ halaman.
 *       Jika linktr.ee memblokir IP server, otomatis memakai fallback r.jina.ai (markdown).
 *       Link pendek (pin.it, bit.ly, tinyurl) ikut di-resolve ke URL aslinya (resolved_url).
 *       Foto profil & thumbnail dilewatkan server Ayaka sendiri: <baseUrl>/download/proxy?t=...&apikey=<api key kamu>.
 *       Diadaptasi dari gist hazeloffc/f896c3613fee01c7ac4e43d3d272dd5d.
 */
import { Request, Response } from '../_types';
import { CREATOR, CHANNEL, q, proxy } from '../_ayaka';

type Handler = (req: Request, res: Response) => any;

const SOURCE = 'https://linktr.ee/';
const BASE = 'https://linktr.ee';
const FALLBACK = 'https://r.jina.ai';
const UA = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36';

const err = (status: number, message: string) => Object.assign(new Error(message), { status });
const fail = (res: Response, code: number, message: string) =>
    res.status(code).json({ status: false, creator: CREATOR, channel: CHANNEL, source: SOURCE, message });
const send = (res: Response, result: any) =>
    res.status(200).json({ status: true, creator: CREATOR, channel: CHANNEL, message: 'Sukses', source: SOURCE, result });
const wrap = (fn: Handler): Handler => async (req, res) => {
    try { return await fn(req, res); }
    catch (e: any) { return fail(res, Number(e?.status) || (e?.name === 'TimeoutError' ? 504 : 502), e?.message || 'Gagal mengambil profil Linktree'); }
};

async function get(url: string, accept = 'text/html,application/xhtml+xml', redirect: RequestRedirect = 'follow', timeout = 20000) {
    const r = await fetch(url, { redirect, headers: { 'User-Agent': UA, Accept: accept }, signal: AbortSignal.timeout(timeout) });
    return { status: r.status, location: r.headers.get('location'), body: redirect === 'manual' ? '' : await r.text() };
}

const iso = (ms: any) => (ms ? new Date(ms).toISOString() : null);

function parseUsername(input: string) {
    return String(input || '')
        .replace(/^https?:\/\/(www\.)?(linktr\.ee|linktree\.com)\//i, '')
        .replace(/^@/, '')
        .split(/[/?#]/)[0]
        .trim();
}

function parseNextData(body: string) {
    const m = body.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
    if (!m) return null;
    try { return JSON.parse(m[1])?.props?.pageProps || null; } catch { return null; }
}

// Resolve link pendek (pin.it, bit.ly, tinyurl.com) ke URL tujuan
async function resolveShort(url: string) {
    if (!/^https?:\/\/(pin\.it|bit\.ly|tinyurl\.com)\//i.test(url || '')) return null;
    let cur = url;
    try {
        for (let i = 0; i < 5; i++) {
            const r = await get(cur, '*/*', 'manual', 8000);
            if (r.status >= 300 && r.status < 400 && r.location) { cur = new URL(r.location, cur).href; continue; }
            return cur;
        }
        return cur;
    } catch { return null; }
}

async function withResolved(links: any[]) {
    await Promise.all(links.map(async (l) => { const r = await resolveShort(l.url); if (r) l.resolved_url = r; }));
    return links;
}

function cleanLink(req: Request, l: any) {
    return {
        position: l.position,
        id: l.id,
        pageLinkId: l.pageLinkId ?? null,
        title: l.title,
        type: l.type,
        url: l.url,
        thumbnail: l.thumbnail ? proxy(req, l.thumbnail, SOURCE) : null,
        thumbnailOriginal: l.thumbnail || null,
        layoutOption: l.layoutOption || null,
        locked: l.locked ?? null,
        metaData: l.metaData || {},
        context: l.context || {}
    };
}

function fromNextData(req: Request, pp: any, username: string) {
    const a = pp.account || {};
    const user = a.username || username;
    const pic = a.profilePictureUrl || pp.customAvatar || null;
    return {
        url: `${BASE}/${user}`,
        username: user,
        pageTitle: a.pageTitle || pp.pageTitle || null,
        metaTitle: pp.metaTitle || a.dynamicMetaTitle || null,
        description: a.description || pp.description || null,
        isProfileVerified: pp.isProfileVerified ?? null,
        isActive: a.isActive ?? null,
        hasPagePassword: pp.hasPagePassword ?? null,
        hasSensitiveContent: pp.hasSensitiveContent ?? null,
        tier: a.tier || null,
        country: a.country || null,
        timezone: a.timezone || null,
        createdAt: iso(a.createdAt),
        updatedAt: iso(a.updatedAt),
        accountId: a.id || null,
        accountUuid: a.uuid || null,
        linkPlatforms: a.linkPlatforms || [],
        tabPages: a.tabPages || [],
        accountLinkCount: pp.accountLinkCount ?? null,
        profilePicture: pic ? proxy(req, pic, SOURCE) : null,
        profilePictureOriginal: pic,
        ogImage: `${BASE}/og/image/${user}.jpg`,
        userGeneratedBio: a.userGeneratedBio || null,
        theme: a.theme || pp.theme || null,
        socialLinks: (pp.socialLinks || []).map((s: any) => ({ type: s.type, url: s.url, position: s.position ?? null })),
        links: (pp.links || []).slice().sort((x: any, y: any) => x.position - y.position).map((l: any) => cleanLink(req, l)),
        via: 'linktr.ee'
    };
}

function fromMarkdown(req: Request, body: string, username: string, meta: any = {}) {
    const h2 = [...body.matchAll(/^##\s+(.+)$/gm)].map((x) => x[1].trim());
    const pageTitle = body.match(/^#\s+(.+)$/m)?.[1]?.trim() || h2[0] || meta.title || null;
    const description = meta.description || h2[1] || null;
    const pic = body.match(/!\[Image 1:[^\]]*\]\((https?:\/\/[^)\s]+)\)/)?.[1] || null;
    const main = body.split('[Get your free Linktree]')[0] || body;
    const links: any[] = [];
    const re = /\[!\[Image \d+(?::[^\]]*)?\]\((https?:\/\/[^)\s]+)\)\s+([\s\S]*?)\]\((https?:\/\/[^)\s]+)\)/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(main)) !== null) {
        if (/^https?:\/\/linktr\.ee\//i.test(m[3])) continue;
        links.push({ position: links.length, title: m[2].trim(), url: m[3], thumbnail: proxy(req, m[1], SOURCE), thumbnailOriginal: m[1] });
    }
    return {
        url: `${BASE}/${username}`,
        username,
        pageTitle,
        description,
        accountLinkCount: links.length,
        profilePicture: pic ? proxy(req, pic, SOURCE) : null,
        profilePictureOriginal: pic,
        ogImage: `${BASE}/og/image/${username}.jpg`,
        links,
        via: 'r.jina.ai'
    };
}

const linktree: Handler = wrap(async (req, res) => {
    const raw = q(req, 'username', 'user', 'url', 'q');
    if (!raw) return fail(res, 400, 'Parameter "username" wajib diisi (username, @username, atau URL linktr.ee)');
    const username = parseUsername(raw);
    if (!username || !/^[\w.\-]{1,64}$/.test(username)) return fail(res, 400, 'Username Linktree tidak valid');

    const direct = await get(`${BASE}/${encodeURIComponent(username)}`).catch(() => ({ status: 0, body: '', location: null }));
    if (direct.status === 404) throw err(404, `Akun Linktree "${username}" tidak ditemukan`);

    if (direct.status === 200 && direct.body.includes('__NEXT_DATA__')) {
        const pp = parseNextData(direct.body);
        if (pp?.account) {
            const result = fromNextData(req, pp, username);
            result.links = await withResolved(result.links);
            return send(res, result);
        }
        if (pp && !pp.account) throw err(404, `Akun Linktree "${username}" tidak ditemukan`);
    }

    // Fallback: r.jina.ai (kalau linktr.ee memblokir IP server)
    const fb = await get(`${FALLBACK}/${BASE}/${encodeURIComponent(username)}`, 'application/json', 'follow', 30000);
    let data: any = null;
    try { data = JSON.parse(fb.body)?.data || null; } catch {}
    const body: string = data?.content || fb.body || '';
    if (fb.status !== 200 || !body.includes('# ')) throw err(502, `Gagal mengambil Linktree (linktr.ee ${direct.status || 'error'}, fallback ${fb.status})`);
    if (/Page Not Found/i.test(body.match(/^#\s+(.+)$/m)?.[1] || data?.title || '')) throw err(404, `Akun Linktree "${username}" tidak ditemukan`);
    const result = fromMarkdown(req, body, username, data || {});
    result.links = await withResolved(result.links);
    return send(res, result);
});

export const linktreeRoutes: Record<string, Handler> = {
    linktree
};
