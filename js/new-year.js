// =====================================================================
// NEW YEAR FIREWORKS — animasi petasan + angka tahun baru (otomatis)
// - Overlay global (di atas semua halaman, bukan cuma landing page)
// - Real-time: tiap detik cek jam lokal. 10 detik terakhir 31 Des muncul
//   hitung mundur, tepat 00:00 1 Jan petasan meledak + angka tahun baru.
// - Berlaku untuk setiap pergantian tahun (2027, 2028, 2029, dst) —
//   tahun dihitung dari jam perangkat, tidak ada angka yang di-hardcode.
// - Selama CELEBRATE_DAYS hari pertama Januari, animasi tampil sekali
//   per sesi saat website dibuka.
// - Hero landing page: petasan menyala terus selama LANDING_DAYS hari
//   pertama Januari + lencana "Selamat Tahun Baru <tahun>".
// - Uji coba: tambahkan ?ny=play, ?ny=landing atau ?ny=countdown di URL,
//   atau panggil window.ayakaNewYear.play() di console.
// =====================================================================
(function () {
    'use strict';
    if (window.ayakaNewYear) return;

    const CELEBRATE_DAYS = 3;      // 1–3 Januari animasi tampil saat website dibuka
    const SHOW_MS = 11000;         // durasi overlay perayaan
    const COUNTDOWN_FROM = 10;
    const LANDING_DAYS = 7;        // 1–7 Januari petasan menyala di hero landing page     // detik hitung mundur sebelum 00:00
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---------- CSS ----------
    const css = `
.ny-overlay{position:fixed;inset:0;z-index:10050;display:grid;place-items:center;pointer-events:none;opacity:0;transition:opacity .6s ease;font-family:'Plus Jakarta Sans',system-ui,sans-serif}
.ny-overlay.ny-on{opacity:1;pointer-events:auto}
.ny-overlay::before{content:'';position:absolute;inset:0;background:radial-gradient(ellipse at 50% 60%,rgba(20,14,40,.72),rgba(3,3,10,.9));backdrop-filter:blur(2px);-webkit-backdrop-filter:blur(2px)}
.ny-canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.ny-center{position:relative;text-align:center;color:#fff;padding:20px;user-select:none;-webkit-user-select:none}
.ny-sub{font-size:clamp(14px,4.2vw,20px);font-weight:700;letter-spacing:.32em;text-transform:uppercase;opacity:0;transform:translateY(14px);transition:all .8s cubic-bezier(.2,.8,.2,1) .2s;text-shadow:0 0 18px rgba(255,210,120,.6)}
.ny-year{font-family:'Archivo Black','Plus Jakarta Sans',sans-serif;font-size:clamp(84px,30vw,200px);line-height:1;margin:.12em 0 .1em;display:flex;justify-content:center;gap:.02em}
.ny-year span{display:inline-block;opacity:0;transform:translateY(40px) scale(.4) rotate(-12deg);background:linear-gradient(180deg,#fff6c9 0%,#ffd45c 38%,#ff8a3d 72%,#ff3d7f 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 18px rgba(255,190,80,.75)) drop-shadow(0 0 42px rgba(255,80,140,.45))}
.ny-on.ny-shown .ny-sub{opacity:.95;transform:none}
.ny-on.ny-shown .ny-year span{animation:nyPop .9s cubic-bezier(.2,1.6,.4,1) forwards,nyGlow 2.4s ease-in-out 1.2s infinite alternate}
.ny-on.ny-shown .ny-year span:nth-child(2){animation-delay:.15s,1.35s}
.ny-on.ny-shown .ny-year span:nth-child(3){animation-delay:.3s,1.5s}
.ny-on.ny-shown .ny-year span:nth-child(4){animation-delay:.45s,1.65s}
.ny-on.ny-shown .ny-year span:nth-child(5){animation-delay:.6s,1.8s}
.ny-msg{font-size:clamp(13px,3.6vw,16px);font-weight:600;opacity:0;transition:opacity .8s ease 1.2s;color:rgba(255,255,255,.85)}
.ny-on.ny-shown .ny-msg{opacity:1}
.ny-close{margin-top:22px;pointer-events:auto;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.28);color:#fff;font:700 12px/1 'JetBrains Mono',monospace;letter-spacing:.12em;text-transform:uppercase;padding:10px 18px;border-radius:999px;cursor:pointer;opacity:0;transition:opacity .6s ease 2s,background .2s}
.ny-close:hover{background:rgba(255,255,255,.22)}
.ny-on.ny-shown .ny-close{opacity:1}
.ny-count{font-family:'Archivo Black',sans-serif;font-size:clamp(110px,40vw,240px);line-height:1;color:#fff;text-shadow:0 0 30px rgba(255,200,90,.8),0 0 70px rgba(255,80,140,.5)}
.ny-count.ny-tick{animation:nyTick .9s ease-out}
.ny-count-label{font-size:clamp(12px,3.4vw,15px);font-weight:700;letter-spacing:.3em;text-transform:uppercase;color:rgba(255,255,255,.8);margin-top:6px}
.ld-hero.ld-ny{position:relative;isolation:isolate}
.ld-hero.ld-ny>*:not(.ld-ny-canvas){position:relative;z-index:1}
.ld-ny-canvas{position:absolute;top:0;left:50%;transform:translateX(-50%);width:100vw;height:100%;z-index:0;pointer-events:none;display:block}
.ld-ny-badge{display:inline-flex;align-items:center;gap:8px;height:30px;padding:0 14px;margin-left:8px;border-radius:999px;font-size:11.5px;font-weight:800;letter-spacing:.04em;color:#fff;background:linear-gradient(90deg,#ff3d7f,#ff8a3d,#ffc93d,#ff8a3d,#ff3d7f);background-size:200% 100%;animation:nyBadge 4s linear infinite;box-shadow:0 4px 18px rgba(255,110,80,.35);vertical-align:middle}
.ld-ny-badge b{font-family:'Archivo Black',sans-serif;font-weight:400;letter-spacing:.02em}
@media (max-width:420px){.ld-ny-badge{margin:8px 0 0}}
@keyframes nyBadge{to{background-position:-200% 0}}
@media (prefers-reduced-motion:reduce){.ld-ny-badge{animation:none}}
@keyframes nyPop{0%{opacity:0;transform:translateY(40px) scale(.4) rotate(-12deg)}100%{opacity:1;transform:none}}
@keyframes nyGlow{from{filter:drop-shadow(0 0 14px rgba(255,190,80,.6)) drop-shadow(0 0 30px rgba(255,80,140,.35))}to{filter:drop-shadow(0 0 26px rgba(255,220,120,.95)) drop-shadow(0 0 60px rgba(255,80,140,.6))}}
@keyframes nyTick{0%{transform:scale(1.8);opacity:.4}25%{opacity:1}100%{transform:scale(1);opacity:.9}}
`;
    const style = document.createElement('style');
    style.id = 'ny-style';
    style.textContent = css;
    document.head.appendChild(style);

    // ---------- Mesin petasan (dipakai overlay & landing page) ----------
    const HUES = [0, 28, 45, 120, 190, 210, 280, 320];
    const rand = (a, b) => a + Math.random() * (b - a);
    function createFireworks(cv, opt) {
        opt = opt || {};
        const c2 = cv.getContext('2d');
        const rockets = [], sparks = [];
        const max = opt.max || (reduce ? 250 : 1400);
        const scale = opt.scale || 1;
        let w = 0, h = 0, raf = null, on = false, timer = null, rate = 600;
        function size() {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const r = opt.sizeOf ? opt.sizeOf() : { width: window.innerWidth, height: window.innerHeight };
            w = Math.max(1, r.width); h = Math.max(1, r.height);
            cv.width = w * dpr; cv.height = h * dpr;
            c2.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        function launch(tx, ty) {
            rockets.push({
                x: rand(w * 0.15, w * 0.85), y: h + 10,
                tx: tx != null ? tx : rand(w * 0.1, w * 0.9),
                ty: ty != null ? ty : rand(h * (opt.top || 0.12), h * (opt.bottom || 0.45)),
                hue: HUES[(Math.random() * HUES.length) | 0], trail: []
            });
        }
        function explode(x, y, hue) {
            const ring = Math.random() < 0.2;
            const n = Math.round((reduce ? 30 : (ring ? 120 : 80)) * scale);
            for (let i = 0; i < n && sparks.length < max; i++) {
                const a = (Math.PI * 2 * i) / n + rand(-0.05, 0.05);
                const sp = (ring ? rand(4.5, 5.5) : rand(1.2, 5.2)) * Math.sqrt(scale);
                sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
                    hue: Math.random() < 0.25 ? (hue + 40) % 360 : hue,
                    life: 1, decay: rand(0.010, 0.02), glitter: Math.random() < 0.3 });
            }
        }
        function frame() {
            if (!on) return;
            c2.globalCompositeOperation = 'destination-out';
            c2.fillStyle = 'rgba(0,0,0,0.22)';
            c2.fillRect(0, 0, w, h);
            c2.globalCompositeOperation = opt.blend || 'lighter';
            for (let i = rockets.length - 1; i >= 0; i--) {
                const r = rockets[i];
                const dx = r.tx - r.x, dy = r.ty - r.y;
                r.x += dx * 0.06; r.y += dy * 0.06 - 1.2;
                r.trail.push([r.x, r.y]); if (r.trail.length > 8) r.trail.shift();
                c2.strokeStyle = `hsla(${r.hue},100%,${opt.light || 75}%,.9)`;
                c2.lineWidth = 2;
                c2.beginPath();
                r.trail.forEach(([px, py], k) => (k ? c2.lineTo(px, py) : c2.moveTo(px, py)));
                c2.stroke();
                if (Math.abs(dy) < 8 || r.y <= r.ty) { explode(r.x, r.y, r.hue); rockets.splice(i, 1); }
            }
            const base = opt.light ? opt.light - 20 : 55;
            for (let i = sparks.length - 1; i >= 0; i--) {
                const s = sparks[i];
                s.vx *= 0.975; s.vy = s.vy * 0.975 + 0.045;
                s.x += s.vx; s.y += s.vy;
                s.life -= s.decay;
                if (s.life <= 0) { sparks.splice(i, 1); continue; }
                const alpha = s.glitter ? s.life * (Math.random() < 0.5 ? 1 : 0.25) : s.life;
                c2.fillStyle = `hsla(${s.hue},100%,${base + s.life * 25}%,${alpha})`;
                c2.beginPath();
                c2.arc(s.x, s.y, (1.2 + s.life * 1.6) * Math.max(0.8, scale), 0, Math.PI * 2);
                c2.fill();
            }
            raf = requestAnimationFrame(frame);
        }
        function start(ms) {
            if (ms) rate = ms;
            if (!on) { on = true; size(); raf = requestAnimationFrame(frame); }
            clearInterval(timer);
            timer = setInterval(() => {
                if (document.hidden) return;
                launch();
                if (!reduce && Math.random() < (opt.double || 0.45)) launch();
            }, rate);
        }
        function stop() {
            on = false; clearInterval(timer); timer = null; cancelAnimationFrame(raf);
            rockets.length = 0; sparks.length = 0; c2.clearRect(0, 0, w, h);
        }
        return { start, stop, launch, size, get on() { return on; } };
    }

    // ---------- Overlay DOM ----------
    let overlay, canvas, center, fx, hideTimer = null;
    function ensureDom() {
        if (overlay) return;
        overlay = document.createElement('div');
        overlay.className = 'ny-overlay';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-live', 'polite');
        overlay.setAttribute('aria-label', 'Selamat Tahun Baru');
        canvas = document.createElement('canvas');
        canvas.className = 'ny-canvas';
        center = document.createElement('div');
        center.className = 'ny-center';
        overlay.append(canvas, center);
        document.body.appendChild(overlay);
        fx = createFireworks(canvas);
        window.addEventListener('resize', () => fx.on && fx.size());
        overlay.addEventListener('click', (e) => {
            if (overlay.dataset.mode === 'show') { e.target.closest('.ny-close') ? hide() : fx.launch(e.clientX, e.clientY * 0.9); }
        });
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && overlay.classList.contains('ny-on')) hide(); });
    }
    const launch = () => fx && fx.launch();
    const startFireworks = (ms) => { fx.start(ms); landingPause(true); };
    const stopFireworks = () => { fx.stop(); landingPause(false); };

    // ---------- Petasan di landing page (hero) ----------
    let ldFx = null, ldHero = null, ldBadge = null, ldWanted = false, ldPaused = false, ldInView = true;
    const ldOpt = { max: reduce ? 120 : 600, scale: 0.7, top: 0.06, bottom: 0.5, double: 0.3 };
    function ldTheme() {
        const dark = document.documentElement.dataset.theme === 'dark';
        ldOpt.blend = dark ? 'lighter' : 'source-over';
        ldOpt.light = dark ? 75 : 58;
    }
    function ldUpdate() {
        if (!ldFx) return;
        const ld = document.getElementById('landing');
        const visible = ld && !ld.classList.contains('ld-hidden');
        const run = ldWanted && !ldPaused && ldInView && visible && !document.hidden;
        if (run && !ldFx.on) ldFx.start(reduce ? 1800 : 900);
        else if (!run && ldFx.on) ldFx.stop();
    }
    function landingPause(p) { ldPaused = p; ldUpdate(); }
    function landingOn(year) {
        ldHero = ldHero || document.getElementById('ld-top') || document.querySelector('.ld-hero');
        if (!ldHero) return;
        ldWanted = true;
        if (!ldFx) {
            ldHero.classList.add('ld-ny');
            const cv = document.createElement('canvas');
            cv.className = 'ld-ny-canvas';
            cv.setAttribute('aria-hidden', 'true');
            ldHero.insertBefore(cv, ldHero.firstChild);
            ldTheme();
            ldOpt.sizeOf = () => ({ width: cv.clientWidth, height: cv.clientHeight });
            ldFx = createFireworks(cv, ldOpt);
            new MutationObserver(ldTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
            const ld = document.getElementById('landing');
            if (ld) new MutationObserver(ldUpdate).observe(ld, { attributes: true, attributeFilter: ['class'] });
            if ('IntersectionObserver' in window) {
                new IntersectionObserver((en) => { ldInView = en[0].isIntersecting; ldUpdate(); }, { root: ld || null }).observe(ldHero);
            }
            document.addEventListener('visibilitychange', ldUpdate);
            window.addEventListener('resize', () => ldFx.on && ldFx.size());
        }
        if (!ldBadge) {
            ldBadge = document.createElement('span');
            ldBadge.className = 'ld-ny-badge';
            const pill = ldHero.querySelector('.ld-pill');
            pill ? pill.insertAdjacentElement('afterend', ldBadge) : ldHero.insertBefore(ldBadge, ldHero.children[1] || null);
        }
        ldBadge.innerHTML = `<i class="fa-solid fa-champagne-glasses"></i> Selamat Tahun Baru <b>${year}</b>`;
        ldUpdate();
    }
    function landingOff() {
        ldWanted = false;
        if (ldBadge) { ldBadge.remove(); ldBadge = null; }
        ldUpdate();
    }

    // ---------- Tampilan ----------
    function show(year) {
        ensureDom();
        clearTimeout(hideTimer);
        overlay.dataset.mode = 'show';
        const digits = String(year).split('').map((d) => `<span>${d}</span>`).join('');
        center.innerHTML = `
            <div class="ny-sub">Selamat Tahun Baru</div>
            <div class="ny-year" aria-label="${year}">${digits}</div>
            <div class="ny-msg">Semoga ${year} penuh berkah & sukses ✨</div>
            <button type="button" class="ny-close">Tutup</button>`;
        overlay.classList.remove('ny-shown');
        overlay.classList.add('ny-on');
        void overlay.offsetWidth;
        overlay.classList.add('ny-shown');
        startFireworks(reduce ? 900 : 420);
        // ledakan pembuka
        for (let i = 0; i < (reduce ? 2 : 5); i++) setTimeout(launch, i * 120);
        hideTimer = setTimeout(hide, SHOW_MS);
        try { sessionStorage.setItem('ayk_ny_seen_' + year, '1'); } catch (e) {}
    }
    function hide() {
        if (!overlay) return;
        clearTimeout(hideTimer);
        overlay.classList.remove('ny-on', 'ny-shown');
        setTimeout(() => { if (!overlay.classList.contains('ny-on')) stopFireworks(); }, 650);
    }
    function showCountdown(n, nextYear) {
        ensureDom();
        overlay.dataset.mode = 'countdown';
        if (!overlay.classList.contains('ny-on') || !center.querySelector('.ny-count')) {
            center.innerHTML = `<div class="ny-count">${n}</div><div class="ny-count-label">Menuju ${nextYear}</div>`;
            overlay.classList.add('ny-on');
            startFireworks(reduce ? 2000 : 1400);
        }
        const el = center.querySelector('.ny-count');
        if (el.textContent !== String(n) || !el.classList.contains('ny-tick')) {
            el.textContent = n;
            el.classList.remove('ny-tick'); void el.offsetWidth; el.classList.add('ny-tick');
        }
    }

    // ---------- Tunggu gerbang verifikasi Cloudflare selesai ----------
    function whenGateClear(cb) {
        const gate = document.getElementById('cf-gate');
        const open = () => gate && !gate.classList.contains('cf-gate-out') && gate.offsetParent !== null && getComputedStyle(gate).display !== 'none';
        if (!open()) return cb();
        const mo = new MutationObserver(() => { if (!open()) { mo.disconnect(); setTimeout(cb, 500); } });
        mo.observe(gate, { attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
        // cadangan jika gerbang dihapus dari DOM
        const iv = setInterval(() => { if (!document.contains(gate) || !open()) { clearInterval(iv); mo.disconnect(); cb(); } }, 1000);
    }

    // ---------- Penjadwal real-time ----------
    let lastYear = new Date().getFullYear();
    let counting = false;
    function tick() {
        const now = new Date();
        const y = now.getFullYear();

        // Pergantian tahun terdeteksi (termasuk jika tab sempat tidur/hidden)
        if (y !== lastYear) {
            lastYear = y;
            counting = false;
            if (y > 1970) { show(y); landingOn(y); }
            return;
        }
        // Hitung mundur 10 detik terakhir tanggal 31 Desember
        const next = new Date(y + 1, 0, 1, 0, 0, 0, 0);
        const left = Math.ceil((next - now) / 1000);
        if (left <= COUNTDOWN_FROM && left >= 1) {
            counting = true;
            showCountdown(left, y + 1);
        } else if (counting && left > COUNTDOWN_FROM) {
            counting = false; hide();
        }
        // Matikan petasan landing setelah masa perayaan lewat
        if (ldWanted && !forceLanding && !inLandingWindow(now)) landingOff();
    }
    function alignedLoop() {
        tick();
        // sinkron ke awal tiap detik agar angka tepat waktu
        setTimeout(alignedLoop, 1000 - (Date.now() % 1000) + 5);
    }

    function inCelebration(d) {
        return d.getMonth() === 0 && d.getDate() <= CELEBRATE_DAYS;
    }
    function inLandingWindow(d) {
        return d.getMonth() === 0 && d.getDate() <= LANDING_DAYS;
    }
    let forceLanding = false;
    function seen(year) {
        try { return sessionStorage.getItem('ayk_ny_seen_' + year) === '1'; } catch (e) { return false; }
    }

    function init() {
        const params = new URLSearchParams(location.search);
        const test = params.get('ny');
        const now0 = new Date();
        forceLanding = test === 'play' || test === 'landing';
        if (forceLanding || inLandingWindow(now0)) landingOn(+params.get('year') || now0.getFullYear());
        alignedLoop();
        document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });

        whenGateClear(() => {
            const now = new Date();
            if (test === 'play') return show(+params.get('year') || now.getFullYear());
            if (test === 'countdown') return simulateCountdown();
            if (inCelebration(now) && !seen(now.getFullYear())) show(now.getFullYear());
        });
    }

    // Simulasi hitung mundur → ledakan (untuk uji coba)
    function simulateCountdown(from) {
        const target = new Date().getFullYear() + 1;
        let n = from || COUNTDOWN_FROM;
        const step = () => {
            if (n >= 1) { showCountdown(n, target); n--; setTimeout(step, 1000); }
            else show(target);
        };
        step();
    }

    window.ayakaNewYear = {
        play: (y) => show(y || new Date().getFullYear()), countdown: simulateCountdown, hide,
        landing: (y) => { forceLanding = true; landingOn(y || new Date().getFullYear()); },
        landingOff: () => { forceLanding = false; landingOff(); }
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
