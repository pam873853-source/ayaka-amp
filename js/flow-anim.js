// =====================================================================
// Dashboard: animasi alur Frontend ↔ Backend ↔ Database + trace endpoint
// Isi trace mengikuti alur kode yang benar-benar berjalan di project ini.
// =====================================================================
(function () {
    const FLOWS = {
        aktivasi: {
            title: 'trace · aktivasi premium',
            eps: ['POST /api/send-magic-link', 'POST /api/verify-apply', 'POST /api/db · addActivation'],
            steps: [
                ['fe', 'FE', 'User isi Gmail → klik "Kirim Magic Link"'],
                ['fe', 'REQ', 'POST /api/send-magic-link { email }'],
                ['be', 'BE', 'cek cookie Turnstile + status maintenance'],
                ['be', 'BE', '→ identitytoolkit getOobConfirmationCode'],
                ['fe', 'FE', 'User tempel link dari Gmail'],
                ['fe', 'REQ', 'POST /api/verify-apply { email, link, productId }'],
                ['be', 'BE', 'emailLinkSignin → verifyPurchase (Alight Motion)'],
                ['db', 'DB', 'INSERT INTO activations (...)'],
                ['fe', 'RES', '200 OK · premium aktif 1 tahun']
            ]
        },
        pengunjung: {
            title: 'trace · total pengunjung',
            eps: ['GET /api/turnstile', 'POST /api/db · registerVisit', 'POST /api/db · getSiteStatus'],
            steps: [
                ['fe', 'FE', 'Website dibuka → widget Cloudflare Turnstile'],
                ['fe', 'REQ', 'POST /api/turnstile { token }'],
                ['be', 'BE', 'siteverify Cloudflare → set cookie HttpOnly'],
                ['fe', 'REQ', 'POST /api/db { action: "registerVisit" }'],
                ['db', 'DB', 'INSERT INTO site_visitors ON CONFLICT DO NOTHING'],
                ['be', 'RES', '{ totalVisits: n }'],
                ['fe', 'FE', 'Kartu TOTAL PENGUNJUNG diperbarui']
            ]
        },
        maintenance: {
            title: 'trace · maintenance real-time',
            eps: ['POST /api/db · adminSetMaintenance', 'POST /api/db · getSiteStatus'],
            steps: [
                ['fe', 'FE', 'Admin tekan "Aktifkan Maintenance"'],
                ['fe', 'REQ', 'POST /api/db { action: "adminSetMaintenance" }'],
                ['be', 'BE', 'validasi kredensial admin di server'],
                ['db', 'DB', 'UPSERT site_settings maintenance = 1'],
                ['fe', 'REQ', 'Semua klien: getSiteStatus tiap 5 detik'],
                ['be', 'BE', 'API aktivasi / order / v1 → 503'],
                ['fe', 'FE', 'Overlay maintenance tampil ke pengunjung']
            ]
        },
        restapi: {
            title: 'trace · REST API v1',
            eps: ['POST /api/v1/keys', 'GET /api/v1/me', 'POST /api/v1/am/verif', 'POST /api/v1/am/bulk'],
            steps: [
                ['fe', 'REQ', 'POST /api/v1/am/verif · X-API-Key: amk_xxx'],
                ['be', 'BE', 'cek maintenance → hash API key'],
                ['db', 'DB', 'SELECT * FROM api_keys WHERE key_hash = ...'],
                ['be', 'BE', 'verifyAndApply(email, link, productId)'],
                ['db', 'DB', 'INSERT INTO api_activations (...)'],
                ['fe', 'RES', '200 { status: true, result: {...} }']
            ]
        }
    };

    let current = 'aktivasi', timer = null, idx = 0, typing = null;
    const $ = (id) => document.getElementById(id);

    function setNode(node) {
        document.querySelectorAll('#flow-diagram .flow-node').forEach(n => n.classList.toggle('active', n.dataset.node === node));
        const d = $('flow-diagram');
        if (d) d.dataset.dir = node;
    }

    function typeLine(el, text, done) {
        let i = 0;
        clearInterval(typing);
        typing = setInterval(() => {
            el.textContent = text.slice(0, ++i);
            if (i >= text.length) { clearInterval(typing); done && done(); }
        }, 18);
    }

    function renderEps() {
        const list = $('flow-ep-list'); if (!list) return;
        list.innerHTML = FLOWS[current].eps.map(e => {
            const [m, ...rest] = e.split(' ');
            return `<span class="flow-ep"><b data-m="${m}">${m}</b>${rest.join(' ')}</span>`;
        }).join('');
    }

    function step() {
        const body = $('flow-term-body'); if (!body) return;
        const flow = FLOWS[current];
        if (idx >= flow.steps.length) {
            idx = 0;
            timer = setTimeout(() => { body.innerHTML = ''; step(); }, 1600);
            return;
        }
        const [node, tag, text] = flow.steps[idx++];
        setNode(node);
        const row = document.createElement('div');
        row.className = 'flow-line';
        row.innerHTML = `<span class="flow-tag" data-t="${tag}">${tag}</span><span class="flow-txt"></span>`;
        body.appendChild(row);
        while (body.children.length > 6) body.removeChild(body.firstChild);
        typeLine(row.querySelector('.flow-txt'), text, () => { timer = setTimeout(step, 650); });
    }

    function start(name) {
        clearTimeout(timer); clearInterval(typing);
        current = name; idx = 0;
        const body = $('flow-term-body'); if (body) body.innerHTML = '';
        const t = $('flow-term-title'); if (t) t.textContent = FLOWS[name].title;
        document.querySelectorAll('#flow-tabs button').forEach(b => b.classList.toggle('on', b.dataset.flow === name));
        renderEps();
        step();
    }

    // ---------- Micro animation untuk kotak yang tidak punya aksi ----------
    function microTap(e) {
        const card = e.target.closest('.micro-tap');
        if (!card) return;
        card.classList.remove('micro-pop'); void card.offsetWidth; card.classList.add('micro-pop');
        const r = card.getBoundingClientRect();
        const dot = document.createElement('span');
        dot.className = 'micro-ripple';
        const x = (e.clientX ?? (r.left + r.width / 2)) - r.left, y = (e.clientY ?? (r.top + r.height / 2)) - r.top;
        dot.style.left = x + 'px'; dot.style.top = y + 'px';
        card.appendChild(dot);
        setTimeout(() => dot.remove(), 600);
        if (navigator.vibrate) { try { navigator.vibrate(8); } catch (er) {} }
    }

    window.copyBaseUrl = function (btn) {
        const url = btn?.dataset.url || 'https://ayakasync-am.my.id';
        const ok = () => { if (window.showToast) window.showToast('Base URL disalin: ' + url, 'success'); btn?.classList.add('copied'); setTimeout(() => btn?.classList.remove('copied'), 1200); };
        if (navigator.clipboard?.writeText) navigator.clipboard.writeText(url).then(ok).catch(() => {});
        else { const t = document.createElement('textarea'); t.value = url; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); ok(); } catch (e) {} t.remove(); }
    };

    function init() {
        document.addEventListener('pointerdown', microTap);
        document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('micro-tap')) { e.preventDefault(); microTap(e); } });
        const tabs = $('flow-tabs');
        if (tabs) tabs.addEventListener('click', (e) => { const b = e.target.closest('button[data-flow]'); if (b) start(b.dataset.flow); });
        if ($('flow-term-body')) start('aktivasi');
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
