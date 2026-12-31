// =======================================================
// DOCS REST API — contoh kode multi-bahasa + playground
// =======================================================
import { userAccountState, onAccountChange, PLAN_CONFIG, serverNow } from './user-session.js';

const BASE = 'https://ayakasync.biz.id/api/v1';
const epBase = (ep) => ep && ep.api ? 'https://ayakasync.biz.id' + ep.api : BASE;
const CREATOR = 'ayakaapi';
const CHANNEL = 'https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o';
const KEY_STORE = 'ayaka-api-key';
const KEY_OWNER_STORE = 'ayaka-api-key-owner'; // email pemilik key yang tersimpan di browser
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
        title: 'Buat API key', desc: 'Generate API key baru (amk_ + 32 karakter acak). Maks 3 key aktif per email. Key hanya ditampilkan sekali. Plan Free dapat bill 3 hari: setelah habis, API key tidak bisa dibuat atau dipakai lagi sampai upgrade ke Pro / Enterprise.',
        params: [['email', 'string', 'wajib', 'Email pemilik key'], ['label', 'string', 'opsional', 'Nama key, misal "bot-wa"']],
        body: { email: 'kamu@gmail.com', label: 'bot-wa' },
        sample: {
            status: true, code: 201, creator: CREATOR, channel: CHANNEL,
            message: 'API key berhasil dibuat. Simpan baik-baik, key hanya ditampilkan sekali.',
            result: { api_key: 'amk_7Qx2LpN9cV4kR8mT1wZ6yB3hJ5dF0sGa', owner: 'kamu@gmail.com', label: 'bot-wa', daily_limit: 1000, plan: 'free', active_until: '2026-12-21T03:00:00.000Z', created_at: '2026-12-18T03:00:00.000Z' }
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
        id: 'magic-link', group: 'am', plan: 'PRO', method: 'POST', path: '/am/send', auth: true,
        title: 'Kirim magic link', desc: 'Langkah 1 aktivasi: kirim magic link login Alight Motion ke Gmail.',
        params: [['email', 'string', 'wajib', 'Gmail akun Alight Motion']],
        body: { email: 'kamu@gmail.com' },
        sample: {
            status: true, code: 200, creator: CREATOR, channel: CHANNEL,
            message: 'Magic link berhasil dikirim. Cek inbox / spam Gmail lalu salin link-nya.',
            result: { email: 'kamu@gmail.com', next: 'GET /api/v1/am/verif', time_ms: 812 }
        }
    },
    {
        id: 'activate', group: 'am', plan: 'PRO', method: 'GET', path: '/am/verif', auth: true,
        title: 'Verifikasi & aktivasi premium', desc: 'Langkah 2: tempel magic link dari email untuk mengaktifkan Alight Motion Premium.',
        params: [['email', 'string', 'wajib', 'Gmail yang sama dengan langkah 1'], ['link', 'string', 'wajib', 'Magic link lengkap / oobCode'], ['package', 'string', 'opsional', '"1y" (1 tahun, default) atau "1m" (1 bulan)'], ['order_id', 'string', 'opsional', 'Atur prefix Order ID, misal "AYAKA" → AYAKA-48213 (2-24 karakter: huruf, angka, . _ -). Kosongkan = pakai Custom Order ID akun / default GPA']],
        body: { email: 'kamu@gmail.com', link: 'https://alightcreative.com/?oobCode=XXXX', package: '1y', order_id: 'AYAKA' },
        sample: {
            status: true, code: 200, creator: CREATOR, channel: CHANNEL, message: 'Aktivasi premium berhasil',
            result: { email: 'kamu@gmail.com', package: '1 Tahun Premium', product_id: 'am.full.sub.annual.19q4', order_id: 'AYAKA-48213', time_ms: 2140 }
        }
    },
    {
        id: 'bulk', group: 'am', plan: 'PRO', method: 'POST', path: '/am/bulk', auth: true,
        title: 'Bulk akun (Order ID)', desc: 'Generate akun Alight Motion Premium massal berdasarkan Order ID pesanan.',
        params: [['orderId', 'string', 'wajib', 'Order ID pesanan bulk']],
        body: { orderId: 'ORDER-123' },
        sample: {
            status: true, code: 200, creator: CREATOR, channel: CHANNEL, message: 'Bulk akun berhasil dibuat',
            result: { result: [{ email: 'user1@mail.com', password: '••••••' }] }, time_ms: 1530
        }
    },
    {
        id: 'am-stock', group: 'am', plan: 'FREE', method: 'GET', path: '/am/stock', auth: true,
        title: 'Cek stok akun premium', desc: 'Lihat jumlah akun Alight Motion Premium yang tersedia di stok admin (dipakai Bulk Akun).',
        params: [],
        sample: {
            status: true, code: 200, creator: CREATOR, channel: CHANNEL, message: 'Stok akun premium tersedia 25',
            result: { available: 25, max_per_request: 10, next: 'GET /api/v1/am/bulk-stock?jumlah=1', time_ms: 41 }
        }
    },
    {
        id: 'am-bulk-stock', group: 'am', plan: 'PRO', method: 'GET', path: '/am/bulk-stock', auth: true,
        title: 'Bulk akun premium (stok admin)', desc: 'Ambil 1-10 akun Alight Motion Premium siap pakai dari stok yang diisi admin, sama seperti menu Bulk Akun di sidebar. 1 akun = 1 limit akun pemilik API key; limit hanya dipotong sesuai akun yang didapat. Bisa juga POST JSON { jumlah }.',
        params: [['jumlah', 'number', 'opsional', 'Jumlah akun 1-10 (default 1)']],
        body: { jumlah: 2 },
        sample: {
            status: true, code: 200, creator: CREATOR, channel: CHANNEL, message: 'Berhasil mengambil 2 akun premium dari stok',
            result: { accounts: [{ id: 12, email: 'akun1@gmail.com', password: '••••••', package: '1 Tahun Premium', note: null, claimed_at: '2027-01-01T03:00:00.000Z' }, { id: 13, email: 'akun2@gmail.com', password: '••••••', package: '1 Tahun Premium', note: null, claimed_at: '2027-01-01T03:00:00.000Z' }], requested: 2, received: 2, limit_used: 2, remaining_limit: 98, stock_left: 23, owner: 'kamu@gmail.com', time_ms: 220 }
        }
    },
    {
        id: 'keys-set', group: 'apikey', plan: 'FREE', method: 'POST', path: '/keys/set', auth: true,
        title: 'Ganti API key sendiri', desc: 'Ganti API key yang sedang dipakai dengan key buatanmu sendiri (8-64 karakter: huruf, angka, _ atau -). Key lama langsung tidak berlaku. Plan Free hanya bisa selama bill 3 hari masih aktif.',
        params: [['new_key', 'string', 'wajib', 'API key baru buatanmu, misal "ayaka_botwa_2026"']],
        body: { new_key: 'ayaka_botwa_2026' },
        sample: {
            status: true, code: 200, creator: CREATOR, channel: CHANNEL, message: 'API key berhasil diganti. Key lama tidak berlaku lagi.',
            result: { api_key: 'ayaka_botwa_2026', owner: 'kamu@gmail.com', label: 'bot-wa', plan: 'free', active_until: '2026-12-23T03:00:00.000Z' }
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

// GET: parameter dikirim lewat query string (?q=...)
function epUrl(ep) {
    if (ep.method !== 'GET' || !ep.body) return epBase(ep) + ep.path;
    const qs = new URLSearchParams(Object.entries(ep.body).filter(([, v]) => v !== '' && v != null)).toString();
    return epBase(ep) + ep.path + (qs ? '?' + qs : '');
}

function reqCode(ep, lang) {
    const url = epUrl(ep);
    const [hk, hv] = authHeader();
    const sendsBody = ep.method !== 'GET' && ep.body;
    const body = sendsBody ? JSON.stringify(ep.body) : null;
    const bodyPretty = sendsBody ? JSON.stringify(ep.body, null, 2) : null;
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
    if (ep.image) {
        const note = `Respon berupa ${/video/.test(ep.imageType || '') ? 'video' : 'gambar'} (${ep.imageType || 'image/png'}), bukan JSON. Bila gagal, server membalas JSON {status:false, message}.`;
        switch (lang) {
            case 'js': return `// ${note}\nconst blob = await res.blob();\nconst imgUrl = URL.createObjectURL(blob);\ndocument.querySelector("img").src = imgUrl;`;
            case 'python': return `# ${note}\nwith open("hasil.png", "wb") as f:\n    f.write(res.content)`;
            case 'php': return `<?php\n// ${note}\nfile_put_contents("hasil.png", $response);`;
            default: return `// ${note}\n// HTTP 200\n// Content-Type: ${ep.imageType || 'image/png'}\n// <binary image>`;
        }
    }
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

// ---------- Ayaka Motion Rest Api: endpoint dari folder /endpoint/*.json ----------
const REST_FOLDERS = [
    ['ai', 'AI'], ['download', 'Download'], ['maker', 'Maker'],
    ['mail', 'Email Generator'],
    ['random', 'Random'], ['search', 'Search'], ['tools', 'Tools'], ['image', 'Image'], ['amfinder', 'AM Finder'],
    // scrapr (github.com/coflyn/scrapr, MIT)
    ['resolver', 'Resolver'], ['comic', 'Komik'], ['anime', 'Anime'],
    // AyakaSync (github.com/pam873853-source/Scrape)
    ['fun', 'Fun'], ['game', 'Game'], ['islamic', 'Islamic'], ['info', 'Info'], ['stalker', 'Stalker'], ['sticker', 'Sticker'],
    // AyakaSync (scraping.zip)
    ['cek', 'Cek'], ['canvas', 'Canvas'],
    // AyakaSync (padanan endpoint BetaBotz-MD2, diproses server sendiri)
    ['news', 'News'], ['primbon', 'Primbon'], ['emoji', 'Emoji'],
    // AyakaSync (kategori Berita)
    ['berita', 'Berita'],
    // AyakaSync (Google Chrome guest, gist ayashiiiyo)
    ['chrome', 'Google Chrome']
];
const REST_DESC = {
    'chrome/suggest': 'Saran pencarian Google Chrome + skor relevance. Pilih vertical web (default), videos, atau images.',
    'chrome/ai-suggest': 'Ide / saran prompt AI Mode Google + link AI Mode siap buka. Kosongkan q untuk ide prompt acak. Bukan jawaban chat AI.',
    'chrome/news': 'Berita dari Google News: isi q untuk mencari, kosongkan untuk berita populer. Atur hl, gl, dan limit (1-100).',
    'chrome/trending': 'Pencarian trending Google Trends per negara (geo, default ID) + perkiraan traffic dan berita terkait.',
    'chrome/tts': 'Text to speech Google (MP3), maks 200 karakter. Untuk teks panjang pakai /api/v2/tools/tts.',
    'chrome/calc': 'Kalkulator Google Search, contoh sqrt(144)+2*5, 15% of 200, 2^10.',
    'chrome/convert-unit': 'Konversi satuan via Google, contoh value=10&from=km&to=miles (nama satuan bahasa Inggris).',
    'chrome/youtube': 'Cari video YouTube: judul, channel, durasi, views, waktu upload, thumbnail (limit 1-20).',
    'chrome/lens': 'Google Lens dari link gambar atau POST JSON { file: base64 }: link hasil semua / visual / exact / produk / video. Tambah q untuk pencarian gambar + teks.',
    'chrome/ocr': 'Baca teks di gambar dengan Google Lens (JPG/PNG/WebP/BMP/TIFF). detail=true untuk posisi kata & objek.',
    'chrome/app-info': 'Info aplikasi Google Chrome Android + iOS live (versi, rating, jumlah rating) per negara App Store.',
    'chrome/link': 'Buat link pencarian Google: web, images, videos, news, atau ai (AI Mode).',
    'stalker/mlbb': 'Stalk akun Mobile Legends: Bang Bang lewat server game resmi Moonton: nama, level, rank & rank tertinggi, lokasi, followers, likes, jumlah hero/skin, total match, win rate, MVP, statistik per mode, 10 hero terbanyak, serta match terakhir. Isi id + zone (atau id=1114917746 (13486)). Proses ±5-30 detik.',
    'stalker/tiktok-v2': 'Stalk profil TikTok lengkap: followers, following, likes, jumlah video, video publik terbaru (views, likes, komentar, share, save, musik), engagement rate, serta hashtag & musik teratas. Isi username atau link profil, limit 1-20 (default 10). Proses ±6-15 detik.',
    'ai/nanobanana': 'Edit gambar pakai prompt teks dengan Nano Banana (unwatermark.ai). Isi url gambar + prompt (GET) atau POST JSON { file: base64, prompt, ratio }. Proses ±20-45 detik; kalau respon 202 (masih diproses), cek lagi pakai ?job=<job_id>.',
    'ai/duckai': 'Tanya jawab dengan Duck.ai (DuckDuckGo) tanpa login. Pilih model lewat "model": gpt-6-luna (default), claude-haiku-5-5, atau mistral-small-2603.',
    'ai/ayaka': 'Ngobrol dengan Ayaka AI. Kirim "session" dari respon sebelumnya untuk melanjutkan percakapan.',
    'download/facebook': 'Ambil link download video Facebook (SD & HD).',
    'download/melolo/home': 'Daftar drama & novel terbaru di beranda Melolo, lengkap dengan link episode.',
    'download/melolo/search': 'Cari drama / novel Melolo berdasarkan judul.',
    'download/melolo': 'Ambil semua link download episode drama Melolo dari URL hasil search / home. Isi "episode" untuk satu episode saja.',
    'download/melolo/stream': 'Download / putar video episode Melolo lewat server Ayaka (respon berupa video MP4). Link ini juga ada di hasil Melolo Download.',
    'download/instagram-v2': 'Download foto / video Instagram kualitas HD dengan auto deteksi tipe (reel, post, carousel, tv, stories).',
    'download/bilibili': 'Download video Bilibili HD 1080p (video + suara), lengkap dengan judul, author, thumbnail, dan pilihan track video / audio. Ada stream_url untuk putar langsung.',
    'download/bilibili/stream': 'Putar / download video Bilibili langsung lewat server Ayaka (respon berupa video MP4). Link ini juga ada di hasil Bilibili Downloader.',
    'download/twitter': 'Download video Twitter / X kualitas HD (sampai 1080p), lengkap dengan judul, thumbnail, durasi, dan semua pilihan resolusi.',
    'search/tiktok': 'Cari video TikTok berdasarkan kata kunci. Mengembalikan judul, author, durasi, link video (play_url), cover, tanggal upload, dan link download.',
    'search/capcut': 'Cari template CapCut (video/image) berdasarkan kata kunci. Mengembalikan judul, cover, preview video, jumlah pemakaian, like, durasi, dan link download.',
    'download/capcut': 'Download video template CapCut kualitas HD tanpa watermark, lengkap dengan judul, author, dan cover.',
    'tools/getzip': 'Simpan source website (HTML, CSS, JS, gambar) jadi file .zip. Hasil berisi link download lewat server Ayaka. Creator: AyakaSync.',
    'tools/getzip/download': 'Download file .zip hasil GetZip langsung lewat server Ayaka (respon berupa file ZIP).',
    'tools/iloveimg': 'AI upscale gambar 2x / 4x lewat iLoveIMG (tanpa login). Kirim url gambar atau POST JSON { file: base64 }, maks 6 MB. Default balasan file gambar, pakai type=json untuk info ukuran + base64.',
    'tools/mediafire': 'Ambil link download langsung dari file MediaFire, lengkap dengan nama file, tipe, ukuran, dan tanggal upload.',
    'download/getdl': 'Download media dari berbagai platform (TikTok, Instagram, YouTube, Facebook, X, dll) lewat GetDL. Jika GetDL gagal, otomatis memakai AIO Downloader Ayaka.',
    'download/aio': 'All-in-one downloader: TikTok, Instagram, YouTube, Facebook, X, dan lainnya. Cukup kirim URL, dapat semua link media (video/audio/foto).',
    'download/anichin/search': 'Cari donghua di Anichin berdasarkan judul, hasilnya daftar link episode / series.',
    'download/anichin': 'Ambil detail episode Anichin dari URL: link download per resolusi, server streaming, dan daftar episode.',
    'download/spotify': 'Download lagu Spotify jadi MP3, lengkap dengan judul, artis, durasi, dan cover.',
    'download/tiktok': 'Download video TikTok tanpa watermark (HD/SD), lengkap dengan judul, cover, dan statistik.',
    'maker/brat': 'Buat gambar teks gaya "brat". Respon berupa gambar PNG.',
    'random/blue_archive': 'Gambar acak karakter Blue Archive. Respon berupa gambar.',
    'search/yts': 'Cari video YouTube berdasarkan kata kunci.',
    'search/ytmusic': 'Cari lagu, album, playlist, dan artis di YouTube Music. Bisa juga kirim link YouTube untuk detail lagu.',
    'search/ytmusic/album': 'Daftar lagu dalam album atau playlist YouTube Music berdasarkan ID dari hasil search.',
    'search/ytmusic/artist': 'Profil artis YouTube Music: lagu teratas, album, single, video, dan artis serupa.',
    'search/ytmusic/lyrics': 'Lirik lagu (tersinkron per baris dengan waktu) plus terjemahan opsional.',
    'search/pinterest': 'Cari gambar Pinterest berdasarkan kata kunci.',
    'amfinder/preset': 'Cari link preset Alight Motion dari video TikTok / YouTube (deskripsi, bio, komentar, link in bio), plus video tanpa watermark.',
    'amfinder/preset/video': 'Download video TikTok dari hasil AM Preset Finder lewat server Ayaka (respon berupa video MP4). Link ini sudah ada di field "video" hasil AM Preset Finder.',
    'tools/shorturl': 'Perpendek URL panjang (TinyURL), bisa pakai custom alias.',
    'download/playch': 'Cari lagu YouTube (judul atau link), diproses server Ayaka jadi voice note OGG Opus mono 48 kHz + waveform 64 titik. Kirim ke channel/chat WhatsApp sebagai PTT: audio dari audio_url, waveform dari waveform_base64. Maks 15 menit. direct=true untuk langsung menerima file .ogg.',
    'mail/domains': 'Daftar domain email sementara yang aktif untuk Email Generator.',
    'mail/new': 'Buat email sementara baru (random atau custom user / domain).',
    'mail/inbox': 'Lihat daftar pesan masuk di email sementara (pengirim, subjek, waktu, status belum dibaca).',
    'mail/read': 'Baca isi pesan: teks, HTML, daftar link, attachment, kode OTP, dan link verifikasi bila ada.',
    'mail/otp': 'Ambil kode OTP / link verifikasi terbaru dari inbox. Isi wait (maks 50 detik) untuk menunggu email baru masuk.',
    'mail/delete': 'Hapus satu pesan dari inbox email sementara.',
    'tools/reactch': 'Kirim reaksi emoji ke postingan WhatsApp Channel lewat server Ayaka. Isi url postingan channel dan emoji (pisah koma, maks 10). Hasil berisi total, sukses, dan gagal.',
    'tools/reactch-v3': 'React postingan WhatsApp Channel versi v3. Khusus Plan Pro & Enterprise. Parameter sama: url dan emoji (pisah koma, maks 10).',
    'tools/reactch-v4': 'React postingan WhatsApp Channel versi v4. Khusus Plan Pro & Enterprise. Parameter sama: url dan emoji (pisah koma, maks 10).',
    'tools/cdn': 'Upload file ke CDN (DropToCDN, Cloudflare edge) lewat server Ayaka, langsung dapat link publik. Pakai url (maks 50 MB) atau POST JSON { file: base64, filename } (maks 4 MB). File tersimpan 1, 3, atau 7 hari.',
    'tools/cdn/page': 'Publish kode HTML jadi halaman web publik dengan link CDN.',
    'tools/cdn/info': 'Lihat metadata file CDN (ukuran, tipe, masa berlaku) berdasarkan id.',
    'tools/cdn/list': 'Daftar file CDN di akun server, terbaru dulu (pagination cursor atau page).',
    'tools/cdn/delete': 'Hapus file CDN secara permanen berdasarkan id.',
    'tools/convert': { creator: 'AyakaSync', operation: 'convert', from: 'png', to: 'jpg', filename: 'googlelogo_color_272x92dp.jpg', mimetype: 'image/jpeg', source: 'https://www.google.com/images/branding/googlelogo/2x/googlelogo_color_272x92dp.png', download_url: 'https://ayakasync.biz.id/api/v1/tools/convert/download?id=...&name=googlelogo_color_272x92dp.jpg&apikey=amk_xxx', expired: 'Link download berlaku ±2 jam' },
    'tools/ytcomment': 'Ambil 20 komentar teratas dari video YouTube (link biasa, youtu.be, shorts, live, atau video ID), lengkap dengan author, like, dan jumlah balasan.'
};
const REST_SAMPLE = {
    'download/playch': { title: '.Feast - Nina (Official Lyric Video)', author: '.Feast', duration: 283, duration_text: '4:43', views: 158941278, thumbnail: 'https://i.ytimg.com/vi/iQo-8wx0l0Y/hq720.jpg', video_url: 'https://www.youtube.com/watch?v=iQo-8wx0l0Y', mimetype: 'audio/ogg; codecs=opus', ptt: true, size: 2241595, waveform: [39, 39, 45, 58, 60, 59, 66, 61, '...'], waveform_base64: 'JyctOjw7Qj1CRmRkZGRkV0dXU0ZKRUFCQGJk...', audio_url: 'https://cdn.droptocdn.com/files/14169439-.../.Feast_-_Nina_Official_Lyric_Video.ogg', audio_expires_at: '2026-12-23T01:57:52.452Z', download_url: 'https://ayakasync.biz.id/api/v1/download/playch?query=...&direct=true&apikey=amk_xxx' },
    'tools/cdn': { creator: 'AyakaSync', id: '104ccfc1-9ec7-4f4a-9f52-dc0773d30467', url: 'https://cdn.droptocdn.com/files/104ccfc1-9ec7-4f4a-9f52-dc0773d30467/googlelogo_color_272x92dp.png', filename: 'googlelogo_color_272x92dp.png', size: 13504, mimetype: 'image/png', expires_at: '2026-12-22T19:37:00.000Z', retention_days: 1 },
    'ai/nanobanana': { job_id: '849ccc96-a26b-4230-a55f-9eeacf4cadc9', status: 'completed', prompt: 'pakaikan kacamata hitam ke anjingnya', ratio: 'match_input_image', input_mode: 'url', proxy_attempt: 1, image: 'https://ayakasync.biz.id/api/v1/download/proxy?t=...&apikey=amk_xxx', images: ['https://ayakasync.biz.id/api/v1/download/proxy?t=...&apikey=amk_xxx'], input_image: 'https://ayakasync.biz.id/api/v1/download/proxy?t=...&apikey=amk_xxx', source: 'https://unwatermark.ai/nano-banana-editor/', timestamp: '2026-12-29T02:11:43.009Z' },
    'ai/duckai': { prompt: 'scraper itu apa sih', response: 'Scraper itu program yang otomatis mengambil data dari situs web, misalnya judul artikel atau harga produk...', title: 'Pengambil data otomatis', model: 'gpt-6-luna', attempt: 1, duration_ms: 3376, timestamp: '2026-12-19T11:02:38.000Z' },
    'ai/ayaka': { response: 'Halo Kak! Aku Ayaka 😊 Ada yang bisa aku bantu?', session: 'eyJyZXN1bWVBcnJheSI6...' },
    'download/facebook': { title: 'Facebook Video', description: 'No Description', sd: 'https://video.xx.fbcdn.net/...sd.mp4', hd: 'https://video.xx.fbcdn.net/...hd.mp4' },
    'download/tiktok': { hd_resolution: 1080, sd_resolution: 576, status: 'tunnel', title: 'how many frogs did you find? 🐸', artist: 'TikTok', statistics: { play_count: 599903, digg_count: 99077, comment_count: 1339, share_count: 753 }, cover: 'https://p16-common-sign.tiktokcdn-eu.com/...jpeg', '...': '...' },
    'download/melolo/home': { total: 1, items: [{ type: 'drama', name: 'He Lost His Good Girl', rating: '8.9', slug: 'he-lost-his-good-girl', url: 'https://melolo.com/dramas/he-lost-his-good-girl', cover: 'https://v.melolo.com/...webp', episodes: [{ episode: 1, direct: 'https://v.melolo.com/...mp4?sign=...' }] }], scrapedAt: '2026-12-19T06:00:00.000Z' },
    'download/melolo/search': { keyword: 'dewi permata', total: 15, results: [{ type: 'novel', name: 'Istriku Dewi Perang yang Sakti', rating: '7.9', slug: 'istriku-dewi-perang-yang-sakti', url: 'https://melolo.com/id/novels/istriku-dewi-perang-yang-sakti', cover: 'https://v.melolo.com/...webp', episode_num: 64, short_desc: '...' }], scrapedAt: '2026-12-19T06:00:00.000Z' },
    'download/melolo': { source: 'https://melolo.com/id/dramas/i-run-eternity-all-bow-to-me', totalEpisodes: 27, downloadUrl: 'https://ayakasync.biz.id/api/v1/download/melolo/stream?url=...&episode=1&apikey=amk_xxx', episodes: [{ episode: 1, url: 'https://ayakasync.biz.id/api/v1/download/melolo/stream?url=...&episode=1&apikey=amk_xxx', direct: 'https://v.melolo.com/...mp4?sign=...' }], scrapedAt: '2026-12-19T06:00:00.000Z' },
    'download/instagram-v2': { shortcode: 'Dg0iHhQK_Q9', detected_type: 'video/reel', total: 1, medias: [{ type: 'video', url: 'https://scontent.cdninstagram.com/...mp4', thumbnail: 'https://scontent.cdninstagram.com/...jpg', filename: 'igexport-Dg0iHhQK_Q9.mp4' }], source: 'https://www.instagram.com/reel/Dg0iHhQK_Q9/', attempt: 1, timestamp: '2026-12-19T10:00:00.000Z' },
    'download/bilibili': { bvid: 'BV1EG4y1p7BD', aid: '816461936', cid: '858236034', title: 'Naruto 20th - potato salad', description: '...', author: 'W_yVern', thumbnail: 'https://i1.hdslb.com/bfs/archive/...jpg', published: '2022-10-12T08:12:32+08:00', download: { quality: '高清 1080P', size: 5221502, duration_ms: 15000, stream_url: 'https://ayakasync.biz.id/api/v1/download/bilibili/stream?url=...&type=mp4&apikey=amk_xxx', direct_url: 'https://upos-sz-estgcos.bilivideo.com/...mp4' }, videos: [{ id: '32', title: '480P 标清 - 822 kbps - avc1.64001F', codecs: 'avc1.64001F', bandwidth: 842490, stream_url: 'https://ayakasync.biz.id/api/v1/download/bilibili/stream?url=...&type=video&id=32&apikey=amk_xxx', direct_url: 'https://upos-sz-estghw.bilivideo.com/...m4s' }], audios: [{ id: '30280', title: '315 kbps - mp4a.40.2', codecs: 'mp4a.40.2', bandwidth: 323241, stream_url: 'https://ayakasync.biz.id/api/v1/download/bilibili/stream?url=...&type=audio&id=30280&apikey=amk_xxx', direct_url: 'https://upos-sz-mirrorcos.bilivideo.com/...m4s' }], source: 'https://www.bilibili.com/video/BV1EG4y1p7BD' },
    'download/twitter': { title: 'Welcome aboard! 🙌 After nearly eight hours in flight, Crew-13 arrive...', author: 'NASA', thumbnail: 'https://pbs.twimg.com/amplify_video_thumb/2105842619867656192/img/RLtky5UmWy8qAhZd.jpg?name=orig', duration: '0:1:5', likes: '15,404', hd: 'https://twmate.com/download/TWMate.com-xxxx.mp4?iu=...', total: 3, medias: [{ quality: '1920x1080', width: 1920, height: 1080, type: 'mp4', url: 'https://twmate.com/download/TWMate.com-xxxx.mp4?iu=...' }], source: 'https://x.com/NASA/status/2105842656429432894' },
    'download/capcut': { title: 'TERI MUSKURA KECE', description: '#semuabisa #capcuthq #fyp #trend', author: 'Fédy メ tmlte', author_avatar: 'https://p16-ulike.capcutcdn-us.com/...', cover_url: 'https://p16-capcut-sign-useast8.capcutcdn-us.com/...image', template_id: '7299286607478181121', duration_ms: 12000, width: 720, height: 1280, usage: 125000, likes: 3400, plays: 890000, download_url: 'https://v16-capcut.capcutcdn-us.com/.../video/tos/...', direct_url: 'https://v16-capcut.capcutcdn-us.com/.../video/tos/...', provider: 'capcut', source: 'https://www.capcut.com/template-detail/7299286607478181121' },
    'tools/mediafire': { filename: 'Ore Borders.zip', extension: 'zip', filetype: 'Compressed Archive', filesize: '22.17KB', uploaded: '2026-08-17 13:59:08', source: 'https://www.mediafire.com/file/8h7l0ujitio1xbg/Ore_Borders.zip/file', download_url: 'https://download1591.mediafire.com/.../8h7l0ujitio1xbg/Ore+Borders.zip' },
    'download/getdl': { source: 'getdl', url: 'https://vt.tiktok.com/ZSqJGDDKP/', status_code: 200, metadata: { success: true, '...': '...' } },
    'download/aio': { source: 'tiktok', title: 'Video TikTok', thumbnail: 'https://p16-sign.tiktokcdn.com/...jpeg', url: 'https://www.tiktok.com/@tiktok/video/7106594312292453675', medias: [{ type: 'video', quality: 'hd_no_watermark', extension: 'mp4', is_audio: true, url: 'https://...mp4' }, { type: 'audio', quality: 'audio', extension: 'mp3', is_audio: true, url: 'https://...mp3' }] },
    'download/anichin/search': { query: 'renegade immortal', source: 'https://anichin.moe/?s=renegade%20immortal', fallbackFailures: [], count: 1, results: [{ title: 'Renegade Immortal Episode 1 Subtitle Indonesia', url: 'https://anichin.moe/renegade-immortal-episode-1-subtitle-indonesia/' }], scrapedAt: '2026-12-19T06:00:00.000Z' },
    'download/anichin': { title: 'Renegade Immortal Episode 1 Subtitle Indonesia', url: 'https://anichin.moe/renegade-immortal-episode-1-subtitle-indonesia/', anime: 'Renegade Immortal', poster: 'https://anichin.moe/...jpg', downloads: [{ resolution: '720p', links: [{ label: 'Gdrive', url: 'https://...' }] }], streaming: [{ label: 'OK.ru', url: 'https://...' }], episodes: [], navigation: { next: 'https://anichin.moe/...' }, scrapedAt: '2026-12-19T06:00:00.000Z' },
    'download/spotify': { title: 'Never Gonna Give You Up', artist: 'Rick Astley', album: '', duration: '3:33', cover: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b273baf89eb11ec7c657805d2da0', spotify_url: 'https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT', type: 'url', extension: 'mp3', download_url: 'https://musicfab.io/api/spotify/audio/8d32481f-2d03-40b4-af30-3c80bfb63387/' },
    'search/yts': [{ title: 'Alight Motion Tutorial', thumbnail: 'https://i.ytimg.com/vi/xxxx/hq720.jpg', duration: '10:21', uploaded: '1 year ago', views: '120K views', url: 'https://youtu.be/xxxx', videoId: 'xxxx' }],
    'search/ytmusic': { query: 'tulus hati-hati di jalan', totalSongs: 20, songs: [{ title: 'Hati-Hati di Jalan', videoId: 'E7kHvjvU6JY', thumbnail: 'https://yt3.googleusercontent.com/...=w800-h800-l90-rj', url: 'https://music.youtube.com/watch?v=E7kHvjvU6JY', artist: 'Tulus', artistId: 'UC_DHlXllTSMB8pTC38_leFg', album: 'Manusia', albumId: 'MPREb_7FNmIeIV9kf', duration: '4.00' }], albums: [{ id: 'MPREb_7FNmIeIV9kf', title: 'Manusia', artist: 'Tulus', albumType: 'Album', year: '2022', cover: 'https://...' }], playlists: [], artists: [{ id: 'UC_DHlXllTSMB8pTC38_leFg', title: 'Tulus', artist: 'Artist • 2.5M monthly audience', cover: 'https://...' }] },
    'search/ytmusic/album': { id: 'MPREb_7FNmIeIV9kf', title: 'Manusia', description: '', thumbnails: [{ url: 'https://...=w800-h800-l90-rj' }], totalSongs: 10, songs: [{ videoId: 'E7kHvjvU6JY', title: 'Hati-Hati di Jalan', artist: 'Tulus', artistId: 'UC_DHlXllTSMB8pTC38_leFg', duration: '4:02', thumbnails: [{ url: 'https://...' }] }] },
    'search/ytmusic/artist': { artistId: 'UC_DHlXllTSMB8pTC38_leFg', name: 'Tulus', thumbnails: [{ url: 'https://...' }], topSongs: [{ videoId: 'E7kHvjvU6JY', title: 'Hati-Hati di Jalan', artist: 'Tulus', thumbnails: [] }], topAlbums: [{ name: 'Manusia', artist: '2022', browseId: 'MPREb_7FNmIeIV9kf', thumbnails: [] }], topSingles: [], topVideos: [], playlists: [], featuredOn: [], similarArtists: [] },
    'search/ytmusic/lyrics': { query: 'Hati-Hati di Jalan Tulus', title: 'TULUS - Hati-Hati di Jalan', artist: 'Tulus', album: 'TULUS - Hati-Hati di Jalan', duration: 261, synced: true, instrumental: false, translatedTo: 'en', totalLines: 42, lines: [{ time: 13.28, text: 'Perjalanan membawamu', translation: 'The journey takes you' }], plainLyrics: '...' },
    'search/pinterest': [{ id: '123456789', title: 'Anime aesthetic', image: 'https://i.pinimg.com/474x/xx/xx.jpg', board: 'Anime', username: 'ayaka', source: 'https://id.pinterest.com/pin/123456789/' }],
    'search/tiktok': { query: 'supra mk4', region: 'ID', total_results: 1, has_more: true, data: [{ index: 1, id: '7400000000000000000', title: 'Supra MK4 sound', author: 'ayaka', url: 'https://www.tiktok.com/@ayaka/video/7400000000000000000', duration: '15s', play_url: 'https://v16m.tiktokcdn.com/...mp4', cover_url: 'https://p16-sign.tiktokcdn.com/...jpeg', created_at: '19/12/2026, 10.00.00', download_url: 'https://ayakasync.biz.id/api/v1/download/tiktok?url=...&apikey=amk_xxx' }] },
    'search/capcut': { query: 'jedag jedug', type: 'video', region: 'US', total: 1, has_more: true, templates: [{ type: 'video', id: '7134295871746837761', title: 'Dj Aku Suges', description: '#jjberjalan', url: 'https://www.capcut.com/template-detail/7134295871746837761', cover: 'https://p16-capcut-sign-useast8.capcutcdn-us.com/xx.webp', video: 'https://v16-capcut.capcutcdn-us.com/xx/video_mp4', width: 718, height: 1280, duration_ms: 22451, duration: '0:22', clips: 5, uses: 8185, likes: 1118, comments: 10, upload_date: '2022-08-21T14:11:54.000Z', download_url: 'https://ayakasync.biz.id/api/v1/download/capcut?url=...&apikey=amk_xxx' }] },
    'tools/shorturl': 'https://tinyurl.com/2998mnb9',
    'tools/getzip': { creator: 'AyakaSync', channel: 'https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o', url: 'https://example.com', source: 'saveweb2zip', id: '350aa22a4e646a7e33a8dbb771f74e70_1797683308277', filename: 'ayakasync-example.com.zip', files: 2, download_url: 'https://ayakasync.biz.id/api/v1/tools/getzip/download?id=...&apikey=amk_xxx', zip_url: 'https://copier.saveweb2zip.com/api/downloadArchive/...' },
    'tools/ytcomment': { video_id: 'dQw4w9WgXcQ', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', method: 'innertube', total_fetched: 20, has_continuation: true, comments: [{ comment_id: 'UgwPwTibxdgqCHZxktd4AaABAg', author: { name: '@user', channel_id: 'UCxxxx', avatar_url: 'https://yt3.ggpht.com/...' }, content: 'Komentar...', published_time: '2 hari yang lalu', like_count: '718', reply_count: 24 }], timestamp: '2026-12-19T10:00:00.000Z' },
    'amfinder/preset': { video: 'https://ayakasync.biz.id/api/v1/amfinder/preset/video?src=...&apikey=amk_xxx', video_direct: 'https://v16m.tiktokcdn-us.com/...', presets: [{ type: '5mb', url: 'https://alight.link/9z1HdaVpkwxsE32V8', title: 'yeon.12', thumb: 'https://firebasestorage.googleapis.com/...thumb-small.jpg', source: 'description', verified: true }], ok: true, found: true, author: '@dddzmi', videoUrl: 'https://www.tiktok.com/@dddzmi/video/7393691659415883014', description: '(am prem cek di bio) 5mb:https://alight.link/9z1HdaVpkwxsE32V8 #presetalightmotion #jedagjedug', stats: { views: 5056719, likes: 285299, comments: 1350, shares: 36258 }, cover: 'https://p16-common-sign.tiktokcdn-us.com/...jpeg', authorDetail: { uniqueId: 'dddzmi', nickname: 'yeon', bio: '...', avatar: 'https://p19-common-sign.tiktokcdn-us.com/...jpeg' } }
};
async function loadRestEndpoints() {
    const lists = await Promise.all(REST_FOLDERS.map(([f]) =>
        fetch(`/endpoint/${f}.json`, { cache: 'no-cache' }).then(r => r.ok ? r.json() : []).catch(() => [])));
    let added = 0;
    lists.forEach((list, i) => {
        const [folder, label] = REST_FOLDERS[i];
        if (!Array.isArray(list) || !list.length) return;
        if (!GROUPS.some(g => g[0] === folder)) GROUPS.push([folder, label]);
        list.forEach(e => {
            // Versi API dari path: /api/v1, /api/v2, /api/v3
            const api = (String(e.endpoint || '').match(/^\/api\/v\d+/) || ['/api/v1'])[0];
            const path = String(e.endpoint || '').replace(/^\/api\/v\d+/, '');
            const key = path.replace(/^\//, '');
            const vkey = api === '/api/v1' ? key : api.slice(5) + '/' + key;
            const id = 'rest-' + vkey.replace(/[^a-z0-9]+/gi, '-');
            if (!path || ENDPOINTS.some(x => x.id === id)) return;
            const params = (e.params || []).map(p => [p.name, 'string', p.required ? 'wajib' : 'opsional', p.description || '']);
            const body = params.length ? Object.fromEntries((e.params || []).map(p => [p.name, p.example || ''])) : null;
            const isImg = e.response === 'image' || e.response === 'video';
            ENDPOINTS.push({
                id, group: folder, plan: ['PRO', 'MAX', 'ULTIMATE'].includes(String(e.plan || '').toUpperCase()) ? String(e.plan).toUpperCase() : (PRO_FOLDERS.includes(key.split('/')[0]) ? 'PRO' : 'FREE'), method: String(e.method || 'GET').toUpperCase(), path, auth: true,
                api, title: e.name || key, desc: REST_DESC[vkey] || e.description || (e.name || key), params, body,
                image: isImg, imageType: e.response === 'video' ? 'video/mp4' : (isImg ? 'image/png' : null),
                sample: { status: true, code: 200, creator: e.sample?.creator || CREATOR, channel: e.sample?.channel || CHANNEL, message: 'Sukses', endpoint: api + path, result: REST_SAMPLE[vkey] ?? e.sample ?? {}, time_ms: 1200 }
            });
            added++;
        });
    });
    return added;
}
const ui = { group: 'all', open: {}, q: '' };

// Pencarian endpoint: cocokkan path, judul, deskripsi, method & nama kategori
function matchQ(ep) {
    const q = ui.q.trim().toLowerCase();
    if (!q) return true;
    const label = (GROUPS.find(g => g[0] === ep.group) || [])[1] || '';
    const hay = [ep.path, (ep.api || '/api/v1') + ep.path, ep.title, ep.desc, ep.method, ep.group, label, ep.plan].join(' ').toLowerCase().replace(/<[^>]+>/g, '');
    return q.split(/\s+/).every(w => hay.includes(w));
}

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
        ${PLAN_NOTE[ep.plan] ? `<div class="api-pro-note api-note-${ep.plan.toLowerCase()}"><i class="fa-solid fa-lock"></i><span>${PLAN_NOTE[ep.plan]}</span><button type="button" class="neo-btn-dark" onclick="setActiveTab('plan')"><i class="fa-solid fa-crown"></i> Lihat Plan</button></div>` : ''}
        ${fields}
        ${liteCode(`req-${ep.id}`, REQ_LANGS, 'curl', reqCode, ep)}
        <div class="api-actions">
            <button type="button" class="neo-btn-dark api-run" data-run="${ep.id}">Submit</button>
            <button type="button" class="neo-btn api-reset" data-reset="${ep.id}">Reset</button>
        </div>
        <div class="api-live-box hidden">
            <pre class="api-live" data-lenis-prevent><code></code></pre>
            <button type="button" class="api-copy-live" title="Salin response"><i class="fa-regular fa-copy"></i></button>
        </div>
        <details class="api-res">
            <summary>Contoh response</summary>
            ${liteCode(`res-${ep.id}`, RES_LANGS, 'json', resCode, ep)}
        </details>`;
}

function render() {
    const root = document.getElementById('api-endpoints');
    if (!root) return;
    const list = ENDPOINTS.filter(matchQ);
    const count = (g) => list.filter(e => e.group === g).length;
    const pills = `
    <div class="api-cats" data-lenis-prevent>
        <button type="button" data-cat="all" class="${ui.group === 'all' ? 'on' : ''}">Semua <b>${list.length}</b></button>
        ${GROUPS.map(([g, l]) => `<button type="button" data-cat="${g}" class="${ui.group === g ? 'on' : ''}">${l} <b>${count(g)}</b></button>`).join('')}
    </div>`;
    const groups = GROUPS.filter(([g]) => (ui.group === 'all' || ui.group === g) && (!ui.q.trim() || count(g))).map(([g, l]) => `
    <section class="api-grp" data-grp="${g}">
        <button type="button" class="api-grp-h" data-grp-toggle="${g}" aria-expanded="true">
            <span><b>${l}</b><small>${count(g)} endpoint</small></span>
            <i class="fa-solid fa-chevron-up"></i>
        </button>
        <div class="api-grp-list"><div class="api-clip"><div class="api-grp-inner">
        ${list.filter(e => e.group === g).map(ep => `
        <article class="api-ep${ui.open[ep.id] ? ' open' : ''}" id="ep-${ep.id}">
            <button type="button" class="api-ep-row" data-ep-toggle="${ep.id}" aria-expanded="${ui.open[ep.id] ? 'true' : 'false'}">
                <span class="api-m api-m-${ep.method.toLowerCase()}">${ep.method}</span>
                <span class="api-ep-txt">
                    <code class="api-path">${ep.api || '/api/v1'}${ep.path}</code>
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
    const empty = !groups.trim() ? `<div class="api-empty"><i class="fa-solid fa-magnifying-glass"></i><b>Endpoint tidak ditemukan</b><small>Tidak ada endpoint yang cocok dengan "${esc(ui.q.trim())}"${ui.group !== 'all' ? ' di kategori ini' : ''}.</small></div>` : '';
    root.innerHTML = pills + groups + empty;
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
    const kEl = document.getElementById('api-key-field');
    if (kEl) kEl.value = state.key || '';
    document.querySelectorAll('[data-auth-style]').forEach(b => b.classList.toggle('on', b.dataset.authStyle === state.authStyle));
}

async function apiFetch(ep, bodyObj) {
    const headers = {};
    if (ep.auth) {
        if (!state.key) throw new Error('Buat / masukkan API key dulu di kartu API Key.');
        const [hk, hv] = authHeader(); headers[hk] = hv;
    }
    if (ep.method === 'POST') headers['Content-Type'] = 'application/json';
    let path = (ep.api || '/api/v1') + ep.path;
    if (ep.method === 'GET' && bodyObj) { const qs = new URLSearchParams(bodyObj).toString(); if (qs) path += '?' + qs; }
    const res = await fetch(path, { method: ep.method, headers, body: ep.method === 'POST' ? JSON.stringify(bodyObj || {}) : undefined });
    const ct = res.headers.get('content-type') || '';
    if (/^(image|video)\//i.test(ct)) {
        const blob = await res.blob();
        const isVid = /^video\//i.test(ct);
        return { http: res.status, image: URL.createObjectURL(blob), video: isVid, data: `// Content-Type: ${ct}\n// Ukuran: ${(blob.size / 1024 / (isVid ? 1024 : 1)).toFixed(1)} ${isVid ? 'MB' : 'KB'} (${isVid ? 'video' : 'gambar'} tampil di bawah)` };
    }
    if (/zip|octet-stream/i.test(ct)) {
        const blob = await res.blob();
        const name = ((res.headers.get('content-disposition') || '').match(/filename="?([^";]+)"?/) || [])[1] || 'download.zip';
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
        return { http: res.status, data: `// Content-Type: ${ct}\n// File: ${name}\n// Ukuran: ${(blob.size / 1024).toFixed(1)} KB (file otomatis ter-download)` };
    }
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
        const cpl = e.target.closest('.api-copy-live');
        if (cpl) {
            const code = cpl.closest('.api-live-box').querySelector('code').textContent;
            try { await navigator.clipboard.writeText(code); cpl.innerHTML = '<i class="fa-solid fa-check"></i>'; toast('Response disalin'); setTimeout(() => cpl.innerHTML = '<i class="fa-regular fa-copy"></i>', 1200); } catch (er) { toast('Gagal menyalin'); }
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
            const out = wrap.querySelector('.api-live'); out.parentElement.classList.add('hidden'); out.querySelector('code').textContent = ''; wrap.querySelector('.api-live-img')?.remove();
            refreshCodes();
            return;
        }
        const run = e.target.closest('.api-run');
        if (run) {
            const ep = ENDPOINTS.find(x => x.id === run.dataset.run);
            if (ep.plan !== 'FREE' && !hasTierAccess(userAccountState, ep.plan)) {
                const lbl = { PRO: 'Pro', MAX: 'Max', ULTIMATE: 'Ultimate' }[ep.plan] || 'Pro';
                toast(userAccountState && userAccountState.isLoggedIn ? `Endpoint ini khusus Plan ${lbl}${ep.plan === 'MAX' ? ' ke atas' : ''}. Upgrade dulu di menu Plan.` : `Login & upgrade ke Plan ${lbl} untuk memakai endpoint ini.`);
                return;
            }
            if (ep.auth && userAccountState?.isLoggedIn && !hasKeyAccess(userAccountState)) {
                toast('Bill Plan Free 3 hari sudah habis. Upgrade ke Pro / Enterprise untuk memakai API key lagi.');
                return;
            }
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
                out.parentElement.classList.remove('hidden');
                out.querySelector('code').textContent = `// HTTP ${r.http}\n` + (typeof r.data === 'string' ? r.data : JSON.stringify(r.data, null, 2));
                wrap.querySelector('.api-live-img')?.remove();
                if (r.image) {
                    const img = document.createElement(r.video ? 'video' : 'img');
                    img.src = r.image; img.className = 'api-live-img';
                    if (r.video) { img.controls = true; img.playsInline = true; } else img.alt = ep.title;
                    img.style.cssText = 'display:block;max-width:100%;max-height:320px;margin-top:8px;border:2px solid #000;border-radius:10px;';
                    out.parentElement.after(img);
                }
                if (ep.id === 'keys' && r.data?.result?.api_key) setKey(r.data.result.api_key, true, r.data.result.owner);
                if (ep.id === 'revoke' && r.data?.status) setKey('', false);
            } catch (er) {
                out.parentElement.classList.remove('hidden');
                out.querySelector('code').textContent = '// Error\n' + er.message;
            } finally { run.disabled = false; run.innerHTML = old; }
        }
    });

    const sIn = document.getElementById('api-search');
    const sClr = document.getElementById('api-search-clear');
    let sT = null;
    const applySearch = () => {
        ui.q = sIn ? sIn.value : '';
        if (sClr) sClr.classList.toggle('hidden', !ui.q);
        render(); refreshCodes(); relayout();
    };
    sIn?.addEventListener('input', () => { clearTimeout(sT); sT = setTimeout(applySearch, 120); });
    sIn?.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sIn.value) { sIn.value = ''; applySearch(); } });
    sClr?.addEventListener('click', () => { if (sIn) { sIn.value = ''; sIn.focus(); } applySearch(); });

    root.addEventListener('input', (e) => {
        if (e.target.id === 'api-search') return;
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
        const u = userAccountState;
        if (!u.isLoggedIn) { toast('Login dulu untuk membuat API key'); window.setActiveTab && window.setActiveTab('profil'); return; }
        if (!hasKeyAccess(u)) { toast('Bill Plan Free 3 hari sudah habis. Upgrade ke Pro / Enterprise untuk memakai API key.'); return; }
        if (state.key && !(await window.showConfirm('Key baru akan dibuat dan menggantikan key yang tersimpan di browser ini.', { title: 'Buat key baru?', okText: 'Buat' }))) return;
        const btn = document.getElementById('btn-api-generate');
        btn.disabled = true; const old = btn.innerHTML; btn.innerHTML = '<i class="fa-solid fa-spinner animate-spin"></i> Membuat...';
        try {
            const r = await apiFetch(ENDPOINTS.find(x => x.id === 'keys'), { email: u.email, label: 'profil' });
            if (r.data?.status && r.data.result?.api_key) { setKey(r.data.result.api_key, true, r.data.result.owner || u.email); toast('API key berhasil dibuat'); }
            else toast(r.data?.message || 'Gagal membuat API key');
        } catch (er) { toast(er.message); }
        finally { btn.disabled = false; btn.innerHTML = old; }
    });
    document.getElementById('btn-api-custom')?.addEventListener('click', async () => {
        const u = userAccountState;
        if (!u.isLoggedIn) { toast('Login dulu untuk mengganti API key'); window.setActiveTab && window.setActiveTab('profil'); return; }
        if (!hasKeyAccess(u)) { toast('Bill Plan Free 3 hari sudah habis. API key tidak bisa diganti lagi.'); return; }
        if (!state.key) { toast('Buat API key dulu, baru bisa diganti'); return; }
        const inp = document.getElementById('api-key-custom');
        const nk = (inp?.value || '').trim();
        if (!/^[A-Za-z0-9_-]{8,64}$/.test(nk)) { toast('API key sendiri: 8-64 karakter (huruf, angka, _ atau -)'); return; }
        if (!(await window.showConfirm('Key lama langsung tidak berlaku dan diganti dengan key yang kamu tulis.', { title: 'Ganti API key?', okText: 'Ganti' }))) return;
        const btn = document.getElementById('btn-api-custom');
        btn.disabled = true; const old = btn.innerHTML; btn.innerHTML = '<i class="fa-solid fa-spinner animate-spin"></i> Mengganti...';
        try {
            const r = await apiFetch(ENDPOINTS.find(x => x.id === 'keys-set'), { new_key: nk });
            if (r.data?.status && r.data.result?.api_key) { setKey(r.data.result.api_key, true, r.data.result.owner || u.email); if (inp) inp.value = ''; toast('API key berhasil diganti'); }
            else toast(r.data?.message || 'Gagal mengganti API key');
        } catch (er) { toast(er.message); }
        finally { btn.disabled = false; btn.innerHTML = old; }
    });
    document.getElementById('btn-api-eye')?.addEventListener('click', () => {
        const f = document.getElementById('api-key-field'); const b = document.getElementById('btn-api-eye');
        if (!f) return;
        const show = f.type === 'password';
        f.type = show ? 'text' : 'password';
        b.innerHTML = show ? '<i class="fa-regular fa-eye-slash"></i>' : '<i class="fa-regular fa-eye"></i>';
    });
    document.getElementById('btn-api-copy')?.addEventListener('click', async () => {
        if (!state.key) { toast('Belum ada API key'); return; }
        try { await navigator.clipboard.writeText(state.key); toast('API key disalin'); } catch (e) { toast('Gagal menyalin'); }
    });
}

function setKey(k, reveal, owner) {
    state.key = k;
    if (k) localStorage.setItem(KEY_STORE, k); else localStorage.removeItem(KEY_STORE);
    if (k && owner) localStorage.setItem(KEY_OWNER_STORE, String(owner).toLowerCase());
    else if (!k) localStorage.removeItem(KEY_OWNER_STORE);
    const note = document.getElementById('api-key-note');
    if (note) note.classList.toggle('hidden', !(reveal && k));
    const f = document.getElementById('api-key-field');
    if (f && reveal && k) { f.type = 'text'; const b = document.getElementById('btn-api-eye'); if (b) b.innerHTML = '<i class="fa-regular fa-eye-slash"></i>'; }
    refreshCodes();
}

// ---------- Gerbang Plan ----------
// Free: bill 3 hari untuk API key + endpoint Free. Pro & Enterprise: semua endpoint.
const PRO_FOLDERS = ['ai', 'maker', 'sticker', 'stalker', 'amfinder', 'canvas'];
// Tingkatan plan endpoint: PRO = Pro/Enterprise/Max/Ultimate, MAX = Max/Ultimate, ULTIMATE = Ultimate saja
const PLAN_TIERS = { PRO: ['pro', 'enterprise', 'max', 'ultimate'], MAX: ['max', 'ultimate'], ULTIMATE: ['ultimate'] };
const PLAN_NOTE = {
    PRO: 'Endpoint ini khusus Plan Pro, Enterprise, Max &amp; Ultimate. Akun Free tidak bisa mengakses.',
    MAX: 'Endpoint ini khusus Plan Max &amp; Ultimate. Plan Free, Pro &amp; Enterprise tidak bisa mengakses.',
    ULTIMATE: 'Endpoint ini khusus Plan Ultimate. Plan lain tidak bisa mengakses.',
};
function hasTierAccess(u, tier) {
    if (!tier || tier === 'FREE') return true;
    if (!hasProAccess(u)) return false;
    return (PLAN_TIERS[tier] || PLAN_TIERS.PRO).includes(String(u.plan || '').toLowerCase());
}
function hasKeyAccess(u) {
    if (hasProAccess(u)) return true;
    return !!(u && u.isLoggedIn && u.plan === 'free' && u.freeTrialEndsAt && serverNow() < u.freeTrialEndsAt);
}
const fmtTs = (t) => new Date(t).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
function hasProAccess(u) {
    if (!u || !u.isLoggedIn) return false;
    const cfg = PLAN_CONFIG[u.plan];
    if (!cfg || !cfg.canBulk) return false;
    if (cfg.months && u.planExpiresAt && serverNow() >= u.planExpiresAt) return false;
    return true;
}
function applyGate(u = userAccountState) {
    const ok = hasProAccess(u);
    const keyOk = hasKeyAccess(u);
    document.getElementById('api-endpoints')?.classList.toggle('is-free', !ok);
    document.getElementById('api-endpoints')?.classList.toggle('no-max', !hasTierAccess(u, 'MAX'));
    document.getElementById('api-endpoints')?.classList.toggle('no-ultimate', !hasTierAccess(u, 'ULTIMATE'));
    document.getElementById('api-key-lock')?.classList.toggle('hidden', keyOk);
    document.getElementById('api-key-pricing')?.classList.toggle('hidden', ok);
    const lockTxt = document.getElementById('api-key-lock-text');
    if (lockTxt) lockTxt.textContent = !u?.isLoggedIn ? 'Login dulu untuk membuat API key.'
        : !u.freeTrialEndsAt ? 'Plan Free belum aktif. Klaim Starter 3 hari di menu Profil untuk membuat API key.'
        : 'Starter Plan Free 3 hari sudah habis. Klaim lagi di Profil (seminggu sekali) atau upgrade ke Plan Pro / Enterprise.';
    const info = document.getElementById('api-key-plan');
    if (info) {
        let t = '';
        if (ok) t = `Plan ${String(u.plan).toUpperCase()} aktif${u.planExpiresAt ? ' sampai ' + fmtTs(u.planExpiresAt) : ''}. ${hasTierAccess(u, 'ULTIMATE') ? 'Semua endpoint (PRO, MAX & ULTIMATE) bisa dipakai.' : hasTierAccess(u, 'MAX') ? 'Endpoint PRO & MAX bisa dipakai. Endpoint ULTIMATE khusus Plan Ultimate.' : 'Endpoint PRO bisa dipakai. Endpoint MAX & ULTIMATE perlu upgrade.'}`;
        else if (keyOk) { const d = Math.max(0, Math.ceil((u.freeTrialEndsAt - serverNow()) / 86400000)); t = `Plan Free: API key aktif sampai ${fmtTs(u.freeTrialEndsAt)} (${d} hari lagi). Endpoint PRO khusus Pro & Enterprise.`; }
        info.textContent = t; info.classList.toggle('hidden', !t);
    }
    ['btn-api-generate', 'btn-api-custom'].forEach(id => document.getElementById(id)?.classList.toggle('is-off', !keyOk));
    const ci = document.getElementById('api-key-custom'); if (ci) ci.disabled = !keyOk;
    const sig = ok + '|' + keyOk;
    if (sig !== applyGate.last) { applyGate.last = sig; relayout(); }
}

// API key di browser harus milik akun yang sedang login. Key milik email lain (mis. akun lama) dibuang
// supaya playground tidak memakai plan akun lain.
async function syncKeyOwner(u = userAccountState) {
    if (!state.key || !u?.isLoggedIn || !u.email) return;
    const me = String(u.email).toLowerCase();
    let owner = localStorage.getItem(KEY_OWNER_STORE) || '';
    if (!owner) {
        if (syncKeyOwner.busy) return; syncKeyOwner.busy = true;
        try {
            const r = await fetch(BASE + '/me', { headers: { 'X-API-Key': state.key }, cache: 'no-store' });
            const j = await r.json().catch(() => ({}));
            owner = String(j?.result?.owner || (String(j?.message || '').match(/[^\s@]+@[^\s@]+\.[a-z]{2,}/i) || [''])[0]).toLowerCase();
            if (r.status === 401) owner = '-'; // key sudah tidak ada / tidak valid
            if (owner) localStorage.setItem(KEY_OWNER_STORE, owner);
        } catch (e) { return; } finally { syncKeyOwner.busy = false; }
    }
    if (owner && owner !== me) {
        setKey('', false);
        const f = document.getElementById('api-key-field'); if (f) f.value = '';
        toast(owner === '-' ? 'API key lama tidak valid dan sudah dihapus. Buat API key baru.' : `API key lama milik ${owner} dihapus dari browser. Buat API key baru untuk ${me}.`);
    }
}

function init() {
    render(); bind(); refreshCodes();
    loadRestEndpoints().then(n => { if (n) { render(); refreshCodes(); relayout(); } });
    applyGate(); onAccountChange(u => { applyGate(u); syncKeyOwner(u); }); setInterval(applyGate, 5000); syncKeyOwner();
    window.dispatchEvent(new Event('apidocs:ready'));
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
