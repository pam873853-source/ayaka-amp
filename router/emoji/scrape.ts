/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Endpoint emoji (padanan /api/emoji BetaBotz) — gambar emoji per vendor dari CDN open-source
 * (emoji-datasource, Noto, Fluent UI) + Emoji Kitchen (emojimix).
 */
import axios from 'axios';
import { q, wrap, bad, Handler, getBuffer, getJson, sendImage, ok, proxy } from '../_ayaka';

const firstEmoji = (s: string) => {
    const seg = (Intl as any).Segmenter ? [...new (Intl as any).Segmenter('en', { granularity: 'grapheme' }).segment(s)].map((x: any) => x.segment) : [...s];
    return seg.filter((x: string) => /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(x));
};
const hex = (e: string, keepFe0f = false) => [...e].map(c => c.codePointAt(0)!.toString(16)).filter(h => keepFe0f || h !== 'fe0f').join('-');
const need = (req: any) => {
    const e = firstEmoji(q(req, 'emoji', 'text'))[0];
    if (!e) throw bad("Parameter 'emoji' wajib diisi dengan emoji, contoh: 😀");
    return e;
};
const DS = (v: string) => (e: string) => [hex(e), hex(e, true)].map(h => `https://cdn.jsdelivr.net/npm/emoji-datasource-${v}@15.1.2/img/${v}/64/${h}.png`);
const VENDORS: Record<string, (e: string) => string[] | Promise<string[]>> = {
    apple: DS('apple'), google: DS('google'), twitter: DS('twitter'), facebook: DS('facebook'),
    noto: e => [`https://fonts.gstatic.com/s/e/notoemoji/latest/${hex(e).replace(/-/g, '_')}/512.webp`],
    'noto-animated': e => [`https://fonts.gstatic.com/s/e/notoemoji/latest/${hex(e).replace(/-/g, '_')}/512.gif`],
    microsoft: async e => {
        const list: any[] = await getJson('https://cdn.jsdelivr.net/npm/emojibase-data@15/en/data.json', 24 * 3600e3);
        const h = hex(e).toUpperCase();
        const it = list.find(x => x.hexcode === h || x.hexcode.replace(/-FE0F/g, '') === h);
        if (!it) return [];
        const name = it.label.charAt(0).toUpperCase() + it.label.slice(1);
        const file = it.label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
        return [`https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/${encodeURIComponent(name)}/3D/${file}_3d.png`];
    }
};
const MIME: Record<string, string> = { png: 'image/png', gif: 'image/gif', webp: 'image/webp' };

const vendor = (v: string): Handler => wrap(async (req, res) => {
    const e = need(req);
    for (const u of await VENDORS[v](e)) {
        try { const buf = await getBuffer(u); return sendImage(res, buf, MIME[u.split('.').pop()!] || 'image/png'); } catch { }
    }
    throw bad(`Emoji ${e} tidak tersedia untuk vendor ${v}`);
});

// Emoji Kitchen (Gboard) — kunci web publik milik Google untuk Emoji Kitchen
const TENOR = 'https://tenor.googleapis.com/v2/featured';
const emojimix: Handler = wrap(async (req, res) => {
    let list = firstEmoji(q(req, 'emoji1') + q(req, 'emoji2'));
    if (list.length < 2) list = firstEmoji(q(req, 'emoji', 'text'));
    if (list.length < 2) throw bad("Parameter 'emoji1' dan 'emoji2' wajib diisi, contoh: emoji1=😀&emoji2=😍");
    const { data } = await axios.get(TENOR, { timeout: 15000, params: {
        key: 'AIzaSyAyimkuYQYF_FXVALexPuGQctUWRURdCYQ', client_key: 'emoji_kitchen_funbox', q: `${list[0]}_${list[1]}`,
        collection: 'emoji_kitchen_v6', contentfilter: 'high', media_filter: 'png_transparent', component: 'proactive' } });
    const r = data?.results?.[0];
    const url = r?.media_formats?.png_transparent?.url || r?.url;
    if (!url) throw bad(`Kombinasi ${list[0]} + ${list[1]} tidak tersedia di Emoji Kitchen`);
    if (q(req, 'json')) return ok(res, { emoji1: list[0], emoji2: list[1], url: proxy(req, url) });
    return sendImage(res, await getBuffer(url));
});

export const emojiRoutes: Record<string, Handler> = {
    ...Object.fromEntries(Object.keys(VENDORS).map(v => [v, vendor(v)])),
    emojimix
};
