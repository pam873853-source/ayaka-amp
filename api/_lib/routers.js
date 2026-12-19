// FILE HASIL BUILD dari folder /router (Ayaka Motion Rest Api | ayakasync-am.my.id ©Ayaka). Jangan diedit langsung, edit file .ts lalu jalankan: npm run build:routers

// router/ai/ayaka.ts
import axios from "axios";
var brandName = process.env.BRAND_NAME || "Ayaka";
var defaultPrompt = `Nama kamu adalah ${brandName}, ingat kamu itu bukan ai, sifat kamu baik hati dan suka menolong, ingat pakai gaya bicara kaya chat chatan di WhatsApp pendek aja`;
async function chatWithGemini(message, instruction = defaultPrompt, sessionId = null) {
  try {
    let resumeArray = null;
    let cookie = "";
    let savedInstruction = instruction;
    if (sessionId) {
      try {
        const sessionData = JSON.parse(
          Buffer.from(sessionId, "base64").toString()
        );
        resumeArray = sessionData.resumeArray;
        cookie = sessionData.cookie || "";
        if (sessionData.instruction && instruction === defaultPrompt) {
          savedInstruction = sessionData.instruction;
        }
      } catch {
      }
    }
    if (!cookie) {
      const response2 = await axios.post(
        "https://gemini.google.com/_/BardChatUi/data/batchexecute?rpcids=maGuAc&source-path=%2F&bl=boq_assistant-bard-web-server_20250814.06_p1&f.sid=-7816331052118000090&hl=en-US&_reqid=173780&rt=c",
        "f.req=%5B%5B%5B%22maGuAc%22%2C%22%5B0%5D%22%2Cnull%2C%22generic%22%5D%5D%5D&",
        {
          headers: {
            "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
          }
        }
      );
      const cookies = response2.headers["set-cookie"];
      if (cookies?.length) {
        cookie = cookies[0].split(";")[0];
      }
    }
    if (!resumeArray) {
      resumeArray = [
        "",
        "",
        "",
        null,
        null,
        null,
        null,
        null,
        null,
        ""
      ];
    }
    const requestBody = [
      [message, 0, null, null, null, null, 0],
      ["en-US"],
      resumeArray,
      null,
      null,
      null,
      [1],
      1,
      null,
      null,
      1,
      0,
      null,
      null,
      null,
      null,
      null,
      [[0]],
      1,
      null,
      null,
      null,
      null,
      null,
      [
        "",
        "",
        savedInstruction,
        null,
        null,
        null,
        null,
        null,
        0,
        null,
        1,
        null,
        null,
        null,
        []
      ],
      null,
      null,
      1,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      [
        1,
        2,
        3,
        4,
        5,
        6,
        7,
        8,
        9,
        10,
        11,
        12,
        13,
        14,
        15,
        16,
        17,
        18,
        19,
        20
      ],
      1,
      null,
      null,
      null,
      null,
      [1]
    ];
    const payload = [
      null,
      JSON.stringify(requestBody)
    ];
    const response = await axios.post(
      "https://gemini.google.com/_/BardChatUi/data/assistant.lamda.BardFrontendService/StreamGenerate?bl=boq_assistant-bard-web-server_20250729.06_p0&f.sid=4206607810970164620&hl=en-US&_reqid=2813378&rt=c",
      new URLSearchParams({
        "f.req": JSON.stringify(payload)
      }).toString(),
      {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
          "x-goog-ext-525001261-jspb": '[1,null,null,null,"9ec249fc9ad08861",null,null,null,[4]]',
          Cookie: cookie
        }
      }
    );
    const body = String(response.data);
    const regex = /^\d+\n(.+?)\n/gm;
    const matches = [...body.matchAll(regex)];
    let responseText = "";
    let newResumeArray = null;
    for (let i = matches.length - 1; i >= 0; i--) {
      try {
        const chunk = JSON.parse(matches[i][1]);
        if (!Array.isArray(chunk) || chunk.length === 0) {
          continue;
        }
        const chunk0 = chunk[0];
        if (!Array.isArray(chunk0) || chunk0.length <= 2) {
          continue;
        }
        const chunk0String = chunk0[2];
        if (typeof chunk0String !== "string") {
          continue;
        }
        const parse1 = JSON.parse(chunk0String);
        if (!Array.isArray(parse1) || parse1.length <= 4) {
          continue;
        }
        const p4 = parse1[4];
        if (!Array.isArray(p4) || p4.length === 0) {
          continue;
        }
        const p40 = p4[0];
        if (!Array.isArray(p40) || p40.length <= 1) {
          continue;
        }
        const p401 = p40[1];
        if (!Array.isArray(p401) || p401.length === 0) {
          continue;
        }
        const finalText = p401[0];
        if (typeof finalText !== "string") {
          continue;
        }
        responseText = finalText.replace(
          /\*\*/g,
          "*"
        );
        const p1 = Array.isArray(parse1[1]) ? parse1[1] : [];
        newResumeArray = [
          ...p1,
          p40[0]
        ];
        break;
      } catch {
        continue;
      }
    }
    if (!responseText || !newResumeArray) {
      throw new Error(
        "Failed to find AI reply. The response structure may change or be empty"
      );
    }
    const newSessionId = Buffer.from(
      JSON.stringify({
        resumeArray: newResumeArray,
        cookie,
        instruction: savedInstruction
      })
    ).toString("base64");
    return {
      status: true,
      response: responseText,
      session: newSessionId
    };
  } catch (error) {
    const message2 = error instanceof Error ? error.message : "Unknown error";
    throw new Error(
      `Gagal mengambil respon dari AI: ${message2}`
    );
  }
}
async function ayakaHandler(req, res) {
  const q = String(
    req.query.q || req.body?.q || ""
  );
  const session2 = String(
    req.query.session || req.body?.session || ""
  );
  if (!q) {
    return res.status(400).json({
      status: false,
      message: "Parameter 'q' is required"
    });
  }
  try {
    const result = await chatWithGemini(
      q,
      defaultPrompt,
      session2 || null
    );
    return res.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Internal Server Error";
    return res.status(500).json({
      status: false,
      message
    });
  }
}

// router/download/facebook.ts
import axios2 from "axios";
import qs from "qs";
import * as cheerio from "cheerio";
async function getFdownTokens() {
  const { data } = await axios2.get("https://fdown.net", {
    headers: {
      "User-Agent": "Mozilla/5.0 (Android 10; Mobile; rv:131.0) Gecko/131.0 Firefox/131.0",
      "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/png,image/svg+xml,*/*;q=0.8",
      "Accept-Language": "id-ID",
      "Upgrade-Insecure-Requests": "1"
    }
  });
  const $ = cheerio.load(data);
  return {
    token_v: $('input[name="token_v"]').val(),
    token_c: $('input[name="token_c"]').val(),
    token_h: $('input[name="token_h"]').val()
  };
}
async function facebookDl(url) {
  try {
    const tokens = await getFdownTokens();
    const postData = qs.stringify({
      "URLz": url,
      "token_v": tokens.token_v,
      "token_c": tokens.token_c,
      "token_h": tokens.token_h
    });
    const { data } = await axios2.post("https://fdown.net/download.php", postData, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Android 10; Mobile; rv:131.0) Gecko/131.0 Firefox/131.0",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/png,image/svg+xml,*/*;q=0.8",
        "Content-Type": "application/x-www-form-urlencoded",
        "accept-language": "id-ID",
        "referer": "https://fdown.net/"
      }
    });
    const $ = cheerio.load(data);
    if ($(".alert-danger").length > 0) {
      throw new Error("Video is private or URL is invalid");
    }
    const title = $(".lib-row.lib-header").text().trim() || "Facebook Video";
    const description = $(".lib-row.lib-desc").text().trim() || "No Description";
    const sdLink = $("#sdlink").attr("href");
    const hdLink = $("#hdlink").attr("href");
    if (!sdLink && !hdLink) {
      throw new Error("No download links found");
    }
    return {
      title,
      description,
      sd: sdLink || "",
      hd: hdLink || ""
    };
  } catch (e) {
    throw new Error(e.message || "Failed to download Facebook video");
  }
}
async function facebookHandler(req, res) {
  const url = req.query.url || req.body?.url;
  if (!url) return res.status(400).json({ status: false, message: "URL required" });
  try {
    const result = await facebookDl(url);
    res.json({ status: true, data: result });
  } catch (error) {
    res.status(500).json({ status: false, message: error.message });
  }
}

// router/download/tiktok.ts
var BASE = "https://snaptik.fi";
var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
async function download(url) {
  const res = await fetch(`${BASE}/api/tiktok`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": UA,
      "Referer": `${BASE}/`
    },
    body: JSON.stringify({ url })
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok || !data) throw new Error(data?.message || data?.error || `Request gagal (${res.status})`);
  return data;
}
async function tiktokHandler(req, res) {
  const url = String(req.query.url || req.body?.url || "").trim();
  if (!url) {
    return res.status(400).json({ status: false, message: "Parameter 'url' diperlukan." });
  }
  if (!/^https?:\/\/([a-z0-9-]+\.)*tiktok\.com\//i.test(url)) {
    return res.status(400).json({ status: false, message: "URL harus link TikTok (tiktok.com / vt.tiktok.com)." });
  }
  try {
    const data = await download(url);
    return res.json({ status: true, result: data });
  } catch (error) {
    return res.status(500).json({ status: false, message: error?.message || "Gagal mengambil video TikTok" });
  }
}

// router/download/spotify.ts
var HOST = "musicfab.io";
var UA2 = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36";
var ERR = {
  unsupported_url: "Link nggak didukung",
  no_audio_stream: "Audio nggak ketemu",
  upstream_failed: "API upstream error",
  upstream_timeout: "Timeout dari upstream",
  upstream_unavailable: "Server upstream down",
  too_many_requests: "Kena rate limit",
  server_busy: "Server sibuk",
  queue_timeout: "Antrian timeout"
};
function tryJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
function absUrl(u) {
  if (!u || typeof u !== "string") return "";
  let out = u;
  if (!/^https?:\/\//i.test(out)) out = out.startsWith("/") ? "https://" + HOST + out : "https://" + out;
  if (out.includes(HOST + "/api/") && !/[/?]$/.test(out) && !out.includes("?")) out += "/";
  return out;
}
function fmtDuration(d) {
  if (typeof d === "string") return d;
  if (typeof d === "number") {
    const m = Math.floor(d / 6e4);
    const s = Math.floor(d % 6e4 / 1e3);
    return m + ":" + String(s).padStart(2, "0");
  }
  return "";
}
function fileNameFrom(headers, artist, title) {
  const cd = headers.get("content-disposition") || "";
  const u = /filename\*=UTF-8''([^;]+)/i.exec(cd);
  const f = /filename="?([^";]+)"?/i.exec(cd);
  let n = u && u[1] || f && f[1] || "";
  try {
    n = decodeURIComponent(n);
  } catch {
  }
  if (!n) n = (artist ? artist + " - " : "") + (title || "track") + ".mp3";
  return n.replace(/[\\/:*?"<>|]/g, "_");
}
async function uploadUguu(buffer, filename) {
  const form = new FormData();
  form.append("files[]", new Blob([buffer], { type: "audio/mpeg" }), filename.replace(/"/g, ""));
  const res = await fetch("https://uguu.se/upload.php", {
    method: "POST",
    headers: { "User-Agent": UA2 },
    body: form,
    signal: AbortSignal.timeout(12e4)
  });
  const j = tryJson(await res.text()) || {};
  const url = j.files && j.files[0] && j.files[0].url;
  if (res.status !== 200 || !url) throw new Error("Uguu gagal: " + (j.description || j.message || "HTTP " + res.status));
  return url;
}
async function convert(input) {
  const res = await fetch("https://" + HOST + "/api/spotify/", {
    method: "POST",
    headers: {
      "User-Agent": UA2,
      "Accept": "application/json, */*",
      "Accept-Language": "en-US,en;q=0.9",
      "Content-Type": "application/json",
      "Origin": "https://" + HOST,
      "Referer": "https://" + HOST + "/"
    },
    body: JSON.stringify({ url: input }),
    signal: AbortSignal.timeout(18e4)
  });
  const ct = String(res.headers.get("content-type") || "").toLowerCase();
  if (res.status === 200 && (ct.startsWith("audio/") || ct.includes("octet-stream"))) {
    return { type: "file", buffer: Buffer.from(await res.arrayBuffer()), headers: res.headers, meta: {} };
  }
  const text = await res.text();
  const j = tryJson(text);
  if (!j) throw new Error("Response bukan JSON (HTTP " + res.status + "): " + text.slice(0, 120));
  if (res.status >= 400 || j.error) {
    const e = typeof j.error === "object" && j.error ? j.error.code || j.error.message : j.error;
    throw new Error(ERR[e] || String(e || "HTTP " + res.status));
  }
  const meta = j.data && j.data.metadata || j.metadata || null;
  if (!meta || !meta.name) throw new Error("Data lagu nggak ketemu");
  const dl = absUrl(meta.download || meta.downloadUrl || j.web_url || j.download_url || j.data && (j.data.download || j.data.downloadUrl || j.data.url) || "");
  if (!dl) throw new Error("Link download nggak ada di response");
  if (dl.includes("open.spotify.com")) throw new Error("Link download masih link Spotify");
  return { type: "url", url: dl, meta };
}
async function spotifyHandler(req, res) {
  const input = String(req.query.url || req.body?.url || "").trim();
  if (!input) return res.status(400).json({ status: false, message: "Parameter 'url' diperlukan." });
  if (!/^https?:\/\/(open\.)?spotify\.com\/(intl-[a-z]+\/)?track\//i.test(input) && !/^https?:\/\/spotify\.link\//i.test(input)) {
    return res.status(400).json({ status: false, message: "URL harus link lagu Spotify (open.spotify.com/track/...)" });
  }
  try {
    const r = await convert(input);
    const m = r.meta || {};
    const cover = m.image || m.cover || "";
    const info = {
      title: m.name || m.title || "",
      artist: m.artist || "",
      album: m.album || "",
      duration: fmtDuration(m.duration),
      cover: typeof cover === "object" && cover ? cover.url || "" : cover,
      spotify_url: input
    };
    if (r.type === "file") {
      const name = fileNameFrom(r.headers, info.artist, info.title);
      const link = await uploadUguu(r.buffer, name);
      return res.json({ status: true, result: { ...info, type: "file", filename: name, size: r.buffer.length, download_url: link } });
    }
    return res.json({ status: true, result: { ...info, type: "url", extension: m.extension || "mp3", download_url: r.url } });
  } catch (e) {
    const msg = e?.name === "TimeoutError" ? "Timeout dari upstream" : e?.message || "Gagal download Spotify";
    return res.status(502).json({ status: false, message: msg });
  }
}

// router/download/aio.ts
var BASE2 = "https://downr.org";
var USER_AGENT = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Mobile Safari/537.36";
async function session() {
  const res = await fetch(`${BASE2}/.netlify/functions/analytics`, {
    headers: { "User-Agent": USER_AGENT, Referer: `${BASE2}/` },
    signal: AbortSignal.timeout(15e3)
  });
  if (!res.ok) throw new Error(`Session init gagal (HTTP ${res.status})`);
  const h = res.headers;
  const raw = typeof h.getSetCookie === "function" ? h.getSetCookie() : [res.headers.get("set-cookie")].filter(Boolean);
  return raw.map((c) => c.split(";")[0]).join("; ");
}
function convert2(url, cookie) {
  return fetch(`${BASE2}/.netlify/functions/bbc`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: BASE2,
      Referer: `${BASE2}/`,
      "User-Agent": USER_AGENT,
      ...cookie ? { Cookie: cookie } : {}
    },
    body: JSON.stringify({ url }),
    signal: AbortSignal.timeout(4e4)
  });
}
var fail = (res, code, message) => res.status(code).json({ status: false, message });
async function aio(req, res) {
  const link = String(req.query.url || req.body?.url || "").trim();
  if (!link) return fail(res, 400, "Parameter 'url' diperlukan.");
  if (!/^https?:\/\//i.test(link)) return fail(res, 400, "URL tidak valid (harus diawali http:// atau https://)");
  try {
    let cookie = await session();
    let r = await convert2(link, cookie);
    if (r.status === 403) {
      const text = await r.text();
      if (text.trim() !== "user_retry_required") return fail(res, 403, "Access forbidden");
      cookie = await session();
      r = await convert2(link, cookie);
      if (r.status === 403) return fail(res, 403, "Access forbidden");
    }
    if (r.status === 429) return fail(res, 429, "Kebanyakan request, coba lagi nanti");
    const json = await r.json().catch(() => null);
    if (!json) return fail(res, 502, `Respon downr tidak valid (HTTP ${r.status})`);
    if (json.error) return fail(res, 400, typeof json.error === "string" && json.error.trim() ? json.error : "URL tidak valid atau tidak didukung");
    return res.json({
      status: true,
      result: {
        source: json.source || null,
        title: json.title || null,
        thumbnail: json.thumbnail || null,
        url: json.url || link,
        medias: (json.medias || []).map((m) => ({
          type: m.type || null,
          quality: m.quality || null,
          extension: m.extension || null,
          is_audio: m.is_audio ?? null,
          url: m.url
        }))
      }
    });
  } catch (e) {
    return fail(res, 500, e?.message || "Gagal mengambil media");
  }
}

// router/download/anichin.ts
import * as cheerio2 from "cheerio";
var BASE_URLS = ["https://anichin.moe"];
var USER_AGENT2 = "Mozilla/5.0 (compatible; AnichinCLI/1.1; +https://anichin.care/)";
var REQUEST_TIMEOUT_MS = 2e4;
var MAX_RETRIES = 1;
function absoluteUrl(value, base = BASE_URLS[0]) {
  if (!value) return null;
  try {
    return new URL(value, base).href;
  } catch {
    return null;
  }
}
function clean(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}
var sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function getHtml(url, timeoutMs = REQUEST_TIMEOUT_MS, retries = MAX_RETRIES) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(timeoutMs),
        headers: {
          "user-agent": USER_AGENT2,
          accept: "text/html,application/xhtml+xml",
          "accept-language": "id-ID,id;q=0.9,en;q=0.8"
        },
        redirect: "follow"
      });
      if (!response.ok) throw new Error(`HTTP ${response.status} saat mengambil ${url}`);
      return await response.text();
    } catch (error) {
      lastError = error?.name === "TimeoutError" || error?.name === "AbortError" ? new Error(`timeout ${timeoutMs / 1e3}s saat mengambil ${url}`) : error;
      if (attempt < retries) await sleep(800 * (attempt + 1));
    }
  }
  throw lastError;
}
function looksLikeResult(text, href, query) {
  const haystack = `${text} ${href}`.toLowerCase();
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  return terms.length === 0 || terms.every((term) => haystack.includes(term));
}
function searchResults(html, query, baseUrl) {
  const $ = cheerio2.load(html);
  const host = new URL(baseUrl).host;
  const found = /* @__PURE__ */ new Map();
  $("a[href]").each((_, element) => {
    const href = $(element).attr("href") || "";
    const title = clean($(element).attr("title") || $(element).text());
    if (!href || !title || /^(javascript|#)/i.test(href)) return;
    const url = absoluteUrl(href, baseUrl);
    if (!url) return;
    const parsed = new URL(url);
    if (parsed.host !== host) return;
    const path = parsed.pathname;
    if (path === "/" || !looksLikeResult(title, path, query)) return;
    if (/^\/(anime|genre|genres|tag|author|category|wp-|page|schedule|ongoing|completed|drop|bookmark)\b/i.test(path)) return;
    found.set(url, { title, url });
  });
  return [...found.values()];
}
function decodeEmbeddedOption(value, baseUrl) {
  if (!value) return null;
  try {
    const decoded = Buffer.from(value, "base64").toString("utf8");
    const $ = cheerio2.load(decoded);
    return absoluteUrl($("iframe[src], video[src], source[src]").first().attr("src") || "", baseUrl);
  } catch {
    return null;
  }
}
function parseDetail(html, url) {
  const $ = cheerio2.load(html);
  const title = clean($("h1.entry-title, h1").first().text()) || clean($("title").text());
  const poster = absoluteUrl($('.thumb img, .bigcover img, .poster img, img[itemprop="image"]').first().attr("src") || "", url);
  const downloads = [];
  $(".soraurlx").each((_, row) => {
    const resolution = clean($(row).find("strong").first().text()) || "unknown";
    const links = [];
    $(row).find("a[href]").each((__, a) => {
      const href = absoluteUrl($(a).attr("href"), url);
      const label = clean($(a).text());
      if (href && label && !links.some((item) => item.url === href)) links.push({ label, url: href });
    });
    if (links.length) downloads.push({ resolution, links });
  });
  const streaming = [];
  const addServer = (label, serverUrl) => {
    if (serverUrl && !streaming.some((item) => item.url === serverUrl)) streaming.push({ label: label || "Server", url: serverUrl });
  };
  $("iframe[src]").each((_, iframe) => addServer("iframe", absoluteUrl($(iframe).attr("src"), url)));
  $("select.mirror option[value]").each((_, option) => {
    addServer(clean($(option).text()), decodeEmbeddedOption($(option).attr("value"), url));
  });
  const navigation = {};
  $('a[rel="prev"], a[rel="next"]').each((_, a) => {
    const rel = $(a).attr("rel");
    if (rel) navigation[rel] = absoluteUrl($(a).attr("href"), url);
  });
  const episodes = [];
  $(".eplister li a[href], .episodelist li a[href]").each((_, a) => {
    const href = absoluteUrl($(a).attr("href"), url);
    const epTitle = clean($(a).find(".epl-title").text() || $(a).text());
    if (href && !episodes.some((e) => e.url === href)) episodes.push({ title: epTitle, url: href });
  });
  const anime = clean($(".genres a, .seriestitle a, .series a").first().text());
  return { title, url, anime: anime || null, poster: poster || null, downloads, streaming, episodes, navigation };
}
async function searchWithFallback(query) {
  const failures = [];
  for (const baseUrl of BASE_URLS) {
    const searchUrl = `${baseUrl}/?s=${encodeURIComponent(query)}`;
    try {
      const html = await getHtml(searchUrl);
      return { baseUrl, searchUrl, html, failures };
    } catch (error) {
      failures.push(`${baseUrl}: ${error.message}`);
    }
  }
  throw new Error(`Semua domain gagal dicoba: ${failures.join(" | ")}`);
}
var fail2 = (res, code, message) => res.status(code).json({ status: false, message });
var isAnichin = (u) => /^https?:\/\/([a-z0-9-]+\.)*anichin\.[a-z]+\//i.test(u);
async function anichinSearch(req, res) {
  const query = String(req.query.q || req.query.query || req.body?.q || "").trim();
  if (!query) return fail2(res, 400, "Parameter 'q' diperlukan.");
  try {
    const { baseUrl, searchUrl, html, failures } = await searchWithFallback(query);
    const results = searchResults(html, query, baseUrl);
    return res.json({
      status: true,
      result: { query, source: searchUrl, fallbackFailures: failures, count: results.length, results, scrapedAt: (/* @__PURE__ */ new Date()).toISOString() }
    });
  } catch (e) {
    return fail2(res, 500, e?.message || "Gagal mencari di Anichin");
  }
}
async function anichinDownload(req, res) {
  const url = String(req.query.url || req.body?.url || "").trim();
  if (!url) return fail2(res, 400, "Parameter 'url' diperlukan (URL episode hasil search).");
  if (!isAnichin(url)) return fail2(res, 400, "URL harus link Anichin (contoh: https://anichin.moe/...)");
  try {
    const html = await getHtml(url);
    const detail = parseDetail(html, url);
    return res.json({ status: true, result: { ...detail, scrapedAt: (/* @__PURE__ */ new Date()).toISOString() } });
  } catch (e) {
    return fail2(res, 500, e?.message || "Gagal mengambil detail Anichin");
  }
}

// router/download/melolo.ts
var BASE_URL = "https://melolo.com";
var USER_AGENT3 = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/139.0.0.0 Safari/537.36";
function decodePage(html) {
  return html.replaceAll('\\"', '"').replaceAll("\\u0026", "&").replaceAll("\\u003c", "<").replaceAll("\\u003e", ">").replaceAll("\\n", "\n").replaceAll("&amp;", "&");
}
async function fetchPage(url) {
  const response = await fetch(url, {
    headers: { "User-Agent": USER_AGENT3, Accept: "text/html,application/xhtml+xml" },
    signal: AbortSignal.timeout(25e3)
  });
  const html = await response.text();
  if (!response.ok) throw new Error(`Melolo HTTP ${response.status}`);
  return { response, html, decoded: decodePage(html) };
}
function cleanText(value) {
  return value.replace(/\\u[0-9a-f]{4}/gi, (m) => String.fromCharCode(parseInt(m.slice(2), 16))).trim();
}
function extractDramaItems(text) {
  const items = [];
  const pattern = /"cover_url":"(https?:[^"\\]+)"[\s\S]{0,12000}?"episode_list":(\[[\s\S]*?\])[\s\S]{0,4000}?"name":"([^"\\]+)","rating":"([^"\\]+)","series_slug":"([^"\\]+)"/g;
  for (const match of text.matchAll(pattern)) {
    let episodes = [];
    try {
      episodes = JSON.parse(match[2]).map((item) => ({ episode: item.episode_id, direct: item.url }));
    } catch {
    }
    items.push({
      type: "drama",
      name: cleanText(match[3]),
      rating: match[4],
      slug: match[5],
      url: `${BASE_URL}/dramas/${match[5]}`,
      cover: match[1],
      episodes
    });
  }
  return items;
}
function extractNovelItems(text) {
  const items = [];
  const pattern = /"cover_url":"(https?:[^"\\]+)"[\s\S]{0,3500}?"name":"([^"\\]+)","rating":"([^"\\]+)","novels_slug":"([^"\\]+)"/g;
  for (const match of text.matchAll(pattern)) {
    items.push({
      type: "novel",
      name: cleanText(match[2]),
      rating: match[3],
      slug: match[4],
      url: `${BASE_URL}/novels/${match[4]}`,
      cover: match[1]
    });
  }
  return items;
}
function uniqueItems(items) {
  const map = /* @__PURE__ */ new Map();
  for (const item of items) {
    const key = `${item.type}:${item.slug}`;
    if (!map.has(key)) map.set(key, item);
  }
  return [...map.values()];
}
function mapApiResult(item) {
  const type = item.type === "series" ? "drama" : "novel";
  const slug = item.series_slug || item.novels_slug;
  return {
    type,
    name: item.name,
    rating: item.rating,
    slug,
    url: `${BASE_URL}/id/${type === "drama" ? "dramas" : "novels"}/${slug}`,
    cover: item.cover_url,
    episode_num: item.episode_num,
    short_desc: item.short_desc
  };
}
function extractDirectUrls(text) {
  const urls = [...text.matchAll(/https?:\/\/[^"\\\s]+?\.mp4(?:\?[^"\\\s<]*)?/g)].map((m) => m[0].replace(/\\u0026/g, "&"));
  return [...new Set(urls)];
}
var fail3 = (res, code, message) => res.status(code).json({ status: false, message });
var MEDIA_HEADERS = { Referer: `${BASE_URL}/`, Origin: BASE_URL, "User-Agent": USER_AGENT3 };
var isMelolo = (u) => /^https:\/\/([a-z0-9-]+\.)*melolo\.com\//i.test(u);
function proxyUrl(req, source, direct, episode) {
  const p = isMelolo(source) && !/\.mp4(?:\?|$)/i.test(source) ? new URLSearchParams({ url: source, episode: String(episode) }) : new URLSearchParams({ src: direct, episode: String(episode) });
  if (req.apiKey) p.set("apikey", req.apiKey);
  return `${req.baseUrl || "https://ayakasync-am.my.id/api/v1"}/download/melolo/stream?${p.toString()}`;
}
async function meloloHome(req, res) {
  try {
    const page = await fetchPage(BASE_URL);
    const items = uniqueItems([...extractDramaItems(page.decoded), ...extractNovelItems(page.decoded)]);
    return res.json({ status: true, result: { total: items.length, items, scrapedAt: (/* @__PURE__ */ new Date()).toISOString() } });
  } catch (e) {
    return fail3(res, 500, e?.message || "Gagal mengambil beranda Melolo");
  }
}
async function meloloSearch(req, res) {
  const keyword = String(req.query.q || req.query.query || req.body?.q || "").trim();
  if (!keyword) return fail3(res, 400, "Parameter 'q' diperlukan.");
  try {
    const pageSize = 20;
    const maxPages = 5;
    const items = [];
    let totalPages = 1;
    for (let page = 1; page <= Math.min(totalPages, maxPages); page++) {
      const apiUrl = `${BASE_URL}/api/novels/searchNovelsByQuery?language=id&query=${encodeURIComponent(keyword)}&type=all&page=${page}&page_size=${pageSize}`;
      const response = await fetch(apiUrl, { headers: { "User-Agent": USER_AGENT3, Accept: "application/json" }, signal: AbortSignal.timeout(2e4) });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload || payload.code !== 200) throw new Error(`Melolo search API HTTP ${response.status}`);
      totalPages = payload.data?.total_pages || 1;
      items.push(...(payload.data?.page_data || []).map(mapApiResult));
    }
    return res.json({ status: true, result: { keyword, total: items.length, results: items, scrapedAt: (/* @__PURE__ */ new Date()).toISOString() } });
  } catch (e) {
    return fail3(res, 500, e?.message || "Gagal mencari di Melolo");
  }
}
async function meloloDownload(req, res) {
  const url = String(req.query.url || req.body?.url || "").trim();
  const episode = Number(req.query.episode || req.body?.episode || 0);
  if (!url) return fail3(res, 400, "Parameter 'url' diperlukan (URL hasil search / home).");
  if (!/^https?:\/\/([a-z0-9-]+\.)*melolo\.com\//i.test(url) && !/\.mp4(?:\?|$)/i.test(url)) {
    return fail3(res, 400, "URL harus link Melolo (melolo.com) atau direct .mp4");
  }
  try {
    let directUrls;
    if (/\.mp4(?:\?|$)/i.test(url)) directUrls = [url];
    else {
      const page = await fetchPage(url);
      directUrls = extractDirectUrls(page.decoded);
    }
    if (!directUrls.length) throw new Error("Direct URL video tidak ditemukan di halaman tersebut");
    const episodes = directUrls.map((direct, i) => ({ episode: i + 1, url: proxyUrl(req, url, direct, i + 1), direct }));
    if (episode > 0) {
      const one = episodes[episode - 1];
      if (!one) return fail3(res, 404, `Episode ${episode} tidak ada (total ${episodes.length} episode)`);
      return res.json({ status: true, result: { source: url, totalEpisodes: episodes.length, episode: one.episode, downloadUrl: one.url, direct: one.direct, scrapedAt: (/* @__PURE__ */ new Date()).toISOString() } });
    }
    return res.json({
      status: true,
      result: {
        source: url,
        totalEpisodes: episodes.length,
        downloadUrl: episodes[0].url,
        episodes,
        note: 'Buka downloadUrl / url episode di browser untuk download video (.mp4). Link "direct" butuh header Referer https://melolo.com/ dan cepat kedaluwarsa.',
        scrapedAt: (/* @__PURE__ */ new Date()).toISOString()
      }
    });
  } catch (e) {
    return fail3(res, 500, e?.message || "Gagal mengambil video Melolo");
  }
}
async function meloloStream(req, res) {
  const src = String(req.query.src || "").trim();
  const url = String(req.query.url || "").trim();
  const episode = Math.max(1, Number(req.query.episode || 1) || 1);
  try {
    let direct = src;
    if (!direct) {
      if (!url || !isMelolo(url)) return fail3(res, 400, "Parameter 'src' (direct mp4) atau 'url' (halaman Melolo) diperlukan.");
      const page = await fetchPage(url);
      direct = extractDirectUrls(page.decoded)[episode - 1];
      if (!direct) return fail3(res, 404, `Episode ${episode} tidak ditemukan`);
    }
    if (!isMelolo(direct) || !/\.mp4(?:\?|$)/i.test(direct)) return fail3(res, 400, "src harus direct .mp4 dari melolo.com");
    if (!res.stream) return fail3(res, 500, "Streaming tidak didukung server");
    const range = String(req.headers?.range || "");
    const media = await fetch(direct, { headers: { ...MEDIA_HEADERS, ...range ? { Range: range } : {} } });
    if (!media.ok) return fail3(res, 502, `Media HTTP ${media.status} (link mungkin sudah kedaluwarsa, ambil ulang dari endpoint download)`);
    const h = {
      "Content-Type": media.headers.get("content-type") || "video/mp4",
      "Content-Disposition": `attachment; filename="melolo-episode-${episode}.mp4"`,
      "Accept-Ranges": "bytes"
    };
    for (const k of ["content-length", "content-range"]) {
      const v = media.headers.get(k);
      if (v) h[k] = v;
    }
    return await res.stream(media.body, media.status, h);
  } catch (e) {
    return fail3(res, 500, e?.message || "Gagal streaming video Melolo");
  }
}

// router/maker/brat.ts
import axios3 from "axios";
async function bratHandler(req, res) {
  const text = String(req.query.text || req.body?.text || "").trim();
  if (!text) {
    return res.status(400).json({
      status: false,
      message: "Parameter 'text' diperlukan."
    });
  }
  const url = `https://brat.siputzx.my.id/image?text=${encodeURIComponent(text)}`;
  const response = await axios3.get(url, {
    responseType: "arraybuffer",
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
      Referer: "https://brat.siputzx.my.id/",
      Connection: "keep-alive"
    }
  });
  res.set("Content-Type", "image/png");
  return res.send(response.data);
}

// router/random/blue_archive.ts
import axios4 from "axios";
var gistURL = "https://gist.githubusercontent.com/siputzx/e985e0566c0529df3a2289fd64047d21/raw/1568d9d26ee25dbe82fb0bdf51b5c88727e3f602/bluearchive.json";
var userAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
async function blueArchiveHandler(req, res) {
  try {
    const { data: images } = await axios4.get(
      gistURL,
      {
        headers: {
          "User-Agent": userAgent
        }
      }
    );
    if (!Array.isArray(images) || images.length === 0) {
      throw new Error(
        "Tidak ada URL gambar yang ditemukan di dalam database."
      );
    }
    const randomURL = images[Math.floor(Math.random() * images.length)];
    if (typeof randomURL !== "string" || !/^https?:\/\//i.test(randomURL)) {
      throw new Error(
        "URL gambar tidak valid."
      );
    }
    const response = await axios4.get(
      randomURL,
      {
        responseType: "arraybuffer",
        headers: {
          "User-Agent": userAgent
        }
      }
    );
    const buffer = Buffer.from(response.data);
    if (!buffer.length) {
      throw new Error(
        "Gambar yang diterima kosong."
      );
    }
    const contentType = response.headers["content-type"] || "image/jpeg";
    res.set({
      "Content-Type": contentType,
      "Content-Length": buffer.length.toString(),
      "Cache-Control": "no-cache"
    });
    return res.send(buffer);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Internal Server Error";
    return res.status(500).json({
      status: false,
      message
    });
  }
}

// router/search/yts.ts
import axios5 from "axios";
async function ytsHandler(req, res) {
  const query = String(req.query.q || req.query.query || "").trim();
  if (!query) {
    return res.status(400).json({
      status: false,
      message: "Parameter 'q' diperlukan."
    });
  }
  const { data } = await axios5.get("https://www.youtube.com/results", {
    params: { search_query: query },
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36"
    }
  });
  const match = data.match(/var ytInitialData = (.*?);<\/script>/s);
  if (!match) {
    throw new Error("Gagal parsing data Youtube");
  }
  const youtubeData = JSON.parse(match[1]);
  const contents = youtubeData.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents;
  if (!contents) {
    throw new Error("Konten tidak ditemukan");
  }
  const section = contents.find(
    (item) => item.itemSectionRenderer
  )?.itemSectionRenderer?.contents;
  if (!section) {
    throw new Error("Section tidak ditemukan");
  }
  const results = section.filter((item) => item.videoRenderer?.lengthText).map((item) => {
    const video = item.videoRenderer;
    return {
      title: video.title?.runs?.[0]?.text || "No Title",
      thumbnail: video.thumbnail?.thumbnails?.slice(-1)[0]?.url || "",
      duration: video.lengthText?.simpleText || "0:00",
      uploaded: video.publishedTimeText?.simpleText || "",
      views: video.viewCountText?.simpleText || "0 views",
      url: `https://youtu.be/${video.videoId}`,
      videoId: video.videoId
    };
  });
  return res.json({
    status: true,
    result: results
  });
}

// router/search/pinterest.ts
import axios6 from "axios";
async function pinterestHandler(req, res) {
  const query = String(req.query.q || req.query.query || "").trim();
  if (!query) {
    return res.status(400).json({
      status: false,
      message: "Parameter 'q' diperlukan."
    });
  }
  const url = `https://id.pinterest.com/resource/BaseSearchResource/get/?source_url=/search/pins/?q=${query}&rs=rs&data=${encodeURIComponent(JSON.stringify({
    options: {
      query,
      rs: "rs",
      scope: "pins",
      redux_normalize_feed: true,
      source_url: `/search/pins/?q=${encodeURIComponent(query)}&rs=rs`
    },
    context: {}
  }))}`;
  const response = await axios6.get(url, {
    headers: {
      accept: "application/json, text/javascript, */*; q=0.01",
      "x-pinterest-appstate": "active",
      "x-pinterest-pws-handler": "www/search/[scope].js",
      "x-requested-with": "XMLHttpRequest",
      "user-agent": "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0.0.0 Mobile Safari/537.36",
      referer: "https://id.pinterest.com/",
      "accept-language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7"
    }
  });
  const results = response.data.resource_response?.data?.results || [];
  if (results.length === 0) {
    return res.json({
      status: true,
      result: []
    });
  }
  const formatted = results.map((pin) => ({
    id: pin.id,
    title: pin.seo_alt_text || pin.title || "No Title",
    image: pin.images?.["474x"]?.url || pin.images?.["236x"]?.url || pin.images?.orig?.url || null,
    board: pin.board?.name || "-",
    username: pin.pinner?.username || "-",
    source: `https://id.pinterest.com/pin/${pin.id}/`
  })).filter((item) => item.image !== null);
  return res.json({
    status: true,
    result: formatted
  });
}

// router/tools/shorturl.ts
import axios7 from "axios";
async function shortUrlHandler(req, res) {
  const url = String(req.query.url || req.body?.url || "").trim();
  const alias = String(req.query.alias || req.body?.alias || "").trim();
  if (!url) {
    return res.status(400).json({
      status: false,
      message: "Parameter 'url' diperlukan."
    });
  }
  if (!url.startsWith("http")) {
    return res.status(400).json({
      status: false,
      message: "URL harus diawali dengan http:// atau https://"
    });
  }
  const apiUrl = `https://tinyurl.com/api-create.php?url=${encodeURIComponent(url)}${alias ? `&alias=${encodeURIComponent(alias)}` : ""}`;
  const response = await axios7.get(apiUrl, { validateStatus: () => true });
  if (response.status >= 400 || response.data === "Error") {
    return res.status(400).json({
      status: false,
      message: alias ? "Custom Alias ini sudah dipakai orang lain. Coba nama lain." : "URL ditolak oleh layanan TinyURL. Coba URL lain."
    });
  }
  return res.json({
    status: true,
    result: response.data
  });
}

// router/amfinder/preset.ts
import crypto from "node:crypto";
var BASE3 = "https://amfinder.web.id";
var UA3 = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
var BROWSER = {
  "User-Agent": UA3,
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  "sec-ch-ua": '"Chromium";v="124", "Google Chrome";v="124", "Not-A.Brand";v="99"',
  "sec-ch-ua-mobile": "?0",
  "sec-ch-ua-platform": '"Windows"',
  "Sec-Fetch-Site": "same-origin",
  "Sec-Fetch-Mode": "cors",
  "Sec-Fetch-Dest": "empty",
  "Referer": BASE3 + "/"
};
var sleep2 = (ms) => new Promise((r) => setTimeout(r, ms));
var Jar = class {
  c = {};
  take(h) {
    const list = h.getSetCookie ? h.getSetCookie() : [];
    for (const s of list) {
      const kv = s.split(";")[0];
      const i = kv.indexOf("=");
      if (i > 0) this.c[kv.slice(0, i).trim()] = kv.slice(i + 1).trim();
    }
  }
  get header() {
    return Object.entries(this.c).map(([k, v]) => k + "=" + v).join("; ");
  }
};
async function handshake(jar, body) {
  const res = await fetch(BASE3 + "/api/v/9c72e41f", {
    method: "POST",
    headers: { ...BROWSER, "Content-Type": "application/json", "Accept": "*/*", "Origin": BASE3, ...jar.header ? { Cookie: jar.header } : {} },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(2e4)
  });
  jar.take(res.headers);
  const j = await res.json().catch(() => ({}));
  if (!res.ok || j.ok === false) throw new Error("Handshake ditolak: " + (j.error || "HTTP " + res.status));
  return j;
}
async function getToken(jar) {
  const did = crypto.randomUUID();
  const t0 = Date.now();
  const o = await handshake(jar, { did });
  let c = 0;
  const seed = "AM:" + String(o.salt).slice(0, 8) + ":" + String(o.p).slice(0, 4);
  for (let i = 0; i < seed.length; i++) c = (c << 5) - c + seed.charCodeAt(i) * 131 | 0;
  const env = { c: c || 1, sw: 1920, sh: 1080, cd: 24, dpr: 1, tz: "Asia/Jakarta", tzo: -420, hc: 8, mtp: 0, w: true, d: true };
  let n = 23063;
  const s = `${o.salt}:${o.p}:${env.tz}:${env.tzo}:${env.cd}`;
  for (let e = 0; e < s.length; e++) {
    n = (n << 5) - n + s.charCodeAt(e) * (e + 1) | 0;
    n ^= n >>> 7;
  }
  const bstr = `v2#${o.p}#${o.cid}#${o.salt}#${env.c}#${env.sw}x${env.sh}#${env.tz}#${env.tzo}#${env.hc}#${env.dpr}#${n}`;
  const bsig = crypto.createHash("sha256").update(bstr).digest("hex");
  const msg = `${o.p}#${o.cid}#${did}#${o.ts}#${bsig}#${String(o.salt).slice(0, 8)}`;
  const k2 = crypto.createHmac("sha256", Buffer.from(o.salt, "hex")).update(`${o.p}:am-pow-v2`).digest();
  let u = Buffer.from(msg);
  const rounds = Math.max(1, Math.min(1e5, Math.floor(o.rounds || 1)));
  for (let i = 0; i < rounds; i++) u = crypto.createHmac("sha256", k2).update(u).digest();
  const wait = 1200 - (Date.now() - t0);
  if (wait > 0) await sleep2(wait);
  const r = await handshake(jar, { cid: o.cid, did, ts: o.ts, proof: u.toString("hex"), bsig, env, score: 0, reasons: [] });
  if (!r.token) throw new Error("Token keamanan tidak didapat");
  return r.token;
}
async function findPresets(url) {
  const jar = new Jar();
  const token = await getToken(jar);
  const res = await fetch(`${BASE3}/api/find?url=${encodeURIComponent(url)}&t=${encodeURIComponent(token)}`, {
    headers: { ...BROWSER, "Accept": "text/event-stream", "Cache-Control": "no-cache", ...jar.header ? { Cookie: jar.header } : {} },
    signal: AbortSignal.timeout(5e4)
  });
  if (!res.ok || !res.body) {
    const t = await res.text().catch(() => "");
    let m = "HTTP " + res.status;
    try {
      m = JSON.parse(t).error || m;
    } catch {
    }
    throw new Error("amfinder: " + m);
  }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "", ev = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      const lines = buf.split("\n");
      buf = lines.pop() || "";
      for (const line of lines) {
        if (line.startsWith("event: ")) {
          ev = line.slice(7).trim();
          continue;
        }
        if (!line.startsWith("data: ")) continue;
        const raw = line.slice(6).trim();
        if (ev === "error") {
          let m = raw;
          try {
            const j = JSON.parse(raw);
            m = j.message || j.error || raw;
          } catch {
          }
          throw new Error(m || "Gagal mencari preset");
        }
        if (ev !== "result") continue;
        try {
          return { data: JSON.parse(raw), jar };
        } catch {
          throw new Error("Parse error: " + raw.slice(0, 120));
        }
      }
    }
  } finally {
    reader.cancel().catch(() => {
    });
  }
  throw new Error("Stream selesai tanpa hasil");
}
async function uploadUguu2(buffer, filename) {
  const form = new FormData();
  form.append("files[]", new Blob([buffer], { type: "video/mp4" }), filename);
  const res = await fetch("https://uguu.se/upload.php", { method: "POST", headers: { "User-Agent": UA3 }, body: form, signal: AbortSignal.timeout(15e3) });
  const j = await res.json().catch(() => ({}));
  const url = j?.files?.[0]?.url;
  if (!url) throw new Error("Uguu gagal: " + (j.description || "HTTP " + res.status));
  return url;
}
var isVideoHost = (u) => /^https:\/\/([a-z0-9-]+\.)*(tiktokcdn(-[a-z]+)?\.com|tiktokv\.com|tiktok\.com|amfinder\.web\.id)\//i.test(u);
function videoProxyUrl(req, src) {
  const p = new URLSearchParams({ src });
  if (req.apiKey) p.set("apikey", req.apiKey);
  return `${req.baseUrl || "https://ayakasync-am.my.id/api/v1"}/amfinder/preset/video?${p.toString()}`;
}
async function amfinderVideo(req, res) {
  const src = String(req.query.src || "").trim();
  if (!src || !isVideoHost(src)) return res.status(400).json({ status: false, message: "Parameter 'src' harus link video dari hasil AM Preset Finder." });
  if (!res.stream) return res.status(500).json({ status: false, message: "Streaming tidak didukung server" });
  try {
    const range = String(req.headers?.range || "");
    const fromAmf = src.startsWith(BASE3);
    const media = await fetch(src, {
      headers: { ...fromAmf ? { ...BROWSER, Accept: "*/*" } : { "User-Agent": UA3, Referer: "https://www.tiktok.com/" }, ...range ? { Range: range } : {} },
      signal: AbortSignal.timeout(5e4)
    });
    const ct = String(media.headers.get("content-type") || "");
    if (!media.ok || ct.includes("json") || ct.includes("html")) {
      return res.status(502).json({ status: false, message: `Video HTTP ${media.status} (link mungkin sudah kedaluwarsa, cari ulang presetnya)` });
    }
    const id = (/\/video\/(\d+)/.exec(src) || [])[1] || String(Date.now());
    const h = {
      "Content-Type": ct || "video/mp4",
      "Content-Disposition": `attachment; filename="amfinder-${id}.mp4"`,
      "Accept-Ranges": "bytes"
    };
    for (const k of ["content-length", "content-range"]) {
      const v = media.headers.get(k);
      if (v) h[k] = v;
    }
    return await res.stream(media.body, media.status, h);
  } catch (e) {
    return res.status(500).json({ status: false, message: e?.message || "Gagal streaming video" });
  }
}
async function amfinderHandler(req, res) {
  const input = String(req.query.url || req.body?.url || "").trim();
  if (!input) return res.status(400).json({ status: false, message: "Parameter 'url' diperlukan." });
  if (!/^https?:\/\/([a-z0-9-]+\.)*(tiktok\.com|youtube\.com|youtu\.be)\//i.test(input)) {
    return res.status(400).json({ status: false, message: "URL harus link video TikTok atau YouTube" });
  }
  try {
    const { data, jar } = await findPresets(input);
    if (data?.ok === false) return res.status(502).json({ status: false, message: data.error || "Gagal mencari preset" });
    let video = null;
    const vid = String(data?.video?.id || data?.videoId || (/\/video\/(\d+)/.exec(String(data?.videoUrl || input)) || [])[1] || "");
    const raw = data?.video?.playUrlNoWm || "";
    const candidates = [];
    if (vid) candidates.push(BASE3 + "/api/video/" + vid);
    if (raw) {
      const abs = /^https?:\/\//i.test(raw) ? raw : BASE3 + (raw.startsWith("/") ? "" : "/") + raw;
      if (!candidates.includes(abs)) candidates.push(abs);
    }
    for (const src of candidates) {
      try {
        const fromAmf = src.startsWith(BASE3);
        const r = await fetch(src, {
          headers: fromAmf ? { ...BROWSER, Accept: "*/*", ...jar?.header ? { Cookie: jar.header } : {} } : { "User-Agent": UA3, Referer: "https://www.tiktok.com/" },
          signal: AbortSignal.timeout(2e4)
        });
        const ct = String(r.headers.get("content-type") || "");
        if (!r.ok || ct.includes("json") || ct.includes("html")) throw new Error("HTTP " + r.status);
        const buf = Buffer.from(await r.arrayBuffer());
        if (buf.length < 1e4) throw new Error("video kosong");
        video = await uploadUguu2(buf, `tiktok_${vid || Date.now()}.mp4`);
        break;
      } catch {
      }
    }
    const direct = candidates[0] || null;
    if (!video && direct) video = videoProxyUrl(req, direct);
    return res.json({
      status: true,
      result: {
        video,
        video_direct: direct,
        presets: data.presetLinks ?? [],
        ok: data.ok,
        found: data.found,
        author: data.author,
        videoUrl: data.videoUrl,
        description: data.video?.description?.trim(),
        stats: data.video?.stats,
        cover: data.video?.cover,
        authorDetail: data.authorDetail
      }
    });
  } catch (e) {
    const msg = e?.name === "TimeoutError" ? "Timeout dari upstream" : e?.message || "Gagal mencari preset";
    return res.status(502).json({ status: false, message: msg });
  }
}

// router/index.ts
var routers = {
  "ai/ayaka": ayakaHandler,
  "download/facebook": facebookHandler,
  "download/tiktok": tiktokHandler,
  "download/spotify": spotifyHandler,
  "download/aio": aio,
  "download/anichin/search": anichinSearch,
  "download/anichin": anichinDownload,
  "download/melolo/home": meloloHome,
  "download/melolo/search": meloloSearch,
  "download/melolo": meloloDownload,
  "download/melolo/stream": meloloStream,
  "maker/brat": bratHandler,
  "random/blue_archive": blueArchiveHandler,
  "search/yts": ytsHandler,
  "search/pinterest": pinterestHandler,
  "tools/shorturl": shortUrlHandler,
  "amfinder/preset": amfinderHandler,
  "amfinder/preset/video": amfinderVideo
};
export {
  routers
};
