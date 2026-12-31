/*
 * Ayaka Motion Rest Api | ayakasync.biz.id
 * ©Ayaka
 * UC Browser Downloader (Android APK, Windows EXE, macOS DMG)
 * Creator: AyakaSync (t.me/AyakaSync)
 * RestApis: ayakasync.biz.id
 * Base: https://www.ucweb.com
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Note: link resmi diambil dari script download_bootstrap ucweb.com, lalu di-resolve (HEAD) untuk versi & ukuran.
 *       Link CDN UC punya auth_key yang kedaluwarsa, jadi link download memakai link sumber pdds.ucweb.com
 *       lewat server Ayaka sendiri: <baseUrl>/download/proxy?t=...&apikey=<api key kamu> (selalu dapat file terbaru).
 */
import { Request, Response } from '../_types';
import { proxyUrl } from '../scrapr/_handler';

type Handler = (req: Request, res: Response) => any;

const CREATOR = 'AyakaSync';
const CHANNEL = 'https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o';
const BASE = 'https://ayakasync.biz.id/api/v1';
const SITE = 'https://www.ucweb.com';
const ANDROID_FALLBACK = 'https://pdds.ucweb.com/download/newest?product=UCBrowser&pfid=145&lang=en-us&bid=354&from=preinstall';
const HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
    Accept: 'text/html,application/xhtml+xml,*/*;q=0.8',
    'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8'
};

const err = (status: number, message: string) => Object.assign(new Error(message), { status });
const fail = (res: Response, code: number, message: string) =>
    res.status(code).json({ status: false, creator: CREATOR, channel: CHANNEL, message });
const send = (res: Response, result: any) =>
    res.status(200).json({ status: true, creator: CREATOR, channel: CHANNEL, message: 'Sukses', result });
const wrap = (fn: Handler): Handler => async (req, res) => {
    try { return await fn(req, res); }
    catch (e: any) { return fail(res, Number(e?.status) || (e?.name === 'TimeoutError' ? 504 : 502), e?.message || 'Gagal mengambil data UC Browser'); }
};

async function fetchText(url: string) {
    const r = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw err(502, `HTTP ${r.status} dari ucweb.com`);
    return r.text();
}

const parseVersion = (u: string) => {
    const m = String(u || '').match(/_V([\d.]+)_/i) || String(u || '').match(/version[=/]([\d.]+)/i);
    return m ? m[1] : null;
};
const parseBuild = (u: string) => String(u || '').match(/Build(\d+)/i)?.[1] || null;
const formatSize = (bytes: number | null) => {
    const n = Number(bytes);
    if (!Number.isFinite(n) || n <= 0) return null;
    const units = ['B', 'KB', 'MB', 'GB'];
    let v = n, i = 0;
    while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
    return `${v.toFixed(i === 0 ? 0 : 2)} ${units[i]}`;
};

let cache: { t: number; v: { android: string; windows: string | null; macos: string[]; blocked?: boolean } } | null = null;
async function siteLinks() {
    if (cache && Date.now() - cache.t < 30 * 60e3) return cache.v;
    let html = '';
    try { html = await fetchText(`${SITE}/download/android`); }
    catch (e) {
        // ucweb.com memblokir sebagian IP server (HTTP 403) -> pakai link Android resmi pdds (tetap jalan)
        const v = { android: ANDROID_FALLBACK, windows: null, macos: [] as string[], blocked: true };
        cache = { t: Date.now() - 25 * 60e3, v };
        return v;
    }
    const boot = html.match(/src="([^"]*download_bootstrap[^"]*\.js)"/);
    if (!boot) throw err(502, 'Script download_bootstrap tidak ditemukan di ucweb.com');
    const js = await fetchText(new URL(boot[1], SITE).toString());
    const pc = js.match(/"(https:\/\/pdds\.ucweb\.com\/pkgdown\/UCWinIntl\/[^"]+\.exe)"/);
    const mac = [...new Set([...js.matchAll(/"(https:\/\/pdds\.ucweb\.com\/pkgdown\/UCMacIntl\/[^"]+\.dmg)"/g)].map((m) => m[1]))];
    const an = js.match(/redirect=(https%3A%2F%2Fpdds\.ucweb\.com%2Fdownload%2Fnewest[^"]*)"/);
    const v = { android: an ? decodeURIComponent(an[1]) : ANDROID_FALLBACK, windows: pc ? pc[1] : null, macos: mac };
    cache = { t: Date.now(), v };
    return v;
}

async function resolve(url: string) {
    const r = await fetch(url, { method: 'HEAD', headers: HEADERS, redirect: 'follow', signal: AbortSignal.timeout(20000) });
    const size = Number(r.headers.get('content-length')) || null;
    const finalUrl = r.url || url;
    let fileName: string | null = null;
    try { fileName = decodeURIComponent(new URL(finalUrl).pathname.split('/').pop() || '') || null; } catch { /* abaikan */ }
    return { ok: r.ok, status: r.status, finalUrl, fileName, version: parseVersion(finalUrl) || parseVersion(url), build: parseBuild(finalUrl) || parseBuild(url), size, contentType: r.headers.get('content-type') };
}

function pack(req: Request, platform: string, source: string, info: Awaited<ReturnType<typeof resolve>>, ext: string) {
    const name = info.fileName || `UCBrowser_${platform}.${ext}`;
    return {
        platform,
        version: info.version,
        build: info.build,
        size: info.size,
        size_text: formatSize(info.size),
        file_name: name,
        content_type: info.contentType,
        download: proxyUrl({ ...req, baseUrl: req.baseUrl || BASE }, source, `${SITE}/`, name.replace(/[()]/g, '')),
        source_url: source
    };
}

async function android(req: Request) {
    const { android: src } = await siteLinks();
    const info = await resolve(src);
    if (!info.ok) throw err(502, `Link Android UC Browser gagal (HTTP ${info.status})`);
    return { ...pack(req, 'android', src, info, 'apk'), package: 'com.UCMobile.intl', play_store: 'https://play.google.com/store/apps/details?id=com.UCMobile.intl' };
}
async function windows(req: Request) {
    const { windows: src, blocked } = await siteLinks();
    if (!src) throw err(blocked ? 503 : 404, blocked ? 'ucweb.com sedang menolak server Ayaka (HTTP 403), link Windows belum bisa diambil. Link Android tetap tersedia.' : 'Link UC Browser Windows tidak ditemukan di ucweb.com');
    const info = await resolve(src);
    if (!info.ok) throw err(502, `Link Windows UC Browser gagal (HTTP ${info.status})`);
    return pack(req, 'windows', src, info, 'exe');
}
async function macos(req: Request) {
    const { macos: list, blocked } = await siteLinks();
    if (!list.length) throw err(blocked ? 503 : 404, blocked ? 'ucweb.com sedang menolak server Ayaka (HTTP 403), link macOS belum bisa diambil. Link Android tetap tersedia.' : 'Link UC Browser macOS tidak ditemukan di ucweb.com');
    const out = await Promise.all(list.map(async (src) => {
        const info = await resolve(src);
        return info.ok ? pack(req, 'macos', src, info, 'dmg') : null;
    }));
    const ok = out.filter(Boolean);
    if (!ok.length) throw err(502, 'Semua link macOS UC Browser gagal di-resolve');
    return ok;
}

const PLATFORMS: Record<string, (req: Request) => Promise<any>> = { android, windows, pc: windows, win: windows, macos, mac: macos };

// GET /download/ucbrowser?platform=android|windows|macos  (kosong = semua platform)
async function handler(req: Request, res: Response) {
    const p = String(req.query.platform || req.body?.platform || '').trim().toLowerCase();
    if (p) {
        const fn = PLATFORMS[p];
        if (!fn) return fail(res, 400, "Parameter 'platform' harus android, windows, atau macos (kosongkan untuk semua).");
        return send(res, { name: 'UC Browser', ...(p === 'macos' || p === 'mac' ? { platform: 'macos', builds: await fn(req) } : await fn(req)) });
    }
    const [a, w, m] = await Promise.allSettled([android(req), windows(req), macos(req)]);
    if (a.status === 'rejected' && w.status === 'rejected' && m.status === 'rejected') throw (a as PromiseRejectedResult).reason;
    return send(res, {
        name: 'UC Browser',
        developer: 'UCWeb Singapore Pte. Ltd.',
        website: SITE,
        android: a.status === 'fulfilled' ? a.value : null,
        windows: w.status === 'fulfilled' ? w.value : null,
        macos: m.status === 'fulfilled' ? m.value : null
    });
}

const only = (p: string): Handler => (req, res) => handler({ ...req, query: { ...(req.query || {}), platform: p } }, res);

export const ucbrowserRoutes: Record<string, Handler> = {
    'ucbrowser': wrap(handler),
    'ucbrowser/android': wrap(only('android')),
    'ucbrowser/windows': wrap(only('windows')),
    'ucbrowser/macos': wrap(only('macos'))
};
export default wrap(handler);
