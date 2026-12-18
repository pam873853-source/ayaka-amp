// Rating & ulasan pengguna (sidebar) — 1 rating per akun, bisa diperbarui
import { userAccountState, onAccountChange } from './user-session.js';

const st = { pick: 0, data: null, busy: false };
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toast = (m) => window.showToast && window.showToast(m);
const LABELS = ['', 'Buruk', 'Kurang', 'Cukup', 'Bagus', 'Sangat bagus'];

function adminCred() { try { return JSON.parse(sessionStorage.getItem('ayaka-admin-cred') || 'null') || {}; } catch (e) { return {}; } }
async function call(action, data = {}) {
    const res = await fetch('/api/db', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, data }) });
    let j = {}; try { j = await res.json(); } catch (e) {}
    if (!res.ok || j.success === false) { const er = new Error(j.error || ('Server ' + res.status)); er.status = res.status; throw er; }
    return j;
}
const starsHtml = (n, cls = '') => Array.from({ length: 5 }, (_, i) => `<i class="fa-${i < Math.round(n) ? 'solid' : 'regular'} fa-star ${cls}"></i>`).join('');
const ago = (t) => {
    const s = Math.max(0, (Date.now() - t) / 1000);
    if (s < 60) return 'baru saja'; if (s < 3600) return Math.floor(s / 60) + ' mnt lalu';
    if (s < 86400) return Math.floor(s / 3600) + ' jam lalu'; if (s < 2592000) return Math.floor(s / 86400) + ' hari lalu';
    return new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
};

function paintBadge() {
    const b = $('sidebar-rating-badge'); if (!b) return;
    const d = st.data;
    b.innerHTML = d && d.total ? `<i class="fa-solid fa-star"></i> ${d.avg.toFixed(1)}` : 'BARU';
}
function paintPicker() {
    document.querySelectorAll('#rt-pick button').forEach((b, i) => {
        const on = i < st.pick;
        b.classList.toggle('on', on);
        b.innerHTML = `<i class="fa-${on ? 'solid' : 'regular'} fa-star"></i>`;
    });
    $('rt-pick-label').textContent = st.pick ? LABELS[st.pick] : 'Ketuk bintang untuk menilai';
    $('rt-submit').disabled = !st.pick || st.busy;
}
function paint() {
    const d = st.data; if (!d) return;
    $('rt-avg').textContent = d.total ? d.avg.toFixed(1) : '0.0';
    $('rt-avg-stars').innerHTML = starsHtml(d.avg);
    $('rt-total').textContent = `${d.total.toLocaleString('id-ID')} ulasan`;
    $('rt-dist').innerHTML = [5, 4, 3, 2, 1].map(n => {
        const c = d.dist[n] || 0, pct = d.total ? Math.round(c / d.total * 100) : 0;
        return `<div class="rt-bar"><span>${n}</span><i class="fa-solid fa-star"></i><div><b style="width:${pct}%"></b></div><em>${c}</em></div>`;
    }).join('');
    const logged = userAccountState.isLoggedIn;
    $('rt-form').classList.toggle('hidden', !logged);
    $('rt-login').classList.toggle('hidden', logged);
    $('rt-form-title').textContent = d.mine ? 'Ubah rating kamu' : 'Beri rating';
    $('rt-submit').innerHTML = d.mine ? '<i class="fa-solid fa-pen"></i> Perbarui Rating' : '<i class="fa-solid fa-paper-plane"></i> Kirim Rating';
    const isAdm = !!adminCred().adminUser;
    $('rt-list').innerHTML = d.recent.length ? d.recent.map(r => `
        <div class="rt-item">
            <div class="rt-item-h">
                <span class="rt-ava">${esc((r.name || 'P').trim().charAt(0).toUpperCase())}</span>
                <span class="rt-name">${esc(r.name)}${r.mine ? ' <small>(kamu)</small>' : ''}</span>
                <span class="rt-when">${ago(r.at)}</span>
                ${isAdm && r.id ? `<button type="button" class="rt-del" data-del="${esc(r.id)}" title="Hapus ulasan"><i class="fa-solid fa-trash"></i></button>` : ''}
            </div>
            <div class="rt-item-s">${starsHtml(r.stars)}</div>
            ${r.comment ? `<p>${esc(r.comment)}</p>` : ''}
        </div>`).join('') : '<p class="rt-empty">Belum ada ulasan. Jadilah yang pertama.</p>';
    paintBadge();
}

async function load() {
    try { st.data = await call('getRatings', adminCred()); paint(); }
    catch (e) { if ($('rt-list')) $('rt-list').innerHTML = `<p class="rt-empty">Gagal memuat rating. ${esc(e.message)}</p>`; }
}

window.openRatingModal = async function () {
    const m = $('rating-modal'); if (!m) return;
    m.classList.remove('opacity-0', 'pointer-events-none'); $('rating-modal-content').classList.replace('scale-95', 'scale-100');
    if (window.toggleSidebar) window.toggleSidebar(false);
    await load();
    if (st.data && st.data.mine && !st.pick) { st.pick = st.data.mine.stars; $('rt-comment').value = st.data.mine.comment; updCount(); }
    paintPicker();
};
window.closeRatingModal = function () {
    const m = $('rating-modal'); if (!m) return;
    m.classList.add('opacity-0', 'pointer-events-none'); $('rating-modal-content').classList.replace('scale-100', 'scale-95');
};
function updCount() { $('rt-count').textContent = `${$('rt-comment').value.length}/200`; }

async function submit() {
    if (!st.pick || st.busy) return;
    if (!userAccountState.isLoggedIn) { toast('Login dulu untuk memberi rating'); return; }
    st.busy = true; paintPicker();
    const btn = $('rt-submit'); const old = btn.innerHTML; btn.innerHTML = '<i class="fa-solid fa-spinner animate-spin"></i> Mengirim...';
    try {
        await call('submitRating', { stars: st.pick, comment: $('rt-comment').value });
        toast('Terima kasih, rating kamu tersimpan');
        await load();
    } catch (e) { toast(e.message); btn.innerHTML = old; }
    finally { st.busy = false; paintPicker(); }
}

function init() {
    const m = $('rating-modal'); if (!m) return;
    $('rt-pick').addEventListener('click', (e) => { const b = e.target.closest('button[data-s]'); if (!b) return; st.pick = Number(b.dataset.s); paintPicker(); });
    $('rt-comment').addEventListener('input', updCount);
    $('rt-submit').addEventListener('click', submit);
    m.addEventListener('click', (e) => { if (e.target === m) window.closeRatingModal(); });
    $('rt-list').addEventListener('click', async (e) => {
        const b = e.target.closest('[data-del]'); if (!b) return;
        if (window.showConfirm && !(await window.showConfirm('Ulasan ini akan dihapus permanen.', { title: 'Hapus ulasan?', okText: 'Hapus', danger: true }))) return;
        try { await call('adminDeleteRating', Object.assign({ id: b.dataset.del }, adminCred())); toast('Ulasan dihapus'); load(); } catch (er) { toast(er.message); }
    });
    onAccountChange(() => { if (st.data) paint(); });
    setTimeout(load, 1500);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
