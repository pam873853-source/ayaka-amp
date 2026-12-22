// Auto Account Cleaner — animasi simulasi hitungan 1 minggu di Profil
// Alur: hari jalan 1..4 → "+1 hit API" (hijau, reset ke 0) → hari jalan 1..7 tanpa hit → hari ke-7 merah "Disapu".
(function () {
    const card = document.getElementById('idle-cleaner');
    if (!card) return;
    const days = [...card.querySelectorAll('#ic-days span')];
    const badge = document.getElementById('ic-badge');
    const pill = document.getElementById('ic-pill');
    const cap = document.getElementById('ic-caption');
    const statusEl = document.getElementById('ic-status');
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const STEP = 650;

    const setDays = (n, cls = 'on') => days.forEach((d, i) => { d.className = i < n ? cls : ''; });
    const setBadge = (txt, bad) => { badge.textContent = txt; badge.classList.toggle('is-bad', !!bad); };
    const setPill = (txt, kind) => { pill.textContent = txt; pill.className = 'ic-pill' + (kind ? ' show ' + kind : ''); };
    const setCap = (t) => { cap.textContent = t; };

    // Tiap frame: [durasi ms, fungsi]
    const frames = [];
    const add = (ms, fn) => frames.push([ms, fn]);
    add(900, () => { setDays(0); setBadge('Hari ke-0'); setPill('', ''); setCap('Akun free lagi anteng, hitungan jalan…'); });
    for (let i = 1; i <= 4; i++) add(STEP, () => { setDays(i); setBadge('Hari ke-' + i); });
    add(1500, () => { setDays(4, 'ok'); setPill('+1 hit API', 'ok'); setCap('hitungannya balik ke 0, akunmu aman'); });
    add(1300, () => { setDays(0); setBadge('Hari ke-0'); });
    add(900, () => { setPill('', ''); setCap('Sekarang gak ada hit sama sekali…'); });
    for (let i = 1; i <= 6; i++) add(STEP, () => { setDays(i); setBadge('Hari ke-' + i); });
    add(2600, () => {
        setDays(6); days[6].className = 'bad';
        setBadge('Disapu', true); setPill('Seminggu tanpa hit', 'bad'); setCap('akun free-nya kena sapu');
    });

    let idx = 0, timer = null, visible = true;
    function tick() {
        const [ms, fn] = frames[idx];
        fn();
        idx = (idx + 1) % frames.length;
        timer = setTimeout(tick, ms);
    }
    function start() { if (!timer && visible && !document.hidden) tick(); }
    function stop() { clearTimeout(timer); timer = null; }

    if (reduce) {
        // Tanpa gerak: tampilkan kondisi akhir saja
        setDays(6); days[6].className = 'bad'; setBadge('Disapu', true);
        setPill('Seminggu tanpa hit', 'bad'); setCap('akun free-nya kena sapu');
    } else {
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop(); }, { threshold: 0.15 }).observe(card);
        } else start();
        document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    }

    // Status akun pengguna yang sedang login
    function renderStatus() {
        let st;
        try { st = typeof userAccountState !== 'undefined' ? userAccountState : null; } catch (e) { st = null; }
        if (!st || !st.isLoggedIn) { statusEl.classList.add('hidden'); return; }
        const paid = ['pro', 'enterprise', 'max', 'ultimate'].includes(st.plan) && Number(st.planExpiresAt || 0) > Date.now();
        const name = String(st.plan || 'free').toUpperCase();
        statusEl.innerHTML = paid
            ? `Akunmu <b>Plan ${name}</b>, jadi aman dari penghapusan otomatis.`
            : 'Akunmu <b>Plan FREE</b>. Selama kamu login atau pakai API key minimal sekali seminggu, akunmu tetap aman.';
        statusEl.classList.remove('hidden');
    }
    renderStatus();
    setInterval(renderStatus, 5000);
})();
