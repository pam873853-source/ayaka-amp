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

// router/ai/duckai.ts
var BASE_URL = "https://duck.ai";
var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36";
var MODELS = ["gpt-6-luna", "claude-haiku-5-5", "mistral-small-2603"];
var DEFAULT_MODEL = MODELS[0];
var MAX_ATTEMPTS = 2;
var fail = (res, code, message, extra = {}) => res.status(code).json({ status: false, message, ...extra });
var browserPromise = null;
async function getBrowser() {
  if (browserPromise) {
    const b = await browserPromise.catch(() => null);
    if (b?.connected) return b;
    browserPromise = null;
  }
  browserPromise = (async () => {
    const puppeteer = (await import("puppeteer-core")).default;
    const chromium = (await import("@sparticuz/chromium")).default;
    const executablePath = process.env.CHROME_PATH || await chromium.executablePath();
    return puppeteer.launch({
      executablePath,
      headless: true,
      args: [...process.env.CHROME_PATH ? ["--no-sandbox", "--disable-dev-shm-usage"] : chromium.args, "--disable-blink-features=AutomationControlled", `--user-agent=${UA}`],
      defaultViewport: { width: 1280, height: 800 }
    });
  })();
  return browserPromise;
}
async function askInPage({ prompt, model }) {
  const st = await fetch("/duckchat/v1/status", { headers: { "x-vqd-accept": "1", "cache-control": "no-store" } });
  const ch = st.headers.get("x-vqd-hash-1");
  if (!ch) return { status: st.status, text: "ERR_NO_CHALLENGE" };
  const t0 = Date.now();
  const w = window;
  const ifr = document.createElement("iframe");
  ifr.style.display = "none";
  document.body.appendChild(ifr);
  const a = await new Promise((resolve, reject) => {
    w.__jsaCallbacks = w.__jsaCallbacks || {};
    const id = Date.now();
    w.__jsaCallbacks[id] = (e, r2) => e ? reject(e) : resolve(r2);
    const s = ifr.contentDocument.createElement("script");
    s.textContent = `try{window.parent.__jsaCallbacks[${id}](null, ${atob(ch)})}catch(e){window.parent.__jsaCallbacks[${id}](e,null)}`;
    ifr.contentDocument.body.appendChild(s);
  });
  ifr.remove();
  const sha = async (s) => {
    const d = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
    return btoa(String.fromCharCode(...d));
  };
  const entry = document.querySelector('script[src*="entry.duckai"]')?.src || `${location.origin}/dist/duckai-dist/entry.duckai.js`;
  const hash = btoa(JSON.stringify({
    ...a,
    client_hashes: await Promise.all(a.client_hashes.map(sha)),
    meta: { ...a.meta || {}, origin: location.origin, stack: `Error
at c (${entry}:2:2219648)
at async ${entry}:2:1839258`, duration: String(Date.now() - t0) }
  }));
  const signals = btoa(JSON.stringify({
    start: Date.now() - 3700,
    events: [{ name: "onboarding_impression", delta: 295 }, { name: "action", delta: 528, trusted: true }, { name: "onboarding_finish", delta: 3617 }, { name: "startNewChat_free", delta: 3659 }],
    end: 3665
  }));
  const html = document.documentElement;
  const r = await fetch("/duckchat/v1/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      accept: "text/event-stream",
      "x-duckai-consent-purposes": "user-location,image-generation,web-search,url-fetch",
      "x-duckai-continuation": "resubmit-context",
      "x-duckai-response-id": crypto.randomUUID(),
      "x-duckai-tool-approval": "web-search",
      "x-fe-signals": signals,
      "x-fe-version": `${html.getAttribute("data-version-tag") || "dev"}-${html.getAttribute("data-version-sha") || "hash"}`,
      "x-vqd-hash-1": hash
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: [{ type: "text", text: prompt }] }],
      canUseTools: true,
      reasoningEffort: "none",
      canUseApproxLocation: null,
      canDelegateImageGeneration: null,
      replySuggestionsVersion: 1,
      canShowGreeting: false
    })
  });
  return { status: r.status, text: await r.text() };
}
function parseSSE(text) {
  let message = "";
  let title = null;
  let model = null;
  for (const line of text.split("\n")) {
    if (!line.startsWith("data:")) continue;
    const d = line.slice(5).trim();
    const t = d.match(/^\[CHAT_TITLE:(.*)\]$/);
    if (t) {
      title = t[1];
      continue;
    }
    if (!d.startsWith("{")) continue;
    try {
      const j = JSON.parse(d);
      if (j.action === "success" && typeof j.message === "string") message += j.message;
      if (j.model) model = j.model;
    } catch {
    }
  }
  return { message: message.trim(), title, model };
}
async function askDuck(prompt, model) {
  const browser = await getBrowser();
  let last = "";
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const ctx = await browser.createBrowserContext();
    try {
      const page = await ctx.newPage();
      await page.setUserAgent(UA);
      await page.setRequestInterception(true);
      page.on("request", (r) => ["image", "font", "stylesheet", "media"].includes(r.resourceType()) ? r.abort() : r.continue());
      await page.goto(BASE_URL, { waitUntil: "domcontentloaded", timeout: 2e4 });
      const out = await page.evaluate(askInPage, { prompt, model });
      if (out.status === 200) {
        const parsed = parseSSE(out.text);
        if (parsed.message) return { ...parsed, attempt };
        last = "Jawaban kosong";
      } else {
        let type = "";
        try {
          type = JSON.parse(out.text).type || "";
        } catch {
          type = String(out.text).slice(0, 80);
        }
        last = `HTTP ${out.status}${type ? " " + type : ""}`;
      }
    } catch (e) {
      last = e?.message || String(e);
    } finally {
      await ctx.close().catch(() => {
      });
    }
  }
  throw new Error(last || "Gagal");
}
async function duckai(req, res) {
  const q = String(req.query.q || req.query.text || req.body?.q || req.body?.text || "").trim();
  if (!q) return fail(res, 400, "Parameter 'q' diperlukan.");
  if (q.length > 4e3) return fail(res, 400, "Pertanyaan terlalu panjang (maks 4000 karakter).");
  const model = String(req.query.model || req.body?.model || DEFAULT_MODEL).trim();
  if (!MODELS.includes(model)) return fail(res, 400, `Model tidak tersedia. Pilihan: ${MODELS.join(", ")}`);
  const t0 = Date.now();
  try {
    const r = await askDuck(q, model);
    return res.json({
      status: true,
      message: "Berhasil mendapatkan jawaban dari Duck AI",
      result: { prompt: q, response: r.message, title: r.title, model: r.model || model, attempt: r.attempt, duration_ms: Date.now() - t0, timestamp: (/* @__PURE__ */ new Date()).toISOString() }
    });
  } catch (e) {
    const msg = e?.message || String(e);
    return fail(res, /418/.test(msg) ? 503 : 502, "Gagal mengambil jawaban Duck AI: " + msg + (/418/.test(msg) ? " (terdeteksi bot / rate limit, coba lagi sebentar)" : ""));
  }
}

// router/download/facebook.ts
import * as cheerio from "cheerio";
var UA2 = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
var FB_RE = /^https?:\/\/([a-z0-9-]+\.)*(facebook\.com|fb\.watch|fb\.com|fb\.me)\//i;
var CHARS = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ+/";
function baseConvert(d, e, f) {
  const h = CHARS.slice(0, e), i = CHARS.slice(0, f);
  let j = d.split("").reverse().reduce((a, b, c) => h.indexOf(b) !== -1 ? a + h.indexOf(b) * Math.pow(e, c) : a, 0);
  let k = "";
  while (j > 0) {
    k = i[j % f] + k;
    j = (j - j % f) / f;
  }
  return k || "0";
}
function decodeSnapsave(js) {
  const m = js.match(/\}\("([^"]+)",\s*(\d+),\s*"([^"]+)",\s*(\d+),\s*(\d+),\s*(\d+)\)\)\s*;?\s*$/);
  if (!m) throw new Error("Format respon snapsave tidak dikenali");
  const [, h, , n, tS, eS] = m;
  const t = Number(tS), e = Number(eS);
  let r = "";
  for (let i = 0; i < h.length; i++) {
    let s = "";
    while (i < h.length && h[i] !== n[e]) {
      s += h[i];
      i++;
    }
    for (let j = 0; j < n.length; j++) s = s.split(n[j]).join(String(j));
    r += String.fromCharCode(Number(baseConvert(s, e, 10)) - t);
  }
  try {
    return decodeURIComponent(escape(r));
  } catch {
    return r;
  }
}
async function viaSnapsave(url) {
  const r = await fetch("https://snapsave.app/action.php?lang=en", {
    method: "POST",
    headers: { "User-Agent": UA2, "Content-Type": "application/x-www-form-urlencoded", Origin: "https://snapsave.app", Referer: "https://snapsave.app/" },
    body: new URLSearchParams({ url }).toString(),
    signal: AbortSignal.timeout(25e3)
  });
  if (!r.ok) throw new Error(`snapsave HTTP ${r.status}`);
  const decoded = decodeSnapsave(await r.text());
  const hm = decoded.match(/innerHTML\s*=\s*"([\s\S]*?)";\s*(?:document|\}|$)/);
  if (!hm) {
    const em = decoded.match(/(?:alert|showAlert)\(\s*["']([^"']+)/);
    throw new Error(em ? em[1] : "Video tidak ditemukan, privat, atau URL tidak valid");
  }
  const html = hm[1].replace(/\\"/g, '"').replace(/\\\//g, "/");
  const $ = cheerio.load(html);
  const medias = [];
  $("table tbody tr").each((_, tr) => {
    const quality = $(tr).find(".video-quality").text().trim() || $(tr).find("td").first().text().trim();
    const a = $(tr).find("a[href]").attr("href");
    const btn = $(tr).find("button[onclick]").attr("onclick") || "";
    const renderUrl = btn.match(/['"](https?:[^'"]+)['"]/)?.[1] || "";
    const link = a || renderUrl;
    if (link && !medias.some((m) => m.url === link)) medias.push({ quality, url: link, render: !a });
  });
  $('a[href*="rapidcdn"], a.button[href^="http"]').each((_, a) => {
    const href = $(a).attr("href") || "";
    if (href && !href.includes("/thumb") && !medias.some((m) => m.url === href)) medias.push({ quality: $(a).text().trim() || "Download", url: href, render: false });
  });
  if (!medias.length) throw new Error("Link download tidak ditemukan");
  const pick = (re) => medias.find((m) => re.test(m.quality) && !m.render)?.url || "";
  return {
    title: $(".content strong").first().text().trim() || "Facebook Video",
    description: $(".video-des").first().text().trim().replace(/^\.\.\.$/, "") || "",
    thumbnail: $("img").first().attr("src") || "",
    hd: pick(/hd|720|1080/i),
    sd: pick(/sd|360|480/i) || medias.find((m) => !m.render)?.url || "",
    medias,
    source: "snapsave"
  };
}
async function viaFdown(url) {
  const headers2 = { "User-Agent": "Mozilla/5.0 (Android 10; Mobile; rv:131.0) Gecko/131.0 Firefox/131.0", "Accept-Language": "id-ID" };
  const home = await fetch("https://fdown.net", { headers: headers2, signal: AbortSignal.timeout(15e3) });
  if (!home.ok) throw new Error(`fdown HTTP ${home.status}`);
  const $h = cheerio.load(await home.text());
  const body = new URLSearchParams({
    URLz: url,
    token_v: String($h('input[name="token_v"]').val() || ""),
    token_c: String($h('input[name="token_c"]').val() || ""),
    token_h: String($h('input[name="token_h"]').val() || "")
  });
  const r = await fetch("https://fdown.net/download.php", {
    method: "POST",
    headers: { ...headers2, "Content-Type": "application/x-www-form-urlencoded", Referer: "https://fdown.net/" },
    body: body.toString(),
    signal: AbortSignal.timeout(2e4)
  });
  if (!r.ok) throw new Error(`fdown HTTP ${r.status}`);
  const $ = cheerio.load(await r.text());
  if ($(".alert-danger").length) throw new Error("Video privat atau URL tidak valid");
  const sd = $("#sdlink").attr("href") || "", hd = $("#hdlink").attr("href") || "";
  if (!sd && !hd) throw new Error("Link download tidak ditemukan");
  return {
    title: $(".lib-row.lib-header").text().trim() || "Facebook Video",
    description: $(".lib-row.lib-desc").text().trim() || "",
    thumbnail: $(".lib-img-show").attr("src") || "",
    hd,
    sd,
    medias: [hd && { quality: "HD", url: hd, render: false }, sd && { quality: "SD", url: sd, render: false }].filter(Boolean),
    source: "fdown"
  };
}
async function facebookHandler(req, res) {
  const url = String(req.query.url || req.body?.url || "").trim();
  if (!url) return res.status(400).json({ status: false, message: "Parameter 'url' diperlukan." });
  if (!FB_RE.test(url)) return res.status(400).json({ status: false, message: "URL harus link Facebook (facebook.com / fb.watch)" });
  const errors = [];
  for (const fn of [viaSnapsave, viaFdown]) {
    try {
      return res.json({ status: true, result: await fn(url) });
    } catch (e) {
      errors.push(e?.message || String(e));
    }
  }
  return res.status(502).json({ status: false, message: "Gagal mengambil video Facebook: " + errors.join(" | ") });
}

// router/download/tiktok.ts
var BASE = "https://snaptik.fi";
var UA3 = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
async function download(url) {
  const res = await fetch(`${BASE}/api/tiktok`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": UA3,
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
var UA4 = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36";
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
function fileNameFrom(headers2, artist, title) {
  const cd = headers2.get("content-disposition") || "";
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
    headers: { "User-Agent": UA4 },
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
      "User-Agent": UA4,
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
var fail2 = (res, code, message) => res.status(code).json({ status: false, message });
async function aio(req, res) {
  const link = String(req.query.url || req.body?.url || "").trim();
  if (!link) return fail2(res, 400, "Parameter 'url' diperlukan.");
  if (!/^https?:\/\//i.test(link)) return fail2(res, 400, "URL tidak valid (harus diawali http:// atau https://)");
  try {
    let cookie = await session();
    let r = await convert2(link, cookie);
    if (r.status === 403) {
      const text = await r.text();
      if (text.trim() !== "user_retry_required") return fail2(res, 403, "Access forbidden");
      cookie = await session();
      r = await convert2(link, cookie);
      if (r.status === 403) return fail2(res, 403, "Access forbidden");
    }
    if (r.status === 429) return fail2(res, 429, "Kebanyakan request, coba lagi nanti");
    const json = await r.json().catch(() => null);
    if (!json) return fail2(res, 502, `Respon downr tidak valid (HTTP ${r.status})`);
    if (json.error) return fail2(res, 400, typeof json.error === "string" && json.error.trim() ? json.error : "URL tidak valid atau tidak didukung");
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
    return fail2(res, 500, e?.message || "Gagal mengambil media");
  }
}

// router/download/getdl.ts
var fail3 = (res, code, message) => res.status(code).json({ status: false, message });
var BASE_URL2 = "https://getdl.space";
var API_ENDPOINT = `${BASE_URL2}/api/download`;
var HEADERS = {
  "User-Agent": "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36",
  Referer: `${BASE_URL2}/id`,
  Origin: BASE_URL2,
  "Content-Type": "application/json",
  Accept: "application/json, text/plain, */*",
  Cookie: "NEXT_LOCALE=id"
};
async function getdl(url) {
  const r = await fetch(API_ENDPOINT, {
    method: "POST",
    headers: HEADERS,
    body: JSON.stringify({ url }),
    signal: AbortSignal.timeout(2e4)
  });
  const data = await r.json().catch(() => null);
  if (!r.ok || !data || data.success === false) {
    const msg = data?.message || data?.error?.message || data?.error;
    throw new Error(`getdl gagal (HTTP ${r.status})${msg ? `: ${typeof msg === "string" ? msg : JSON.stringify(msg)}` : ""}`);
  }
  return { status_code: r.status, metadata: data };
}
function runAio(req) {
  return new Promise((resolve) => {
    let code = 200;
    const res = {
      status(c) {
        code = c;
        return res;
      },
      set() {
        return res;
      },
      json(body) {
        resolve({ code, body });
        return res;
      },
      send(body) {
        resolve({ code, body });
        return res;
      }
    };
    Promise.resolve(aio(req, res)).catch((e) => resolve({ code: 500, body: { status: false, message: e?.message || String(e) } }));
  });
}
async function getdlAllMedia(req, res) {
  const url = String(req.query.url || req.body?.url || "").trim();
  if (!url) return fail3(res, 400, "Parameter 'url' diperlukan.");
  if (!/^https?:\/\//i.test(url)) return fail3(res, 400, "URL tidak valid, harus diawali http:// atau https://");
  const base = req.baseUrl || "https://ayakasync-am.my.id/api/v1";
  let getdlError = "";
  try {
    const result = await getdl(url);
    return res.json({
      status: true,
      message: "Berhasil mengambil media",
      result: { source: "getdl", url, ...result }
    });
  } catch (e) {
    getdlError = e?.message || String(e);
  }
  const fb = await runAio({ ...req, query: { ...req.query, url }, body: { ...req.body || {}, url } });
  if (fb.code === 200 && fb.body?.status !== false) {
    return res.json({
      status: true,
      message: "Berhasil mengambil media (via AIO Downloader Ayaka)",
      result: {
        source: "ayaka-aio",
        url,
        endpoint: `${base}/download/aio?url=${encodeURIComponent(url)}${req.apiKey ? `&apikey=${encodeURIComponent(req.apiKey)}` : ""}`,
        metadata: fb.body?.result ?? fb.body
      }
    });
  }
  return fail3(res, 502, `Gagal mengambil media: ${getdlError} | aio: ${fb.body?.message || `HTTP ${fb.code}`}`);
}

// router/tools/mediafire.ts
var UA5 = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
var MF_RE = /^https?:\/\/(www\.)?mediafire\.com\/(file|file_premium|view|download)\//i;
var fail4 = (res, code, message) => res.status(code).json({ status: false, message });
function decodeEntities(s) {
  return s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#039;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}
function safeDecode(s) {
  try {
    return decodeURIComponent(s.replace(/\+/g, " "));
  } catch {
    return s.replace(/\+/g, " ");
  }
}
async function mediafire(req, res) {
  const url = String(req.query.url || req.body?.url || "").trim();
  if (!url) return fail4(res, 400, "Parameter 'url' diperlukan.");
  if (!MF_RE.test(url)) return fail4(res, 400, "URL harus link file MediaFire (https://www.mediafire.com/file/...)");
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA5, Accept: "text/html,application/xhtml+xml" }, redirect: "follow", signal: AbortSignal.timeout(2e4) });
    if (r.status === 404) return fail4(res, 404, "File MediaFire tidak ditemukan atau sudah dihapus");
    if (!r.ok) return fail4(res, 502, `MediaFire HTTP ${r.status}`);
    const html = await r.text();
    let download2 = html.match(/href="(https?:\/\/download\d+\.mediafire\.com\/[^"]+)"/)?.[1] || "";
    if (!download2) {
      const scr = html.match(/data-scrambled-url="([^"]+)"/)?.[1];
      if (scr) {
        try {
          download2 = Buffer.from(scr, "base64").toString("utf8");
        } catch {
        }
      }
    }
    if (!download2 || !/^https?:\/\/download\d+\.mediafire\.com\//i.test(download2)) {
      if (/File Removed|file you requested has been removed|Invalid or Deleted File/i.test(html)) return fail4(res, 404, "File MediaFire sudah dihapus");
      if (/dangerous|blocked for violation/i.test(html)) return fail4(res, 403, "File diblokir oleh MediaFire");
      return fail4(res, 404, "Link download tidak ditemukan (file privat, folder, atau butuh password)");
    }
    download2 = decodeEntities(download2);
    const filename = decodeEntities(
      html.match(/class="dl-btn-label"[^>]*title="([^"]+)"/)?.[1] || html.match(/<div class="filename">([^<]+)/)?.[1]?.trim() || safeDecode(download2.split("/").pop() || "file")
    );
    const ext = filename.includes(".") ? filename.split(".").pop().toLowerCase() : "";
    const filesize = html.match(/Download \(([0-9.,]+\s*[KMGT]?B)\)/i)?.[1] || html.match(/File size:\s*<span>([^<]+)/i)?.[1] || null;
    const uploaded = html.match(/Uploaded:\s*<span>([^<]+)/i)?.[1]?.trim() || null;
    const filetype = decodeEntities(html.match(/<div class="filetype"><span>([^<]+)/i)?.[1]?.trim() || "") || null;
    return res.json({
      status: true,
      result: {
        filename,
        extension: ext || null,
        filetype,
        filesize,
        uploaded,
        source: url,
        download_url: download2
      }
    });
  } catch (e) {
    return fail4(res, 500, e?.name === "TimeoutError" ? "Timeout saat mengambil halaman MediaFire" : e?.message || "Gagal mengambil file MediaFire");
  }
}

// router/download/capcut.ts
var BASE3 = "https://3bic.com";
var UA6 = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36";
var CAPCUT_RE = /^https?:\/\/([a-z0-9-]+\.)*capcut\.(com|net)\//i;
var fail5 = (res, code, message) => res.status(code).json({ status: false, message });
function decodeCdn(path) {
  const m = path.match(/\/api\/cdn\/([A-Za-z0-9_\-+/=]+)/);
  if (!m) return null;
  try {
    const url = Buffer.from(m[1].replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
    return /^https?:\/\//.test(url) ? url : null;
  } catch {
    return null;
  }
}
async function via3bic(url) {
  const r = await fetch(`${BASE3}/api/download`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: BASE3,
      Referer: `${BASE3}/`,
      "User-Agent": UA6,
      "Sec-Fetch-Dest": "empty",
      "Sec-Fetch-Mode": "cors",
      "Sec-Fetch-Site": "same-origin"
    },
    body: JSON.stringify({ url }),
    signal: AbortSignal.timeout(15e3)
  });
  const data = await r.json().catch(() => null);
  if (!data) throw new Error(`3bic HTTP ${r.status}`);
  if (data.code !== 200) throw new Error(data.message || "Gagal memproses URL CapCut");
  let downloadUrl = String(data.originalVideoUrl || "");
  if (!downloadUrl) throw new Error("Video template tidak ditemukan");
  const direct = downloadUrl.startsWith("/") ? decodeCdn(downloadUrl) : downloadUrl;
  if (downloadUrl.startsWith("/")) downloadUrl = `${BASE3}${downloadUrl}`;
  return {
    title: String(data.title || "").trim(),
    author: data.authorName || "",
    cover_url: data.coverUrl || "",
    download_url: downloadUrl,
    direct_url: direct || null,
    provider: "3bic"
  };
}
async function viaCapcut(url) {
  const r = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36", Accept: "text/html", "Accept-Language": "en-US,en;q=0.9" },
    redirect: "follow",
    signal: AbortSignal.timeout(2e4)
  });
  if (!r.ok) throw new Error(`CapCut HTTP ${r.status}`);
  const html = await r.text();
  const m = html.match(/id="__MODERN_ROUTER_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) throw new Error("Data template tidak ditemukan di halaman CapCut");
  const t = JSON.parse(m[1])?.loaderData?.$?.templateDetail;
  if (!t?.videoUrl || !t.templateId || !t.title && !t.author?.name) throw new Error("Template CapCut tidak ditemukan / privat");
  return {
    title: String(t.title || "").trim(),
    description: t.desc || "",
    author: t.author?.name || "",
    author_avatar: t.author?.avatarUrl || "",
    cover_url: t.coverUrl || "",
    template_id: String(t.templateId || ""),
    duration_ms: t.templateDuration ?? null,
    width: t.videoWidth ?? null,
    height: t.videoHeight ?? null,
    usage: t.usageAmount ?? null,
    likes: t.likeAmount ?? null,
    plays: t.playAmount ?? null,
    download_url: t.videoUrl,
    direct_url: t.videoUrl,
    provider: "capcut"
  };
}
async function capcut(req, res) {
  const url = String(req.query.url || req.body?.url || "").trim();
  if (!url) return fail5(res, 400, "Parameter 'url' diperlukan.");
  if (!CAPCUT_RE.test(url)) return fail5(res, 400, "URL CapCut tidak valid (contoh: https://www.capcut.com/template-detail/...)");
  const errors = [];
  for (const fn of [via3bic, viaCapcut]) {
    try {
      const result = await fn(url);
      return res.json({ status: true, message: "Berhasil mengambil data video CapCut", result: { ...result, source: url } });
    } catch (e) {
      errors.push(e?.name === "TimeoutError" ? "timeout" : e?.message || String(e));
    }
  }
  return fail5(res, 502, "Gagal mengambil video CapCut: " + errors.join(" | "));
}

// router/download/instagram_v2.ts
var BASE4 = "https://igexport.com";
var UA7 = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36";
var IG_RE = /^https?:\/\/(www\.|m\.)?instagram\.com\/(?:[\w.]+\/)?(p|reel|reels|tv|stories)\/[\w.-]+/i;
var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
var fail6 = (res, code, message) => res.status(code).json({ status: false, message });
var detect = (url) => /\/(reels?|tv|stories)\//i.test(url) ? "ig-reels" : "ig-photo";
async function getCookie() {
  try {
    const r = await fetch(`${BASE4}/id/video-download/`, { headers: { "User-Agent": UA7 }, signal: AbortSignal.timeout(1e4) });
    const set = r.headers.getSetCookie?.() || [r.headers.get("set-cookie")].filter(Boolean);
    return set.map((c) => c.split(";")[0]).join("; ");
  } catch {
    return "";
  }
}
async function callApi(endpoint, url, cookie, retries = 2) {
  let last;
  for (let attempt = 1; attempt <= retries; attempt++) {
    if (attempt > 1) await sleep(2e3);
    try {
      const r = await fetch(`${BASE4}/api/${endpoint}/?url=${encodeURIComponent(url)}`, {
        headers: {
          "User-Agent": UA7,
          Referer: `${BASE4}/id/video-download/`,
          Accept: "application/json, text/plain, */*",
          "Sec-Fetch-Dest": "empty",
          "Sec-Fetch-Mode": "cors",
          "Sec-Fetch-Site": "same-origin",
          ...cookie ? { Cookie: cookie } : {}
        },
        signal: AbortSignal.timeout(25e3)
      });
      if ([502, 503, 504].includes(r.status)) {
        last = new Error(`igexport HTTP ${r.status}`);
        continue;
      }
      const data = await r.json().catch(() => null);
      if (!data) throw new Error(`igexport HTTP ${r.status}`);
      if (!data.ok) throw new Error(data.error === "not_found" ? "Postingan tidak ditemukan / akun privat" : data.error || "Gagal memproses URL");
      return { data, attempt };
    } catch (e) {
      last = e?.name === "TimeoutError" ? new Error("timeout") : e;
      if (!/timeout|HTTP 5/.test(String(last?.message))) break;
    }
  }
  throw last || new Error("Gagal menghubungi igexport");
}
function normalize(media) {
  const list = Array.isArray(media?.items) ? media.items : media?.videoUrl ? [{ type: "video", url: media.videoUrl, thumbnailUrl: media.thumbnailUrl, filename: media.filename }] : [];
  return list.filter((i) => i?.url).map((i) => ({
    type: i.type === "image" ? "image" : i.type || "video",
    url: i.url,
    thumbnail: i.thumbnailUrl || null,
    filename: i.filename || null
  }));
}
async function instagramV2(req, res) {
  const url = String(req.query.url || req.body?.url || "").trim();
  if (!url) return fail6(res, 400, "Parameter 'url' diperlukan.");
  if (!IG_RE.test(url)) return fail6(res, 400, "URL Instagram tidak valid (contoh: https://www.instagram.com/reel/xxxx/ atau /p/xxxx/)");
  const first = detect(url);
  const cookie = await getCookie();
  const errors = [];
  for (const endpoint of [first, first === "ig-reels" ? "ig-photo" : "ig-reels"]) {
    try {
      const { data, attempt } = await callApi(endpoint, url, cookie);
      const medias = normalize(data.media);
      if (!medias.length) throw new Error("Media tidak ditemukan");
      const shortcode = data.media?.shortcode || (url.match(/\/(?:p|reels?|tv)\/([\w-]+)/i)?.[1] ?? null);
      return res.json({
        status: true,
        message: `Berhasil mengambil ${medias.length} media Instagram`,
        result: {
          shortcode,
          detected_type: first === "ig-reels" ? "video/reel" : "photo/post",
          total: medias.length,
          medias,
          source: url,
          attempt,
          timestamp: (/* @__PURE__ */ new Date()).toISOString()
        }
      });
    } catch (e) {
      errors.push(`${endpoint}: ${e?.message || String(e)}`);
    }
  }
  const notFound = errors.every((e) => /tidak ditemukan/.test(e));
  return fail6(res, notFound ? 404 : 502, "Gagal mengambil media Instagram: " + errors.join(" | "));
}

// router/download/bilibili.ts
var API = "https://xapi.peanutdl.com/beibei";
var UA8 = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36";
var MEDIA_HEADERS = { Referer: "https://www.bilibili.com/", "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36" };
var BILI_RE = /^https?:\/\/((www|m)\.)?(bilibili\.(com|tv)|b23\.tv)\//i;
var MEDIA_RE = /^https:\/\/[a-z0-9.-]+\.(bilivideo\.(com|cn)|akamaized\.net|hdslb\.com)\//i;
var fail7 = (res, code, message) => res.status(code).json({ status: false, message });
async function fetchBeibei(url) {
  const r = await fetch(API, {
    method: "POST",
    headers: {
      Accept: "application/json, text/plain, */*",
      "Content-Type": "application/json",
      Origin: "https://peanutdl.com",
      Referer: "https://peanutdl.com/",
      "User-Agent": UA8,
      "Sec-Ch-Ua": '"Chromium";v="139", "Not;A=Brand";v="99"',
      "Sec-Ch-Ua-Mobile": "?1",
      "Sec-Ch-Ua-Platform": '"Android"'
    },
    body: JSON.stringify({ api: "BEIBEI", captcha: "", captcha_code: "", captcha_id: "", captcha_type: "disabled", id: "", turnstile_token: "", url }),
    signal: AbortSignal.timeout(3e4)
  });
  const data = await r.json().catch(() => null);
  if (!data) throw new Error(`peanutdl HTTP ${r.status}`);
  if (data.status !== 0 || !data.info) throw new Error(/empty/i.test(data.message || "") ? "Video tidak ditemukan" : data.message || "Gagal memproses URL Bilibili");
  return data;
}
var toNum = (v) => v == null || v === "" ? null : Number(v);
function streamUrl(req, source, type, id) {
  const p = new URLSearchParams({ url: source, type });
  if (id) p.set("id", id);
  if (req.apiKey) p.set("apikey", req.apiKey);
  return `${req.baseUrl || "https://ayakasync-am.my.id/api/v1"}/download/bilibili/stream?${p.toString()}`;
}
function pickDirect(data, type, id) {
  if (type === "mp4") return data.mp4?.player_url || null;
  const list = (type === "audio" ? data.video_audio?.Array_Audio : data.video_audio?.Array_Video) || [];
  const item = id ? list.find((x) => String(x.id) === id) : list[0];
  return item?.info_base_url || null;
}
async function bilibili(req, res) {
  const url = String(req.query.url || req.body?.url || "").trim();
  if (!url) return fail7(res, 400, "Parameter 'url' diperlukan.");
  if (!BILI_RE.test(url)) return fail7(res, 400, "URL Bilibili tidak valid (contoh: https://www.bilibili.com/video/BV1EG4y1p7BD)");
  try {
    const d = await fetchBeibei(url);
    const i = d.info;
    const mp4 = d.mp4?.player_url ? {
      quality: d.mp4.info_description || "HD",
      size: toNum(d.mp4.info_size),
      duration_ms: toNum(d.mp4.info_length),
      stream_url: streamUrl(req, url, "mp4"),
      direct_url: d.mp4.player_url
    } : null;
    const videos = (d.video_audio?.Array_Video || []).map((v) => ({
      id: String(v.id),
      title: v.title || "",
      codecs: v.codecs || "",
      bandwidth: toNum(v.bandwidth),
      stream_url: streamUrl(req, url, "video", String(v.id)),
      direct_url: v.info_base_url
    }));
    const audios = (d.video_audio?.Array_Audio || []).map((a) => ({
      id: String(a.id),
      title: a.title || "",
      codecs: a.codecs || "",
      bandwidth: toNum(a.bandwidth),
      stream_url: streamUrl(req, url, "audio", String(a.id)),
      direct_url: a.info_base_url
    }));
    if (!mp4 && !videos.length) throw new Error("Link video tidak ditemukan");
    return res.json({
      status: true,
      message: "Berhasil mengambil video Bilibili",
      result: {
        bvid: i.Bvid || "",
        aid: i.Aid || "",
        cid: i.Cid || "",
        title: i.Title || i.Titlep || "",
        description: i.Desc2 || "",
        author: i.Name || "",
        thumbnail: String(i.Pic || "").replace(/^http:/, "https:"),
        published: i.Time || "",
        download: mp4,
        videos,
        audios,
        note: 'direct_url wajib header Referer bilibili (403 jika dibuka langsung). Pakai stream_url untuk putar / download langsung. Track "videos" tanpa suara, gabungkan dengan "audios".',
        source: url
      }
    });
  } catch (e) {
    const msg = e?.name === "TimeoutError" ? "timeout" : e?.message || String(e);
    return fail7(res, /tidak ditemukan/.test(msg) ? 404 : 502, "Gagal mengambil video Bilibili: " + msg);
  }
}
async function bilibiliStream(req, res) {
  const src = String(req.query.src || "").trim();
  const url = String(req.query.url || "").trim();
  const type = ["mp4", "video", "audio"].includes(String(req.query.type)) ? String(req.query.type) : "mp4";
  const id = req.query.id ? String(req.query.id) : void 0;
  try {
    let direct = src;
    let name = "bilibili";
    if (!direct) {
      if (!url || !BILI_RE.test(url)) return fail7(res, 400, "Parameter 'url' (link Bilibili) atau 'src' (direct link bilivideo) diperlukan.");
      const d = await fetchBeibei(url);
      direct = pickDirect(d, type, id);
      name = d.info?.Bvid || name;
      if (!direct) return fail7(res, 404, `Media type '${type}'${id ? ` id ${id}` : ""} tidak ditemukan`);
    }
    if (!MEDIA_RE.test(direct)) return fail7(res, 400, "src harus direct link dari bilivideo.com");
    if (!res.stream) return fail7(res, 500, "Streaming tidak didukung server");
    const range = String(req.headers?.range || "");
    const media = await fetch(direct, { headers: { ...MEDIA_HEADERS, ...range ? { Range: range } : {} } });
    if (!media.ok) return fail7(res, 502, `Media HTTP ${media.status} (link mungkin sudah kedaluwarsa, ambil ulang dari endpoint download)`);
    const ext = type === "audio" ? "m4a" : "mp4";
    const h = {
      "Content-Type": type === "audio" ? "audio/mp4" : "video/mp4",
      "Content-Disposition": `inline; filename="${name}${type === "mp4" ? "" : "-" + type + (id ? "-" + id : "")}.${ext}"`,
      "Accept-Ranges": "bytes"
    };
    for (const k of ["content-length", "content-range"]) {
      const v = media.headers.get(k);
      if (v) h[k] = v;
    }
    return await res.stream(media.body, media.status, h);
  } catch (e) {
    return fail7(res, 500, e?.message || "Gagal streaming video Bilibili");
  }
}

// router/download/twitter.ts
import * as cheerio2 from "cheerio";
var BASE5 = "https://twmate.com";
var UA9 = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36";
var TW_RE = /^https?:\/\/(www\.|mobile\.)?(twitter\.com|x\.com)\/[^/]+\/status(es)?\/\d+/i;
var fail8 = (res, code, message) => res.status(code).json({ status: false, message });
async function viaTwmate(url) {
  const r = await fetch(`${BASE5}/id2/?`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
      Accept: "*/*",
      "User-Agent": UA9,
      Referer: `${BASE5}/`,
      Origin: BASE5,
      "X-Requested-With": "XMLHttpRequest"
    },
    body: new URLSearchParams({ page: url, ftype: "all", ajax: "1" }).toString(),
    signal: AbortSignal.timeout(3e4)
  });
  if (!r.ok) throw new Error(`twmate HTTP ${r.status}`);
  const $ = cheerio2.load(await r.text());
  const alert = $(".alert.error").text().replace(/\s+/g, " ").trim();
  if (alert) throw new Error("Video tidak ditemukan (tweet mungkin privat / dihapus / tidak berisi video)");
  const medias = [];
  $(".files-table tbody tr").each((_, el) => {
    const td = $(el).find("td");
    const link = td.eq(2).find("a").attr("href");
    if (!link) return;
    const quality = td.eq(0).text().trim();
    const [w, h] = quality.split("x").map((n) => parseInt(n, 10));
    medias.push({
      quality,
      width: Number.isFinite(w) ? w : null,
      height: Number.isFinite(h) ? h : null,
      type: td.eq(1).text().trim() || "mp4",
      url: link.startsWith("/") ? BASE5 + link : link
    });
  });
  if (!medias.length) throw new Error("Gagal menemukan link video di halaman twmate");
  medias.sort((a, b) => (b.width || 0) * (b.height || 0) - (a.width || 0) * (a.height || 0));
  const rawTitle = $(".info-container h4").first().text().replace(/\s+/g, " ").trim();
  const info = $(".info-container p span").map((_, s) => $(s).text().trim()).get();
  const duration = info.find((s) => /durasi/i.test(s))?.split(":").slice(1).join(":").trim() || null;
  const likes = info.find((s) => /suka/i.test(s))?.split(":")[1]?.trim() || null;
  const thumb = ($(".thumb-container img").attr("src") || "").replace(/name=small/, "name=orig");
  const cut = rawTitle.indexOf(" - ");
  const author = cut > 0 ? rawTitle.slice(0, cut).trim() : null;
  const title = cut > 0 ? rawTitle.slice(cut + 3).trim() : rawTitle;
  return {
    title,
    author,
    thumbnail: thumb || null,
    duration,
    likes,
    hd: medias[0].url,
    total: medias.length,
    medias
  };
}
async function twitter(req, res) {
  const url = String(req.query.url || req.body?.url || "").trim();
  if (!url) return fail8(res, 400, "Parameter 'url' diperlukan.");
  if (!TW_RE.test(url)) return fail8(res, 400, "URL Twitter / X tidak valid (contoh: https://x.com/NASA/status/2105842656429432894)");
  try {
    const result = await viaTwmate(url.replace(/[?#].*$/, ""));
    return res.json({ status: true, message: "Berhasil mengambil video Twitter / X", result: { ...result, source: url } });
  } catch (e) {
    const msg = e?.name === "TimeoutError" ? "timeout" : e?.message || String(e);
    return fail8(res, /tidak ditemukan/.test(msg) ? 404 : 502, "Gagal mengambil video Twitter / X: " + msg);
  }
}

// router/download/anichin.ts
import * as cheerio3 from "cheerio";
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
var sleep2 = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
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
      if (attempt < retries) await sleep2(800 * (attempt + 1));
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
  const $ = cheerio3.load(html);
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
    const $ = cheerio3.load(decoded);
    return absoluteUrl($("iframe[src], video[src], source[src]").first().attr("src") || "", baseUrl);
  } catch {
    return null;
  }
}
function parseDetail(html, url) {
  const $ = cheerio3.load(html);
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
var fail9 = (res, code, message) => res.status(code).json({ status: false, message });
var isAnichin = (u) => /^https?:\/\/([a-z0-9-]+\.)*anichin\.[a-z]+\//i.test(u);
async function anichinSearch(req, res) {
  const query = String(req.query.q || req.query.query || req.body?.q || "").trim();
  if (!query) return fail9(res, 400, "Parameter 'q' diperlukan.");
  try {
    const { baseUrl, searchUrl, html, failures } = await searchWithFallback(query);
    const results = searchResults(html, query, baseUrl);
    return res.json({
      status: true,
      result: { query, source: searchUrl, fallbackFailures: failures, count: results.length, results, scrapedAt: (/* @__PURE__ */ new Date()).toISOString() }
    });
  } catch (e) {
    return fail9(res, 500, e?.message || "Gagal mencari di Anichin");
  }
}
async function anichinDownload(req, res) {
  const url = String(req.query.url || req.body?.url || "").trim();
  if (!url) return fail9(res, 400, "Parameter 'url' diperlukan (URL episode hasil search).");
  if (!isAnichin(url)) return fail9(res, 400, "URL harus link Anichin (contoh: https://anichin.moe/...)");
  try {
    const html = await getHtml(url);
    const detail = parseDetail(html, url);
    return res.json({ status: true, result: { ...detail, scrapedAt: (/* @__PURE__ */ new Date()).toISOString() } });
  } catch (e) {
    return fail9(res, 500, e?.message || "Gagal mengambil detail Anichin");
  }
}

// router/download/melolo.ts
var BASE_URL3 = "https://melolo.com";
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
      url: `${BASE_URL3}/dramas/${match[5]}`,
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
      url: `${BASE_URL3}/novels/${match[4]}`,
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
    url: `${BASE_URL3}/id/${type === "drama" ? "dramas" : "novels"}/${slug}`,
    cover: item.cover_url,
    episode_num: item.episode_num,
    short_desc: item.short_desc
  };
}
function extractDirectUrls(text) {
  const urls = [...text.matchAll(/https?:\/\/[^"\\\s]+?\.mp4(?:\?[^"\\\s<]*)?/g)].map((m) => m[0].replace(/\\u0026/g, "&"));
  return [...new Set(urls)];
}
var fail10 = (res, code, message) => res.status(code).json({ status: false, message });
var MEDIA_HEADERS2 = { Referer: `${BASE_URL3}/`, Origin: BASE_URL3, "User-Agent": USER_AGENT3 };
var isMelolo = (u) => /^https:\/\/([a-z0-9-]+\.)*melolo\.com\//i.test(u);
function proxyUrl(req, source, direct, episode) {
  const p = isMelolo(source) && !/\.mp4(?:\?|$)/i.test(source) ? new URLSearchParams({ url: source, episode: String(episode) }) : new URLSearchParams({ src: direct, episode: String(episode) });
  if (req.apiKey) p.set("apikey", req.apiKey);
  return `${req.baseUrl || "https://ayakasync-am.my.id/api/v1"}/download/melolo/stream?${p.toString()}`;
}
async function meloloHome(req, res) {
  try {
    const page = await fetchPage(BASE_URL3);
    const items = uniqueItems([...extractDramaItems(page.decoded), ...extractNovelItems(page.decoded)]);
    return res.json({ status: true, result: { total: items.length, items, scrapedAt: (/* @__PURE__ */ new Date()).toISOString() } });
  } catch (e) {
    return fail10(res, 500, e?.message || "Gagal mengambil beranda Melolo");
  }
}
async function meloloSearch(req, res) {
  const keyword = String(req.query.q || req.query.query || req.body?.q || "").trim();
  if (!keyword) return fail10(res, 400, "Parameter 'q' diperlukan.");
  try {
    const pageSize = 20;
    const maxPages = 5;
    const items = [];
    let totalPages = 1;
    for (let page = 1; page <= Math.min(totalPages, maxPages); page++) {
      const apiUrl = `${BASE_URL3}/api/novels/searchNovelsByQuery?language=id&query=${encodeURIComponent(keyword)}&type=all&page=${page}&page_size=${pageSize}`;
      const response = await fetch(apiUrl, { headers: { "User-Agent": USER_AGENT3, Accept: "application/json" }, signal: AbortSignal.timeout(2e4) });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload || payload.code !== 200) throw new Error(`Melolo search API HTTP ${response.status}`);
      totalPages = payload.data?.total_pages || 1;
      items.push(...(payload.data?.page_data || []).map(mapApiResult));
    }
    return res.json({ status: true, result: { keyword, total: items.length, results: items, scrapedAt: (/* @__PURE__ */ new Date()).toISOString() } });
  } catch (e) {
    return fail10(res, 500, e?.message || "Gagal mencari di Melolo");
  }
}
async function meloloDownload(req, res) {
  const url = String(req.query.url || req.body?.url || "").trim();
  const episode = Number(req.query.episode || req.body?.episode || 0);
  if (!url) return fail10(res, 400, "Parameter 'url' diperlukan (URL hasil search / home).");
  if (!/^https?:\/\/([a-z0-9-]+\.)*melolo\.com\//i.test(url) && !/\.mp4(?:\?|$)/i.test(url)) {
    return fail10(res, 400, "URL harus link Melolo (melolo.com) atau direct .mp4");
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
      if (!one) return fail10(res, 404, `Episode ${episode} tidak ada (total ${episodes.length} episode)`);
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
    return fail10(res, 500, e?.message || "Gagal mengambil video Melolo");
  }
}
async function meloloStream(req, res) {
  const src = String(req.query.src || "").trim();
  const url = String(req.query.url || "").trim();
  const episode = Math.max(1, Number(req.query.episode || 1) || 1);
  try {
    let direct = src;
    if (!direct) {
      if (!url || !isMelolo(url)) return fail10(res, 400, "Parameter 'src' (direct mp4) atau 'url' (halaman Melolo) diperlukan.");
      const page = await fetchPage(url);
      direct = extractDirectUrls(page.decoded)[episode - 1];
      if (!direct) return fail10(res, 404, `Episode ${episode} tidak ditemukan`);
    }
    if (!isMelolo(direct) || !/\.mp4(?:\?|$)/i.test(direct)) return fail10(res, 400, "src harus direct .mp4 dari melolo.com");
    if (!res.stream) return fail10(res, 500, "Streaming tidak didukung server");
    const range = String(req.headers?.range || "");
    const media = await fetch(direct, { headers: { ...MEDIA_HEADERS2, ...range ? { Range: range } : {} } });
    if (!media.ok) return fail10(res, 502, `Media HTTP ${media.status} (link mungkin sudah kedaluwarsa, ambil ulang dari endpoint download)`);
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
    return fail10(res, 500, e?.message || "Gagal streaming video Melolo");
  }
}

// router/maker/brat.ts
import axios2 from "axios";
async function bratHandler(req, res) {
  const text = String(req.query.text || req.body?.text || "").trim();
  if (!text) {
    return res.status(400).json({
      status: false,
      message: "Parameter 'text' diperlukan."
    });
  }
  const url = `https://brat.siputzx.my.id/image?text=${encodeURIComponent(text)}`;
  const response = await axios2.get(url, {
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
import axios3 from "axios";
var gistURL = "https://gist.githubusercontent.com/siputzx/e985e0566c0529df3a2289fd64047d21/raw/1568d9d26ee25dbe82fb0bdf51b5c88727e3f602/bluearchive.json";
var userAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
async function blueArchiveHandler(req, res) {
  try {
    const { data: images } = await axios3.get(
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
    const response = await axios3.get(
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
import axios4 from "axios";
async function ytsHandler(req, res) {
  const query = String(req.query.q || req.query.query || "").trim();
  if (!query) {
    return res.status(400).json({
      status: false,
      message: "Parameter 'q' diperlukan."
    });
  }
  const { data } = await axios4.get("https://www.youtube.com/results", {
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
import axios5 from "axios";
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
  const response = await axios5.get(url, {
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

// router/search/capcut.ts
import crypto2 from "crypto";
var fail11 = (res, code, message) => res.status(code).json({ status: false, message });
var PATH = "/kep/api/getSimilarTemplates";
var APPVR = "5.8.0";
var UA10 = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36";
function headers(lang, region) {
  const t = Math.floor(Date.now() / 1e3);
  const sign = crypto2.createHash("md5").update(`9e2c|${PATH.slice(-7)}|7|${APPVR}|${t}||11ac`).digest("hex");
  const did = "7" + Array.from({ length: 18 }, () => Math.floor(Math.random() * 10)).join("");
  return {
    "content-type": "application/json",
    accept: "application/json, text/plain, */*",
    "app-sdk-version": "48.0.0",
    appvr: APPVR,
    appid: "348188",
    pf: "7",
    "device-time": String(t),
    sign,
    "sign-ver": "1",
    did,
    tdid: "",
    lan: lang,
    loc: region.toLowerCase(),
    "store-country-code": region.toLowerCase(),
    "store-country-code-src": "cdn",
    origin: "https://www.capcut.com",
    referer: "https://www.capcut.com/template",
    "user-agent": UA10
  };
}
var num = (v) => v === void 0 || v === null || v === "" ? 0 : Number(v) || 0;
function fmtDur(ms) {
  const s = Math.round(ms / 1e3);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
function mapTemplate(x, kind, req) {
  const sd = x.structuredData || {};
  const id = String(x.templateId || x.id || "");
  const url = id ? `https://www.capcut.com/template-detail/${id}` : null;
  const dur = num(x.templateDuration || sd.duration);
  const up = num(sd.uploadDate);
  const base = req.baseUrl || "https://ayakasync-am.my.id/api/v1";
  const key = req.apiKey;
  return {
    type: kind,
    id,
    title: x.title || sd.name || "",
    description: x.titleDesc || sd.description || "",
    url,
    cover: x.coverUrl || sd.thumbnailUrl || null,
    video: x.videoUrl || sd.contentUrl || null,
    width: x.coverWidth || null,
    height: x.coverHeight || null,
    duration_ms: dur,
    duration: dur ? fmtDur(dur) : null,
    clips: sd.clipsCount ?? null,
    uses: num(x.useCount),
    likes: num(x.likeCount),
    comments: num(x.commentCount),
    upload_date: up ? new Date(up * 1e3).toISOString() : null,
    download_url: url ? `${base}/download/capcut?url=${encodeURIComponent(url)}${key ? `&apikey=${encodeURIComponent(key)}` : ""}` : null
  };
}
async function capcutSearch(req, res) {
  const q = String(req.query.q || req.query.query || req.query.keyword || req.body?.q || req.body?.keyword || "").trim();
  if (!q) return fail11(res, 400, "Parameter q (kata kunci) wajib diisi");
  const type = String(req.query.type || req.body?.type || "video").toLowerCase();
  const tabs = type === "image" ? ["image"] : type === "all" || type === "both" ? ["video", "image"] : ["video"];
  const size = Math.min(Math.max(parseInt(String(req.query.size || req.body?.size || 10), 10) || 10, 1), 30);
  const lang = String(req.query.lang || req.body?.lang || "en");
  const region = String(req.query.region || req.body?.region || "US").toUpperCase();
  const payload = { keyword: q, tabs, language: lang, regionCode: region, size };
  let data = null;
  let lastErr = "";
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch("https://www.capcut.com" + PATH, {
        method: "POST",
        headers: headers(lang, region),
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(15e3)
      });
      const j = await r.json().catch(() => null);
      if (r.ok && j && j.status === 1e3 && j.data) {
        data = j.data;
        break;
      }
      lastErr = j?.message || j?.errmsg || `HTTP ${r.status}`;
    } catch (e) {
      lastErr = e?.message || String(e);
    }
    await new Promise((ok) => setTimeout(ok, 800));
  }
  if (!data) return fail11(res, 502, `Gagal mengambil data dari CapCut: ${lastErr}`);
  const vids = (data.videoTemplateList?.videoTemplates || []).map((x) => mapTemplate(x, "video", req));
  const imgs = (data.imageTemplateList?.imageTemplates || []).map((x) => mapTemplate(x, "image", req));
  const templates = [...vids, ...imgs];
  if (!templates.length) return fail11(res, 404, `Template untuk "${q}" tidak ditemukan`);
  res.json({
    status: true,
    message: "Berhasil mencari template CapCut",
    result: {
      query: q,
      type: tabs.length > 1 ? "all" : tabs[0],
      region,
      total: templates.length,
      has_more: !!(data.videoTemplateList?.hasMore || data.imageTemplateList?.hasMore),
      templates
    }
  });
}

// router/search/tiktok.ts
var fail12 = (res, code, message) => res.status(code).json({ status: false, message });
var GETDL = "https://getdl.space";
var TIKWM = "https://www.tikwm.com";
var HEADERS2 = {
  "User-Agent": "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  Referer: "https://getdl.space/id/search/tiktok",
  Origin: "https://getdl.space"
};
var num2 = (v) => v === void 0 || v === null || v === "" ? 0 : Number(v) || 0;
function cookieOf(r) {
  const list = r.headers.getSetCookie?.() || [];
  return list.map((c) => c.split(";")[0]).join("; ");
}
async function searchGetdl(query, count, region) {
  const s = await fetch(`${GETDL}/api/session`, { headers: HEADERS2, signal: AbortSignal.timeout(15e3) });
  const sj = await s.json().catch(() => null);
  if (!s.ok || !sj?.success || !sj.sessionId) throw new Error(`getdl session gagal (HTTP ${s.status})`);
  const cookie = cookieOf(s);
  const r = await fetch(`${GETDL}/api/search/tiktok`, {
    method: "POST",
    headers: { ...HEADERS2, "Content-Type": "application/json", ...cookie ? { cookie } : {} },
    body: JSON.stringify({ query, count, cursor: 0, region, sessionId: sj.sessionId, sortType: 0 }),
    signal: AbortSignal.timeout(15e3)
  });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j?.success || !j.data) throw new Error(j?.message || `getdl search gagal (HTTP ${r.status})`);
  const videos = (j.data.videos || []).map((v) => ({
    id: v.id ? String(v.id) : v.videoId ? String(v.videoId) : null,
    title: v.title || "",
    author: v.author?.uniqueId || v.author?.username || (typeof v.author === "string" ? v.author : null),
    duration: num2(v.duration),
    play_url: v.playUrl || null,
    cover_url: v.cover || null,
    created_at: v.createdAt ? new Date(v.createdAt).getTime() : null
  }));
  return { source: "getdl", total: num2(j.data.totalResults) || videos.length, has_more: !!j.data.hasMore, videos };
}
async function searchTikwm(query, count, region) {
  const body = new URLSearchParams({ keywords: query, count: String(count), cursor: "0", HD: "1", region });
  const r = await fetch(`${TIKWM}/api/feed/search`, {
    method: "POST",
    headers: { "User-Agent": HEADERS2["User-Agent"], "Content-Type": "application/x-www-form-urlencoded" },
    body,
    signal: AbortSignal.timeout(15e3)
  });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j || j.code !== 0 || !j.data) throw new Error(j?.msg || `tikwm gagal (HTTP ${r.status})`);
  const abs = (u) => u && u.startsWith("/") ? TIKWM + u : u || null;
  const videos = (j.data.videos || []).map((v) => ({
    id: v.video_id ? String(v.video_id) : null,
    title: v.title || "",
    author: v.author?.unique_id || null,
    duration: num2(v.duration),
    play_url: abs(v.play),
    cover_url: abs(v.cover),
    created_at: v.create_time ? num2(v.create_time) * 1e3 : null
  }));
  return { source: "tikwm", total: videos.length, has_more: !!j.data.hasMore, videos };
}
async function tiktokSearch(req, res) {
  const q = String(req.query.q || req.query.query || req.body?.q || req.body?.query || "").trim();
  if (!q) return fail12(res, 400, "Parameter q (kata kunci) wajib diisi");
  const count = Math.min(Math.max(parseInt(String(req.query.count || req.body?.count || 10), 10) || 10, 1), 30);
  const region = String(req.query.region || req.body?.region || "ID").toUpperCase();
  let data = null;
  const errors = [];
  for (const fn of [searchGetdl, searchTikwm]) {
    try {
      const d = await fn(q, count, region);
      if (d.videos.length) {
        data = d;
        break;
      }
      errors.push(`${d.source}: hasil kosong`);
    } catch (e) {
      errors.push(e?.message || String(e));
    }
  }
  if (!data) return fail12(res, 502, `Gagal mencari video TikTok: ${errors.join(" | ")}`);
  const base = req.baseUrl || "https://ayakasync-am.my.id/api/v1";
  const key = req.apiKey;
  const results = data.videos.slice(0, count).map((v, i) => {
    const url = v.id ? `https://www.tiktok.com/@${v.author || "tiktok"}/video/${v.id}` : null;
    return {
      index: i + 1,
      id: v.id,
      title: v.title,
      author: v.author,
      url,
      duration: `${v.duration}s`,
      play_url: v.play_url,
      cover_url: v.cover_url,
      created_at: v.created_at ? new Date(v.created_at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) : null,
      download_url: url ? `${base}/download/tiktok?url=${encodeURIComponent(url)}${key ? `&apikey=${encodeURIComponent(key)}` : ""}` : null
    };
  });
  res.json({
    status: true,
    message: "Berhasil mencari video TikTok",
    result: {
      query: q,
      region,
      total_results: data.total,
      has_more: data.has_more,
      data: results
    }
  });
}

// router/search/ytmusic.ts
var YT_KEY = "AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8";
var REMIX = { clientName: "WEB_REMIX", clientVersion: "1.20240101.00.00" };
var fail13 = (res, code, message) => res.status(code).json({ status: false, message });
function getRunsText(r) {
  return Array.isArray(r) ? r.map((x) => x.text || "").join("") : "";
}
function toHDThumb(url, videoId) {
  if (!url && videoId) return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
  if (!url) return "";
  let h = String(url);
  if (h.includes("googleusercontent.com") || h.includes("ggpht.com") || h.includes("ytimg.com")) {
    if (/=w\d+-h\d+/i.test(h)) h = h.replace(/=w\d+-h\d+[^?#]*/i, "=w800-h800-l90-rj");
    else if (/=s\d+/i.test(h)) h = h.replace(/=s\d+[^?#]*/i, "=s800-c-k-c0x00ffffff-no-rj");
    else if (/=w\d+/i.test(h)) h = h.replace(/=w\d+[^?#]*/i, "=w800-h800-l90-rj");
  }
  if (h.includes("i.ytimg.com/vi/") || h.includes("img.youtube.com/vi/")) {
    h = h.split("?")[0].replace(/(hqdefault|mqdefault|sddefault|default)\.jpg/i, "hqdefault.jpg");
  }
  return h;
}
function txThumbs(arr, vid) {
  if (!Array.isArray(arr) || !arr.length) return vid ? [{ url: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg` }] : [];
  return arr.map((t) => ({ ...t, url: toHDThumb(t.url, vid) }));
}
function findAll(obj, key, out = []) {
  if (!obj || typeof obj !== "object") return out;
  if (Object.prototype.hasOwnProperty.call(obj, key)) out.push(obj[key]);
  for (const v of Object.values(obj)) if (typeof v === "object") findAll(v, key, out);
  return out;
}
async function postJson(url, body, ua = "Mozilla/5.0") {
  const r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "User-Agent": ua, Origin: "https://music.youtube.com" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15e3)
  });
  if (!r.ok) throw new Error(`YouTube Music HTTP ${r.status}`);
  return r.json();
}
async function getJson(url, ms = 3500) {
  try {
    const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(ms) });
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}
function ytmSearch(query, type) {
  return postJson("https://music.youtube.com/youtubei/v1/search?prettyPrint=false", {
    context: { client: { ...REMIX, hl: "id", gl: "ID" } },
    query,
    ...type === "songs" ? { params: "EgWKAQIIAWoSEAQQAxAFEAkQChAVEBAQERAO" } : {},
    ...type === "artists" ? { params: "EgWKAQIgAWoKEAoQCRADEAA=" } : {}
  });
}
var twoRow = (item) => {
  const flex = !!item.flexColumns;
  return {
    bid: item?.navigationEndpoint?.browseEndpoint?.browseId || item?.title?.runs?.[0]?.navigationEndpoint?.browseEndpoint?.browseId || "",
    title: flex ? getRunsText(item.flexColumns[0]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs) : getRunsText(item.title?.runs),
    sub: flex ? getRunsText(item.flexColumns[1]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs) : getRunsText(item.subtitle?.runs),
    thumb: toHDThumb((flex ? item.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails || [] : item.thumbnailRenderer?.musicThumbnailRenderer?.thumbnail?.thumbnails || []).at(-1)?.url)
  };
};
async function doSearch(query, type = "all") {
  const urlVid = (query.match(/[?&]v=([^&]+)/) || query.match(/youtu\.be\/([^?]+)/))?.[1] || "";
  if (urlVid && (type === "all" || type === "songs")) {
    try {
      const d = await postJson("https://music.youtube.com/youtubei/v1/next?prettyPrint=false", { context: { client: { ...REMIX, hl: "id", gl: "ID" } }, videoId: urlVid });
      const item = d?.contents?.singleColumnMusicWatchNextResultsRenderer?.tabbedRenderer?.watchNextTabbedResultsRenderer?.tabs?.[0]?.tabRenderer?.content?.musicQueueRenderer?.content?.playlistPanelRenderer?.contents?.[0]?.playlistPanelVideoRenderer;
      if (item && item.videoId === urlVid) {
        const dur = getRunsText(item.lengthText?.runs || []);
        const m = dur.match(/(\d+):(\d+)/);
        return { query, totalSongs: 1, songs: [{ title: getRunsText(item.title?.runs || []), videoId: urlVid, thumbnail: toHDThumb((item.thumbnail?.thumbnails || []).at(-1)?.url, urlVid), url: `https://music.youtube.com/watch?v=${urlVid}`, artist: getRunsText(item.longBylineText?.runs || []), artistId: "", album: "", albumId: "", duration: m ? `${m[1]}.${m[2]}` : dur }], albums: [], playlists: [], artists: [] };
      }
    } catch {
    }
  }
  const tasks = [];
  if (type === "all" || type === "songs") tasks.push(ytmSearch(query, "songs").then((d) => ({ t: "songs", d })));
  if (type === "all" || type === "playlists") tasks.push(ytmSearch(query, "playlists").then((d) => ({ t: "playlists", d })));
  if (type === "all" || type === "artists") tasks.push(ytmSearch(query, "artists").then((d) => ({ t: "artists", d })));
  const results = await Promise.all(tasks);
  const songs = [], albums = [], playlists = [], artists = [];
  for (const { t, d } of results) {
    const items = [];
    findAll(d, "musicResponsiveListItemRenderer", items);
    findAll(d, "musicTwoRowItemRenderer", items);
    if (t === "playlists") {
      const seen = {};
      for (const item of items) {
        const { bid, title, sub, thumb } = twoRow(item);
        if (!bid || seen[bid]) continue;
        seen[bid] = true;
        const m = sub.match(/^(Album|Single|EP)\s*[•]\s*(.+?)\s*[•]\s*(\d{4})/i);
        if (m) albums.push({ id: bid, title, artist: m[2].trim(), albumType: m[1], year: m[3], cover: thumb });
        else if (sub.toLowerCase().includes("playlist")) playlists.push({ id: bid, title, artist: sub, cover: thumb });
      }
    } else if (t === "artists") {
      const seen = {};
      for (const item of items) {
        const { bid, title, sub, thumb } = twoRow(item);
        if (!bid || seen[bid]) continue;
        seen[bid] = true;
        if (/artist|monthly|pendengar|audiens|subscriber/i.test(sub)) artists.push({ id: bid, title, artist: sub, cover: thumb });
      }
      const ql = query.toLowerCase().trim();
      artists.sort((a, b) => {
        const am = a.title.toLowerCase().trim() === ql, bm = b.title.toLowerCase().trim() === ql;
        return am && !bm ? -1 : bm && !am ? 1 : 0;
      });
    } else {
      for (const sec of findAll(d, "sectionListRenderer", []).flatMap((s) => s.contents || [])) {
        for (const item of sec?.musicShelfRenderer?.contents || sec?.itemSectionRenderer?.contents || []) {
          const r = item?.musicResponsiveListItemRenderer;
          if (!r) continue;
          const cols = r.flexColumns || [];
          const title = getRunsText(cols[0]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs);
          const subRuns = cols[1]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs || [];
          if ((subRuns[0]?.text || "") === "Video") continue;
          const videoId = r?.playlistItemData?.videoId || "";
          if (!videoId) continue;
          let artist = "", artistId = "", album = "", albumId = "", duration = "";
          for (const run of subRuns) {
            const bid = run?.navigationEndpoint?.browseEndpoint?.browseId || "";
            if (bid.startsWith("UC")) {
              artist = run.text;
              artistId = bid;
            } else if (bid.startsWith("MPRE")) {
              album = run.text;
              albumId = bid;
            }
          }
          const acc = cols[1]?.musicResponsiveListItemFlexColumnRenderer?.text?.accessibility?.accessibilityData?.label || "";
          const dm = acc.match(/(\d+)\s*(?:menit|min)\s*(?:(\d+)\s*(?:detik|det))?/);
          if (dm) duration = `${dm[1]}.${(dm[2] || "00").padStart(2, "0")}`;
          else {
            const lr = subRuns.map((x) => x.text).find((x) => /^\d+:\d{2}$/.test(x));
            if (lr) duration = lr.replace(":", ".");
          }
          const thumbs = r?.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails || [];
          songs.push({ title, videoId, thumbnail: toHDThumb(thumbs.at(-1)?.url, videoId), url: `https://music.youtube.com/watch?v=${videoId}`, artist: artist || subRuns[1]?.text || "", artistId, album, albumId, duration });
        }
      }
    }
  }
  return { query, totalSongs: songs.length, songs, albums, playlists, artists };
}
async function doAlbum(id) {
  let browseId = id;
  if (!browseId.startsWith("VL") && browseId.startsWith("PL")) browseId = "VL" + browseId;
  const isPlaylist = browseId.startsWith("VL");
  const host = isPlaylist ? "youtubei.googleapis.com" : "music.youtube.com";
  const data = await postJson(`https://${host}/youtubei/v1/browse?key=${YT_KEY}`, {
    context: { client: { clientName: isPlaylist ? "WEB" : "WEB_REMIX", clientVersion: isPlaylist ? "2.20240726.00.00" : "1.20240101.00.00", hl: "en", gl: "ID" } },
    browseId
  }, "Mozilla/5.0 Chrome/131.0.0.0");
  let title = "Unknown", description = "", thumbnails = [];
  const songs = [];
  if (isPlaylist) {
    const sb = findAll(data, "playlistSidebarPrimaryInfoRenderer")[0];
    if (sb) {
      title = sb.title?.runs?.[0]?.text || "Unknown";
      description = getRunsText(sb.description?.runs || []);
      const th = sb.thumbnailRenderer?.playlistVideoThumbnailRenderer?.thumbnail?.thumbnails || [];
      thumbnails = th.length ? [{ url: th.at(-1).url.split("?")[0] }] : [];
    }
    for (const lock of findAll(data, "lockupViewModel")) {
      const videoId = lock.contentId || "";
      if (!videoId || songs.find((s) => s.videoId === videoId)) continue;
      const meta = lock.metadata?.lockupMetadataViewModel;
      const rows = meta?.metadata?.contentMetadataViewModel?.metadataRows || [];
      const sources = lock.contentImage?.thumbnailViewModel?.image?.sources || [];
      songs.push({ videoId, title: meta?.title?.content || "Unknown", artist: rows[0]?.metadataParts?.[0]?.text?.content || "Unknown", artistId: "", duration: "", thumbnails: txThumbs(sources.map((s) => ({ url: s.url })), videoId) });
    }
  } else {
    const mf = data?.microformat?.microformatDataRenderer || {};
    title = mf.title || "Unknown Album";
    description = mf.description || "";
    thumbnails = txThumbs(mf.thumbnail?.thumbnails || []);
    const rh = findAll(data, "musicResponsiveHeaderRenderer")[0];
    const h = data?.header?.musicDetailHeaderRenderer || {};
    const shelf = (x) => x?.musicPlaylistShelfRenderer?.contents || x?.musicShelfRenderer?.contents;
    const items = shelf(data?.contents?.twoColumnBrowseResultsRenderer?.secondaryContents?.sectionListRenderer?.contents?.[0]) || shelf(data?.contents?.singleColumnBrowseResultsRenderer?.tabs?.[0]?.tabRenderer?.content?.sectionListRenderer?.contents?.[0]) || [];
    const albumArtist = getRunsText(rh?.straplineTextOne?.runs || []) || getRunsText(h.subtitle?.runs || []).split(" \u2022 ").find((x) => !["Album", "Single", "EP", "Playlist"].includes(x.trim()) && !/^\d{4}$/.test(x.trim())) || "";
    if (rh) {
      if (title === "Unknown Album") title = getRunsText(rh.title?.runs || []) || title;
      const rt = rh.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails || [];
      if (!thumbnails.length && rt.length) thumbnails = txThumbs([rt.at(-1)]);
    }
    for (const item of items) {
      const i = item.musicResponsiveListItemRenderer;
      const videoId = i?.playlistItemData?.videoId || "";
      if (!videoId) continue;
      const artRuns = i.flexColumns?.[1]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs || [];
      songs.push({
        videoId,
        title: getRunsText(i.flexColumns?.[0]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs),
        artist: getRunsText(artRuns) || albumArtist || "Unknown Artist",
        artistId: artRuns[0]?.navigationEndpoint?.browseEndpoint?.browseId || rh?.straplineTextOne?.runs?.[0]?.navigationEndpoint?.browseEndpoint?.browseId || "",
        duration: getRunsText(i.fixedColumns?.[0]?.musicResponsiveListItemFixedColumnRenderer?.text?.runs),
        thumbnails: (i.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails || []).length ? txThumbs(i.thumbnail.musicThumbnailRenderer.thumbnail.thumbnails, videoId) : thumbnails
      });
    }
    if (!thumbnails.length && songs.length) thumbnails = songs[0].thumbnails || [];
  }
  return { id, title, description, thumbnails, totalSongs: songs.length, songs };
}
async function doArtist(artistId) {
  const data = await postJson(`https://music.youtube.com/youtubei/v1/browse?key=${YT_KEY}`, {
    context: { client: { ...REMIX, hl: "en", gl: "ID" } },
    browseId: artistId
  }, "Mozilla/5.0 Chrome/120.0.0.0");
  const h = data?.header?.musicImmersiveHeaderRenderer || data?.header?.musicVisualHeaderRenderer || {};
  const name = getRunsText(h.title?.runs || []);
  const thumbnails = txThumbs(h.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails || []);
  const topSongs = [], topAlbums = [], topSingles = [], topVideos = [], featuredOn = [], playlists = [], similarArtists = [];
  for (const tab of data?.contents?.singleColumnBrowseResultsRenderer?.tabs || []) {
    for (const sec of tab?.tabRenderer?.content?.sectionListRenderer?.contents || []) {
      if (sec.musicShelfRenderer) {
        for (const item of sec.musicShelfRenderer.contents || []) {
          const i = item.musicResponsiveListItemRenderer;
          if (!i) continue;
          const videoId = i.playlistItemData?.videoId || "";
          topSongs.push({ videoId, title: getRunsText(i.flexColumns?.[0]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs), artist: getRunsText(i.flexColumns?.[1]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs), thumbnails: txThumbs(i.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails || [], videoId) });
        }
      }
      if (sec.musicCarouselShelfRenderer) {
        const car = sec.musicCarouselShelfRenderer;
        const ht = getRunsText(car.header?.musicCarouselShelfBasicHeaderRenderer?.title?.runs || []);
        for (const item of car.contents || []) {
          const it = item.musicTwoRowItemRenderer;
          if (!it) continue;
          const vId = it.navigationEndpoint?.watchEndpoint?.videoId || "";
          const parsed = { name: getRunsText(it.title?.runs || []), artist: getRunsText(it.subtitle?.runs || []), browseId: it.navigationEndpoint?.browseEndpoint?.browseId || it.title?.runs?.[0]?.navigationEndpoint?.browseEndpoint?.browseId || "", thumbnails: txThumbs(it.thumbnailRenderer?.musicThumbnailRenderer?.thumbnail?.thumbnails || [], vId) };
          if (/album/i.test(ht)) topAlbums.push(parsed);
          else if (/singles|ep/i.test(ht)) topSingles.push(parsed);
          else if (/video/i.test(ht)) {
            parsed.videoId = vId;
            topVideos.push(parsed);
          } else if (/playlist/i.test(ht)) playlists.push(parsed);
          else if (/featured/i.test(ht)) featuredOn.push(parsed);
          else if (/similar|fans/i.test(ht)) similarArtists.push(parsed);
        }
      }
    }
  }
  return { artistId, name, thumbnails, topSongs, topAlbums, topSingles, topVideos, playlists, featuredOn, similarArtists };
}
function parseSynced(s) {
  if (!s) return [];
  const lines = [], p = /\[(\d{2,}):(\d{2})(?:\.(\d{2,3}))?\]\s*(.*)/;
  for (const l of s.split("\n")) {
    const m = l.trim().match(p);
    if (m) {
      const ms = m[3] ? m[3].length === 3 ? +m[3] / 1e3 : +m[3] / 100 : 0;
      lines.push({ time: Math.round((+m[1] * 60 + +m[2] + ms) * 100) / 100, text: m[4].trim() || "\u2022 \u2022 \u2022" });
    }
  }
  return lines;
}
var parsePlain = (p) => (p || "").split("\n").map((t) => t.trim()).filter(Boolean).map((t) => ({ time: -1, text: t }));
var cleanTitle = (t = "") => t.replace(/[\(\[][^\)\]]*(official|lyric|video|audio|mv|visualizer|music video|hd|4k)[^\)\]]*[\)\]]/gi, "").replace(/\s{2,}/g, " ").trim();
async function translateLines(lines, tl = "id") {
  if (!lines.length) return lines;
  const texts = lines.map((l) => l.text || "");
  const d = await getJson(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${tl}&dt=t&q=${encodeURIComponent(texts.join("\n"))}`, 6e3);
  if (d?.[0]) {
    const split = d[0].map((x) => x[0]).filter(Boolean).join("").split("\n");
    if (split.length === lines.length) {
      return lines.map((l, i) => {
        const tr = split[i]?.trim() || "";
        return { ...l, translation: tr.toLowerCase() === texts[i].toLowerCase() || texts[i] === "\u2022 \u2022 \u2022" ? "" : tr };
      });
    }
  }
  const src = /[\u3040-\u30ff\u4e00-\u9fff]/.test(texts.join("")) ? "ja" : /[\uac00-\ud7af]/.test(texts.join("")) ? "ko" : "autodetect";
  const out = [];
  for (let i = 0; i < lines.length; i += 8) {
    out.push(...await Promise.all(lines.slice(i, i + 8).map(async (l, j) => {
      const t = texts[i + j];
      if (!t.trim() || t === "\u2022 \u2022 \u2022" || i >= 80) return { ...l, translation: "" };
      const m = await getJson(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(t)}&langpair=${src}|${tl}`, 4e3);
      const tr = m?.responseData?.translatedText?.trim() || "";
      return { ...l, translation: tr && !/MYMEMORY WARNING/i.test(tr) && tr.toLowerCase() !== t.toLowerCase() ? tr : "" };
    })));
  }
  return out;
}
async function doLyrics(title, artist, translate) {
  const q = cleanTitle(`${title} ${artist}`.trim());
  const list = await getJson(`https://lrclib.net/api/search?q=${encodeURIComponent(q)}`, 1e4);
  if (!Array.isArray(list) || !list.length) return null;
  const pick = list.find((x) => x.syncedLyrics) || list.find((x) => x.plainLyrics) || list[0];
  let lines = pick.syncedLyrics ? parseSynced(pick.syncedLyrics) : parsePlain(pick.plainLyrics || "");
  if (translate) lines = await translateLines(lines, translate);
  return {
    query: q,
    title: pick.trackName,
    artist: pick.artistName,
    album: pick.albumName,
    duration: pick.duration,
    synced: !!pick.syncedLyrics,
    instrumental: !!pick.instrumental,
    translatedTo: translate || null,
    totalLines: lines.length,
    lines,
    plainLyrics: pick.plainLyrics || ""
  };
}
async function ytmusicSearch(req, res) {
  const q = String(req.query.q || req.query.query || req.body?.q || "").trim();
  const type = String(req.query.type || req.body?.type || "all").toLowerCase();
  if (!q) return fail13(res, 400, "Parameter 'q' diperlukan.");
  if (!["all", "songs", "playlists", "artists"].includes(type)) return fail13(res, 400, "Parameter 'type' harus all, songs, playlists, atau artists");
  try {
    return res.json({ status: true, result: await doSearch(q, type) });
  } catch (e) {
    return fail13(res, 500, e?.message || "Gagal mencari di YouTube Music");
  }
}
async function ytmusicAlbum(req, res) {
  const id = String(req.query.id || req.body?.id || "").trim();
  if (!id) return fail13(res, 400, "Parameter 'id' diperlukan (id album / playlist dari hasil search).");
  try {
    const r = await doAlbum(id);
    if (!r.songs.length && r.title.startsWith("Unknown")) return fail13(res, 404, "Album / playlist tidak ditemukan");
    return res.json({ status: true, result: r });
  } catch (e) {
    return fail13(res, 500, e?.message || "Gagal mengambil album");
  }
}
async function ytmusicArtist(req, res) {
  const id = String(req.query.id || req.body?.id || "").trim();
  if (!id) return fail13(res, 400, "Parameter 'id' diperlukan (id artis UC... dari hasil search).");
  try {
    const r = await doArtist(id);
    if (!r.name) return fail13(res, 404, "Artis tidak ditemukan");
    return res.json({ status: true, result: r });
  } catch (e) {
    return fail13(res, 500, e?.message || "Gagal mengambil artis");
  }
}
async function ytmusicLyrics(req, res) {
  const title = String(req.query.title || req.query.q || req.body?.title || "").trim();
  const artist = String(req.query.artist || req.body?.artist || "").trim();
  const translate = String(req.query.translate || req.body?.translate || "").trim().toLowerCase();
  if (!title) return fail13(res, 400, "Parameter 'title' diperlukan.");
  if (translate && !/^[a-z]{2}(-[a-z]{2})?$/i.test(translate)) return fail13(res, 400, "Parameter 'translate' harus kode bahasa, contoh: id, en, ja");
  try {
    const r = await doLyrics(title, artist, translate);
    if (!r) return fail13(res, 404, "Lirik tidak ditemukan");
    return res.json({ status: true, result: r });
  } catch (e) {
    return fail13(res, 500, e?.message || "Gagal mengambil lirik");
  }
}

// router/tools/shorturl.ts
import axios6 from "axios";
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
  const response = await axios6.get(apiUrl, { validateStatus: () => true });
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

// router/tools/ytcomment.ts
import { Innertube } from "youtubei.js";
var UA11 = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
var fail14 = (res, code, message) => res.status(code).json({ status: false, message });
function extractVideoId(input) {
  if (!input) return null;
  input = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(input)) return input;
  const m = input.match(/^.*(youtu\.be\/|v\/|u\/\w\/|embed\/|shorts\/|live\/|watch\?v=|&v=)([^#&?]*).*/);
  return m && m[2].length === 11 ? m[2] : null;
}
var ytClient = null;
var getClient = () => ytClient ||= Innertube.create({ lang: "id", location: "ID", retrieve_player: false }).catch((e) => {
  ytClient = null;
  throw e;
});
async function viaInnertube(videoId) {
  const yt = await getClient();
  const data = await yt.getComments(videoId);
  const comments = (data.contents || []).map((t) => {
    const c = t.comment;
    if (!c) return null;
    return {
      comment_id: c.comment_id,
      author: {
        name: c.author?.name?.toString() || "",
        channel_id: c.author?.id || "",
        avatar_url: c.author?.thumbnails?.[0]?.url || ""
      },
      content: c.content?.toString() || "",
      published_time: (c.published_time ?? c.published)?.toString() || "",
      like_count: (c.like_count ?? c.vote_count)?.toString() || "0",
      reply_count: Number(c.reply_count) || 0
    };
  }).filter(Boolean);
  return { comments, has_continuation: !!data.has_continuation };
}
async function ytNext(body) {
  const r = await fetch("https://www.youtube.com/youtubei/v1/next?prettyPrint=false", {
    method: "POST",
    headers: { "Content-Type": "application/json", "User-Agent": UA11, Origin: "https://www.youtube.com" },
    body: JSON.stringify({ context: { client: { hl: "id", gl: "ID", clientName: "WEB", clientVersion: "2.20241201.00.00" } }, ...body }),
    signal: AbortSignal.timeout(2e4)
  });
  if (!r.ok) throw new Error(`YouTube HTTP ${r.status}`);
  return r.json();
}
function findToken(obj) {
  const stack = [obj];
  while (stack.length) {
    const o = stack.pop();
    if (!o || typeof o !== "object") continue;
    if (o.itemSectionRenderer?.sectionIdentifier === "comment-item-section") {
      const tok = JSON.stringify(o.itemSectionRenderer).match(/"token":"([^"]+)"/);
      if (tok) return tok[1];
    }
    for (const v of Object.values(o)) if (v && typeof v === "object") stack.push(v);
  }
  return null;
}
async function viaDirect(videoId) {
  const first = await ytNext({ videoId });
  const token = findToken(first);
  if (!token) throw new Error("Komentar dinonaktifkan atau video tidak ditemukan");
  const page = await ytNext({ continuation: token });
  const muts = page?.frameworkUpdates?.entityBatchUpdate?.mutations || [];
  const comments = muts.map((m) => m?.payload?.commentEntityPayload).filter(Boolean).map((p) => ({
    comment_id: p.properties?.commentId || "",
    author: {
      name: p.author?.displayName || "",
      channel_id: p.author?.channelId || "",
      avatar_url: p.author?.avatarThumbnailUrl || ""
    },
    content: p.properties?.content?.content || "",
    published_time: p.properties?.publishedTime || "",
    like_count: p.toolbar?.likeCountNotliked?.trim() || "0",
    reply_count: Number(p.toolbar?.replyCount) || 0
  }));
  if (!comments.length) throw new Error("Komentar tidak ditemukan");
  return { comments, has_continuation: /"continuationCommand"/.test(JSON.stringify(page.onResponseReceivedEndpoints || [])) };
}
async function ytcomment(req, res) {
  const input = String(req.query.url || req.query.id || req.body?.url || req.body?.id || "").trim();
  if (!input) return fail14(res, 400, "Parameter 'url' diperlukan (link atau video ID YouTube).");
  const videoId = extractVideoId(input);
  if (!videoId) return fail14(res, 400, "Video ID tidak valid atau format URL salah.");
  const errors = [];
  for (const [name, fn] of [["innertube", viaInnertube], ["direct", viaDirect]]) {
    try {
      const r = await fn(videoId);
      return res.json({
        status: true,
        message: `Berhasil mengambil ${r.comments.length} komentar`,
        result: {
          video_id: videoId,
          url: `https://www.youtube.com/watch?v=${videoId}`,
          method: name,
          total_fetched: r.comments.length,
          has_continuation: r.has_continuation,
          comments: r.comments,
          timestamp: (/* @__PURE__ */ new Date()).toISOString()
        }
      });
    } catch (e) {
      errors.push(`${name}: ${e?.name === "TimeoutError" ? "timeout" : e?.message || String(e)}`);
    }
  }
  return fail14(res, 502, "Gagal mengambil komentar: " + errors.join(" | "));
}

// router/tools/getzip.ts
var CREATOR = "AyakaSync";
var CHANNEL = "https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o";
var IKYY = "https://api.ikyyxd.my.id/tools/saveweb2zip";
var COPIER = "https://copier.saveweb2zip.com";
var UA12 = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36";
var SW_HEADERS = {
  "User-Agent": UA12,
  "Content-Type": "application/json",
  Accept: "application/json, text/plain, */*",
  Origin: "https://saveweb2zip.com",
  Referer: "https://saveweb2zip.com/"
};
var fail15 = (res, code, message) => res.status(code).json({ status: false, creator: CREATOR, channel: CHANNEL, message });
var sleep3 = (ms) => new Promise((ok) => setTimeout(ok, ms));
var isId = (s) => /^[a-f0-9]{32}_\d{10,16}$/i.test(s);
function zipName(url) {
  try {
    return `ayakasync-${new URL(url).hostname.replace(/[^a-z0-9.-]/gi, "")}.zip`;
  } catch {
    return "ayakasync-website.zip";
  }
}
async function viaIkyy(url) {
  const r = await fetch(`${IKYY}?url=${encodeURIComponent(url)}`, { headers: { "User-Agent": UA12 }, signal: AbortSignal.timeout(5e4) });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j?.status || !j?.result) throw new Error(`ikyyxd: ${j?.error || j?.message || `HTTP ${r.status}`}`);
  const zip = typeof j.result === "string" ? j.result : j.result.url || j.result.download || j.result.zip;
  if (!zip) throw new Error("ikyyxd: link zip tidak ada");
  const m = String(zip).match(/downloadArchive\/([a-f0-9]{32}_\d+)/i);
  return { source: "ikyyxd", id: m ? m[1] : null, zip_url: String(zip), files: null };
}
async function viaSaveweb(url, opts) {
  const r = await fetch(`${COPIER}/api/copySite`, {
    method: "POST",
    headers: SW_HEADERS,
    body: JSON.stringify({ url, renameAssets: opts.rename, saveStructure: opts.structure, alternativeAlgorithm: false, mobileVersion: opts.mobile }),
    signal: AbortSignal.timeout(2e4)
  });
  let j = await r.json().catch(() => null);
  if (!r.ok || !j?.md5) throw new Error(`saveweb2zip: ${j?.errorText || `HTTP ${r.status}`}`);
  const id = String(j.md5);
  const until = Date.now() + 45e3;
  while (!j.isFinished && Date.now() < until) {
    await sleep3(2500);
    const s = await fetch(`${COPIER}/api/getStatus/${id}`, { headers: SW_HEADERS, signal: AbortSignal.timeout(15e3) });
    j = await s.json().catch(() => null) || j;
  }
  if (!j.isFinished) throw new Error("saveweb2zip: proses terlalu lama, coba lagi beberapa saat");
  if (!j.success) throw new Error(`saveweb2zip: ${j.errorText || "gagal menyalin website"}`);
  return { source: "saveweb2zip", id, zip_url: `${COPIER}/api/downloadArchive/${id}`, files: Number(j.copiedFilesAmount) || null };
}
async function getzip(req, res) {
  const url = String(req.query.url || req.body?.url || "").trim();
  if (!url) return fail15(res, 400, "Parameter 'url' diperlukan. Contoh: ?url=https://ayakasync-am.my.id");
  if (!/^https?:\/\/[^\s]+\.[^\s]+/i.test(url)) return fail15(res, 400, "URL harus diawali http:// atau https://");
  const flag = (v) => /^(1|true|yes|ya)$/i.test(String(v ?? ""));
  const opts = {
    mobile: flag(req.query.mobile ?? req.body?.mobile),
    structure: flag(req.query.structure ?? req.body?.structure),
    rename: flag(req.query.rename ?? req.body?.rename)
  };
  const errors = [];
  let out = null;
  for (const fn of [() => viaIkyy(url), () => viaSaveweb(url, opts)]) {
    try {
      out = await fn();
      break;
    } catch (e) {
      errors.push(e?.message || String(e));
    }
  }
  if (!out) return fail15(res, 502, `Gagal mengambil website: ${errors.join(" | ")}`);
  const base = req.baseUrl || "https://ayakasync-am.my.id/api/v1";
  const key = req.apiKey;
  const download2 = out.id ? `${base}/tools/getzip/download?id=${encodeURIComponent(out.id)}&name=${encodeURIComponent(zipName(url))}${key ? `&apikey=${encodeURIComponent(key)}` : ""}` : out.zip_url;
  return res.json({
    status: true,
    creator: CREATOR,
    channel: CHANNEL,
    message: "Website berhasil disimpan ke zip",
    result: {
      creator: CREATOR,
      channel: CHANNEL,
      url,
      source: out.source,
      id: out.id,
      filename: zipName(url),
      files: out.files,
      download_url: download2,
      zip_url: out.zip_url
    }
  });
}
async function getzipDownload(req, res) {
  const id = String(req.query.id || req.body?.id || "").trim();
  if (!isId(id)) return fail15(res, 400, "Parameter 'id' tidak valid (ambil dari hasil /tools/getzip)");
  const name = String(req.query.name || "ayakasync-website.zip").replace(/[^a-z0-9._-]/gi, "") || "ayakasync-website.zip";
  const r = await fetch(`${COPIER}/api/downloadArchive/${id}`, { headers: { "User-Agent": UA12, Referer: "https://saveweb2zip.com/" }, signal: AbortSignal.timeout(55e3) });
  const ct = r.headers.get("content-type") || "";
  if (!r.ok || !r.body || !/zip|octet-stream/i.test(ct)) return fail15(res, r.status === 404 ? 404 : 502, "File zip tidak ditemukan atau sudah kedaluwarsa, ulangi /tools/getzip");
  const headers2 = {
    "Content-Type": "application/zip",
    "Content-Disposition": `attachment; filename="${name.endsWith(".zip") ? name : name + ".zip"}"`,
    "X-Creator": CREATOR
  };
  const len = r.headers.get("content-length");
  if (len) headers2["Content-Length"] = len;
  if (res.stream) return res.stream(r.body, 200, headers2);
  const buf = Buffer.from(await r.arrayBuffer());
  res.set(headers2);
  return res.status(200).send(buf);
}

// router/amfinder/preset.ts
import crypto3 from "node:crypto";
var BASE6 = "https://amfinder.web.id";
var UA13 = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
var BROWSER = {
  "User-Agent": UA13,
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  "sec-ch-ua": '"Chromium";v="124", "Google Chrome";v="124", "Not-A.Brand";v="99"',
  "sec-ch-ua-mobile": "?0",
  "sec-ch-ua-platform": '"Windows"',
  "Sec-Fetch-Site": "same-origin",
  "Sec-Fetch-Mode": "cors",
  "Sec-Fetch-Dest": "empty",
  "Referer": BASE6 + "/"
};
var sleep4 = (ms) => new Promise((r) => setTimeout(r, ms));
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
  const res = await fetch(BASE6 + "/api/v/9c72e41f", {
    method: "POST",
    headers: { ...BROWSER, "Content-Type": "application/json", "Accept": "*/*", "Origin": BASE6, ...jar.header ? { Cookie: jar.header } : {} },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(2e4)
  });
  jar.take(res.headers);
  const j = await res.json().catch(() => ({}));
  if (!res.ok || j.ok === false) throw new Error("Handshake ditolak: " + (j.error || "HTTP " + res.status));
  return j;
}
async function getToken(jar) {
  const did = crypto3.randomUUID();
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
  const bsig = crypto3.createHash("sha256").update(bstr).digest("hex");
  const msg = `${o.p}#${o.cid}#${did}#${o.ts}#${bsig}#${String(o.salt).slice(0, 8)}`;
  const k2 = crypto3.createHmac("sha256", Buffer.from(o.salt, "hex")).update(`${o.p}:am-pow-v2`).digest();
  let u = Buffer.from(msg);
  const rounds = Math.max(1, Math.min(1e5, Math.floor(o.rounds || 1)));
  for (let i = 0; i < rounds; i++) u = crypto3.createHmac("sha256", k2).update(u).digest();
  const wait = 1200 - (Date.now() - t0);
  if (wait > 0) await sleep4(wait);
  const r = await handshake(jar, { cid: o.cid, did, ts: o.ts, proof: u.toString("hex"), bsig, env, score: 0, reasons: [] });
  if (!r.token) throw new Error("Token keamanan tidak didapat");
  return r.token;
}
async function findPresets(url) {
  const jar = new Jar();
  const token = await getToken(jar);
  const res = await fetch(`${BASE6}/api/find?url=${encodeURIComponent(url)}&t=${encodeURIComponent(token)}`, {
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
  const res = await fetch("https://uguu.se/upload.php", { method: "POST", headers: { "User-Agent": UA13 }, body: form, signal: AbortSignal.timeout(15e3) });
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
    const fromAmf = src.startsWith(BASE6);
    const media = await fetch(src, {
      headers: { ...fromAmf ? { ...BROWSER, Accept: "*/*" } : { "User-Agent": UA13, Referer: "https://www.tiktok.com/" }, ...range ? { Range: range } : {} },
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
    if (vid) candidates.push(BASE6 + "/api/video/" + vid);
    if (raw) {
      const abs = /^https?:\/\//i.test(raw) ? raw : BASE6 + (raw.startsWith("/") ? "" : "/") + raw;
      if (!candidates.includes(abs)) candidates.push(abs);
    }
    for (const src of candidates) {
      try {
        const fromAmf = src.startsWith(BASE6);
        const r = await fetch(src, {
          headers: fromAmf ? { ...BROWSER, Accept: "*/*", ...jar?.header ? { Cookie: jar.header } : {} } : { "User-Agent": UA13, Referer: "https://www.tiktok.com/" },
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
  "ai/duckai": duckai,
  "download/facebook": facebookHandler,
  "download/tiktok": tiktokHandler,
  "download/spotify": spotifyHandler,
  "download/aio": aio,
  "download/getdl": getdlAllMedia,
  "download/capcut": capcut,
  "download/instagram-v2": instagramV2,
  "download/bilibili/stream": bilibiliStream,
  "download/bilibili": bilibili,
  "download/twitter": twitter,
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
  "search/capcut": capcutSearch,
  "search/tiktok": tiktokSearch,
  "search/ytmusic": ytmusicSearch,
  "search/ytmusic/album": ytmusicAlbum,
  "search/ytmusic/artist": ytmusicArtist,
  "search/ytmusic/lyrics": ytmusicLyrics,
  "tools/shorturl": shortUrlHandler,
  "tools/mediafire": mediafire,
  "tools/ytcomment": ytcomment,
  "tools/getzip": getzip,
  "tools/getzip/download": getzipDownload,
  "amfinder/preset": amfinderHandler,
  "amfinder/preset/video": amfinderVideo
};
export {
  routers
};
