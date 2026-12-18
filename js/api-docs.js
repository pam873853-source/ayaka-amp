// =======================================================
// DOCS REST API — contoh kode multi-bahasa + playground
// =======================================================
import { userAccountState, onAccountChange, PLAN_CONFIG, serverNow } from './user-session.js';

const BASE = 'https://ayakasync-am.my.id/api/v1';
const CREATOR = 'ayakaapi';
const CHANNEL = 'https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o';
const KEY_STORE = 'ayaka-api-key';
const PLACEHOLDER_KEY = 'amk_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx';

const state = {
    authStyle: localStorage.getItem('ayaka-api-auth') || 'x-api-key', // x-api-key | bearer
    key: localStorage.getItem(KEY_STORE) || ''
};

const ENDPOINTS = [
    {
        id: 'status', group: 'server', plan: 'FREE', method: 'GET', path: '/status', auth: false,
        title: 'Status server', desc: 'Cek API online. Tidak butuh API key.',
        params: [],
        sample: {
            status: true, code: 200, creator: CREATOR, channel: CHANNEL,
            message: 'Ayaka Sync REST API online',
            result: { name: 'Ayaka Sync API', version: '1.0.0', base_url: BASE, server_time: '2026-12-18T03:00:00.000Z' }
        }
    },
    {
        id: 'keys', group: 'apikey', plan: 'FREE', method: 'POST', path: '/keys', auth: false,
        title: 'Buat API key', desc: 'Generate API key baru (amk_ + 32 karakter acak). Maks 3 key aktif per email. Key hanya ditampilkan sekali.',
        params: [['email', 'string', 'wajib', 'Email pemilik key'], ['label', 'string', 'opsional', 'Nama key, misal "bot-wa"']],
        body: { email: 'kamu@gmail.com', label: 'bot-wa' },
        sample: {
            status: true, code: 201, creator: CREATOR, channel: CHANNEL,
            message: 'API key berhasil dibuat. Simpan baik-baik, key hanya ditampilkan sekali.',
            result: { api_key: 'amk_7Qx2LpN9cV4kR8mT1wZ6yB3hJ5dF0sGa', owner: 'kamu@gmail.com', label: 'bot-wa', daily_limit: 1000, created_at: '2026-12-18T03:00:00.000Z' }
        }
    },
    {
        id: 'me', group: 'apikey', plan: 'FREE', method: 'GET', path: '/me', auth: true,
        title: 'Info API key', desc: 'Validasi API key dan lihat sisa kuota harian.',
        params: [],
        sample: {
            status: true, code: 200, creator: CREATOR, channel: CHANNEL, message: 'API key valid',
            result: { key_prefix: 'amk_7Qx2Lp…', owner: 'kamu@gmail.com', label: 'bot-wa', active: true, daily_limit: 1000, requests_today: 1, remaining_today: 999, total_requests: 1, created_at: '2026-12-18T03:00:00.000Z' }
        }
    },
    {
        id: 'magic-link', group: 'am', plan: 'PRO', method: 'POST', path: '/magic-link', auth: true,
        title: 'Kirim magic link', desc: 'Langkah 1 aktivasi: kirim magic link login Alight Motion ke Gmail.',
        params: [['email', 'string', 'wajib', 'Gmail akun Alight Motion']],
        body: { email: 'kamu@gmail.com' },
        sample: {
            status: true, code: 200, creator: CREATOR, channel: CHANNEL,
            message: 'Magic link berhasil dikirim. Cek inbox / spam Gmail lalu salin link-nya.',
            result: { email: 'kamu@gmail.com', next: 'POST /api/v1/activate', time_ms: 812 }
        }
    },
    {
        id: 'activate', group: 'am', plan: 'PRO', method: 'POST', path: '/activate', auth: true,
        title: 'Verifikasi & aktivasi premium', desc: 'Langkah 2: tempel magic link dari email untuk mengaktifkan Alight Motion Premium.',
        params: [['email', 'string', 'wajib', 'Gmail yang sama dengan langkah 1'], ['link', 'string', 'wajib', 'Magic link lengkap / oobCode'], ['package', 'string', 'opsional', '"1y" (1 tahun, default) atau "1m" (1 bulan)']],
        body: { email: 'kamu@gmail.com', link: 'https://alightcreative.com/?oobCode=XXXX', package: '1y' },
        sample: {
            status: true, code: 200, creator: CREATOR, channel: CHANNEL, message: 'Aktivasi premium berhasil',
            result: { email: 'kamu@gmail.com', package: '1 Tahun Premium', product_id: 'am.full.sub.annual.19q4', order_id: 'GPA-48213', time_ms: 2140 }
        }
    },
    {
        id: 'bulk', group: 'am', plan: 'PRO', method: 'POST', path: '/bulk', auth: true,
        title: 'Bulk akun generator', desc: 'Generate akun Alight Motion Premium massal berdasarkan Order ID.',
        params: [['orderId', 'string', 'wajib', 'Order ID pesanan bulk']],
        body: { orderId: 'ORDER-123' },
        sample: {
            status: true, code: 200, creator: CREATOR, channel: CHANNEL, message: 'Bulk akun berhasil dibuat',
            result: { result: [{ email: 'user1@mail.com', password: '••••••' }] }, time_ms: 1530
        }
    },
    {
        id: 'revoke', group: 'apikey', plan: 'FREE', method: 'POST', path: '/keys/revoke', auth: true,
        title: 'Nonaktifkan API key', desc: 'Matikan API key yang sedang dipakai (misal kalau bocor).',
        params: [],
        sample: {
            status: true, code: 200, creator: CREATOR, channel: CHANNEL, message: 'API key berhasil dinonaktifkan',
            result: { key_prefix: 'amk_7Qx2Lp…', active: false }
        }
    }
];

const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const keyOrPh = () => state.key || PLACEHOLDER_KEY;
const authHeader = () => state.authStyle === 'bearer'
    ? ['Authorization', `Bearer ${keyOrPh()}`]
    : ['X-API-Key', keyOrPh()];

function reqCode(ep, lang) {
    const url = BASE + ep.path;
    const [hk, hv] = authHeader();
    const body = ep.body ? JSON.stringify(ep.body) : null;
    const bodyPretty = ep.body ? JSON.stringify(ep.body, null, 2) : null;
    const isPost = ep.method === 'POST';
    switch (lang) {
        case 'curl': {
            const lines = [`curl -X ${ep.method} "${url}"`];
            if (ep.auth) lines.push(`  -H "${hk}: ${hv}"`);
            if (isPost) lines.push(`  -H "Content-Type: application/json"`);
            if (body) lines.push(`  -d '${body}'`);
            return lines.join(' \\\n');
        }
        case 'js': {
            const h = [];
            if (ep.auth) h.push(`    "${hk}": "${hv}"`);
            if (isPost) h.push(`    "Content-Type": "application/json"`);
            return `const res = await fetch("${url}", {
  method: "${ep.method}",
  headers: {
${h.map(x => '  ' + x).join(',\n')}
  }${body ? `,\n  body: JSON.stringify(${bodyPretty.replace(/\n/g, '\n  ')})` : ''}
});
const data = await res.json();
console.log(data);`;
        }
        case 'python': {
            const h = [];
            if (ep.auth) h.push(`    "${hk}": "${hv}"`);
            return `import requests

url = "${url}"
headers = {
${h.join(',\n')}
}
${body ? `payload = ${bodyPretty.replace(/true/g, 'True').replace(/false/g, 'False')}\n\nres = requests.post(url, headers=headers, json=payload)` : `res = requests.${ep.method.toLowerCase()}(url, headers=headers)`}
data = res.json()
print(data)`;
        }
        case 'php': {
            const h = [];
            if (ep.auth) h.push(`    "${hk}: ${hv}"`);
            if (isPost) h.push(`    "Content-Type: application/json"`);
            return `<?php
$ch = curl_init("${url}");
curl_setopt_array($ch, [
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_CUSTOMREQUEST  => "${ep.method}",
  CURLOPT_HTTPHEADER     => [
${h.map(x => '  ' + x).join(',\n')}
  ],${body ? `\n  CURLOPT_POSTFIELDS     => json_encode(${phpArr(ep.body)}),` : ''}
]);
$response = curl_exec($ch);
curl_close($ch);

$data = json_decode($response, true);
print_r($data);`;
        }
        case 'node': {
            const h = [];
            if (ep.auth) h.push(`"${hk}": "${hv}"`);
            return `// npm i axios
const axios = require("axios");

axios({
  method: "${ep.method.toLowerCase()}",
  url: "${url}",
  headers: { ${h.join(', ')} }${body ? `,\n  data: ${body}` : ''}
}).then(({ data }) => console.log(data))
  .catch(err => console.error(err.response?.data || err.message));`;
        }
        case 'go': {
            return `package main

import (
  "fmt"
  "io"
  "net/http"${body ? '\n  "strings"' : ''}
)

func main() {
  ${body ? `body := strings.NewReader(\`${body}\`)
  req, _ := http.NewRequest("${ep.method}", "${url}", body)
  req.Header.Set("Content-Type", "application/json")` : `req, _ := http.NewRequest("${ep.method}", "${url}", nil)`}${ep.auth ? `\n  req.Header.Set("${hk}", "${hv}")` : ''}

  res, err := http.DefaultClient.Do(req)
  if err != nil { panic(err) }
  defer res.Body.Close()
  out, _ := io.ReadAll(res.Body)
  fmt.Println(string(out))
}`;
        }
    }
    return '';
}

function phpArr(obj) {
    return '[' + Object.entries(obj).map(([k, v]) => `"${k}" => ${JSON.stringify(v)}`).join(', ') + ']';
}

function resCode(ep, lang) {
    const json = JSON.stringify(ep.sample, null, 2);
    switch (lang) {
        case 'json': return json;
        case 'js': return `// Respon dari ${ep.method} ${ep.path}
const data = await res.json();

console.log(data.creator); // "${CREATOR}"
console.log(data.channel); // "${CHANNEL}"

if (data.status) {
  console.log("Sukses:", data.message);
  console.log(data.result);
} else {
  console.error(\`Error \${data.code}: \${data.message}\`);
}

/* Output:
${json}
*/`;
        case 'python': return `# Respon dari ${ep.method} ${ep.path}
data = res.json()

print(data["creator"])  # "${CREATOR}"
print(data["channel"])  # "${CHANNEL}"

if data["status"]:
    print("Sukses:", data["message"])
    print(data["result"])
else:
    print(f"Error {data['code']}: {data['message']}")

# Output:
${json.split('\n').map(l => '# ' + l).join('\n')}`;
        case 'php': return `<?php
// Respon dari ${ep.method} ${ep.path}
$data = json_decode($response, true);

echo $data["creator"]; // "${CREATOR}"
echo $data["channel"]; // "${CHANNEL}"

if ($data["status"]) {
  echo "Sukses: " . $data["message"];
  print_r($data["result"]);
} else {
  echo "Error {$data['code']}: {$data['message']}";
}

/* Output:
${json}
*/`;
    }
    return json;
}

const GROUPS = [
    ['am', 'Alight Motion'],
    ['apikey', 'API Key'],
    ['server', 'Server']
];
const ui = { group: 'all', open: {} };

const REQ_LANGS = [['curl', 'cURL'], ['js', 'JavaScript'], ['python', 'Python'], ['php', 'PHP'], ['node', 'Node.js'], ['go', 'Go']];
const RES_LANGS = [['json', 'JSON'], ['js', 'JavaScript'], ['python', 'Python'], ['php', 'PHP']];

function codeBlock(id, langs, active, getter, ep) {
    return `
    <div class="api-code" data-block="${id}">
        <div class="api-tabs" role="tablist">
            ${langs.map(([k, l]) => `<button type="button" data-lang="${k}" class="${k === active ? 'on' : ''}">${l}</button>`).join('')}
            <button type="button" class="api-copy" data-copy="${id}" title="Salin kode"><i class="fa-regular fa-copy"></i></button>
        </div>
        <pre data-lenis-prevent><code>${esc(getter(ep, active))}</code></pre>
    </div>`;
}

// Nilai input form per endpoint (dipakai untuk isi body contoh kode & Submit)
const vals = {};
function withVals(ep) {
    if (!ep.body) return ep;
    const v = vals[ep.id] || {};
    const body = {};
    Object.keys(ep.body).forEach(k => { body[k] = (v[k] !== undefined && v[k] !== '') ? v[k] : ep.body[k]; });
    return Object.assign({}, ep, { body });
}

function liteCode(id, langs, active, getter, ep) {
    return `
    <div class="api-code api-lite" data-block="${id}">
        <div class="api-tabs api-pills" role="tablist">
            ${langs.map(([k, l]) => `<button type="button" data-lang="${k}" class="${k === active ? 'on' : ''}">${l}</button>`).join('')}
        </div>
        <div class="api-lite-box">
            <pre data-lenis-prevent><code>${esc(getter(withVals(ep), active))}</code></pre>
            <button type="button" class="api-copy" data-copy="${id}" title="Salin kode"><i class="fa-regular fa-copy"></i></button>
        </div>
    </div>`;
}

function epBody(ep) {
    const fields = ep.params.map(p => `
        <label class="api-field">
            <span class="api-field-l">${esc(p[0])}${p[2] === 'wajib' ? ' <i>*</i>' : ''}</span>
            <input type="text" class="api-in" data-ep="${ep.id}" data-param="${esc(p[0])}" placeholder="${esc(p[0])}" value="${esc((vals[ep.id] || {})[p[0]] || '')}" spellcheck="false" autocomplete="off">
            <small>${esc(p[3])}</small>
        </label>`).join('');
    return `
        <p class="api-desc">${ep.desc}</p>
        <div class="api-badges">
            <span class="api-plan api-plan-${ep.plan.toLowerCase()}">${ep.plan}</span>
            ${ep.auth ? '<span class="api-plan"><i class="fa-solid fa-key"></i>&nbsp;API key</span>' : '<span class="api-plan">publik</span>'}
        </div>
        ${fields}
        ${liteCode(`req-${ep.id}`, REQ_LANGS, 'curl', reqCode, ep)}
        <div class="api-actions">
            <button type="button" class="neo-btn-dark api-run" data-run="${ep.id}">Submit</button>
            <button type="button" class="neo-btn api-reset" data-reset="${ep.id}">Reset</button>
        </div>
        <pre class="api-live hidden" data-lenis-prevent><code></code></pre>
        <details class="api-res">
            <summary>Contoh response</summary>
            ${liteCode(`res-${ep.id}`, RES_LANGS, 'json', resCode, ep)}
        </details>`;
}

function render() {
    const root = document.getElementById('api-endpoints');
    if (!root) return;
    const count = (g) => ENDPOINTS.filter(e => e.group === g).length;
    const pills = `
    <div class="api-cats" data-lenis-prevent>
        <button type="button" data-cat="all" class="${ui.group === 'all' ? 'on' : ''}">Semua <b>${ENDPOINTS.length}</b></button>
        ${GROUPS.map(([g, l]) => `<button type="button" data-cat="${g}" class="${ui.group === g ? 'on' : ''}">${l} <b>${count(g)}</b></button>`).join('')}
    </div>`;
    const groups = GROUPS.filter(([g]) => ui.group === 'all' || ui.group === g).map(([g, l]) => `
    <section class="api-grp" data-grp="${g}">
        <button type="button" class="api-grp-h" data-grp-toggle="${g}" aria-expanded="true">
            <span><b>${l}</b><small>${count(g)} endpoint</small></span>
            <i class="fa-solid fa-chevron-up"></i>
        </button>
        <div class="api-grp-list"><div class="api-clip"><div class="api-grp-inner">
        ${ENDPOINTS.filter(e => e.group === g).map(ep => `
        <article class="api-ep${ui.open[ep.id] ? ' open' : ''}" id="ep-${ep.id}">
            <button type="button" class="api-ep-row" data-ep-toggle="${ep.id}" aria-expanded="${ui.open[ep.id] ? 'true' : 'false'}">
                <span class="api-m api-m-${ep.method.toLowerCase()}">${ep.method}</span>
                <span class="api-ep-txt">
                    <code class="api-path">/api/v1${ep.path}</code>
                    <span class="api-ep-sub">${ep.title}</span>
                </span>
                <span class="api-plan api-plan-${ep.plan.toLowerCase()}">${ep.plan}</span>
                <i class="fa-solid fa-chevron-down api-chev"></i>
            </button>
            <div class="api-ep-wrap"><div class="api-clip">
            <div class="api-ep-body">
                ${epBody(ep)}
            </div>
            </div></div>
        </article>`).join('')}
        </div></div></div>
    </section>`).join('');
    root.innerHTML = pills + groups;
}

function refreshCodes() {
    document.querySelectorAll('.api-code').forEach(block => {
        const id = block.dataset.block;
        const [kind, ...rest] = id.split('-');
        const ep = ENDPOINTS.find(e => e.id === rest.join('-'));
        const lang = block.querySelector('.api-tabs button.on')?.dataset.lang;
        if (!ep || !lang) return;
        block.querySelector('code').textContent = kind === 'req' ? reqCode(withVals(ep), lang) : resCode(ep, lang);
    });
    const kEl = document.getElementById('api-key-current');
    if (kEl) kEl.textContent = state.key ? state.key.slice(0, 10) + '•'.repeat(12) + state.key.slice(-4) : 'Belum ada API key';
    document.querySelectorAll('[data-auth-style]').forEach(b => b.classList.toggle('on', b.dataset.authStyle === state.authStyle));
}

async function apiFetch(ep, bodyObj) {
    const headers = {};
    if (ep.auth) {
        if (!state.key) throw new Error('Buat / masukkan API key dulu di kartu API Key.');
        const [hk, hv] = authHeader(); headers[hk] = hv;
    }
    if (ep.method === 'POST') headers['Content-Type'] = 'application/json';
    const res = await fetch('/api/v1' + ep.path, { method: ep.method, headers, body: ep.method === 'POST' ? JSON.stringify(bodyObj || {}) : undefined });
    const text = await res.text();
    try { return { http: res.status, data: JSON.parse(text) }; } catch (e) { return { http: res.status, data: text }; }
}

const relayout = () => { const r = () => { try { window.ScrollTrigger && window.ScrollTrigger.refresh(); } catch (e) {} }; requestAnimationFrame(r); setTimeout(r, 560); };

function toast(msg) { if (window.showToast) window.showToast(msg); }

function bind() {
    const root = document.getElementById('view-endpoint');
    if (!root) return;
    root.addEventListener('click', async (e) => {
        const cat = e.target.closest('[data-cat]');
        if (cat) {
            ui.group = cat.dataset.cat; render(); refreshCodes();
            root.querySelectorAll('#api-endpoints .api-grp').forEach((g, i) => { g.style.animationDelay = (i * 0.07) + 's'; g.classList.add('anim-in'); });
            const pill = root.querySelector('.api-cats button.on'); if (pill) pill.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
            relayout(); return;
        }
        const gt = e.target.closest('[data-grp-toggle]');
        if (gt) {
            const sec = gt.closest('.api-grp');
            const closed = sec.classList.toggle('closed');
            gt.setAttribute('aria-expanded', closed ? 'false' : 'true');
            relayout();
            return;
        }
        const et = e.target.closest('[data-ep-toggle]');
        if (et) {
            const id = et.dataset.epToggle;
            ui.open[id] = !ui.open[id];
            const art = et.closest('.api-ep');
            art.classList.toggle('open', ui.open[id]);
            et.setAttribute('aria-expanded', ui.open[id] ? 'true' : 'false');
            relayout();
            return;
        }
        const tab = e.target.closest('.api-tabs button[data-lang]');
        if (tab) {
            tab.parentElement.querySelectorAll('button[data-lang]').forEach(b => b.classList.toggle('on', b === tab));
            refreshCodes();
            return;
        }
        const cp = e.target.closest('.api-copy');
        if (cp) {
            const code = cp.closest('.api-code').querySelector('code').textContent;
            try { await navigator.clipboard.writeText(code); cp.innerHTML = '<i class="fa-solid fa-check"></i>'; setTimeout(() => cp.innerHTML = '<i class="fa-regular fa-copy"></i>', 1200); } catch (er) { toast('Gagal menyalin'); }
            return;
        }
        const rs = e.target.closest('.api-reset');
        if (rs) {
            const wrap = rs.closest('.api-ep-body');
            delete vals[rs.dataset.reset];
            wrap.querySelectorAll('.api-in').forEach(i => { i.value = ''; });
            const out = wrap.querySelector('.api-live'); out.classList.add('hidden'); out.querySelector('code').textContent = '';
            refreshCodes();
            return;
        }
        const run = e.target.closest('.api-run');
        if (run) {
            const ep = ENDPOINTS.find(x => x.id === run.dataset.run);
            const wrap = run.closest('.api-ep-body');
            const out = wrap.querySelector('.api-live');
            let body = null;
            if (ep.body) {
                const v = vals[ep.id] || {};
                const miss = ep.params.filter(p => p[2] === 'wajib' && !(v[p[0]] || '').trim()).map(p => p[0]);
                if (miss.length) { toast('Isi dulu: ' + miss.join(', ')); return; }
                body = {};
                ep.params.forEach(p => { const x = (v[p[0]] || '').trim(); if (x) body[p[0]] = x; });
            }
            if (ep.id === 'revoke' && !(await window.showConfirm('API key yang sedang dipakai akan dinonaktifkan permanen.', { title: 'Nonaktifkan API key?', okText: 'Nonaktifkan', danger: true }))) return;
            run.disabled = true; const old = run.innerHTML; run.innerHTML = '<i class="fa-solid fa-spinner animate-spin"></i> Mengirim...';
            try {
                const r = await apiFetch(ep, body);
                out.classList.remove('hidden');
                out.querySelector('code').textContent = `// HTTP ${r.http}\n` + (typeof r.data === 'string' ? r.data : JSON.stringify(r.data, null, 2));
                if (ep.id === 'keys' && r.data?.result?.api_key) setKey(r.data.result.api_key, true);
                if (ep.id === 'revoke' && r.data?.status) setKey('', false);
            } catch (er) {
                out.classList.remove('hidden');
                out.querySelector('code').textContent = '// Error\n' + er.message;
            } finally { run.disabled = false; run.innerHTML = old; }
        }
    });

    root.addEventListener('input', (e) => {
        const i = e.target.closest('.api-in');
        if (!i) return;
        (vals[i.dataset.ep] = vals[i.dataset.ep] || {})[i.dataset.param] = i.value;
        refreshCodes();
    });

    document.getElementById('doc-apikey')?.addEventListener('click', (e) => {
        const st = e.target.closest('[data-auth-style]');
        if (!st) return;
        state.authStyle = st.dataset.authStyle;
        localStorage.setItem('ayaka-api-auth', state.authStyle);
        refreshCodes();
    });

    document.getElementById('btn-api-generate')?.addEventListener('click', async () => {
        const emailEl = document.getElementById('api-key-email');
        const labelEl = document.getElementById('api-key-label');
        const email = (emailEl?.value || '').trim();
        if (!email) { toast('Isi email dulu untuk membuat API key'); return; }
        const btn = document.getElementById('btn-api-generate');
        btn.disabled = true; const old = btn.innerHTML; btn.innerHTML = '<i class="fa-solid fa-spinner animate-spin"></i> Membuat...';
        try {
            const r = await apiFetch(ENDPOINTS.find(x => x.id === 'keys'), { email, label: labelEl?.value || 'default' });
            if (r.data?.status && r.data.result?.api_key) { setKey(r.data.result.api_key, true); toast('API key berhasil dibuat'); }
            else toast(r.data?.message || 'Gagal membuat API key');
        } catch (er) { toast(er.message); }
        finally { btn.disabled = false; btn.innerHTML = old; }
    });
    document.getElementById('btn-api-save')?.addEventListener('click', () => {
        const v = (document.getElementById('api-key-input')?.value || '').trim();
        if (!/^amk_[A-Za-z0-9]{32}$/.test(v)) { toast('Format key harus amk_ + 32 karakter'); return; }
        setKey(v, false); toast('API key disimpan di browser ini');
    });
    document.getElementById('btn-api-copy')?.addEventListener('click', async () => {
        if (!state.key) { toast('Belum ada API key'); return; }
        try { await navigator.clipboard.writeText(state.key); toast('API key disalin'); } catch (e) { toast('Gagal menyalin'); }
    });
    document.getElementById('btn-api-check')?.addEventListener('click', async () => {
        const out = document.getElementById('api-key-check');
        try {
            const r = await apiFetch(ENDPOINTS.find(x => x.id === 'me'));
            out.classList.remove('hidden');
            out.querySelector('code').textContent = `// HTTP ${r.http}\n` + JSON.stringify(r.data, null, 2);
        } catch (er) { out.classList.remove('hidden'); out.querySelector('code').textContent = '// ' + er.message; }
    });
}

function setKey(k, reveal) {
    state.key = k;
    if (k) localStorage.setItem(KEY_STORE, k); else localStorage.removeItem(KEY_STORE);
    const fresh = document.getElementById('api-key-fresh');
    if (fresh) {
        if (reveal && k) { fresh.classList.remove('hidden'); fresh.querySelector('code').textContent = k; }
        else fresh.classList.add('hidden');
    }
    refreshCodes();
}

// ---------- Gerbang Plan Pro ----------
function hasProAccess(u) {
    if (!u || !u.isLoggedIn) return false;
    const cfg = PLAN_CONFIG[u.plan];
    if (!cfg || !cfg.canBulk) return false;
    if (cfg.months && u.planExpiresAt && serverNow() >= u.planExpiresAt) return false;
    return true;
}
function applyGate(u = userAccountState) {
    const ok = hasProAccess(u);
    const lock = document.getElementById('endpoint-lock');
    const content = document.getElementById('endpoint-content');
    if (lock) lock.classList.toggle('hidden', ok);
    if (content) content.classList.toggle('hidden', !ok);
    const msg = document.getElementById('endpoint-lock-msg');
    if (msg && !ok) msg.textContent = u && u.isLoggedIn
        ? 'Akun kamu masih Plan Free. Upgrade ke Plan Pro untuk membuka REST API Ayaka Sync.'
        : 'Login dulu, lalu upgrade ke Plan Pro untuk membuka REST API Ayaka Sync.';
    const lb = document.getElementById('endpoint-lock-login');
    if (lb) lb.innerHTML = u && u.isLoggedIn ? '<i class="fa-solid fa-user"></i> Profil' : '<i class="fa-solid fa-right-to-bracket"></i> Login';
    const em = document.getElementById('api-key-email');
    if (em && !em.value && u && u.email) em.value = u.email;
    if (ok !== applyGate.last) { applyGate.last = ok; relayout(); }
}

function init() {
    render(); bind(); refreshCodes();
    applyGate(); onAccountChange(applyGate); setInterval(applyGate, 5000);
    const emailEl = document.getElementById('api-key-email');
    try {
        const s = JSON.parse(localStorage.getItem('ayaka_user_account_v2') || 'null');
        if (emailEl && s?.email && !emailEl.value) emailEl.value = s.email;
    } catch (e) {}
    window.dispatchEvent(new Event('apidocs:ready'));
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
