/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Ebook BacaGratis (bacagratis.my.id) — cari ebook & detail metadata
 * Creator: AyakaSync (t.me/AyakaSync)
 * RestApis: ayakasync-am.my.id
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Note: Semua request lewat server Ayaka (API key amk_ milik user).
 *       Kunci publik Supabase diambil otomatis dari bundle JS situs (format JWT lama
 *       maupun sb_publishable_ baru), di-cache 6 jam & diperbarui otomatis bila ditolak.
 */
import axios from 'axios';
import { ok, fail, q, wrap, bad, Handler } from '../_ayaka';

const SITE = 'https://bacagratis.my.id';
const REST = 'https://bejicowolnkzvrwspwki.supabase.co/rest/v1';
const UA = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36';
const FALLBACK_KEY = 'sb_publishable_ezK0-R8nHeF9n59-6Ap3uw_MI2qFBOv';
const KEY_RE = /sb_publishable_[A-Za-z0-9_-]{20,}|eyJhbGciOi[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/;

let cached: { key: string; at: number } | null = null;

async function siteKey(force = false) {
    if (!force && cached && Date.now() - cached.at < 6 * 3600e3) return cached.key;
    let key = '';
    try {
        const { data: html } = await axios.get(SITE, { timeout: 15000, headers: { 'User-Agent': UA } });
        const scripts = [...String(html).matchAll(/src=["']([^"']+\.js)["']/g)].map((m) => new URL(m[1], SITE).href);
        for (const u of scripts) {
            try {
                const { data: js } = await axios.get(u, { timeout: 20000, responseType: 'text', headers: { 'User-Agent': UA } });
                const m = String(js).match(KEY_RE);
                if (m) { key = m[0]; break; }
            } catch { /* coba script berikutnya */ }
        }
    } catch { /* pakai kunci cadangan */ }
    cached = { key: key || FALLBACK_KEY, at: Date.now() };
    return cached.key;
}

async function supa(method: 'GET' | 'POST', path: string, opt: { params?: any; body?: any } = {}) {
    const go = async (key: string) => axios.request({
        method, url: REST + path, params: opt.params, data: opt.body, timeout: 20000,
        headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Origin: SITE, Referer: SITE + '/', 'User-Agent': UA }
    });
    try { return (await go(await siteKey())).data; }
    catch (e: any) {
        if ([401, 403].includes(e?.response?.status)) return (await go(await siteKey(true))).data;
        throw e;
    }
}

const book = (b: any) => ({
    id: b.id,
    title: b.title || '',
    slug: b.slug,
    author: b.author || '',
    description: b.description || '',
    category: b.categories ? { name: b.categories.name, slug: b.categories.slug } : null,
    cover: b.cover_url || null,
    access: b.access_type || 'free',
    featured: Boolean(b.is_featured),
    views: b.view_count ?? 0,
    allow_read_online: Boolean(b.allow_online_reading),
    allow_download: Boolean(b.allow_download),
    published_at: b.published_at || b.created_at || null,
    url: `${SITE}/ebook/${b.slug}`
});

// /search/ebook?q=laskar
const search = wrap(async (req, res) => {
    const query = q(req, 'q', 'query', 'judul');
    if (!query) throw bad('Parameter "q" wajib diisi');
    const limit = Math.max(1, Math.min(Number(q(req, 'limit')) || 20, 50));
    const data = await supa('POST', '/rpc/search_ebooks_fuzzy', { body: { query } });
    const list = (Array.isArray(data) ? data : []).filter((b: any) => b.is_visible !== false);
    return ok(res, { query, total: list.length, results: list.slice(0, limit).map(book) }, list.length ? 'Sukses' : 'Ebook tidak ditemukan');
});

// /search/ebook/detail?slug=<slug>  (atau url=https://bacagratis.my.id/ebook/<slug>)
const detail = wrap(async (req, res) => {
    let slug = q(req, 'slug', 'id');
    const url = q(req, 'url');
    if (!slug && url) slug = (url.match(/\/ebook\/([^/?#]+)/) || [])[1] || '';
    if (!slug) throw bad('Parameter "slug" (atau "url" halaman ebook) wajib diisi');
    const data = await supa('GET', '/ebooks', { params: { select: '*,categories(name,slug)', slug: `eq.${slug}`, is_visible: 'eq.true' } });
    const b = Array.isArray(data) ? data[0] : null;
    if (!b) return fail(res, 404, 'Ebook tidak ditemukan');
    return ok(res, {
        ...book(b),
        preview: { enabled: Boolean(b.preview_enabled), page_limit: b.preview_page_limit ?? null, chapter_limit: b.preview_chapter_limit ?? null },
        premium: { start_at: b.premium_start_at || null, end_at: b.premium_end_at || null, badge: Boolean(b.show_premium_badge), message: b.custom_paywall_message || null },
        status: b.published_status || null,
        created_at: b.created_at || null,
        updated_at: b.updated_at || null
    });
});

export const ebookRoutes: Record<string, Handler> = {
    'ebook': search,
    'ebook/detail': detail
};
