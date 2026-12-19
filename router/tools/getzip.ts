/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * GetZip - Simpan Website ke ZIP
 * Creator: AyakaSync (t.me/AyakaSync)
 * RestApis: ayakasync-am.my.id
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Note: Download source website (HTML/CSS/JS/asset) jadi file .zip
 *       Sumber utama api.ikyyxd.my.id (saveweb2zip), cadangan langsung saveweb2zip.com
 */
import { Request, Response } from '../_types';

const CREATOR = 'AyakaSync';
const CHANNEL = 'https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o';

const IKYY = 'https://api.ikyyxd.my.id/tools/saveweb2zip';
const COPIER = 'https://copier.saveweb2zip.com';
const UA = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36';
const SW_HEADERS: Record<string, string> = {
    'User-Agent': UA,
    'Content-Type': 'application/json',
    Accept: 'application/json, text/plain, */*',
    Origin: 'https://saveweb2zip.com',
    Referer: 'https://saveweb2zip.com/',
};

const fail = (res: Response, code: number, message: string) =>
    res.status(code).json({ status: false, creator: CREATOR, channel: CHANNEL, message });

const sleep = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
const isId = (s: string) => /^[a-f0-9]{32}_\d{10,16}$/i.test(s);

function zipName(url: string) {
    try { return `ayakasync-${new URL(url).hostname.replace(/[^a-z0-9.-]/gi, '')}.zip`; } catch { return 'ayakasync-website.zip'; }
}

// Sumber utama: API ikyyxd (sama seperti script bot)
async function viaIkyy(url: string) {
    const r = await fetch(`${IKYY}?url=${encodeURIComponent(url)}`, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(50000) });
    const j: any = await r.json().catch(() => null);
    if (!r.ok || !j?.status || !j?.result) throw new Error(`ikyyxd: ${j?.error || j?.message || `HTTP ${r.status}`}`);
    const zip = typeof j.result === 'string' ? j.result : j.result.url || j.result.download || j.result.zip;
    if (!zip) throw new Error('ikyyxd: link zip tidak ada');
    const m = String(zip).match(/downloadArchive\/([a-f0-9]{32}_\d+)/i);
    return { source: 'ikyyxd', id: m ? m[1] : null, zip_url: String(zip), files: null as number | null };
}

// Cadangan: saveweb2zip.com langsung (copySite -> getStatus)
async function viaSaveweb(url: string, opts: { mobile: boolean; structure: boolean; rename: boolean }) {
    const r = await fetch(`${COPIER}/api/copySite`, {
        method: 'POST',
        headers: SW_HEADERS,
        body: JSON.stringify({ url, renameAssets: opts.rename, saveStructure: opts.structure, alternativeAlgorithm: false, mobileVersion: opts.mobile }),
        signal: AbortSignal.timeout(20000),
    });
    let j: any = await r.json().catch(() => null);
    if (!r.ok || !j?.md5) throw new Error(`saveweb2zip: ${j?.errorText || `HTTP ${r.status}`}`);
    const id = String(j.md5);
    const until = Date.now() + 45000;
    while (!j.isFinished && Date.now() < until) {
        await sleep(2500);
        const s = await fetch(`${COPIER}/api/getStatus/${id}`, { headers: SW_HEADERS, signal: AbortSignal.timeout(15000) });
        j = (await s.json().catch(() => null)) || j;
    }
    if (!j.isFinished) throw new Error('saveweb2zip: proses terlalu lama, coba lagi beberapa saat');
    if (!j.success) throw new Error(`saveweb2zip: ${j.errorText || 'gagal menyalin website'}`);
    return { source: 'saveweb2zip', id, zip_url: `${COPIER}/api/downloadArchive/${id}`, files: Number(j.copiedFilesAmount) || null };
}

export default async function getzip(req: Request, res: Response) {
    const url = String(req.query.url || req.body?.url || '').trim();
    if (!url) return fail(res, 400, "Parameter 'url' diperlukan. Contoh: ?url=https://ayakasync-am.my.id");
    if (!/^https?:\/\/[^\s]+\.[^\s]+/i.test(url)) return fail(res, 400, 'URL harus diawali http:// atau https://');

    const flag = (v: any) => /^(1|true|yes|ya)$/i.test(String(v ?? ''));
    const opts = {
        mobile: flag(req.query.mobile ?? req.body?.mobile),
        structure: flag(req.query.structure ?? req.body?.structure),
        rename: flag(req.query.rename ?? req.body?.rename),
    };

    const errors: string[] = [];
    let out: Awaited<ReturnType<typeof viaSaveweb>> | null = null;
    for (const fn of [() => viaIkyy(url), () => viaSaveweb(url, opts)]) {
        try { out = await fn(); break; } catch (e: any) { errors.push(e?.message || String(e)); }
    }
    if (!out) return fail(res, 502, `Gagal mengambil website: ${errors.join(' | ')}`);

    const base = req.baseUrl || 'https://ayakasync-am.my.id/api/v1';
    const key = req.apiKey;
    const download = out.id
        ? `${base}/tools/getzip/download?id=${encodeURIComponent(out.id)}&name=${encodeURIComponent(zipName(url))}${key ? `&apikey=${encodeURIComponent(key)}` : ''}`
        : out.zip_url;

    return res.json({
        status: true,
        creator: CREATOR,
        channel: CHANNEL,
        message: 'Website berhasil disimpan ke zip',
        result: {
            creator: CREATOR,
            channel: CHANNEL,
            url,
            source: out.source,
            id: out.id,
            filename: zipName(url),
            files: out.files,
            download_url: download,
            zip_url: out.zip_url,
        },
    });
}

// /tools/getzip/download?id=... -> stream file .zip lewat server Ayaka
export async function getzipDownload(req: Request, res: Response) {
    const id = String(req.query.id || req.body?.id || '').trim();
    if (!isId(id)) return fail(res, 400, "Parameter 'id' tidak valid (ambil dari hasil /tools/getzip)");
    const name = String(req.query.name || 'ayakasync-website.zip').replace(/[^a-z0-9._-]/gi, '') || 'ayakasync-website.zip';

    const r = await fetch(`${COPIER}/api/downloadArchive/${id}`, { headers: { 'User-Agent': UA, Referer: 'https://saveweb2zip.com/' }, signal: AbortSignal.timeout(55000) });
    const ct = r.headers.get('content-type') || '';
    if (!r.ok || !r.body || !/zip|octet-stream/i.test(ct)) return fail(res, r.status === 404 ? 404 : 502, 'File zip tidak ditemukan atau sudah kedaluwarsa, ulangi /tools/getzip');

    const headers: Record<string, string> = {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="${name.endsWith('.zip') ? name : name + '.zip'}"`,
        'X-Creator': CREATOR,
    };
    const len = r.headers.get('content-length');
    if (len) headers['Content-Length'] = len;
    if (res.stream) return res.stream(r.body as any, 200, headers);
    const buf = Buffer.from(await r.arrayBuffer());
    res.set(headers);
    return res.status(200).send(buf);
}
