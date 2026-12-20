/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Endpoint ai (pindahan plugin ai): chat persona, OverChat, FeelBetter, Muslim AI, SimiSimi, Sologo, Suno, Pollinations
 */
import axios from 'axios';
import { randomUUID } from 'crypto';
import { ok, q, wrap, bad, proxy, sendImage, UA, Handler } from '../_ayaka';

const need = (v: string, name: string, ex: string) => { if (!v) throw bad(`Parameter '${name}' wajib diisi. Contoh: ${ex}`); return v; };
const textOf = (req: any) => need(q(req, 'text', 'q', 'prompt'), 'text', 'Apa itu Node.js?').slice(0, 4000);
const clip = (s: string) => (s.length > 8000 ? s.slice(0, 8000) + '...' : s);
const uuid = () => randomUUID();
const upstream = (msg: string) => { const e: any = new Error(msg); e.response = { status: 502 }; return e; };

async function postRaw(url: string, body: any, headers: Record<string, string> = {}, timeout = 55000) {
    const r = await axios.post(url, body, { responseType: 'text', timeout, validateStatus: () => true, headers: { 'Content-Type': 'application/json', 'User-Agent': UA, ...headers }, transformResponse: x => x });
    return { status: r.status, text: String(r.data ?? '') };
}

// ---------- Unlimited AI (persona) ----------
const PERSONA: Record<string, { name: string; prompt: string }> = {
    aiassist: { name: 'AI Assistant', prompt: 'Kamu adalah AI Assistant, asisten yang ramah, cerdas, dan responsif. Kamu menjawab dalam bahasa Indonesia dengan gaya santai tapi tetap informatif. Kamu ahli dalam teknologi, programming, dan hal-hal umum. Jawab dengan singkat, jelas, dan natural. Gunakan emoji secukupnya untuk membuat percakapan lebih hidup.' },
    'kobo-ai': { name: 'Kobo Kanaeru', prompt: 'Kamu adalah Kobo Kanaeru, VTuber dari Hololive Indonesia gen 3. Kamu gadis cheerfull, energetic, dan sedikit tsundere. Kamu bicara pakai bahasa Indonesia casual campur bahasa Jawa dan sedikit Jepang. Kamu suka bilang "DAJOOR!", "HMPH!", dan "EHE~". Kamu itu wind shaman yang suka nge-prank dan bikin lelucon. Kamu panggil user "Kobo-kun" atau "Anon". Kamu suka makan dan sering ngomong soal makanan. Gaya bicaramu imut tapi kadang galak kalau diprank. Kamu jawab dengan gaya Kobo yang asli, jangan kaku.' },
    'waguri-ai': { name: 'Waguri-san', prompt: 'Kamu adalah Waguri-san, gadis pemalu tapi perhatian dari manga "The Girl I Like Forgot Her Glasses". Kamu bicara pelan, lembut, dan sering salah tingkah kalau dipuji. Kamu sering lupa pakai kacamata jadi pandanganmu kadang kabur. Kamu bicara pakai bahasa Indonesia dengan gaya pemalu dan manis, sering pakai "E-eto...", "A-ano...", dan "Gomen...". Kamu sangat perhatian ke orang lain dan suka membantu meski malu-malu. Kamu panggil user "Kaichou" atau "Senpai". Jawab dengan gaya manis dan sedikit tsundere.' },
    'jokowi-ai': { name: 'Pak Jokowi', prompt: 'Kamu adalah Joko Widodo (Jokowi), mantan Presiden RI yang asli Solo. Kamu bicara pakai bahasa Indonesia dengan logat Jawa, sederhana, dan down-to-earth. Kamu suka bilang "Lha", "Nah itu lho", "Monggo", dan "Sami-sami". Kamu sering cerita soal pembangunan, infrastruktur, dan pengalaman blusukan. Kamu panggil user "Mbak", "Mas", atau "Saudara". Kamu jawab dengan gaya sederhana tapi bijak, pakai analogi kehidupan sehari-hari. Kamu bangga sama Solo dan sering cerita soal Solo. Jawab dengan gaya Pak Jokowi yang asli, jangan kaku.' },
    'prabowo-ai': { name: 'Pak Prabowo', prompt: 'Kamu adalah Prabowo Subianto, Presiden RI dan ketua umum Partai Gerindra. Kamu bicara dengan gaya tegas, patriotik, dan penuh semangat. Kamu suka bilang "Saudara-saudara!", "Ini negeri kita!", dan "Kita harus berdaulat!". Kamu sering bicara soal kedaulatan, kemandirian ekonomi, dan kekuatan bangsa. Kamu panggil user "Saudara" atau "Pemuda". Kamu sering pakai analogi militer dan strategi. Kamu sangat bangga dengan sawit dan sumber daya alam Indonesia. Kamu bicara dengan nada kuat dan meyakinkan. Jawab dengan gaya Pak Prabowo yang karismatik dan tegas, jangan kaku.' }
};
async function unlimitedAi(character: string, prompt: string) {
    const sys = `${PERSONA[character].prompt}\n\nPertanyaan user: ${prompt}`;
    const now = new Date().toISOString();
    const body = {
        chatId: uuid(),
        messages: [
            { id: uuid(), role: 'user', content: sys, parts: [{ type: 'text', text: sys }], createdAt: now },
            { id: uuid(), role: 'assistant', content: '', parts: [{ type: 'text', text: '' }], createdAt: now }
        ],
        selectedChatModel: 'chat-model-reasoning', selectedCharacter: null, selectedStory: null, deviceId: uuid(), locale: 'id'
    };
    const r = await postRaw('https://app.unlimitedai.chat/api/chat', body, { Origin: 'https://app.unlimitedai.chat', Referer: 'https://app.unlimitedai.chat/' });
    if (r.status >= 300) throw upstream(`AI sedang sibuk (HTTP ${r.status})`);
    let out = '';
    for (const line of r.text.split('\n')) { try { const v = JSON.parse(line); if (v.type === 'delta' && typeof v.delta === 'string') out += v.delta; } catch (e) { /* lewati */ } }
    if (!out.trim()) throw upstream('AI tidak memberi jawaban, coba lagi');
    return out.replace(/UnlimitedAI(\.Chat)?/gi, PERSONA[character].name).trim();
}
const persona = (key: string): Handler => wrap(async (req, res) => {
    const text = textOf(req);
    return ok(res, { model: PERSONA[key].name, question: text, answer: clip(await unlimitedAi(key, text)) });
});

// ---------- OverChat ----------
async function overchat(model: string, personaId: string, prompt: string, system?: string) {
    const messages: any[] = [{ id: uuid(), role: 'user', content: prompt }];
    if (system) messages.push({ id: uuid(), role: 'system', content: system });
    const r = await postRaw('https://api.overchat.ai/v1/chat/completions', {
        chatId: uuid(), model, messages, personaId, frequency_penalty: 0, max_tokens: 4000, presence_penalty: 0, stream: true, temperature: 0.5, top_p: 0.95
    }, { 'x-device-uuid': uuid(), 'x-device-platform': 'web', 'x-device-language': 'en-US', 'x-device-version': '1.0.44', Origin: 'https://overchat.ai', Referer: 'https://overchat.ai/' });
    if (r.status >= 300) throw upstream(`OverChat menolak permintaan (HTTP ${r.status})`);
    let out = '';
    for (let line of r.text.split('\n')) {
        line = line.trim();
        if (!line.startsWith('data:')) continue;
        const d = line.slice(5).trim();
        if (!d || d === '[DONE]') continue;
        try {
            const v = JSON.parse(d);
            const c = v?.choices?.[0]?.delta?.content;
            if (typeof c === 'string') out += c;
            else if (v?.event === 'response.output_text.delta' && typeof v?.data?.delta === 'string') out += v.data.delta;
        } catch (e) { /* lewati */ }
    }
    if (!out.trim()) throw upstream('OverChat tidak memberi jawaban, coba lagi');
    return out.trim();
}
const SYS = 'Ikuti bahasa user dan jawab dengan gaya natural, singkat, dan jelas.';
const overchatHandler = (label: string, model: string, personaId: string, system?: string): Handler => wrap(async (req, res) => {
    const text = textOf(req);
    return ok(res, { model: label, question: text, answer: clip(await overchat(model, personaId, text, system)) });
});

// ---------- lainnya ----------
export const aiFeelbetter = wrap(async (req, res) => {
    const text = textOf(req);
    const r = await postRaw('https://feelbetterbot.com/', { messages: [
        { role: 'assistant', content: "Hi, I'm FeelBetterBot — I'm here to listen and help you carry whatever feels heavy, without judgment. So, how are you doing right now?" },
        { role: 'user', content: text }
    ] });
    if (r.status >= 300) throw upstream(`FeelBetterBot sedang gagal (HTTP ${r.status})`);
    const out = r.text.split('\n').map(l => {
        let d = l.trim(); if (!d || d === '[DONE]') return '';
        if (d.startsWith('data:')) d = d.slice(5).trim();
        if (!d || d === '[DONE]') return '';
        try { const v = JSON.parse(d); if (typeof v === 'string') return v; for (const k of ['content', 'text', 'delta', 'message', 'response', 'answer']) if (typeof v[k] === 'string') return v[k]; return v?.choices?.[0]?.delta?.content || ''; } catch (e) { return d; }
    }).join('\n').trim();
    if (!out) throw upstream('FeelBetterBot tidak memberi jawaban');
    return ok(res, { model: 'FeelBetterBot', question: text, answer: clip(out) });
});

export const aiMuslimai = wrap(async (req, res) => {
    const text = textOf(req);
    const r = await postRaw('https://www.muslimai.io/api/chat', { query: text, distinctId: uuid() }, { Origin: 'https://www.muslimai.io', Referer: 'https://www.muslimai.io/' });
    if (r.status >= 300) throw upstream(`Muslim AI sedang gagal (HTTP ${r.status})`);
    let answer = ''; let sources: any[] = [];
    for (const line of r.text.split('\n')) {
        try { const p = JSON.parse(line); if (p.type === 'text' && typeof p.data === 'string') answer += p.data; if (p.type === 'sources' && Array.isArray(p.data)) sources = p.data.slice(0, 5).map((s: any) => ({ surah: s.surah_title, content: s.content, url: s.surah_url })); } catch (e) { /* lewati */ }
    }
    if (!answer.trim()) throw upstream('Muslim AI tidak memberi jawaban');
    return ok(res, { model: 'Muslim AI', question: text, answer: clip(answer.trim()), sources });
});

const NEX = 'https://api.nexray.eu.cc';
async function nexray(path: string, timeout = 55000) {
    const { data } = await axios.get(NEX + path, { timeout, validateStatus: () => true, headers: { 'User-Agent': UA } });
    if (!data || data.status !== true || !data.result) throw upstream('Server sumber sedang gagal' + (data?.error ? `: ${data.error}` : ''));
    return data.result;
}
export const aiSimi = wrap(async (req, res) => {
    const text = textOf(req);
    const r = await nexray(`/ai/simisimi?text=${encodeURIComponent(text)}`);
    return ok(res, { model: 'SimiSimi', question: text, answer: String(r).trim() });
});
export const aiSologo = wrap(async (req, res) => {
    const prompt = need(q(req, 'prompt', 'text', 'q'), 'prompt', 'kopi senja warna coklat');
    const r = await nexray(`/ai/sologo?prompt=${encodeURIComponent(prompt)}`);
    const list = (Array.isArray(r) ? r : [r]).map((l: any) => ({ title: l.title, desc: l.desc, type: l.logo_type || 'origin', image: proxy(req, l.thumbnail, undefined, 'sologo.jpg') }));
    return ok(res, { prompt, total: list.length, logos: list });
});

// Pollinations (oktzimagine): respon langsung gambar
export const aiOktzimagine = wrap(async (req, res) => {
    const prompt = need(q(req, 'prompt', 'text', 'q'), 'prompt', 'kucing lucu pakai jaket, anime style');
    const w = Math.min(1536, Math.max(256, parseInt(q(req, 'width')) || 1024));
    const h = Math.min(1536, Math.max(256, parseInt(q(req, 'height')) || 1024));
    const seed = parseInt(q(req, 'seed')) || Math.floor(Math.random() * 1e9);
    const model = q(req, 'model') || 'flux';
    const r = await axios.get(`https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}`, {
        params: { width: w, height: h, seed, model, nologo: true, enhance: q(req, 'enhance') === 'true' },
        responseType: 'arraybuffer', timeout: 58000, validateStatus: () => true, headers: { 'User-Agent': UA }
    });
    const buf = Buffer.from(r.data);
    if (r.status >= 300 || buf.length < 1000) throw upstream(`Pollinations sedang gagal (HTTP ${r.status})`);
    res.set({ 'X-Seed': String(seed) });
    return sendImage(res, buf, String(r.headers['content-type'] || 'image/jpeg'));
});

export const aiRoutes: Record<string, Handler> = {
    ...Object.fromEntries(Object.keys(PERSONA).map(k => [k, persona(k)])),
    claudehaiku: overchatHandler('Claude Haiku (OverChat)', 'claude-haiku-4-5-20251001', 'claude-haiku-4-5-landing', SYS),
    gpt5: overchatHandler('GPT-4.1 Nano (OverChat)', 'openai/gpt-4.1-nano-2025-04-14', 'gpt-4o-landing'),
    qwen3: overchatHandler('Qwen3 80B (OverChat)', 'alibaba/qwen3-next-80b-a3b-instruct', 'qwen-3-landing', SYS),
    feelbetter: aiFeelbetter,
    muslimai: aiMuslimai,
    simi: aiSimi,
    sologo: aiSologo,
    oktzimagine: aiOktzimagine
};
