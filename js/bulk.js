// =======================================================
// BULK AKUN — ambil akun Alight Motion Premium dari stok admin
// (stok diisi manual di halaman Admin · server: /api/db amStock*)
// =======================================================
import { showToast } from './utils.js';
import { neonDb } from './neon-client.js';
import { userAccountState, PLAN_CONFIG, applyServerUser, ensureUserLoggedInForActivation } from './user-session.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let maxPerClaim = 10;

function fmtTime(iso) {
    if (!iso) return '-';
    try { return new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }); } catch { return iso; }
}

function accountCard(acc) {
    const both = acc.password ? `${acc.email}|${acc.password}` : acc.email;
    return `
        <div class="neo-card p-3.5 bg-white space-y-2">
            <div class="flex items-center justify-between gap-2">
                <span class="text-[10px] font-black uppercase px-2 py-0.5 bg-emerald-300 border border-black rounded">${esc(acc.package || 'PREMIUM')}</span>
                <span class="text-[10px] font-mono font-bold text-gray-500">${esc(fmtTime(acc.claimed_at))}</span>
            </div>
            <div class="p-2.5 bg-zinc-100 border-2 border-black rounded-lg font-mono text-xs space-y-1 break-all">
                <div><span class="text-gray-500">Email:</span> <b>${esc(acc.email)}</b></div>
                ${acc.password ? `<div><span class="text-gray-500">Password:</span> <b>${esc(acc.password)}</b></div>` : ''}
                ${acc.note ? `<div class="text-[10px] text-gray-500">${esc(acc.note)}</div>` : ''}
            </div>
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
        const q = $('bulk-qty'); if (q) q.max = String(maxPerClaim);
        return r.available;
    } catch (e) {
        if ($('bulk-stock-count')) $('bulk-stock-count').textContent = '-';
        return null;
    }
}

window.bulkQtyStep = function (d) {
    const q = $('bulk-qty'); if (!q) return;
    q.value = String(Math.min(maxPerClaim, Math.max(1, (parseInt(q.value, 10) || 1) + d)));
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
    const qty = Math.floor(Number($('bulk-qty')?.value || 1));
    if (!Number.isFinite(qty) || qty < 1 || qty > maxPerClaim) { showToast(`Jumlah akun harus 1-${maxPerClaim}`); return; }
    if (userAccountState.remainingLimit < qty) {
        showToast(`Sisa limit kamu ${userAccountState.remainingLimit}, tidak cukup untuk ${qty} akun.`);
        return;
    }
    const btn = $('btn-generate-bulk');
    const t0 = performance.now();
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner animate-spin"></i> Mengambil akun...'; }
    try {
        const r = await neonDb.amStockClaim(qty);
        if (r.user) applyServerUser(r.user);
        if ($('bulk-runtime-badge')) $('bulk-runtime-badge').textContent = `${Math.round(performance.now() - t0)}ms`;
        $('bulk-results-section')?.classList.remove('hidden');
        if ($('bulk-results-list')) $('bulk-results-list').innerHTML = r.accounts.map(accountCard).join('');
        if ($('bulk-stock-count')) $('bulk-stock-count').textContent = r.stock_left;
        showToast(r.received < r.requested ? `Dapat ${r.received} dari ${r.requested} akun (stok habis). Limit hanya dipotong ${r.received}.` : `Berhasil mengambil ${r.received} akun premium!`, 'success');
        window.loadMyStockAccounts();
    } catch (err) {
        if (err.data?.user) applyServerUser(err.data.user);
        showToast('Gagal mengambil akun: ' + err.message, 'error');
        refreshStock();
    } finally {
        if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-box-open"></i> Ambil Akun Premium'; }
    }
};

// Muat stok & akun saya saat menu Bulk dibuka / status login berubah
function onBulkOpen() { refreshStock(); window.loadMyStockAccounts(); }
const view = $('view-bulk');
let shown = false;
if (view) new MutationObserver(() => {
    const vis = !view.classList.contains('hidden');
    if (vis && !shown) onBulkOpen();
    shown = vis;
}).observe(view, { attributes: true, attributeFilter: ['class'] });
