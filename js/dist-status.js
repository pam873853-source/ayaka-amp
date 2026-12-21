/*
 * Ayaka Motion | ayakasync-am.my.id ©Ayaka
 * Dashboard: kartu "Distribusi Status" (aktivasi berhasil vs gagal).
 */
(function () {
    var fmt = function (n) { return Number(n || 0).toLocaleString('id-ID'); };
    function visible() {
        var v = document.getElementById('view-dashboard');
        return !!document.getElementById('dist-card') && (!v || !v.classList.contains('hidden')) && document.visibilityState === 'visible';
    }
    function paint(d) {
        var ok = Number(d.ok) || 0, fail = Number(d.failed) || 0, total = ok + fail;
        var pct = total ? Math.round(ok / total * 100) : 0;
        var donut = document.getElementById('dist-donut');
        donut.style.setProperty('--p', total ? (ok / total * 100).toFixed(2) : 0);
        donut.classList.toggle('is-empty', !total);
        document.getElementById('dist-pct').textContent = pct + '%';
        document.getElementById('dist-ok').textContent = fmt(ok);
        document.getElementById('dist-fail').textContent = fmt(fail);
    }
    var busy = false, loaded = false;
    async function load() {
        if (busy || (loaded && !visible())) return;
        busy = true;
        try {
            var r = await fetch('/api/db', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'getActivationDistribution' }) });
            if (!r.ok) return;
            var j = await r.json();
            if (j && j.success) { paint(j); loaded = true; }
        } catch (e) { /* coba lagi nanti */ }
        finally { busy = false; }
    }
    function start() {
        if (!document.getElementById('dist-card')) return;
        load();
        setInterval(load, 30000);
        document.addEventListener('visibilitychange', load);
        document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#nav-dashboard, #side-nav-dashboard')) setTimeout(load, 200); });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
