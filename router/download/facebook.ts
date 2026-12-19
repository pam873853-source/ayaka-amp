/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Facebook Downloader
 * Sumber utama: snapsave.app, cadangan: fdown.net
 */
import { Request, Response } from '../_types';
import * as cheerio from 'cheerio';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const FB_RE = /^https?:\/\/([a-z0-9-]+\.)*(facebook\.com|fb\.watch|fb\.com|fb\.me)\//i;

// ---------- Decoder respon snapsave (obfuscated eval) ----------
const CHARS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ+/';
function baseConvert(d: string, e: number, f: number) {
    const h = CHARS.slice(0, e), i = CHARS.slice(0, f);
    let j = d.split('').reverse().reduce((a, b, c) => (h.indexOf(b) !== -1 ? a + h.indexOf(b) * Math.pow(e, c) : a), 0);
    let k = '';
    while (j > 0) { k = i[j % f] + k; j = (j - (j % f)) / f; }
    return k || '0';
}
function decodeSnapsave(js: string) {
    const m = js.match(/\}\("([^"]+)",\s*(\d+),\s*"([^"]+)",\s*(\d+),\s*(\d+),\s*(\d+)\)\)\s*;?\s*$/);
    if (!m) throw new Error('Format respon snapsave tidak dikenali');
    const [, h, , n, tS, eS] = m;
    const t = Number(tS), e = Number(eS);
    let r = '';
    for (let i = 0; i < h.length; i++) {
        let s = '';
        while (i < h.length && h[i] !== n[e]) { s += h[i]; i++; }
        for (let j = 0; j < n.length; j++) s = s.split(n[j]).join(String(j));
        r += String.fromCharCode(Number(baseConvert(s, e, 10)) - t);
    }
    try { return decodeURIComponent(escape(r)); } catch { return r; }
}

async function viaSnapsave(url: string) {
    const r = await fetch('https://snapsave.app/action.php?lang=en', {
        method: 'POST',
        headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded', Origin: 'https://snapsave.app', Referer: 'https://snapsave.app/' },
        body: new URLSearchParams({ url }).toString(),
        signal: AbortSignal.timeout(25000)
    });
    if (!r.ok) throw new Error(`snapsave HTTP ${r.status}`);
    const decoded = decodeSnapsave(await r.text());
    const hm = decoded.match(/innerHTML\s*=\s*"([\s\S]*?)";\s*(?:document|\}|$)/);
    if (!hm) {
        const em = decoded.match(/(?:alert|showAlert)\(\s*["']([^"']+)/);
        throw new Error(em ? em[1] : 'Video tidak ditemukan, privat, atau URL tidak valid');
    }
    const html = hm[1].replace(/\\"/g, '"').replace(/\\\//g, '/');
    const $ = cheerio.load(html);
    const medias: { quality: string; url: string; render: boolean }[] = [];
    $('table tbody tr').each((_, tr) => {
        const quality = $(tr).find('.video-quality').text().trim() || $(tr).find('td').first().text().trim();
        const a = $(tr).find('a[href]').attr('href');
        const btn = $(tr).find('button[onclick]').attr('onclick') || '';
        const renderUrl = btn.match(/['"](https?:[^'"]+)['"]/)?.[1] || '';
        const link = a || renderUrl;
        if (link && !medias.some(m => m.url === link)) medias.push({ quality, url: link, render: !a });
    });
    $('a[href*="rapidcdn"], a.button[href^="http"]').each((_, a) => {
        const href = $(a).attr('href') || '';
        if (href && !href.includes('/thumb') && !medias.some(m => m.url === href)) medias.push({ quality: $(a).text().trim() || 'Download', url: href, render: false });
    });
    if (!medias.length) throw new Error('Link download tidak ditemukan');
    const pick = (re: RegExp) => medias.find(m => re.test(m.quality) && !m.render)?.url || '';
    return {
        title: $('.content strong').first().text().trim() || 'Facebook Video',
        description: $('.video-des').first().text().trim().replace(/^\.\.\.$/, '') || '',
        thumbnail: $('img').first().attr('src') || '',
        hd: pick(/hd|720|1080/i),
        sd: pick(/sd|360|480/i) || medias.find(m => !m.render)?.url || '',
        medias,
        source: 'snapsave'
    };
}

async function viaFdown(url: string) {
    const headers = { 'User-Agent': 'Mozilla/5.0 (Android 10; Mobile; rv:131.0) Gecko/131.0 Firefox/131.0', 'Accept-Language': 'id-ID' };
    const home = await fetch('https://fdown.net', { headers, signal: AbortSignal.timeout(15000) });
    if (!home.ok) throw new Error(`fdown HTTP ${home.status}`);
    const $h = cheerio.load(await home.text());
    const body = new URLSearchParams({
        URLz: url,
        token_v: String($h('input[name="token_v"]').val() || ''),
        token_c: String($h('input[name="token_c"]').val() || ''),
        token_h: String($h('input[name="token_h"]').val() || '')
    });
    const r = await fetch('https://fdown.net/download.php', {
        method: 'POST', headers: { ...headers, 'Content-Type': 'application/x-www-form-urlencoded', Referer: 'https://fdown.net/' },
        body: body.toString(), signal: AbortSignal.timeout(20000)
    });
    if (!r.ok) throw new Error(`fdown HTTP ${r.status}`);
    const $ = cheerio.load(await r.text());
    if ($('.alert-danger').length) throw new Error('Video privat atau URL tidak valid');
    const sd = $('#sdlink').attr('href') || '', hd = $('#hdlink').attr('href') || '';
    if (!sd && !hd) throw new Error('Link download tidak ditemukan');
    return {
        title: $('.lib-row.lib-header').text().trim() || 'Facebook Video',
        description: $('.lib-row.lib-desc').text().trim() || '',
        thumbnail: $('.lib-img-show').attr('src') || '',
        hd, sd,
        medias: [hd && { quality: 'HD', url: hd, render: false }, sd && { quality: 'SD', url: sd, render: false }].filter(Boolean),
        source: 'fdown'
    };
}

// GET /api/v1/download/facebook?url=<link video facebook>
export default async function facebookHandler(req: Request, res: Response) {
    const url = String(req.query.url || req.body?.url || '').trim();
    if (!url) return res.status(400).json({ status: false, message: "Parameter 'url' diperlukan." });
    if (!FB_RE.test(url)) return res.status(400).json({ status: false, message: 'URL harus link Facebook (facebook.com / fb.watch)' });
    const errors: string[] = [];
    for (const fn of [viaSnapsave, viaFdown]) {
        try { return res.json({ status: true, result: await fn(url) }); }
        catch (e: any) { errors.push(e?.message || String(e)); }
    }
    return res.status(502).json({ status: false, message: 'Gagal mengambil video Facebook: ' + errors.join(' | ') });
}
