/*
 * Ayaka Motion Rest Api | ayakasync.biz.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * TeraBox langsung dari API web TeraBox (tanpa layanan pihak ketiga).
 * - Daftar file: halaman share -> jsToken -> /api/shorturlinfo (+ /share/list untuk folder)
 * - Video: link stream m3u8 (/share/streaming) yang bisa diputar tanpa login
 * - Download file asli TeraBox wajib login, jadi tidak disediakan di provider ini
 */
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36";
const HOST = "https://www.terabox.com";
const BASEQ = "app_id=250528&web=1&channel=dubox&clienttype=0";

function surlOf(url) {
  const u = new URL(url);
  let s = u.searchParams.get("surl") || "";
  if (!s) {
    const m = u.pathname.match(/\/s\/([A-Za-z0-9_-]+)/);
    if (m) s = m[1];
  }
  if (!s) throw new Error("Kode share TeraBox tidak ditemukan di URL (format: terabox.com/s/1xxxx atau ?surl=xxxx)");
  // shorturlinfo butuh awalan "1", halaman sharing pakai tanpa "1"
  const short = s.startsWith("1") ? s : "1" + s;
  return { short, surl: short.slice(1) };
}

async function get(url, jar, extra = {}) {
  const r = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "*/*", "Accept-Language": "en-US,en;q=0.9", ...(jar.c ? { Cookie: jar.c } : {}), ...extra },
    redirect: "follow",
    signal: AbortSignal.timeout(20000),
  });
  const sc = typeof r.headers.getSetCookie === "function" ? r.headers.getSetCookie() : [];
  if (sc.length) {
    const map = Object.fromEntries((jar.c || "").split("; ").filter(Boolean).map((x) => [x.split("=")[0], x.slice(x.indexOf("=") + 1)]));
    for (const s of sc) { const kv = s.split(";")[0]; const i = kv.indexOf("="); if (i > 0) map[kv.slice(0, i)] = kv.slice(i + 1); }
    jar.c = Object.entries(map).map(([k, v]) => k + "=" + v).join("; ");
  }
  return r;
}

const fmtSize = (n) => {
  n = Number(n) || 0;
  const u = ["B", "KB", "MB", "GB", "TB"]; let i = 0;
  while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
  return (i ? n.toFixed(2) : n) + " " + u[i];
};

async function scrape(url) {
  try {
    const { short, surl } = surlOf(url);
    const jar = { c: "" };
    const page = await get(`${HOST}/sharing/link?surl=${surl}`, jar);
    const html = await page.text();
    const enc = html.match(/fn%28%22([A-F0-9]+)%22%29/) || html.match(/fn\("([A-F0-9]+)"\)/);
    if (!enc) throw new Error("jsToken TeraBox tidak ditemukan (halaman share berubah atau link tidak valid)");
    const jsToken = enc[1];
    const ref = { Referer: `${HOST}/sharing/link?surl=${surl}` };

    const info = await (await get(`${HOST}/api/shorturlinfo?${BASEQ}&jsToken=${jsToken}&shorturl=${short}&root=1`, jar, ref)).json();
    if (info.errno !== 0) {
      const why = { 2: "parameter salah", 105: "link share tidak ada", 115: "link share diblokir", 117: "link share kedaluwarsa", 145: "link share dihapus", 9019: "butuh login" };
      throw new Error(`TeraBox menolak (errno ${info.errno}${why[info.errno] ? ": " + why[info.errno] : ""})`);
    }
    let files = info.list || [];
    // isi folder (1 tingkat) via share/list
    const dirs = files.filter((f) => String(f.isdir) === "1").slice(0, 3);
    for (const d of dirs) {
      try {
        const l = await (await get(`${HOST}/share/list?${BASEQ}&jsToken=${jsToken}&shorturl=${surl}&dir=${encodeURIComponent(d.path)}&page=1&num=100&order=name`, jar, ref)).json();
        if (l.errno === 0 && Array.isArray(l.list)) files = files.concat(l.list);
      } catch (e) { /* abaikan folder yang gagal */ }
    }
    files = files.filter((f) => String(f.isdir) !== "1");
    if (!files.length) throw new Error("Tidak ada file di share TeraBox ini");

    const downloads = [];
    for (const f of files.slice(0, 50)) {
      const name = f.server_filename || String(f.path || "").split("/").pop();
      const isVideo = String(f.category) === "1" || /\.(mp4|mkv|mov|avi|webm|m4v|3gp|flv|ts)$/i.test(name);
      if (isVideo) {
        for (const q of ["M3U8_AUTO_720", "M3U8_AUTO_480"]) {
          downloads.push({
            type: "video",
            filename: name,
            size: fmtSize(f.size),
            quality: q.replace("M3U8_AUTO_", "") + "p (stream m3u8)",
            url: `${HOST}/share/streaming?${BASEQ}&uk=${info.uk}&shareid=${info.shareid}&type=${q}&fid=${f.fs_id}&sign=${info.sign}&timestamp=${info.timestamp}`,
          });
        }
      }
    }

    return {
      status: true,
      result: {
        title: (info.list?.[0]?.server_filename) || "TeraBox Shared Files",
        thumbnail: files.find((f) => f.thumbs)?.thumbs?.url3 || files.find((f) => f.thumbs)?.thumbs?.url1 || "",
        totalFiles: files.length,
        files: files.slice(0, 100).map((f) => ({
          filename: f.server_filename || String(f.path || "").split("/").pop(),
          path: f.path,
          size: fmtSize(f.size),
          bytes: Number(f.size) || 0,
          md5: f.md5 || null,
          fs_id: String(f.fs_id),
          is_video: String(f.category) === "1",
          thumbnail: f.thumbs?.url3 || f.thumbs?.url1 || null,
        })),
        downloads,
        note: downloads.length
          ? "Link video berupa stream m3u8 (putar di VLC/MX Player/ffmpeg). Download file asli TeraBox butuh login."
          : "File bukan video: TeraBox mewajibkan login untuk download file asli.",
      },
    };
  } catch (error) {
    return { status: false, message: error?.message || String(error) };
  }
}

module.exports = { scrape };
