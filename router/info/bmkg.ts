/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * BMKG: Gempa Terbaru, Gempa Terkini, Gempa Dirasakan, Potensi Tsunami, Berita & Prakiraan Cuaca
 * Creator: AyakaSync (t.me/AyakaSync)
 * RestApis: ayakasync-am.my.id
 * Base: https://www.bmkg.go.id (data.bmkg.go.id/DataMKG/TEWS, api.bmkg.go.id/publik/prakiraan-cuaca)
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Note: BMKG menolak request tanpa header browser (403) -> pakai User-Agent Chrome + Referer www.bmkg.go.id.
 *       Link gambar (shakemap, ikon cuaca) diubah ke server Ayaka sendiri:
 *       <baseUrl>/download/proxy?t=...&apikey=<api key kamu>
 */
import { Request, Response } from '../_types';
import { CREATOR, CHANNEL, q, proxy } from '../_ayaka';

type Handler = (req: Request, res: Response) => any;

const BASE = 'https://ayakasync-am.my.id/api/v1';
const TEWS = 'https://data.bmkg.go.id/DataMKG/TEWS';
const CUACA = 'https://api.bmkg.go.id/publik/prakiraan-cuaca';
const WEB = 'https://www.bmkg.go.id/';
const DEFAULT_ADM4 = '31.71.03.1001';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const err = (status: number, message: string) => Object.assign(new Error(message), { status });
const fail = (res: Response, code: number, message: string) =>
    res.status(code).json({ status: false, creator: CREATOR, channel: CHANNEL, message });
const send = (res: Response, result: any) =>
    res.status(200).json({ status: true, creator: CREATOR, channel: CHANNEL, message: 'Sukses (sumber: BMKG)', result });
const wrap = (fn: Handler): Handler => async (req, res) => {
    try { return await fn(req, res); }
    catch (e: any) { return fail(res, Number(e?.status) || (e?.name === 'TimeoutError' ? 504 : 502), e?.message || 'Gagal mengambil data BMKG'); }
};
const px = (req: Request, u: string | null) => (u ? proxy({ ...req, baseUrl: req.baseUrl || BASE }, u, WEB) : null);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fetchText(url: string) {
    let last: { status: number; text: string } | null = null;
    let netErr: any = null;
    for (let i = 0; i < 3; i++) {
        try {
            const r = await fetch(url, {
                headers: {
                    'User-Agent': UA,
                    Accept: 'application/json,text/plain,text/html,*/*',
                    'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
                    Referer: WEB
                },
                redirect: 'follow',
                signal: AbortSignal.timeout(20000)
            });
            const text = await r.text();
            if (r.ok) return text;
            last = { status: r.status, text };
            if (![403, 429, 500, 502, 503, 504].includes(r.status)) break;
        } catch (e) { netErr = e; }
        if (i < 2) await sleep(1200 * (i + 1));
    }
    if (last) {
        let detail = '';
        try { const j = JSON.parse(last.text); detail = j.message || j.error || ''; } catch { /* abaikan */ }
        throw err(last.status === 404 ? 404 : 502, `BMKG HTTP ${last.status}${detail ? `: ${detail}` : ''}`);
    }
    throw err(502, `Gagal menghubungi BMKG: ${netErr?.message || netErr}`);
}

async function fetchJson(url: string) {
    const text = await fetchText(url);
    try { return JSON.parse(text); } catch { throw err(502, 'Respon BMKG bukan JSON yang valid'); }
}

const num = (v: any) => { const n = Number(String(v ?? '').replace(',', '.').match(/-?[\d.]+/)?.[0]); return Number.isFinite(n) ? n : null; };

function normalizeQuake(req: Request, g: any) {
    const m = String(g.Coordinates || '').match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
    const shakemap = g.Shakemap || null;
    return {
        tanggal: g.Tanggal || null,
        jam: g.Jam || null,
        datetime: g.DateTime || null,
        magnitude: num(g.Magnitude),
        kedalaman: g.Kedalaman || null,
        kedalaman_km: num(g.Kedalaman),
        latitude: m ? Number(m[1]) : null,
        longitude: m ? Number(m[2]) : null,
        lintang: g.Lintang || null,
        bujur: g.Bujur || null,
        wilayah: g.Wilayah || null,
        potensi: g.Potensi || null,
        dirasakan: g.Dirasakan || null,
        shakemap: shakemap ? px(req, `${TEWS}/${shakemap}`) : null
    };
}

async function quakes(file: string) {
    const d = await fetchJson(`${TEWS}/${file}`);
    const g = d?.Infogempa?.gempa;
    if (!g) throw err(404, 'Data gempa BMKG tidak ditemukan');
    return g;
}

// GET /info/bmkg/gempa
async function gempa(req: Request, res: Response) {
    const g = await quakes('autogempa.json');
    return send(res, normalizeQuake(req, Array.isArray(g) ? g[0] : g));
}

// GET /info/bmkg/gempa-terkini
async function gempaTerkini(req: Request, res: Response) {
    const g = await quakes('gempaterkini.json');
    const list = (Array.isArray(g) ? g : [g]).map((x: any) => normalizeQuake(req, x));
    return send(res, { keterangan: 'Gempa magnitudo 5.0+', total: list.length, gempa: list });
}

// GET /info/bmkg/gempa-dirasakan
async function gempaDirasakan(req: Request, res: Response) {
    const g = await quakes('gempadirasakan.json');
    const list = (Array.isArray(g) ? g : [g]).map((x: any) => normalizeQuake(req, x));
    return send(res, { keterangan: 'Gempa yang dirasakan', total: list.length, gempa: list });
}

// GET /info/bmkg/gempa-tsunami
async function gempaTsunami(req: Request, res: Response) {
    const seen = new Set<string>();
    const out: any[] = [];
    let okCount = 0;
    for (const [file, type] of [['gempaterkini.json', 'gempa-terkini'], ['gempadirasakan.json', 'gempa-dirasakan']]) {
        let g: any;
        try { g = await quakes(file); okCount++; } catch { continue; }
        for (const raw of Array.isArray(g) ? g : [g]) {
            const it = normalizeQuake(req, raw);
            const p = String(it.potensi || '').toLowerCase();
            if (!p.includes('tsunami') || p.includes('tidak berpotensi')) continue;
            const key = `${it.datetime}|${it.wilayah}|${it.magnitude}`;
            if (seen.has(key)) continue;
            seen.add(key);
            out.push({ ...it, sumber: type });
        }
    }
    if (!okCount) throw err(502, 'Gagal mengambil data gempa BMKG');
    out.sort((a, b) => (Date.parse(b.datetime) || 0) - (Date.parse(a.datetime) || 0));
    return send(res, {
        keterangan: out.length ? 'Gempa berpotensi tsunami' : 'Tidak ada gempa berpotensi tsunami di data terkini BMKG',
        total: out.length,
        gempa: out
    });
}

const decode = (v: string) => String(v || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_m, h) => { try { return String.fromCodePoint(parseInt(h, 16)); } catch { return ''; } })
    .replace(/&#(\d+);/g, (_m, n) => { try { return String.fromCodePoint(Number(n)); } catch { return ''; } })
    .replace(/\s+/g, ' ').trim();

// GET /info/bmkg/berita
async function berita(req: Request, res: Response) {
    const html = await fetchText(WEB);
    const items: any[] = [];
    const seen = new Set<string>();
    const re = /<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(html))) {
        let href = m[1];
        if (!/\/(?:berita\/(?:utama|daerah|kegiatan)|siaran-pers)\/[^/?#]+/i.test(href)) continue;
        const inner = m[2];
        const all = decode(inner);
        if (all.length < 15) continue;
        href = new URL(href, WEB).toString();
        if (seen.has(href)) continue;
        seen.add(href);
        const date = decode(inner.match(/<time[^>]*>([\s\S]*?)<\/time>/i)?.[1] || '') || null;
        let title = decode(inner.match(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/i)?.[1] || '');
        const excerpt = decode(inner.match(/<\/h[1-6]>\s*<div[^>]*>([\s\S]*?)<\/div>/i)?.[1] || '') || null;
        if (!title) title = date && all.startsWith(date) ? all.slice(date.length).trim() : all;
        const kategori = /\/berita\/utama\//.test(href) ? 'utama' : /\/berita\/daerah\//.test(href) ? 'daerah'
            : /\/berita\/kegiatan\//.test(href) ? 'kegiatan' : 'siaran-pers';
        items.push({ title, date, excerpt, kategori, url: href });
    }
    if (!items.length) throw err(404, 'Berita BMKG tidak ditemukan');
    return send(res, { total: items.length, berita: items });
}

function flatten(req: Request, data: any[]) {
    const out: any[] = [];
    const walk = (arr: any) => {
        if (!Array.isArray(arr)) return;
        for (const it of arr) {
            if (Array.isArray(it)) { walk(it); continue; }
            if (!it || typeof it !== 'object') continue;
            out.push({
                datetime: it.datetime || null,
                local_datetime: it.local_datetime || null,
                cuaca: it.weather_desc || null,
                cuaca_en: it.weather_desc_en || null,
                kode_cuaca: it.weather ?? null,
                suhu_c: it.t ?? null,
                kelembapan_persen: it.hu ?? null,
                tutupan_awan_persen: it.tcc ?? null,
                angin_kmh: it.ws ?? null,
                arah_angin: it.wd || null,
                arah_angin_ke: it.wd_to || null,
                arah_angin_derajat: it.wd_deg ?? null,
                jarak_pandang: it.vs_text || null,
                jarak_pandang_m: it.vs ?? null,
                icon: px(req, it.image ? String(it.image).replace(/ /g, '%20') : null)
            });
        }
    };
    for (const g of data || []) walk(g?.cuaca);
    out.sort((a, b) => (Date.parse(a.datetime) || Infinity) - (Date.parse(b.datetime) || Infinity));
    return out;
}

// GET /info/bmkg/cuaca?adm4=31.71.03.1001&hours=12
async function cuaca(req: Request, res: Response) {
    const code = q(req, 'adm4', 'kode', 'code') || DEFAULT_ADM4;
    if (!/^\d{2}\.\d{2}\.\d{2}\.\d{4}$/.test(code)) {
        return fail(res, 400, "Parameter 'adm4' tidak valid. Format kode wilayah kelurahan/desa: 31.71.03.1001 (Kemayoran, Jakarta Pusat).");
    }
    const d = await fetchJson(`${CUACA}?adm4=${encodeURIComponent(code)}`);
    const l = d?.lokasi;
    if (!l) throw err(404, `Data prakiraan cuaca untuk adm4 ${code} tidak ditemukan`);
    let list = flatten(req, d.data);
    const hours = Number(q(req, 'hours', 'jam'));
    if (Number.isFinite(hours) && hours > 0) {
        const now = Date.now();
        list = list.filter((x) => { const t = Date.parse(x.datetime); return Number.isFinite(t) && t >= now - 3600e3 && t <= now + hours * 3600e3; });
    }
    return send(res, {
        lokasi: {
            adm4: l.adm4 || code,
            desa: l.desa || null,
            kecamatan: l.kecamatan || null,
            kotkab: l.kotkab || null,
            provinsi: l.provinsi || null,
            latitude: l.lat ?? null,
            longitude: l.lon ?? null,
            timezone: l.timezone || null
        },
        total: list.length,
        prakiraan: list
    });
}

export const bmkgRoutes: Record<string, Handler> = {
    'bmkg/gempa': wrap(gempa),
    'bmkg/gempa-terkini': wrap(gempaTerkini),
    'bmkg/gempa-dirasakan': wrap(gempaDirasakan),
    'bmkg/gempa-tsunami': wrap(gempaTsunami),
    'bmkg/berita': wrap(berita),
    'bmkg/cuaca': wrap(cuaca)
};
