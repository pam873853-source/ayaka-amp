# 🚀 AYAKA MOTION - Activation Console

Web app untuk aktivasi Alight Motion Premium otomatis, dengan AI chat, bulk generator, plan/limit system, dan dashboard Neo-Brutalism.

## 📁 Struktur Project

```
├── api/                 → Vercel Serverless Functions (API proxy)
├── css/                 → Styles
├── js/                  → Modular JavaScript (ES Modules)
├── images/              → Asset gambar (QR code)
├── index.html           → Entry point
├── vercel.json
├── package.json
├── .env.example
└── README.md
```

## 🛠️ Setup Lokal

### 1. Prasyarat
- Node.js 18+
- Akun [Vercel](https://vercel.com)
- Akun [Neon Tech](https://neon.tech) (Postgres)
- Project [Firebase](https://console.firebase.google.com) (Realtime DB)

### 2. Install

```bash
git clone <repo-url>
cd ayaka-motion
npm install
npm install -g vercel
```

### 3. Setup Environment Variables

Copy `.env.example` ke `.env.local`:

```bash
cp .env.example .env.local
```

Lalu isi semua variable dengan credentials Anda:

| Variable | Deskripsi |
|----------|-----------|
| `FIREBASE_*` | Config Web App Firebase |
| `NEON_DATABASE_URL` | Connection string Postgres Neon |
| `AM_API_KEY` | Alight Motion / Google Identity API key |
| `AM_TOKEN` | Purchase token Alight Motion |
| `AM_FIREBASE_INSTANCE_ID_TOKEN` | Firebase Instance ID token |
| `BULK_API_KEY` | API key bulk generator |
| `AI_GEMINI_BASE_URL` | Endpoint AI chat |

### 4. Siapkan Asset Gambar

Taruh file berikut di folder `images/`:
- `ayaka-store.png` → QR Code support/payment
- `ayaka-sync-qr.png` → QR Code pembayaran Plan (fallback ke `ayaka-store.png`)

### 5. Run Local

```bash
vercel dev
```

Buka `http://localhost:3000`

## ☁️ Deploy ke Vercel

```bash
vercel
vercel --prod
```

Atau connect repo ke Vercel Dashboard, lalu set Environment Variables di **Project Settings → Environment Variables**.

## 🔒 Keamanan

- Semua API key **hanya** ada di serverless functions (`/api/*`)
- Frontend hanya menerima Firebase config (public) via `/api/config`
- Neon DB diakses via `/api/db` proxy (bukan dari browser)
- AM token, bulk API key, AI key semuanya server-side

## 🎨 Fitur

- ✅ Magic Link activation flow (kirim + verifikasi)
- ✅ Plan / Limit system (Free 10 permanen, Pro 100 / 1 bulan, Enterprise 200 / 1 tahun)
- ✅ Sistem bill bulanan + hitung mundur masa aktif (otomatis turun ke Free saat habis)
- ✅ Sesi login real-time di server (cookie HttpOnly, heartbeat 5 dtk, daftar & keluarkan perangkat)
- ✅ Bulk Account Generator (Pro & Enterprise only)
- ✅ Ayaka Sync AI Chat (Gemini)
- ✅ Real-time Dashboard (Firestore snapshot + Neon)
- ✅ Real-time chart aktivasi 6 jam terakhir
- ✅ Live FPS tracker, latency, battery, uptime
- ✅ Neo-Brutalism UI + animated space background
- ✅ Report bugs (tersimpan di Neon DB)
- ✅ Redeem voucher code

## 🧪 Testing Redeem Code

| Kode | Plan |
|------|------|
| `AYAKAPRO500` atau `PRO-*` | Plan Pro (100 limit) |
| `AYAKAENT1000` atau `ENT-*` | Plan Enterprise (200 limit) |

## 📝 Notes

- Login dulu di tab **Profil & Sesi** sebelum aktivasi (dapat Plan Free 10 limit)
- Data user (plan, limit, masa aktif) disimpan di Neon (`users`); `localStorage` hanya cache tampilan (`ayaka_user_account_v3`)
- Semua laporan & aktivasi tersimpan di Neon Postgres
- Firestore digunakan untuk realtime listeners (optional, fallback ke Neon)

## 📞 Support

WhatsApp: [https://whatsapp.com/channel/0029VbENXAJIt5s512xENd0Z]
## 🛡️ Verifikasi Cloudflare Turnstile

1. Buka Cloudflare Dashboard → **Turnstile** → **Add widget**, hostname `ayakasync.biz.id`.
2. Isi env Vercel `TURNSTILE_SITE_KEY` dan `TURNSTILE_SECRET_KEY`, lalu redeploy.
3. Pengunjung wajib lolos verifikasi sebelum masuk. Token divalidasi server (`/api/turnstile`) lalu disimpan sebagai cookie HttpOnly 12 jam; endpoint aktivasi, AI, bulk dan `/api/db` menolak request tanpa cookie ini.

## 🔧 Maintenance real-time

Admin Panel → **Mode Maintenance**. Status disimpan di tabel `site_settings` (Neon). Semua klien mengecek `getSiteStatus` tiap 5 detik; saat aktif, endpoint aktivasi, pembayaran, AI, bulk dan REST API v1 mengembalikan `503`.

## 👥 Total pengunjung

Dihitung unik per perangkat di tabel `site_visitors` (lihat `db/schema.sql`). Perangkat baru = +1; refresh, tab baru, atau kunjungan ulang dari perangkat yang sama tidak menambah angka. Identitas memakai cookie HttpOnly `ayk_vid` (1 tahun) + ID localStorage, dengan cadangan hash IP+User-Agent 24 jam. Total = `SELECT COUNT(*) FROM site_visitors`.

## 💳 Durasi Plan & Bill

| Plan | Limit | Durasi | Bill |
|------|-------|--------|------|
| Free | 10 | Permanen | - |
| Pro | 100 | 1 bulan | 1 bill |
| Enterprise | 200 | 1 tahun | 12 bill bulanan |

- Bill dibuat otomatis saat pesanan QRIS lunas atau voucher di-redeem (tabel `bills`).
- Masa aktif dicek server di setiap heartbeat sesi. Lewat `plan_expires_at` → plan jadi **Free** dan sisa limit **0**.
- Perpanjang plan yang sama saat masih aktif → masa aktif disambung dari tanggal berakhir & limit ditambah.

## 🔐 Sesi Login Real-time

- `login` membuat sesi di tabel `sessions` + cookie HttpOnly `ayk_sess` (DB hanya menyimpan hash token).
- Klien memanggil `me` tiap 5 dtk (30 dtk saat tab di background) → data plan/limit/masa aktif terbaru, status online, jumlah perangkat.
- Sesi yang dikeluarkan dari perangkat lain / "Keluar dari semua perangkat" langsung logout di perangkat itu.
- Limit dikurangi atomik di server (`consumeLimit`); browser tidak bisa lagi mengubah plan/limit sendiri.

## 🖼️ Ganti Profil Real-time

- Menu **Profil & Sesi → Edit Profil**: ganti nama, ganti / hapus foto profil.
- Foto dipotong persegi & dikompres ke 256px (WebP/JPEG) di browser, lalu disimpan di `users.avatar` (Neon). Tidak hilang saat refresh, ganti browser, atau hapus cache.
- Heartbeat sesi membawa `avatarVer`; perangkat lain otomatis mengunduh foto baru (≤ 5 dtk) dan menyimpannya di cache `ayaka_avatar_v1` supaya tampil instan saat refresh.

## Ayaka Motion Rest Api (router & endpoint)

- `router/<folder>/<nama>.ts` : source code endpoint (ai/ayaka, ai/duckai, download/facebook, maker/brat, random/blue_archive, search/yts, search/pinterest, tools/shorturl, tools/mediafire, tools/ytcomment, download/instagram-v2, download/bilibili, download/twitter, search/capcut, search/tiktok, download/getdl, tools/getzip, media/*, resolver/*, comic/*, anime/*).
- `router/scrapr/` : kode dari folder `lib` [coflyn/scrapr](https://github.com/coflyn/scrapr) (MIT) yang dipakai endpoint `download/*` (16 platform, dulu folder media; versi yang namanya bentrok diberi akhiran `-v2`), `resolver/*` (7), `comic/*` (5), dan `anime/*` (3).
- `endpoint/<folder>.json` : daftar endpoint per kategori (dipakai menu Endpoint di website).
- Semua endpoint jalan di `https://ayakasync.biz.id/api/v1/<folder>/<nama>` dengan API key (`X-API-Key: amk_xxx`), kuota harian sama dengan endpoint lain.
- Setelah mengubah file di `router/`, jalankan `npm install` lalu `npm run build:routers` (menghasilkan `api/_lib/routers.js`), kemudian commit.

## Tools V3 (dari tools.zip)

Versi API sekarang ada di path, bukan di akhiran nama endpoint:

- Tools V2 (`router/tools/v2.ts`): `https://ayakasync.biz.id/api/v2/tools/<nama>` (contoh `/api/v2/tools/base64`)
- Tools V3 (`router/tools/v3.ts`): `https://ayakasync.biz.id/api/v3/tools/<nama>` (contoh `/api/v3/tools/readmore`)

Endpoint `/api/v1` tetap sama dan tidak terganggu. Rewrite di `vercel.json` meneruskan `/api/v2/*` dan `/api/v3/*` ke `api/v1.js` (`__ver`), lalu dipetakan lewat `routeVersions`. Semua butuh API key.

| Plan | Endpoint |
|------|----------|
| FREE | readmore, styleteks, cjstoesm, esmtocjs, kalkulatormbg, hitungwrmlbb, nikparser, ipwho, lookup, getpaste, txt2qr, cekidch, emojitoimage, ssweb |
| PRO (Pro, Enterprise, Max, Ultimate) | qrcustom, carbon, emojitoanimasi, qwa, invoicemaker, dafont, dafont-download, ocr, toimg, phishing |
| MAX (Max & Ultimate) | hd, unblur, toaudio, tovn, tovideo |
| ULTIMATE (Ultimate saja) | caribug, sendngl |

Env opsional: `OCR_SPACE_KEY` (OCR, default key publik ocr.space), `POLLINATIONS_TOKEN` (AI caribug tanpa batas antrean).

## Login dengan Google & GitHub

Tombol **Login / Daftar** di Beranda (di bawah Mulai Aktivasi) dan di Profil membuka pop-up login: email + sandi (dengan verifikasi Cloudflare Turnstile), Google, dan GitHub. Sesi tersinkron real-time. Agar tombol Google / GitHub aktif, isi env di Vercel:

| Env | Keterangan |
|-----|------------|
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google Cloud Console → APIs & Services → Credentials → OAuth client ID (Web application) |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | GitHub → Settings → Developer settings → OAuth Apps |
| `PUBLIC_URL` (opsional) | Contoh `https://ayakasync.biz.id` |

Redirect / callback URL yang didaftarkan:

- Google: `https://ayakasync.biz.id/api/auth/google/callback`
- GitHub: `https://ayakasync.biz.id/api/auth/github/callback`
