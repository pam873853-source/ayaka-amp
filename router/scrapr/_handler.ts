/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Handler umum untuk endpoint hasil pindahan scrapr (github.com/coflyn/scrapr, MIT)
 * - Coba provider satu per satu (urutan = hasil uji coba), berhenti di provider pertama yang sukses
 * - Param opsional "method" untuk memaksa satu provider
 */
import { Request, Response } from '../_types';

export type Scraper = (url: string) => Promise<any>;
export type ProviderMap = Record<string, any>;

const PER_PROVIDER_MS = 25000;
const TOTAL_MS = 52000;

const fnOf = (m: any): Scraper | null => {
    if (typeof m === 'function') return m;
    if (m && typeof m.scrape === 'function') return m.scrape;
    if (m && typeof m.default === 'function') return m.default;
    if (m && m.default && typeof m.default.scrape === 'function') return m.default.scrape;
    return null;
};

function withTimeout<T>(p: Promise<T>, ms: number, name: string): Promise<T> {
    let t: any;
    return Promise.race([
        p.finally(() => clearTimeout(t)),
        new Promise<T>((_, rej) => { t = setTimeout(() => rej(new Error(`${name}: timeout ${Math.round(ms / 1000)}s`)), ms); }),
    ]);
}

export function scraprRoute(opts: { name: string; providers: ProviderMap; hosts?: RegExp; param?: string }) {
    const order = Object.keys(opts.providers);
    const param = opts.param || 'url';
    return async function handler(req: Request, res: Response) {
        const url = String(req.query[param] || req.body?.[param] || '').trim();
        if (!url) return res.status(400).json({ status: false, message: `Parameter '${param}' diperlukan.` });
        if (!/^https?:\/\//i.test(url)) return res.status(400).json({ status: false, message: 'URL harus diawali http:// atau https://' });
        if (opts.hosts && !opts.hosts.test(url)) return res.status(400).json({ status: false, message: `URL bukan link ${opts.name} yang didukung.` });

        const want = String(req.query.method || req.body?.method || '').trim().toLowerCase();
        if (want && !order.includes(want)) {
            return res.status(400).json({ status: false, message: `method tidak dikenal. Pilihan: ${order.join(', ')}` });
        }
        const list = want ? [want] : order;

        const started = Date.now();
        const errors: string[] = [];
        for (const name of list) {
            const left = TOTAL_MS - (Date.now() - started);
            if (left < 3000) { errors.push(`${name}: dilewati (waktu habis)`); break; }
            const fn = fnOf(opts.providers[name]);
            if (!fn) { errors.push(`${name}: tidak tersedia`); continue; }
            try {
                const r: any = await withTimeout(Promise.resolve(fn(url)), Math.min(PER_PROVIDER_MS, left), name);
                if (r && r.status && r.result) {
                    return res.json({ status: true, message: `Berhasil (${opts.name} via ${name})`, result: { provider: name, ...r.result } });
                }
                errors.push(`${name}: ${r?.message || 'gagal'}`);
            } catch (e: any) {
                errors.push(`${name}: ${e?.message || String(e)}`);
            }
        }
        return res.status(502).json({ status: false, message: `Gagal mengambil data ${opts.name}. ${errors.join(' | ')}` });
    };
}
