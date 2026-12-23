import { showToast, appendTerminalLog } from './utils.js';
import { userAccountState, applyServerUser, refreshSessionNow, fmtDate, PLAN_CONFIG, serverNow } from './user-session.js';
import { neonDb } from './neon-client.js';
import { renderQrDataUrl, parseRupiah, formatRupiah } from './qris.js';

// QRIS dibuat di server lewat payment gateway FluxPay (berlaku 30 menit, status dicek otomatis)
const DEFAULT_TTL_MS = 30 * 60 * 1000;

const ADMIN_WA = '6282339430604';
let targetUpgradePlan = 'pro';
const DAILY_LIMIT = { pro: 100, enterprise: 200, max: 1000, ultimate: 1000 };
let pendingPaymentPlan = { key: 'pro', label: 'Plan Pro', price: 'Rp 10.000', limit: 100 };
// Pesanan yang sedang dibuka di modal
let qrisState = { orderId: '', amount: 0, payload: '', expiresAt: 0, ttl: DEFAULT_TTL_MS, timer: null };
const notifiedPaid = new Set();
let currentOrder = null;
let pollTimer = null;

const STATUS_TEXT = {
    pending:   'Menunggu bayar',
    waiting:   'Menunggu verifikasi',
    paid:      'Lunas',
    rejected:  'Ditolak',
    cancelled: 'Dibatalkan',
    expired:   'QR kedaluwarsa'
};

// Order ID pembayaran Plan (bukan GPA yang khusus Alight Motion Premium)
// Format: AYS.YYMMDDHHmm + 4 karakter acak, contoh AYS.2612181113X7QK
function makeOrderId() {
    const d = new Date();
    const p2 = n => String(n).padStart(2, '0');
    const stamp = `${String(d.getFullYear()).slice(2)}${p2(d.getMonth() + 1)}${p2(d.getDate())}${p2(d.getHours())}${p2(d.getMinutes())}`;
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let r = '';
    for (const b of crypto.getRandomValues(new Uint8Array(4))) r += chars[b % chars.length];
    return `AYS.${stamp}${r}`;
}

const $ = id => document.getElementById(id);
function stopQrisTimer() { if (qrisState.timer) clearInterval(qrisState.timer); qrisState.timer = null; }
function stopPoll() { if (pollTimer) clearInterval(pollTimer); pollTimer = null; }
function isQrisExpired() { return !qrisState.expiresAt || Date.now() >= qrisState.expiresAt; }
function nowString() { return new Date().toLocaleDateString('id-ID') + ' ' + new Date().toLocaleTimeString('id-ID'); }

// ---------------- Tampilan QR ----------------
function renderQrisTimer() {
    const left = Math.max(0, qrisState.expiresAt - Date.now());
    const sec = Math.ceil(left / 1000);
    if ($('qris-timer')) $('qris-timer').textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
    if ($('qris-timer-bar')) $('qris-timer-bar').style.width = `${Math.min(100, (left / (qrisState.ttl || DEFAULT_TTL_MS)) * 100)}%`;
    if (left <= 0) {
        stopQrisTimer();
        $('qris-expired-overlay')?.classList.remove('hidden');
        $('qris-image')?.classList.add('blur-sm', 'opacity-30');
        if ($('qris-status')) $('qris-status').textContent = 'QR kedaluwarsa · buat pesanan baru';
    }
}

function paintQr() {
    const img = $('qris-image');
    if (img) { img.src = renderQrDataUrl(qrisState.payload, 8); img.classList.remove('blur-sm', 'opacity-30'); }
    $('qris-expired-overlay')?.classList.add('hidden');
    if ($('qris-order-id')) $('qris-order-id').textContent = qrisState.orderId;
    if ($('qris-amount')) $('qris-amount').textContent = formatRupiah(qrisState.amount);
    if ($('qris-status')) $('qris-status').textContent = 'Menunggu pembayaran · dicek otomatis';
    stopQrisTimer();
    renderQrisTimer();
    if (!isQrisExpired()) { qrisState.timer = setInterval(renderQrisTimer, 1000); startPoll(); }
}

// Buat pesanan baru → server membuat tagihan QRIS FluxPay (nominal sesuai harga Plan)
let creating = false;
window.generateDynamicQris = async function() {
    if (creating) return;
    const errEl = $('qris-error');
    if (errEl) errEl.classList.add('hidden');
    const prev = currentOrder && currentOrder.status === 'pending' ? currentOrder.orderId : null;
    const amount = parseRupiah(pendingPaymentPlan.price);
    const orderId = makeOrderId();
    stopQrisTimer();
    qrisState = { ...qrisState, orderId, amount, payload: '', expiresAt: 0 };
    currentOrder = {
        orderId, planKey: pendingPaymentPlan.key, planLabel: pendingPaymentPlan.label,
        amount: pendingPaymentPlan.price, amountNum: amount, limit: pendingPaymentPlan.limit,
        status: 'pending', expiresAt: 0, applied: false
    };
    // Tampilan memuat selama tagihan dibuat di gateway
    const img = $('qris-image');
    if (img) { img.removeAttribute('src'); img.classList.add('blur-sm', 'opacity-30'); }
    $('qris-expired-overlay')?.classList.add('hidden');
    if ($('qris-order-id')) $('qris-order-id').textContent = orderId;
    if ($('qris-amount')) $('qris-amount').textContent = formatRupiah(amount);
    if ($('qris-status')) $('qris-status').textContent = 'Membuat tagihan QRIS…';
    if ($('qris-timer')) $('qris-timer').textContent = '--:--';
    showPayView('qr');
    creating = true;
    try {
        const r = await neonDb.createOrder({
            orderId, userEmail: userAccountState.email, planKey: currentOrder.planKey, planLabel: currentOrder.planLabel,
            amount: currentOrder.amount, amountNum: amount, limit: currentOrder.limit,
            dateString: nowString(), sessionId: userAccountState.sessionId || null, replaceOrderId: prev,
            discountCode: pendingPaymentPlan.discountCode || null
        });
        if (!r || !r.qrString) throw new Error('QRIS tidak diterima dari gateway');
        // Nominal final ditentukan server (harga plan - diskon)
        const amt = Number(r.amountNum) || amount;
        const exp = Number(r.expiresAt) || (Date.now() + DEFAULT_TTL_MS);
        qrisState = { ...qrisState, amount: amt, payload: r.qrString, expiresAt: exp, ttl: Math.max(60000, exp - (Number(r.createdAt) || Date.now())) };
        currentOrder = { ...currentOrder, amount: formatRupiah(amt), amountNum: amt, expiresAt: exp, qrString: r.qrString,
            gateway: r.gateway, discountCode: r.discountCode || null, discountAmount: r.discountAmount || null };
        pendingPaymentPlan.price = formatRupiah(amt);
        if ($('pay-modal-price')) $('pay-modal-price').textContent = formatRupiah(amt);
        paintQr();
    } catch (e) {
        console.error('QRIS/order error:', e);
        currentOrder = null;
        if ($('qris-status')) $('qris-status').textContent = 'Gagal membuat tagihan';
        if (errEl) { errEl.textContent = 'Gagal membuat pesanan: ' + e.message; errEl.classList.remove('hidden'); }
        if (e.data && e.data.discount === false) {
            if (window.resetDiscountCode) window.resetDiscountCode();
            showToast(e.message + '. Harga kembali normal, tekan Bayar QR lagi.', 'warn');
        }
    } finally { creating = false; }
};

window.downloadDynamicQris = function() {
    if (isQrisExpired()) { showToast('QR sudah kedaluwarsa, buat QR baru dulu.', 'warn'); return; }
    const img = $('qris-image');
    if (!img || !img.src) return;
    const a = document.createElement('a');
    a.href = img.src;
    a.download = `QRIS-AyakaSync-${qrisState.orderId}.gif`;
    document.body.appendChild(a); a.click(); a.remove();
};

// ---------------- Modal ----------------
function openModal() {
    const modal = $('plan-qr-modal'), content = $('plan-qr-modal-content');
    if (modal && content) {
        modal.classList.remove('opacity-0', 'pointer-events-none');
        content.classList.remove('scale-95'); content.classList.add('scale-100');
    }
}
function showPayView(which) {
    $('pay-view-qr')?.classList.toggle('hidden', which !== 'qr');
    $('pay-view-status')?.classList.toggle('hidden', which !== 'status');
    const m = $('plan-qr-modal'); if (m) m.scrollTop = 0;
}

window.openPlanPaymentModal = function(planKey, label, price, limitVal, discountCode) {
    if (!userAccountState.isLoggedIn) {
        showToast("Silakan login akun terlebih dahulu sebelum melakukan pembayaran Plan!", 'warn');
        window.setActiveTab('profil');
        return;
    }
    pendingPaymentPlan = { key: planKey, label, price, limit: limitVal, discountCode: discountCode || null };
    currentOrder = null;
    if ($('pay-modal-title')) $('pay-modal-title').textContent = `Pembayaran ${label}`;
    if ($('pay-modal-price')) $('pay-modal-price').textContent = price;
    window.generateDynamicQris();
    openModal();
};

window.closePlanPaymentModal = function() {
    stopQrisTimer(); stopPoll();
    const modal = $('plan-qr-modal'), content = $('plan-qr-modal-content');
    if (modal && content) {
        modal.classList.add('opacity-0', 'pointer-events-none');
        content.classList.remove('scale-100'); content.classList.add('scale-95');
    }
    if (currentOrder) window.loadMyOrders();
};

// ---------------- Cek status ----------------
async function fetchOrder(orderId) {
    const o = await neonDb.getOrder(orderId, userAccountState.email);
    currentOrder = { ...(currentOrder || {}), ...o };
    return currentOrder;
}

async function applyPaidOrder(o) {
    if (o.applied) {
        // Plan sudah diaktifkan otomatis oleh server (cek gateway / webhook) → segarkan akun sekali
        if (notifiedPaid.has(o.orderId)) return false;
        notifiedPaid.add(o.orderId);
        try { await refreshSessionNow(); } catch (e) { /* abaikan */ }
        if (o.discountCode && window.resetDiscountCode) window.resetDiscountCode();
        appendTerminalLog(`Pembayaran ${o.orderId} lunas via QRIS FluxPay. ${o.planLabel} aktif.`, 'success');
        showToast(`${o.planLabel} sudah aktif di akun kamu.`, 'success', { title: 'Pembayaran lunas', duration: 5000 });
        window.loadMyBills();
        return true;
    }
    notifiedPaid.add(o.orderId);
    const r = await neonDb.claimOrder(o.orderId, userAccountState.email);
    const claimed = r.order;
    applyServerUser(r.user);
    currentOrder = { ...o, ...claimed, applied: true };
    // Kode diskon sudah terpakai di pesanan lunas ini: lepas dari form
    if (o.discountCode && window.resetDiscountCode) window.resetDiscountCode();
    const until = fmtDate(r.periodEnd, true);
    if (r.addon || claimed.planKey === 'addon') {
        appendTerminalLog(`Pembayaran ${o.orderId} lunas. Tambah Limit +15 aktif sampai ${until} (total ${userAccountState.remainingLimit} limit). Bill ${r.invoiceId}.`, 'success');
        showToast(`+15 limit aktif sampai ${until} · total ${userAccountState.remainingLimit} limit. Custom Order ID terbuka di Profil.`, 'success', { title: 'Tambah Limit aktif', duration: 5000 });
    } else {
        appendTerminalLog(`Pembayaran ${o.orderId} lunas. ${claimed.planLabel} aktif sampai ${until} (${userAccountState.remainingLimit} limit, reset 00.00 WIB ke ${userAccountState.dailyLimit || ''}). Bill ${r.invoiceId}.`, 'success');
        showToast(`${claimed.planLabel} ${r.renewing ? 'diperpanjang' : 'aktif'} sampai ${until} · ${(DAILY_LIMIT[claimed.planKey] || 0).toLocaleString('id-ID')} limit/hari, reset otomatis 00.00 WIB.`, 'success', { title: 'Pembayaran lunas', duration: 5000 });
    }
    window.loadMyBills();
    return true;
}

function btn(html, cls, onClick) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = cls; b.innerHTML = html; b.onclick = onClick;
    return b;
}

function renderStatus(o) {
    const st = o.status;
    const ic = $('pay-status-ic');
    const meta = {
        pending:   ['fa-hourglass-half', '', 'Menunggu pembayaran', 'Scan QRIS lalu bayar sesuai nominal. Status dicek otomatis, plan langsung aktif begitu pembayaran masuk.'],
        expired:   ['fa-clock', '', 'QR sudah kedaluwarsa', 'Batas waktu pembayaran habis. Buat pesanan baru untuk mendapatkan QRIS baru.'],
        waiting:   ['fa-paper-plane', '', 'Bukti terkirim ke admin', 'Admin sedang mencocokkan pembayaran. Plan aktif otomatis begitu admin menandai lunas.'],
        paid:      ['fa-circle-check', 'ok', 'Pembayaran lunas', o.planKey === 'addon'
            ? `Tambah Limit +15 sudah aktif${userAccountState.addonExpiresAt ? ` sampai ${fmtDate(userAccountState.addonExpiresAt, true)}` : ''}. Custom Order ID terbuka di Profil.`
            : `${o.planLabel} sudah aktif di akun kamu${userAccountState.planExpiresAt ? ` sampai ${fmtDate(userAccountState.planExpiresAt, true)}` : ''}. Lihat bill di halaman Pricing.`],
        rejected:  ['fa-circle-xmark', 'danger', 'Pembayaran ditolak', 'Admin tidak menemukan pembayaran untuk Order ID ini. Hubungi admin bila ini keliru.'],
        cancelled: ['fa-ban', 'danger', 'Pesanan dibatalkan', 'Pesanan ini sudah dibatalkan. Buat pesanan baru kalau ingin upgrade.']
    }[st] || ['fa-circle-info', '', st, ''];
    if (ic) { ic.className = `pay-status-ic ${meta[1]}`; ic.innerHTML = `<i class="fa-solid ${meta[0]}"></i>`; }
    $('pay-status-title').textContent = meta[2];
    $('pay-status-desc').textContent = meta[3];
    $('pay-sum-order').textContent = o.orderId;
    $('pay-sum-plan').textContent = o.planKey === 'addon' ? `${o.planLabel} · +15 limit · 24 jam` : `${o.planLabel} · ${(DAILY_LIMIT[o.planKey] || 0).toLocaleString('id-ID')} limit/hari`;
    $('pay-sum-amount').textContent = o.amountNum ? formatRupiah(o.amountNum) : o.amount;
    const chip = $('pay-sum-status'); chip.textContent = STATUS_TEXT[st] || st; chip.className = `order-chip st-${st}`;

    const act = $('pay-status-actions'); act.innerHTML = '';
    const close = btn('<i class="fa-solid fa-xmark"></i> Tutup', 'btn-cancel-pay', () => window.closePlanPaymentModal());
    if (['pending', 'waiting'].includes(st)) {
        if (o.qrString) act.appendChild(btn('<i class="fa-solid fa-qrcode"></i> Lihat Pembayaran', 'btn-paid', () => viewPayment()));
        act.appendChild(btn('<i class="fa-solid fa-ban"></i> Batalkan Pemesanan', 'btn-danger-pay', () => cancelCurrentOrder()));
        act.appendChild(close);
        $('pay-status-poll')?.classList.remove('hidden');
        startPoll();
    } else {
        $('pay-status-poll')?.classList.add('hidden');
        stopPoll();
        if (['rejected', 'cancelled', 'expired'].includes(st)) {
            act.appendChild(btn('<i class="fa-solid fa-rotate"></i> Buat Pesanan Baru', 'btn-paid', () => {
                pendingPaymentPlan = { key: o.planKey, label: o.planLabel, price: o.amountNum ? formatRupiah(o.amountNum) : o.amount, limit: o.limit, discountCode: o.discountCode || null };
                currentOrder = null; window.generateDynamicQris();
            }));
        }
        act.appendChild(close);
    }
}

function modalOpen() { const m = $('plan-qr-modal'); return !!m && !m.classList.contains('pointer-events-none'); }
// Cek status otomatis tiap 5 detik selama modal pembayaran terbuka (QR maupun status)
function startPoll() {
    if (pollTimer) return;
    pollTimer = setInterval(async () => {
        if (!currentOrder || !currentOrder.orderId || !modalOpen()) return stopPoll();
        if (!['pending', 'waiting'].includes(currentOrder.status) || !currentOrder.expiresAt) return;
        try {
            const before = currentOrder.status;
            const o = await fetchOrder(currentOrder.orderId);
            if (o.status === 'paid') {
                stopPoll(); stopQrisTimer();
                await applyPaidOrder(o).catch(() => {});
                renderStatus(currentOrder); showPayView('status'); window.loadMyOrders();
            } else if (o.status !== before) { stopQrisTimer(); renderStatus(o); showPayView('status'); }
        } catch (e) { /* abaikan, coba lagi */ }
    }, 5000);
}

window.checkOrderStatus = async function(orderId) {
    const id = orderId || currentOrder?.orderId;
    if (!id) return;
    const b = $('btn-check-status');
    const old = b?.innerHTML;
    if (b) { b.disabled = true; b.innerHTML = '<i class="fa-solid fa-spinner animate-spin"></i> Mengecek...'; }
    try {
        let o = await fetchOrder(id);
        if (o.status === 'pending' && o.expiresAt && Date.now() > o.expiresAt) o = { ...o, status: 'expired' };
        if (o.status === 'paid') { stopQrisTimer(); await applyPaidOrder(o); }
        renderStatus(currentOrder.status === 'paid' ? currentOrder : o);
        showPayView('status');
    } catch (e) {
        showToast('Gagal cek status: ' + e.message, 'error');
    } finally {
        if (b) { b.disabled = false; b.innerHTML = old; }
    }
};

function viewPayment() {
    const o = currentOrder; if (!o) return;
    pendingPaymentPlan = { key: o.planKey, label: o.planLabel, price: o.amountNum ? formatRupiah(o.amountNum) : o.amount, limit: o.limit, discountCode: o.discountCode || null };
    qrisState.orderId = o.orderId;
    qrisState.amount = o.amountNum || parseRupiah(o.amount);
    qrisState.payload = o.qrString || '';
    qrisState.expiresAt = o.expiresAt || 0;
    qrisState.ttl = DEFAULT_TTL_MS;
    if (!qrisState.payload) { showToast('QRIS pesanan ini tidak tersedia, buat pesanan baru.', 'warn'); return; }
    if ($('pay-modal-title')) $('pay-modal-title').textContent = `Pembayaran ${o.planLabel}`;
    if ($('pay-modal-price')) $('pay-modal-price').textContent = formatRupiah(qrisState.amount);
    paintQr();
    showPayView('qr');
}

function sendProofToAdmin() {
    const o = currentOrder; if (!o) return;
    const text = [
        'Halo Admin Ayaka Motion, saya sudah bayar via QRIS.',
        '',
        `Order ID : ${o.orderId}`,
        `Plan     : ${o.planLabel}${o.limit ? ` (${o.limit} limit)` : ''}`,
        `Total    : ${o.amountNum ? formatRupiah(o.amountNum) : o.amount}`,
        `Email    : ${userAccountState.email}`,
        `Waktu    : ${nowString()}`,
        '',
        'Bukti pembayaran (screenshot) saya lampirkan di chat ini. Mohon dicek, terima kasih.'
    ].join('\n');
    // buka WA lebih dulu (sinkron) supaya tidak diblokir popup blocker
    window.open(`https://wa.me/${ADMIN_WA}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    neonDb.markOrderWaiting(o.orderId, userAccountState.email)
        .then(r => { currentOrder = { ...o, ...r }; renderStatus(currentOrder); showToast('Bukti dikirim ke WA admin. Lampirkan screenshot pembayaran di chat.', 'success', { title: 'Terkirim' }); })
        .catch(e => showToast('Gagal update status: ' + e.message, 'error'));
}

async function cancelCurrentOrder() {
    const o = currentOrder; if (!o) return;
    const ok = await window.showConfirm(`Pesanan ${o.orderId} akan dibatalkan. Kalau kamu sudah bayar, jangan batalkan, status akan berubah lunas otomatis.`,
        { title: 'Batalkan pemesanan?', okText: 'Batalkan', cancelText: 'Kembali', danger: true });
    if (!ok) return;
    try {
        const r = await neonDb.cancelOrder(o.orderId, userAccountState.email);
        currentOrder = { ...o, ...r };
        stopQrisTimer();
        renderStatus(currentOrder);
        showToast(`Pesanan ${o.orderId} dibatalkan.`, 'info');
        window.loadMyOrders();
    } catch (e) { showToast('Gagal membatalkan: ' + e.message, 'error'); }
}

// Buka status pesanan dari daftar "Pesanan Saya"
window.openOrderStatus = async function(orderId) {
    currentOrder = { orderId };
    openModal();
    showPayView('status');
    $('pay-status-title').textContent = 'Mengecek pesanan…';
    $('pay-status-desc').textContent = orderId;
    $('pay-status-actions').innerHTML = '';
    await window.checkOrderStatus(orderId);
};

// ---------------- Pesanan Saya ----------------
function esc(v) { return String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
// Transaksi yang boleh dihapus dari daftar: dibatalkan, ditolak, kedaluwarsa, atau lunas & plan sudah aktif
function canDeleteOrder(o, st) { return ['cancelled', 'rejected', 'expired'].includes(st) || (st === 'paid' && o.applied); }
let myOrdersCache = [];
window.loadMyOrders = async function() {
    const list = $('my-orders-list'); if (!list) return;
    if (!userAccountState.isLoggedIn) { list.innerHTML = '<p class="text-[11px] font-semibold text-gray-500">Login dulu untuk melihat pesanan kamu.</p>'; return; }
    try {
        const rows = await neonDb.getMyOrders(userAccountState.email);
        myOrdersCache = rows;
        if (!rows.length) { list.innerHTML = '<p class="text-[11px] font-semibold text-gray-500">Belum ada pesanan.</p>'; return; }
        list.innerHTML = rows.map(o => {
            const st = o.status === 'pending' && o.expiresAt && Date.now() > o.expiresAt ? 'expired' : o.status;
            return `<div class="order-row">
                <div class="min-w-0">
                    <b class="font-mono text-[11px] block truncate">${esc(o.orderId)}</b>
                    <span class="text-[10px] font-semibold text-gray-500">${esc(o.planLabel)} · ${o.amountNum ? formatRupiah(o.amountNum) : esc(o.amount)} · ${esc(o.dateString || '')}</span>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                    <span class="order-chip st-${st}">${STATUS_TEXT[st] || esc(st)}</span>
                    <button type="button" class="neo-btn px-2.5 py-1.5 text-[10px]" onclick="openOrderStatus('${esc(o.orderId)}')">Cek</button>
                    ${canDeleteOrder(o, st) ? `<button type="button" class="neo-btn btn-del-orders px-2.5 py-1.5 text-[10px]" title="Hapus transaksi" aria-label="Hapus transaksi ${esc(o.orderId)}" onclick="deleteMyOrders('${esc(o.orderId)}')"><i class="fa-solid fa-trash-can"></i></button>` : ''}
                </div></div>`;
        }).join('');
    } catch (e) {
        list.innerHTML = `<p class="text-[11px] font-semibold text-gray-500">Gagal memuat pesanan: ${esc(e.message)}</p>`;
    }
};

// Hapus transaksi pembelian Plan (satu pesanan, atau semua yang sudah selesai bila orderId kosong)
window.deleteMyOrders = async function(orderId) {
    if (!userAccountState.isLoggedIn) return showToast('Login dulu untuk menghapus transaksi.', 'warn');
    if (!orderId) {
        const n = myOrdersCache.filter(o => canDeleteOrder(o, o.status === 'pending' && o.expiresAt && Date.now() > o.expiresAt ? 'expired' : o.status)).length;
        if (!n) return showToast('Tidak ada transaksi yang bisa dihapus. Pesanan yang masih menunggu bayar / verifikasi tidak bisa dihapus.', 'info');
        const ok = await window.showConfirm(`${n} transaksi yang sudah selesai (lunas, dibatalkan, ditolak, kedaluwarsa) akan dihapus dari daftar. Pesanan yang masih diproses tidak ikut terhapus. Plan yang sudah aktif tidak terpengaruh.`,
            { title: 'Hapus transaksi?', okText: 'Hapus', cancelText: 'Kembali', danger: true });
        if (!ok) return;
    } else {
        const ok = await window.showConfirm(`Transaksi ${orderId} akan dihapus dari daftar Pesanan Saya. Plan yang sudah aktif tidak terpengaruh.`,
            { title: 'Hapus transaksi?', okText: 'Hapus', cancelText: 'Kembali', danger: true });
        if (!ok) return;
    }
    const btn = $('btn-delete-orders'); if (btn) btn.disabled = true;
    try {
        const r = await neonDb.deleteMyOrders(orderId);
        showToast(r.count ? `${r.count} transaksi dihapus.` : 'Tidak ada transaksi yang dihapus.', r.count ? 'success' : 'info');
        await window.loadMyOrders();
    } catch (e) { showToast('Gagal menghapus: ' + e.message, 'error'); }
    finally { if (btn) btn.disabled = false; }
};

// ---------------- Admin: verifikasi pesanan ----------------
let adminFilter = 'active';
function adminCred() { try { return JSON.parse(sessionStorage.getItem('ayaka-admin-cred') || 'null'); } catch (e) { return null; } }
window.loadAdminOrders = async function() {
    const list = $('admin-orders-list'); if (!list) return;
    const cred = adminCred();
    if (!cred) { list.innerHTML = '<p class="text-[11px] font-semibold text-gray-500">Login admin dulu.</p>'; return; }
    list.innerHTML = '<p class="pay-wait"><i class="fa-solid fa-spinner animate-spin"></i> Memuat…</p>';
    try {
        let rows = await neonDb.adminListOrders(cred);
        rows = rows.map(o => ({ ...o, status: o.status === 'pending' && o.expiresAt && Date.now() > o.expiresAt ? 'expired' : o.status, rawStatus: o.status }));
        if (adminFilter === 'active') rows = rows.filter(o => ['waiting', 'pending', 'expired'].includes(o.status));
        if (!rows.length) { list.innerHTML = '<p class="text-[11px] font-semibold text-gray-500">Tidak ada pesanan yang perlu dicek.</p>'; return; }
        list.innerHTML = rows.map(o => `<div class="order-row admin">
            <div class="min-w-0 flex-1">
                <div class="flex items-center gap-1.5 flex-wrap"><b class="font-mono text-[11px]">${esc(o.orderId)}</b><span class="order-chip st-${o.status}">${STATUS_TEXT[o.status] || esc(o.status)}</span></div>
                <span class="text-[10px] font-semibold text-gray-500 block truncate">${esc(o.email)}</span>
                <span class="text-[10px] font-bold block">${esc(o.planLabel)} · ${o.amountNum ? formatRupiah(o.amountNum) : esc(o.amount)} · ${esc(o.dateString || '')}</span>
            </div>
            ${['waiting', 'pending', 'expired'].includes(o.status) ? `<div class="flex flex-col gap-1.5 shrink-0">
                <button type="button" class="btn-mini ok" onclick="adminSetOrder('${esc(o.orderId)}','paid')"><i class="fa-solid fa-check"></i> Lunas</button>
                <button type="button" class="btn-mini no" onclick="adminSetOrder('${esc(o.orderId)}','rejected')"><i class="fa-solid fa-xmark"></i> Tolak</button>
            </div>` : ''}
        </div>`).join('');
    } catch (e) {
        list.innerHTML = `<p class="text-[11px] font-semibold text-gray-500">Gagal memuat: ${esc(e.message)}</p>`;
    }
};
window.adminSetOrder = async function(orderId, status) {
    const cred = adminCred(); if (!cred) return showToast('Login admin dulu.', 'warn');
    const ok = await window.showConfirm(status === 'paid'
        ? `Tandai ${orderId} LUNAS? Plan langsung aktif di akun pembeli.`
        : `Tolak pembayaran ${orderId}?`, { title: status === 'paid' ? 'Konfirmasi lunas' : 'Tolak pembayaran', okText: status === 'paid' ? 'Ya, lunas' : 'Tolak', danger: status !== 'paid' });
    if (!ok) return;
    try {
        await neonDb.adminSetOrderStatus(cred, orderId, status);
        showToast(`Pesanan ${orderId} ${status === 'paid' ? 'ditandai lunas' : 'ditolak'}.`, status === 'paid' ? 'success' : 'info');
        window.loadAdminOrders();
    } catch (e) { showToast('Gagal: ' + e.message, 'error'); }
};
document.addEventListener('click', e => {
    const b = e.target.closest('#admin-order-filter button[data-f]');
    if (!b) return;
    adminFilter = b.dataset.f;
    b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    window.loadAdminOrders();
});

// =======================================================
// KODE VOUCHER / LISENSI (menu Pricing) — tombol "Aktivasi Kode" fokus ke kolom voucher
// =======================================================
window.openRedeemModal = function(planType) {
    if (!userAccountState.isLoggedIn) {
        showToast("Silakan login akun terlebih dahulu sebelum mengaktifkan Plan!");
        window.setActiveTab('profil');
        return;
    }
    targetUpgradePlan = planType || 'pro';
    const label = document.getElementById('redeem-target-label');
    if (label && planType) {
        label.textContent = planType === 'addon'
            ? 'Tambah Limit (+15 Limit · 24 Jam) — masukkan kode dari admin.'
            : ({ enterprise: 'Upgrade ke Plan Enterprise (200 Limit/Hari · 1 Tahun) — masukkan kode dari admin.',
                 max: 'Upgrade ke Plan Max (1.000 Limit/Hari · 1 Bulan) — masukkan kode dari admin.',
                 ultimate: 'Upgrade ke Plan Ultimate (1.000 Limit/Hari · 1 Tahun) — masukkan kode dari admin.' }[planType]
               || 'Upgrade ke Plan Pro (100 Limit/Hari · 1 Bulan) — masukkan kode dari admin.');
    }
    window.setActiveTab('plan');
    setTimeout(() => {
        const input = document.getElementById('redeem-code-input');
        if (input) { input.scrollIntoView({ behavior: 'smooth', block: 'center' }); input.focus({ preventScroll: true }); }
    }, 350);
};

// Modal sudah diganti kolom voucher di Pricing; dipertahankan agar pemanggilan lama tidak error
window.closeRedeemModal = function() {};

// =======================================================
// REDEEM VOUCHER → Validasi ke tabel `vouchers`
// =======================================================
window.handleRedeemPlanCode = async function() {
    if (!userAccountState.isLoggedIn) {
        showToast("Silakan login akun terlebih dahulu!");
        window.closeRedeemModal();
        window.setActiveTab('profil');
        return;
    }

    const codeInput = document.getElementById('redeem-code-input');
    const code = codeInput ? codeInput.value.trim().toUpperCase() : '';
    if (!code) {
        showToast("Masukkan kode lisensi terlebih dahulu!");
        return;
    }

    const btn = document.getElementById('btn-redeem-code');
    const originalBtnText = btn?.innerHTML;
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = `<i class="fa-solid fa-spinner animate-spin"></i> Memverifikasi...`;
    }

    try {
        // Validasi voucher langsung ke tabel `vouchers` di Neon DB
        const res = await neonDb.redeemVoucher(code, userAccountState.email);

        if (res && res.success) {
            applyServerUser(res.user);
            window.loadMyBills();

            if (codeInput) codeInput.value = '';
            window.closeRedeemModal();

            appendTerminalLog(
                `Voucher ${code} berhasil di-redeem. Plan: ${res.planKey.toUpperCase()} (${res.maxLimit} limit) sampai ${fmtDate(res.periodEnd, true)}.`,
                "success"
            );
            showToast(res.addon ? `Tambah Limit +15 aktif sampai ${fmtDate(res.periodEnd, true)}.` : `Plan ${res.planKey.toUpperCase()} aktif sampai ${fmtDate(res.periodEnd)} (${(DAILY_LIMIT[res.planKey] || 0).toLocaleString('id-ID')} limit/hari, reset 00.00 WIB).`);
        } else {
            appendTerminalLog(`Voucher ${code} gagal: ${res?.error || 'Tidak valid'}`, "error");
            showToast(res?.error || "Kode voucher tidak valid atau sudah dipakai!");
        }
    } catch (e) {
        console.error('Redeem voucher error:', e);
        if (e.data?.loggedIn === false) refreshSessionNow();
        showToast("Gagal redeem voucher: " + e.message);
    } finally {
        if (btn && originalBtnText) {
            btn.disabled = false;
            btn.innerHTML = originalBtnText;
        }
    }
};

// =======================================================
// BILL BULANAN (Pro = 1 bill, Enterprise = 12 bill)
// =======================================================
const PHASE_TEXT = { current: 'Berjalan', upcoming: 'Akan datang', done: 'Selesai' };
// Bulan berikutnya (Prabayar · Akan datang) tidak ditampilkan; data bill tetap utuh di database
window.loadMyBills = async function() {
    const list = $('my-bills-list'); if (!list) return;
    if (!userAccountState.isLoggedIn) { list.innerHTML = '<p class="text-[11px] font-semibold text-gray-500">Login dulu untuk melihat bill kamu.</p>'; return; }
    try {
        const rows = await neonDb.myBills();
        if (!rows.length) { list.innerHTML = '<p class="text-[11px] font-semibold text-gray-500">Belum ada bill. Bill Free 3 hari dibuat saat kamu klaim Starter di Profil, bill Pro / Enterprise setelah pembayaran lunas.</p>'; return; }
        // Kelompokkan per invoice
        const groups = [];
        const byInv = {};
        for (const b of rows) {
            if (!byInv[b.invoiceId]) { byInv[b.invoiceId] = { ...b, items: [] }; groups.push(byInv[b.invoiceId]); }
            byInv[b.invoiceId].items.push(b);
        }
        const now = serverNow();
        list.innerHTML = groups.map(g => {
            const items = g.items.sort((a, b) => a.cycleIndex - b.cycleIndex);
            const first = items[0], last = items[items.length - 1];
            const total = items.reduce((t, b) => t + b.amountNum, 0);
            const lim = items.reduce((t, b) => t + b.limit, 0);
            const active = last.periodEnd > now && first.periodStart <= now && g.status !== 'expired';
            const cur = items.find(b => b.phase === 'current');
            return `<details class="bill-card${g.planKey === 'free' ? ' bill-single' : ''}" ${active ? 'open' : ''}>
                <summary>
                    <div class="min-w-0">
                        <b class="font-mono text-[11px] block truncate">${esc(g.invoiceId)}</b>
                        <span class="text-[10px] font-semibold text-gray-500 block">${esc(g.planLabel)} · ${PLAN_CONFIG[g.planKey]?.durationLabel || ''} · ${lim} limit · ${total ? formatRupiah(total) : (String(g.source || '').startsWith('voucher') ? 'Voucher' : 'Rp 0')}</span>
                        <span class="text-[10px] font-bold block">${esc(fmtDate(first.periodStart))} → ${esc(fmtDate(last.periodEnd))}</span>
                    </div>
                    <span class="order-chip ${active ? 'st-paid' : 'st-cancelled'}">${active ? (g.planKey === 'free' ? 'Aktif 3 Hari' : cur ? `Bulan ${cur.cycleIndex}/${cur.cycleTotal}` : 'Aktif') : (first.periodStart > now ? 'Antre' : 'Berakhir')}</span>
                </summary>
                ${g.planKey === 'free' ? '' : `<div class="bill-months">
                    ${items.filter(b => b.phase !== 'upcoming').map(b => `<div class="bill-month ph-${b.phase}">
                        <span class="bm-idx">${b.cycleIndex}</span>
                        <div class="min-w-0 flex-1"><b class="text-[11px] block">${esc(b.periodLabel || '')}</b>
                            <span class="text-[10px] font-semibold text-gray-500">${esc(fmtDate(b.periodStart))} – ${esc(fmtDate(b.periodEnd))}</span></div>
                        <span class="text-[10px] font-black">${b.amountNum ? formatRupiah(b.amountNum) : (b.cycleIndex > 1 ? 'Prabayar' : '-')}</span>
                        <span class="order-chip ${b.phase === 'current' ? 'st-paid' : b.phase === 'done' ? 'st-cancelled' : ''}">${PHASE_TEXT[b.phase]}</span>
                    </div>`).join('')}
                    ${g.orderId ? `<p class="text-[10px] font-semibold text-gray-500 pt-1">Order: <span class="font-mono">${esc(g.orderId)}</span></p>` : ''}
                </div>`}
            </details>`;
        }).join('');
    } catch (e) {
        list.innerHTML = `<p class="text-[11px] font-semibold text-gray-500">Gagal memuat bill: ${esc(e.message)}</p>`;
    }
};
