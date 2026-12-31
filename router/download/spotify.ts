/*
 * Ayaka Motion Rest Api | ayakasync.biz.id
 * ©Ayaka
 * Spotify downloader
 * Creator: AyakaSync
 * Base: https://musicfab.io
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Note: req scrape bawa url
 */
import { Request, Response } from '../_types';
import { mediaSpotify } from './scrapr';

const HOST = 'musicfab.io';
const UA = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36';

const ERR: Record<string, string> = {
    unsupported_url: 'Link nggak didukung',
    no_audio_stream: 'Audio nggak ketemu',
    upstream_failed: 'API upstream error',
    upstream_timeout: 'Timeout dari upstream',
    upstream_unavailable: 'Server upstream down',
    too_many_requests: 'Kena rate limit',
    server_busy: 'Server sibuk',
    queue_timeout: 'Antrian timeout'
};

function tryJson(text: string) {
    try { return JSON.parse(text); } catch { return null; }
}

function absUrl(u: any) {
    if (!u || typeof u !== 'string') return '';
    let out = u;
    if (!/^https?:\/\//i.test(out)) out = out.startsWith('/') ? 'https://' + HOST + out : 'https://' + out;
    // musicfab memakai trailing slash (tanpa slash = redirect 308)
    if (out.includes(HOST + '/api/') && !/[/?]$/.test(out) && !out.includes('?')) out += '/';
    return out;
}

function fmtDuration(d: any) {
    if (typeof d === 'string') return d;
    if (typeof d === 'number') {
        const m = Math.floor(d / 60000);
        const s = Math.floor((d % 60000) / 1000);
        return m + ':' + String(s).padStart(2, '0');
    }
    return '';
}

function fileNameFrom(headers: Headers, artist: string, title: string) {
    const cd = headers.get('content-disposition') || '';
    const u = /filename\*=UTF-8''([^;]+)/i.exec(cd);
    const f = /filename="?([^";]+)"?/i.exec(cd);
    let n = (u && u[1]) || (f && f[1]) || '';
    try { n = decodeURIComponent(n); } catch {}
    if (!n) n = (artist ? artist + ' - ' : '') + (title || 'track') + '.mp3';
    return n.replace(/[\\/:*?"<>|]/g, '_');
}

async function uploadUguu(buffer: Buffer, filename: string) {
    const form = new FormData();
    form.append('files[]', new Blob([buffer], { type: 'audio/mpeg' }), filename.replace(/"/g, ''));
    const res = await fetch('https://uguu.se/upload.php', {
        method: 'POST',
        headers: { 'User-Agent': UA },
        body: form,
        signal: AbortSignal.timeout(120000)
    });
    const j: any = tryJson(await res.text()) || {};
    const url = j.files && j.files[0] && j.files[0].url;
    if (res.status !== 200 || !url) throw new Error('Uguu gagal: ' + (j.description || j.message || 'HTTP ' + res.status));
    return url as string;
}

async function convert(input: string) {
    const res = await fetch('https://' + HOST + '/api/spotify/', {
        method: 'POST',
        headers: {
            'User-Agent': UA,
            'Accept': 'application/json, */*',
            'Accept-Language': 'en-US,en;q=0.9',
            'Content-Type': 'application/json',
            'Origin': 'https://' + HOST,
            'Referer': 'https://' + HOST + '/'
        },
        body: JSON.stringify({ url: input }),
        signal: AbortSignal.timeout(180000)
    });

    const ct = String(res.headers.get('content-type') || '').toLowerCase();
    if (res.status === 200 && (ct.startsWith('audio/') || ct.includes('octet-stream'))) {
        return { type: 'file' as const, buffer: Buffer.from(await res.arrayBuffer()), headers: res.headers, meta: {} as any };
    }

    const text = await res.text();
    const j: any = tryJson(text);
    if (!j) throw new Error('Response bukan JSON (HTTP ' + res.status + '): ' + text.slice(0, 120));

    if (res.status >= 400 || j.error) {
        const e = typeof j.error === 'object' && j.error ? (j.error.code || j.error.message) : j.error;
        throw new Error(ERR[e] || String(e || 'HTTP ' + res.status));
    }

    const meta = (j.data && j.data.metadata) || j.metadata || null;
    if (!meta || !meta.name) throw new Error('Data lagu nggak ketemu');

    const dl = absUrl(meta.download || meta.downloadUrl || j.web_url || j.download_url || (j.data && (j.data.download || j.data.downloadUrl || j.data.url)) || '');
    if (!dl) throw new Error('Link download nggak ada di response');
    if (dl.includes('open.spotify.com')) throw new Error('Link download masih link Spotify');

    return { type: 'url' as const, url: dl, meta };
}

// GET /api/v1/download/spotify?url=<spotify track url>
export default async function spotifyHandler(req: Request, res: Response) {
    const input = String(req.query.url || req.body?.url || '').trim();
    if (!input) return res.status(400).json({ status: false, message: "Parameter 'url' diperlukan." });
    if (!/^https?:\/\/(open\.)?spotify\.com\/(intl-[a-z]+\/)?track\//i.test(input) && !/^https?:\/\/spotify\.link\//i.test(input)) {
        return res.status(400).json({ status: false, message: 'URL harus link lagu Spotify (open.spotify.com/track/...)' });
    }

    try {
        const r = await convert(input);
        const m = r.meta || {};
        const cover = m.image || m.cover || '';
        const info = {
            title: m.name || m.title || '',
            artist: m.artist || '',
            album: m.album || '',
            duration: fmtDuration(m.duration),
            cover: typeof cover === 'object' && cover ? (cover.url || '') : cover,
            spotify_url: input
        };

        if (r.type === 'file') {
            const name = fileNameFrom(r.headers, info.artist, info.title);
            const link = await uploadUguu(r.buffer, name);
            return res.json({ status: true, result: { ...info, type: 'file', filename: name, size: r.buffer.length, download_url: link } });
        }

        return res.json({ status: true, result: { ...info, type: 'url', extension: m.extension || 'mp3', download_url: r.url } });
    } catch (e: any) {
        // musicfab sering down -> cadangan otomatis ke Spotify v2 (spotmate, soundloaders, dll)
        try { return await mediaSpotify(req, res); } catch (e2) { /* lanjut ke pesan gagal */ }
        const msg = e?.name === 'TimeoutError' ? 'Timeout dari upstream' : (e?.message || 'Gagal download Spotify');
        return res.status(502).json({ status: false, message: msg });
    }
}
