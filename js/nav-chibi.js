// =======================================================
// NAV CHIBI — maskot di kanan bottom nav (Home & Aktivasi)
// Muncul sesuai tab aktif, melayang naik-turun pelan.
// =======================================================
(function () {
    'use strict';
    function update(tab) {
        const wrap = document.querySelector('.nav-chibi');
        if (!wrap) return;
        let any = false;
        wrap.querySelectorAll('[data-chibi]').forEach(el => {
            const on = el.dataset.chibi === tab;
            el.classList.toggle('on', on);
            if (on) any = true;
        });
        wrap.classList.toggle('show', any);
    }
    function boot() {
        update(window.__currentTab || 'dashboard');
        window.addEventListener('ayaka-tab', (e) => update(e.detail));
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
