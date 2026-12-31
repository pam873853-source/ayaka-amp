// =======================================================
// ADMIN — Stok Akun Alight Motion Premium (isi manual)
// Dipakai menu Bulk Akun (sidebar) & endpoint REST /api/v1/am/bulk-stock
// =======================================================
import { neonDb } from './neon-client.js';
import { showToast } from './utils.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function adminCred() { try { return JSON.parse(sessionStorage.getItem('ayaka-admin-cred') || 'null'); } catch (e) { return null; } }
const fmt = (ts) => ts ? new Date(Number(ts)).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' }) : '-';
let busy = false;

function setCounts(c) {
    if (!c) return;
    if ($('ams-available')) $('ams-available').textContent = c.available;
    if ($('ams-claimed')) $('ams-claimed').textContent = c.claimed;
    if ($('ams-total')) $('ams-total').textContent = c.total;
}

function row(r) {
    const claimed = r.status === 'claimed';
    return `<div class="rounded-lg border border-zinc-200 px-2.5 py-2 text-[11px] flex items-start justify-between gap-2">
        <div class="min-w-0 font-mono break-all">
            <div><b>${esc(r.email)}</b>${r.password ? ` <span class="text-gray-500">| ${esc(r.password)}</span>` : ''}</div>
            <div class="text-[10px] text-gray-500">${esc(r.package)} · ditambah ${esc(fmt(r.added_at))}${r.note ? (/^https?:\/\//i.test(r.note) ? ` · <a href="${esc(r.note)}" target="_blank" rel="noopener" class="underline font-bold text-emerald-700">link inbox</a>` : ' · ' + esc(r.note)) : ''}</div>
            ${claimed ? `<div class="text-[10px] text-emerald-700">Diambil ${esc(r.claimed_by || '-')} (${esc(r.claimed_via || '-')}) · ${esc(fmt(r.claimed_at))}</div>` : ''}
        </div>
        <div class="flex flex-col items-end gap-1 shrink-0">
            <span class="text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${claimed ? 'bg-zinc-200' : 'bg-emerald-200'}">${claimed ? 'diambil' : 'tersedia'}</span>
            <div class="flex gap-1">
                ${claimed ? `<button type="button" data-ams-release="${r.id}" title="Kembalikan ke stok" class="neo-btn w-7 h-7 text-[10px]"><i class="fa-solid fa-rotate-left"></i></button>` : ''}
                <button type="button" data-ams-del="${r.id}" title="Hapus" class="neo-btn w-7 h-7 text-[10px] text-red-600"><i class="fa-solid fa-trash-can"></i></button>
            </div>
        </div>
    </div>`;
}

window.amStockAdminLoad = async function () {
    const cred = adminCred();
    const list = $('ams-list');
    if (!cred) { if (list) list.innerHTML = '<p class="text-[11px] font-semibold text-gray-500">Login admin dulu.</p>'; return; }
    if (busy) return; busy = true;
    try {
        const r = await neonDb.adminAmStockList(cred, { status: $('ams-filter')?.value || 'all', q: $('ams-search')?.value || '', limit: 200 });
        setCounts(r.counts);
        if (list) list.innerHTML = r.rows.length ? r.rows.map(row).join('') : '<p class="text-[11px] font-semibold text-gray-500">Belum ada akun di stok.</p>';
    } catch (e) {
        if (list) list.innerHTML = `<p class="text-[11px] font-semibold text-red-600">Gagal memuat stok: ${esc(e.message)}</p>`;
    } finally { busy = false; }
};

window.amStockAdminAdd = async function () {
    const cred = adminCred();
    if (!cred) return showToast('Login admin dulu.', 'warn');
    const text = $('ams-text')?.value || '';
    if (!text.trim()) return showToast('Isi daftar akun dulu (1 baris 1 akun).', 'warn');
    const btn = $('ams-add-btn');
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner animate-spin"></i>'; }
    try {
        const r = await neonDb.adminAmStockAdd(cred, text, $('ams-package')?.value || '1y');
        setCounts(r.counts);
        const parts = [`${r.added} akun ditambahkan`];
        if (r.duplicate) parts.push(`${r.duplicate} sudah ada`);
        if (r.invalid) parts.push(`${r.invalid} baris tidak valid`);
        showToast(parts.join(', '), r.added ? 'success' : 'warn');
        if (r.added && $('ams-text')) $('ams-text').value = r.invalid ? (r.invalid_lines || []).join('\n') : '';
        window.amStockAdminLoad();
    } catch (e) {
        showToast('Gagal menambah stok: ' + e.message, 'error');
    } finally {
        if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-plus"></i> Tambah'; }
    }
};

window.amStockAdminBulkDelete = async function (mode) {
    const cred = adminCred();
    if (!cred) return showToast('Login admin dulu.', 'warn');
    const msg = mode === 'available' ? 'Semua akun yang BELUM diambil akan dihapus dari stok.' : 'Semua akun yang sudah diambil user akan dihapus dari daftar (user tidak bisa melihatnya lagi di Akun Saya).';
    const ok = window.showConfirm ? await window.showConfirm(msg, { title: 'Hapus akun?', okText: 'Hapus', danger: true }) : confirm(msg);
    if (!ok) return;
    try {
        const r = await neonDb.adminAmStockDelete(cred, { mode });
        setCounts(r.counts);
        showToast(`${r.deleted} akun dihapus`, 'success');
        window.amStockAdminLoad();
    } catch (e) { showToast('Gagal menghapus: ' + e.message, 'error'); }
};

document.addEventListener('click', async (e) => {
    const del = e.target.closest && e.target.closest('[data-ams-del]');
    const rel = e.target.closest && e.target.closest('[data-ams-release]');
    if (!del && !rel) return;
    const cred = adminCred();
    if (!cred) return showToast('Login admin dulu.', 'warn');
    try {
        if (del) {
            const r = await neonDb.adminAmStockDelete(cred, { ids: [Number(del.dataset.amsDel)] });
            setCounts(r.counts); showToast('Akun dihapus', 'success');
        } else {
            const r = await neonDb.adminAmStockRelease(cred, [Number(rel.dataset.amsRelease)]);
            setCounts(r.counts); showToast('Akun dikembalikan ke stok', 'success');
        }
        window.amStockAdminLoad();
    } catch (er) { showToast('Gagal: ' + er.message, 'error'); }
});

// Muat otomatis saat Admin Panel dibuka
const view = $('view-admin');
let shown = false;
function sync() {
    const vis = view && !view.classList.contains('hidden') && !!adminCred();
    if (vis && !shown) window.amStockAdminLoad();
    shown = vis;
}
if (view) new MutationObserver(sync).observe(view, { attributes: true, attributeFilter: ['class'] });
window.addEventListener('ayaka-admin-change', () => setTimeout(sync, 50));
sync();


// ---------- Ganti username & password admin ----------
window.adminChangeCredentials = async function () {
    const cred = adminCred();
    if (!cred) return showToast('Login admin dulu', 'error');
    const newUser = ($('adm-cred-user')?.value || '').trim();
    const newPass = $('adm-cred-pass')?.value || '';
    if (newPass !== ($('adm-cred-pass2')?.value || '')) return showToast('Ulangi password tidak sama', 'error');
    const ok = await (window.showConfirm ? window.showConfirm(`Ganti kredensial admin ke username "${newUser}"? Login lama tidak berlaku lagi.`) : Promise.resolve(confirm('Ganti kredensial admin?')));
    if (!ok) return;
    const btn = $('adm-cred-btn');
    if (btn) btn.disabled = true;
    try {
        const r = await fetch('/api/db', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'adminSetCredentials', data: { ...cred, newUser, newPass } }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.success) throw new Error(j.error || `Server ${r.status}`);
        try { sessionStorage.setItem('ayaka-admin-cred', JSON.stringify({ adminUser: j.user, adminPass: newPass })); } catch (e) { /* abaikan */ }
        ['adm-cred-user', 'adm-cred-pass', 'adm-cred-pass2'].forEach(id => { if ($(id)) $(id).value = ''; });
        showToast(`Kredensial admin diganti. Username: ${j.user}`, 'success');
    } catch (e) {
        showToast('Gagal: ' + e.message, 'error');
    } finally { if (btn) btn.disabled = false; }
};
