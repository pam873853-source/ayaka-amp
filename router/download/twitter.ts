/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Twitter / X Downloader
 * Creator: t.me/OlpiEditz
 * RestApis: ayakasync-am.my.id
 * Note: Downloader Nya Fast & HD
 */
import * as cheerio from 'cheerio';
import { Request, Response } from '../_types';

const BASE = 'https://twmate.com';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36';
const TW_RE = /^https?:\/\/(www\.|mobile\.)?(twitter\.com|x\.com)\/[^/]+\/status(es)?\/\d+/i;
const fail = (res: Response, code: number, message: string) => res.status(code).json({ status: false, message });

async function viaTwmate(url: string) {
    const r = await fetch(`${BASE}/id2/?`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
            Accept: '*/*',
            'User-Agent': UA,
            Referer: `${BASE}/`,
            Origin: BASE,
            'X-Requested-With': 'XMLHttpRequest'
        },
        body: new URLSearchParams({ page: url, ftype: 'all', ajax: '1' }).toString(),
        signal: AbortSignal.timeout(30000)
    });
    if (!r.ok) throw new Error(`twmate HTTP ${r.status}`);
    const $ = cheerio.load(await r.text());

    const alert = $('.alert.error').text().replace(/\s+/g, ' ').trim();
    if (alert) throw new Error('Video tidak ditemukan (tweet mungkin privat / dihapus / tidak berisi video)');

    const medias: any[] = [];
    $('.files-table tbody tr').each((_, el) => {
        const td = $(el).find('td');
        const link = td.eq(2).find('a').attr('href');
        if (!link) return;
        const quality = td.eq(0).text().trim();
        const [w, h] = quality.split('x').map(n => parseInt(n, 10));
        medias.push({
            quality,
            width: Number.isFinite(w) ? w : null,
            height: Number.isFinite(h) ? h : null,
            type: td.eq(1).text().trim() || 'mp4',
            url: link.startsWith('/') ? BASE + link : link
        });
    });
    if (!medias.length) throw new Error('Gagal menemukan link video di halaman twmate');
    // urutkan dari resolusi tertinggi (HD dulu)
    medias.sort((a, b) => (b.width || 0) * (b.height || 0) - (a.width || 0) * (a.height || 0));

    const rawTitle = $('.info-container h4').first().text().replace(/\s+/g, ' ').trim();
    const info = $('.info-container p span').map((_, s) => $(s).text().trim()).get();
    const duration = info.find(s => /durasi/i.test(s))?.split(':').slice(1).join(':').trim() || null;
    const likes = info.find(s => /suka/i.test(s))?.split(':')[1]?.trim() || null;
    const thumb = ($('.thumb-container img').attr('src') || '').replace(/name=small/, 'name=orig');
    const cut = rawTitle.indexOf(' - ');
    const author = cut > 0 ? rawTitle.slice(0, cut).trim() : null;
    const title = cut > 0 ? rawTitle.slice(cut + 3).trim() : rawTitle;

    return {
        title,
        author,
        thumbnail: thumb || null,
        duration,
        likes,
        hd: medias[0].url,
        total: medias.length,
        medias
    };
}

// GET /api/v1/download/twitter?url=<link tweet x.com / twitter.com>
export default async function twitter(req: Request, res: Response) {
    const url = String(req.query.url || req.body?.url || '').trim();
    if (!url) return fail(res, 400, "Parameter 'url' diperlukan.");
    if (!TW_RE.test(url)) return fail(res, 400, 'URL Twitter / X tidak valid (contoh: https://x.com/NASA/status/2105842656429432894)');
    try {
        const result = await viaTwmate(url.replace(/[?#].*$/, ''));
        return res.json({ status: true, message: 'Berhasil mengambil video Twitter / X', result: { ...result, source: url } });
    } catch (e: any) {
        const msg = e?.name === 'TimeoutError' ? 'timeout' : (e?.message || String(e));
        return fail(res, /tidak ditemukan/.test(msg) ? 404 : 502, 'Gagal mengambil video Twitter / X: ' + msg);
    }
}
