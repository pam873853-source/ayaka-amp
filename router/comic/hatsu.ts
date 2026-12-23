/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Hatsu Komik (home, featured, rilis baru, update, project, genre, cari, katalog, detail, chapter, baca)
 * Creator: AyakaSync (t.me/AyakaSync)
 * RestApis: ayakasync-am.my.id
 * Base: https://new.hatsu.to
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Note: data diambil dari API publik Hatsu. Semua gambar (cover, background, halaman chapter)
 *       dilewatkan server Ayaka sendiri: <baseUrl>/download/proxy?t=...&apikey=<api key kamu>.
 */
import { Request, Response } from '../_types';
import { CREATOR, CHANNEL, q, proxy } from '../_ayaka';

type Handler = (req: Request, res: Response) => any;

const SITE = 'https://new.hatsu.to';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const err = (status: number, message: string) => Object.assign(new Error(message), { status });
const fail = (res: Response, code: number, message: string) =>
    res.status(code).json({ status: false, creator: CREATOR, channel: CHANNEL, message });
const send = (res: Response, result: any) =>
    res.status(200).json({ status: true, creator: CREATOR, channel: CHANNEL, message: 'Sukses', result });
const wrap = (fn: Handler): Handler => async (req, res) => {
    try { return await fn(req, res); }
    catch (e: any) { return fail(res, Number(e?.status) || (e?.name === 'TimeoutError' ? 504 : 502), e?.message || 'Gagal mengambil data Hatsu'); }
};

const cache = new Map<string, { t: number; v: any }>();
async function api(path: string, query: Record<string, any> = {}, ttl = 0) {
    const url = new URL(SITE + path);
    for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
    const key = url.toString();
    const c = cache.get(key);
    if (ttl && c && Date.now() - c.t < ttl) return c.v;
    let r: globalThis.Response;
    try { r = await fetch(key, { headers: { 'User-Agent': UA, Accept: 'application/json', Referer: SITE + '/' }, signal: AbortSignal.timeout(20000) }); }
    catch (e: any) { throw err(e?.name === 'TimeoutError' ? 504 : 502, 'Hatsu tidak terjangkau'); }
    let body: any = null;
    try { body = await r.json(); } catch { throw err(502, 'Respons Hatsu bukan JSON'); }
    if (!body || body.success !== true) {
        if (body?.code === 404 || r.status === 404) throw err(404, body?.message || 'Tidak ditemukan');
        throw err(502, body?.message || 'Permintaan Hatsu gagal');
    }
    if (ttl) cache.set(key, { t: Date.now(), v: body.data });
    return body.data;
}

const text = (html: any) => {
    if (!html) return null;
    const s = String(html).replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n').replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
        .replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{2,}/g, '\n').trim();
    return s || null;
};
const img = (req: Request, u: any) => (u ? proxy(req, String(u), SITE + '/') : null);
const genreList = (list: any) => (Array.isArray(list) ? list.map((g: any) => ({ name: g.name, slug: g.slug })) : []);
const chapterRef = (c: any) => (c ? { id: c.id || null, number: c.number ?? null, title: c.title || null, slug: c.slug || null, createdAt: c.createdAt || null } : null);

function card(req: Request, item: any) {
    if (!item) return null;
    const m = item.manga || item;
    const meta = m.metadata || item.metadata || {};
    return {
        id: m.id || null,
        slug: m.slug,
        title: m.title,
        url: `${SITE}/manga/${m.slug}`,
        cover: img(req, m.featuredImage),
        type: m.type || null,
        status: m.status || null,
        isAdult: m.isAdult ?? null,
        score: meta.score ?? item.score ?? null,
        views: meta.views ?? null,
        genres: genreList(meta.genre || item.genre),
        latestChapter: Array.isArray(m.chapter) && m.chapter.length ? chapterRef(m.chapter[0]) : null,
        chaptersCount: m.chaptersCount ?? null,
        createdAt: m.createdAt || null,
        updatedAt: m.updatedAt || m.lastUpdated || null
    };
}
const cards = (req: Request, list: any) => (Array.isArray(list) ? list.map((x: any) => card(req, x)).filter(Boolean) : []);

const pageNum = (v: string, def = 1) => { const n = parseInt(v, 10); return Number.isFinite(n) && n > 0 ? Math.min(n, 1000) : def; };
const limitNum = (v: string, def: number) => { const n = parseInt(v, 10); return Number.isFinite(n) && n > 0 ? Math.min(n, 50) : def; };
const needQuery = (v: string) => { if (v.length < 3) throw err(400, "Parameter 'q' minimal 3 karakter"); return v; };

async function allGenres() {
    const d = await api('/api/user/genres', {}, 6 * 3600e3);
    return (d?.allGenres || []).map((g: any) => ({ id: g.id, name: g.name, slug: g.slug, count: g.count ?? null, url: `${SITE}/genre/${g.slug}` }));
}
const featured = async (req: Request) => cards(req, await api('/api/public/manga/featured', {}, 300e3));
const newReleases = async (req: Request) => cards(req, await api('/api/public/manga/new', {}, 300e3));
const updated = async (req: Request) => cards(req, await api('/api/public/manga/updated', {}, 300e3));
async function project(req: Request, limit = 12) {
    const d = await api('/api/public/manga/project', { layout: 'vertical', limit }, 300e3);
    return { total: d?.total ?? null, items: cards(req, d?.project) };
}

function slugOf(input: string) {
    const raw = String(input || '').trim();
    if (!raw) throw err(400, "Parameter 'slug' atau 'url' wajib diisi");
    if (/^https?:\/\//i.test(raw) && !/^https?:\/\/([a-z0-9-]+\.)*hatsu\.(to|id)\//i.test(raw)) throw err(400, 'Link harus dari hatsu.to');
    const m = raw.match(/\/manga\/([^/?#]+)/);
    const slug = (m ? m[1] : raw).replace(/^\/+|\/+$/g, '');
    if (!slug || /[/?#]/.test(slug)) throw err(400, 'Slug komik tidak valid');
    try { return decodeURIComponent(slug); } catch { return slug; }
}
const chapterOf = (input: string, url: string) => {
    const fromUrl = url.match(/\/chapter-([^/?#]+)/i)?.[1];
    const v = String(input || fromUrl || '').replace(/^chapter-/i, '').trim();
    if (!v) throw err(400, "Parameter 'chapter' wajib diisi (contoh: 1)");
    if (!/^[\w.-]+$/.test(v)) throw err(400, 'Nomor chapter tidak valid');
    return v;
};

const routes: Record<string, Handler> = {
    'hatsu/home': wrap(async (req, res) => {
        const [f, n, u, p, g] = await Promise.all([featured(req), newReleases(req), updated(req), project(req, 12), allGenres()]);
        return send(res, { source: SITE, featured: f, new: n, updated: u, project: p, genres: g.slice(0, 12), totalGenres: g.length });
    }),
    'hatsu/featured': wrap(async (req, res) => { const items = await featured(req); return send(res, { total: items.length, items }); }),
    'hatsu/new': wrap(async (req, res) => { const items = await newReleases(req); return send(res, { total: items.length, items }); }),
    'hatsu/updated': wrap(async (req, res) => { const items = await updated(req); return send(res, { total: items.length, items }); }),
    'hatsu/project': wrap(async (req, res) => send(res, await project(req, limitNum(q(req, 'limit'), 12)))),
    'hatsu/genres': wrap(async (req, res) => { const items = await allGenres(); return send(res, { total: items.length, items }); }),
    'hatsu/quicksearch': wrap(async (req, res) => {
        const query = needQuery(q(req, 'q', 'query', 'text'));
        const items = cards(req, await api('/api/public/quick-search', { query }));
        return send(res, { query, total: items.length, items });
    }),
    'hatsu/search': wrap(async (req, res) => {
        const query = needQuery(q(req, 'q', 'query', 'text'));
        const page = pageNum(q(req, 'page'));
        const items = cards(req, await api('/api/public/manga/search', { q: query, page }));
        return send(res, { query, page, total: items.length, items });
    }),
    'hatsu/catalog': wrap(async (req, res) => {
        const p: Record<string, any> = { page: pageNum(q(req, 'page')) };
        const query = q(req, 'q', 'query');
        if (query.length >= 3) p.query = query;
        const genre = q(req, 'genre');
        if (genre) {
            const w = genre.toLowerCase();
            const found = (await allGenres()).find((g: any) => g.slug === w || g.id === genre || String(g.name).toLowerCase() === w);
            if (!found) throw err(404, `Genre tidak ditemukan: ${genre}`);
            p.genre = found.id;
        }
        for (const k of ['author', 'artist', 'yearFrom', 'yearTo', 'sortBy', 'sort']) { const v = q(req, k, k.toLowerCase()); if (v) p[k] = v; }
        for (const k of ['type', 'status']) { const v = q(req, k); if (v) p[k] = v.toUpperCase(); }
        const d = await api('/api/public/library/search', p);
        return send(res, { page: p.page, total: d?.total ?? 0, items: cards(req, d?.mangas) });
    }),
    'hatsu/genre': wrap(async (req, res) => {
        const slug = q(req, 'slug', 'genre').toLowerCase();
        if (!slug) throw err(400, "Parameter 'slug' wajib diisi (contoh: action)");
        const page = pageNum(q(req, 'page'));
        const type = q(req, 'type'), status = q(req, 'status');
        const d = await api('/api/public/group/genre', {
            slug, page, limit: limitNum(q(req, 'limit'), 24),
            type: type ? type.toUpperCase() : undefined, status: status ? status.toUpperCase() : undefined,
            sort: q(req, 'sort') || 'popular'
        });
        return send(res, {
            genre: d?.genre ? { name: d.genre.name, slug: d.genre.slug, description: d.genre.description || null } : null,
            page: d?.page ?? page, total: d?.total ?? 0, totalPages: d?.totalPages ?? null, items: cards(req, d?.items)
        });
    }),
    'hatsu/detail': wrap(async (req, res) => {
        const slug = slugOf(q(req, 'slug', 'url'));
        const d = await api(`/api/public/manga/${encodeURIComponent(slug)}`);
        const meta = d.metadata || {};
        const list = d.chapters?.chapters || [];
        return send(res, {
            id: d.id, slug: d.slug, title: d.title, url: `${SITE}/manga/${d.slug}`,
            synopsis: text(d.description), cover: img(req, d.featuredImage), background: img(req, d.backgroundImage),
            type: d.type || null, status: d.status || null, isProject: d.isProject ?? null, isAdult: d.isAdult ?? null,
            alternateTitles: meta.alternateTitles || [], genres: genreList(meta.genre),
            authors: (meta.author || []).map((x: any) => ({ name: x.name, slug: x.slug })),
            artists: (meta.artist || []).map((x: any) => ({ name: x.name, slug: x.slug })),
            score: meta.score ?? null, views: meta.views ?? null, rank: meta.rank ?? null,
            chaptersCount: d.chaptersCount ?? list.length,
            firstChapter: chapterRef(d.firstChapter), latestChapter: chapterRef(d.latestChapter),
            chapters: list.map(chapterRef), createdAt: d.createdAt || null, updatedAt: d.updatedAt || d.lastUpdated || null
        });
    }),
    'hatsu/chapters': wrap(async (req, res) => {
        const slug = slugOf(q(req, 'slug', 'url'));
        const d = await api(`/api/public/manga/${encodeURIComponent(slug)}/chapter`, { all: true });
        const items = (d?.chapters || []).map(chapterRef);
        return send(res, { slug, total: items.length, items });
    }),
    'hatsu/chapter': wrap(async (req, res) => {
        const url = q(req, 'url');
        const slug = slugOf(q(req, 'slug') || url);
        const num = chapterOf(q(req, 'chapter', 'number', 'ch'), url);
        const d = await api(`/api/public/chapter/${encodeURIComponent(num)}`, { mangaSlug: slug });
        const pages = (d.medias || []).slice().sort((a: any, b: any) => (a.pageNumber || 0) - (b.pageNumber || 0))
            .map((m: any, i: number) => ({ page: m.pageNumber ?? i + 1, image: img(req, m.filePath) }));
        return send(res, {
            id: d.id, slug: d.slug, title: d.title, number: d.number, url: `${SITE}/manga/${slug}/chapter-${d.number}`,
            manga: d.manga ? { id: d.manga.id, slug: d.manga.slug, title: d.manga.title, cover: img(req, d.manga.featuredImage), isAdult: d.manga.isAdult ?? null } : null,
            isAdult: d.isAdult ?? null, totalPages: pages.length, pages,
            prevChapter: chapterRef(d.prevChapter), nextChapter: chapterRef(d.nextChapter),
            createdAt: d.createdAt || null, updatedAt: d.updatedAt || null
        });
    })
};

export const hatsuRoutes = routes;
