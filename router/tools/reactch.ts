/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * React Channel WhatsApp — kirim reaksi emoji ke postingan WhatsApp Channel
 * Creator: AyakaSync (t.me/AyakaSync)
 * RestApis: ayakasync-am.my.id
 * Note: Semua request lewat server Ayaka (pemanggil pakai API key amk_ milik user).
 *       Provider upstream: api-cloud.my.id (dipanggil dari server, key upstream tidak pernah dikirim ke client).
 *       Isi env APICLOUD_API_KEY (API key api-cloud.my.id) untuk kuota lebih besar & membuka v3/v4.
 *       Tanpa key: v2 tetap jalan dengan kuota free (50 request/hari per IP server).
 *
 * Endpoint:
 *   GET /api/v1/tools/reactch     ?url=<link postingan>&emoji=👍,🔥  (v2, plan Free ke atas di upstream)
 *   GET /api/v1/tools/reactch-v3  ?url=...&emoji=...                  (v3, butuh key upstream Enterprise)
 *   GET /api/v1/tools/reactch-v4  ?url=...&emoji=...                  (v4, butuh key upstream Pro ke atas)
 *   Parameter alias: link (= url), reaction (= emoji). Opsional: version=v2|v3|v4 di /tools/reactch
 */
import { Request, Response } from '../_types';

const CREATOR = 'AyakaSync';
const CHANNEL = 'https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o';
const UPSTREAM = 'https://api-cloud.my.id';
const UA = 'Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36';
const LINK_RE = /(?:https?:\/\/)?(?:www\.)?whatsapp\.com\/channel\/([A-Za-z0-9_-]+)\/([A-Za-z0-9_-]+)/i;
const MAX_EMOJI = 10;

const VERSIONS: Record<string, { endpoint: string; plan: string }> = {
    v2: { endpoint: '/tools/rchv2', plan: 'Free' },
    v3: { endpoint: '/tools/reactch-v3', plan: 'Enterprise' },
    v4: { endpoint: '/tools/reactch-v4', plan: 'Pro' }
};

type Handler = (req: Request, res: Response) => any;

const upstreamKey = () => String(process.env.APICLOUD_API_KEY || '').trim();

const fail = (res: Response, code: number, message: string, extra: Record<string, any> = {}) =>
    res.status(code).json({ status: false, creator: CREATOR, channel: CHANNEL, message, ...extra });

const pick = (req: Request, ...keys: string[]) => {
    for (const k of keys) {
        const v = req.body?.[k] ?? req.query?.[k];
        if (v !== undefined && v !== null && String(v).trim() !== '') return v;
    }
    return undefined;
};

export function extractChannelLink(input: any) {
    const m = String(input || '').match(LINK_RE);
    return m ? `https://whatsapp.com/channel/${m[1]}/${m[2]}` : null;
}

export function normalizeEmoji(input: any) {
    const raw = Array.isArray(input) ? input.map(String) : String(input ?? '').split(/[,\s]+/);
    const list = raw.map(s => s.trim()).filter(Boolean);
    return list.length ? list : ['👍'];
}

function resolveVersion(v: any) {
    let k = String(v ?? 'v2').trim().toLowerCase();
    if (/^[234]$/.test(k)) k = 'v' + k;
    return VERSIONS[k] ? k : null;
}

const num = (...vals: any[]) => {
    for (const v of vals) {
        if (v === undefined || v === null || v === '') continue;
        const n = Number(v);
        if (Number.isFinite(n)) return n;
    }
    return null;
};

function makeHandler(fixedVersion?: string): Handler {
    return async (req, res) => {
        const version = fixedVersion || resolveVersion(pick(req, 'version', 'v') ?? 'v2');
        if (!version) return fail(res, 400, "Parameter 'version' tidak valid. Pilih v2, v3, atau v4.");

        const rawLink = pick(req, 'url', 'link');
        if (!rawLink) return fail(res, 400, "Parameter 'url' diperlukan (link postingan WhatsApp Channel).");
        const link = extractChannelLink(rawLink);
        if (!link) return fail(res, 400, 'Link postingan channel tidak valid. Format: https://whatsapp.com/channel/<channel-id>/<post-id>');

        const emojis = normalizeEmoji(pick(req, 'emoji', 'reaction', 'react'));
        if (emojis.length > MAX_EMOJI) return fail(res, 400, `Maksimal ${MAX_EMOJI} emoji sekali kirim.`);
        const emojiText = emojis.join(',');

        const key = upstreamKey();
        if (version !== 'v2' && !key) {
            return fail(res, 503, `Endpoint ${version} butuh APICLOUD_API_KEY plan ${VERSIONS[version].plan} di server Ayaka (belum diatur). Pakai /tools/reactch (v2).`);
        }

        const info = VERSIONS[version];
        const u = new URL(info.endpoint, UPSTREAM);
        const params: Record<string, string> = version === 'v2'
            ? { link, emoji: emojiText }
            : version === 'v3'
                ? { url: link, reaction: emojiText, link, emoji: emojiText }
                : { url: link, reaction: emojiText };
        if (key) params.apikey = key;
        for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);

        const headers: Record<string, string> = { Accept: 'application/json', 'User-Agent': UA };
        if (key) headers['X-API-Key'] = key;

        let r: globalThis.Response;
        try {
            r = await fetch(u, { headers, signal: AbortSignal.timeout(45000) });
        } catch (e: any) {
            return fail(res, e?.name === 'TimeoutError' ? 504 : 502, e?.name === 'TimeoutError' ? 'Timeout saat mengirim reaksi' : 'Gagal menghubungi server reaksi');
        }

        let data: any = null;
        try { data = JSON.parse(await r.text()); } catch { data = null; }
        if (!data || typeof data !== 'object') return fail(res, 502, `Respon server reaksi tidak terbaca (HTTP ${r.status})`);

        if (!r.ok || data.status === false) {
            const msg = String(data.error || data.message || `HTTP ${r.status}`);
            const code = r.status === 429 || /limit|quota|kuota/i.test(msg) ? 429
                : r.status === 401 || r.status === 403 ? 503
                    : r.status >= 400 && r.status < 500 ? 400 : 502;
            // Jangan bocorkan info pricing / apikey upstream ke client
            const clean = code === 503 ? `Endpoint ${version} belum tersedia di server Ayaka (plan upstream tidak mencukupi).`
                : code === 429 ? 'Kuota harian reaksi server sedang habis, coba lagi setelah 00:00 WITA.'
                    : msg.replace(/api-cloud\.my\.id/gi, 'server').replace(/\/pricing/gi, '').trim();
            return fail(res, code, clean || 'Gagal mengirim reaksi');
        }

        const result = data.result && typeof data.result === 'object' ? data.result
            : data.data && typeof data.data === 'object' ? data.data : {};
        const sukses = num(result.sukses, result.success, result.berhasil, result.terkirim, result.sent, result.count);
        const total = num(result.total, result.jumlah);
        const emojiOut = [result.emoji, result.emojis, result.reactions].find((x: any) => Array.isArray(x) && x.length);

        return res.status(200).json({
            status: true,
            creator: CREATOR,
            channel: CHANNEL,
            message: String(result.message || data.message || 'Reaksi berhasil dikirim'),
            result: {
                version,
                link: result.link || result.url || link,
                emoji: emojiOut ? emojiOut.map(String) : emojis,
                total,
                sukses,
                gagal: sukses !== null && total !== null ? Math.max(0, total - sukses) : null
            }
        });
    };
}

export const reactchRoutes: Record<string, Handler> = {
    'reactch': makeHandler(),
    'reactch-v3': makeHandler('v3'),
    'reactch-v4': makeHandler('v4')
};

export default reactchRoutes.reactch;
