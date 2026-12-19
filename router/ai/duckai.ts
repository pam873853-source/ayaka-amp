/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Duck AI (DuckDuckGo)
 * Creator: t.me/OlpiEditz
 * RestApis: ayakasync-am.my.id
 * Note: Fast Response Dengan Bypass DOM
 */
import { Request, Response } from '../_types';

const BASE_URL = 'https://duck.ai';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36';
const MODELS = ['gpt-6-luna', 'claude-haiku-5-5', 'mistral-small-2603'];
const DEFAULT_MODEL = MODELS[0];
const MAX_ATTEMPTS = 2;
const fail = (res: Response, code: number, message: string, extra: any = {}) => res.status(code).json({ status: false, message, ...extra });

// Browser dipakai ulang selama instance serverless masih hangat (warm start lebih cepat)
let browserPromise: Promise<any> | null = null;
async function getBrowser() {
    if (browserPromise) {
        const b = await browserPromise.catch(() => null);
        if (b?.connected) return b;
        browserPromise = null;
    }
    browserPromise = (async () => {
        const puppeteer = (await import('puppeteer-core')).default;
        const chromium: any = (await import('@sparticuz/chromium')).default;
        const executablePath = process.env.CHROME_PATH || await chromium.executablePath();
        return puppeteer.launch({
            executablePath,
            headless: true,
            args: [...(process.env.CHROME_PATH ? ['--no-sandbox', '--disable-dev-shm-usage'] : chromium.args), '--disable-blink-features=AutomationControlled', `--user-agent=${UA}`],
            defaultViewport: { width: 1280, height: 800 }
        });
    })();
    return browserPromise;
}

// Dijalankan DI DALAM halaman duck.ai: selesaikan challenge x-vqd-hash-1 di iframe,
// lalu kirim chat pakai fetch browser (bypass DOM, tidak perlu ngetik di form)
async function askInPage({ prompt, model }: { prompt: string; model: string }) {
    const st = await fetch('/duckchat/v1/status', { headers: { 'x-vqd-accept': '1', 'cache-control': 'no-store' } });
    const ch = st.headers.get('x-vqd-hash-1');
    if (!ch) return { status: st.status, text: 'ERR_NO_CHALLENGE' };
    const t0 = Date.now();
    const w: any = window;
    const ifr = document.createElement('iframe');
    ifr.style.display = 'none';
    document.body.appendChild(ifr);
    const a: any = await new Promise((resolve, reject) => {
        w.__jsaCallbacks = w.__jsaCallbacks || {};
        const id = Date.now();
        w.__jsaCallbacks[id] = (e: any, r: any) => (e ? reject(e) : resolve(r));
        const s = ifr.contentDocument!.createElement('script');
        s.textContent = `try{window.parent.__jsaCallbacks[${id}](null, ${atob(ch)})}catch(e){window.parent.__jsaCallbacks[${id}](e,null)}`;
        ifr.contentDocument!.body.appendChild(s);
    });
    ifr.remove();
    const sha = async (s: string) => {
        const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
        return btoa(String.fromCharCode(...d));
    };
    const entry = (document.querySelector('script[src*="entry.duckai"]') as HTMLScriptElement | null)?.src || `${location.origin}/dist/duckai-dist/entry.duckai.js`;
    const hash = btoa(JSON.stringify({
        ...a,
        client_hashes: await Promise.all(a.client_hashes.map(sha)),
        meta: { ...(a.meta || {}), origin: location.origin, stack: `Error\nat c (${entry}:2:2219648)\nat async ${entry}:2:1839258`, duration: String(Date.now() - t0) }
    }));
    const signals = btoa(JSON.stringify({
        start: Date.now() - 3700,
        events: [{ name: 'onboarding_impression', delta: 295 }, { name: 'action', delta: 528, trusted: true }, { name: 'onboarding_finish', delta: 3617 }, { name: 'startNewChat_free', delta: 3659 }],
        end: 3665
    }));
    const html = document.documentElement;
    const r = await fetch('/duckchat/v1/chat', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            accept: 'text/event-stream',
            'x-duckai-consent-purposes': 'user-location,image-generation,web-search,url-fetch',
            'x-duckai-continuation': 'resubmit-context',
            'x-duckai-response-id': crypto.randomUUID(),
            'x-duckai-tool-approval': 'web-search',
            'x-fe-signals': signals,
            'x-fe-version': `${html.getAttribute('data-version-tag') || 'dev'}-${html.getAttribute('data-version-sha') || 'hash'}`,
            'x-vqd-hash-1': hash
        },
        body: JSON.stringify({
            model,
            messages: [{ role: 'user', content: [{ type: 'text', text: prompt }] }],
            canUseTools: true, reasoningEffort: 'none', canUseApproxLocation: null,
            canDelegateImageGeneration: null, replySuggestionsVersion: 1, canShowGreeting: false
        })
    });
    return { status: r.status, text: await r.text() };
}

function parseSSE(text: string) {
    let message = '';
    let title: string | null = null;
    let model: string | null = null;
    for (const line of text.split('\n')) {
        if (!line.startsWith('data:')) continue;
        const d = line.slice(5).trim();
        const t = d.match(/^\[CHAT_TITLE:(.*)\]$/);
        if (t) { title = t[1]; continue; }
        if (!d.startsWith('{')) continue;
        try {
            const j = JSON.parse(d);
            if (j.action === 'success' && typeof j.message === 'string') message += j.message;
            if (j.model) model = j.model;
        } catch { /* abaikan baris rusak */ }
    }
    return { message: message.trim(), title, model };
}

async function askDuck(prompt: string, model: string) {
    const browser = await getBrowser();
    let last = '';
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        // context baru = cookie/session baru (menghindari challenge karena rate limit)
        const ctx = await browser.createBrowserContext();
        try {
            const page = await ctx.newPage();
            await page.setUserAgent(UA);
            await page.setRequestInterception(true);
            page.on('request', (r: any) => (['image', 'font', 'stylesheet', 'media'].includes(r.resourceType()) ? r.abort() : r.continue()));
            await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 20000 });
            const out: any = await page.evaluate(askInPage, { prompt, model });
            if (out.status === 200) {
                const parsed = parseSSE(out.text);
                if (parsed.message) return { ...parsed, attempt };
                last = 'Jawaban kosong';
            } else {
                let type = '';
                try { type = JSON.parse(out.text).type || ''; } catch { type = String(out.text).slice(0, 80); }
                last = `HTTP ${out.status}${type ? ' ' + type : ''}`;
            }
        } catch (e: any) {
            last = e?.message || String(e);
        } finally {
            await ctx.close().catch(() => {});
        }
    }
    throw new Error(last || 'Gagal');
}

// GET /api/v1/ai/duckai?q=<pertanyaan>&model=<opsional>
export default async function duckai(req: Request, res: Response) {
    const q = String(req.query.q || req.query.text || req.body?.q || req.body?.text || '').trim();
    if (!q) return fail(res, 400, "Parameter 'q' diperlukan.");
    if (q.length > 4000) return fail(res, 400, 'Pertanyaan terlalu panjang (maks 4000 karakter).');
    const model = String(req.query.model || req.body?.model || DEFAULT_MODEL).trim();
    if (!MODELS.includes(model)) return fail(res, 400, `Model tidak tersedia. Pilihan: ${MODELS.join(', ')}`);
    const t0 = Date.now();
    try {
        const r = await askDuck(q, model);
        return res.json({
            status: true,
            message: 'Berhasil mendapatkan jawaban dari Duck AI',
            result: { prompt: q, response: r.message, title: r.title, model: r.model || model, attempt: r.attempt, duration_ms: Date.now() - t0, timestamp: new Date().toISOString() }
        });
    } catch (e: any) {
        const msg = e?.message || String(e);
        return fail(res, /418/.test(msg) ? 503 : 502, 'Gagal mengambil jawaban Duck AI: ' + msg + (/418/.test(msg) ? ' (terdeteksi bot / rate limit, coba lagi sebentar)' : ''));
    }
}
