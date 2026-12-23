/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Web2APK Builder - ubah website jadi APK Android (sumber: rfweb2apk.rfdevv.com)
 * Creator: AyakaSync (t.me/AyakaSync)
 * RestApis: ayakasync-am.my.id
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Note: Semua request lewat server Ayaka (base URL + API key amk_ milik user):
 *       /api/v1/tools/web2apk?url=&name=&package=&icon=
 *       Limit resmi RFWeb2APK: tamu 1x/hari per IP server. Untuk limit lebih
 *       (akun gratis 3x/hari, pro 20x/hari) isi env RFWEB2APK_API_KEY dengan API key
 *       akun RFWeb2APK sendiri -> otomatis memakai /api/apk/build-api.
 *       Tidak memakai rotasi proxy untuk mengakali limit.
 */
import { Request, Response } from '../_types';
import { proxyUrl } from '../scrapr/_handler';

const CREATOR = 'AyakaSync';
const CHANNEL = 'https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o';
const ORIGIN = 'https://rfweb2apk.rfdevv.com';
const DEFAULT_ICON = 'https://ayakasync-am.my.id/images/favicon-192x192.png';
const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Mobile Safari/537.36';
const BUILD_TIMEOUT_MS = 57000;   // Vercel maxDuration 60 detik
const MAX_ICON_BYTES = 2 * 1024 * 1024;
// 1x1 PNG transparan, hanya dipakai bila ikon default & ikon user gagal diambil
const FALLBACK_ICON = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

type Handler = (req: Request, res: Response) => any;

const err = (status: number, message: string, extra: Record<string, any> = {}) => Object.assign(new Error(message), { status, extra });
const fail = (res: Response, code: number, message: string, extra: Record<string, any> = {}) =>
    res.status(code).json({ status: false, creator: CREATOR, channel: CHANNEL, message, ...extra });
const ok = (res: Response, message: string, result: any) =>
    res.json({ status: true, creator: CREATOR, channel: CHANNEL, message, result });

const pick = (req: Request, ...keys: string[]) => {
    for (const k of keys) {
        const v = req.body?.[k] ?? req.query?.[k];
        if (v !== undefined && v !== null && String(v).trim() !== '') return String(v).trim();
    }
    return undefined;
};

// Tolak url lokal / jaringan privat
function publicHttpUrl(raw: string, label: string) {
    let u: URL;
    try { u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`); } catch { throw err(400, `Parameter '${label}' bukan URL yang valid.`); }
    if (!/^https?:$/.test(u.protocol)) throw err(400, `Parameter '${label}' harus http/https.`);
    const h = u.hostname.toLowerCase();
    if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal') ||
        /^(127\.|10\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h) || h === '[::1]' || !h.includes('.')) {
        throw err(400, `Parameter '${label}' harus URL publik.`);
    }
    return u.toString();
}

const slugPart = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '').replace(/^[0-9]+/, '').slice(0, 24);

function makePackage(appName: string, url: string) {
    let host = '';
    try { host = new URL(url).hostname.replace(/^www\./, ''); } catch { /* abaikan */ }
    const labels = host.split('.');
    const main = slugPart(labels[0] === 'm' && labels.length > 2 ? labels[1] : labels[0]) || 'ayakasync';
    const name = slugPart(appName) || 'app';
    return main === name ? `com.${main}.app` : `com.${main}.${name}`;
}

async function getIcon(iconUrl?: string): Promise<{ buffer: Buffer; filename: string; type: string; source: string }> {
    const tryFetch = async (u: string) => {
        const r = await fetch(u, { headers: { 'User-Agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(15000) });
        if (!r.ok) throw err(400, `Gagal mengambil ikon (HTTP ${r.status}).`);
        const type = (r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
        if (!/^image\/(png|jpe?g|webp)$/.test(type)) throw err(400, 'Ikon harus gambar PNG / JPG / WEBP.');
        const buffer = Buffer.from(await r.arrayBuffer());
        if (!buffer.length) throw err(400, 'File ikon kosong.');
        if (buffer.length > MAX_ICON_BYTES) throw err(413, 'Ukuran ikon maksimal 2 MB.');
        const ext = type.includes('jpeg') || type.includes('jpg') ? 'jpg' : type.includes('webp') ? 'webp' : 'png';
        return { buffer, filename: `icon.${ext}`, type };
    };
    if (iconUrl) return { ...(await tryFetch(publicHttpUrl(iconUrl, 'icon'))), source: 'user' };
    try { return { ...(await tryFetch(DEFAULT_ICON)), source: 'default' }; }
    catch { return { buffer: FALLBACK_ICON, filename: 'icon.png', type: 'image/png', source: 'fallback' }; }
}

const build: Handler = async (req, res) => {
    const rawUrl = pick(req, 'url', 'link', 'web');
    if (!rawUrl) return fail(res, 400, "Parameter 'url' (website yang dijadikan APK) diperlukan.");
    const url = publicHttpUrl(rawUrl, 'url');

    const appName = (pick(req, 'name', 'appName', 'app_name') || '').slice(0, 50);
    if (!appName) return fail(res, 400, "Parameter 'name' (nama aplikasi) diperlukan.");

    const packageName = (pick(req, 'package', 'packageName', 'package_name') || makePackage(appName, url)).toLowerCase();
    if (!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*){1,}$/.test(packageName) || packageName.length > 100) {
        return fail(res, 400, "Parameter 'package' tidak valid. Contoh: com.ayakasync.app (huruf kecil, minimal 2 bagian, diawali huruf).");
    }

    const versionName = (pick(req, 'version', 'versionName', 'version_name') || '1.0').slice(0, 20);
    if (!/^[0-9A-Za-z._-]+$/.test(versionName)) return fail(res, 400, "Parameter 'version' tidak valid. Contoh: 1.0.0");
    const versionCode = Number(pick(req, 'version_code', 'versionCode') || 1);
    if (!Number.isSafeInteger(versionCode) || versionCode < 1 || versionCode > 2100000000) return fail(res, 400, "Parameter 'version_code' harus angka >= 1.");

    const orientation = (pick(req, 'orientation') || 'auto').toLowerCase();
    if (!['auto', 'portrait', 'landscape'].includes(orientation)) return fail(res, 400, "Parameter 'orientation' harus auto, portrait, atau landscape.");

    const icon = await getIcon(pick(req, 'icon', 'icon_url', 'iconUrl'));

    const fd = new FormData();
    fd.append('appName', appName);
    fd.append('packageName', packageName);
    fd.append('versionName', versionName);
    fd.append('versionCode', String(versionCode));
    fd.append('url', url);
    fd.append('splashType', 'image');
    fd.append('orientation', orientation);
    fd.append('icon', new Blob([icon.buffer], { type: icon.type }), icon.filename);

    const ownerKey = process.env.RFWEB2APK_API_KEY;
    const endpoint = ownerKey ? '/api/apk/build-api' : '/api/apk/build';
    const headers: Record<string, string> = { 'User-Agent': UA, Accept: 'application/json', Origin: ORIGIN, Referer: ORIGIN + '/' };
    if (ownerKey) headers['X-API-Key'] = ownerKey;

    const started = Date.now();
    let r: globalThis.Response;
    try {
        r = await fetch(ORIGIN + endpoint, { method: 'POST', headers, body: fd, signal: AbortSignal.timeout(BUILD_TIMEOUT_MS) });
    } catch (e: any) {
        if (e?.name === 'TimeoutError' || e?.name === 'AbortError') {
            throw err(504, 'Build APK di RFWeb2APK lebih lama dari batas waktu server (~57 detik). Coba lagi nanti.');
        }
        throw err(502, `Gagal menghubungi RFWeb2APK: ${e?.message || e}`);
    }
    const text = await r.text();
    let j: any;
    try { j = JSON.parse(text); } catch { throw err(502, `Respon RFWeb2APK tidak valid (HTTP ${r.status}).`); }

    if (r.status === 429 || j?.code === 'LIMIT_REACHED' || j?.limitReached) {
        return fail(res, 429, ownerKey
            ? `Limit harian akun RFWeb2APK sudah habis: ${j?.error || j?.message || 'LIMIT_REACHED'}`
            : 'Limit build tamu RFWeb2APK (1x per hari per IP server) sudah habis. Coba lagi besok, atau isi env RFWEB2APK_API_KEY dengan API key akun RFWeb2APK untuk limit lebih banyak.',
        { upstream_message: j?.error || j?.message || null });
    }
    if (r.status === 401 || r.status === 403) {
        throw err(502, ownerKey ? 'RFWEB2APK_API_KEY ditolak RFWeb2APK, cek kembali API key akunnya.' : (j?.error || `RFWeb2APK menolak request (HTTP ${r.status}).`));
    }
    if (!r.ok || !j?.success || !j?.downloadUrl) {
        const msg = j?.error || j?.message || `Build gagal (HTTP ${r.status}).`;
        throw err(r.status >= 400 && r.status < 500 ? 400 : 502, `RFWeb2APK: ${msg}`);
    }

    const original = /^https?:/i.test(j.downloadUrl) ? j.downloadUrl : ORIGIN + j.downloadUrl;
    const fileName = j.fileName || `${appName.replace(/[^\w.-]+/g, '_')}.apk`;
    return ok(res, j.message || 'APK berhasil dibuild.', {
        build_id: j.buildId || null,
        app_name: appName,
        package_name: packageName,
        version_name: versionName,
        version_code: versionCode,
        url,
        orientation,
        icon: icon.source,
        file_name: fileName,
        size: j.size ?? null,
        size_kb: typeof j.size === 'number' ? Math.round(j.size / 102.4) / 10 : null,
        download: proxyUrl(req, original, ORIGIN + '/', fileName),
        original_url: original,
        mode: ownerKey ? 'api-key' : 'guest',
        build_time_ms: Date.now() - started,
    });
};

const wrap = (fn: Handler): Handler => async (req, res) => {
    try {
        return await fn(req, res);
    } catch (e: any) {
        return fail(res, e?.status || 500, e?.message || 'Terjadi kesalahan.', e?.extra || {});
    }
};

export const web2apkRoutes: Record<string, Handler> = {
    'web2apk': wrap(build),
};
