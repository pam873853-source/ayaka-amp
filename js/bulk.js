// =======================================================
// BULK AKUN — generate akun Alight Motion Premium massal
//  • Provider email sementara akunlama.com (inbox: https://akunlama.com/inbox/<nama>)
//    alur per akun: buat email acak → /api/send-magic-link → baca inbox akunlama
//    → ambil link oobCode → /api/verify-apply → potong 1 limit
//  • Stok admin (diisi manual di halaman Admin · server: /api/db amStock*)
// =======================================================
import { showToast } from './utils.js';
import { neonDb } from './neon-client.js';
import { userAccountState, PLAN_CONFIG, applyServerUser, ensureUserLoggedInForActivation, consumeActivationLimit } from './user-session.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let maxPerClaim = 10;

// ---------- Provider email sementara ----------
const GEN_MAX = 10;                 // maks akun per sekali generate
const INBOX_TIMEOUT_MS = 90000;     // batas tunggu email magic link per akun
const INBOX_POLL_MS = 3000;
export const MAIL_PROVIDERS = {
    akunlama: {
        label: 'akunlama.com',
        domain: 'akunlama.com',
        api: 'https://akunlama.com/api',
        inboxUrl: (name) => `https://akunlama.com/inbox/${encodeURIComponent(name)}`,
        // link langsung ke email, mis. https://akunlama.com/inbox/ayakasync/message/us/02d6425e-...
        messageUrl: (name, region, key) => `https://akunlama.com/inbox/${encodeURIComponent(name)}/message/${encodeURIComponent(region)}/${encodeURIComponent(key)}`,
        async list(name) {
            const r = await fetch(`${this.api}/list?recipient=${encodeURIComponent(name)}`, { cache: 'no-store' });
            if (!r.ok) throw new Error(`Inbox akunlama error ${r.status}`);
            const j = await r.json();
            return Array.isArray(j) ? j : [];
        },
        async read(msg) {
            const { region, key } = msg?.storage || {};
            if (!region || !key) return '';
            const q = `region=${encodeURIComponent(region)}&key=${encodeURIComponent(key)}`;
            let html = '';
            try { html = await (await fetch(`${this.api}/getHtml?${q}`, { cache: 'no-store' })).text(); } catch (e) { /* fallback */ }
            if (/oobCode/i.test(html)) return html;
            try { return html + '\n' + JSON.stringify(await (await fetch(`${this.api}/getKey?${q}`, { cache: 'no-store' })).json()); } catch (e) { return html; }
        }
    }
};
let lastResults = [];

// ---------- Terminal log real-time (Bulk Akun) ----------
const TERM_MAX_LINES = 400;
const TERM_STYLE = {
    info: ['text-emerald-400', 'INFO'], warn: ['text-amber-300', 'WARN'], error: ['text-rose-400', 'ERR '],
    success: ['text-yellow-300', 'OK  '], net: ['text-sky-300', 'NET '], sys: ['text-zinc-400', 'SYS ']
};
function bulkLog(message, type = 'info') {
    const term = $('bulk-terminal-log'); if (!term) return null;
    const [cls, tag] = TERM_STYLE[type] || TERM_STYLE.info;
    const line = document.createElement('div');
    line.className = `${cls} break-words`;
    line.textContent = `[${new Date().toLocaleTimeString('id-ID', { hour12: false })}] [${tag}] ${message}`;
    const stick = term.scrollHeight - term.scrollTop - term.clientHeight < 40;
    term.appendChild(line);
    while (term.childElementCount > TERM_MAX_LINES) term.firstElementChild.remove();
    if (stick) term.scrollTop = term.scrollHeight;
    return line;
}
// perbarui baris yang sama (mis. hitungan detik menunggu inbox)
function bulkLogUpdate(line, message, type = 'info') {
    if (!line) return bulkLog(message, type);
    const [cls, tag] = TERM_STYLE[type] || TERM_STYLE.info;
    line.className = `${cls} break-words`;
    line.textContent = `[${new Date().toLocaleTimeString('id-ID', { hour12: false })}] [${tag}] ${message}`;
    return line;
}
window.clearBulkTerminal = function () {
    const term = $('bulk-terminal-log'); if (!term) return;
    term.innerHTML = '<div class="text-zinc-400">[SYSTEM] Log terminal dibersihkan. Siap memantau...</div>';
};
window.bulkCopyTerminal = function () {
    const term = $('bulk-terminal-log'); if (!term) return;
    window.copyTextValue?.([...term.children].map(d => d.textContent).join('\n'));
};

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
function randomLocal() {
    const abc = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let s = '';
    const buf = new Uint32Array(8); crypto.getRandomValues(buf);
    for (const n of buf) s += abc[n % abc.length];
    return 'amprem' + s.slice(0, 6);
}
// Ambil link magic (yang memuat oobCode) dari isi email
function extractMagicLink(body) {
    const txt = String(body || '').replace(/&amp;/g, '&').replace(/\\u0026/g, '&').replace(/\\\//g, '/');
    const hrefs = [...txt.matchAll(/href\s*=\s*["']([^"']+)["']/gi)].map(m => m[1]);
    const urls = [...txt.matchAll(/https?:\/\/[^\s"'<>\\]+/gi)].map(m => m[0]);
    return [...hrefs, ...urls].find(u => /oobCode/i.test(u) || /oobCode/i.test(safeDecode(u))) || null;
}
function safeDecode(u) { try { return decodeURIComponent(decodeURIComponent(u)); } catch (e) { try { return decodeURIComponent(u); } catch (e2) { return u; } } }

async function waitForMagicLink(provider, name, sentAt, onTick, tag = '') {
    const t0 = Date.now();
    const seen = new Set();
    let attempt = 0, pollLine = null;
    while (Date.now() - t0 < INBOX_TIMEOUT_MS) {
        await sleep(INBOX_POLL_MS);
        attempt++;
        const sec = Math.round((Date.now() - t0) / 1000);
        onTick?.(sec);
        let list = [];
        try { list = await provider.list(name); }
        catch (e) { bulkLog(`${tag} Gagal membaca inbox (${e.message}), coba lagi...`, 'warn'); pollLine = null; continue; }
        pollLine = bulkLogUpdate(pollLine, `${tag} GET ${provider.label}/api/list?recipient=${name} → ${list.length} email · cek #${attempt} · ${sec}s/${INBOX_TIMEOUT_MS / 1000}s`, 'net');
        // pesan terbaru dulu
        list.sort((a, b) => Number(b.timestamp || 0) - Number(a.timestamp || 0));
        for (const m of list) {
            const k = m?.storage?.key; if (!k || seen.has(k)) continue;
            const ts = Number(m.timestamp || 0) * (Number(m.timestamp) < 1e12 ? 1000 : 1);
            if (ts && ts < sentAt - 120000) { seen.add(k); continue; }
            const subj = m?.message?.headers?.subject || m?.subject || '(tanpa subjek)';
            const from = m?.message?.headers?.from || m?.sender || '';
            bulkLog(`${tag} Email masuk: "${subj}"${from ? ' dari ' + from : ''}`, 'info');
            pollLine = null;
            bulkLog(`${tag} Membaca isi email (region ${m.storage.region || '-'}, key ${String(k).slice(0, 8)}...)`, 'net');
            const link = extractMagicLink(await provider.read(m));
            if (!link) bulkLog(`${tag} Email ini tidak berisi magic link, lanjut menunggu...`, 'warn');
            if (link) {
                bulkLog(`${tag} Magic link ditemukan (oobCode terdeteksi)`, 'success');
                const oob = safeDecode(link).match(/oobCode=([a-zA-Z0-9_-]+)/i);
                return { code: oob ? oob[1] : link, region: m.storage.region || 'us', key: k };
            }
            seen.add(k);
        }
    }
    throw new Error('Email magic link tidak masuk ke inbox (timeout)');
}

async function postJson(url, body) {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(body) });
    let j = {}; try { j = await r.json(); } catch (e) { /* non-JSON */ }
    if (!r.ok || j.success === false) throw new Error(j.error || `HTTP ${r.status}`);
    return j;
}

function setProgress(lines) {
    const el = $('bulk-progress'); if (!el) return;
    if (!lines) { el.classList.add('hidden'); el.innerHTML = ''; return; }
    el.classList.remove('hidden');
    el.innerHTML = lines.map(l => `<div class="${l.cls || ''}">${esc(l.text)}</div>`).join('');
}

function generatedRow(acc, i) {
    const ok = acc.status === 'ok';
    return `
        <div class="p-4 space-y-1">
            <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                    <div class="text-[11px] font-semibold text-gray-500">Akun ${i + 1}${ok ? '' : ' · <span class=\'text-red-600\'>gagal</span>'}</div>
                    <div class="font-mono text-sm font-bold break-all">${esc(acc.email)}</div>
                </div>
                <button type="button" data-copy="${esc(acc.email)}" class="neo-btn w-9 h-9 shrink-0 text-xs flex items-center justify-center" aria-label="Salin email"><i class="fa-regular fa-copy"></i></button>
            </div>
            ${acc.inbox ? `<a href="${esc(acc.inbox)}" target="_blank" rel="noopener" class="inline-flex items-center gap-1 text-xs font-black text-emerald-700 underline underline-offset-2">Buka inbox <i class="fa-solid fa-arrow-up-right-from-square text-[10px]"></i></a>` : ''}
            ${ok ? `<div class="text-[10px] font-semibold text-gray-500">${esc(acc.package)}${acc.orderId ? ' · ' + esc(acc.orderId) : ''}</div>` : `<div class="text-[10px] font-semibold text-red-600 break-words">${esc(acc.error || 'Gagal')}</div>`}
        </div>`;
}

function renderGenerated(results, ms) {
    const ok = results.filter(r => r.status === 'ok');
    $('bulk-results-section')?.classList.remove('hidden');
    $('bulk-results-actions')?.classList.toggle('hidden', !ok.length);
    if ($('bulk-results-title')) $('bulk-results-title').textContent = `Berhasil dibuat ${ok.length} akun`;
    if ($('bulk-results-sub')) $('bulk-results-sub').textContent = ok.length === results.length ? 'Semua akun aktif Premium.' : `${results.length - ok.length} akun gagal, limitnya tidak dipotong.`;
    if ($('bulk-runtime-badge')) $('bulk-runtime-badge').textContent = ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${Math.round(ms)}ms`;
    if ($('bulk-results-list')) $('bulk-results-list').innerHTML = results.map(generatedRow).join('');
}

window.bulkCopyAll = function () {
    const ok = lastResults.filter(r => r.status === 'ok');
    if (!ok.length) return showToast('Belum ada akun untuk disalin');
    window.copyTextValue?.(ok.map(r => r.password ? `${r.email}|${r.password}` : (r.inbox ? `${r.email} | ${r.inbox}` : r.email)).join('\n'));
};
window.bulkDownloadTxt = function () {
    const ok = lastResults.filter(r => r.status === 'ok');
    if (!ok.length) return showToast('Belum ada akun untuk diunduh');
    const lines = ok.map((r, i) => r.password
        ? `${i + 1}. ${r.email}|${r.password} (${r.package || 'Premium'})`
        : `${i + 1}. ${r.email}\n   Paket : ${r.package}\n   Inbox : ${r.inbox}`);
    const blob = new Blob([`Bulk Akun Alight Motion Premium\n${new Date().toLocaleString('id-ID')}\n\n${lines.join('\n')}\n`], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `bulk-akun-${Date.now()}.txt`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};

function currentProvider() { return $('bulk-provider')?.value || 'akunlama'; }
function maxQty() { return currentProvider() === 'stock' ? maxPerClaim : GEN_MAX; }
function updateQtyHint() {
    const q = $('bulk-qty'); const n = Math.max(1, parseInt(q?.value, 10) || 1);
    if ($('bulk-qty-hint')) $('bulk-qty-hint').textContent = `Memakai ${n} limit.`;
}
window.bulkProviderChanged = function () {
    const stock = currentProvider() === 'stock';
    $('bulk-stock-info')?.classList.toggle('hidden', !stock);
    $('bulk-package-wrap')?.classList.toggle('hidden', stock);
    if ($('bulk-provider-hint')) $('bulk-provider-hint').textContent = stock
        ? 'Akun siap pakai dari stok admin, tersimpan di "Akun Saya" di bawah.'
        : 'Inbox tiap akun tersedia lewat link inbox di hasil.';
    const btn = $('btn-generate-bulk');
    if (btn && !btn.disabled) btn.innerHTML = stock ? '<i class="fa-solid fa-box-open"></i> Ambil Akun Premium' : '<i class="fa-solid fa-bolt"></i> Generate sekarang';
    const m = maxQty();
    if ($('bulk-qty-max')) $('bulk-qty-max').textContent = m;
    const q = $('bulk-qty'); if (q) { q.max = String(m); if ((parseInt(q.value, 10) || 1) > m) q.value = String(m); }
    updateQtyHint();
    if (stock) refreshStock();
};
document.addEventListener('change', (e) => {
    if (e.target?.id === 'bulk-provider') bulkLog(`Provider dipilih: ${e.target.selectedOptions[0]?.textContent || e.target.value}`, 'sys');
    if (e.target?.id === 'bulk-package') bulkLog(`Paket dipilih: ${e.target.selectedOptions[0]?.textContent || e.target.value}`, 'sys');
});
document.addEventListener('input', (e) => { if (e.target?.id === 'bulk-qty') updateQtyHint(); });

async function generateWithProvider(providerKey, qty) {
    const provider = MAIL_PROVIDERS[providerKey];
    const productId = $('bulk-package')?.value || 'am.full.sub.annual.19q4';
    const pkgLabel = productId.includes('annual') ? '1 Tahun Premium' : '1 Bulan Premium';
    const results = [];
    const log = [];
    const push = (text, cls) => { log.push({ text, cls }); setProgress(log.slice(-6)); };
    bulkLog(`Mulai bulk generate ${qty} akun · provider ${provider.label} · paket ${pkgLabel} · sisa limit ${userAccountState.remainingLimit}`, 'sys');
    for (let i = 0; i < qty; i++) {
        const tag = `[${i + 1}/${qty}]`;
        if (userAccountState.remainingLimit < 1) { push(`Akun ${i + 1}: limit habis, berhenti.`, 'text-red-600'); bulkLog(`${tag} Limit habis, proses dihentikan.`, 'error'); break; }
        const name = randomLocal();
        const email = `${name}@${provider.domain}`;
        const tAcc = performance.now();
        bulkLog(`${tag} Email sementara dibuat: ${email}`, 'info');
        const acc = { email, inbox: provider.inboxUrl(name), provider: provider.label, package: pkgLabel, status: 'pending' };
        results.push(acc);
        try {
            push(`[${i + 1}/${qty}] Kirim magic link ke ${email}...`);
            const sentAt = Date.now();
            bulkLog(`${tag} POST /api/send-magic-link { email: "${email}" }`, 'net');
            await postJson('/api/send-magic-link', { email });
            bulkLog(`${tag} Magic link terkirim. Menunggu email masuk di inbox ${provider.label}...`, 'success');
            push(`[${i + 1}/${qty}] Menunggu email masuk di inbox ${provider.label}...`);
            const tickIdx = log.length - 1;
            const found = await waitForMagicLink(provider, name, sentAt, (s) => { log[tickIdx] = { text: `[${i + 1}/${qty}] Menunggu email masuk di inbox ${provider.label}... ${s}s` }; setProgress(log.slice(-6)); }, tag);
            push(`[${i + 1}/${qty}] Link ditemukan, mengaktifkan premium...`);
            const link = found.code;
            if (provider.messageUrl && found.key) acc.inbox = provider.messageUrl(name, found.region, found.key);
            bulkLog(`${tag} Inbox: ${acc.inbox}`, 'info');
            bulkLog(`${tag} POST /api/verify-apply { email, oobCode, productId: "${productId}" }`, 'net');
            const r = await postJson('/api/verify-apply', { email, link, productId });
            acc.status = 'ok'; acc.orderId = r.orderId || null;
            bulkLog(`${tag} Premium aktif · order ${acc.orderId || '-'}`, 'success');
            const limitOk = await consumeActivationLimit(1);
            bulkLog(limitOk ? `${tag} Limit dipotong 1 · sisa limit ${userAccountState.remainingLimit}` : `${tag} Gagal memotong limit di server`, limitOk ? 'info' : 'warn');
            try {
                await neonDb.addActivation({ user: email, type: pkgLabel, timestamp: Date.now(), dateString: new Date().toDateString(), sender_id: userAccountState.sessionId || 'anon' });
            } catch (e) { console.error('Neon add:', e); }
            push(`[${i + 1}/${qty}] ✓ ${email} aktif Premium`, 'text-emerald-700');
            bulkLog(`${tag} ✓ ${email} selesai dalam ${((performance.now() - tAcc) / 1000).toFixed(1)}s`, 'success');
        } catch (err) {
            acc.status = 'failed'; acc.error = err.message;
            bulkLog(`${tag} ✕ ${email} gagal: ${err.message} (limit tidak dipotong)`, 'error');
            push(`[${i + 1}/${qty}] ✕ ${email}: ${err.message}`, 'text-red-600');
        }
        lastResults = results.slice();
        renderGenerated(results, 0);
    }
    return results;
}

function fmtTime(iso) {
    if (!iso) return '-';
    try { return new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }); } catch { return iso; }
}

// Link inbox akun stok: catatan berupa URL (mis. https://akunlama.com/inbox/<nama>/message/us/<key>)
// atau otomatis dari email @akunlama.com
const isUrl = (v) => /^https?:\/\/\S+$/i.test(String(v || '').trim());
function stockInbox(acc) {
    if (isUrl(acc.note)) return String(acc.note).trim();
    const m = String(acc.email || '').match(/^([^@\s]+)@akunlama\.com$/i);
    return m ? `https://akunlama.com/inbox/${encodeURIComponent(m[1])}` : null;
}

function accountCard(acc) {
    const both = acc.password ? `${acc.email}|${acc.password}` : acc.email;
    const inbox = acc.inbox || stockInbox(acc);
    const note = isUrl(acc.note) ? null : acc.note;
    return `
        <div class="neo-card p-3.5 bg-white space-y-2">
            <div class="flex items-center justify-between gap-2">
                <span class="text-[10px] font-black uppercase px-2 py-0.5 bg-emerald-300 border border-black rounded">${esc(acc.package || 'PREMIUM')}</span>
                <span class="text-[10px] font-mono font-bold text-gray-500">${esc(fmtTime(acc.claimed_at))}</span>
            </div>
            <div class="p-2.5 bg-zinc-100 border-2 border-black rounded-lg font-mono text-xs space-y-1 break-all">
                <div><span class="text-gray-500">Email:</span> <b>${esc(acc.email)}</b></div>
                ${acc.password ? `<div><span class="text-gray-500">Password:</span> <b>${esc(acc.password)}</b></div>` : ''}
                ${note ? `<div class="text-[10px] text-gray-500">${esc(note)}</div>` : ''}
            </div>
            ${inbox ? `<a href="${esc(inbox)}" target="_blank" rel="noopener" class="inline-flex items-center gap-1 text-xs font-black text-emerald-700 underline underline-offset-2">Buka inbox <i class="fa-solid fa-arrow-up-right-from-square text-[10px]"></i></a>` : ''}
            <div class="grid grid-cols-2 gap-2 pt-1">
                <button type="button" data-copy="${esc(acc.email)}" class="neo-btn py-2 text-[10px] flex items-center justify-center gap-1"><i class="fa-solid fa-copy"></i> Salin Email</button>
                <button type="button" data-copy="${esc(both)}" class="neo-btn-yellow py-2 text-[10px] flex items-center justify-center gap-1"><i class="fa-solid fa-key"></i> Salin Akun</button>
            </div>
        </div>`;
}

document.addEventListener('click', (e) => {
    const b = e.target.closest('#view-bulk [data-copy]');
    if (b) window.copyTextValue?.(b.dataset.copy);
});

async function refreshStock() {
    try {
        const r = await neonDb.amStockInfo();
        maxPerClaim = r.max_per_claim || 10;
        if ($('bulk-stock-count')) $('bulk-stock-count').textContent = r.available;
        if ($('bulk-stock-max')) $('bulk-stock-max').textContent = maxPerClaim;
        if (currentProvider() === 'stock') { const q = $('bulk-qty'); if (q) q.max = String(maxPerClaim); if ($('bulk-qty-max')) $('bulk-qty-max').textContent = maxPerClaim; }
        return r.available;
    } catch (e) {
        if ($('bulk-stock-count')) $('bulk-stock-count').textContent = '-';
        return null;
    }
}

window.bulkQtyStep = function (d) {
    const q = $('bulk-qty'); if (!q) return;
    q.value = String(Math.min(maxQty(), Math.max(1, (parseInt(q.value, 10) || 1) + d)));
    updateQtyHint();
};

window.loadMyStockAccounts = async function () {
    const sec = $('bulk-mine-section'), list = $('bulk-mine-list');
    if (!userAccountState.isLoggedIn) { sec?.classList.add('hidden'); return; }
    sec?.classList.remove('hidden');
    try {
        const rows = await neonDb.amStockMine(50);
        if (list) list.innerHTML = rows.length ? rows.map(accountCard).join('') : '<p class="text-[11px] font-semibold text-gray-500">Belum ada akun yang diambil.</p>';
    } catch (e) {
        if (list) list.innerHTML = `<p class="text-[11px] font-semibold text-red-600">Gagal memuat: ${esc(e.message)}</p>`;
    }
};

window.handleGenerateBulkAccount = async function () {
    if (!ensureUserLoggedInForActivation()) return;
    const planInfo = PLAN_CONFIG[userAccountState.plan] || PLAN_CONFIG.free;
    if (!planInfo.canBulk) {
        showToast('Fitur Bulk Akun hanya untuk Plan Pro, Enterprise, Max & Ultimate!');
        window.setActiveTab('plan');
        return;
    }
    const providerKey = currentProvider();
    const qty = Math.floor(Number($('bulk-qty')?.value || 1));
    const max = maxQty();
    if (!Number.isFinite(qty) || qty < 1 || qty > max) { showToast(`Jumlah akun harus 1-${max}`); return; }
    if (userAccountState.remainingLimit < qty) {
        showToast(`Sisa limit kamu ${userAccountState.remainingLimit}, tidak cukup untuk ${qty} akun.`);
        return;
    }
    if (providerKey !== 'stock') {
        const btn = $('btn-generate-bulk');
        const t0 = performance.now();
        if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner animate-spin"></i> Membuat akun...'; }
        try {
            const results = await generateWithProvider(providerKey, qty);
            lastResults = results;
            renderGenerated(results, performance.now() - t0);
            const ok = results.filter(r => r.status === 'ok').length;
            bulkLog(`Selesai: ${ok} berhasil, ${results.length - ok} gagal dari ${qty} akun · total ${((performance.now() - t0) / 1000).toFixed(1)}s · sisa limit ${userAccountState.remainingLimit}`, ok ? 'success' : 'error');
            showToast(ok ? `Berhasil membuat ${ok} dari ${qty} akun premium!` : 'Gagal membuat akun. Coba lagi.', ok ? 'success' : 'error');
            if (window.syncNeonActivations) window.syncNeonActivations();
        } catch (err) {
            bulkLog(`Proses terhenti: ${err.message}`, 'error');
            showToast('Gagal membuat akun: ' + err.message, 'error');
        } finally {
            if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-bolt"></i> Generate sekarang'; }
        }
        return;
    }
    const btn = $('btn-generate-bulk');
    const t0 = performance.now();
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner animate-spin"></i> Mengambil akun...'; }
    try {
        bulkLog(`Ambil ${qty} akun dari stok admin · sisa limit ${userAccountState.remainingLimit}`, 'sys');
        bulkLog(`POST /api/db amStockClaim { amount: ${qty} }`, 'net');
        const r = await neonDb.amStockClaim(qty);
        r.accounts.forEach((a, i) => { bulkLog(`[${i + 1}/${r.received}] ✓ ${a.email} (${a.package || 'Premium'})`, 'success'); const ib = stockInbox(a); if (ib) bulkLog(`[${i + 1}/${r.received}] Inbox: ${ib}`, 'info'); });
        bulkLog(`Selesai: dapat ${r.received} dari ${r.requested} akun · stok tersisa ${r.stock_left} · ${Math.round(performance.now() - t0)}ms`, r.received ? 'success' : 'warn');
        if (r.user) applyServerUser(r.user);
        if ($('bulk-runtime-badge')) $('bulk-runtime-badge').textContent = `${Math.round(performance.now() - t0)}ms`;
        lastResults = r.accounts.map(a => ({ ...a, inbox: stockInbox(a), status: 'ok', provider: 'stock' }));
        $('bulk-results-section')?.classList.remove('hidden');
        $('bulk-results-actions')?.classList.toggle('hidden', !r.accounts.length);
        if ($('bulk-results-title')) $('bulk-results-title').textContent = `Berhasil diambil ${r.received} akun`;
        if ($('bulk-results-sub')) $('bulk-results-sub').textContent = 'Akun dari stok admin, aktif Premium.';
        if ($('bulk-results-list')) $('bulk-results-list').innerHTML = `<div class="p-3 space-y-2.5">${r.accounts.map(accountCard).join('')}</div>`;
        if ($('bulk-stock-count')) $('bulk-stock-count').textContent = r.stock_left;
        showToast(r.received < r.requested ? `Dapat ${r.received} dari ${r.requested} akun (stok habis). Limit hanya dipotong ${r.received}.` : `Berhasil mengambil ${r.received} akun premium!`, 'success');
        window.loadMyStockAccounts();
    } catch (err) {
        if (err.data?.user) applyServerUser(err.data.user);
        bulkLog(`Gagal mengambil akun dari stok: ${err.message}`, 'error');
        showToast('Gagal mengambil akun: ' + err.message, 'error');
        refreshStock();
    } finally {
        if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-box-open"></i> Ambil Akun Premium'; }
    }
};

// Muat stok & akun saya saat menu Bulk dibuka / status login berubah
function onBulkOpen() { window.bulkProviderChanged(); refreshStock(); window.loadMyStockAccounts(); }
const view = $('view-bulk');
let shown = false;
if (view) new MutationObserver(() => {
    const vis = !view.classList.contains('hidden');
    if (vis && !shown) onBulkOpen();
    shown = vis;
}).observe(view, { attributes: true, attributeFilter: ['class'] });
