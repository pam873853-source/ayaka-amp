/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * GetDL All Media Downloader
 * Creator: t.me/AyakaSync
 * RestApis: ayakasync-am.my.id
 * Note: support berbagai platform pastinya (sumber getdl.space, cadangan AIO Downloader Ayaka)
 */
import { Request, Response } from '../_types';
import aio from './aio';

const fail = (res: Response, code: number, message: string) => res.status(code).json({ status: false, message });

const BASE_URL = 'https://getdl.space';
const API_ENDPOINT = `${BASE_URL}/api/download`;

const HEADERS: Record<string, string> = {
    'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36',
    Referer: `${BASE_URL}/id`,
    Origin: BASE_URL,
    'Content-Type': 'application/json',
    Accept: 'application/json, text/plain, */*',
    Cookie: 'NEXT_LOCALE=id',
};

async function getdl(url: string) {
    const r = await fetch(API_ENDPOINT, {
        method: 'POST',
        headers: HEADERS,
        body: JSON.stringify({ url }),
        signal: AbortSignal.timeout(20000),
    });
    const data: any = await r.json().catch(() => null);
    if (!r.ok || !data || data.success === false) {
        const msg = data?.message || data?.error?.message || data?.error;
        throw new Error(`getdl gagal (HTTP ${r.status})${msg ? `: ${typeof msg === 'string' ? msg : JSON.stringify(msg)}` : ''}`);
    }
    return { status_code: r.status, metadata: data };
}

// Jalankan router AIO milik Ayaka secara internal (tanpa request HTTP keluar)
function runAio(req: Request): Promise<{ code: number; body: any }> {
    return new Promise((resolve) => {
        let code = 200;
        const res: any = {
            status(c: number) { code = c; return res; },
            set() { return res; },
            json(body: any) { resolve({ code, body }); return res; },
            send(body: any) { resolve({ code, body }); return res; },
        };
        Promise.resolve(aio(req, res)).catch((e: any) => resolve({ code: 500, body: { status: false, message: e?.message || String(e) } }));
    });
}

export default async function getdlAllMedia(req: Request, res: Response) {
    const url = String(req.query.url || req.body?.url || '').trim();
    if (!url) return fail(res, 400, "Parameter 'url' diperlukan.");
    if (!/^https?:\/\//i.test(url)) return fail(res, 400, 'URL tidak valid, harus diawali http:// atau https://');

    const base = req.baseUrl || 'https://ayakasync-am.my.id/api/v1';

    let getdlError = '';
    try {
        const result = await getdl(url);
        return res.json({
            status: true,
            message: 'Berhasil mengambil media',
            result: { source: 'getdl', url, ...result },
        });
    } catch (e: any) {
        getdlError = e?.message || String(e);
    }

    // Cadangan: AIO Downloader Ayaka (base URL & API key sendiri)
    const fb = await runAio({ ...req, query: { ...req.query, url }, body: { ...(req.body || {}), url } });
    if (fb.code === 200 && fb.body?.status !== false) {
        return res.json({
            status: true,
            message: 'Berhasil mengambil media (via AIO Downloader Ayaka)',
            result: {
                source: 'ayaka-aio',
                url,
                endpoint: `${base}/download/aio?url=${encodeURIComponent(url)}${req.apiKey ? `&apikey=${encodeURIComponent(req.apiKey)}` : ''}`,
                metadata: fb.body?.result ?? fb.body,
            },
        });
    }

    return fail(res, 502, `Gagal mengambil media: ${getdlError} | aio: ${fb.body?.message || `HTTP ${fb.code}`}`);
}
