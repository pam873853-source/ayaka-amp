/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Search Sticker Telegram Pack — cari sticker pack Telegram lewat kata kunci (hasil banyak)
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * RestApis: ayakasync-am.my.id
 * Note: Semua request lewat server Ayaka (API key amk_ milik user).
 *       Sumber sigstick.com (Next.js): buildId diambil dinamis dari halaman utama, di-cache 30 menit
 *       dan otomatis diperbarui bila sudah tidak berlaku (404). Hasil pencarian di-cache 10 menit.
 */
import { Request, Response } from '../_types';
import { CREATOR, CHANNEL } from '../_ayaka';

const BASE = 'https://www.sigstick.com';
const UA = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36';

const ok = (res: Response, result: any, message = 'Berhasil mencari sticker pack Telegram') =>
    res.status(200).json({ status: true, creator: CREATOR, channel: CHANNEL, message, result });
const fail = (res: Response, code: number, message: string) =>
    res.status(code).json({ status: false, creator: CREATOR, channel: CHANNEL, message });

let build: { id: string; t: number } | null = null;
const cache = new Map<string, { t: number; v: any[] }>();

async function buildId(force = false) {
    if (!force && build && Date.now() - build.t < 30 * 60e3) return build.id;
    const r = await fetch(`${BASE}/`, { headers: { 'User-Agent': UA, Accept: 'text/html' }, signal: AbortSignal.timeout(20000) });
    const html = await r.text();
    const m = html.match(/"buildId"\s*:\s*"([^"]+)"/);
    if (!r.ok || !m) throw Object.assign(new Error('Gagal membaca halaman sumber sticker'), { status: 502 });
    build = { id: m[1], t: Date.now() };
    return build.id;
}

async function searchPacks(keyword: string): Promise<any[]> {
    const key = keyword.toLowerCase();
    const c = cache.get(key);
    if (c && Date.now() - c.t < 10 * 60e3) return c.v;
    for (let i = 0; i < 2; i++) {
        const id = await buildId(i > 0);
        const r = await fetch(`${BASE}/_next/data/${id}/stickers.json?keyword=${encodeURIComponent(keyword)}`, {
            headers: { 'User-Agent': UA, Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest', 'x-nextjs-data': '1' },
            signal: AbortSignal.timeout(25000),
        });
        if (r.status === 404 && i === 0) continue; // buildId kedaluwarsa → ambil ulang
        const j: any = await r.json().catch(() => null);
        if (!r.ok || !j?.pageProps) throw Object.assign(new Error(`Sumber sticker error (HTTP ${r.status})`), { status: 502 });
        const packs = Array.isArray(j.pageProps.packs) ? j.pageProps.packs : [];
        cache.set(key, { t: Date.now(), v: packs });
        if (cache.size > 200) cache.delete(cache.keys().next().value as string);
        return packs;
    }
    throw Object.assign(new Error('Sumber sticker tidak merespons'), { status: 502 });
}

const int = (v: any, d: number, min: number, max: number) => Math.min(max, Math.max(min, parseInt(String(v ?? ''), 10) || d));
const yes = (v: any) => /^(1|true|yes|ya)$/i.test(String(v ?? ''));

function shape(p: any) {
    const stickers = Array.isArray(p.stickers) ? p.stickers : [];
    const author = String(p.author || '');
    const tme = /^https?:\/\/t\.me\//i.test(author);
    return {
        id: p.id,
        title: p.title || '',
        author: tme ? null : author || null,
        authorId: p.authorId || null,
        status: p.status || null,
        nsfw: !!p.isNsfw,
        animated: !!p.whatsapp?.isAnimated,
        created_at: p.createdAt ? new Date(Number(p.createdAt)).toISOString() : null,
        telegram_url: p.telegramUrl || (tme ? author : null),
        signal_url: p.signalUrl || null,
        cover_url: p.cover?.url || null,
        tags: Array.isArray(p.tags) ? p.tags : [],
        stats: { views: p.stats?.views ?? 0, downloads: p.download ?? 0, likes: p.stats?.likes ?? 0, shares: p.stats?.shares ?? 0 },
        total_stickers: stickers.length,
        stickers: stickers.map((s: any) => ({ emoji: s.emoji || '', url: s.url || '' })),
    };
}

// GET /sticker/search-sticker-telegram-pack?keyword=&limit=&page=&nsfw=
export async function searchStickerTelegramPack(req: Request, res: Response) {
    const keyword = String(req.query?.keyword ?? req.query?.q ?? req.query?.query ?? req.body?.keyword ?? req.body?.q ?? '').trim();
    if (!keyword) return fail(res, 400, "Parameter 'keyword' wajib diisi, contoh: ?keyword=kucing");
    if (keyword.length > 80) return fail(res, 400, 'Kata kunci maksimal 80 karakter');
    const limit = int(req.query?.limit ?? req.body?.limit, 20, 1, 100);
    const page = int(req.query?.page ?? req.body?.page, 1, 1, 1000);
    const nsfw = yes(req.query?.nsfw ?? req.body?.nsfw);
    try {
        let packs = (await searchPacks(keyword)).filter((p) => p && p.status !== 'deleted');
        if (!nsfw) packs = packs.filter((p) => !p.isNsfw);
        const total = packs.length;
        const totalPages = Math.max(1, Math.ceil(total / limit));
        const list = packs.slice((page - 1) * limit, page * limit).map(shape);
        if (!total) return fail(res, 404, `Sticker pack untuk "${keyword}" tidak ditemukan`);
        return ok(res, { keyword, total, page, limit, total_pages: totalPages, has_more: page < totalPages, count: list.length, packs: list });
    } catch (e: any) {
        return fail(res, Number(e?.status) || (e?.name === 'TimeoutError' ? 504 : 502), e?.message || 'Gagal mencari sticker pack');
    }
}
