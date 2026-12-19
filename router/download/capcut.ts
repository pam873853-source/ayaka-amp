/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * CapCut Template Downloader
 * Creator: t.me/OlpiEditz
 * RestApis: ayakasync-am.my.id
 * Note: Download Video Template Capcut HD
 */
import { Request, Response } from '../_types';

const BASE = 'https://3bic.com';
const UA = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36';
const CAPCUT_RE = /^https?:\/\/([a-z0-9-]+\.)*capcut\.(com|net)\//i;

const fail = (res: Response, code: number, message: string) => res.status(code).json({ status: false, message });

// Link /api/cdn/<base64> dari 3bic berisi URL video asli CapCut
function decodeCdn(path: string) {
    const m = path.match(/\/api\/cdn\/([A-Za-z0-9_\-+/=]+)/);
    if (!m) return null;
    try {
        const url = Buffer.from(m[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
        return /^https?:\/\//.test(url) ? url : null;
    } catch { return null; }
}

async function via3bic(url: string) {
    const r = await fetch(`${BASE}/api/download`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Origin: BASE,
            Referer: `${BASE}/`,
            'User-Agent': UA,
            'Sec-Fetch-Dest': 'empty',
            'Sec-Fetch-Mode': 'cors',
            'Sec-Fetch-Site': 'same-origin'
        },
        body: JSON.stringify({ url }),
        signal: AbortSignal.timeout(15000)
    });
    const data: any = await r.json().catch(() => null);
    if (!data) throw new Error(`3bic HTTP ${r.status}`);
    if (data.code !== 200) throw new Error(data.message || 'Gagal memproses URL CapCut');
    let downloadUrl = String(data.originalVideoUrl || '');
    if (!downloadUrl) throw new Error('Video template tidak ditemukan');
    const direct = downloadUrl.startsWith('/') ? decodeCdn(downloadUrl) : downloadUrl;
    if (downloadUrl.startsWith('/')) downloadUrl = `${BASE}${downloadUrl}`;
    return {
        title: String(data.title || '').trim(),
        author: data.authorName || '',
        cover_url: data.coverUrl || '',
        download_url: downloadUrl,
        direct_url: direct || null,
        provider: '3bic'
    };
}

// Cadangan: ambil langsung dari halaman template CapCut (__MODERN_ROUTER_DATA__)
async function viaCapcut(url: string) {
    const r = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36', Accept: 'text/html', 'Accept-Language': 'en-US,en;q=0.9' },
        redirect: 'follow',
        signal: AbortSignal.timeout(20000)
    });
    if (!r.ok) throw new Error(`CapCut HTTP ${r.status}`);
    const html = await r.text();
    const m = html.match(/id="__MODERN_ROUTER_DATA__"[^>]*>([\s\S]*?)<\/script>/);
    if (!m) throw new Error('Data template tidak ditemukan di halaman CapCut');
    const t = JSON.parse(m[1])?.loaderData?.$?.templateDetail;
    if (!t?.videoUrl || !t.templateId || (!t.title && !t.author?.name)) throw new Error('Template CapCut tidak ditemukan / privat');
    return {
        title: String(t.title || '').trim(),
        description: t.desc || '',
        author: t.author?.name || '',
        author_avatar: t.author?.avatarUrl || '',
        cover_url: t.coverUrl || '',
        template_id: String(t.templateId || ''),
        duration_ms: t.templateDuration ?? null,
        width: t.videoWidth ?? null,
        height: t.videoHeight ?? null,
        usage: t.usageAmount ?? null,
        likes: t.likeAmount ?? null,
        plays: t.playAmount ?? null,
        download_url: t.videoUrl,
        direct_url: t.videoUrl,
        provider: 'capcut'
    };
}

// GET /api/v1/download/capcut?url=<link template capcut>
export default async function capcut(req: Request, res: Response) {
    const url = String(req.query.url || req.body?.url || '').trim();
    if (!url) return fail(res, 400, "Parameter 'url' diperlukan.");
    if (!CAPCUT_RE.test(url)) return fail(res, 400, 'URL CapCut tidak valid (contoh: https://www.capcut.com/template-detail/...)');
    const errors: string[] = [];
    for (const fn of [via3bic, viaCapcut]) {
        try {
            const result = await fn(url);
            return res.json({ status: true, message: 'Berhasil mengambil data video CapCut', result: { ...result, source: url } });
        } catch (e: any) {
            errors.push(e?.name === 'TimeoutError' ? 'timeout' : (e?.message || String(e)));
        }
    }
    return fail(res, 502, 'Gagal mengambil video CapCut: ' + errors.join(' | '));
}
