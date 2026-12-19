/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * CapCut Search Template
 * Creator: t.me/OlpiEditz
 * RestApis: ayakasync-am.my.id
 * Note: Cari template CapCut (video / image) langsung dari API web CapCut (signed request, tanpa proxy)
 */
import crypto from 'crypto';
import { Request, Response } from '../_types';

const fail = (res: Response, code: number, message: string) => res.status(code).json({ status: false, message });

const PATH = '/kep/api/getSimilarTemplates';
const APPVR = '5.8.0';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36';

function headers(lang: string, region: string) {
    const t = Math.floor(Date.now() / 1000);
    const sign = crypto.createHash('md5').update(`9e2c|${PATH.slice(-7)}|7|${APPVR}|${t}||11ac`).digest('hex');
    const did = '7' + Array.from({ length: 18 }, () => Math.floor(Math.random() * 10)).join('');
    return {
        'content-type': 'application/json',
        accept: 'application/json, text/plain, */*',
        'app-sdk-version': '48.0.0',
        appvr: APPVR,
        appid: '348188',
        pf: '7',
        'device-time': String(t),
        sign,
        'sign-ver': '1',
        did,
        tdid: '',
        lan: lang,
        loc: region.toLowerCase(),
        'store-country-code': region.toLowerCase(),
        'store-country-code-src': 'cdn',
        origin: 'https://www.capcut.com',
        referer: 'https://www.capcut.com/template',
        'user-agent': UA,
    };
}

const num = (v: any) => (v === undefined || v === null || v === '' ? 0 : Number(v) || 0);

function fmtDur(ms: number) {
    const s = Math.round(ms / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function mapTemplate(x: any, kind: 'video' | 'image', req: Request) {
    const sd = x.structuredData || {};
    const id = String(x.templateId || x.id || '');
    const url = id ? `https://www.capcut.com/template-detail/${id}` : null;
    const dur = num(x.templateDuration || sd.duration);
    const up = num(sd.uploadDate);
    const base = (req as any).baseUrl || 'https://ayakasync-am.my.id/api/v1';
    const key = (req as any).apiKey;
    return {
        type: kind,
        id,
        title: x.title || sd.name || '',
        description: x.titleDesc || sd.description || '',
        url,
        cover: x.coverUrl || sd.thumbnailUrl || null,
        video: x.videoUrl || sd.contentUrl || null,
        width: x.coverWidth || null,
        height: x.coverHeight || null,
        duration_ms: dur,
        duration: dur ? fmtDur(dur) : null,
        clips: sd.clipsCount ?? null,
        uses: num(x.useCount),
        likes: num(x.likeCount),
        comments: num(x.commentCount),
        upload_date: up ? new Date(up * 1000).toISOString() : null,
        download_url: url ? `${base}/download/capcut?url=${encodeURIComponent(url)}${key ? `&apikey=${encodeURIComponent(key)}` : ''}` : null,
    };
}

export default async function capcutSearch(req: Request, res: Response) {
    const q = String(req.query.q || req.query.query || req.query.keyword || req.body?.q || req.body?.keyword || '').trim();
    if (!q) return fail(res, 400, 'Parameter q (kata kunci) wajib diisi');

    const type = String(req.query.type || req.body?.type || 'video').toLowerCase();
    const tabs = type === 'image' ? ['image'] : type === 'all' || type === 'both' ? ['video', 'image'] : ['video'];
    const size = Math.min(Math.max(parseInt(String(req.query.size || req.body?.size || 10), 10) || 10, 1), 30);
    const lang = String(req.query.lang || req.body?.lang || 'en');
    const region = String(req.query.region || req.body?.region || 'US').toUpperCase();

    const payload: any = { keyword: q, tabs, language: lang, regionCode: region, size };

    let data: any = null;
    let lastErr = '';
    for (let i = 0; i < 3; i++) {
        try {
            const r = await fetch('https://www.capcut.com' + PATH, {
                method: 'POST',
                headers: headers(lang, region),
                body: JSON.stringify(payload),
                signal: AbortSignal.timeout(15000),
            });
            const j: any = await r.json().catch(() => null);
            if (r.ok && j && j.status === 1000 && j.data) { data = j.data; break; }
            lastErr = j?.message || j?.errmsg || `HTTP ${r.status}`;
        } catch (e: any) {
            lastErr = e?.message || String(e);
        }
        await new Promise((ok) => setTimeout(ok, 800));
    }
    if (!data) return fail(res, 502, `Gagal mengambil data dari CapCut: ${lastErr}`);

    const vids = (data.videoTemplateList?.videoTemplates || []).map((x: any) => mapTemplate(x, 'video', req));
    const imgs = (data.imageTemplateList?.imageTemplates || []).map((x: any) => mapTemplate(x, 'image', req));
    const templates = [...vids, ...imgs];
    if (!templates.length) return fail(res, 404, `Template untuk "${q}" tidak ditemukan`);

    res.json({
        status: true,
        message: 'Berhasil mencari template CapCut',
        result: {
            query: q,
            type: tabs.length > 1 ? 'all' : tabs[0],
            region,
            total: templates.length,
            has_more: !!(data.videoTemplateList?.hasMore || data.imageTemplateList?.hasMore),
            templates,
        },
    });
}
