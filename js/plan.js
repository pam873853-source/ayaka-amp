import { showToast, appendTerminalLog } from './utils.js';
import { userAccountState, saveUserState, syncUserToDB } from './user-session.js';
import { neonDb } from './neon-client.js';
import { buildDynamicQris, renderQrDataUrl, parseRupiah, formatRupiah, QRIS_TTL_MS, QRIS_MERCHANT } from './qris.js';

let targetUpgradePlan = 'pro';
let pendingPaymentPlan = { key: 'pro', label: 'Plan Pro', price: 'Rp 35.000', limit: 500 };
let qrisState = { orderId: '', amount: 0, payload: '', expiresAt: 0, timer: null };

// =======================================================
// QRIS DINAMIS + TIMER 2 MENIT
// =======================================================
// Format: GPA.YYMMDDHHmm + 4 karakter acak, contoh GPA.2612181113X7QK
function makeOrderId() {
    const d = new Date();
    const p2 = n => String(n).padStart(2, '0');
    const stamp = `${String(d.getFullYear()).slice(2)}${p2(d.getMonth() + 1)}${p2(d.getDate())}${p2(d.getHours())}${p2(d.getMinutes())}`;
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let r = '';
    const rnd = crypto.getRandomValues(new Uint8Array(4));
    for (const b of rnd) r += chars[b % chars.length];
    return `GPA.${stamp}${r}`;
}

// Tombol "Ya, saya sudah bayar" muncul setelah user sempat scan QR
const PAID_BUTTON_DELAY_MS = 8000;
let paidRevealTimer = null;
function resetPaidButton() {
    if (paidRevealTimer) clearInterval(paidRevealTimer);
    paidRevealTimer = null;
    const wrap = document.getElementById('pay-confirm-wrap');
    const wait = document.getElementById('pay-wait');
    const secEl = document.getElementById('pay-wait-sec');
    if (wrap) wrap.classList.remove('show');
    if (wait) wait.classList.remove('hidden');
    ['pay-step-2', 'pay-step-3'].forEach(id => document.getElementById(id)?.classList.remove('done'));
    setGreenSubmitButtonState(false);
    const start = Date.now();
    const tick = () => {
        const left = Math.max(0, PAID_BUTTON_DELAY_MS - (Date.now() - start));
        if (secEl) secEl.textContent = Math.ceil(left / 1000);
        if (left <= 0) {
            clearInterval(paidRevealTimer); paidRevealTimer = null;
            if (isQrisExpired()) return;
            if (wait) wait.classList.add('hidden');
            if (wrap) wrap.classList.add('show');
            document.getElementById('pay-step-2')?.classList.add('done');
            setGreenSubmitButtonState(true);
        }
    };
    tick();
    paidRevealTimer = setInterval(tick, 250);
}

function stopQrisTimer() {
    if (qrisState.timer) clearInterval(qrisState.timer);
    qrisState.timer = null;
}

function isQrisExpired() {
    return !qrisState.expiresAt || Date.now() >= qrisState.expiresAt;
}

function renderQrisTimer() {
    const left = Math.max(0, qrisState.expiresAt - Date.now());
    const sec = Math.ceil(left / 1000);
    const mm = String(Math.floor(sec / 60)).padStart(2, '0');
    const ss = String(sec % 60).padStart(2, '0');
    const timerEl = document.getElementById('qris-timer');
    const barEl = document.getElementById('qris-timer-bar');
    const overlay = document.getElementById('qris-expired-overlay');
    const img = document.getElementById('qris-image');
    if (timerEl) timerEl.textContent = `${mm}:${ss}`;
    if (barEl) barEl.style.width = `${(left / QRIS_TTL_MS) * 100}%`;
    if (left <= 0) {
        stopQrisTimer();
        if (overlay) overlay.classList.remove('hidden');
        if (img) img.classList.add('blur-sm', 'opacity-30');
        const statusEl = document.getElementById('qris-status');
        if (statusEl) statusEl.textContent = 'QR kedaluwarsa';
        if (paidRevealTimer) { clearInterval(paidRevealTimer); paidRevealTimer = null; }
        document.getElementById('pay-confirm-wrap')?.classList.remove('show');
        const wait = document.getElementById('pay-wait');
        if (wait) { wait.classList.remove('hidden'); wait.innerHTML = '<i class="fa-solid fa-clock"></i><span>QR kedaluwarsa. Buat QR baru untuk melanjutkan.</span>'; }
        setGreenSubmitButtonState(false);
    }
}

window.generateDynamicQris = function() {
    stopQrisTimer();
    const amount = parseRupiah(pendingPaymentPlan.price);
    const img = document.getElementById('qris-image');
    const overlay = document.getElementById('qris-expired-overlay');
    const orderEl = document.getElementById('qris-order-id');
    const amountEl = document.getElementById('qris-amount');
    const statusEl = document.getElementById('qris-status');
    const errEl = document.getElementById('qris-error');
    if (errEl) errEl.classList.add('hidden');
    try {
        qrisState.orderId = makeOrderId();
        qrisState.amount = amount;
        qrisState.payload = buildDynamicQris(amount, qrisState.orderId);
        qrisState.expiresAt = Date.now() + QRIS_TTL_MS;
        if (img) {
            img.src = renderQrDataUrl(qrisState.payload, 8);
            img.classList.remove('blur-sm', 'opacity-30');
        }
        if (overlay) overlay.classList.add('hidden');
        if (orderEl) orderEl.textContent = qrisState.orderId;
        if (amountEl) amountEl.textContent = formatRupiah(amount);
        if (statusEl) statusEl.textContent = 'Menunggu pembayaran';
        renderQrisTimer();
        qrisState.timer = setInterval(renderQrisTimer, 250);
        const wait = document.getElementById('pay-wait');
        if (wait) wait.innerHTML = '<i class="fa-solid fa-spinner animate-spin"></i><span>Menunggu kamu scan &amp; bayar QR… <b id="pay-wait-sec" class="font-mono">8</b> dtk</span>';
        resetPaidButton();
    } catch (e) {
        console.error('QRIS error:', e);
        qrisState.expiresAt = 0;
        if (errEl) { errEl.textContent = 'Gagal membuat QRIS: ' + e.message; errEl.classList.remove('hidden'); }
    }
};

window.downloadDynamicQris = function() {
    if (isQrisExpired()) { showToast('QR sudah kedaluwarsa, buat QR baru dulu.'); return; }
    const img = document.getElementById('qris-image');
    if (!img || !img.src) return;
    const a = document.createElement('a');
    a.href = img.src;
    a.download = `QRIS-${QRIS_MERCHANT.name.replace(/\s+/g, '-')}-${qrisState.orderId}.gif`;
    document.body.appendChild(a); a.click(); a.remove();
};


// =======================================================
// MODAL PEMBAYARAN QR
// =======================================================
window.openPlanPaymentModal = function(planKey, label, price, limitVal) {
    if (!userAccountState.isLoggedIn) {
        showToast("Silakan login akun terlebih dahulu sebelum melakukan pembayaran Plan!");
        window.setActiveTab('profil');
        return;
    }

    pendingPaymentPlan = { key: planKey, label, price, limit: limitVal };

    const titleEl = document.getElementById('pay-modal-title');
    const priceEl = document.getElementById('pay-modal-price');

    if (titleEl) titleEl.textContent = `Pembayaran ${label}`;
    if (priceEl) priceEl.textContent = price;

    setGreenSubmitButtonState(false);
    window.generateDynamicQris();

    const modal = document.getElementById('plan-qr-modal');
    const content = document.getElementById('plan-qr-modal-content');
    if (modal && content) {
        modal.classList.remove('opacity-0', 'pointer-events-none');
        content.classList.remove('scale-95');
        content.classList.add('scale-100');
    }
};

window.closePlanPaymentModal = function() {
    stopQrisTimer();
    if (paidRevealTimer) { clearInterval(paidRevealTimer); paidRevealTimer = null; }
    qrisState.expiresAt = 0;
    const modal = document.getElementById('plan-qr-modal');
    const content = document.getElementById('plan-qr-modal-content');
    if (modal && content) {
        modal.classList.add('opacity-0', 'pointer-events-none');
        content.classList.remove('scale-100');
        content.classList.add('scale-95');
    }
};

function setGreenSubmitButtonState(enabled) {
    const btn = document.getElementById('btn-submit-payment-proof');
    if (!btn) return;
    if (isQrisExpired()) enabled = false;
    btn.disabled = !enabled;
}

// =======================================================
// "YA, SAYA SUDAH BAYAR" → catat ke tabel `payments` + aktifkan plan
// =======================================================
window.handleConfirmPaid = async function() {
    if (isQrisExpired()) {
        showToast("QR pembayaran sudah kedaluwarsa. Buat QR baru lalu bayar ulang.", 'error');
        setGreenSubmitButtonState(false);
        return;
    }
    const ok = await window.showConfirm(
        `Pastikan kamu sudah membayar ${formatRupiah(qrisState.amount)} untuk Order ${qrisState.orderId}. Pembayaran akan dicek oleh admin.`,
        { title: 'Sudah bayar?', okText: 'Ya, sudah bayar', cancelText: 'Belum', icon: 'fa-qrcode' }
    );
    if (!ok) return;
    if (isQrisExpired()) { showToast("QR keburu kedaluwarsa. Hubungi admin lewat menu Bantuan dengan Order ID kamu.", 'error'); return; }

    const btn = document.getElementById('btn-submit-payment-proof');
    if (btn) { btn.disabled = true; btn.innerHTML = `<i class="fa-solid fa-spinner animate-spin"></i> Memproses...`; }
    stopQrisTimer();
    const orderId = qrisState.orderId;

    try {
        await neonDb.addPayment({
            userEmail: userAccountState.email,
            planKey: pendingPaymentPlan.key,
            planLabel: pendingPaymentPlan.label,
            amount: pendingPaymentPlan.price,
            proofUrl: null,
            dateString: new Date().toLocaleDateString('id-ID') + ' ' + new Date().toLocaleTimeString('id-ID'),
            sessionId: userAccountState.sessionId || null,
            notes: `Upgrade ke ${pendingPaymentPlan.label} (${pendingPaymentPlan.limit} limit) | QRIS ${orderId} ${formatRupiah(qrisState.amount)} | konfirmasi: user menekan "sudah bayar"`
        });

        userAccountState.plan = pendingPaymentPlan.key;
        userAccountState.maxLimit = pendingPaymentPlan.limit;
        userAccountState.remainingLimit = pendingPaymentPlan.limit;
        saveUserState();
        await syncUserToDB();

        document.getElementById('pay-step-3')?.classList.add('done');
        appendTerminalLog(`Pembayaran ${orderId} dikonfirmasi untuk ${pendingPaymentPlan.label}. Limit aktif: ${pendingPaymentPlan.limit}.`, "success");
        window.closePlanPaymentModal();
        showToast(`${pendingPaymentPlan.label} aktif dengan ${pendingPaymentPlan.limit} limit. Order ${orderId}.`, 'success', { title: 'Pembayaran diterima' });
        if (window.syncNeonReports) window.syncNeonReports();
    } catch (e) {
        console.error('Confirm paid error:', e);
        showToast("Gagal memproses pembayaran: " + e.message, 'error');
        qrisState.timer = setInterval(renderQrisTimer, 250);
    } finally {
        if (btn) {
            btn.innerHTML = `<i class="fa-solid fa-circle-check"></i> Ya, saya sudah bayar`;
            setGreenSubmitButtonState(!isQrisExpired());
        }
    }
};
// kompatibilitas nama lama
window.handleSubmitPaymentProof = window.handleConfirmPaid;

// =======================================================
// MODAL REDEEM VOUCHER
// =======================================================
window.openRedeemModal = function(planType) {
    if (!userAccountState.isLoggedIn) {
        showToast("Silakan login akun terlebih dahulu sebelum mengaktifkan Plan!");
        window.setActiveTab('profil');
        return;
    }

    targetUpgradePlan = planType;
    const modal = document.getElementById('redeem-modal');
    const content = document.getElementById('redeem-modal-content');
    const title = document.getElementById('redeem-modal-title');
    const input = document.getElementById('redeem-code-input');

    if (title) {
        title.textContent = planType === 'enterprise'
            ? 'Upgrade ke Plan Enterprise (1000 Limit)'
            : 'Upgrade ke Plan Pro (500 Limit)';
    }
    if (input) input.value = '';

    if (modal && content) {
        modal.classList.remove('opacity-0', 'pointer-events-none');
        content.classList.remove('scale-95');
        content.classList.add('scale-100');
    }
};

window.closeRedeemModal = function() {
    const modal = document.getElementById('redeem-modal');
    const content = document.getElementById('redeem-modal-content');
    if (modal && content) {
        modal.classList.add('opacity-0', 'pointer-events-none');
        content.classList.remove('scale-100');
        content.classList.add('scale-95');
    }
};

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

    const btn = document.querySelector('#redeem-modal-content button[onclick="handleRedeemPlanCode()"]');
    const originalBtnText = btn?.innerHTML;
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = `<i class="fa-solid fa-spinner animate-spin"></i> Memverifikasi...`;
    }

    try {
        // Validasi voucher langsung ke tabel `vouchers` di Neon DB
        const res = await neonDb.redeemVoucher(code, userAccountState.email);

        if (res && res.success) {
            userAccountState.plan = res.planKey;
            userAccountState.maxLimit = res.maxLimit;
            userAccountState.remainingLimit = res.maxLimit;
            saveUserState();

            // Sync plan baru ke tabel users
            await syncUserToDB();

            if (codeInput) codeInput.value = '';
            window.closeRedeemModal();

            appendTerminalLog(
                `Voucher ${code} berhasil di-redeem. Plan: ${res.planKey.toUpperCase()} (${res.maxLimit} limit).`,
                "success"
            );
            showToast(`Selamat! Plan ${res.planKey.toUpperCase()} aktif (${res.maxLimit} limit)!`);
        } else {
            appendTerminalLog(`Voucher ${code} gagal: ${res?.error || 'Tidak valid'}`, "error");
            showToast(res?.error || "Kode voucher tidak valid atau sudah dipakai!");
        }
    } catch (e) {
        console.error('Redeem voucher error:', e);
        showToast("Gagal redeem voucher: " + e.message);
    } finally {
        if (btn && originalBtnText) {
            btn.disabled = false;
            btn.innerHTML = originalBtnText;
        }
    }
};