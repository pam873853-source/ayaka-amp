// FILE HASIL BUILD dari folder /router (Ayaka Motion Rest Api | ayakasync-am.my.id ©Ayaka). Jangan diedit langsung, edit file .ts lalu jalankan: npm run build:routers
import { createRequire as __ayakaCreateRequire } from 'module';
const require = __ayakaCreateRequire(import.meta.url);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// router/scrapr/tiktok/snaptik/index.js
var require_snaptik = __commonJS({
  "router/scrapr/tiktok/snaptik/index.js"(exports, module) {
    var axios7 = __require("axios");
    var crypto5 = __require("crypto");
    var salt = "sn4pt1k_v3r1fy2026";
    var userAgents = [
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:125.0) Gecko/20100101 Firefox/125.0",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4.1 Safari/605.1.15"
    ];
    function sha256(text) {
      return crypto5.createHash("sha256").update(text).digest();
    }
    function decryptAes(id, encryptedBase64) {
      const data = Buffer.from(encryptedBase64, "base64");
      const iv = data.subarray(0, 16);
      const encrypted = data.subarray(16);
      const keySource = salt + ":" + id;
      const key = sha256(keySource);
      const decipher = crypto5.createDecipheriv("aes-256-cbc", key, iv);
      let decrypted = decipher.update(encrypted);
      decrypted = Buffer.concat([decrypted, decipher.final()]);
      return decrypted.toString("utf8");
    }
    function solveChallenge(challenge) {
      switch (challenge.t) {
        case "b":
          return (challenge.a ^ challenge.b) >> challenge.s & 255;
        case "r":
          return challenge.n.reduce((m, f) => m + f, 0) * 2 + 1;
        case "c":
          return challenge.w.charCodeAt(challenge.i) * challenge.m;
        case "m":
          return (challenge.a + challenge.b) % 100 * challenge.c;
        case "n":
          return challenge.a * challenge.b + challenge.b * challenge.c + challenge.c * challenge.a - challenge.a;
        default:
          throw new Error("Unknown challenge type: " + challenge.t);
      }
    }
    async function scrape(url) {
      try {
        const cleanUrl = url.trim().replace(
          /^(?:https?:\/\/)?(?:www\.)?tt\.site\/(?:t\/)?/i,
          "https://vt.tiktok.com/"
        );
        const userAgent2 = userAgents[Math.floor(Math.random() * userAgents.length)];
        const client = axios7.create({
          baseURL: "https://snaptik.app",
          timeout: 4e3,
          headers: {
            "User-Agent": userAgent2,
            Referer: "https://snaptik.app/",
            Origin: "https://snaptik.app"
          }
        });
        const resToken = await client.post(
          "/api/token",
          {},
          {
            headers: {
              "X-Requested-With": "XMLHttpRequest",
              "Content-Type": "application/json"
            }
          }
        );
        if (!resToken.data || !resToken.data.id || !resToken.data.p) {
          throw new Error("Failed to retrieve token from SnapTik API.");
        }
        const { id, p } = resToken.data;
        const decryptedJson = decryptAes(id, p);
        const challenge = JSON.parse(decryptedJson);
        const _e = challenge._e;
        const _h = challenge._h;
        delete challenge._e;
        delete challenge._h;
        const challengeResult = solveChallenge(challenge);
        const xVerify = `${id}:${challengeResult}:${_e}:${_h}`;
        const resExtract = await client.get(
          `/api/extract?url=${encodeURIComponent(cleanUrl)}`,
          {
            headers: {
              "X-Requested-With": "XMLHttpRequest",
              "X-Verify": xVerify
            }
          }
        );
        if (!resExtract.data || !resExtract.data.success || !resExtract.data.data) {
          throw new Error(
            resExtract.data.message || "Failed to extract download details from SnapTik API."
          );
        }
        const info = resExtract.data.data;
        const downloads = [];
        if (info.downloadUrl) {
          downloads.push({
            type: "mp4",
            quality: "Normal",
            url: info.downloadUrl
          });
        }
        if (info.hdDownloadUrl) {
          const hdUrl = info.hdDownloadUrl.startsWith("http") ? info.hdDownloadUrl : "https://snaptik.app" + info.hdDownloadUrl;
          downloads.push({
            type: "mp4",
            quality: "HD",
            url: hdUrl
          });
        }
        return {
          status: true,
          result: {
            title: info.title || "TikTok Video",
            thumbnail: info.thumbnail || "",
            type: info.type || "video",
            author: info.author || {},
            stats: info.stats || {},
            downloads
          }
        };
      } catch (error) {
        return {
          status: false,
          message: error.message
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/tiktok/ssstik/index.js
var require_ssstik = __commonJS({
  "router/scrapr/tiktok/ssstik/index.js"(exports, module) {
    var axios7 = __require("axios");
    var cheerio4 = __require("cheerio");
    var baseUrl = "https://ssstik.io";
    var regexTiktokUrl = /https:\/\/(?:(?:m|www|vm|vt|lite)?\.?tiktok\.com\/((?:.*\b(?:(?:usr|v|embed|user|video|photo)\/|\?shareId=|\&item_id=)(\d+))|\w+)|(?:www\.)?tt\.site\/(?:t\/)?[a-zA-Z0-9_-]+)/;
    var regexSsstikToken = /s_tt\s*=\s*'([^']+)'/;
    var userAgents = [
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:125.0) Gecko/20100101 Firefox/125.0",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4.1 Safari/605.1.15"
    ];
    var extractToken = async (client) => {
      try {
        let { data: html } = await client.get("/");
        let matchedToken = html.match(regexSsstikToken);
        if (matchedToken && matchedToken.length > 1) {
          return matchedToken[1];
        } else {
          throw new Error("Can't find session token on ssstik.");
        }
      } catch (error) {
        throw new Error(
          "Something went wrong while fetching token: " + error.message
        );
      }
    };
    async function scrape(url) {
      try {
        const cleanUrl = url.trim().replace(
          /^(?:https?:\/\/)?(?:www\.)?tt\.site\/(?:t\/)?/i,
          "https://vt.tiktok.com/"
        );
        if (!regexTiktokUrl.test(cleanUrl)) {
          throw new Error("Must be a valid tiktok url.");
        }
        const userAgent2 = userAgents[Math.floor(Math.random() * userAgents.length)];
        const client = axios7.create({
          baseURL: baseUrl,
          headers: {
            "User-Agent": userAgent2,
            Referer: "https://ssstik.io/id",
            Origin: "https://ssstik.io"
          }
        });
        let token = await extractToken(client);
        const formData = new URLSearchParams();
        formData.append("id", cleanUrl);
        formData.append("locale", "id");
        formData.append("tt", token);
        let { data: html } = await client.post("/abc?url=dl", formData.toString(), {
          headers: {
            "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
            "HX-Request": "true",
            "HX-Trigger": "submit",
            "HX-Target": "target"
          }
        });
        let $ = cheerio4.load(html);
        if ($("div.math-inline").length > 0 || html.includes("Please paste a valid link") || html.includes("Error")) {
          throw new Error("Invalid link or failed to fetch data.");
        }
        let title = $("p.maintext").text().trim() || $("h2").text().trim();
        let author = $("h2").text().trim();
        let avatarUrl = $("img.result_author").attr("src");
        let isPhoto = false;
        let downloads = [];
        if ($("ul.splide__list").length > 0 || $("a.slide").length > 0 || $("a.download_slide").length > 0) {
          isPhoto = true;
          $("a.slide, a.download_slide").each((i, el) => {
            let href = $(el).attr("href");
            if (href) {
              downloads.push({ type: "photo", url: href });
            }
          });
          let musicUrl = $("a.music").attr("href");
          if (musicUrl) {
            downloads.push({ type: "music", url: musicUrl });
          }
        } else {
          $("a").each((i, el) => {
            let href = $(el).attr("href");
            let text = $(el).text().trim().toLowerCase();
            if (href && href !== "/" && !href.includes("snaptik")) {
              if ($(el).hasClass("without_watermark") || text.includes("tanpa tanda air") || text.includes("without watermark")) {
                downloads.push({ type: "video", url: href });
              } else if ($(el).hasClass("music") || text.includes("mp3") || text.includes("music")) {
                downloads.push({ type: "music", url: href });
              }
            }
          });
          if (downloads.length === 0) {
            $("a.pure-button").each((i, el) => {
              let href = $(el).attr("href");
              if (href && href.includes("dl=")) {
                downloads.push({ type: "video", url: href });
              }
            });
          }
        }
        return {
          status: true,
          result: {
            title: title || "TikTok Content",
            author: author || "Unknown",
            thumbnail: avatarUrl || "",
            type: isPhoto ? "photo" : "video",
            downloads
          }
        };
      } catch (error) {
        return {
          status: false,
          message: error.message
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/tiktok/tiktokio/index.js
var require_tiktokio = __commonJS({
  "router/scrapr/tiktok/tiktokio/index.js"(exports, module) {
    var axios7 = __require("axios");
    var cheerio4 = __require("cheerio");
    var baseUrl = "https://tiktokio.com";
    var regexTiktokUrl = /https:\/\/(?:(?:m|www|vm|vt|lite)?\.?tiktok\.com\/((?:.*\b(?:(?:usr|v|embed|user|video|photo)\/|\?shareId=|\&item_id=)(\d+))|\w+)|(?:www\.)?tt\.site\/(?:t\/)?[a-zA-Z0-9_-]+)/;
    var userAgents = [
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:125.0) Gecko/20100101 Firefox/125.0",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4.1 Safari/605.1.15"
    ];
    async function scrape(url) {
      try {
        const cleanUrl = url.trim().split("?")[0].replace(
          /^(?:https?:\/\/)?(?:www\.)?tt\.site\/(?:t\/)?/i,
          "https://vt.tiktok.com/"
        );
        if (!regexTiktokUrl.test(cleanUrl)) {
          throw new Error("Must be a valid tiktok url.");
        }
        const userAgent2 = userAgents[Math.floor(Math.random() * userAgents.length)];
        const client = axios7.create({
          baseURL: baseUrl,
          headers: {
            "User-Agent": userAgent2,
            "Content-Type": "application/json",
            Origin: baseUrl,
            Referer: baseUrl + "/"
          }
        });
        const response = await client.post("/api/v1/tk/html", {
          vid: cleanUrl,
          prefix: "tiktokio.com"
        });
        const html = response.data;
        if (!html || html.includes("Please paste a valid link") || html.includes("Error")) {
          throw new Error("Invalid link or failed to fetch data from tiktokio.");
        }
        const $ = cheerio4.load(html);
        const title = $(".video-info h3").text().trim() || $("h3").text().trim() || "TikTok Content";
        const thumbnail = $(".video-info img").attr("src") || $("img").attr("src") || "";
        const authorMatch = cleanUrl.match(/@([^\/]+)/);
        const author = authorMatch ? authorMatch[1] : "Unknown";
        let isPhoto = false;
        let downloads = [];
        const isSlideshow = $(".images-grid").length > 0 || $(".image-item").length > 0;
        if (isSlideshow) {
          isPhoto = true;
          $(".image-item").each((i, el) => {
            let href = $(el).find("a").attr("href");
            if (!href) {
              href = $(el).find("img").attr("src");
            }
            if (href) {
              downloads.push({ type: "photo", url: href });
            }
          });
          const musicUrl = $(
            "a.download-btn-purple, a:contains('Mp3'), a:contains('music')"
          ).attr("href");
          if (musicUrl) {
            downloads.push({ type: "music", url: musicUrl });
          }
        } else {
          $("a.download-btn").each((i, el) => {
            const href = $(el).attr("href");
            const text = $(el).text().trim().toLowerCase();
            if (href && href !== "#") {
              if (text.includes("without watermark") || $(el).hasClass("download-btn-blue") || $(el).hasClass("download-btn-green")) {
                const isHd = text.includes("hd") || $(el).hasClass("download-btn-blue");
                downloads.push({
                  type: "video",
                  quality: isHd ? "1080p" : "720p",
                  url: href
                });
              } else if (text.includes("mp3") || text.includes("music") || $(el).hasClass("download-btn-purple")) {
                downloads.push({ type: "audio", quality: "MP3", url: href });
              }
            }
          });
        }
        if (downloads.length === 0) {
          throw new Error("No download links found.");
        }
        return {
          status: true,
          result: {
            title,
            author,
            thumbnail,
            type: isPhoto ? "photo" : "video",
            downloads
          }
        };
      } catch (error) {
        return {
          status: false,
          message: error.message
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/tiktok/tikdownloader/index.js
var require_tikdownloader = __commonJS({
  "router/scrapr/tiktok/tikdownloader/index.js"(exports, module) {
    var axios7 = __require("axios");
    var cheerio4 = __require("cheerio");
    var { execFile } = __require("child_process");
    function fetchWithCurl(url, options = {}) {
      return new Promise((resolve, reject) => {
        const args = ["--http1.1", "-s", "-X", options.method || "GET", url];
        if (options.headers) {
          for (const [k, v] of Object.entries(options.headers)) {
            args.push("-H", `${k}: ${v}`);
          }
        }
        if (options.data) {
          args.push("--data", options.data);
        }
        execFile(
          "curl",
          args,
          { maxBuffer: 10 * 1024 * 1024, timeout: 15e3 },
          (err, stdout) => {
            if (err) return reject(err);
            try {
              const json = JSON.parse(stdout);
              resolve(json);
            } catch (_) {
              resolve(stdout);
            }
          }
        );
      });
    }
    async function scrape(url) {
      try {
        const cleanUrl = url.trim().split("?")[0].replace(
          /^(?:https?:\/\/)?(?:www\.)?tt\.site\/(?:t\/)?/i,
          "https://vt.tiktok.com/"
        );
        const regex = /https:\/\/(?:(?:m|www|vm|vt|lite)?\.?tiktok\.com\/((?:.*\b(?:(?:usr|v|embed|user|video|photo)\/|\?shareId=|\&item_id=)(\d+))|\w+)|(?:www\.)?tt\.site\/(?:t\/)?[a-zA-Z0-9_-]+)/;
        if (!regex.test(cleanUrl)) {
          throw new Error("Must be a valid TikTok URL.");
        }
        const payload = `q=${encodeURIComponent(cleanUrl)}&vt=id`;
        const headers2 = {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
          "X-Requested-With": "XMLHttpRequest",
          Origin: "https://tikdownloader.io",
          Referer: "https://tikdownloader.io/id"
        };
        let json;
        try {
          const { data: res } = await axios7.post(
            "https://tikdownloader.io/api/ajaxSearch",
            payload,
            { headers: headers2, timeout: 8e3 }
          );
          json = typeof res === "string" ? JSON.parse(res) : res;
          if (typeof res === "string" && res.trim().startsWith("<")) {
            throw new Error("Cloudflare challenge");
          }
        } catch (_) {
          const res = await fetchWithCurl(
            "https://tikdownloader.io/api/ajaxSearch",
            {
              method: "POST",
              headers: headers2,
              data: payload
            }
          );
          json = typeof res === "string" ? JSON.parse(res) : res;
        }
        if (!json || json.status !== "ok" || !json.data) {
          throw new Error(json?.msg || "TikDownloader extraction failed.");
        }
        const $ = cheerio4.load(json.data);
        const title = $(".clearfix h3").first().text().trim() || $("h3").first().text().trim() || "TikTok Content";
        const thumbnail = $(".image-tik img").first().attr("src") || $("img").first().attr("src") || "";
        const downloads = [];
        $("a.tik-button-dl").each((_, el) => {
          const href = $(el).attr("href");
          if (!href) return;
          const text = $(el).text().trim().toLowerCase();
          if (text.includes("mp4 hd") || text.includes("hd")) {
            downloads.push({ quality: "1080p", type: "video", url: href });
          } else if (text.includes("mp4 [1]") || text.includes("without watermark") || text.includes("mp4")) {
            downloads.push({ quality: "720p", type: "video", url: href });
          } else if (text.includes("mp4 [2]")) {
            downloads.push({
              quality: "720p",
              type: "video",
              url: href,
              isMirror: true
            });
          } else if (text.includes("mp3") || text.includes("audio")) {
            downloads.push({ quality: "MP3", type: "audio", url: href });
          } else if (text.includes("photo") || text.includes("image")) {
            downloads.push({ quality: "photo", type: "photo", url: href });
          }
        });
        $(".image-item img, .photo-item img").each((_, el) => {
          const src = $(el).attr("src");
          if (src && !downloads.some((d) => d.url === src)) {
            downloads.push({ quality: "photo", type: "photo", url: src });
          }
        });
        if (downloads.length === 0) {
          throw new Error("No download links found from TikDownloader.");
        }
        const authorMatch = cleanUrl.match(/@([^\/]+)/);
        const author = authorMatch ? authorMatch[1] : "TikTok User";
        return {
          status: true,
          result: {
            title,
            author: { name: author },
            thumbnail,
            type: downloads.some((d) => d.type === "photo") ? "photo" : "video",
            downloads
          }
        };
      } catch (err) {
        return {
          status: false,
          message: err.message || "Failed to scrape TikTok via TikDownloader."
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/instagram/direct/index.js
var require_direct = __commonJS({
  "router/scrapr/instagram/direct/index.js"(exports, module) {
    var axios7 = __require("axios");
    var SAFARI_MOBILE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 16_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.5 Mobile/15E148 Safari/604.1";
    async function scrape(url) {
      try {
        const cleanUrlMatch = url.match(/https?:\/\/[^\s]+/i);
        const cleanUrl = cleanUrlMatch ? cleanUrlMatch[0].split("?")[0] : url.split("?")[0];
        const shortcodeMatch = cleanUrl.match(/(?:p|reel|reels|tv)\/([A-Za-z0-9_-]+)/i);
        if (!shortcodeMatch) {
          throw new Error("Must be a valid Instagram post, reel, or TV URL.");
        }
        const shortcode = shortcodeMatch[1];
        const embedUrl = `https://www.instagram.com/p/${shortcode}/embed/captioned/`;
        const res = await axios7.get(embedUrl, {
          headers: {
            "User-Agent": SAFARI_MOBILE_UA,
            Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9"
          },
          timeout: 1e4
        });
        const htmlText = typeof res.data === "string" ? res.data : String(res.data);
        const unescaped = htmlText.replace(/\\"/g, '"').replace(/\\\\/g, "\\");
        const idx = unescaped.indexOf('"shortcode_media":');
        if (idx === -1) {
          throw new Error("Could not find media in Instagram embed response.");
        }
        const start = idx + '"shortcode_media":'.length;
        let depth = 0;
        let end = -1;
        for (let i = start; i < unescaped.length; i++) {
          const char = unescaped[i];
          if (char === "{") depth++;
          else if (char === "}") {
            depth--;
            if (depth === 0) {
              end = i + 1;
              break;
            }
          }
        }
        if (end === -1) {
          throw new Error("Failed to parse Instagram media JSON tree.");
        }
        const rawJson = unescaped.slice(start, end);
        const media = JSON.parse(rawJson);
        const caption = media.edge_media_to_caption?.edges?.[0]?.node?.text || `Instagram ${media.is_video ? "Video" : "Photo"} (${shortcode})`;
        const downloads = [];
        if (media.edge_sidecar_to_children?.edges?.length) {
          media.edge_sidecar_to_children.edges.forEach((edge, i) => {
            const n = edge.node;
            const mediaUrl = n.video_url || n.display_url;
            if (mediaUrl) {
              downloads.push({
                type: n.is_video ? "video" : "image",
                quality: n.is_video ? "HD" : `Photo ${i + 1}`,
                url: mediaUrl
              });
            }
          });
        } else {
          const mediaUrl = media.video_url || media.display_url;
          if (mediaUrl) {
            downloads.push({
              type: media.is_video ? "video" : "image",
              quality: "HD",
              url: mediaUrl
            });
          }
        }
        if (downloads.length === 0) {
          throw new Error("No download links found from Instagram media.");
        }
        const thumbnail = media.display_url || downloads[0].url;
        return {
          status: true,
          result: {
            title: caption.slice(0, 90),
            thumbnail,
            type: media.is_video ? "video" : "image",
            author: {
              name: media.owner?.full_name || media.owner?.username || "Instagram Creator",
              username: media.owner?.username ? `@${media.owner.username}` : ""
            },
            downloads
          }
        };
      } catch (error) {
        return {
          status: false,
          message: error.message
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/instagram/snapsave/index.js
var require_snapsave = __commonJS({
  "router/scrapr/instagram/snapsave/index.js"(exports, module) {
    var axios7 = __require("axios");
    var cheerio4 = __require("cheerio");
    var CHROME_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
    var fastdlTokenCache = { exp: "", token: "", timestamp: 0 };
    async function getFastDLToken() {
      const now = Date.now();
      if (fastdlTokenCache.token && now - fastdlTokenCache.timestamp < 10 * 60 * 1e3) {
        return fastdlTokenCache;
      }
      try {
        const res = await axios7.get("https://fastdl.to/en", {
          headers: { "User-Agent": CHROME_UA },
          timeout: 8e3
        });
        const html = typeof res?.data === "string" ? res.data : String(res?.data || "");
        const expMatch = html.match(/k_exp\s*=\s*["']([^"']+)["']/);
        const tokenMatch = html.match(/k_token\s*=\s*["']([^"']+)["']/);
        if (expMatch && tokenMatch) {
          fastdlTokenCache = {
            exp: expMatch[1],
            token: tokenMatch[1],
            timestamp: now
          };
          return fastdlTokenCache;
        }
      } catch (_) {
      }
      return null;
    }
    function cleanUrlString(input) {
      if (!input) return null;
      let raw = input.trim().replace(/^["'\\]+|["'\\]+$/g, "");
      if (raw.startsWith("//")) raw = "https:" + raw;
      return raw.startsWith("http") ? raw : null;
    }
    function checkIsVideo(href, text, title) {
      const upper = (text + " " + title).toUpperCase();
      if (upper.includes("VIDEO") || upper.includes("MP4") || upper.includes("REEL") || upper.includes("ICON-DLVIDEO")) {
        return true;
      }
      if (upper.includes("PHOTO") || upper.includes("IMAGE") || upper.includes("ICON-DLIMAGE")) {
        return false;
      }
      try {
        const match = href.match(/token=([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)/);
        if (match) {
          const payloadB64 = match[1].split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
          const decoded = Buffer.from(payloadB64, "base64").toString("utf-8");
          if (/\.(mp4|mov|webm|mkv)(\?|"|$)/i.test(decoded)) return true;
          if (/\.(jpe?g|png|webp)(\?|"|$)/i.test(decoded)) return false;
        }
      } catch (_) {
      }
      return /\.(mp4|mov|webm)(\?|$)/i.test(href);
    }
    async function scrape(url) {
      try {
        const cleanUrl = url.trim().split("?")[0];
        try {
          const tokenData = await getFastDLToken();
          const payload = new URLSearchParams({
            q: cleanUrl,
            vt: "reel",
            t: "media",
            lang: "en",
            v: "v2",
            ...tokenData ? { k_exp: tokenData.exp, k_token: tokenData.token } : {}
          });
          const res2 = await axios7.post(
            "https://fastdl.to/api/ajaxSearch",
            payload.toString(),
            {
              headers: {
                "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                "User-Agent": CHROME_UA,
                "X-Requested-With": "XMLHttpRequest",
                Origin: "https://fastdl.to",
                Referer: "https://fastdl.to/en"
              },
              timeout: 12e3
            }
          );
          const raw = res2.data;
          const html = typeof raw === "object" ? raw?.data || "" : raw || "";
          if (html) {
            const $ = cheerio4.load(html);
            const downloads = [];
            const seen = /* @__PURE__ */ new Set();
            let thumbnail = "";
            $(".download-box > li, .download-items, .col-sm-4, .card").each((_, item) => {
              const thumb = cleanUrlString($(item).find("img").attr("data-src")) || cleanUrlString($(item).find("img").attr("src")) || "";
              if (thumb && !thumbnail) thumbnail = thumb;
              $(item).find("a.abutton, a.btn, a[href*='snapcdn'], a[href*='rapidcdn'], a[href*='cdninstagram'], a[href*='fbcdn'], a[href^='http']").each((_2, a) => {
                const href = cleanUrlString($(a).attr("href"));
                if (!href || href.includes("fastdl.to") || href.includes("snapsave.app") || href.includes("play.google.com") || seen.has(href)) {
                  return;
                }
                seen.add(href);
                const text = $(a).text().trim();
                const isVideo = checkIsVideo(href, text, $(a).attr("title") || "");
                downloads.push({
                  quality: isVideo ? "video" : "photo",
                  type: isVideo ? "video" : "photo",
                  url: href,
                  thumbnail: thumb || void 0
                });
              });
            });
            if (downloads.length > 0) {
              const title = $(".download-items__title, .card-title, .caption, h3").first().text().trim() || "Instagram Media";
              return {
                status: true,
                result: {
                  title,
                  thumbnail: thumbnail || downloads[0].thumbnail || downloads[0].url,
                  type: downloads.some((d) => d.type === "video") ? "video" : "photo",
                  downloads
                }
              };
            }
          } else if (raw?.mess) {
            const cleanMsg = String(raw.mess).replace(/<[^>]+>/g, "").trim();
            return {
              status: false,
              message: cleanMsg || "SnapSave reported an error."
            };
          }
        } catch (_) {
        }
        const headers2 = {
          "User-Agent": CHROME_UA,
          "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
          "X-Requested-With": "XMLHttpRequest",
          Origin: "https://snapsave.app",
          Referer: "https://snapsave.app/"
        };
        const res = await axios7.post(
          "https://snapsave.app/action.php",
          `url=${encodeURIComponent(cleanUrl)}`,
          { headers: headers2, timeout: 8e3 }
        );
        let htmlContent = "";
        const rawData = res.data;
        if (typeof rawData === "string") {
          try {
            const codeToRun = rawData.replace(/\beval\s*\(\s*function/g, "(function");
            const unpackedScript = (0, eval)(codeToRun);
            const idxDouble = unpackedScript.indexOf('innerHTML = "');
            if (idxDouble !== -1) {
              const start = idxDouble + 'innerHTML = "'.length;
              const end = unpackedScript.lastIndexOf('";');
              if (end > start) {
                htmlContent = (0, eval)('"' + unpackedScript.slice(start, end) + '"');
              }
            }
          } catch (_) {
          }
        }
        if (htmlContent) {
          const $ = cheerio4.load(htmlContent);
          const downloads = [];
          const seen = /* @__PURE__ */ new Set();
          $("a[href^='http'], a[href*='rapidcdn'], a[href*='snapcdn']").each((_, a) => {
            const href = cleanUrlString($(a).attr("href"));
            if (href && !href.includes("snapsave.app") && !href.includes("play.google.com") && !seen.has(href)) {
              seen.add(href);
              const isPhoto = href.includes("/image");
              downloads.push({
                quality: isPhoto ? "photo" : "HD",
                type: isPhoto ? "photo" : "video",
                url: href
              });
            }
          });
          if (downloads.length > 0) {
            return {
              status: true,
              result: {
                title: "Instagram Media",
                thumbnail: downloads[0].url,
                type: downloads.some((d) => d.type === "video") ? "video" : "photo",
                downloads
              }
            };
          }
        }
        throw new Error("No download links found from SnapSave.");
      } catch (err) {
        return {
          status: false,
          message: err.message || "Failed to scrape Instagram via SnapSave."
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/instagram/indown/index.js
var require_indown = __commonJS({
  "router/scrapr/instagram/indown/index.js"(exports, module) {
    var axios7 = __require("axios");
    var cheerio4 = __require("cheerio");
    async function scrape(url) {
      try {
        const cleanUrl = url.split("?")[0];
        const payload = new URLSearchParams();
        payload.append("q", cleanUrl);
        payload.append("vt", "reel");
        payload.append("t", "media");
        payload.append("lang", "en");
        payload.append("v", "v2");
        const res = await axios7.post("https://indown.net/api/ajaxSearch", payload.toString(), {
          headers: {
            "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
            "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "X-Requested-With": "XMLHttpRequest",
            Origin: "https://indown.net",
            Referer: "https://indown.net/"
          },
          timeout: 15e3
        });
        const json = typeof res.data === "string" ? JSON.parse(res.data) : res.data;
        if (!json || json.status !== "ok" || !json.data) {
          throw new Error(json?.mess?.replace(/<[^>]+>/g, "").trim() || "Failed to process Instagram URL on indown.net");
        }
        const $ = cheerio4.load(json.data);
        const downloads = [];
        let thumbnail = null;
        const checkIsVideo = (href, text, title) => {
          const upper = (text + " " + title).toUpperCase();
          if (upper.includes("VIDEO") || upper.includes("MP4") || upper.includes("REEL")) return true;
          if (upper.includes("PHOTO") || upper.includes("IMAGE")) return false;
          try {
            const match = href.match(/token=([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)/);
            if (match) {
              const payloadB64 = match[1].split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
              const decoded = Buffer.from(payloadB64, "base64").toString("utf-8");
              if (/\.(mp4|mov|webm|mkv)(\?|"|$)/i.test(decoded)) return true;
              if (/\.(jpe?g|png|webp)(\?|"|$)/i.test(decoded)) return false;
            }
          } catch (_) {
          }
          return /\.(mp4|mov|webm)(\?|$)/i.test(href);
        };
        $(".download-items").each((_, el) => {
          const thumb = $(el).find("img").attr("src");
          if (thumb && !thumbnail) thumbnail = thumb;
          $(el).find("a[href*='download'], a.abutton, a.btn, a[href*='snapcdn'], a[href*='rapidcdn'], a[href*='cdninstagram']").each((_2, a) => {
            const href = $(a).attr("href");
            if (href && href.startsWith("http") && !downloads.some((d) => d.url === href)) {
              const text = $(a).text().trim();
              const title = $(a).attr("title") || "";
              const isVideo = checkIsVideo(href, text, title);
              downloads.push({
                type: isVideo ? "video" : "image",
                url: href,
                thumbnail: thumb || href
              });
            }
          });
        });
        if (downloads.length === 0) {
          throw new Error("No media links found. The post might be private or unavailable.");
        }
        return {
          status: true,
          result: {
            title: "Instagram Media",
            thumbnail: thumbnail || downloads[0].thumbnail,
            downloads
          }
        };
      } catch (e) {
        return {
          status: false,
          message: e.message
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/twitter/direct/index.js
var require_direct2 = __commonJS({
  "router/scrapr/twitter/direct/index.js"(exports, module) {
    var axios7 = __require("axios");
    async function scrape(url) {
      try {
        const idMatch = url.match(/status(?:es)?\/(\d+)/i);
        if (!idMatch) {
          throw new Error("Must be a valid Twitter/X post URL.");
        }
        const tweetId = idMatch[1];
        const res = await axios7.get(`https://api.fxtwitter.com/status/${tweetId}`, {
          headers: { "User-Agent": "Mozilla/5.0" },
          timeout: 1e4
        });
        if (res.data?.code !== 200 || !res.data?.tweet) {
          throw new Error(res.data?.message || "Failed to fetch tweet details.");
        }
        const tweet = res.data.tweet;
        const author = tweet.author?.name || tweet.author?.screen_name || "Twitter User";
        const text = tweet.text || "";
        const title = text.replace(/https:\/\/t\.co\/\S+/g, "").trim() || `${author}'s Tweet`;
        const downloads = [];
        if (tweet.media?.videos?.length) {
          tweet.media.videos.forEach((v) => {
            downloads.push({
              type: "video",
              quality: `${v.width || ""}x${v.height || ""}`.trim() || "HD",
              url: v.url
            });
          });
        }
        if (tweet.media?.photos?.length) {
          tweet.media.photos.forEach((p, idx) => {
            downloads.push({
              type: "image",
              quality: `Photo ${idx + 1}`,
              url: p.url
            });
          });
        }
        if (downloads.length === 0 && tweet.media?.all?.length) {
          tweet.media.all.forEach((m, idx) => {
            downloads.push({
              type: m.type === "photo" ? "image" : "video",
              quality: `Media ${idx + 1}`,
              url: m.url
            });
          });
        }
        if (downloads.length === 0) {
          throw new Error("No media found in this tweet.");
        }
        const thumbnail = tweet.media?.videos?.[0]?.thumbnail_url || tweet.media?.photos?.[0]?.url || downloads[0].url;
        return {
          status: true,
          result: {
            title: title.slice(0, 90),
            thumbnail,
            type: downloads.some((d) => d.type === "video") ? "video" : "image",
            author: {
              name: author,
              username: tweet.author?.screen_name ? `@${tweet.author.screen_name}` : ""
            },
            downloads
          }
        };
      } catch (error) {
        return {
          status: false,
          message: error.message
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/twitter/savetwt/index.js
var require_savetwt = __commonJS({
  "router/scrapr/twitter/savetwt/index.js"(exports, module) {
    var axios7 = __require("axios");
    var cheerio4 = __require("cheerio");
    var direct = require_direct2().scrape;
    async function scrape(url) {
      try {
        const cleanUrl = url.trim().split("?")[0];
        const twitterUrl = cleanUrl.replace(
          /https:\/\/(?:fixupx|fxtwitter|vxtwitter|nitter)\.com/g,
          "https://x.com"
        );
        const ua = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36";
        const r1 = await axios7.get("https://savetwt.com/", {
          headers: {
            "User-Agent": ua,
            Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"
          },
          timeout: 8e3
        });
        const cookies1 = (r1.headers["set-cookie"] || []).map((c) => c.split(";")[0]).join("; ");
        const $1 = cheerio4.load(r1.data);
        const csrf = $1('input[name="_token"]').val() || $1('meta[name="csrf-token"]').attr("content");
        if (!csrf) {
          throw new Error("Could not extract CSRF token from SaveTWT.");
        }
        const { data: postJson2, headers: postHeaders } = await axios7.post(
          "https://savetwt.com/download",
          new URLSearchParams({
            _token: csrf,
            return_locale: "en",
            url: twitterUrl
          }).toString(),
          {
            headers: {
              Cookie: cookies1,
              "Content-Type": "application/x-www-form-urlencoded",
              Accept: "application/json",
              "X-Requested-With": "XMLHttpRequest",
              "User-Agent": ua,
              Referer: "https://savetwt.com/",
              Origin: "https://savetwt.com"
            },
            timeout: 1e4
          }
        );
        if (!postJson2 || !postJson2.redirect) {
          throw new Error(
            postJson2?.message || "SaveTWT did not return a valid download redirect."
          );
        }
        let redirectUrl = postJson2.redirect;
        if (redirectUrl.startsWith("/")) {
          redirectUrl = "https://savetwt.com" + redirectUrl;
        }
        const cookies2 = (postHeaders["set-cookie"] || []).map((c) => c.split(";")[0]).join("; ");
        const sessionCookies = [cookies1, cookies2].filter(Boolean).join("; ");
        const r3 = await axios7.get(redirectUrl, {
          headers: {
            Cookie: sessionCookies || cookies1,
            "User-Agent": ua,
            Referer: "https://savetwt.com/"
          },
          timeout: 15e3
        });
        const $3 = cheerio4.load(r3.data);
        const downloads = [];
        $3("table tr, .result__quality__table tr").each((_, tr) => {
          const btn = $3(tr).find(
            "a.result__download__button, a.btn, a[href*='dl.savetwt.com']"
          );
          const qualityEl = $3(tr).find(".result__quality");
          const href = btn.attr("href");
          if (href && href.startsWith("http")) {
            const quality = qualityEl.text().trim() || btn.text().trim() || "Download";
            downloads.push({
              quality,
              url: href
            });
          }
        });
        if (downloads.length === 0) {
          throw new Error("No download links found from SaveTWT.");
        }
        return {
          status: true,
          result: {
            title: "Twitter Media",
            downloads
          }
        };
      } catch (error) {
        try {
          const fallback = await direct(url);
          if (fallback.status) return fallback;
        } catch (_) {
        }
        return {
          status: false,
          message: error.message
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/twitter/tweeload/index.js
var require_tweeload = __commonJS({
  "router/scrapr/twitter/tweeload/index.js"(exports, module) {
    var axios7 = __require("axios");
    var cheerio4 = __require("cheerio");
    var userAgents = [
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:125.0) Gecko/20100101 Firefox/125.0",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4.1 Safari/605.1.15"
    ];
    async function scrape(url) {
      try {
        const cleanUrl = url.replace(
          /https:\/\/(fixupx|fxtwitter|vxtwitter|nitter|twitter)\.com/g,
          "https://x.com"
        );
        const userAgent2 = userAgents[Math.floor(Math.random() * userAgents.length)];
        const client = axios7.create({
          baseURL: "https://tweeload.com",
          headers: {
            "User-Agent": userAgent2,
            Referer: "https://tweeload.com/"
          }
        });
        const response1 = await client.get("/en");
        const cookies = response1.headers["set-cookie"];
        const cookieHeader = cookies ? cookies.map((c) => c.split(";")[0]).join("; ") : "";
        const params = new URLSearchParams();
        params.append("url", cleanUrl);
        const { data: html } = await client.post(
          "/en/download",
          params.toString(),
          {
            headers: {
              Cookie: cookieHeader,
              "Content-Type": "application/x-www-form-urlencoded"
            }
          }
        );
        const $ = cheerio4.load(html);
        const downloads = [];
        const name = $(".download__item__info__user__name").first().text().trim();
        const handle = $(".download__item__info__user__handle").first().text().trim();
        let mediaType = "video";
        $(".download__item__info__actions tbody tr").each((i, el) => {
          const $tds = $(el).find("td");
          const quality = $tds.eq(0).text().trim();
          const downloadUrl = $(el).find("a.download__item__info__actions__button").attr("href");
          if (downloadUrl) {
            if (downloadUrl.includes("/image?")) mediaType = "image";
            downloads.push({
              quality,
              url: downloadUrl
            });
          }
        });
        if (downloads.length === 0) {
          $("a.btn").each((i, el) => {
            const href = $(el).attr("href");
            if (href && href.includes("downloads.acxcdn.com")) {
              const text = $(el).text().trim();
              if (text.toLowerCase() !== "download via the mobile app") {
                if (href.includes("/image?")) mediaType = "image";
                downloads.push({
                  quality: text || "Download",
                  url: href
                });
              }
            }
          });
        }
        if (downloads.length === 0) {
          throw new Error(
            "Failed to extract download links. The tweet might be private or invalid."
          );
        }
        const titleText = name ? `${name} on Twitter` : "Twitter Media";
        return {
          status: true,
          result: {
            title: titleText,
            type: mediaType,
            user: {
              name: name || "Twitter User",
              handle: handle || "@"
            },
            downloads
          }
        };
      } catch (error) {
        return {
          status: false,
          message: error.message
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/twitter/tvd/index.js
var require_tvd = __commonJS({
  "router/scrapr/twitter/tvd/index.js"(exports, module) {
    var axios7 = __require("axios");
    var cheerio4 = __require("cheerio");
    var direct = require_direct2().scrape;
    async function scrape(url) {
      try {
        const normalizedUrl = url.replace(
          /https:\/\/(x|fxtwitter|vxtwitter|nitter)\.com/g,
          "https://twitter.com"
        );
        const client = axios7.create({
          baseURL: "https://twittervideodownloader.com",
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
            Referer: "https://twittervideodownloader.com/"
          },
          timeout: 1e4
        });
        const res1 = await client.get("/");
        const $1 = cheerio4.load(res1.data);
        const csrf = $1('input[name="csrfmiddlewaretoken"]').val();
        const gql = $1('input[name="gql"]').val();
        const cookies = res1.headers["set-cookie"] ? res1.headers["set-cookie"].map((c) => c.split(";")[0]).join("; ") : "";
        if (!csrf) {
          throw new Error(
            "Could not find CSRF token. The site might be protected by Cloudflare."
          );
        }
        const payload = new URLSearchParams();
        payload.append("tweet", normalizedUrl);
        payload.append("csrfmiddlewaretoken", csrf);
        payload.append("gql", gql || "");
        const { data: html } = await client.post(
          "/download",
          payload.toString(),
          {
            headers: {
              Cookie: cookies,
              "Content-Type": "application/x-www-form-urlencoded"
            }
          }
        );
        const $ = cheerio4.load(html);
        const downloads = [];
        $(".card-body").each((i, el) => {
          const $card = $(el);
          const qualityText = $card.find(".card-text").text().trim() || "Quality unknown";
          $card.find("a.btn-download, a.btn").each((j, btn) => {
            const href = $(btn).attr("href");
            const btnText = $(btn).text().trim();
            if (href && href.startsWith("http")) {
              downloads.push({
                quality: btnText.includes(":") ? btnText : `${qualityText} (${btnText})`,
                url: href
              });
            }
          });
        });
        if (downloads.length === 0) {
          $('a[href*="video.twimg.com"], a[href*="pbs.twimg.com"]').each(
            (i, el) => {
              const href = $(el).attr("href");
              if (href && href.startsWith("http")) {
                downloads.push({
                  quality: $(el).text().trim() || "Download",
                  url: href
                });
              }
            }
          );
        }
        const uniqueDownloads = Array.from(
          new Set(downloads.map((d) => d.url))
        ).map((dlUrl) => downloads.find((d) => d.url === dlUrl));
        if (uniqueDownloads.length === 0) {
          throw new Error(
            "No video links found. Ensure the link is public and contains a video."
          );
        }
        return {
          status: true,
          result: {
            title: "Twitter Video",
            downloads: uniqueDownloads
          }
        };
      } catch (error) {
        try {
          const fallback = await direct(url);
          if (fallback.status) return fallback;
        } catch (_) {
        }
        return {
          status: false,
          message: error.message
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/spotify/spotmate/index.js
var require_spotmate = __commonJS({
  "router/scrapr/spotify/spotmate/index.js"(exports, module) {
    var axios7 = __require("axios");
    var cheerio4 = __require("cheerio");
    function createMultipartBody(fields) {
      const boundary = "----WebKitFormBoundary" + Math.random().toString(36).substring(2);
      let body = "";
      for (const [k, v] of Object.entries(fields)) {
        if (v !== void 0 && v !== null) {
          body += `--${boundary}\r
Content-Disposition: form-data; name="${k}"\r
\r
${v}\r
`;
        }
      }
      body += `--${boundary}--\r
`;
      return {
        body,
        contentType: `multipart/form-data; boundary=${boundary}`
      };
    }
    async function scrape(url) {
      try {
        const cleanUrl = url.trim().split("?")[0];
        const BASE7 = "https://spotimate.app";
        const ua = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36";
        const r1 = await axios7.get(BASE7 + "/en1", {
          headers: { "User-Agent": ua, Accept: "*/*" },
          timeout: 1e4
        });
        let cookies = (r1.headers["set-cookie"] || []).map((c) => c.split(";")[0]).join("; ");
        let token = "";
        try {
          const vRes = await axios7.post(
            BASE7 + "/api/userverify",
            "url=" + encodeURIComponent(cleanUrl),
            {
              headers: {
                "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                "User-Agent": ua,
                "X-Requested-With": "XMLHttpRequest",
                Referer: BASE7 + "/en1",
                Origin: BASE7,
                Cookie: cookies
              },
              timeout: 8e3
            }
          );
          if (vRes.data?.token) token = vRes.data.token;
          const vCookies = (vRes.headers["set-cookie"] || []).map((c) => c.split(";")[0]).join("; ");
          if (vCookies) cookies = cookies ? `${cookies}; ${vCookies}` : vCookies;
        } catch (_) {
        }
        const actMp = createMultipartBody({ url: cleanUrl, cftoken: token });
        const { data: actRes, headers: actHeaders } = await axios7.post(
          BASE7 + "/action",
          actMp.body,
          {
            headers: {
              "Content-Type": actMp.contentType,
              "User-Agent": ua,
              Referer: BASE7 + "/en1",
              Origin: BASE7,
              Cookie: cookies
            },
            timeout: 15e3
          }
        );
        const actCookies = (actHeaders["set-cookie"] || []).map((c) => c.split(";")[0]).join("; ");
        if (actCookies) cookies = cookies ? `${cookies}; ${actCookies}` : actCookies;
        if (!actRes || actRes.success === false) {
          throw new Error(actRes?.message || "Spotmate returned failure.");
        }
        const html = actRes.html || "";
        const $ = cheerio4.load(html);
        const titleH = $("h2, h3").first().text().trim();
        const artistP = $('p.text-sm, p[class*="text-white"], .spotifymate-middle p').first().text().trim();
        const thumbImg = $('img[class*="rounded"], .spotifymate img, img').first().attr("src") || "";
        const tracks = [];
        $("form").each((_, form) => {
          const dataVal = $(form).find('input[name="data"]').val() || "";
          const trackToken = $(form).find('input[name="token"]').val() || $(form).find('input[name="track_token"]').val() || "";
          const baseVal = $(form).find('input[name="base"]').val() || cleanUrl;
          if (!dataVal && !trackToken) return;
          let tid = "";
          const trackInfo = {};
          if (dataVal) {
            try {
              const decoded = JSON.parse(Buffer.from(dataVal, "base64").toString());
              trackInfo.title = decoded.name || decoded.title || "";
              trackInfo.artist = decoded.artist || decoded.singer || "";
              trackInfo.thumbnail = decoded.cover || "";
              tid = decoded.tid || "";
            } catch (_2) {
            }
          }
          tracks.push({
            data: dataVal,
            base: baseVal,
            trackToken,
            title: trackInfo.title || titleH || "Spotify Track",
            artist: trackInfo.artist || artistP || "",
            thumbnail: trackInfo.thumbnail || thumbImg,
            track_url: tid ? `https://open.spotify.com/track/${tid}` : void 0
          });
        });
        if (tracks.length === 0) {
          throw new Error("No tracks found from Spotmate.");
        }
        const downloads = [];
        const firstTrack = tracks[0];
        if (firstTrack.data && firstTrack.trackToken) {
          try {
            const trackMp = createMultipartBody({
              data: firstTrack.data,
              base: firstTrack.base || cleanUrl,
              token: firstTrack.trackToken
            });
            const { data: dlRes } = await axios7.post(
              BASE7 + "/action/track",
              trackMp.body,
              {
                headers: {
                  "Content-Type": trackMp.contentType,
                  "User-Agent": ua,
                  Referer: BASE7 + "/en1",
                  Origin: BASE7,
                  Cookie: cookies
                },
                timeout: 15e3
              }
            );
            const dlHtml = dlRes?.data || dlRes?.html || "";
            if (dlHtml) {
              const $dl = cheerio4.load(dlHtml);
              $dl("a[href^='http']").each((_, a) => {
                const href = $dl(a).attr("href");
                const text = $dl(a).text().trim();
                if (href && !href.includes("tunecable") && !href.includes("premium") && !text.toLowerCase().includes("another song")) {
                  const isCover = text.toLowerCase().includes("cover") || href.includes("cover") || href.includes("scdn.co") || /\.(jpg|jpeg|png|webp)(\?.*)?$/i.test(href);
                  downloads.push({
                    quality: isCover ? "cover" : "320kbps",
                    type: isCover ? "photo" : "mp3",
                    url: href
                  });
                }
              });
            }
          } catch (_) {
          }
        }
        if (downloads.length === 0) {
          tracks.forEach((t, i) => {
            const label = t.artist ? `${t.artist} - ${t.title}` : t.title;
            downloads.push({
              quality: "320kbps",
              type: "mp3",
              title: label,
              trackIndex: i + 1,
              url: BASE7 + "/action"
            });
          });
        }
        const isMultiTrack = tracks.length > 1;
        const displayTitle = firstTrack.artist ? `${firstTrack.artist} - ${firstTrack.title}` : firstTrack.title || titleH || "Spotify Track";
        const result = {
          title: isMultiTrack ? `${firstTrack.artist ? firstTrack.artist + " - " : ""}${titleH || firstTrack.title} (${tracks.length} tracks)` : displayTitle,
          thumbnail: firstTrack.thumbnail || thumbImg,
          type: isMultiTrack ? "playlist" : "audio",
          trackCount: isMultiTrack ? tracks.length : 1,
          downloads
        };
        if (isMultiTrack) {
          result.tracks = tracks.map((t, i) => ({
            index: i + 1,
            title: t.title,
            artist: t.artist,
            thumbnail: t.thumbnail,
            track_url: t.track_url
          }));
        }
        return {
          status: true,
          result
        };
      } catch (err) {
        return {
          status: false,
          message: err.message || "Failed to scrape Spotify via Spotmate."
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/spotify/soundloaders/index.js
var require_soundloaders = __commonJS({
  "router/scrapr/spotify/soundloaders/index.js"(exports, module) {
    var axios7 = __require("axios");
    var cheerio4 = __require("cheerio");
    function createMultipartBody(fields) {
      const boundary = "----WebKitFormBoundary" + Math.random().toString(36).substring(2);
      let body = "";
      for (const [k, v] of Object.entries(fields)) {
        if (v !== void 0 && v !== null) {
          body += `--${boundary}\r
Content-Disposition: form-data; name="${k}"\r
\r
${v}\r
`;
        }
      }
      body += `--${boundary}--\r
`;
      return {
        body,
        contentType: `multipart/form-data; boundary=${boundary}`
      };
    }
    async function scrape(url) {
      try {
        const cleanUrl = url.trim().split("?")[0];
        const BASE7 = "https://spotimate.app";
        const ua = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36";
        const r1 = await axios7.get(BASE7 + "/en1", {
          headers: { "User-Agent": ua, Accept: "*/*" },
          timeout: 1e4
        });
        let cookies = (r1.headers["set-cookie"] || []).map((c) => c.split(";")[0]).join("; ");
        let token = "";
        try {
          const vRes = await axios7.post(
            BASE7 + "/api/userverify",
            "url=" + encodeURIComponent(cleanUrl),
            {
              headers: {
                "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                "User-Agent": ua,
                "X-Requested-With": "XMLHttpRequest",
                Referer: BASE7 + "/en1",
                Origin: BASE7,
                Cookie: cookies
              },
              timeout: 8e3
            }
          );
          if (vRes.data?.token) token = vRes.data.token;
          const vCookies = (vRes.headers["set-cookie"] || []).map((c) => c.split(";")[0]).join("; ");
          if (vCookies) cookies = cookies ? `${cookies}; ${vCookies}` : vCookies;
        } catch (_) {
        }
        const actMp = createMultipartBody({ url: cleanUrl, cftoken: token });
        const { data: actRes, headers: actHeaders } = await axios7.post(
          BASE7 + "/action",
          actMp.body,
          {
            headers: {
              "Content-Type": actMp.contentType,
              "User-Agent": ua,
              Referer: BASE7 + "/en1",
              Origin: BASE7,
              Cookie: cookies
            },
            timeout: 15e3
          }
        );
        const actCookies = (actHeaders["set-cookie"] || []).map((c) => c.split(";")[0]).join("; ");
        if (actCookies) cookies = cookies ? `${cookies}; ${actCookies}` : actCookies;
        if (!actRes || actRes.success === false) {
          throw new Error(actRes?.message || "Spotmate returned failure.");
        }
        const html = actRes.html || "";
        const $ = cheerio4.load(html);
        const titleH = $("h2, h3").first().text().trim();
        const artistP = $('p.text-sm, p[class*="text-white"], .spotifymate-middle p').first().text().trim();
        const thumbImg = $('img[class*="rounded"], .spotifymate img, img').first().attr("src") || "";
        const tracks = [];
        $("form").each((_, form) => {
          const dataVal = $(form).find('input[name="data"]').val() || "";
          const trackToken = $(form).find('input[name="token"]').val() || $(form).find('input[name="track_token"]').val() || "";
          const baseVal = $(form).find('input[name="base"]').val() || cleanUrl;
          if (!dataVal && !trackToken) return;
          let trackInfo = { title: "", artist: "", thumbnail: "" };
          if (dataVal) {
            try {
              const decoded = JSON.parse(Buffer.from(dataVal, "base64").toString());
              trackInfo.title = decoded.name || decoded.title || "";
              trackInfo.artist = decoded.artist || decoded.singer || "";
              trackInfo.thumbnail = decoded.cover || "";
            } catch (_2) {
            }
          }
          tracks.push({
            data: dataVal,
            base: baseVal,
            trackToken,
            title: trackInfo.title || titleH || "Spotify Track",
            artist: trackInfo.artist || artistP || "",
            thumbnail: trackInfo.thumbnail || thumbImg
          });
        });
        if (tracks.length === 0) {
          throw new Error("No tracks found from SoundLoaders.");
        }
        const downloads = [];
        const firstTrack = tracks[0];
        if (firstTrack.data && firstTrack.trackToken) {
          try {
            const trackMp = createMultipartBody({
              data: firstTrack.data,
              base: firstTrack.base || cleanUrl,
              token: firstTrack.trackToken
            });
            const { data: dlRes } = await axios7.post(
              BASE7 + "/action/track",
              trackMp.body,
              {
                headers: {
                  "Content-Type": trackMp.contentType,
                  "User-Agent": ua,
                  Referer: BASE7 + "/en1",
                  Origin: BASE7,
                  Cookie: cookies
                },
                timeout: 15e3
              }
            );
            const dlHtml = dlRes?.data || dlRes?.html || "";
            if (dlHtml) {
              const $dl = cheerio4.load(dlHtml);
              $dl("a[href^='http']").each((_, a) => {
                const href = $dl(a).attr("href");
                const text = $dl(a).text().trim();
                if (href && !href.includes("tunecable") && !href.includes("premium") && !text.toLowerCase().includes("another song")) {
                  const isCover = text.toLowerCase().includes("cover") || href.includes("cover") || href.includes("scdn.co") || /\.(jpg|jpeg|png|webp)(\?.*)?$/i.test(href);
                  downloads.push({
                    quality: isCover ? "cover" : "320kbps",
                    type: isCover ? "photo" : "audio",
                    url: href
                  });
                }
              });
            }
          } catch (_) {
          }
        }
        if (downloads.length === 0) {
          tracks.forEach((t, i) => {
            const label = t.artist ? `${t.artist} - ${t.title}` : t.title;
            downloads.push({
              quality: "320kbps",
              type: "audio",
              title: label,
              trackIndex: i + 1,
              url: BASE7 + "/action"
            });
          });
        }
        return {
          status: true,
          result: {
            title: firstTrack.title || titleH || "Spotify Track",
            artist: firstTrack.artist || artistP || void 0,
            thumbnail: firstTrack.thumbnail || thumbImg,
            type: "audio",
            downloads
          }
        };
      } catch (err) {
        return {
          status: false,
          message: err.message || "Failed to scrape Spotify via SoundLoaders."
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/spotify/spotidown/index.js
var require_spotidown = __commonJS({
  "router/scrapr/spotify/spotidown/index.js"(exports, module) {
    var axios7 = __require("axios");
    var cheerio4 = __require("cheerio");
    async function resolveSpotifyUrl(url) {
      let target = url.trim();
      if (target.includes("spotify.link") || target.includes("spotify.com/s/")) {
        try {
          const res = await axios7.get(target, {
            headers: {
              "User-Agent": "WhatsApp/2.21.19.21 A"
            },
            maxRedirects: 5,
            validateStatus: (s) => s >= 200 && s < 400,
            timeout: 1e4
          });
          if (res.headers.location) {
            target = res.headers.location.split("?")[0];
          } else if (res.data && typeof res.data === "string") {
            const ogMatch = res.data.match(/<meta property="og:url" content="([^"]+)"/i);
            if (ogMatch && ogMatch[1]) {
              target = ogMatch[1].split("?")[0];
            }
          }
        } catch (_) {
        }
      }
      return target.split("?")[0];
    }
    async function scrape(url) {
      try {
        if (!url || typeof url !== "string") {
          throw new Error("URL is required");
        }
        const cleanUrl = await resolveSpotifyUrl(url);
        const headers2 = {
          "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          Accept: "application/json, text/javascript, */*; q=0.01",
          "X-Requested-With": "XMLHttpRequest",
          Referer: "https://spotidown.app/",
          Origin: "https://spotidown.app"
        };
        const r2 = await axios7.post(
          "https://spotidown.app/action",
          new URLSearchParams({
            url: cleanUrl,
            "g-recaptcha-response": "dummy_token"
          }).toString(),
          {
            headers: {
              ...headers2,
              "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8"
            },
            timeout: 15e3
          }
        );
        const cookies = (r2.headers["set-cookie"] || []).map((c) => c.split(";")[0]).join("; ");
        const r2Data = typeof r2.data === "string" ? JSON.parse(r2.data) : r2.data;
        if (!r2Data || r2Data.error) {
          throw new Error(r2Data?.message || "Failed to process Spotify URL on SpotiDown.");
        }
        const $ = cheerio4.load(r2Data.data || r2Data);
        const forms = $('form[name="submitspurl"]');
        if (!forms.length) {
          throw new Error("No tracks found for this Spotify link.");
        }
        const isMultiTrack = forms.length > 1;
        const tracks = [];
        forms.each((i, form) => {
          const dataVal = $(form).find('input[name="data"]').val() || "";
          const baseVal = $(form).find('input[name="base"]').val() || cleanUrl;
          const tokenVal = $(form).find('input[name="token"]').val() || "";
          let meta = {};
          if (dataVal) {
            try {
              meta = JSON.parse(Buffer.from(dataVal, "base64").toString("utf-8"));
            } catch (_) {
            }
          }
          const container = $(form).closest(".grid-container, .row, .spotidown-downloader, div");
          const name = meta.name || meta.title || container.find("h1, h2, h3").first().text().trim() || "Spotify Track";
          const artist = meta.artist || meta.singer || container.find("p").first().text().trim() || "";
          const thumbnail = meta.cover || $(form).closest(".grid-container").find("img").attr("src") || $(".spotidown-downloader-left img").attr("src") || "";
          tracks.push({
            index: i + 1,
            title: name,
            artist,
            album: meta.album || void 0,
            duration: meta.duration || void 0,
            thumbnail,
            track_url: meta.tid ? `https://open.spotify.com/track/${meta.tid}` : void 0,
            payload: {
              data: dataVal,
              base: baseVal,
              token: tokenVal,
              "g-recaptcha-response": "dummy_token"
            }
          });
        });
        const first = tracks[0];
        const r3 = await axios7.post(
          "https://spotidown.app/action/track",
          new URLSearchParams(first.payload).toString(),
          {
            headers: {
              ...headers2,
              "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
              Cookie: cookies
            },
            timeout: 15e3
          }
        );
        const r3Data = typeof r3.data === "string" ? JSON.parse(r3.data) : r3.data;
        if (!r3Data || r3Data.error) {
          throw new Error(r3Data?.message || "Failed to resolve track download link.");
        }
        const $3 = cheerio4.load(r3Data.data || r3Data);
        const downloads = [];
        $3("a").each((_, a) => {
          const href = $3(a).attr("href");
          const text = $3(a).text().trim();
          if (href && href.startsWith("http") && !href.includes("premium.html") && text !== "Download Another Song") {
            const isCover = text.toLowerCase().includes("cover") || href.includes("cover");
            downloads.push({
              type: isCover ? "image" : "audio",
              quality: isCover ? "Cover [HD]" : "320kbps",
              url: href
            });
          }
        });
        if (downloads.length === 0) {
          throw new Error("No download links found from SpotiDown.");
        }
        const result = {
          title: isMultiTrack ? `${first.artist ? first.artist + " - " : ""}${first.album || first.title} (${tracks.length} tracks)` : first.artist ? `${first.artist} - ${first.title}` : first.title,
          artist: first.artist || void 0,
          album: first.album || void 0,
          thumbnail: first.thumbnail,
          type: isMultiTrack ? "playlist" : "audio",
          trackCount: isMultiTrack ? tracks.length : 1,
          downloads
        };
        if (isMultiTrack) {
          result.tracks = tracks.map((t) => ({
            index: t.index,
            title: t.title,
            artist: t.artist,
            duration: t.duration,
            thumbnail: t.thumbnail,
            track_url: t.track_url
          }));
        }
        return {
          status: true,
          result
        };
      } catch (error) {
        return {
          status: false,
          message: error.message || "Failed to scrape Spotify via SpotiDown."
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/spotify/spotisaver/index.js
var require_spotisaver = __commonJS({
  "router/scrapr/spotify/spotisaver/index.js"(exports, module) {
    var axios7 = __require("axios");
    var BASE7 = "https://spotisaver.net";
    var UA15 = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36";
    var REGEX_SPOTIFY = /spotify\.com\/(track|album|playlist|artist|show|episode)\/([a-zA-Z0-9]+)/;
    async function scrape(url) {
      try {
        const match = url.match(REGEX_SPOTIFY);
        if (!match) throw new Error("Must be a valid Spotify URL.");
        const type = match[1];
        const id = match[2];
        const lang = "en";
        const r1 = await axios7.get(BASE7 + "/en1", {
          headers: { "User-Agent": UA15 },
          timeout: 1e4
        });
        const cookies = (r1.headers["set-cookie"] || []).map((c) => c.split(";")[0]).join("; ");
        const html = r1.data;
        const matchSig = html.match(/playlistRequestSignature\s*=\s*(\{.*?\});/s);
        if (!matchSig) {
          throw new Error("Could not parse signature configuration from Spotisaver.");
        }
        let sigConfig;
        try {
          sigConfig = new Function(`return (${matchSig[1]});`)();
        } catch (_) {
          throw new Error("Failed to evaluate signature configuration.");
        }
        const matchIp = html.match(/user_ip\s*=\s*["\x27](.*?)["\x27]/);
        const userIp = matchIp ? matchIp[1] : "";
        const wire = sigConfig.wire || {};
        const ctxObj = { id, type, lang };
        const b64 = Buffer.from(JSON.stringify(ctxObj)).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
        const sigParams = new URLSearchParams();
        sigParams.set(wire.token_param, sigConfig.requestToken);
        sigParams.set(wire.action_param, wire.actions["get_playlist"]);
        sigParams.set(wire.ctx_param, b64);
        const rSig = await axios7.get(
          BASE7 + sigConfig.endpoint + "?" + sigParams.toString(),
          {
            headers: {
              "User-Agent": UA15,
              Accept: "application/json",
              Referer: BASE7 + "/en1",
              Cookie: cookies
            },
            timeout: 1e4
          }
        );
        if (!rSig.data || !rSig.data.success || !rSig.data.token) {
          throw new Error("Failed to obtain request signature from Spotisaver.");
        }
        const reqHeaders = {
          "User-Agent": UA15,
          Accept: "application/json",
          Referer: BASE7 + "/en1",
          Cookie: cookies
        };
        reqHeaders[wire.sig_header] = rSig.data.token;
        reqHeaders[wire.exp_header] = String(rSig.data.exp);
        const rPlay = await axios7.get(
          BASE7 + `/api/get_playlist.php?id=${id}&type=${type}&lang=${lang}`,
          {
            headers: reqHeaders,
            timeout: 15e3
          }
        );
        const data = rPlay.data;
        if (!data || data.error) {
          throw new Error(
            data?.error || "Failed to retrieve Spotify data from Spotisaver."
          );
        }
        const info = data.playlist_info || {};
        const rawTracks = data.tracks || [];
        if (rawTracks.length === 0) {
          throw new Error("No tracks found from Spotisaver.");
        }
        const first = rawTracks[0];
        const isMultiTrack = type !== "track" || rawTracks.length > 1;
        const title = first.name || info.name || "Spotify Track";
        const artist = first.artists && first.artists.length > 0 ? first.artists.join(", ") : info.owner || "";
        const thumbnail = first.image?.url || info.images && info.images[0]?.url || "";
        const downloads = [
          {
            type: "audio",
            quality: "320kbps",
            url: `${BASE7}/api/download_track.php?id=${first.id}`
          }
        ];
        if (thumbnail) {
          downloads.push({
            type: "image",
            quality: "Cover [HD]",
            url: thumbnail
          });
        }
        const tracks = rawTracks.map((t, idx) => ({
          index: idx + 1,
          id: t.id,
          title: t.name,
          artist: t.artists ? t.artists.join(", ") : "",
          album: t.album || void 0,
          duration: t.duration_ms ? Math.round(t.duration_ms / 1e3) : void 0,
          thumbnail: t.image?.url || t.thumb_image?.url || thumbnail
        }));
        const result = {
          title: isMultiTrack ? `${artist ? artist + " - " : ""}${info.name || title} (${tracks.length} tracks)` : artist ? `${artist} - ${title}` : title,
          artist: artist || void 0,
          album: first.album || (type === "album" ? info.name : void 0),
          thumbnail,
          type: isMultiTrack ? "playlist" : "audio",
          trackCount: tracks.length,
          downloads
        };
        if (isMultiTrack) {
          result.tracks = tracks;
        }
        result.getAudioBuffer = async (trackIndex = 0) => {
          const target = rawTracks[trackIndex] || first;
          const dlCtx = {
            lang: "en",
            id: String(target.id).trim(),
            name: String(target.name).trim(),
            duration_ms: String(Math.trunc(target.duration_ms || 0))
          };
          const b64Dl = Buffer.from(JSON.stringify(dlCtx)).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
          const dlSigParams = new URLSearchParams();
          dlSigParams.set(wire.token_param, sigConfig.requestToken);
          dlSigParams.set(wire.action_param, wire.actions["download_track"]);
          dlSigParams.set(wire.ctx_param, b64Dl);
          const rDlSig = await axios7.get(
            BASE7 + sigConfig.endpoint + "?" + dlSigParams.toString(),
            {
              headers: {
                "User-Agent": UA15,
                Accept: "application/json",
                Referer: BASE7 + "/en1",
                Cookie: cookies
              },
              timeout: 1e4
            }
          );
          const dlHeaders = {
            "User-Agent": UA15,
            "Content-Type": "application/json",
            Referer: BASE7 + "/en1",
            Cookie: cookies
          };
          dlHeaders[wire.sig_header] = rDlSig.data.token;
          dlHeaders[wire.exp_header] = String(rDlSig.data.exp);
          const rDl = await axios7.post(
            BASE7 + "/api/download_track.php",
            {
              track: target,
              download_dir: "downloads",
              filename_tag: "SPOTISAVER",
              user_ip: userIp,
              is_premium: false,
              lang: "en"
            },
            {
              headers: dlHeaders,
              responseType: "arraybuffer",
              timeout: 45e3
            }
          );
          return Buffer.from(rDl.data);
        };
        return {
          status: true,
          result
        };
      } catch (err) {
        return {
          status: false,
          message: err.message || "Failed to scrape Spotify via Spotisaver."
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/applemusic/aplmate/index.js
var require_aplmate = __commonJS({
  "router/scrapr/applemusic/aplmate/index.js"(exports, module) {
    var axios7 = __require("axios");
    var cheerio4 = __require("cheerio");
    async function scrape(url) {
      try {
        const headers2 = {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          Accept: "application/json, text/javascript, */*; q=0.01",
          "X-Requested-With": "XMLHttpRequest",
          Referer: "https://aplmate.com/",
          Origin: "https://aplmate.com"
        };
        const r1 = await axios7.get("https://aplmate.com/", { headers: { ...headers2, Accept: "text/html" } });
        const cookieStr = (r1.headers["set-cookie"] || []).map((c) => c.split(";")[0]).join("; ");
        const r2 = await axios7.post("https://aplmate.com/action/userverify", `url=${encodeURIComponent(url)}`, {
          headers: { ...headers2, "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8", Cookie: cookieStr }
        });
        const token = r2.data?.success ? r2.data.token : null;
        if (!token) throw new Error(r2.data?.message || "Failed to get verification token.");
        const fd1 = new URLSearchParams();
        fd1.append("url", url);
        fd1.append("cf-turnstile-response", token);
        const r3 = await axios7.post("https://aplmate.com/action", fd1.toString(), {
          headers: { ...headers2, "Content-Type": "application/x-www-form-urlencoded", Cookie: cookieStr }
        });
        if (r3.data.error) throw new Error(r3.data.message || "Error during initial action.");
        let firstMeta = null;
        let finalHtml = r3.data.html;
        const $ = cheerio4.load(r3.data.html);
        const form2 = $('form[name="submitapurl"]');
        if (form2.length) {
          const fb = form2.find('input[name="data"]').val();
          if (fb) {
            try {
              firstMeta = JSON.parse(Buffer.from(fb, "base64").toString("utf-8"));
            } catch (_) {
            }
          }
          try {
            const fd2 = new URLSearchParams();
            form2.find("input").each((i, el) => {
              const name = $(el).attr("name");
              const value = $(el).attr("value") || "";
              if (name) fd2.append(name, value);
            });
            const r4 = await axios7.post("https://aplmate.com/action/track", fd2.toString(), {
              headers: { ...headers2, "Content-Type": "application/x-www-form-urlencoded", Cookie: cookieStr },
              timeout: 8e3
            });
            if (!r4.data.error && r4.data.data) {
              finalHtml = r4.data.data;
            }
          } catch (_) {
          }
        }
        const $2 = cheerio4.load(finalHtml);
        const title = firstMeta?.name || $2(".hover-underline").first().text().trim() || $2("h3").first().text().trim() || "Apple Music Content";
        const artist = firstMeta?.artist || $2("p").first().text().trim() || "";
        const thumbnail = firstMeta?.cover || $2("img").first().attr("src") || null;
        const downloads = [];
        $2("a").each((i, el) => {
          const link = $2(el).attr("href");
          const text = $2(el).text().trim();
          if (link && (link.includes("/dl?token=") || $2(el).hasClass("abutton"))) {
            if (link.includes("ko-fi.com") || link.includes("premium.html")) return;
            downloads.push({ type: text || "Download", url: link.startsWith("http") ? link : "https://aplmate.com" + link });
          }
        });
        if (downloads.length === 0 && (firstMeta?.cover || thumbnail)) {
          downloads.push({
            type: "cover",
            quality: "HD Cover",
            url: firstMeta?.cover || thumbnail
          });
        }
        return { status: true, result: { title: artist ? `${artist} - ${title}` : title, thumbnail, type: "audio", downloads } };
      } catch (error) {
        return { status: false, message: error.message };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/soundcloud/direct/index.js
var require_direct3 = __commonJS({
  "router/scrapr/soundcloud/direct/index.js"(exports, module) {
    var axios7 = __require("axios");
    var cheerio4 = __require("cheerio");
    var DEFAULT_CLIENT_ID = "Hpp4j7peQTPimFlKMjTX3y3mK2946b7y";
    var cachedClientId = null;
    var lastClientFetch = 0;
    async function getSoundcloudClientId() {
      if (cachedClientId && Date.now() - lastClientFetch < 36e5) {
        return cachedClientId;
      }
      try {
        const res = await axios7.get("https://soundcloud.com", {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
          },
          timeout: 8e3
        });
        const $ = cheerio4.load(res.data);
        const scriptSrcs = $("script[src]").map((_, el) => $(el).attr("src")).get().filter((s) => s && s.includes("sndcdn.com"));
        for (const src of scriptSrcs.slice(-5)) {
          const sr = await axios7.get(src, { timeout: 6e3 });
          const match = sr.data?.match(/client_id[:=]["']([a-zA-Z0-9]{32})["']/);
          if (match && match[1]) {
            cachedClientId = match[1];
            lastClientFetch = Date.now();
            return cachedClientId;
          }
        }
      } catch (_) {
      }
      cachedClientId = DEFAULT_CLIENT_ID;
      return cachedClientId;
    }
    async function scrape(url) {
      try {
        if (!url || typeof url !== "string") {
          throw new Error("Invalid SoundCloud URL.");
        }
        const cleanUrl = url.trim().split("?")[0];
        const clientId = await getSoundcloudClientId();
        const resolveRes = await axios7.get(
          `https://api-v2.soundcloud.com/resolve?url=${encodeURIComponent(
            cleanUrl
          )}&client_id=${clientId}`,
          {
            headers: {
              "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
            },
            timeout: 12e3
          }
        );
        const data = resolveRes.data;
        if (!data) throw new Error("Could not resolve SoundCloud track metadata.");
        const title = data.title || "SoundCloud Track";
        const author = data.user?.username || data.user?.name || "SoundCloud Artist";
        const thumbnail = data.artwork_url || data.user?.avatar_url || "";
        const transcodings = data.media?.transcodings || [];
        const downloads = [];
        const seen = /* @__PURE__ */ new Set();
        for (const t of transcodings) {
          if (t.url) {
            try {
              const sRes = await axios7.get(`${t.url}?client_id=${clientId}`, {
                timeout: 6e3
              });
              const streamUrl2 = sRes.data?.url;
              if (streamUrl2 && !seen.has(streamUrl2)) {
                seen.add(streamUrl2);
                const isHls = t.format?.protocol === "hls";
                const quality = t.preset || (isHls ? "HLS Stream" : "128kbps MP3");
                downloads.push({
                  type: "audio",
                  quality,
                  url: streamUrl2
                });
              }
            } catch (_) {
            }
          }
        }
        if (downloads.length === 0) {
          const fallbackUrl = `https://soundcloudtomp3download.com/download.php?sc=${encodeURIComponent(
            cleanUrl
          )}&title=${encodeURIComponent(title)}&artist=${encodeURIComponent(author)}`;
          downloads.push({
            type: "audio",
            quality: "MP3 (128kbps)",
            url: fallbackUrl
          });
        }
        return {
          status: true,
          result: {
            title,
            author: { name: author },
            thumbnail,
            type: "audio",
            downloads
          }
        };
      } catch (error) {
        return {
          status: false,
          message: error.message || "Failed to resolve SoundCloud track."
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/soundcloud/klickaud/index.js
var require_klickaud = __commonJS({
  "router/scrapr/soundcloud/klickaud/index.js"(exports, module) {
    var axios7 = __require("axios");
    async function scrape(url) {
      try {
        const ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36";
        let cookies = [];
        const updateCookies = (res) => {
          const setCookie = res.headers["set-cookie"] || [];
          setCookie.forEach((c) => {
            const val = c.split(";")[0];
            if (val) cookies.push(val);
          });
        };
        const getCookieHeader = () => cookies.join("; ");
        const tokenRes = await axios7.get("https://www.klickaud.org/csrf-token-endpoint.php", {
          headers: {
            "User-Agent": ua,
            Referer: "https://www.klickaud.org/en17/",
            Accept: "application/json"
          },
          timeout: 1e4
        });
        updateCookies(tokenRes);
        const csrfToken = tokenRes.data?.csrf_token;
        if (!csrfToken) {
          return { status: false, message: "Failed to obtain CSRF token from Klickaud." };
        }
        const params = new URLSearchParams();
        params.append("value", url);
        params.append("csrf_token", csrfToken);
        const postRes = await axios7.post("https://www.klickaud.org/download.php", params.toString(), {
          headers: {
            "User-Agent": ua,
            Referer: "https://www.klickaud.org/en17/",
            Origin: "https://www.klickaud.org",
            "Content-Type": "application/x-www-form-urlencoded",
            Cookie: getCookieHeader()
          },
          timeout: 15e3
        });
        updateCookies(postRes);
        const html = postRes.data || "";
        const downloadMode = (html.match(/const\s+downloadMode\s*=\s*["']([^"']+)["']/) || [])[1];
        const directUrl = (html.match(/const\s+directDownloadUrl\s*=\s*["']([^"']*)["']/) || [])[1];
        const defaultFileName = (html.match(/const\s+defaultFileName\s*=\s*["']([^"']+)["']/) || [])[1] || "SoundCloud Track";
        const sseGrant = (html.match(/const\s+sseGrant\s*=\s*["']([^"']+)["']/) || [])[1];
        const cleanTitle2 = (raw) => raw.replace(/_KLICKAUD\.mp3$/i, "").replace(/_forhub_soundcloud_to_mp3\.mp3$/i, "").replace(/\.mp3$/i, "").replace(/_/g, " ").trim();
        if (downloadMode === "direct" && directUrl) {
          return {
            status: true,
            result: {
              title: cleanTitle2(defaultFileName),
              type: "audio",
              downloads: [{ type: "MP3 (128kbps)", url: directUrl }]
            }
          };
        }
        if (!sseGrant) {
          return { status: false, message: "Could not retrieve download session grant from Klickaud." };
        }
        const capRes = await axios7.post(
          "https://www.klickaud.org/sse_capability.php",
          { grant: sseGrant, url },
          {
            headers: {
              "User-Agent": ua,
              Referer: "https://www.klickaud.org/download.php",
              Origin: "https://www.klickaud.org",
              "Content-Type": "application/json",
              Cookie: getCookieHeader()
            },
            timeout: 1e4
          }
        );
        updateCookies(capRes);
        const capability = capRes.data?.capability;
        if (!capability) {
          return { status: false, message: "Could not authorize download capability." };
        }
        const sseUrl = `https://www.klickaud.org/worker_sse.php?url=${encodeURIComponent(url)}&cap=${encodeURIComponent(capability)}`;
        return await new Promise((resolve) => {
          axios7({
            method: "get",
            url: sseUrl,
            responseType: "stream",
            headers: {
              "User-Agent": ua,
              Referer: "https://www.klickaud.org/download.php",
              Cookie: getCookieHeader(),
              Accept: "text/event-stream"
            },
            timeout: 45e3
          }).then((response) => {
            let buffer = "";
            let found = false;
            response.data.on("data", (chunk) => {
              if (found) return;
              buffer += chunk.toString();
              if (buffer.includes("event: ready")) {
                const lines = buffer.split("\n");
                for (let i = 0; i < lines.length; i++) {
                  if (lines[i].trim() === "event: ready" && lines[i + 1]?.startsWith("data:")) {
                    try {
                      const data = JSON.parse(lines[i + 1].replace("data:", "").trim());
                      if (data.download_url) {
                        found = true;
                        const title = data.file_name ? cleanTitle2(data.file_name) : cleanTitle2(defaultFileName);
                        resolve({
                          status: true,
                          result: {
                            title,
                            type: "audio",
                            downloads: [{ type: "MP3 (128kbps)", url: data.download_url }]
                          }
                        });
                        response.data.destroy();
                      }
                    } catch (e) {
                    }
                  }
                }
              }
              if (buffer.includes("event: failed")) {
                found = true;
                resolve({ status: false, message: "Worker failed to process this track." });
                response.data.destroy();
              }
            });
            response.data.on("end", () => {
              if (!found) resolve({ status: false, message: "SSE stream ended without download URL." });
            });
            response.data.on("error", (err) => {
              if (!found) resolve({ status: false, message: err.message });
            });
          }).catch((err) => resolve({ status: false, message: err.message }));
        });
      } catch (err) {
        try {
          const direct = require_direct3();
          const fallback = await direct.scrape(url);
          if (fallback.status && fallback.result) return fallback;
        } catch (_) {
        }
        return { status: false, message: err.message };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/bandcamp/direct/index.js
var require_direct4 = __commonJS({
  "router/scrapr/bandcamp/direct/index.js"(exports, module) {
    var axios7 = __require("axios");
    var cheerio4 = __require("cheerio");
    async function scrape(url, options = {}) {
      try {
        if (!url || typeof url !== "string") {
          throw new Error("URL is required");
        }
        const cleanUrl = url.trim().split("?")[0];
        const res = await axios7.get(cleanUrl, {
          headers: {
            "User-Agent": "curl/8.7.1",
            Accept: "*/*"
          },
          timeout: 15e3
        });
        const $ = cheerio4.load(res.data);
        const tralbumEl = $("script[data-tralbum]");
        const tralbumRaw = tralbumEl.attr("data-tralbum");
        if (!tralbumRaw) {
          throw new Error("Could not find track metadata in Bandcamp page.");
        }
        const data = JSON.parse(tralbumRaw);
        const artist = data.artist || $("meta[property='og:site_name']").attr("content") || "Bandcamp Artist";
        let cover = $("link[rel='image_src']").attr("href") || $("meta[property='og:image']").attr("content") || "";
        if (cover && cover.includes("_16.")) {
          cover = cover.replace("_16.", "_10.");
        }
        const title = data.current?.title || $("meta[property='og:title']").attr("content") || "Bandcamp Track";
        const releaseYear = data.current?.publish_date ? new Date(data.current.publish_date).getFullYear().toString() : null;
        const album = data.current?.type === "album" ? title : null;
        const isAlbum = data.current?.type === "album" || Array.isArray(data.trackinfo) && data.trackinfo.length > 1;
        const tracks = (data.trackinfo || []).map((t, idx) => {
          const streamUrl2 = t.file ? t.file["mp3-128"] || Object.values(t.file)[0] : null;
          const dlLinks = [];
          if (streamUrl2) {
            dlLinks.push({
              type: "Download MP3 (128kb)",
              quality: "128kbps",
              url: streamUrl2
            });
          }
          if (cover) {
            dlLinks.push({
              type: "Download Cover [HD]",
              quality: "Cover [HD]",
              url: cover
            });
          }
          return {
            index: t.track_num || idx + 1,
            title: t.title,
            artist: t.artist || artist,
            album: album || null,
            cover: cover || null,
            releaseYear: releaseYear || null,
            downloads: dlLinks
          };
        });
        const downloads = [];
        for (const track of tracks) {
          for (const dl of track.downloads) {
            if (!downloads.some((d) => d.url === dl.url)) {
              downloads.push(dl);
            }
          }
        }
        return {
          status: true,
          result: {
            title,
            artist,
            album,
            cover,
            releaseYear,
            type: isAlbum ? "album" : "track",
            trackCount: tracks.length,
            tracks,
            downloads
          }
        };
      } catch (error) {
        return {
          status: false,
          message: error.message
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/bandcamp/bandcampdownloader/index.js
var require_bandcampdownloader = __commonJS({
  "router/scrapr/bandcamp/bandcampdownloader/index.js"(exports, module) {
    var axios7 = __require("axios");
    var cheerio4 = __require("cheerio");
    function createMultipartBody(fields) {
      const boundary = "----WebKitFormBoundary" + Math.random().toString(36).substring(2);
      let body = "";
      for (const [k, v] of Object.entries(fields)) {
        if (v !== void 0 && v !== null) {
          body += `--${boundary}\r
Content-Disposition: form-data; name="${k}"\r
\r
${v}\r
`;
        }
      }
      body += `--${boundary}--\r
`;
      return {
        body,
        contentType: `multipart/form-data; boundary=${boundary}`
      };
    }
    async function scrape(url, options = {}) {
      const quality = options.quality || "320";
      try {
        const cleanUrl = url.trim().split("?")[0];
        const headers2 = {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8"
        };
        const r1 = await axios7.get("https://bandcampdownloader.app/", {
          headers: headers2,
          timeout: 15e3
        });
        let cookies = (r1.headers["set-cookie"] || []).map((c) => c.split(";")[0]).join("; ");
        const tokenRes = await axios7.post(
          "https://bandcampdownloader.app/get/token",
          null,
          {
            headers: {
              ...headers2,
              "X-BandcampDownloader": "form",
              Referer: "https://bandcampdownloader.app/",
              Origin: "https://bandcampdownloader.app",
              Cookie: cookies
            },
            timeout: 15e3
          }
        );
        const tokenCookies = (tokenRes.headers["set-cookie"] || []).map((c) => c.split(";")[0]).join("; ");
        if (tokenCookies) {
          cookies = cookies ? `${cookies}; ${tokenCookies}` : tokenCookies;
        }
        const csrfToken = tokenRes.data?.token;
        if (!csrfToken) {
          throw new Error("Failed to extract CSRF token from page.");
        }
        const actMp = createMultipartBody({
          url: cleanUrl,
          lang: "en",
          csrf_token: csrfToken
        });
        const r2 = await axios7.post(
          "https://bandcampdownloader.app/action",
          actMp.body,
          {
            headers: {
              ...headers2,
              "Content-Type": actMp.contentType,
              Referer: "https://bandcampdownloader.app/",
              Origin: "https://bandcampdownloader.app",
              Cookie: cookies
            },
            timeout: 3e4
          }
        );
        if (r2.data.error) {
          throw new Error(r2.data.message || "Failed to process Bandcamp URL.");
        }
        if (!r2.data.success || !r2.data.html) {
          throw new Error("Unexpected response from server.");
        }
        const $2 = cheerio4.load(r2.data.html);
        const trackForms = $2('form[name="submitapurl"]');
        if (trackForms.length === 0) {
          throw new Error("No tracks found in the response.");
        }
        const firstDataB64 = $2(trackForms.first()).find('input[name="data"]').val();
        const firstMeta = JSON.parse(
          Buffer.from(firstDataB64, "base64").toString("utf8")
        );
        const isAlbum = trackForms.length > 1;
        const tracks = [];
        trackForms.each((i, form) => {
          const formFields = {};
          $2(form).find("input").each((_, inp) => {
            const name = $2(inp).attr("name");
            const val = $2(inp).attr("value");
            if (name) formFields[name] = val || "";
          });
          const meta = JSON.parse(
            Buffer.from(formFields.data, "base64").toString("utf8")
          );
          tracks.push({
            index: i + 1,
            title: meta.name,
            artist: meta.artist,
            album: meta.album || null,
            cover: meta.cover || null,
            releaseYear: meta.release_year || null,
            fields: formFields
          });
        });
        const downloads = [];
        for (const track of tracks) {
          try {
            const trackMp = createMultipartBody({
              ...track.fields,
              type: quality,
              csrf_token: csrfToken
            });
            const r3 = await axios7.post(
              "https://bandcampdownloader.app/action/track",
              trackMp.body,
              {
                headers: {
                  ...headers2,
                  "Content-Type": trackMp.contentType,
                  Referer: "https://bandcampdownloader.app/",
                  Origin: "https://bandcampdownloader.app",
                  Cookie: cookies
                },
                timeout: 6e4
              }
            );
            if (r3.data.error) {
              downloads.push({
                index: track.index,
                title: track.title,
                artist: track.artist,
                album: track.album,
                cover: track.cover,
                releaseYear: track.releaseYear,
                error: r3.data.message || "Download failed"
              });
              continue;
            }
            const trackHtml = typeof r3.data === "object" ? r3.data.data : r3.data;
            const $3 = cheerio4.load(trackHtml);
            const dlLinks = [];
            $3("a").each((_, el) => {
              const href = $3(el).attr("href");
              const label = $3(el).text().trim();
              if (href && href.includes("/dl?token=") && !label.toLowerCase().includes("another song")) {
                dlLinks.push({
                  type: label,
                  url: href.startsWith("http") ? href : `https://bandcampdownloader.app${href}`
                });
              }
            });
            downloads.push({
              index: track.index,
              title: track.title,
              artist: track.artist,
              album: track.album,
              cover: track.cover,
              releaseYear: track.releaseYear,
              downloads: dlLinks
            });
          } catch (trackErr) {
            downloads.push({
              index: track.index,
              title: track.title,
              artist: track.artist,
              error: trackErr.message
            });
          }
        }
        return {
          status: true,
          result: {
            title: isAlbum ? firstMeta.album || firstMeta.name : firstMeta.name,
            artist: firstMeta.artist,
            album: firstMeta.album || null,
            cover: firstMeta.cover || null,
            releaseYear: firstMeta.release_year || null,
            type: isAlbum ? "album" : "track",
            trackCount: downloads.length,
            tracks: downloads,
            downloads: downloads.flatMap((t) => t.downloads || [])
          }
        };
      } catch (error) {
        try {
          const direct = require_direct4();
          const directRes = await direct.scrape(url, options);
          if (directRes && directRes.status) {
            return directRes;
          }
        } catch (_) {
        }
        return {
          status: false,
          message: error.message
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/pinterest/direct/index.js
var require_direct5 = __commonJS({
  "router/scrapr/pinterest/direct/index.js"(exports, module) {
    var axios7 = __require("axios");
    var userAgents = [
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
    ];
    var isSiteAsset = (u) => u.includes("s.pinimg.com") || u.includes("/avatars/") || u.includes("/profile/") || u.includes("sprite") || u.includes("favicon") || u.includes("placeholder");
    async function scrape(url) {
      try {
        const res = await axios7.get(url, {
          headers: {
            "User-Agent": userAgents[0],
            Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.5"
          },
          timeout: 1e4,
          maxRedirects: 5
        });
        const html = res.data;
        if (typeof html !== "string") {
          throw new Error("Invalid response received from Pinterest.");
        }
        let title = "Pinterest Pin";
        const ogTitle = html.match(/<meta[^>]+property="og:title"[^>]+content="([^"]+)"/i);
        if (ogTitle && ogTitle[1]) {
          title = ogTitle[1].replace(/\s*\|\s*Pinterest$/i, "").trim();
        }
        const downloads = [];
        const videoMatches = html.match(
          /https:\/\/(?:v1\.pinimg\.com|7\.pinimg\.com|v\.pinimg\.com)\/[^"'\s]+\.mp4/gi
        ) || html.match(/https:\/\/[^"'\s]+\.mp4[^\s"']*/gi) || [];
        let rawImageMatches = html.match(
          /https:\/\/i\.pinimg\.com\/originals\/[a-zA-Z0-9\/._-]+\.(?:jpg|jpeg|png|webp)/gi
        ) || [];
        if (rawImageMatches.length === 0) {
          rawImageMatches = html.match(
            /https:\/\/i\.pinimg\.com\/736x\/[a-zA-Z0-9\/._-]+\.(?:jpg|jpeg|png|webp)/gi
          ) || [];
        }
        const uniqueVideos = [...new Set(videoMatches)];
        const uniqueImages = [...new Set(rawImageMatches.filter((u) => !isSiteAsset(u)))];
        uniqueVideos.forEach((vUrl) => {
          downloads.push({ quality: "HD Video", type: "video", url: vUrl });
        });
        uniqueImages.forEach((iUrl) => {
          downloads.push({ quality: "Original Image", type: "image", url: iUrl });
        });
        if (downloads.length === 0) {
          throw new Error("Could not find pin media links directly from Pinterest.");
        }
        return {
          status: true,
          result: {
            title,
            thumbnail: uniqueImages[0] || (uniqueVideos[0] ? downloads[0].url : ""),
            type: uniqueVideos.length > 0 ? "video" : "image",
            downloads
          }
        };
      } catch (error) {
        return {
          status: false,
          message: error.message
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/pinterest/pindown/index.js
var require_pindown = __commonJS({
  "router/scrapr/pinterest/pindown/index.js"(exports, module) {
    var axios7 = __require("axios");
    var cheerio4 = __require("cheerio");
    var crypto5 = __require("crypto");
    async function scrape(url) {
      try {
        const cleanUrl = url.trim();
        const userAgent2 = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36";
        const client = axios7.create({
          baseURL: "https://pindown.io",
          headers: {
            "User-Agent": userAgent2,
            Referer: "https://pindown.io/",
            Origin: "https://pindown.io"
          },
          timeout: 15e3
        });
        const { data: homeHtml, headers: homeHeaders } = await client.get("/");
        const $home = cheerio4.load(homeHtml);
        const cfgVal = $home("input[data-challenge-config]").attr("value") || $home("input[data-challenge-config]").val();
        let config = { seedParts: ["PinDown.io", ":browser:", "challenge:v1"], lang: "en" };
        if (cfgVal) {
          try {
            config = { ...config, ...JSON.parse(cfgVal) };
          } catch (_) {
          }
        }
        const homeCookies = (homeHeaders["set-cookie"] || []).map((c) => c.split(";")[0]).join("; ");
        const { data: tokenData, headers: tokenHeaders } = await client.post(
          "/api/token",
          { url: cleanUrl },
          {
            headers: {
              "Content-Type": "application/json",
              "X-Form-Language": config.lang || "en",
              "X-Requested-With": "XMLHttpRequest",
              Cookie: homeCookies
            }
          }
        );
        const { id, p } = tokenData || {};
        if (!id || !p) {
          throw new Error("Could not acquire challenge token from pindown.io.");
        }
        const key = crypto5.createHash("sha256").update(config.seedParts.join("") + ":" + id).digest();
        const bytes = Buffer.from(p, "base64");
        const decipher = crypto5.createDecipheriv("aes-256-cbc", key, bytes.slice(0, 16));
        const challenge = JSON.parse(
          Buffer.concat([decipher.update(bytes.slice(16)), decipher.final()]).toString("utf8")
        );
        let answer;
        switch (challenge.t) {
          case "r":
            answer = challenge.n.reduce((s, n) => s + n, 0) * 2 + 1;
            break;
          case "b":
            answer = (challenge.a ^ challenge.b) >> challenge.shift & 255;
            break;
          case "c":
            answer = challenge.word.charCodeAt(challenge.index) * challenge.multiplier;
            break;
          case "m":
            answer = (challenge.a + challenge.b) % 100 * challenge.multiplier;
            break;
          case "n":
            answer = challenge.a * challenge.b + challenge.b * challenge.c + challenge.c * challenge.a - challenge.a;
            break;
          default:
            throw new Error("Unknown challenge type from pindown.io.");
        }
        const verify = `${id}:${answer}:${challenge._e}:${challenge._h}`;
        const tokenCookies = (tokenHeaders["set-cookie"] || []).map((c) => c.split(";")[0]).join("; ");
        const allCookies = [homeCookies, tokenCookies].filter(Boolean).join("; ");
        const formData = new URLSearchParams();
        formData.append("url", cleanUrl);
        formData.append("lang", config.lang || "en");
        const { data: actionData } = await client.post("/action", formData.toString(), {
          headers: {
            "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
            "X-Verify": verify,
            "X-Requested-With": "XMLHttpRequest",
            Cookie: allCookies
          }
        });
        if (!actionData.success || !actionData.html) {
          throw new Error(actionData.message || "Failed to process pin on pindown.io.");
        }
        const $ = cheerio4.load(actionData.html);
        const downloads = [];
        const seen = /* @__PURE__ */ new Set();
        $("table tr").each((_, tr) => {
          const $tr = $(tr);
          const rowText = $tr.text().trim();
          const $btn = $tr.find("a[href^='http']").first();
          const dlUrl = $btn.attr("href");
          if (dlUrl && !seen.has(dlUrl)) {
            seen.add(dlUrl);
            const isVideo = rowText.toLowerCase().includes("video") || dlUrl.includes(".mp4");
            downloads.push({
              quality: rowText.replace(/download/i, "").trim() || (isVideo ? "720p" : "orig"),
              type: isVideo ? "video" : "image",
              url: dlUrl
            });
          }
        });
        if (downloads.length === 0) {
          $("a[href^='http']").each((_, a) => {
            const href = $(a).attr("href");
            if (href && !href.includes("pindown.io") && !seen.has(href)) {
              seen.add(href);
              const isVideo = href.includes(".mp4");
              downloads.push({
                quality: isVideo ? "video" : "image",
                type: isVideo ? "video" : "image",
                url: href
              });
            }
          });
        }
        if (downloads.length === 0) {
          throw new Error("No download links found from pindown.io.");
        }
        let thumbnail = "";
        try {
          const firstToken = downloads[0].url.split("token=")[1];
          if (firstToken) {
            const payloadJson = Buffer.from(firstToken.split(".")[1], "base64").toString("utf8");
            const payload = JSON.parse(payloadJson);
            thumbnail = payload.cover || "";
          }
        } catch (_) {
        }
        const title = $(".columns .column").first().find("h2, .title, p").first().text().trim() || $(".columns .column").first().text().trim().split("\n")[0].trim() || "Pinterest Media";
        return {
          status: true,
          result: {
            title,
            thumbnail,
            type: downloads.some((d) => d.type === "video") ? "video" : "image",
            downloads
          }
        };
      } catch (error) {
        return {
          status: false,
          message: error.message
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/threads/threadster/index.js
var require_threadster = __commonJS({
  "router/scrapr/threads/threadster/index.js"(exports, module) {
    var axios7 = __require("axios");
    var cheerio4 = __require("cheerio");
    function decodeBase64Url(str) {
      try {
        let base64 = str.replace(/-/g, "+").replace(/_/g, "/");
        while (base64.length % 4) base64 += "=";
        return Buffer.from(base64, "base64").toString("utf8");
      } catch (_) {
        return null;
      }
    }
    async function scrape(url) {
      try {
        let cleanUrl = url.split("?")[0].trim();
        cleanUrl = cleanUrl.replace("threads.com", "threads.net");
        const headers2 = {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
          Origin: "https://threadster.app",
          Referer: "https://threadster.app/"
        };
        const r1 = await axios7.get("https://threadster.app/", { headers: headers2, timeout: 1e4 });
        const cookies = r1.headers["set-cookie"];
        const cookieStr = cookies ? cookies.map((c) => c.split(";")[0]).join("; ") : "";
        const params = new URLSearchParams();
        params.append("url", cleanUrl);
        const response = await axios7.post(
          "https://threadster.app/download",
          params.toString(),
          {
            headers: {
              ...headers2,
              "Content-Type": "application/x-www-form-urlencoded",
              Cookie: cookieStr
            },
            timeout: 15e3
          }
        );
        const $ = cheerio4.load(response.data);
        const downloads = [];
        let detectedThumb = "";
        $("a").each((i, el) => {
          const href = $(el).attr("href");
          if (href && (href.includes("token=") || href.includes("acxcdn.com"))) {
            let finalUrl = href.startsWith("http") ? href : `https://threadster.app${href}`;
            let type = href.includes("/image") ? "image" : "video";
            try {
              const urlObj = new URL(finalUrl);
              const token = urlObj.searchParams.get("token");
              if (token) {
                const payloadPart = token.split(".")[1];
                if (payloadPart) {
                  const decodedStr = decodeBase64Url(payloadPart);
                  if (decodedStr) {
                    const payload = JSON.parse(decodedStr);
                    if (payload.url) {
                      const lowerUrl = payload.url.toLowerCase();
                      if (lowerUrl.includes(".jpg") || lowerUrl.includes(".jpeg") || lowerUrl.includes(".png") || lowerUrl.includes(".webp") || href.includes("/image")) {
                        type = "image";
                      } else if (lowerUrl.includes(".mp4") || lowerUrl.includes(".m3u8") || href.includes("/video")) {
                        type = "video";
                      }
                      if (!detectedThumb && (type === "image" || lowerUrl.includes(".jpg") || lowerUrl.includes(".webp"))) {
                        detectedThumb = payload.url;
                      }
                    }
                  }
                }
              }
            } catch (_) {
            }
            if (!downloads.some((d) => d.url === finalUrl)) {
              downloads.push({ type, url: finalUrl });
            }
          }
        });
        if (downloads.length === 0) {
          const errorMsg = $(
            ".download_result_section .error__msg, .alert-danger, .alert-warning"
          ).first().text().trim() || "No download links found. The post may be private, text-only, or removed.";
          throw new Error(errorMsg);
        }
        const captionEl = $(
          ".download__item__caption__text, .download__item__caption, .card-text, .post-text"
        ).first();
        let caption = captionEl ? captionEl.text().trim().replace(/\s+/g, " ") : "";
        if (/please enter a valid threads link/i.test(caption) || caption.toLowerCase().includes("download")) {
          caption = "";
        }
        const authorEl = $(
          ".download__item__user_info span, .download__item__user_info"
        ).first();
        let authorText = authorEl ? authorEl.text().trim() : "";
        const authorMatchFromHtml = authorText.match(/@([A-Za-z0-9_.-]+)/);
        const authorMatchFromUrl = url.match(
          /threads\.(?:net|com)\/@([A-Za-z0-9_.-]+)/i
        );
        const username = authorMatchFromHtml ? authorMatchFromHtml[1].replace(/·$/, "") : authorMatchFromUrl ? authorMatchFromUrl[1] : "";
        let threadsTitle = "";
        if (username && caption) {
          threadsTitle = `@${username}: ${caption}`;
        } else if (caption) {
          threadsTitle = caption;
        } else if (username) {
          threadsTitle = `@${username} - Threads Post`;
        } else {
          threadsTitle = "Threads Media";
        }
        if (threadsTitle.length > 90) {
          threadsTitle = threadsTitle.substring(0, 87) + "...";
        }
        return {
          status: true,
          result: {
            title: threadsTitle,
            thumbnail: detectedThumb || downloads.find((d) => d.type === "image")?.url || "",
            type: downloads.some((d) => d.type === "video") ? "video" : "image",
            downloads
          }
        };
      } catch (error) {
        return {
          status: false,
          message: error.message
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/facebook/snapsave/index.js
var require_snapsave2 = __commonJS({
  "router/scrapr/facebook/snapsave/index.js"(exports, module) {
    var axios7 = __require("axios");
    var cheerio4 = __require("cheerio");
    function decodeSnapSave(data) {
      try {
        const regex = /eval\(function\(h,u,n,t,e,r\)\{.*?\}\("(.*?)",(\d+),"(.*?)",(\d+),(\d+),(\d+)\)\)/;
        const match = data.match(regex);
        if (match) {
          const h = match[1];
          const u = parseInt(match[2]);
          const n = match[3];
          const t = parseInt(match[4]);
          const e = parseInt(match[5]);
          const delimiter = n[e];
          const parts = h.split(delimiter);
          let decoded = "";
          for (let s of parts) {
            if (s === "") continue;
            let val = 0;
            for (let j = 0; j < s.length; j++) {
              val += n.indexOf(s[j]) * Math.pow(e, s.length - 1 - j);
            }
            decoded += String.fromCharCode(val - t);
          }
          return decodeURIComponent(escape(decoded));
        }
        return data;
      } catch (err) {
        return data;
      }
    }
    function extractFinalUrl(input) {
      if (!input) return null;
      let raw = input.trim().replace(/^["'\\]+|["'\\]+$/g, "");
      let isRender = false;
      if (raw.includes("get_progressApi")) {
        isRender = true;
        const tokenMatch = raw.match(/token=([^&'"]+)/);
        if (tokenMatch) {
          raw = tokenMatch[1];
        }
      }
      if (raw.includes(".") && !raw.startsWith("http")) {
        try {
          const payloadPart = raw.split(".")[1];
          if (payloadPart) {
            const payload = JSON.parse(
              Buffer.from(payloadPart, "base64").toString()
            );
            if (payload.video_url)
              return { url: payload.video_url, isRender: true };
            if (payload.url) return { url: payload.url, isRender: false };
          }
        } catch (e) {
        }
      }
      if (raw.startsWith("//")) return { url: "https:" + raw, isRender };
      if (raw.startsWith("/"))
        return { url: "https://snapsave.app" + raw, isRender };
      return { url: raw, isRender };
    }
    async function scrape(url) {
      try {
        const headers2 = {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
          Origin: "https://snapsave.app",
          Referer: "https://snapsave.app/id"
        };
        let finalUrl = url.trim();
        try {
          const redirectCheck = await axios7.get(finalUrl, {
            headers: headers2,
            maxRedirects: 5,
            timeout: 2e4
          });
          finalUrl = redirectCheck.request.res.responseUrl || finalUrl;
        } catch (e) {
        }
        const r1 = await axios7.get("https://snapsave.app/id", {
          headers: headers2,
          timeout: 2e4
        });
        const cookies = r1.headers["set-cookie"];
        const cookieStr = cookies ? cookies.map((c) => c.split(";")[0]).join("; ") : "";
        const params = new URLSearchParams();
        params.append("url", finalUrl);
        const response = await axios7.post(
          "https://snapsave.app/action.php?lang=id",
          params.toString(),
          {
            headers: {
              ...headers2,
              "Content-Type": "application/x-www-form-urlencoded",
              Cookie: cookieStr
            },
            timeout: 2e4
          }
        );
        const decodedHtml = decodeSnapSave(response.data);
        const $ = cheerio4.load(decodedHtml);
        const downloads = [];
        $("table tbody tr").each((i, el) => {
          const quality = $(el).find("td.video-quality").length ? $(el).find("td.video-quality").text().trim() : $(el).find("td").eq(0).text().trim();
          const renderStatus = $(el).find("td").eq(1).text().trim().toLowerCase();
          const linkAttr = $(el).find("a.btn-download").attr("href") || $(el).find("button").attr("onclick") || $(el).find("a").attr("href");
          const extracted = extractFinalUrl(linkAttr);
          if (extracted && extracted.url.startsWith("http")) {
            const hasAudio = renderStatus === "no" || renderStatus === "tidak" || !extracted.isRender;
            downloads.push({
              quality: quality || "Normal",
              url: extracted.url,
              hasAudio,
              type: "video"
            });
          }
        });
        if (downloads.length === 0) {
          throw new Error("Could not extract download links.");
        }
        const sorted = downloads.sort((a, b) => {
          if (a.hasAudio && !b.hasAudio) return -1;
          if (!a.hasAudio && b.hasAudio) return 1;
          const aVal = a.quality.toLowerCase();
          const bVal = b.quality.toLowerCase();
          if (aVal.includes("hd") || aVal.includes("720")) return -1;
          if (bVal.includes("hd") || bVal.includes("720")) return 1;
          return 0;
        });
        return {
          status: true,
          result: {
            title: "Facebook Video",
            thumbnail: "",
            type: "video",
            downloads: sorted
          }
        };
      } catch (error) {
        return {
          status: false,
          message: error.message
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/douyin/direct/index.js
var require_direct6 = __commonJS({
  "router/scrapr/douyin/direct/index.js"(exports, module) {
    var axios7 = __require("axios");
    var crypto5 = __require("crypto");
    async function getTtwid() {
      try {
        const postData = {
          region: "cn",
          aid: 1768,
          needFparam: "0",
          unionHost: "https://ttwid.bytedance.com",
          service: "www.ixigua.com",
          migrate_info: { ticket: "", src: "ucp" },
          cbUrlProtocol: "https"
        };
        const res = await axios7.post(
          "https://ttwid.bytedance.com/ttwid/union/register/",
          JSON.stringify(postData),
          {
            headers: {
              "Content-Type": "application/json",
              "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
            },
            timeout: 8e3
          }
        );
        const rawCookie = res.headers["set-cookie"]?.[0];
        if (rawCookie) {
          return rawCookie.split(";")[0];
        }
      } catch (_) {
      }
      return null;
    }
    function solveWafChallenge(html) {
      try {
        const csMatch = html.match(/cs\s*=\s*"([^"]+)"/);
        if (!csMatch) return null;
        const c = JSON.parse(Buffer.from(csMatch[1], "base64").toString("utf8"));
        const prefixBuf = Buffer.from(c.v.a, "base64");
        const expectHex = Buffer.from(c.v.c, "base64").toString("hex");
        for (let i = 0; i <= 1e6; i++) {
          const hash = crypto5.createHash("sha256").update(Buffer.concat([prefixBuf, Buffer.from(String(i))])).digest("hex");
          if (hash === expectHex) {
            c.d = Buffer.from(String(i)).toString("base64");
            return Buffer.from(JSON.stringify(c)).toString("base64");
          }
        }
      } catch (_) {
      }
      return null;
    }
    function extractCleanUrl(text) {
      if (!text || typeof text !== "string") return "";
      const match = text.match(/https?:\/\/[^\s]+/i);
      let clean2 = match ? match[0] : text.trim();
      if (!clean2.startsWith("http://") && !clean2.startsWith("https://")) {
        clean2 = "https://" + clean2;
      }
      return clean2;
    }
    function extractDouyinItemId(text) {
      if (!text || typeof text !== "string") return null;
      const match = text.match(/(?:video|note|share\/(?:video|slides))\b[\/?](\d{15,22})/i) || text.match(/modal_id=(\d{15,22})/i) || text.match(/group_id=(\d{15,22})/i) || text.match(/aweme_id=(\d{15,22})/i) || text.match(/\/(\d{18,20})\b/);
      return match ? match[1] : null;
    }
    function parseJSObject(slice) {
      let braceCount = 0, inStr = false, strChar = null, escape2 = false, endIdx = -1;
      for (let i = 0; i < slice.length; i++) {
        const c = slice[i];
        if (escape2) {
          escape2 = false;
          continue;
        }
        if (c === "\\") {
          escape2 = true;
          continue;
        }
        if (inStr) {
          if (c === strChar) inStr = false;
          continue;
        }
        if (c === '"' || c === "'") {
          inStr = true;
          strChar = c;
          continue;
        }
        if (c === "{") braceCount++;
        else if (c === "}") {
          braceCount--;
          if (braceCount === 0) {
            endIdx = i + 1;
            break;
          }
        }
      }
      if (endIdx !== -1) {
        try {
          return JSON.parse(slice.substring(0, endIdx));
        } catch (_) {
        }
      }
      return null;
    }
    function extractRouterOrSSRData(htmlStr) {
      if (!htmlStr || typeof htmlStr !== "string") return null;
      const markers = [
        "window._ROUTER_DATA =",
        "window._SSR_DATA =",
        "window._RENDER_DATA =",
        "window.__INIT_PROPS__ =",
        "window.SSR_HYDRATED_DATA ="
      ];
      for (const marker of markers) {
        const startIdx = htmlStr.indexOf(marker);
        if (startIdx === -1) continue;
        let slice = htmlStr.substring(startIdx + marker.length).trim();
        if (slice.startsWith('"') && slice.includes("%7B")) {
          try {
            const matchStr = slice.match(/^"([^"]+)"/);
            if (matchStr) slice = decodeURIComponent(matchStr[1]);
          } catch (_) {
          }
        } else if (slice.startsWith("%7B")) {
          try {
            slice = decodeURIComponent(slice);
          } catch (_) {
          }
        }
        const data = parseJSObject(slice);
        if (data) return data;
      }
      const scriptMatches = htmlStr.matchAll(
        /<script[^>]*id="RENDER_DATA"[^>]*>([\s\S]*?)<\/script>/gi
      );
      for (const m of scriptMatches) {
        try {
          const decoded = decodeURIComponent(m[1].trim());
          return JSON.parse(decoded);
        } catch (_) {
        }
      }
      return null;
    }
    async function fetchDouyinApi(itemId, cookieHeader = "") {
      try {
        const apiUrl = `https://www.iesdouyin.com/web/api/v2/aweme/iteminfo/?item_ids=${itemId}`;
        const res = await axios7.get(apiUrl, {
          headers: {
            "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 16_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.5 Mobile/15E148 Safari/604.1",
            Referer: "https://www.iesdouyin.com/",
            Accept: "application/json",
            Cookie: cookieHeader
          },
          timeout: 1e4
        });
        const d = res.data;
        if (d && d.item_list && d.item_list.length > 0) {
          return d.item_list[0];
        }
      } catch (_) {
      }
      return null;
    }
    function getItemFromData(data) {
      if (!data) return null;
      const loaderData = data.loaderData || {};
      for (const key in loaderData) {
        if (loaderData[key] && loaderData[key].videoInfoRes) {
          const itemList = loaderData[key].videoInfoRes.item_list;
          if (itemList && itemList.length > 0) return itemList[0];
        }
      }
      if (data.aweme && data.aweme.detail) return data.aweme.detail;
      if (data.item_list && data.item_list.length > 0) return data.item_list[0];
      if (data.aweme_detail) return data.aweme_detail;
      return null;
    }
    function buildResult(item) {
      const title = item.desc || item.share_info?.share_desc || "Douyin Content";
      const author = item.author ? item.author.nickname : "Douyin User";
      const thumbnail = item.video?.cover?.url_list?.[0] || item.images?.[0]?.url_list?.[0] || "";
      const downloads = [];
      if (item.images && item.images.length > 0) {
        item.images.forEach((img, i) => {
          const imgUrl = img.url_list?.[0] || img.download_url_list?.[0];
          if (imgUrl) {
            downloads.push({
              type: "image",
              quality: `Photo ${i + 1}`,
              url: imgUrl.replace(/^http:/, "https:")
            });
          }
        });
      } else {
        let videoUrl = item.video?.play_addr?.url_list?.[0] || item.video?.download_addr?.url_list?.[0];
        if (videoUrl) {
          videoUrl = videoUrl.replace(/^http:/, "https:").replace("playwm", "play");
          let videoId = null;
          try {
            videoId = new URL(videoUrl).searchParams.get("video_id");
          } catch (_) {
          }
          if (!videoId) {
            const m = videoUrl.match(/video_id=([^&]+)/);
            if (m) videoId = m[1];
          }
          const noWatermarkUrl = videoId ? `https://aweme.snssdk.com/aweme/v1/play/?video_id=${videoId}` : videoUrl;
          downloads.push({
            type: "video",
            quality: "HD No Watermark",
            url: noWatermarkUrl
          });
          downloads.push({
            type: "video",
            quality: "Standard",
            url: videoUrl
          });
        }
      }
      const musicUrl = item.music?.play_url?.url_list?.[0] || item.music?.play_url?.uri || null;
      if (musicUrl && typeof musicUrl === "string" && musicUrl.startsWith("http")) {
        downloads.push({
          type: "audio",
          quality: "Original Audio",
          url: musicUrl.replace(/^http:/, "https:")
        });
      }
      if (downloads.length === 0) {
        throw new Error("No downloadable media found.");
      }
      return {
        status: true,
        result: {
          title,
          author,
          thumbnail,
          type: item.images?.length ? "image" : "video",
          downloads
        }
      };
    }
    async function scrapeOnce(url) {
      try {
        if (!url || typeof url !== "string") throw new Error("Invalid URL.");
        const cleanUrl = extractCleanUrl(url);
        const mobileUA = "Mozilla/5.0 (iPhone; CPU iPhone OS 16_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.5 Mobile/15E148 Safari/604.1";
        const cookieJar = {};
        const saveCookies = (headers2) => {
          const raw = headers2?.["set-cookie"];
          if (!raw) return;
          (Array.isArray(raw) ? raw : [raw]).forEach((c) => {
            const part = c.split(";")[0];
            const [k, v] = part.split("=");
            if (k && v) cookieJar[k.trim()] = v.trim();
          });
        };
        const getCookieHeader = () => Object.entries(cookieJar).map(([k, v]) => `${k}=${v}`).join("; ");
        let targetUrl = cleanUrl;
        let itemId = extractDouyinItemId(cleanUrl);
        const initTtwid = await getTtwid();
        if (initTtwid) {
          const [k, v] = initTtwid.split("=");
          if (k && v) cookieJar[k.trim()] = v.trim();
        }
        if (cleanUrl.includes("v.douyin.com")) {
          try {
            const r1 = await axios7.get(cleanUrl, {
              headers: {
                "User-Agent": mobileUA,
                Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                Cookie: getCookieHeader()
              },
              maxRedirects: 0,
              validateStatus: (s) => s >= 200 && s < 400,
              timeout: 1e4
            });
            saveCookies(r1.headers);
            if (r1.headers.location) {
              targetUrl = r1.headers.location;
            }
          } catch (e) {
            if (e.response?.headers?.location) {
              saveCookies(e.response.headers);
              targetUrl = e.response.headers.location;
            }
          }
        }
        if (!itemId) itemId = extractDouyinItemId(targetUrl);
        const slidesMatch = targetUrl.match(/share\/slides\/([0-9]{15,22})/i);
        if (slidesMatch && slidesMatch[1]) {
          targetUrl = `https://www.iesdouyin.com/share/video/${slidesMatch[1]}/`;
          itemId = slidesMatch[1];
        }
        let htmlStr = "";
        try {
          const r2 = await axios7.get(targetUrl, {
            headers: {
              "User-Agent": mobileUA,
              Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
              "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
              Cookie: getCookieHeader(),
              Referer: "https://www.douyin.com/"
            },
            timeout: 15e3,
            validateStatus: () => true
          });
          saveCookies(r2.headers);
          htmlStr = typeof r2.data === "string" ? r2.data : "";
        } catch (_) {
        }
        if (htmlStr.includes("_wafchallengeid")) {
          const wafToken = solveWafChallenge(htmlStr);
          if (wafToken) {
            cookieJar["_wafchallengeid"] = wafToken;
            try {
              const rWaf = await axios7.get(targetUrl, {
                headers: {
                  "User-Agent": mobileUA,
                  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
                  "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
                  Cookie: getCookieHeader(),
                  Referer: targetUrl
                },
                timeout: 15e3,
                validateStatus: () => true
              });
              saveCookies(rWaf.headers);
              htmlStr = typeof rWaf.data === "string" ? rWaf.data : "";
            } catch (_) {
            }
          }
        }
        if (!itemId) itemId = extractDouyinItemId(targetUrl) || extractDouyinItemId(htmlStr);
        let parsedData = extractRouterOrSSRData(htmlStr);
        let item = getItemFromData(parsedData);
        if (!item) {
          try {
            const r3 = await axios7.get(targetUrl, {
              headers: {
                "User-Agent": mobileUA,
                Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
                "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
                Cookie: getCookieHeader(),
                Referer: "https://www.douyin.com/"
              },
              timeout: 15e3,
              validateStatus: () => true
            });
            saveCookies(r3.headers);
            htmlStr = typeof r3.data === "string" ? r3.data : "";
            parsedData = extractRouterOrSSRData(htmlStr);
            item = getItemFromData(parsedData);
          } catch (_) {
          }
        }
        if (!item && itemId) {
          const apiItem = await fetchDouyinApi(itemId, getCookieHeader());
          if (apiItem) return buildResult(apiItem);
        }
        if (!item) {
          const desktopUA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
          try {
            const fallbackRes = await axios7.get(targetUrl, {
              headers: {
                "User-Agent": desktopUA,
                Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
                Cookie: getCookieHeader()
              },
              timeout: 15e3,
              validateStatus: () => true
            });
            const fallbackHtmlStr = typeof fallbackRes.data === "string" ? fallbackRes.data : "";
            const fallbackData = extractRouterOrSSRData(fallbackHtmlStr);
            item = getItemFromData(fallbackData);
          } catch (_) {
          }
        }
        if (!item) {
          throw new Error("Could not find video data in Douyin page.");
        }
        return buildResult(item);
      } catch (error) {
        return {
          status: false,
          message: error.message
        };
      }
    }
    async function scrape(url) {
      let res;
      try {
        res = await scrapeOnce(url);
        if (!res || !res.status) {
          await new Promise((r) => setTimeout(r, 400));
          res = await scrapeOnce(url);
        }
      } catch (_) {
        await new Promise((r) => setTimeout(r, 400));
        res = await scrapeOnce(url);
      }
      return res;
    }
    module.exports = { scrape };
  }
});

// router/scrapr/bilibili/direct/index.js
var require_direct7 = __commonJS({
  "router/scrapr/bilibili/direct/index.js"(exports, module) {
    var axios7 = __require("axios");
    async function scrape(url) {
      try {
        const cleanUrl = url.trim();
        if (cleanUrl.includes("bilibili.tv")) {
          const urlObj = new URL(cleanUrl);
          const parts = urlObj.pathname.split("/").filter(Boolean);
          let apiInfo = null;
          let title = "Bilibili.tv Video";
          let thumbnail = "";
          const idxVideo = parts.indexOf("video");
          if (idxVideo !== -1) {
            const aid2 = parts[idxVideo + 1];
            if (aid2 && /^\d+$/.test(aid2)) apiInfo = { tipo: "video", id: aid2 };
          }
          const idxPlay = parts.indexOf("play");
          if (idxPlay !== -1) {
            const numericParts = parts.slice(idxPlay + 1).filter((p) => /^\d+$/.test(p));
            if (numericParts.length > 1) {
              apiInfo = { tipo: "anime", id: numericParts[1] };
            } else if (numericParts.length === 1) {
              apiInfo = { tipo: "anime", id: null, seasonId: numericParts[0] };
            }
          }
          if (!apiInfo) {
            throw new Error("Could not parse Bilibili.tv video or episode ID.");
          }
          if (apiInfo.tipo === "anime" && !apiInfo.id && apiInfo.seasonId) {
            try {
              const { data: epData } = await axios7.get(
                `https://api.bilibili.tv/intl/gateway/web/v2/ogv/play/episodes?season_id=${apiInfo.seasonId}&platform=web&s_locale=en_US`,
                { timeout: 8e3 }
              );
              if (epData?.data?.sections?.[0]?.episodes?.[0]) {
                const firstEp = epData.data.sections[0].episodes[0];
                apiInfo.id = firstEp.episode_id || firstEp.ep_id || firstEp.id;
                title = firstEp.title_display || title;
                thumbnail = firstEp.cover || thumbnail;
              }
            } catch (_) {
            }
          }
          const downloads2 = [];
          if (apiInfo.tipo === "anime" && (apiInfo.id || apiInfo.seasonId)) {
            const param = apiInfo.id ? `ep_id=${apiInfo.id}` : `season_id=${apiInfo.seasonId}`;
            const { data: v2Data } = await axios7.get(
              `https://api.bilibili.tv/intl/gateway/v2/ogv/playurl?${param}&platform=web&s_locale=en_US`,
              { timeout: 8e3 }
            );
            const streamList = v2Data?.data?.video_info?.stream_list || [];
            streamList.forEach((s) => {
              const playUrl2 = s.url || s.url_list?.[0]?.url || s.dash_video?.base_url || s.dash_video?.backup_url?.[0];
              if (playUrl2) {
                const quality = s.stream_info?.display_desc || s.stream_info?.description || (s.quality ? `${s.quality}p` : "720p");
                downloads2.push({
                  quality,
                  type: "video",
                  url: playUrl2.replace("http://", "https://")
                });
              }
            });
          }
          if (downloads2.length === 0) {
            throw new Error("No download streams returned from Bilibili.tv API.");
          }
          return {
            status: true,
            result: {
              title,
              thumbnail,
              type: "video",
              downloads: downloads2
            }
          };
        }
        const bvMatch = cleanUrl.match(/(BV[a-zA-Z0-9]+)/i);
        const bvid = bvMatch ? bvMatch[1] : null;
        const avMatch = cleanUrl.match(/(?:video\/av|[?&]aid=)(\d+)/i);
        const aid = avMatch ? avMatch[1] : null;
        if (!bvid && !aid) {
          throw new Error("Must be a valid Bilibili video URL (containing BV or AV id).");
        }
        const viewUrl = bvid ? `https://api.bilibili.com/x/web-interface/view?bvid=${bvid}` : `https://api.bilibili.com/x/web-interface/view?aid=${aid}`;
        const headers2 = {
          Referer: "https://www.bilibili.com/",
          "User-Agent": "Bilibili/1.0"
        };
        const { data: viewRes } = await axios7.get(viewUrl, { headers: headers2, timeout: 8e3 });
        if (!viewRes || viewRes.code !== 0 || !viewRes.data) {
          throw new Error(viewRes?.message || "Failed to fetch video details from Bilibili API.");
        }
        const data = viewRes.data;
        const cid = data.cid || data.pages?.[0]?.cid;
        const effectiveBvid = data.bvid || bvid;
        if (!cid) {
          throw new Error("Could not find video cid from Bilibili API.");
        }
        const playUrl = `https://api.bilibili.com/x/player/playurl?bvid=${effectiveBvid}&cid=${cid}&qn=64`;
        const { data: playRes } = await axios7.get(playUrl, { headers: headers2, timeout: 8e3 });
        const durl = playRes?.data?.durl || [];
        const downloads = durl.map((item) => ({
          quality: "720p",
          type: "video",
          url: item.url
        }));
        if (downloads.length === 0) {
          throw new Error("No download stream URLs returned from Bilibili API.");
        }
        return {
          status: true,
          result: {
            title: data.title || "Bilibili Video",
            thumbnail: data.pic || "",
            type: "video",
            author: {
              name: data.owner?.name || "Bilibili Creator",
              mid: data.owner?.mid
            },
            downloads
          }
        };
      } catch (error) {
        return {
          status: false,
          message: error.message
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/pixiv/ajax/index.js
var require_ajax = __commonJS({
  "router/scrapr/pixiv/ajax/index.js"(exports, module) {
    var axios7 = __require("axios");
    var CHROME_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
    async function scrape(url) {
      try {
        const illustIdMatch = url.match(/artworks\/(\d+)/) || url.match(/illust_id=(\d+)/);
        if (!illustIdMatch) throw new Error("Invalid Pixiv URL.");
        const illustId = illustIdMatch[1];
        let illustData = null;
        try {
          const res = await axios7.get(
            `https://www.pixiv.net/ajax/illust/${illustId}?lang=en`,
            {
              headers: {
                "User-Agent": CHROME_UA,
                Referer: "https://www.pixiv.net/"
              },
              timeout: 1e4
            }
          );
          if (res.data && !res.data.error && res.data.body) {
            illustData = res.data.body;
          }
        } catch (_) {
        }
        if (!illustData) {
          try {
            const pageRes = await axios7.get(
              `https://www.pixiv.net/en/artworks/${illustId}`,
              {
                headers: {
                  "User-Agent": CHROME_UA,
                  "Accept-Language": "en-US,en;q=0.9"
                },
                timeout: 1e4
              }
            );
            const html = pageRes.data;
            if (typeof html === "string") {
              const match = html.match(/id="meta-preload-data"\s+content='([^']+)'/i) || html.match(/id="meta-preload-data"\s+content="([^"]+)"/i);
              if (match && match[1]) {
                const rawContent = match[1].replace(/&quot;/g, '"').replace(/&amp;/g, "&");
                const preload = JSON.parse(rawContent);
                if (preload?.illust?.[illustId]) {
                  illustData = preload.illust[illustId];
                }
              }
            }
          } catch (_) {
          }
        }
        if (!illustData) {
          try {
            const oembedRes = await axios7.get(
              `https://embed.pixiv.net/oembed.php?url=https://www.pixiv.net/artworks/${illustId}`,
              { timeout: 1e4 }
            );
            if (oembedRes.data && oembedRes.data.title) {
              const d = oembedRes.data;
              const authorIdMatch = d.author_url ? d.author_url.match(/users\/(\d+)/) : null;
              return {
                status: true,
                result: {
                  title: `${d.title} by ${d.author_name}`,
                  thumbnail: d.thumbnail_url || `https://pixiv.re/${illustId}.jpg`,
                  type: d.work_type === "ugoira" ? "video" : "image",
                  author: {
                    name: d.author_name || "Pixiv Artist",
                    id: authorIdMatch ? authorIdMatch[1] : ""
                  },
                  downloads: [
                    {
                      type: "image",
                      quality: "Original",
                      url: `https://pixiv.re/${illustId}.jpg`
                    }
                  ]
                }
              };
            }
          } catch (_) {
          }
        }
        if (!illustData) {
          throw new Error("Could not fetch Pixiv artwork data.");
        }
        const isUgoira = String(illustData.illustType) === "2" || illustData.illustType == 2 || illustData.type === "ugoira";
        const title = illustData.title || illustData.illustTitle ? `${illustData.title || illustData.illustTitle} by ${illustData.userName || illustData.userAccount || "Artist"}` : "Pixiv Artwork";
        const downloads = [];
        if (isUgoira) {
          const ugoiraThumb = `https://pixiv.re/${illustId}.gif`;
          downloads.push({
            type: "video",
            quality: "MP4 Animation",
            url: `https://ugoira.com/api/mp4/${illustId}`
          });
          downloads.push({
            type: "image",
            quality: "GIF Animation",
            url: ugoiraThumb
          });
        } else {
          const pageCount = illustData.pageCount || 1;
          const originalUrl = illustData.urls?.original;
          if (originalUrl) {
            for (let i = 0; i < pageCount; i++) {
              const quality = pageCount > 1 ? `Page ${i + 1}` : "Original";
              let pageUrl = originalUrl.replace("_p0", `_p${i}`);
              pageUrl = pageUrl.replace("i.pximg.net", "i.pixiv.re");
              downloads.push({
                type: "image",
                quality,
                url: pageUrl
              });
            }
          } else {
            downloads.push({
              type: "image",
              quality: "Original",
              url: `https://pixiv.re/${illustId}.jpg`
            });
          }
        }
        const thumbnail = isUgoira ? `https://pixiv.re/${illustId}.gif` : illustData.urls?.regular?.replace("i.pximg.net", "i.pixiv.re") || illustData.urls?.original?.replace("i.pximg.net", "i.pixiv.re") || `https://pixiv.re/${illustId}.jpg`;
        return {
          status: true,
          result: {
            title,
            thumbnail,
            type: isUgoira ? "video" : "image",
            author: {
              name: illustData.userName || "Pixiv Artist",
              id: illustData.userId || ""
            },
            downloads
          }
        };
      } catch (error) {
        return {
          status: false,
          message: error.message
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/rednote/direct/index.js
var require_direct8 = __commonJS({
  "router/scrapr/rednote/direct/index.js"(exports, module) {
    var axios7 = __require("axios");
    var CHROME_MOBILE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 16_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.5 Mobile/15E148 Safari/604.1";
    var CHROME_DESKTOP_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
    function isLandingOrErrorPage(title, imgUrl) {
      const invalidTitles = [
        "\u4F60\u7684\u751F\u6D3B\u5174\u8DA3\u793E\u533A",
        "\u4F60\u8BBF\u95EE\u7684\u9875\u9762\u4E0D\u89C1\u4E86",
        "\u9875\u9762\u4E0D\u89C1\u4E86",
        "404 Not Found",
        "Page Not Found"
      ];
      if (title && invalidTitles.some((t) => title.includes(t))) return true;
      if (imgUrl && (imgUrl.includes("e6214e4fbfae2cf14d634d4296916e8a5eaefdf4") || imgUrl.includes("fe-platform"))) {
        return true;
      }
      return false;
    }
    function findNoteObjectFromState(state) {
      if (!state) return null;
      if (state.noteData?.data?.noteData) {
        const nd = state.noteData.data.noteData;
        if (nd.title || nd.desc || nd.imageList || nd.video) return nd;
      }
      if (state.note?.noteDetailMap) {
        const map = state.note.noteDetailMap;
        for (const k of Object.keys(map)) {
          const item = map[k]?.note || map[k];
          if (item && !Array.isArray(item) && (item.title || item.desc || item.imageList || item.video)) {
            return item;
          }
        }
      }
      const alt = [
        state.noteData?.note,
        state.noteData,
        state.note?.firstNote,
        state.feed?.note,
        state.firstNote
      ];
      for (const cand of alt) {
        if (cand && !Array.isArray(cand) && (cand.title || cand.desc || cand.imageList || cand.video)) {
          return cand;
        }
      }
      return null;
    }
    function extractMediaFromHtml(htmlContent, sourceUrl) {
      const htmlStr = typeof htmlContent === "string" ? htmlContent : "";
      const matchState = htmlStr.match(/window\.__INITIAL_STATE__\s*=\s*(\{[\s\S]+?\});?<\/script>/) || htmlStr.match(/window\.__INITIAL_DATA__\s*=\s*(\{[\s\S]+?\});?<\/script>/) || htmlStr.match(/__INITIAL_STATE__\s*=\s*(\{[\s\S]+?\});?<\/script>/) || htmlStr.match(/window\.__PRELOADED_STATE__\s*=\s*(\{[\s\S]+?\});?<\/script>/);
      if (matchState) {
        try {
          const rawJson = matchState[1].replace(/;\s*$/, "").replace(/:\s*undefined/g, ":null");
          const state = JSON.parse(rawJson);
          const noteData = findNoteObjectFromState(state);
          if (noteData) {
            const title = noteData.title || noteData.desc || "RedNote Post";
            const author = noteData.user?.nickname || noteData.user?.nickName || "RedNote Creator";
            let thumbnail = "";
            const downloads = [];
            if (noteData.imageList && noteData.imageList.length > 0) {
              const firstImg = noteData.imageList[0].urlDefault || noteData.imageList[0].urlOriginal || noteData.imageList[0].url;
              if (firstImg) thumbnail = firstImg.startsWith("//") ? `https:${firstImg}` : firstImg;
            }
            if (!isLandingOrErrorPage(title, thumbnail)) {
              if (noteData.video && noteData.video.media) {
                const streamObj = noteData.video.media.stream || {};
                let videoUrl = null;
                const codecs = ["h264", "h265", "h266", "av1"];
                for (const c of codecs) {
                  if (Array.isArray(streamObj[c]) && streamObj[c].length > 0) {
                    const firstStream = streamObj[c][0];
                    videoUrl = firstStream.masterUrl || firstStream.backupUrls?.[0] || firstStream.url;
                    if (videoUrl) break;
                  }
                }
                if (!videoUrl && noteData.video.media.video) {
                  videoUrl = noteData.video.media.video.masterUrl;
                }
                if (videoUrl) {
                  if (videoUrl.startsWith("//")) videoUrl = `https:${videoUrl}`;
                  downloads.push({
                    type: "video",
                    quality: "HD Video",
                    url: videoUrl
                  });
                }
              }
              if (noteData.imageList && noteData.imageList.length > 0) {
                noteData.imageList.forEach((img, i) => {
                  let u = img.urlOriginal || img.urlDefault || img.url;
                  if (u) {
                    if (u.startsWith("//")) u = `https:${u}`;
                    downloads.push({
                      type: "image",
                      quality: `Photo ${i + 1}`,
                      url: u
                    });
                  }
                });
              }
              if (downloads.length > 0) {
                return {
                  title,
                  thumbnail: thumbnail || downloads[0].url,
                  type: noteData.video ? "video" : "image",
                  author: { name: author },
                  downloads
                };
              }
            }
          }
        } catch (_) {
        }
      }
      const ogTitleMatch = htmlStr.match(/<meta\s+property="og:title"\s+content="([^"]+)"/i) || htmlStr.match(/<meta\s+name="og:title"\s+content="([^"]+)"/i) || htmlStr.match(/<title>([^<]+)<\/title>/i);
      const ogImageMatch = htmlStr.match(/<meta\s+property="og:image"\s+content="([^"]+)"/i) || htmlStr.match(/<meta\s+name="og:image"\s+content="([^"]+)"/i);
      const ogVideoMatch = htmlStr.match(/<meta\s+property="og:video"\s+content="([^"]+)"/i) || htmlStr.match(/<meta\s+property="og:video:url"\s+content="([^"]+)"/i);
      let rawTitle = ogTitleMatch ? ogTitleMatch[1] : "";
      let rawImage = ogImageMatch ? ogImageMatch[1] : "";
      if (rawImage.startsWith("//")) rawImage = `https:${rawImage}`;
      if (!isLandingOrErrorPage(rawTitle, rawImage) && (ogImageMatch || ogVideoMatch)) {
        const title = rawTitle.replace(/ - (?:小红书|RedNote).*/i, "").trim() || "RedNote Post";
        const downloads = [];
        if (ogVideoMatch) {
          let vUrl = ogVideoMatch[1];
          if (vUrl.startsWith("//")) vUrl = `https:${vUrl}`;
          downloads.push({ type: "video", quality: "HD Video", url: vUrl });
        }
        if (ogImageMatch && rawImage) {
          downloads.push({ type: "image", quality: "Photo", url: rawImage });
        }
        if (downloads.length > 0) {
          return {
            title,
            thumbnail: rawImage || downloads[0].url,
            type: ogVideoMatch ? "video" : "image",
            author: { name: "RedNote Creator" },
            downloads
          };
        }
      }
      return null;
    }
    async function scrape(url) {
      try {
        const cleanUrlMatch = url.match(/https?:\/\/[^\s]+/i);
        let cleanUrl = cleanUrlMatch ? cleanUrlMatch[0] : url;
        let extractedNoteId = null;
        const userAgentsToTry = [CHROME_DESKTOP_UA, CHROME_MOBILE_UA];
        if (cleanUrl.includes("xhslink.com") || cleanUrl.includes("xhslink.cn")) {
          for (const ua of userAgentsToTry) {
            try {
              const redirectRes = await axios7.get(cleanUrl, {
                headers: { "User-Agent": ua },
                maxRedirects: 5,
                timeout: 1e4
              });
              const resHtml = typeof redirectRes.data === "string" ? redirectRes.data : "";
              const extracted = extractMediaFromHtml(resHtml, cleanUrl);
              if (extracted) {
                return { status: true, result: extracted };
              }
              const locationHdr = redirectRes.headers?.location || "";
              const targetSearchStr = `${redirectRes.request?.res?.responseUrl || ""} ${locationHdr} ${resHtml}`;
              const noteIdMatch = targetSearchStr.match(/\/([a-f0-9]{24})/i);
              if (noteIdMatch) extractedNoteId = noteIdMatch[1];
              if (redirectRes.request?.res?.responseUrl && !redirectRes.request.res.responseUrl.includes("xhslink.com")) {
                cleanUrl = redirectRes.request.res.responseUrl;
                break;
              }
            } catch (_) {
            }
          }
        }
        if (!extractedNoteId) {
          const noteIdMatch = cleanUrl.match(/\/(?:explore|discovery\/item|red_video)\/([a-f0-9]{24})/i) || cleanUrl.match(/\/([a-f0-9]{24})/i);
          if (noteIdMatch) extractedNoteId = noteIdMatch[1];
        }
        const urlsToTry = [];
        if (cleanUrl && !cleanUrl.includes("xhslink.com") && !cleanUrl.includes("xhslink.cn")) {
          urlsToTry.push(cleanUrl);
        }
        if (extractedNoteId) {
          urlsToTry.push(`https://www.xiaohongshu.com/discovery/item/${extractedNoteId}`);
          urlsToTry.push(`https://www.xiaohongshu.com/explore/${extractedNoteId}`);
          urlsToTry.push(`https://www.rednote.com/discovery/item/${extractedNoteId}`);
          urlsToTry.push(`https://www.rednote.com/explore/${extractedNoteId}`);
        }
        for (const targetUrl of urlsToTry) {
          for (const ua of userAgentsToTry) {
            try {
              const res = await axios7.get(targetUrl, {
                headers: {
                  "User-Agent": ua,
                  Cookie: "a1=18a1234567890abcdef1234567890abc; webId=1234567890abcdef",
                  "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8"
                },
                timeout: 1e4,
                maxRedirects: 5
              });
              const extracted = extractMediaFromHtml(res.data, targetUrl);
              if (extracted) {
                return { status: true, result: extracted };
              }
            } catch (_) {
            }
          }
        }
        throw new Error("RedNote post not found or link has expired.");
      } catch (error) {
        return {
          status: false,
          message: error.message
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/reddit/rapidsave/index.js
var require_rapidsave = __commonJS({
  "router/scrapr/reddit/rapidsave/index.js"(exports, module) {
    var axios7 = __require("axios");
    function extractCleanUrl(text) {
      if (!text || typeof text !== "string") return "";
      const match = text.match(/https?:\/\/[^\s]+/i);
      let clean2 = match ? match[0] : text.trim();
      if (!clean2.startsWith("http://") && !clean2.startsWith("https://")) {
        clean2 = "https://" + clean2;
      }
      return clean2;
    }
    async function resolveCanonicalUrl(url) {
      try {
        const res = await axios7.get(url, {
          headers: {
            "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 16_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.5 Mobile/15E148 Safari/604.1"
          },
          maxRedirects: 0,
          validateStatus: (s) => s >= 200 && s < 400,
          timeout: 1e4
        });
        if (res.headers.location) {
          return res.headers.location;
        }
      } catch (e) {
        if (e.response?.headers?.location) {
          return e.response.headers.location;
        }
      }
      return url;
    }
    async function scrape(url) {
      try {
        if (!url || typeof url !== "string") throw new Error("Invalid URL.");
        const cleanUrl = extractCleanUrl(url);
        let targetUrl = cleanUrl;
        if (cleanUrl.includes("/s/")) {
          targetUrl = await resolveCanonicalUrl(cleanUrl);
        }
        const rapidUrl = `https://rapidsave.com/info?url=${encodeURIComponent(targetUrl)}`;
        const res = await axios7.get(rapidUrl, {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
            Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
            Referer: "https://rapidsave.com/"
          },
          timeout: 15e3
        });
        const html = typeof res.data === "string" ? res.data : "";
        const dlMatch = html.match(/class="downloadbutton"[^>]*href="([^"]+)"/i) || html.match(/href="([^"]*sd\.rapidsave\.com\/download\.php[^"]*)"/i) || html.match(/href="([^"]*download[^"]*)"/i);
        if (!dlMatch) {
          if (html.includes("alert-info") && html.includes("Reddit is limiting")) {
            throw new Error("Reddit is limiting upstream access on RapidSave.");
          }
          throw new Error("Could not extract video download link from RapidSave.");
        }
        let title = "Reddit Video";
        const titleMatch = html.match(/class="text-center">([^<]+)<\/p>/i) || html.match(/<h2>([\s\S]*?)<\/h2>/i) || html.match(/<strong>([\s\S]*?)<\/strong>/i);
        if (titleMatch && titleMatch[1].trim()) {
          title = titleMatch[1].trim();
        } else {
          const slugMatch = targetUrl.match(/comments\/[^\/]+\/([^\/\?#]+)/);
          if (slugMatch && slugMatch[1]) {
            title = decodeURIComponent(slugMatch[1].replace(/_/g, " "));
          }
        }
        const thumbMatch = html.match(/<img[^>]+src="([^">]*thumbs\.rapidsave\.com[^">]*)"/i);
        const thumbnail = thumbMatch ? thumbMatch[1] : "";
        const videoUrl = dlMatch[1].replace(/&amp;/g, "&");
        let audioUrl = null;
        try {
          const parsed = new URL(videoUrl);
          const audioParam = parsed.searchParams.get("audio_url");
          if (audioParam && audioParam.startsWith("http")) {
            audioUrl = audioParam;
          }
        } catch (_) {
        }
        const downloads = [
          {
            type: "video",
            quality: "HD Video (with Audio)",
            url: videoUrl
          }
        ];
        if (audioUrl) {
          downloads.push({
            type: "audio",
            quality: "Audio Track",
            url: audioUrl
          });
        }
        return {
          status: true,
          result: {
            title,
            thumbnail,
            type: "video",
            downloads
          }
        };
      } catch (error) {
        return {
          status: false,
          message: error.message
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/terabox/sechno/index.js
var require_sechno = __commonJS({
  "router/scrapr/terabox/sechno/index.js"(exports, module) {
    var axios7 = __require("axios");
    function extractCleanUrl(text) {
      if (!text || typeof text !== "string") return "";
      const match = text.match(/https?:\/\/[^\s]+/i);
      let clean2 = match ? match[0] : text.trim();
      if (!clean2.startsWith("http://") && !clean2.startsWith("https://")) {
        clean2 = "https://" + clean2;
      }
      return clean2;
    }
    async function scrape(url) {
      try {
        if (!url || typeof url !== "string") throw new Error("Invalid URL.");
        const cleanUrl = extractCleanUrl(url);
        const apiUrl = "https://sechno.com/api/terabox";
        const res = await axios7.post(
          apiUrl,
          { url: cleanUrl },
          {
            headers: {
              "Content-Type": "application/json",
              "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
              Referer: "https://sechno.com/tools/terabox-downloader"
            },
            timeout: 1e4
          }
        );
        const data = res.data;
        if (!data || !data.success) {
          throw new Error(data?.error || "Failed to resolve TeraBox link.");
        }
        const title = data.title || "TeraBox Shared Files";
        const files = Array.isArray(data.files) ? data.files : [];
        if (files.length === 0) {
          throw new Error("No files found in TeraBox share.");
        }
        const downloads = [];
        files.forEach((f) => {
          if (f.isDir) return;
          if (f.downloadUrl) {
            downloads.push({
              type: "file",
              filename: f.filename,
              size: f.sizeFormatted || `${f.size} B`,
              quality: "Direct Download",
              url: f.downloadUrl
            });
          }
          if (f.streamUrl) {
            downloads.push({
              type: "video",
              filename: f.filename,
              size: f.sizeFormatted || `${f.size} B`,
              quality: "Fast Stream (m3u8)",
              url: f.streamUrl
            });
          }
        });
        const firstThumb = files.find((f) => f.thumbUrl)?.thumbUrl || "";
        return {
          status: true,
          result: {
            title,
            thumbnail: firstThumb,
            totalFiles: files.length,
            downloads
          }
        };
      } catch (error) {
        let msg = error.message;
        if (msg.includes("timeout") || msg.includes("ECONNABORTED")) {
          msg = "TeraBox resolver service (sechno) timed out or is unresponsive.";
        }
        return {
          status: false,
          message: msg
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/resolver/sfile/index.js
var require_sfile = __commonJS({
  "router/scrapr/resolver/sfile/index.js"(exports, module) {
    var axios7 = __require("axios");
    var cheerio4 = __require("cheerio");
    var DEFAULT_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
    function extractCleanUrl(text) {
      if (!text || typeof text !== "string") return "";
      const match = text.match(/https?:\/\/[^\s]+/i);
      let clean2 = match ? match[0] : text.trim();
      if (!clean2.startsWith("http://") && !clean2.startsWith("https://")) {
        clean2 = "https://" + clean2;
      }
      return clean2;
    }
    function parseCookies(setCookieHeaders) {
      if (!setCookieHeaders) return "";
      const headers2 = Array.isArray(setCookieHeaders) ? setCookieHeaders : [setCookieHeaders];
      return headers2.map((c) => c.split(";")[0].trim()).filter(Boolean).join("; ");
    }
    function mergeCookies(oldCookie, newCookie) {
      const map = /* @__PURE__ */ new Map();
      const add = (str) => {
        if (!str) return;
        str.split(";").forEach((pair) => {
          const idx = pair.indexOf("=");
          if (idx !== -1) {
            map.set(pair.slice(0, idx).trim(), pair.slice(idx + 1).trim());
          }
        });
      };
      add(oldCookie);
      add(newCookie);
      return Array.from(map.entries()).map(([k, v]) => `${k}=${v}`).join("; ");
    }
    async function scrape(url) {
      try {
        if (!url || typeof url !== "string") throw new Error("Invalid URL.");
        const cleanUrl = extractCleanUrl(url);
        let cookie = "";
        const res1 = await axios7.get(cleanUrl, {
          headers: {
            "User-Agent": DEFAULT_UA,
            Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9"
          },
          timeout: 15e3,
          maxRedirects: 5
        });
        cookie = parseCookies(res1.headers["set-cookie"]);
        const $1 = cheerio4.load(res1.data);
        let title = $1('meta[property="og:title"]').attr("content") || $1("h1").first().text().trim() || "Sfile Download";
        title = title.replace(/\s*-\s*Sfile\.co$/i, "").trim();
        let size = "";
        const desc = $1('meta[property="og:description"]').attr("content") || "";
        const sizeMatch = desc.match(/size\s+([0-9.]+\s*[KMGT]?B)/i);
        if (sizeMatch) {
          size = sizeMatch[1];
        } else {
          const rawText = $1("body").text();
          const matchText = rawText.match(/([0-9.]+\s*(?:KB|MB|GB|B))/i);
          if (matchText) size = matchText[1];
        }
        const downloadBtn = $1("#download, a[data-dw-url]");
        const dwUrl = downloadBtn.attr("data-dw-url");
        if (!dwUrl) {
          throw new Error("Could not find download gate link on Sfile page.");
        }
        const gateUrl = dwUrl.startsWith("http") ? dwUrl : new URL(dwUrl, cleanUrl).href;
        const res2 = await axios7.get(gateUrl, {
          headers: {
            "User-Agent": DEFAULT_UA,
            Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9",
            Referer: cleanUrl,
            Cookie: cookie
          },
          timeout: 15e3,
          maxRedirects: 5
        });
        const newCookies = parseCookies(res2.headers["set-cookie"]);
        cookie = mergeCookies(cookie, newCookies);
        const html2 = typeof res2.data === "string" ? res2.data : "";
        if (html2.includes("download link for this file has expired")) {
          throw new Error("Sfile download session expired.");
        }
        let directUrl = "";
        const fileMatches = html2.match(
          /https?:\\?\/\\?\/download\d*\.sfile\.co\\?\/downloadfile\\?\/[^\s"']+/gi
        );
        if (fileMatches && fileMatches.length > 0) {
          directUrl = fileMatches[0].replace(/\\/g, "");
        }
        if (!directUrl) {
          const directMatch = html2.match(
            /data-direct-download=["']([^"']+)["']/i
          );
          if (directMatch) {
            directUrl = directMatch[1].replace(/&amp;/g, "&");
          }
        }
        if (!directUrl) {
          const $2 = cheerio4.load(html2);
          directUrl = $2("#download").attr("href") || "";
          if (directUrl === "#" || !directUrl.startsWith("http")) {
            directUrl = "";
          }
        }
        if (!directUrl) {
          throw new Error("Could not extract final direct download URL from Sfile.");
        }
        return {
          status: true,
          result: {
            title,
            filename: title,
            size: size || "Unknown",
            url: directUrl,
            downloads: [
              {
                type: "file",
                quality: "Direct Download",
                url: directUrl
              }
            ]
          }
        };
      } catch (error) {
        return {
          status: false,
          message: error.message
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/resolver/mediafire/index.js
var require_mediafire = __commonJS({
  "router/scrapr/resolver/mediafire/index.js"(exports, module) {
    var axios7 = __require("axios");
    var cheerio4 = __require("cheerio");
    var DEFAULT_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
    function extractCleanUrl(text) {
      if (!text || typeof text !== "string") return "";
      const match = text.match(/https?:\/\/[^\s]+/i);
      let clean2 = match ? match[0] : text.trim();
      if (!clean2.startsWith("http://") && !clean2.startsWith("https://")) {
        clean2 = "https://" + clean2;
      }
      return clean2;
    }
    async function scrape(url) {
      try {
        if (!url || typeof url !== "string") throw new Error("Invalid URL.");
        const cleanUrl = extractCleanUrl(url);
        const res = await axios7.get(cleanUrl, {
          headers: {
            "User-Agent": DEFAULT_UA,
            Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9"
          },
          timeout: 15e3,
          maxRedirects: 5
        });
        const html = typeof res.data === "string" ? res.data : "";
        if (html.includes("error.php?errno=") || res.status === 404) {
          throw new Error("MediaFire file not found or has been removed.");
        }
        const $ = cheerio4.load(html);
        let directUrl = $("#downloadButton").attr("href") || "";
        if (!directUrl || !directUrl.startsWith("http")) {
          const match = html.match(
            /href=["'](https?:\/\/download\d*\.mediafire\.com\/[^"']+)["']/i
          );
          if (match) directUrl = match[1];
        }
        if (!directUrl) {
          const aria = $('a[aria-label^="Download file"]').attr("href");
          if (aria && aria.startsWith("http")) directUrl = aria;
        }
        if (!directUrl) {
          throw new Error("Could not find direct download link on MediaFire page.");
        }
        let filename = $(".filename").first().text().trim();
        if (!filename) {
          const aria = $('a[aria-label^="Download file"]').attr("aria-label");
          if (aria) {
            filename = aria.replace(/^Download file\s*/i, "").trim();
          }
        }
        if (!filename) {
          filename = $('meta[property="og:title"]').attr("content") || "MediaFire File";
        }
        let size = "";
        const sizeLi = $("ul.details li:contains('File size:')");
        if (sizeLi.length > 0) {
          size = sizeLi.find("span").text().trim();
        }
        if (!size) {
          const sizeMatch = html.match(/\(([\d.]+\s*(?:MB|GB|KB|B))\)/i);
          if (sizeMatch) size = sizeMatch[1];
        }
        return {
          status: true,
          result: {
            title: filename,
            filename,
            size: size || "Unknown",
            url: directUrl,
            downloads: [
              {
                type: "file",
                quality: "Direct Download",
                url: directUrl
              }
            ]
          }
        };
      } catch (error) {
        return {
          status: false,
          message: error.message
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/resolver/unshorten/index.js
var require_unshorten = __commonJS({
  "router/scrapr/resolver/unshorten/index.js"(exports, module) {
    var axios7 = __require("axios");
    var DEFAULT_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
    function extractCleanUrl(text) {
      if (!text || typeof text !== "string") return "";
      const match = text.match(/https?:\/\/[^\s]+/i);
      let clean2 = match ? match[0] : text.trim();
      if (!clean2.startsWith("http://") && !clean2.startsWith("https://")) {
        clean2 = "https://" + clean2;
      }
      return clean2;
    }
    async function scrape(url, options = {}) {
      try {
        if (!url || typeof url !== "string") throw new Error("Invalid URL.");
        const initialUrl = extractCleanUrl(url);
        const autoResolve = options.autoResolve !== false;
        let currentUrl = initialUrl;
        const visited = /* @__PURE__ */ new Set();
        const hops = [currentUrl];
        const maxHops = 10;
        for (let i = 0; i < maxHops; i++) {
          if (visited.has(currentUrl)) break;
          visited.add(currentUrl);
          const res = await axios7({
            url: currentUrl,
            method: "GET",
            headers: {
              "User-Agent": DEFAULT_UA,
              Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
              "Accept-Language": "en-US,en;q=0.9"
            },
            maxRedirects: 0,
            validateStatus: (status) => status >= 200 && status < 400,
            timeout: 1e4
          });
          if (res.status >= 300 && res.status < 400 && res.headers.location) {
            const nextUrl = new URL(res.headers.location, currentUrl).href;
            currentUrl = nextUrl;
            hops.push(currentUrl);
            continue;
          }
          const html = typeof res.data === "string" ? res.data : "";
          const metaRefresh = html.match(
            /<meta[^>]+http-equiv=["']refresh["'][^>]+content=["'][^"']*url=([^"']+)["']/i
          );
          if (metaRefresh && metaRefresh[1]) {
            const nextUrl = new URL(metaRefresh[1].trim(), currentUrl).href;
            currentUrl = nextUrl;
            hops.push(currentUrl);
            continue;
          }
          break;
        }
        if (autoResolve) {
          if (/https?:\/\/(?:www\.)?mediafire\.com\//i.test(currentUrl)) {
            const mediafire2 = require_mediafire();
            const mfRes = await mediafire2.scrape(currentUrl);
            if (mfRes.status && mfRes.result) {
              return {
                status: true,
                result: {
                  ...mfRes.result,
                  originalUrl: initialUrl,
                  destinationUrl: currentUrl,
                  hops
                }
              };
            }
          }
          if (/https?:\/\/(?:www\.)?sfile\.(?:co|mobi)\//i.test(currentUrl)) {
            const sfile = require_sfile();
            const sfileRes = await sfile.scrape(currentUrl);
            if (sfileRes.status && sfileRes.result) {
              return {
                status: true,
                result: {
                  ...sfileRes.result,
                  originalUrl: initialUrl,
                  destinationUrl: currentUrl,
                  hops
                }
              };
            }
          }
        }
        return {
          status: true,
          result: {
            title: "Unshortened URL",
            originalUrl: initialUrl,
            destinationUrl: currentUrl,
            url: currentUrl,
            hops,
            downloads: [
              {
                type: "link",
                quality: "Direct Link",
                url: currentUrl
              }
            ]
          }
        };
      } catch (error) {
        return {
          status: false,
          message: error.message
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/resolver/pixeldrain/index.js
var require_pixeldrain = __commonJS({
  "router/scrapr/resolver/pixeldrain/index.js"(exports, module) {
    var axios7 = __require("axios");
    function formatBytes(bytes) {
      if (!bytes || isNaN(bytes)) return "Unknown";
      const units = ["B", "KB", "MB", "GB", "TB"];
      let i = 0;
      let num3 = Number(bytes);
      while (num3 >= 1024 && i < units.length - 1) {
        num3 /= 1024;
        i++;
      }
      return `${num3.toFixed(2)} ${units[i]}`;
    }
    async function scrape(url) {
      try {
        if (!url || typeof url !== "string") {
          throw new Error("Invalid Pixeldrain URL or ID.");
        }
        const idMatch = url.match(
          /pixeldrain\.com\/(?:u|d|l|api\/file|api\/filesystem)\/([a-zA-Z0-9_-]+)/i
        ) || url.match(/^([a-zA-Z0-9_-]{6,16})$/);
        if (!idMatch) throw new Error("Invalid Pixeldrain URL or ID.");
        const id = idMatch[1];
        const isFs = url.includes("/d/") || url.includes("/filesystem/");
        const isList = url.includes("/l/") || url.includes("/list/");
        if (isList) {
          const res = await axios7.get(`https://pixeldrain.com/api/list/${id}`, {
            timeout: 15e3
          });
          const data = res.data;
          if (!data || !data.success) throw new Error("Pixeldrain list not found.");
          return {
            status: true,
            result: {
              title: data.title || "Pixeldrain Album",
              type: "album",
              trackCount: data.files?.length || 0,
              downloads: (data.files || []).map((f) => ({
                type: "file",
                filename: f.name,
                size: formatBytes(f.size),
                url: `https://pixeldrain.com/api/file/${f.id}?download`
              }))
            }
          };
        }
        if (isFs) {
          const res = await axios7.get(
            `https://pixeldrain.com/api/filesystem/${id}?stat`,
            { timeout: 15e3 }
          );
          const data = res.data;
          const file2 = data?.path?.[data?.base_index ?? 0];
          if (!file2) throw new Error("Pixeldrain file not found.");
          const directUrl2 = `https://pixeldrain.com/api/filesystem${file2.path || "/" + id}?attach`;
          return {
            status: true,
            result: {
              title: file2.name || "Pixeldrain File",
              filename: file2.name,
              size: formatBytes(file2.file_size),
              url: directUrl2,
              downloads: [
                { type: "file", quality: "Direct Download", url: directUrl2 }
              ]
            }
          };
        }
        try {
          const res = await axios7.get(
            `https://pixeldrain.com/api/file/${id}/info`,
            { timeout: 15e3 }
          );
          const data = res.data;
          if (data && data.success) {
            const directUrl2 = `https://pixeldrain.com/api/file/${id}?download`;
            return {
              status: true,
              result: {
                title: data.name || "Pixeldrain File",
                filename: data.name,
                size: formatBytes(data.size),
                url: directUrl2,
                downloads: [
                  { type: "file", quality: "Direct Download", url: directUrl2 }
                ]
              }
            };
          }
        } catch (_) {
        }
        const fsRes = await axios7.get(
          `https://pixeldrain.com/api/filesystem/${id}?stat`,
          { timeout: 15e3 }
        );
        const fsData = fsRes.data;
        const file = fsData?.path?.[fsData?.base_index ?? 0];
        if (!file) throw new Error("Pixeldrain file not found.");
        const directUrl = `https://pixeldrain.com/api/filesystem${file.path || "/" + id}?attach`;
        return {
          status: true,
          result: {
            title: file.name || "Pixeldrain File",
            filename: file.name,
            size: formatBytes(file.file_size),
            url: directUrl,
            downloads: [
              { type: "file", quality: "Direct Download", url: directUrl }
            ]
          }
        };
      } catch (error) {
        return {
          status: false,
          message: error.message || "Failed to resolve Pixeldrain link."
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/resolver/catbox/index.js
var require_catbox = __commonJS({
  "router/scrapr/resolver/catbox/index.js"(exports, module) {
    var axios7 = __require("axios");
    var cheerio4 = __require("cheerio");
    function formatBytes(bytes) {
      if (!bytes || isNaN(bytes)) return "Unknown";
      const units = ["B", "KB", "MB", "GB", "TB"];
      let i = 0;
      let num3 = Number(bytes);
      while (num3 >= 1024 && i < units.length - 1) {
        num3 /= 1024;
        i++;
      }
      return `${num3.toFixed(2)} ${units[i]}`;
    }
    async function scrape(url) {
      try {
        if (!url || typeof url !== "string") {
          throw new Error("Invalid Catbox URL.");
        }
        const cleanUrl = url.trim();
        const albumMatch = cleanUrl.match(/catbox\.moe\/c\/([a-zA-Z0-9]+)/i);
        if (albumMatch) {
          const res = await axios7.get(cleanUrl, { timeout: 15e3 });
          const $ = cheerio4.load(res.data);
          const title = $(".title h1").text().trim() || $("title").text().trim() || "Catbox Collection";
          const downloads = [];
          $("a[href*='files.catbox.moe'], a[href*='litter.catbox.moe']").each(
            (_, el) => {
              const href = $(el).attr("href");
              if (href && !downloads.some((d) => d.url === href)) {
                const fn = href.split("/").pop() || "file";
                downloads.push({
                  type: "file",
                  filename: fn,
                  quality: "Original",
                  url: href
                });
              }
            }
          );
          if (downloads.length === 0) {
            throw new Error("No files found in Catbox collection.");
          }
          return {
            status: true,
            result: {
              title,
              type: "album",
              trackCount: downloads.length,
              url: cleanUrl,
              downloads
            }
          };
        }
        const targetUrl = cleanUrl.startsWith("http") ? cleanUrl : `https://${cleanUrl}`;
        const fileMatch = cleanUrl.match(
          /(?:files|litter|de)\.catbox\.moe\/([a-zA-Z0-9_.-]+)/i
        );
        let contentLength;
        try {
          const headRes = await axios7.head(targetUrl, { timeout: 1e4 });
          contentLength = headRes.headers["content-length"];
          if (contentLength === "0" || contentLength === 0) contentLength = void 0;
        } catch (_) {
        }
        if (!contentLength) {
          try {
            const rangeRes = await axios7.get(targetUrl, {
              headers: { Range: "bytes=0-0" },
              timeout: 1e4
            });
            contentLength = rangeRes.headers["content-range"]?.split("/")[1] || rangeRes.headers["content-length"];
          } catch (err) {
          }
        }
        const filename = fileMatch ? fileMatch[1] : targetUrl.split("/").pop().split("?")[0] || "catbox_file";
        return {
          status: true,
          result: {
            title: filename,
            filename,
            size: formatBytes(contentLength),
            url: targetUrl,
            downloads: [
              {
                type: "file",
                quality: "Direct Download",
                url: targetUrl
              }
            ]
          }
        };
      } catch (error) {
        return {
          status: false,
          message: error.message || "Failed to resolve Catbox URL."
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/resolver/krakenfiles/index.js
var require_krakenfiles = __commonJS({
  "router/scrapr/resolver/krakenfiles/index.js"(exports, module) {
    var axios7 = __require("axios");
    var cheerio4 = __require("cheerio");
    var DEFAULT_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
    async function scrape(url) {
      try {
        if (!url || typeof url !== "string") {
          throw new Error("Invalid Krakenfiles URL.");
        }
        const match = url.match(
          /krakenfiles\.com\/(?:view|download)\/([a-zA-Z0-9]+)/i
        );
        if (!match) {
          throw new Error("Could not extract Krakenfiles file ID from URL.");
        }
        const fileId = match[1];
        const pageUrl = `https://krakenfiles.com/view/${fileId}/file.html`;
        const getRes = await axios7.get(pageUrl, {
          headers: {
            "User-Agent": DEFAULT_UA,
            Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8"
          },
          timeout: 15e3
        });
        const html = getRes.data || "";
        if (html.includes("File not found") || html.includes("file-not-found")) {
          throw new Error("Krakenfiles file not found or has been deleted.");
        }
        const cookies = (getRes.headers["set-cookie"] || []).map((c) => c.split(";")[0]).join("; ");
        const $ = cheerio4.load(html);
        let filename = $(".coin-info h5").text().trim() || $(".coin-info").first().text().trim() || $(".file-name").text().trim() || $("h5.nk-block-title").text().trim() || $("title").text().replace("- Krakenfiles.com", "").trim() || "Krakenfiles File";
        if (filename.includes("\n")) filename = filename.split("\n")[0].trim();
        let size = $(".lead-text").filter((_, el) => /[\d.]+\s*(?:MB|GB|KB|bytes)/i.test($(el).text())).first().text().trim() || $(".coin-info span").text().trim() || $(".file-size").text().trim() || "";
        if (!size) {
          const sizeMatch = html.match(
            /\b([\d.]+\s*(?:MB|GB|KB|bytes|B))\b/i
          );
          if (sizeMatch) size = sizeMatch[1];
        }
        const dlForm = $("#dl-form");
        const action = dlForm.attr("action") || `/download/${fileId}`;
        const token = dlForm.find('input[name="token"]').val() || "";
        const postUrl = action.startsWith("http") ? action : `https://krakenfiles.com${action}`;
        const formFields = {};
        dlForm.find("input").each((_, inp) => {
          const name = $(inp).attr("name");
          const val = $(inp).val();
          if (name) formFields[name] = val || "";
        });
        if (!formFields.token && token) formFields.token = token;
        let directUrl = "";
        try {
          const postRes = await axios7.post(
            postUrl,
            new URLSearchParams(formFields).toString(),
            {
              headers: {
                "User-Agent": DEFAULT_UA,
                "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                "X-Requested-With": "XMLHttpRequest",
                Referer: pageUrl,
                Origin: "https://krakenfiles.com",
                Cookie: cookies
              },
              timeout: 15e3
            }
          );
          if (postRes.data?.status === "ok" && postRes.data?.url) {
            directUrl = postRes.data.url;
          }
        } catch (_) {
        }
        const downloadUrl = directUrl || postUrl;
        return {
          status: true,
          result: {
            title: filename,
            filename,
            size: size || "Unknown",
            url: downloadUrl,
            downloads: [
              {
                type: "file",
                quality: directUrl ? "Direct Download" : "Download Page",
                url: downloadUrl
              }
            ]
          }
        };
      } catch (error) {
        return {
          status: false,
          message: error.message || "Failed to resolve Krakenfiles URL."
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/resolver/gdrive/index.js
var require_gdrive = __commonJS({
  "router/scrapr/resolver/gdrive/index.js"(exports, module) {
    var axios7 = __require("axios");
    var cheerio4 = __require("cheerio");
    async function scrape(url) {
      try {
        if (!url || typeof url !== "string") {
          throw new Error("Invalid Google Drive URL or file ID.");
        }
        const idMatch = url.match(
          /(?:drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?id=)|docs\.google\.com\/[a-z]+\/d\/)([a-zA-Z0-9_-]+)/i
        ) || url.match(/^([a-zA-Z0-9_-]{25,50})$/);
        if (!idMatch) {
          throw new Error("Could not extract Google Drive file ID from URL.");
        }
        const id = idMatch[1];
        const directUrl = `https://drive.usercontent.google.com/download?id=${id}&export=download&authuser=0`;
        const ucUrl = `https://docs.google.com/uc?export=download&id=${id}`;
        let title = "Google Drive File";
        try {
          const res = await axios7.get(
            `https://drive.google.com/file/d/${id}/view`,
            {
              headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
              },
              timeout: 8e3
            }
          );
          const $ = cheerio4.load(res.data);
          title = $('meta[property="og:title"]').attr("content") || $("title").text().replace(/ - Google Drive.*$/, "").trim() || "Google Drive File";
        } catch (_) {
        }
        return {
          status: true,
          result: {
            title,
            filename: title,
            fileId: id,
            url: directUrl,
            downloads: [
              {
                type: "file",
                quality: "Direct Download (CDN)",
                url: directUrl
              },
              {
                type: "file",
                quality: "Export URL",
                url: ucUrl
              }
            ]
          }
        };
      } catch (error) {
        return {
          status: false,
          message: error.message || "Failed to resolve Google Drive link."
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/comic/asurascans/index.js
var require_asurascans = __commonJS({
  "router/scrapr/comic/asurascans/index.js"(exports, module) {
    var axios7 = __require("axios");
    var cheerio4 = __require("cheerio");
    var CHROME_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
    async function scrape(url) {
      try {
        if (!url || typeof url !== "string") {
          throw new Error("Invalid Asura Scans URL.");
        }
        const cleanUrl = url.trim();
        const chapterMatch = cleanUrl.match(/comics\/([^\/]+)\/chapter\/([^\/]+)/);
        if (chapterMatch) {
          const [, seriesSlug, chapterSlug] = chapterMatch;
          try {
            const apiRes = await axios7.get(
              `https://api.asurascans.com/api/series/${seriesSlug}/chapters/${chapterSlug}`,
              { headers: { "User-Agent": CHROME_UA }, timeout: 1e4 }
            );
            const data = apiRes.data?.data;
            const ch = data?.chapter;
            if (ch?.pages && ch.pages.length > 0) {
              const seriesName = seriesSlug.replace(/-[a-f0-9]+$/i, "").replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
              const title2 = `${seriesName} - Chapter ${ch.number}${ch.title ? `: ${ch.title}` : ""}`;
              const downloads2 = ch.pages.map((p, i) => ({
                type: "photo",
                quality: `Page ${i + 1}`,
                url: p.url
              }));
              return {
                status: true,
                result: {
                  title: title2,
                  author: "Asura Scans",
                  thumbnail: downloads2[0]?.url || "",
                  type: "photo",
                  downloads: downloads2
                }
              };
            }
          } catch (_) {
          }
        }
        const res = await axios7.get(cleanUrl, {
          headers: { "User-Agent": CHROME_UA, Referer: "https://asurascans.com/" },
          timeout: 15e3
        });
        const $ = cheerio4.load(res.data);
        let title = $("h1.entry-title, h1, title").first().text().trim();
        title = title.replace(/\s*-\s*Asura Scans.*$/i, "").replace(/\s*\|\s*Asura Scans.*$/i, "").trim();
        const thumbnail = $('meta[property="og:image"]').attr("content") || "";
        const downloads = [];
        const seen = /* @__PURE__ */ new Set();
        $("img[data-page-index], div[class*='chapter'] img, #readerarea img").each((_, el) => {
          const src = $(el).attr("src") || $(el).attr("data-src");
          if (src && !src.includes("covers/") && !src.includes(".gif") && !seen.has(src.trim())) {
            seen.add(src.trim());
            downloads.push({
              type: "photo",
              quality: `Page ${downloads.length + 1}`,
              url: src.trim()
            });
          }
        });
        if (downloads.length === 0) {
          throw new Error("No chapter images found on Asura Scans page (may be premium/locked).");
        }
        return {
          status: true,
          result: {
            title,
            author: "Asura Scans",
            thumbnail: thumbnail || downloads[0].url,
            type: "photo",
            downloads
          }
        };
      } catch (error) {
        return {
          status: false,
          message: error.message
        };
      }
    }
    async function search(query) {
      try {
        if (!query || typeof query !== "string") {
          throw new Error("Query is required.");
        }
        const cleanQuery = query.trim();
        const res = await axios7.get(
          `https://api.asurascans.com/api/series?search=${encodeURIComponent(cleanQuery)}`,
          {
            headers: { "User-Agent": CHROME_UA },
            timeout: 1e4
          }
        );
        const data = res.data?.data || [];
        const results = data.map((item) => {
          const slug = item.slug;
          const pubUrl = item.public_url || `/comics/${slug}`;
          const url = pubUrl.startsWith("http") ? pubUrl : `https://asurascans.com${pubUrl}`;
          return {
            title: item.title,
            url,
            thumbnail: item.cover || "",
            status: item.status || "",
            type: item.type || "manhwa"
          };
        });
        return {
          status: true,
          result: results
        };
      } catch (err) {
        return {
          status: false,
          message: err.message
        };
      }
    }
    async function getChapters(comicUrl) {
      try {
        if (!comicUrl || typeof comicUrl !== "string") {
          throw new Error("Comic URL is required.");
        }
        const cleanUrl = comicUrl.trim();
        const match = cleanUrl.match(/comics\/([^\/\?#]+)/);
        const seriesSlug = match ? match[1] : cleanUrl.split("/").filter(Boolean).pop();
        if (seriesSlug) {
          try {
            const apiRes = await axios7.get(
              `https://api.asurascans.com/api/series/${seriesSlug}/chapters`,
              { headers: { "User-Agent": CHROME_UA }, timeout: 1e4 }
            );
            const list = apiRes.data?.data;
            if (Array.isArray(list) && list.length > 0) {
              const sorted = [...list].sort(
                (a, b) => (Number(a.number) || 0) - (Number(b.number) || 0)
              );
              const chapters2 = sorted.map((ch) => ({
                title: `Chapter ${ch.number}${ch.title ? `: ${ch.title}` : ""}`,
                url: `https://asurascans.com/comics/${seriesSlug}/chapter/${ch.slug}`
              }));
              return {
                status: true,
                result: chapters2
              };
            }
          } catch (_) {
          }
        }
        const res = await axios7.get(cleanUrl, {
          headers: { "User-Agent": CHROME_UA, Referer: "https://asurascans.com/" },
          timeout: 15e3
        });
        const $ = cheerio4.load(res.data);
        const chapters = [];
        $("a[href*='/chapter/']").each((_, a) => {
          const href = $(a).attr("href");
          let title = $(a).text().trim() || $(a).attr("title") || "";
          if (href && !chapters.some((c) => c.url === href)) {
            chapters.push({
              title: title.replace(/\s+/g, " "),
              url: href.startsWith("http") ? href : `https://asurascans.com${href}`
            });
          }
        });
        chapters.reverse();
        return {
          status: true,
          result: chapters
        };
      } catch (err) {
        return {
          status: false,
          message: err.message
        };
      }
    }
    scrape.scrape = scrape;
    scrape.direct = scrape;
    scrape.api = scrape;
    scrape.search = search;
    scrape.getChapters = getChapters;
    module.exports = scrape;
  }
});

// router/scrapr/comic/komikcast/index.js
var require_komikcast = __commonJS({
  "router/scrapr/comic/komikcast/index.js"(exports, module) {
    var axios7 = __require("axios");
    var cheerio4 = __require("cheerio");
    var CHROME_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
    async function scrape(url) {
      try {
        if (!url || typeof url !== "string") {
          throw new Error("Invalid Komikcast URL.");
        }
        let targetUrl = url.trim();
        if (!targetUrl.includes("/chapter/") && targetUrl.includes("/manga/")) {
          const pageRes = await axios7.get(targetUrl, {
            headers: { "User-Agent": CHROME_UA, Referer: "https://komikcast.info/" },
            timeout: 1e4
          });
          const $page = cheerio4.load(pageRes.data);
          const chapterLinks = [];
          $page("a[href*='/chapter/']").each((_, el) => {
            const h = $page(el).attr("href");
            if (h && !chapterLinks.includes(h.trim())) chapterLinks.push(h.trim());
          });
          if (chapterLinks.length > 0) {
            const latest = chapterLinks.find((l) => !l.endsWith("/chapter/1")) || chapterLinks[0];
            targetUrl = latest.startsWith("http") ? latest : `https://komikcast.info${latest}`;
          }
        }
        const res = await axios7.get(targetUrl, {
          headers: { "User-Agent": CHROME_UA, Referer: "https://komikcast.info/" },
          timeout: 15e3
        });
        const $ = cheerio4.load(res.data);
        const dataPageRaw = $("#app").attr("data-page");
        if (dataPageRaw) {
          try {
            const pageData = JSON.parse(dataPageRaw);
            const manga = pageData.props?.manga || {};
            const chapter = pageData.props?.chapter || {};
            if (chapter.images && chapter.images.length > 0) {
              const title2 = `${manga.title || "Komikcast"} - ${chapter.title || `Chapter ${chapter.chapter_number || ""}`}`.trim();
              const author = manga.author && manga.author !== "-" ? manga.author : manga.artist && manga.artist !== "-" ? manga.artist : "Komikcast";
              const thumbnail2 = manga.poster || "";
              const downloads2 = chapter.images.map((img, i) => ({
                type: "photo",
                quality: `Page ${i + 1}`,
                url: img.r2_url || img.image_path
              }));
              return {
                status: true,
                result: {
                  title: title2,
                  author,
                  thumbnail: thumbnail2 || downloads2[0].url,
                  type: "photo",
                  downloads: downloads2
                }
              };
            }
          } catch (_) {
          }
        }
        const title = $("h1.entry-title").text().trim() || $("title").text().trim();
        const thumbnail = $('meta[property="og:image"]').attr("content") || "";
        const downloads = [];
        const seen = /* @__PURE__ */ new Set();
        $(".main-reading-area img, #readerarea img").each((_, el) => {
          const src = $(el).attr("src") || $(el).attr("data-src") || $(el).attr("data-lazy-src");
          if (src && !seen.has(src.trim())) {
            seen.add(src.trim());
            downloads.push({
              type: "photo",
              quality: `Page ${downloads.length + 1}`,
              url: src.trim()
            });
          }
        });
        if (downloads.length === 0) {
          throw new Error("No chapter images found on Komikcast page.");
        }
        return {
          status: true,
          result: {
            title,
            author: "Komikcast",
            thumbnail: thumbnail || downloads[0].url,
            type: "photo",
            downloads
          }
        };
      } catch (error) {
        return {
          status: false,
          message: error.message
        };
      }
    }
    scrape.scrape = scrape;
    scrape.direct = scrape;
    module.exports = scrape;
  }
});

// router/scrapr/comic/mangabats/index.js
var require_mangabats = __commonJS({
  "router/scrapr/comic/mangabats/index.js"(exports, module) {
    var axios7 = __require("axios");
    var cheerio4 = __require("cheerio");
    var CHROME_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
    async function scrape(url) {
      try {
        if (!url || typeof url !== "string") {
          throw new Error("Invalid MangaBats URL.");
        }
        let targetUrl = url.trim();
        if (!targetUrl.includes("chapter") && targetUrl.includes("/manga/")) {
          const pageRes = await axios7.get(targetUrl, {
            headers: { "User-Agent": CHROME_UA, Referer: "https://www.mangabats.com/" },
            timeout: 1e4
          });
          const $page = cheerio4.load(pageRes.data);
          const chLink = $page("ul.row-content-chapter a[href*='chapter'], a[href*='chapter']").first().attr("href");
          if (chLink) targetUrl = chLink.trim();
        }
        const res = await axios7.get(targetUrl, {
          headers: { "User-Agent": CHROME_UA, Referer: "https://www.mangabats.com/" },
          timeout: 15e3
        });
        const $ = cheerio4.load(res.data);
        let title = $("div.panel-chapter-info-top h1, h1, title").first().text().trim();
        title = title.replace(/\s*\|\s*Mangabat.*$/i, "").replace(/\s*-\s*Mangabat.*$/i, "").trim();
        const thumbnail = $('meta[property="og:image"]').attr("content") || $('link[rel="image_src"]').attr("href") || "";
        const downloads = [];
        const seen = /* @__PURE__ */ new Set();
        $(".container-chapter-reader img, #readerarea img").each((_, el) => {
          const src = $(el).attr("src") || $(el).attr("data-src");
          if (src && !seen.has(src.trim())) {
            seen.add(src.trim());
            downloads.push({
              type: "photo",
              quality: `Page ${downloads.length + 1}`,
              url: src.trim()
            });
          }
        });
        if (downloads.length === 0) {
          throw new Error("No chapter images found on MangaBats page.");
        }
        return {
          status: true,
          result: {
            title,
            author: "MangaBats",
            thumbnail: thumbnail || downloads[0].url,
            type: "photo",
            downloads
          }
        };
      } catch (error) {
        return {
          status: false,
          message: error.message
        };
      }
    }
    scrape.scrape = scrape;
    scrape.direct = scrape;
    module.exports = scrape;
  }
});

// router/scrapr/comic/mangadex/index.js
var require_mangadex = __commonJS({
  "router/scrapr/comic/mangadex/index.js"(exports, module) {
    var axios7 = __require("axios");
    var UA15 = "scrapr/1.4.1 (https://github.com/coflyn/scrapr)";
    async function scrape(url) {
      try {
        if (!url || typeof url !== "string") {
          throw new Error("Invalid MangaDex URL.");
        }
        const cleanUrl = url.trim();
        const uuidMatch = cleanUrl.match(
          /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i
        );
        if (!uuidMatch) {
          throw new Error("No UUID found in MangaDex URL.");
        }
        let chapterId = uuidMatch[0];
        if (cleanUrl.includes("/title/")) {
          const listRes = await axios7.get(
            `https://api.mangadex.org/chapter?manga=${chapterId}&limit=1&order[chapter]=desc`,
            { headers: { "User-Agent": UA15 }, timeout: 1e4 }
          );
          const latestCh = listRes.data?.data?.[0];
          if (!latestCh) {
            throw new Error("No readable chapters found for this MangaDex title.");
          }
          chapterId = latestCh.id;
        }
        const chRes = await axios7.get(
          `https://api.mangadex.org/chapter/${chapterId}?includes[]=manga&includes[]=scanlation_group&includes[]=user`,
          { headers: { "User-Agent": UA15 }, timeout: 1e4 }
        );
        const chData = chRes.data?.data;
        if (!chData) {
          throw new Error("MangaDex chapter metadata not found.");
        }
        const mangaRel = chData.relationships?.find((r) => r.type === "manga");
        const groupRel = chData.relationships?.find(
          (r) => r.type === "scanlation_group"
        );
        let mangaTitle = "";
        if (mangaRel?.attributes?.title) {
          const titles = mangaRel.attributes.title;
          mangaTitle = titles.en || titles["ja-ro"] || Object.values(titles)[0] || "";
        }
        const chNum = chData.attributes?.chapter || "";
        const chTitle = chData.attributes?.title || "";
        const titleParts = [];
        if (mangaTitle) titleParts.push(mangaTitle);
        if (chNum) titleParts.push(`Chapter ${chNum}`);
        if (chTitle) titleParts.push(chTitle);
        const title = titleParts.join(" - ") || "MangaDex Chapter";
        const author = groupRel?.attributes?.name || mangaTitle || "MangaDex";
        const atHomeRes = await axios7.get(
          `https://api.mangadex.org/at-home/server/${chapterId}`,
          { headers: { "User-Agent": UA15 }, timeout: 1e4 }
        );
        const atHome = atHomeRes.data;
        if (!atHome?.baseUrl || !atHome?.chapter?.data) {
          throw new Error("Could not retrieve MangaDex@Home server node.");
        }
        const baseUrl = atHome.baseUrl;
        const hash = atHome.chapter.hash;
        const files = atHome.chapter.data;
        const downloads = files.map((file, i) => ({
          type: "photo",
          quality: `Page ${i + 1}`,
          url: `${baseUrl}/data/${hash}/${file}`
        }));
        return {
          status: true,
          result: {
            title,
            author,
            thumbnail: downloads[0]?.url || "",
            type: "photo",
            downloads
          }
        };
      } catch (error) {
        return {
          status: false,
          message: error.message
        };
      }
    }
    scrape.scrape = scrape;
    scrape.api = scrape;
    scrape.direct = scrape;
    module.exports = scrape;
  }
});

// router/scrapr/comic/manhwaindo/index.js
var require_manhwaindo = __commonJS({
  "router/scrapr/comic/manhwaindo/index.js"(exports, module) {
    var axios7 = __require("axios");
    var cheerio4 = __require("cheerio");
    var CHROME_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
    async function scrape(url) {
      try {
        if (!url || typeof url !== "string") {
          throw new Error("Invalid Manhwaindo URL.");
        }
        let targetUrl = url.trim();
        if (!targetUrl.includes("chapter") && (targetUrl.includes("/series/") || targetUrl.includes("/manga/"))) {
          const pageRes = await axios7.get(targetUrl, {
            headers: { "User-Agent": CHROME_UA, Referer: "https://www.manhwaindo.my/" },
            timeout: 1e4
          });
          const $page = cheerio4.load(pageRes.data);
          const chLink = $page("div.eplister a[href*='chapter'], a[href*='chapter']").first().attr("href");
          if (chLink) targetUrl = chLink.trim();
        }
        const res = await axios7.get(targetUrl, {
          headers: { "User-Agent": CHROME_UA, Referer: "https://www.manhwaindo.my/" },
          timeout: 15e3
        });
        const $ = cheerio4.load(res.data);
        let title = $("h1.entry-title, h1, title").first().text().trim();
        title = title.replace(/\s*—\s*Baca Online.*$/i, "").replace(/\s*-\s*ManhwaIndo.*$/i, "").replace(/\s*\|\s*ManhwaIndo.*$/i, "").trim();
        const thumbnail = $('meta[property="og:image"]').attr("content") || $('link[rel="image_src"]').attr("href") || "";
        const downloads = [];
        const seen = /* @__PURE__ */ new Set();
        $("img[alt='uploaded image']").each((_, el) => {
          const src = $(el).attr("src") || $(el).attr("data-src") || $(el).attr("data-lazy-src");
          if (src && !seen.has(src.trim())) {
            seen.add(src.trim());
            downloads.push({
              type: "photo",
              quality: `Page ${downloads.length + 1}`,
              url: src.trim()
            });
          }
        });
        if (downloads.length === 0) {
          $("#content img, #readerarea img, main img").each((_, el) => {
            const src = $(el).attr("src") || $(el).attr("data-src") || $(el).attr("data-lazy-src");
            if (src && !src.includes(".gif") && !src.includes("attachments") && !src.includes("banner") && !src.includes("iklan") && !src.includes("ads") && !seen.has(src.trim())) {
              seen.add(src.trim());
              downloads.push({
                type: "photo",
                quality: `Page ${downloads.length + 1}`,
                url: src.trim()
              });
            }
          });
        }
        if (downloads.length === 0) {
          throw new Error("No chapter images found on Manhwaindo page.");
        }
        return {
          status: true,
          result: {
            title,
            author: "Manhwaindo",
            thumbnail: thumbnail || downloads[0].url,
            type: "photo",
            downloads
          }
        };
      } catch (error) {
        return {
          status: false,
          message: error.message
        };
      }
    }
    scrape.scrape = scrape;
    scrape.direct = scrape;
    module.exports = scrape;
  }
});

// router/scrapr/anime/animetosho/index.js
var require_animetosho = __commonJS({
  "router/scrapr/anime/animetosho/index.js"(exports, module) {
    var axios7 = __require("axios");
    var cheerio4 = __require("cheerio");
    var CHROME_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
    async function scrape(url) {
      try {
        if (!url || typeof url !== "string") {
          throw new Error("Invalid AnimeTosho URL.");
        }
        const targetUrl = url.trim();
        const res = await axios7.get(targetUrl, {
          headers: { "User-Agent": CHROME_UA, Referer: "https://animetosho.org/" },
          timeout: 15e3
        });
        const $ = cheerio4.load(res.data);
        let title = $("title").first().text().trim();
        title = title.replace(/\s*\|\s*Anime Tosho.*$/i, "").replace(/\s*-\s*Anime Tosho.*$/i, "").trim();
        const thumbnail = $('meta[property="og:image"]').attr("content") || "";
        const authorMatch = title.match(/^\[([^\]]+)\]/);
        const author = authorMatch ? authorMatch[1] : "AnimeTosho";
        const downloads = [];
        const seen = /* @__PURE__ */ new Set();
        $("a").each((_, a) => {
          const href = $(a).attr("href");
          const text = $(a).text().trim();
          if (href && (href.includes("multiup") || href.includes("storage") || href.includes(".torrent") || href.startsWith("magnet:"))) {
            if (!seen.has(href)) {
              seen.add(href);
              let quality = "Direct Download";
              if (href.startsWith("magnet:")) quality = "Magnet URI";
              else if (href.includes(".torrent")) quality = "Torrent File";
              else if (text) quality = `DDL (${text})`;
              downloads.push({
                type: "video",
                quality,
                url: href
              });
            }
          }
        });
        if (downloads.length === 0) {
          throw new Error("No download mirrors or torrents found on AnimeTosho page.");
        }
        return {
          status: true,
          result: {
            title,
            author,
            thumbnail,
            type: "video",
            downloads
          }
        };
      } catch (error) {
        return {
          status: false,
          message: error.message
        };
      }
    }
    scrape.scrape = scrape;
    scrape.direct = scrape;
    module.exports = scrape;
  }
});

// router/scrapr/anime/gogoanime/index.js
var require_gogoanime = __commonJS({
  "router/scrapr/anime/gogoanime/index.js"(exports, module) {
    var axios7 = __require("axios");
    var cheerio4 = __require("cheerio");
    var crypto5 = __require("crypto");
    var CHROME_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
    function padKey(str, len) {
      const buf = Buffer.alloc(len, 0);
      const src = Buffer.from(str, "utf8");
      src.copy(buf, 0, 0, Math.min(len, src.length));
      return buf;
    }
    function b64urlDecode(str) {
      let s = str.replace(/-/g, "+").replace(/_/g, "/");
      while (s.length % 4) s += "=";
      return Buffer.from(s, "base64");
    }
    function b64urlEncode(buf) {
      return Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    }
    function decryptMegaplay(enc) {
      try {
        const gpul = "i?LMTAx0Q6,:}50U";
        const Akll = "W0;27ToaUpl_P%'c";
        const cGbm = 90;
        const cmol = "MpCdnT0k3n!9f2K#xQ7vL5mR8wN1pY4s";
        const key = padKey(gpul, 32);
        const iv = padKey(Akll, 16);
        const decipher = crypto5.createDecipheriv("aes-256-cbc", key, iv);
        const cipherBytes = b64urlDecode(enc);
        const decryptedBuf = Buffer.concat([
          decipher.update(cipherBytes),
          decipher.final()
        ]);
        const decryptedJson = JSON.parse(decryptedBuf.toString("utf8"));
        const exp = Math.floor(Date.now() / 1e3) + cGbm;
        const payload = String(exp) + "|" + enc;
        const hmac = crypto5.createHmac("sha256", cmol).update(payload).digest();
        const token = b64urlEncode(Buffer.from(payload, "utf8")) + "." + b64urlEncode(hmac);
        return `${decryptedJson.file}?token=${token}`;
      } catch (_) {
        return null;
      }
    }
    async function scrape(url) {
      try {
        if (!url || typeof url !== "string") {
          throw new Error("Invalid Gogoanime URL.");
        }
        const targetUrl = url.trim();
        const res = await axios7.get(targetUrl, {
          headers: { "User-Agent": CHROME_UA },
          timeout: 15e3
        });
        const $ = cheerio4.load(res.data);
        let title = $("div.title_name h2, h1, title").first().text().trim();
        title = title.replace(/^You are Watching\s*/i, "").replace(/\s*at gogoanime.*$/i, "").replace(/\s*on Gogoanime.*$/i, "").trim();
        let thumbnail = $('meta[property="og:image"]').attr("content") || $("div.anime_info_body_bg img").attr("src") || "";
        if (thumbnail && thumbnail.startsWith("/")) {
          const u = new URL(targetUrl);
          thumbnail = `${u.origin}${thumbnail}`;
        }
        const downloads = [];
        const seen = /* @__PURE__ */ new Set();
        const scripts = $("script").text();
        const frameMatch = scripts.match(
          /video_frame\.outerHTML\s*=\s*['"]<iframe[^>]+src=['"]([^'"]+)['"]/i
        );
        let primaryEmbed = frameMatch ? frameMatch[1] : null;
        if (!primaryEmbed) {
          $("div.play-video iframe, iframe").each((_, el) => {
            let src = $(el).attr("src");
            if (src && !src.includes("google") && !src.includes("ads") && !src.includes("salapis")) {
              primaryEmbed = src;
              return false;
            }
          });
        }
        if (primaryEmbed) {
          if (primaryEmbed.startsWith("//")) primaryEmbed = `https:${primaryEmbed}`;
          else if (primaryEmbed.startsWith("/")) {
            const u = new URL(targetUrl);
            primaryEmbed = `${u.origin}${primaryEmbed}`;
          }
          if (!seen.has(primaryEmbed)) {
            seen.add(primaryEmbed);
            downloads.push({
              type: "link",
              quality: "Web Player (Tonton di Browser)",
              url: primaryEmbed
            });
          }
          try {
            const pRes = await axios7.get(primaryEmbed, {
              headers: { "User-Agent": CHROME_UA, Referer: targetUrl },
              timeout: 7e3
            });
            const megaUrl = cheerio4.load(pRes.data)("iframe").first().attr("src");
            if (megaUrl) {
              const mRes = await axios7.get(megaUrl, {
                headers: { "User-Agent": CHROME_UA, Referer: primaryEmbed },
                timeout: 7e3
              });
              const dataId = cheerio4.load(mRes.data)("#megaplay-player").attr("data-id");
              if (dataId) {
                const sRes = await axios7.get(
                  `https://megaplay.buzz/stream/getSources?id=${dataId}&platform=OTHER`,
                  {
                    headers: {
                      "User-Agent": CHROME_UA,
                      Referer: megaUrl,
                      "X-Requested-With": "XMLHttpRequest"
                    },
                    timeout: 7e3
                  }
                );
                if (sRes.data?.enc) {
                  const hlsUrl = decryptMegaplay(sRes.data.enc);
                  if (hlsUrl && !seen.has(hlsUrl)) {
                    seen.add(hlsUrl);
                    downloads.push({
                      type: "link",
                      quality: "Direct HLS Stream (Untuk VLC / mpv / ffmpeg)",
                      url: hlsUrl,
                      headers: {
                        Referer: "https://megaplay.buzz/",
                        "User-Agent": CHROME_UA
                      }
                    });
                  }
                }
              }
            }
          } catch (_) {
          }
        }
        $("div.anime_muti_link ul li a").each((_, a) => {
          const serverName = $(a).text().replace("Choose this server", "").trim().split(/\s{2,}|\n/)[0].trim() || "Mirror";
          let videoUrl = $(a).attr("data-video");
          if (videoUrl) {
            if (videoUrl.startsWith("//")) videoUrl = `https:${videoUrl}`;
            if (!seen.has(videoUrl)) {
              seen.add(videoUrl);
              downloads.push({
                type: "link",
                quality: `Web Player (${serverName})`,
                url: videoUrl
              });
            }
          }
        });
        $("li.downds a").each((_, a) => {
          const href = $(a).attr("href");
          if (href && !seen.has(href)) {
            seen.add(href);
            downloads.push({
              type: "link",
              quality: "Download Mirror",
              url: href
            });
          }
        });
        if (downloads.length === 0) {
          throw new Error("No video streams found on Gogoanime page.");
        }
        return {
          status: true,
          result: {
            title,
            author: "Gogoanime",
            thumbnail,
            type: "video",
            downloads
          }
        };
      } catch (error) {
        return {
          status: false,
          message: error.message
        };
      }
    }
    async function search(query) {
      try {
        if (!query || typeof query !== "string") {
          throw new Error("Query is required.");
        }
        const cleanQuery = query.trim();
        const mirrors = ["https://ww25.gogoanimes.fi", "https://www14.gogoanime.me"];
        let results = [];
        for (const host of mirrors) {
          try {
            const url = `${host}/search.html?keyword=${encodeURIComponent(cleanQuery)}`;
            const res = await axios7.get(url, {
              headers: { "User-Agent": CHROME_UA },
              timeout: 1e4
            });
            const $ = cheerio4.load(res.data);
            $("div.last_episodes ul.items li").each((_, el) => {
              const a = $(el).find("p.name a");
              const title = a.attr("title") || a.text().trim();
              let href = a.attr("href") || "";
              if (href && !href.startsWith("http")) href = `${host}${href}`;
              let thumb = $(el).find("div.img a img").attr("src") || "";
              if (thumb && !thumb.startsWith("http")) thumb = `${host}${thumb}`;
              const released = $(el).find("p.released").text().replace(/\s+/g, " ").trim();
              if (title && href) {
                results.push({
                  title: released ? `${title} (${released})` : title,
                  url: href,
                  thumbnail: thumb
                });
              }
            });
            if (results.length > 0) break;
          } catch (_) {
          }
        }
        return {
          status: true,
          result: results
        };
      } catch (err) {
        return {
          status: false,
          message: err.message
        };
      }
    }
    async function getEpisodes(animeUrl) {
      try {
        if (!animeUrl || typeof animeUrl !== "string") {
          throw new Error("Anime URL is required.");
        }
        let cleanUrl = animeUrl.trim();
        const res = await axios7.get(cleanUrl, {
          headers: { "User-Agent": CHROME_UA },
          timeout: 12e3
        });
        const $ = cheerio4.load(res.data);
        const host = new URL(cleanUrl).origin;
        const episodes = [];
        $("#episode_related li").each((_, el) => {
          const a = $(el).find("a");
          let href = a.attr("href") || "";
          let epTitle = a.find(".name").text().trim() || a.text().trim();
          if (href) {
            if (!href.startsWith("http")) href = `${host}${href}`;
            episodes.push({
              title: epTitle.toUpperCase(),
              url: href
            });
          }
        });
        if (episodes.length === 0) {
          const movieId = $("#movie_id").val();
          const alias = $("#alias_anime").val();
          if (movieId && alias) {
            const epStart = 0;
            const epEnd = 2e3;
            const ajaxHosts = [host, "https://ww25.gogoanimes.fi"];
            for (const ah of ajaxHosts) {
              try {
                const ajaxUrl = `${ah}/ajax/load-list-episode?ep_start=${epStart}&ep_end=${epEnd}&id=${movieId}&default_ep=0&alias=${alias}`;
                const ajaxRes = await axios7.get(ajaxUrl, {
                  headers: { "User-Agent": CHROME_UA },
                  timeout: 8e3
                });
                const $a = cheerio4.load(ajaxRes.data);
                $a("li a").each((_, el) => {
                  let href = $a(el).attr("href") || "";
                  let epTitle = $a(el).find(".name").text().trim() || $a(el).text().trim();
                  if (href) {
                    if (!href.startsWith("http")) href = `${host}${href}`;
                    episodes.push({
                      title: epTitle.toUpperCase(),
                      url: href
                    });
                  }
                });
                if (episodes.length > 0) break;
              } catch (_) {
              }
            }
          }
        }
        episodes.reverse();
        return {
          status: true,
          result: episodes
        };
      } catch (err) {
        return {
          status: false,
          message: err.message
        };
      }
    }
    scrape.scrape = scrape;
    scrape.direct = scrape;
    scrape.search = search;
    scrape.getEpisodes = getEpisodes;
    module.exports = scrape;
  }
});

// router/scrapr/anime/nimegami/index.js
var require_nimegami = __commonJS({
  "router/scrapr/anime/nimegami/index.js"(exports, module) {
    var axios7 = __require("axios");
    var cheerio4 = __require("cheerio");
    var CHROME_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
    async function scrape(url) {
      try {
        if (!url || typeof url !== "string") {
          throw new Error("Invalid Nimegami URL.");
        }
        const targetUrl = url.trim();
        const res = await axios7.get(targetUrl, {
          headers: { "User-Agent": CHROME_UA, Referer: "https://nimegami.id/" },
          timeout: 15e3
        });
        const $ = cheerio4.load(res.data);
        let title = $("h1.title, h1, title").first().text().trim();
        title = title.replace(/\s*-\s*Nimegami.*$/i, "").replace(/\s*\|\s*Nimegami.*$/i, "").trim();
        const thumbnail = $('meta[property="og:image"]').attr("content") || $('link[rel="image_src"]').attr("href") || "";
        const downloads = [];
        const seen = /* @__PURE__ */ new Set();
        $("div.download-box a, .download-area a, table a, a[href*='/download/']").each((_, a) => {
          let href = $(a).attr("href");
          if (!href) return;
          if (href.startsWith("/")) {
            href = `https://nimegami.id${href}`;
          }
          const serverName = $(a).text().trim() || "Download";
          const parentRow = $(a).closest("tr, li, div.download-box");
          const quality = parentRow.find("td, strong, span.quality").first().text().trim() || "Download";
          if (!seen.has(href)) {
            seen.add(href);
            downloads.push({
              type: "video",
              quality: `${quality} (${serverName})`,
              url: href
            });
          }
        });
        if (downloads.length === 0) {
          throw new Error("No download links found on Nimegami page.");
        }
        return {
          status: true,
          result: {
            title,
            author: "Nimegami",
            thumbnail,
            type: "video",
            downloads
          }
        };
      } catch (error) {
        return {
          status: false,
          message: error.message
        };
      }
    }
    scrape.scrape = scrape;
    scrape.direct = scrape;
    module.exports = scrape;
  }
});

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
  const sign2 = crypto2.createHash("md5").update(`9e2c|${PATH.slice(-7)}|7|${APPVR}|${t}||11ac`).digest("hex");
  const did = "7" + Array.from({ length: 18 }, () => Math.floor(Math.random() * 10)).join("");
  return {
    "content-type": "application/json",
    accept: "application/json, text/plain, */*",
    "app-sdk-version": "48.0.0",
    appvr: APPVR,
    appid: "348188",
    pf: "7",
    "device-time": String(t),
    sign: sign2,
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
    await new Promise((ok2) => setTimeout(ok2, 800));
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
var sleep3 = (ms) => new Promise((ok2) => setTimeout(ok2, ms));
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

// router/scrapr/_handler.ts
import crypto4 from "crypto";
var CREATOR2 = "AyakaSync";
var CHANNEL2 = "https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o";
var DEFAULT_BASE = "https://ayakasync-am.my.id/api/v1";
var PER_PROVIDER_MS = 25e3;
var TOTAL_MS = 52e3;
var UA14 = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36";
var KEEP_KEYS = /* @__PURE__ */ new Set(["originalUrl", "destinationUrl", "hops", "source", "sourceUrl", "pageUrl"]);
var ok = (res, message, result) => res.json({ status: true, creator: CREATOR2, channel: CHANNEL2, message, result });
var fail16 = (res, code, message) => res.status(code).json({ status: false, creator: CREATOR2, channel: CHANNEL2, message });
var SECRET = process.env.PROXY_SECRET || process.env.NEON_DATABASE_URL || "ayakasync-media-proxy";
var b64u = (s) => Buffer.from(s).toString("base64url");
var sign = (data) => crypto4.createHmac("sha256", SECRET).update(data).digest("base64url").slice(0, 22);
function makeToken(u, referer, name) {
  const data = b64u(JSON.stringify({ u, r: referer || void 0, n: name || void 0 }));
  return `${data}.${sign(data)}`;
}
function readToken(t) {
  const [data, sig] = String(t || "").split(".");
  if (!data || !sig) return null;
  const exp = sign(data);
  if (sig.length !== exp.length || !crypto4.timingSafeEqual(Buffer.from(sig), Buffer.from(exp))) return null;
  try {
    const o = JSON.parse(Buffer.from(data, "base64url").toString());
    return o && typeof o.u === "string" ? o : null;
  } catch {
    return null;
  }
}
function proxyUrl2(req, u, referer, name) {
  const base = req.baseUrl || DEFAULT_BASE;
  const key = req.apiKey;
  return `${base}/download/proxy?t=${makeToken(u, referer, name)}${key ? `&apikey=${encodeURIComponent(key)}` : ""}`;
}
function rewrite(v, req, referer, key = "") {
  if (Array.isArray(v)) return v.map((x) => rewrite(x, req, referer, key));
  if (v && typeof v === "object") {
    const o = {};
    for (const [k, x] of Object.entries(v)) o[k] = KEEP_KEYS.has(k) ? x : rewrite(x, req, referer, k);
    return o;
  }
  if (typeof v === "string" && /^https?:\\?\/\\?\//i.test(v)) {
    const clean2 = v.replace(/\\\//g, "/");
    return KEEP_KEYS.has(key) ? clean2 : proxyUrl2(req, clean2, referer);
  }
  return v;
}
var fnOf = (m) => {
  if (typeof m === "function") return m;
  if (m && typeof m.scrape === "function") return m.scrape;
  if (m && typeof m.default === "function") return m.default;
  if (m && m.default && typeof m.default.scrape === "function") return m.default.scrape;
  return null;
};
function withTimeout(p, ms, name) {
  let t;
  return Promise.race([
    p.finally(() => clearTimeout(t)),
    new Promise((_, rej) => {
      t = setTimeout(() => rej(new Error(`${name}: timeout ${Math.round(ms / 1e3)}s`)), ms);
    })
  ]);
}
function scraprRoute(opts) {
  const order = Object.keys(opts.providers);
  const param = opts.param || "url";
  return async function handler(req, res) {
    const url = String(req.query[param] || req.body?.[param] || "").trim();
    if (!url) return fail16(res, 400, `Parameter '${param}' diperlukan.`);
    if (!/^https?:\/\//i.test(url)) return fail16(res, 400, "URL harus diawali http:// atau https://");
    if (opts.hosts && !opts.hosts.test(url)) return fail16(res, 400, `URL bukan link ${opts.name} yang didukung.`);
    const want = String(req.query.method || req.body?.method || "").trim().toLowerCase();
    if (want && !order.includes(want)) return fail16(res, 400, `method tidak dikenal. Pilihan: ${order.join(", ")}`);
    const list = want ? [want] : order;
    let referer = "";
    try {
      referer = new URL(url).origin + "/";
    } catch {
    }
    const started = Date.now();
    const errors = [];
    for (const name of list) {
      const left = TOTAL_MS - (Date.now() - started);
      if (left < 3e3) {
        errors.push(`${name}: dilewati (waktu habis)`);
        break;
      }
      const fn = fnOf(opts.providers[name]);
      if (!fn) {
        errors.push(`${name}: tidak tersedia`);
        continue;
      }
      try {
        const r = await withTimeout(Promise.resolve(fn(url)), Math.min(PER_PROVIDER_MS, left), name);
        if (r && r.status && r.result) {
          return ok(res, `Berhasil (${opts.name} via ${name})`, {
            creator: CREATOR2,
            channel: CHANNEL2,
            provider: name,
            source_url: url,
            ...rewrite(r.result, req, referer)
          });
        }
        errors.push(`${name}: ${r?.message || "gagal"}`);
      } catch (e) {
        errors.push(`${name}: ${e?.message || String(e)}`);
      }
    }
    return fail16(res, 502, `Gagal mengambil data ${opts.name}. ${errors.join(" | ")}`);
  };
}
var safeName = (s) => s.replace(/[^\w.\- ()\[\]]+/g, "_").slice(0, 120) || "file";
async function mediaProxy(req, res) {
  const tok = readToken(String(req.query.t || req.body?.t || ""));
  if (!tok) return fail16(res, 400, "Parameter 't' tidak valid. Ambil link dari hasil endpoint Download / Resolver / Komik / Anime.");
  if (!/^https?:\/\//i.test(tok.u)) return fail16(res, 400, "URL tujuan tidak valid");
  if (!res.stream) return fail16(res, 500, "Streaming tidak didukung server");
  const range = String(req.headers?.range || "");
  const headers2 = { "User-Agent": UA14, Accept: "*/*" };
  if (tok.r) {
    headers2.Referer = tok.r;
  }
  if (range) headers2.Range = range;
  let up;
  try {
    up = await fetch(tok.u, { headers: headers2, redirect: "follow", signal: AbortSignal.timeout(55e3) });
  } catch (e) {
    return fail16(res, 502, `Gagal menghubungi sumber: ${e?.message || e}`);
  }
  if (!up.ok && up.status !== 206) {
    try {
      await up.body?.cancel();
    } catch {
    }
    return res.stream(null, 302, { Location: tok.u, "X-Creator": CREATOR2, "X-Upstream-Status": String(up.status) });
  }
  const ct = up.headers.get("content-type") || "application/octet-stream";
  if (/mpegurl/i.test(ct) || /\.m3u8(\?|$)/i.test(up.url || tok.u)) {
    const text = await up.text();
    const baseU = up.url || tok.u;
    const fix = (u) => {
      try {
        return proxyUrl2(req, new URL(u, baseU).toString(), tok.r);
      } catch {
        return u;
      }
    };
    const out = text.split(/\r?\n/).map((line) => {
      const l = line.trim();
      if (!l) return line;
      if (l.startsWith("#")) return line.replace(/URI="([^"]+)"/g, (_m, u) => `URI="${fix(u)}"`);
      return fix(l);
    }).join("\n");
    const body = new Blob([out]).stream();
    return res.stream(body, 200, { "Content-Type": "application/vnd.apple.mpegurl", "X-Creator": CREATOR2 });
  }
  if (/text\/html/i.test(ct) && String(req.query.raw || "") !== "1") {
    try {
      await up.body?.cancel();
    } catch {
    }
    return res.stream(null, 302, { Location: up.url || tok.u });
  }
  let name = tok.n || "";
  if (!name) {
    try {
      name = decodeURIComponent(new URL(up.url || tok.u).pathname.split("/").pop() || "");
    } catch {
    }
  }
  const h = {
    "Content-Type": ct,
    "Content-Disposition": `inline; filename="${safeName(name || "ayakasync-media")}"`,
    "Accept-Ranges": up.headers.get("accept-ranges") || "bytes",
    "X-Creator": CREATOR2
  };
  for (const k of ["content-length", "content-range", "last-modified", "etag"]) {
    const v = up.headers.get(k);
    if (v) h[k] = v;
  }
  return res.stream(up.body, up.status, h);
}

// router/download/scrapr.ts
var import_snaptik = __toESM(require_snaptik(), 1);
var import_ssstik = __toESM(require_ssstik(), 1);
var import_tiktokio = __toESM(require_tiktokio(), 1);
var import_tikdownloader = __toESM(require_tikdownloader(), 1);
var import_direct = __toESM(require_direct(), 1);
var import_snapsave = __toESM(require_snapsave(), 1);
var import_indown = __toESM(require_indown(), 1);
var import_direct2 = __toESM(require_direct2(), 1);
var import_savetwt = __toESM(require_savetwt(), 1);
var import_tweeload = __toESM(require_tweeload(), 1);
var import_tvd = __toESM(require_tvd(), 1);
var import_spotmate = __toESM(require_spotmate(), 1);
var import_soundloaders = __toESM(require_soundloaders(), 1);
var import_spotidown = __toESM(require_spotidown(), 1);
var import_spotisaver = __toESM(require_spotisaver(), 1);
var import_aplmate = __toESM(require_aplmate(), 1);
var import_direct3 = __toESM(require_direct3(), 1);
var import_klickaud = __toESM(require_klickaud(), 1);
var import_direct4 = __toESM(require_direct4(), 1);
var import_bandcampdownloader = __toESM(require_bandcampdownloader(), 1);
var import_direct5 = __toESM(require_direct5(), 1);
var import_pindown = __toESM(require_pindown(), 1);
var import_threadster = __toESM(require_threadster(), 1);
var import_snapsave2 = __toESM(require_snapsave2(), 1);
var import_direct6 = __toESM(require_direct6(), 1);
var import_direct7 = __toESM(require_direct7(), 1);
var import_ajax = __toESM(require_ajax(), 1);
var import_direct8 = __toESM(require_direct8(), 1);
var import_rapidsave = __toESM(require_rapidsave(), 1);
var import_sechno = __toESM(require_sechno(), 1);
var mediaTiktok = scraprRoute({ name: "TikTok", hosts: /tiktok\.com|tt\.site/i, providers: { snaptik: import_snaptik.default, ssstik: import_ssstik.default, tiktokio: import_tiktokio.default, tikdownloader: import_tikdownloader.default } });
var mediaInstagram = scraprRoute({ name: "Instagram", hosts: /instagram\.com/i, providers: { direct: import_direct.default, snapsave: import_snapsave.default, indown: import_indown.default } });
var mediaTwitter = scraprRoute({ name: "Twitter / X", hosts: /(twitter|x)\.com/i, providers: { direct: import_direct2.default, savetwt: import_savetwt.default, tweeload: import_tweeload.default, tvd: import_tvd.default } });
var mediaSpotify = scraprRoute({ name: "Spotify", hosts: /spotify\.com|spotify\.link/i, providers: { spotmate: import_spotmate.default, soundloaders: import_soundloaders.default, spotidown: import_spotidown.default, spotisaver: import_spotisaver.default } });
var mediaApplemusic = scraprRoute({ name: "Apple Music", hosts: /music\.apple\.com/i, providers: { aplmate: import_aplmate.default } });
var mediaSoundcloud = scraprRoute({ name: "SoundCloud", hosts: /soundcloud\.com/i, providers: { direct: import_direct3.default, klickaud: import_klickaud.default } });
var mediaBandcamp = scraprRoute({ name: "Bandcamp", hosts: /bandcamp\.com/i, providers: { direct: import_direct4.default, bandcampdownloader: import_bandcampdownloader.default } });
var mediaPinterest = scraprRoute({ name: "Pinterest", hosts: /pinterest\.|pin\.it/i, providers: { direct: import_direct5.default, pindown: import_pindown.default } });
var mediaThreads = scraprRoute({ name: "Threads", hosts: /threads\.(net|com)/i, providers: { threadster: import_threadster.default } });
var mediaFacebook = scraprRoute({ name: "Facebook", hosts: /facebook\.com|fb\.watch|fb\.com/i, providers: { snapsave: import_snapsave2.default } });
var mediaDouyin = scraprRoute({ name: "Douyin", hosts: /douyin\.com/i, providers: { direct: import_direct6.default } });
var mediaBilibili = scraprRoute({ name: "Bilibili", hosts: /bilibili\.(com|tv)|b23\.tv/i, providers: { direct: import_direct7.default } });
var mediaPixiv = scraprRoute({ name: "Pixiv", hosts: /pixiv\.net/i, providers: { ajax: import_ajax.default } });
var mediaRednote = scraprRoute({ name: "RedNote", hosts: /rednote\.com|xiaohongshu\.com|xhslink\.com/i, providers: { direct: import_direct8.default } });
var mediaReddit = scraprRoute({ name: "Reddit", hosts: /reddit\.com|redd\.it/i, providers: { rapidsave: import_rapidsave.default } });
var mediaTerabox = scraprRoute({ name: "TeraBox", hosts: /terabox|1024tera|teraboxapp|4funbox|mirrobox|nephobox|freeterabox/i, providers: { sechno: import_sechno.default } });

// router/resolver/scrapr.ts
var import_sfile = __toESM(require_sfile(), 1);
var import_mediafire = __toESM(require_mediafire(), 1);
var import_unshorten = __toESM(require_unshorten(), 1);
var import_pixeldrain = __toESM(require_pixeldrain(), 1);
var import_catbox = __toESM(require_catbox(), 1);
var import_krakenfiles = __toESM(require_krakenfiles(), 1);
var import_gdrive = __toESM(require_gdrive(), 1);
var resolverSfile = scraprRoute({ name: "Sfile", hosts: /sfile\.(co|mobi)/i, providers: { sfile: import_sfile.default } });
var resolverMediafire = scraprRoute({ name: "MediaFire", hosts: /mediafire\.com/i, providers: { mediafire: import_mediafire.default } });
var resolverUnshorten = scraprRoute({ name: "Unshorten URL", providers: { unshorten: import_unshorten.default } });
var resolverPixeldrain = scraprRoute({ name: "Pixeldrain", hosts: /pixeldrain\./i, providers: { pixeldrain: import_pixeldrain.default } });
var resolverCatbox = scraprRoute({ name: "Catbox", hosts: /catbox\.moe/i, providers: { catbox: import_catbox.default } });
var resolverKrakenfiles = scraprRoute({ name: "Krakenfiles", hosts: /krakenfiles\.com/i, providers: { krakenfiles: import_krakenfiles.default } });
var resolverGdrive = scraprRoute({ name: "Google Drive", hosts: /drive\.google\.com|docs\.google\.com/i, providers: { gdrive: import_gdrive.default } });

// router/comic/scrapr.ts
var import_asurascans = __toESM(require_asurascans(), 1);
var import_komikcast = __toESM(require_komikcast(), 1);
var import_mangabats = __toESM(require_mangabats(), 1);
var import_mangadex = __toESM(require_mangadex(), 1);
var import_manhwaindo = __toESM(require_manhwaindo(), 1);
var comicAsurascans = scraprRoute({ name: "Asura Scans", hosts: /asura/i, providers: { asurascans: import_asurascans.default } });
var comicKomikcast = scraprRoute({ name: "Komikcast", hosts: /komikcast/i, providers: { komikcast: import_komikcast.default } });
var comicMangabats = scraprRoute({ name: "MangaBats", hosts: /mangabat/i, providers: { mangabats: import_mangabats.default } });
var comicMangadex = scraprRoute({ name: "MangaDex", hosts: /mangadex\.org/i, providers: { mangadex: import_mangadex.default } });
var comicManhwaindo = scraprRoute({ name: "Manhwaindo", hosts: /manhwaindo/i, providers: { manhwaindo: import_manhwaindo.default } });

// router/anime/scrapr.ts
var import_animetosho = __toESM(require_animetosho(), 1);
var import_gogoanime = __toESM(require_gogoanime(), 1);
var import_nimegami = __toESM(require_nimegami(), 1);
var animeAnimetosho = scraprRoute({ name: "AnimeTosho", hosts: /animetosho\.org/i, providers: { animetosho: import_animetosho.default } });
var animeGogoanime = scraprRoute({ name: "Gogoanime", hosts: /gogoanime|anitaku|gogotaku/i, providers: { gogoanime: import_gogoanime.default } });
var animeNimegami = scraprRoute({ name: "Nimegami", hosts: /nimegami/i, providers: { nimegami: import_nimegami.default } });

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
  "amfinder/preset/video": amfinderVideo,
  "download/proxy": mediaProxy,
  "download/tiktok-v2": mediaTiktok,
  "download/instagram": mediaInstagram,
  "download/twitter-v2": mediaTwitter,
  "download/spotify-v2": mediaSpotify,
  "download/applemusic": mediaApplemusic,
  "download/soundcloud": mediaSoundcloud,
  "download/bandcamp": mediaBandcamp,
  "download/pinterest": mediaPinterest,
  "download/threads": mediaThreads,
  "download/facebook-v2": mediaFacebook,
  "download/douyin": mediaDouyin,
  "download/bilibili-v2": mediaBilibili,
  "download/pixiv": mediaPixiv,
  "download/rednote": mediaRednote,
  "download/reddit": mediaReddit,
  "download/terabox": mediaTerabox,
  "resolver/sfile": resolverSfile,
  "resolver/mediafire": resolverMediafire,
  "resolver/unshorten": resolverUnshorten,
  "resolver/pixeldrain": resolverPixeldrain,
  "resolver/catbox": resolverCatbox,
  "resolver/krakenfiles": resolverKrakenfiles,
  "resolver/gdrive": resolverGdrive,
  "comic/asurascans": comicAsurascans,
  "comic/komikcast": comicKomikcast,
  "comic/mangabats": comicMangabats,
  "comic/mangadex": comicMangadex,
  "comic/manhwaindo": comicManhwaindo,
  "anime/animetosho": animeAnimetosho,
  "anime/gogoanime": animeGogoanime,
  "anime/nimegami": animeNimegami
};
export {
  routers
};
