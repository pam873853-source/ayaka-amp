// =======================================================
// NOTIFIKASI CUSTOM (toast + dialog konfirmasi)
// =======================================================
function guessType(msg) {
    const m = String(msg).toLowerCase();
    if (/(gagal|error|tidak valid|habis|kedaluwarsa|tidak ditemukan|maksimal|ditolak)/.test(m)) return 'error';
    if (/(silakan|mohon|masukkan|pilih|isi |terlebih dahulu|pastikan)/.test(m)) return 'warn';
    if (/(berhasil|sukses|selamat|aktif|disalin|tersimpan|terkirim|diterima|dibersihkan)/.test(m)) return 'success';
    return 'info';
}
const TOAST_META = {
    success: { icon: 'fa-circle-check', title: 'Berhasil' },
    error:   { icon: 'fa-circle-xmark', title: 'Gagal' },
    warn:    { icon: 'fa-triangle-exclamation', title: 'Perhatian' },
    info:    { icon: 'fa-circle-info', title: 'Info' }
};
function toastStack() {
    let el = document.getElementById('ay-toast-stack');
    if (!el) {
        el = document.createElement('div');
        el.id = 'ay-toast-stack';
        el.setAttribute('aria-live', 'polite');
        document.body.appendChild(el);
    }
    return el;
}
export function showToast(msg, type, opts = {}) {
    if (typeof type === 'object') { opts = type; type = undefined; }
    type = type || guessType(msg);
    const meta = TOAST_META[type] || TOAST_META.info;
    const ms = opts.duration ?? (type === 'error' ? 4200 : 3000);
    const stack = toastStack();
    while (stack.children.length >= 3) stack.firstChild.remove();
    const t = document.createElement('div');
    t.className = `ay-toast ay-toast-${type}`;
    t.setAttribute('role', type === 'error' ? 'alert' : 'status');
    t.innerHTML = `<span class="ay-toast-ic"><i class="fa-solid ${meta.icon}"></i></span>
        <span class="ay-toast-body"><b>${opts.title || meta.title}</b><span></span></span>
        <button type="button" class="ay-toast-x" aria-label="Tutup"><i class="fa-solid fa-xmark"></i></button>
        <span class="ay-toast-bar" style="animation-duration:${ms}ms"></span>`;
    t.querySelector('.ay-toast-body span').textContent = msg;
    const close = () => { if (t.dataset.out) return; t.dataset.out = '1'; t.classList.add('out'); setTimeout(() => t.remove(), 260); };
    t.querySelector('.ay-toast-x').onclick = close;
    let timer = setTimeout(close, ms);
    t.addEventListener('pointerenter', () => { clearTimeout(timer); t.classList.add('hold'); });
    t.addEventListener('pointerleave', () => { t.classList.remove('hold'); timer = setTimeout(close, 1500); });
    stack.appendChild(t);
    requestAnimationFrame(() => t.classList.add('in'));
    return close;
}

// Dialog konfirmasi pengganti confirm() bawaan browser → Promise<boolean>
export function showConfirm(message, opts = {}) {
    return new Promise(resolve => {
        const wrap = document.createElement('div');
        wrap.className = 'ay-dialog';
        wrap.innerHTML = `<div class="ay-dialog-card" role="dialog" aria-modal="true">
            <span class="ay-dialog-ic ${opts.danger ? 'danger' : ''}"><i class="fa-solid ${opts.icon || (opts.danger ? 'fa-triangle-exclamation' : 'fa-circle-question')}"></i></span>
            <h4></h4><p></p>
            <div class="ay-dialog-act">
                <button type="button" class="ay-btn-ghost" data-v="0"></button>
                <button type="button" class="ay-btn-solid ${opts.danger ? 'danger' : ''}" data-v="1"></button>
            </div></div>`;
        wrap.querySelector('h4').textContent = opts.title || 'Konfirmasi';
        wrap.querySelector('p').textContent = message;
        wrap.querySelector('[data-v="0"]').textContent = opts.cancelText || 'Batal';
        wrap.querySelector('[data-v="1"]').textContent = opts.okText || 'Ya, lanjutkan';
        const done = v => { wrap.classList.remove('in'); setTimeout(() => wrap.remove(), 220); document.removeEventListener('keydown', onKey); resolve(v); };
        const onKey = e => { if (e.key === 'Escape') done(false); if (e.key === 'Enter') done(true); };
        wrap.addEventListener('click', e => {
            if (e.target === wrap) return done(false);
            const b = e.target.closest('[data-v]'); if (b) done(b.dataset.v === '1');
        });
        document.addEventListener('keydown', onKey);
        document.body.appendChild(wrap);
        requestAnimationFrame(() => { wrap.classList.add('in'); wrap.querySelector('[data-v="1"]').focus(); });
    });
}

export function copyTextValue(text) {
    const tempInput = document.createElement('input');
    tempInput.value = text;
    document.body.appendChild(tempInput);
    tempInput.select();
    document.execCommand('copy');
    document.body.removeChild(tempInput);
    showToast("Disalin ke clipboard!");
}

export function appendTerminalLog(message, type = 'info') {
    const term = document.getElementById('activation-terminal-log');
    if (!term) return;
    const now = new Date();
    const timeStamp = now.toLocaleTimeString('id-ID', { hour12: false });
    let colorClass = 'text-emerald-400';
    let prefix = 'INFO';
    if (type === 'warn') { colorClass = 'text-amber-300'; prefix = 'WARN'; }
    else if (type === 'error') { colorClass = 'text-rose-400'; prefix = 'ERR '; }
    else if (type === 'success') { colorClass = 'text-yellow-300'; prefix = 'OK  '; }
    const line = document.createElement('div');
    line.className = `${colorClass} break-words`;
    line.textContent = `[${timeStamp}] [${prefix}] ${message}`;
    term.appendChild(line);
    term.scrollTop = term.scrollHeight;
}

export function clearActivationTerminal() {
    const term = document.getElementById('activation-terminal-log');
    if (!term) return;
    term.innerHTML = `<div class="text-zinc-400">[SYSTEM] Log terminal dibersihkan. Siap memantau...</div>`;
}

window.showToast = showToast;
window.showConfirm = showConfirm;
window.showCustomToast = showToast;
window.copyTextValue = copyTextValue;
window.clearActivationTerminal = clearActivationTerminal;