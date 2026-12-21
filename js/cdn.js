// =======================================================
// MENU CDN — upload file ke CDN lewat server Ayaka (/api/v1/tools/cdn)
// =======================================================
const BASE = 'https://ayakasync-am.my.id/api/v1';
const KEY_STORE = 'ayaka-api-key';
const HIST_STORE = 'ayaka-cdn-history';
const MAX_FILE = 3 * 1024 * 1024; // batas body server ~4.5MB setelah base64

let mode = 'file';
let picked = null;

const $ = (id) => document.getElementById(id);
const toast = (m, t) => (window.showToast ? window.showToast(m, t) : alert(m));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const apiKey = () => (localStorage.getItem(KEY_STORE) || '').trim();
const fmtSize = (n) => !n ? '-' : n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(2)} MB`;
const fmtDate = (d) => { try { return d ? new Date(d).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : 'Tidak kedaluwarsa'; } catch { return d; } };

function history() { try { return JSON.parse(localStorage.getItem(HIST_STORE) || '[]'); } catch { return []; } }
function saveHistory(list) { localStorage.setItem(HIST_STORE, JSON.stringify(list.slice(0, 20))); }

function renderHistory() {
    const box = $('cdn-history');
    if (!box) return;
    const now = Date.now();
    const list = history().filter((x) => !x.expires_at || new Date(x.expires_at).getTime() > now);
    saveHistory(list);
    box.innerHTML = list.length ? list.map((x) => `
        <div class="neo-input p-2.5 flex items-center gap-2">
            <div class="min-w-0 flex-1">
                <a href="${esc(x.url)}" target="_blank" rel="noopener" class="block text-xs font-black truncate underline">${esc(x.filename || x.url)}</a>
                <span class="block text-[10px] font-semibold text-gray-500">${fmtSize(x.size)} · s/d ${esc(fmtDate(x.expires_at))}</span>
            </div>
            <button type="button" class="neo-btn px-2.5 py-1.5 text-[10px]" data-cdn-copy="${esc(x.url)}" title="Salin link"><i class="fa-solid fa-copy"></i></button>
        </div>`).join('') : '<p class="text-[11px] font-semibold text-gray-500">Belum ada upload.</p>';
}

function renderResult(r) {
    const box = $('cdn-result');
    if (!box) return;
    const isImg = /^image\//.test(r.mimetype || '') || /\.(png|jpe?g|gif|webp|svg|ico|avif)$/i.test(r.filename || '');
    box.innerHTML = `
        <span class="mono-label">Berhasil diupload</span>
        ${isImg ? `<img src="${esc(r.url)}" alt="" class="w-full max-h-56 object-contain border border-black rounded bg-white">` : ''}
        <div class="neo-input p-2.5 text-[11px] font-bold break-all">${esc(r.url)}</div>
        <div class="grid grid-cols-2 gap-1.5">
            <button type="button" class="neo-btn-yellow py-2 text-xs flex items-center justify-center gap-2" data-cdn-copy="${esc(r.url)}"><i class="fa-solid fa-copy"></i> Salin Link</button>
            <a href="${esc(r.url)}" target="_blank" rel="noopener" class="neo-btn py-2 text-xs flex items-center justify-center gap-2"><i class="fa-solid fa-up-right-from-square"></i> Buka</a>
        </div>
        <p class="text-[10px] font-semibold text-gray-500">${esc(r.filename)} · ${fmtSize(r.size)} · ${esc(r.mimetype || '')}<br>Berlaku s/d ${esc(fmtDate(r.expires_at))}</p>`;
    box.classList.remove('hidden');
}

const readB64 = (file) => new Promise((ok, no) => {
    const fr = new FileReader();
    fr.onload = () => ok(String(fr.result));
    fr.onerror = () => no(new Error('Gagal membaca file'));
    fr.readAsDataURL(file);
});

function pickFile(file) {
    if (!file) return;
    if (file.size > MAX_FILE) { toast('File maksimal 3 MB. Untuk file besar pakai mode Link URL', 'error'); return; }
    picked = file;
    $('cdn-file-name').textContent = `${file.name} (${fmtSize(file.size)})`;
}

window.cdnSetMode = function (m) {
    mode = m;
    $('cdn-file-box').classList.toggle('hidden', m !== 'file');
    $('cdn-url-box').classList.toggle('hidden', m !== 'url');
    $('cdn-mode-file').className = `${m === 'file' ? 'neo-btn-yellow' : 'neo-btn'} py-2 text-xs flex items-center justify-center gap-2`;
    $('cdn-mode-url').className = `${m === 'url' ? 'neo-btn-yellow' : 'neo-btn'} py-2 text-xs flex items-center justify-center gap-2`;
};

window.cdnRefresh = function () {
    $('cdn-key-note')?.classList.toggle('hidden', !!apiKey());
    renderHistory();
};

window.cdnClearHistory = function () {
    saveHistory([]);
    renderHistory();
    toast('Riwayat CDN dibersihkan', 'success');
};

window.cdnUpload = async function () {
    const key = apiKey();
    if (!key) { window.cdnRefresh(); toast('Silakan buat API key dulu di menu Endpoint', 'warn'); return; }
    const body = { retention_days: Number($('cdn-retention').value) || 7 };
    const name = $('cdn-filename').value.trim();
    if (name) body.filename = name;
    const btn = $('cdn-upload-btn');
    const label = btn.innerHTML;
    try {
        if (mode === 'url') {
            const url = $('cdn-url').value.trim();
            if (!/^https?:\/\/\S+\.\S+/i.test(url)) { toast('Masukkan link file yang diawali http:// atau https://', 'warn'); return; }
            body.url = url;
        } else {
            if (!picked) { toast('Pilih file terlebih dahulu', 'warn'); return; }
            body.file = await readB64(picked);
            if (!body.filename) body.filename = picked.name;
        }
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Mengupload...';
        const r = await fetch(`${BASE}/tools/cdn`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-API-Key': key },
            body: JSON.stringify(body)
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || j.status === false || !j.result?.url) throw new Error(j.message || `Upload gagal (HTTP ${r.status})`);
        renderResult(j.result);
        saveHistory([j.result, ...history().filter((x) => x.id !== j.result.id)]);
        renderHistory();
        toast('File berhasil diupload ke CDN', 'success');
    } catch (e) {
        toast(e.message || 'Upload gagal', 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = label;
    }
};

document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cdn-copy]');
    if (!b) return;
    const v = b.getAttribute('data-cdn-copy');
    (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject())
        .then(() => toast('Link CDN disalin', 'success'))
        .catch(() => toast('Gagal menyalin link', 'error'));
});

function init() {
    const input = $('cdn-file');
    const drop = $('cdn-drop');
    if (!input || !drop) return;
    input.addEventListener('change', () => pickFile(input.files[0]));
    ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('ring-2', 'ring-black'); }));
    ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('ring-2', 'ring-black'); }));
    drop.addEventListener('drop', (e) => pickFile(e.dataTransfer?.files?.[0]));
    window.cdnRefresh();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
