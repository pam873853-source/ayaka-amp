/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * CapCut — download template tanpa watermark, preview, paket template, pencarian, detail, kategori & stalk kreator
 * Creator: AyakaSync (t.me/AyakaSync)
 * RestApis: ayakasync-am.my.id
 * Base: https://www.capcut.com/ — dipindah dari gist.github.com/ayashiiiyo/0285b2efa3e3a74fa5ffc2c2b9e47723 (capcut.mjs)
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Note: tanpa login. Download tanpa watermark & paket template hanya untuk template gratis (bukan Pro).
 *       Semua link media (video, cover, avatar, zip) dilewatkan server Ayaka sendiri:
 *       <baseUrl>/download/proxy?t=...&apikey=<api key kamu>.
 */
import { Request, Response } from '../_types';
import { CREATOR, CHANNEL, q, proxy } from '../_ayaka';
import * as cc from './_capcut_lib';

type Handler = (req: Request, res: Response) => any;

const SOURCE = 'https://www.capcut.com/';
const CODE: Record<string, number> = {
    CAPCUT_INVALID_INPUT: 400, CAPCUT_NOT_FOUND: 404, CAPCUT_NOT_LIVE: 403,
    CAPCUT_RATE_LIMITED: 429, CAPCUT_NETWORK_ERROR: 502, CAPCUT_API_ERROR: 502, CAPCUT_PARSE_ERROR: 502,
};
// Pesan error modul (bahasa Inggris) -> pesan singkat bahasa Indonesia
const MSG: Record<string, string> = {
    CAPCUT_NOT_LIVE: 'Template ini Pro / premium, jadi download tanpa watermark & paket template tidak tersedia. Gunakan /download/capcut-preview (dengan watermark).',
    CAPCUT_RATE_LIMITED: 'CapCut membatasi permintaan (HTTP 429), coba lagi beberapa saat lagi.',
};

const fail = (res: Response, code: number, message: string) =>
    res.status(code).json({ status: false, creator: CREATOR, channel: CHANNEL, source: SOURCE, message });
const send = (res: Response, result: any) =>
    res.status(200).json({ status: true, creator: CREATOR, channel: CHANNEL, message: 'Sukses', source: SOURCE, result });
const bad = (message: string) => Object.assign(new Error(message), { code: 'CAPCUT_INVALID_INPUT' });

// Link media -> proxy server Ayaka. Link halaman capcut.com (url, profileUrl, deepLink, ...) dibiarkan.
const MEDIA_KEY = /(cover|preview|origin|package|avatar|download|play)Url$/i;
function proxied(req: Request, v: any, key = ''): any {
    if (Array.isArray(v)) return v.map((x) => proxied(req, x, key));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, proxied(req, x, k)]));
    if (typeof v === 'string' && MEDIA_KEY.test(key) && /^https?:\/\//i.test(v)) return proxy(req, v, SOURCE);
    return v;
}
// Buang catatan teknis panjang dari modul asli (note / expiryNote / dll.)
function clean(v: any): any {
    if (Array.isArray(v)) return v.map(clean);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).filter(([k]) => !/^(note|expiryNote|watermarkNote|previewWatermark|label)$/.test(k)).map(([k, x]) => [k, clean(x)]));
    return v;
}
const wrap = (fn: (req: Request) => Promise<any>): Handler => async (req, res) => {
    try { return send(res, proxied(req, clean(await fn(req)))); }
    catch (e: any) {
        const code = CODE[e?.code] || (e?.name === 'TimeoutError' ? 504 : 500);
        return fail(res, code, MSG[e?.code] || e?.message || 'Gagal mengambil data CapCut');
    }
};
const need = (req: Request, label: string, ...names: string[]) => {
    const v = q(req, ...names);
    if (!v) throw bad(`Parameter '${names[0]}' wajib diisi (${label})`);
    return v;
};
const tplInput = (req: Request) => need(req, 'link template CapCut / ID template / link share capcut.com/t/...', 'url', 'id', 'link');
const creatorInput = (req: Request) => need(req, 'UID angka atau public_id / link profil kreator CapCut', 'id', 'uid', 'url');

// ---------- download ----------
const nowm = wrap((req) => cc.downloadTemplateNoWatermark(tplInput(req)));
const preview = wrap((req) => cc.previewDownload(tplInput(req)));
const pack = wrap((req) => cc.templatePackage(tplInput(req), { includeDraft: /^(1|true|ya)$/i.test(q(req, 'draft')) }));

// ---------- search ----------
const search = wrap((req) => cc.searchTemplates(need(req, 'kata kunci', 'q', 'query', 'keyword'), {
    cursor: q(req, 'cursor') || '0', pageId: q(req, 'pageId', 'page_id') || undefined,
    regionCode: q(req, 'region') || undefined, language: q(req, 'lang') || undefined,
}));
const similar = wrap((req) => cc.similarTemplates(need(req, 'kata kunci', 'q', 'query', 'keyword'), {
    templateId: q(req, 'templateId', 'template_id') || undefined, size: Number(q(req, 'size')) || 10,
    regionCode: q(req, 'region') || undefined, language: q(req, 'lang') || undefined,
}));
const detail = wrap((req) => cc.templateDetail(tplInput(req)));
const related = wrap((req) => cc.relatedTemplates(need(req, 'ID template CapCut', 'id', 'templateId')));
const category = wrap(async (req) => {
    const tag = q(req, 'tag', 'category');
    if (!tag) return cc.categories();
    return cc.categoryTemplates(tag, { page: Number(q(req, 'page')) || 1 });
});
const home = wrap(() => cc.home());

// ---------- stalker ----------
const stalk = wrap((req) => cc.stalkCreator(creatorInput(req), { cursor: q(req, 'cursor') || undefined }));
const followers = wrap((req) => cc.followerList(creatorInput(req), { cursor: q(req, 'cursor') || undefined }));
const following = wrap((req) => cc.followingList(creatorInput(req), { cursor: q(req, 'cursor') || undefined }));

export const capcutDownloadRoutes: Record<string, Handler> = { 'capcut-nowm': nowm, 'capcut-preview': preview, 'capcut-package': pack };
export const capcutSearchRoutes: Record<string, Handler> = {
    'capcut-template': search, 'capcut-similar': similar, 'capcut-detail': detail, 'capcut-related': related,
    'capcut-category': category, 'capcut-home': home,
};
export const capcutStalkRoutes: Record<string, Handler> = { 'capcut': stalk, 'capcut-followers': followers, 'capcut-following': following };
