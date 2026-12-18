/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * TikTok Downloader
 * Creator: ayakaapi
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 */
import { Request, Response } from '../_types';

const BASE = 'https://snaptik.fi';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

async function download(url: string) {
    const res = await fetch(`${BASE}/api/tiktok`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'User-Agent': UA,
            'Referer': `${BASE}/`
        },
        body: JSON.stringify({ url })
    });
    let data: any = null;
    try { data = await res.json(); } catch { data = null; }
    if (!res.ok || !data) throw new Error(data?.message || data?.error || `Request gagal (${res.status})`);
    return data;
}

export default async function tiktokHandler(req: Request, res: Response) {
    const url = String(req.query.url || req.body?.url || '').trim();

    if (!url) {
        return res.status(400).json({ status: false, message: "Parameter 'url' diperlukan." });
    }
    if (!/^https?:\/\/([a-z0-9-]+\.)*tiktok\.com\//i.test(url)) {
        return res.status(400).json({ status: false, message: 'URL harus link TikTok (tiktok.com / vt.tiktok.com).' });
    }

    try {
        const data = await download(url);
        return res.json({ status: true, result: data });
    } catch (error: any) {
        return res.status(500).json({ status: false, message: error?.message || 'Gagal mengambil video TikTok' });
    }
}
