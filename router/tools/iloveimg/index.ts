/*
 * Ayaka Motion Rest Api | ayakasync.biz.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * iLoveIMG Upscale — AI upscale gambar 2x / 4x (anonim, tanpa login), diproses server Ayaka sendiri
 * Scraper: ayashiiiyo — gist.github.com/ayashiiiyo/6f4cf47ece7d234d1dfcd3a1833c36dd (iloveimg.mjs + iloveimg.check.mjs)
 * Tes modul: node router/tools/iloveimg/iloveimg.check.mjs [--live]
 */
import { CREATOR, CHANNEL, q, getBuffer, sendImage, Handler } from '../../_ayaka';
// @ts-ignore modul ESM tanpa tipe
import * as ilv from './iloveimg.mjs';

const SCRAPER = 'ayashiiiyo';
const MAX = 6 * 1024 * 1024;

const fail = (res: any, code: number, message: string) => res.status(code).json({ status: false, creator: CREATOR, channel: CHANNEL, source: 'https://www.iloveimg.com', message });

async function inputOf(req: any): Promise<Buffer> {
    const b64 = q(req, 'file', 'base64');
    if (b64 && !/^https?:\/\//i.test(b64)) {
        const m = b64.match(/^data:[^,]*;base64,(.*)$/s);
        const buf = Buffer.from((m ? m[1] : b64).replace(/\s+/g, ''), 'base64');
        if (buf.length < 100) throw Object.assign(new Error("Parameter 'file' bukan base64 gambar yang valid"), { http: 400 });
        return buf;
    }
    const url = q(req, 'url', 'image', 'img', 'link');
    if (!url) throw Object.assign(new Error("Parameter 'url' (link gambar) atau 'file' (base64 via POST JSON) wajib diisi"), { http: 400 });
    if (!/^https?:\/\//i.test(url)) throw Object.assign(new Error("Parameter 'url' harus diawali http:// atau https://"), { http: 400 });
    try { return await getBuffer(url, {}, 20 * 1024 * 1024); }
    catch { throw Object.assign(new Error('Gagal mengambil gambar dari link (pastikan link gambar langsung dan bisa diakses publik)'), { http: 400 }); }
}

// GET/POST /tools/iloveimg?url=<gambar>&scale=2|4&tier=standard|advanced&type=image|json
const upscale: Handler = async (req, res) => {
    try {
        const s = (q(req, 'scale') || '2').replace(/x$/i, '');
        if (!['2', '4'].includes(s)) return fail(res, 400, "Parameter 'scale' harus 2 atau 4");
        const tier = (q(req, 'tier') || 'standard').toLowerCase();
        if (!['standard', 'advanced'].includes(tier)) return fail(res, 400, "Parameter 'tier' harus standard atau advanced");
        const type = (q(req, 'type', 'output') || 'image').toLowerCase();
        if (!['image', 'json'].includes(type)) return fail(res, 400, "Parameter 'type' harus image atau json");
        const buf = await inputOf(req);
        const src = ilv.sniffImage(buf);
        if (!/^image\/(jpeg|png|webp|gif)$/.test(src.mime)) return fail(res, 400, 'File bukan gambar JPG / PNG / WebP / GIF');
        if (buf.length > MAX) return fail(res, 400, 'Ukuran gambar maksimal 6 MB (batas iLoveIMG)');
        const t0 = Date.now();
        const r = await ilv.upscale(buf, { scale: Number(s), tier, timeoutMs: 50000, retries: 3 });
        const info = {
            scale: r.scale, tier: r.tier,
            original: { mime: src.mime, width: src.width, height: src.height, bytes: buf.length },
            result: { mime: r.mime, width: r.width, height: r.height, bytes: r.bytes },
            duration_ms: Date.now() - t0, scraper: SCRAPER
        };
        if (type === 'json') {
            return res.status(200).json({ status: true, creator: CREATOR, channel: CHANNEL, message: `Gambar berhasil di-upscale ${r.scale}x`, source: 'https://www.iloveimg.com/upscale-image', result: { ...info, image: `data:${r.mime};base64,${r.buffer.toString('base64')}` } });
        }
        res.set({ 'X-Original-Size': `${src.width ?? '?'}x${src.height ?? '?'}`, 'X-Result-Size': `${r.width ?? '?'}x${r.height ?? '?'}`, 'X-Scale': String(r.scale), 'Content-Disposition': `inline; filename="ayaka-upscale-${r.scale}x.${r.ext}"` });
        return sendImage(res, r.buffer, r.mime);
    } catch (e: any) {
        if (e?.http) return fail(res, e.http, e.message);
        if (e instanceof RangeError || e instanceof TypeError) return fail(res, 400, e.message);
        if (e?.code === 'limit_exceeded' || e?.status === 403 || e?.status === 429) return fail(res, 429, tierMsg(e));
        if (e?.code === 'timeout') return fail(res, 504, 'iLoveIMG terlalu lama memproses gambar, coba lagi atau pakai gambar yang lebih kecil');
        return fail(res, 502, 'Gagal upscale gambar di iLoveIMG: ' + (e?.message || 'unknown error'));
    }
};
const tierMsg = (e: any) => e?.code === 'limit_exceeded'
    ? 'Kuota gratis iLoveIMG untuk tier ini sudah habis (tier advanced kuotanya sangat terbatas). Coba tier=standard atau ulangi nanti.'
    : 'iLoveIMG sedang membatasi permintaan, coba lagi beberapa saat';

export const iloveimgRoutes: Record<string, Handler> = { iloveimg: upscale };
