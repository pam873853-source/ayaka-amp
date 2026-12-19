/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * MediaFire Downloader
 * Creator: AyakaApi
 * RestApis: ayakasync-am.my.id
 * Credit asal: t.me/IkyyExecutive
 * Note: Langsung Dari Link mediafire.com tanpa menggunakan lib cheerio
 */
import { Request, Response } from '../_types';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const MF_RE = /^https?:\/\/(www\.)?mediafire\.com\/(file|file_premium|view|download)\//i;

const fail = (res: Response, code: number, message: string) => res.status(code).json({ status: false, message });

function decodeEntities(s: string) {
    return s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}

function safeDecode(s: string) {
    try { return decodeURIComponent(s.replace(/\+/g, ' ')); } catch { return s.replace(/\+/g, ' '); }
}

// GET /api/v1/download/mediafire?url=<link mediafire>
export default async function mediafire(req: Request, res: Response) {
    const url = String(req.query.url || req.body?.url || '').trim();
    if (!url) return fail(res, 400, "Parameter 'url' diperlukan.");
    if (!MF_RE.test(url)) return fail(res, 400, 'URL harus link file MediaFire (https://www.mediafire.com/file/...)');
    try {
        const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml' }, redirect: 'follow', signal: AbortSignal.timeout(20000) });
        if (r.status === 404) return fail(res, 404, 'File MediaFire tidak ditemukan atau sudah dihapus');
        if (!r.ok) return fail(res, 502, `MediaFire HTTP ${r.status}`);
        const html = await r.text();

        let download = html.match(/href="(https?:\/\/download\d+\.mediafire\.com\/[^"]+)"/)?.[1] || '';
        if (!download) {
            // Beberapa halaman menyimpan link dalam bentuk base64 (data-scrambled-url)
            const scr = html.match(/data-scrambled-url="([^"]+)"/)?.[1];
            if (scr) { try { download = Buffer.from(scr, 'base64').toString('utf8'); } catch {} }
        }
        if (!download || !/^https?:\/\/download\d+\.mediafire\.com\//i.test(download)) {
            if (/File Removed|file you requested has been removed|Invalid or Deleted File/i.test(html)) return fail(res, 404, 'File MediaFire sudah dihapus');
            if (/dangerous|blocked for violation/i.test(html)) return fail(res, 403, 'File diblokir oleh MediaFire');
            return fail(res, 404, 'Link download tidak ditemukan (file privat, folder, atau butuh password)');
        }
        download = decodeEntities(download);

        const filename = decodeEntities(
            html.match(/class="dl-btn-label"[^>]*title="([^"]+)"/)?.[1]
            || html.match(/<div class="filename">([^<]+)/)?.[1]?.trim()
            || safeDecode(download.split('/').pop() || 'file')
        );
        const ext = filename.includes('.') ? filename.split('.').pop()!.toLowerCase() : '';
        const filesize = html.match(/Download \(([0-9.,]+\s*[KMGT]?B)\)/i)?.[1] || html.match(/File size:\s*<span>([^<]+)/i)?.[1] || null;
        const uploaded = html.match(/Uploaded:\s*<span>([^<]+)/i)?.[1]?.trim() || null;
        const filetype = decodeEntities(html.match(/<div class="filetype"><span>([^<]+)/i)?.[1]?.trim() || '') || null;

        return res.json({
            status: true,
            result: {
                filename,
                extension: ext || null,
                filetype,
                filesize,
                uploaded,
                source: url,
                download_url: download
            }
        });
    } catch (e: any) {
        return fail(res, 500, e?.name === 'TimeoutError' ? 'Timeout saat mengambil halaman MediaFire' : (e?.message || 'Gagal mengambil file MediaFire'));
    }
}
