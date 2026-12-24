/* Sidebar: Smooth Scroll Reveal (GSAP)
   - Saat sidebar dibuka: menu muncul berurutan (fade + naik halus), tanpa blok warna.
   - Saat menu di-scroll: item yang masuk/keluar tepi atas & bawah memudar dan bergeser halus,
     dua arah (scroll ke bawah maupun ke atas). Diputar ulang setiap kali sidebar dibuka. */
(function () {
    const drawer = document.getElementById('sidebar-drawer');
    if (!drawer || !window.gsap) return;
    const gsap = window.gsap;
    const menu = drawer.querySelector('.side-menu');
    if (!menu) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ZONE = 64;           // jarak (px) dari tepi tempat item mulai memudar
    const state = new WeakMap(); // el -> { intro: 0..1 }
    const items = () => Array.from(menu.children).filter(el => el.offsetParent !== null);
    const st = (el) => { let s = state.get(el); if (!s) { s = { intro: 1 }; state.set(el, s); } return s; };
    const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

    function render() {
        const c = menu.getBoundingClientRect();
        const atTop = menu.scrollTop <= 1;
        const atEnd = menu.scrollTop + menu.clientHeight >= menu.scrollHeight - 1;
        items().forEach((el) => {
            const r = el.getBoundingClientRect();
            const fromBottom = atEnd ? 1 : clamp((c.bottom - r.top) / ZONE);
            const fromTop = atTop ? 1 : clamp((r.bottom - c.top) / ZONE);
            const edge = reduce ? 1 : Math.min(fromBottom, fromTop);
            const intro = st(el).intro;
            const dir = fromBottom <= fromTop ? 1 : -1;  // bawah: naik dari bawah, atas: keluar ke atas
            const y = (1 - intro) * 22 + dir * (1 - edge) * 18;
            el.style.opacity = String(intro * (0.15 + 0.85 * edge));
            el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(${(0.94 + 0.06 * edge).toFixed(4)})`;
        });
    }

    let raf = 0;
    const schedule = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); };
    menu.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);

    let tl = null;
    function hideAll() {
        if (tl) tl.kill();
        items().forEach(el => { st(el).intro = 0; });
        render();
    }
    function play() {
        if (tl) tl.kill();
        const list = items();
        list.forEach(el => { st(el).intro = 0; });
        if (reduce) { list.forEach(el => { st(el).intro = 1; }); render(); return; }
        // hanya item yang terlihat yang diberi jeda berurutan, sisanya langsung siap untuk efek scroll
        const c = menu.getBoundingClientRect();
        tl = gsap.timeline({ delay: 0.1, onUpdate: render, onComplete: render });
        let k = 0;
        list.forEach((el) => {
            const r = el.getBoundingClientRect();
            const visible = r.top < c.bottom && r.bottom > c.top;
            tl.to(st(el), { intro: 1, duration: 0.55, ease: 'power3.out' }, visible ? (k++) * 0.045 : 0);
        });
        render();
    }

    // Item yang muncul/hilang (mis. Admin Panel) ikut dirender
    new MutationObserver(schedule).observe(menu, { attributes: true, subtree: true, attributeFilter: ['class'] });

    const isOpen = () => !drawer.classList.contains('-translate-x-full');
    let wasOpen = isOpen();
    if (wasOpen) play(); else hideAll();
    new MutationObserver(() => {
        const open = isOpen();
        if (open && !wasOpen) { menu.scrollTop = 0; play(); }
        if (!open && wasOpen) setTimeout(() => { if (!isOpen()) hideAll(); }, 260);
        wasOpen = open;
    }).observe(drawer, { attributes: true, attributeFilter: ['class'] });
})();
