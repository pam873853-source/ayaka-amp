/**
 * Name    : google-chrome.mjs
 * Creator : ayashiiiyo — https://gist.github.com/ayashiiiyo/d18ed806f87706f9f432572f5c850a43
 * Desc    : permukaan guest resmi Google Chrome v159 (suggest, News, Trends, TTS, Lens OCR, kalkulator, dll.)
 * Dipakai : Ayaka Motion Rest Api | ayakasync.biz.id — router/chrome/index.ts (AyakaSync)
 * Note    : kode asli tidak diubah, hanya diberi header ini
 */
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0.0.0 Safari/537.36";
const LENS_TABS = { all: "26", visual: "44", exact: "48", products: "37", videos: "38" };
const SEARCH_VERTICALS = { web: "14", images: "2", videos: "7" };
const IMAGE_TYPES = { jpeg: "image/jpeg", png: "image/png", webp: "image/webp", bmp: "image/bmp", tiff: "image/tiff" };

function badInput(message) {
  return new Error(`BAD_INPUT: ${message}`);
}
function gated(status) {
  return new Error(`CHROME_GATED: HTTP ${status} dari Google, kemungkinan captcha/rate limit`);
}
function requireText(value, name) {
  if (typeof value !== "string" || !value.trim()) throw badInput(`${name} wajib diisi`);
  return value.trim();
}
async function googleFetch(url, init = {}) {
  const res = await fetch(url, { ...init, headers: { "user-agent": UA, "accept-language": "id-ID,id;q=0.9,en;q=0.8", ...init.headers } });
  if (res.status === 429 || res.url.includes("/sorry/")) throw gated(res.status);
  return res;
}
function decodeEntities(text) {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&amp;/g, "&")
    .trim();
}
function tagText(block, tag) {
  const match = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, "i"));
  return match ? decodeEntities(match[1]) : null;
}
function parseNewsRss(xml) {
  if (/\/sorry\/|unusual traffic/i.test(xml)) throw gated(429);
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].map((match) => {
    const block = match[1];
    const sourceMatch = block.match(/<source(?:\s+url="([^"]*)")?[^>]*>([\s\S]*?)<\/source>/i);
    return {
      title: tagText(block, "title"),
      source: sourceMatch ? decodeEntities(sourceMatch[2]) : null,
      sourceUrl: sourceMatch?.[1] ? decodeEntities(sourceMatch[1]) : null,
      link: tagText(block, "link"),
      pubDate: tagText(block, "pubDate"),
    };
  });
  return { channel: tagText(xml, "title"), count: items.length, items };
}

export async function suggest(query, options = {}) {
  const q = requireText(query, "query");
  const params = new URLSearchParams({ client: "chrome", q, hl: options.hl || "id" });
  const res = await googleFetch(`https://suggestqueries.google.com/complete/search?${params}`);
  if (!res.ok) throw new Error(`CHROME_UNEXPECTED: HTTP ${res.status} dari suggest`);
  const data = await res.json();
  const texts = Array.isArray(data?.[1]) ? data[1] : [];
  const relevance = data?.[4]?.["google:suggestrelevance"] || [];
  return {
    query: data?.[0] ?? q,
    suggestions: texts.map((text, index) => ({ text, relevance: relevance[index] ?? null })),
  };
}

export async function searchNews(query, options = {}) {
  const q = requireText(query, "query");
  const hl = options.hl || "id";
  const gl = options.gl || "ID";
  const params = new URLSearchParams({ q, hl, gl, ceid: options.ceid || `${gl}:${hl}` });
  const res = await googleFetch(`https://news.google.com/rss/search?${params}`);
  if (!res.ok) throw new Error(`CHROME_UNEXPECTED: HTTP ${res.status} dari Google News RSS`);
  return parseNewsRss(await res.text());
}

export async function topNews(options = {}) {
  const hl = options.hl || "id";
  const gl = options.gl || "ID";
  const params = new URLSearchParams({ hl, gl, ceid: options.ceid || `${gl}:${hl}` });
  const res = await googleFetch(`https://news.google.com/rss?${params}`);
  if (!res.ok) throw new Error(`CHROME_UNEXPECTED: HTTP ${res.status} dari Google News RSS`);
  return parseNewsRss(await res.text());
}

export async function translateLanguages() {
  const res = await googleFetch("https://translate.googleapis.com/translate_a/l?client=gtx");
  if (!res.ok) throw new Error(`CHROME_UNEXPECTED: HTTP ${res.status} dari Translate`);
  const data = await res.json();
  return { source: data.sl || {}, target: data.tl || {} };
}

export async function tts(text, lang = "id") {
  const q = requireText(text, "text");
  const tl = requireText(lang, "lang");
  const params = new URLSearchParams({ ie: "UTF-8", client: "tw-ob", q, tl });
  const res = await googleFetch(`https://translate.google.com/translate_tts?${params}`);
  if (res.status === 400) throw new Error(`BAD_LANG: lang "${tl}" ditolak Translate TTS (HTTP 400)`);
  if (!res.ok) throw new Error(`CHROME_UNEXPECTED: HTTP ${res.status} dari Translate TTS`);
  const audio = new Uint8Array(await res.arrayBuffer());
  return { audio, contentType: res.headers.get("content-type"), size: audio.byteLength, lang: tl };
}

export async function appInfo(country = "id") {
  const cc = requireText(country, "country").toLowerCase();
  if (!/^[a-z]{2}$/.test(cc)) throw badInput("country harus kode 2 huruf, contoh id");
  const res = await fetch(`https://itunes.apple.com/lookup?id=535886823&country=${cc}`, { headers: { "user-agent": UA } });
  if (!res.ok) throw new Error(`CHROME_UNEXPECTED: HTTP ${res.status} dari iTunes lookup`);
  const data = await res.json();
  const app = data.results?.[0];
  if (!app) throw new Error(`NOT_FOUND: Chrome tidak ditemukan di App Store negara ${cc}`);
  return {
    android: {
      name: "Google Chrome",
      package: "com.android.chrome",
      targetVersion: "159.0.8154.112",
      playUrl: "https://play.google.com/store/apps/details?id=com.android.chrome",
    },
    ios: {
      name: app.trackName,
      bundleId: app.bundleId,
      version: app.version,
      rating: app.averageUserRating ?? null,
      ratingCount: app.userRatingCount ?? null,
      seller: app.sellerName,
      minimumOsVersion: app.minimumOsVersion,
      storeUrl: app.trackViewUrl,
      country: cc,
    },
  };
}

export function aiModeUrl(query, hl = "id") {
  const params = new URLSearchParams({ udm: "50", aep: "11", hl: hl || "id" });
  if (typeof query === "string" && query.trim()) params.set("q", query.trim());
  return `https://www.google.com/search?${params}`;
}

export function searchUrl(query, vertical = "web", hl = "id") {
  const q = requireText(query, "query");
  if (vertical !== "news" && !SEARCH_VERTICALS[vertical]) throw badInput(`vertical tidak dikenal: ${vertical} (web|images|videos|news)`);
  const params = new URLSearchParams({ q, hl: hl || "id" });
  if (vertical === "news") params.set("tbm", "nws");
  else params.set("udm", SEARCH_VERTICALS[vertical]);
  return `https://www.google.com/search?${params}`;
}

function sniffImage(bytes) {
  const head = bytes.subarray(0, 16);
  const ascii = String.fromCharCode(...head);
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return "jpeg";
  if (head[0] === 0x89 && ascii.slice(1, 4) === "PNG") return "png";
  if (ascii.startsWith("RIFF") && ascii.slice(8, 12) === "WEBP") return "webp";
  if (ascii.startsWith("BM")) return "bmp";
  if ((head[0] === 0x49 && head[1] === 0x49 && head[2] === 0x2a && head[3] === 0x00) || (head[0] === 0x4d && head[1] === 0x4d && head[2] === 0x00 && head[3] === 0x2a)) return "tiff";
  if (ascii.startsWith("GIF8")) return "gif";
  if (ascii.slice(4, 8) === "ftyp" && /^(avif|avis)/.test(ascii.slice(8, 12))) return "avif";
  const text = new TextDecoder().decode(bytes.subarray(0, 512)).trimStart().toLowerCase();
  if (text.startsWith("<svg") || (text.startsWith("<?xml") && text.includes("<svg"))) return "svg";
  return null;
}
async function validatedImageBlob(image, filename) {
  let bytes;
  if (image instanceof Blob) bytes = new Uint8Array(await image.arrayBuffer());
  else if (image instanceof Uint8Array) bytes = image;
  else if (image instanceof ArrayBuffer) bytes = new Uint8Array(image);
  else throw badInput("image harus Blob, Uint8Array/Buffer, atau ArrayBuffer");
  if (!bytes.byteLength) throw badInput("image kosong");
  const kind = sniffImage(bytes);
  if (!kind || !IMAGE_TYPES[kind]) throw new Error(`BAD_FORMAT: format ${kind || "tidak dikenal"} tidak didukung Lens (pakai JPG/PNG/WebP/BMP/TIFF)`);
  return new Blob([bytes], { type: IMAGE_TYPES[kind] });
}
function validateImageUrl(imageUrl) {
  const parsed = new URL(requireText(imageUrl, "imageUrl"));
  if (!["http:", "https:"].includes(parsed.protocol)) throw badInput("imageUrl harus http/https");
  const ext = parsed.pathname.split(".").pop()?.toLowerCase();
  if (["gif", "svg", "avif"].includes(ext)) throw new Error(`BAD_FORMAT: format ${ext} tidak didukung Lens (pakai JPG/PNG/WebP/BMP/TIFF)`);
  return parsed.toString();
}
function parseLensResult(location) {
  if (!location) throw new Error("LENS_NO_REDIRECT: Lens tidak mengembalikan URL hasil");
  const url = new URL(location);
  const vsdim = url.searchParams.get("vsdim");
  const [width, height] = vsdim ? vsdim.split(",").map(Number) : [null, null];
  return { resultUrl: url.toString(), vsrid: url.searchParams.get("vsrid"), fetched: Boolean(vsdim) && url.searchParams.get("lns_vfs") !== "d", width, height };
}
async function mintLens(request) {
  const res = await fetch(request.url, { ...request.init, redirect: "manual", headers: { "user-agent": UA, "accept-language": "id-ID,id;q=0.9,en;q=0.8", ...request.init?.headers } });
  if (res.status === 403 || res.status === 429) throw new Error(`LENS_GATED: HTTP ${res.status} dari Lens, kemungkinan captcha/rate limit`);
  if (![301, 302, 303, 307, 308].includes(res.status)) throw new Error(`LENS_UNEXPECTED: HTTP ${res.status} dari Lens`);
  const cookies = (res.headers.getSetCookie?.() || []).map((c) => c.split(";")[0]).join("; ");
  return { ...parseLensResult(res.headers.get("location")), location: res.headers.get("location"), cookies };
}
function publicLensResult({ location, cookies, ...rest }) {
  return rest;
}
async function lensUploadRequest(image, filename, options = {}) {
  const blob = await validatedImageBlob(image, filename);
  const form = new FormData();
  form.append("encoded_image", blob, filename);
  const params = new URLSearchParams({ stcs: String(Date.now()) });
  if (options.hl) params.set("hl", options.hl);
  if (options.query) params.set("q", options.query);
  return { url: `https://lens.google.com/v3/upload?${params}`, init: { method: "POST", body: form } };
}
function lensByUrlRequest(imageUrl, options = {}) {
  const params = new URLSearchParams({ url: validateImageUrl(imageUrl) });
  if (options.hl) params.set("hl", options.hl);
  if (options.query) params.set("q", options.query);
  return { url: `https://lens.google.com/uploadbyurl?${params}` };
}

export async function searchImageByUrl(imageUrl, options = {}) {
  return publicLensResult(await mintLens(lensByUrlRequest(imageUrl, options)));
}

export async function searchImageByUpload(image, filename = "image.jpg", options = {}) {
  return publicLensResult(await mintLens(await lensUploadRequest(image, filename, options)));
}

function bboxOf(raw) {
  const [centerX, centerY, width, height] = raw || [];
  return { centerX, centerY, width, height };
}
function wordsIn(node, out = []) {
  if (!Array.isArray(node)) return out;
  if (Array.isArray(node[0]) && typeof node[1] === "string" && typeof node[2] === "string" && Array.isArray(node[3]?.[0])) out.push({ text: node[1], separator: node[2], bbox: bboxOf(node[3][0]) });
  else node.forEach((child) => wordsIn(child, out));
  return out;
}
async function extractLensText(minted, hl) {
  const url = new URL(minted.location);
  const params = new URLSearchParams({ vsrid: url.searchParams.get("vsrid") || "", lsessionid: url.searchParams.get("lsessionid") || "", hl: hl || "id", qf: "CAI%3D", st: String(Date.now()), vpw: "1903", vph: "953", source: "lens" });
  const res = await fetch(`https://lens.google.com/qfmetadata?${params}`, { headers: { "user-agent": UA, accept: "*/*", referer: minted.location, "sec-fetch-site": "same-origin", "sec-fetch-mode": "cors", "sec-fetch-dest": "empty", ...(minted.cookies ? { cookie: minted.cookies } : {}) } });
  if (res.status === 403 || res.status === 429) throw new Error(`LENS_GATED: HTTP ${res.status} dari Lens, kemungkinan captcha/rate limit`);
  if (!res.ok) throw new Error(`LENS_UNEXPECTED: HTTP ${res.status} dari Lens`);
  const json = JSON.parse((await res.text()).replace(/^\)\]\}'\n?/, ""));
  const container = json.find((item) => Array.isArray(item) && item[0] === "fetch_query_formulation_metadata_response") || [];
  const objects = (container[1] || []).map((item) => ({ id: item[0], bbox: bboxOf(item[1]?.[0]) }));
  const language = container[2]?.[1] || null;
  const rawBlocks = container[2]?.[0]?.[0] || [];
  const blocks = rawBlocks.map((block) => wordsIn(block)).filter((words) => words.length).map((words) => ({ text: words.map((w) => w.text + w.separator).join("").trim(), words: words.map(({ separator, ...w }) => w) }));
  return { fetched: minted.fetched, width: minted.width, height: minted.height, language, text: blocks.map((b) => b.text).join("\n"), blocks, objects };
}

export async function extractImageText(image, filename = "image.jpg", options = {}) {
  const blob = await validatedImageBlob(image, filename);
  const form = new FormData();
  form.append("encoded_image", blob, filename);
  const params = new URLSearchParams({ hl: options.hl || "id", re: "av", vpw: "1903", vph: "953", ep: "gsbubb", st: String(Date.now()) });
  const minted = await mintLens({ url: `https://lens.google.com/v3/upload?${params}`, init: { method: "POST", body: form } });
  return extractLensText(minted, options.hl);
}

export async function extractImageTextByUrl(imageUrl, options = {}) {
  const minted = await mintLens(lensByUrlRequest(imageUrl, options));
  return extractLensText(minted, options.hl);
}

export function lensTabUrl(resultUrl, tab = "all") {
  if (!LENS_TABS[tab]) throw badInput(`tab tidak dikenal: ${tab} (all|visual|exact|products|videos)`);
  const url = new URL(requireText(resultUrl, "resultUrl"));
  url.searchParams.set("udm", LENS_TABS[tab]);
  return url.toString();
}

async function suggestRaw(params) {
  const res = await googleFetch(`https://suggestqueries.google.com/complete/search?${params}`);
  if (!res.ok) throw new Error(`CHROME_UNEXPECTED: HTTP ${res.status} dari suggest`);
  return res.json();
}
function suggestItems(data) {
  const texts = Array.isArray(data?.[1]) ? data[1] : [];
  const relevance = data?.[4]?.["google:suggestrelevance"] || [];
  const types = data?.[4]?.["google:suggesttype"] || [];
  return texts.map((text, index) => ({ text, relevance: relevance[index] ?? null, type: types[index] ?? null }));
}

export async function suggestByVertical(query, vertical = "videos", options = {}) {
  const q = requireText(query, "query");
  const ds = { videos: "yt", images: "i" }[vertical];
  if (!ds) throw badInput(`vertical tidak dikenal: ${vertical} (videos|images)`);
  const data = await suggestRaw(new URLSearchParams({ client: "chrome", ds, q, hl: options.hl || "id" }));
  return { query: data?.[0] ?? q, vertical, suggestions: suggestItems(data).map(({ text, relevance }) => ({ text, relevance })) };
}

export async function aiSuggest(query = "", options = {}) {
  const q = typeof query === "string" ? query.trim() : "";
  const data = await suggestRaw(new URLSearchParams({ client: "chrome-mobile-aim", q, hl: options.hl || "id" }));
  const details = data?.[4]?.["google:suggestdetail"] || [];
  const suggestions = suggestItems(data).map((item, index) => {
    let aep = null;
    try {
      const template = details[index]?.["google:suggesttemplate"];
      if (template) {
        const decoded = atob(template);
        const at = decoded.indexOf("aep");
        if (at >= 0) aep = decoded.slice(at + 5, at + 5 + decoded.charCodeAt(at + 4)) || null;
      }
    } catch {}
    return { text: item.text, relevance: item.relevance, aep };
  });
  return { query: q, suggestions };
}

async function calculatorAnswer(query, hl) {
  const data = await suggestRaw(new URLSearchParams({ client: "chrome", q: query, hl }));
  const item = suggestItems(data).find((entry) => entry.type === "CALCULATOR");
  return item ? item.text.replace(/^=\s*/, "") : null;
}

export async function calculate(expression, options = {}) {
  const expr = requireText(expression, "expression");
  const answer = await calculatorAnswer(expr, options.hl || "en");
  if (answer === null) throw new Error(`NOT_CALCULABLE: tidak ada jawaban kalkulator untuk "${expr}"`);
  const numeric = Number(answer.replace(/,/g, ""));
  return { expression: expr, resultText: answer, result: Number.isFinite(numeric) ? numeric : null };
}

export async function convertUnit(value, from, to) {
  if (typeof value !== "number" || !Number.isFinite(value)) throw badInput("value harus angka");
  const fromUnit = requireText(from, "from");
  const toUnit = requireText(to, "to");
  const answer = await calculatorAnswer(`${value} ${fromUnit} to ${toUnit}`, "en");
  if (answer === null) throw new Error(`NOT_CONVERTIBLE: konversi ${fromUnit} ke ${toUnit} tidak dikenal`);
  const match = answer.match(/^(-?[\d.,]+)\s*(.*)$/);
  return { value, from: fromUnit, to: toUnit, result: match ? Number(match[1].replace(/,/g, "")) : null, resultUnit: match?.[2] || null, resultText: answer };
}

export async function trendingSearches(geo = "ID") {
  const code = requireText(geo, "geo").toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) throw badInput("geo harus kode negara 2 huruf, contoh ID");
  const res = await googleFetch(`https://trends.google.com/trending/rss?geo=${code}`);
  if (res.status === 400) throw new Error(`BAD_GEO: geo "${code}" tidak dikenal Google Trends`);
  if (!res.ok) throw new Error(`CHROME_UNEXPECTED: HTTP ${res.status} dari Google Trends RSS`);
  const xml = await res.text();
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].map((match) => {
    const block = match[1];
    const news = [...block.matchAll(/<ht:news_item>([\s\S]*?)<\/ht:news_item>/gi)].map((entry) => ({
      title: tagText(entry[1], "ht:news_item_title"),
      url: tagText(entry[1], "ht:news_item_url"),
      source: tagText(entry[1], "ht:news_item_source"),
    }));
    return {
      title: tagText(block, "title"),
      approxTraffic: tagText(block, "ht:approx_traffic"),
      pubDate: tagText(block, "pubDate"),
      picture: tagText(block, "ht:picture"),
      pictureSource: tagText(block, "ht:picture_source"),
      news,
    };
  });
  return { geo: code, count: items.length, items };
}

export async function searchYoutubeVideos(query, options = {}) {
  const q = requireText(query, "query");
  const params = new URLSearchParams({ search_query: q, hl: options.hl || "id", gl: options.gl || "ID" });
  const res = await googleFetch(`https://www.youtube.com/results?${params}`);
  if (!res.ok) throw new Error(`CHROME_UNEXPECTED: HTTP ${res.status} dari YouTube`);
  const html = await res.text();
  const videos = [];
  const seen = new Set();
  for (const match of html.matchAll(/"videoRenderer":\{([\s\S]*?)"trackingParams"/g)) {
    const block = match[1];
    const videoId = block.match(/"videoId":"([\w-]{11})"/)?.[1];
    if (!videoId || seen.has(videoId)) continue;
    seen.add(videoId);
    const runs = (key) => {
      const found = block.match(new RegExp(`"${key}":\\{"runs":\\[\\{"text":"((?:[^"\\\\]|\\\\.)*)"`));
      return found ? JSON.parse(`"${found[1]}"`) : null;
    };
    const simple = (key) => {
      const found = block.match(new RegExp(`"${key}":\\{.*?"simpleText":"((?:[^"\\\\]|\\\\.)*)"`));
      return found ? JSON.parse(`"${found[1]}"`) : null;
    };
    videos.push({
      videoId,
      title: runs("title"),
      channel: runs("ownerText") || runs("longBylineText"),
      duration: simple("lengthText"),
      views: simple("viewCountText"),
      published: simple("publishedTimeText"),
      thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      url: `https://www.youtube.com/watch?v=${videoId}`,
    });
    if (videos.length >= (options.limit || 20)) break;
  }
  return { query: q, source: "youtube", count: videos.length, videos };
}

export async function translateText(text, options = {}) {
  const q = requireText(text, "text");
  const from = requireText(options.from || "en", "from");
  const to = requireText(options.to || "id", "to");
  const langs = await translateLanguages();
  if (!langs.source[from] && from !== "auto") throw new Error(`BAD_LANG: bahasa sumber "${from}" tidak dikenal`);
  if (!langs.target[to]) throw new Error(`BAD_LANG: bahasa target "${to}" tidak dikenal`);
  const params = new URLSearchParams({ client: "dict-chrome-ex", sl: from, tl: to, q });
  const res = await googleFetch(`https://clients5.google.com/translate_a/t?${params}`);
  if (!res.ok) throw new Error(`CHROME_UNEXPECTED: HTTP ${res.status} dari Translate`);
  const data = await res.json();
  const translated = Array.isArray(data) ? data[0] : null;
  if (typeof translated !== "string") throw new Error("CHROME_UNEXPECTED: bentuk respons Translate tidak dikenal");
  return { text: translated, source: q, from, to };
}

export async function translateImageText(image, filename = "image.jpg", options = {}) {
  const ocr = await extractImageText(image, filename, options);
  const target = options.target || "id";
  const translation = ocr.text && ocr.language ? (await translateText(ocr.text, { from: ocr.language, to: target })).text : null;
  return { ...ocr, translation, target };
}

export async function translateImageTextByUrl(imageUrl, options = {}) {
  const ocr = await extractImageTextByUrl(imageUrl, options);
  const target = options.target || "id";
  const translation = ocr.text && ocr.language ? (await translateText(ocr.text, { from: ocr.language, to: target })).text : null;
  return { ...ocr, translation, target };
}

export function lensQueryUrl(resultUrl, query) {
  const url = new URL(requireText(resultUrl, "resultUrl"));
  url.searchParams.set("q", requireText(query, "query"));
  url.searchParams.set("udm", "24");
  url.searchParams.set("lns_mode", "mu");
  return url.toString();
}

export async function variationsSeed(options = {}) {
  const params = new URLSearchParams({ osname: options.osname || "android", channel: options.channel || "stable", milestone: String(options.milestone || 159) });
  const res = await googleFetch(`https://clientservices.googleapis.com/chrome-variations/seed?${params}`);
  if (!res.ok) throw new Error(`CHROME_UNEXPECTED: HTTP ${res.status} dari variations seed`);
  const seed = new Uint8Array(await res.arrayBuffer());
  return { size: seed.byteLength, signed: Boolean(res.headers.get("x-seed-signature")), seed };
}

export default { suggest, searchNews, topNews, translateLanguages, tts, appInfo, aiModeUrl, searchUrl, searchImageByUrl, searchImageByUpload, extractImageText, extractImageTextByUrl, lensTabUrl, suggestByVertical, aiSuggest, calculate, convertUnit, trendingSearches, searchYoutubeVideos, translateText, translateImageText, translateImageTextByUrl, lensQueryUrl, variationsSeed };
