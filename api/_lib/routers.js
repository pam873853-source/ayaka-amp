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
    var axios25 = __require("axios");
    var crypto11 = __require("crypto");
    var salt = "sn4pt1k_v3r1fy2026";
    var userAgents = [
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:125.0) Gecko/20100101 Firefox/125.0",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4.1 Safari/605.1.15"
    ];
    function sha256(text2) {
      return crypto11.createHash("sha256").update(text2).digest();
    }
    function decryptAes(id, encryptedBase64) {
      const data = Buffer.from(encryptedBase64, "base64");
      const iv = data.subarray(0, 16);
      const encrypted = data.subarray(16);
      const keySource = salt + ":" + id;
      const key = sha256(keySource);
      const decipher = crypto11.createDecipheriv("aes-256-cbc", key, iv);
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
        const client2 = axios25.create({
          baseURL: "https://snaptik.app",
          timeout: 4e3,
          headers: {
            "User-Agent": userAgent2,
            Referer: "https://snaptik.app/",
            Origin: "https://snaptik.app"
          }
        });
        const resToken = await client2.post(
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
        const resExtract = await client2.get(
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
        const info4 = resExtract.data.data;
        const downloads = [];
        if (info4.downloadUrl) {
          downloads.push({
            type: "mp4",
            quality: "Normal",
            url: info4.downloadUrl
          });
        }
        if (info4.hdDownloadUrl) {
          const hdUrl = info4.hdDownloadUrl.startsWith("http") ? info4.hdDownloadUrl : "https://snaptik.app" + info4.hdDownloadUrl;
          downloads.push({
            type: "mp4",
            quality: "HD",
            url: hdUrl
          });
        }
        return {
          status: true,
          result: {
            title: info4.title || "TikTok Video",
            thumbnail: info4.thumbnail || "",
            type: info4.type || "video",
            author: info4.author || {},
            stats: info4.stats || {},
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
    var axios25 = __require("axios");
    var cheerio10 = __require("cheerio");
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
    var extractToken = async (client2) => {
      try {
        let { data: html2 } = await client2.get("/");
        let matchedToken = html2.match(regexSsstikToken);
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
        const client2 = axios25.create({
          baseURL: baseUrl,
          headers: {
            "User-Agent": userAgent2,
            Referer: "https://ssstik.io/id",
            Origin: "https://ssstik.io"
          }
        });
        let token = await extractToken(client2);
        const formData = new URLSearchParams();
        formData.append("id", cleanUrl);
        formData.append("locale", "id");
        formData.append("tt", token);
        let { data: html2 } = await client2.post("/abc?url=dl", formData.toString(), {
          headers: {
            "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
            "HX-Request": "true",
            "HX-Trigger": "submit",
            "HX-Target": "target"
          }
        });
        let $ = cheerio10.load(html2);
        if ($("div.math-inline").length > 0 || html2.includes("Please paste a valid link") || html2.includes("Error")) {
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
            let text2 = $(el).text().trim().toLowerCase();
            if (href && href !== "/" && !href.includes("snaptik")) {
              if ($(el).hasClass("without_watermark") || text2.includes("tanpa tanda air") || text2.includes("without watermark")) {
                downloads.push({ type: "video", url: href });
              } else if ($(el).hasClass("music") || text2.includes("mp3") || text2.includes("music")) {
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
    var axios25 = __require("axios");
    var cheerio10 = __require("cheerio");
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
        const client2 = axios25.create({
          baseURL: baseUrl,
          headers: {
            "User-Agent": userAgent2,
            "Content-Type": "application/json",
            Origin: baseUrl,
            Referer: baseUrl + "/"
          }
        });
        const response = await client2.post("/api/v1/tk/html", {
          vid: cleanUrl,
          prefix: "tiktokio.com"
        });
        const html2 = response.data;
        if (!html2 || html2.includes("Please paste a valid link") || html2.includes("Error")) {
          throw new Error("Invalid link or failed to fetch data from tiktokio.");
        }
        const $ = cheerio10.load(html2);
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
            const text2 = $(el).text().trim().toLowerCase();
            if (href && href !== "#") {
              if (text2.includes("without watermark") || $(el).hasClass("download-btn-blue") || $(el).hasClass("download-btn-green")) {
                const isHd = text2.includes("hd") || $(el).hasClass("download-btn-blue");
                downloads.push({
                  type: "video",
                  quality: isHd ? "1080p" : "720p",
                  url: href
                });
              } else if (text2.includes("mp3") || text2.includes("music") || $(el).hasClass("download-btn-purple")) {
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
    var axios25 = __require("axios");
    var cheerio10 = __require("cheerio");
    var { execFile } = __require("child_process");
    function fetchWithCurl(url, options2 = {}) {
      return new Promise((resolve3, reject) => {
        const args = ["--http1.1", "-s", "-X", options2.method || "GET", url];
        if (options2.headers) {
          for (const [k, v] of Object.entries(options2.headers)) {
            args.push("-H", `${k}: ${v}`);
          }
        }
        if (options2.data) {
          args.push("--data", options2.data);
        }
        execFile(
          "curl",
          args,
          { maxBuffer: 10 * 1024 * 1024, timeout: 15e3 },
          (err18, stdout) => {
            if (err18) return reject(err18);
            try {
              const json = JSON.parse(stdout);
              resolve3(json);
            } catch (_) {
              resolve3(stdout);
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
        const headers3 = {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
          "X-Requested-With": "XMLHttpRequest",
          Origin: "https://tikdownloader.io",
          Referer: "https://tikdownloader.io/id"
        };
        let json;
        try {
          const { data: res } = await axios25.post(
            "https://tikdownloader.io/api/ajaxSearch",
            payload,
            { headers: headers3, timeout: 8e3 }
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
              headers: headers3,
              data: payload
            }
          );
          json = typeof res === "string" ? JSON.parse(res) : res;
        }
        if (!json || json.status !== "ok" || !json.data) {
          throw new Error(json?.msg || "TikDownloader extraction failed.");
        }
        const $ = cheerio10.load(json.data);
        const title = $(".clearfix h3").first().text().trim() || $("h3").first().text().trim() || "TikTok Content";
        const thumbnail = $(".image-tik img").first().attr("src") || $("img").first().attr("src") || "";
        const downloads = [];
        $("a.tik-button-dl").each((_, el) => {
          const href = $(el).attr("href");
          if (!href) return;
          const text2 = $(el).text().trim().toLowerCase();
          if (text2.includes("mp4 hd") || text2.includes("hd")) {
            downloads.push({ quality: "1080p", type: "video", url: href });
          } else if (text2.includes("mp4 [1]") || text2.includes("without watermark") || text2.includes("mp4")) {
            downloads.push({ quality: "720p", type: "video", url: href });
          } else if (text2.includes("mp4 [2]")) {
            downloads.push({
              quality: "720p",
              type: "video",
              url: href,
              isMirror: true
            });
          } else if (text2.includes("mp3") || text2.includes("audio")) {
            downloads.push({ quality: "MP3", type: "audio", url: href });
          } else if (text2.includes("photo") || text2.includes("image")) {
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
      } catch (err18) {
        return {
          status: false,
          message: err18.message || "Failed to scrape TikTok via TikDownloader."
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/instagram/direct/index.js
var require_direct = __commonJS({
  "router/scrapr/instagram/direct/index.js"(exports, module) {
    var axios25 = __require("axios");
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
        const res = await axios25.get(embedUrl, {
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
        const media3 = JSON.parse(rawJson);
        const caption = media3.edge_media_to_caption?.edges?.[0]?.node?.text || `Instagram ${media3.is_video ? "Video" : "Photo"} (${shortcode})`;
        const downloads = [];
        if (media3.edge_sidecar_to_children?.edges?.length) {
          media3.edge_sidecar_to_children.edges.forEach((edge, i) => {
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
          const mediaUrl = media3.video_url || media3.display_url;
          if (mediaUrl) {
            downloads.push({
              type: media3.is_video ? "video" : "image",
              quality: "HD",
              url: mediaUrl
            });
          }
        }
        if (downloads.length === 0) {
          throw new Error("No download links found from Instagram media.");
        }
        const thumbnail = media3.display_url || downloads[0].url;
        return {
          status: true,
          result: {
            title: caption.slice(0, 90),
            thumbnail,
            type: media3.is_video ? "video" : "image",
            author: {
              name: media3.owner?.full_name || media3.owner?.username || "Instagram Creator",
              username: media3.owner?.username ? `@${media3.owner.username}` : ""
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
    var axios25 = __require("axios");
    var cheerio10 = __require("cheerio");
    var CHROME_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
    var fastdlTokenCache = { exp: "", token: "", timestamp: 0 };
    async function getFastDLToken() {
      const now = Date.now();
      if (fastdlTokenCache.token && now - fastdlTokenCache.timestamp < 10 * 60 * 1e3) {
        return fastdlTokenCache;
      }
      try {
        const res = await axios25.get("https://fastdl.to/en", {
          headers: { "User-Agent": CHROME_UA },
          timeout: 8e3
        });
        const html2 = typeof res?.data === "string" ? res.data : String(res?.data || "");
        const expMatch = html2.match(/k_exp\s*=\s*["']([^"']+)["']/);
        const tokenMatch = html2.match(/k_token\s*=\s*["']([^"']+)["']/);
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
    function checkIsVideo(href, text2, title) {
      const upper = (text2 + " " + title).toUpperCase();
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
          const res2 = await axios25.post(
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
          const html2 = typeof raw === "object" ? raw?.data || "" : raw || "";
          if (html2) {
            const $ = cheerio10.load(html2);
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
                const text2 = $(a).text().trim();
                const isVideo = checkIsVideo(href, text2, $(a).attr("title") || "");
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
        const headers3 = {
          "User-Agent": CHROME_UA,
          "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
          "X-Requested-With": "XMLHttpRequest",
          Origin: "https://snapsave.app",
          Referer: "https://snapsave.app/"
        };
        const res = await axios25.post(
          "https://snapsave.app/action.php",
          `url=${encodeURIComponent(cleanUrl)}`,
          { headers: headers3, timeout: 8e3 }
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
          const $ = cheerio10.load(htmlContent);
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
      } catch (err18) {
        return {
          status: false,
          message: err18.message || "Failed to scrape Instagram via SnapSave."
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/instagram/indown/index.js
var require_indown = __commonJS({
  "router/scrapr/instagram/indown/index.js"(exports, module) {
    var axios25 = __require("axios");
    var cheerio10 = __require("cheerio");
    async function scrape(url) {
      try {
        const cleanUrl = url.split("?")[0];
        const payload = new URLSearchParams();
        payload.append("q", cleanUrl);
        payload.append("vt", "reel");
        payload.append("t", "media");
        payload.append("lang", "en");
        payload.append("v", "v2");
        const res = await axios25.post("https://indown.net/api/ajaxSearch", payload.toString(), {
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
        const $ = cheerio10.load(json.data);
        const downloads = [];
        let thumbnail = null;
        const checkIsVideo = (href, text2, title) => {
          const upper = (text2 + " " + title).toUpperCase();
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
              const text2 = $(a).text().trim();
              const title = $(a).attr("title") || "";
              const isVideo = checkIsVideo(href, text2, title);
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
    var axios25 = __require("axios");
    async function scrape(url) {
      try {
        const idMatch = url.match(/status(?:es)?\/(\d+)/i);
        if (!idMatch) {
          throw new Error("Must be a valid Twitter/X post URL.");
        }
        const tweetId = idMatch[1];
        const res = await axios25.get(`https://api.fxtwitter.com/status/${tweetId}`, {
          headers: { "User-Agent": "Mozilla/5.0" },
          timeout: 1e4
        });
        if (res.data?.code !== 200 || !res.data?.tweet) {
          throw new Error(res.data?.message || "Failed to fetch tweet details.");
        }
        const tweet = res.data.tweet;
        const author = tweet.author?.name || tweet.author?.screen_name || "Twitter User";
        const text2 = tweet.text || "";
        const title = text2.replace(/https:\/\/t\.co\/\S+/g, "").trim() || `${author}'s Tweet`;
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
    var axios25 = __require("axios");
    var cheerio10 = __require("cheerio");
    var direct = require_direct2().scrape;
    async function scrape(url) {
      try {
        const cleanUrl = url.trim().split("?")[0];
        const twitterUrl = cleanUrl.replace(
          /https:\/\/(?:fixupx|fxtwitter|vxtwitter|nitter)\.com/g,
          "https://x.com"
        );
        const ua = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36";
        const r1 = await axios25.get("https://savetwt.com/", {
          headers: {
            "User-Agent": ua,
            Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"
          },
          timeout: 8e3
        });
        const cookies1 = (r1.headers["set-cookie"] || []).map((c) => c.split(";")[0]).join("; ");
        const $1 = cheerio10.load(r1.data);
        const csrf = $1('input[name="_token"]').val() || $1('meta[name="csrf-token"]').attr("content");
        if (!csrf) {
          throw new Error("Could not extract CSRF token from SaveTWT.");
        }
        const { data: postJson3, headers: postHeaders } = await axios25.post(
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
        if (!postJson3 || !postJson3.redirect) {
          throw new Error(
            postJson3?.message || "SaveTWT did not return a valid download redirect."
          );
        }
        let redirectUrl = postJson3.redirect;
        if (redirectUrl.startsWith("/")) {
          redirectUrl = "https://savetwt.com" + redirectUrl;
        }
        const cookies2 = (postHeaders["set-cookie"] || []).map((c) => c.split(";")[0]).join("; ");
        const sessionCookies = [cookies1, cookies2].filter(Boolean).join("; ");
        const r3 = await axios25.get(redirectUrl, {
          headers: {
            Cookie: sessionCookies || cookies1,
            "User-Agent": ua,
            Referer: "https://savetwt.com/"
          },
          timeout: 15e3
        });
        const $3 = cheerio10.load(r3.data);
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
    var axios25 = __require("axios");
    var cheerio10 = __require("cheerio");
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
        const client2 = axios25.create({
          baseURL: "https://tweeload.com",
          headers: {
            "User-Agent": userAgent2,
            Referer: "https://tweeload.com/"
          }
        });
        const response1 = await client2.get("/en");
        const cookies = response1.headers["set-cookie"];
        const cookieHeader = cookies ? cookies.map((c) => c.split(";")[0]).join("; ") : "";
        const params = new URLSearchParams();
        params.append("url", cleanUrl);
        const { data: html2 } = await client2.post(
          "/en/download",
          params.toString(),
          {
            headers: {
              Cookie: cookieHeader,
              "Content-Type": "application/x-www-form-urlencoded"
            }
          }
        );
        const $ = cheerio10.load(html2);
        const downloads = [];
        const name = $(".download__item__info__user__name").first().text().trim();
        const handle = $(".download__item__info__user__handle").first().text().trim();
        let mediaType = "video";
        $(".download__item__info__actions tbody tr").each((i, el) => {
          const $tds = $(el).find("td");
          const quality = $tds.eq(0).text().trim();
          const downloadUrl2 = $(el).find("a.download__item__info__actions__button").attr("href");
          if (downloadUrl2) {
            if (downloadUrl2.includes("/image?")) mediaType = "image";
            downloads.push({
              quality,
              url: downloadUrl2
            });
          }
        });
        if (downloads.length === 0) {
          $("a.btn").each((i, el) => {
            const href = $(el).attr("href");
            if (href && href.includes("downloads.acxcdn.com")) {
              const text2 = $(el).text().trim();
              if (text2.toLowerCase() !== "download via the mobile app") {
                if (href.includes("/image?")) mediaType = "image";
                downloads.push({
                  quality: text2 || "Download",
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
    var axios25 = __require("axios");
    var cheerio10 = __require("cheerio");
    var direct = require_direct2().scrape;
    async function scrape(url) {
      try {
        const normalizedUrl = url.replace(
          /https:\/\/(x|fxtwitter|vxtwitter|nitter)\.com/g,
          "https://twitter.com"
        );
        const client2 = axios25.create({
          baseURL: "https://twittervideodownloader.com",
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
            Referer: "https://twittervideodownloader.com/"
          },
          timeout: 1e4
        });
        const res1 = await client2.get("/");
        const $1 = cheerio10.load(res1.data);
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
        const { data: html2 } = await client2.post(
          "/download",
          payload.toString(),
          {
            headers: {
              Cookie: cookies,
              "Content-Type": "application/x-www-form-urlencoded"
            }
          }
        );
        const $ = cheerio10.load(html2);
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
    var axios25 = __require("axios");
    var cheerio10 = __require("cheerio");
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
        const BASE23 = "https://spotimate.app";
        const ua = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36";
        const r1 = await axios25.get(BASE23 + "/en1", {
          headers: { "User-Agent": ua, Accept: "*/*" },
          timeout: 1e4
        });
        let cookies = (r1.headers["set-cookie"] || []).map((c) => c.split(";")[0]).join("; ");
        let token = "";
        try {
          const vRes = await axios25.post(
            BASE23 + "/api/userverify",
            "url=" + encodeURIComponent(cleanUrl),
            {
              headers: {
                "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                "User-Agent": ua,
                "X-Requested-With": "XMLHttpRequest",
                Referer: BASE23 + "/en1",
                Origin: BASE23,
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
        const { data: actRes, headers: actHeaders } = await axios25.post(
          BASE23 + "/action",
          actMp.body,
          {
            headers: {
              "Content-Type": actMp.contentType,
              "User-Agent": ua,
              Referer: BASE23 + "/en1",
              Origin: BASE23,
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
        const html2 = actRes.html || "";
        const $ = cheerio10.load(html2);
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
            const { data: dlRes } = await axios25.post(
              BASE23 + "/action/track",
              trackMp.body,
              {
                headers: {
                  "Content-Type": trackMp.contentType,
                  "User-Agent": ua,
                  Referer: BASE23 + "/en1",
                  Origin: BASE23,
                  Cookie: cookies
                },
                timeout: 15e3
              }
            );
            const dlHtml = dlRes?.data || dlRes?.html || "";
            if (dlHtml) {
              const $dl = cheerio10.load(dlHtml);
              $dl("a[href^='http']").each((_, a) => {
                const href = $dl(a).attr("href");
                const text2 = $dl(a).text().trim();
                if (href && !href.includes("tunecable") && !href.includes("premium") && !text2.toLowerCase().includes("another song")) {
                  const isCover = text2.toLowerCase().includes("cover") || href.includes("cover") || href.includes("scdn.co") || /\.(jpg|jpeg|png|webp)(\?.*)?$/i.test(href);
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
              url: BASE23 + "/action"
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
      } catch (err18) {
        return {
          status: false,
          message: err18.message || "Failed to scrape Spotify via Spotmate."
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/spotify/soundloaders/index.js
var require_soundloaders = __commonJS({
  "router/scrapr/spotify/soundloaders/index.js"(exports, module) {
    var axios25 = __require("axios");
    var cheerio10 = __require("cheerio");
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
        const BASE23 = "https://spotimate.app";
        const ua = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36";
        const r1 = await axios25.get(BASE23 + "/en1", {
          headers: { "User-Agent": ua, Accept: "*/*" },
          timeout: 1e4
        });
        let cookies = (r1.headers["set-cookie"] || []).map((c) => c.split(";")[0]).join("; ");
        let token = "";
        try {
          const vRes = await axios25.post(
            BASE23 + "/api/userverify",
            "url=" + encodeURIComponent(cleanUrl),
            {
              headers: {
                "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                "User-Agent": ua,
                "X-Requested-With": "XMLHttpRequest",
                Referer: BASE23 + "/en1",
                Origin: BASE23,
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
        const { data: actRes, headers: actHeaders } = await axios25.post(
          BASE23 + "/action",
          actMp.body,
          {
            headers: {
              "Content-Type": actMp.contentType,
              "User-Agent": ua,
              Referer: BASE23 + "/en1",
              Origin: BASE23,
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
        const html2 = actRes.html || "";
        const $ = cheerio10.load(html2);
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
            const { data: dlRes } = await axios25.post(
              BASE23 + "/action/track",
              trackMp.body,
              {
                headers: {
                  "Content-Type": trackMp.contentType,
                  "User-Agent": ua,
                  Referer: BASE23 + "/en1",
                  Origin: BASE23,
                  Cookie: cookies
                },
                timeout: 15e3
              }
            );
            const dlHtml = dlRes?.data || dlRes?.html || "";
            if (dlHtml) {
              const $dl = cheerio10.load(dlHtml);
              $dl("a[href^='http']").each((_, a) => {
                const href = $dl(a).attr("href");
                const text2 = $dl(a).text().trim();
                if (href && !href.includes("tunecable") && !href.includes("premium") && !text2.toLowerCase().includes("another song")) {
                  const isCover = text2.toLowerCase().includes("cover") || href.includes("cover") || href.includes("scdn.co") || /\.(jpg|jpeg|png|webp)(\?.*)?$/i.test(href);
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
              url: BASE23 + "/action"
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
      } catch (err18) {
        return {
          status: false,
          message: err18.message || "Failed to scrape Spotify via SoundLoaders."
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/spotify/spotidown/index.js
var require_spotidown = __commonJS({
  "router/scrapr/spotify/spotidown/index.js"(exports, module) {
    var axios25 = __require("axios");
    var cheerio10 = __require("cheerio");
    async function resolveSpotifyUrl(url) {
      let target = url.trim();
      if (target.includes("spotify.link") || target.includes("spotify.com/s/")) {
        try {
          const res = await axios25.get(target, {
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
        const headers3 = {
          "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          Accept: "application/json, text/javascript, */*; q=0.01",
          "X-Requested-With": "XMLHttpRequest",
          Referer: "https://spotidown.app/",
          Origin: "https://spotidown.app"
        };
        const r2 = await axios25.post(
          "https://spotidown.app/action",
          new URLSearchParams({
            url: cleanUrl,
            "g-recaptcha-response": "dummy_token"
          }).toString(),
          {
            headers: {
              ...headers3,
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
        const $ = cheerio10.load(r2Data.data || r2Data);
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
          let meta3 = {};
          if (dataVal) {
            try {
              meta3 = JSON.parse(Buffer.from(dataVal, "base64").toString("utf-8"));
            } catch (_) {
            }
          }
          const container = $(form).closest(".grid-container, .row, .spotidown-downloader, div");
          const name = meta3.name || meta3.title || container.find("h1, h2, h3").first().text().trim() || "Spotify Track";
          const artist2 = meta3.artist || meta3.singer || container.find("p").first().text().trim() || "";
          const thumbnail = meta3.cover || $(form).closest(".grid-container").find("img").attr("src") || $(".spotidown-downloader-left img").attr("src") || "";
          tracks.push({
            index: i + 1,
            title: name,
            artist: artist2,
            album: meta3.album || void 0,
            duration: meta3.duration || void 0,
            thumbnail,
            track_url: meta3.tid ? `https://open.spotify.com/track/${meta3.tid}` : void 0,
            payload: {
              data: dataVal,
              base: baseVal,
              token: tokenVal,
              "g-recaptcha-response": "dummy_token"
            }
          });
        });
        const first = tracks[0];
        const r3 = await axios25.post(
          "https://spotidown.app/action/track",
          new URLSearchParams(first.payload).toString(),
          {
            headers: {
              ...headers3,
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
        const $3 = cheerio10.load(r3Data.data || r3Data);
        const downloads = [];
        $3("a").each((_, a) => {
          const href = $3(a).attr("href");
          const text2 = $3(a).text().trim();
          if (href && href.startsWith("http") && !href.includes("premium.html") && text2 !== "Download Another Song") {
            const isCover = text2.toLowerCase().includes("cover") || href.includes("cover");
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
    var axios25 = __require("axios");
    var BASE23 = "https://spotisaver.net";
    var UA35 = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36";
    var REGEX_SPOTIFY = /spotify\.com\/(track|album|playlist|artist|show|episode)\/([a-zA-Z0-9]+)/;
    async function scrape(url) {
      try {
        const match = url.match(REGEX_SPOTIFY);
        if (!match) throw new Error("Must be a valid Spotify URL.");
        const type = match[1];
        const id = match[2];
        const lang = "en";
        const r1 = await axios25.get(BASE23 + "/en1", {
          headers: { "User-Agent": UA35 },
          timeout: 1e4
        });
        const cookies = (r1.headers["set-cookie"] || []).map((c) => c.split(";")[0]).join("; ");
        const html2 = r1.data;
        const matchSig = html2.match(/playlistRequestSignature\s*=\s*(\{.*?\});/s);
        if (!matchSig) {
          throw new Error("Could not parse signature configuration from Spotisaver.");
        }
        let sigConfig;
        try {
          sigConfig = new Function(`return (${matchSig[1]});`)();
        } catch (_) {
          throw new Error("Failed to evaluate signature configuration.");
        }
        const matchIp = html2.match(/user_ip\s*=\s*["\x27](.*?)["\x27]/);
        const userIp = matchIp ? matchIp[1] : "";
        const wire = sigConfig.wire || {};
        const ctxObj = { id, type, lang };
        const b64 = Buffer.from(JSON.stringify(ctxObj)).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
        const sigParams = new URLSearchParams();
        sigParams.set(wire.token_param, sigConfig.requestToken);
        sigParams.set(wire.action_param, wire.actions["get_playlist"]);
        sigParams.set(wire.ctx_param, b64);
        const rSig = await axios25.get(
          BASE23 + sigConfig.endpoint + "?" + sigParams.toString(),
          {
            headers: {
              "User-Agent": UA35,
              Accept: "application/json",
              Referer: BASE23 + "/en1",
              Cookie: cookies
            },
            timeout: 1e4
          }
        );
        if (!rSig.data || !rSig.data.success || !rSig.data.token) {
          throw new Error("Failed to obtain request signature from Spotisaver.");
        }
        const reqHeaders = {
          "User-Agent": UA35,
          Accept: "application/json",
          Referer: BASE23 + "/en1",
          Cookie: cookies
        };
        reqHeaders[wire.sig_header] = rSig.data.token;
        reqHeaders[wire.exp_header] = String(rSig.data.exp);
        const rPlay = await axios25.get(
          BASE23 + `/api/get_playlist.php?id=${id}&type=${type}&lang=${lang}`,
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
        const info4 = data.playlist_info || {};
        const rawTracks = data.tracks || [];
        if (rawTracks.length === 0) {
          throw new Error("No tracks found from Spotisaver.");
        }
        const first = rawTracks[0];
        const isMultiTrack = type !== "track" || rawTracks.length > 1;
        const title = first.name || info4.name || "Spotify Track";
        const artist2 = first.artists && first.artists.length > 0 ? first.artists.join(", ") : info4.owner || "";
        const thumbnail = first.image?.url || info4.images && info4.images[0]?.url || "";
        const downloads = [
          {
            type: "audio",
            quality: "320kbps",
            url: `${BASE23}/api/download_track.php?id=${first.id}`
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
          title: isMultiTrack ? `${artist2 ? artist2 + " - " : ""}${info4.name || title} (${tracks.length} tracks)` : artist2 ? `${artist2} - ${title}` : title,
          artist: artist2 || void 0,
          album: first.album || (type === "album" ? info4.name : void 0),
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
          const rDlSig = await axios25.get(
            BASE23 + sigConfig.endpoint + "?" + dlSigParams.toString(),
            {
              headers: {
                "User-Agent": UA35,
                Accept: "application/json",
                Referer: BASE23 + "/en1",
                Cookie: cookies
              },
              timeout: 1e4
            }
          );
          const dlHeaders = {
            "User-Agent": UA35,
            "Content-Type": "application/json",
            Referer: BASE23 + "/en1",
            Cookie: cookies
          };
          dlHeaders[wire.sig_header] = rDlSig.data.token;
          dlHeaders[wire.exp_header] = String(rDlSig.data.exp);
          const rDl = await axios25.post(
            BASE23 + "/api/download_track.php",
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
      } catch (err18) {
        return {
          status: false,
          message: err18.message || "Failed to scrape Spotify via Spotisaver."
        };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/applemusic/aplmate/index.js
var require_aplmate = __commonJS({
  "router/scrapr/applemusic/aplmate/index.js"(exports, module) {
    var axios25 = __require("axios");
    var cheerio10 = __require("cheerio");
    async function scrape(url) {
      try {
        const headers3 = {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          Accept: "application/json, text/javascript, */*; q=0.01",
          "X-Requested-With": "XMLHttpRequest",
          Referer: "https://aplmate.com/",
          Origin: "https://aplmate.com"
        };
        const r1 = await axios25.get("https://aplmate.com/", { headers: { ...headers3, Accept: "text/html" } });
        const cookieStr = (r1.headers["set-cookie"] || []).map((c) => c.split(";")[0]).join("; ");
        const r2 = await axios25.post("https://aplmate.com/action/userverify", `url=${encodeURIComponent(url)}`, {
          headers: { ...headers3, "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8", Cookie: cookieStr }
        });
        const token = r2.data?.success ? r2.data.token : null;
        if (!token) throw new Error(r2.data?.message || "Failed to get verification token.");
        const fd1 = new URLSearchParams();
        fd1.append("url", url);
        fd1.append("cf-turnstile-response", token);
        const r3 = await axios25.post("https://aplmate.com/action", fd1.toString(), {
          headers: { ...headers3, "Content-Type": "application/x-www-form-urlencoded", Cookie: cookieStr }
        });
        if (r3.data.error) throw new Error(r3.data.message || "Error during initial action.");
        let firstMeta = null;
        let finalHtml = r3.data.html;
        const $ = cheerio10.load(r3.data.html);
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
            const r4 = await axios25.post("https://aplmate.com/action/track", fd2.toString(), {
              headers: { ...headers3, "Content-Type": "application/x-www-form-urlencoded", Cookie: cookieStr },
              timeout: 8e3
            });
            if (!r4.data.error && r4.data.data) {
              finalHtml = r4.data.data;
            }
          } catch (_) {
          }
        }
        const $2 = cheerio10.load(finalHtml);
        const title = firstMeta?.name || $2(".hover-underline").first().text().trim() || $2("h3").first().text().trim() || "Apple Music Content";
        const artist2 = firstMeta?.artist || $2("p").first().text().trim() || "";
        const thumbnail = firstMeta?.cover || $2("img").first().attr("src") || null;
        const downloads = [];
        $2("a").each((i, el) => {
          const link = $2(el).attr("href");
          const text2 = $2(el).text().trim();
          if (link && (link.includes("/dl?token=") || $2(el).hasClass("abutton"))) {
            if (link.includes("ko-fi.com") || link.includes("premium.html")) return;
            downloads.push({ type: text2 || "Download", url: link.startsWith("http") ? link : "https://aplmate.com" + link });
          }
        });
        if (downloads.length === 0 && (firstMeta?.cover || thumbnail)) {
          downloads.push({
            type: "cover",
            quality: "HD Cover",
            url: firstMeta?.cover || thumbnail
          });
        }
        return { status: true, result: { title: artist2 ? `${artist2} - ${title}` : title, thumbnail, type: "audio", downloads } };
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
    var axios25 = __require("axios");
    var cheerio10 = __require("cheerio");
    var DEFAULT_CLIENT_ID = "Hpp4j7peQTPimFlKMjTX3y3mK2946b7y";
    var cachedClientId = null;
    var lastClientFetch = 0;
    async function getSoundcloudClientId() {
      if (cachedClientId && Date.now() - lastClientFetch < 36e5) {
        return cachedClientId;
      }
      try {
        const res = await axios25.get("https://soundcloud.com", {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
          },
          timeout: 8e3
        });
        const $ = cheerio10.load(res.data);
        const scriptSrcs = $("script[src]").map((_, el) => $(el).attr("src")).get().filter((s) => s && s.includes("sndcdn.com"));
        for (const src of scriptSrcs.slice(-5)) {
          const sr = await axios25.get(src, { timeout: 6e3 });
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
        const resolveRes = await axios25.get(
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
              const sRes = await axios25.get(`${t.url}?client_id=${clientId}`, {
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
    var axios25 = __require("axios");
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
        const tokenRes = await axios25.get("https://www.klickaud.org/csrf-token-endpoint.php", {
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
        const postRes = await axios25.post("https://www.klickaud.org/download.php", params.toString(), {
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
        const html2 = postRes.data || "";
        const downloadMode = (html2.match(/const\s+downloadMode\s*=\s*["']([^"']+)["']/) || [])[1];
        const directUrl = (html2.match(/const\s+directDownloadUrl\s*=\s*["']([^"']*)["']/) || [])[1];
        const defaultFileName = (html2.match(/const\s+defaultFileName\s*=\s*["']([^"']+)["']/) || [])[1] || "SoundCloud Track";
        const sseGrant = (html2.match(/const\s+sseGrant\s*=\s*["']([^"']+)["']/) || [])[1];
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
        const capRes = await axios25.post(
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
        return await new Promise((resolve3) => {
          axios25({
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
            response.data.on("data", (chunk2) => {
              if (found) return;
              buffer += chunk2.toString();
              if (buffer.includes("event: ready")) {
                const lines = buffer.split("\n");
                for (let i = 0; i < lines.length; i++) {
                  if (lines[i].trim() === "event: ready" && lines[i + 1]?.startsWith("data:")) {
                    try {
                      const data = JSON.parse(lines[i + 1].replace("data:", "").trim());
                      if (data.download_url) {
                        found = true;
                        const title = data.file_name ? cleanTitle2(data.file_name) : cleanTitle2(defaultFileName);
                        resolve3({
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
                resolve3({ status: false, message: "Worker failed to process this track." });
                response.data.destroy();
              }
            });
            response.data.on("end", () => {
              if (!found) resolve3({ status: false, message: "SSE stream ended without download URL." });
            });
            response.data.on("error", (err18) => {
              if (!found) resolve3({ status: false, message: err18.message });
            });
          }).catch((err18) => resolve3({ status: false, message: err18.message }));
        });
      } catch (err18) {
        try {
          const direct = require_direct3();
          const fallback = await direct.scrape(url);
          if (fallback.status && fallback.result) return fallback;
        } catch (_) {
        }
        return { status: false, message: err18.message };
      }
    }
    module.exports = { scrape };
  }
});

// router/scrapr/bandcamp/direct/index.js
var require_direct4 = __commonJS({
  "router/scrapr/bandcamp/direct/index.js"(exports, module) {
    var axios25 = __require("axios");
    var cheerio10 = __require("cheerio");
    async function scrape(url, options2 = {}) {
      try {
        if (!url || typeof url !== "string") {
          throw new Error("URL is required");
        }
        const cleanUrl = url.trim().split("?")[0];
        const res = await axios25.get(cleanUrl, {
          headers: {
            "User-Agent": "curl/8.7.1",
            Accept: "*/*"
          },
          timeout: 15e3
        });
        const $ = cheerio10.load(res.data);
        const tralbumEl = $("script[data-tralbum]");
        const tralbumRaw = tralbumEl.attr("data-tralbum");
        if (!tralbumRaw) {
          throw new Error("Could not find track metadata in Bandcamp page.");
        }
        const data = JSON.parse(tralbumRaw);
        const artist2 = data.artist || $("meta[property='og:site_name']").attr("content") || "Bandcamp Artist";
        let cover = $("link[rel='image_src']").attr("href") || $("meta[property='og:image']").attr("content") || "";
        if (cover && cover.includes("_16.")) {
          cover = cover.replace("_16.", "_10.");
        }
        const title = data.current?.title || $("meta[property='og:title']").attr("content") || "Bandcamp Track";
        const releaseYear = data.current?.publish_date ? new Date(data.current.publish_date).getFullYear().toString() : null;
        const album2 = data.current?.type === "album" ? title : null;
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
            artist: t.artist || artist2,
            album: album2 || null,
            cover: cover || null,
            releaseYear: releaseYear || null,
            downloads: dlLinks
          };
        });
        const downloads = [];
        for (const track2 of tracks) {
          for (const dl of track2.downloads) {
            if (!downloads.some((d) => d.url === dl.url)) {
              downloads.push(dl);
            }
          }
        }
        return {
          status: true,
          result: {
            title,
            artist: artist2,
            album: album2,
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
    var axios25 = __require("axios");
    var cheerio10 = __require("cheerio");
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
    async function scrape(url, options2 = {}) {
      const quality = options2.quality || "320";
      try {
        const cleanUrl = url.trim().split("?")[0];
        const headers3 = {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8"
        };
        const r1 = await axios25.get("https://bandcampdownloader.app/", {
          headers: headers3,
          timeout: 15e3
        });
        let cookies = (r1.headers["set-cookie"] || []).map((c) => c.split(";")[0]).join("; ");
        const tokenRes = await axios25.post(
          "https://bandcampdownloader.app/get/token",
          null,
          {
            headers: {
              ...headers3,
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
        const r2 = await axios25.post(
          "https://bandcampdownloader.app/action",
          actMp.body,
          {
            headers: {
              ...headers3,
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
        const $2 = cheerio10.load(r2.data.html);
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
          const meta3 = JSON.parse(
            Buffer.from(formFields.data, "base64").toString("utf8")
          );
          tracks.push({
            index: i + 1,
            title: meta3.name,
            artist: meta3.artist,
            album: meta3.album || null,
            cover: meta3.cover || null,
            releaseYear: meta3.release_year || null,
            fields: formFields
          });
        });
        const downloads = [];
        for (const track2 of tracks) {
          try {
            const trackMp = createMultipartBody({
              ...track2.fields,
              type: quality,
              csrf_token: csrfToken
            });
            const r3 = await axios25.post(
              "https://bandcampdownloader.app/action/track",
              trackMp.body,
              {
                headers: {
                  ...headers3,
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
                index: track2.index,
                title: track2.title,
                artist: track2.artist,
                album: track2.album,
                cover: track2.cover,
                releaseYear: track2.releaseYear,
                error: r3.data.message || "Download failed"
              });
              continue;
            }
            const trackHtml = typeof r3.data === "object" ? r3.data.data : r3.data;
            const $3 = cheerio10.load(trackHtml);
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
              index: track2.index,
              title: track2.title,
              artist: track2.artist,
              album: track2.album,
              cover: track2.cover,
              releaseYear: track2.releaseYear,
              downloads: dlLinks
            });
          } catch (trackErr) {
            downloads.push({
              index: track2.index,
              title: track2.title,
              artist: track2.artist,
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
          const directRes = await direct.scrape(url, options2);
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
    var axios25 = __require("axios");
    var userAgents = [
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
    ];
    var isSiteAsset = (u) => u.includes("s.pinimg.com") || u.includes("/avatars/") || u.includes("/profile/") || u.includes("sprite") || u.includes("favicon") || u.includes("placeholder");
    async function scrape(url) {
      try {
        const res = await axios25.get(url, {
          headers: {
            "User-Agent": userAgents[0],
            Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.5"
          },
          timeout: 1e4,
          maxRedirects: 5
        });
        const html2 = res.data;
        if (typeof html2 !== "string") {
          throw new Error("Invalid response received from Pinterest.");
        }
        let title = "Pinterest Pin";
        const ogTitle = html2.match(/<meta[^>]+property="og:title"[^>]+content="([^"]+)"/i);
        if (ogTitle && ogTitle[1]) {
          title = ogTitle[1].replace(/\s*\|\s*Pinterest$/i, "").trim();
        }
        const downloads = [];
        const videoMatches = html2.match(
          /https:\/\/(?:v1\.pinimg\.com|7\.pinimg\.com|v\.pinimg\.com)\/[^"'\s]+\.mp4/gi
        ) || html2.match(/https:\/\/[^"'\s]+\.mp4[^\s"']*/gi) || [];
        let rawImageMatches = html2.match(
          /https:\/\/i\.pinimg\.com\/originals\/[a-zA-Z0-9\/._-]+\.(?:jpg|jpeg|png|webp)/gi
        ) || [];
        if (rawImageMatches.length === 0) {
          rawImageMatches = html2.match(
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
    var axios25 = __require("axios");
    var cheerio10 = __require("cheerio");
    var crypto11 = __require("crypto");
    async function scrape(url) {
      try {
        const cleanUrl = url.trim();
        const userAgent2 = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36";
        const client2 = axios25.create({
          baseURL: "https://pindown.io",
          headers: {
            "User-Agent": userAgent2,
            Referer: "https://pindown.io/",
            Origin: "https://pindown.io"
          },
          timeout: 15e3
        });
        const { data: homeHtml, headers: homeHeaders } = await client2.get("/");
        const $home = cheerio10.load(homeHtml);
        const cfgVal = $home("input[data-challenge-config]").attr("value") || $home("input[data-challenge-config]").val();
        let config = { seedParts: ["PinDown.io", ":browser:", "challenge:v1"], lang: "en" };
        if (cfgVal) {
          try {
            config = { ...config, ...JSON.parse(cfgVal) };
          } catch (_) {
          }
        }
        const homeCookies = (homeHeaders["set-cookie"] || []).map((c) => c.split(";")[0]).join("; ");
        const { data: tokenData, headers: tokenHeaders } = await client2.post(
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
        const key = crypto11.createHash("sha256").update(config.seedParts.join("") + ":" + id).digest();
        const bytes = Buffer.from(p, "base64");
        const decipher = crypto11.createDecipheriv("aes-256-cbc", key, bytes.slice(0, 16));
        const challenge = JSON.parse(
          Buffer.concat([decipher.update(bytes.slice(16)), decipher.final()]).toString("utf8")
        );
        let answer2;
        switch (challenge.t) {
          case "r":
            answer2 = challenge.n.reduce((s, n) => s + n, 0) * 2 + 1;
            break;
          case "b":
            answer2 = (challenge.a ^ challenge.b) >> challenge.shift & 255;
            break;
          case "c":
            answer2 = challenge.word.charCodeAt(challenge.index) * challenge.multiplier;
            break;
          case "m":
            answer2 = (challenge.a + challenge.b) % 100 * challenge.multiplier;
            break;
          case "n":
            answer2 = challenge.a * challenge.b + challenge.b * challenge.c + challenge.c * challenge.a - challenge.a;
            break;
          default:
            throw new Error("Unknown challenge type from pindown.io.");
        }
        const verify = `${id}:${answer2}:${challenge._e}:${challenge._h}`;
        const tokenCookies = (tokenHeaders["set-cookie"] || []).map((c) => c.split(";")[0]).join("; ");
        const allCookies = [homeCookies, tokenCookies].filter(Boolean).join("; ");
        const formData = new URLSearchParams();
        formData.append("url", cleanUrl);
        formData.append("lang", config.lang || "en");
        const { data: actionData } = await client2.post("/action", formData.toString(), {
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
        const $ = cheerio10.load(actionData.html);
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
    var axios25 = __require("axios");
    var cheerio10 = __require("cheerio");
    function decodeBase64Url(str2) {
      try {
        let base64 = str2.replace(/-/g, "+").replace(/_/g, "/");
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
        const headers3 = {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
          Origin: "https://threadster.app",
          Referer: "https://threadster.app/"
        };
        const r1 = await axios25.get("https://threadster.app/", { headers: headers3, timeout: 1e4 });
        const cookies = r1.headers["set-cookie"];
        const cookieStr = cookies ? cookies.map((c) => c.split(";")[0]).join("; ") : "";
        const params = new URLSearchParams();
        params.append("url", cleanUrl);
        const response = await axios25.post(
          "https://threadster.app/download",
          params.toString(),
          {
            headers: {
              ...headers3,
              "Content-Type": "application/x-www-form-urlencoded",
              Cookie: cookieStr
            },
            timeout: 15e3
          }
        );
        const $ = cheerio10.load(response.data);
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
    var axios25 = __require("axios");
    var cheerio10 = __require("cheerio");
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
      } catch (err18) {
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
        const headers3 = {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
          Origin: "https://snapsave.app",
          Referer: "https://snapsave.app/id"
        };
        let finalUrl = url.trim();
        try {
          const redirectCheck = await axios25.get(finalUrl, {
            headers: headers3,
            maxRedirects: 5,
            timeout: 2e4
          });
          finalUrl = redirectCheck.request.res.responseUrl || finalUrl;
        } catch (e) {
        }
        const r1 = await axios25.get("https://snapsave.app/id", {
          headers: headers3,
          timeout: 2e4
        });
        const cookies = r1.headers["set-cookie"];
        const cookieStr = cookies ? cookies.map((c) => c.split(";")[0]).join("; ") : "";
        const params = new URLSearchParams();
        params.append("url", finalUrl);
        const response = await axios25.post(
          "https://snapsave.app/action.php?lang=id",
          params.toString(),
          {
            headers: {
              ...headers3,
              "Content-Type": "application/x-www-form-urlencoded",
              Cookie: cookieStr
            },
            timeout: 2e4
          }
        );
        const decodedHtml = decodeSnapSave(response.data);
        const $ = cheerio10.load(decodedHtml);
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
    var axios25 = __require("axios");
    var crypto11 = __require("crypto");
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
        const res = await axios25.post(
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
    function solveWafChallenge(html2) {
      try {
        const csMatch = html2.match(/cs\s*=\s*"([^"]+)"/);
        if (!csMatch) return null;
        const c = JSON.parse(Buffer.from(csMatch[1], "base64").toString("utf8"));
        const prefixBuf = Buffer.from(c.v.a, "base64");
        const expectHex = Buffer.from(c.v.c, "base64").toString("hex");
        for (let i = 0; i <= 1e6; i++) {
          const hash = crypto11.createHash("sha256").update(Buffer.concat([prefixBuf, Buffer.from(String(i))])).digest("hex");
          if (hash === expectHex) {
            c.d = Buffer.from(String(i)).toString("base64");
            return Buffer.from(JSON.stringify(c)).toString("base64");
          }
        }
      } catch (_) {
      }
      return null;
    }
    function extractCleanUrl(text2) {
      if (!text2 || typeof text2 !== "string") return "";
      const match = text2.match(/https?:\/\/[^\s]+/i);
      let clean5 = match ? match[0] : text2.trim();
      if (!clean5.startsWith("http://") && !clean5.startsWith("https://")) {
        clean5 = "https://" + clean5;
      }
      return clean5;
    }
    function extractDouyinItemId(text2) {
      if (!text2 || typeof text2 !== "string") return null;
      const match = text2.match(/(?:video|note|share\/(?:video|slides))\b[\/?](\d{15,22})/i) || text2.match(/modal_id=(\d{15,22})/i) || text2.match(/group_id=(\d{15,22})/i) || text2.match(/aweme_id=(\d{15,22})/i) || text2.match(/\/(\d{18,20})\b/);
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
        const res = await axios25.get(apiUrl, {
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
        item.images.forEach((img2, i) => {
          const imgUrl = img2.url_list?.[0] || img2.download_url_list?.[0];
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
          let videoId2 = null;
          try {
            videoId2 = new URL(videoUrl).searchParams.get("video_id");
          } catch (_) {
          }
          if (!videoId2) {
            const m = videoUrl.match(/video_id=([^&]+)/);
            if (m) videoId2 = m[1];
          }
          const noWatermarkUrl = videoId2 ? `https://aweme.snssdk.com/aweme/v1/play/?video_id=${videoId2}` : videoUrl;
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
        const saveCookies = (headers3) => {
          const raw = headers3?.["set-cookie"];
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
            const r1 = await axios25.get(cleanUrl, {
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
          const r2 = await axios25.get(targetUrl, {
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
              const rWaf = await axios25.get(targetUrl, {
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
            const r3 = await axios25.get(targetUrl, {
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
            const fallbackRes = await axios25.get(targetUrl, {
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
    var axios25 = __require("axios");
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
              const { data: epData } = await axios25.get(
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
            const { data: v2Data } = await axios25.get(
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
        const headers3 = {
          Referer: "https://www.bilibili.com/",
          "User-Agent": "Bilibili/1.0"
        };
        const { data: viewRes } = await axios25.get(viewUrl, { headers: headers3, timeout: 8e3 });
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
        const { data: playRes } = await axios25.get(playUrl, { headers: headers3, timeout: 8e3 });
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
    var axios25 = __require("axios");
    var CHROME_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
    async function scrape(url) {
      try {
        const illustIdMatch = url.match(/artworks\/(\d+)/) || url.match(/illust_id=(\d+)/);
        if (!illustIdMatch) throw new Error("Invalid Pixiv URL.");
        const illustId = illustIdMatch[1];
        let illustData = null;
        try {
          const res = await axios25.get(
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
            const pageRes = await axios25.get(
              `https://www.pixiv.net/en/artworks/${illustId}`,
              {
                headers: {
                  "User-Agent": CHROME_UA,
                  "Accept-Language": "en-US,en;q=0.9"
                },
                timeout: 1e4
              }
            );
            const html2 = pageRes.data;
            if (typeof html2 === "string") {
              const match = html2.match(/id="meta-preload-data"\s+content='([^']+)'/i) || html2.match(/id="meta-preload-data"\s+content="([^"]+)"/i);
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
            const oembedRes = await axios25.get(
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
    var axios25 = __require("axios");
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
                noteData.imageList.forEach((img2, i) => {
                  let u = img2.urlOriginal || img2.urlDefault || img2.url;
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
              const redirectRes = await axios25.get(cleanUrl, {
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
              const res = await axios25.get(targetUrl, {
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
    var axios25 = __require("axios");
    function extractCleanUrl(text2) {
      if (!text2 || typeof text2 !== "string") return "";
      const match = text2.match(/https?:\/\/[^\s]+/i);
      let clean5 = match ? match[0] : text2.trim();
      if (!clean5.startsWith("http://") && !clean5.startsWith("https://")) {
        clean5 = "https://" + clean5;
      }
      return clean5;
    }
    async function resolveCanonicalUrl(url) {
      try {
        const res = await axios25.get(url, {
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
        const res = await axios25.get(rapidUrl, {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
            Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
            Referer: "https://rapidsave.com/"
          },
          timeout: 15e3
        });
        const html2 = typeof res.data === "string" ? res.data : "";
        const dlMatch = html2.match(/class="downloadbutton"[^>]*href="([^"]+)"/i) || html2.match(/href="([^"]*sd\.rapidsave\.com\/download\.php[^"]*)"/i) || html2.match(/href="([^"]*download[^"]*)"/i);
        if (!dlMatch) {
          if (html2.includes("alert-info") && html2.includes("Reddit is limiting")) {
            throw new Error("Reddit is limiting upstream access on RapidSave.");
          }
          throw new Error("Could not extract video download link from RapidSave.");
        }
        let title = "Reddit Video";
        const titleMatch = html2.match(/class="text-center">([^<]+)<\/p>/i) || html2.match(/<h2>([\s\S]*?)<\/h2>/i) || html2.match(/<strong>([\s\S]*?)<\/strong>/i);
        if (titleMatch && titleMatch[1].trim()) {
          title = titleMatch[1].trim();
        } else {
          const slugMatch = targetUrl.match(/comments\/[^\/]+\/([^\/\?#]+)/);
          if (slugMatch && slugMatch[1]) {
            title = decodeURIComponent(slugMatch[1].replace(/_/g, " "));
          }
        }
        const thumbMatch = html2.match(/<img[^>]+src="([^">]*thumbs\.rapidsave\.com[^">]*)"/i);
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
    var axios25 = __require("axios");
    function extractCleanUrl(text2) {
      if (!text2 || typeof text2 !== "string") return "";
      const match = text2.match(/https?:\/\/[^\s]+/i);
      let clean5 = match ? match[0] : text2.trim();
      if (!clean5.startsWith("http://") && !clean5.startsWith("https://")) {
        clean5 = "https://" + clean5;
      }
      return clean5;
    }
    async function scrape(url) {
      try {
        if (!url || typeof url !== "string") throw new Error("Invalid URL.");
        const cleanUrl = extractCleanUrl(url);
        const apiUrl = "https://sechno.com/api/terabox";
        const res = await axios25.post(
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
    var axios25 = __require("axios");
    var cheerio10 = __require("cheerio");
    var DEFAULT_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
    function extractCleanUrl(text2) {
      if (!text2 || typeof text2 !== "string") return "";
      const match = text2.match(/https?:\/\/[^\s]+/i);
      let clean5 = match ? match[0] : text2.trim();
      if (!clean5.startsWith("http://") && !clean5.startsWith("https://")) {
        clean5 = "https://" + clean5;
      }
      return clean5;
    }
    function parseCookies(setCookieHeaders) {
      if (!setCookieHeaders) return "";
      const headers3 = Array.isArray(setCookieHeaders) ? setCookieHeaders : [setCookieHeaders];
      return headers3.map((c) => c.split(";")[0].trim()).filter(Boolean).join("; ");
    }
    function mergeCookies(oldCookie, newCookie) {
      const map = /* @__PURE__ */ new Map();
      const add = (str2) => {
        if (!str2) return;
        str2.split(";").forEach((pair2) => {
          const idx = pair2.indexOf("=");
          if (idx !== -1) {
            map.set(pair2.slice(0, idx).trim(), pair2.slice(idx + 1).trim());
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
        const res1 = await axios25.get(cleanUrl, {
          headers: {
            "User-Agent": DEFAULT_UA,
            Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9"
          },
          timeout: 15e3,
          maxRedirects: 5
        });
        cookie = parseCookies(res1.headers["set-cookie"]);
        const $1 = cheerio10.load(res1.data);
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
        const res2 = await axios25.get(gateUrl, {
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
          const $2 = cheerio10.load(html2);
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
    var axios25 = __require("axios");
    var cheerio10 = __require("cheerio");
    var DEFAULT_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
    function extractCleanUrl(text2) {
      if (!text2 || typeof text2 !== "string") return "";
      const match = text2.match(/https?:\/\/[^\s]+/i);
      let clean5 = match ? match[0] : text2.trim();
      if (!clean5.startsWith("http://") && !clean5.startsWith("https://")) {
        clean5 = "https://" + clean5;
      }
      return clean5;
    }
    async function scrape(url) {
      try {
        if (!url || typeof url !== "string") throw new Error("Invalid URL.");
        const cleanUrl = extractCleanUrl(url);
        const res = await axios25.get(cleanUrl, {
          headers: {
            "User-Agent": DEFAULT_UA,
            Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9"
          },
          timeout: 15e3,
          maxRedirects: 5
        });
        const html2 = typeof res.data === "string" ? res.data : "";
        if (html2.includes("error.php?errno=") || res.status === 404) {
          throw new Error("MediaFire file not found or has been removed.");
        }
        const $ = cheerio10.load(html2);
        let directUrl = $("#downloadButton").attr("href") || "";
        if (!directUrl || !directUrl.startsWith("http")) {
          const match = html2.match(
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
          const sizeMatch = html2.match(/\(([\d.]+\s*(?:MB|GB|KB|B))\)/i);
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
    var axios25 = __require("axios");
    var DEFAULT_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
    function extractCleanUrl(text2) {
      if (!text2 || typeof text2 !== "string") return "";
      const match = text2.match(/https?:\/\/[^\s]+/i);
      let clean5 = match ? match[0] : text2.trim();
      if (!clean5.startsWith("http://") && !clean5.startsWith("https://")) {
        clean5 = "https://" + clean5;
      }
      return clean5;
    }
    async function scrape(url, options2 = {}) {
      try {
        if (!url || typeof url !== "string") throw new Error("Invalid URL.");
        const initialUrl = extractCleanUrl(url);
        const autoResolve = options2.autoResolve !== false;
        let currentUrl = initialUrl;
        const visited = /* @__PURE__ */ new Set();
        const hops = [currentUrl];
        const maxHops = 10;
        for (let i = 0; i < maxHops; i++) {
          if (visited.has(currentUrl)) break;
          visited.add(currentUrl);
          const res = await axios25({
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
          const html2 = typeof res.data === "string" ? res.data : "";
          const metaRefresh = html2.match(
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
    var axios25 = __require("axios");
    function formatBytes2(bytes) {
      if (!bytes || isNaN(bytes)) return "Unknown";
      const units = ["B", "KB", "MB", "GB", "TB"];
      let i = 0;
      let num8 = Number(bytes);
      while (num8 >= 1024 && i < units.length - 1) {
        num8 /= 1024;
        i++;
      }
      return `${num8.toFixed(2)} ${units[i]}`;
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
          const res = await axios25.get(`https://pixeldrain.com/api/list/${id}`, {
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
                size: formatBytes2(f.size),
                url: `https://pixeldrain.com/api/file/${f.id}?download`
              }))
            }
          };
        }
        if (isFs) {
          const res = await axios25.get(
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
              size: formatBytes2(file2.file_size),
              url: directUrl2,
              downloads: [
                { type: "file", quality: "Direct Download", url: directUrl2 }
              ]
            }
          };
        }
        try {
          const res = await axios25.get(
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
                size: formatBytes2(data.size),
                url: directUrl2,
                downloads: [
                  { type: "file", quality: "Direct Download", url: directUrl2 }
                ]
              }
            };
          }
        } catch (_) {
        }
        const fsRes = await axios25.get(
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
            size: formatBytes2(file.file_size),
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
    var axios25 = __require("axios");
    var cheerio10 = __require("cheerio");
    function formatBytes2(bytes) {
      if (!bytes || isNaN(bytes)) return "Unknown";
      const units = ["B", "KB", "MB", "GB", "TB"];
      let i = 0;
      let num8 = Number(bytes);
      while (num8 >= 1024 && i < units.length - 1) {
        num8 /= 1024;
        i++;
      }
      return `${num8.toFixed(2)} ${units[i]}`;
    }
    async function scrape(url) {
      try {
        if (!url || typeof url !== "string") {
          throw new Error("Invalid Catbox URL.");
        }
        const cleanUrl = url.trim();
        const albumMatch = cleanUrl.match(/catbox\.moe\/c\/([a-zA-Z0-9]+)/i);
        if (albumMatch) {
          const res = await axios25.get(cleanUrl, { timeout: 15e3 });
          const $ = cheerio10.load(res.data);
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
          const headRes = await axios25.head(targetUrl, { timeout: 1e4 });
          contentLength = headRes.headers["content-length"];
          if (contentLength === "0" || contentLength === 0) contentLength = void 0;
        } catch (_) {
        }
        if (!contentLength) {
          try {
            const rangeRes = await axios25.get(targetUrl, {
              headers: { Range: "bytes=0-0" },
              timeout: 1e4
            });
            contentLength = rangeRes.headers["content-range"]?.split("/")[1] || rangeRes.headers["content-length"];
          } catch (err18) {
          }
        }
        const filename = fileMatch ? fileMatch[1] : targetUrl.split("/").pop().split("?")[0] || "catbox_file";
        return {
          status: true,
          result: {
            title: filename,
            filename,
            size: formatBytes2(contentLength),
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
    var axios25 = __require("axios");
    var cheerio10 = __require("cheerio");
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
        const fileId2 = match[1];
        const pageUrl = `https://krakenfiles.com/view/${fileId2}/file.html`;
        const getRes = await axios25.get(pageUrl, {
          headers: {
            "User-Agent": DEFAULT_UA,
            Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8"
          },
          timeout: 15e3
        });
        const html2 = getRes.data || "";
        if (html2.includes("File not found") || html2.includes("file-not-found")) {
          throw new Error("Krakenfiles file not found or has been deleted.");
        }
        const cookies = (getRes.headers["set-cookie"] || []).map((c) => c.split(";")[0]).join("; ");
        const $ = cheerio10.load(html2);
        let filename = $(".coin-info h5").text().trim() || $(".coin-info").first().text().trim() || $(".file-name").text().trim() || $("h5.nk-block-title").text().trim() || $("title").text().replace("- Krakenfiles.com", "").trim() || "Krakenfiles File";
        if (filename.includes("\n")) filename = filename.split("\n")[0].trim();
        let size = $(".lead-text").filter((_, el) => /[\d.]+\s*(?:MB|GB|KB|bytes)/i.test($(el).text())).first().text().trim() || $(".coin-info span").text().trim() || $(".file-size").text().trim() || "";
        if (!size) {
          const sizeMatch = html2.match(
            /\b([\d.]+\s*(?:MB|GB|KB|bytes|B))\b/i
          );
          if (sizeMatch) size = sizeMatch[1];
        }
        const dlForm = $("#dl-form");
        const action = dlForm.attr("action") || `/download/${fileId2}`;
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
          const postRes = await axios25.post(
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
        const downloadUrl2 = directUrl || postUrl;
        return {
          status: true,
          result: {
            title: filename,
            filename,
            size: size || "Unknown",
            url: downloadUrl2,
            downloads: [
              {
                type: "file",
                quality: directUrl ? "Direct Download" : "Download Page",
                url: downloadUrl2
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
    var axios25 = __require("axios");
    var cheerio10 = __require("cheerio");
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
          const res = await axios25.get(
            `https://drive.google.com/file/d/${id}/view`,
            {
              headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
              },
              timeout: 8e3
            }
          );
          const $ = cheerio10.load(res.data);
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
    var axios25 = __require("axios");
    var cheerio10 = __require("cheerio");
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
            const apiRes = await axios25.get(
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
        const res = await axios25.get(cleanUrl, {
          headers: { "User-Agent": CHROME_UA, Referer: "https://asurascans.com/" },
          timeout: 15e3
        });
        const $ = cheerio10.load(res.data);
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
    async function search8(query2) {
      try {
        if (!query2 || typeof query2 !== "string") {
          throw new Error("Query is required.");
        }
        const cleanQuery = query2.trim();
        const res = await axios25.get(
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
      } catch (err18) {
        return {
          status: false,
          message: err18.message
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
            const apiRes = await axios25.get(
              `https://api.asurascans.com/api/series/${seriesSlug}/chapters`,
              { headers: { "User-Agent": CHROME_UA }, timeout: 1e4 }
            );
            const list4 = apiRes.data?.data;
            if (Array.isArray(list4) && list4.length > 0) {
              const sorted = [...list4].sort(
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
        const res = await axios25.get(cleanUrl, {
          headers: { "User-Agent": CHROME_UA, Referer: "https://asurascans.com/" },
          timeout: 15e3
        });
        const $ = cheerio10.load(res.data);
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
      } catch (err18) {
        return {
          status: false,
          message: err18.message
        };
      }
    }
    scrape.scrape = scrape;
    scrape.direct = scrape;
    scrape.api = scrape;
    scrape.search = search8;
    scrape.getChapters = getChapters;
    module.exports = scrape;
  }
});

// router/scrapr/comic/komikcast/index.js
var require_komikcast = __commonJS({
  "router/scrapr/comic/komikcast/index.js"(exports, module) {
    var axios25 = __require("axios");
    var cheerio10 = __require("cheerio");
    var CHROME_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
    async function scrape(url) {
      try {
        if (!url || typeof url !== "string") {
          throw new Error("Invalid Komikcast URL.");
        }
        let targetUrl = url.trim();
        if (!targetUrl.includes("/chapter/") && targetUrl.includes("/manga/")) {
          const pageRes = await axios25.get(targetUrl, {
            headers: { "User-Agent": CHROME_UA, Referer: "https://komikcast.info/" },
            timeout: 1e4
          });
          const $page = cheerio10.load(pageRes.data);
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
        const res = await axios25.get(targetUrl, {
          headers: { "User-Agent": CHROME_UA, Referer: "https://komikcast.info/" },
          timeout: 15e3
        });
        const $ = cheerio10.load(res.data);
        const finalUrl = String(res.request?.res?.responseUrl || "");
        if (/\/maaf(\b|$)/.test(finalUrl) || /permanently closed/i.test($("title").text())) {
          throw new Error("Komikcast sudah ditutup permanen oleh pemiliknya, chapter tidak bisa diambil lagi.");
        }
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
              const downloads2 = chapter.images.map((img2, i) => ({
                type: "photo",
                quality: `Page ${i + 1}`,
                url: img2.r2_url || img2.image_path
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
    var axios25 = __require("axios");
    var cheerio10 = __require("cheerio");
    var CHROME_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
    async function scrape(url) {
      try {
        if (!url || typeof url !== "string") {
          throw new Error("Invalid MangaBats URL.");
        }
        let targetUrl = url.trim();
        if (!targetUrl.includes("chapter") && targetUrl.includes("/manga/")) {
          const pageRes = await axios25.get(targetUrl, {
            headers: { "User-Agent": CHROME_UA, Referer: "https://www.mangabats.com/" },
            timeout: 1e4
          });
          const $page = cheerio10.load(pageRes.data);
          const chLink = $page("ul.row-content-chapter a[href*='chapter'], a[href*='chapter']").first().attr("href");
          if (chLink) targetUrl = chLink.trim();
        }
        const res = await axios25.get(targetUrl, {
          headers: { "User-Agent": CHROME_UA, Referer: "https://www.mangabats.com/" },
          timeout: 15e3
        });
        const $ = cheerio10.load(res.data);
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
    var axios25 = __require("axios");
    var UA35 = "scrapr/1.4.1 (https://github.com/coflyn/scrapr)";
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
          const listRes = await axios25.get(
            `https://api.mangadex.org/chapter?manga=${chapterId}&limit=1&order[chapter]=desc`,
            { headers: { "User-Agent": UA35 }, timeout: 1e4 }
          );
          const latestCh = listRes.data?.data?.[0];
          if (!latestCh) {
            throw new Error("No readable chapters found for this MangaDex title.");
          }
          chapterId = latestCh.id;
        }
        const chRes = await axios25.get(
          `https://api.mangadex.org/chapter/${chapterId}?includes[]=manga&includes[]=scanlation_group&includes[]=user`,
          { headers: { "User-Agent": UA35 }, timeout: 1e4 }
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
        const atHomeRes = await axios25.get(
          `https://api.mangadex.org/at-home/server/${chapterId}`,
          { headers: { "User-Agent": UA35 }, timeout: 1e4 }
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
    var axios25 = __require("axios");
    var cheerio10 = __require("cheerio");
    var CHROME_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
    async function scrape(url) {
      try {
        if (!url || typeof url !== "string") {
          throw new Error("Invalid Manhwaindo URL.");
        }
        let targetUrl = url.trim();
        if (!targetUrl.includes("chapter") && (targetUrl.includes("/series/") || targetUrl.includes("/manga/"))) {
          const pageRes = await axios25.get(targetUrl, {
            headers: { "User-Agent": CHROME_UA, Referer: "https://www.manhwaindo.my/" },
            timeout: 1e4
          });
          const $page = cheerio10.load(pageRes.data);
          const chLink = $page("div.eplister a[href*='chapter'], a[href*='chapter']").first().attr("href");
          if (chLink) targetUrl = chLink.trim();
        }
        const res = await axios25.get(targetUrl, {
          headers: { "User-Agent": CHROME_UA, Referer: "https://www.manhwaindo.my/" },
          timeout: 15e3
        });
        const $ = cheerio10.load(res.data);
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
    var axios25 = __require("axios");
    var cheerio10 = __require("cheerio");
    var CHROME_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
    async function scrape(url) {
      try {
        if (!url || typeof url !== "string") {
          throw new Error("Invalid AnimeTosho URL.");
        }
        const targetUrl = url.trim();
        const res = await axios25.get(targetUrl, {
          headers: { "User-Agent": CHROME_UA, Referer: "https://animetosho.org/" },
          timeout: 15e3
        });
        const $ = cheerio10.load(res.data);
        let title = $("title").first().text().trim();
        title = title.replace(/\s*\|\s*Anime Tosho.*$/i, "").replace(/\s*-\s*Anime Tosho.*$/i, "").trim();
        const thumbnail = $('meta[property="og:image"]').attr("content") || "";
        const authorMatch = title.match(/^\[([^\]]+)\]/);
        const author = authorMatch ? authorMatch[1] : "AnimeTosho";
        const downloads = [];
        const seen = /* @__PURE__ */ new Set();
        $("a").each((_, a) => {
          const href = $(a).attr("href");
          const text2 = $(a).text().trim();
          if (href && (href.includes("multiup") || href.includes("storage") || href.includes(".torrent") || href.startsWith("magnet:"))) {
            if (!seen.has(href)) {
              seen.add(href);
              let quality = "Direct Download";
              if (href.startsWith("magnet:")) quality = "Magnet URI";
              else if (href.includes(".torrent")) quality = "Torrent File";
              else if (text2) quality = `DDL (${text2})`;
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
    var axios25 = __require("axios");
    var cheerio10 = __require("cheerio");
    var crypto11 = __require("crypto");
    var CHROME_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
    function padKey(str2, len) {
      const buf = Buffer.alloc(len, 0);
      const src = Buffer.from(str2, "utf8");
      src.copy(buf, 0, 0, Math.min(len, src.length));
      return buf;
    }
    function b64urlDecode(str2) {
      let s = str2.replace(/-/g, "+").replace(/_/g, "/");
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
        const decipher = crypto11.createDecipheriv("aes-256-cbc", key, iv);
        const cipherBytes = b64urlDecode(enc);
        const decryptedBuf = Buffer.concat([
          decipher.update(cipherBytes),
          decipher.final()
        ]);
        const decryptedJson = JSON.parse(decryptedBuf.toString("utf8"));
        const exp = Math.floor(Date.now() / 1e3) + cGbm;
        const payload = String(exp) + "|" + enc;
        const hmac = crypto11.createHmac("sha256", cmol).update(payload).digest();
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
        const res = await axios25.get(targetUrl, {
          headers: { "User-Agent": CHROME_UA },
          timeout: 15e3
        });
        const $ = cheerio10.load(res.data);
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
            const pRes = await axios25.get(primaryEmbed, {
              headers: { "User-Agent": CHROME_UA, Referer: targetUrl },
              timeout: 7e3
            });
            const megaUrl = cheerio10.load(pRes.data)("iframe").first().attr("src");
            if (megaUrl) {
              const mRes = await axios25.get(megaUrl, {
                headers: { "User-Agent": CHROME_UA, Referer: primaryEmbed },
                timeout: 7e3
              });
              const dataId = cheerio10.load(mRes.data)("#megaplay-player").attr("data-id");
              if (dataId) {
                const sRes = await axios25.get(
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
    async function search8(query2) {
      try {
        if (!query2 || typeof query2 !== "string") {
          throw new Error("Query is required.");
        }
        const cleanQuery = query2.trim();
        const mirrors = ["https://ww25.gogoanimes.fi", "https://www14.gogoanime.me"];
        let results = [];
        for (const host of mirrors) {
          try {
            const url = `${host}/search.html?keyword=${encodeURIComponent(cleanQuery)}`;
            const res = await axios25.get(url, {
              headers: { "User-Agent": CHROME_UA },
              timeout: 1e4
            });
            const $ = cheerio10.load(res.data);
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
      } catch (err18) {
        return {
          status: false,
          message: err18.message
        };
      }
    }
    async function getEpisodes(animeUrl) {
      try {
        if (!animeUrl || typeof animeUrl !== "string") {
          throw new Error("Anime URL is required.");
        }
        let cleanUrl = animeUrl.trim();
        const res = await axios25.get(cleanUrl, {
          headers: { "User-Agent": CHROME_UA },
          timeout: 12e3
        });
        const $ = cheerio10.load(res.data);
        const host = new URL(cleanUrl).origin;
        const episodes2 = [];
        $("#episode_related li").each((_, el) => {
          const a = $(el).find("a");
          let href = a.attr("href") || "";
          let epTitle = a.find(".name").text().trim() || a.text().trim();
          if (href) {
            if (!href.startsWith("http")) href = `${host}${href}`;
            episodes2.push({
              title: epTitle.toUpperCase(),
              url: href
            });
          }
        });
        if (episodes2.length === 0) {
          const movieId = $("#movie_id").val();
          const alias = $("#alias_anime").val();
          if (movieId && alias) {
            const epStart = 0;
            const epEnd = 2e3;
            const ajaxHosts = [host, "https://ww25.gogoanimes.fi"];
            for (const ah of ajaxHosts) {
              try {
                const ajaxUrl = `${ah}/ajax/load-list-episode?ep_start=${epStart}&ep_end=${epEnd}&id=${movieId}&default_ep=0&alias=${alias}`;
                const ajaxRes = await axios25.get(ajaxUrl, {
                  headers: { "User-Agent": CHROME_UA },
                  timeout: 8e3
                });
                const $a = cheerio10.load(ajaxRes.data);
                $a("li a").each((_, el) => {
                  let href = $a(el).attr("href") || "";
                  let epTitle = $a(el).find(".name").text().trim() || $a(el).text().trim();
                  if (href) {
                    if (!href.startsWith("http")) href = `${host}${href}`;
                    episodes2.push({
                      title: epTitle.toUpperCase(),
                      url: href
                    });
                  }
                });
                if (episodes2.length > 0) break;
              } catch (_) {
              }
            }
          }
        }
        episodes2.reverse();
        return {
          status: true,
          result: episodes2
        };
      } catch (err18) {
        return {
          status: false,
          message: err18.message
        };
      }
    }
    scrape.scrape = scrape;
    scrape.direct = scrape;
    scrape.search = search8;
    scrape.getEpisodes = getEpisodes;
    module.exports = scrape;
  }
});

// router/scrapr/anime/nimegami/index.js
var require_nimegami = __commonJS({
  "router/scrapr/anime/nimegami/index.js"(exports, module) {
    var axios25 = __require("axios");
    var cheerio10 = __require("cheerio");
    var CHROME_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
    async function scrape(url) {
      try {
        if (!url || typeof url !== "string") {
          throw new Error("Invalid Nimegami URL.");
        }
        const targetUrl = url.trim();
        const res = await axios25.get(targetUrl, {
          headers: { "User-Agent": CHROME_UA, Referer: "https://nimegami.id/" },
          timeout: 15e3
        });
        const $ = cheerio10.load(res.data);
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
        const chunk2 = JSON.parse(matches[i][1]);
        if (!Array.isArray(chunk2) || chunk2.length === 0) {
          continue;
        }
        const chunk0 = chunk2[0];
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
  const q3 = String(
    req.query.q || req.body?.q || ""
  );
  const session3 = String(
    req.query.session || req.body?.session || ""
  );
  if (!q3) {
    return res.status(400).json({
      status: false,
      message: "Parameter 'q' is required"
    });
  }
  try {
    const result = await chatWithGemini(
      q3,
      defaultPrompt,
      session3 || null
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
  const w3 = window;
  const ifr = document.createElement("iframe");
  ifr.style.display = "none";
  document.body.appendChild(ifr);
  const a = await new Promise((resolve3, reject) => {
    w3.__jsaCallbacks = w3.__jsaCallbacks || {};
    const id = Date.now();
    w3.__jsaCallbacks[id] = (e, r2) => e ? reject(e) : resolve3(r2);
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
  const html2 = document.documentElement;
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
      "x-fe-version": `${html2.getAttribute("data-version-tag") || "dev"}-${html2.getAttribute("data-version-sha") || "hash"}`,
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
function parseSSE(text2) {
  let message = "";
  let title = null;
  let model = null;
  for (const line of text2.split("\n")) {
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
      const page2 = await ctx.newPage();
      await page2.setUserAgent(UA);
      await page2.setRequestInterception(true);
      page2.on("request", (r) => ["image", "font", "stylesheet", "media"].includes(r.resourceType()) ? r.abort() : r.continue());
      await page2.goto(BASE_URL, { waitUntil: "domcontentloaded", timeout: 2e4 });
      const out = await page2.evaluate(askInPage, { prompt, model });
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
  const q3 = String(req.query.q || req.query.text || req.body?.q || req.body?.text || "").trim();
  if (!q3) return fail(res, 400, "Parameter 'q' diperlukan.");
  if (q3.length > 4e3) return fail(res, 400, "Pertanyaan terlalu panjang (maks 4000 karakter).");
  const model = String(req.query.model || req.body?.model || DEFAULT_MODEL).trim();
  if (!MODELS.includes(model)) return fail(res, 400, `Model tidak tersedia. Pilihan: ${MODELS.join(", ")}`);
  const t0 = Date.now();
  try {
    const r = await askDuck(q3, model);
    return res.json({
      status: true,
      message: "Berhasil mendapatkan jawaban dari Duck AI",
      result: { prompt: q3, response: r.message, title: r.title, model: r.model || model, attempt: r.attempt, duration_ms: Date.now() - t0, timestamp: (/* @__PURE__ */ new Date()).toISOString() }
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
  const html2 = hm[1].replace(/\\"/g, '"').replace(/\\\//g, "/");
  const $ = cheerio.load(html2);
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
  const pick12 = (re) => medias.find((m) => re.test(m.quality) && !m.render)?.url || "";
  return {
    title: $(".content strong").first().text().trim() || "Facebook Video",
    description: $(".video-des").first().text().trim().replace(/^\.\.\.$/, "") || "",
    thumbnail: $("img").first().attr("src") || "",
    hd: pick12(/hd|720|1080/i),
    sd: pick12(/sd|360|480/i) || medias.find((m) => !m.render)?.url || "",
    medias,
    source: "snapsave"
  };
}
async function viaFdown(url) {
  const headers3 = { "User-Agent": "Mozilla/5.0 (Android 10; Mobile; rv:131.0) Gecko/131.0 Firefox/131.0", "Accept-Language": "id-ID" };
  const home4 = await fetch("https://fdown.net", { headers: headers3, signal: AbortSignal.timeout(15e3) });
  if (!home4.ok) throw new Error(`fdown HTTP ${home4.status}`);
  const $h = cheerio.load(await home4.text());
  const body = new URLSearchParams({
    URLz: url,
    token_v: String($h('input[name="token_v"]').val() || ""),
    token_c: String($h('input[name="token_c"]').val() || ""),
    token_h: String($h('input[name="token_h"]').val() || "")
  });
  const r = await fetch("https://fdown.net/download.php", {
    method: "POST",
    headers: { ...headers3, "Content-Type": "application/x-www-form-urlencoded", Referer: "https://fdown.net/" },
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
function tryJson(text2) {
  try {
    return JSON.parse(text2);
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
function fileNameFrom(headers3, artist2, title) {
  const cd = headers3.get("content-disposition") || "";
  const u = /filename\*=UTF-8''([^;]+)/i.exec(cd);
  const f = /filename="?([^";]+)"?/i.exec(cd);
  let n = u && u[1] || f && f[1] || "";
  try {
    n = decodeURIComponent(n);
  } catch {
  }
  if (!n) n = (artist2 ? artist2 + " - " : "") + (title || "track") + ".mp3";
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
  const text2 = await res.text();
  const j = tryJson(text2);
  if (!j) throw new Error("Response bukan JSON (HTTP " + res.status + "): " + text2.slice(0, 120));
  if (res.status >= 400 || j.error) {
    const e = typeof j.error === "object" && j.error ? j.error.code || j.error.message : j.error;
    throw new Error(ERR[e] || String(e || "HTTP " + res.status));
  }
  const meta3 = j.data && j.data.metadata || j.metadata || null;
  if (!meta3 || !meta3.name) throw new Error("Data lagu nggak ketemu");
  const dl = absUrl(meta3.download || meta3.downloadUrl || j.web_url || j.download_url || j.data && (j.data.download || j.data.downloadUrl || j.data.url) || "");
  if (!dl) throw new Error("Link download nggak ada di response");
  if (dl.includes("open.spotify.com")) throw new Error("Link download masih link Spotify");
  return { type: "url", url: dl, meta: meta3 };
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
    const info4 = {
      title: m.name || m.title || "",
      artist: m.artist || "",
      album: m.album || "",
      duration: fmtDuration(m.duration),
      cover: typeof cover === "object" && cover ? cover.url || "" : cover,
      spotify_url: input
    };
    if (r.type === "file") {
      const name = fileNameFrom(r.headers, info4.artist, info4.title);
      const link = await uploadUguu(r.buffer, name);
      return res.json({ status: true, result: { ...info4, type: "file", filename: name, size: r.buffer.length, download_url: link } });
    }
    return res.json({ status: true, result: { ...info4, type: "url", extension: m.extension || "mp3", download_url: r.url } });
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
      const text2 = await r.text();
      if (text2.trim() !== "user_retry_required") return fail2(res, 403, "Access forbidden");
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
  return new Promise((resolve3) => {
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
        resolve3({ code, body });
        return res;
      },
      send(body) {
        resolve3({ code, body });
        return res;
      }
    };
    Promise.resolve(aio(req, res)).catch((e) => resolve3({ code: 500, body: { status: false, message: e?.message || String(e) } }));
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
    const html2 = await r.text();
    let download5 = html2.match(/href="(https?:\/\/download\d+\.mediafire\.com\/[^"]+)"/)?.[1] || "";
    if (!download5) {
      const scr = html2.match(/data-scrambled-url="([^"]+)"/)?.[1];
      if (scr) {
        try {
          download5 = Buffer.from(scr, "base64").toString("utf8");
        } catch {
        }
      }
    }
    if (!download5 || !/^https?:\/\/download\d+\.mediafire\.com\//i.test(download5)) {
      if (/File Removed|file you requested has been removed|Invalid or Deleted File/i.test(html2)) return fail4(res, 404, "File MediaFire sudah dihapus");
      if (/dangerous|blocked for violation/i.test(html2)) return fail4(res, 403, "File diblokir oleh MediaFire");
      return fail4(res, 404, "Link download tidak ditemukan (file privat, folder, atau butuh password)");
    }
    download5 = decodeEntities(download5);
    const filename = decodeEntities(
      html2.match(/class="dl-btn-label"[^>]*title="([^"]+)"/)?.[1] || html2.match(/<div class="filename">([^<]+)/)?.[1]?.trim() || safeDecode(download5.split("/").pop() || "file")
    );
    const ext = filename.includes(".") ? filename.split(".").pop().toLowerCase() : "";
    const filesize = html2.match(/Download \(([0-9.,]+\s*[KMGT]?B)\)/i)?.[1] || html2.match(/File size:\s*<span>([^<]+)/i)?.[1] || null;
    const uploaded = html2.match(/Uploaded:\s*<span>([^<]+)/i)?.[1]?.trim() || null;
    const filetype = decodeEntities(html2.match(/<div class="filetype"><span>([^<]+)/i)?.[1]?.trim() || "") || null;
    return res.json({
      status: true,
      result: {
        filename,
        extension: ext || null,
        filetype,
        filesize,
        uploaded,
        source: url,
        download_url: download5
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
function decodeCdn(path5) {
  const m = path5.match(/\/api\/cdn\/([A-Za-z0-9_\-+/=]+)/);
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
  let downloadUrl2 = String(data.originalVideoUrl || "");
  if (!downloadUrl2) throw new Error("Video template tidak ditemukan");
  const direct = downloadUrl2.startsWith("/") ? decodeCdn(downloadUrl2) : downloadUrl2;
  if (downloadUrl2.startsWith("/")) downloadUrl2 = `${BASE3}${downloadUrl2}`;
  return {
    title: String(data.title || "").trim(),
    author: data.authorName || "",
    cover_url: data.coverUrl || "",
    download_url: downloadUrl2,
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
  const html2 = await r.text();
  const m = html2.match(/id="__MODERN_ROUTER_DATA__"[^>]*>([\s\S]*?)<\/script>/);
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
function normalize(media3) {
  const list4 = Array.isArray(media3?.items) ? media3.items : media3?.videoUrl ? [{ type: "video", url: media3.videoUrl, thumbnailUrl: media3.thumbnailUrl, filename: media3.filename }] : [];
  return list4.filter((i) => i?.url).map((i) => ({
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
  const notFound3 = errors.every((e) => /tidak ditemukan/.test(e));
  return fail6(res, notFound3 ? 404 : 502, "Gagal mengambil media Instagram: " + errors.join(" | "));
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
  const list4 = (type === "audio" ? data.video_audio?.Array_Audio : data.video_audio?.Array_Video) || [];
  const item = id ? list4.find((x) => String(x.id) === id) : list4[0];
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
    const media3 = await fetch(direct, { headers: { ...MEDIA_HEADERS, ...range ? { Range: range } : {} } });
    if (!media3.ok) return fail7(res, 502, `Media HTTP ${media3.status} (link mungkin sudah kedaluwarsa, ambil ulang dari endpoint download)`);
    const ext = type === "audio" ? "m4a" : "mp4";
    const h = {
      "Content-Type": type === "audio" ? "audio/mp4" : "video/mp4",
      "Content-Disposition": `inline; filename="${name}${type === "mp4" ? "" : "-" + type + (id ? "-" + id : "")}.${ext}"`,
      "Accept-Ranges": "bytes"
    };
    for (const k of ["content-length", "content-range"]) {
      const v = media3.headers.get(k);
      if (v) h[k] = v;
    }
    return await res.stream(media3.body, media3.status, h);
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
    const [w3, h] = quality.split("x").map((n) => parseInt(n, 10));
    medias.push({
      quality,
      width: Number.isFinite(w3) ? w3 : null,
      height: Number.isFinite(h) ? h : null,
      type: td.eq(1).text().trim() || "mp4",
      url: link.startsWith("/") ? BASE5 + link : link
    });
  });
  if (!medias.length) throw new Error("Gagal menemukan link video di halaman twmate");
  medias.sort((a, b) => (b.width || 0) * (b.height || 0) - (a.width || 0) * (a.height || 0));
  const rawTitle = $(".info-container h4").first().text().replace(/\s+/g, " ").trim();
  const info4 = $(".info-container p span").map((_, s) => $(s).text().trim()).get();
  const duration = info4.find((s) => /durasi/i.test(s))?.split(":").slice(1).join(":").trim() || null;
  const likes = info4.find((s) => /suka/i.test(s))?.split(":")[1]?.trim() || null;
  const thumb = ($(".thumb-container img").attr("src") || "").replace(/name=small/, "name=orig");
  const cut2 = rawTitle.indexOf(" - ");
  const author = cut2 > 0 ? rawTitle.slice(0, cut2).trim() : null;
  const title = cut2 > 0 ? rawTitle.slice(cut2 + 3).trim() : rawTitle;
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
var sleep2 = (ms) => new Promise((resolve3) => setTimeout(resolve3, ms));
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
function looksLikeResult(text2, href, query2) {
  const haystack = `${text2} ${href}`.toLowerCase();
  const terms = query2.toLowerCase().split(/\s+/).filter(Boolean);
  return terms.length === 0 || terms.every((term) => haystack.includes(term));
}
function searchResults(html2, query2, baseUrl) {
  const $ = cheerio3.load(html2);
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
    const path5 = parsed.pathname;
    if (path5 === "/" || !looksLikeResult(title, path5, query2)) return;
    if (/^\/(anime|genre|genres|tag|author|category|wp-|page|schedule|ongoing|completed|drop|bookmark)\b/i.test(path5)) return;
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
function parseDetail(html2, url) {
  const $ = cheerio3.load(html2);
  const title = clean($("h1.entry-title, h1").first().text()) || clean($("title").text());
  const poster = absoluteUrl($('.thumb img, .bigcover img, .poster img, img[itemprop="image"]').first().attr("src") || "", url);
  const downloads = [];
  $(".soraurlx").each((_, row2) => {
    const resolution = clean($(row2).find("strong").first().text()) || "unknown";
    const links = [];
    $(row2).find("a[href]").each((__, a) => {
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
  const episodes2 = [];
  $(".eplister li a[href], .episodelist li a[href]").each((_, a) => {
    const href = absoluteUrl($(a).attr("href"), url);
    const epTitle = clean($(a).find(".epl-title").text() || $(a).text());
    if (href && !episodes2.some((e) => e.url === href)) episodes2.push({ title: epTitle, url: href });
  });
  const anime = clean($(".genres a, .seriestitle a, .series a").first().text());
  return { title, url, anime: anime || null, poster: poster || null, downloads, streaming, episodes: episodes2, navigation };
}
async function searchWithFallback(query2) {
  const failures = [];
  for (const baseUrl of BASE_URLS) {
    const searchUrl = `${baseUrl}/?s=${encodeURIComponent(query2)}`;
    try {
      const html2 = await getHtml(searchUrl);
      return { baseUrl, searchUrl, html: html2, failures };
    } catch (error) {
      failures.push(`${baseUrl}: ${error.message}`);
    }
  }
  throw new Error(`Semua domain gagal dicoba: ${failures.join(" | ")}`);
}
var fail9 = (res, code, message) => res.status(code).json({ status: false, message });
var isAnichin = (u) => /^https?:\/\/([a-z0-9-]+\.)*anichin\.[a-z]+\//i.test(u);
async function anichinSearch(req, res) {
  const query2 = String(req.query.q || req.query.query || req.body?.q || "").trim();
  if (!query2) return fail9(res, 400, "Parameter 'q' diperlukan.");
  try {
    const { baseUrl, searchUrl, html: html2, failures } = await searchWithFallback(query2);
    const results = searchResults(html2, query2, baseUrl);
    return res.json({
      status: true,
      result: { query: query2, source: searchUrl, fallbackFailures: failures, count: results.length, results, scrapedAt: (/* @__PURE__ */ new Date()).toISOString() }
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
    const html2 = await getHtml(url);
    const detail6 = parseDetail(html2, url);
    return res.json({ status: true, result: { ...detail6, scrapedAt: (/* @__PURE__ */ new Date()).toISOString() } });
  } catch (e) {
    return fail9(res, 500, e?.message || "Gagal mengambil detail Anichin");
  }
}

// router/download/melolo.ts
var BASE_URL3 = "https://melolo.com";
var USER_AGENT3 = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/139.0.0.0 Safari/537.36";
function decodePage(html2) {
  return html2.replaceAll('\\"', '"').replaceAll("\\u0026", "&").replaceAll("\\u003c", "<").replaceAll("\\u003e", ">").replaceAll("\\n", "\n").replaceAll("&amp;", "&");
}
async function fetchPage(url) {
  const response = await fetch(url, {
    headers: { "User-Agent": USER_AGENT3, Accept: "text/html,application/xhtml+xml" },
    signal: AbortSignal.timeout(25e3)
  });
  const html2 = await response.text();
  if (!response.ok) throw new Error(`Melolo HTTP ${response.status}`);
  return { response, html: html2, decoded: decodePage(html2) };
}
function cleanText(value) {
  return value.replace(/\\u[0-9a-f]{4}/gi, (m) => String.fromCharCode(parseInt(m.slice(2), 16))).trim();
}
function extractDramaItems(text2) {
  const items = [];
  const pattern = /"cover_url":"(https?:[^"\\]+)"[\s\S]{0,12000}?"episode_list":(\[[\s\S]*?\])[\s\S]{0,4000}?"name":"([^"\\]+)","rating":"([^"\\]+)","series_slug":"([^"\\]+)"/g;
  for (const match of text2.matchAll(pattern)) {
    let episodes2 = [];
    try {
      episodes2 = JSON.parse(match[2]).map((item) => ({ episode: item.episode_id, direct: item.url }));
    } catch {
    }
    items.push({
      type: "drama",
      name: cleanText(match[3]),
      rating: match[4],
      slug: match[5],
      url: `${BASE_URL3}/dramas/${match[5]}`,
      cover: match[1],
      episodes: episodes2
    });
  }
  return items;
}
function extractNovelItems(text2) {
  const items = [];
  const pattern = /"cover_url":"(https?:[^"\\]+)"[\s\S]{0,3500}?"name":"([^"\\]+)","rating":"([^"\\]+)","novels_slug":"([^"\\]+)"/g;
  for (const match of text2.matchAll(pattern)) {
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
function extractDirectUrls(text2) {
  const urls = [...text2.matchAll(/https?:\/\/[^"\\\s]+?\.mp4(?:\?[^"\\\s<]*)?/g)].map((m) => m[0].replace(/\\u0026/g, "&"));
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
    const page2 = await fetchPage(BASE_URL3);
    const items = uniqueItems([...extractDramaItems(page2.decoded), ...extractNovelItems(page2.decoded)]);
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
    for (let page2 = 1; page2 <= Math.min(totalPages, maxPages); page2++) {
      const apiUrl = `${BASE_URL3}/api/novels/searchNovelsByQuery?language=id&query=${encodeURIComponent(keyword)}&type=all&page=${page2}&page_size=${pageSize}`;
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
      const page2 = await fetchPage(url);
      directUrls = extractDirectUrls(page2.decoded);
    }
    if (!directUrls.length) throw new Error("Direct URL video tidak ditemukan di halaman tersebut");
    const episodes2 = directUrls.map((direct, i) => ({ episode: i + 1, url: proxyUrl(req, url, direct, i + 1), direct }));
    if (episode > 0) {
      const one = episodes2[episode - 1];
      if (!one) return fail10(res, 404, `Episode ${episode} tidak ada (total ${episodes2.length} episode)`);
      return res.json({ status: true, result: { source: url, totalEpisodes: episodes2.length, episode: one.episode, downloadUrl: one.url, direct: one.direct, scrapedAt: (/* @__PURE__ */ new Date()).toISOString() } });
    }
    return res.json({
      status: true,
      result: {
        source: url,
        totalEpisodes: episodes2.length,
        downloadUrl: episodes2[0].url,
        episodes: episodes2,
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
      const page2 = await fetchPage(url);
      direct = extractDirectUrls(page2.decoded)[episode - 1];
      if (!direct) return fail10(res, 404, `Episode ${episode} tidak ditemukan`);
    }
    if (!isMelolo(direct) || !/\.mp4(?:\?|$)/i.test(direct)) return fail10(res, 400, "src harus direct .mp4 dari melolo.com");
    if (!res.stream) return fail10(res, 500, "Streaming tidak didukung server");
    const range = String(req.headers?.range || "");
    const media3 = await fetch(direct, { headers: { ...MEDIA_HEADERS2, ...range ? { Range: range } : {} } });
    if (!media3.ok) return fail10(res, 502, `Media HTTP ${media3.status} (link mungkin sudah kedaluwarsa, ambil ulang dari endpoint download)`);
    const h = {
      "Content-Type": media3.headers.get("content-type") || "video/mp4",
      "Content-Disposition": `attachment; filename="melolo-episode-${episode}.mp4"`,
      "Accept-Ranges": "bytes"
    };
    for (const k of ["content-length", "content-range"]) {
      const v = media3.headers.get(k);
      if (v) h[k] = v;
    }
    return await res.stream(media3.body, media3.status, h);
  } catch (e) {
    return fail10(res, 500, e?.message || "Gagal streaming video Melolo");
  }
}

// router/maker/brat.ts
import axios2 from "axios";
async function bratHandler(req, res) {
  const text2 = String(req.query.text || req.body?.text || "").trim();
  if (!text2) {
    return res.status(400).json({
      status: false,
      message: "Parameter 'text' diperlukan."
    });
  }
  const url = `https://brat.siputzx.my.id/image?text=${encodeURIComponent(text2)}`;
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
  const query2 = String(req.query.q || req.query.query || "").trim();
  if (!query2) {
    return res.status(400).json({
      status: false,
      message: "Parameter 'q' diperlukan."
    });
  }
  const { data } = await axios4.get("https://www.youtube.com/results", {
    params: { search_query: query2 },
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
  const query2 = String(req.query.q || req.query.query || "").trim();
  if (!query2) {
    return res.status(400).json({
      status: false,
      message: "Parameter 'q' diperlukan."
    });
  }
  const url = `https://id.pinterest.com/resource/BaseSearchResource/get/?source_url=/search/pins/?q=${query2}&rs=rs&data=${encodeURIComponent(JSON.stringify({
    options: {
      query: query2,
      rs: "rs",
      scope: "pins",
      redux_normalize_feed: true,
      source_url: `/search/pins/?q=${encodeURIComponent(query2)}&rs=rs`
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
  const sign3 = crypto2.createHash("md5").update(`9e2c|${PATH.slice(-7)}|7|${APPVR}|${t}||11ac`).digest("hex");
  const did = "7" + Array.from({ length: 18 }, () => Math.floor(Math.random() * 10)).join("");
  return {
    "content-type": "application/json",
    accept: "application/json, text/plain, */*",
    "app-sdk-version": "48.0.0",
    appvr: APPVR,
    appid: "348188",
    pf: "7",
    "device-time": String(t),
    sign: sign3,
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
  const q3 = String(req.query.q || req.query.query || req.query.keyword || req.body?.q || req.body?.keyword || "").trim();
  if (!q3) return fail11(res, 400, "Parameter q (kata kunci) wajib diisi");
  const type = String(req.query.type || req.body?.type || "video").toLowerCase();
  const tabs = type === "image" ? ["image"] : type === "all" || type === "both" ? ["video", "image"] : ["video"];
  const size = Math.min(Math.max(parseInt(String(req.query.size || req.body?.size || 10), 10) || 10, 1), 30);
  const lang = String(req.query.lang || req.body?.lang || "en");
  const region = String(req.query.region || req.body?.region || "US").toUpperCase();
  const payload = { keyword: q3, tabs, language: lang, regionCode: region, size };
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
    await new Promise((ok10) => setTimeout(ok10, 800));
  }
  if (!data) return fail11(res, 502, `Gagal mengambil data dari CapCut: ${lastErr}`);
  const vids = (data.videoTemplateList?.videoTemplates || []).map((x) => mapTemplate(x, "video", req));
  const imgs = (data.imageTemplateList?.imageTemplates || []).map((x) => mapTemplate(x, "image", req));
  const templates = [...vids, ...imgs];
  if (!templates.length) return fail11(res, 404, `Template untuk "${q3}" tidak ditemukan`);
  res.json({
    status: true,
    message: "Berhasil mencari template CapCut",
    result: {
      query: q3,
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
var NEXRAY = "https://api.nexray.eu.cc";
var HEADERS2 = {
  "User-Agent": "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  Referer: "https://getdl.space/id/search/tiktok",
  Origin: "https://getdl.space"
};
var num2 = (v) => v === void 0 || v === null || v === "" ? 0 : Number(v) || 0;
function cookieOf(r) {
  const list4 = r.headers.getSetCookie?.() || [];
  return list4.map((c) => c.split(";")[0]).join("; ");
}
async function searchGetdl(query2, count, region) {
  const s = await fetch(`${GETDL}/api/session`, { headers: HEADERS2, signal: AbortSignal.timeout(15e3) });
  const sj = await s.json().catch(() => null);
  if (!s.ok || !sj?.success || !sj.sessionId) throw new Error(`getdl session gagal (HTTP ${s.status})`);
  const cookie = cookieOf(s);
  const r = await fetch(`${GETDL}/api/search/tiktok`, {
    method: "POST",
    headers: { ...HEADERS2, "Content-Type": "application/json", ...cookie ? { cookie } : {} },
    body: JSON.stringify({ query: query2, count, cursor: 0, region, sessionId: sj.sessionId, sortType: 0 }),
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
async function searchTikwm(query2, count, region) {
  const body = new URLSearchParams({ keywords: query2, count: String(count), cursor: "0", HD: "1", region });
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
function nexrayTime(t) {
  const m = String(t || "").match(/^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2}):(\d{2})$/);
  return m ? Date.UTC(+m[3], +m[2] - 1, +m[1], +m[4], +m[5], +m[6]) : null;
}
async function searchNexray(query2, count, _region) {
  const r = await fetch(`${NEXRAY}/search/tiktok?q=${encodeURIComponent(query2)}`, {
    headers: { "User-Agent": HEADERS2["User-Agent"], Accept: "application/json" },
    signal: AbortSignal.timeout(3e4)
  });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j?.status || !Array.isArray(j.result)) throw new Error(`nexray gagal (HTTP ${r.status})`);
  const videos = j.result.map((v) => ({
    id: v.id ? String(v.id) : null,
    title: v.title || "",
    author: v.author?.nickname || v.author?.unique_id || null,
    duration: num2(String(v.duration || "").replace(/\D+/g, "")),
    play_url: v.data || null,
    cover_url: v.cover || null,
    created_at: nexrayTime(v.taken_at)
  }));
  return { source: "nexray", total: videos.length, has_more: videos.length >= count, videos };
}
async function tiktokSearch(req, res) {
  const q3 = String(req.query.q || req.query.query || req.body?.q || req.body?.query || "").trim();
  if (!q3) return fail12(res, 400, "Parameter q (kata kunci) wajib diisi");
  const count = Math.min(Math.max(parseInt(String(req.query.count || req.body?.count || 10), 10) || 10, 1), 30);
  const region = String(req.query.region || req.body?.region || "ID").toUpperCase();
  let data = null;
  const errors = [];
  for (const fn of [searchGetdl, searchTikwm, searchNexray]) {
    try {
      const d = await fn(q3, count, region);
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
      query: q3,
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
function toHDThumb(url, videoId2) {
  if (!url && videoId2) return `https://i.ytimg.com/vi/${videoId2}/hqdefault.jpg`;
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
function ytmSearch(query2, type) {
  return postJson("https://music.youtube.com/youtubei/v1/search?prettyPrint=false", {
    context: { client: { ...REMIX, hl: "id", gl: "ID" } },
    query: query2,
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
async function doSearch(query2, type = "all") {
  const urlVid = (query2.match(/[?&]v=([^&]+)/) || query2.match(/youtu\.be\/([^?]+)/))?.[1] || "";
  if (urlVid && (type === "all" || type === "songs")) {
    try {
      const d = await postJson("https://music.youtube.com/youtubei/v1/next?prettyPrint=false", { context: { client: { ...REMIX, hl: "id", gl: "ID" } }, videoId: urlVid });
      const item = d?.contents?.singleColumnMusicWatchNextResultsRenderer?.tabbedRenderer?.watchNextTabbedResultsRenderer?.tabs?.[0]?.tabRenderer?.content?.musicQueueRenderer?.content?.playlistPanelRenderer?.contents?.[0]?.playlistPanelVideoRenderer;
      if (item && item.videoId === urlVid) {
        const dur = getRunsText(item.lengthText?.runs || []);
        const m = dur.match(/(\d+):(\d+)/);
        return { query: query2, totalSongs: 1, songs: [{ title: getRunsText(item.title?.runs || []), videoId: urlVid, thumbnail: toHDThumb((item.thumbnail?.thumbnails || []).at(-1)?.url, urlVid), url: `https://music.youtube.com/watch?v=${urlVid}`, artist: getRunsText(item.longBylineText?.runs || []), artistId: "", album: "", albumId: "", duration: m ? `${m[1]}.${m[2]}` : dur }], albums: [], playlists: [], artists: [] };
      }
    } catch {
    }
  }
  const tasks = [];
  if (type === "all" || type === "songs") tasks.push(ytmSearch(query2, "songs").then((d) => ({ t: "songs", d })));
  if (type === "all" || type === "playlists") tasks.push(ytmSearch(query2, "playlists").then((d) => ({ t: "playlists", d })));
  if (type === "all" || type === "artists") tasks.push(ytmSearch(query2, "artists").then((d) => ({ t: "artists", d })));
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
      const ql = query2.toLowerCase().trim();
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
          const videoId2 = r?.playlistItemData?.videoId || "";
          if (!videoId2) continue;
          let artist2 = "", artistId = "", album2 = "", albumId = "", duration = "";
          for (const run4 of subRuns) {
            const bid = run4?.navigationEndpoint?.browseEndpoint?.browseId || "";
            if (bid.startsWith("UC")) {
              artist2 = run4.text;
              artistId = bid;
            } else if (bid.startsWith("MPRE")) {
              album2 = run4.text;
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
          songs.push({ title, videoId: videoId2, thumbnail: toHDThumb(thumbs.at(-1)?.url, videoId2), url: `https://music.youtube.com/watch?v=${videoId2}`, artist: artist2 || subRuns[1]?.text || "", artistId, album: album2, albumId, duration });
        }
      }
    }
  }
  return { query: query2, totalSongs: songs.length, songs, albums, playlists, artists };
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
      const videoId2 = lock.contentId || "";
      if (!videoId2 || songs.find((s) => s.videoId === videoId2)) continue;
      const meta3 = lock.metadata?.lockupMetadataViewModel;
      const rows = meta3?.metadata?.contentMetadataViewModel?.metadataRows || [];
      const sources = lock.contentImage?.thumbnailViewModel?.image?.sources || [];
      songs.push({ videoId: videoId2, title: meta3?.title?.content || "Unknown", artist: rows[0]?.metadataParts?.[0]?.text?.content || "Unknown", artistId: "", duration: "", thumbnails: txThumbs(sources.map((s) => ({ url: s.url })), videoId2) });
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
      const videoId2 = i?.playlistItemData?.videoId || "";
      if (!videoId2) continue;
      const artRuns = i.flexColumns?.[1]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs || [];
      songs.push({
        videoId: videoId2,
        title: getRunsText(i.flexColumns?.[0]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs),
        artist: getRunsText(artRuns) || albumArtist || "Unknown Artist",
        artistId: artRuns[0]?.navigationEndpoint?.browseEndpoint?.browseId || rh?.straplineTextOne?.runs?.[0]?.navigationEndpoint?.browseEndpoint?.browseId || "",
        duration: getRunsText(i.fixedColumns?.[0]?.musicResponsiveListItemFixedColumnRenderer?.text?.runs),
        thumbnails: (i.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails || []).length ? txThumbs(i.thumbnail.musicThumbnailRenderer.thumbnail.thumbnails, videoId2) : thumbnails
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
          const videoId2 = i.playlistItemData?.videoId || "";
          topSongs.push({ videoId: videoId2, title: getRunsText(i.flexColumns?.[0]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs), artist: getRunsText(i.flexColumns?.[1]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs), thumbnails: txThumbs(i.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails || [], videoId2) });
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
async function doLyrics(title, artist2, translate) {
  const q3 = cleanTitle(`${title} ${artist2}`.trim());
  const list4 = await getJson(`https://lrclib.net/api/search?q=${encodeURIComponent(q3)}`, 1e4);
  if (!Array.isArray(list4) || !list4.length) return null;
  const pick12 = list4.find((x) => x.syncedLyrics) || list4.find((x) => x.plainLyrics) || list4[0];
  let lines = pick12.syncedLyrics ? parseSynced(pick12.syncedLyrics) : parsePlain(pick12.plainLyrics || "");
  if (translate) lines = await translateLines(lines, translate);
  return {
    query: q3,
    title: pick12.trackName,
    artist: pick12.artistName,
    album: pick12.albumName,
    duration: pick12.duration,
    synced: !!pick12.syncedLyrics,
    instrumental: !!pick12.instrumental,
    translatedTo: translate || null,
    totalLines: lines.length,
    lines,
    plainLyrics: pick12.plainLyrics || ""
  };
}
async function ytmusicSearch(req, res) {
  const q3 = String(req.query.q || req.query.query || req.body?.q || "").trim();
  const type = String(req.query.type || req.body?.type || "all").toLowerCase();
  if (!q3) return fail13(res, 400, "Parameter 'q' diperlukan.");
  if (!["all", "songs", "playlists", "artists"].includes(type)) return fail13(res, 400, "Parameter 'type' harus all, songs, playlists, atau artists");
  try {
    return res.json({ status: true, result: await doSearch(q3, type) });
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
  const artist2 = String(req.query.artist || req.body?.artist || "").trim();
  const translate = String(req.query.translate || req.body?.translate || "").trim().toLowerCase();
  if (!title) return fail13(res, 400, "Parameter 'title' diperlukan.");
  if (translate && !/^[a-z]{2}(-[a-z]{2})?$/i.test(translate)) return fail13(res, 400, "Parameter 'translate' harus kode bahasa, contoh: id, en, ja");
  try {
    const r = await doLyrics(title, artist2, translate);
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
async function viaInnertube(videoId2) {
  const yt = await getClient();
  const data = await yt.getComments(videoId2);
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
async function viaDirect(videoId2) {
  const first = await ytNext({ videoId: videoId2 });
  const token = findToken(first);
  if (!token) throw new Error("Komentar dinonaktifkan atau video tidak ditemukan");
  const page2 = await ytNext({ continuation: token });
  const muts = page2?.frameworkUpdates?.entityBatchUpdate?.mutations || [];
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
  return { comments, has_continuation: /"continuationCommand"/.test(JSON.stringify(page2.onResponseReceivedEndpoints || [])) };
}
async function ytcomment(req, res) {
  const input = String(req.query.url || req.query.id || req.body?.url || req.body?.id || "").trim();
  if (!input) return fail14(res, 400, "Parameter 'url' diperlukan (link atau video ID YouTube).");
  const videoId2 = extractVideoId(input);
  if (!videoId2) return fail14(res, 400, "Video ID tidak valid atau format URL salah.");
  const errors = [];
  for (const [name, fn] of [["innertube", viaInnertube], ["direct", viaDirect]]) {
    try {
      const r = await fn(videoId2);
      return res.json({
        status: true,
        message: `Berhasil mengambil ${r.comments.length} komentar`,
        result: {
          video_id: videoId2,
          url: `https://www.youtube.com/watch?v=${videoId2}`,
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
var sleep3 = (ms) => new Promise((ok10) => setTimeout(ok10, ms));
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
async function viaSaveweb(url, opts2) {
  const r = await fetch(`${COPIER}/api/copySite`, {
    method: "POST",
    headers: SW_HEADERS,
    body: JSON.stringify({ url, renameAssets: opts2.rename, saveStructure: opts2.structure, alternativeAlgorithm: false, mobileVersion: opts2.mobile }),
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
  const opts2 = {
    mobile: flag(req.query.mobile ?? req.body?.mobile),
    structure: flag(req.query.structure ?? req.body?.structure),
    rename: flag(req.query.rename ?? req.body?.rename)
  };
  const errors = [];
  let out = null;
  for (const fn of [() => viaIkyy(url), () => viaSaveweb(url, opts2)]) {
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
  const download5 = out.id ? `${base}/tools/getzip/download?id=${encodeURIComponent(out.id)}&name=${encodeURIComponent(zipName(url))}${key ? `&apikey=${encodeURIComponent(key)}` : ""}` : out.zip_url;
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
      download_url: download5,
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
  const headers3 = {
    "Content-Type": "application/zip",
    "Content-Disposition": `attachment; filename="${name.endsWith(".zip") ? name : name + ".zip"}"`,
    "X-Creator": CREATOR
  };
  const len = r.headers.get("content-length");
  if (len) headers3["Content-Length"] = len;
  if (res.stream) return res.stream(r.body, 200, headers3);
  const buf = Buffer.from(await r.arrayBuffer());
  res.set(headers3);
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
    const list4 = h.getSetCookie ? h.getSetCookie() : [];
    for (const s of list4) {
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
    const media3 = await fetch(src, {
      headers: { ...fromAmf ? { ...BROWSER, Accept: "*/*" } : { "User-Agent": UA13, Referer: "https://www.tiktok.com/" }, ...range ? { Range: range } : {} },
      signal: AbortSignal.timeout(5e4)
    });
    const ct = String(media3.headers.get("content-type") || "");
    if (!media3.ok || ct.includes("json") || ct.includes("html")) {
      return res.status(502).json({ status: false, message: `Video HTTP ${media3.status} (link mungkin sudah kedaluwarsa, cari ulang presetnya)` });
    }
    const id = (/\/video\/(\d+)/.exec(src) || [])[1] || String(Date.now());
    const h = {
      "Content-Type": ct || "video/mp4",
      "Content-Disposition": `attachment; filename="amfinder-${id}.mp4"`,
      "Accept-Ranges": "bytes"
    };
    for (const k of ["content-length", "content-range"]) {
      const v = media3.headers.get(k);
      if (v) h[k] = v;
    }
    return await res.stream(media3.body, media3.status, h);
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
    const clean5 = v.replace(/\\\//g, "/");
    return KEEP_KEYS.has(key) ? clean5 : proxyUrl2(req, clean5, referer);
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
function scraprRoute(opts2) {
  const order = Object.keys(opts2.providers);
  const param = opts2.param || "url";
  return async function handler4(req, res) {
    const url = String(req.query[param] || req.body?.[param] || "").trim();
    if (!url) return fail16(res, 400, `Parameter '${param}' diperlukan.`);
    if (!/^https?:\/\//i.test(url)) return fail16(res, 400, "URL harus diawali http:// atau https://");
    if (opts2.hosts && !opts2.hosts.test(url)) return fail16(res, 400, `URL bukan link ${opts2.name} yang didukung.`);
    const want = String(req.query.method || req.body?.method || "").trim().toLowerCase();
    if (want && !order.includes(want)) return fail16(res, 400, `method tidak dikenal. Pilihan: ${order.join(", ")}`);
    const list4 = want ? [want] : order;
    let referer = "";
    try {
      referer = new URL(url).origin + "/";
    } catch {
    }
    const started = Date.now();
    const errors = [];
    for (const name of list4) {
      const left = TOTAL_MS - (Date.now() - started);
      if (left < 3e3) {
        errors.push(`${name}: dilewati (waktu habis)`);
        break;
      }
      const fn = fnOf(opts2.providers[name]);
      if (!fn) {
        errors.push(`${name}: tidak tersedia`);
        continue;
      }
      try {
        const r = await withTimeout(Promise.resolve(fn(url)), Math.min(PER_PROVIDER_MS, left), name);
        if (r && r.status && r.result) {
          return ok(res, `Berhasil (${opts2.name} via ${name})`, {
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
    return fail16(res, 502, `Gagal mengambil data ${opts2.name}. ${errors.join(" | ")}`);
  };
}
var safeName = (s) => s.replace(/[^\w.\- ()\[\]]+/g, "_").slice(0, 120) || "file";
async function mediaProxy(req, res) {
  const tok = readToken(String(req.query.t || req.body?.t || ""));
  if (!tok) return fail16(res, 400, "Parameter 't' tidak valid. Ambil link dari hasil endpoint Download / Resolver / Komik / Anime.");
  if (!/^https?:\/\//i.test(tok.u)) return fail16(res, 400, "URL tujuan tidak valid");
  if (!res.stream) return fail16(res, 500, "Streaming tidak didukung server");
  const range = String(req.headers?.range || "");
  let host = "";
  try {
    host = new URL(tok.u).hostname;
  } catch {
  }
  const ua = /(^|\.)nekos\.best$/i.test(host) ? "AyakaSync/1.0 (+https://ayakasync-am.my.id)" : UA14;
  const headers3 = { "User-Agent": ua, Accept: "*/*" };
  if (tok.r) {
    headers3.Referer = tok.r;
  }
  if (range) headers3.Range = range;
  let up;
  try {
    up = await fetch(tok.u, { headers: headers3, redirect: "follow", signal: AbortSignal.timeout(55e3) });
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
    const text2 = await up.text();
    const baseU = up.url || tok.u;
    const fix = (u) => {
      try {
        return proxyUrl2(req, new URL(u, baseU).toString(), tok.r);
      } catch {
        return u;
      }
    };
    const out = text2.split(/\r?\n/).map((line) => {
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

// router/anime/scrape.ts
import axios8 from "axios";
import * as cheerio4 from "cheerio";

// router/_ayaka.ts
import fs from "fs";
import path from "path";
import axios7 from "axios";
var CREATOR3 = "AyakaSync";
var CHANNEL3 = "https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o";
var UA15 = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36";
var ok2 = (res, result, message = "Sukses") => res.status(200).json({ status: true, creator: CREATOR3, channel: CHANNEL3, message, result });
var fail17 = (res, code, message) => res.status(code).json({ status: false, creator: CREATOR3, channel: CHANNEL3, message });
var q = (req, ...names) => {
  for (const n of names) {
    const v = req.query?.[n] ?? req.body?.[n];
    if (v !== void 0 && v !== null && String(v).trim() !== "") return String(v).trim();
  }
  return "";
};
var pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
var rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
var proxy = (req, u, referer, name) => u && /^https?:\/\//i.test(u) ? proxyUrl2(req, u, referer, name) : u;
function sendImage(res, buf, type = "image/png") {
  res.set({ "Content-Type": type, "X-Creator": CREATOR3, "X-Channel": CHANNEL3, ...fontInfo && type === "image/png" ? { "X-Render": fontInfo } : {} });
  return res.send(buf);
}
var wrap = (fn) => async (req, res) => {
  try {
    return await fn(req, res);
  } catch (e) {
    const up = e?.response?.status;
    return fail17(res, e?.code === 400 ? 400 : up ? 502 : 500, e?.message || "Gagal memproses permintaan");
  }
};
function bad(message) {
  const e = new Error(message);
  e.code = 400;
  return e;
}
var cache = /* @__PURE__ */ new Map();
async function getJson2(url, ttl = 6 * 36e5, headers3 = {}) {
  const c = cache.get(url);
  if (c && Date.now() - c.t < ttl) return c.v;
  const { data } = await axios7.get(url, { timeout: 15e3, headers: { "User-Agent": UA15, ...headers3 } });
  cache.set(url, { t: Date.now(), v: data });
  return data;
}
async function getBuffer(url, headers3 = {}, max = 15 * 1024 * 1024) {
  if (!/^https?:\/\//i.test(url)) throw bad("URL gambar harus diawali http:// atau https://");
  const r = await axios7.get(url, { responseType: "arraybuffer", timeout: 2e4, maxContentLength: max, headers: { "User-Agent": UA15, ...headers3 } });
  const buf = Buffer.from(r.data);
  if (buf.length < 100) throw new Error("File dari URL kosong / tidak valid");
  return buf;
}
var fontFiles = null;
var fontInfo = "";
async function fonts() {
  if (fontFiles) return fontFiles;
  const out = [];
  const dirs = [path.join(process.cwd(), "assets", "fonts"), "/var/task/assets/fonts", path.join(__dirname_safe(), "..", "..", "assets", "fonts")];
  fontInfo = "";
  for (const f of ["NotoSans-Regular.ttf", "NotoSans-Bold.ttf"]) {
    let file = "";
    for (const d of dirs) {
      const p = path.join(d, f);
      if (fs.existsSync(p)) {
        file = p;
        break;
      }
    }
    if (!file) try {
      const b = await getBuffer(`https://raw.githubusercontent.com/notofonts/notofonts.github.io/main/fonts/NotoSans/hinted/ttf/${f}`);
      file = path.join("/tmp", f);
      fs.writeFileSync(file, b);
    } catch (e) {
    }
    if (file) out.push(file);
    fontInfo += `${f}:${file ? "ok" : "gagal"};`;
  }
  if (out.length) fontFiles = out;
  return out;
}
function __dirname_safe() {
  try {
    return path.dirname(new URL(import.meta.url).pathname);
  } catch (e) {
    return process.cwd();
  }
}
async function svgToPng(svg) {
  const { Resvg } = await import("@resvg/resvg-js");
  const r = new Resvg(svg, {
    font: { fontFiles: await fonts(), loadSystemFonts: false, defaultFontFamily: "Noto Sans", sansSerifFamily: "Noto Sans" }
  });
  return Buffer.from(r.render().asPng());
}
var esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
function wrapLines(text2, maxChars, maxLines = 12) {
  const words = String(text2).split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = "";
  for (let w3 of words) {
    while (w3.length > maxChars) {
      if (cur) {
        lines.push(cur);
        cur = "";
      }
      lines.push(w3.slice(0, maxChars));
      w3 = w3.slice(maxChars);
    }
    const t = cur ? cur + " " + w3 : w3;
    if (t.length > maxChars && cur) {
      lines.push(cur);
      cur = w3;
    } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines.slice(0, maxLines);
}
async function toDataUri(buf, size) {
  const sharp5 = (await import("sharp")).default;
  let img2 = sharp5(buf).rotate();
  if (size) img2 = img2.resize(size, size, { fit: "cover" });
  return "data:image/jpeg;base64," + (await img2.jpeg({ quality: 88 }).toBuffer()).toString("base64");
}
var timeWIB = () => new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", hour12: false }).format(/* @__PURE__ */ new Date()).replace(".", ":");

// router/anime/scrape.ts
var H = { "User-Agent": "AyakaSync/1.0 (+https://ayakasync-am.my.id)" };
var get = (url) => axios8.get(url, { timeout: 12e3, headers: H }).then((r) => r.data);
var waifuPics = (t) => ({ name: "waifu.pics", run: async () => ({ url: (await get(`https://api.waifu.pics/sfw/${t}`)).url }) });
var nekosBest = (t) => ({
  name: "nekos.best",
  run: async () => {
    const r = (await get(`https://nekos.best/api/v2/${t}`))?.results?.[0] || {};
    return { url: r.url, artist: r.artist_name, source: r.source_url };
  }
});
var waifuIm = (tags) => ({
  name: "waifu.im",
  run: async () => {
    const tag = pick(tags);
    const d = await get(`https://api.waifu.im/search/?included_tags=${tag}&is_nsfw=false`);
    const img2 = d?.images?.[0] || d?.items?.[0] || {};
    return { url: img2.url, artist: img2.artist?.name, source: img2.source, tag };
  }
});
var SOURCES = {
  waifu: { title: "Random Waifu", list: [waifuPics("waifu"), nekosBest("waifu")] },
  neko: { title: "Random Neko", list: [waifuPics("neko"), nekosBest("neko")] },
  husbu: { title: "Random Husbu", list: [nekosBest("husbando"), waifuIm(["waifu"])] },
  megumin: { title: "Megumin", list: [waifuPics("megumin"), nekosBest("waifu")] },
  shinobu: { title: "Shinobu", list: [waifuPics("shinobu"), nekosBest("waifu")] },
  waifu2: { title: "Random Waifu v2", list: [waifuIm(["waifu", "maid", "uniform"]), nekosBest("waifu"), waifuPics("waifu")] }
};
function randomImage(kind) {
  return wrap(async (req, res) => {
    const s = SOURCES[kind];
    const errors = [];
    for (const src of s.list) {
      try {
        const r = await src.run();
        if (!r?.url) throw new Error("kosong");
        return ok2(res, {
          type: kind,
          title: s.title,
          provider: src.name,
          url: proxy(req, r.url),
          direct: r.url,
          ...r.tag ? { tag: r.tag } : {},
          ...r.artist ? { artist: r.artist } : {},
          ...r.source ? { source: r.source } : {}
        });
      } catch (e) {
        errors.push(`${src.name}: ${e?.response?.status || e?.message}`);
      }
    }
    return fail17(res, 502, `Gagal mengambil gambar ${kind} (${errors.join(", ")})`);
  });
}
var animeWaifu = randomImage("waifu");
var animeNeko = randomImage("neko");
var animeHusbu = randomImage("husbu");
var animeMegumin = randomImage("megumin");
var animeShinobu = randomImage("shinobu");
var animeWaifu2 = randomImage("waifu2");
var QUOTES = [
  { quote: "People's lives don't end when they die. It ends when they lose faith.", character: "Itachi Uchiha", anime: "Naruto" },
  { quote: "If you don't take risks, you can't create a future.", character: "Monkey D. Luffy", anime: "One Piece" },
  { quote: "The world isn't perfect. But it's there for us, doing the best it can.", character: "Roy Mustang", anime: "Fullmetal Alchemist" },
  { quote: "Believe in yourself. Not in the you who believes in me.", character: "Kamina", anime: "Tengen Toppa Gurren Lagann" },
  { quote: "No matter how hard or impossible it is, never lose sight of your goal.", character: "Monkey D. Luffy", anime: "One Piece" },
  { quote: "A lesson without pain is meaningless.", character: "Edward Elric", anime: "Fullmetal Alchemist" },
  { quote: "If you don't like your destiny, don't accept it. Have the courage to change it.", character: "Naruto Uzumaki", anime: "Naruto" },
  { quote: "The only ones who should kill are those prepared to be killed.", character: "Lelouch Lamperouge", anime: "Code Geass" },
  { quote: "Fear is not evil. It tells you what your weakness is.", character: "Gildarts Clive", anime: "Fairy Tail" },
  { quote: "Being weak is nothing to be ashamed of. Staying weak is.", character: "Fuegoleon Vermillion", anime: "Black Clover" },
  { quote: "Sometimes the things that mean the most are the hardest to say.", character: "Natsu Dragneel", anime: "Fairy Tail" },
  { quote: "Hard work is worthless for those that don't believe in themselves.", character: "Naruto Uzumaki", anime: "Naruto" }
];
var animeQuote = wrap(async (_req, res) => ok2(res, pick(QUOTES)));
var OTAKU = "https://otakudesu.show";
var ohtml = async (url) => (await axios8.get(url, { timeout: 2e4, headers: { "User-Agent": UA15, Referer: OTAKU + "/" } })).data;
var slugOf = (u) => (String(u).match(/\/(anime|episode|lengkap|batch)\/([^/]+)\/?$/) || [])[2] || "";
var animeOtakudesuSearch = wrap(async (req, res) => {
  const query2 = q(req, "query", "q", "text");
  if (!query2) throw bad("Parameter 'query' wajib diisi. Contoh: naruto");
  const $ = cheerio4.load(await ohtml(`${OTAKU}/?s=${encodeURIComponent(query2)}&post_type=anime`));
  const items = [];
  $("ul.chivsrc > li").each((_i, el) => {
    const a = $(el).find("h2 a");
    const set = {};
    $(el).find(".set").each((_j, s) => {
      const k = $(s).find("b").text().trim().toLowerCase();
      set[k] = $(s).text().replace(/^[^:]*:\s*/, "").trim();
    });
    const url = a.attr("href") || "";
    const poster = $(el).find("img").attr("src") || "";
    items.push({
      title: a.text().trim(),
      slug: slugOf(url),
      url,
      poster: proxy(req, poster, OTAKU + "/"),
      genres: (set.genres || "").split(",").map((x) => x.trim()).filter(Boolean),
      status: set.status || "",
      rating: set.rating || ""
    });
  });
  if (!items.length) return fail17(res, 404, `Anime "${query2}" tidak ditemukan di Otakudesu`);
  return ok2(res, { query: query2, total: items.length, items });
});

// router/fun/scrape.ts
var need = (v, name, ex) => {
  if (!v) throw bad(`Parameter '${name}' wajib diisi. Contoh: ${ex}`);
  return v;
};
var answer = (list4, ex) => wrap(async (req, res) => {
  const text2 = need(q(req, "text", "q"), "text", ex);
  return ok2(res, { question: text2, answer: pick(list4) });
});
var randomText = (list4, key = "text") => wrap(async (_req, res) => ok2(res, { [key]: pick(list4) }));
var funAlay = wrap(async (req, res) => {
  const text2 = need(q(req, "text"), "text", "aku anak alay");
  return ok2(res, { original: text2, result: text2.split("").map((c, i) => i % 2 ? c.toUpperCase() : c.toLowerCase()).join("") });
});
var funHilih = wrap(async (req, res) => {
  const text2 = need(q(req, "text"), "text", "apa kabar semua");
  return ok2(res, { original: text2, result: text2.replace(/[aiueo]/g, "i").replace(/[AIUEO]/g, "I") });
});
var funReverse = wrap(async (req, res) => {
  const text2 = need(q(req, "text"), "text", "ayaka sync");
  return ok2(res, { original: text2, result: Array.from(text2).reverse().join("") });
});
var funApakah = answer(["Ya", "Tidak", "Mungkin", "Sangat mungkin", "Jangan harap", "Pasti", "Ragu-ragu", "Coba tanya lagi", "Sudah jelas", "Rahasia"], "aku ganteng?");
var funBisakah = answer(["Bisa", "Tidak bisa", "Bisa banget", "Sulit", "Mungkin saja", "Pasti bisa", "Jangan dipaksakan", "Dengan usaha iya"], "aku terbang?");
var funKapankah = answer(["Besok", "Minggu depan", "Tahun depan", "Tidak akan pernah", "Sebentar lagi", "Dalam 3 hari", "Kapan-kapan", "Saat kamu siap", "Malam ini", "Lusa"], "aku kaya?");
var funBucin = randomText([
  "Kamu itu seperti WiFi, tanpa kamu aku lemot.",
  "Kalau cinta itu buta, kenapa aku masih bisa lihat senyummu?",
  "Aku bukan matematikus, tapi aku bisa hitung hari tanpa kamu.",
  "Kamu itu vitamin, karena aku butuh kamu setiap hari.",
  "Jarak jauh bukan masalah, yang penting jarak hati dekat."
]);
var funDare = randomText([
  "Kirim voice note bilang 'Aku sayang kamu' ke kontak random.",
  "Ganti foto profil jadi meme selama 1 jam.",
  "Chat crush kamu 'Hai' sekarang.",
  "Post status 'Siapa yang mau jadi pacar aku?'",
  "Nyanyi lagu favorit kamu di voice note.",
  "Tirukan suara hewan favorit kamu.",
  "Ceritakan lelucon terburuk kamu."
]);
var funTruth = randomText([
  "Apa rahasia terbesar yang belum pernah kamu ceritakan?",
  "Siapa crush kamu saat ini?",
  "Pernah bohong ke orang tua? Tentang apa?",
  "Hal paling memalukan yang pernah kamu lakukan?",
  "Siapa orang yang paling kamu kagumi?",
  "Apa ketakutan terbesar kamu?",
  "Pernah selingkuh? Ceritakan.",
  "Apa kebiasaan buruk kamu?"
]);
var funFakta = randomText([
  "Gurita punya 3 jantung.",
  "Madu tidak pernah basi.",
  "Paus biru adalah hewan terbesar di bumi.",
  "Jantung manusia berdetak sekitar 100.000 kali sehari.",
  "Ada lebih banyak pohon di bumi daripada bintang di Bima Sakti yang terlihat.",
  "Kucing tidak bisa merasakan rasa manis.",
  "Tulang manusia lebih kuat dari baja dengan berat yang sama.",
  "Air panas membeku lebih cepat daripada air dingin (Efek Mpemba)."
]);
var funJoke = randomText([
  "Kenapa ayam menyeberang jalan? Karena mau ke seberang!",
  "Apa bedanya kamu sama wifi? Wifi masih ada yang nyari.",
  "Kenapa komputer dingin? Karena windows-nya terbuka.",
  "Apa yang lebih bodoh dari bodoh? Bodoh banget.",
  "Dokter: Anda butuh kacamata. Pasien: Saya sudah pakai kacamata. Dokter: Ya, jadi butuh yang bagus.",
  "Kenapa hantu tidak pernah bohong? Karena dia selalu jujur (transparent).",
  "Apa makanan favorit ninja? Kung-fu-tiao.",
  "Kenapa buku matematika sedih? Karena penuh masalah.",
  "Apa yang dikatakan 0 ke 8? Nice belt!",
  "Kenapa ikan tidak bisa main basket? Karena takut di-net."
]);
var funPantun = randomText([
  "Jalan-jalan ke pasar pagi\nJangan lupa beli pepaya\nKalau kamu merasa sepi\nChat aja, aku ada.",
  "Beli bakso di pinggir jalan\nJangan lupa minta kuahnya\nKalau cinta sudah di depan\nJangan sampai lewat saja.",
  "Pergi ke pantai bawa pelampung\nOmbak datang jangan takut\nKalau hatimu sedang bingung\nCerita ke aku, aku dengar."
]);
var funQuote = randomText([
  "Kesuksesan adalah hasil dari persiapan, kerja keras, dan belajar dari kegagalan. - Colin Powell",
  "Jangan takut gagal, takutlah tidak mencoba.",
  "Hidup ini singkat, jangan buang waktu untuk orang yang tidak menghargaimu.",
  "Setiap hari adalah kesempatan baru untuk menjadi lebih baik.",
  "Keberanian bukanlah tidak adanya rasa takut, tapi menghadapinya.",
  "Belajarlah dari masa lalu, hiduplah untuk masa kini, dan rencanakan masa depan.",
  "Orang sukses adalah mereka yang bangkit setelah jatuh.",
  "Kesabaran adalah kunci menuju kesuksesan.",
  "Jadilah perubahan yang ingin kamu lihat di dunia. - Gandhi",
  "Mimpi besar dan berani gagal. - Norman Vaughan"
], "quote");
var funEmot = wrap(async (req, res) => {
  const list4 = ["\u{1F600}", "\u{1F602}", "\u{1F923}", "\u{1F60D}", "\u{1F970}", "\u{1F60E}", "\u{1F929}", "\u{1F973}", "\u{1F62D}", "\u{1F624}", "\u{1F92F}", "\u{1F47B}", "\u{1F916}", "\u{1F47D}", "\u{1F383}", "\u{1F480}", "\u{1F525}", "\u2B50", "\u{1F4AF}", "\u{1F389}"];
  const n = Math.min(50, Math.max(1, Number(q(req, "count")) || 10));
  const emojis = Array.from({ length: n }, () => pick(list4));
  return ok2(res, { count: n, emojis, text: emojis.join(" ") });
});
var slot = (name) => wrap(async (_req, res) => {
  const e = ["\u{1F352}", "\u{1F34B}", "\u{1F34A}", "\u{1F349}", "\u2B50", "7\uFE0F\u20E3", "\u{1F48E}", "\u{1F514}"];
  const reels = [pick(e), pick(e), pick(e)];
  const win = reels[0] === reels[1] && reels[1] === reels[2];
  return ok2(res, { game: name, reels, win, message: win ? "MENANG!" : "Coba lagi ya!" });
});
var funDadu = slot("dadu");
var funKoin = slot("koin");
var check = (label) => wrap(async (req, res) => {
  const target = need(q(req, "name", "text", "target"), "name", "Ayaka");
  return ok2(res, { check: label, target, score: rand(0, 100), unit: "%" });
});
var funCantikcek = check("cantik");
var funGantengcek = check("ganteng");
var typeCheck = (label, list4) => wrap(async (req, res) => {
  const name = q(req, "name", "text");
  return ok2(res, { check: label, ...name ? { name } : {}, type: pick(list4), score: rand(60, 100), max: 100 });
});
var funCewek = typeCheck("cewek", ["Cantik natural", "Manis", "Imut", "Anggun", "Tegas", "Soft girl", "Tomboy", "Elegan", "Cute", "Glowing"]);
var funCowok = typeCheck("cowok", ["Ganteng", "Maskulin", "Softboy", "Sigma", "Badboy", "Gentleman", "Cool", "Charming", "Athletic", "Nerd"]);
var pair = (req) => {
  let a = q(req, "name1", "nama1", "a"), b = q(req, "name2", "nama2", "b");
  const text2 = q(req, "text");
  if ((!a || !b) && text2) {
    const p = text2.split(/&|\bdan\b|\bsama\b|\|/i).map((s) => s.trim()).filter(Boolean);
    a = a || p[0];
    b = b || p[1];
  }
  if (!a || !b) throw bad("Parameter 'name1' dan 'name2' wajib diisi (atau text=nama1 & nama2)");
  return [a, b];
};
var funJadian = wrap(async (req, res) => {
  const [a, b] = pair(req);
  const pct = rand(0, 100);
  const status = pct > 80 ? "Cocok banget! \u{1F48D}" : pct > 50 ? "Ada chemistry \u{1F495}" : pct > 30 ? "Masih bisa dicoba" : "Kurang cocok \u{1F605}";
  return ok2(res, { name1: a, name2: b, percentage: pct, status });
});
var funJodoh = wrap(async (req, res) => {
  const [a, b] = pair(req);
  if (a.toLowerCase() === b.toLowerCase()) throw bad("Tidak bisa mengecek jodoh dengan diri sendiri");
  const pct = rand(1, 100);
  const status = pct > 80 ? "JODOH SEPADAN! Cepat nikahin!" : pct > 60 ? "COCOK BANGET! Lanjutkan ke pelaminan." : pct > 40 ? "LUMAYAN. Bisa dipertimbangkan." : pct > 20 ? "HMMM. Mending temenan aja deh." : "TIDAK COCOK. Jangan dipaksa, sakit hati nanti.";
  return ok2(res, { name1: a, name2: b, percentage: pct, status });
});
var funKhodam = wrap(async (req, res) => {
  const name = need(q(req, "name", "nama", "text"), "name", "Ayaka");
  const list4 = ["Macan Putih", "Naga Emas", "Kuntilanak", "Pocong", "Genderuwo", "Siluman Ular", "Harimau Hitam", "Babi Ngepet", "Tuyul", "Jenglot", "Kaleng Kerupuk", "Kipas Angin Cosmos", "Sendal Jepit", "Bantal Guling", "Sapu Lidi", "Kosong (Aura Lemah)"];
  return ok2(res, { name, khodam: pick(list4), aura: rand(1, 100), note: "Awas, khodamnya bisa keluar kapan saja!" });
});
var funRate = wrap(async (req, res) => {
  const text2 = need(q(req, "text"), "text", "kecantikan aku");
  const pct = rand(0, 100);
  return ok2(res, { text: text2, rate: pct, bar: "\u2588".repeat(Math.floor(pct / 10)) + "\u2591".repeat(10 - Math.floor(pct / 10)) });
});
var funSuit = wrap(async (req, res) => {
  const valid = ["batu", "gunting", "kertas"];
  const user2 = q(req, "choice", "pilihan", "text").toLowerCase();
  if (!valid.includes(user2)) throw bad("Parameter 'choice' wajib: batu, gunting, atau kertas");
  const bot = pick(valid);
  const win = user2 === "batu" && bot === "gunting" || user2 === "gunting" && bot === "kertas" || user2 === "kertas" && bot === "batu";
  return ok2(res, { user: user2, bot, result: user2 === bot ? "seri" : win ? "menang" : "kalah" });
});
var ZODIAK = {
  aries: "21 Mar - 19 Apr",
  taurus: "20 Apr - 20 Mei",
  gemini: "21 Mei - 20 Jun",
  cancer: "21 Jun - 22 Jul",
  leo: "23 Jul - 22 Agu",
  virgo: "23 Agu - 22 Sep",
  libra: "23 Sep - 22 Okt",
  scorpio: "23 Okt - 21 Nov",
  sagitarius: "22 Nov - 21 Des",
  capricorn: "22 Des - 19 Jan",
  aquarius: "20 Jan - 18 Feb",
  pisces: "19 Feb - 20 Mar"
};
var funZodiak = wrap(async (req, res) => {
  const z = q(req, "zodiak", "zodiac", "text").toLowerCase().replace("sagittarius", "sagitarius");
  if (!z) return ok2(res, { list: Object.entries(ZODIAK).map(([name, date]) => ({ name, date })) });
  if (!ZODIAK[z]) throw bad(`Zodiak tidak dikenal. Pilihan: ${Object.keys(ZODIAK).join(", ")}`);
  return ok2(res, { zodiak: z, date: ZODIAK[z] });
});

// router/game/scrape.ts
var DB = "https://raw.githubusercontent.com/BochilTeam/database/master/games";
async function soal(req, name) {
  const list4 = await getJson2(`${DB}/${name}.json`);
  if (!Array.isArray(list4) || !list4.length) throw new Error(`Dataset ${name} kosong`);
  const idx = q(req, "index", "id");
  const i = idx !== "" && !isNaN(Number(idx)) ? Math.max(0, Math.min(list4.length - 1, Number(idx))) : Math.floor(Math.random() * list4.length);
  return { index: i, total: list4.length, item: list4[i] };
}
var clue = (ans) => String(ans).replace(/[A-Za-z0-9]/g, (c, i) => i === 0 ? c : "_");
var simple = (name, map) => wrap(async (req, res) => {
  const { index, total, item } = await soal(req, name);
  return ok2(res, { game: name, index, total, ...map(item, req), timeout_sec: 60 });
});
var gameAsahotak = simple("asahotak", (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue(it.jawaban) }));
var gameCaklontong = simple("caklontong", (it) => ({ soal: it.soal, jawaban: it.jawaban, deskripsi: it.deskripsi || "", clue: clue(it.jawaban) }));
var gameSiapakahaku = simple("siapakahaku", (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue(it.jawaban) }));
var gameSusunkata = simple("susunkata", (it) => ({ soal: it.soal, tipe: it.tipe || "", jawaban: it.jawaban, clue: clue(it.jawaban) }));
var gameTebakkata = simple("tebakkata", (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue(it.jawaban) }));
var gameTebaktebakan = simple("tebaktebakan", (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue(it.jawaban) }));
var gameTebakkimia = simple("tebakkimia", (it) => ({ soal: `Apa lambang unsur kimia dari ${it.unsur}?`, unsur: it.unsur, lambang: it.lambang, jawaban: it.lambang }));
var gameTebakgambar = simple("tebakgambar", (it, req) => ({
  soal: "Tebak maksud dari gambar berikut",
  img: proxy(req, it.img, "https://www.cademedia.com/"),
  img_direct: it.img,
  jawaban: it.jawaban,
  deskripsi: it.deskripsi || "",
  clue: clue(it.jawaban)
}));
var flagEmoji = (cc) => /^[A-Za-z]{2}$/.test(cc) ? String.fromCodePoint(...cc.toUpperCase().split("").map((c) => 127462 + c.charCodeAt(0) - 65)) : "";
var gameTebakbendera = simple("tebakbendera", (it, req) => {
  const img2 = String(it.img || "").replace(/\/\d+px-/, "/320px-");
  return { soal: "Bendera negara apakah ini?", flag: flagEmoji(it.flag), code: it.flag, img: proxy(req, img2), img_direct: img2, jawaban: it.name, clue: clue(it.name) };
});
var gameFamily100 = simple("family100", (it) => ({ soal: it.soal, jawaban: it.jawaban, total_jawaban: (it.jawaban || []).length, points: [100, 80, 60, 40, 20, 10].slice(0, (it.jawaban || []).length) }));
var MODES = {
  noob: { range: [1, 10], ops: ["+", "-"], time: 15, reward: 100 },
  easy: { range: [1, 50], ops: ["+", "-"], time: 20, reward: 250 },
  medium: { range: [10, 100], ops: ["+", "-", "*"], time: 30, reward: 500 },
  hard: { range: [50, 500], ops: ["+", "-", "*", "/"], time: 45, reward: 1e3 },
  extreme: { range: [100, 9999], ops: ["*", "/"], time: 60, reward: 2500 }
};
var gameMath = wrap(async (req, res) => {
  const mode = (q(req, "mode", "level") || "medium").toLowerCase();
  const m = MODES[mode];
  if (!m) throw bad(`Mode tidak valid. Pilihan: ${Object.keys(MODES).join(", ")}`);
  const op2 = pick(m.ops);
  let a = rand(...m.range), b = rand(...m.range);
  if (op2 === "/") {
    b = rand(2, Math.max(2, Math.min(50, m.range[1] / 10)));
    a = b * rand(2, Math.max(3, Math.floor(m.range[1] / b)));
  }
  if (op2 === "-" && b > a) [a, b] = [b, a];
  const jawaban = op2 === "+" ? a + b : op2 === "-" ? a - b : op2 === "*" ? a * b : a / b;
  const sym = op2 === "*" ? "\xD7" : op2 === "/" ? "\xF7" : op2;
  return ok2(res, { game: "math", mode, soal: `${a} ${sym} ${b} = ?`, a, b, operator: sym, jawaban, timeout_sec: m.time, reward: m.reward, modes: Object.keys(MODES) });
});
var gameTebakangka = wrap(async (req, res) => {
  const max = Math.min(1e3, Math.max(2, Number(q(req, "max")) || 10));
  const secret = rand(1, max);
  const g = q(req, "guess", "tebak", "text");
  if (!g) return ok2(res, { game: "tebakangka", soal: `Tebak angka 1-${max}`, max, jawaban: secret });
  const guess = parseInt(g, 10);
  if (isNaN(guess) || guess < 1 || guess > max) throw bad(`Parameter 'guess' harus angka 1-${max}`);
  return ok2(res, { game: "tebakangka", max, guess, jawaban: secret, benar: guess === secret });
});

// router/islamic/_data.ts
var ASMAUL_HUSNA = [
  "Ar-Rahman (Yang Maha Pengasih)",
  "Ar-Rahim (Yang Maha Penyayang)",
  "Al-Malik (Yang Maha Merajai)",
  "Al-Quddus (Yang Maha Suci)",
  "As-Salam (Yang Maha Sejahtera)",
  "Al-Mu'min (Yang Maha Memberi Keamanan)",
  "Al-Muhaymin (Yang Maha Mengawasi)",
  "Al-Aziz (Yang Maha Perkasa)",
  "Al-Jabbar (Yang Maha Perkasa)",
  "Al-Mutakabbir (Yang Maha Megah)",
  "Al-Khaliq (Yang Maha Pencipta)",
  "Al-Bari (Yang Maha Pembuat)",
  "Al-Musawwir (Yang Maha Membentuk)",
  "Al-Ghaffar (Yang Maha Pengampun)",
  "Al-Qahhar (Yang Maha Memaksa)",
  "Al-Wahhab (Yang Maha Pemberi)",
  "Ar-Razzaq (Yang Maha Pemberi Rezeki)",
  "Al-Fattah (Yang Maha Pembuka)",
  "Al-Alim (Yang Maha Mengetahui)",
  "Al-Qabid (Yang Maha Menyempitkan)",
  "Al-Basit (Yang Maha Melapangkan)",
  "Al-Khafid (Yang Maha Merendahkan)",
  "Ar-Rafi (Yang Maha Meninggikan)",
  "Al-Mu'izz (Yang Maha Memuliakan)",
  "Al-Mudzil (Yang Maha Menghinakan)",
  "As-Sami (Yang Maha Mendengar)",
  "Al-Bashir (Yang Maha Melihat)",
  "Al-Hakam (Yang Maha Menetapkan Hukum)",
  "Al-Adl (Yang Maha Adil)",
  "Al-Lathif (Yang Maha Lembut)",
  "Al-Khabir (Yang Maha Mengetahui)",
  "Al-Halim (Yang Maha Penyantun)",
  "Al-Azim (Yang Maha Agung)",
  "Al-Ghafur (Yang Maha Pengampun)",
  "Asy-Syakur (Yang Maha Mensyukuri)",
  "Al-Ali (Yang Maha Tinggi)",
  "Al-Kabir (Yang Maha Besar)",
  "Al-Hafiz (Yang Maha Memelihara)",
  "Al-Muqit (Yang Maha Pemberi Kecukupan)",
  "Al-Hasib (Yang Maha Membuat Perhitungan)",
  "Al-Jalil (Yang Maha Luhur)",
  "Al-Karim (Yang Maha Pemurah)",
  "Ar-Raqib (Yang Maha Mengawasi)",
  "Al-Mujib (Yang Maha Mengabulkan)",
  "Al-Wasi (Yang Maha Luas)",
  "Al-Hakim (Yang Maha Bijaksana)",
  "Al-Wadud (Yang Maha Mencintai)",
  "Al-Majid (Yang Maha Mulia)",
  "Al-Ba'its (Yang Maha Membangkitkan)",
  "Asy-Syahid (Yang Maha Menyaksikan)",
  "Al-Haqq (Yang Maha Benar)",
  "Al-Wakil (Yang Maha Memelihara)",
  "Al-Qawiyy (Yang Maha Kuat)",
  "Al-Matin (Yang Maha Kokoh)",
  "Al-Waliyy (Yang Maha Melindungi)",
  "Al-Hamid (Yang Maha Terpuji)",
  "Al-Muhshi (Yang Maha Menghitung)",
  "Al-Mubdi (Yang Maha Memulai)",
  "Al-Mu'id (Yang Maha Mengembalikan)",
  "Al-Muhyi (Yang Maha Menghidupkan)",
  "Al-Mumit (Yang Maha Mematikan)",
  "Al-Hayy (Yang Maha Hidup)",
  "Al-Qayyum (Yang Maha Berdiri Sendiri)",
  "Al-Wajid (Yang Maha Penemu)",
  "Al-Majid (Yang Maha Mulia)",
  "Al-Wahid (Yang Maha Esa)",
  "Al-Ahad (Yang Maha Tunggal)",
  "As-Shamad (Yang Maha Dibutuhkan)",
  "Al-Qadir (Yang Maha Kuasa)",
  "Al-Muqtadir (Yang Maha Menentukan)",
  "Al-Muqaddim (Yang Maha Mendahulukan)",
  "Al-Mu'akhkhir (Yang Maha Mengakhirkan)",
  "Al-Awwal (Yang Maha Awal)",
  "Al-Akhir (Yang Maha Akhir)",
  "Az-Zhahir (Yang Maha Nyata)",
  "Al-Bathin (Yang Maha Ghaib)",
  "Al-Wali (Yang Maha Memerintah)",
  "Al-Muta'ali (Yang Maha Tinggi)",
  "Al-Barr (Yang Maha Berbuat Baik)",
  "At-Tawwab (Yang Maha Penerima Taubat)",
  "Al-Muntaqim (Yang Maha Penyiksa)",
  "Al-Afuww (Yang Maha Pemaaf)",
  "Ar-Ra'uf (Yang Maha Pengasih)",
  "Malikul-Mulk (Pemilik Kerajaan)",
  "Dzul-Jalali wal-Ikram (Yang Memiliki Kebesaran dan Kemuliaan)",
  "Al-Muqsit (Yang Maha Adil)",
  "Al-Jami (Yang Maha Mengumpulkan)",
  "Al-Ghani (Yang Maha Kaya)",
  "Al-Mughni (Yang Maha Memberi Kekayaan)",
  "Al-Mani (Yang Maha Mencegah)",
  "Ad-Darr (Yang Maha Memberi Mudarat)",
  "An-Nafi (Yang Maha Memberi Manfaat)",
  "An-Nur (Yang Maha Cahaya)",
  "Al-Hadi (Yang Maha Pemberi Petunjuk)",
  "Al-Badi (Yang Maha Pencipta)",
  "Al-Baqi (Yang Maha Kekal)",
  "Al-Warits (Yang Maha Mewarisi)",
  "Ar-Rasyid (Yang Maha Pandai)",
  "As-Shabur (Yang Maha Sabar)"
];
var DOA_SINGKAT = [
  "Doa sebelum makan: Allahumma barik lana fima razaqtana wa qina adzabannar",
  "Doa sesudah makan: Alhamdulillahilladzi ath'amana wa saqana wa ja'alana muslimin",
  "Doa masuk toilet: Allahumma inni a'udzu bika minal khubutsi wal khabaits",
  "Doa keluar toilet: Ghufranak",
  "Doa naik kendaraan: Subhanalladzi sakhkhara lana hadza wa ma kunna lahu muqrinin",
  "Doa masuk rumah: Bismillahi walajna wa bismillahi kharajna wa 'ala rabbina tawakkalna",
  "Doa keluar rumah: Bismillahi tawakkaltu 'alallah, la hawla wa la quwwata illa billah",
  "Doa sebelum tidur: Bismika Allahumma ahya wa bismika amut",
  "Doa bangun tidur: Alhamdulillahilladzi ahyana ba'da ma amatana wa ilaihin nushur"
];
var DOA_HARIAN = [
  {
    "nama": "Sebelum Tidur",
    "arab": "\u0628\u0650\u0633\u0652\u0645\u0650\u0643\u064E \u0627\u0644\u0644\u0651\u0670\u0647\u064F\u0645\u064E\u0651 \u0627\u064E\u062D\u0652\u064A\u064E\u0627 \u0648\u064E\u0627\u064E\u0645\u064F\u0648\u0652\u062A\u064F",
    "latin": "Bismikallaahumma ahyaa wa amuutu",
    "arti": "Dengan menyebut nama-Mu ya Allah, aku hidup dan aku mati."
  },
  {
    "nama": "Bangun Tidur",
    "arab": "\u0627\u064E\u0644\u0652\u062D\u064E\u0645\u0652\u062F\u064F \u0644\u0650\u0644\u0651\u0670\u0647\u0650 \u0627\u0644\u064E\u0651\u0630\u0650\u064A\u0652 \u0627\u064E\u062D\u0652\u064A\u064E\u0627\u0646\u064E\u0627 \u0628\u064E\u0639\u0652\u062F\u064E \u0645\u064E\u0627 \u0627\u064E\u0645\u064E\u0627\u062A\u064E\u0646\u064E\u0627 \u0648\u064E\u0627\u0650\u0644\u064E\u064A\u0652\u0647\u0650 \u0627\u0644\u0646\u064F\u0651\u0634\u064F\u0648\u0652\u0631\u064F",
    "latin": "Alhamdulillaahil-ladzii ahyaanaa ba'da maa amaatanaa wa ilaihin-nusyuur",
    "arti": "Segala puji bagi Allah yang telah menghidupkan kami setelah mematikan kami, dan kepada-Nya kami dibangkitkan."
  },
  {
    "nama": "Sebelum Makan",
    "arab": "\u0628\u0650\u0633\u0652\u0645\u0650 \u0627\u0644\u0644\u0651\u0670\u0647\u0650 \u0627\u0644\u0631\u064E\u0651\u062D\u0652\u0645\u0670\u0646\u0650 \u0627\u0644\u0631\u064E\u0651\u062D\u0650\u064A\u0652\u0645\u0650",
    "latin": "Bismillaahir-rahmaanir-rahiim",
    "arti": "Dengan menyebut nama Allah Yang Maha Pengasih lagi Maha Penyayang."
  },
  {
    "nama": "Setelah Makan",
    "arab": "\u0627\u064E\u0644\u0652\u062D\u064E\u0645\u0652\u062F\u064F \u0644\u0650\u0644\u0651\u0670\u0647\u0650 \u0627\u0644\u064E\u0651\u0630\u0650\u064A\u0652 \u0627\u064E\u0637\u0652\u0639\u064E\u0645\u064E\u0646\u064E\u0627 \u0648\u064E\u0633\u064E\u0642\u064E\u0627\u0646\u064E\u0627 \u0648\u064E\u062C\u064E\u0639\u064E\u0644\u064E\u0646\u064E\u0627 \u0645\u064F\u0633\u0652\u0644\u0650\u0645\u0650\u064A\u0652\u0646\u064E",
    "latin": "Alhamdulillaahil-ladzii ath'amanaa wa saqaanaa wa ja'alanaa muslimiin",
    "arti": "Segala puji bagi Allah yang telah memberi kami makan dan minum, serta menjadikan kami sebagai orang muslim."
  },
  {
    "nama": "Masuk WC",
    "arab": "\u0627\u064E\u0644\u0644\u0651\u0670\u0647\u064F\u0645\u064E\u0651 \u0627\u0650\u0646\u0650\u0651\u064A\u0652 \u0627\u064E\u0639\u064F\u0648\u0652\u0630\u064F \u0628\u0650\u0643\u064E \u0645\u0650\u0646\u064E \u0627\u0644\u0652\u062E\u064F\u0628\u064F\u062B\u0650 \u0648\u064E\u0627\u0644\u0652\u062E\u064E\u0628\u064E\u0627\u0626\u0650\u062B\u0650",
    "latin": "Allaahumma innii a'uudzu bika minal khubutsi wal khabaa-its",
    "arti": "Ya Allah, aku berlindung kepada-Mu dari setan laki-laki dan setan perempuan."
  },
  {
    "nama": "Keluar WC",
    "arab": "\u063A\u064F\u0641\u0652\u0631\u064E\u0627\u0646\u064E\u0643\u064E",
    "latin": "Ghufraanaka",
    "arti": "Aku memohon ampunan-Mu (ya Allah)."
  },
  {
    "nama": "Keluar Rumah",
    "arab": "\u0628\u0650\u0633\u0652\u0645\u0650 \u0627\u0644\u0644\u0651\u0670\u0647\u0650 \u062A\u064E\u0648\u064E\u0643\u064E\u0651\u0644\u0652\u062A\u064F \u0639\u064E\u0644\u064E\u0649 \u0627\u0644\u0644\u0651\u0670\u0647\u0650 \u0644\u064E\u0627 \u062D\u064E\u0648\u0652\u0644\u064E \u0648\u064E\u0644\u064E\u0627 \u0642\u064F\u0648\u064E\u0651\u0629\u064E \u0627\u0650\u0644\u064E\u0651\u0627 \u0628\u0650\u0627\u0644\u0644\u0651\u0670\u0647\u0650",
    "latin": "Bismillaahi tawakkaltu 'alallaahi laa haula wa laa quwwata illaa billaah",
    "arti": "Dengan menyebut nama Allah, aku bertawakal kepada Allah, tiada daya dan kekuatan kecuali dengan pertolongan Allah."
  },
  {
    "nama": "Masuk Rumah",
    "arab": "\u0628\u0650\u0633\u0652\u0645\u0650 \u0627\u0644\u0644\u0651\u0670\u0647\u0650 \u0648\u064E\u0644\u064E\u062C\u0652\u0646\u064E\u0627 \u0648\u064E\u0628\u0650\u0633\u0652\u0645\u0650 \u0627\u0644\u0644\u0651\u0670\u0647\u0650 \u062E\u064E\u0631\u064E\u062C\u0652\u0646\u064E\u0627 \u0648\u064E\u0639\u064E\u0644\u064E\u0649 \u0627\u0644\u0644\u0651\u0670\u0647\u0650 \u0631\u064E\u0628\u0650\u0651\u0646\u064E\u0627 \u062A\u064E\u0648\u064E\u0643\u064E\u0651\u0644\u0652\u0646\u064E\u0627",
    "latin": "Bismillaahi walajnaa wa bismillaahi kharajnaa wa 'alallaahi rabbinaa tawakkalnaa",
    "arti": "Dengan nama Allah kami masuk, dengan nama Allah kami keluar, dan kepada Allah Tuhan kami, kami bertawakal."
  },
  {
    "nama": "Naik Kendaraan",
    "arab": "\u0633\u064F\u0628\u0652\u062D\u064E\u0627\u0646\u064E \u0627\u0644\u064E\u0651\u0630\u0650\u064A\u0652 \u0633\u064E\u062E\u064E\u0651\u0631\u064E \u0644\u064E\u0646\u064E\u0627 \u0647\u0670\u0630\u064E\u0627 \u0648\u064E\u0645\u064E\u0627 \u0643\u064F\u0646\u064E\u0651\u0627 \u0644\u064E\u0647\u064F \u0645\u064F\u0642\u0652\u0631\u0650\u0646\u0650\u064A\u0652\u0646\u064E \u0648\u064E\u0627\u0650\u0646\u064E\u0651\u0627 \u0627\u0650\u0644\u064E\u0649 \u0631\u064E\u0628\u0650\u0651\u0646\u064E\u0627 \u0644\u064E\u0645\u064F\u0646\u0652\u0642\u064E\u0644\u0650\u0628\u064F\u0648\u0652\u0646\u064E",
    "latin": "Subhaanal-ladzii sakhkhara lanaa haadzaa wa maa kunnaa lahu muqriniin, wa innaa ilaa rabbinaa lamunqalibuun",
    "arti": "Maha Suci Allah yang telah menundukkan kendaraan ini bagi kami, padahal kami sebelumnya tidak mampu menguasainya. Dan sesungguhnya kepada Tuhan kami, kami akan kembali."
  },
  {
    "nama": "Menuntut Ilmu",
    "arab": "\u0631\u064E\u0628\u0650\u0651 \u0632\u0650\u062F\u0652\u0646\u0650\u064A\u0652 \u0639\u0650\u0644\u0652\u0645\u064B\u0627 \u0648\u064E\u0627\u0631\u0652\u0632\u064F\u0642\u0652\u0646\u0650\u064A\u0652 \u0641\u064E\u0647\u0652\u0645\u064B\u0627",
    "latin": "Rabbi zidnii 'ilmaa warzuqnii fahmaa",
    "arti": "Ya Tuhanku, tambahkanlah ilmu kepadaku dan berilah aku pemahaman."
  },
  {
    "nama": "Untuk Orang Tua",
    "arab": "\u0631\u064E\u0628\u0650\u0651 \u0627\u063A\u0652\u0641\u0650\u0631\u0652 \u0644\u0650\u064A\u0652 \u0648\u064E\u0644\u0650\u0648\u064E\u0627\u0644\u0650\u062F\u064E\u064A\u064E\u0651 \u0648\u064E\u0627\u0631\u0652\u062D\u064E\u0645\u0652\u0647\u064F\u0645\u064E\u0627 \u0643\u064E\u0645\u064E\u0627 \u0631\u064E\u0628\u064E\u0651\u064A\u064E\u0627\u0646\u0650\u064A\u0652 \u0635\u064E\u063A\u0650\u064A\u0652\u0631\u064B\u0627",
    "latin": "Rabbigfir lii wa liwaalidayya warhamhumaa kamaa rabbayaanii shaghiiraa",
    "arti": "Ya Tuhanku, ampunilah aku dan kedua orang tuaku, dan sayangilah mereka sebagaimana mereka menyayangiku di waktu kecil."
  },
  {
    "nama": "Kebaikan Dunia & Akhirat",
    "arab": "\u0631\u064E\u0628\u064E\u0651\u0646\u064E\u0627 \u0627\u0670\u062A\u0650\u0646\u064E\u0627 \u0641\u0650\u064A \u0627\u0644\u062F\u064F\u0651\u0646\u0652\u064A\u064E\u0627 \u062D\u064E\u0633\u064E\u0646\u064E\u0629\u064B \u0648\u064E\u0641\u0650\u064A \u0627\u0644\u0652\u0627\u0670\u062E\u0650\u0631\u064E\u0629\u0650 \u062D\u064E\u0633\u064E\u0646\u064E\u0629\u064B \u0648\u064E\u0642\u0650\u0646\u064E\u0627 \u0639\u064E\u0630\u064E\u0627\u0628\u064E \u0627\u0644\u0646\u064E\u0651\u0627\u0631\u0650",
    "latin": "Rabbanaa aatinaa fid-dunyaa hasanah wa fil aakhirati hasanah wa qinaa 'adzaaban-naar",
    "arti": "Wahai Tuhan kami, berikanlah kepada kami kebaikan di dunia dan kebaikan di akhirat, dan peliharalah kami dari azab neraka."
  }
];
var NIAT_SHOLAT = [
  {
    "nama": "Subuh",
    "arab": "\u0627\u064F\u0635\u064E\u0644\u0650\u0651\u0649 \u0641\u064E\u0631\u0652\u0636\u064E \u0627\u0644\u0635\u064F\u0651\u0628\u0652\u062D\u0650 \u0631\u064E\u0643\u0652\u0639\u064E\u062A\u064E\u064A\u0652\u0646\u0650 \u0645\u064F\u0633\u0652\u062A\u064E\u0642\u0652\u0628\u0650\u0644\u064E \u0627\u0644\u0652\u0642\u0650\u0628\u0652\u0644\u064E\u0629\u0650 \u0627\u064E\u062F\u064E\u0627\u0621\u064B \u0644\u0650\u0644\u0651\u0670\u0647\u0650 \u062A\u064E\u0639\u064E\u0627\u0644\u064E\u0649",
    "latin": "Ushallii fardhash-shubhi rak'ataini mustaqbilal qiblati adaa-an lillaahi ta'aalaa",
    "arti": "Aku niat melakukan sholat fardhu Subuh 2 rakaat, sambil menghadap qiblat, saat ini, karena Allah ta'ala."
  },
  {
    "nama": "Dzuhur",
    "arab": "\u0627\u064F\u0635\u064E\u0644\u0650\u0651\u0649 \u0641\u064E\u0631\u0652\u0636\u064E \u0627\u0644\u0638\u064F\u0651\u0647\u0652\u0631\u0650 \u0627\u064E\u0631\u0652\u0628\u064E\u0639\u064E \u0631\u064E\u0643\u064E\u0639\u064E\u0627\u062A\u064D \u0645\u064F\u0633\u0652\u062A\u064E\u0642\u0652\u0628\u0650\u0644\u064E \u0627\u0644\u0652\u0642\u0650\u0628\u0652\u0644\u064E\u0629\u0650 \u0627\u064E\u062F\u064E\u0627\u0621\u064B \u0644\u0650\u0644\u0651\u0670\u0647\u0650 \u062A\u064E\u0639\u064E\u0627\u0644\u064E\u0649",
    "latin": "Ushallii fardhazh-zhuhri arba'a raka'aatin mustaqbilal qiblati adaa-an lillaahi ta'aalaa",
    "arti": "Aku niat melakukan sholat fardhu Dzuhur 4 rakaat, sambil menghadap qiblat, saat ini, karena Allah ta'ala."
  },
  {
    "nama": "Ashar",
    "arab": "\u0627\u064F\u0635\u064E\u0644\u0650\u0651\u0649 \u0641\u064E\u0631\u0652\u0636\u064E \u0627\u0644\u0652\u0639\u064E\u0635\u0652\u0631\u0650 \u0627\u064E\u0631\u0652\u0628\u064E\u0639\u064E \u0631\u064E\u0643\u064E\u0639\u064E\u0627\u062A\u064D \u0645\u064F\u0633\u0652\u062A\u064E\u0642\u0652\u0628\u0650\u0644\u064E \u0627\u0644\u0652\u0642\u0650\u0628\u0652\u0644\u064E\u0629\u0650 \u0627\u064E\u062F\u064E\u0627\u0621\u064B \u0644\u0650\u0644\u0651\u0670\u0647\u0650 \u062A\u064E\u0639\u064E\u0627\u0644\u064E\u0649",
    "latin": "Ushallii fardhal-'ashri arba'a raka'aatin mustaqbilal qiblati adaa-an lillaahi ta'aalaa",
    "arti": "Aku niat melakukan sholat fardhu Ashar 4 rakaat, sambil menghadap qiblat, saat ini, karena Allah ta'ala."
  },
  {
    "nama": "Maghrib",
    "arab": "\u0627\u064F\u0635\u064E\u0644\u0650\u0651\u0649 \u0641\u064E\u0631\u0652\u0636\u064E \u0627\u0644\u0652\u0645\u064E\u063A\u0652\u0631\u0650\u0628\u0650 \u062B\u064E\u0644\u064E\u0627\u062B\u064E \u0631\u064E\u0643\u064E\u0639\u064E\u0627\u062A\u064D \u0645\u064F\u0633\u0652\u062A\u064E\u0642\u0652\u0628\u0650\u0644\u064E \u0627\u0644\u0652\u0642\u0650\u0628\u0652\u0644\u064E\u0629\u0650 \u0627\u064E\u062F\u064E\u0627\u0621\u064B \u0644\u0650\u0644\u0651\u0670\u0647\u0650 \u062A\u064E\u0639\u064E\u0627\u0644\u064E\u0649",
    "latin": "Ushallii fardhal-maghribi tsalaatsa raka'aatin mustaqbilal qiblati adaa-an lillaahi ta'aalaa",
    "arti": "Aku niat melakukan sholat fardhu Maghrib 3 rakaat, sambil menghadap qiblat, saat ini, karena Allah ta'ala."
  },
  {
    "nama": "Isya",
    "arab": "\u0627\u064F\u0635\u064E\u0644\u0650\u0651\u0649 \u0641\u064E\u0631\u0652\u0636\u064E \u0627\u0644\u0652\u0639\u0650\u0634\u064E\u0627\u0621\u0650 \u0627\u064E\u0631\u0652\u0628\u064E\u0639\u064E \u0631\u064E\u0643\u064E\u0639\u064E\u0627\u062A\u064D \u0645\u064F\u0633\u0652\u062A\u064E\u0642\u0652\u0628\u0650\u0644\u064E \u0627\u0644\u0652\u0642\u0650\u0628\u0652\u0644\u064E\u0629\u0650 \u0627\u064E\u062F\u064E\u0627\u0621\u064B \u0644\u0650\u0644\u0651\u0670\u0647\u0650 \u062A\u064E\u0639\u064E\u0627\u0644\u064E\u0649",
    "latin": "Ushallii fardhal-'isyaa-i arba'a raka'aatin mustaqbilal qiblati adaa-an lillaahi ta'aalaa",
    "arti": "Aku niat melakukan sholat fardhu Isya 4 rakaat, sambil menghadap qiblat, saat ini, karena Allah ta'ala."
  }
];

// router/islamic/scrape.ts
var fixed = (result) => wrap(async (_req, res) => ok2(res, result));
var islamicBismillah = fixed({ arab: "\u0628\u0650\u0633\u0652\u0645\u0650 \u0627\u0644\u0644\u0651\u0670\u0647\u0650 \u0627\u0644\u0631\u064E\u0651\u062D\u0652\u0645\u0670\u0646\u0650 \u0627\u0644\u0631\u064E\u0651\u062D\u0650\u064A\u0652\u0645\u0650", latin: "Bismillaahir-rahmaanir-rahiim", arti: "Dengan nama Allah Yang Maha Pengasih, Maha Penyayang." });
var islamicIstighfar = fixed({ bacaan: "Astaghfirullahal'adzim", arab: "\u0623\u064E\u0633\u0652\u062A\u064E\u063A\u0652\u0641\u0650\u0631\u064F \u0627\u0644\u0644\u0651\u0670\u0647\u064E \u0627\u0644\u0652\u0639\u064E\u0638\u0650\u064A\u0652\u0645\u064E", jumlah: 33, arti: "Aku memohon ampun kepada Allah Yang Maha Agung." });
var islamicTasbih = fixed({ bacaan: "Subhanallah", arab: "\u0633\u064F\u0628\u0652\u062D\u064E\u0627\u0646\u064E \u0627\u0644\u0644\u0651\u0670\u0647\u0650", jumlah: 33, arti: "Maha Suci Allah." });
var islamicTahmid = fixed({ bacaan: "Alhamdulillah", arab: "\u0627\u064E\u0644\u0652\u062D\u064E\u0645\u0652\u062F\u064F \u0644\u0650\u0644\u0651\u0670\u0647\u0650", jumlah: 33, arti: "Segala puji bagi Allah." });
var islamicTakbir = fixed({ bacaan: "Allahu Akbar", arab: "\u0627\u064E\u0644\u0644\u0651\u0670\u0647\u064F \u0623\u064E\u0643\u0652\u0628\u064E\u0631\u064F", jumlah: 33, arti: "Allah Maha Besar." });
var islamicTahlil = fixed({ bacaan: "Laa ilaaha illallah", arab: "\u0644\u064E\u0627 \u0625\u0650\u0644\u0670\u0647\u064E \u0625\u0650\u0644\u064E\u0651\u0627 \u0627\u0644\u0644\u0651\u0670\u0647\u064F", jumlah: 33, arti: "Tiada Tuhan selain Allah." });
var islamicTahlilan = fixed({ bacaan: "Laa ilaaha illallah", arab: "\u0644\u0627 \u0625\u0644\u0647 \u0625\u0644\u0627 \u0627\u0644\u0644\u0647", jumlah: 100, arti: "Tiada Tuhan selain Allah." });
var islamicDzikir = fixed({
  judul: "Dzikir Pagi/Petang",
  bacaan: [
    { urutan: 1, bacaan: "Ayat Kursi", jumlah: 1 },
    { urutan: 2, bacaan: "Al-Ikhlas, Al-Falaq, An-Nas", jumlah: 3 },
    { urutan: 3, bacaan: "Subhanallah", jumlah: 33 },
    { urutan: 4, bacaan: "Alhamdulillah", jumlah: 33 },
    { urutan: 5, bacaan: "Allahu Akbar", jumlah: 33 },
    { urutan: 6, bacaan: "Laa ilaaha illallah", jumlah: 10 }
  ]
});
var islamicWirid = fixed({
  judul: "Wirid Setelah Sholat",
  bacaan: [
    { urutan: 1, bacaan: "Istighfar", jumlah: 3 },
    { urutan: 2, bacaan: "Allahumma antas salam wa minkas salam tabarakta ya dzal jalali wal ikram", jumlah: 1 },
    { urutan: 3, bacaan: "Ayat Kursi", jumlah: 1 },
    { urutan: 4, bacaan: "Tasbih 33, Tahmid 33, Takbir 33", jumlah: 99 },
    { urutan: 5, bacaan: "Doa setelah sholat", jumlah: 1 }
  ]
});
var islamicHadist = wrap(async (_req, res) => ok2(res, pick([
  { hadist: "Sesungguhnya amal itu tergantung niatnya.", riwayat: "Bukhari-Muslim" },
  { hadist: "Muslim yang baik adalah yang selamat muslim lainnya dari lisan dan tangannya.", riwayat: "Bukhari-Muslim" },
  { hadist: "Senyummu kepada saudaramu adalah sedekah.", riwayat: "Tirmidzi" },
  { hadist: "Barangsiapa beriman kepada Allah dan hari akhir, hendaklah ia berkata baik atau diam.", riwayat: "Bukhari-Muslim" }
])));
var islamicAsmaulhusna = wrap(async (req, res) => {
  const n = q(req, "nomor", "number", "no");
  const fmt2 = (i) => {
    const m = ASMAUL_HUSNA[i].match(/^(.*?)\s*\((.*)\)$/);
    return { nomor: i + 1, nama: m ? m[1] : ASMAUL_HUSNA[i], arti: m ? m[2] : "" };
  };
  if (n.toLowerCase() === "all") return ok2(res, { total: ASMAUL_HUSNA.length, list: ASMAUL_HUSNA.map((_x, i) => fmt2(i)) });
  if (n) {
    const i = parseInt(n, 10) - 1;
    if (isNaN(i) || i < 0 || i >= ASMAUL_HUSNA.length) throw bad(`Nomor harus 1-${ASMAUL_HUSNA.length} (atau "all")`);
    return ok2(res, fmt2(i));
  }
  return ok2(res, fmt2(Math.floor(Math.random() * ASMAUL_HUSNA.length)));
});
var islamicDoa = wrap(async (_req, res) => {
  const d = pick(DOA_SINGKAT);
  const i = d.indexOf(":");
  return ok2(res, { nama: d.slice(0, i).trim(), bacaan: d.slice(i + 1).trim() });
});
var islamicDoaharian = wrap(async (req, res) => {
  const key = q(req, "query", "q", "text").toLowerCase();
  if (key === "list" || key === "all") return ok2(res, { total: DOA_HARIAN.length, list: DOA_HARIAN });
  if (!key) return ok2(res, pick(DOA_HARIAN));
  const found = DOA_HARIAN.filter((d) => d.nama.toLowerCase().includes(key));
  if (!found.length) return fail17(res, 404, `Doa "${key}" tidak ditemukan. Pilihan: ${DOA_HARIAN.map((d) => d.nama).join(", ")}`);
  return ok2(res, found.length === 1 ? found[0] : { total: found.length, list: found });
});
var islamicNiatsholat = wrap(async (req, res) => {
  const key = q(req, "sholat", "nama", "text").toLowerCase();
  if (!key) return ok2(res, { total: NIAT_SHOLAT.length, list: NIAT_SHOLAT });
  const found = NIAT_SHOLAT.find((n) => n.nama.toLowerCase() === key);
  if (!found) throw bad(`Niat sholat "${key}" tidak ditemukan. Pilihan: ${NIAT_SHOLAT.map((n) => n.nama.toLowerCase()).join(", ")}`);
  return ok2(res, found);
});
var EQ = "https://equran.id/api/v2";
async function findSurah(input) {
  const list4 = (await getJson2(`${EQ}/surat`, 24 * 36e5)).data || [];
  if (/^\d+$/.test(input)) return list4.find((s) => s.nomor === Number(input));
  const norm2 = (s) => s.toLowerCase().replace(/[^a-z]/g, "").replace(/^al|^an|^ar|^as|^at|^ad|^az/, "");
  const k = norm2(input);
  return list4.find((s) => norm2(s.namaLatin) === k) || list4.find((s) => norm2(s.namaLatin).startsWith(k)) || list4.find((s) => s.namaLatin.toLowerCase().includes(input.toLowerCase()));
}
var islamicSurah = wrap(async (req, res) => {
  const input = q(req, "surah", "q", "text", "nomor");
  if (!input) throw bad("Parameter 'surah' wajib diisi (nama atau nomor 1-114). Contoh: al-ikhlas");
  const s = await findSurah(input);
  if (!s) return fail17(res, 404, `Surah "${input}" tidak ditemukan`);
  const d = (await getJson2(`${EQ}/surat/${s.nomor}`, 24 * 36e5)).data;
  const ayatQ = q(req, "ayat");
  let ayat = (d.ayat || []).map((a) => ({ nomor: a.nomorAyat, arab: a.teksArab, latin: a.teksLatin, arti: a.teksIndonesia, audio: proxy(req, a.audio?.["05"] || "") }));
  if (ayatQ) ayat = ayat.filter((a) => a.nomor === Number(ayatQ));
  return ok2(res, {
    nomor: d.nomor,
    nama: d.nama,
    nama_latin: d.namaLatin,
    arti: d.arti,
    jumlah_ayat: d.jumlahAyat,
    tempat_turun: d.tempatTurun,
    deskripsi: String(d.deskripsi || "").replace(/<[^>]+>/g, ""),
    audio_full: proxy(req, d.audioFull?.["05"] || ""),
    ayat
  });
});
var islamicRandomayat = wrap(async (req, res) => {
  const list4 = (await getJson2(`${EQ}/surat`, 24 * 36e5)).data || [];
  const s = pick(list4);
  const d = (await getJson2(`${EQ}/surat/${s.nomor}`, 24 * 36e5)).data;
  const a = pick(d.ayat);
  return ok2(res, { surah: d.namaLatin, nomor_surah: d.nomor, ayat: a.nomorAyat, arab: a.teksArab, latin: a.teksLatin, arti: a.teksIndonesia, audio: proxy(req, a.audio?.["05"] || "") });
});
var islamicJadwalsholat = wrap(async (req, res) => {
  const kota2 = q(req, "kota", "city", "text") || "jakarta";
  const tanggal = q(req, "tanggal", "date") || new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) throw bad("Format 'tanggal' harus YYYY-MM-DD");
  const cari = await getJson2(`https://api.myquran.com/v2/sholat/kota/cari/${encodeURIComponent(kota2)}`, 24 * 36e5);
  const list4 = Array.isArray(cari?.data) ? cari.data : [];
  if (!list4.length) return fail17(res, 404, `Kota "${kota2}" tidak ditemukan`);
  const loc = list4.find((x) => /^KOTA /i.test(x.lokasi)) || list4[0];
  const [y, m, d] = tanggal.split("-");
  const j = await getJson2(`https://api.myquran.com/v2/sholat/jadwal/${loc.id}/${y}/${m}/${d}`, 36e5);
  if (!j?.data?.jadwal) return fail17(res, 502, "Gagal mengambil jadwal sholat");
  return ok2(res, { kota: j.data.lokasi, daerah: j.data.daerah, id: loc.id, jadwal: j.data.jadwal, lokasi_lain: list4.slice(0, 10).map((x) => x.lokasi) });
});

// router/info/scrape.ts
var ZONES = { wib: "Asia/Jakarta", wita: "Asia/Makassar", wit: "Asia/Jayapura" };
function zone(req) {
  const z = q(req, "zona", "tz", "timezone") || "wib";
  const tz = ZONES[z.toLowerCase()] || z;
  try {
    new Intl.DateTimeFormat("id-ID", { timeZone: tz });
  } catch {
    throw bad(`Zona waktu "${z}" tidak valid. Contoh: wib, wita, wit, Asia/Tokyo`);
  }
  const label = Object.entries(ZONES).find(([, v]) => v === tz)?.[0]?.toUpperCase() || tz;
  return { tz, label };
}
var infoWaktu = wrap(async (req, res) => {
  const { tz, label } = zone(req);
  const now = /* @__PURE__ */ new Date();
  const f = (o) => new Intl.DateTimeFormat("id-ID", { timeZone: tz, ...o }).format(now);
  return ok2(res, {
    zona: label,
    timezone: tz,
    waktu: f({ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).replace(/\./g, ":"),
    lengkap: `${f({ weekday: "long", year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })} ${label}`,
    timestamp: now.getTime(),
    iso: now.toISOString()
  });
});
var infoTanggal = wrap(async (req, res) => {
  const { tz, label } = zone(req);
  const now = /* @__PURE__ */ new Date();
  const f = (o, loc = "id-ID") => new Intl.DateTimeFormat(loc, { timeZone: tz, ...o }).format(now);
  let hijri = "";
  try {
    hijri = f({ day: "numeric", month: "long", year: "numeric" }, "id-ID-u-ca-islamic-umalqura");
  } catch {
  }
  return ok2(res, {
    zona: label,
    timezone: tz,
    tanggal: f({ weekday: "long", year: "numeric", month: "long", day: "numeric" }),
    hari: f({ weekday: "long" }),
    tanggal_angka: f({ day: "2-digit", month: "2-digit", year: "numeric" }),
    hijriah: hijri
  });
});

// router/maker/scrape.ts
import axios9 from "axios";
import FormData2 from "form-data";
var F = `font-family="Noto Sans"`;
var imgParam = (req) => q(req, "image", "url", "avatar", "pp");
var need2 = (v, name, ex) => {
  if (!v) throw bad(`Parameter '${name}' wajib diisi. Contoh: ${ex}`);
  return v;
};
var cut = (s, n) => s.length > n ? s.slice(0, n) + "..." : s;
var png = (fn) => wrap(async (req, res) => sendImage(res, await fn(req)));
async function bratPng(text2, remote = true) {
  if (remote) try {
    const r = await axios9.get(`https://aqul-brat.hf.space/api/brat?text=${encodeURIComponent(text2)}`, { responseType: "arraybuffer", timeout: 2e4, headers: { "User-Agent": UA15 } });
    if (/image/i.test(String(r.headers["content-type"])) && r.data.byteLength > 1e3) return Buffer.from(r.data);
  } catch (e) {
  }
  const lines = wrapLines(text2 || " ", 14, 8);
  const size = lines.length > 5 ? 52 : lines.length > 3 ? 64 : 78;
  const svg = `<svg width="512" height="512" xmlns="http://www.w3.org/2000/svg"><rect width="512" height="512" fill="#ffffff"/>
        ${lines.map((l, i) => `<text x="28" y="${40 + size + i * size * 1.15}" ${F} font-size="${size}" fill="#000">${esc(l)}</text>`).join("")}</svg>`;
  return svgToPng(svg);
}
var makerBratfoto = png(async (req) => {
  const text2 = need2(q(req, "text"), "text", "halo dunia");
  if (text2.length > 250) throw bad("Teks terlalu panjang (maksimal 250 karakter)");
  return bratPng(text2);
});
var makerFakegithub = png(async (req) => {
  const username = need2(q(req, "username"), "username", "ayakasync");
  const name = q(req, "name") || username;
  const repos = q(req, "repos") || "0";
  const followers2 = q(req, "followers") || "0";
  const bio = q(req, "bio") || "Passionate Developer & Creator. Building things for the web.";
  const av = imgParam(req);
  const avatar = av ? `<image href="${await toDataUri(await getBuffer(av), 160)}" x="40" y="40" width="80" height="80" clip-path="url(#av)" preserveAspectRatio="xMidYMid slice"/>` : `<text x="80" y="95" ${F} font-size="40" fill="#ffffff" text-anchor="middle" font-weight="bold">${esc(username.charAt(0).toUpperCase())}</text>`;
  const svg = `<svg width="600" height="320" xmlns="http://www.w3.org/2000/svg">
        <defs><clipPath id="av"><circle cx="80" cy="80" r="40"/></clipPath></defs>
        <rect width="100%" height="100%" fill="#0d1117"/>
        <rect x="20" y="20" width="560" height="280" rx="10" fill="#161b22" stroke="#30363d" stroke-width="1"/>
        <circle cx="80" cy="80" r="40" fill="#1f2937" stroke="#30363d" stroke-width="2"/>${avatar}
        <text x="140" y="70" ${F} font-size="24" fill="#ffffff" font-weight="bold">${esc(cut(name, 30))}</text>
        <text x="140" y="95" ${F} font-size="18" fill="#8b949e">@${esc(cut(username, 30))}</text>
        <text x="140" y="130" ${F} font-size="14" fill="#c9d1d9">${esc(cut(bio, 60))}</text>
        <text x="140" y="170" ${F} font-size="14" fill="#c9d1d9"><tspan fill="#ffffff" font-weight="bold">${esc(repos)}</tspan> Repositories</text>
        <text x="300" y="170" ${F} font-size="14" fill="#c9d1d9"><tspan fill="#ffffff" font-weight="bold">${esc(followers2)}</tspan> Followers</text>
        <line x1="20" y1="200" x2="580" y2="200" stroke="#30363d" stroke-width="1"/>
        <rect x="40" y="220" width="240" height="60" rx="6" fill="#0d1117" stroke="#30363d" stroke-width="1"/>
        <text x="55" y="245" ${F} font-size="14" fill="#58a6ff" font-weight="bold">awesome-project</text>
        <text x="55" y="265" ${F} font-size="12" fill="#8b949e">A really cool open source project.</text>
        <rect x="320" y="220" width="240" height="60" rx="6" fill="#0d1117" stroke="#30363d" stroke-width="1"/>
        <text x="335" y="245" ${F} font-size="14" fill="#58a6ff" font-weight="bold">fast-scripts</text>
        <text x="335" y="265" ${F} font-size="12" fill="#8b949e">Lightning fast automation scripts.</text>
    </svg>`;
  return svgToPng(svg);
});
var ICONS = {
  wa: ["WhatsApp", `<rect width="24" height="24" rx="5.5" fill="#25D366"/><path d="M12 2C6.48 2 2 6.48 2 12c0 1.76.46 3.42 1.27 4.85L2 22l5.15-1.27C8.58 21.54 10.24 22 12 22c5.52 0 10-4.48 10-10S17.52 2 12 2zm0 18c-1.54 0-2.98-.43-4.23-1.18l-.3-.18-3.12.77.77-3.12-.18-.3C4.43 14.98 4 13.54 4 12c0-4.41 3.59-8 8-8s8 3.59 8 8-3.59 8-8 8z" fill="#fff"/>`],
  ig: ["Instagram", `<rect width="24" height="24" rx="5.5" fill="#E1306C"/><rect x="4" y="4" width="16" height="16" rx="4.5" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="12" cy="12" r="3.5" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="17" cy="7" r="1.2" fill="#fff"/>`],
  tg: ["Telegram", `<rect width="24" height="24" rx="5.5" fill="#0088cc"/><path d="M18.5 5.5L4.5 11c-.8.3-.8.9-.1 1.1l3.4 1.1 1.3 4c.1.4.3.4.6.2l1.9-1.4 3.8 2.8c.7.4 1.2.2 1.4-.6l2.5-11.9c.2-.9-.3-1.3-1.3-.8z" fill="#fff"/>`]
};
var makerFakenotif = png(async (req) => {
  const app = (q(req, "app") || "wa").toLowerCase();
  const sender = need2(q(req, "sender", "name"), "sender", "Ayaka");
  const message = need2(q(req, "message", "text"), "message", "Halo, lagi dimana?");
  const key = app === "whatsapp" ? "wa" : app === "instagram" ? "ig" : app === "telegram" ? "tg" : app;
  const [label, icon] = ICONS[key] || [cut(q(req, "app"), 20), `<rect width="24" height="24" rx="5.5" fill="#555555"/><rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="#fff" stroke-width="1.5"/><circle cx="12" cy="12" r="3" fill="#fff"/>`];
  const time2 = q(req, "time") || timeWIB();
  const svg = `<svg width="600" height="300" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" fill="#000000"/><circle cx="300" cy="150" r="300" fill="#1c1c1e" opacity="0.5"/>
        <rect x="25" y="100" width="550" height="86" rx="22" fill="#1c1c1e" stroke="#2c2c2e" stroke-width="1"/>
        <svg x="40" y="122" width="42" height="42" viewBox="0 0 24 24">${icon}</svg>
        <text x="98" y="132" ${F} font-size="13" fill="#8e8e93" font-weight="bold">${esc(label)}</text>
        <text x="555" y="132" ${F} font-size="13" fill="#8e8e93" text-anchor="end">${esc(time2)}</text>
        <text x="98" y="153" ${F} font-size="15" fill="#ffffff" font-weight="bold">${esc(cut(sender, 40))}</text>
        <text x="98" y="173" ${F} font-size="15" fill="#ffffff">${esc(cut(message, 50))}</text>
    </svg>`;
  return svgToPng(svg);
});
var CALL_TEMPLATE = "https://raw.githubusercontent.com/ryyntwx/allimagerin/refs/heads/main/353dc125-a39c-4d27-9ba5-9ec7dfa6624a.png";
var makerFakecall = png(async (req) => {
  const name = need2(q(req, "name", "nama"), "name", "my heart");
  const duration = q(req, "duration", "durasi") || "01:00:39";
  const image3 = need2(imgParam(req), "image", "https://example.com/foto.jpg");
  const sharp5 = (await import("sharp")).default;
  const tpl = await getBuffer(CALL_TEMPLATE);
  const meta3 = await sharp5(tpl).metadata();
  const W = meta3.width || 1080, H2 = meta3.height || 1920;
  const user2 = await toDataUri(await getBuffer(image3), 400);
  const ppX = W / 2, ppY = H2 * 0.5, ppR = W * 0.22;
  const svg = `<svg width="${W}" height="${H2}" xmlns="http://www.w3.org/2000/svg">
        <defs><clipPath id="pp"><circle cx="${ppX}" cy="${ppY}" r="${ppR}"/></clipPath></defs>
        <image href="data:image/png;base64,${tpl.toString("base64")}" x="0" y="0" width="${W}" height="${H2}" preserveAspectRatio="xMidYMid slice"/>
        <image href="${user2}" x="${ppX - ppR}" y="${ppY - ppR}" width="${ppR * 2}" height="${ppR * 2}" clip-path="url(#pp)" preserveAspectRatio="xMidYMid slice"/>
        <text x="${W / 2}" y="${Math.round(H2 * 0.075 + H2 * 0.042)}" ${F} font-size="${Math.round(H2 * 0.042)}" fill="#FFFFFF" text-anchor="middle" font-weight="bold">${esc(cut(name, 30))}</text>
        <text x="${W / 2}" y="${Math.round(H2 * 0.135 + H2 * 0.033)}" ${F} font-size="${Math.round(H2 * 0.033)}" fill="#C5C5C5" text-anchor="middle">${esc(cut(duration, 20))}</text>
    </svg>`;
  return svgToPng(svg);
});
var makerApplemusic = png(async (req) => {
  const title = need2(q(req, "title", "judul"), "title", "Glimpse of Us");
  const artist2 = need2(q(req, "artist", "artis"), "artist", "Joji");
  const image3 = need2(imgParam(req), "image", "https://example.com/cover.jpg");
  const cover = await toDataUri(await getBuffer(image3), 720);
  const t = cut(title, 30), a = cut(artist2, 30);
  const ts = t.length > 26 ? 24 : t.length > 20 ? 28 : 34;
  const svg = `<svg width="720" height="1280" xmlns="http://www.w3.org/2000/svg">
        <defs><linearGradient id="bg" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#1c1c1e" stop-opacity="0.3"/><stop offset="40%" stop-color="#0a0a0a" stop-opacity="0.85"/><stop offset="100%" stop-color="#000000" stop-opacity="1"/></linearGradient>
        <clipPath id="cv"><rect x="120" y="160" width="480" height="480" rx="18"/></clipPath></defs>
        <rect width="720" height="1280" fill="#000"/>
        <image href="${cover}" x="0" y="0" width="720" height="720" preserveAspectRatio="xMidYMid slice" opacity="0.45"/>
        <rect width="720" height="1280" fill="url(#bg)"/>
        <text x="360" y="80" ${F} font-size="13" fill="#FFFFFF" text-anchor="middle" font-weight="bold" opacity="0.6" letter-spacing="4">NOW PLAYING</text>
        <rect x="125" y="165" width="480" height="480" rx="18" fill="#000" opacity="0.5"/>
        <image href="${cover}" x="120" y="160" width="480" height="480" preserveAspectRatio="xMidYMid slice" clip-path="url(#cv)"/>
        <text x="360" y="760" ${F} font-size="${ts}" fill="#FFFFFF" text-anchor="middle" font-weight="bold">${esc(t)}</text>
        <text x="360" y="805" ${F} font-size="22" fill="#FF2D55" text-anchor="middle">${esc(a)}</text>
        <rect x="60" y="870" width="600" height="5" rx="2.5" fill="#333"/><rect x="60" y="870" width="180" height="5" rx="2.5" fill="#FFF"/><circle cx="240" cy="872.5" r="7" fill="#FFF"/>
        <text x="60" y="898" ${F} font-size="13" fill="#888">1:24</text><text x="660" y="898" ${F} font-size="13" fill="#888" text-anchor="end">-2:35</text>
        <g transform="translate(360, 990)">
            <g transform="translate(-240,0)"><path d="M -15 -6 L -6 -6 L 6 6 L 15 6" fill="none" stroke="#FFF" stroke-width="2.5" stroke-linecap="round"/><path d="M 10 1 L 15 6 L 10 11" fill="none" stroke="#FFF" stroke-width="2.5" stroke-linecap="round"/><path d="M -15 6 L -6 6" fill="none" stroke="#FFF" stroke-width="2.5" stroke-linecap="round"/></g>
            <g transform="translate(-140,0)"><rect x="-13" y="-14" width="4" height="28" rx="2" fill="#FFF"/><path d="M 15 -14 L -9 0 L 15 14 Z" fill="#FFF"/></g>
            <circle r="42" fill="#FFF"/><path d="M -11 -16 L 17 0 L -11 16 Z" fill="#000"/>
            <g transform="translate(140,0)"><rect x="9" y="-14" width="4" height="28" rx="2" fill="#FFF"/><path d="M -15 -14 L 9 0 L -15 14 Z" fill="#FFF"/></g>
            <g transform="translate(240,0)"><path d="M -14 -6 Q -14 -12 -8 -12 L 8 -12" fill="none" stroke="#FFF" stroke-width="2.5" stroke-linecap="round"/><path d="M 5 -17 L 11 -12 L 5 -7" fill="none" stroke="#FFF" stroke-width="2.5" stroke-linecap="round"/><path d="M 14 6 Q 14 12 8 12 L -8 12" fill="none" stroke="#FFF" stroke-width="2.5" stroke-linecap="round"/><path d="M -5 17 L -11 12 L -5 7" fill="none" stroke="#FFF" stroke-width="2.5" stroke-linecap="round"/></g>
        </g>
        <rect x="160" y="1128" width="400" height="4" rx="2" fill="#333"/><rect x="160" y="1128" width="280" height="4" rx="2" fill="#FFF"/>
        <path d="M 139 1125 L 139 1135 L 143 1135 L 149 1140 L 149 1120 L 143 1125 Z" fill="#666"/>
        <path d="M 571 1125 L 571 1135 L 575 1135 L 581 1140 L 581 1120 L 575 1125 Z" fill="#FFF"/>
        <text x="360" y="1225" ${F} font-size="11" fill="#666" text-anchor="middle" letter-spacing="3">APPLE MUSIC</text>
    </svg>`;
  return svgToPng(svg);
});
var makerFaketiktok = png(async (req) => {
  const username = need2(q(req, "username", "name"), "username", "Ayaka");
  const message = need2(q(req, "message", "text"), "message", "Halo semuanya");
  const image3 = imgParam(req);
  const W = 1080;
  const lines = wrapLines(message, 34, 10);
  const lh = 38 * 1.4, pad = 50;
  const bubbleH = lines.length * lh + pad * 2;
  const H2 = Math.max(1500, 850 + bubbleH + 420);
  const handle = username.toLowerCase().replace(/[^a-z0-9_.]/g, "") || "user";
  const avatar = image3 ? `<image href="${await toDataUri(await getBuffer(image3), 260)}" x="110" y="230" width="260" height="260" clip-path="url(#av)" preserveAspectRatio="xMidYMid slice"/>` : `<circle cx="240" cy="360" r="130" fill="#FE2C55"/><text x="240" y="395" ${F} font-size="100" fill="#fff" text-anchor="middle" font-weight="bold">${esc(username.charAt(0).toUpperCase())}</text>`;
  const st = (x, v, l) => `<text x="${x}" y="340" ${F} font-size="36" font-weight="bold" fill="#000" text-anchor="middle">${esc(v)}</text><text x="${x}" y="380" ${F} font-size="24" fill="#888" text-anchor="middle">${l}</text>`;
  const svg = `<svg width="${W}" height="${H2}" xmlns="http://www.w3.org/2000/svg">
        <defs><clipPath id="av"><circle cx="240" cy="360" r="130"/></clipPath></defs>
        <rect width="${W}" height="${H2}" fill="#FFF"/><line x1="0" y1="140" x2="${W}" y2="140" stroke="#EEE" stroke-width="2"/>
        <path d="M 90 70 L 50 100 L 90 130" fill="none" stroke="#000" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="${W - 120}" y="75" width="60" height="45" fill="none" stroke="#000" stroke-width="4"/><circle cx="${W - 90}" cy="97" r="12" fill="none" stroke="#000" stroke-width="4"/>
        ${avatar}
        <text x="240" y="550" ${F} font-size="52" font-weight="bold" fill="#000" text-anchor="middle">${esc(cut(username, 18))}</text>
        <text x="240" y="595" ${F} font-size="26" fill="#888" text-anchor="middle">TikTok Creator</text>
        <text x="240" y="635" ${F} font-size="26" fill="#888" text-anchor="middle">@${esc(cut(handle, 24))}</text>
        ${st(550, q(req, "followers") || "1.2M", "Followers")}${st(750, q(req, "following") || "500K", "Following")}${st(950, q(req, "likes") || "5.8M", "Likes")}
        <line x1="80" y1="720" x2="${W - 80}" y2="720" stroke="#EEE" stroke-width="2"/>
        <text x="${W / 2}" y="790" ${F} font-size="28" fill="#888" text-anchor="middle">Pesan</text>
        <rect x="180" y="850" width="850" height="${bubbleH}" rx="40" fill="#F1F1F1"/>
        ${lines.map((l, i) => `<text x="${180 + pad}" y="${850 + pad + 38 + i * lh}" ${F} font-size="38" fill="#000">${esc(l)}</text>`).join("")}
        <text x="180" y="${850 + bubbleH + 60}" ${F} font-size="24" fill="#888">${esc(q(req, "time") || timeWIB())}</text>
        <rect x="60" y="${H2 - 200}" width="${W - 120}" height="100" rx="50" fill="#F1F1F1"/>
        <text x="120" y="${H2 - 138}" ${F} font-size="32" fill="#888">Kirim pesan...</text>
        <circle cx="${W - 130}" cy="${H2 - 150}" r="40" fill="#FE2C55"/><path d="M ${W - 145} ${H2 - 165} L ${W - 105} ${H2 - 150} L ${W - 145} ${H2 - 135} Z" fill="#FFF"/>
    </svg>`;
  return svgToPng(svg);
});
var DEFAULT_AVATAR = "https://raw.githubusercontent.com/Ditzzx-vibecoder/Assets/main/avatar_contact.png";
var makerIgprofile = png(async (req) => {
  const username = need2(q(req, "username"), "username", "ayakasync");
  const bio = q(req, "bio") || "";
  const name = q(req, "name") || username;
  const posts = q(req, "posts", "postingan") || "0", followers2 = q(req, "followers", "pengikut") || "0", following2 = q(req, "following", "mengikuti") || "0";
  let av;
  try {
    av = await toDataUri(await getBuffer(imgParam(req) || DEFAULT_AVATAR), 300);
  } catch {
    av = "";
  }
  const bioLines = wrapLines(bio, 48, 4);
  const W = 1080, H2 = 760 + bioLines.length * 44;
  const st = (x, v, l) => `<text x="${x}" y="300" ${F} font-size="44" font-weight="bold" fill="#fff" text-anchor="middle">${esc(cut(v, 8))}</text><text x="${x}" y="350" ${F} font-size="30" fill="#fff" text-anchor="middle">${l}</text>`;
  const svg = `<svg width="${W}" height="${H2}" xmlns="http://www.w3.org/2000/svg">
        <defs><clipPath id="av"><circle cx="180" cy="300" r="130"/></clipPath>
        <linearGradient id="ring" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#feda75"/><stop offset="0.35" stop-color="#fa7e1e"/><stop offset="0.6" stop-color="#d62976"/><stop offset="0.8" stop-color="#962fbf"/><stop offset="1" stop-color="#4f5bd5"/></linearGradient></defs>
        <rect width="${W}" height="${H2}" fill="#000"/>
        <text x="60" y="110" ${F} font-size="52" font-weight="bold" fill="#fff">${esc(cut(username, 24))}</text>
        <path d="M ${W - 150} 80 h 50 M ${W - 125} 55 v 50" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
        <path d="M ${W - 80} 62 h 40 M ${W - 80} 80 h 40 M ${W - 80} 98 h 40" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
        <circle cx="180" cy="300" r="142" fill="none" stroke="url(#ring)" stroke-width="10"/>
        ${av ? `<image href="${av}" x="50" y="170" width="260" height="260" clip-path="url(#av)" preserveAspectRatio="xMidYMid slice"/>` : `<circle cx="180" cy="300" r="130" fill="#333"/>`}
        ${st(480, posts, "postingan")}${st(720, followers2, "pengikut")}${st(950, following2, "mengikuti")}
        <text x="60" y="500" ${F} font-size="34" font-weight="bold" fill="#fff">${esc(cut(name, 40))}</text>
        ${bioLines.map((l, i) => `<text x="60" y="${552 + i * 44}" ${F} font-size="32" fill="#fff">${esc(l)}</text>`).join("")}
        <rect x="60" y="${H2 - 170}" width="470" height="80" rx="16" fill="#363636"/><text x="295" y="${H2 - 118}" ${F} font-size="30" font-weight="bold" fill="#fff" text-anchor="middle">Edit profil</text>
        <rect x="550" y="${H2 - 170}" width="470" height="80" rx="16" fill="#363636"/><text x="785" y="${H2 - 118}" ${F} font-size="30" font-weight="bold" fill="#fff" text-anchor="middle">Bagikan profil</text>
    </svg>`;
  return svgToPng(svg);
});
var makerIqc = png(async (req) => {
  const text2 = need2(q(req, "text"), "text", "Halo dunia");
  const theme = (q(req, "theme") || "dark").toLowerCase() === "light" ? "light" : "dark";
  const time2 = q(req, "time") || timeWIB();
  const name = q(req, "name") || "";
  const dark = theme === "dark";
  const c = dark ? { bg: "#000000", bubble: "#262628", text: "#FFFFFF", sub: "#8E8E93", bar: "#1C1C1E" } : { bg: "#FFFFFF", bubble: "#E9E9EB", text: "#000000", sub: "#8E8E93", bar: "#F6F6F6" };
  let av = "";
  const img2 = imgParam(req);
  if (img2) {
    try {
      av = await toDataUri(await getBuffer(img2), 120);
    } catch {
      av = "";
    }
  }
  const lines = wrapLines(text2, 30, 14);
  const lh = 52, pad = 30;
  const longest = Math.max(...lines.map((l) => l.length));
  const bw = Math.min(800, Math.max(200, longest * 25 + pad * 2 + 90));
  const bh = lines.length * lh + pad * 2 - 6;
  const W = 1080, H2 = Math.max(900, 420 + bh + 320);
  const bx = 150, by = 360;
  const svg = `<svg width="${W}" height="${H2}" xmlns="http://www.w3.org/2000/svg">
        <defs><clipPath id="av"><circle cx="85" cy="${by + bh - 40}" r="40"/></clipPath><clipPath id="hd"><circle cx="${W / 2}" cy="185" r="45"/></clipPath></defs>
        <rect width="${W}" height="${H2}" fill="${c.bg}"/>
        <text x="90" y="80" ${F} font-size="40" font-weight="bold" fill="${c.text}">${esc(time2)}</text>
        <rect x="${W - 200}" y="52" width="70" height="34" rx="9" fill="none" stroke="${c.text}" stroke-width="3" opacity="0.6"/><rect x="${W - 195}" y="57" width="52" height="24" rx="5" fill="${c.text}"/>
        <rect x="0" y="120" width="${W}" height="170" fill="${c.bar}"/>
        <path d="M 60 170 L 35 200 L 60 230" fill="none" stroke="#0A84FF" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="${W / 2}" cy="185" r="45" fill="#8E8E93"/>
        ${av ? `<image href="${av}" x="${W / 2 - 45}" y="140" width="90" height="90" clip-path="url(#hd)" preserveAspectRatio="xMidYMid slice"/>` : ""}
        <text x="${W / 2}" y="270" ${F} font-size="26" fill="${c.text}" text-anchor="middle">${esc(cut(name || "iMessage", 30))}</text>
        ${av ? `<image href="${av}" x="45" y="${by + bh - 80}" width="80" height="80" clip-path="url(#av)" preserveAspectRatio="xMidYMid slice"/>` : `<circle cx="85" cy="${by + bh - 40}" r="40" fill="#8E8E93"/>`}
        <rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="44" fill="${c.bubble}"/>
        ${lines.map((l, i) => `<text x="${bx + pad + 6}" y="${by + pad + 40 + i * lh}" ${F} font-size="42" fill="${c.text}">${esc(l)}</text>`).join("")}
        <text x="${bx + bw - 24}" y="${by + bh + 40}" ${F} font-size="26" fill="${c.sub}" text-anchor="end">${esc(time2)}</text>
        <rect x="40" y="${H2 - 150}" width="${W - 80}" height="90" rx="45" fill="none" stroke="${c.sub}" stroke-width="3"/>
        <text x="90" y="${H2 - 93}" ${F} font-size="34" fill="${c.sub}">iMessage</text>
    </svg>`;
  return svgToPng(svg);
});
var BOOM_BG = "https://raw.githubusercontent.com/himanackerman/Image/refs/heads/main/anu/10a1fe0d21270e01da6efa113c26203b.jpg";
async function removeBg(buf) {
  const form = new FormData2();
  form.append("image", buf, { filename: "image.png", contentType: "image/png" });
  form.append("format", "png");
  form.append("model", "v1");
  const r = await axios9.post("https://api2.pixelcut.app/image/matte/v1", form, {
    headers: { ...form.getHeaders(), "User-Agent": UA15, "x-client-version": "web:pixa.com:4a5b0af2" },
    responseType: "arraybuffer",
    timeout: 25e3,
    maxBodyLength: Infinity
  });
  return Buffer.from(r.data);
}
var makerMeledak = png(async (req) => {
  const image3 = need2(imgParam(req), "image", "https://example.com/foto.jpg");
  const sharp5 = (await import("sharp")).default;
  const src = await sharp5(await getBuffer(image3)).rotate().png().toBuffer();
  let fg = src;
  try {
    fg = await removeBg(src);
  } catch (e) {
  }
  const bgBuf = await getBuffer(BOOM_BG);
  const bg = await sharp5(bgBuf).metadata();
  const u = await sharp5(fg).metadata();
  const bw = bg.width || 1280, bh = bg.height || 720, uw = u.width || 500, uh = u.height || 500;
  let scale = uh > uw ? bh / uh : bw * 0.75 / uw;
  if (uw * scale > bw * 0.85) scale = bw * 0.85 / uw;
  if (uh * scale > bh) scale = bh / uh;
  const fw = Math.max(1, Math.round(uw * scale)), fh = Math.max(1, Math.round(uh * scale));
  const fgR = await sharp5(fg).resize(fw, fh).png().toBuffer();
  return sharp5(bgBuf).composite([{ input: fgR, left: bw - fw, top: bh - fh }]).png().toBuffer();
});

// router/stalker/scrape.ts
import axios10 from "axios";
var user = (req, ex) => {
  const u = q(req, "username", "user", "q").replace(/^@/, "").replace(/^https?:\/\/[^/]+\/@?/, "").split(/[/?#]/)[0].trim();
  if (!u) throw bad(`Parameter 'username' wajib diisi. Contoh: ${ex}`);
  return u;
};
var stalkerGithub = wrap(async (req, res) => {
  const username = user(req, "torvalds");
  const H2 = { "User-Agent": "AyakaSync-API", Accept: "application/vnd.github+json", ...process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {} };
  let r;
  try {
    r = await axios10.get(`https://api.github.com/users/${encodeURIComponent(username)}`, { headers: H2, timeout: 15e3 });
  } catch (e) {
    if (e?.response?.status === 404) return fail17(res, 404, `User GitHub "${username}" tidak ditemukan`);
    throw e;
  }
  const u = r.data;
  let repos = [];
  try {
    const rr = await axios10.get(`https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=10`, { headers: H2, timeout: 15e3 });
    repos = rr.data.map((x) => ({ name: x.name, description: x.description, language: x.language, stars: x.stargazers_count, forks: x.forks_count, url: x.html_url, updated_at: x.updated_at }));
  } catch {
  }
  return ok2(res, {
    username: u.login,
    id: u.id,
    name: u.name,
    bio: u.bio,
    company: u.company,
    location: u.location,
    blog: u.blog,
    email: u.email,
    twitter: u.twitter_username,
    type: u.type,
    avatar: proxy(req, u.avatar_url),
    url: u.html_url,
    public_repos: u.public_repos,
    public_gists: u.public_gists,
    followers: u.followers,
    following: u.following,
    created_at: u.created_at,
    updated_at: u.updated_at,
    recent_repos: repos
  });
});
async function tiktokPage(username) {
  const r = await axios10.get(`https://www.tiktok.com/@${encodeURIComponent(username)}?lang=id-ID`, { timeout: 2e4, headers: { "User-Agent": UA15, "Accept-Language": "id-ID,id;q=0.9,en;q=0.8" } });
  const m = String(r.data).match(/<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) throw new Error("Data profil TikTok tidak ditemukan");
  const d = JSON.parse(m[1])?.__DEFAULT_SCOPE__?.["webapp.user-detail"];
  if (!d?.userInfo?.user?.uniqueId) {
    const e = new Error(`User TikTok "${username}" tidak ditemukan`);
    e.notFound = true;
    throw e;
  }
  return d.userInfo;
}
var stalkerTiktok = wrap(async (req, res) => {
  const username = user(req, "tiktok");
  let info4;
  try {
    info4 = await tiktokPage(username);
  } catch (e) {
    if (e.notFound) return fail17(res, 404, e.message);
    throw e;
  }
  const u = info4.user, s = info4.stats || {};
  return ok2(res, {
    id: u.id,
    username: u.uniqueId,
    nickname: u.nickname,
    bio: u.signature,
    verified: !!u.verified,
    private: !!u.privateAccount,
    region: u.region || "",
    language: u.language || "",
    avatar: proxy(req, u.avatarLarger || u.avatarMedium, "https://www.tiktok.com/"),
    bio_link: u.bioLink?.link || "",
    created_at: u.createTime ? new Date(u.createTime * 1e3).toISOString() : null,
    followers: s.followerCount,
    following: s.followingCount,
    likes: s.heartCount ?? s.heart,
    videos: s.videoCount,
    friends: s.friendCount,
    url: `https://www.tiktok.com/@${u.uniqueId}`
  });
});

// router/sticker/scrape.ts
import sharp from "sharp";
function stickerExif(pack3, author) {
  const json = Buffer.from(JSON.stringify({
    "sticker-pack-id": `ayakasync-${Date.now()}`,
    "sticker-pack-name": pack3,
    "sticker-pack-publisher": author,
    "android-app-store-link": CHANNEL3,
    "ios-app-store-link": CHANNEL3,
    emojis: [""]
  }), "utf8");
  const head = Buffer.from([73, 73, 42, 0, 8, 0, 0, 0, 1, 0, 65, 87, 7, 0, 0, 0, 0, 0, 22, 0, 0, 0]);
  head.writeUInt32LE(json.length, 14);
  return Buffer.concat([head, json]);
}
function addExif(webp, exif) {
  if (webp.toString("ascii", 0, 4) !== "RIFF" || webp.toString("ascii", 8, 12) !== "WEBP") throw new Error("Bukan WebP");
  const chunks = [];
  let off = 12;
  while (off + 8 <= webp.length) {
    const id = webp.toString("ascii", off, off + 4);
    const size = webp.readUInt32LE(off + 4);
    chunks.push({ id, data: webp.subarray(off + 8, off + 8 + size) });
    off += 8 + size + (size & 1);
  }
  const out = chunks.filter((c) => c.id !== "EXIF");
  let vp8x = out.find((c) => c.id === "VP8X");
  if (!vp8x) {
    let w3 = 512, h = 512;
    const v = out.find((c) => c.id === "VP8 " || c.id === "VP8L");
    if (v?.id === "VP8 ") {
      w3 = v.data.readUInt16LE(6) & 16383;
      h = v.data.readUInt16LE(8) & 16383;
    } else if (v?.id === "VP8L") {
      const b = v.data.readUInt32LE(1);
      w3 = (b & 16383) + 1;
      h = (b >> 14 & 16383) + 1;
    }
    const d = Buffer.alloc(10);
    d.writeUIntLE(w3 - 1, 4, 3);
    d.writeUIntLE(h - 1, 7, 3);
    if (out.some((c) => c.id === "ALPH") || v?.id === "VP8L") d[0] |= 16;
    vp8x = { id: "VP8X", data: d };
    out.unshift(vp8x);
  }
  vp8x.data = Buffer.from(vp8x.data);
  vp8x.data[0] |= 8;
  out.push({ id: "EXIF", data: exif });
  const parts = [];
  for (const c of out) {
    const h = Buffer.alloc(8);
    h.write(c.id, 0, "ascii");
    h.writeUInt32LE(c.data.length, 4);
    parts.push(h, c.data);
    if (c.data.length & 1) parts.push(Buffer.alloc(1));
  }
  const body = Buffer.concat(parts);
  const riff = Buffer.alloc(12);
  riff.write("RIFF", 0, "ascii");
  riff.writeUInt32LE(body.length + 4, 4);
  riff.write("WEBP", 8, "ascii");
  return Buffer.concat([riff, body]);
}
var meta = (req) => ({ pack: (q(req, "pack", "packname") || CREATOR3).slice(0, 60), author: (q(req, "author") || CHANNEL3).slice(0, 120) });
var send = (req, res, webp) => {
  const m = meta(req);
  return sendImage(res, addExif(webp, stickerExif(m.pack, m.author)), "image/webp");
};
async function toSticker(input, fit = "contain") {
  const md = await sharp(input, { animated: true }).metadata();
  const anim = (md.pages || 1) > 1;
  return sharp(input, { animated: anim }).resize(512, 512, { fit, background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: anim ? 50 : 80, effort: 4, loop: 0 }).toBuffer();
}
var imageUrl = (req, ex) => {
  const u = q(req, "url", "image");
  if (!/^https?:\/\//i.test(u)) throw bad(`Parameter 'url' (link gambar) wajib diisi. Contoh: ${ex}`);
  return u;
};
var FITS = ["contain", "cover", "fill"];
var stickerStiker = wrap(async (req, res) => {
  const u = imageUrl(req, "https://github.com/github.png");
  const fit = FITS.includes(q(req, "fit")) ? q(req, "fit") : "contain";
  let buf;
  try {
    buf = await toSticker(await getBuffer(u), fit);
  } catch (e) {
    if (e.code) throw e;
    throw bad("Gagal memproses gambar. Pastikan url berupa gambar (jpg/png/webp/gif)");
  }
  return send(req, res, buf);
});
var stickerWm = wrap(async (req, res) => {
  const u = imageUrl(req, "https://github.com/github.png");
  if (!q(req, "pack", "packname") && !q(req, "author")) throw bad("Isi parameter 'pack' dan/atau 'author'. Contoh: pack=AyakaSync&author=Bot");
  let buf;
  try {
    buf = await toSticker(await getBuffer(u));
  } catch (e) {
    if (e.code) throw e;
    throw bad("Gagal memproses gambar/stiker dari url");
  }
  return send(req, res, buf);
});
var stickerBrat = wrap(async (req, res) => {
  const text2 = q(req, "text");
  if (!text2) throw bad("Parameter 'text' wajib diisi. Contoh: halo dunia");
  if (text2.length > 250) throw bad("Teks terlalu panjang (maksimal 250 karakter)");
  return send(req, res, await toSticker(await bratPng(text2), "fill"));
});
var stickerBratvid = wrap(async (req, res) => {
  const text2 = q(req, "text");
  if (!text2) throw bad("Parameter 'text' wajib diisi. Contoh: halo dunia");
  const words = text2.split(/\s+/).filter(Boolean);
  if (words.length > 12 || text2.length > 120) throw bad("Teks terlalu panjang (maksimal 12 kata / 120 karakter)");
  const frames = [];
  for (let i = 1; i <= words.length; i++) {
    const png2 = await bratPng(words.slice(0, i).join(" "), false);
    frames.push(await sharp(png2).resize(512, 512, { fit: "fill" }).png().toBuffer());
  }
  const delay = frames.map((_, i) => i === frames.length - 1 ? 1500 : 500);
  const webp = await sharp(frames, { join: { animated: true } }).webp({ quality: 70, loop: 0, delay }).toBuffer();
  return send(req, res, webp);
});

// router/cek/scrape.ts
var nameOf = (req) => {
  const n = q(req, "nama", "name", "text", "q");
  if (!n) throw bad("Parameter 'nama' wajib diisi. Contoh: ?nama=Budi");
  return n.slice(0, 60);
};
var tierOf = (p, t) => p >= 90 ? t[0] : p >= 70 ? t[1] : p >= 50 ? t[2] : p >= 30 ? t[3] : t[4];
var CEK_PERCENT = {
  cekbaik: { label: "kebaikan", desc: "Cek seberapa baik kamu", tiers: ["Mantappp! kamu adalah orang paling Baik di dunia ini! \u{1F607}\u2728", "Baik hati dan tidak sombong! \u{1F49D}", "Lumayan baik \u{1F60A}", "Sedikit baik \u{1F642}", "Hmm, perlu introspeksi ?? \u{1F914}"] },
  cekbucin: { label: "kebucinan", desc: "Cek seberapa bucin kamu", tiers: ["BUCIN AKUT! Udah gabisa diselamatkan \u{1F62D}\u{1F494}", "Bucin parah nih~ \u{1F97A}", "Lumayan bucin \u{1F495}", "Sedikit bucin \u{1F60A}", "Santai aja, gak bucin \u{1F60E}"] },
  cekcantik: { label: "kecantikan", desc: "Cek seberapa cantik kamu", tiers: ["Cantik banget kayak bidadari! \u{1F478}\u2728", "Cantik banget! \u{1F495}", "Manis dan cantik~ \u{1F338}", "Lumayan cantik \u{1F60A}", "Tetep cantik kok! \u{1F496}"] },
  cekcreative: { label: "kecreativean", desc: "Cek tingkat kreativitas kamu", tiers: ["SUPER KREATIF! Artis sejati! \u{1F3A8}\u2728", "Imajinatif banget! \u{1F4A1}", "Cukup kreatif \u{1F60A}", "Biasa aja sih \u{1F914}", "Kurang imajinasi nih \u{1F605}"] },
  cekcupu: { label: "kecupuan", desc: "Cek tingkat kecupuan kamu", tiers: ["CUPU PARAH! NOOB DETECTED! \u{1F921}", "Masih newbie nih~ \u{1F605}", "Biasa aja lah \u{1F914}", "Cukup jago! \u{1F4AA}", "PRO PLAYER! GG! \u{1F3C6}"] },
  cekgabut: { label: "kegabutan", desc: "Cek tingkat keGabutan kamu", tiers: ["GABUT LEVEL MAX! Main bot aja~ \u{1F971}", "Gabut parah nih! \u{1F634}", "Lumayan gabut \u{1F605}", "Agak sibuk dikit \u{1F4DD}", "Sibuk banget! Produktif! \u{1F4BC}"] },
  cekgacha: { label: "kegachaan", desc: "Cek hoki gacha kamu", tiers: ["HOKI PARAH! SSR GUARANTEED! \u2728\u{1F48E}", "Lucky! Pasti dapet SR keatas! \u{1F340}", "Hoki-hoki dikit \u{1F60A}", "Hmm... pray harder! \u{1F64F}", "SIAL! Nanti aja gachanya! \u{1F494}"] },
  cekgamer: { label: "kegameran", desc: "Cek seberapa pro gamer kamu", tiers: ["PRO PLAYER! Esports level! \u{1F3C6}", "Jago banget! \u{1F3AE}", "Lumayan pro \u{1F44D}", "Masih noob nih \u{1F605}", "Mending main masak-masakan \u{1F373}"] },
  cekganteng: { label: "kegantengan", desc: "Cek seberapa ganteng kamu", tiers: ["Ganteng maksimal! \u{1F60D}\u{1F525}", "Ganteng banget! \u{1F60E}", "Lumayan ganteng~ \u{1F44D}", "Biasa aja sih \u{1F605}", "Mungkin inner beauty? \u{1F92D}"] },
  cekgila: { label: "kegilaan", desc: "Cek seberapa gila kamu", tiers: ["GILA BENERAN! Masuk RSJ! \u{1F92A}", "Hampir gila \u{1F635}", "Lumayan waras \u{1F605}", "Normal kok \u{1F642}", "Waras banget! \u{1F607}"] },
  cekhoki: { label: "kehokian", desc: "Cek seberapa hoki kamu", tiers: ["HOKI DEWA! Main gacha pasti menang! \u{1F340}\u2728", "Hoki banget! \u{1F3B0}", "Lumayan hoki \u{1F340}", "Sedikit hoki \u{1F60A}", "Sabar ya, lagi apes \u{1F605}"] },
  cekimut: { label: "keimutan", desc: "Cek seberapa imut kamu", tiers: ["IMUT BANGET! Kawaii~~ \u{1F97A}\u{1F495}", "Imutnya kebangetan! \u{1F60D}", "Lumayan imut~ \u{1F338}", "Ada imutnya dikit \u{1F60A}", "Mungkin cool bukan imut? \u{1F60E}"] },
  cekintrovert: { label: "keintrovertan", desc: "Cek tingkat introvert kamu", tiers: ["Rumah adalah surga! Stay home~ \u{1F3E0}", "Social battery terbatas \u{1F50B}", "Ambivert, balance~ \u2696\uFE0F", "Cukup social butterfly \u{1F98B}", "Extrovert mode ON! \u{1F389}"] },
  cekjahat: { label: "kejahatan", desc: "Cek seberapa jahat kamu", tiers: ["VILLAIN LEVEL! \u{1F608}\u{1F47F}", "Jahat banget! \u{1F480}", "Lumayan jahat \u{1F60F}", "Sedikit nakal \u{1F60A}", "Baik kok, gak jahat! \u{1F607}"] },
  cekjomblo: { label: "kejombloan", desc: "Cek tingkat kejombloan kamu", tiers: ["Jomblo abadi! Single is happiness~ \u{1F494}\u{1F60E}", "Strong independent person! \u{1F4AA}", "MasihPDKT mode ON \u{1F60D}", "Ada yang naksir kayaknya~ \u{1F440}", "Soon taken! \u{1F495}"] },
  cekkaya: { label: "kekayaan", desc: "Cek seberapa kaya kamu", tiers: ["Sultan! Crazy rich! \u{1F48E}", "Tajir melintir! \u{1F4B0}", "Lumayan berada \u{1F4B5}", "Cukup lah buat hidup \u{1F60A}", "Semangat nabung! \u{1F64F}"] },
  cekkece: { label: "kekecean", desc: "Cek seberapa kece kamu", tiers: ["KECE BADAI! \u{1F60E}\u{1F525}", "Kece banget! \u2728", "Lumayan kece~ \u{1F44D}", "Sedikit kece \u{1F60A}", "Biasa aja, tapi tetep keren! \u{1F642}"] },
  cekkpopers: { label: "kekpopersan", desc: "Cek tingkat kpopers kamu", tiers: ["ARMY/BLINK level max! \u{1F49C}\u{1F497}", "Stan berat nih! \u{1F3A4}", "Casual listener~ \u{1F3B5}", "Tau dikit-dikit aja \u{1F605}", "Bukan kpopers \u{1F937}"] },
  ceklapar: { label: "kelaparan", desc: "Cek tingkat kelaparan kamu", tiers: ["LAPARRR! Makan sekarang! \u{1F354}\u{1F355}\u{1F35C}", "Perut keroncongan~ \u{1F60B}", "Bisa lah ngemil \u{1F37F}", "Masih kenyang \u{1F60A}", "Kekenyangan! \u{1F930}"] },
  cekmalas: { label: "kemalasan", desc: "Cek seberapa malas kamu", tiers: ["SUPER MALAS! Raja rebahan! \u{1F6CF}\uFE0F", "Malas banget! \u{1F634}", "Lumayan malas \u{1F971}", "Sedikit malas \u{1F60A}", "Rajin banget! \u{1F4AA}"] },
  cekmesum: { label: "kemesuman", desc: "Cek seberapa mesum kamu", tiers: ["MESUM AKUT! Tobat mas! \u{1F633}\u{1F51E}", "Mesum banget! \u{1F440}", "Lumayan mesum \u{1F60F}", "Sedikit mesum \u{1F648}", "Polos dan suci! \u{1F607}"] },
  cekngantuk: { label: "kengantukan", desc: "Cek tingkat ngantuk kamu", tiers: ["ZZZZZ... Tidur sana! \u{1F634}\u{1F4A4}", "Mata 5 watt nih~ \u{1F62A}", "Agak ngantuk dikit \u{1F971}", "Masih fresh! \u2615", "Melek banget! Insomnia? \u{1F440}"] },
  cekotaku: { label: "keotakuan", desc: "Cek tingkat otaku kamu", tiers: ["SUGOI! True otaku desu! \u{1F38C}\u2728", "Weeb level tinggi~ \u{1F1EF}\u{1F1F5}", "Casual anime enjoyer \u{1F4FA}", "Tau anime dikit-dikit \u{1F914}", "Normie detected! \u{1F602}"] },
  cekoverpower: { label: "keoverpoweran", desc: "Cek tingkat overpower kamu", tiers: ["OVERPOWER BANGET! LEGEND! \u{1F451}\u{1F525}", "Kuat banget nih! \u{1F4AA}", "Lumayan strong~ \u{1F60E}", "Biasa aja sih \u{1F914}", "Masih perlu latihan \u{1F4DD}"] },
  cekpelit: { label: "kepelitan", desc: "Cek seberapa pelit kamu", tiers: ["SUPER PELIT! Duit dijaga mati-matian! \u{1F4B8}", "Pelit banget! \u{1F64A}", "Lumayan pelit \u{1F605}", "Sedikit hemat \u{1F60A}", "Dermawan banget! \u{1F381}"] },
  cekprocastinator: { label: "keprocastinatoran", desc: "Cek tingkat suka menunda", tiers: ["Deadline? Besok aja deh~ \u{1F634}", "Master procrastination! \u{1F9A5}", "Kadang nunda, kadang rajin \u{1F605}", "Cukup produktif! \u{1F4AA}", "Disiplin tinggi! Salut! \u{1F3C6}"] },
  cekpsikopat: { label: "kepsikopatan", desc: "Cek seberapa psikopat kamu", tiers: ["PSIKOPAT AKUT! Jauhi! \u{1F608}", "Hati-hati sama orang ini \u{1F440}", "Ada sisi gelapnya \u{1F311}", "Sedikit misterius \u{1F914}", "Normal dan baik hati \u{1F607}"] },
  cekrezeki: { label: "kerezekian", desc: "Cek tingkat rezeki kamu hari ini", tiers: ["Rezeki melimpah! Jackpot! \u{1F4B0}\u{1F389}", "Rezeki lancar hari ini~ \u{1F4B5}", "Rezeki cukup, bersyukurlah \u{1F64F}", "Rezeki pas-pasan \u{1F605}", "Sabar ya, rezeki akan datang~ \u{1FAC2}"] },
  ceksabar: { label: "kesabaran", desc: "Cek tingkat kesabaran kamu", tiers: ["Sabar level dewa! Zen master~ \u{1F9D8}", "Sangat sabar! Terpuji \u{1F44F}", "Cukup sabar \u{1F60A}", "Kadang emosian dikit \u{1F605}", "Gampang marah nih... \u{1F624}"] },
  ceksetia: { label: "kesetiaan", desc: "Cek tingkat kesetiaan kamu", tiers: ["Setia sampai mati! \u{1F48D}\u{1F495}", "Sangat setia dan tulus! \u2764\uFE0F", "Cukup setia~ \u{1F60A}", "Hmm... kadang goyah \u{1F605}", "Playboy/Playgirl mode? \u{1F60F}"] },
  ceksexy: { label: "kesexyan", desc: "Cek seberapa sexy kamu", tiers: ["SEXY ABIS! \u{1F525}\u{1F525}\u{1F525}", "Hot banget! \u{1F60F}", "Lumayan menggoda~ \u{1F60A}", "Biasa aja sih \u{1F642}", "Mungkin cute bukan sexy \u{1F605}"] },
  ceksial: { label: "kesialan", desc: "Cek seberapa sial kamu", tiers: ["SIAL BANGET! Mending di rumah aja! \u{1F62D}", "Lagi apes nih~ \u{1F622}", "Lumayan sial \u{1F613}", "Sedikit sial \u{1F615}", "Gak sial, hoki dong! \u{1F340}"] },
  ceksocmed: { label: "kesocmedan", desc: "Cek tingkat kecanduan sosmed", tiers: ["Kecanduan parah! Detox needed! \u{1F4F1}\u{1F480}", "Scroll terus tanpa henti~ \u{1F4F2}", "Normal usage \u{1F44D}", "Cukup sehat nih \u{1F33F}", "Digital detox master! \u{1F9D8}"] },
  cektsundere: { label: "ketsunderean", desc: "Cek tingkat tsundere kamu", tiers: ["BAKA! B-BUKAN BERARTI AKU SUKA! \u{1F624}\u{1F4A2}", "Hmph! Jangan salah paham ya! \u{1F633}", "Y-yah terserah kamu deh... \u{1F449}\u{1F448}", "Agak tsundere dikit~ \u{1F60A}", "Bukan tsundere, jujur aja kok \u{1F495}"] },
  cekwibu: { label: "kewibuan", desc: "Cek seberapa wibu kamu", tiers: ["WIBU SEJATI! Ara ara~ \u{1F38C}", "Wibu parah! Kimochi~ \u{1F60D}", "Lumayan wibu \u{1F338}", "Sedikit wibu \u{1F60A}", "Bukan wibu, normal! \u{1F60E}"] },
  cekyandere: { label: "keyanderean", desc: "Cek tingkat yandere kamu", tiers: ["Kamu milikku selamanya~ \u{1F52A}\u{1F495}", "Jangan dekati dia ya... \u{1F441}\uFE0F", "Overprotective sedikit~ \u{1FAC2}", "Agak posesif \u{1F605}", "Normal kok, santai~ \u{1F60A}"] }
};
var percentHandler = (key) => wrap(async (req, res) => {
  const nama = nameOf(req);
  const c = CEK_PERCENT[key];
  const persen = rand(0, 100);
  return ok2(res, { nama, cek: c.label, persen, hasil: tierOf(persen, c.tiers), text: `Tingkat ${c.label} ${nama}: ${persen}%
${tierOf(persen, c.tiers)}` });
});
var ranged = (fn) => wrap(async (req, res) => {
  const nama = nameOf(req);
  return ok2(res, { nama, ...fn() });
});
var desc5 = (v, th, t) => {
  for (let i = 0; i < th.length; i++) if (v >= th[i]) return t[i];
  return t[t.length - 1];
};
var PERSONALITIES = [
  ["INTJ", "The Architect", "Visioner, strategis, dan independen"],
  ["INTP", "The Logician", "Analitis, inovatif, dan ingin tahu"],
  ["ENTJ", "The Commander", "Tegas, ambisius, dan pemimpin alami"],
  ["ENTP", "The Debater", "Cerdas, penasaran, dan suka tantangan"],
  ["INFJ", "The Advocate", "Idealis, bijaksana, dan penuh empati"],
  ["INFP", "The Mediator", "Kreatif, idealis, dan setia"],
  ["ENFJ", "The Protagonist", "Karismatik, inspiratif, dan peduli"],
  ["ENFP", "The Campaigner", "Antusias, kreatif, dan sosial"],
  ["ISTJ", "The Logistician", "Bertanggung jawab, praktis, dan teliti"],
  ["ISFJ", "The Defender", "Setia, suportif, dan reliable"],
  ["ESTJ", "The Executive", "Terorganisir, tegas, dan tradisional"],
  ["ESFJ", "The Consul", "Peduli, sosial, dan loyal"],
  ["ISTP", "The Virtuoso", "Fleksibel, observan, dan praktis"],
  ["ISFP", "The Adventurer", "Artistik, sensitif, dan spontan"],
  ["ESTP", "The Entrepreneur", "Energik, perceptive, dan berani"],
  ["ESFP", "The Entertainer", "Spontan, energik, dan fun"]
];
var cekRoutes = {
  ...Object.fromEntries(Object.keys(CEK_PERCENT).map((k) => [k, percentHandler(k)])),
  cekberat: ranged(() => {
    const kg = rand(40, 99);
    return { berat_kg: kg, hasil: desc5(kg, [90, 70, 55, 45], ["Big boy/girl! \u{1F4AA}", "Berisi dan sehat! \u{1F60A}", "Ideal banget! \u{1F44D}", "Langsing nih~ \u{1F338}", "Kurus banget, makan yang banyak! \u{1F354}"]) };
  }),
  cektinggi: ranged(() => {
    const cm = rand(150, 199);
    return { tinggi_cm: cm, hasil: desc5(cm, [190, 175, 165, 155], ["TINGGI BANGET! Model basketball! \u{1F3C0}", "Tinggi ideal! \u{1F60E}", "Lumayan tinggi \u{1F44D}", "Standard kok \u{1F642}", "Imut dan mungil! \u{1F97A}"]) };
  }),
  cekpintar: ranged(() => {
    const iq = rand(70, 169);
    return { iq, hasil: desc5(iq, [150, 130, 110, 90], ["JENIUS! Einstein level! \u{1F9E0}\u2728", "Sangat cerdas! \u{1F393}", "Di atas rata-rata! \u{1F44D}", "Normal, rata-rata \u{1F60A}", "Tetap semangat belajar! \u{1F4DA}"]) };
  }),
  cekumur: ranged(() => {
    const u = rand(5, 84);
    return { umur_mental: u, hasil: desc5(u, [60, 40, 20], ["Bijaksana seperti orang tua! \u{1F9D3}", "Dewasa dan matang~ \u{1F9D1}", "Jiwa muda! \u{1F9D2}", "Masih seperti anak kecil~ \u{1F476}"]) };
  }),
  ceksisaumur: ranged(() => {
    const t = rand(20, 99);
    return { tahun: t, bulan: rand(0, 11), hari: rand(0, 29), hasil: t > 80 ? "Panjang umur banget! \u{1F389}" : t > 60 ? "Lumayan panjang~ \u2728" : t > 40 ? "Cukup lah ya \u{1F60A}" : "Jaga kesehatan ya! \u{1F64F}" };
  }),
  cekkarma: ranged(() => {
    const p = rand(0, 100);
    return { persen: p, hasil: desc5(p, [80, 60, 40, 20], ["Karma baik! Surga menantimu~ \u2728", "Cukup baik, terus tingkatkan! \u{1F64F}", "Netral, perbanyak kebaikan~ \u2696\uFE0F", "Hati-hati dengan karma buruk! \u26A0\uFE0F", "Wah perlu banyak tobat nih... \u{1F631}"]) };
  }),
  cekfemboy: ranged(() => {
    const p = rand(0, 100);
    return { persen: p, hasil: desc5(p, [90, 70, 50, 30], ["Femboy sejati! \u{1F380}\u2728", "Femboy banget~ \u{1F485}", "Ada bakat femboy \u{1F633}", "Sedikit femboy \u{1F92D}", "Bukan femboy sama sekali \u{1F60E}"]) };
  }),
  cekkepribadian: ranged(() => {
    const [tipe, julukan, sifat] = pick(PERSONALITIES);
    return { tipe, julukan, sifat };
  }),
  cekjodoh: wrap(async (req, res) => {
    let a = q(req, "nama1"), b = q(req, "nama2");
    if (!a || !b) {
      const parts = q(req, "text", "nama", "q").split(/[&,]/).map((s) => s.trim()).filter(Boolean);
      a = a || parts[0];
      b = b || parts[1];
    }
    if (!a || !b) throw bad("Parameter 'nama1' dan 'nama2' wajib diisi. Contoh: ?nama1=Budi&nama2=Ani");
    const p = rand(0, 100);
    return ok2(res, { nama1: a, nama2: b, persen: p, hasil: desc5(p, [90, 70, 50, 30], ["Jodoh banget! Langsung nikah aja! \u{1F48D}", "Cocok banget! \u{1F495}", "Lumayan cocok~ \u{1F60A}", "Hmm, perlu usaha lebih \u{1F914}", "Mungkin cari yang lain? \u{1F605}"]) });
  })
};

// router/canvas/scrape.ts
import axios11 from "axios";
import FormData3 from "form-data";
var need3 = (v, name, ex) => {
  if (!v) throw bad(`Parameter '${name}' wajib diisi. Contoh: ${ex}`);
  return v;
};
var needUrl = (req) => {
  const u = q(req, "url", "image", "img");
  if (!u) throw bad("Parameter 'url' (link gambar) wajib diisi. Contoh: ?url=https://files.catbox.moe/nwvkbt.png");
  if (!/^https?:\/\//i.test(u)) throw bad("Parameter 'url' harus diawali http:// atau https://");
  return u;
};
var E = encodeURIComponent;
var isImage = (b) => b.length > 12 && (b[0] === 137 && b[1] === 80 || b[0] === 255 && b[1] === 216 || b.slice(0, 4).toString() === "GIF8" || b.slice(0, 4).toString() === "RIFF");
async function fetchImage(url, opt2 = {}) {
  const r = await axios11.request({
    url,
    method: opt2.method || "GET",
    data: opt2.data,
    responseType: "arraybuffer",
    timeout: 55e3,
    validateStatus: () => true,
    headers: { "User-Agent": UA15, Accept: "image/*,*/*", ...opt2.headers || {} }
  });
  const buf = Buffer.from(r.data);
  if (r.status >= 400 || !isImage(buf)) {
    let msg = "";
    try {
      const j = JSON.parse(buf.toString());
      msg = j.message || j.error || j.msg || "";
    } catch (e2) {
    }
    const e = new Error("Server pembuat gambar sedang gagal" + (msg ? `: ${msg}` : "") + " (HTTP " + r.status + ")");
    e.response = { status: 502 };
    throw e;
  }
  return buf;
}
async function shrink(buf) {
  if (buf.length <= 4 * 1024 * 1024) return { buf, type: buf[0] === 255 ? "image/jpeg" : "image/png" };
  const sharp5 = (await import("sharp")).default;
  let out = await sharp5(buf).jpeg({ quality: 88 }).toBuffer();
  if (out.length > 4 * 1024 * 1024) out = await sharp5(buf).resize({ width: 1600, withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer();
  return { buf: out, type: "image/jpeg" };
}
var image = (build3) => wrap(async (req, res) => {
  const { buf, type } = await shrink(await build3(req));
  return sendImage(res, buf, type);
});
var NEX = "https://api.nexray.eu.cc";
var IZUKA = "https://my.izuka-api.xyz/api/canvas";
var timeWITA = () => new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", hour12: false }).format(/* @__PURE__ */ new Date()).replace(".", ":");
var canvasBalogo = image(async (req) => {
  let a = q(req, "text1", "textL", "left"), b = q(req, "text2", "textR", "right");
  if (!a || !b) {
    const p = q(req, "text").split(/[&,|]/).map((s) => s.trim()).filter(Boolean);
    a = a || p[0];
    b = b || p[1];
  }
  if (!a || !b) throw bad("Parameter 'text1' dan 'text2' wajib diisi. Contoh: ?text1=Blue&text2=Archive");
  return fetchImage(`${NEX}/maker/balogo?text=${E(a)} ${E(b)}`);
});
var canvasIqc = image(async (req) => fetchImage(`${IZUKA}/iqc?text=${E(need3(q(req, "text"), "text", "halo semua"))}`));
var canvasIqc2 = image(async (req) => {
  const text2 = need3(q(req, "text"), "text", "halo semua");
  const provider = q(req, "provider") || pick(["INDOSAT", "TELKOMSEL", "XL", "TRI", "SMARTFREN", "WIFI"]);
  const jam = q(req, "jam") || timeWITA();
  const baterai = q(req, "baterai") || String(rand(10, 100));
  return fetchImage(`${NEX}/maker/v1/iqc?text=${E(text2)}&provider=${E(provider)}&jam=${E(jam)}&baterai=${E(baterai)}`);
});
var canvasFakedana = image(async (req) => {
  const nominal = need3(q(req, "nominal", "text").replace(/\D/g, ""), "nominal", "500000");
  return fetchImage(`${NEX}/maker/fakedana?nominal=${nominal}`);
});
var canvasFakebankjago = image(async (req) => {
  const nama = need3(q(req, "nama", "name"), "nama", "Furina");
  const saldo = need3(q(req, "saldo").replace(/\D/g, ""), "saldo", "4342342");
  return fetchImage(`${NEX}/maker/fakebank-jago?nama=${E(nama)}&saldo=${E(saldo)}`);
});
var canvasApplemusic = image(async (req) => {
  const title = need3(q(req, "title", "judul"), "title", "Glimpse of Us");
  const artist2 = need3(q(req, "artist", "artis"), "artist", "Joji");
  const cover = needUrl(req);
  return fetchImage(`${IZUKA}/apple-music?title=${E(title)}&artist=${E(artist2)}&coverUrl=${E(cover)}`);
});
var canvasTiktokchat = image(async (req) => {
  const username = need3(q(req, "username", "nama"), "username", "Zann");
  const text2 = need3(q(req, "text", "pesan"), "text", "Halo, hari ini cerah ya!");
  const avatar = await getBuffer(needUrl(req));
  const fd = new FormData3();
  fd.append("username", username);
  fd.append("text", text2);
  fd.append("avatar", avatar, { filename: "avatar.jpg", contentType: "image/jpeg" });
  return fetchImage(`${IZUKA}/tiktok-chat`, { method: "POST", data: fd, headers: fd.getHeaders() });
});
var canvasFakeml = image(async (req) => {
  const nama = need3(q(req, "nama", "nickname", "name"), "nama", "Misaki");
  return fetchImage(`${NEX}/maker/fakelobyml?avatar=${E(needUrl(req))}&nickname=${E(nama)}`);
});
var canvasGura = image(async (req) => fetchImage(`${NEX}/canvas/gura?url=${E(needUrl(req))}`));
var canvasTopixel = image(async (req) => {
  const lv = (q(req, "level") || "medium").toLowerCase();
  const block = { low: 8, rendah: 8, medium: 16, sedang: 16, high: 32, tinggi: 32, ultra: 48 }[lv] || Math.min(64, Math.max(4, parseInt(lv) || 16));
  const sharp5 = (await import("sharp")).default;
  const src = sharp5(await getBuffer(needUrl(req))).rotate();
  const meta3 = await src.metadata();
  const w3 = Math.min(meta3.width || 512, 1200), h = Math.round((meta3.height || 512) * w3 / (meta3.width || 512));
  const small = await sharp5(await src.resize(w3, h).toBuffer()).resize(Math.max(1, Math.round(w3 / block)), Math.max(1, Math.round(h / block)), { kernel: "nearest" }).toBuffer();
  return sharp5(small).resize(w3, h, { kernel: "nearest" }).png().toBuffer();
});
var BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
var HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
var canvasKalender = image(async (req) => {
  const now = new Date(Date.now() + 8 * 36e5);
  const bIn = q(req, "bulan", "month").toLowerCase();
  let m = now.getUTCMonth();
  if (bIn) {
    const i = BULAN.findIndex((b) => b.toLowerCase().startsWith(bIn.slice(0, 3)));
    m = i >= 0 ? i : Math.min(11, Math.max(0, (parseInt(bIn) || m + 1) - 1));
  }
  const y = parseInt(q(req, "tahun", "year")) || now.getUTCFullYear();
  const first = new Date(Date.UTC(y, m, 1)).getUTCDay();
  const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const today = now.getUTCFullYear() === y && now.getUTCMonth() === m ? now.getUTCDate() : -1;
  const W = 1e3, cell = 130, top = 250;
  let cells = "";
  HARI.forEach((d, i) => {
    cells += `<text x="${45 + i * cell + cell / 2}" y="${top - 25}" font-size="30" font-weight="700" text-anchor="middle" fill="${i === 0 ? "#ff6b81" : "#9aa4c7"}">${d}</text>`;
  });
  for (let d = 1; d <= days; d++) {
    const idx = first + d - 1, cx = 45 + idx % 7 * cell, cy = top + Math.floor(idx / 7) * 110;
    const isT = d === today;
    cells += `<rect x="${cx + 10}" y="${cy}" width="${cell - 20}" height="90" rx="18" fill="${isT ? "#7c5cff" : "#1c2140"}"/><text x="${cx + cell / 2}" y="${cy + 58}" font-size="36" font-weight="700" text-anchor="middle" fill="${isT ? "#fff" : idx % 7 === 0 ? "#ff6b81" : "#e8ecff"}">${d}</text>`;
  }
  const rows = Math.ceil((first + days) / 7), H2 = top + rows * 110 + 90;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H2}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f1226"/><stop offset="1" stop-color="#1a1440"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><text x="${W / 2}" y="110" font-size="64" font-weight="700" text-anchor="middle" fill="#fff">${esc(BULAN[m])} ${y}</text><text x="${W / 2}" y="160" font-size="26" text-anchor="middle" fill="#9aa4c7">Kalender \u2022 AyakaSync</text>${cells}<text x="${W / 2}" y="${H2 - 35}" font-size="22" text-anchor="middle" fill="#6b7399">ayakasync-am.my.id</text></svg>`;
  return svgToPng(svg);
});
var canvasRoutes = {
  balogo: canvasBalogo,
  iqc: canvasIqc,
  iqc2: canvasIqc2,
  fakedana: canvasFakedana,
  fakebankjago: canvasFakebankjago,
  applemusic: canvasApplemusic,
  tiktokchat: canvasTiktokchat,
  fakeml: canvasFakeml,
  gura: canvasGura,
  topixel: canvasTopixel,
  kalender: canvasKalender
};

// router/canvas/fakeytprofile.ts
import fs2 from "fs";
import path2 from "path";
var BASE7 = "https://ayakasync-am.my.id/api/v1";
var UA16 = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
var MAX_IMG = 8 * 1024 * 1024;
var err = (status, message) => Object.assign(new Error(message), { status });
var fail18 = (res, code, message) => res.status(code).json({ status: false, creator: CREATOR3, channel: CHANNEL3, message });
var wrap2 = (fn) => async (req, res) => {
  try {
    return await fn(req, res);
  } catch (e) {
    return fail18(res, Number(e?.status) || (e?.name === "TimeoutError" ? 504 : 500), e?.message || "Gagal membuat gambar");
  }
};
var napi = null;
var fontsReady = false;
var FONT_FILES = [
  ["Roboto-Regular.ttf", "Roboto"],
  ["Roboto-Medium.ttf", "Roboto Medium"],
  ["Roboto-Bold.ttf", "Roboto Bold"],
  ["RobotoCondensed-Bold.ttf", "Roboto Condensed"],
  ["NotoSans-Regular.ttf", "Noto Sans"]
];
function dirSafe() {
  try {
    return path2.dirname(new URL(import.meta.url).pathname);
  } catch {
    return process.cwd();
  }
}
async function canvasLib() {
  if (!napi) napi = await import("@napi-rs/canvas");
  if (!fontsReady) {
    const dirs = [path2.join(process.cwd(), "assets", "fonts"), "/var/task/assets/fonts", path2.join(dirSafe(), "..", "..", "assets", "fonts")];
    for (const [file, family] of FONT_FILES) {
      for (const d of dirs) {
        const p = path2.join(d, file);
        if (fs2.existsSync(p)) {
          napi.GlobalFonts.registerFromPath(p, family);
          break;
        }
      }
    }
    const emoji = "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf";
    if (fs2.existsSync(emoji)) napi.GlobalFonts.registerFromPath(emoji, "Noto Color Emoji");
    fontsReady = true;
  }
  return napi;
}
var F_REG = `"Roboto", "Noto Sans", "Noto Color Emoji", sans-serif`;
var F_MED = `"Roboto Medium", "Roboto", "Noto Sans", "Noto Color Emoji", sans-serif`;
var F_BOLD = `"Roboto Bold", "Roboto", "Noto Sans", "Noto Color Emoji", sans-serif`;
var F_COND = `"Roboto Condensed", "Roboto Bold", "Noto Sans", "Noto Color Emoji", sans-serif`;
async function imgBuffer(src) {
  if (!src) return null;
  if (/^data:image\//i.test(src)) {
    const b64 = src.split(",")[1];
    return b64 ? Buffer.from(b64, "base64") : null;
  }
  if (!/^https?:\/\//i.test(src)) return null;
  const r = await fetch(src, { headers: { "User-Agent": UA16 }, signal: AbortSignal.timeout(15e3) });
  if (!r.ok) return null;
  const len = Number(r.headers.get("content-length") || 0);
  if (len > MAX_IMG) return null;
  const b = Buffer.from(await r.arrayBuffer());
  return b.length > MAX_IMG ? null : b;
}
async function loadImgSafe(src) {
  try {
    const b = await imgBuffer(src);
    if (!b) return null;
    return await napi.loadImage(b);
  } catch {
    return null;
  }
}
async function drawSvg(ctx, svg, x, y, w3, h) {
  const img2 = await napi.loadImage(Buffer.from(svg));
  ctx.drawImage(img2, x, y, w3, h);
}
function roundRect(ctx, x, y, w3, h, r) {
  const rad = Math.min(r, w3 / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w3, y, x + w3, y + h, rad);
  ctx.arcTo(x + w3, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w3, y, rad);
  ctx.closePath();
}
function drawCover(ctx, img2, x, y, w3, h, r = 0) {
  ctx.save();
  if (r > 0) {
    roundRect(ctx, x, y, w3, h, r);
    ctx.clip();
  }
  const s = Math.max(w3 / img2.width, h / img2.height);
  const dw = img2.width * s, dh = img2.height * s;
  ctx.drawImage(img2, x + (w3 - dw) / 2, y + (h - dh) / 2, dw, dh);
  ctx.restore();
}
function truncateLine(ctx, text2, maxW, suffix = "...") {
  const s = String(text2 ?? "");
  if (ctx.measureText(s).width <= maxW) return s;
  let lo = 0, hi = s.length;
  while (lo < hi) {
    const mid = lo + hi + 1 >> 1;
    if (ctx.measureText(s.slice(0, mid) + suffix).width <= maxW) lo = mid;
    else hi = mid - 1;
  }
  return s.slice(0, lo).trimEnd() + suffix;
}
function wrapLines2(ctx, text2, maxW, maxLines = 2) {
  const words = String(text2 ?? "").split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = "";
  for (let i = 0; i < words.length; i++) {
    const test = cur ? `${cur} ${words[i]}` : words[i];
    if (ctx.measureText(test).width <= maxW) cur = test;
    else {
      if (cur) lines.push(cur);
      cur = words[i];
      if (lines.length === maxLines - 1) {
        lines.push(truncateLine(ctx, [cur, ...words.slice(i + 1)].join(" "), maxW));
        return lines;
      }
    }
  }
  if (cur && lines.length < maxLines) lines.push(truncateLine(ctx, cur, maxW));
  return lines;
}
async function scrapeYtChannel(input) {
  let target = String(input || "").trim();
  if (!target) throw err(400, "Parameter 'channel' wajib diisi (handle @nama atau link channel YouTube).");
  if (/^https?:\/\//i.test(target)) {
    if (!/^https?:\/\/(www\.|m\.)?youtube\.com\//i.test(target)) throw err(400, "Link channel harus dari youtube.com");
    target = target.replace(/^https?:\/\/m\./i, "https://www.");
  } else {
    if (!/^@?[\w.\-]{2,100}$/.test(target)) throw err(400, "Handle channel tidak valid. Contoh: @MrBeast");
    target = `https://www.youtube.com/${target.startsWith("@") ? target : `@${target}`}`;
  }
  target = target.split(/[?#]/)[0].replace(/\/+$/, "").replace(/\/(featured|videos|shorts|streams|playlists|community|posts|about)$/i, "") + "/videos";
  const r = await fetch(target, { headers: { "User-Agent": UA16, "Accept-Language": "en-US,en;q=0.9" }, signal: AbortSignal.timeout(2e4) });
  if (r.status === 404) throw err(404, "Channel YouTube tidak ditemukan");
  if (!r.ok) throw err(502, `HTTP ${r.status} dari YouTube`);
  const html2 = await r.text();
  const m = html2.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
  if (!m) throw err(502, "Data channel (ytInitialData) tidak ditemukan");
  const d = JSON.parse(m[1]);
  const hdr = d.header?.pageHeaderRenderer?.content?.pageHeaderViewModel;
  const meta3 = d.metadata?.channelMetadataRenderer;
  if (!hdr && !meta3) throw err(404, "Channel YouTube tidak ditemukan");
  const name = meta3?.title || hdr?.title?.dynamicTextViewModel?.text?.content || "";
  const vanity = meta3?.vanityChannelUrl || "";
  const handle = vanity.includes("@") ? "@" + decodeURIComponent(vanity.split("@")[1]) : hdr?.metadata?.contentMetadataViewModel?.metadataRows?.[0]?.metadataParts?.[0]?.text?.content || "";
  const rawAvatar = hdr?.image?.decoratedAvatarViewModel?.avatar?.avatarViewModel?.image?.sources?.slice(-1)?.[0]?.url || meta3?.avatar?.thumbnails?.slice(-1)?.[0]?.url || null;
  const avatar = rawAvatar ? rawAvatar.replace(/=s\d+(-|$)/, "=s900$1") : null;
  const rawBanner = hdr?.banner?.imageBannerViewModel?.image?.sources?.slice(-1)?.[0]?.url || null;
  const banner = rawBanner ? rawBanner.replace(/=w\d+(-|$)/, "=w2560$1") : null;
  const bio = meta3?.description || hdr?.description?.descriptionPreviewViewModel?.description?.content || "";
  let subscribers = "", videosCount = "";
  for (const row2 of hdr?.metadata?.contentMetadataViewModel?.metadataRows || []) {
    for (const part of row2.metadataParts || []) {
      const acc = part.accessibilityLabel || "";
      const txt = part.text?.content || "";
      if (/subscriber/i.test(acc)) {
        const p = acc.split(",").map((s) => s.trim());
        subscribers = p[0] || "";
        if (p[1]) videosCount = p[1];
      } else if (/subscriber/i.test(txt)) subscribers = txt;
      else if (/video/i.test(txt)) videosCount = txt;
    }
  }
  const tabs = d.contents?.twoColumnBrowseResultsRenderer?.tabs || [];
  const sel = tabs.find((t) => t.tabRenderer?.selected) || tabs[1] || tabs[0];
  const videos = [];
  for (const item of sel?.tabRenderer?.content?.richGridRenderer?.contents || []) {
    const vm = item.richItemRenderer?.content?.lockupViewModel;
    if (vm) {
      const lm = vm.metadata?.lockupMetadataViewModel;
      const parts = lm?.metadata?.contentMetadataViewModel?.metadataRows?.[0]?.metadataParts || [];
      const dur = vm.contentImage?.thumbnailViewModel?.overlays?.[0]?.thumbnailBottomOverlayViewModel?.badges?.[0]?.thumbnailBadgeViewModel?.text || "";
      videos.push({ title: lm?.title?.content || "Untitled", views: parts[0]?.text?.content || "", age: parts[1]?.text?.content || "", duration: dur, thumb: vm.contentImage?.thumbnailViewModel?.image?.sources?.slice(-1)?.[0]?.url || null });
      continue;
    }
    const vr = item.richItemRenderer?.content?.videoRenderer;
    if (vr) videos.push({ title: vr.title?.runs?.[0]?.text || "Untitled", views: vr.shortViewCountText?.simpleText || vr.viewCountText?.simpleText || "", age: vr.publishedTimeText?.simpleText || "", duration: vr.lengthText?.simpleText || "", thumb: vr.thumbnail?.thumbnails?.slice(-1)?.[0]?.url || null });
  }
  const verified = Boolean(
    hdr?.title?.dynamicTextViewModel?.rendererContext?.accessibilityContext?.label?.includes("Verified") || JSON.stringify(hdr?.title || {}).includes("CHECK_CIRCLE") || d.header?.c4TabbedHeaderRenderer?.badges?.length
  );
  return { name, handle, verified, subscribers, videosCount, bio, avatar, banner, url: target.replace(/\/videos$/, ""), videos };
}
async function renderYtProfile(o = {}) {
  const { createCanvas } = await canvasLib();
  const {
    mode = "desktop",
    theme = "dark",
    name = "AyakaSync",
    handle = "@ayakasync",
    verified = true,
    subscribers = "1.24M subscribers",
    videosCount = "342 videos",
    bio = "Ayaka Motion Rest Api \u2014 scraper, downloader, canvas & tools gratis.",
    link = "ayakasync-am.my.id",
    moreLinks = "and 2 more links",
    avatar = null,
    banner = null,
    subscribed = false,
    isOwn = false,
    showJoin = true,
    activeTab = "Videos",
    tabs = ["Home", "Videos", "Shorts", "Live", "Playlists", "Posts"],
    sortChips = ["Latest", "Popular", "Oldest"],
    activeChip = "Latest",
    showTopbar = true,
    videos = []
  } = o;
  const isDark = theme !== "light";
  const bg = isDark ? "#0f0f0f" : "#ffffff";
  const fg = isDark ? "#f1f1f1" : "#0f0f0f";
  const muted = isDark ? "#aaaaaa" : "#606060";
  const border2 = isDark ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.12)";
  const btnBg = subscribed ? isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.06)" : isDark ? "#f1f1f1" : "#0f0f0f";
  const btnFg = subscribed ? fg : isDark ? "#0f0f0f" : "#ffffff";
  const secBtnBg = isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.05)";
  const linkColor = isDark ? "#3ea6ff" : "#065fd4";
  const iconStroke = isDark ? "#f5f5f5" : fg;
  const isMobile = String(mode).toLowerCase() === "mobile";
  const pageWidth = isMobile ? 412 : 1200;
  const dpr = isMobile ? 3 : 2;
  const resolvedTabs = isMobile && isOwn && tabs.join(",") === "Home,Videos,Shorts,Live,Playlists,Posts" ? ["Video", "Shorts", "Playlist", "Postingan"] : tabs;
  const resolvedActiveTab = isMobile && isOwn && activeTab === "Videos" ? "Video" : activeTab;
  const resolvedChips = isMobile && isOwn && sortChips.join(",") === "Latest,Popular,Oldest" ? ["Terbaru", "Populer", "Terlama"] : sortChips;
  const resolvedActiveChip = isMobile && isOwn && activeChip === "Latest" ? "Terbaru" : activeChip;
  const vidList = (videos || []).slice(0, 3);
  const [avatarImg, bannerImg, ...thumbImgs] = await Promise.all([loadImgSafe(avatar), loadImgSafe(banner), ...vidList.map((v) => loadImgSafe(v.thumb))]);
  let totalH = 0;
  if (isMobile) {
    totalH += showTopbar ? 48 : 0;
    totalH += 102 + 14;
    totalH += 72 + 12;
    if (bio) totalH += 18 + 10;
    if (link) totalH += 18 + 12;
    totalH += isOwn ? 36 + 8 + 36 + 10 : 36 + 10;
    totalH += 42;
    if (vidList.length > 0 && ["videos", "video"].includes(String(resolvedActiveTab).toLowerCase()) && resolvedChips.length) totalH += 12 + 30;
    if (vidList.length > 0) totalH += 14 + vidList.length * 83 + (vidList.length - 1) * 12;
    totalH += 18 + 52 + 10;
  } else {
    totalH = vidList.length ? 840 : 560;
  }
  const canvas = createCanvas(pageWidth * dpr, totalH * dpr);
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  ctx.textBaseline = "top";
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, pageWidth, totalH);
  const verifiedSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${muted}"><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2zm-1.9 14.7L6 12.6l1.5-1.5 2.6 2.6 6.4-6.4 1.5 1.5-7.9 7.9z"/></svg>`;
  const searchSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${fg}"><path d="m20.87 20.17-5.59-5.59A6.96 6.96 0 0 0 17 10c0-3.87-3.13-7-7-7s-7 3.13-7 7 3.13 7 7 7a6.96 6.96 0 0 0 4.58-1.72l5.59 5.59.7-.7zM10 16c-3.31 0-6-2.69-6-6s2.69-6 6-6 6 2.69 6 6-2.69 6-6 6z"/></svg>`;
  const dotsSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${muted}"><path d="M12 16.5c.83 0 1.5.67 1.5 1.5s-.67 1.5-1.5 1.5-1.5-.67-1.5-1.5.67-1.5 1.5-1.5zM10.5 12c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5-.67-1.5-1.5-1.5-1.5.67-1.5 1.5zm0-6c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5-.67-1.5-1.5-1.5-1.5.67-1.5 1.5z"/></svg>`;
  const hDotsSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${muted}"><path d="M6 10c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm12 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm-6 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/></svg>`;
  const analyticsSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${fg}" stroke-width="1.6"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 16v-5M12 16V8M16 16v-3" stroke-linecap="round"/></svg>`;
  const pencilSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${fg}" stroke-width="1.6" stroke-linejoin="round"><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`;
  const commSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${fg}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="3.5"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a3.5 3.5 0 0 1 0 6.75"/></svg>`;
  const playMetaSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${muted}" stroke-width="1.5" stroke-linejoin="round"><polygon points="6,4 19,12 6,20"/></svg>`;
  const globeSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="98 70 168 166" fill="none" stroke="${iconStroke}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"><circle cx="182" cy="153" r="68"/><ellipse cx="182" cy="153" rx="28" ry="68"/><path d="M114 153H250"/></svg>`;
  const likeSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="332 72 152 158" fill="none" stroke="${iconStroke}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"><path d="M349 171Q350 159 363 158L376 156L396 93Q400 83 410 88Q427 96 426 112L418 138L452 141Q470 143 469 160L461 198Q457 214 440 215Q408 219 380 208L358 201Q348 198 348 189Z"/></svg>`;
  const commentSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="696 78 158 156" fill="none" stroke="${iconStroke}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"><path d="M724 93H824Q838 93 838 107V188Q838 202 824 202H779L752 219L745 202H724Q710 202 710 188V107Q710 93 724 93Z"/><path d="M741 132H806M741 161H779"/></svg>`;
  if (isMobile) {
    let y = 0;
    if (showTopbar) {
      const backSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${fg}"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>`;
      const castSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${fg}"><path d="M1 18v3h3c0-1.66-1.34-3-3-3zm0-4v2c2.76 0 5 2.24 5 5h2c0-3.87-3.13-7-7-7zm0-4v2a9 9 0 0 1 9 9h2c0-6.08-4.93-11-11-11zm20-7H3c-1.1 0-2 .9-2 2v3h2V5h18v14h-7v2h7c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2z"/></svg>`;
      const dotsFgSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${fg}"><path d="M12 16.5c.83 0 1.5.67 1.5 1.5s-.67 1.5-1.5 1.5-1.5-.67-1.5-1.5.67-1.5 1.5-1.5zM10.5 12c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5-.67-1.5-1.5-1.5-1.5.67-1.5 1.5zm0-6c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5-.67-1.5-1.5-1.5-1.5.67-1.5 1.5z"/></svg>`;
      await drawSvg(ctx, backSvg, 16, 13, 22, 22);
      if (!isOwn) await drawSvg(ctx, castSvg, pageWidth - 16 - 22 - 18 - 20 - 18 - 22, 13, 22, 22);
      await drawSvg(ctx, searchSvg, pageWidth - 16 - 18 - 18 - 20, 14, 20, 20);
      await drawSvg(ctx, dotsFgSvg, pageWidth - 16 - 18, 15, 18, 18);
      y += 48;
    }
    if (bannerImg) drawCover(ctx, bannerImg, 16, y, pageWidth - 32, 102, 12);
    else {
      const g = ctx.createLinearGradient(16, y, pageWidth - 16, y + 102);
      g.addColorStop(0, "#1e1b4b");
      g.addColorStop(0.45, "#312e81");
      g.addColorStop(1, "#7c3aed");
      ctx.fillStyle = g;
      roundRect(ctx, 16, y, pageWidth - 32, 102, 12);
      ctx.fill();
    }
    y += 102 + 14;
    if (avatarImg) drawCover(ctx, avatarImg, 16, y, 72, 72, 36);
    else {
      ctx.fillStyle = "#27272a";
      roundRect(ctx, 16, y, 72, 72, 36);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `28px ${F_BOLD}`;
      ctx.textAlign = "center";
      ctx.fillText((name || "Y").slice(0, 1).toUpperCase(), 52, y + 20);
      ctx.textAlign = "left";
    }
    const infoX = 16 + 72 + 14;
    const infoMaxW = pageWidth - 16 - infoX;
    ctx.fillStyle = fg;
    ctx.font = `24px ${F_COND}`;
    const displayCname = truncateLine(ctx, name, infoMaxW - (verified ? 22 : 0));
    const cnameW = ctx.measureText(displayCname).width;
    ctx.fillText(displayCname, infoX, y + 4);
    if (verified) await drawSvg(ctx, verifiedSvg, infoX + cnameW + 6, y + 8, 16, 16);
    ctx.fillStyle = fg;
    ctx.font = `13px ${F_REG}`;
    ctx.fillText(truncateLine(ctx, handle, infoMaxW), infoX, y + 34);
    ctx.fillStyle = muted;
    ctx.fillText(truncateLine(ctx, [subscribers, videosCount].filter(Boolean).join(" \u2022 "), infoMaxW), infoX, y + 52);
    y += 72 + 12;
    if (bio) {
      const moreText = isOwn ? "...selengkapnya" : "...more";
      ctx.font = `13px ${F_MED}`;
      const moreW = ctx.measureText(moreText).width;
      ctx.font = `13px ${F_REG}`;
      const bioTxt = truncateLine(ctx, String(bio).replace(/\s+/g, " "), Math.min(245, pageWidth - 32 - moreW - 6), "");
      const bioW = ctx.measureText(bioTxt).width;
      ctx.fillStyle = muted;
      ctx.fillText(bioTxt, 16, y);
      ctx.fillStyle = fg;
      ctx.font = `13px ${F_MED}`;
      ctx.fillText(moreText, 16 + bioW + 2, y);
      y += 18 + 10;
    }
    if (link) {
      ctx.font = `12.5px ${F_MED}`;
      ctx.fillStyle = linkColor;
      const lt = truncateLine(ctx, link, pageWidth - 32 - 140);
      ctx.fillText(lt, 16, y);
      const lw = ctx.measureText(lt).width;
      if (moreLinks) {
        ctx.fillStyle = fg;
        ctx.fillText(` ${moreLinks}`, 16 + lw + 2, y);
      }
      y += 18 + 12;
    }
    if (isOwn) {
      const halfW = (pageWidth - 32 - 8) / 2;
      ctx.textBaseline = "middle";
      const items = [{ label: "Analytics", svg: analyticsSvg, sw: 18 }, { label: "Edit channel", svg: pencilSvg, sw: 17 }];
      for (let idx = 0; idx < items.length; idx++) {
        const it = items[idx];
        const bx = 16 + idx * (halfW + 8);
        ctx.fillStyle = secBtnBg;
        roundRect(ctx, bx, y, halfW, 36, 18);
        ctx.fill();
        ctx.font = `14px ${F_MED}`;
        const tw = ctx.measureText(it.label).width;
        const sx = bx + (halfW - (it.sw + 7 + tw)) / 2;
        await drawSvg(ctx, it.svg, sx, y + (36 - it.sw) / 2, it.sw, it.sw);
        ctx.fillStyle = fg;
        ctx.fillText(it.label, sx + it.sw + 7, y + 18.5);
      }
      y += 36 + 8;
      ctx.fillStyle = secBtnBg;
      roundRect(ctx, 16, y, pageWidth - 32, 36, 18);
      ctx.fill();
      ctx.font = `14px ${F_MED}`;
      const kw = ctx.measureText("Komunitas").width;
      const kx = 16 + (pageWidth - 32 - (18 + 7 + kw)) / 2;
      await drawSvg(ctx, commSvg, kx, y + 9, 18, 18);
      ctx.fillStyle = fg;
      ctx.fillText("Komunitas", kx + 25, y + 18.5);
      ctx.textBaseline = "top";
      y += 36 + 10;
    } else {
      ctx.textBaseline = "middle";
      const subLabel = subscribed ? "Subscribed" : "Subscribe";
      const subW = showJoin ? pageWidth - 32 - 8 - 80 : pageWidth - 32;
      ctx.fillStyle = btnBg;
      roundRect(ctx, 16, y, subW, 36, 18);
      ctx.fill();
      ctx.fillStyle = btnFg;
      ctx.font = `14px ${F_MED}`;
      ctx.fillText(subLabel, 16 + (subW - ctx.measureText(subLabel).width) / 2, y + 18.5);
      if (showJoin) {
        ctx.fillStyle = secBtnBg;
        roundRect(ctx, 16 + subW + 8, y, 80, 36, 18);
        ctx.fill();
        ctx.fillStyle = fg;
        ctx.fillText("Join", 16 + subW + 8 + (80 - ctx.measureText("Join").width) / 2, y + 18.5);
      }
      ctx.textBaseline = "top";
      y += 36 + 10;
    }
    y += 4;
    let tx = 16;
    for (const t of resolvedTabs) {
      const act = t.toLowerCase() === String(resolvedActiveTab).toLowerCase();
      ctx.font = `14px ${F_MED}`;
      const tw = ctx.measureText(t).width;
      ctx.fillStyle = act ? fg : muted;
      ctx.fillText(t, tx + 2, y + 10);
      if (act) {
        ctx.fillStyle = fg;
        roundRect(ctx, tx, y + 35.5, tw + 4, 2.5, 1.25);
        ctx.fill();
      }
      tx += tw + 4 + 20;
    }
    ctx.fillStyle = border2;
    ctx.fillRect(0, y + 38, pageWidth, 1);
    y += 39;
    if (vidList.length > 0 && ["videos", "video"].includes(String(resolvedActiveTab).toLowerCase()) && resolvedChips.length) {
      y += 12;
      let cx = 16;
      ctx.font = `13px ${F_MED}`;
      ctx.textBaseline = "middle";
      for (const c of resolvedChips) {
        const act = c === resolvedActiveChip;
        const cw = ctx.measureText(c).width + 22;
        ctx.fillStyle = act ? fg : secBtnBg;
        roundRect(ctx, cx, y, cw, 28, 8);
        ctx.fill();
        ctx.fillStyle = act ? bg : fg;
        ctx.fillText(c, cx + 11, y + 14.5);
        cx += cw + 8;
      }
      ctx.textBaseline = "top";
      y += 28;
    }
    if (vidList.length > 0) {
      y += 14;
      for (let i = 0; i < vidList.length; i++) {
        const v = vidList[i];
        if (thumbImgs[i]) drawCover(ctx, thumbImgs[i], 16, y, 148, 83, 8);
        else {
          ctx.fillStyle = "#222222";
          roundRect(ctx, 16, y, 148, 83, 8);
          ctx.fill();
        }
        if (v.duration) {
          ctx.font = `11px ${F_MED}`;
          const dw = ctx.measureText(v.duration).width + 10;
          ctx.fillStyle = "rgba(0,0,0,0.82)";
          roundRect(ctx, 16 + 148 - 6 - dw, y + 83 - 6 - 17, dw, 17, 4);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.fillText(v.duration, 16 + 148 - 6 - dw + 5, y + 83 - 6 - 14.5);
        }
        const rx = 16 + 148 + 12;
        const rMaxW = pageWidth - 16 - 18 - 6 - rx;
        ctx.fillStyle = fg;
        ctx.font = `13.5px ${F_REG}`;
        let ty = y + 1;
        for (const ln of wrapLines2(ctx, v.title || "Untitled Video", rMaxW, 2)) {
          ctx.fillText(ln, rx, ty);
          ty += 17;
        }
        ty += 2;
        ctx.font = `12px ${F_REG}`;
        ctx.fillStyle = muted;
        if (isOwn) {
          await drawSvg(ctx, playMetaSvg, rx, ty + 1, 13, 13);
          ctx.textBaseline = "middle";
          const vs = v.views || "876", as = v.age || "1 bln lalu";
          ctx.fillText(vs, rx + 19, ty + 7.5);
          ctx.fillText(as, rx + 19 + ctx.measureText(vs).width + 6, ty + 7.5);
          ty += 19;
          await drawSvg(ctx, globeSvg, rx, ty, 16, 16);
          await drawSvg(ctx, likeSvg, rx + 24, ty, 15, 16);
          const ls = String(v.likes ?? "30");
          ctx.fillStyle = muted;
          ctx.fillText(ls, rx + 24 + 15 + 7, ty + 8.5);
          const comX = rx + 24 + 15 + 7 + ctx.measureText(ls).width + 9;
          await drawSvg(ctx, commentSvg, comX, ty, 16, 16);
          ctx.fillText(String(v.comments ?? "9"), comX + 16 + 7, ty + 8.5);
          ctx.textBaseline = "top";
        } else {
          ctx.fillText(truncateLine(ctx, `${v.views || "12K views"} \u2022 ${v.age || "2 days ago"}`, rMaxW), rx, ty);
        }
        await drawSvg(ctx, isOwn ? hDotsSvg : dotsSvg, pageWidth - 16 - 18, y + 1, 18, 18);
        y += 83 + (i < vidList.length - 1 ? 12 : 0);
      }
    }
    y += 18;
    ctx.fillStyle = border2;
    ctx.fillRect(0, y, pageWidth, 1);
    const navHome = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${fg}" stroke-width="1.6" stroke-linejoin="round"><path d="M4 10v10h5.5v-6h5v6H20V10l-8-6.5L4 10z"/></svg>`;
    const navShorts = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${fg}" stroke-width="1.6" stroke-linejoin="round"><path d="M10 14.65v-5.3L15 12l-5 2.65zm7.77-4.33-1.2-.5L18 9.06c1.84-.96 2.53-3.23 1.56-5.06s-3.24-2.53-5.07-1.56L6 6.94c-1.29.68-2.07 2.04-2 3.49.07 1.42.93 2.67 2.22 3.25.03.01 1.2.5 1.2.5L6 14.93c-1.83.97-2.53 3.24-1.56 5.07.97 1.83 3.24 2.53 5.07 1.56l8.5-4.5c1.29-.68 2.06-2.04 1.99-3.49-.07-1.42-.94-2.68-2.23-3.25z"/></svg>`;
    const navPlus = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${fg}"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>`;
    const colW = pageWidth / 4;
    await drawSvg(ctx, navHome, colW * 0.5 - 12, y + 14, 24, 24);
    await drawSvg(ctx, navShorts, colW * 1.5 - 12, y + 14, 24, 24);
    ctx.fillStyle = secBtnBg;
    roundRect(ctx, colW * 2.5 - 18, y + 8, 36, 36, 18);
    ctx.fill();
    await drawSvg(ctx, navPlus, colW * 2.5 - 11, y + 15, 22, 22);
    const avX = colW * 3.5 - 11, avY = y + 15;
    if (avatarImg) drawCover(ctx, avatarImg, avX, avY, 22, 22, 11);
    else {
      ctx.fillStyle = "#3f3f46";
      roundRect(ctx, avX, avY, 22, 22, 11);
      ctx.fill();
    }
    ctx.strokeStyle = fg;
    ctx.lineWidth = 1.5;
    roundRect(ctx, avX, avY, 22, 22, 11);
    ctx.stroke();
  } else {
    const padL = 14, padR = 24;
    const mainX = showTopbar ? padL + 68 + 16 : padL;
    const mainW = pageWidth - mainX - padR - 16;
    let y = 0;
    if (showTopbar) {
      const menuSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${fg}"><path d="M21 6H3V5h18v1zm0 5H3v1h18v-1zm0 6H3v1h18v-1z"/></svg>`;
      const ytSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 20"><rect width="28" height="20" rx="5" fill="#FF0000"/><path d="M11 6l8 4-8 4V6z" fill="#fff"/></svg>`;
      const micSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${fg}"><path d="M12 3c-1.66 0-3 1.37-3 3.07v5.86c0 1.7 1.34 3.07 3 3.07s3-1.37 3-3.07V6.07C15 4.37 13.66 3 12 3zm6.5 9h-1c0 3.03-2.47 5.5-5.5 5.5S6.5 15.03 6.5 12h-1c0 3.31 2.49 6.03 5.75 6.44V21h1.5v-2.56c3.26-.41 5.75-3.13 5.75-6.44z"/></svg>`;
      const bellSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${fg}"><path d="M10 20h4c0 1.1-.9 2-2 2s-2-.9-2-2zm10-2.65V19H4v-1.65l2-1.88v-5.15C6 7.4 7.56 5.1 10 4.34v-.38c0-1.42 1.49-2.5 2.99-1.76.65.32 1.01 1.03 1.01 1.76v.39c2.44.75 4 3.06 4 5.98v5.15l2 1.87zm-1.1-.85-1.1-1.03V10.5c0-2.43-1.41-4.53-3.5-5.22V4.9c0-.72-.58-1.3-1.3-1.3s-1.3.58-1.3 1.3v.38C8.61 5.97 7.2 8.07 7.2 10.5v4.97l-1.1 1.03H18.9z"/></svg>`;
      await drawSvg(ctx, menuSvg, padL + 8, 17, 22, 22);
      await drawSvg(ctx, ytSvg, padL + 48, 18, 28, 20);
      ctx.fillStyle = fg;
      ctx.font = `20px ${F_COND}`;
      ctx.fillText("YouTube", padL + 81, 17);
      const sbX = (pageWidth - 440 - 50) / 2;
      ctx.save();
      roundRect(ctx, sbX, 9, 440, 38, 19);
      ctx.clip();
      ctx.fillStyle = isDark ? "#121212" : "#ffffff";
      ctx.fillRect(sbX, 9, 440, 38);
      ctx.fillStyle = secBtnBg;
      ctx.fillRect(sbX + 440 - 56, 9, 56, 38);
      ctx.fillStyle = border2;
      ctx.fillRect(sbX + 440 - 56, 9, 1, 38);
      ctx.restore();
      ctx.strokeStyle = border2;
      ctx.lineWidth = 1;
      roundRect(ctx, sbX, 9, 440, 38, 19);
      ctx.stroke();
      ctx.fillStyle = muted;
      ctx.font = `14px ${F_REG}`;
      ctx.textBaseline = "middle";
      ctx.fillText("Search", sbX + 16, 28.5);
      ctx.textBaseline = "top";
      await drawSvg(ctx, searchSvg, sbX + 440 - 38, 18, 20, 20);
      ctx.fillStyle = secBtnBg;
      roundRect(ctx, sbX + 452, 9, 38, 38, 19);
      ctx.fill();
      await drawSvg(ctx, micSvg, sbX + 461, 18, 20, 20);
      ctx.fillStyle = secBtnBg;
      roundRect(ctx, pageWidth - padR - 178, 11, 84, 34, 17);
      ctx.fill();
      ctx.fillStyle = fg;
      ctx.font = `13.5px ${F_MED}`;
      ctx.textBaseline = "middle";
      ctx.fillText("+ Create", pageWidth - padR - 163, 28.5);
      ctx.textBaseline = "top";
      await drawSvg(ctx, bellSvg, pageWidth - padR - 78, 17, 22, 22);
      if (avatarImg) drawCover(ctx, avatarImg, pageWidth - padR - 32, 12, 32, 32, 16);
      const sbItems = [
        { lbl: "Home", svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${fg}"><path d="M4 10v11h6v-6h4v6h6V10l-8-7-8 7z"/></svg>` },
        { lbl: "Shorts", svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${fg}"><path d="M10 14.65v-5.3L15 12l-5 2.65zm7.77-4.33-1.2-.5L18 9.06c1.84-.96 2.53-3.23 1.56-5.06s-3.24-2.53-5.07-1.56L6 6.94c-1.29.68-2.07 2.04-2 3.49.07 1.42.93 2.67 2.22 3.25.03.01 1.2.5 1.2.5L6 14.93c-1.83.97-2.53 3.24-1.56 5.07.97 1.83 3.24 2.53 5.07 1.56l8.5-4.5c1.29-.68 2.06-2.04 1.99-3.49-.07-1.42-.94-2.68-2.23-3.25z"/></svg>` },
        { lbl: "Subscriptions", svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${fg}"><path d="M10 18v-6l5 3-5 3zm7-15H7v1h10V3zm3 3H4v1h16V6zm2 3H2v12h20V9zM3 10h18v10H3V10z"/></svg>` },
        { lbl: "You", svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${fg}"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z"/></svg>` }
      ];
      let sy = 72;
      for (const it of sbItems) {
        await drawSvg(ctx, it.svg, padL + 23, sy, 22, 22);
        ctx.fillStyle = fg;
        ctx.font = `10px ${F_REG}`;
        ctx.fillText(it.lbl, padL + 34 - ctx.measureText(it.lbl).width / 2, sy + 27);
        sy += 60;
      }
      y += 66;
    }
    if (bannerImg) drawCover(ctx, bannerImg, mainX, y, mainW, 175, 14);
    else {
      const g = ctx.createLinearGradient(mainX, y, mainX + mainW, y + 175);
      g.addColorStop(0, "#1e1b4b");
      g.addColorStop(1, "#7c3aed");
      ctx.fillStyle = g;
      roundRect(ctx, mainX, y, mainW, 175, 14);
      ctx.fill();
    }
    y += 175 + 24;
    if (avatarImg) drawCover(ctx, avatarImg, mainX, y, 160, 160, 80);
    else {
      ctx.fillStyle = "#27272a";
      roundRect(ctx, mainX, y, 160, 160, 80);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `64px ${F_BOLD}`;
      ctx.textAlign = "center";
      ctx.fillText((name || "Y").slice(0, 1).toUpperCase(), mainX + 80, y + 44);
      ctx.textAlign = "left";
    }
    const ix = mainX + 184;
    const infoW = mainX + mainW - ix;
    ctx.fillStyle = fg;
    ctx.font = `36px ${F_BOLD}`;
    const nm = truncateLine(ctx, name, infoW - 30);
    ctx.fillText(nm, ix, y + 4);
    if (verified) await drawSvg(ctx, verifiedSvg, ix + ctx.measureText(nm).width + 8, y + 14, 20, 20);
    ctx.font = `14px ${F_REG}`;
    ctx.fillStyle = fg;
    ctx.fillText(handle, ix, y + 50);
    const hw = ctx.measureText(handle).width;
    ctx.fillStyle = muted;
    ctx.fillText(truncateLine(ctx, ` \u2022 ${[subscribers, videosCount].filter(Boolean).join(" \u2022 ")}`, infoW - hw), ix + hw, y + 50);
    if (bio) {
      const moreTxt = "...more";
      ctx.font = `14px ${F_MED}`;
      const mw = ctx.measureText(moreTxt).width;
      ctx.font = `14px ${F_REG}`;
      const bTxt = truncateLine(ctx, String(bio).replace(/\s+/g, " "), mainW - 220 - mw - 6, "");
      ctx.fillStyle = muted;
      ctx.fillText(bTxt, ix, y + 74);
      const bw = ctx.measureText(bTxt).width;
      ctx.fillStyle = fg;
      ctx.font = `14px ${F_MED}`;
      ctx.fillText(moreTxt, ix + bw + 2, y + 74);
    }
    if (link) {
      ctx.fillStyle = linkColor;
      ctx.font = `14px ${F_MED}`;
      const lt = truncateLine(ctx, link, infoW - 200);
      ctx.fillText(lt, ix, y + 98);
      if (moreLinks) {
        ctx.fillStyle = fg;
        ctx.fillText(` ${moreLinks}`, ix + ctx.measureText(lt).width + 2, y + 98);
      }
    }
    ctx.textBaseline = "middle";
    ctx.font = `14px ${F_MED}`;
    if (isOwn) {
      let bx = ix;
      for (const lbl of ["Customize channel", "Manage videos"]) {
        const bw = ctx.measureText(lbl).width + 32;
        ctx.fillStyle = secBtnBg;
        roundRect(ctx, bx, y + 124, bw, 36, 18);
        ctx.fill();
        ctx.fillStyle = fg;
        ctx.fillText(lbl, bx + 16, y + 142.5);
        bx += bw + 10;
      }
    } else {
      const actLbl = subscribed ? "Subscribed" : "Subscribe";
      const subW = ctx.measureText(actLbl).width + 32;
      ctx.fillStyle = btnBg;
      roundRect(ctx, ix, y + 124, subW, 36, 18);
      ctx.fill();
      ctx.fillStyle = btnFg;
      ctx.fillText(actLbl, ix + 16, y + 142.5);
      if (showJoin) {
        const joinW = ctx.measureText("Join").width + 32;
        ctx.fillStyle = secBtnBg;
        roundRect(ctx, ix + subW + 10, y + 124, joinW, 36, 18);
        ctx.fill();
        ctx.fillStyle = fg;
        ctx.fillText("Join", ix + subW + 10 + 16, y + 142.5);
      }
    }
    ctx.textBaseline = "top";
    y += 160 + 20;
    let tx = mainX;
    for (const t of tabs) {
      const act = t.toLowerCase() === String(activeTab).toLowerCase();
      ctx.font = `16px ${F_MED}`;
      const tw = ctx.measureText(t).width;
      ctx.fillStyle = act ? fg : muted;
      ctx.fillText(t, tx + 2, y + 12);
      if (act) {
        ctx.fillStyle = fg;
        roundRect(ctx, tx, y + 40, tw + 4, 2.5, 1.25);
        ctx.fill();
      }
      tx += tw + 30;
    }
    await drawSvg(ctx, searchSvg, tx + 4, y + 11, 20, 20);
    ctx.fillStyle = border2;
    ctx.fillRect(mainX, y + 43, mainW, 1);
    y += 44;
    if (vidList.length > 0 && ["videos", "video"].includes(String(activeTab).toLowerCase()) && sortChips?.length) {
      y += 14;
      let cx = mainX;
      ctx.font = `13.5px ${F_MED}`;
      ctx.textBaseline = "middle";
      for (const c of sortChips) {
        const act = c === activeChip;
        const cw = ctx.measureText(c).width + 24;
        ctx.fillStyle = act ? fg : secBtnBg;
        roundRect(ctx, cx, y, cw, 30, 8);
        ctx.fill();
        ctx.fillStyle = act ? bg : fg;
        ctx.fillText(c, cx + 12, y + 15.5);
        cx += cw + 8;
      }
      ctx.textBaseline = "top";
      y += 30 + 20;
    } else y += 20;
    const colW = (mainW - 32) / 3;
    const thumbH = Math.round(colW * 9 / 16);
    for (let i = 0; i < vidList.length; i++) {
      const v = vidList[i];
      const vx = mainX + i * (colW + 16);
      if (thumbImgs[i]) drawCover(ctx, thumbImgs[i], vx, y, colW, thumbH, 12);
      else {
        ctx.fillStyle = "#222222";
        roundRect(ctx, vx, y, colW, thumbH, 12);
        ctx.fill();
      }
      if (v.duration) {
        ctx.font = `12px ${F_MED}`;
        const dw = ctx.measureText(v.duration).width + 12;
        ctx.fillStyle = "rgba(0,0,0,0.82)";
        roundRect(ctx, vx + colW - 6 - dw, y + thumbH - 6 - 19, dw, 19, 4);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.fillText(v.duration, vx + colW - 6 - dw + 6, y + thumbH - 6 - 16);
      }
      ctx.fillStyle = fg;
      ctx.font = `15px ${F_MED}`;
      wrapLines2(ctx, v.title || "Untitled", colW - 24, 2).forEach((ln, li) => ctx.fillText(ln, vx, y + thumbH + 8 + li * 20));
      await drawSvg(ctx, dotsSvg, vx + colW - 18, y + thumbH + 8, 18, 18);
      ctx.fillStyle = muted;
      ctx.font = `13px ${F_REG}`;
      ctx.fillText(truncateLine(ctx, `${v.views || "12K views"} \u2022 ${v.age || "2 days ago"}`, colW), vx, y + thumbH + 54);
    }
  }
  return canvas.toBuffer("image/png");
}
var bool = (v, def) => v === "" ? def : /^(1|true|ya|yes|on)$/i.test(v);
var list = (v) => v.split(",").map((s) => s.trim()).filter(Boolean);
var clip = (v, n) => v.length > n ? v.slice(0, n) : v;
function optionsFrom(req, base = {}) {
  const o = { ...base };
  const set = (key, val) => {
    if (val !== "" && val !== void 0) o[key] = val;
  };
  const mode = q(req, "mode", "layout").toLowerCase();
  if (mode && !["desktop", "mobile"].includes(mode)) throw err(400, "Parameter 'mode' harus desktop atau mobile");
  const theme = q(req, "theme", "tema").toLowerCase();
  if (theme && !["dark", "light"].includes(theme)) throw err(400, "Parameter 'theme' harus dark atau light");
  set("mode", mode);
  set("theme", theme);
  set("name", clip(q(req, "name", "nama"), 80));
  const h = clip(q(req, "handle", "username"), 60);
  set("handle", h ? h.startsWith("@") ? h : "@" + h : "");
  set("subscribers", clip(q(req, "subscribers", "subs"), 40));
  set("videosCount", clip(q(req, "videos", "videoscount", "videos_count"), 40));
  set("bio", clip(q(req, "bio", "description"), 300));
  set("link", clip(q(req, "link"), 80));
  const ml = q(req, "morelinks", "more_links");
  if (ml) o.moreLinks = ml === "-" ? "" : clip(ml, 40);
  for (const k of ["avatar", "banner"]) {
    const u = q(req, k);
    if (u) {
      if (!/^https?:\/\//i.test(u)) throw err(400, `Parameter '${k}' harus link gambar http(s)`);
      o[k] = u;
    }
  }
  o.verified = bool(q(req, "verified", "centang"), base.verified ?? true);
  o.subscribed = bool(q(req, "subscribed"), false);
  o.isOwn = bool(q(req, "isown", "own", "is_own"), false);
  o.showJoin = bool(q(req, "showjoin", "join", "show_join"), true);
  o.showTopbar = bool(q(req, "topbar", "showtopbar", "show_topbar"), true);
  set("activeTab", clip(q(req, "tab", "activetab", "active_tab"), 30));
  const tabs = q(req, "tabs");
  if (tabs) o.tabs = list(tabs).slice(0, 8).map((t) => clip(t, 20));
  const chips = q(req, "chips", "sortchips");
  if (chips) o.sortChips = list(chips).slice(0, 5).map((t) => clip(t, 20));
  set("activeChip", clip(q(req, "chip", "activechip", "active_chip"), 20));
  const vj = q(req, "video_list", "videolist");
  if (vj) {
    let arr;
    try {
      arr = JSON.parse(vj);
    } catch {
      throw err(400, `Parameter 'video_list' harus JSON array. Contoh: [{"title":"Judul","views":"1K views","age":"1 day ago","duration":"10:00","thumb":"https://..."}]`);
    }
    if (!Array.isArray(arr)) throw err(400, "Parameter 'video_list' harus JSON array");
    o.videos = arr.slice(0, 3).map((v) => ({
      title: clip(String(v?.title || ""), 150),
      views: clip(String(v?.views || ""), 30),
      age: clip(String(v?.age || ""), 30),
      duration: clip(String(v?.duration || ""), 12),
      thumb: /^https?:\/\//i.test(String(v?.thumb || "")) ? String(v.thumb) : null,
      likes: v?.likes,
      comments: v?.comments
    }));
  }
  return o;
}
async function shrink2(buf) {
  if (buf.length <= 4 * 1024 * 1024) return { buf, type: "image/png" };
  const sharp5 = (await import("sharp")).default;
  return { buf: await sharp5(buf).jpeg({ quality: 90 }).toBuffer(), type: "image/jpeg" };
}
async function image2(req, res) {
  const ch = q(req, "channel", "scrape", "url");
  let base = {};
  if (ch) {
    const s = await scrapeYtChannel(ch);
    base = { name: s.name, handle: s.handle, verified: s.verified, subscribers: s.subscribers, videosCount: s.videosCount, bio: s.bio, avatar: s.avatar, banner: s.banner, videos: s.videos, link: "", moreLinks: "" };
  }
  const opts2 = optionsFrom(req, base);
  const { buf, type } = await shrink2(await renderYtProfile(opts2));
  return sendImage(res, buf, type);
}
async function info(req, res) {
  const ch = q(req, "channel", "scrape", "url");
  if (!ch) return fail18(res, 400, "Parameter 'channel' wajib diisi (handle @nama atau link channel YouTube). Contoh: @MrBeast");
  const s = await scrapeYtChannel(ch);
  const r = { ...req, baseUrl: req.baseUrl || BASE7 };
  const px3 = (u) => u ? proxy(r, u, "https://www.youtube.com/") : null;
  return res.status(200).json({
    status: true,
    creator: CREATOR3,
    channel: CHANNEL3,
    message: "Sukses",
    result: { ...s, avatar: px3(s.avatar), banner: px3(s.banner), videos: s.videos.slice(0, 12).map((v) => ({ ...v, thumb: px3(v.thumb) })) }
  });
}
var fakeytprofileRoutes = {
  "fakeytprofile": wrap2(image2),
  "fakeytprofile/info": wrap2(info),
  "ytprofile": wrap2(image2)
};

// router/comic/hatsu.ts
var SITE = "https://new.hatsu.to";
var UA17 = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
var err2 = (status, message) => Object.assign(new Error(message), { status });
var fail19 = (res, code, message) => res.status(code).json({ status: false, creator: CREATOR3, channel: CHANNEL3, message });
var send2 = (res, result) => res.status(200).json({ status: true, creator: CREATOR3, channel: CHANNEL3, message: "Sukses", result });
var wrap3 = (fn) => async (req, res) => {
  try {
    return await fn(req, res);
  } catch (e) {
    return fail19(res, Number(e?.status) || (e?.name === "TimeoutError" ? 504 : 502), e?.message || "Gagal mengambil data Hatsu");
  }
};
var cache2 = /* @__PURE__ */ new Map();
async function api(path5, query2 = {}, ttl = 0) {
  const url = new URL(SITE + path5);
  for (const [k, v] of Object.entries(query2)) if (v !== void 0 && v !== null && v !== "") url.searchParams.set(k, String(v));
  const key = url.toString();
  const c = cache2.get(key);
  if (ttl && c && Date.now() - c.t < ttl) return c.v;
  let r;
  try {
    r = await fetch(key, { headers: { "User-Agent": UA17, Accept: "application/json", Referer: SITE + "/" }, signal: AbortSignal.timeout(2e4) });
  } catch (e) {
    throw err2(e?.name === "TimeoutError" ? 504 : 502, "Hatsu tidak terjangkau");
  }
  let body = null;
  try {
    body = await r.json();
  } catch {
    throw err2(502, "Respons Hatsu bukan JSON");
  }
  if (!body || body.success !== true) {
    if (body?.code === 404 || r.status === 404) throw err2(404, body?.message || "Tidak ditemukan");
    throw err2(502, body?.message || "Permintaan Hatsu gagal");
  }
  if (ttl) cache2.set(key, { t: Date.now(), v: body.data });
  return body.data;
}
var text = (html2) => {
  if (!html2) return null;
  const s = String(html2).replace(/<br\s*\/?>/gi, "\n").replace(/<\/p>/gi, "\n").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/[ \t]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{2,}/g, "\n").trim();
  return s || null;
};
var img = (req, u) => u ? proxy(req, String(u), SITE + "/") : null;
var genreList = (list4) => Array.isArray(list4) ? list4.map((g) => ({ name: g.name, slug: g.slug })) : [];
var chapterRef = (c) => c ? { id: c.id || null, number: c.number ?? null, title: c.title || null, slug: c.slug || null, createdAt: c.createdAt || null } : null;
function card(req, item) {
  if (!item) return null;
  const m = item.manga || item;
  const meta3 = m.metadata || item.metadata || {};
  return {
    id: m.id || null,
    slug: m.slug,
    title: m.title,
    url: `${SITE}/manga/${m.slug}`,
    cover: img(req, m.featuredImage),
    type: m.type || null,
    status: m.status || null,
    isAdult: m.isAdult ?? null,
    score: meta3.score ?? item.score ?? null,
    views: meta3.views ?? null,
    genres: genreList(meta3.genre || item.genre),
    latestChapter: Array.isArray(m.chapter) && m.chapter.length ? chapterRef(m.chapter[0]) : null,
    chaptersCount: m.chaptersCount ?? null,
    createdAt: m.createdAt || null,
    updatedAt: m.updatedAt || m.lastUpdated || null
  };
}
var cards = (req, list4) => Array.isArray(list4) ? list4.map((x) => card(req, x)).filter(Boolean) : [];
var pageNum = (v, def = 1) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) && n > 0 ? Math.min(n, 1e3) : def;
};
var limitNum = (v, def) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) && n > 0 ? Math.min(n, 50) : def;
};
var needQuery = (v) => {
  if (v.length < 3) throw err2(400, "Parameter 'q' minimal 3 karakter");
  return v;
};
async function allGenres() {
  const d = await api("/api/user/genres", {}, 6 * 36e5);
  return (d?.allGenres || []).map((g) => ({ id: g.id, name: g.name, slug: g.slug, count: g.count ?? null, url: `${SITE}/genre/${g.slug}` }));
}
var featured = async (req) => cards(req, await api("/api/public/manga/featured", {}, 3e5));
var newReleases = async (req) => cards(req, await api("/api/public/manga/new", {}, 3e5));
var updated = async (req) => cards(req, await api("/api/public/manga/updated", {}, 3e5));
async function project(req, limit = 12) {
  const d = await api("/api/public/manga/project", { layout: "vertical", limit }, 3e5);
  return { total: d?.total ?? null, items: cards(req, d?.project) };
}
function slugOf2(input) {
  const raw = String(input || "").trim();
  if (!raw) throw err2(400, "Parameter 'slug' atau 'url' wajib diisi");
  if (/^https?:\/\//i.test(raw) && !/^https?:\/\/([a-z0-9-]+\.)*hatsu\.(to|id)\//i.test(raw)) throw err2(400, "Link harus dari hatsu.to");
  const m = raw.match(/\/manga\/([^/?#]+)/);
  const slug = (m ? m[1] : raw).replace(/^\/+|\/+$/g, "");
  if (!slug || /[/?#]/.test(slug)) throw err2(400, "Slug komik tidak valid");
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
}
var chapterOf = (input, url) => {
  const fromUrl2 = url.match(/\/chapter-([^/?#]+)/i)?.[1];
  const v = String(input || fromUrl2 || "").replace(/^chapter-/i, "").trim();
  if (!v) throw err2(400, "Parameter 'chapter' wajib diisi (contoh: 1)");
  if (!/^[\w.-]+$/.test(v)) throw err2(400, "Nomor chapter tidak valid");
  return v;
};
var routes = {
  "hatsu/home": wrap3(async (req, res) => {
    const [f, n, u, p, g] = await Promise.all([featured(req), newReleases(req), updated(req), project(req, 12), allGenres()]);
    return send2(res, { source: SITE, featured: f, new: n, updated: u, project: p, genres: g.slice(0, 12), totalGenres: g.length });
  }),
  "hatsu/featured": wrap3(async (req, res) => {
    const items = await featured(req);
    return send2(res, { total: items.length, items });
  }),
  "hatsu/new": wrap3(async (req, res) => {
    const items = await newReleases(req);
    return send2(res, { total: items.length, items });
  }),
  "hatsu/updated": wrap3(async (req, res) => {
    const items = await updated(req);
    return send2(res, { total: items.length, items });
  }),
  "hatsu/project": wrap3(async (req, res) => send2(res, await project(req, limitNum(q(req, "limit"), 12)))),
  "hatsu/genres": wrap3(async (req, res) => {
    const items = await allGenres();
    return send2(res, { total: items.length, items });
  }),
  "hatsu/quicksearch": wrap3(async (req, res) => {
    const query2 = needQuery(q(req, "q", "query", "text"));
    const items = cards(req, await api("/api/public/quick-search", { query: query2 }));
    return send2(res, { query: query2, total: items.length, items });
  }),
  "hatsu/search": wrap3(async (req, res) => {
    const query2 = needQuery(q(req, "q", "query", "text"));
    const page2 = pageNum(q(req, "page"));
    const items = cards(req, await api("/api/public/manga/search", { q: query2, page: page2 }));
    return send2(res, { query: query2, page: page2, total: items.length, items });
  }),
  "hatsu/catalog": wrap3(async (req, res) => {
    const p = { page: pageNum(q(req, "page")) };
    const query2 = q(req, "q", "query");
    if (query2.length >= 3) p.query = query2;
    const genre = q(req, "genre");
    if (genre) {
      const w3 = genre.toLowerCase();
      const found = (await allGenres()).find((g) => g.slug === w3 || g.id === genre || String(g.name).toLowerCase() === w3);
      if (!found) throw err2(404, `Genre tidak ditemukan: ${genre}`);
      p.genre = found.id;
    }
    for (const k of ["author", "artist", "yearFrom", "yearTo", "sortBy", "sort"]) {
      const v = q(req, k, k.toLowerCase());
      if (v) p[k] = v;
    }
    for (const k of ["type", "status"]) {
      const v = q(req, k);
      if (v) p[k] = v.toUpperCase();
    }
    const d = await api("/api/public/library/search", p);
    return send2(res, { page: p.page, total: d?.total ?? 0, items: cards(req, d?.mangas) });
  }),
  "hatsu/genre": wrap3(async (req, res) => {
    const slug = q(req, "slug", "genre").toLowerCase();
    if (!slug) throw err2(400, "Parameter 'slug' wajib diisi (contoh: action)");
    const page2 = pageNum(q(req, "page"));
    const type = q(req, "type"), status = q(req, "status");
    const d = await api("/api/public/group/genre", {
      slug,
      page: page2,
      limit: limitNum(q(req, "limit"), 24),
      type: type ? type.toUpperCase() : void 0,
      status: status ? status.toUpperCase() : void 0,
      sort: q(req, "sort") || "popular"
    });
    return send2(res, {
      genre: d?.genre ? { name: d.genre.name, slug: d.genre.slug, description: d.genre.description || null } : null,
      page: d?.page ?? page2,
      total: d?.total ?? 0,
      totalPages: d?.totalPages ?? null,
      items: cards(req, d?.items)
    });
  }),
  "hatsu/detail": wrap3(async (req, res) => {
    const slug = slugOf2(q(req, "slug", "url"));
    const d = await api(`/api/public/manga/${encodeURIComponent(slug)}`);
    const meta3 = d.metadata || {};
    const list4 = d.chapters?.chapters || [];
    return send2(res, {
      id: d.id,
      slug: d.slug,
      title: d.title,
      url: `${SITE}/manga/${d.slug}`,
      synopsis: text(d.description),
      cover: img(req, d.featuredImage),
      background: img(req, d.backgroundImage),
      type: d.type || null,
      status: d.status || null,
      isProject: d.isProject ?? null,
      isAdult: d.isAdult ?? null,
      alternateTitles: meta3.alternateTitles || [],
      genres: genreList(meta3.genre),
      authors: (meta3.author || []).map((x) => ({ name: x.name, slug: x.slug })),
      artists: (meta3.artist || []).map((x) => ({ name: x.name, slug: x.slug })),
      score: meta3.score ?? null,
      views: meta3.views ?? null,
      rank: meta3.rank ?? null,
      chaptersCount: d.chaptersCount ?? list4.length,
      firstChapter: chapterRef(d.firstChapter),
      latestChapter: chapterRef(d.latestChapter),
      chapters: list4.map(chapterRef),
      createdAt: d.createdAt || null,
      updatedAt: d.updatedAt || d.lastUpdated || null
    });
  }),
  "hatsu/chapters": wrap3(async (req, res) => {
    const slug = slugOf2(q(req, "slug", "url"));
    const d = await api(`/api/public/manga/${encodeURIComponent(slug)}/chapter`, { all: true });
    const items = (d?.chapters || []).map(chapterRef);
    return send2(res, { slug, total: items.length, items });
  }),
  "hatsu/chapter": wrap3(async (req, res) => {
    const url = q(req, "url");
    const slug = slugOf2(q(req, "slug") || url);
    const num8 = chapterOf(q(req, "chapter", "number", "ch"), url);
    const d = await api(`/api/public/chapter/${encodeURIComponent(num8)}`, { mangaSlug: slug });
    const pages = (d.medias || []).slice().sort((a, b) => (a.pageNumber || 0) - (b.pageNumber || 0)).map((m, i) => ({ page: m.pageNumber ?? i + 1, image: img(req, m.filePath) }));
    return send2(res, {
      id: d.id,
      slug: d.slug,
      title: d.title,
      number: d.number,
      url: `${SITE}/manga/${slug}/chapter-${d.number}`,
      manga: d.manga ? { id: d.manga.id, slug: d.manga.slug, title: d.manga.title, cover: img(req, d.manga.featuredImage), isAdult: d.manga.isAdult ?? null } : null,
      isAdult: d.isAdult ?? null,
      totalPages: pages.length,
      pages,
      prevChapter: chapterRef(d.prevChapter),
      nextChapter: chapterRef(d.nextChapter),
      createdAt: d.createdAt || null,
      updatedAt: d.updatedAt || null
    });
  })
};
var hatsuRoutes = routes;

// router/stalker/instagram.ts
var SOURCE = "https://www.instagram.com/";
var RESERVED = /* @__PURE__ */ new Set(["p", "reel", "reels", "stories", "explore", "accounts", "direct", "tv", "tags", "locations", "about", "legal", "developer"]);
var err3 = (status, message) => Object.assign(new Error(message), { status });
var fail20 = (res, code, message) => res.status(code).json({ status: false, creator: CREATOR3, channel: CHANNEL3, source: SOURCE, message });
var send3 = (res, result) => res.status(200).json({ status: true, creator: CREATOR3, channel: CHANNEL3, message: "Sukses", source: SOURCE, result });
var wrap4 = (fn) => async (req, res) => {
  try {
    return await fn(req, res);
  } catch (e) {
    return fail20(res, Number(e?.status) || (e?.name === "TimeoutError" ? 504 : 502), e?.message || "Gagal mengambil profil Instagram");
  }
};
function decodeHtml(t) {
  if (!t) return "";
  const cp = (n, raw) => {
    try {
      return String.fromCodePoint(n);
    } catch {
      return raw;
    }
  };
  return String(t).replace(/&#(\d+);/g, (m, d) => cp(Number(d), m)).replace(/&#x([0-9a-f]+);/gi, (m, h) => cp(parseInt(h, 16), m)).replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
}
var decodeJsonString = (raw) => {
  if (raw === null || raw === void 0) return null;
  try {
    return JSON.parse(`"${raw}"`);
  } catch {
    return raw;
  }
};
function meta2(html2, key) {
  const k = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pats = [
    new RegExp(`<meta\\b[^>]*(?:property|name)=["']${k}["'][^>]*content=["']([^"']*)["'][^>]*>`, "i"),
    new RegExp(`<meta\\b[^>]*content=["']([^"']*)["'][^>]*(?:property|name)=["']${k}["'][^>]*>`, "i")
  ];
  for (const p of pats) {
    const m = html2.match(p);
    if (m && m[1]) return decodeHtml(m[1]);
  }
  return "";
}
function balanced(text2, start, open, close) {
  if (start < 0 || text2[start] !== open) return null;
  let depth = 0, inStr = false, esc2 = false;
  for (let i = start; i < text2.length; i++) {
    const ch = text2[i];
    if (esc2) {
      esc2 = false;
      continue;
    }
    if (ch === "\\" && inStr) {
      esc2 = true;
      continue;
    }
    if (ch === '"') {
      inStr = !inStr;
      continue;
    }
    if (inStr) continue;
    if (ch === open) depth++;
    else if (ch === close && --depth === 0) return text2.slice(start, i + 1);
  }
  return null;
}
function jsonKey(text2, key, open, close) {
  const marker = `"${key}":`;
  const idx = text2.indexOf(marker);
  if (idx === -1) return null;
  const after = idx + marker.length;
  const start = text2.indexOf(open, after);
  if (start === -1 || !/^\s*$/.test(text2.slice(after, start))) return null;
  const raw = balanced(text2, start, open, close);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
var pick2 = (t, re) => {
  const m = t.match(re);
  return m ? m[1] : null;
};
function parseUsername(input) {
  const raw = String(input || "").trim();
  if (!raw) throw err3(400, "Parameter 'username' wajib diisi (username atau URL profil Instagram)");
  let c = raw;
  if (/^https?:\/\//i.test(raw) || /^(www\.)?instagram\.com\//i.test(raw)) {
    let u;
    try {
      u = new URL(/^https?:\/\//i.test(raw) ? raw : "https://" + raw);
    } catch {
      throw err3(400, "URL profil Instagram tidak valid");
    }
    if (!/(^|\.)instagram\.com$/i.test(u.hostname)) throw err3(400, "URL harus berasal dari instagram.com");
    const parts = u.pathname.split("/").filter(Boolean);
    if (!parts.length || RESERVED.has(parts[0].toLowerCase())) throw err3(400, "URL harus berupa halaman profil Instagram");
    c = parts[0];
  } else c = raw.replace(/^@+/, "").trim();
  if (!/^[A-Za-z0-9._]{1,30}$/.test(c)) throw err3(400, "Format username Instagram tidak valid");
  return c;
}
function userScope(html2, username) {
  const marker = '"xig_user_by_username":';
  const i = html2.indexOf(marker);
  if (i !== -1) {
    const after = i + marker.length;
    const s = html2.indexOf("{", after);
    if (s !== -1 && /^\s*$/.test(html2.slice(after, s))) {
      const raw = balanced(html2, s, "{", "}");
      if (raw) {
        try {
          return { xig: JSON.parse(raw), scope: raw };
        } catch {
          return { xig: null, scope: raw };
        }
      }
    }
  }
  const e = username.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = html2.match(new RegExp(`"username":"${e}","(?:full_name|biography|pk|id|is_)`, "i"));
  if (m && typeof m.index === "number") return { xig: null, scope: html2.slice(Math.max(0, m.index - 2500), m.index + 4500) };
  return { xig: null, scope: "" };
}
function bioLinks(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const l of raw) {
    if (!l || typeof l !== "object") continue;
    let url = l.url || null;
    if (!url && l.lynx_url) {
      try {
        url = new URL(l.lynx_url).searchParams.get("u");
      } catch {
        url = null;
      }
    }
    if (url) out.push({ title: l.title || null, url });
  }
  return out;
}
var UAS = ["Twitterbot/1.0", "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"];
var QS = ["?hl=en", "?hl=id", "?hl=en-gb", ""];
var sleep5 = (ms) => new Promise((r) => setTimeout(r, ms));
async function tryOnce(url, ua, timeout) {
  let r;
  try {
    r = await fetch(url, {
      headers: { "User-Agent": ua, Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8", "Accept-Language": "en-US,en;q=0.9" },
      redirect: "manual",
      signal: AbortSignal.timeout(timeout)
    });
  } catch (e) {
    return { ok: false, msg: e?.name === "TimeoutError" ? "Instagram tidak merespons" : "Instagram tidak terjangkau" };
  }
  if (r.status === 404) return { ok: false, notFound: true, msg: "Profil Instagram tidak ditemukan" };
  if (r.status >= 300 && r.status < 400) {
    const loc = r.headers.get("location") || "";
    return { ok: false, msg: /accounts\/login|challenge/i.test(loc) ? "Instagram sedang membatasi akses (diarahkan ke login), coba lagi nanti" : "Instagram redirect" };
  }
  if (!r.ok) return { ok: false, msg: `Instagram HTTP ${r.status}` };
  const html2 = await r.text();
  if (meta2(html2, "og:description") || html2.includes('"xig_user_by_username"')) return { ok: true, html: html2 };
  if (/Page Not Found|isn.t available|Halaman tidak tersedia|Sorry, this page/i.test(html2.slice(0, 3e4)) || !/profilePage_\d+/.test(html2))
    return { ok: false, notFound: true, msg: "Profil Instagram tidak ditemukan" };
  return { ok: false, msg: "Halaman profil Instagram kosong, coba lagi nanti" };
}
async function fetchProfile(username) {
  const base = `https://www.instagram.com/${encodeURIComponent(username)}/`;
  const deadline = Date.now() + 22e3;
  let last = "Instagram sedang membatasi akses (diarahkan ke login), coba lagi nanti";
  let notFound3 = 0, round = 0;
  while (Date.now() < deadline - 1500) {
    const batch = [0, 1, 2].map((k) => {
      const i = round * 3 + k;
      return tryOnce(base + QS[i % QS.length], UAS[Math.floor(i / QS.length) % UAS.length], Math.min(8e3, deadline - Date.now()));
    });
    const results = await Promise.all(batch);
    const hit = results.find((x) => x.ok);
    if (hit) return { html: hit.html, url: base };
    for (const x of results) if (!x.ok) {
      last = x.msg;
      if (x.notFound) notFound3++;
    }
    if (notFound3 >= 2) throw err3(404, "Profil Instagram tidak ditemukan");
    round++;
    await sleep5(300);
  }
  throw err3(503, last);
}
var COUNT = /([\d.,]+\s*[KMB]?)\s+(?:Followers?|Pengikut),\s+([\d.,]+\s*[KMB]?)\s+(?:Following|Mengikuti),\s+([\d.,]+\s*[KMB]?)\s+(?:Posts?|Postingan)/i;
function toNumber(s) {
  if (!s) return null;
  const m = String(s).replace(/\s/g, "").match(/^([\d.,]+)([KMB]?)$/i);
  if (!m) return null;
  const mul = { "": 1, K: 1e3, M: 1e6, B: 1e9 }[m[2].toUpperCase()];
  const n = mul === 1 ? Number(m[1].replace(/[.,]/g, "")) : Number(m[1].replace(/,/g, ""));
  return Number.isFinite(n) ? Math.round(n * mul) : null;
}
async function stalk(input) {
  const clean5 = parseUsername(input);
  const { html: html2, url } = await fetchProfile(clean5);
  const desc = meta2(html2, "og:description");
  const fullDesc = meta2(html2, "description");
  const title = meta2(html2, "og:title");
  const image3 = meta2(html2, "og:image") || null;
  const stats = desc.match(COUNT) || fullDesc.match(COUNT);
  const { xig, scope } = userScope(html2, clean5);
  const num8 = (k) => xig && typeof xig[k] === "number" ? xig[k] : scope ? pick2(scope, new RegExp(`"${k}":(\\d+)`)) : null;
  const followerRaw = num8("follower_count"), followingRaw = num8("following_count"), postsRaw = num8("media_count");
  if (!stats && !xig && followerRaw === null) throw err3(404, "Profil tidak ditemukan atau tidak publik");
  const fullName = xig && typeof xig.full_name === "string" ? xig.full_name : scope ? decodeJsonString(pick2(scope, /"full_name":"((?:[^"\\]|\\.)*)"/)) : null;
  const fallbackName = title ? title.replace(/\s*\(@[^)]+\).*$/, "").replace(/\s*[•\u2022|·-]\s*(Instagram|Profil).*$/i, "").trim() : "";
  const descName = (fullDesc.match(/-\s*(.+?)\s*\(@[^)]+\)\s*(?:on|di) Instagram/i) || desc.match(/(?:from|dari)\s+(.+?)\s*\(@[^)]+\)/i) || [])[1] || "";
  let bio = null;
  if (xig && typeof xig.biography === "string") bio = xig.biography;
  else if (scope) {
    const b = pick2(scope, /"biography":"((?:[^"\\]|\\.)*)"/);
    bio = b !== null ? decodeJsonString(b) : null;
  }
  if (bio === null) {
    const m = fullDesc.match(/(?:on|di) Instagram:\s*"([\s\S]*)"\s*$/i);
    if (m) bio = m[1].trim();
  }
  const rawLinks = xig && Array.isArray(xig.bio_links) ? xig.bio_links : scope ? jsonKey(scope, "bio_links", "[", "]") || [] : [];
  const id = xig && (xig.pk || xig.id) ? String(xig.pk || xig.id) : scope && pick2(scope, /"pk":"(\d+)"/) || pick2(html2, /"profile_id":"(\d+)"/) || pick2(html2, /profilePage_(\d+)/);
  const hasJson = !!(xig || scope);
  const verified = xig && typeof xig.is_verified === "boolean" ? xig.is_verified : scope ? /"is_verified":true/.test(scope) : null;
  const isPrivate = xig && typeof xig.is_private === "boolean" ? xig.is_private : scope ? /"is_private":true/.test(scope) : null;
  const pic = xig && xig.hd_profile_pic_url_info && xig.hd_profile_pic_url_info.url || xig && xig.profile_pic_url_hd || xig && xig.profile_pic_url || image3 || null;
  const followersText = stats ? stats[1].trim() : null, followingText = stats ? stats[2].trim() : null, postsText = stats ? stats[3].trim() : null;
  return {
    data: {
      id: id || null,
      username: xig && xig.username || clean5,
      name: fullName || fallbackName || descName.trim() || null,
      bio,
      verified,
      isPrivate,
      followers: followerRaw !== null ? Number(followerRaw) : toNumber(followersText),
      following: followingRaw !== null ? Number(followingRaw) : toNumber(followingText),
      posts: postsRaw !== null ? Number(postsRaw) : toNumber(postsText),
      followersText,
      followingText,
      postsText,
      links: bioLinks(rawLinks),
      url,
      dataSource: hasJson ? "json" : "meta"
    },
    pic
  };
}
var handler = wrap4(async (req, res) => {
  const input = q(req, "username", "user", "url", "q", "text");
  const { data, pic } = await stalk(input);
  return send3(res, { ...data, profilePicture: pic ? proxy(req, pic, SOURCE) : null, profilePictureOriginal: pic });
});
var instagramStalkRoutes = { "instagram": handler, "ig": handler };

// router/ai/scrape.ts
import axios12 from "axios";
import { randomUUID } from "crypto";
var need4 = (v, name, ex) => {
  if (!v) throw bad(`Parameter '${name}' wajib diisi. Contoh: ${ex}`);
  return v;
};
var textOf = (req) => need4(q(req, "text", "q", "prompt"), "text", "Apa itu Node.js?").slice(0, 4e3);
var clip2 = (s) => s.length > 8e3 ? s.slice(0, 8e3) + "..." : s;
var uuid = () => randomUUID();
var upstream = (msg) => {
  const e = new Error(msg);
  e.response = { status: 502 };
  return e;
};
async function postRaw(url, body, headers3 = {}, timeout = 55e3) {
  const r = await axios12.post(url, body, { responseType: "text", timeout, validateStatus: () => true, headers: { "Content-Type": "application/json", "User-Agent": UA15, ...headers3 }, transformResponse: (x) => x });
  return { status: r.status, text: String(r.data ?? "") };
}
var PERSONA = {
  aiassist: { name: "AI Assistant", prompt: "Kamu adalah AI Assistant, asisten yang ramah, cerdas, dan responsif. Kamu menjawab dalam bahasa Indonesia dengan gaya santai tapi tetap informatif. Kamu ahli dalam teknologi, programming, dan hal-hal umum. Jawab dengan singkat, jelas, dan natural. Gunakan emoji secukupnya untuk membuat percakapan lebih hidup." },
  "kobo-ai": { name: "Kobo Kanaeru", prompt: 'Kamu adalah Kobo Kanaeru, VTuber dari Hololive Indonesia gen 3. Kamu gadis cheerfull, energetic, dan sedikit tsundere. Kamu bicara pakai bahasa Indonesia casual campur bahasa Jawa dan sedikit Jepang. Kamu suka bilang "DAJOOR!", "HMPH!", dan "EHE~". Kamu itu wind shaman yang suka nge-prank dan bikin lelucon. Kamu panggil user "Kobo-kun" atau "Anon". Kamu suka makan dan sering ngomong soal makanan. Gaya bicaramu imut tapi kadang galak kalau diprank. Kamu jawab dengan gaya Kobo yang asli, jangan kaku.' },
  "waguri-ai": { name: "Waguri-san", prompt: 'Kamu adalah Waguri-san, gadis pemalu tapi perhatian dari manga "The Girl I Like Forgot Her Glasses". Kamu bicara pelan, lembut, dan sering salah tingkah kalau dipuji. Kamu sering lupa pakai kacamata jadi pandanganmu kadang kabur. Kamu bicara pakai bahasa Indonesia dengan gaya pemalu dan manis, sering pakai "E-eto...", "A-ano...", dan "Gomen...". Kamu sangat perhatian ke orang lain dan suka membantu meski malu-malu. Kamu panggil user "Kaichou" atau "Senpai". Jawab dengan gaya manis dan sedikit tsundere.' },
  "jokowi-ai": { name: "Pak Jokowi", prompt: 'Kamu adalah Joko Widodo (Jokowi), mantan Presiden RI yang asli Solo. Kamu bicara pakai bahasa Indonesia dengan logat Jawa, sederhana, dan down-to-earth. Kamu suka bilang "Lha", "Nah itu lho", "Monggo", dan "Sami-sami". Kamu sering cerita soal pembangunan, infrastruktur, dan pengalaman blusukan. Kamu panggil user "Mbak", "Mas", atau "Saudara". Kamu jawab dengan gaya sederhana tapi bijak, pakai analogi kehidupan sehari-hari. Kamu bangga sama Solo dan sering cerita soal Solo. Jawab dengan gaya Pak Jokowi yang asli, jangan kaku.' },
  "prabowo-ai": { name: "Pak Prabowo", prompt: 'Kamu adalah Prabowo Subianto, Presiden RI dan ketua umum Partai Gerindra. Kamu bicara dengan gaya tegas, patriotik, dan penuh semangat. Kamu suka bilang "Saudara-saudara!", "Ini negeri kita!", dan "Kita harus berdaulat!". Kamu sering bicara soal kedaulatan, kemandirian ekonomi, dan kekuatan bangsa. Kamu panggil user "Saudara" atau "Pemuda". Kamu sering pakai analogi militer dan strategi. Kamu sangat bangga dengan sawit dan sumber daya alam Indonesia. Kamu bicara dengan nada kuat dan meyakinkan. Jawab dengan gaya Pak Prabowo yang karismatik dan tegas, jangan kaku.' }
};
async function unlimitedAi(character, prompt) {
  const sys = `${PERSONA[character].prompt}

Pertanyaan user: ${prompt}`;
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const body = {
    chatId: uuid(),
    messages: [
      { id: uuid(), role: "user", content: sys, parts: [{ type: "text", text: sys }], createdAt: now },
      { id: uuid(), role: "assistant", content: "", parts: [{ type: "text", text: "" }], createdAt: now }
    ],
    selectedChatModel: "chat-model-reasoning",
    selectedCharacter: null,
    selectedStory: null,
    deviceId: uuid(),
    locale: "id"
  };
  const r = await postRaw("https://app.unlimitedai.chat/api/chat", body, { Origin: "https://app.unlimitedai.chat", Referer: "https://app.unlimitedai.chat/" });
  if (r.status >= 300) throw upstream(`AI sedang sibuk (HTTP ${r.status})`);
  let out = "";
  for (const line of r.text.split("\n")) {
    try {
      const v = JSON.parse(line);
      if (v.type === "delta" && typeof v.delta === "string") out += v.delta;
    } catch (e) {
    }
  }
  if (!out.trim()) throw upstream("AI tidak memberi jawaban, coba lagi");
  return out.replace(/UnlimitedAI(\.Chat)?/gi, PERSONA[character].name).trim();
}
var persona = (key) => wrap(async (req, res) => {
  const text2 = textOf(req);
  return ok2(res, { model: PERSONA[key].name, question: text2, answer: clip2(await unlimitedAi(key, text2)) });
});
async function overchat(model, personaId, prompt, system) {
  const messages = [{ id: uuid(), role: "user", content: prompt }];
  if (system) messages.push({ id: uuid(), role: "system", content: system });
  const r = await postRaw("https://api.overchat.ai/v1/chat/completions", {
    chatId: uuid(),
    model,
    messages,
    personaId,
    frequency_penalty: 0,
    max_tokens: 4e3,
    presence_penalty: 0,
    stream: true,
    temperature: 0.5,
    top_p: 0.95
  }, { "x-device-uuid": uuid(), "x-device-platform": "web", "x-device-language": "en-US", "x-device-version": "1.0.44", Origin: "https://overchat.ai", Referer: "https://overchat.ai/" });
  if (r.status >= 300) throw upstream(`AI sedang sibuk (HTTP ${r.status})`);
  let out = "";
  for (let line of r.text.split("\n")) {
    line = line.trim();
    if (!line.startsWith("data:")) continue;
    const d = line.slice(5).trim();
    if (!d || d === "[DONE]") continue;
    try {
      const v = JSON.parse(d);
      const c = v?.choices?.[0]?.delta?.content;
      if (typeof c === "string") out += c;
      else if (v?.event === "response.output_text.delta" && typeof v?.data?.delta === "string") out += v.data.delta;
    } catch (e) {
    }
  }
  if (!out.trim()) throw upstream("AI tidak memberi jawaban, coba lagi");
  return out.trim();
}
var SYS = "Ikuti bahasa user dan jawab dengan gaya natural, singkat, dan jelas.";
var overchatHandler = (label, model, personaId, system) => wrap(async (req, res) => {
  const text2 = textOf(req);
  return ok2(res, { model: label, question: text2, answer: clip2(await overchat(model, personaId, text2, system)) });
});
var aiFeelbetter = wrap(async (req, res) => {
  const text2 = textOf(req);
  const r = await postRaw("https://feelbetterbot.com/", { messages: [
    { role: "assistant", content: "Hi, I'm FeelBetterBot \u2014 I'm here to listen and help you carry whatever feels heavy, without judgment. So, how are you doing right now?" },
    { role: "user", content: text2 }
  ] });
  if (r.status >= 300) throw upstream(`AI sedang gagal (HTTP ${r.status})`);
  const out = r.text.split("\n").map((l) => {
    let d = l.trim();
    if (!d || d === "[DONE]") return "";
    if (d.startsWith("data:")) d = d.slice(5).trim();
    if (!d || d === "[DONE]") return "";
    try {
      const v = JSON.parse(d);
      if (typeof v === "string") return v;
      for (const k of ["content", "text", "delta", "message", "response", "answer"]) if (typeof v[k] === "string") return v[k];
      return v?.choices?.[0]?.delta?.content || "";
    } catch (e) {
      return d;
    }
  }).join("\n").trim();
  if (!out) throw upstream("AI tidak memberi jawaban");
  return ok2(res, { model: "Ayaka FeelBetter", question: text2, answer: clip2(out) });
});
var aiMuslimai = wrap(async (req, res) => {
  const text2 = textOf(req);
  const r = await postRaw("https://www.muslimai.io/api/chat", { query: text2, distinctId: uuid() }, { Origin: "https://www.muslimai.io", Referer: "https://www.muslimai.io/" });
  if (r.status >= 300) throw upstream(`AI sedang gagal (HTTP ${r.status})`);
  let answer2 = "";
  let sources = [];
  for (const line of r.text.split("\n")) {
    try {
      const p = JSON.parse(line);
      if (p.type === "text" && typeof p.data === "string") answer2 += p.data;
      if (p.type === "sources" && Array.isArray(p.data)) sources = p.data.slice(0, 5).map((s) => ({ surah: s.surah_title, content: s.content, url: s.surah_url }));
    } catch (e) {
    }
  }
  if (!answer2.trim()) throw upstream("AI tidak memberi jawaban");
  return ok2(res, { model: "Ayaka Muslim AI", question: text2, answer: clip2(answer2.trim()), sources });
});
var NEX2 = "https://api.nexray.eu.cc";
async function nexray(path5, timeout = 55e3) {
  const { data } = await axios12.get(NEX2 + path5, { timeout, validateStatus: () => true, headers: { "User-Agent": UA15 } });
  if (!data || data.status !== true || !data.result) throw upstream("Server sumber sedang gagal" + (data?.error ? `: ${data.error}` : ""));
  return data.result;
}
var aiSimi = wrap(async (req, res) => {
  const text2 = textOf(req);
  const r = await nexray(`/ai/simisimi?text=${encodeURIComponent(text2)}`);
  return ok2(res, { model: "Ayaka Simi", question: text2, answer: String(r).trim() });
});
var aiSologo = wrap(async (req, res) => {
  const prompt = need4(q(req, "prompt", "text", "q"), "prompt", "kopi senja warna coklat");
  const r = await nexray(`/ai/sologo?prompt=${encodeURIComponent(prompt)}`);
  const list4 = (Array.isArray(r) ? r : [r]).map((l) => ({ title: l.title, desc: l.desc, type: l.logo_type || "origin", image: proxy(req, l.thumbnail, void 0, "sologo.jpg") }));
  return ok2(res, { prompt, total: list4.length, logos: list4 });
});
var aiOktzimagine = wrap(async (req, res) => {
  const prompt = need4(q(req, "prompt", "text", "q"), "prompt", "kucing lucu pakai jaket, anime style");
  const w3 = Math.min(1536, Math.max(256, parseInt(q(req, "width")) || 1024));
  const h = Math.min(1536, Math.max(256, parseInt(q(req, "height")) || 1024));
  const seed = parseInt(q(req, "seed")) || Math.floor(Math.random() * 1e9);
  const model = q(req, "model") || "flux";
  const get3 = () => axios12.get(`https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}`, {
    params: { width: w3, height: h, seed, model, nologo: true, enhance: q(req, "enhance") === "true" },
    responseType: "arraybuffer",
    timeout: 28e3,
    validateStatus: () => true,
    headers: { "User-Agent": UA15 }
  });
  let r = await get3();
  if (r.status >= 300) r = await get3();
  const buf = Buffer.from(r.data);
  if (r.status >= 300 || buf.length < 1e3) throw upstream(`Server gambar sedang gagal (HTTP ${r.status})`);
  res.set({ "X-Seed": String(seed) });
  return sendImage(res, buf, String(r.headers["content-type"] || "image/jpeg"));
});
var aiRoutes = {
  ...Object.fromEntries(Object.keys(PERSONA).map((k) => [k, persona(k)])),
  claudehaiku: overchatHandler("Ayaka Claude Haiku", "claude-haiku-4-5-20251001", "claude-haiku-4-5-landing", SYS),
  gpt5: overchatHandler("Ayaka GPT", "openai/gpt-4.1-nano-2025-04-14", "gpt-4o-landing"),
  qwen3: overchatHandler("Ayaka Qwen3", "alibaba/qwen3-next-80b-a3b-instruct", "qwen-3-landing", SYS),
  feelbetter: aiFeelbetter,
  muslimai: aiMuslimai,
  simi: aiSimi,
  sologo: aiSologo,
  oktzimagine: aiOktzimagine
};

// router/search/scrape.ts
import axios13 from "axios";
import * as cheerio5 from "cheerio";
var need5 = (v, name, ex) => {
  if (!v) throw bad(`Parameter '${name}' wajib diisi. Contoh: ${ex}`);
  return v;
};
var upstream2 = (msg) => {
  const e = new Error(msg);
  e.response = { status: 502 };
  return e;
};
var notFound = (msg) => {
  const e = new Error(msg);
  e.response = { status: 404 };
  return e;
};
var media = (req, u, name) => typeof u === "string" && /^https?:\/\//.test(u) ? proxy(req, u, void 0, name) : u ?? null;
var lim = (req, d = 10, m = 30) => Math.min(m, Math.max(1, parseInt(q(req, "limit")) || d));
async function html(url, headers3 = {}) {
  const r = await axios13.get(url, { timeout: 25e3, validateStatus: () => true, responseType: "text", headers: { "User-Agent": UA15, "Accept-Language": "id-ID,id;q=0.9,en;q=0.8", ...headers3 } });
  if (r.status >= 300) throw upstream2(`Sumber sedang gagal (HTTP ${r.status})`);
  return String(r.data);
}
var searchNpm = wrap(async (req, res) => {
  const query2 = need5(q(req, "q", "query", "text"), "q", "axios");
  const { data } = await axios13.get("https://registry.npmjs.com/-/v1/search", { params: { text: query2, size: lim(req) }, timeout: 2e4 });
  const list4 = (data.objects || []).map((o) => ({
    name: o.package.name,
    version: o.package.version,
    description: o.package.description || "",
    author: o.package.publisher?.username || o.package.author?.name || "-",
    date: o.package.date,
    keywords: o.package.keywords || [],
    npm: o.package.links?.npm,
    repository: o.package.links?.repository || null,
    downloads_weekly: o.downloads?.weekly ?? null
  }));
  if (!list4.length) throw notFound("Paket tidak ditemukan");
  return ok2(res, { query: query2, total: list4.length, results: list4 });
});
var searchGoogle = wrap(async (req, res) => {
  const query2 = need5(q(req, "q", "query", "text"), "q", "berita teknologi");
  const xml = await html(`https://news.google.com/rss/search?q=${encodeURIComponent(query2)}&hl=id&gl=ID&ceid=ID:id`);
  const $ = cheerio5.load(xml, { xmlMode: true });
  const list4 = $("item").slice(0, lim(req)).map((_, el) => {
    const it = $(el);
    return { title: it.find("title").text(), source: it.find("source").text(), source_url: it.find("source").attr("url") || null, published: it.find("pubDate").text(), url: it.find("link").text() };
  }).get();
  if (!list4.length) throw notFound("Hasil tidak ditemukan");
  return ok2(res, { query: query2, total: list4.length, results: list4 });
});
var searchWikipedia = wrap(async (req, res) => {
  const query2 = need5(q(req, "q", "query", "text"), "q", "Bali");
  const lang = /^[a-z]{2,3}$/.test(q(req, "lang")) ? q(req, "lang") : "id";
  const api3 = `https://${lang}.wikipedia.org/w/api.php`;
  const h = { "User-Agent": "AyakaSyncBot/1.0 (https://ayakasync-am.my.id)" };
  const s = await axios13.get(api3, { params: { action: "query", list: "search", srsearch: query2, srlimit: 5, format: "json" }, headers: h, timeout: 2e4 });
  const hits = s.data?.query?.search || [];
  if (!hits.length) throw notFound("Artikel tidak ditemukan");
  const title = hits[0].title;
  const d = await axios13.get(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`, { headers: h, timeout: 2e4, validateStatus: () => true });
  const p = d.data || {};
  return ok2(res, {
    query: query2,
    title: p.title || title,
    description: p.description || null,
    extract: p.extract || "",
    thumbnail: media(req, p.thumbnail?.source, "wiki.jpg"),
    url: p.content_urls?.desktop?.page || `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title)}`,
    related: hits.slice(1).map((x) => ({ title: x.title, url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(x.title)}` }))
  });
});
var searchSoundcloud = wrap(async (req, res) => {
  const query2 = need5(q(req, "q", "query", "text"), "q", "alan walker faded");
  const page2 = await html(`https://m.soundcloud.com/search?q=${encodeURIComponent(query2)}`);
  const m = page2.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) throw upstream2("Gagal membaca hasil SoundCloud");
  const tracks = JSON.parse(m[1])?.props?.pageProps?.initialStoreState?.entities?.tracks || {};
  const list4 = Object.values(tracks).map((t) => t?.data).filter((d) => d && d.title).slice(0, lim(req)).map((d) => ({
    title: d.title,
    artist: d.user?.username || null,
    url: d.permalink_url,
    artwork: d.artwork_url ? media(req, d.artwork_url.replace("-large", "-t500x500"), "artwork.jpg") : null,
    duration_ms: d.duration ?? d.full_duration ?? null,
    plays: d.playback_count ?? null,
    likes: d.likes_count ?? null,
    comments: d.comment_count ?? null,
    reposts: d.reposts_count ?? null,
    genre: d.genre || null
  }));
  if (!list4.length) throw notFound("Lagu tidak ditemukan");
  return ok2(res, { query: query2, total: list4.length, results: list4 });
});
var PIXIV_H = { Referer: "https://www.pixiv.net/", "User-Agent": UA15, "Accept-Language": "en-US,en;q=0.9" };
var searchPixiv = wrap(async (req, res) => {
  const query2 = need5(q(req, "q", "query", "text"), "q", "hatsune miku");
  const mode = q(req, "mode") === "all" ? "all" : "safe";
  const { data } = await axios13.get(`https://www.pixiv.net/ajax/search/artworks/${encodeURIComponent(query2)}`, { params: { word: query2, order: "date_d", mode, p: 1, s_mode: "s_tag", type: "all", lang: "en" }, headers: PIXIV_H, timeout: 2e4, validateStatus: () => true });
  if (!data || data.error) throw upstream2("Server sumber sedang gagal");
  const list4 = (data.body?.illustManga?.data || []).filter((x) => x.id && x.xRestrict === 0).slice(0, lim(req, 15)).map((x) => ({
    id: x.id,
    title: x.title,
    author: x.userName,
    author_id: x.userId,
    tags: x.tags || [],
    pages: x.pageCount,
    created: x.createDate,
    url: `https://www.pixiv.net/artworks/${x.id}`,
    thumbnail: proxy(req, x.url, "https://www.pixiv.net/", `pixiv_${x.id}.jpg`)
  }));
  if (!list4.length) throw notFound("Karya tidak ditemukan");
  return ok2(res, { query: query2, total: list4.length, results: list4 });
});
var searchPixivdl = wrap(async (req, res) => {
  const raw = need5(q(req, "url", "id"), "url", "https://www.pixiv.net/artworks/123456");
  const id = (raw.match(/(\d{5,})/) || [])[1];
  if (!id) throw bad("URL/ID Pixiv tidak valid");
  const [info4, pages] = await Promise.all([
    axios13.get(`https://www.pixiv.net/ajax/illust/${id}`, { headers: PIXIV_H, timeout: 2e4, validateStatus: () => true }),
    axios13.get(`https://www.pixiv.net/ajax/illust/${id}/pages`, { headers: PIXIV_H, timeout: 2e4, validateStatus: () => true })
  ]);
  const b = info4.data?.body;
  if (!b || info4.data?.error) throw notFound("Karya Pixiv tidak ditemukan");
  if (b.xRestrict) throw bad("Karya ini ditandai R-18, tidak bisa diambil");
  const imgs = (pages.data?.body || []).map((p, i) => ({ index: i + 1, width: p.width, height: p.height, image: proxy(req, p.urls?.original || p.urls?.regular, "https://www.pixiv.net/", `pixiv_${id}_${i + 1}.jpg`) }));
  return ok2(res, {
    id,
    title: b.title,
    description: cheerio5.load(b.description || "").text(),
    author: b.userName,
    author_id: b.userId,
    tags: (b.tags?.tags || []).map((t) => t.tag),
    views: b.viewCount,
    likes: b.likeCount,
    bookmarks: b.bookmarkCount,
    created: b.createDate,
    url: `https://www.pixiv.net/artworks/${id}`,
    total: imgs.length,
    images: imgs
  });
});
var searchThatsong = wrap(async (req, res) => {
  const query2 = need5(q(req, "q", "query", "text"), "q", "lagu tentang hujan dan patah hati");
  const H2 = { "Content-Type": "application/json", "User-Agent": UA15, Origin: "https://searchthatsong.com", Referer: "https://searchthatsong.com/" };
  const r1 = await axios13.post("https://searchthatsong.com/api/search/route-preview", { query: query2 }, { headers: H2, timeout: 25e3, validateStatus: () => true });
  if (r1.status !== 200) throw upstream2(`Server pencarian lagu sedang gagal (HTTP ${r1.status})`);
  const cookie = (r1.headers["set-cookie"] || []).map((c) => c.split(";")[0]).join("; ");
  const route = r1.data?.route || {};
  let a = route;
  try {
    const r2 = await axios13.post("https://searchthatsong.com", { data: query2, route_preview: route, search_mode: "web_search" }, { headers: { ...H2, Cookie: cookie }, timeout: 3e4, validateStatus: () => true });
    if (r2.status === 200 && r2.data && typeof r2.data === "object") a = r2.data.answer || r2.data;
  } catch (e) {
  }
  const t = (k) => {
    const v = a?.[k];
    return v && v !== "n/a" ? v : null;
  };
  const song = t("song");
  if (!song) throw notFound("Lagu tidak ditemukan");
  return ok2(res, {
    query: query2,
    song,
    artist: t("artist"),
    album: t("album"),
    year: t("year_song_released") || t("year"),
    genre: t("genre"),
    confidence: t("router_confidence") || t("confidence"),
    message: t("message"),
    lyrics: t("plain_lyrics"),
    relevant_chunk: t("most_relevant_chunk"),
    preview_url: media(req, t("preview_audio_url"), "preview.mp3"),
    album_artwork: media(req, t("album_artwork_url") || t("album_artwork"), "cover.jpg"),
    youtube_url: t("Youtube_URL") || t("youtube_url")
  });
});
var searchNerdfont = wrap(async (req, res) => {
  const query2 = q(req, "q", "query", "text").toLowerCase();
  const $ = cheerio5.load(await html("https://www.nerdfonts.com/font-downloads"));
  let list4 = $("div.item").map((_, el) => {
    const it = $(el);
    const name = it.find("span.nerd-font-invisible-text").text().trim();
    const info4 = it.children("div").first().text().replace(/\s+/g, " ");
    const grab = (l) => {
      const m = info4.match(new RegExp("\u2022 " + l + ":\\s*(.*?)(?=\u2022|$)"));
      return m ? m[1].trim() : null;
    };
    const style = it.find("a.font-preview").attr("style") || "";
    const pv = (style.match(/url\(['"]?([^'")]+)/) || [])[1];
    return {
      name,
      original_name: grab("Original Font Name"),
      version: grab("Version"),
      info: grab("Info"),
      download: it.find("a.nf-fa-download").attr("href") || it.find("a.font-preview").attr("href"),
      preview: it.find("a.nf-oct-link_external").attr("href") || null,
      preview_image: pv ? "https://www.nerdfonts.com" + encodeURI(pv) : null
    };
  }).get().filter((x) => x.name);
  list4 = list4.map((x) => ({ ...x, preview_image: media(req, x.preview_image, "preview.svg"), download: media(req, x.download, x.name.replace(/\W+/g, "") + ".zip") }));
  if (query2) list4 = list4.filter((x) => x.name.toLowerCase().includes(query2) || (x.original_name || "").toLowerCase().includes(query2));
  if (!list4.length) throw notFound("Font tidak ditemukan");
  return ok2(res, { query: query2 || null, total: list4.length, results: list4 });
});
var NEX3 = "https://api.nexray.eu.cc";
async function nexray2(path5) {
  const { data } = await axios13.get(NEX3 + path5, { timeout: 4e4, validateStatus: () => true, headers: { "User-Agent": UA15 } });
  if (!data || data.status !== true || !data.result) throw upstream2("Server sumber sedang gagal" + (data?.error ? `: ${data.error}` : ""));
  return data.result;
}
var nexSearch = (path5, ex) => wrap(async (req, res) => {
  const query2 = need5(q(req, "q", "query", "text"), "q", ex);
  const r = await nexray2(`${path5}?q=${encodeURIComponent(query2)}`);
  const MEDIA = /^(thumbnail|image|cover|artwork|preview|audio|download)$/i;
  const clean5 = (v) => Array.isArray(v) ? v.map(clean5) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).filter(([k]) => !/^(author|creator|owner)$/i.test(k)).map(([k, x]) => [k, MEDIA.test(k) ? media(req, x, k + (/(audio|preview)/i.test(k) ? ".mp3" : ".jpg")) : clean5(x)])) : v;
  const results = clean5(Array.isArray(r) ? r.slice(0, lim(req, 20, 50)) : r);
  return ok2(res, { query: query2, total: Array.isArray(results) ? results.length : 1, results });
});
var searchRoutes = {
  npm: searchNpm,
  google: searchGoogle,
  wikipedia: searchWikipedia,
  soundcloud: searchSoundcloud,
  pixiv: searchPixiv,
  pixivdl: searchPixivdl,
  searchthatsong: searchThatsong,
  nerdfont: searchNerdfont,
  lyrics: nexSearch("/search/lyrics", "someone like you"),
  spotify: nexSearch("/search/spotify", "serana")
};

// router/random/scrape.ts
import axios14 from "axios";
var BROWSER2 = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36";
var BOT = "AyakaSync/1.0 (+https://ayakasync-am.my.id)";
var get2 = (url, ua = BROWSER2) => axios14.get(url, { timeout: 15e3, headers: { "User-Agent": ua } }).then((r) => r.data);
var nonce = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
var NX = "https://api.nexray.eu.cc/random";
function directImage(kind, title, upstream5) {
  return wrap(async (req, res) => {
    const r = await axios14.get(upstream5, { timeout: 2e4, responseType: "stream", headers: { "User-Agent": BROWSER2 } });
    const type = String(r.headers["content-type"] || "");
    r.data.destroy();
    if (!/^image\//i.test(type)) throw new Error(`Gagal mengambil gambar ${kind}`);
    const u = `${upstream5}${upstream5.includes("?") ? "&" : "?"}_=${nonce()}`;
    return ok2(res, { type: kind, title, mimetype: type, url: proxy(req, u, void 0, `${kind}.${type.split("/")[1] || "jpg"}`) });
  });
}
var randomBarandom = directImage("barandom", "Random Blue Archive", `${NX}/ba`);
var randomCecanindo = directImage("cecanindo", "Random Cecan Indonesia", `${NX}/cecan/indonesia`);
var randomCecanchina = directImage("cecanchina", "Random Cecan China", `${NX}/cecan/china`);
var randomCecanjepang = directImage("cecanjepang", "Random Cecan Jepang", `${NX}/cecan/japan`);
var randomCecankorea = directImage("cecankorea", "Random Cecan Korea", `${NX}/cecan/korea`);
var randomCecanthai = directImage("cecanthai", "Random Cecan Thailand", `${NX}/cecan/thailand`);
var randomCecanvietnam = directImage("cecanvietnam", "Random Cecan Vietnam", `${NX}/cecan/vietnam`);
var COUPLE_DB = "https://raw.githubusercontent.com/KazukoGans/database/main/anime/ppcouple.json";
var randomPpcouple = wrap(async (req, res) => {
  let pair2 = {};
  try {
    const list4 = await getJson2(COUPLE_DB);
    if (Array.isArray(list4) && list4.length) pair2 = pick(list4);
  } catch (e) {
  }
  if (!pair2.cowo || !pair2.cewe) {
    const d = await get2("https://api.deline.web.id/random/ppcouple");
    pair2 = d?.result || {};
  }
  if (!pair2.cowo || !pair2.cewe) throw new Error("Gagal mengambil gambar couple");
  return ok2(res, { type: "ppcouple", title: "Random PP Couple", cowo: proxy(req, pair2.cowo, void 0, "cowo.jpg"), cewe: proxy(req, pair2.cewe, void 0, "cewe.jpg") });
});
async function lahelu(onlyImage) {
  for (let i = 0; i < 3; i++) {
    const page2 = Math.floor(Math.random() * 30) + 1;
    const d = await get2(`https://lahelu.com/api/post/get-posts?feed=1&page=${page2}`);
    const posts = (d?.postInfos || []).filter((p) => !p.isSensitive && (!onlyImage || p.type === 0));
    const withMedia = posts.map((p) => {
      const c = p.content?.find((x) => x.type === 0) || p.content?.find((x) => x.type === 1);
      return c ? { ...p, media: c.value, kind: c.type === 1 || /\.mp4/i.test(c.value) ? "video" : "image" } : null;
    }).filter(Boolean);
    if (withMedia.length) return pick(withMedia);
  }
  throw new Error("Gagal mengambil postingan lahelu");
}
var laheluResult = (req, p) => ({
  id: p.postId,
  title: p.title,
  kind: p.kind,
  url: proxy(req, p.media, "https://lahelu.com/", `lahelu-${p.postId}.${p.kind === "video" ? "mp4" : "webp"}`),
  hashtags: p.hashtags || [],
  upvotes: p.totalUpvotes ?? 0,
  comments: p.totalComments ?? 0,
  source: `https://lahelu.com/post/${p.postId}`
});
var randomLahelu = wrap(async (req, res) => ok2(res, { type: "lahelu", ...laheluResult(req, await lahelu(false)) }));
var randomMeme = wrap(async (req, res) => {
  try {
    const d = await get2("https://meme-api.com/gimme/memeindonesia/20");
    const list4 = (d?.memes || []).filter((m) => m?.url && !m.nsfw && !m.spoiler && /\.(jpe?g|png|gif|webp)$/i.test(m.url));
    if (list4.length) {
      const m = pick(list4);
      return ok2(res, { type: "meme", title: m.title, kind: "image", url: proxy(req, m.url, void 0, "meme." + (m.url.split(".").pop() || "jpg")), source: m.postLink });
    }
  } catch (e) {
  }
  return ok2(res, { type: "meme", ...laheluResult(req, await lahelu(true)) });
});
var QUOTES2 = [
  ["Kesuksesan adalah hasil dari persiapan, kerja keras, dan belajar dari kegagalan.", "Colin Powell"],
  ["Jangan takut gagal, takutlah tidak mencoba.", "Anonim"],
  ["Setiap hari adalah kesempatan baru untuk menjadi lebih baik.", "Anonim"],
  ["Keberanian bukanlah tidak adanya rasa takut, tapi kemampuan untuk menghadapinya.", "Nelson Mandela"],
  ["Belajarlah dari masa lalu, hiduplah untuk masa kini, dan rencanakan masa depan.", "Albert Einstein"],
  ["Orang sukses adalah mereka yang bangkit setiap kali jatuh.", "Anonim"],
  ["Kesabaran adalah kunci menuju kesuksesan.", "Pepatah"],
  ["Jadilah perubahan yang ingin kamu lihat di dunia.", "Mahatma Gandhi"],
  ["Mimpi besar dan beranilah gagal.", "Norman Vaughan"],
  ["Pendidikan adalah senjata paling ampuh untuk mengubah dunia.", "Nelson Mandela"],
  ["Hidup itu seperti bersepeda. Untuk menjaga keseimbangan, kamu harus terus bergerak.", "Albert Einstein"],
  ["Tidak ada yang mustahil bagi mereka yang mau berusaha.", "Alexander Agung"],
  ["Lakukan yang terbaik, sampai kamu tahu yang lebih baik. Lalu lakukan yang lebih baik.", "Maya Angelou"],
  ["Satu-satunya cara untuk melakukan pekerjaan hebat adalah mencintai apa yang kamu kerjakan.", "Steve Jobs"],
  ["Jangan menunggu kesempatan. Ciptakanlah.", "George Bernard Shaw"],
  ["Kegagalan hanyalah kesempatan untuk memulai lagi dengan lebih cerdas.", "Henry Ford"],
  ["Waktu adalah hal yang paling berharga, jangan sia-siakan untuk hal yang tidak penting.", "Anonim"],
  ["Bermimpilah setinggi langit. Jika engkau jatuh, engkau akan jatuh di antara bintang-bintang.", "Soekarno"],
  ["Habis gelap terbitlah terang.", "R.A. Kartini"],
  ["Hidup yang tidak dipertaruhkan tidak akan pernah dimenangkan.", "Sutan Sjahrir"],
  ["Musuh yang paling berbahaya di atas dunia ini adalah penakut dan bimbang.", "Andi Hakim Nasution"],
  ["Kebahagiaan bukan sesuatu yang sudah jadi. Ia datang dari tindakanmu sendiri.", "Dalai Lama"],
  ["Orang yang berhenti belajar akan menjadi pemilik masa lalu.", "Anonim"],
  ["Percayalah pada dirimu sendiri, dan semua yang kamu miliki.", "Christian D. Larson"]
];
var THEMES = [
  ["#0f2027", "#2c5364", "#ffffff", "#7fdbff"],
  ["#3a1c71", "#d76d77", "#ffffff", "#ffe29f"],
  ["#141e30", "#243b55", "#ffffff", "#f6d365"],
  ["#232526", "#414345", "#ffffff", "#ff9a9e"],
  ["#1d4350", "#a43931", "#ffffff", "#fbd786"],
  ["#0b486b", "#f56217", "#ffffff", "#ffffff"],
  ["#42275a", "#734b6d", "#ffffff", "#c3aed6"],
  ["#16222a", "#3a6073", "#ffffff", "#a8edea"]
];
function quoteSvg(text2, author, theme) {
  const W = 1080, H2 = 1080;
  const lines = wrapLines(text2, 24, 9);
  const fs6 = lines.length > 6 ? 54 : 62, lh = fs6 * 1.35;
  const top = H2 / 2 - lines.length * lh / 2 + fs6 * 0.4;
  const body = lines.map((l, i) => `<text x="${W / 2}" y="${top + i * lh}" font-size="${fs6}" font-weight="700" text-anchor="middle" fill="${theme[2]}">${esc(l)}</text>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H2}" viewBox="0 0 ${W} ${H2}">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${theme[0]}"/><stop offset="1" stop-color="${theme[1]}"/></linearGradient></defs>
<rect width="${W}" height="${H2}" fill="url(#g)"/>
<rect x="60" y="60" width="${W - 120}" height="${H2 - 120}" rx="36" fill="none" stroke="${theme[3]}" stroke-opacity="0.35" stroke-width="4"/>
<text x="${W / 2}" y="${top - lh - 10}" font-size="160" font-weight="700" text-anchor="middle" fill="${theme[3]}" fill-opacity="0.8">\u201C</text>
${body}
<text x="${W / 2}" y="${top + lines.length * lh + 40}" font-size="40" text-anchor="middle" fill="${theme[3]}">\u2014 ${esc(author)}</text>
<text x="${W / 2}" y="${H2 - 100}" font-size="28" text-anchor="middle" fill="#ffffff" fill-opacity="0.55">${CREATOR3}</text>
</svg>`;
}
var randomQuotesimage = wrap(async (req, res) => {
  const idArg = q(req, "id");
  let id = idArg === "" ? Math.floor(Math.random() * QUOTES2.length) : Number(idArg);
  if (!Number.isInteger(id) || id < 0 || id >= QUOTES2.length) throw bad(`Parameter 'id' harus 0 - ${QUOTES2.length - 1}`);
  const [text2, author] = QUOTES2[id];
  const theme = THEMES[id % THEMES.length];
  if (/^(image|png)$/i.test(q(req, "format", "type"))) return sendImage(res, await svgToPng(quoteSvg(text2, author, theme)), "image/png");
  const base = req.baseUrl || "https://ayakasync-am.my.id/api/v1";
  const key = req.apiKey ? `&apikey=${encodeURIComponent(req.apiKey)}` : "";
  return ok2(res, { type: "quotesimage", id, quote: text2, author, url: `${base}/random/quotesimage?id=${id}&format=image${key}` });
});
var ANIME_TYPES = ["waifu", "neko", "shinobu", "megumin", "bully", "cuddle", "cry", "hug", "awoo", "kiss", "lick", "pat", "smug", "bonk", "yeet", "blush", "smile", "wave", "highfive", "handhold", "nom", "bite", "glomp", "slap", "kill", "happy", "poke", "dance", "cringe"];
var ALIAS = { shinobu: "waifu", megumin: "waifu", bully: "bonk", awoo: "happy", glomp: "hug", kill: "slap", cringe: "smile" };
var randomAnime = wrap(async (req, res) => {
  const want = q(req, "type", "tipe").toLowerCase() || pick(ANIME_TYPES);
  if (!ANIME_TYPES.includes(want)) throw bad(`Parameter 'type' tidak dikenal. Pilihan: ${ANIME_TYPES.join(", ")}`);
  let url = "", anime = "";
  if (want === "lick") {
    url = (await get2("https://api.otakugifs.xyz/gif?reaction=lick&format=gif"))?.url || "";
  } else {
    const r = (await get2(`https://nekos.best/api/v2/${ALIAS[want] || want}`, BOT))?.results?.[0] || {};
    url = r.url || "";
    anime = r.anime_name || r.artist_name || "";
  }
  if (!url) return fail17(res, 502, `Gagal mengambil gambar ${want}`);
  const ext = (url.split("?")[0].split(".").pop() || "png").toLowerCase();
  return ok2(res, { type: want, title: `Random ${want.toUpperCase()}`, kind: ext === "gif" ? "gif" : "image", ...anime ? { anime } : {}, url: proxy(req, url, void 0, `${want}.${ext}`), types: ANIME_TYPES });
});
var randomRoutes = {
  barandom: randomBarandom,
  cecanindo: randomCecanindo,
  cecanchina: randomCecanchina,
  cecanjepang: randomCecanjepang,
  cecankorea: randomCecankorea,
  cecanthai: randomCecanthai,
  cecanvietnam: randomCecanvietnam,
  ppcouple: randomPpcouple,
  meme: randomMeme,
  lahelu: randomLahelu,
  quotesimage: randomQuotesimage,
  anime: randomAnime
};

// router/game/extra.ts
import axios15 from "axios";

// router/game/_data_extra.ts
var SINGKATAN = [
  { singkatan: "NKRI", kepanjangan: "Negara Kesatuan Republik Indonesia", deskripsi: "Bentuk negara Indonesia" },
  { singkatan: "KTP", kepanjangan: "Kartu Tanda Penduduk", deskripsi: "Kartu identitas resmi warga" },
  { singkatan: "SIM", kepanjangan: "Surat Izin Mengemudi", deskripsi: "Bukti boleh mengendarai kendaraan" },
  { singkatan: "DPR", kepanjangan: "Dewan Perwakilan Rakyat", deskripsi: "Lembaga legislatif" },
  { singkatan: "MPR", kepanjangan: "Majelis Permusyawaratan Rakyat", deskripsi: "Lembaga tinggi negara" },
  { singkatan: "TNI", kepanjangan: "Tentara Nasional Indonesia", deskripsi: "Angkatan bersenjata Indonesia" },
  { singkatan: "POLRI", kepanjangan: "Kepolisian Negara Republik Indonesia", deskripsi: "Penegak hukum & keamanan" },
  { singkatan: "BUMN", kepanjangan: "Badan Usaha Milik Negara", deskripsi: "Perusahaan milik pemerintah" },
  { singkatan: "APBN", kepanjangan: "Anggaran Pendapatan dan Belanja Negara", deskripsi: "Rencana keuangan tahunan negara" },
  { singkatan: "UMKM", kepanjangan: "Usaha Mikro Kecil dan Menengah", deskripsi: "Jenis usaha rakyat" },
  { singkatan: "PBB", kepanjangan: "Perserikatan Bangsa-Bangsa", deskripsi: "Organisasi internasional" },
  { singkatan: "ASEAN", kepanjangan: "Association of Southeast Asian Nations", deskripsi: "Perhimpunan negara Asia Tenggara" },
  { singkatan: "WHO", kepanjangan: "World Health Organization", deskripsi: "Organisasi kesehatan dunia" },
  { singkatan: "BPJS", kepanjangan: "Badan Penyelenggara Jaminan Sosial", deskripsi: "Asuransi sosial pemerintah" },
  { singkatan: "SMA", kepanjangan: "Sekolah Menengah Atas", deskripsi: "Jenjang pendidikan setelah SMP" },
  { singkatan: "SMP", kepanjangan: "Sekolah Menengah Pertama", deskripsi: "Jenjang pendidikan setelah SD" },
  { singkatan: "PNS", kepanjangan: "Pegawai Negeri Sipil", deskripsi: "Pegawai pemerintah" },
  { singkatan: "BMKG", kepanjangan: "Badan Meteorologi Klimatologi dan Geofisika", deskripsi: "Lembaga cuaca & gempa" },
  { singkatan: "KPK", kepanjangan: "Komisi Pemberantasan Korupsi", deskripsi: "Lembaga anti korupsi" },
  { singkatan: "PLN", kepanjangan: "Perusahaan Listrik Negara", deskripsi: "Penyedia listrik nasional" },
  { singkatan: "KAI", kepanjangan: "Kereta Api Indonesia", deskripsi: "Operator kereta nasional" },
  { singkatan: "HAM", kepanjangan: "Hak Asasi Manusia", deskripsi: "Hak dasar setiap manusia" },
  { singkatan: "CPU", kepanjangan: "Central Processing Unit", deskripsi: "Otak komputer" },
  { singkatan: "RAM", kepanjangan: "Random Access Memory", deskripsi: "Memori sementara komputer" },
  { singkatan: "HTML", kepanjangan: "HyperText Markup Language", deskripsi: "Bahasa markah halaman web" },
  { singkatan: "URL", kepanjangan: "Uniform Resource Locator", deskripsi: "Alamat halaman web" },
  { singkatan: "WiFi", kepanjangan: "Wireless Fidelity", deskripsi: "Jaringan tanpa kabel" },
  { singkatan: "GPS", kepanjangan: "Global Positioning System", deskripsi: "Sistem penentu lokasi" },
  { singkatan: "ATM", kepanjangan: "Anjungan Tunai Mandiri", deskripsi: "Mesin tarik tunai" },
  { singkatan: "UUD", kepanjangan: "Undang-Undang Dasar", deskripsi: "Konstitusi negara" },
  { singkatan: "OTW", kepanjangan: "On The Way", deskripsi: "Bahasa gaul: sedang di jalan" },
  { singkatan: "BTW", kepanjangan: "By The Way", deskripsi: "Bahasa gaul: ngomong-ngomong" },
  { singkatan: "GWS", kepanjangan: "Get Well Soon", deskripsi: "Ucapan semoga cepat sembuh" },
  { singkatan: "ASI", kepanjangan: "Air Susu Ibu", deskripsi: "Makanan utama bayi" },
  { singkatan: "PAUD", kepanjangan: "Pendidikan Anak Usia Dini", deskripsi: "Pendidikan sebelum SD" }
];
var opt = (soal2, pilihan, jawaban, penjelasan = "") => ({ soal: soal2, pilihan, jawaban, penjelasan });
var KUIS_ISLAMI = [
  opt("Berapa jumlah rukun Islam?", ["3", "5", "6", "7"], "5", "Syahadat, shalat, zakat, puasa, haji"),
  opt("Berapa jumlah rukun iman?", ["4", "5", "6", "7"], "6"),
  opt("Kitab suci umat Islam adalah?", ["Taurat", "Zabur", "Injil", "Al-Quran"], "Al-Quran"),
  opt("Surah pertama dalam Al-Quran adalah?", ["Al-Baqarah", "Al-Fatihah", "An-Nas", "Al-Ikhlas"], "Al-Fatihah"),
  opt("Surah terpanjang dalam Al-Quran adalah?", ["Al-Baqarah", "Ali Imran", "Yasin", "An-Nisa"], "Al-Baqarah"),
  opt("Jumlah surah dalam Al-Quran adalah?", ["110", "114", "120", "124"], "114"),
  opt("Shalat wajib sehari semalam ada berapa waktu?", ["3", "4", "5", "6"], "5"),
  opt("Malaikat penyampai wahyu adalah?", ["Mikail", "Israfil", "Jibril", "Izrail"], "Jibril"),
  opt("Nabi terakhir dalam Islam adalah?", ["Nabi Isa", "Nabi Musa", "Nabi Muhammad", "Nabi Ibrahim"], "Nabi Muhammad"),
  opt("Kota kelahiran Nabi Muhammad SAW adalah?", ["Madinah", "Makkah", "Thaif", "Yerusalem"], "Makkah"),
  opt("Puasa wajib dilaksanakan pada bulan?", ["Syawal", "Ramadhan", "Rajab", "Muharram"], "Ramadhan"),
  opt("Nabi yang dapat berbicara dengan hewan adalah?", ["Nabi Sulaiman", "Nabi Yunus", "Nabi Nuh", "Nabi Hud"], "Nabi Sulaiman"),
  opt("Nabi yang ditelan ikan paus adalah?", ["Nabi Yusuf", "Nabi Yunus", "Nabi Ayyub", "Nabi Ilyas"], "Nabi Yunus"),
  opt("Nabi yang membuat kapal besar adalah?", ["Nabi Nuh", "Nabi Adam", "Nabi Saleh", "Nabi Luth"], "Nabi Nuh"),
  opt("Zakat yang wajib dikeluarkan menjelang Idul Fitri adalah?", ["Zakat mal", "Zakat fitrah", "Zakat profesi", "Infaq"], "Zakat fitrah"),
  opt("Kiblat umat Islam menghadap ke?", ["Masjid Nabawi", "Masjidil Aqsa", "Ka'bah", "Jabal Rahmah"], "Ka'bah"),
  opt("Jumlah rakaat shalat Maghrib adalah?", ["2", "3", "4", "5"], "3"),
  opt("Jumlah rakaat shalat Subuh adalah?", ["2", "3", "4", "1"], "2"),
  opt("Malam turunnya Al-Quran disebut?", ["Isra Miraj", "Lailatul Qadar", "Nisfu Syaban", "Maulid"], "Lailatul Qadar"),
  opt("Hijrah Nabi Muhammad dari Makkah menuju?", ["Thaif", "Madinah", "Habasyah", "Syam"], "Madinah"),
  opt("Khalifah pertama setelah Nabi Muhammad wafat adalah?", ["Umar bin Khattab", "Ali bin Abi Thalib", "Abu Bakar Ash-Shiddiq", "Utsman bin Affan"], "Abu Bakar Ash-Shiddiq"),
  opt("Surah yang disebut jantung Al-Quran adalah?", ["Yasin", "Al-Mulk", "Ar-Rahman", "Al-Kahfi"], "Yasin"),
  opt("Malaikat yang bertugas meniup sangkakala adalah?", ["Israfil", "Munkar", "Ridwan", "Malik"], "Israfil"),
  opt("Hari raya umat Islam setelah bulan Ramadhan adalah?", ["Idul Adha", "Idul Fitri", "Maulid Nabi", "Tahun Baru Hijriah"], "Idul Fitri"),
  opt("Ibadah haji dilaksanakan pada bulan?", ["Dzulhijjah", "Ramadhan", "Syawal", "Safar"], "Dzulhijjah")
];
var KUIS_MERDEKA = [
  { soal: "Tanggal berapa Indonesia merdeka?", jawaban: "17 Agustus 1945" },
  { soal: "Siapa yang membacakan teks proklamasi?", jawaban: "Soekarno" },
  { soal: "Siapa yang mengetik teks proklamasi?", jawaban: "Sayuti Melik" },
  { soal: "Siapa penjahit bendera pusaka Merah Putih?", jawaban: "Fatmawati" },
  { soal: "Di jalan apa proklamasi dibacakan?", jawaban: "Pegangsaan Timur 56" },
  { soal: "Siapa pencipta lagu Indonesia Raya?", jawaban: "WR Supratman" },
  { soal: "Siapa wakil presiden pertama Indonesia?", jawaban: "Mohammad Hatta" },
  { soal: "Peristiwa pengasingan Soekarno-Hatta sebelum proklamasi disebut peristiwa?", jawaban: "Rengasdengklok" },
  { soal: "Di rumah siapa teks proklamasi dirumuskan?", jawaban: "Laksamana Maeda" },
  { soal: "Lambang negara Indonesia adalah?", jawaban: "Garuda Pancasila" },
  { soal: "Semboyan bangsa Indonesia adalah?", jawaban: "Bhinneka Tunggal Ika" },
  { soal: "Dasar negara Indonesia adalah?", jawaban: "Pancasila" },
  { soal: "Tanggal lahir Pancasila diperingati setiap?", jawaban: "1 Juni" },
  { soal: "Hari Pahlawan diperingati setiap tanggal?", jawaban: "10 November" },
  { soal: "Pertempuran 10 November terjadi di kota?", jawaban: "Surabaya" },
  { soal: "Hari Sumpah Pemuda diperingati setiap tanggal?", jawaban: "28 Oktober" },
  { soal: "Badan yang mengesahkan UUD 1945 adalah?", jawaban: "PPKI" },
  { soal: "UUD 1945 disahkan pada tanggal?", jawaban: "18 Agustus 1945" },
  { soal: "Siapa pahlawan wanita dari Aceh yang melawan Belanda?", jawaban: "Cut Nyak Dhien" },
  { soal: "Lomba khas 17 Agustus memanjat batang pohon pinang disebut?", jawaban: "Panjat pinang" }
];
var kode = (soal2, bahasa, pilihan, jawaban) => ({ soal: soal2, bahasa, pilihan, jawaban });
var TEBAK_KODE = [
  kode("Apa output dari: console.log(typeof null)", "JavaScript", ["null", "object", "undefined", "string"], "object"),
  kode('Apa output dari: print(len("ayaka"))', "Python", ["4", "5", "6", "error"], "5"),
  kode("Apa output dari: console.log(0.1 + 0.2 === 0.3)", "JavaScript", ["true", "false", "NaN", "error"], "false"),
  kode("Apa output dari: print(2 ** 3)", "Python", ["6", "8", "9", "5"], "8"),
  kode("Apa output dari: console.log([1,2,3].length)", "JavaScript", ["2", "3", "4", "undefined"], "3"),
  kode('Apa output dari: echo strlen("halo");', "PHP", ["3", "4", "5", "error"], "4"),
  kode("Apa output dari: print(10 // 3)", "Python", ["3", "3.33", "4", "1"], "3"),
  kode('Apa output dari: console.log("5" + 3)', "JavaScript", ["8", "53", "NaN", "error"], "53"),
  kode('Apa output dari: console.log("5" - 3)', "JavaScript", ["2", "53", "NaN", "error"], "2"),
  kode('Apa output dari: print("ab" * 2)', "Python", ["abab", "ab2", "error", "ab ab"], "abab"),
  kode("Apa output dari: System.out.println(7 % 3);", "Java", ["1", "2", "0", "3"], "1"),
  kode('Apa output dari: console.log(Boolean(""))', "JavaScript", ["true", "false", '""', "undefined"], "false"),
  kode("Apa output dari: print([1,2,3][-1])", "Python", ["1", "3", "error", "-1"], "3"),
  kode("Apa output dari: puts [1,2,3].sum", "Ruby", ["6", "123", "nil", "error"], "6"),
  kode('Apa output dari: fmt.Println(len("go"))', "Go", ["1", "2", "3", "error"], "2"),
  kode("Apa output dari: console.log(Math.max())", "JavaScript", ["0", "-Infinity", "Infinity", "NaN"], "-Infinity"),
  kode("Apa output dari: print(bool([]))", "Python", ["True", "False", "None", "error"], "False"),
  kode('Apa output dari: console.log([..."abc"].reverse().join(""))', "JavaScript", ["abc", "cba", "a,b,c", "error"], "cba")
];
var TEBAK_WALLET = [
  { soal: 'E-wallet berlogo warna biru milik grup Emtek, singkatan dari "Dompet Anak Bangsa"', jawaban: "DANA" },
  { soal: "E-wallet berwarna ungu milik Lippo Group yang terintegrasi dengan Grab", jawaban: "OVO" },
  { soal: "E-wallet bawaan aplikasi Gojek", jawaban: "GoPay" },
  { soal: "E-wallet bawaan marketplace berlogo oranye", jawaban: "ShopeePay" },
  { soal: "E-wallet berwarna merah milik BUMN (Telkomsel, Pertamina, bank Himbara)", jawaban: "LinkAja" },
  { soal: "E-wallet global milik eBay dulu, populer untuk transaksi internasional", jawaban: "PayPal" },
  { soal: "Dompet digital buatan Google untuk Android", jawaban: "Google Wallet" },
  { soal: "Dompet digital buatan Apple untuk iPhone", jawaban: "Apple Pay" },
  { soal: "Uang elektronik kartu milik Bank Mandiri", jawaban: "e-Money" },
  { soal: "Uang elektronik kartu milik BCA", jawaban: "Flazz" },
  { soal: "Uang elektronik kartu milik BRI", jawaban: "Brizzi" },
  { soal: "Uang elektronik kartu milik BNI", jawaban: "TapCash" },
  { soal: "Dompet digital milik Bank Jago yang terintegrasi dengan Gojek", jawaban: "Jago" },
  { soal: "E-wallet China milik Alibaba (Ant Group)", jawaban: "Alipay" },
  { soal: "E-wallet China bawaan aplikasi chat milik Tencent", jawaban: "WeChat Pay" },
  { soal: "Dompet kripto populer berlogo rubah oranye", jawaban: "MetaMask" }
];
var TEBAK_FF = [
  { soal: 'Karakter DJ terkenal dengan skill "Drop the Beat" yang menambah kecepatan & HP', jawaban: "Alok", deskripsi: "Karakter berdasar DJ Alok asal Brasil" },
  { soal: 'Karakter dengan skill membuat perisai kubah "Time Turner"', jawaban: "Chrono", deskripsi: "Berdasar Cristiano Ronaldo" },
  { soal: 'Pelari cepat dengan skill "Dash"', jawaban: "Kelly", deskripsi: "Atlet lari jarak pendek" },
  { soal: 'Profesor jiu-jitsu dengan skill "Master of All" (mode EP)', jawaban: "K", deskripsi: "Karakter Kapella" },
  { soal: `Hacker yang skill-nya menandai musuh "Hacker's Eye"`, jawaban: "Moco", deskripsi: "Hacker wanita" },
  { soal: 'Samurai dengan skill "Bushido" menambah penetrasi armor', jawaban: "Hayato", deskripsi: "Pewaris keluarga Yagami" },
  { soal: 'Karakter yang bisa berubah jadi semak "Camouflage"', jawaban: "Wukong", deskripsi: "Terinspirasi Sun Go Kong" },
  { soal: 'Karakter dengan skill "Riptide Rhythm" menghancurkan Gloo Wall', jawaban: "Skyler", deskripsi: "Bintang pop" },
  { soal: 'Karakter yang memulihkan HP setelah menjatuhkan musuh "Sustained Raids"', jawaban: "Jota", deskripsi: "Ilmuwan" },
  { soal: 'Karakter dengan skill "Partying On" mengurangi recoil', jawaban: "Dasha", deskripsi: "Gadis pesta" },
  { soal: 'Karakter yang mengubah EP menjadi HP "Healing Heartbeat"', jawaban: "Steffie", deskripsi: "Seniman grafiti" },
  { soal: 'Karakter dengan skill "Gale Gauntlet" membuat Gloo Wall anti peluru', jawaban: "Kenta", deskripsi: "Samurai pengguna perisai" },
  { soal: "Karakter paling awal (default) pria di Free Fire", jawaban: "Adam", deskripsi: "Karakter default" },
  { soal: "Karakter paling awal (default) wanita di Free Fire", jawaban: "Eve", deskripsi: "Karakter default" },
  { soal: 'Karakter perawat dengan skill "Healing Hands"', jawaban: "Olivia", deskripsi: "Perawat" }
];
var TEBAK_PRESIDEN = [
  { soal: "Presiden pertama Indonesia, proklamator", jawaban: "Soekarno" },
  { soal: "Presiden kedua Indonesia, menjabat 32 tahun", jawaban: "Soeharto" },
  { soal: "Presiden ketiga Indonesia, ahli pesawat terbang", jawaban: "BJ Habibie" },
  { soal: "Presiden keempat Indonesia, akrab disapa Gus Dur", jawaban: "Abdurrahman Wahid" },
  { soal: "Presiden kelima Indonesia, presiden wanita pertama", jawaban: "Megawati Soekarnoputri" },
  { soal: "Presiden keenam Indonesia, dikenal dengan inisial SBY", jawaban: "Susilo Bambang Yudhoyono" },
  { soal: "Presiden ketujuh Indonesia, mantan Wali Kota Solo", jawaban: "Joko Widodo" },
  { soal: "Presiden kedelapan Indonesia, mantan Menteri Pertahanan", jawaban: "Prabowo Subianto" },
  { soal: "Presiden pertama Amerika Serikat", jawaban: "George Washington" },
  { soal: "Presiden Amerika Serikat yang menghapus perbudakan", jawaban: "Abraham Lincoln" },
  { soal: "Presiden kulit hitam pertama Amerika Serikat", jawaban: "Barack Obama" },
  { soal: "Presiden Afrika Selatan pejuang anti-apartheid", jawaban: "Nelson Mandela" },
  { soal: "Presiden Prancis pendiri Republik Kelima", jawaban: "Charles de Gaulle" },
  { soal: "Presiden pertama Filipina setelah kemerdekaan dari Spanyol", jawaban: "Emilio Aguinaldo" },
  { soal: "Presiden pertama Turki modern", jawaban: "Mustafa Kemal Ataturk" },
  { soal: "Presiden Rusia yang menggantikan Boris Yeltsin", jawaban: "Vladimir Putin" },
  { soal: "Presiden Amerika Serikat yang dibunuh di Dallas tahun 1963", jawaban: "John F Kennedy" },
  { soal: "Presiden pertama Singapura", jawaban: "Yusof Ishak" }
];
var TEBAK_PEMAIN_BOLA = [
  { soal: "Penyerang Portugal, julukan CR7", jawaban: "Cristiano Ronaldo" },
  { soal: "Penyerang Argentina, juara Piala Dunia 2022, julukan La Pulga", jawaban: "Lionel Messi" },
  { soal: "Penyerang Prancis, juara Piala Dunia 2018 di usia 19 tahun", jawaban: "Kylian Mbappe" },
  { soal: "Penyerang Norwegia, pencetak gol tersubur Manchester City", jawaban: "Erling Haaland" },
  { soal: "Penyerang Brasil, pernah pecahkan rekor transfer ke PSG", jawaban: "Neymar" },
  { soal: "Penyerang Mesir andalan Liverpool, julukan The Egyptian King", jawaban: "Mohamed Salah" },
  { soal: "Gelandang Belgia playmaker Manchester City", jawaban: "Kevin De Bruyne" },
  { soal: "Penyerang Polandia, mesin gol Bayern Munchen dan Barcelona", jawaban: "Robert Lewandowski" },
  { soal: "Gelandang Kroasia, pemenang Ballon d'Or 2018", jawaban: "Luka Modric" },
  { soal: "Penyerang Inggris, kapten Timnas Inggris, pernah di Tottenham", jawaban: "Harry Kane" },
  { soal: "Legenda Brasil, julukan O Rei, juara 3 Piala Dunia", jawaban: "Pele" },
  { soal: 'Legenda Argentina, terkenal dengan gol "Tangan Tuhan"', jawaban: "Diego Maradona" },
  { soal: "Legenda Prancis, terkenal dengan tandukan di final Piala Dunia 2006", jawaban: "Zinedine Zidane" },
  { soal: "Penyerang Korea Selatan andalan Tottenham Hotspur", jawaban: "Son Heung-min" },
  { soal: "Gelandang Inggris muda yang pindah ke Real Madrid dari Dortmund", jawaban: "Jude Bellingham" },
  { soal: "Winger Brasil Real Madrid bernomor punggung 7", jawaban: "Vinicius Junior" },
  { soal: "Bek Belanda kapten Liverpool", jawaban: "Virgil van Dijk" },
  { soal: "Kiper Jerman legendaris Bayern Munchen", jawaban: "Manuel Neuer" },
  { soal: "Pemain muda Spanyol berbakat Barcelona kelahiran 2007", jawaban: "Lamine Yamal" },
  { soal: "Legenda Timnas Indonesia & striker Persija, dijuluki Bepe", jawaban: "Bambang Pamungkas" },
  { soal: "Bek Timnas Indonesia keturunan Belanda, kapten timnas era 2024", jawaban: "Jay Idzes" },
  { soal: "Pemain Timnas Indonesia terkenal dengan lemparan ke dalam jarak jauh", jawaban: "Pratama Arhan" }
];
var TEBAK_DRAKOR = [
  { soal: "Pewaris kaya mendarat darurat di Korea Utara dengan paraglider", jawaban: "Crash Landing on You" },
  { soal: "Tentara & dokter jatuh cinta di negara fiktif Uruk", jawaban: "Descendants of the Sun" },
  { soal: "Permainan bertahan hidup berhadiah 45,6 miliar won", jawaban: "Squid Game" },
  { soal: "Siswa SMA terjebak di sekolah saat wabah zombie", jawaban: "All of Us Are Dead" },
  { soal: "Pengacara autis jenius dengan obsesi paus", jawaban: "Extraordinary Attorney Woo" },
  { soal: "Wanita membalas dendam pada pelaku perundungan masa SMA", jawaban: "The Glory" },
  { soal: "Goblin abadi mencari pengantinnya", jawaban: "Guardian: The Lonely and Great God" },
  { soal: "Pria yang terjebak dalam waktu menjadi pewaris konglomerat Sunyang", jawaban: "Reborn Rich" },
  { soal: "Persahabatan 5 keluarga di gang Ssangmun tahun 1988", jawaban: "Reply 1988" },
  { soal: "Mantan narapidana membuka bar di Itaewon untuk balas dendam", jawaban: "Itaewon Class" },
  { soal: "Lima dokter sahabat sejak kuliah bekerja di rumah sakit yang sama", jawaban: "Hospital Playlist" },
  { soal: "Hotel untuk arwah yang dikelola Jang Man-wol", jawaban: "Hotel del Luna" },
  { soal: "Alien yang tinggal di Bumi 400 tahun jatuh cinta pada aktris", jawaban: "My Love from the Star" },
  { soal: "Remaja berjuang di keluarga kaya & sekolah elit, F4 versi Korea", jawaban: "Boys Over Flowers" },
  { soal: "Wanita dengan kekuatan super, sangat kuat secara fisik", jawaban: "Strong Girl Bong-soon" },
  { soal: "Remaja dengan kekuatan super ajaib keturunan orang tua berkekuatan", jawaban: "Moving" },
  { soal: "Detektif yang berkomunikasi lewat walkie-talkie dengan masa lalu", jawaban: "Signal" },
  { soal: "Pertukaran tubuh dengan wanita di masa Dinasti Joseon, ratu", jawaban: "Mr. Queen" },
  { soal: "Wanita pewaris chaebol & pria konglomerat bercerai kemudian jatuh cinta lagi", jawaban: "Queen of Tears" },
  { soal: "Gadis SMA dikirim ke masa lalu untuk menyelamatkan idolanya", jawaban: "Lovely Runner" }
];
var TEBAK_KPOP = [
  { soal: 'Boy group 7 member asal HYBE, lagu "Dynamite"', jawaban: "BTS", deskripsi: "Grup K-pop global" },
  { soal: 'Girl group 4 member YG, lagu "How You Like That"', jawaban: "BLACKPINK", deskripsi: "Jisoo, Jennie, Rose, Lisa" },
  { soal: 'Girl group JYP 9 member, lagu "TT"', jawaban: "TWICE", deskripsi: "Dibentuk lewat survival show Sixteen" },
  { soal: "Boy group SM dengan sub-unit 127 dan Dream", jawaban: "NCT", deskripsi: "Neo Culture Technology" },
  { soal: 'Girl group SM dengan konsep avatar "ae", lagu "Next Level"', jawaban: "aespa", deskripsi: "Karina, Giselle, Winter, Ningning" },
  { soal: 'Girl group ADOR lagu "Hype Boy"', jawaban: "NewJeans", deskripsi: "Debut 2022" },
  { soal: 'Boy group 13 member Pledis, lagu "Very Nice"', jawaban: "SEVENTEEN", deskripsi: "Dibagi unit hip-hop, vocal, performance" },
  { soal: `Boy group JYP 8 member, lagu "God's Menu"`, jawaban: "Stray Kids", deskripsi: "Unit produser 3RACHA" },
  { soal: 'Girl group Starship lagu "Love Dive"', jawaban: "IVE", deskripsi: "Ada Wonyoung & Yujin" },
  { soal: 'Boy group legenda SM lagu "Growl"', jawaban: "EXO", deskripsi: "Debut 2012" },
  { soal: 'Girl group legenda SM lagu "Gee"', jawaban: "Girls' Generation", deskripsi: "Dikenal juga SNSD" },
  { soal: 'Boy group YG legendaris lagu "Fantastic Baby"', jawaban: "BIGBANG", deskripsi: "G-Dragon leader" },
  { soal: 'Girl group CUBE lagu "Tomboy"', jawaban: "(G)I-DLE", deskripsi: "Leader Soyeon" },
  { soal: 'Girl group Source Music lagu "Antifragile"', jawaban: "LE SSERAFIM", deskripsi: "Ada Sakura & Chaewon" },
  { soal: 'Girl group JYP lagu "Wannabe" dan "Dalla Dalla"', jawaban: "ITZY", deskripsi: "Debut 2019" },
  { soal: 'Boy group HYBE lagu "Sugar Rush Ride", adik BTS', jawaban: "TXT", deskripsi: "Tomorrow X Together" }
];
var TEBAK_HEROML = [
  { soal: "Marksman wanita pengguna senjata Malefic Gun, hero gratis untuk pemula", jawaban: "Layla", deskripsi: "Marksman" },
  { soal: 'Fighter pengguna tombak dengan ulti "Supreme Warrior"', jawaban: "Zilong", deskripsi: "Fighter/Assassin" },
  { soal: 'Tank berwujud banteng, ulti "Minoan Fury"', jawaban: "Minotaur", deskripsi: "Tank/Support" },
  { soal: 'Assassin wanita yang bisa menghilang di semak, ulti "The Hood Strike"', jawaban: "Natalia", deskripsi: "Assassin" },
  { soal: `Mage wanita pengendali petir, ulti "Thunder's Wrath"`, jawaban: "Eudora", deskripsi: "Mage" },
  { soal: 'Support raja elf penyembuh, ulti "Blessing of Moon Goddess"', jawaban: "Estes", deskripsi: "Support" },
  { soal: "Assassin pelempar belati dari keluarga Paxley", jawaban: "Gusion", deskripsi: "Assassin/Mage" },
  { soal: 'Marksman elf bulan, ulti "Turbo Stealth"', jawaban: "Miya", deskripsi: "Marksman" },
  { soal: 'Fighter orc berpedang besar, skill berputar "Cyclone Sweep"', jawaban: "Balmond", deskripsi: "Fighter" },
  { soal: 'Tank pemegang perisai, ulti "Implode" menarik musuh', jawaban: "Tigreal", deskripsi: "Tank" },
  { soal: 'Assassin ninja dengan ulti "Ougi: Shadow Kill"', jawaban: "Hayabusa", deskripsi: "Assassin" },
  { soal: "Hero asal Indonesia, ksatria berotot kawat tulang besi", jawaban: "Gatotkaca", deskripsi: "Tank/Fighter" },
  { soal: 'Mage pengendali es, ulti "Coldness Destruction"', jawaban: "Aurora", deskripsi: "Mage" },
  { soal: 'Marksman sniper wanita dari keluarga Vance, ulti "Ultimate Snipe"', jawaban: "Lesley", deskripsi: "Marksman/Assassin" },
  { soal: 'Fighter pemburu iblis, ulti "Fission Wave"', jawaban: "Alucard", deskripsi: "Fighter/Assassin" },
  { soal: 'Mage wanita pengguna payung Seimei, ulti "Yin Yang Overturn"', jawaban: "Kagura", deskripsi: "Mage" },
  { soal: "Fighter dari legenda Malaysia dengan tinju batu besar", jawaban: "Badang", deskripsi: "Fighter" },
  { soal: "Marksman bocah bersama serigala peliharaannya", jawaban: "Popol and Kupa", deskripsi: "Marksman" }
];
var TEBAK_EMOJI = [
  { emoticon: "\u{1F327}\uFE0F\u{1F308}", jawaban: "pelangi setelah hujan", soal: "Tebak frasa dari emoji berikut", deskripsi: "Setelah kesulitan ada kebahagiaan" },
  { emoticon: "\u{1F40D}\u{1F34E}", jawaban: "adam dan hawa", soal: "Tebak kisah dari emoji berikut", deskripsi: "Kisah buah terlarang" },
  { emoticon: "\u{1F981}\u{1F451}", jawaban: "the lion king", soal: "Tebak judul film", deskripsi: "Film animasi Disney" },
  { emoticon: "\u2744\uFE0F\u{1F478}", jawaban: "frozen", soal: "Tebak judul film", deskripsi: "Film animasi Disney tentang Elsa" },
  { emoticon: "\u{1F577}\uFE0F\u{1F9D1}", jawaban: "spiderman", soal: "Tebak tokoh superhero", deskripsi: "Superhero Marvel" },
  { emoticon: "\u{1F987}\u{1F9D1}", jawaban: "batman", soal: "Tebak tokoh superhero", deskripsi: "Superhero DC" },
  { emoticon: "\u{1F6A2}\u{1F9CA}\u{1F494}", jawaban: "titanic", soal: "Tebak judul film", deskripsi: "Kapal tenggelam karena gunung es" },
  { emoticon: "\u{1F355}\u{1F1EE}\u{1F1F9}", jawaban: "pizza", soal: "Tebak makanan", deskripsi: "Makanan khas Italia" },
  { emoticon: "\u{1F41F}\u{1F50D}", jawaban: "finding nemo", soal: "Tebak judul film", deskripsi: "Film animasi ikan badut" },
  { emoticon: "\u{1F9D9}\u200D\u2642\uFE0F\u26A1\u{1F453}", jawaban: "harry potter", soal: "Tebak judul film", deskripsi: "Penyihir dengan bekas luka petir" },
  { emoticon: "\u{1F996}\u{1F3DD}\uFE0F", jawaban: "jurassic park", soal: "Tebak judul film", deskripsi: "Taman dinosaurus" },
  { emoticon: "\u{1F47B}\u{1F3E0}", jawaban: "rumah hantu", soal: "Tebak frasa", deskripsi: "Tempat angker" },
  { emoticon: "\u{1F319}\u2B50\u{1F54C}", jawaban: "ramadhan", soal: "Tebak momen", deskripsi: "Bulan puasa" },
  { emoticon: "\u{1F385}\u{1F384}", jawaban: "natal", soal: "Tebak momen", deskripsi: "Hari raya 25 Desember" },
  { emoticon: "\u{1F412}\u{1F451}", jawaban: "raja monyet", soal: "Tebak frasa", deskripsi: "Julukan Sun Go Kong" },
  { emoticon: "\u2615\u{1F305}", jawaban: "kopi pagi", soal: "Tebak frasa", deskripsi: "Minuman penyemangat pagi" },
  { emoticon: "\u{1F916}\u{1F697}", jawaban: "transformers", soal: "Tebak judul film", deskripsi: "Robot yang bisa berubah jadi mobil" },
  { emoticon: "\u{1F36B}\u{1F3ED}", jawaban: "charlie and the chocolate factory", soal: "Tebak judul film", deskripsi: "Pabrik cokelat Willy Wonka" },
  { emoticon: "\u{1F43C}\u{1F94B}", jawaban: "kung fu panda", soal: "Tebak judul film", deskripsi: "Panda ahli bela diri" },
  { emoticon: "\u{1F48D}\u{1F30B}", jawaban: "lord of the rings", soal: "Tebak judul film", deskripsi: "Cincin dibuang ke gunung berapi" },
  { emoticon: "\u23F0\u{1F4B0}", jawaban: "waktu adalah uang", soal: "Tebak peribahasa", deskripsi: "Jangan buang-buang waktu" },
  { emoticon: "\u{1F41C}\u{1F418}", jawaban: "gajah di pelupuk mata tak tampak semut di seberang lautan tampak", soal: "Tebak peribahasa", deskripsi: "Kesalahan sendiri tak terlihat" }
];
var FAMILY100_V2 = [
  { soal: "Sesuatu yang ada di kamar mandi", jawaban: ["sabun", "sikat gigi", "handuk", "gayung", "shampo", "cermin"] },
  { soal: "Makanan yang dijual saat bulan puasa", jawaban: ["kolak", "gorengan", "es buah", "takjil", "kurma", "bubur"] },
  { soal: "Hewan yang bisa terbang", jawaban: ["burung", "kelelawar", "kupu-kupu", "lebah", "nyamuk", "lalat"] },
  { soal: "Barang yang dibawa saat ke pantai", jawaban: ["sunblock", "kacamata hitam", "topi", "handuk", "baju renang", "tikar"] },
  { soal: "Sesuatu yang berwarna merah", jawaban: ["darah", "cabai", "tomat", "apel", "mawar", "bendera"] },
  { soal: "Alasan orang terlambat ke kantor", jawaban: ["macet", "bangun kesiangan", "hujan", "ban bocor", "anak sakit", "lupa"] },
  { soal: "Aplikasi yang ada di HP", jawaban: ["whatsapp", "instagram", "tiktok", "youtube", "facebook", "telegram"] },
  { soal: "Pekerjaan yang memakai seragam", jawaban: ["polisi", "tentara", "dokter", "perawat", "pilot", "satpam"] },
  { soal: "Olahraga yang memakai bola", jawaban: ["sepak bola", "basket", "voli", "tenis", "futsal", "golf"] },
  { soal: "Sesuatu yang ada di dapur", jawaban: ["kompor", "panci", "wajan", "pisau", "piring", "kulkas"] },
  { soal: "Buah yang berwarna kuning", jawaban: ["pisang", "mangga", "nanas", "lemon", "durian", "nangka"] },
  { soal: "Kegiatan saat liburan", jawaban: ["jalan-jalan", "tidur", "nonton", "main game", "mudik", "berenang"] },
  { soal: "Benda yang ada di dalam tas sekolah", jawaban: ["buku", "pensil", "pulpen", "penghapus", "penggaris", "botol minum"] },
  { soal: "Hewan yang ada di kebun binatang", jawaban: ["gajah", "harimau", "jerapah", "singa", "monyet", "zebra"] }
];

// router/game/extra.ts
var clue2 = (ans) => String(ans).replace(/[A-Za-z0-9]/g, (c, i) => i === 0 ? c : "_");
var idxOf = (req, len) => {
  const idx = q(req, "index", "id");
  return idx !== "" && !isNaN(Number(idx)) ? Math.max(0, Math.min(len - 1, Number(idx))) : Math.floor(Math.random() * len);
};
var fromList = (game, list4, map, timeout = 60) => wrap(async (req, res) => {
  const arr = (await list4()).filter(Boolean);
  if (!arr.length) throw new Error(`Dataset ${game} kosong`);
  const index = idxOf(req, arr.length);
  return ok2(res, { game, index, total: arr.length, ...map(arr[index], req), timeout_sec: timeout });
});
var GH = {
  dimas: "https://raw.githubusercontent.com/DimasMahardika24/DB-Games/main",
  bochil: "https://raw.githubusercontent.com/BochilTeam/database/master/games",
  kotzyy: "https://raw.githubusercontent.com/Kotzyy/Database/main",
  itsuki: "https://raw.githubusercontent.com/Itsukichann/database/main"
};
var gh = (base, name) => async () => {
  const d = await getJson2(`${base}/${name}.json`);
  return Array.isArray(d) ? d : [];
};
async function lenient(url, keys) {
  const { data } = await axios15.get(url, { timeout: 15e3, responseType: "text", transformResponse: (x) => x, headers: { "User-Agent": UA15 } });
  const re = new RegExp(keys.map((k) => `["']?${k}["']?\\s*:\\s*(["'])((?:\\\\.|(?!\\1).)*)\\1`).join("[\\s\\S]{0,4000}?"), "g");
  const out = [];
  let m;
  while (m = re.exec(String(data))) {
    const o = {};
    keys.forEach((k, i) => {
      o[k] = m[2 + i * 2].replace(/\\n/g, "\n").replace(/\\(.)/g, "$1");
    });
    out.push(o);
  }
  return out;
}
var lcache = /* @__PURE__ */ new Map();
var lenientCached = (url, keys) => async () => {
  const c = lcache.get(url);
  if (c && Date.now() - c.t < 6 * 36e5) return c.v;
  const v = await lenient(url, keys);
  lcache.set(url, { t: Date.now(), v });
  return v;
};
var opts = (it) => ({ soal: it.soal, pilihan: it.pilihan, pilihan_huruf: it.pilihan.map((p, i) => `${String.fromCharCode(65 + i)}. ${p}`), jawaban: it.jawaban, jawaban_huruf: String.fromCharCode(65 + it.pilihan.indexOf(it.jawaban)) });
var gameTebakbuah = fromList("tebakbuah", gh(GH.dimas, "tebakbuah"), (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue2(it.jawaban) }));
var gameTebakhewan = fromList("tebakhewan", gh(GH.dimas, "tebakhewan"), (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue2(it.jawaban) }));
var gameTebakclubbola = fromList("tebakclubbola", gh(GH.dimas, "clubbola"), (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue2(it.jawaban) }));
var gameTebakjkt48 = fromList("tebakjkt48", gh(GH.dimas, "tebakjkt48"), (it, req) => ({ soal: "Siapakah member JKT48 ini?", img: proxy(req, it.img), img_direct: it.img, jawaban: it.jawaban, clue: clue2(it.jawaban) }));
var gameTebaklogo = fromList("tebaklogo", gh(GH.dimas, "tebaklogo"), (it, req) => ({ soal: "Logo apakah ini?", deskripsi: it.deskripsi || "", img: proxy(req, it.img), img_direct: it.img, jawaban: it.jawaban, clue: clue2(it.jawaban) }));
var gameTebakmakanan = fromList("tebakmakanan", gh(GH.dimas, "tebakmakanan"), (it, req) => ({ soal: "Makanan apakah ini?", deskripsi: it.deskripsi || "", img: proxy(req, it.img), img_direct: it.img, jawaban: it.jawaban, clue: clue2(it.jawaban) }));
var gameTebaknegara = fromList("tebaknegara", gh(GH.dimas, "tebaknegara"), (it) => ({ soal: `Di negara manakah ${it.tempat} berada?`, tempat: it.tempat, jawaban: it.negara, clue: clue2(it.negara) }));
var gameTebaknamatokoh = fromList("tebaknamatokoh", gh(GH.dimas, "tebaktokoh"), (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue2(it.jawaban) }));
var gameTebaktempat = fromList("tebaktempat", gh(GH.dimas, "tebakkota"), (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue2(it.jawaban) }));
var gameTebakkalimat = fromList("tebakkalimat", gh(GH.bochil, "tebakkalimat"), (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue2(it.jawaban) }));
var gameTebaklirik = fromList("tebaklirik", gh(GH.bochil, "tebaklirik"), (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue2(it.jawaban) }));
var gameTekateki = fromList("tekateki", gh(GH.bochil, "tekateki"), (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue2(it.jawaban) }));
var gameTebakjenaka = fromList("tebakjenaka", async () => (await gh(GH.kotzyy, "tebakjenaka")()).map((x) => x?.result || x), (it) => ({ soal: it.pertanyaan, jawaban: it.jawaban, clue: clue2(it.jawaban) }));
var gameTebaklagu = fromList("tebaklagu", gh(GH.itsuki, "tebaklagu"), (it, req) => ({ soal: "Tebak judul lagu dari potongan audio berikut", lagu: proxy(req, it.lagu, void 0, "tebaklagu.mp3"), lagu_direct: it.lagu, artis: it.artis, jawaban: it.judul, clue: clue2(it.judul) }));
var gameTebakanime = fromList("tebakanime", lenientCached(`${GH.itsuki}/tebakanime.json`, ["img", "jawaban"]), (it, req) => ({ soal: "Anime apakah ini?", img: proxy(req, it.img), img_direct: it.img, jawaban: it.jawaban, clue: clue2(it.jawaban) }));
var gameTebakchara = fromList("tebakchara", lenientCached(`${GH.kotzyy}/tebakchara.json`, ["name", "image", "desc", "url"]), (it, req) => ({
  soal: "Siapakah karakter anime ini?",
  img: proxy(req, it.image),
  img_direct: it.image,
  jawaban: it.name,
  deskripsi: String(it.desc || "").slice(0, 400),
  source: it.url,
  clue: clue2(it.name)
}));
var gameFamily1002 = fromList("family100-2", () => FAMILY100_V2, (it) => ({ soal: it.soal, jawaban: it.jawaban, total_jawaban: it.jawaban.length }), 90);
var gameSingkatan = fromList("singkatan", () => SINGKATAN, (it) => ({ soal: `Apa kepanjangan dari ${it.singkatan}?`, singkatan: it.singkatan, deskripsi: it.deskripsi, kepanjangan: it.kepanjangan, jawaban: it.kepanjangan }));
var gameKuisislami = fromList("kuisislami", () => KUIS_ISLAMI, (it) => ({ ...opts(it), penjelasan: it.penjelasan || "" }));
var gameKuismerdeka = fromList("kuismerdeka", () => KUIS_MERDEKA, (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue2(it.jawaban) }));
var gameTebakkode = fromList("tebakkode", () => TEBAK_KODE, (it) => ({ ...opts(it), bahasa: it.bahasa }));
var gameTebakwallet = fromList("tebakwallet", () => TEBAK_WALLET, (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue2(it.jawaban) }));
var gameTebakepep = fromList("tebakepep", () => TEBAK_FF, (it) => ({ soal: it.soal, deskripsi: it.deskripsi, jawaban: it.jawaban, clue: clue2(it.jawaban) }));
var gameTebakpresiden = fromList("tebakpresiden", () => TEBAK_PRESIDEN, (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue2(it.jawaban) }));
var gameTebakpemainbola = fromList("tebakpemainbola", () => TEBAK_PEMAIN_BOLA, (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue2(it.jawaban) }));
var gameTebakdrakor = fromList("tebakdrakor", () => TEBAK_DRAKOR, (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue2(it.jawaban) }));
var gameTebakpop = fromList("tebakpop", () => TEBAK_KPOP, (it) => ({ soal: it.soal, deskripsi: it.deskripsi, jawaban: it.jawaban, clue: clue2(it.jawaban) }));
var gameTebakheroml = fromList("tebakheroml", () => TEBAK_HEROML, (it) => ({ soal: it.soal, deskripsi: it.deskripsi, jawaban: it.jawaban, clue: clue2(it.jawaban) }));
var gameTebakemoji = fromList("tebakemoji", () => TEBAK_EMOJI, (it) => ({ soal: it.soal, emoticon: it.emoticon, deskripsi: it.deskripsi, jawaban: it.jawaban, clue: clue2(it.jawaban) }));
var gameTebakpokemon = wrap(async (req, res) => {
  const id = Number(q(req, "id")) || rand(1, 1025);
  const d = await getJson2(`https://pokeapi.co/api/v2/pokemon/${id}`, 24 * 36e5);
  const img2 = d?.sprites?.other?.["official-artwork"]?.front_default || d?.sprites?.front_default;
  if (!img2) throw new Error("Gagal mengambil data pokemon");
  const name = String(d.name).replace(/-/g, " ");
  return ok2(res, {
    game: "tebakpokemon",
    id: d.id,
    soal: "Pokemon apakah ini?",
    img: proxy(req, img2, void 0, `pokemon-${d.id}.png`),
    img_direct: img2,
    tipe: (d.types || []).map((t) => t.type.name),
    jawaban: name,
    clue: clue2(name),
    timeout_sec: 60
  });
});
var gameTebakgenshin = wrap(async (req, res) => {
  const d = await getJson2("https://gi.yatta.moe/api/v2/en/avatar", 24 * 36e5);
  const list4 = Object.values(d?.data?.items || {}).filter((x) => x?.name && x?.icon && !/^(Traveler|Aether|Lumine)$/i.test(x.name));
  if (!list4.length) throw new Error("Gagal mengambil data karakter Genshin");
  const it = list4[idxOf(req, list4.length)];
  const img2 = `https://gi.yatta.moe/assets/UI/${it.icon}.png`;
  const EL = { Fire: "Pyro", Water: "Hydro", Wind: "Anemo", Electric: "Electro", Ice: "Cryo", Rock: "Geo", Grass: "Dendro" };
  const weapon = String(it.weaponType || "").replace("WEAPON_", "").replace("SWORD_ONE_HAND", "Sword").replace("POLE", "Polearm").replace("CATALYST", "Catalyst").toLowerCase();
  return ok2(res, {
    game: "tebak-genshin",
    total: list4.length,
    soal: "Siapakah karakter Genshin Impact ini?",
    img: proxy(req, img2, void 0, `${it.route || "genshin"}.png`),
    img_direct: img2,
    deskripsi: `Bintang ${it.rank}, elemen ${EL[it.element] || it.element}, senjata ${weapon}, region ${String(it.region || "-").toLowerCase()}`,
    jawaban: it.name,
    clue: clue2(it.name),
    timeout_sec: 60
  });
});
var gameTebakmeme = wrap(async (req, res) => {
  const d = await getJson2("https://api.imgflip.com/get_memes", 24 * 36e5);
  const list4 = d?.data?.memes || [];
  if (!list4.length) throw new Error("Gagal mengambil daftar meme");
  const it = list4[idxOf(req, list4.length)];
  return ok2(res, {
    game: "tebakmeme",
    total: list4.length,
    soal: "Apa nama template meme ini?",
    img: proxy(req, it.url, void 0, `meme-${it.id}.jpg`),
    img_direct: it.url,
    jawaban: it.name,
    hint: clue2(it.name),
    timeout_sec: 60
  });
});
var gameExtraRoutes = {
  "family100-2": gameFamily1002,
  kuisislami: gameKuisislami,
  kuismerdeka: gameKuismerdeka,
  singkatan: gameSingkatan,
  "tebak-genshin": gameTebakgenshin,
  tebakanime: gameTebakanime,
  tebakbuah: gameTebakbuah,
  tebakchara: gameTebakchara,
  tebakclubbola: gameTebakclubbola,
  tebakdrakor: gameTebakdrakor,
  tebakemoji: gameTebakemoji,
  tebakepep: gameTebakepep,
  tebakheroml: gameTebakheroml,
  tebakhewan: gameTebakhewan,
  tebakjenaka: gameTebakjenaka,
  tebakjkt48: gameTebakjkt48,
  tebakkalimat: gameTebakkalimat,
  tebakkode: gameTebakkode,
  tebaklagu: gameTebaklagu,
  tebaklirik: gameTebaklirik,
  tebaklogo: gameTebaklogo,
  tebakmakanan: gameTebakmakanan,
  tebakmeme: gameTebakmeme,
  tebaknamatokoh: gameTebaknamatokoh,
  tebaknegara: gameTebaknegara,
  tebakpemainbola: gameTebakpemainbola,
  tebakpokemon: gameTebakpokemon,
  tebakpop: gameTebakpop,
  tebakpresiden: gameTebakpresiden,
  tebaktempat: gameTebaktempat,
  tebakwallet: gameTebakwallet,
  tekateki: gameTekateki
};

// router/news/scrape.ts
import axios16 from "axios";
import * as cheerio6 from "cheerio";
var SOURCES2 = {
  cnn: { name: "CNN Indonesia", site: "cnnindonesia.com", rss: ["https://www.cnnindonesia.com/nasional/rss"] },
  cnbc: { name: "CNBC Indonesia", site: "cnbcindonesia.com", rss: ["https://www.cnbcindonesia.com/news/rss"] },
  detik: { name: "Detik News", site: "detik.com", rss: ["https://news.detik.com/rss"] },
  antara: { name: "Antara News", site: "antaranews.com", rss: ["https://www.antaranews.com/rss/terkini.xml"] },
  tempo: { name: "Tempo", site: "tempo.co", rss: ["https://rss.tempo.co/nasional"] },
  republika: { name: "Republika", site: "republika.co.id", rss: ["https://www.republika.co.id/rss"] },
  okezone: { name: "Okezone", site: "okezone.com", rss: ["https://www.okezone.com/rss"] },
  sindonews: { name: "SINDOnews", site: "sindonews.com", rss: ["https://sindonews.com/feed"] },
  inews: { name: "iNews.id", site: "inews.id", rss: ["https://www.inews.id/feed"] },
  indozone: { name: "Indozone", site: "indozone.id", rss: ["https://indozone.id/rss"] },
  koranfajar: { name: "Fajar (Koran Fajar)", site: "fajar.co.id", rss: ["https://fajar.co.id/feed/"] },
  daily: { name: "Berita Harian Indonesia (Google News)", site: "", rss: ["https://news.google.com/rss?hl=id&gl=ID&ceid=ID:id"] }
};
var gnews = (site) => `https://news.google.com/rss/search?q=${encodeURIComponent("site:" + site)}&hl=id&gl=ID&ceid=ID:id`;
var clean2 = (s) => cheerio6.load(`<x>${s || ""}</x>`)("x").text().replace(/\s+/g, " ").trim();
async function readRss(url) {
  const { data } = await axios16.get(url, { timeout: 15e3, responseType: "text", headers: { "User-Agent": UA15, Accept: "application/rss+xml,application/xml,text/xml,*/*" } });
  const $ = cheerio6.load(String(data), { xmlMode: true });
  const items = $("item").map((_, el) => {
    const it = $(el);
    const desc = it.find("description").first().text();
    const img2 = it.find("enclosure").attr("url") || it.find("media\\:content, content").attr("url") || it.find("media\\:thumbnail").attr("url") || (desc.match(/<img[^>]+src=["']([^"']+)/i) || [])[1] || "";
    return {
      title: clean2(it.find("title").first().text()),
      link: it.find("link").first().text().trim() || it.find("guid").first().text().trim(),
      description: clean2(desc).slice(0, 500),
      image: img2,
      published: it.find("pubDate").first().text().trim() || it.find("dc\\:date").first().text().trim(),
      source: clean2(it.find("source").first().text())
    };
  }).get().filter((x) => x.title && x.link);
  return items;
}
var news = (key) => wrap(async (req, res) => {
  const src = SOURCES2[key];
  const limit = Math.max(1, Math.min(50, Number(q(req, "limit")) || 20));
  let items = [];
  let used = "";
  for (const u of [...src.rss, ...src.site ? [gnews(src.site)] : []]) {
    try {
      items = await readRss(u);
      used = u;
      if (items.length) break;
    } catch (e) {
    }
  }
  if (!items.length) throw new Error(`Gagal mengambil berita ${src.name}`);
  return ok2(res, {
    portal: src.name,
    total: Math.min(limit, items.length),
    feed: used.includes("news.google.com") ? "google-news" : "rss",
    articles: items.slice(0, limit).map((a) => ({ ...a, image: a.image ? proxy(req, a.image) : "" }))
  });
});
var newsRoutes = Object.fromEntries(Object.keys(SOURCES2).map((k) => [k, news(k)]));

// router/random/_katakata.ts
var KATA = {
  bacot: [
    "Ngomongnya sih jago, giliran disuruh kerja langsung hilang sinyal.",
    "Kalau bacot bisa dijual, kamu pasti udah jadi sultan.",
    "Mulutmu itu kayak knalpot racing, berisik tapi nggak ada isinya.",
    "Banyak omong itu gampang, yang susah itu buktiin omonganmu.",
    "Kamu bacot banget, kayak notifikasi grup keluarga jam 5 pagi.",
    "Semangat ngomongin orang, tapi lupa ngaca sendiri.",
    "Kalau ngomong pakai otak, jangan cuma pakai kuota.",
    "Bacotnya level dewa, aksinya level tutorial.",
    "Kamu ngomong panjang lebar, tapi intinya cuma satu: nggak ada.",
    "Diam itu emas, tapi buat kamu kayaknya diam itu mustahil.",
    "Omonganmu kayak janji kredit tanpa bunga, kedengarannya manis, aslinya bohong.",
    "Kalau semua omonganmu jadi kenyataan, dunia udah kiamat dari kemarin."
  ],
  bijak: [
    "Orang hebat bukan yang tidak pernah jatuh, tapi yang selalu bangkit setiap kali jatuh.",
    "Ilmu tanpa amal seperti pohon tanpa buah.",
    "Jangan menilai orang dari masa lalunya, karena setiap orang sedang berproses.",
    "Kesabaran itu pahit, tapi buahnya manis.",
    "Hidup bukan tentang menunggu badai berlalu, tapi belajar menari di tengah hujan.",
    "Lebih baik sedikit tapi berkah daripada banyak tapi membawa musibah.",
    "Kebaikan sekecil apa pun tidak pernah sia-sia.",
    "Orang yang paling kaya adalah orang yang paling bersyukur.",
    "Jangan bandingkan prosesmu dengan hasil orang lain.",
    "Diam bukan berarti kalah, kadang diam adalah cara terbaik untuk menang.",
    "Tidak ada kata terlambat untuk memulai hal yang baik.",
    "Hargai orang lain jika ingin dihargai.",
    "Kegagalan adalah guru terbaik bagi yang mau belajar.",
    "Hati yang tenang lahir dari pikiran yang ikhlas.",
    "Waktu tidak bisa diulang, maka gunakan sebaik-baiknya."
  ],
  katabucin: [
    "Kamu itu kayak Wi-Fi, makin dekat makin kuat sinyal sayangnya.",
    "Aku nggak butuh bintang di langit, cukup kamu yang bersinar di hidupku.",
    "Kalau kamu jadi senja, aku rela menunggu setiap sore.",
    "Hari-hariku biasa saja, sampai kamu datang dan bikin semuanya berwarna.",
    "Aku sayang kamu, bukan karena kamu sempurna, tapi karena kamu kamu.",
    "Jarak cuma angka, rindu ini tetap nyata.",
    "Kamu itu alasan aku senyum sendiri tiap buka HP.",
    "Kalau cinta itu dosa, aku rela jadi pendosa paling setia.",
    "Aku nggak pandai merangkai kata, tapi aku pandai menyayangimu.",
    "Kamu itu kayak kopi, bikin candu tapi nggak bisa berhenti.",
    "Semoga kamu jodohku, kalau bukan, semoga jodohku mirip kamu.",
    "Dunia boleh ramai, tapi hatiku cuma sepi kalau nggak ada kamu."
  ],
  katadilan: [
    "Jangan rindu. Berat. Kamu nggak akan kuat. Biar aku saja.",
    "Milea, kamu cantik. Tapi aku belum mencintaimu. Enggak tahu kalau sore. Tunggu aja.",
    "Jangan bilang ke aku ada yang menyakitimu, nanti besoknya orang itu akan hilang.",
    "Cinta sejati adalah kenyamanan, kepercayaan, dan dukungan.",
    "Aku ramal, nanti kita akan bertemu di kantin.",
    "Kamu tahu bedanya kamu sama hujan? Kalau hujan turun ke bumi, kalau kamu turun ke hatiku."
  ],
  katasenja: [
    "Senja mengajarkan bahwa yang indah tak selalu bertahan lama.",
    "Aku dan senja sama-sama setia menunggu, meski tahu akan ditinggal gelap.",
    "Di setiap senja, ada rindu yang diam-diam pulang.",
    "Senja tak pernah salah, hanya kenangan yang membuatnya basah.",
    "Kita seperti senja, indah sesaat lalu hilang tanpa pamit.",
    "Biarkan senja menyampaikan rindu yang tak sempat kuucap.",
    "Senja itu jujur, ia datang untuk pergi.",
    "Jingga di langit sore selalu mengingatkanku pada senyummu.",
    "Senja tak butuh pujian untuk tetap indah.",
    "Semesta punya senja untuk mengingatkan bahwa setiap hari layak diakhiri dengan syukur."
  ],
  motivasi: [
    "Mulailah dari yang kamu punya, lakukan apa yang kamu bisa.",
    "Kesuksesan adalah hasil dari usaha kecil yang diulang setiap hari.",
    "Jangan berhenti saat lelah, berhentilah saat selesai.",
    "Mimpi tidak akan terwujud dengan sendirinya, kamu harus bangun dan berusaha.",
    "Proses tidak akan mengkhianati hasil.",
    "Kalau kamu tidak membangun mimpimu, orang lain akan mempekerjakanmu untuk membangun mimpinya.",
    "Satu langkah kecil hari ini lebih baik daripada rencana besar yang tak pernah dimulai.",
    "Disiplin adalah jembatan antara tujuan dan pencapaian.",
    "Orang yang berhasil adalah orang yang tidak menyerah saat orang lain menyerah.",
    "Jadikan kegagalan sebagai bahan bakar, bukan alasan.",
    "Kerja keras mengalahkan bakat ketika bakat tidak bekerja keras.",
    "Jangan takut gagal, takutlah tidak mencoba.",
    "Hari ini sulit, besok mungkin lebih sulit, tapi lusa akan indah.",
    "Fokus pada tujuan, bukan pada hambatan.",
    "Kamu lebih kuat dari yang kamu kira."
  ],
  ngawur: [
    "Kalau ikan bisa terbang, mungkin burung jadi nelayan.",
    "Aku bukan malas, cuma lagi mode hemat energi.",
    "Kalau tidur itu olahraga, aku udah jadi atlet nasional.",
    "Hidup itu kayak sendal jepit, kadang putus pas lagi dibutuhin.",
    "Kenapa kambing berjanggut? Biar kelihatan bijak.",
    "Aku diet, tapi dietnya cuma di status WhatsApp.",
    "Kalau duit tumbuh di pohon, pasti aku rajin nyiram.",
    "Matematika itu gampang, yang susah itu ngerti soalnya.",
    'Kalau jam bisa ngomong, dia pasti bilang "aku capek muter terus".',
    "Aku nggak jomblo, cuma lagi dikasih waktu buat upgrade diri.",
    "Nasi goreng itu nasi yang habis olahraga.",
    "Kalau semut bisa ngomong, mungkin dia protes gula dibatasi."
  ],
  nyindir: [
    "Yang paling rajin ngomongin orang biasanya yang paling jarang introspeksi.",
    "Sok sibuk, padahal cuma sibuk scroll.",
    "Katanya setia, tapi chat-nya ke mana-mana.",
    "Datang pas butuh, hilang pas ditagih.",
    "Pinter banget nyari kesalahan orang, sayang nggak pinter nyari kesalahan sendiri.",
    "Bilang nggak ada waktu, tapi status update tiap jam.",
    "Yang nyinyir biasanya yang paling iri.",
    "Ngakunya teman, tapi ngomong di belakang.",
    "Gaya elit, bayar utang sulit.",
    "Katanya sibuk, tapi online terus.",
    "Kalau nggak bisa bantu, minimal jangan ganggu.",
    "Jangan sibuk menilai orang, nilaimu sendiri belum tentu bagus."
  ],
  quotes: [
    "Kebahagiaan bukan tentang memiliki segalanya, tapi mensyukuri apa yang ada.",
    "Hidup terlalu singkat untuk dihabiskan dengan membenci.",
    "Jadilah versi terbaik dari dirimu sendiri, bukan salinan orang lain.",
    "Setiap hari adalah kesempatan baru untuk menjadi lebih baik.",
    "Senyum adalah bahasa universal yang dimengerti semua orang.",
    "Teman sejati datang saat semua orang pergi.",
    "Hal kecil yang dilakukan dengan cinta bisa berdampak besar.",
    "Jangan biarkan kemarin mengambil terlalu banyak dari hari ini.",
    "Belajarlah dari kemarin, hiduplah untuk hari ini, berharaplah untuk besok.",
    "Kadang yang kita butuhkan hanyalah istirahat, bukan menyerah.",
    "Kamu tidak harus hebat untuk memulai, tapi harus memulai untuk jadi hebat.",
    "Bersyukur membuat yang sedikit terasa cukup."
  ],
  quotesjawa: [
    "Urip iku urup. (Hidup itu menyala, hendaknya bermanfaat bagi orang lain)",
    "Alon-alon waton kelakon. (Pelan-pelan asal tercapai)",
    "Sapa nandur bakal ngunduh. (Siapa menanam akan menuai)",
    "Ojo dumeh. (Jangan mentang-mentang)",
    "Sabar iku ingaran mustikaning laku. (Sabar adalah permata dalam perbuatan)",
    "Aja rumangsa bisa, nanging bisaa rumangsa. (Jangan merasa bisa, tapi bisalah merasa)",
    "Ngluruk tanpa bala, menang tanpa ngasorake. (Menyerang tanpa pasukan, menang tanpa merendahkan)",
    "Memayu hayuning bawana. (Memperindah keindahan dunia)",
    "Becik ketitik ala ketara. (Yang baik akan terlihat, yang buruk akan ketahuan)",
    "Ana dina ana upa. (Ada hari ada nasi; selama mau berusaha pasti ada rezeki)",
    "Gusti ora sare. (Tuhan tidak tidur)",
    "Wani ngalah luhur wekasane. (Berani mengalah akan mulia pada akhirnya)"
  ],
  sunda: [
    "Ulah cul dogdog tinggal igel. (Jangan meninggalkan kewajiban demi kesenangan)",
    "Cikaracak ninggang batu laun-laun jadi legok. (Usaha yang tekun lama-lama berhasil)",
    "Ulah pagiri-giri calik, pagirang-girang tampian. (Jangan berebut kedudukan)",
    "Sacangreud pageuh, sagolek pangkek. (Menepati janji)",
    "Kudu bisa ngeureuyeuh. (Harus bisa sedikit demi sedikit tapi pasti)",
    "Silih asah, silih asih, silih asuh. (Saling mengasah, mengasihi, dan mengasuh)",
    "Leuleus jeujeur liat tali. (Bijaksana dan tidak kaku dalam bertindak)",
    "Ulah nyiduh ka langit. (Jangan meludah ke langit; perbuatan buruk akan kembali ke diri sendiri)",
    "Hade ku omong, goreng ku omong. (Baik buruknya tergantung ucapan)",
    "Bengkung ngariung bongkok ngaronyok. (Bersatu dalam suka dan duka)"
  ],
  batak: [
    "Anakkonhi do hamoraon di ahu. (Anakku adalah kekayaanku)",
    "Hamoraon, hagabeon, hasangapon. (Kekayaan, keturunan, dan kehormatan sebagai tujuan hidup)",
    "Dalihan na tolu: somba marhula-hula, elek marboru, manat mardongan tubu. (Hormat pada pihak istri, sayang pada pihak perempuan, hati-hati pada saudara semarga)",
    "Tinallik bulu laho bahenon tuhil. (Bertindak dengan tujuan yang jelas)",
    "Horas! (Salam sejahtera, semoga selamat)",
    "Pantun hangoluan, tois hamagoan. (Sopan membawa kehidupan, angkuh membawa kebinasaan)",
    "Aek godang tu aek laut, dos ni roha sibahen na saut. (Sungai besar mengalir ke laut, kesepakatan membuat sesuatu terwujud)",
    "Sada sangkap, sada pangkuling. (Satu tujuan, satu suara)"
  ],
  aceh: [
    "Adat bak Poteu Meureuhom, hukom bak Syiah Kuala. (Adat dipegang raja, hukum dipegang ulama)",
    "Meunyo hana tateumee ta meurunoe, ta tanyong bak ureung yang malem. (Jika tidak tahu belajarlah, bertanyalah pada orang berilmu)",
    "Ureueng Aceh hana meuteumee meutak hana meuguna. (Orang Aceh pantang hidup tanpa manfaat)",
    "Bak ta meujak beuna meuteumeung. (Setiap perjalanan harus ada hasilnya)",
    "Hudep beu sare, mate beu syahid. (Hidup harus mulia, mati harus syahid)",
    "Peumulia jamee adat geutanyoe. (Memuliakan tamu adalah adat kita)"
  ],
  minangkabau: [
    "Alam takambang jadi guru. (Alam yang terbentang menjadi guru)",
    "Adat basandi syarak, syarak basandi Kitabullah. (Adat bersendikan syariat, syariat bersendikan Al-Quran)",
    "Dima bumi dipijak, di situ langik dijunjuang. (Di mana bumi dipijak, di situ langit dijunjung)",
    "Barek samo dipikua, ringan samo dijinjiang. (Berat sama dipikul, ringan sama dijinjing)",
    "Saciok bak ayam, sadanciang bak basi. (Bersatu padu dalam kebersamaan)",
    "Bulek aia dek pambuluah, bulek kato dek mufakat. (Bulat air karena pembuluh, bulat kata karena mufakat)",
    "Karajo baiak bapintak-pintak, karajo buruak baambauan. (Pekerjaan baik dimohonkan, pekerjaan buruk dihindari)",
    "Indak ado kusuik nan indak salasai. (Tidak ada kusut yang tidak bisa diselesaikan)"
  ],
  china: [
    "\u5343\u91CC\u4E4B\u884C\uFF0C\u59CB\u4E8E\u8DB3\u4E0B \u2014 Qi\u0101n l\u01D0 zh\u012B x\xEDng, sh\u01D0 y\xFA z\xFA xi\xE0. (Perjalanan seribu mil dimulai dari satu langkah)",
    "\u5B66\u800C\u4E0D\u601D\u5219\u7F54 \u2014 Xu\xE9 \xE9r b\xF9 s\u012B z\xE9 w\u01CEng. (Belajar tanpa berpikir akan sia-sia)",
    "\u4E09\u4EBA\u884C\u5FC5\u6709\u6211\u5E08 \u2014 S\u0101n r\xE9n x\xEDng b\xEC y\u01D2u w\u01D2 sh\u012B. (Di antara tiga orang pasti ada yang bisa jadi guruku)",
    "\u5DF1\u6240\u4E0D\u6B32\uFF0C\u52FF\u65BD\u4E8E\u4EBA \u2014 J\u01D0 su\u01D2 b\xF9 y\xF9, w\xF9 sh\u012B y\xFA r\xE9n. (Apa yang tidak ingin kamu alami, jangan lakukan pada orang lain)",
    "\u6C34\u6EF4\u77F3\u7A7F \u2014 Shu\u01D0 d\u012B sh\xED chu\u0101n. (Tetesan air bisa melubangi batu)",
    "\u6D3B\u5230\u8001\uFF0C\u5B66\u5230\u8001 \u2014 Hu\xF3 d\xE0o l\u01CEo, xu\xE9 d\xE0o l\u01CEo. (Belajar sepanjang hidup)",
    "\u5931\u8D25\u662F\u6210\u529F\u4E4B\u6BCD \u2014 Sh\u012Bb\xE0i sh\xEC ch\xE9ngg\u014Dng zh\u012B m\u01D4. (Kegagalan adalah ibu dari kesuksesan)",
    "\u4E00\u5BF8\u5149\u9634\u4E00\u5BF8\u91D1 \u2014 Y\xED c\xF9n gu\u0101ngy\u012Bn y\xED c\xF9n j\u012Bn. (Waktu adalah emas)",
    "\u6709\u5FD7\u8005\u4E8B\u7ADF\u6210 \u2014 Y\u01D2u zh\xEC zh\u011B sh\xEC j\xECng ch\xE9ng. (Di mana ada kemauan di situ ada jalan)",
    "\u77E5\u8DB3\u5E38\u4E50 \u2014 Zh\u012B z\xFA ch\xE1ng l\xE8. (Merasa cukup membuat selalu bahagia)"
  ]
};
var QUOTES_ANIME = [
  { quotes: "Orang yang tidak bisa mengorbankan sesuatu, tidak akan bisa mengubah apa pun.", karakter: "Armin Arlert", anime: "Attack on Titan" },
  { quotes: "Aku tidak akan lari, aku tidak akan menarik kata-kataku. Itulah jalan ninjaku!", karakter: "Naruto Uzumaki", anime: "Naruto" },
  { quotes: "Aku akan menjadi Raja Bajak Laut!", karakter: "Monkey D. Luffy", anime: "One Piece" },
  { quotes: "Orang mati saat mereka dilupakan.", karakter: "Dr. Hiluluk", anime: "One Piece" },
  { quotes: "Mengetahui apa yang kamu tidak tahu adalah awal dari pengetahuan sejati.", karakter: "Itachi Uchiha", anime: "Naruto" },
  { quotes: "Kerja keras adalah sia-sia bagi mereka yang tidak percaya pada diri sendiri.", karakter: "Naruto Uzumaki", anime: "Naruto" },
  { quotes: "Jika kamu tidak mengambil risiko, kamu tidak bisa menciptakan masa depan.", karakter: "Monkey D. Luffy", anime: "One Piece" },
  { quotes: "Dunia ini kejam, tapi juga sangat indah.", karakter: "Mikasa Ackerman", anime: "Attack on Titan" },
  { quotes: "Untuk mendapatkan sesuatu, kamu harus memberikan sesuatu yang setara.", karakter: "Alphonse Elric", anime: "Fullmetal Alchemist: Brotherhood" },
  { quotes: "Berdirilah dan majulah, kamu punya kaki untuk itu.", karakter: "Edward Elric", anime: "Fullmetal Alchemist: Brotherhood" },
  { quotes: "Teruslah bergerak maju, jangan pernah menyerah.", karakter: "Tanjiro Kamado", anime: "Demon Slayer" },
  { quotes: "Bakarlah semangatmu, kertakkan gigimu, dan majulah!", karakter: "Kyojuro Rengoku", anime: "Demon Slayer" },
  { quotes: "Plus Ultra!", karakter: "All Might", anime: "My Hero Academia" },
  { quotes: "Aku adalah yang terkuat.", karakter: "Satoru Gojo", anime: "Jujutsu Kaisen" },
  { quotes: "Jika kamu menang, kamu hidup. Jika kalah, kamu mati. Jika tidak bertarung, kamu tidak bisa menang.", karakter: "Eren Yeager", anime: "Attack on Titan" },
  { quotes: "Yang lemah tidak berhak memilih cara mereka mati.", karakter: "Trafalgar Law", anime: "One Piece" }
];

// router/random/extra.ts
var kata = (name) => wrap(async (req, res) => {
  const list4 = KATA[name];
  return ok2(res, pick(list4));
});
var randomKataRoutes = Object.fromEntries(Object.keys(KATA).map((k) => [k, kata(k)]));
randomKataRoutes.taugasih = wrap(async (req, res) => {
  const list4 = await getJson2("https://raw.githubusercontent.com/Aiinne/scrape/main/taugasih.json");
  const good = (Array.isArray(list4) ? list4 : []).filter((x) => typeof x === "string" && x.trim().length > 20);
  if (!good.length) throw new Error("Dataset taugasih kosong");
  return ok2(res, { taugasih: pick(good) });
});
randomKataRoutes.quotesanime = wrap(async (req, res) => {
  const n = Math.max(1, Math.min(QUOTES_ANIME.length, Number(q(req, "limit")) || QUOTES_ANIME.length));
  return ok2(res, [...QUOTES_ANIME].sort(() => Math.random() - 0.5).slice(0, n));
});
async function wallhaven(params) {
  const d = await getJson2(`https://wallhaven.cc/api/v1/search?purity=100&sorting=random&${params}&seed=${Math.random().toString(36).slice(2, 8)}`, 6e4);
  const list4 = (d?.data || []).filter((x) => x.purity === "sfw");
  if (!list4.length) throw new Error("Gagal mengambil wallpaper");
  return list4;
}
var wall = (params, title) => wrap(async (req, res) => {
  const it = pick(await wallhaven(params));
  return ok2(res, {
    title,
    id: it.id,
    resolution: it.resolution,
    category: it.category,
    colors: it.colors || [],
    url: proxy(req, it.path, "https://wallhaven.cc/", `wallpaper-${it.id}.${String(it.file_type || "image/jpg").split("/")[1]}`),
    direct: it.path,
    thumbnail: it.thumbs?.large || "",
    source: it.url
  });
});
var wallpaperRoutes = {
  wallhp: wall("ratios=9x16,9x18,9x19.5,9x20,10x16&categories=100", "Wallpaper HP (General)"),
  wallhp2: wall("ratios=9x16,9x18,9x19.5,9x20,10x16&categories=010", "Wallpaper HP (Anime)"),
  darkjokes: wrap(async (req, res) => {
    const list4 = await getJson2("https://raw.githubusercontent.com/Aiinne/scrape/main/darkjoke.json");
    const it = pick((Array.isArray(list4) ? list4 : []).filter((x) => x?.image));
    if (!it) throw new Error("Dataset darkjoke kosong");
    return ok2(res, { title: "Dark Jokes", url: proxy(req, it.image, void 0, "darkjoke.jpg"), direct: it.image });
  })
};

// router/primbon/scrape.ts
import axios17 from "axios";
import * as cheerio7 from "cheerio";
var BASE8 = "https://www.primbon.com/";
var STOP = [/<\s*Hitung Kembali/i, /^Untuk mengetahui/i, /^Cek kembali/i, /^\*?Referensi/i, /^Masukkan /i, /^Hitung kembali/i, /^Cek juga/i];
async function fetchPage2(path5, method, data) {
  const headers3 = { "User-Agent": UA15, Referer: BASE8 };
  const r = method === "get" ? await axios17.get(BASE8 + path5, { params: data, responseType: "arraybuffer", timeout: 2e4, headers: headers3 }) : await axios17.post(
    BASE8 + path5,
    new URLSearchParams(Object.entries(data).map(([k, v]) => [k, String(v)])).toString(),
    { responseType: "arraybuffer", timeout: 2e4, headers: { ...headers3, "Content-Type": "application/x-www-form-urlencoded" } }
  );
  return new TextDecoder("latin1").decode(r.data);
}
function extract(html2) {
  const $ = cheerio7.load(html2);
  const b = $("#body");
  b.find("script,style,ins,form,iframe,noscript,select").remove();
  b.find("h1,h2").each((i, el) => {
    if (i > 0 && $(el).text().trim().length > 40) $(el).replaceWith("\n\xA7STOP\xA7\n");
  });
  const t = cheerio7.load((b.html() || "").replace(/&nbsp;/g, " ").replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|h\d|li)>/gi, "\n")).text();
  const lines = t.split("\n").map((s) => s.replace(/\s+/g, " ").trim()).filter(Boolean);
  const title = lines.shift() || "";
  const out = [];
  for (const l of lines) {
    if (l === "\xA7STOP\xA7" || STOP.some((r) => r.test(l))) break;
    out.push(l);
  }
  return { judul: title, hasil: out.join("\n") };
}
var num3 = (req, n, min, max) => {
  const v = parseInt(q(req, n) || "", 10);
  if (!v || v < min || v > max) throw bad(`Parameter '${n}' wajib diisi (angka ${min}-${max})`);
  return v;
};
var str = (req, n) => {
  const v = (q(req, n) || "").trim();
  if (!v) throw bad(`Parameter '${n}' wajib diisi`);
  return v;
};
var tgl = (req, s = "") => ({ d: num3(req, "tanggal" + s, 1, 31), m: num3(req, "bulan" + s, 1, 12), y: num3(req, "tahun" + s, 1900, 2100) });
function run(path5, method, build3) {
  return wrap(async (req, res) => {
    const data = build3(req);
    const r = extract(await fetchPage2(path5, method, data));
    if (!r.hasil || r.hasil.length < 15) throw bad("Data tidak ditemukan, periksa kembali parameter");
    return ok2(res, { ...r, sumber: "primbon.com" });
  });
}
var tanggalOnly = (path5, submit = "submit", method = "post") => run(path5, method, (req) => {
  const t = tgl(req);
  return { tgl: t.d, bln: t.m, thn: t.y, [submit]: " Submit! " };
});
var namaTanggal = (path5, keys, submit = "submit") => run(path5, "post", (req) => {
  const n = str(req, "nama");
  const t = tgl(req);
  return { [keys[0]]: n, [keys[1]]: t.d, [keys[2]]: t.m, [keys[3]]: t.y, [submit]: " Submit! " };
});
var pasangan = (path5, short) => run(path5, "post", (req) => {
  const a = tgl(req, "1"), b = tgl(req, "2");
  const [d, m, y] = short ? ["tgl", "bln", "thn"] : ["tanggal", "bulan", "tahun"];
  return { nama1: str(req, "nama1"), [d + 1]: a.d, [m + 1]: a.m, [y + 1]: a.y, nama2: str(req, "nama2"), [d + 2]: b.d, [m + 2]: b.m, [y + 2]: b.y, submit: "  CEK" };
});
var artimimpi = wrap(async (req, res) => {
  const mimpi = str(req, "mimpi");
  const html2 = await fetchPage2("tafsir_mimpi.php", "get", { mimpi, submit: " Submit! " });
  const $ = cheerio7.load(html2);
  const hasil = $(".tm-result-card").map((_, el) => ({
    mimpi: $(el).find(".tm-result-title").text().trim(),
    arti: $(el).find(".tm-result-meaning").text().trim(),
    relevansi: $(el).find(".tm-score").text().trim()
  })).get().filter((x) => x.mimpi);
  if (!hasil.length) throw bad("Tafsir mimpi tidak ditemukan");
  return ok2(res, { pencarian: mimpi, total: hasil.length, hasil, sumber: "primbon.com" });
});
var primbonRoutes = {
  arahrejeki: tanggalOnly("primbon_arah_rejeki.php"),
  artitarot: tanggalOnly("arti_kartu_tarot.php", "kirim"),
  cekpenyakit: run("cek_potensi_penyakit.php", "post", (req) => {
    const t = tgl(req);
    return { tanggal: t.d, bulan: t.m, tahun: t.y, hitung: " Submit! " };
  }),
  harinaas: tanggalOnly("primbon_hari_naas.php"),
  harisangar: tanggalOnly("hari_sangar_taliwangke.php", "kirim"),
  nagahari: tanggalOnly("rahasia_naga_hari.php"),
  pekerjaanwetonlahir: tanggalOnly("pekerjaan_weton_lahir.php"),
  rejekiweton: tanggalOnly("rejeki_hoki_weton.php"),
  tanggaljadianpernikahan: tanggalOnly("tanggal_jadian_pernikahan.php", "proses", "get"),
  wetonjawa: tanggalOnly("weton_jawa.php"),
  artimimpi,
  artinama: run("arti_nama.php", "get", (req) => ({ nama1: str(req, "nama"), proses: " Submit! " })),
  kecocokannama: namaTanggal("kecocokan_nama.php", ["nama", "tgl", "bln", "thn"], "kirim"),
  kecocokanpasangan: run("kecocokan_nama_pasangan.php", "get", (req) => ({ nama1: str(req, "cowo"), nama2: str(req, "cewe"), proses: "CEK" })),
  nomerhoki: run("nomor_hoki.php", "post", (req) => {
    const n = str(req, "nomer").replace(/\D/g, "");
    if (n.length < 6) throw bad("Parameter 'nomer' tidak valid");
    return { nomer: n, submit: " Submit! " };
  }),
  potensikeberuntungan: namaTanggal("potensi_keberuntungan.php", ["nama", "tanggal", "bulan", "tahun"]),
  sifatkarakter: namaTanggal("sifat_karakter_tanggal_lahir.php", ["nama", "tanggal", "bulan", "tahun"]),
  ramalancinta: pasangan("ramalan_cinta.php", false),
  ramalanjodoh: pasangan("ramalan_jodoh.php", true),
  suamiistri: pasangan("suami_istri.php", true)
};

// router/emoji/scrape.ts
import axios18 from "axios";
var firstEmoji = (s) => {
  const seg = Intl.Segmenter ? [...new Intl.Segmenter("en", { granularity: "grapheme" }).segment(s)].map((x) => x.segment) : [...s];
  return seg.filter((x) => new RegExp("\\p{Extended_Pictographic}|\\p{Regional_Indicator}", "u").test(x));
};
var hex = (e, keepFe0f = false) => [...e].map((c) => c.codePointAt(0).toString(16)).filter((h) => keepFe0f || h !== "fe0f").join("-");
var need6 = (req) => {
  const e = firstEmoji(q(req, "emoji", "text"))[0];
  if (!e) throw bad("Parameter 'emoji' wajib diisi dengan emoji, contoh: \u{1F600}");
  return e;
};
var DS = (v) => (e) => [hex(e), hex(e, true)].map((h) => `https://cdn.jsdelivr.net/npm/emoji-datasource-${v}@15.1.2/img/${v}/64/${h}.png`);
var VENDORS = {
  apple: DS("apple"),
  google: DS("google"),
  twitter: DS("twitter"),
  facebook: DS("facebook"),
  noto: (e) => [`https://fonts.gstatic.com/s/e/notoemoji/latest/${hex(e).replace(/-/g, "_")}/512.webp`],
  "noto-animated": (e) => [`https://fonts.gstatic.com/s/e/notoemoji/latest/${hex(e).replace(/-/g, "_")}/512.gif`],
  microsoft: async (e) => {
    const list4 = await getJson2("https://cdn.jsdelivr.net/npm/emojibase-data@15/en/data.json", 24 * 36e5);
    const h = hex(e).toUpperCase();
    const it = list4.find((x) => x.hexcode === h || x.hexcode.replace(/-FE0F/g, "") === h);
    if (!it) return [];
    const name = it.label.charAt(0).toUpperCase() + it.label.slice(1);
    const file = it.label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
    return [`https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/${encodeURIComponent(name)}/3D/${file}_3d.png`];
  }
};
var MIME = { png: "image/png", gif: "image/gif", webp: "image/webp" };
var vendor = (v) => wrap(async (req, res) => {
  const e = need6(req);
  for (const u of await VENDORS[v](e)) {
    try {
      const buf = await getBuffer(u);
      return sendImage(res, buf, MIME[u.split(".").pop()] || "image/png");
    } catch {
    }
  }
  throw bad(`Emoji ${e} tidak tersedia untuk vendor ${v}`);
});
var TENOR = "https://tenor.googleapis.com/v2/featured";
var emojimix = wrap(async (req, res) => {
  let list4 = firstEmoji(q(req, "emoji1") + q(req, "emoji2"));
  if (list4.length < 2) list4 = firstEmoji(q(req, "emoji", "text"));
  if (list4.length < 2) throw bad("Parameter 'emoji1' dan 'emoji2' wajib diisi, contoh: emoji1=\u{1F600}&emoji2=\u{1F60D}");
  const { data } = await axios18.get(TENOR, { timeout: 15e3, params: {
    key: "AIzaSyAyimkuYQYF_FXVALexPuGQctUWRURdCYQ",
    client_key: "emoji_kitchen_funbox",
    q: `${list4[0]}_${list4[1]}`,
    collection: "emoji_kitchen_v6",
    contentfilter: "high",
    media_filter: "png_transparent",
    component: "proactive"
  } });
  const r = data?.results?.[0];
  const url = r?.media_formats?.png_transparent?.url || r?.url;
  if (!url) throw bad(`Kombinasi ${list4[0]} + ${list4[1]} tidak tersedia di Emoji Kitchen`);
  if (q(req, "json")) return ok2(res, { emoji1: list4[0], emoji2: list4[1], url: proxy(req, url) });
  return sendImage(res, await getBuffer(url));
});
var emojiRoutes = {
  ...Object.fromEntries(Object.keys(VENDORS).map((v) => [v, vendor(v)])),
  emojimix
};

// router/tools/extra.ts
import axios19 from "axios";
import crypto5 from "crypto";
import dns from "dns/promises";
import sharp2 from "sharp";
import * as cheerio8 from "cheerio";
var need7 = (req, ...n) => {
  const v = q(req, ...n);
  if (!v) throw bad(`Parameter '${n[0]}' wajib diisi`);
  return v;
};
var needUrl2 = (req, n = "url") => {
  const v = need7(req, n);
  if (!/^https?:\/\//i.test(v)) throw bad(`Parameter '${n}' harus diawali http:// atau https://`);
  return v;
};
function b32(s) {
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  const out = [];
  for (const c of s.toUpperCase().replace(/[^A-Z2-7]/g, "")) bits += A.indexOf(c).toString(2).padStart(5, "0");
  for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(out);
}
var totp = wrap(async (req, res) => {
  const secret = need7(req, "secret", "code");
  const key = b32(secret);
  if (key.length < 5) throw bad("Parameter 'secret' bukan base32 yang valid");
  const step = 30, now = Math.floor(Date.now() / 1e3), ctr = Math.floor(now / step);
  const gen = (c) => {
    const b = Buffer.alloc(8);
    b.writeBigUInt64BE(BigInt(c));
    const h = crypto5.createHmac("sha1", key).update(b).digest();
    const o = h[h.length - 1] & 15;
    return String((h.readUInt32BE(o) & 2147483647) % 1e6).padStart(6, "0");
  };
  return ok2(res, { token: gen(ctr), berikutnya: gen(ctr + 1), sisa_detik: step - now % step, periode: step });
});
var cekredirect = wrap(async (req, res) => {
  let url = needUrl2(req);
  const chain = [];
  for (let i = 0; i < 15; i++) {
    const r = await axios19.get(url, { maxRedirects: 0, validateStatus: () => true, timeout: 15e3, headers: { "User-Agent": UA15 }, responseType: "stream" });
    r.data.destroy?.();
    chain.push({ url, status: r.status });
    const loc = r.headers.location;
    if (!(r.status >= 300 && r.status < 400 && loc)) break;
    url = new URL(loc, url).toString();
  }
  return ok2(res, { awal: chain[0].url, akhir: chain[chain.length - 1].url, total_redirect: chain.length - 1, rantai: chain });
});
var countdown = wrap(async (req, res) => {
  const t = need7(req, "tanggal", "date");
  const d = new Date(/T|:/.test(t) ? t : t + "T00:00:00+07:00");
  if (isNaN(+d)) throw bad("Format 'tanggal' tidak valid, contoh: 2027-01-01");
  let s = Math.floor((+d - Date.now()) / 1e3);
  const lewat = s < 0;
  s = Math.abs(s);
  return ok2(res, { target: d.toISOString(), sudah_lewat: lewat, hari: Math.floor(s / 86400), jam: Math.floor(s % 86400 / 3600), menit: Math.floor(s % 3600 / 60), detik: s % 60, total_detik: s });
});
var MT = "https://api.mail.tm";
var tempmail = wrap(async (_req, res) => {
  const { data: dom } = await axios19.get(MT + "/domains", { timeout: 15e3 });
  const domain = (dom["hydra:member"] || dom)[0]?.domain;
  if (!domain) throw new Error("Domain temp mail tidak tersedia");
  const address = `ayaka${crypto5.randomBytes(5).toString("hex")}@${domain}`, password = crypto5.randomBytes(9).toString("hex");
  await axios19.post(MT + "/accounts", { address, password }, { timeout: 15e3 });
  const { data: tk } = await axios19.post(MT + "/token", { address, password }, { timeout: 15e3 });
  return ok2(res, { email: address, token: tk.token, catatan: "Gunakan 'token' di endpoint tools/cek-msg-tmp-mail untuk membaca pesan masuk" });
});
var cekmail = wrap(async (req, res) => {
  const token = need7(req, "token");
  const H2 = { Authorization: "Bearer " + token };
  const { data } = await axios19.get(MT + "/messages", { headers: H2, timeout: 15e3 });
  const list4 = data["hydra:member"] || data || [];
  const pesan = await Promise.all(list4.slice(0, 10).map(async (m) => {
    const { data: d } = await axios19.get(MT + "/messages/" + m.id, { headers: H2, timeout: 15e3 });
    return { dari: d.from?.address, subjek: d.subject, tanggal: d.createdAt, teks: d.text || cheerio8.load(String(d.html || "")).text() };
  }));
  return ok2(res, { total: pesan.length, pesan });
});
var WMO = { 0: "Cerah", 1: "Cerah berawan", 2: "Berawan sebagian", 3: "Berawan", 45: "Berkabut", 48: "Kabut beku", 51: "Gerimis ringan", 53: "Gerimis", 55: "Gerimis lebat", 61: "Hujan ringan", 63: "Hujan sedang", 65: "Hujan lebat", 66: "Hujan beku", 67: "Hujan beku lebat", 71: "Salju ringan", 73: "Salju", 75: "Salju lebat", 80: "Hujan lokal ringan", 81: "Hujan lokal", 82: "Hujan lokal lebat", 95: "Badai petir", 96: "Badai petir + es", 99: "Badai petir + es lebat" };
async function geocode(name) {
  const { data } = await axios19.get("https://geocoding-api.open-meteo.com/v1/search", { params: { name, count: 1, language: "id" }, timeout: 15e3 });
  const g = data?.results?.[0];
  if (!g) throw bad(`Lokasi '${name}' tidak ditemukan`);
  return g;
}
var cuaca = wrap(async (req, res) => {
  const g = await geocode(need7(req, "kota", "q", "text"));
  const { data } = await axios19.get("https://api.open-meteo.com/v1/forecast", { timeout: 15e3, params: {
    latitude: g.latitude,
    longitude: g.longitude,
    timezone: "auto",
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,pressure_msl,precipitation",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
    forecast_days: 3
  } });
  const c = data.current;
  return ok2(res, {
    lokasi: `${g.name}${g.admin1 ? ", " + g.admin1 : ""}, ${g.country}`,
    latitude: g.latitude,
    longitude: g.longitude,
    zona_waktu: data.timezone,
    sekarang: { waktu: c.time, cuaca: WMO[c.weather_code] || String(c.weather_code), suhu: c.temperature_2m + "\xB0C", terasa: c.apparent_temperature + "\xB0C", kelembapan: c.relative_humidity_2m + "%", angin: c.wind_speed_10m + " km/j", arah_angin: c.wind_direction_10m + "\xB0", tekanan: c.pressure_msl + " hPa", curah_hujan: c.precipitation + " mm" },
    prakiraan: data.daily.time.map((t, i) => ({ tanggal: t, cuaca: WMO[data.daily.weather_code[i]] || "", min: data.daily.temperature_2m_min[i] + "\xB0C", max: data.daily.temperature_2m_max[i] + "\xB0C", peluang_hujan: data.daily.precipitation_probability_max[i] + "%" }))
  });
});
var cvuang = wrap(async (req, res) => {
  const from = need7(req, "from", "dari").toUpperCase(), to = need7(req, "to", "ke").toUpperCase();
  const amount = parseFloat(q(req, "amount", "jumlah") || "1");
  if (isNaN(amount)) throw bad("Parameter 'amount' harus angka");
  const { data } = await axios19.get(`https://open.er-api.com/v6/latest/${encodeURIComponent(from)}`, { timeout: 15e3 });
  if (data.result !== "success") throw bad(`Mata uang '${from}' tidak dikenal`);
  const rate = data.rates[to];
  if (!rate) throw bad(`Mata uang '${to}' tidak dikenal`);
  return ok2(res, { dari: from, ke: to, jumlah: amount, kurs: rate, hasil: +(amount * rate).toFixed(4), hasil_format: new Intl.NumberFormat("id-ID", { style: "currency", currency: to }).format(amount * rate), update: data.time_last_update_utc });
});
var decodeqr = wrap(async (req, res) => {
  const url = needUrl2(req);
  const { data } = await axios19.get("https://api.qrserver.com/v1/read-qr-code/", { params: { fileurl: url }, timeout: 2e4 });
  const s = data?.[0]?.symbol?.[0];
  if (!s || s.error || !s.data) throw bad("QR code tidak terbaca dari gambar tersebut");
  return ok2(res, { hasil: s.data });
});
var emailcheck = wrap(async (req, res) => {
  const email = need7(req, "email").toLowerCase();
  const valid = /^[^\s@]+@[^\s@]+\.[a-z0-9-]{2,}$/i.test(email);
  const domain = email.split("@")[1] || "";
  let mx = [];
  try {
    mx = valid ? await dns.resolveMx(domain) : [];
  } catch {
  }
  if (valid && !mx.length) try {
    const { data } = await axios19.get("https://dns.google/resolve", { params: { name: domain, type: "MX" }, timeout: 1e4 });
    mx = (data.Answer || []).filter((a) => a.type === 15).map((a) => {
      const [p, e] = String(a.data).split(" ");
      return { priority: +p, exchange: e.replace(/\.$/, "") };
    });
  } catch {
  }
  const disposable = /(mailinator|tempmail|10minutemail|guerrillamail|yopmail|trashmail|mail\.tm|temp-mail|sharklasers|dispostable)/i.test(domain);
  return ok2(res, { email, format_valid: valid, domain, mx_ditemukan: mx.length > 0, mx: mx.sort((a, b) => a.priority - b.priority).map((m) => m.exchange), disposable, bisa_menerima_email: valid && mx.length > 0 });
});
var randomaddress = wrap(async (req, res) => {
  const nat = (q(req, "negara", "country") || pick(["us", "gb", "au", "ca", "de", "fr", "nl", "nz"])).toLowerCase();
  const { data } = await axios19.get("https://randomuser.me/api/", { params: { nat }, timeout: 15e3 });
  const u = data.results?.[0];
  if (!u) throw new Error("Gagal membuat alamat");
  const l = u.location;
  return ok2(res, { nama: `${u.name.first} ${u.name.last}`, gender: u.gender, jalan: `${l.street.number} ${l.street.name}`, kota: l.city, provinsi: l.state, negara: l.country, kode_pos: String(l.postcode), telepon: u.phone, email: u.email, koordinat: l.coordinates });
});
var NORMAL = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
var mapFrom = (base, digits) => (c) => {
  const i = NORMAL.indexOf(c);
  if (i < 0) return c;
  if (i >= 52) return digits !== void 0 ? String.fromCodePoint(digits + i - 52) : c;
  return String.fromCodePoint(i < 26 ? base[0] + i : base[1] + i - 26);
};
var STYLES = {
  bold: mapFrom([119834, 119808], 120782),
  italic: mapFrom([119886, 119860]),
  bolditalic: mapFrom([119938, 119912]),
  script: mapFrom([120042, 120016]),
  fraktur: mapFrom([120198, 120172]),
  doublestruck: mapFrom([120146, 120120], 120792),
  sans: mapFrom([120250, 120224], 120802),
  sansbold: mapFrom([120302, 120276], 120812),
  monospace: mapFrom([120458, 120432], 120822),
  fullwidth: mapFrom([65345, 65313], 65296),
  circled: mapFrom([9424, 9398]),
  smallcaps: (c) => ({ a: "\u1D00", b: "\u0299", c: "\u1D04", d: "\u1D05", e: "\u1D07", f: "\uA730", g: "\u0262", h: "\u029C", i: "\u026A", j: "\u1D0A", k: "\u1D0B", l: "\u029F", m: "\u1D0D", n: "\u0274", o: "\u1D0F", p: "\u1D18", q: "\u01EB", r: "\u0280", s: "s", t: "\u1D1B", u: "\u1D1C", v: "\u1D20", w: "\u1D21", x: "x", y: "\u028F", z: "\u1D22" })[c.toLowerCase()] || c,
  strike: (c) => c + "\u0336",
  underline: (c) => c + "\u0332"
};
var styletext = wrap(async (req, res) => {
  const text2 = need7(req, "text");
  return ok2(res, Object.entries(STYLES).map(([name, f]) => ({ name, result: [...text2].map(f).join("") })));
});
var tinyurl = wrap(async (req, res) => {
  const url = needUrl2(req);
  const { data } = await axios19.get("https://tinyurl.com/api-create.php?url=" + encodeURIComponent(url), { timeout: 15e3, responseType: "text", headers: { "User-Agent": UA15 } });
  if (!/^https?:\/\//.test(String(data))) throw new Error("Gagal memendekkan URL");
  return ok2(res, { asli: url, pendek: String(data).trim() });
});
var webp2png = wrap(async (req, res) => {
  const buf = await getBuffer(needUrl2(req));
  return sendImage(res, await sharp2(buf, { animated: false }).png().toBuffer());
});
var whois = wrap(async (req, res) => {
  const domain = need7(req, "domain", "q").replace(/^https?:\/\//, "").split("/")[0].toLowerCase();
  const { data } = await axios19.get("https://rdap.org/domain/" + encodeURIComponent(domain), { timeout: 2e4, headers: { Accept: "application/rdap+json" } });
  const ev = (a) => data.events?.find((e) => e.eventAction === a)?.eventDate || null;
  const ent = (role) => {
    const e = (data.entities || []).find((x) => x.roles?.includes(role));
    const v = e?.vcardArray?.[1];
    return v ? (v.find((x) => x[0] === "fn") || [])[3] || null : null;
  };
  return ok2(res, { domain: data.ldhName, status: data.status, registrar: ent("registrar"), dibuat: ev("registration"), kedaluwarsa: ev("expiration"), diperbarui: ev("last changed"), nameserver: (data.nameservers || []).map((n) => n.ldhName), dnssec: data.secureDNS?.delegationSigned ?? null });
});
var subdomain = wrap(async (req, res) => {
  const domain = need7(req, "domain", "q").replace(/^https?:\/\//, "").split("/")[0].toLowerCase();
  const { data } = await axios19.get("https://api.hackertarget.com/hostsearch/", { params: { q: domain }, timeout: 2e4, responseType: "text" });
  const s = String(data);
  if (/error|API count/i.test(s) && !s.includes(",")) throw new Error(s.trim());
  const list4 = s.split("\n").filter((l) => l.includes(",")).map((l) => {
    const [host, ip] = l.split(",");
    return { host, ip };
  });
  return ok2(res, { domain, total: list4.length, subdomain: list4 });
});
var toolsExtraRoutes = {
  "2fa": totp,
  cekredirect,
  countdown,
  "create-temp-mail": tempmail,
  "cek-msg-tmp-mail": cekmail,
  cuaca,
  cvuang,
  "decode-qr": decodeqr,
  "email-check": emailcheck,
  "random-address": randomaddress,
  styletext,
  tinyurl,
  webp2png,
  whois,
  "subdomain-finder": subdomain
};

// router/islamic/extra.ts
var NABI = ["Adam", "Idris", "Nuh", "Hud", "Sholeh", "Ibrahim", "Luth", "Ismail", "Ishaq", "Yaqub", "Yusuf", "Ayyub", "Syuaib", "Musa", "Harun", "Dzulkifli", "Daud", "Sulaiman", "Ilyas", "Ilyasa", "Yunus", "Zakariya", "Yahya", "Isa", "Muhammad"];
var NABI_SRC = (n) => `https://raw.githubusercontent.com/Aiinne/scrape/main/data/kisahnabi/${n}.json`;
var norm = (s) => s.toLowerCase().replace(/^nabi\s+/, "").replace(/\s*(as|a\.s|saw)\.?$/, "").replace(/[^a-z]/g, "");
var ALIAS2 = { saleh: "Sholeh", shaleh: "Sholeh", soleh: "Sholeh", yakub: "Yaqub", syuaib: "Syuaib", syuib: "Syuaib", zakaria: "Zakariya", ilyasa: "Ilyasa", ilyasa_: "Ilyasa", isa: "Isa", ishak: "Ishaq", luth: "Luth", lut: "Luth", dzulkifl: "Dzulkifli", zulkifli: "Zulkifli" };
var kisahnabi = wrap(async (req, res) => {
  const raw = q(req, "nabi", "text", "q");
  const key = raw ? norm(raw) : "";
  const nama = !key ? pick(NABI) : NABI.find((n) => n.toLowerCase() === key) || ALIAS2[key] || NABI.find((n) => n.toLowerCase().startsWith(key));
  if (!nama || !NABI.includes(nama)) throw bad(`Nabi '${raw}' tidak ditemukan. Pilihan: ${NABI.join(", ")}`);
  const d = await getJson2(NABI_SRC(nama), 24 * 36e5);
  return ok2(res, { nabi: d.name, tahun_kelahiran: d.thn_kelahiran, usia: d.usia, tempat: d.tmp, gambar: d.image_url || null, kisah: String(d.description || "").trim(), daftar_nabi: NABI });
});
var tafsirsurah = wrap(async (req, res) => {
  const n = parseInt(q(req, "surah", "nomor", "text"), 10);
  if (!n || n < 1 || n > 114) throw bad("Parameter 'surah' wajib diisi (nomor 1-114)");
  const ayat = parseInt(q(req, "ayat"), 10);
  const { data: d } = await getJson2(`https://equran.id/api/v2/tafsir/${n}`, 24 * 36e5);
  let tafsir = d.tafsir;
  if (ayat) {
    tafsir = tafsir.filter((t) => t.ayat === ayat);
    if (!tafsir.length) throw bad(`Ayat ${ayat} tidak ada di surah ${d.namaLatin} (1-${d.jumlahAyat})`);
  }
  return ok2(res, { nomor: d.nomor, nama: d.nama, nama_latin: d.namaLatin, arti: d.arti, jumlah_ayat: d.jumlahAyat, tempat_turun: d.tempatTurun, deskripsi: String(d.deskripsi || "").replace(/<[^>]+>/g, ""), tafsir, sumber: "equran.id (Tafsir Kemenag)" });
});
var niat = (nama) => wrap(async (_req, res) => {
  const n = NIAT_SHOLAT.find((x) => x.nama.toLowerCase().includes(nama));
  if (!n) throw new Error("Data niat tidak tersedia");
  return ok2(res, n);
});
var islamicExtraRoutes = {
  kisahnabi,
  tafsirsurah,
  niatshubuh: niat("subuh"),
  niatdzuhur: niat("dzuhur"),
  niatashar: niat("ashar"),
  niatmaghrib: niat("maghrib"),
  niatisya: niat("isya")
};

// router/search/extra.ts
import axios20 from "axios";
var BMKG = "https://data.bmkg.go.id/DataMKG/TEWS/";
var fmt = (g) => ({ tanggal: g.Tanggal, jam: g.Jam, waktu: g.DateTime, magnitude: g.Magnitude, kedalaman: g.Kedalaman, koordinat: g.Coordinates, lintang: g.Lintang, bujur: g.Bujur, wilayah: g.Wilayah, potensi: g.Potensi || null, dirasakan: g.Dirasakan || null, shakemap: g.Shakemap ? BMKG + g.Shakemap : null });
var gempa = wrap(async (req, res) => {
  const jenis = (q(req, "jenis", "type") || "terkini").toLowerCase();
  const file = jenis === "terbaru" || jenis === "m5" ? "gempaterkini.json" : jenis === "dirasakan" ? "gempadirasakan.json" : "autogempa.json";
  const { data } = await axios20.get(BMKG + file, { timeout: 15e3, headers: { "User-Agent": UA15 } });
  const g = data?.Infogempa?.gempa;
  if (!g) throw new Error("Data BMKG tidak tersedia");
  return ok2(res, Array.isArray(g) ? g.map(fmt) : fmt(g), "Sukses (sumber: BMKG)");
});
async function geo(name) {
  const { data } = await axios20.get("https://geocoding-api.open-meteo.com/v1/search", { params: { name, count: 1, language: "id" }, timeout: 15e3 });
  const g = data?.results?.[0];
  if (!g) throw bad(`Lokasi '${name}' tidak ditemukan`);
  return { nama: `${g.name}${g.admin1 ? ", " + g.admin1 : ""}, ${g.country}`, lat: g.latitude, lon: g.longitude };
}
var hav = (a, b) => {
  const R = 6371, r = (x) => x * Math.PI / 180;
  const dl = r(b.lat - a.lat), dn = r(b.lon - a.lon);
  const h = Math.sin(dl / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dn / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
var jarak = wrap(async (req, res) => {
  const from = q(req, "from", "dari"), to = q(req, "to", "ke");
  if (!from || !to) throw bad("Parameter 'from' dan 'to' wajib diisi, contoh: from=denpasar&to=surabaya");
  const [a, b] = await Promise.all([geo(from), geo(to)]);
  let rute = null;
  try {
    const { data } = await axios20.get(`https://router.project-osrm.org/route/v1/driving/${a.lon},${a.lat};${b.lon},${b.lat}`, { params: { overview: "false" }, timeout: 15e3 });
    const r = data?.routes?.[0];
    if (r) {
      const m = Math.round(r.duration / 60);
      rute = { jarak_km: +(r.distance / 1e3).toFixed(1), durasi_menit: m, durasi: `${Math.floor(m / 60)} jam ${m % 60} menit` };
    }
  } catch {
  }
  return ok2(res, { dari: a, ke: b, jarak_lurus_km: +hav(a, b).toFixed(1), rute_mobil: rute, peta: `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${a.lat},${a.lon};${b.lat},${b.lon}` });
});
var searchExtraRoutes = { gempa, jarak };

// router/stalker/extra.ts
import axios21 from "axios";
var need8 = (req, ...n) => {
  const v = q(req, ...n);
  if (!v) throw bad(`Parameter '${n[0]}' wajib diisi`);
  return v;
};
var npm = wrap(async (req, res) => {
  const name = need8(req, "package", "q", "username").toLowerCase();
  const { data: d } = await axios21.get("https://registry.npmjs.org/" + name.replace("/", "%2F"), { timeout: 15e3 }).catch((e) => {
    if (e.response?.status === 404) throw bad(`Package '${name}' tidak ditemukan`);
    throw e;
  });
  let dl = null;
  try {
    dl = (await axios21.get("https://api.npmjs.org/downloads/point/last-week/" + name, { timeout: 1e4 })).data.downloads;
  } catch {
  }
  const latest = d["dist-tags"]?.latest, v = d.versions?.[latest] || {};
  return ok2(res, { nama: d.name, deskripsi: d.description, versi_terbaru: latest, total_versi: Object.keys(d.versions || {}).length, lisensi: d.license || v.license, author: d.author?.name || v.author?.name || null, maintainers: (d.maintainers || []).map((m) => m.name), keywords: d.keywords || [], homepage: d.homepage || null, repository: d.repository?.url || null, dibuat: d.time?.created, diperbarui: d.time?.modified, download_mingguan: dl, dependencies: Object.keys(v.dependencies || {}), url: "https://www.npmjs.com/package/" + d.name });
});
var repo = wrap(async (req, res) => {
  let r = need8(req, "repo", "q", "url").replace(/^https?:\/\/github\.com\//, "").replace(/\.git$/, "").split("/").slice(0, 2).join("/");
  if (!/^[\w.-]+\/[\w.-]+$/.test(r)) throw bad("Format 'repo' harus owner/nama, contoh: axios/axios");
  const H2 = { "User-Agent": UA15, Accept: "application/vnd.github+json" };
  const { data: d } = await axios21.get("https://api.github.com/repos/" + r, { timeout: 15e3, headers: H2 }).catch((e) => {
    if (e.response?.status === 404) throw bad(`Repo '${r}' tidak ditemukan`);
    throw e;
  });
  return ok2(res, { nama: d.full_name, deskripsi: d.description, owner: d.owner?.login, avatar: d.owner?.avatar_url, url: d.html_url, bahasa: d.language, topik: d.topics || [], stars: d.stargazers_count, forks: d.forks_count, watchers: d.subscribers_count, issues_terbuka: d.open_issues_count, lisensi: d.license?.spdx_id || null, branch_default: d.default_branch, ukuran_kb: d.size, fork: d.fork, arsip: d.archived, dibuat: d.created_at, diperbarui: d.updated_at, push_terakhir: d.pushed_at, clone: d.clone_url });
});
var roblox = wrap(async (req, res) => {
  const username = need8(req, "username", "q");
  const { data: u } = await axios21.post("https://users.roblox.com/v1/usernames/users", { usernames: [username], excludeBannedUsers: false }, { timeout: 15e3 });
  const id = u?.data?.[0]?.id;
  if (!id) throw bad(`User Roblox '${username}' tidak ditemukan`);
  const get3 = (url) => axios21.get(url, { timeout: 15e3 }).then((r) => r.data).catch(() => null);
  const [info4, fr, fo, fg, av] = await Promise.all([
    get3(`https://users.roblox.com/v1/users/${id}`),
    get3(`https://friends.roblox.com/v1/users/${id}/friends/count`),
    get3(`https://friends.roblox.com/v1/users/${id}/followers/count`),
    get3(`https://friends.roblox.com/v1/users/${id}/followings/count`),
    get3(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${id}&size=420x420&format=Png`)
  ]);
  return ok2(res, { id, username: info4?.name, display_name: info4?.displayName, deskripsi: info4?.description, dibuat: info4?.created, banned: info4?.isBanned, verified: info4?.hasVerifiedBadge, teman: fr?.count ?? null, followers: fo?.count ?? null, following: fg?.count ?? null, avatar: av?.data?.[0]?.imageUrl || null, profil: `https://www.roblox.com/users/${id}/profile` });
});
var genshin = wrap(async (req, res) => {
  const uid = need8(req, "uid", "id").replace(/\D/g, "");
  if (uid.length < 9) throw bad("Parameter 'uid' tidak valid (9-10 digit)");
  const { data } = await axios21.get(`https://enka.network/api/uid/${uid}?info`, { timeout: 2e4, headers: { "User-Agent": "AyakaSync-RestApi/1.0" } }).catch((e) => {
    if (e.response?.status === 404 || e.response?.status === 400) throw bad(`UID ${uid} tidak ditemukan`);
    throw e;
  });
  const p = data.playerInfo || {};
  return ok2(res, { uid: data.uid, nickname: p.nickname, level: p.level, world_level: p.worldLevel, signature: p.signature || "", achievement: p.finishAchievementNum, spiral_abyss: p.towerFloorIndex ? `${p.towerFloorIndex}-${p.towerLevelIndex}` : null, namecard_id: p.nameCardId, avatar_id: p.profilePicture?.avatarId || null, showcase: (p.showAvatarInfoList || []).map((a) => ({ avatar_id: a.avatarId, level: a.level })), region: data.region || null, profil: `https://enka.network/u/${uid}` });
});
var stalkerExtraRoutes = { npm, repo, roblox, genshin };

// router/tools/_freeconvert.ts
var SITE2 = "https://www.freeconvert.com";
var API2 = "https://api.freeconvert.com/v1";
var UA18 = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
var CHUNK_SIZE = 2097152;
var MAX_FILE_BYTES = 1073741824;
var NULL_BEARER = null;
var TARGETS = [
  "3gp",
  "7z",
  "aac",
  "aiff",
  "alac",
  "amr",
  "android-audio",
  "android-video",
  "apng",
  "avi",
  "azw3",
  "bmp",
  "csv",
  "doc",
  "docx",
  "emf",
  "eps",
  "epub",
  "excel",
  "flac",
  "flv",
  "gif",
  "gz",
  "html",
  "ico",
  "ipad-audio",
  "ipad-video",
  "iphone-audio",
  "iphone-video",
  "ipod-audio",
  "jpeg",
  "jpg",
  "kindle-video",
  "m4a",
  "mkv",
  "mobi",
  "mobile-video",
  "mov",
  "mp3",
  "mp4",
  "odd",
  "odp",
  "ods",
  "odt",
  "ogg",
  "ogv",
  "pdf",
  "png",
  "ppt",
  "pptx",
  "ps",
  "psd",
  "psp-video",
  "rar",
  "rtf",
  "svg",
  "tar",
  "targz",
  "text",
  "tga",
  "tgz",
  "tiff",
  "txt",
  "wav",
  "webm",
  "webp",
  "wma",
  "wmf",
  "wmv",
  "word",
  "xbox-video",
  "xls",
  "xlsx",
  "xml",
  "zip"
];
var CATEGORIES = [
  { slug: "video", name: "Video Converter", sources: 33, pairs: 849 },
  { slug: "audio", name: "Audio Converter", sources: 27, pairs: 611 },
  { slug: "image", name: "Image / Vector / RAW Converter", sources: 76, pairs: 923 },
  { slug: "document", name: "Document / Office Converter", sources: 33, pairs: 203 },
  { slug: "ebook", name: "Ebook / Comic Converter", sources: 10, pairs: 49 },
  { slug: "archive", name: "Archive Converter", sources: 7, pairs: 42 }
];
var TOOLS = [
  { slug: "video-converter", name: "Video Converter", category: "Convert", operation: "convert", provenLive: true, note: "mp4 to webm proven live anon" },
  { slug: "audio-converter", name: "Audio Converter", category: "Convert", operation: "convert", provenLive: true, note: "wav to mp3 proven live anon" },
  { slug: "image-converter", name: "Image Converter", category: "Convert", operation: "convert", provenLive: true, note: "png to jpg proven live anon, upload and URL import" },
  { slug: "document-converter", name: "Document Converter", category: "Convert", operation: "convert", provenLive: true, note: "pdf to docx proven live anon" },
  { slug: "ebook-converter", name: "Ebook Converter", category: "Convert", operation: "convert", provenLive: false, note: "mapped via generic convert, sparse epub/mobi/azw3/pdf graph" },
  { slug: "pdf-converter", name: "PDF Converter", category: "Convert", operation: "convert", provenLive: true, note: "pdf to docx proven live anon" },
  { slug: "archive-converter", name: "Archive Converter", category: "Convert", operation: "convert", provenLive: false, note: "mapped via generic convert, zip/rar/7z/tar/targz/tgz/gz cross-product" },
  { slug: "vector-converter", name: "Vector Converter", category: "Convert", operation: "convert", provenLive: false, note: "mapped via generic convert" },
  { slug: "ocr-converter", name: "OCR Converter", category: "Convert", operation: "convert", provenLive: false, note: "mapped, image to text/word pair pages" },
  { slug: "gif-maker", name: "GIF Maker / Video to GIF", category: "Convert", operation: "convert", provenLive: false, note: "mapped via generic convert to gif" },
  { slug: "compress-pdf", name: "Compress PDF", category: "Compress", operation: "compress", provenLive: true, note: "pdf_compression_level defaults to screen; tiny PDFs may grow instead of shrink" },
  { slug: "compress-jpeg", name: "Compress JPEG", category: "Compress", operation: "compress", provenLive: false },
  { slug: "compress-png", name: "Compress PNG", category: "Compress", operation: "compress", provenLive: false },
  { slug: "image-compressor", name: "Image Compressor", category: "Compress", operation: "compress", provenLive: false },
  { slug: "video-compressor", name: "Video Compressor", category: "Compress", operation: "compress", provenLive: false, note: "nvenc codecs are premium" },
  { slug: "mp3-compressor", name: "MP3 Compressor", category: "Compress", operation: "compress", provenLive: false },
  { slug: "wav-compressor", name: "WAV Compressor", category: "Compress", operation: "compress", provenLive: false },
  { slug: "gif-compressor", name: "GIF Compressor", category: "Compress", operation: "compress", provenLive: false },
  { slug: "merge-pdf", name: "Merge PDF", category: "PDF Tools", operation: "merge", provenLive: true, note: "merge task takes output_format only; free merge limit 15 files" },
  { slug: "split-pdf", name: "Split PDF", category: "PDF Tools", operation: "convert", provenLive: false, note: "mapped pdf to pdf options" },
  { slug: "crop-pdf", name: "Crop PDF", category: "PDF Tools", operation: "convert", provenLive: false, note: "mapped pdf to pdf options" },
  { slug: "rotate-pdf", name: "Rotate PDF", category: "PDF Tools", operation: "convert", provenLive: false, note: "mapped pdf to pdf options" },
  { slug: "organize-pdf", name: "Organize PDF", category: "PDF Tools", operation: "convert", provenLive: false, note: "mapped pdf to pdf options" },
  { slug: "pdf-page-remover", name: "PDF Page Remover", category: "PDF Tools", operation: "convert", provenLive: false, note: "mapped pdf to pdf options" },
  { slug: "extract-pages-from-pdf", name: "Extract Pages from PDF", category: "PDF Tools", operation: "convert", provenLive: false, note: "mapped pdf to pdf options" },
  { slug: "extract-images-from-pdf", name: "Extract Images from PDF", category: "PDF Tools", operation: "convert", provenLive: false, note: "mapped convert_or_extract extract" },
  { slug: "flatten-pdf", name: "Flatten PDF", category: "PDF Tools", operation: "convert", provenLive: false, note: "mapped flatten_pdf option" },
  { slug: "resize-pdf", name: "Resize PDF", category: "PDF Tools", operation: "convert", provenLive: false, note: "mapped pdf to pdf options" },
  { slug: "password-protect-pdf", name: "Password Protect PDF", category: "PDF Tools", operation: "convert", provenLive: false, note: "mapped pdf_protect_password option, own password only" },
  { slug: "unlock-pdf", name: "Unlock PDF", category: "PDF Tools", operation: "convert", provenLive: false, note: "own-file password removal, not a cracker" },
  { slug: "crop-video", name: "Crop Video", category: "Editors", operation: "convert", provenLive: false, note: "mapped via convert options" },
  { slug: "video-trimmer", name: "Video Trimmer", category: "Editors", operation: "trim", provenLive: false, note: "mapped cut_start_trim/cut_end_trim options" },
  { slug: "unit-converter", name: "Unit Converter", category: "Others", operation: null, provenLive: false, note: "732 catalog pages, not run by this module" },
  { slug: "time-converter", name: "Time Zone Converter", category: "Others", operation: null, provenLive: false, note: "3080 catalog pair pages, not run by this module" }
];
var MIME2 = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  bmp: "image/bmp",
  svg: "image/svg+xml",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  ogg: "audio/ogg",
  flac: "audio/flac",
  m4a: "audio/mp4",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  mkv: "video/x-matroska",
  avi: "video/x-msvideo",
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  epub: "application/epub+zip",
  zip: "application/zip",
  txt: "text/plain",
  csv: "text/csv",
  html: "text/html"
};
var mimeOf = (ext) => MIME2[ext] || "application/octet-stream";
var fail21 = (code, message, extra = {}) => {
  throw Object.assign(new Error(message), { code, ...extra });
};
var sleep6 = (ms) => new Promise((resolve3) => setTimeout(resolve3, ms));
var isBytes = (value) => Buffer.isBuffer(value) || value instanceof Uint8Array || value instanceof ArrayBuffer;
var toBuffer = (value) => Buffer.isBuffer(value) ? value : Buffer.from(value instanceof ArrayBuffer ? new Uint8Array(value) : value);
var cleanFormat = (value) => String(value || "").trim().toLowerCase().replace(/^\./, "");
var extOf = (filename) => cleanFormat(String(filename || "").split(/[?#]/)[0].split(".").pop());
var baseOf = (filename) => String(filename || "file").split(/[\\/]/).pop().replace(/\.[^.]*$/, "") || "file";
var sanitize = (text2) => String(text2 || "").replace(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g, "[token]").replace(/Bearer\s+\S+/gi, "Bearer [redacted]").replace(/(signature|token|api[_-]?key|password|secret)\s*[=:]\s*\S+/gi, "$1=[redacted]").replace(/<[^>]+>/g, " ").replace(/https?:\/\/\S+/g, "[url]").replace(/\/[A-Za-z0-9._/-]{12,}/g, "[path]").replace(/\s+/g, " ").trim().slice(0, 300);
var catalog = () => ({
  pairs: 2677,
  sources: 186,
  targets: TARGETS.length,
  targetFormats: [...TARGETS],
  categories: CATEGORIES.map((item) => ({ ...item })),
  compressors: TOOLS.filter((item) => item.category === "Compress").map((item) => item.slug),
  pdfTools: TOOLS.filter((item) => item.category === "PDF Tools").map((item) => item.slug)
});
var headers2 = (token) => ({
  "user-agent": UA18,
  accept: "application/json",
  origin: SITE2,
  referer: `${SITE2}/`,
  ...token !== void 0 ? { authorization: `Bearer ${token}` } : {}
});
var readBody = async (response) => {
  const text2 = await response.text();
  try {
    return JSON.parse(text2);
  } catch {
    return { message: text2.slice(0, 300) };
  }
};
var apiError = (stage, response, data) => {
  const detail6 = sanitize(data?.errors?.[0]?.message || data?.message || data?.error || "");
  if (/captcha|recaptcha|challenge/i.test(detail6)) fail21("FREECONVERT_CAPTCHA", `Converter meminta captcha saat ${stage}`, { status: response.status });
  if (response.status === 402 || /limit exceeded|daily operations/i.test(detail6)) fail21("FREECONVERT_LIMIT", "Batas harian converter gratis sudah habis, coba lagi nanti", { status: response.status });
  if (response.status === 429) fail21("FREECONVERT_RATE_LIMITED", `Converter sedang dibatasi (rate limit) saat ${stage}`, { status: 429 });
  if (response.status === 401 || response.status === 403) fail21("FREECONVERT_NOT_LIVE", `Akses guest ditolak saat ${stage} (${response.status})${detail6 ? `: ${detail6}` : ""}`, { status: response.status });
  fail21(`FREECONVERT_${stage.toUpperCase()}_FAILED`, `Proses ${stage} gagal (${response.status})${detail6 ? `: ${detail6}` : ""}`, { status: response.status });
};
var request = async (stage, url, init = {}, retries = 3) => {
  let lastError = null;
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      const response = await fetch(url, { ...init, signal: AbortSignal.timeout(init.timeoutMs || 12e4) });
      if (response.status >= 500 && attempt < retries - 1) {
        await response.text().catch(() => "");
        await sleep6(1500 * (attempt + 1));
        continue;
      }
      return response;
    } catch (error) {
      lastError = error;
      if (attempt < retries - 1) await sleep6(1500 * (attempt + 1));
    }
  }
  fail21(`FREECONVERT_${stage.toUpperCase()}_FAILED`, `Gangguan jaringan saat ${stage}: ${sanitize(lastError?.message || "unknown")}`);
};
var guestToken = async (options2) => {
  try {
    const response = await request("guest", `${API2}/account/guest`, { headers: headers2(), timeoutMs: options2.timeoutMs }, 2);
    if (!response.ok) return null;
    const token = (await response.text()).trim();
    return token.length > 40 && !token.includes(" ") ? token : null;
  } catch {
    return null;
  }
};
var normalizeInput = (input, options2) => {
  if (typeof input === "string" && /^https?:\/\//i.test(input)) {
    return { url: input, filename: options2.filename || decodeURIComponent(input.split(/[?#]/)[0].split("/").pop() || "file") };
  }
  if (isBytes(input)) {
    return { buffer: toBuffer(input), filename: options2.filename || `file.${cleanFormat(options2.from || options2.inputFormat) || "bin"}` };
  }
  if (input && typeof input === "object" && input.url) {
    return { url: String(input.url), filename: input.filename || options2.filename || decodeURIComponent(String(input.url).split(/[?#]/)[0].split("/").pop() || "file") };
  }
  const data = input?.buffer ?? input?.data ?? input?.bytes;
  if (isBytes(data)) {
    return { buffer: toBuffer(data), filename: input.filename || options2.filename || `file.${cleanFormat(options2.from || options2.inputFormat) || "bin"}` };
  }
  fail21("FREECONVERT_INVALID_INPUT", "Input harus URL publik http(s) atau file (base64)");
};
var identifierFor = (buffer, filename) => {
  const clean5 = filename.replace(/[^0-9a-zA-Z_-]/g, "");
  const short = clean5.length >= 40 ? `${clean5.slice(0, 20)}-${clean5.slice(-20)}` : clean5;
  return `${buffer.length}-${5e3 + Math.floor(Math.random() * 1e3)}-${short}.${extOf(filename) || "bin"}`;
};
var uploadFile = async (form, file, options2) => {
  const buffer = file.buffer;
  if (buffer.length > MAX_FILE_BYTES) fail21("FREECONVERT_PREMIUM", "File melebihi batas 1 GB", { size: buffer.length });
  const identifier = identifierFor(buffer, file.filename);
  const chunkUrl = form.url.replace("api/upload", "api/resumable").replace("server", "s");
  const joinUrl = form.url.replace("api/upload", "api/resumable/join").replace("server", "s");
  const completeUrl = form.url.replace("server", "s");
  const totalChunks = Math.max(1, Math.ceil(buffer.length / CHUNK_SIZE));
  const h = { "user-agent": UA18, origin: SITE2, referer: `${SITE2}/` };
  for (let index = 0; index < totalChunks; index++) {
    const chunk2 = buffer.subarray(index * CHUNK_SIZE, Math.min(buffer.length, (index + 1) * CHUNK_SIZE));
    const fields = {
      resumableChunkNumber: String(index + 1),
      resumableChunkSize: String(CHUNK_SIZE),
      resumableCurrentChunkSize: String(chunk2.length),
      resumableTotalSize: String(buffer.length),
      resumableType: MIME2[extOf(file.filename)] || "application/octet-stream",
      resumableIdentifier: identifier,
      resumableFilename: file.filename,
      resumableRelativePath: file.filename,
      resumableTotalChunks: String(totalChunks)
    };
    const body = new FormData();
    for (const [key, value] of Object.entries(fields)) body.append(key, value);
    body.append("file", new Blob([chunk2]), file.filename);
    const response = await request("upload", `${chunkUrl}?${new URLSearchParams(fields)}`, { method: "POST", headers: h, body, timeoutMs: options2.timeoutMs });
    const data = await readBody(response);
    if (!response.ok) apiError("upload", response, data);
  }
  const joinBody = new FormData();
  joinBody.append("identifier", identifier);
  joinBody.append("fileSize", String(buffer.length));
  const joinResponse = await request("join", joinUrl, { method: "POST", headers: h, body: joinBody, timeoutMs: options2.timeoutMs });
  const joinData = await readBody(joinResponse);
  if (!joinResponse.ok) apiError("join", joinResponse, joinData);
  const completeBody = new FormData();
  completeBody.append("identifier", identifier);
  completeBody.append("fileName", file.filename);
  completeBody.append("signature", form.parameters?.signature || "");
  const completeResponse = await request("complete", completeUrl, { method: "POST", headers: h, body: completeBody, timeoutMs: options2.timeoutMs });
  const completeData = await readBody(completeResponse);
  if (!completeResponse.ok) apiError("complete", completeResponse, completeData);
};
var runJob = async (tasks, uploads, options2) => {
  const token = await guestToken(options2);
  const auth = token || NULL_BEARER;
  const createResponse = await request(
    "create",
    `${API2}/process/jobs`,
    { method: "POST", headers: { ...headers2(auth), "content-type": "application/json" }, body: JSON.stringify({ tasks }), timeoutMs: options2.timeoutMs }
  );
  const job = await readBody(createResponse);
  if (!createResponse.ok) apiError("create", createResponse, job);
  if (!job.id || !Array.isArray(job.tasks)) fail21("FREECONVERT_CREATE_FAILED", "Respon job tidak berisi id/tasks");
  for (const upload3 of uploads) {
    const task = job.tasks.find((item) => item.name === upload3.name) || job.tasks.find((item) => item.operation === "import/upload" && item.result?.form);
    if (!task?.result?.form?.url) fail21("FREECONVERT_CREATE_FAILED", "Task import tidak punya form upload");
    await uploadFile(task.result.form, upload3.file, options2);
  }
  const deadline = Date.now() + (options2.pollTimeoutMs || 6e5);
  let current = job;
  while (Date.now() < deadline) {
    await sleep6(options2.pollIntervalMs || 2e3);
    const pollResponse = await request("poll", `${API2}/process/jobs/${encodeURIComponent(job.id)}?short=yes`, { headers: headers2(auth), timeoutMs: options2.timeoutMs });
    const data = await readBody(pollResponse);
    if (!pollResponse.ok) apiError("poll", pollResponse, data);
    current = data;
    if (data.status === "completed" || data.status === "failed" || data.status === "deleted") break;
  }
  if (current.status !== "completed") {
    const failedTask = (current.tasks || []).find((item) => item.status === "failed");
    const code = sanitize(failedTask?.result?.errorCode || "");
    const detail6 = sanitize(failedTask?.result?.msg || failedTask?.result?.message || "");
    if (/out_of_conversion_minutes|daily_operations/i.test(code)) fail21("FREECONVERT_LIMIT", "Batas harian converter gratis sudah habis, coba lagi nanti", { errorCode: code });
    if (/captcha/i.test(`${code} ${detail6}`)) fail21("FREECONVERT_CAPTCHA", "Converter meminta captcha", { errorCode: code });
    if (!current.status || current.status === "processing" || current.status === "created") {
      fail21("FREECONVERT_TIMEOUT", "Konversi terlalu lama (melebihi batas waktu server). Coba file yang lebih kecil.", { jobId: job.id });
    }
    fail21("FREECONVERT_JOB_FAILED", `Konversi ${current.status}${code ? ` (${code})` : ""}${detail6 ? `: ${detail6}` : ""}`, { errorCode: code || null, status: current.status || null });
  }
  const exportTask = (current.tasks || []).find((item) => item.operation === "export/url") || (current.tasks || []).at(-1);
  const url = exportTask?.result?.url || exportTask?.output?.url;
  if (!url) fail21("FREECONVERT_EXPORT_FAILED", "Konversi selesai tapi link hasil tidak ada");
  if (options2.skipDownload) return { buffer: null, url, size: null, contentType: null, jobStatus: current.status, jobId: job.id };
  const downloadResponse = await request("download", url, { headers: { "user-agent": UA18 }, timeoutMs: options2.timeoutMs });
  if (!downloadResponse.ok) apiError("download", downloadResponse, await readBody(downloadResponse));
  const buffer = Buffer.from(await downloadResponse.arrayBuffer());
  if (!buffer.length) fail21("FREECONVERT_EXPORT_FAILED", "File hasil kosong");
  return { buffer, url, size: buffer.length, contentType: downloadResponse.headers.get("content-type"), jobStatus: current.status, jobId: job.id };
};
var advancedOf = (options2) => options2.options || options2.advanced || {};
var checkCodecs = (options2) => {
  const values = Object.values(advancedOf(options2)).map((value) => String(value));
  if (values.some((value) => value.endsWith("_nvenc"))) fail21("FREECONVERT_PREMIUM", "Codec GPU NVENC hanya untuk premium");
};
var outExt = (to) => to === "word" ? "docx" : to === "excel" ? "xlsx" : to === "text" ? "txt" : to;
var singleJob = async (operation, input, options2) => {
  checkCodecs(options2);
  const file = normalizeInput(input, options2);
  const from = cleanFormat(options2.from || options2.inputFormat || extOf(file.filename));
  const to = cleanFormat(options2.to || options2.outputFormat || (operation === "compress" ? from : ""));
  if (!from || !to) fail21("FREECONVERT_INVALID_INPUT", "Parameter 'from' dan 'to' diperlukan (from bisa otomatis dari nama file)");
  const advanced2 = { ...advancedOf(options2) };
  if (operation === "compress" && from === "pdf" && to === "pdf" && !advanced2.pdf_compression_level) advanced2.pdf_compression_level = "screen";
  const work = { operation, input: "import", input_format: from, output_format: to, options: advanced2 };
  const tasks = file.url ? { import: { operation: "import/url", url: file.url, filename: file.filename }, work, "export-url": { operation: "export/url", input: "work" } } : { import: { operation: "import/upload" }, work, "export-url": { operation: "export/url", input: "work" } };
  const result = await runJob(tasks, file.url ? [] : [{ name: "import", file }], options2);
  const filename = options2.outputFilename || `${baseOf(file.filename)}.${outExt(to)}`;
  return { filename, from, to, operation, size: result.size, buffer: result.buffer, contentType: result.contentType, url: result.url, jobId: result.jobId };
};
var convert3 = (input, options2 = {}) => singleJob("convert", input, options2);
var compress = (input, options2 = {}) => singleJob("compress", input, options2);
var merge = async (inputs, options2 = {}) => {
  checkCodecs(options2);
  if (!Array.isArray(inputs) || inputs.length < 2) fail21("FREECONVERT_INVALID_INPUT", "Merge butuh minimal 2 file");
  if (inputs.length > 15) fail21("FREECONVERT_PREMIUM", "Merge gratis maksimal 15 file");
  const files = inputs.map((input) => normalizeInput(input, options2));
  const from = cleanFormat(options2.from || options2.inputFormat || extOf(files[0].filename) || "pdf");
  const to = cleanFormat(options2.to || options2.outputFormat || from);
  const tasks = {};
  const uploads = [];
  files.forEach((file, index) => {
    const name = `import-${index}`;
    if (file.url) tasks[name] = { operation: "import/url", url: file.url, filename: file.filename };
    else {
      tasks[name] = { operation: "import/upload" };
      uploads.push({ name, file });
    }
  });
  tasks["work"] = { operation: "merge", input: files.map((_f, index) => `import-${index}`), output_format: to, options: advancedOf(options2) };
  tasks["export-url"] = { operation: "export/url", input: "work" };
  const result = await runJob(tasks, uploads, options2);
  return {
    filename: options2.outputFilename || `merged.${outExt(to)}`,
    from,
    to,
    operation: "merge",
    inputs: files.length,
    size: result.size,
    buffer: result.buffer,
    contentType: result.contentType,
    url: result.url,
    jobId: result.jobId
  };
};
var formats = async (operation = "convert", inputFormat, options2 = {}) => {
  const op2 = cleanFormat(operation) || "convert";
  const from = cleanFormat(inputFormat);
  if (!from) fail21("FREECONVERT_INVALID_INPUT", "Parameter 'from' diperlukan");
  const response = await request("formats", `${API2}/query/view/options?operation=${encodeURIComponent(op2)}&input_format=${encodeURIComponent(from)}`, { headers: headers2(), timeoutMs: options2.timeoutMs });
  const data = await readBody(response);
  if (!response.ok) apiError("formats", response, data);
  if (data.type === false) return { operation: op2, inputFormat: from, type: null, supported: false, defaultTarget: null, targetCount: 0, targets: [] };
  const targets = Object.entries(data.targets || {}).flatMap(([category2, list4]) => (list4 || []).map((item) => ({
    name: item.name,
    slug: item.slug,
    ext: item.ext,
    type: item.type,
    category: category2,
    device: Boolean(item.device)
  })));
  return { operation: op2, inputFormat: from, type: data.type, supported: true, defaultTarget: data.defaultTarget || null, targetCount: targets.length, targets };
};
var advancedOptions = async (operation, inputFormat, outputFormat, options2 = {}) => {
  const op2 = cleanFormat(operation) || "convert";
  const from = cleanFormat(inputFormat);
  const to = cleanFormat(outputFormat);
  if (!from || !to) fail21("FREECONVERT_INVALID_INPUT", "Parameter 'from' dan 'to' diperlukan");
  const response = await request("options", `${API2}/query/options/${encodeURIComponent(op2)}?input_format=${encodeURIComponent(from)}&output_format=${encodeURIComponent(to)}`, { headers: headers2(), timeoutMs: options2.timeoutMs });
  const data = await readBody(response);
  if (response.status === 404) fail21("FREECONVERT_NOT_SUPPORTED", `Tidak ada opsi ${op2} untuk ${from} ke ${to}; pasangan format mungkin tidak didukung`, { status: 404 });
  if (!response.ok) apiError("options", response, data);
  const list4 = (data.options || []).map((item) => ({
    name: item.name,
    label: item.label || item.name,
    hint: item.hint || null,
    dataType: item.data_type || null,
    type: item.type || null,
    defaultValue: item.default_value ?? null,
    enumValues: (item.enum_values || []).map((entry) => ({ value: entry.value, label: entry.label || String(entry.value) })),
    conditions: item.conditions || null
  }));
  return { operation: op2, inputFormat: from, outputFormat: to, optionCount: list4.length, options: list4 };
};
var limits = async (options2 = {}) => {
  const response = await request("limits", `${API2}/process/user/free-subscription`, { headers: headers2(NULL_BEARER), timeoutMs: options2.timeoutMs });
  const data = await readBody(response);
  if (!response.ok) apiError("limits", response, data);
  const plan = data.plan || data;
  let minutesPerTask = null;
  try {
    const settingResponse = await request("limits", `${API2}/server/settings/guest_minutes_per_task`, { headers: headers2(), timeoutMs: options2.timeoutMs }, 2);
    if (settingResponse.ok) {
      const setting = await readBody(settingResponse);
      const parsed = Number(setting.value);
      minutesPerTask = Number.isFinite(parsed) ? parsed : null;
    }
  } catch {
    minutesPerTask = null;
  }
  return {
    plan: data.planName || plan.name || "Free",
    conversionMinutesPerDay: plan.conversionMinutes ?? null,
    conversionsPerDay: plan.conversionsPerDay ?? null,
    maxConcurrentConversions: plan.maxConcurrentConversions ?? null,
    maxMergeFiles: plan.maxMergeLimit ?? null,
    downloadsPerFile: plan.downloadsPerFile ?? null,
    maxFileSizeGb: plan.maxFileSizeInGb ?? null,
    minutesPerTask
  };
};

// router/tools/freeconvert.ts
var CREATOR4 = "AyakaSync";
var CHANNEL4 = "https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o";
var BASE9 = "https://ayakasync-am.my.id/api/v1";
var RUN = { pollTimeoutMs: 48e3, pollIntervalMs: 1500, timeoutMs: 25e3 };
var MAX_B64_BYTES = 4 * 1024 * 1024;
var UA19 = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
var fail22 = (res, code, message, extra = {}) => res.status(code).json({ status: false, creator: CREATOR4, channel: CHANNEL4, message, ...extra });
var ok3 = (res, message, result) => res.json({ status: true, creator: CREATOR4, channel: CHANNEL4, message, result });
var pick3 = (req, ...keys) => {
  for (const k of keys) {
    const v = req.body?.[k] ?? req.query?.[k];
    if (v !== void 0 && v !== null && String(v).trim() !== "") return v;
  }
  return void 0;
};
function statusOf(e) {
  const c = String(e?.code || "");
  if (c === "FREECONVERT_INVALID_INPUT" || c === "FREECONVERT_NOT_SUPPORTED") return 400;
  if (c === "FREECONVERT_PREMIUM") return 413;
  if (c === "FREECONVERT_LIMIT" || c === "FREECONVERT_RATE_LIMITED") return 429;
  if (c === "FREECONVERT_TIMEOUT") return 504;
  return 502;
}
var wrap5 = (fn) => async (req, res) => {
  try {
    return await fn(req, res);
  } catch (e) {
    return fail22(res, statusOf(e), e?.message || "Gagal memproses file", e?.code ? { code: String(e.code).replace("FREECONVERT_", "") } : {});
  }
};
function advanced(req) {
  const raw = pick3(req, "options", "advanced");
  if (!raw) return {};
  if (typeof raw === "object") return raw;
  try {
    const o = JSON.parse(String(raw));
    return o && typeof o === "object" ? o : {};
  } catch {
    throw Object.assign(new Error(`Parameter 'options' harus JSON valid, contoh: {"image_custom_width":200}`), { code: "FREECONVERT_INVALID_INPUT" });
  }
}
function readInput(req, key = "url", fileKey = "file") {
  const url = pick3(req, key);
  if (url) {
    const u = String(url).trim();
    if (!/^https?:\/\/[^\s]+\.[^\s]+/i.test(u)) throw Object.assign(new Error(`Parameter '${key}' harus diawali http:// atau https://`), { code: "FREECONVERT_INVALID_INPUT" });
    return u;
  }
  const b64 = pick3(req, fileKey, "base64");
  if (b64) {
    const s = String(b64);
    const m = s.match(/^data:([^;]+);base64,(.*)$/s);
    const buf = Buffer.from(m ? m[2] : s, "base64");
    if (!buf.length) throw Object.assign(new Error(`Parameter '${fileKey}' bukan base64 yang valid`), { code: "FREECONVERT_INVALID_INPUT" });
    if (buf.length > MAX_B64_BYTES) throw Object.assign(new Error("File base64 maksimal 4 MB, untuk file besar gunakan parameter url"), { code: "FREECONVERT_PREMIUM" });
    return { buffer: buf };
  }
  throw Object.assign(new Error(`Parameter '${key}' (link file publik) atau '${fileKey}' (base64 via POST) diperlukan`), { code: "FREECONVERT_INVALID_INPUT" });
}
var HOST_RE = /^[a-z0-9-]+\.freeconvert\.com$/i;
var encodeId = (url) => Buffer.from(url).toString("base64url");
function decodeId(id) {
  try {
    const u = new URL(Buffer.from(id, "base64url").toString("utf8"));
    return u.protocol === "https:" && HOST_RE.test(u.hostname) ? u.toString() : null;
  } catch {
    return null;
  }
}
var safeName2 = (s) => String(s || "ayakasync-file").replace(/[^\w.\- ]+/g, "").replace(/\s+/g, "_").slice(0, 120) || "ayakasync-file";
function downloadUrl(req, url, filename) {
  const base = req.baseUrl || BASE9;
  const key = req.apiKey;
  return `${base}/tools/convert/download?id=${encodeId(url)}&name=${encodeURIComponent(safeName2(filename))}${key ? `&apikey=${encodeURIComponent(key)}` : ""}`;
}
var wantsFile = (req) => /^(1|true|yes|ya|file)$/i.test(String(pick3(req, "direct", "response") ?? ""));
async function streamResult(res, url, filename) {
  const r = await fetch(url, { headers: { "User-Agent": UA19 }, signal: AbortSignal.timeout(55e3) });
  if (!r.ok || !r.body) return fail22(res, r.status === 404 ? 404 : 502, "File hasil tidak ditemukan atau sudah kedaluwarsa (\xB12 jam), ulangi konversi");
  const ext = extOf(filename);
  const headers3 = {
    "Content-Type": mimeOf(ext),
    "Content-Disposition": `attachment; filename="${safeName2(filename)}"`,
    "X-Creator": CREATOR4
  };
  const len = r.headers.get("content-length");
  if (len) headers3["Content-Length"] = len;
  if (res.stream) return res.stream(r.body, 200, headers3);
  const buf = Buffer.from(await r.arrayBuffer());
  res.set(headers3);
  return res.status(200).send(buf);
}
function shape(req, r, extra = {}) {
  return {
    creator: CREATOR4,
    operation: r.operation,
    from: r.from,
    to: r.to,
    filename: r.filename,
    mimetype: mimeOf(extOf(r.filename)),
    ...extra,
    download_url: downloadUrl(req, r.url, r.filename),
    expired: "Link download berlaku \xB12 jam"
  };
}
var convert4 = wrap5(async (req, res) => {
  const to = cleanFormat(pick3(req, "to", "format", "output"));
  if (!to) return fail22(res, 400, "Parameter 'to' diperlukan. Contoh: ?url=https://.../foto.png&to=jpg");
  const input = readInput(req);
  const from = cleanFormat(pick3(req, "from", "input"));
  const filename = pick3(req, "filename") ? String(pick3(req, "filename")) : void 0;
  if (typeof input !== "string" && !from && !(filename && extOf(filename))) return fail22(res, 400, "Upload base64 butuh 'filename' (mis. foto.png) atau 'from'");
  const r = await convert3(input, { ...RUN, to, from: from || void 0, filename, options: advanced(req), skipDownload: true });
  if (wantsFile(req)) return streamResult(res, r.url, r.filename);
  return ok3(res, `Berhasil convert ${r.from.toUpperCase()} ke ${r.to.toUpperCase()}`, shape(req, r, { source: typeof input === "string" ? input : "upload" }));
});
var compress2 = wrap5(async (req, res) => {
  const input = readInput(req);
  const from = cleanFormat(pick3(req, "from", "input"));
  const filename = pick3(req, "filename") ? String(pick3(req, "filename")) : void 0;
  if (typeof input !== "string" && !from && !(filename && extOf(filename))) return fail22(res, 400, "Upload base64 butuh 'filename' (mis. file.pdf) atau 'from'");
  const level = pick3(req, "level");
  const opts2 = advanced(req);
  if (level && !opts2.pdf_compression_level) opts2.pdf_compression_level = String(level);
  const r = await compress(input, { ...RUN, from: from || void 0, filename, options: opts2, skipDownload: true });
  if (wantsFile(req)) return streamResult(res, r.url, r.filename);
  return ok3(res, `Berhasil compress file ${r.from.toUpperCase()}`, shape(req, r, { source: typeof input === "string" ? input : "upload" }));
});
var mergePdf = wrap5(async (req, res) => {
  let inputs = [];
  const urls = pick3(req, "urls", "url");
  if (urls) inputs = (Array.isArray(urls) ? urls : String(urls).split(/[\s,|]+/)).map((u) => String(u).trim()).filter(Boolean);
  const files = req.body?.files;
  if (Array.isArray(files)) {
    let total = 0;
    files.forEach((f, i) => {
      const raw = String(typeof f === "string" ? f : f?.file || f?.base64 || "");
      const m = raw.match(/^data:([^;]+);base64,(.*)$/s);
      const buffer = Buffer.from(m ? m[2] : raw, "base64");
      total += buffer.length;
      if (buffer.length) inputs.push({ buffer, filename: typeof f === "object" && f?.filename || `file-${i + 1}.pdf` });
    });
    if (total > MAX_B64_BYTES) return fail22(res, 413, "Total file base64 maksimal 4 MB, untuk file besar gunakan parameter urls");
  }
  for (const u of inputs) if (typeof u === "string" && !/^https?:\/\//i.test(u)) return fail22(res, 400, `URL tidak valid: ${u.slice(0, 80)}`);
  if (inputs.length < 2) return fail22(res, 400, "Butuh minimal 2 PDF. Contoh: ?urls=https://.../a.pdf,https://.../b.pdf");
  const name = pick3(req, "filename") ? safeName2(String(pick3(req, "filename"))).replace(/\.pdf$/i, "") + ".pdf" : "ayakasync-merged.pdf";
  const r = await merge(inputs, { ...RUN, from: "pdf", to: "pdf", outputFilename: name, skipDownload: true });
  if (wantsFile(req)) return streamResult(res, r.url, r.filename);
  return ok3(res, `Berhasil menggabungkan ${r.inputs} PDF`, shape(req, r, { total_file: r.inputs }));
});
var formats2 = wrap5(async (req, res) => {
  const from = cleanFormat(pick3(req, "from", "format", "input"));
  if (!from) return ok3(res, "Daftar semua format tujuan. Tambahkan ?from=png untuk format tujuan spesifik", catalog());
  const op2 = cleanFormat(pick3(req, "operation")) || "convert";
  const r = await formats(op2, from, RUN);
  if (!r.supported) return fail22(res, 400, `Format '${from}' tidak didukung`);
  return ok3(res, `${r.targetCount} format tujuan untuk ${from.toUpperCase()}`, {
    from: r.inputFormat,
    type: r.type,
    default_target: r.defaultTarget,
    total: r.targetCount,
    targets: r.targets.map((t) => ({ slug: t.slug, name: t.name, category: t.category }))
  });
});
var options = wrap5(async (req, res) => {
  const from = cleanFormat(pick3(req, "from"));
  const to = cleanFormat(pick3(req, "to"));
  if (!from || !to) return fail22(res, 400, "Parameter 'from' dan 'to' diperlukan. Contoh: ?from=png&to=jpg");
  const op2 = cleanFormat(pick3(req, "operation")) || "convert";
  const r = await advancedOptions(op2, from, to, RUN);
  return ok3(res, `${r.optionCount} opsi untuk ${from.toUpperCase()} ke ${to.toUpperCase()}`, r);
});
var limits2 = wrap5(async (_req, res) => ok3(res, "Batas penggunaan converter", await limits(RUN)));
var download2 = wrap5(async (req, res) => {
  const id = String(pick3(req, "id") || "").trim();
  const url = id ? decodeId(id) : null;
  if (!url) return fail22(res, 400, "Parameter 'id' tidak valid (ambil dari download_url hasil /tools/convert)");
  const name = String(pick3(req, "name") || decodeURIComponent(url.split("/").pop() || "ayakasync-file"));
  return streamResult(res, url, name);
});
var convertRoutes = {
  convert: convert4,
  "convert/formats": formats2,
  "convert/options": options,
  "convert/limits": limits2,
  "convert/download": download2,
  compress: compress2,
  "merge-pdf": mergePdf
};

// router/tools/cdn.ts
var CREATOR5 = "AyakaSync";
var CHANNEL5 = "https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o";
var API3 = "https://api.droptocdn.com/v1";
var UA20 = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
var MAX_B64_BYTES2 = 4 * 1024 * 1024;
var MAX_URL_BYTES = 50 * 1024 * 1024;
var GUEST_DAYS = [1, 3, 7];
var dtcKey = () => String(process.env.DROPTOCDN_API_KEY || "").trim();
var fail23 = (res, code, message, extra = {}) => res.status(code).json({ status: false, creator: CREATOR5, channel: CHANNEL5, message, ...extra });
var ok4 = (res, message, result, code = 200) => res.status(code).json({ status: true, creator: CREATOR5, channel: CHANNEL5, message, result });
var pick4 = (req, ...keys) => {
  for (const k of keys) {
    const v = req.body?.[k] ?? req.query?.[k];
    if (v !== void 0 && v !== null && String(v).trim() !== "") return v;
  }
  return void 0;
};
var err4 = (status, message) => Object.assign(new Error(message), { status });
var wrap6 = (fn) => async (req, res) => {
  try {
    return await fn(req, res);
  } catch (e) {
    const status = Number(e?.status) || (e?.name === "TimeoutError" ? 504 : 502);
    return fail23(res, status, e?.message || "Gagal memproses CDN");
  }
};
var needKey = (res) => fail23(res, 503, "Fitur ini butuh DROPTOCDN_API_KEY di server Ayaka (belum diatur). Upload file tetap bisa dipakai.");
var safeName3 = (s) => String(s || "ayakasync-file").replace(/[^\w.\- ]+/g, "").replace(/\s+/g, "_").slice(0, 120) || "ayakasync-file";
function publicUrl(raw) {
  let u;
  try {
    u = new URL(raw);
  } catch {
    throw err4(400, "Parameter 'url' tidak valid");
  }
  if (!/^https?:$/.test(u.protocol)) throw err4(400, "Parameter 'url' harus diawali http:// atau https://");
  const h = u.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal") || h === "0.0.0.0" || h === "::1" || /^(127|10)\./.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h) || /^f[cd][0-9a-f]{2}:/i.test(h) || /^fe80:/i.test(h)) throw err4(400, "Host url tidak diizinkan");
  return u;
}
function nameFromUrl(u, ctype) {
  const last = decodeURIComponent(u.pathname.split("/").filter(Boolean).pop() || "");
  if (/\.[a-z0-9]{1,8}$/i.test(last)) return safeName3(last);
  const ext = (ctype.split(";")[0].split("/")[1] || "bin").replace(/[^a-z0-9]/gi, "").slice(0, 8) || "bin";
  return `ayakasync-${Date.now()}.${ext}`;
}
async function readFile(req) {
  const url = pick4(req, "url");
  const given = pick4(req, "filename", "name");
  if (url) {
    const u = publicUrl(String(url).trim());
    const r = await fetch(u, { headers: { "User-Agent": UA20 }, redirect: "follow", signal: AbortSignal.timeout(3e4) });
    if (!r.ok) throw err4(400, `Gagal mengambil file dari url (HTTP ${r.status})`);
    const len = Number(r.headers.get("content-length") || 0);
    if (len > MAX_URL_BYTES) throw err4(413, "File dari url maksimal 50 MB");
    const buffer = Buffer.from(await r.arrayBuffer());
    if (!buffer.length) throw err4(400, "File dari url kosong");
    if (buffer.length > MAX_URL_BYTES) throw err4(413, "File dari url maksimal 50 MB");
    const type = r.headers.get("content-type") || "application/octet-stream";
    return { buffer, filename: given ? safeName3(String(given)) : nameFromUrl(u, type), type };
  }
  const b64 = pick4(req, "file", "base64");
  if (b64) {
    const s = String(b64);
    const m = s.match(/^data:([^;,]+)?(?:;[^,]*)?;base64,(.*)$/s);
    const buffer = Buffer.from(m ? m[2] : s, "base64");
    if (!buffer.length) throw err4(400, "Parameter 'file' bukan base64 yang valid");
    if (buffer.length > MAX_B64_BYTES2) throw err4(413, "File base64 maksimal 4 MB, untuk file besar gunakan parameter url");
    const type = m && m[1] || "application/octet-stream";
    const ext = (type.split("/")[1] || "bin").replace(/[^a-z0-9]/gi, "").slice(0, 8) || "bin";
    return { buffer, filename: safeName3(String(given || `ayakasync-${Date.now()}.${ext}`)), type };
  }
  throw err4(400, "Parameter 'url' (link file publik) atau 'file' (base64 via POST JSON) diperlukan");
}
async function call(path5, init = {}, _auth = false) {
  const headers3 = { "User-Agent": "AyakaSync-RestApi", Accept: "application/json", ...init.headers || {} };
  const key = dtcKey();
  if (key) headers3.Authorization = `Bearer ${key}`;
  const r = await fetch(API3 + path5, { ...init, headers: headers3, signal: AbortSignal.timeout(5e4) });
  if (r.status === 204) return { status: 204, data: null };
  const text2 = await r.text();
  let data = null;
  try {
    data = text2 ? JSON.parse(text2) : null;
  } catch {
    data = { message: text2.slice(0, 200) };
  }
  if (!r.ok) {
    const msg = data?.message || data?.error || `DropToCDN error (HTTP ${r.status})`;
    throw err4(r.status >= 500 ? 502 : r.status, msg);
  }
  return { status: r.status, data };
}
var shape2 = (d) => ({
  id: d?.id,
  url: d?.url,
  filename: d?.original_name,
  size: d?.size,
  mimetype: d?.mime_type,
  expires_at: d?.expires_at ?? null
});
function retention(req) {
  const raw = pick4(req, "retention_days", "days", "expire");
  const neverRaw = pick4(req, "never_expire");
  const never = /^(1|true|yes|ya)$/i.test(String(neverRaw ?? ""));
  let days = raw === void 0 ? 7 : parseInt(String(raw), 10);
  if (!Number.isFinite(days) || days < 1) throw err4(400, "Parameter 'retention_days' harus angka >= 1");
  if (!dtcKey()) {
    if (never) throw err4(400, "never_expire hanya untuk plan berbayar DropToCDN (DROPTOCDN_API_KEY belum diatur)");
    if (!GUEST_DAYS.includes(days)) throw err4(400, "Parameter 'retention_days' harus 1, 3, atau 7");
  }
  return { days, never };
}
var upload = wrap6(async (req, res) => {
  const { days, never } = retention(req);
  const f = await readFile(req);
  const form = new FormData();
  form.append("file", new Blob([f.buffer], { type: f.type }), f.filename);
  form.append("retention_days", String(days));
  if (never) form.append("never_expire", "true");
  const { data } = await call("/files", { method: "POST", body: form });
  return ok4(res, "File berhasil diupload ke CDN", { creator: CREATOR5, ...shape2(data), retention_days: never ? null : days }, 201);
});
var page = wrap6(async (req, res) => {
  if (!dtcKey()) return needKey(res);
  const html2 = pick4(req, "html");
  if (!html2) return fail23(res, 400, "Parameter 'html' diperlukan");
  const { days, never } = retention(req);
  const { data } = await call("/pages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ html: String(html2), retention_days: days, ...never ? { never_expire: true } : {} })
  }, true);
  return ok4(res, "Halaman berhasil dipublish", { creator: CREATOR5, id: data?.id, url: data?.url, expires_at: data?.expires_at ?? null }, 201);
});
var ID_RE = /^[a-zA-Z0-9-]{8,64}$/;
var fileId = (req) => {
  const id = String(pick4(req, "id") || "").trim();
  if (!ID_RE.test(id)) throw err4(400, "Parameter 'id' diperlukan (id file dari hasil upload)");
  return id;
};
var info2 = wrap6(async (req, res) => {
  if (!dtcKey()) return needKey(res);
  const { data } = await call(`/files/${encodeURIComponent(fileId(req))}`, {}, true);
  return ok4(res, "Info file CDN", shape2(data));
});
var list2 = wrap6(async (req, res) => {
  if (!dtcKey()) return needKey(res);
  const q3 = new URLSearchParams();
  const limit = pick4(req, "limit");
  const cursor = pick4(req, "cursor");
  const pg = pick4(req, "page");
  if (limit) q3.set("limit", String(Math.min(100, Math.max(1, parseInt(String(limit), 10) || 20))));
  if (cursor && pg) return fail23(res, 400, "Pakai salah satu: 'cursor' atau 'page'");
  if (cursor) q3.set("cursor", String(cursor));
  if (pg) q3.set("page", String(Math.max(1, parseInt(String(pg), 10) || 1)));
  const { data } = await call(`/files${q3.toString() ? "?" + q3 : ""}`, {}, true);
  return ok4(res, "Daftar file CDN", {
    data: (data?.data || []).map(shape2),
    has_more: !!data?.has_more,
    next_cursor: data?.next_cursor ?? null,
    ...data?.total !== void 0 ? { page: data.page, limit: data.limit, total: data.total } : {}
  });
});
var remove = wrap6(async (req, res) => {
  if (!dtcKey()) return needKey(res);
  const id = fileId(req);
  await call(`/files/${encodeURIComponent(id)}`, { method: "DELETE" }, true);
  return ok4(res, "File CDN berhasil dihapus", { id, deleted: true });
});
var cdnRoutes = {
  cdn: upload,
  "cdn/page": page,
  "cdn/info": info2,
  "cdn/list": list2,
  "cdn/delete": remove
};

// router/tools/reactch.ts
var CREATOR6 = "AyakaSync";
var CHANNEL6 = "https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o";
var UPSTREAM = "https://api-cloud.my.id";
var UA21 = "Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36";
var LINK_RE = /(?:https?:\/\/)?(?:www\.)?whatsapp\.com\/channel\/([A-Za-z0-9_-]+)\/([A-Za-z0-9_-]+)/i;
var MAX_EMOJI = 10;
var VERSIONS = {
  v2: { endpoint: "/tools/rchv2", plan: "Free" },
  v3: { endpoint: "/tools/reactch-v3", plan: "Enterprise" },
  v4: { endpoint: "/tools/reactch-v4", plan: "Pro" }
};
var upstreamKey = () => String(process.env.APICLOUD_API_KEY || "").trim();
var fail24 = (res, code, message, extra = {}) => res.status(code).json({ status: false, creator: CREATOR6, channel: CHANNEL6, message, ...extra });
var pick5 = (req, ...keys) => {
  for (const k of keys) {
    const v = req.body?.[k] ?? req.query?.[k];
    if (v !== void 0 && v !== null && String(v).trim() !== "") return v;
  }
  return void 0;
};
function extractChannelLink(input) {
  const m = String(input || "").match(LINK_RE);
  return m ? `https://whatsapp.com/channel/${m[1]}/${m[2]}` : null;
}
function normalizeEmoji(input) {
  const raw = Array.isArray(input) ? input.map(String) : String(input ?? "").split(/[,\s]+/);
  const list4 = raw.map((s) => s.trim()).filter(Boolean);
  return list4.length ? list4 : ["\u{1F44D}"];
}
function resolveVersion(v) {
  let k = String(v ?? "v2").trim().toLowerCase();
  if (/^[234]$/.test(k)) k = "v" + k;
  return VERSIONS[k] ? k : null;
}
var num4 = (...vals) => {
  for (const v of vals) {
    if (v === void 0 || v === null || v === "") continue;
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return null;
};
function makeHandler(fixedVersion) {
  return async (req, res) => {
    const version = fixedVersion || resolveVersion(pick5(req, "version", "v") ?? "v2");
    if (!version) return fail24(res, 400, "Parameter 'version' tidak valid. Pilih v2, v3, atau v4.");
    const rawLink = pick5(req, "url", "link");
    if (!rawLink) return fail24(res, 400, "Parameter 'url' diperlukan (link postingan WhatsApp Channel).");
    const link = extractChannelLink(rawLink);
    if (!link) return fail24(res, 400, "Link postingan channel tidak valid. Format: https://whatsapp.com/channel/<channel-id>/<post-id>");
    const emojis = normalizeEmoji(pick5(req, "emoji", "reaction", "react"));
    if (emojis.length > MAX_EMOJI) return fail24(res, 400, `Maksimal ${MAX_EMOJI} emoji sekali kirim.`);
    const emojiText = emojis.join(",");
    const key = upstreamKey();
    if (version !== "v2" && !key) {
      return fail24(res, 503, `Endpoint ${version} belum aktif: APICLOUD_API_KEY belum diatur di server Ayaka.`);
    }
    const info4 = VERSIONS[version];
    const u = new URL(info4.endpoint, UPSTREAM);
    const params = version === "v2" ? { link, emoji: emojiText } : version === "v3" ? { url: link, reaction: emojiText, link, emoji: emojiText } : { url: link, reaction: emojiText };
    if (key) params.apikey = key;
    for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
    const headers3 = { Accept: "application/json", "User-Agent": UA21 };
    if (key) headers3["X-API-Key"] = key;
    let r;
    try {
      r = await fetch(u, { headers: headers3, signal: AbortSignal.timeout(45e3) });
    } catch (e) {
      return fail24(res, e?.name === "TimeoutError" ? 504 : 502, e?.name === "TimeoutError" ? "Timeout saat mengirim reaksi" : "Gagal menghubungi server reaksi");
    }
    let data = null;
    try {
      data = JSON.parse(await r.text());
    } catch {
      data = null;
    }
    if (!data || typeof data !== "object") return fail24(res, 502, `Respon server reaksi tidak terbaca (HTTP ${r.status})`);
    if (!r.ok || data.status === false) {
      const msg = String(data.error || data.message || `HTTP ${r.status}`);
      const code = r.status === 429 || /limit|quota|kuota/i.test(msg) ? 429 : r.status === 401 || r.status === 403 ? 503 : r.status >= 400 && r.status < 500 ? 400 : 502;
      const clean5 = code === 503 ? `Endpoint ${version} belum tersedia di server Ayaka (plan upstream tidak mencukupi).` : code === 429 ? "Kuota harian reaksi server sedang habis, coba lagi setelah 00:00 WITA." : msg.replace(/api-cloud\.my\.id/gi, "server").replace(/\/pricing/gi, "").trim();
      return fail24(res, code, clean5 || "Gagal mengirim reaksi");
    }
    const result = data.result && typeof data.result === "object" ? data.result : data.data && typeof data.data === "object" ? data.data : {};
    const sukses = num4(result.sukses, result.success, result.berhasil, result.terkirim, result.sent, result.count);
    const total = num4(result.total, result.jumlah);
    const emojiOut = [result.emoji, result.emojis, result.reactions].find((x) => Array.isArray(x) && x.length);
    return res.status(200).json({
      status: true,
      creator: CREATOR6,
      channel: CHANNEL6,
      message: String(result.message || data.message || "Reaksi berhasil dikirim"),
      result: {
        version,
        link: result.link || result.url || link,
        emoji: emojiOut ? emojiOut.map(String) : emojis,
        total,
        sukses,
        gagal: sukses !== null && total !== null ? Math.max(0, total - sukses) : null
      }
    });
  };
}
var reactchRoutes = {
  "reactch": makeHandler("v2"),
  "reactch-v3": makeHandler("v3"),
  "reactch-v4": makeHandler("v4")
};
var reactch_default = reactchRoutes.reactch;

// router/mail/_genmail.js
import crypto6 from "node:crypto";
import fs3 from "node:fs";
import os from "node:os";
import path3 from "node:path";
var BASE_URL4 = "https://generator.email";
var USER_AGENT4 = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";
var COOKIE_FILE = path3.join(os.tmpdir(), "ayaka_genmail_cookies.json");
var NAMED_ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  hellip: "\u2026",
  mdash: "\u2014",
  ndash: "\u2013",
  copy: "\xA9"
};
function decodeEntities2(str2) {
  return String(str2 || "").replace(
    /&(#x?[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]+);/g,
    (whole, ent) => {
      if (ent[0] === "#") {
        const hex3 = ent[1] === "x" || ent[1] === "X";
        const code = parseInt(ent.slice(hex3 ? 2 : 1), hex3 ? 16 : 10);
        if (Number.isFinite(code) && code >= 0 && code <= 1114111) {
          try {
            return String.fromCodePoint(code);
          } catch {
            return whole;
          }
        }
        return whole;
      }
      const lower = ent.toLowerCase();
      return Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, lower) ? NAMED_ENTITIES[lower] : whole;
    }
  );
}
function htmlToText(fragment) {
  if (!fragment) return "";
  let s = String(fragment).replace(
    /<(script|style|head|title)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,
    " "
  );
  s = s.replace(/<br\s*\/?>/gi, "\n");
  s = s.replace(
    /<\/?(p|div|li|tr|table|ul|ol|blockquote|h[1-6]|section|article|header|footer|pre)\b[^>]*>/gi,
    "\n"
  );
  s = s.replace(/<\/?(td|th)\b[^>]*>/gi, " ");
  s = s.replace(/<!--[\s\S]*?-->/g, "");
  s = s.replace(/<[^>]+>/g, "");
  s = decodeEntities2(s).replace(/\u00a0/g, " ").replace(/\r\n?/g, "\n");
  const lines = s.split("\n").map((line) => line.replace(/[ \t]+/g, " ").trim());
  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
function cleanInline(fragment) {
  return htmlToText(fragment).replace(/\s+/g, " ").trim();
}
function extractDivInner(html2, startIdx) {
  const tagRe = /<(\/?)div\b[^>]*>/gi;
  tagRe.lastIndex = startIdx;
  let depth = 0;
  let innerStart = startIdx;
  let match;
  while ((match = tagRe.exec(html2)) !== null) {
    const closing = match[1] === "/";
    if (!closing) {
      depth += 1;
      if (depth === 1) innerStart = tagRe.lastIndex;
    } else {
      depth -= 1;
      if (depth === 0) return html2.slice(innerStart, match.index);
    }
  }
  return html2.slice(innerStart);
}
var KW_PATTERN = "(?:verification|verify|confirmation|confirm|security|login|sign[ -]?in|one[ -]?time|otp|code|pin|passcode|password|auth|token|kode|verifikasi|konfirmasi|masuk|keamanan|sandi|rahasiakan)";
function isPlausibleOtp(token) {
  const t = String(token).trim();
  if (t.length < 4) return false;
  const chars = [...t];
  if (!chars.some((ch) => /\d/.test(ch))) return false;
  if (!chars.some((ch) => /[A-Za-z]/.test(ch))) {
    if (/^\d{4}$/.test(t)) {
      const n = Number(t);
      if (n >= 1900 && n <= 2099) return false;
    }
  }
  const digits = chars.filter((ch) => /\d/.test(ch)).length;
  return digits >= 3;
}
function normalizeOtp(token) {
  const t = String(token).trim();
  return /^\d{3}[ -]\d{3}$/.test(t) ? t.replace(/[ -]/g, "") : t;
}
function extractOtps(text2) {
  if (!text2) return [];
  const cleaned = String(text2).replace(/\u00a0/g, " ");
  const found = [];
  const add = (tok) => {
    const normalized = normalizeOtp(tok);
    if (isPlausibleOtp(normalized) && !found.includes(normalized)) {
      found.push(normalized);
    }
  };
  const tokenRe = /(?<![A-Za-z0-9])([A-Za-z0-9]{4,8}|\d{3}[ -]\d{3})(?![A-Za-z0-9])/g;
  const kwRe = new RegExp(KW_PATTERN, "gi");
  let km;
  while ((km = kwRe.exec(cleaned)) !== null) {
    const kwStart = km.index;
    const kwEnd = kwStart + km[0].length;
    const lineStart = cleaned.lastIndexOf("\n", kwStart - 1) + 1;
    let lineEnd = cleaned.indexOf("\n", kwEnd);
    if (lineEnd < 0) lineEnd = cleaned.length;
    const after = cleaned.slice(kwEnd, Math.min(lineEnd, kwEnd + 80));
    tokenRe.lastIndex = 0;
    let tm;
    while ((tm = tokenRe.exec(after)) !== null) {
      const cand = normalizeOtp(tm[1]);
      if (isPlausibleOtp(cand)) {
        add(cand);
        break;
      }
    }
    const before = cleaned.slice(Math.max(lineStart, kwStart - 50), kwStart);
    const tokens = [];
    tokenRe.lastIndex = 0;
    while ((tm = tokenRe.exec(before)) !== null) {
      tokens.push(normalizeOtp(tm[1]));
    }
    for (let i = tokens.length - 1; i >= 0; i -= 1) {
      if (isPlausibleOtp(tokens[i])) {
        add(tokens[i]);
        break;
      }
    }
  }
  if (found.length) return found;
  const fallback = [];
  const digitRe = /(?<![\dA-Za-z@.])(\d{4,6})(?![\dA-Za-z@])/g;
  let dm;
  while ((dm = digitRe.exec(cleaned)) !== null) {
    const tok = dm[1];
    if (isPlausibleOtp(tok) && !fallback.includes(tok)) fallback.push(tok);
  }
  fallback.sort(
    (a, b) => (a.length === 6 ? 0 : 1) - (b.length === 6 ? 0 : 1)
  );
  return fallback;
}
function sleep7(ms) {
  return new Promise((resolve3) => setTimeout(resolve3, ms));
}
var GeneratorMailError = class extends Error {
};
var MessageNotFoundError = class extends GeneratorMailError {
};
var TimeoutError = class extends Error {
};
var GeneratorMail = class _GeneratorMail {
  constructor({
    timeout = 25,
    userAgent: userAgent2 = USER_AGENT4,
    baseUrl = BASE_URL4,
    cookieFile = COOKIE_FILE
  } = {}) {
    this.timeout = timeout;
    this.userAgent = userAgent2;
    this.baseUrl = baseUrl;
    this.cookieFile = cookieFile;
    this.user = null;
    this.domain = null;
    this._cookies = /* @__PURE__ */ new Map();
    this._inboxCtxCookie = null;
    this._apiToken = null;
    this._domainsCache = null;
    this._domainsCachedAt = 0;
    this._loadCookies();
  }
  _loadCookies() {
    if (!this.cookieFile) return;
    try {
      const data = JSON.parse(fs3.readFileSync(this.cookieFile, "utf8"));
      if (data && typeof data === "object") {
        for (const [name, value] of Object.entries(data)) {
          if (typeof value === "string") this._cookies.set(name, value);
        }
      }
    } catch {
    }
  }
  _saveCookies() {
    if (!this.cookieFile) return;
    try {
      fs3.mkdirSync(path3.dirname(this.cookieFile), { recursive: true });
      fs3.writeFileSync(
        this.cookieFile,
        JSON.stringify(Object.fromEntries(this._cookies)),
        "utf8"
      );
    } catch {
    }
  }
  get email() {
    return this.user && this.domain ? `${this.user}@${this.domain}` : null;
  }
  _setCookie(ctx) {
    this._inboxCtxCookie = encodeURIComponent(ctx);
  }
  _ctxList() {
    return `${this.domain}/${this.user}/`;
  }
  _ctxPage(page2) {
    return `${this.domain}/${this.user}/page_is_${Number(page2)}/`;
  }
  _ctxMsg(msgId) {
    return `${this.domain}/${this.user}/${msgId}`;
  }
  _cookieHeader() {
    const jar = new Map(this._cookies);
    jar.set("inbox_n", "8");
    if (this._inboxCtxCookie !== null) jar.set("inbox_ctx", this._inboxCtxCookie);
    return [...jar.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
  }
  _storeCookies(res) {
    let cookies = [];
    if (typeof res.headers.getSetCookie === "function") {
      cookies = res.headers.getSetCookie();
    } else {
      const sc = res.headers.get("set-cookie");
      if (sc) cookies = [sc];
    }
    let changed = false;
    for (const raw of cookies) {
      const first = raw.split(";", 1)[0];
      const idx = first.indexOf("=");
      if (idx <= 0) continue;
      const name = first.slice(0, idx).trim();
      const value = first.slice(idx + 1).trim();
      if (name === "inbox_ctx") continue;
      if (this._cookies.get(name) !== value) changed = true;
      this._cookies.set(name, value);
    }
    if (changed) this._saveCookies();
  }
  async _request(url, opts2 = {}) {
    let method = opts2.method || "GET";
    let body = opts2.body;
    let current = url;
    for (let hop = 0; hop < 8; hop += 1) {
      const headers3 = {
        "User-Agent": this.userAgent,
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        ...opts2.headers || {}
      };
      const cookie = this._cookieHeader();
      if (cookie) headers3.Cookie = cookie;
      const res = await fetch(current, {
        method,
        headers: headers3,
        body,
        redirect: "manual",
        signal: AbortSignal.timeout(Math.max(1, this.timeout) * 1e3)
      });
      this._storeCookies(res);
      if ([301, 302, 303, 307, 308].includes(res.status)) {
        const location2 = res.headers.get("location");
        if (location2) {
          try {
            if (res.body) await res.body.cancel();
          } catch {
          }
          const nextUrl = new URL(location2, current).toString();
          if (res.status === 303 || (res.status === 301 || res.status === 302) && method === "POST") {
            method = "GET";
            body = void 0;
          }
          current = nextUrl;
          continue;
        }
      }
      return res;
    }
    throw new GeneratorMailError("Terlalu banyak redirect");
  }
  async _getPage(ctx = null) {
    if (ctx !== null) this._setCookie(ctx);
    const res = await this._request(`${this.baseUrl}/`);
    if (!res.ok) {
      if (res.status === 503 && res.headers.get("x-ab-interstitial")) {
        throw new GeneratorMailError(
          "Situs menampilkan anti-bot interstitial (HTTP 503). Coba lagi beberapa saat atau buka generator.email di browser untuk mendapatkan sesi valid."
        );
      }
      throw new GeneratorMailError(`HTTP ${res.status}`);
    }
    const text2 = await res.text();
    const token = _GeneratorMail._parseApiToken(text2);
    if (token) this._apiToken = token;
    return text2;
  }
  static _parseApiToken(html2) {
    const m = html2.match(/<meta\s+name="api-token"\s+content="([^"]+)"/) || html2.match(/<meta\s+content="([^"]+)"\s+name="api-token"/);
    return m ? m[1] : null;
  }
  static _parseSiteData(html2) {
    const data = {};
    for (const key of ["cur_domain", "cur_user", "cur_domain_ascii"]) {
      const re = new RegExp(
        `(?<![A-Za-z0-9_])${key}:"((?:[^"\\\\]|\\\\.)*)"`
      );
      const m = html2.match(re);
      if (m) data[key] = m[1].split("\\/").join("/");
    }
    for (const key of ["num_mess", "mess_id_raw", "secret_del_mess"]) {
      const re = new RegExp(
        `(?<![A-Za-z0-9_])${key}:"((?:[^"\\\\]|\\\\.)*)"|(?<![A-Za-z0-9_])${key}:(\\d+)`
      );
      const m = html2.match(re);
      if (m) data[key] = m[1] !== void 0 ? m[1] : Number(m[2]);
    }
    const cm = html2.match(/cur_msg_id:"((?:[^"\\]|\\.)*)"|cur_msg_id:(null)/);
    data.cur_msg_id = cm ? cm[1] !== void 0 ? cm[1] : null : null;
    if (typeof data.num_mess === "string") {
      data.num_mess = parseInt(data.num_mess, 10) || 0;
    }
    return data;
  }
  async domains({ force = false, ttl = 600 } = {}) {
    const now = Date.now();
    if (!force && this._domainsCache !== null && now - this._domainsCachedAt < ttl * 1e3) {
      return this._domainsCache;
    }
    if (!this._apiToken) await this._getPage();
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const res = await this._request(`${this.baseUrl}/api/domains.php`, {
        headers: {
          Origin: this.baseUrl,
          Referer: `${this.baseUrl}/`,
          "X-Requested-With": "XMLHttpRequest",
          "X-API-Token": this._apiToken || "",
          Accept: "application/json, text/javascript, */*; q=0.01"
        }
      });
      if ((res.status === 401 || res.status === 403) && attempt === 0) {
        try {
          if (res.body) await res.body.cancel();
        } catch {
        }
        await this._getPage();
        continue;
      }
      if (!res.ok) throw new GeneratorMailError(`HTTP ${res.status}`);
      const data = await res.json();
      if (!Array.isArray(data)) {
        throw new GeneratorMailError("Format respons domains tidak dikenal");
      }
      const clean5 = [];
      for (const item of data) {
        if (typeof item === "string") {
          clean5.push({
            ascii: item.toLowerCase(),
            display: item,
            idn: false,
            wc: ""
          });
        } else if (item && typeof item === "object" && item.ascii) {
          clean5.push({
            ascii: String(item.ascii).toLowerCase(),
            display: item.display || item.ascii,
            idn: Boolean(item.idn),
            wc: item.wc || ""
          });
        }
      }
      this._domainsCache = clean5;
      this._domainsCachedAt = Date.now();
      return clean5;
    }
    throw new GeneratorMailError("Gagal mengambil daftar domain");
  }
  static randomUsername(length = 10) {
    const len = Math.max(6, Math.min(25, length));
    const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
    let out = "abcdefghijklmnopqrstuvwxyz"[crypto6.randomInt(26)];
    for (let i = 1; i < len; i += 1) {
      out += alphabet[crypto6.randomInt(alphabet.length)];
    }
    return out;
  }
  async newInbox(username = null, domain = null) {
    if (!domain) {
      const domains = await this.domains();
      if (!domains.length) throw new GeneratorMailError("Daftar domain kosong");
      domain = domains[crypto6.randomInt(domains.length)].ascii;
    }
    domain = String(domain).trim().toLowerCase().replace(/^@+/, "");
    username = String(username || _GeneratorMail.randomUsername()).trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9._+-]{0,24}$/.test(username)) {
      throw new Error(
        "Username hanya boleh huruf kecil/angka/._+- (maks 25, diawali alfanumerik)"
      );
    }
    this.user = username;
    this.domain = domain;
    const html2 = await this._getPage(this._ctxList());
    const rendered = html2.match(/id="email_ch_text"[^>]*>([^<]+)</);
    if (rendered) {
      const renderedEmail = rendered[1].trim().toLowerCase();
      if (renderedEmail !== `${username}@${domain}`) {
        throw new GeneratorMailError(
          `Server merender alamat lain: ${renderedEmail}`
        );
      }
    }
    return this.email;
  }
  async setInbox(email, domain = null) {
    let user2;
    let dom;
    if (domain) {
      user2 = String(email).trim().toLowerCase();
      dom = String(domain).trim().toLowerCase().replace(/^@+/, "");
    } else {
      const raw = String(email || "").trim().toLowerCase();
      if (!raw.includes("@")) throw new Error("Format email harus user@domain");
      const idx = raw.lastIndexOf("@");
      user2 = raw.slice(0, idx);
      dom = raw.slice(idx + 1).replace(/^@+/, "");
    }
    if (!user2 || !dom) throw new Error("Email tidak valid");
    this.user = user2;
    this.domain = dom;
    await this._getPage(this._ctxList());
    return this.email;
  }
  _requireInbox() {
    if (!(this.user && this.domain)) {
      throw new GeneratorMailError(
        "Belum ada inbox aktif. Panggil newInbox()/setInbox() dulu."
      );
    }
  }
  static _parseRow(html2, onclickPath, rowClass, pos) {
    const segment = html2.slice(pos, pos + 2500);
    const field = (cls) => {
      const m = segment.match(
        new RegExp(`class="[^"]*\\b${cls}\\b[^"]*">([\\s\\S]*?)</div>`)
      );
      return m ? cleanInline(m[1]) : "";
    };
    const link = onclickPath.trim().replace(/^\/+|\/+$/g, "");
    return {
      id: link.split("/").pop(),
      link,
      sender: field("from_div_45g45gg"),
      subject: field("subj_div_45g45gg"),
      date: field("time_div_45g45gg"),
      unread: rowClass.includes("list-group-item-success")
    };
  }
  static _parseSummaryHead(html2) {
    const marker = html2.match(/<div id="mail-summary-head"[^>]*>/);
    if (!marker) return null;
    const inner = extractDivInner(html2, marker.index);
    const field = (cls) => {
      const m = inner.match(
        new RegExp(`class="[^"]*\\b${cls}\\b[^"]*">([\\s\\S]*?)</div>`)
      );
      return m ? cleanInline(m[1]) : "";
    };
    return {
      sender: field("from_div_45g45gg"),
      subject: field("subj_div_45g45gg"),
      date: field("time_div_45g45gg")
    };
  }
  async listMessages(page2 = 1) {
    this._requireInbox();
    const ctx = page2 === 1 ? this._ctxList() : this._ctxPage(page2);
    const html2 = await this._getPage(ctx);
    const messages = [];
    const rowRe = /onclick="loadInboxClientSide\('([^']+)'\)"\s+class="([^"]*)"/g;
    let m;
    while ((m = rowRe.exec(html2)) !== null) {
      messages.push(
        _GeneratorMail._parseRow(html2, m[1], m[2], rowRe.lastIndex)
      );
    }
    if (!messages.length) {
      const summary = _GeneratorMail._parseSummaryHead(html2);
      const site = _GeneratorMail._parseSiteData(html2);
      const msgId = site.cur_msg_id;
      if (summary && msgId && msgId !== "page_is_1") {
        messages.push({
          id: msgId,
          link: `${this.domain}/${this.user}/${msgId}`,
          sender: summary.sender,
          subject: summary.subject,
          date: summary.date,
          unread: null
        });
      }
    }
    return messages;
  }
  async getMessage(msgId) {
    this._requireInbox();
    msgId = String(msgId).trim().replace(/^\/+|\/+$/g, "").split("/").pop();
    const html2 = await this._getPage(this._ctxMsg(msgId));
    const marker = html2.match(/<div[^>]*id="mail-summary-body"[^>]*>/);
    if (!marker) {
      throw new MessageNotFoundError(
        `Pesan ${msgId} tidak ditemukan di ${this.email}`
      );
    }
    const summaryHtml = html2.slice(marker.index);
    const headerAfter = (label) => {
      const m = summaryHtml.match(
        new RegExp(
          `<span[^>]*>${label}: </span>\\s*<span[^>]*>([\\s\\S]*?)</span>`
        )
      );
      return m ? cleanInline(m[1]) : "";
    };
    let sender = headerAfter("From");
    const to = headerAfter("To");
    if (!sender) {
      const head = _GeneratorMail._parseSummaryHead(html2) || {};
      sender = head.sender || "";
    }
    const subjectMatch = summaryHtml.match(
      /<h1 class="g8r subj-h1">([\s\S]*?)<\/h1>/
    );
    const subject = subjectMatch ? cleanInline(subjectMatch[1]) : "";
    const dateMatch = summaryHtml.match(/<span>Received: <\/span><span>([^<]*)/);
    let date = dateMatch ? cleanInline(dateMatch[1]) : "";
    if (!date) {
      const head = _GeneratorMail._parseSummaryHead(html2) || {};
      date = head.date || "";
    }
    let bodyHtml = "";
    let plain = false;
    const bodyMarker = summaryHtml.match(
      /<div[^>]*class="[^"]*\bmess_bodiyy\b[^"]*"[^>]*>/
    );
    if (bodyMarker) {
      const clsMatch = bodyMarker[0].match(/class="([^"]*)"/);
      plain = clsMatch ? clsMatch[1].split(/\s+/).includes("plain") : false;
      bodyHtml = extractDivInner(summaryHtml, bodyMarker.index).trim();
    }
    const bodyText = htmlToText(bodyHtml);
    const links = [];
    const linkRe = /<a\s+[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
    let lm;
    while ((lm = linkRe.exec(bodyHtml)) !== null) {
      const url = decodeEntities2(lm[1]).trim();
      const text2 = cleanInline(decodeEntities2(lm[2]));
      if (!url || url.startsWith("#")) continue;
      links.push({ url, text: text2 });
    }
    const attachments = [];
    const attRe = /<a\s+[^>]*class="[^"]*atch-link[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>(?:\s*<span[^>]*class="[^"]*atch-size[^"]*">\(([\s\S]*?)\)<\/span>)?/gi;
    let am;
    while ((am = attRe.exec(summaryHtml)) !== null) {
      const href = decodeEntities2(am[1]).trim();
      let filename = cleanInline(decodeEntities2(am[2]));
      filename = filename.replace(/^[^\w.\-()[\] ]+\s*/u, "").trim();
      attachments.push({
        filename,
        size: cleanInline(am[3] || ""),
        url: new URL(href, `${this.baseUrl}/`).toString(),
        path: href
      });
    }
    const otps = extractOtps(`${subject}
${bodyText}`);
    return {
      id: msgId,
      link: `${this.domain}/${this.user}/${msgId}`,
      from: sender,
      to: to || this.email,
      subject,
      date,
      body_text: bodyText,
      body_html: bodyHtml,
      plain,
      links,
      attachments,
      otp: otps.length ? otps[0] : null,
      otps
    };
  }
  async waitForMessage(timeout = 120, poll = 2, includeExisting = false) {
    this._requireInbox();
    let seen = /* @__PURE__ */ new Set();
    if (includeExisting) {
      const existing = await this.listMessages();
      if (existing.length) return this.getMessage(existing[0].id);
    } else {
      seen = new Set((await this.listMessages()).map((m) => m.id));
    }
    const deadline = Date.now() + timeout * 1e3;
    for (; ; ) {
      for (const summary of await this.listMessages()) {
        if (!seen.has(summary.id)) return this.getMessage(summary.id);
      }
      if (Date.now() >= deadline) {
        throw new TimeoutError(
          `Tidak ada email baru dalam ${timeout} detik untuk ${this.email}`
        );
      }
      await sleep7(Math.max(0.2, poll) * 1e3);
    }
  }
  async waitForOtp(timeout = 120, poll = 2, includeExisting = false) {
    this._requireInbox();
    if (includeExisting) {
      for (const summary of await this.listMessages()) {
        const detail6 = await this.getMessage(summary.id);
        if (detail6.otp) {
          return {
            email: this.email,
            otp: detail6.otp,
            otps: detail6.otps,
            message: detail6
          };
        }
      }
      return this._waitNewOtp(/* @__PURE__ */ new Set(), timeout, poll);
    }
    const seen = new Set((await this.listMessages()).map((m) => m.id));
    return this._waitNewOtp(seen, timeout, poll);
  }
  async _waitNewOtp(seen, timeout, poll) {
    this._requireInbox();
    const deadline = Date.now() + timeout * 1e3;
    for (; ; ) {
      const summaries = await this.listMessages();
      for (const summary of [...summaries].reverse()) {
        if (seen.has(summary.id)) continue;
        seen.add(summary.id);
        const detail6 = await this.getMessage(summary.id);
        if (detail6.otp) {
          return {
            email: this.email,
            otp: detail6.otp,
            otps: detail6.otps,
            message: detail6
          };
        }
      }
      if (Date.now() >= deadline) {
        throw new TimeoutError(
          `Tidak menemukan OTP dalam ${timeout} detik untuk ${this.email}`
        );
      }
      await sleep7(Math.max(0.2, poll) * 1e3);
    }
  }
  async downloadAttachment(msgId, index = 1, outDir = ".") {
    const detail6 = await this.getMessage(msgId);
    const atts = detail6.attachments;
    if (index < 1 || index > atts.length) {
      throw new RangeError(`Pesan ${msgId} hanya punya ${atts.length} attachment`);
    }
    const att = atts[index - 1];
    const res = await this._request(att.url, {
      headers: { Referer: `${this.baseUrl}/` }
    });
    if (!res.ok) throw new GeneratorMailError(`HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    let filename = att.filename || `attachment_${index}`;
    const cd = res.headers.get("content-disposition") || "";
    const cdMatch = cd.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
    if (cdMatch) filename = decodeEntities2(cdMatch[1]);
    filename = path3.basename(filename) || `attachment_${index}`;
    fs3.mkdirSync(outDir, { recursive: true });
    const target = path3.join(outDir, filename);
    fs3.writeFileSync(target, buf);
    return target;
  }
  _secret(html2) {
    const site = _GeneratorMail._parseSiteData(html2);
    const secret = site.secret_del_mess || "";
    if (!secret) {
      throw new GeneratorMailError("secret_del_mess tidak ditemukan di halaman");
    }
    return String(secret);
  }
  async _postAction(data) {
    const body = new URLSearchParams(data).toString();
    const res = await this._request(`${this.baseUrl}/mark_remove.php`, {
      method: "POST",
      headers: {
        Origin: this.baseUrl,
        Referer: `${this.baseUrl}/`,
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body
    });
    if (!res.ok) throw new GeneratorMailError(`HTTP ${res.status}`);
    return (await res.text()).trim();
  }
  async deleteMessage(msgId) {
    this._requireInbox();
    msgId = String(msgId).trim().replace(/^\/+|\/+$/g, "").split("/").pop();
    const html2 = await this._getPage(this._ctxMsg(msgId));
    const secret = this._secret(html2);
    const result = await this._postAction({ delete_mess: secret });
    if (!result.toLowerCase().includes("deleted successfully")) {
      throw new GeneratorMailError(`Gagal hapus pesan: ${result.slice(0, 120)}`);
    }
    return true;
  }
  async deleteAll() {
    this._requireInbox();
    const html2 = await this._getPage(this._ctxList());
    const secret = this._secret(html2);
    const result = await this._postAction({ delete_all: secret });
    if (!result.toLowerCase().includes("deleted successfully")) {
      throw new GeneratorMailError(
        `Gagal hapus semua pesan: ${result.slice(0, 120)}`
      );
    }
    return true;
  }
  async markAllRead() {
    this._requireInbox();
    const html2 = await this._getPage(this._ctxList());
    const secret = this._secret(html2);
    const result = await this._postAction({ mark: secret });
    if (!result.toLowerCase().includes("marked successfully")) {
      throw new GeneratorMailError(
        `Gagal menandai pesan: ${result.slice(0, 120)}`
      );
    }
    return true;
  }
};

// router/mail/mail.ts
var CREATOR7 = "AyakaSync";
var CHANNEL7 = "https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o";
var EMAIL_RE = /^[a-z0-9][a-z0-9._+-]{0,24}@[a-z0-9.-]+\.[a-z0-9-]{2,}$/i;
var ID_RE2 = /^[A-Za-z0-9_-]{6,80}$/;
var PUBLIC_DOMAINS = /^(gmail|googlemail|yahoo|ymail|outlook|hotmail|live|msn|icloud|me|mac|aol|proton|protonmail|gmx|mail|yandex|zoho)\.[a-z.]+$/i;
var MAX_WAIT = 50;
var fail25 = (res, code, message, extra = {}) => res.status(code).json({ status: false, creator: CREATOR7, channel: CHANNEL7, message, ...extra });
var ok5 = (res, message, result) => res.status(200).json({ status: true, creator: CREATOR7, channel: CHANNEL7, message, result });
var pick6 = (req, ...keys) => {
  for (const k of keys) {
    const v = req.body?.[k] ?? req.query?.[k];
    if (v !== void 0 && v !== null && String(v).trim() !== "") return String(v).trim();
  }
  return "";
};
var err5 = (status, message) => Object.assign(new Error(message), { status });
var wrap7 = (fn) => async (req, res) => {
  try {
    return await fn(req, res);
  } catch (e) {
    if (e instanceof MessageNotFoundError) return fail25(res, 404, "Pesan tidak ditemukan di inbox ini");
    if (e instanceof TimeoutError) return fail25(res, 408, e.message);
    const status = Number(e?.status) || (e?.name === "TimeoutError" ? 504 : 502);
    const msg = String(e?.message || "Gagal memproses email generator").replace(/generator\.email/gi, "server mail");
    return fail25(res, status, msg);
  }
};
var client = () => new GeneratorMail({ timeout: 20 });
function needEmail(req) {
  const email = pick6(req, "email", "mail").toLowerCase();
  if (!email) throw err5(400, "Parameter 'email' diperlukan (contoh: ayaka123@phmail.us)");
  if (!EMAIL_RE.test(email)) throw err5(400, "Parameter 'email' tidak valid");
  return email;
}
function needId(req) {
  const id = pick6(req, "id", "msg_id", "message_id").split("/").pop() || "";
  if (!id) throw err5(400, "Parameter 'id' diperlukan (id pesan dari /mail/inbox)");
  if (!ID_RE2.test(id)) throw err5(400, "Parameter 'id' tidak valid");
  return id;
}
function verifyLink(links = []) {
  const hit = links.find((l) => /oobCode=|__\/auth\/action|verif|confirm|activate|magic|token=|code=/i.test(l.url));
  return hit ? hit.url : null;
}
var slim = (m) => ({
  id: m.id,
  from: m.from,
  to: m.to,
  subject: m.subject,
  date: m.date,
  otp: m.otp,
  otps: m.otps,
  verify_link: verifyLink(m.links),
  body_text: m.body_text,
  body_html: m.body_html,
  links: m.links,
  attachments: m.attachments
});
var mailRoutes = {
  "domains": wrap7(async (_req, res) => {
    const d = await client().domains();
    return ok5(res, "Daftar domain email", { count: d.length, domains: d.map((x) => x.ascii) });
  }),
  "new": wrap7(async (req, res) => {
    const user2 = pick6(req, "user", "username").toLowerCase() || null;
    const domain = pick6(req, "domain").toLowerCase().replace(/^@+/, "") || null;
    if (user2 && !/^[a-z0-9][a-z0-9._+-]{0,24}$/.test(user2)) throw err5(400, "Parameter 'user' hanya huruf kecil/angka/._+- (maks 25, diawali huruf/angka)");
    if (domain && !/^[a-z0-9.-]+\.[a-z0-9-]{2,}$/.test(domain)) throw err5(400, "Parameter 'domain' tidak valid");
    if (domain && PUBLIC_DOMAINS.test(domain)) throw err5(400, `Domain '${domain}' tidak bisa dipakai. Pilih domain dari /mail/domains`);
    const gm = client();
    const email = await gm.newInbox(user2, domain);
    const messages = await gm.listMessages();
    return ok5(res, "Email berhasil dibuat", { email, user: gm.user, domain: gm.domain, count: messages.length, messages });
  }),
  "inbox": wrap7(async (req, res) => {
    const email = needEmail(req);
    const page2 = Math.max(1, Math.min(50, Number(pick6(req, "page")) || 1));
    const gm = client();
    await gm.setInbox(email);
    const messages = await gm.listMessages(page2);
    return ok5(res, messages.length ? "Inbox" : "Inbox kosong", { email, page: page2, count: messages.length, messages });
  }),
  "read": wrap7(async (req, res) => {
    const email = needEmail(req);
    const id = needId(req);
    const gm = client();
    await gm.setInbox(email);
    return ok5(res, "Isi pesan", slim(await gm.getMessage(id)));
  }),
  "otp": wrap7(async (req, res) => {
    const email = needEmail(req);
    const wait = Math.max(0, Math.min(MAX_WAIT, Number(pick6(req, "wait")) || 0));
    const gm = client();
    await gm.setInbox(email);
    if (wait > 0) {
      const seen = new Set((await gm.listMessages()).map((m) => m.id));
      const deadline = Date.now() + wait * 1e3;
      for (; ; ) {
        for (const s of await gm.listMessages()) {
          if (seen.has(s.id)) continue;
          seen.add(s.id);
          const d = await gm.getMessage(s.id);
          const link = verifyLink(d.links);
          if (d.otp || link) return ok5(res, "OTP / link verifikasi ditemukan", { email, found: true, otp: d.otp, otps: d.otps, verify_link: link, message: slim(d) });
        }
        if (Date.now() >= deadline) return ok5(res, `Belum ada email baru dalam ${wait} detik`, { email, found: false, otp: null, verify_link: null });
        await new Promise((r) => setTimeout(r, 2500));
      }
    }
    for (const s of (await gm.listMessages()).slice(0, 5)) {
      const d = await gm.getMessage(s.id);
      const link = verifyLink(d.links);
      if (d.otp || link) return ok5(res, "OTP / link verifikasi ditemukan", { email, found: true, otp: d.otp, otps: d.otps, verify_link: link, message: slim(d) });
    }
    return ok5(res, "Belum ada OTP / link verifikasi di inbox", { email, found: false, otp: null, verify_link: null });
  }),
  "delete": wrap7(async (req, res) => {
    const email = needEmail(req);
    const id = needId(req);
    const gm = client();
    await gm.setInbox(email);
    if (!(await gm.listMessages()).some((m) => m.id === id)) throw err5(404, "Pesan tidak ditemukan di inbox ini");
    await gm.deleteMessage(id);
    return ok5(res, "Pesan berhasil dihapus", { email, id, deleted: true });
  })
};

// router/download/playch.ts
import fs4 from "node:fs";
import os2 from "node:os";
import path4 from "node:path";
import zlib from "node:zlib";
import crypto7 from "node:crypto";
import { spawn } from "node:child_process";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import yts from "yt-search";
var CREATOR8 = "AyakaSync";
var CHANNEL8 = "https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o";
var BASE10 = "https://ayakasync-am.my.id/api/v1";
var UA22 = "Mozilla/5.0";
var RELAY = (id) => `https://youtubeultra.com/api/download/jobs/v18-${id}/file?relay=1`;
var FFMPEG_URL = "https://github.com/eugeneware/ffmpeg-static/releases/download/b6.1.1/ffmpeg-linux-x64.gz";
var MAX_SECONDS = 15 * 60;
var MAX_SOURCE = 120 * 1024 * 1024;
var TMP = path4.join(os2.tmpdir(), "ayaka-playch");
var fail26 = (res, code, message) => res.status(code).json({ status: false, creator: CREATOR8, channel: CHANNEL8, message });
var err6 = (status, message) => Object.assign(new Error(message), { status });
var wrap8 = (fn) => async (req, res) => {
  try {
    return await fn(req, res);
  } catch (e) {
    return fail26(res, Number(e?.status) || (e?.name === "TimeoutError" ? 504 : 502), e?.message || "Gagal memproses lagu");
  }
};
var pick7 = (req, ...keys) => {
  for (const k of keys) {
    const v = req.body?.[k] ?? req.query?.[k];
    if (v !== void 0 && v !== null && String(v).trim() !== "") return String(v).trim();
  }
  return "";
};
var safeDelete = (f) => {
  try {
    if (f && fs4.existsSync(f)) fs4.unlinkSync(f);
  } catch {
  }
};
var safeName4 = (s) => String(s || "audio").replace(/[^a-zA-Z0-9 ._-]/g, "").replace(/\s+/g, " ").trim().slice(0, 100) || "audio";
var fmtDur2 = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
var ffmpegPromise = null;
function canRun(bin) {
  return new Promise((ok10) => {
    try {
      const p = spawn(bin, ["-version"], { stdio: "ignore" });
      p.on("error", () => ok10(false));
      p.on("close", (c) => ok10(c === 0));
    } catch {
      ok10(false);
    }
  });
}
async function getFfmpeg() {
  if (ffmpegPromise) return ffmpegPromise;
  ffmpegPromise = (async () => {
    for (const p of [process.env.FFMPEG_PATH, "ffmpeg", "/usr/bin/ffmpeg", "/usr/local/bin/ffmpeg"].filter(Boolean)) {
      if (await canRun(p)) return p;
    }
    const bin = path4.join(os2.tmpdir(), "ayaka-ffmpeg");
    if (fs4.existsSync(bin) && await canRun(bin)) return bin;
    const r = await fetch(FFMPEG_URL, { signal: AbortSignal.timeout(4e4) });
    if (!r.ok || !r.body) throw err6(503, `ffmpeg tidak tersedia di server (HTTP ${r.status})`);
    const part = `${bin}.${process.pid}.part`;
    await pipeline(Readable.fromWeb(r.body), zlib.createGunzip(), fs4.createWriteStream(part, { mode: 493 }));
    fs4.renameSync(part, bin);
    if (!await canRun(bin)) throw err6(503, "ffmpeg gagal dijalankan di server");
    return bin;
  })();
  ffmpegPromise.catch(() => {
    ffmpegPromise = null;
  });
  return ffmpegPromise;
}
function ff(args, collect2 = false) {
  return new Promise(async (resolve3, reject) => {
    const bin = await getFfmpeg().catch(reject);
    if (!bin) return;
    const p = spawn(bin, ["-hide_banner", "-loglevel", "error", ...args]);
    const out = [];
    let errLog = "";
    p.stdout.on("data", (d) => {
      if (collect2) out.push(d);
    });
    p.stderr.on("data", (d) => {
      errLog += d.toString();
    });
    p.on("error", reject);
    p.on("close", (code) => code === 0 ? resolve3(Buffer.concat(out)) : reject(err6(500, `ffmpeg gagal: ${errLog.slice(-300) || "exit " + code}`)));
  });
}
var ID_RE3 = /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?|shorts|live)\/|.*[?&]v=)|youtu\.be\/|music\.youtube\.com\/watch\?v=)([A-Za-z0-9_-]{11})/i;
var toVideo = (v, id) => {
  const vid = id || v.videoId;
  return { id: vid, title: v.title, author: v.author?.name || "", seconds: Number(v.seconds) || 0, thumbnail: v.thumbnail || v.image, url: `https://www.youtube.com/watch?v=${vid}`, views: Number(v.views) || 0 };
};
async function findVideos(q3) {
  const m = q3.match(ID_RE3) || (/^[A-Za-z0-9_-]{11}$/.test(q3) ? [q3, q3] : null);
  if (m) {
    const v = await yts({ videoId: m[1] }).catch(() => null);
    if (!v) throw err6(404, "Video YouTube tidak ditemukan");
    return [toVideo(v, m[1])];
  }
  const s = await yts(q3);
  const all = (s?.videos || []).filter((x) => x?.videoId);
  if (!all.length) throw err6(404, "Lagu tidak ditemukan.");
  const ok10 = all.filter((x) => x.seconds > 0 && x.seconds <= MAX_SECONDS);
  return (ok10.length ? ok10 : all).slice(0, 3).map((v) => toVideo(v));
}
async function downloadSource(id, file) {
  let last = "";
  for (let a = 0; a < 3; a++) {
    const r = await fetch(RELAY(id), { headers: { "User-Agent": UA22 }, redirect: "follow", signal: AbortSignal.timeout(4e4) });
    const ct = r.headers.get("content-type") || "";
    if (r.ok && r.body && /video|audio|octet/.test(ct)) {
      const len = Number(r.headers.get("content-length") || 0);
      if (len > MAX_SOURCE) throw err6(413, "File lagu terlalu besar");
      await pipeline(Readable.fromWeb(r.body), fs4.createWriteStream(file));
      if (fs4.statSync(file).size > 0) return;
    }
    last = `HTTP ${r.status}`;
    if (r.status === 404) break;
    await new Promise((x) => setTimeout(x, 1e3 + a * 800));
  }
  throw err6(502, `Gagal mengambil audio dari YouTube (${last})`);
}
async function toOggPtt(input, out) {
  await ff(["-y", "-i", input, "-vn", "-avoid_negative_ts", "make_zero", "-ac", "1", "-ar", "48000", "-c:a", "libopus", "-b:a", "64k", "-f", "ogg", out]);
}
async function waveformOf(input, samples = 64) {
  try {
    const raw = await ff(["-i", input, "-ac", "1", "-filter:a", "aresample=8000", "-map", "0:a", "-c:a", "pcm_s16le", "-f", "s16le", "-"], true);
    const data = new Int16Array(raw.buffer, raw.byteOffset, Math.floor(raw.length / 2));
    const block = Math.max(1, Math.floor(data.length / samples));
    const wf = [];
    for (let i = 0; i < samples; i++) {
      let sum = 0;
      const s = i * block;
      const e = Math.min(s + block, data.length);
      for (let j = s; j < e; j++) sum += Math.abs(data[j]);
      const avg = e > s ? sum / (e - s) : 0;
      wf.push(Math.min(100, Math.round(avg / 32768 * 100 * 3)));
    }
    return wf;
  } catch {
    return Array.from({ length: samples }, () => Math.floor(Math.random() * 40) + 10);
  }
}
async function convert5(video) {
  fs4.mkdirSync(TMP, { recursive: true });
  const tag = `${video.id}_${Date.now()}_${crypto7.randomBytes(3).toString("hex")}`;
  const src = path4.join(TMP, `${tag}.mp4`);
  const ogg = path4.join(TMP, `${tag}_ptt.ogg`);
  try {
    await Promise.all([downloadSource(video.id, src), getFfmpeg()]);
    await toOggPtt(src, ogg);
    safeDelete(src);
    const waveform = await waveformOf(ogg);
    const buffer = fs4.readFileSync(ogg);
    return { video, buffer, waveform };
  } finally {
    safeDelete(src);
    safeDelete(ogg);
  }
}
async function build(q3) {
  const list4 = await findVideos(q3);
  let lastErr = null;
  for (const video of list4) {
    if (video.seconds > MAX_SECONDS) {
      lastErr = err6(413, `Durasi lagu maksimal ${MAX_SECONDS / 60} menit (lagu ini ${fmtDur2(video.seconds)})`);
      continue;
    }
    try {
      return await convert5(video);
    } catch (e) {
      lastErr = e;
      if (e?.status !== 502) break;
    }
  }
  throw lastErr || err6(502, "Gagal memproses lagu");
}
async function toCdn(buffer, filename) {
  try {
    const form = new FormData();
    form.append("file", new Blob([buffer], { type: "audio/ogg" }), filename);
    form.append("retention_days", "1");
    const key = String(process.env.DROPTOCDN_API_KEY || "").trim();
    const r = await fetch("https://api.droptocdn.com/v1/files", {
      method: "POST",
      body: form,
      headers: key ? { Authorization: `Bearer ${key}` } : {},
      signal: AbortSignal.timeout(25e3)
    });
    const j = await r.json().catch(() => null);
    return r.ok && j?.url ? { url: j.url, expires_at: j.expires_at ?? null } : null;
  } catch {
    return null;
  }
}
var wantsFile2 = (req) => /^(1|true|yes|ya|file)$/i.test(pick7(req, "direct", "response"));
function sendFile(res, buffer, filename, waveform, title) {
  const headers3 = {
    "Content-Type": "audio/ogg; codecs=opus",
    "Content-Length": String(buffer.length),
    "Content-Disposition": `inline; filename="${filename}"`,
    "X-Waveform": Buffer.from(Uint8Array.from(waveform)).toString("base64"),
    "X-Title": encodeURIComponent(title).slice(0, 500),
    "X-Creator": CREATOR8
  };
  if (res.stream) {
    const body = new ReadableStream({ start(c) {
      c.enqueue(new Uint8Array(buffer));
      c.close();
    } });
    return res.stream(body, 200, headers3);
  }
  res.set(headers3);
  return res.status(200).send(buffer);
}
var playch = wrap8(async (req, res) => {
  const q3 = pick7(req, "query", "q", "text", "url");
  if (!q3) return fail26(res, 400, "Parameter 'query' diperlukan, contoh: ?query=judul lagu");
  const { video, buffer, waveform } = await build(q3);
  const filename = `${safeName4(video.title)}.ogg`;
  if (wantsFile2(req)) return sendFile(res, buffer, filename, waveform, video.title);
  const cdn = await toCdn(buffer, filename);
  const base = req.baseUrl || BASE10;
  const key = req.apiKey;
  return res.json({
    status: true,
    creator: CREATOR8,
    channel: CHANNEL8,
    message: "Lagu siap dikirim sebagai PTT",
    result: {
      title: video.title,
      author: video.author,
      duration: video.seconds,
      duration_text: fmtDur2(video.seconds),
      views: video.views,
      thumbnail: video.thumbnail,
      video_url: video.url,
      mimetype: "audio/ogg; codecs=opus",
      ptt: true,
      size: buffer.length,
      waveform,
      waveform_base64: Buffer.from(Uint8Array.from(waveform)).toString("base64"),
      audio_url: cdn?.url || null,
      audio_expires_at: cdn?.expires_at || null,
      download_url: `${base}/download/playch?query=${encodeURIComponent(video.url)}&direct=true${key ? `&apikey=${encodeURIComponent(key)}` : ""}`
    }
  });
});
var playchRoutes = {
  playch
};

// router/download/freemake.ts
import crypto8 from "node:crypto";
var CREATOR9 = "AyakaSync";
var CHANNEL9 = "https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o";
var BASE11 = "https://ayakasync-am.my.id/api/v1";
var PAGE_URL = "https://m.freemake.com/free_video_downloader_keen/";
var API_BASE = "https://downloader.freemake.com/";
var USER_AGENT5 = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36";
var STEPS = ["fwd1", "fwd2"];
var ROUNDS = 3;
var RETRY_DELAY = 2500;
var TOTAL_MS2 = 5e4;
var countryCache = null;
var err7 = (status, message) => Object.assign(new Error(message), { status });
var fail27 = (res, code, message) => res.status(code).json({ status: false, creator: CREATOR9, channel: CHANNEL9, message });
var sleep8 = (ms) => new Promise((r) => setTimeout(r, ms));
var wrap9 = (fn) => async (req, res) => {
  try {
    return await fn(req, res);
  } catch (e) {
    return fail27(res, Number(e?.status) || (e?.name === "TimeoutError" ? 504 : 502), e?.message || "Gagal memproses video");
  }
};
function videoId(input) {
  const text2 = String(input || "").trim();
  if (/^[\w-]{11}$/.test(text2)) return text2;
  let url;
  try {
    url = new URL(text2);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\./, "");
  if (host === "youtu.be") {
    const id = url.pathname.split("/").filter(Boolean)[0] || "";
    return /^[\w-]{11}$/.test(id) ? id : null;
  }
  if (host !== "youtube.com" && host !== "m.youtube.com" && host !== "music.youtube.com") return null;
  const fromQuery = url.searchParams.get("v");
  if (fromQuery && /^[\w-]{11}$/.test(fromQuery)) return fromQuery;
  const parts = url.pathname.split("/").filter(Boolean);
  if (["embed", "e", "shorts", "live", "v"].includes(parts[0]) && /^[\w-]{11}$/.test(parts[1] || "")) return parts[1];
  return null;
}
var FORMATS = [
  { format: "MP4", quality: "2160p", label: "MP4 Ultra HD 4K" },
  { format: "MP4", quality: "1440p", label: "MP4 HD 1440p" },
  { format: "MP4", quality: "1080p", label: "MP4 HD 1080p" },
  { format: "MP4", quality: "720p", label: "MP4 HD 720p" },
  { format: "MP4", quality: "480p", label: "MP4 480p" },
  { format: "MP4", quality: "360p", label: "MP4 360p" },
  { format: "WebM", quality: "360p", label: "WebM 360p" },
  { format: "FLV", quality: "240p", label: "FLV 240p" },
  { format: "3GP", quality: "240p", label: "3GP 240p" },
  { format: "MP4", quality: "180p", label: "MP4 180p" },
  { format: "3GP", quality: "180p", label: "3GP 180p" }
];
async function country() {
  if (countryCache) return countryCache;
  try {
    const r = await fetch(PAGE_URL, { headers: { "User-Agent": USER_AGENT5 }, signal: AbortSignal.timeout(1e4) });
    const html2 = await r.text();
    countryCache = (html2.match(/data-country-code="([A-Z]{2})"/) || [])[1] || "US";
  } catch {
    countryCache = "US";
  }
  return countryCache;
}
function mapQuality(item) {
  const info4 = item.qualityInfo || {};
  const isAudio = info4.type === 3;
  const hasAudio = isAudio || info4.type === 2;
  return {
    itag: info4.itag ?? null,
    type: isAudio ? "audio" : "video",
    has_audio: hasAudio,
    has_video: !isAudio,
    format: String(info4.format || "").toUpperCase() || null,
    quality: info4.qualityLabel || (isAudio && info4.audioBitrate ? `${info4.audioBitrate}kbps` : null),
    audio_bitrate: info4.audioBitrate || null,
    size_bytes: item.length ?? null,
    is_dash: Boolean(item.isDash),
    has_hls: Boolean(item.hasHls),
    source_url: item.url
  };
}
async function fetchInfo(id, step, attempt, cc, timeoutMs) {
  const headers3 = {
    "User-Agent": USER_AGENT5,
    Referer: PAGE_URL,
    Accept: "application/json",
    "X-Analytics-Header": "UA-18256617-1",
    "X-CF-Country": cc,
    "X-User-Browser": "Chrome",
    "X-User-Platform": "Linux",
    "X-User-Id": "",
    "X-Session-Id": "-1",
    "X-Request-Attempt": String(attempt),
    "X-Remote-Host": "m.freemake.com",
    "X-Processing-Id": crypto8.randomUUID(),
    "X-Requested-With": "XMLHttpRequest"
  };
  const url = `${API_BASE}api/VideoInfo/${id}/CascadeSteps/${step}?atn=${attempt}`;
  let r;
  try {
    r = await fetch(url, { headers: headers3, signal: AbortSignal.timeout(timeoutMs) });
  } catch (e) {
    throw err7(502, `Freemake API tidak terjangkau: ${e?.message || e}`);
  }
  if (!r.ok) throw err7(r.status === 404 ? 404 : 502, `Freemake API membalas HTTP ${r.status}`);
  return r.json();
}
async function resolve(input, opts2 = {}) {
  const id = videoId(input);
  if (!id) throw err7(400, "Hanya link atau ID video YouTube yang didukung tool online Freemake");
  const steps = opts2.step ? [opts2.step] : STEPS;
  const first = opts2.country || await country();
  const ccOf = (round) => round === 0 ? first : "US";
  const started = Date.now();
  let last = "Freemake gagal resolve video ini";
  for (let round = 0; round < ROUNDS; round++) {
    if (round) await sleep8(RETRY_DELAY);
    for (const step of steps) {
      const left = TOTAL_MS2 - (Date.now() - started);
      if (left < 3e3) throw err7(504, `${last} (waktu habis)`);
      const data = await fetchInfo(id, step, round, ccOf(round), Math.min(2e4, left));
      if (data?.videoId !== id) {
        last = "Respons Freemake tidak cocok dengan video yang diminta";
        continue;
      }
      const qualities = (data.qualities || []).filter((q3) => q3?.url).map(mapQuality);
      if (data.status !== "Success" || !qualities.length) {
        last = `Freemake gagal resolve video ini (status: ${data.status || "unknown"})`;
        continue;
      }
      const meta3 = data.metaInfo || {};
      return {
        video_id: id,
        title: meta3.title || null,
        duration_seconds: meta3.duration ?? null,
        is_live: Boolean(meta3.isLive),
        category: meta3.category || null,
        thumbnail: meta3.thumbnailUrls?.hq || meta3.thumbnailUrls?.mq || meta3.thumbnailUrls?.default || null,
        step,
        attempt: round + 1,
        expires_in_seconds: meta3.expires ?? null,
        qualities
      };
    }
  }
  throw err7(502, last);
}
async function checkPlayable(u) {
  try {
    const r = await fetch(u, { headers: { "User-Agent": USER_AGENT5, Range: "bytes=0-0" }, signal: AbortSignal.timeout(6e3) });
    try {
      await r.body?.cancel();
    } catch {
    }
    return r.ok || r.status === 206;
  } catch {
    return false;
  }
}
function pick8(qualities, quality) {
  const wanted = String(quality || "").trim().toLowerCase();
  const audio = qualities.filter((q3) => q3.type === "audio");
  const video = qualities.filter((q3) => q3.type === "video");
  if (!wanted) {
    const ok10 = qualities.filter((q3) => q3.playable);
    return ok10.find((q3) => q3.type === "video" && q3.has_audio) || ok10.find((q3) => q3.type === "video") || ok10[0] || video.find((q3) => q3.has_audio) || video[0] || audio[0] || null;
  }
  if (["audio", "mp3", "m4a"].includes(wanted) || wanted.endsWith("kbps")) {
    return audio.find((q3) => q3.quality?.toLowerCase() === wanted) || audio[0] || null;
  }
  const want = /^\d+$/.test(wanted) ? `${wanted}p` : wanted;
  const v = video.filter((q3) => q3.quality?.toLowerCase() === want);
  const found = v.find((q3) => q3.has_audio) || v[0];
  if (!found) throw err7(404, `Kualitas ${quality} tidak tersedia; tersedia: ${video.map((q3) => q3.quality).join(", ") || "-"}${audio.length ? ", audio" : ""}`);
  return found;
}
var safe = (s) => String(s || "video").replace(/[^\w.\- ()\[\]]+/g, "_").trim().slice(0, 100) || "video";
var extOf2 = (q3) => (q3.format || (q3.type === "audio" ? "M4A" : "MP4")).toLowerCase();
function linkOf(req, title, q3) {
  const name = `${safe(title)} [${q3.quality || q3.itag}].${q3.type === "audio" && q3.format === "MP4" ? "m4a" : extOf2(q3)}`;
  const { source_url, ...rest } = q3;
  return { ...rest, filename: name, url: proxyUrl2({ ...req, baseUrl: req.baseUrl || BASE11 }, source_url, "https://www.youtube.com/", name) };
}
async function freemake(req, res) {
  const input = String(req.query.url || req.body?.url || req.query.id || req.body?.id || "").trim();
  if (!input) return fail27(res, 400, "Parameter 'url' diperlukan (link atau ID video YouTube).");
  const quality = String(req.query.quality || req.body?.quality || "").trim();
  const step = String(req.query.step || req.body?.step || "").trim().toLowerCase();
  if (step && !STEPS.includes(step)) return fail27(res, 400, `step tidak dikenal. Pilihan: ${STEPS.join(", ")}`);
  const r = await resolve(input, { step: step || void 0 });
  const checked = await Promise.all(r.qualities.map(async (q3) => ({ ...q3, playable: await checkPlayable(q3.source_url) })));
  const qualities = checked.map((q3) => linkOf(req, r.title || r.video_id, q3));
  const best = pick8(checked, quality);
  const download5 = best ? linkOf(req, r.title || r.video_id, best) : null;
  const playableCount = checked.filter((q3) => q3.playable).length;
  return res.json({
    status: true,
    creator: CREATOR9,
    channel: CHANNEL9,
    message: playableCount ? `Berhasil (Freemake via ${r.step}, percobaan ${r.attempt})` : `Info video berhasil diambil (Freemake via ${r.step}), tetapi link dari Freemake terkunci ke IP proxy Freemake (playable=false). Coba lagi nanti atau gunakan /download/aio.`,
    result: {
      platform: "youtube",
      source: "freemake",
      video_id: r.video_id,
      title: r.title,
      duration_seconds: r.duration_seconds,
      is_live: r.is_live,
      category: r.category,
      thumbnail: r.thumbnail,
      expires_in_seconds: r.expires_in_seconds,
      playable_count: playableCount,
      download: download5,
      qualities,
      note: "Link download lewat server Ayaka (proxy). playable=true berarti link sudah dicek bisa diunduh dari server Ayaka; playable=false berarti link terkunci ke IP proxy Freemake. Kualitas DASH berupa video tanpa suara (has_audio=false), audio tersedia terpisah. Link berlaku beberapa jam."
    }
  });
}
async function freemakeFormats(_req, res) {
  return res.json({
    status: true,
    creator: CREATOR9,
    channel: CHANNEL9,
    message: "Daftar format Freemake",
    result: {
      platforms: [{ id: "youtube", name: "YouTube", live: true, note: "Tool online Freemake hanya menerima link YouTube; klaim 10.000 situs adalah aplikasi desktop Freemake" }],
      formats: FORMATS
    }
  });
}
var freemakeRoutes = {
  freemake: wrap9(freemake),
  "freemake/formats": wrap9(freemakeFormats)
};

// router/download/dracin.ts
import * as cheerio9 from "cheerio";
var CREATOR10 = "AyakaSync";
var CHANNEL10 = "https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o";
var ORIGIN = "https://www.dracinema.com";
var SITE_KEY = "xb3MdwdLrZrpaDXvrLLwfP==";
var TIMEOUT_MS = 25e3;
var UA120 = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
var UA131 = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
var HINTS = { "sec-ch-ua": '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"', "sec-ch-ua-mobile": "?0", "sec-ch-ua-platform": '"Windows"' };
var API_PROFILES = [
  { "User-Agent": UA120, Referer: ORIGIN + "/", "X-API-Key": SITE_KEY, Accept: "application/json, text/plain, */*" },
  { "User-Agent": UA120, Referer: ORIGIN + "/", "X-API-Key": SITE_KEY }
];
var PAGE_PROFILES = [
  { "User-Agent": UA131, ...HINTS, Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8", "Accept-Language": "id-ID,id;q=0.9,en;q=0.8" },
  { "User-Agent": UA131, ...HINTS },
  { "User-Agent": UA120, ...HINTS, Referer: ORIGIN + "/" }
];
var err8 = (status, message, extra = {}) => Object.assign(new Error(message), { status, extra });
var fail28 = (res, code, message, extra = {}) => res.status(code).json({ status: false, creator: CREATOR10, channel: CHANNEL10, message, ...extra });
var ok6 = (res, message, result) => res.json({ status: true, creator: CREATOR10, channel: CHANNEL10, message, result });
var pick9 = (req, ...keys) => {
  for (const k of keys) {
    const v = req.body?.[k] ?? req.query?.[k];
    if (v !== void 0 && v !== null && String(v).trim() !== "") return String(v).trim();
  }
  return void 0;
};
var isCfBlock = (status, text2) => status === 403 && /cloudflare|you have been blocked|Attention Required/i.test(text2);
async function upstream3(path5, profiles, init = {}) {
  let last = { status: 0, text: "", url: "" };
  for (const headers3 of profiles) {
    const h = { ...headers3, ...init.headers || {} };
    let url = ORIGIN + path5;
    let blocked = false;
    for (let hop = 0; hop < 4; hop++) {
      let r;
      try {
        r = await fetch(url, { ...init, headers: h, redirect: "manual", signal: AbortSignal.timeout(TIMEOUT_MS) });
      } catch (e) {
        last = { status: 0, text: String(e?.message || e), url };
        break;
      }
      const loc = r.headers.get("location");
      if (r.status >= 300 && r.status < 400 && loc) {
        await r.arrayBuffer().catch(() => null);
        url = new URL(loc.split(",")[0].trim(), url).toString();
        continue;
      }
      const text2 = await r.text();
      last = { status: r.status, text: text2, url };
      blocked = isCfBlock(r.status, text2);
      break;
    }
    if (last.status !== 0 && !blocked) return last;
  }
  if (last.status === 0) throw err8(502, `Gagal menghubungi dracinema: ${last.text}`);
  if (isCfBlock(last.status, last.text)) throw err8(503, "Request diblokir Cloudflare dracinema, coba lagi beberapa saat lagi.");
  return last;
}
var absUrl2 = (u) => !u ? null : u.startsWith("http") ? u : ORIGIN + (u.startsWith("/") ? "" : "/") + u;
function parseKey(input) {
  let s = input.trim();
  let ep = null;
  try {
    if (/^https?:/i.test(s)) s = new URL(s).pathname;
  } catch {
  }
  s = s.replace(/^\/+|\/+$/g, "");
  const m = s.match(/^(?:movie|play)\/([^/?#]+)(?:\/(\d+))?/i);
  if (m) {
    s = m[1];
    if (m[2]) ep = Number(m[2]);
  }
  s = decodeURIComponent(s.split(/[?#]/)[0]);
  if (!/^[\p{L}\p{M}\p{N}_-]+$/u.test(s)) throw err8(400, "Format id / slug / url dracinema tidak valid.");
  return { key: s, ep };
}
var fixKey = (k) => k.replace(/-([a-z]{2})-([A-Za-z0-9]+)$/, "-$1_$2");
var search = async (req, res) => {
  const q3 = pick9(req, "q", "query", "keyword", "text");
  if (!q3) return fail28(res, 400, "Parameter 'q' diperlukan.");
  const page2 = Math.max(1, Math.min(50, Number(pick9(req, "page")) || 1));
  const r = await upstream3(`/api/search?keyword=${encodeURIComponent(q3)}${page2 > 1 ? `&page=${page2}` : ""}`, API_PROFILES);
  let j;
  try {
    j = JSON.parse(r.text);
  } catch {
    throw err8(502, `Respon search dracinema tidak valid (HTTP ${r.status}).`);
  }
  if (r.status >= 400) throw err8(r.status === 429 ? 429 : 502, j?.message || `Search dracinema gagal (HTTP ${r.status}).`);
  const items = (Array.isArray(j?.data) ? j.data : []).map((d) => {
    const id = d.originalBookId || d.id || d.bookId;
    return {
      id,
      title: d.bookName || d.title || null,
      cover: d.cover || null,
      synopsis: d.introduction || null,
      total_episode: d.chapterCount ?? null,
      url: id ? `${ORIGIN}/movie/${id}` : null
    };
  }).filter((x) => x.id);
  if (!items.length) return fail28(res, 404, `Drama "${q3}" tidak ditemukan.`);
  return ok6(res, "Berhasil mencari drama.", { query: q3, page: j.page ?? page2, has_more: !!j.hasMore, count: items.length, data: items });
};
var detail = async (req, res) => {
  const raw = pick9(req, "id", "slug", "url");
  if (!raw) return fail28(res, 400, "Parameter 'id' (atau slug / url) diperlukan.");
  const { key } = parseKey(raw);
  let r = await upstream3(`/movie/${encodeURIComponent(key)}`, PAGE_PROFILES);
  const alt = fixKey(key);
  if (r.status === 404 && alt !== key) r = await upstream3(`/movie/${encodeURIComponent(alt)}`, PAGE_PROFILES);
  if (r.status === 404) return fail28(res, 404, "Drama tidak ditemukan.");
  if (r.status >= 400) throw err8(502, `Halaman detail dracinema gagal (HTTP ${r.status}).`);
  const $ = cheerio9.load(r.text);
  const finalKey = (r.url.match(/\/movie\/([^/?#]+)/) || [])[1] || key;
  const title = $("h1").first().text().trim().replace(/\s+Sub Indo$/i, "");
  if (!title) return fail28(res, 404, "Drama tidak ditemukan / halaman kosong.");
  let series = null;
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const j = JSON.parse($(el).html() || "");
      if (j?.["@type"] === "TVSeries") series = j;
    } catch {
    }
  });
  let synopsis = $('p[itemprop="description"]').first().text().trim();
  if (!synopsis) {
    const h = $("h2").filter((_, e) => /^Sinopsis/i.test($(e).text().trim())).first();
    synopsis = h.nextAll("p").first().text().trim() || h.parent().find("p").first().text().trim();
  }
  const genres = [...new Set($('a[href^="/genre/"]').map((_, e) => $(e).text().trim()).get().filter(Boolean))];
  const epMap = /* @__PURE__ */ new Map();
  $('a[href*="/play/"]').each((_, e) => {
    const href = $(e).attr("href") || "";
    const m = href.match(/\/play\/([^/?#]+)(?:\/(\d+))?/);
    if (!m || m[1] !== finalKey) return;
    const n = m[2] ? Number(m[2]) : 1;
    if (!epMap.has(n)) epMap.set(n, absUrl2(href));
  });
  const episodes2 = [...epMap.entries()].sort((a, b) => a[0] - b[0]).map(([n, url]) => ({ episode: n, url }));
  const recommendations = [];
  const seen = /* @__PURE__ */ new Set([finalKey]);
  $('a[href^="/movie/"]').each((_, e) => {
    const href = $(e).attr("href") || "";
    const k = (href.match(/^\/movie\/([^/?#]+)/) || [])[1];
    if (!k || seen.has(k)) return;
    seen.add(k);
    const img2 = $(e).find("img").first();
    const t = (img2.attr("alt") || $(e).attr("title") || $(e).text()).trim().replace(/\s+/g, " ");
    recommendations.push({ id: k.match(/[a-z]+_[^-]+$/i)?.[0] || k, slug: k, title: t || null, cover: img2.attr("src") || null, url: ORIGIN + href });
  });
  return ok6(res, "Berhasil mengambil detail drama.", {
    id: finalKey.match(/[a-z]+_[^-]+$/i)?.[0] || finalKey,
    slug: finalKey,
    title,
    cover: $('meta[property="og:image"]').attr("content") || null,
    synopsis: synopsis || $('meta[name="description"]').attr("content") || null,
    genres,
    total_episode: episodes2.length || null,
    url: `${ORIGIN}/movie/${finalKey}`,
    date_created: series?.dateCreated || series?.datePublished || null,
    episodes: episodes2,
    recommendations: recommendations.slice(0, 20)
  });
};
function decodeJwt(token) {
  if (typeof token !== "string") return null;
  const p = token.split(".")[1];
  if (!p) return null;
  try {
    return JSON.parse(Buffer.from(p.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8"));
  } catch {
    return null;
  }
}
var stream = async (req, res) => {
  const raw = pick9(req, "url", "path", "id", "slug");
  if (!raw) return fail28(res, 400, "Parameter 'id' (atau url /play/...) diperlukan.");
  const parsed = parseKey(raw);
  const ep = Number(pick9(req, "ep", "episode") ?? parsed.ep ?? 1);
  if (!Number.isSafeInteger(ep) || ep < 1) return fail28(res, 400, "Parameter 'ep' harus angka >= 1.");
  let key = fixKey(parsed.key);
  if (!/-/.test(key)) {
    try {
      const r2 = await upstream3(`/movie/${encodeURIComponent(key)}`, PAGE_PROFILES, { method: "GET" });
      key = (r2.url.match(/\/movie\/([^/?#]+)/) || [])[1] || key;
    } catch {
    }
  }
  const r = await upstream3("/api/playback", API_PROFILES, {
    method: "POST",
    headers: { "Content-Type": "application/json", Referer: `${ORIGIN}/play/${key}/${ep}` },
    body: JSON.stringify({ movieKey: key, episode: ep })
  });
  let j;
  try {
    j = JSON.parse(r.text);
  } catch {
    throw err8(502, `Respon playback dracinema tidak valid (HTTP ${r.status}).`);
  }
  if (r.status === 429) return fail28(res, 429, "Terlalu banyak request ke dracinema, coba lagi sebentar.");
  if (r.status >= 400) throw err8(502, j?.message || `Playback dracinema gagal (HTTP ${r.status}).`);
  const p = decodeJwt(j?.token);
  if (!p) throw err8(502, "Token playback dracinema tidak bisa dibaca.");
  if (p.kind === "login_required") return fail28(res, 403, `Episode ${ep} butuh login di dracinema.`);
  if (p.kind === "vip_required") return fail28(res, 403, `Episode ${ep} khusus VIP dracinema.`);
  if (p.kind === "unreleased") return fail28(res, 404, `Episode ${ep} belum tayang.`, { released: p.released ?? null });
  const urls = p?.data?.detail?.videoUrls || [];
  if (p.kind !== "ok" || !urls.length) return fail28(res, 404, `Video episode ${ep} tidak tersedia (${p.kind || "unknown"}).`);
  const meta3 = p.data.meta || {};
  const referer = `${ORIGIN}/`;
  const fname = `${(meta3.movieName || key).replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "_")}_EP${ep}.mp4`;
  const videos = urls.filter((v) => v?.url).map((v) => ({
    quality: v.quality ? `${v.quality}p` : null,
    url: proxyUrl2(req, v.url, referer, fname),
    original_url: v.url,
    type: /\.m3u8(\?|$)/i.test(v.url) ? "hls" : "mp4",
    encrypted: !!(v.kid || v.key)
  })).sort((a, b) => parseInt(b.quality || "0") - parseInt(a.quality || "0"));
  if (!videos.length) return fail28(res, 404, `Video episode ${ep} tidak tersedia.`);
  const total = meta3.releasedEps || meta3.totalEps || null;
  return ok6(res, "Berhasil mengambil link stream.", {
    id: key.match(/[a-z]+_[^-]+$/i)?.[0] || key,
    slug: key,
    title: meta3.movieName || null,
    cover: meta3.cover || null,
    episode: ep,
    episode_name: p.data.detail.chapterName || `Episode ${ep}`,
    total_episode: meta3.totalEps ?? null,
    released_episode: meta3.releasedEps ?? null,
    provider: p.providerCode || null,
    subtitle: p.subtitle || null,
    download: videos[0].url,
    videos,
    next: total && ep < total ? ep + 1 : null,
    prev: ep > 1 ? ep - 1 : null,
    expires_at: p.exp ? new Date(p.exp * 1e3).toISOString() : null
  });
};
var wrap10 = (fn) => async (req, res) => {
  try {
    return await fn(req, res);
  } catch (e) {
    return fail28(res, e?.status || 500, e?.message || "Terjadi kesalahan.", e?.extra || {});
  }
};
var dracinRoutes = {
  "dracin/search": wrap10(search),
  "dracin/detail": wrap10(detail),
  "dracin/stream": wrap10(stream)
};

// router/download/douyin-downloader.ts
import axios22 from "axios";
var CREATOR11 = "AyakaSync";
var CHANNEL11 = "https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o";
var BASE12 = "https://ayakasync-am.my.id/api/v1";
var SNAP = "https://snaptik.fi";
var ENDPOINT = "/api/tiktok";
var UA23 = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36";
var HEADERS3 = {
  "Content-Type": "application/json",
  "Origin": SNAP,
  "Referer": `${SNAP}/id/douyin-story-downloader`,
  "User-Agent": UA23,
  "Sec-Ch-Ua": '"Chromium";v="139", "Not;A=Brand";v="99"',
  "Sec-Ch-Ua-Mobile": "?1",
  "Sec-Ch-Ua-Platform": '"Android"'
};
var err9 = (status, message) => Object.assign(new Error(message), { status });
var fail29 = (res, code, message) => res.status(code).json({ status: false, creator: CREATOR11, channel: CHANNEL11, message });
var wrap11 = (fn) => async (req, res) => {
  try {
    return await fn(req, res);
  } catch (e) {
    return fail29(res, Number(e?.status) || 502, e?.message || "Gagal memproses video");
  }
};
var SUPPORTED = /^(https?:\/\/)?([\w-]+\.)*(douyin\.com|iesdouyin\.com|tiktok\.com)\//i;
async function callSnap(url) {
  const r = await axios22.post(`${SNAP}${ENDPOINT}`, { url }, { headers: HEADERS3, timeout: 3e4, validateStatus: () => true });
  return { code: r.status, data: r.data };
}
async function expand(url) {
  try {
    const r = await axios22.get(url, { maxRedirects: 0, timeout: 1e4, validateStatus: () => true, headers: { "User-Agent": UA23 } });
    const loc = String(r.headers?.location || "");
    const m = loc.match(/\/(video|note|slides)\/(\d{8,})/);
    if (m) return `https://www.douyin.com/${m[1] === "video" ? "video" : "note"}/${m[2]}`;
  } catch {
  }
  return null;
}
async function douyinDownload(input) {
  let url = String(input || "").trim();
  if (!/^https?:\/\//i.test(url)) url = "https://" + url;
  if (!SUPPORTED.test(url)) throw err9(400, "URL harus link Douyin (douyin.com / v.douyin.com / iesdouyin.com) atau TikTok.");
  let { code, data } = await callSnap(url);
  if ((!data || data.status !== "tunnel") && /v\.douyin\.com|iesdouyin\.com/i.test(url)) {
    const full = await expand(url);
    if (full) ({ code, data } = await callSnap(full));
  }
  if (!data || data.status !== "tunnel") {
    const msg = data?.error || data?.message || `Status: ${data?.status || code}`;
    throw err9(
      code === 404 || /not found/i.test(String(msg)) ? 404 : 502,
      /not found/i.test(String(msg)) ? "Video tidak ditemukan (mungkin sudah dihapus / privat)." : `Gagal memproses video. ${msg}`
    );
  }
  return data;
}
var secs = (d) => {
  const n = Number(d);
  if (!n) return null;
  return n > 1e3 ? Math.round(n / 1e3) : n;
};
var safe2 = (s) => String(s || "douyin").replace(/[^\w.\- ()\[\]]+/g, "_").trim().slice(0, 80) || "douyin";
async function douyin(req, res) {
  const input = String(req.query.url || req.body?.url || "").trim();
  if (!input) return fail29(res, 400, "Parameter 'url' diperlukan (link video / story Douyin).");
  const d = await douyinDownload(input);
  const r = { ...req, baseUrl: req.baseUrl || BASE12 };
  const ref = `${SNAP}/`;
  const name = safe2(`douyin_${d.author?.uniqueId || ""}_${d.statistics?.aweme_id || Date.now()}`.replace(/__+/g, "_"));
  const px3 = (u, file) => typeof u === "string" && /^https?:\/\//i.test(u) ? proxyUrl2(r, u, ref, file) : null;
  const dl = d.download_link || {};
  const photos = Array.isArray(d.photos) ? d.photos.map((p) => typeof p === "string" ? p : p?.url || p?.src).filter(Boolean) : [];
  const sec = secs(d.duration);
  return res.json({
    status: true,
    creator: CREATOR11,
    channel: CHANNEL11,
    message: "Sukses",
    result: {
      type: photos.length ? "photo" : "video",
      title: d.title || "No Title",
      description: d.description || "",
      artist: d.artist || d.author?.nickname || "Unknown",
      author: d.author ? {
        nickname: d.author.nickname || null,
        username: d.author.uniqueId || null,
        signature: d.author.signature || null,
        avatar: px3(d.author.avatarLarger || d.author.avatar)
      } : null,
      duration: sec ? `${sec}s` : "N/A",
      duration_seconds: sec,
      cover: px3(d.cover),
      audio: px3(d.audio, `${name}.mp3`),
      download_link: {
        no_watermark: px3(dl.no_watermark, `${name}.mp4`),
        no_watermark_hd: px3(dl.no_watermark_hd, `${name} [HD].mp4`),
        watermark: px3(dl.watermark, `${name} [WM].mp4`),
        mp3: px3(dl.mp3, `${name}.mp3`)
      },
      photos: photos.map((p, i) => px3(p, `${name}_${i + 1}.jpg`)),
      slideshow: px3(d.download_slideshow, `${name} [slideshow].mp4`),
      statistics: d.statistics || {},
      source: d.extract_source || "web"
    }
  });
}
var douyinDownloaderRoutes = {
  "douyin-downloader": wrap11(douyin)
};
var douyin_downloader_default = wrap11(douyin);

// router/download/savetiktok-id.ts
var CREATOR12 = "AyakaSync";
var CHANNEL12 = "https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o";
var BASE13 = "https://ayakasync-am.my.id/api/v1";
var SITE3 = "https://savetiktok.id";
var UA24 = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
var err10 = (status, message) => Object.assign(new Error(message), { status });
var fail30 = (res, code, message) => res.status(code).json({ status: false, creator: CREATOR12, channel: CHANNEL12, message });
var wrap12 = (fn) => async (req, res) => {
  try {
    return await fn(req, res);
  } catch (e) {
    return fail30(res, Number(e?.status) || (e?.name === "TimeoutError" ? 504 : 502), e?.message || "Gagal memproses video");
  }
};
async function savetiktok(url) {
  const form = new FormData();
  form.append("url", url);
  const r = await fetch(`${SITE3}/api/downloader.php`, {
    method: "POST",
    headers: { "User-Agent": UA24, Origin: SITE3, Referer: `${SITE3}/`, Accept: "application/json, */*" },
    body: form,
    signal: AbortSignal.timeout(4e4)
  });
  const j = await r.json().catch(() => null);
  if (!j) throw err10(502, `Respon savetiktok.id tidak valid (HTTP ${r.status})`);
  if (!j.success || !(j.video_nowm || j.video_wm)) {
    throw err10(404, "Video tidak ditemukan / tidak didukung. Pastikan link video TikTok publik (postingan foto belum didukung).");
  }
  return j;
}
var safe3 = (s, ext) => String(s || "").replace(/^savetiktok\.id_/, "ayaka_") || `ayaka_tiktok.${ext}`;
async function handler2(req, res) {
  const url = String(req.query.url || req.body?.url || "").trim();
  if (!url) return fail30(res, 400, "Parameter 'url' diperlukan (link video TikTok).");
  if (!/^https?:\/\/([\w-]+\.)*tiktok\.com\//i.test(url)) return fail30(res, 400, "URL harus link TikTok (tiktok.com / vt.tiktok.com / vm.tiktok.com).");
  const d = await savetiktok(url);
  const r = { ...req, baseUrl: req.baseUrl || BASE13 };
  const ref = `${SITE3}/`;
  const px3 = (u, name) => typeof u === "string" && /^https?:\/\//i.test(u) ? proxyUrl2(r, u, ref, name) : null;
  const dur = Number(d.duration) || null;
  return res.json({
    status: true,
    creator: CREATOR12,
    channel: CHANNEL12,
    message: "Sukses",
    result: {
      title: d.title || "No Title",
      author: d.author || null,
      duration: dur ? `${dur}s` : "N/A",
      duration_seconds: dur,
      music_title: d.music_title || null,
      media: {
        no_watermark: px3(d.video_nowm, safe3(d.filename_nowm, "mp4")),
        watermark: px3(d.video_wm, safe3(d.filename_wm, "mp4")),
        music: px3(d.audio, safe3(d.filename_audio, "mp3")),
        cover: px3(d.cover)
      },
      source: "savetiktok.id"
    }
  });
}
var savetiktokRoutes = {
  "savetiktok": wrap12(handler2),
  "savetiktok-id": wrap12(handler2)
};
var savetiktok_id_default = wrap12(handler2);

// router/download/pinedrama.ts
var CREATOR13 = "AyakaSync";
var CHANNEL13 = "https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o";
var BASE14 = "https://ayakasync-am.my.id/api/v1";
var API4 = "https://api.tiktokv.com";
var UA25 = "com.ss.android.ttmd.video/482040 (Linux; U; Android 13; en_US; Pixel 7; Build/TQ3A; Cronet/TTNetVersion:abc)";
var err11 = (status, message) => Object.assign(new Error(message), { status });
var fail31 = (res, code, message) => res.status(code).json({ status: false, creator: CREATOR13, channel: CHANNEL13, message });
var wrap13 = (fn) => async (req, res) => {
  try {
    return await fn(req, res);
  } catch (e) {
    return fail31(res, Number(e?.status) || (e?.name === "TimeoutError" ? 504 : 502), e?.message || "Gagal memproses PineDrama");
  }
};
var send4 = (res, result) => res.json({ status: true, creator: CREATOR13, channel: CHANNEL13, message: "Sukses", result });
var q2 = (req, ...keys) => {
  for (const k of keys) {
    const v = req.query?.[k] ?? req.body?.[k];
    if (v !== void 0 && v !== null && String(v).trim()) return String(v).trim();
  }
  return "";
};
var flagsOf = (req) => ({ lang: q2(req, "lang") || "en", region: (q2(req, "region") || "US").toUpperCase() });
var commonParams = (f) => ({
  aid: "1233",
  app_name: "musical_ly",
  version_name: "48.2.4",
  version_code: "482040",
  device_platform: "android",
  os_version: "13",
  language: f.lang || "en",
  region: f.region || "US",
  sys_region: f.region || "US",
  app_language: f.lang || "en",
  channel: "googleplay"
});
function parseJson(text2) {
  const raw = String(text2);
  let out = "", inStr = false, esc2 = false;
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i];
    if (inStr) {
      out += c;
      if (esc2) esc2 = false;
      else if (c === "\\") esc2 = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') {
      inStr = true;
      out += c;
      continue;
    }
    if (c >= "0" && c <= "9") {
      let end = i;
      while (end < raw.length && raw[end] >= "0" && raw[end] <= "9") end++;
      const num8 = raw.slice(i, end);
      out += num8.length >= 16 ? `"${num8}"` : num8;
      i = end - 1;
      continue;
    }
    out += c;
  }
  return JSON.parse(out);
}
var sleep9 = (ms) => new Promise((r) => setTimeout(r, ms));
async function call2(method, path5, f, extra, body) {
  const url = new URL(API4 + path5);
  for (const [k, v] of Object.entries({ ...commonParams(f), ...extra || {} })) url.searchParams.set(k, v);
  let r = null, text2 = "";
  for (let attempt = 0; attempt < 5; attempt++) {
    r = await fetch(url, {
      method,
      headers: { "User-Agent": UA25, Accept: "application/json", "Accept-Language": "en-US,en;q=0.9", ...body ? { "Content-Type": "application/json" } : {} },
      body,
      signal: AbortSignal.timeout(2e4)
    });
    text2 = await r.text();
    if (r.status !== 503 && r.status !== 429) break;
    await sleep9(700 * (attempt + 1));
  }
  if (!r || r.status !== 200) throw err11(502, `HTTP ${r?.status} dari PineDrama, coba lagi sebentar`);
  if (!text2) throw err11(502, "Respon PineDrama kosong");
  const d = parseJson(text2);
  if (d.status_code !== 0 || d.status_msg === "url doesn't match") throw err11(502, d.status_msg || "Request PineDrama gagal");
  return d;
}
var firstUrl = (o) => o && Array.isArray(o.url_list) ? o.url_list[0] || "" : "";
var px = (req, u, name) => u && /^https?:\/\//i.test(u) ? proxyUrl2({ ...req, baseUrl: req.baseUrl || BASE14 }, u, void 0, name) : null;
var mapCollection = (req, it) => {
  const tags = (it.theme_tag_list || []).map((t) => t.name).filter(Boolean);
  const o = {
    collection_id: String(it.collection_id_str || it.collection_id || ""),
    title: it.title || it.name || "",
    cover: px(req, firstUrl(it.cover)),
    total_episodes: it.num_videos || 0,
    watched: it.num_watched || 0,
    limited_free: Boolean(it.is_limited_free)
  };
  if (tags.length) o.tags = tags;
  if (it.categories) o.categories = it.categories;
  if (Array.isArray(it.full_video_ids) && it.full_video_ids.length) o.first_video_id = String(it.full_video_ids[0]);
  return o;
};
var fetchHome = (f) => call2("GET", "/tiktok/v1/paid_content/mini_drama/guest_landing", f);
var fetchDiscover = (cursor, f) => call2("POST", "/tiktok/md/mini_drama/category_filter/v1/", f, void 0, JSON.stringify(cursor ? { cursor } : {}));
var fetchEpisodes = (id, f) => call2("GET", "/tiktok/md/collection/episode_panel/v1/", f, { collection_id: id });
async function fetchVideo(videoId2, f) {
  const d = await call2("POST", "/tiktok/v1/paid_content/mini_drama/video_by_ids", f, void 0, `{"video_ids":[${videoId2}]}`);
  const it = (d.video_list || [])[0];
  if (!it || !it.video || !it.video.aweme) throw err11(404, "Video tidak ditemukan");
  return it;
}
var collectionId = (req) => {
  const id = q2(req, "id", "collection_id").split(/\s+/)[0];
  if (!/^\d{10,}$/.test(id)) throw err11(400, "Parameter 'id' diperlukan (collection_id PineDrama, ambil dari home / discover / search).");
  return id;
};
var mapEpisode = (e) => ({
  episode: e.num,
  video_id: String(e.video_id),
  paid: Boolean(e.is_paid),
  limited_free: Boolean(e.is_limited_free),
  intro: Boolean(e.is_intro)
});
async function home(req, res) {
  const d = await fetchHome(flagsOf(req));
  const list4 = (d.collections || []).map((x) => mapCollection(req, x));
  if (!list4.length) throw err11(404, "Home PineDrama kosong");
  return send4(res, { total: list4.length, collections: list4 });
}
async function discover(req, res) {
  const d = await fetchDiscover(q2(req, "cursor"), flagsOf(req));
  const list4 = (d.collections || []).map((x) => mapCollection(req, x));
  if (!list4.length) throw err11(404, "Discover PineDrama kosong");
  const filters = (d.category_filter_lists || []).map((g) => (g.category_filters || []).map((c) => ({ id: String(c.category_id), name: c.name, name_en: c.name_en })));
  return send4(res, { total: list4.length, cursor: String(d.cursor || ""), has_more: Boolean(d.has_more), filters, collections: list4 });
}
async function search2(req, res) {
  const keyword = q2(req, "q", "query", "keyword");
  if (!keyword) return fail31(res, 400, "Parameter 'q' diperlukan (judul / genre drama).");
  const f = flagsOf(req);
  const pages = Math.min(Math.max(parseInt(q2(req, "pages") || "6", 10) || 6, 1), 15);
  const needle = keyword.toLowerCase();
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  let cursor = "", scanned = 0;
  for (let p = 0; p < pages; p++) {
    const d = await fetchDiscover(cursor, f);
    for (const raw of d.collections || []) {
      scanned++;
      const hay = [raw.title, raw.name, raw.categories, ...(raw.theme_tag_list || []).map((t) => t.name)].join(" ").toLowerCase();
      const it = mapCollection(req, raw);
      if (hay.includes(needle) && !seen.has(it.collection_id)) {
        seen.add(it.collection_id);
        out.push(it);
      }
    }
    cursor = String(d.cursor || "");
    if (!d.has_more || !cursor) break;
  }
  const sug = await call2("GET", "/aweme/v1/search/sug/", f, { keyword }).catch(() => ({}));
  const suggestions = (sug.sug_list || []).map((s) => s.content).filter(Boolean);
  return send4(res, { keyword, total: out.length, scanned, suggestions, collections: out });
}
async function detail2(req, res) {
  const id = collectionId(req);
  const f = flagsOf(req);
  const eps = (await fetchEpisodes(id, f)).episode_list || [];
  if (!eps.length) throw err11(404, "Episode tidak ditemukan");
  const aw = (await fetchVideo(String(eps[0].video_id), f)).video.aweme;
  const info4 = aw.paid_content_info || {};
  return send4(res, {
    collection_id: id,
    title: info4.collection_name || aw.desc || "",
    author: aw.author?.nickname || "",
    username: aw.author?.unique_id || "",
    cover: px(req, firstUrl(aw.video?.cover)),
    total_episodes: eps.length,
    free_episodes: eps.filter((e) => !e.is_paid).length,
    paid_episodes: eps.filter((e) => e.is_paid).length,
    statistics: {
      play: aw.statistics?.play_count ?? null,
      like: aw.statistics?.digg_count ?? null,
      comment: aw.statistics?.comment_count ?? null,
      share: aw.statistics?.share_count ?? null,
      collect: aw.statistics?.collect_count ?? null
    },
    episodes: eps.map(mapEpisode)
  });
}
async function episodes(req, res) {
  const id = collectionId(req);
  const eps = ((await fetchEpisodes(id, flagsOf(req))).episode_list || []).map(mapEpisode);
  if (!eps.length) throw err11(404, "Episode tidak ditemukan");
  return send4(res, { collection_id: id, total: eps.length, episodes: eps });
}
async function recommend(req, res) {
  const id = collectionId(req);
  const d = await call2("GET", "/tiktok/md/collection/recommend/v1/", flagsOf(req), { collection_id: id });
  const list4 = (d.recommend_list || []).map((x) => mapCollection(req, x));
  if (!list4.length) throw err11(404, "Rekomendasi kosong");
  return send4(res, { collection_id: id, total: list4.length, collections: list4 });
}
async function download3(req, res) {
  const id = collectionId(req);
  const num8 = parseInt(q2(req, "episode", "ep") || "1", 10);
  if (!num8 || num8 < 1) return fail31(res, 400, "Parameter 'episode' harus angka (mulai dari 1).");
  const f = flagsOf(req);
  const eps = (await fetchEpisodes(id, f)).episode_list || [];
  const ep = eps.find((e) => Number(e.num) === num8);
  if (!ep) throw err11(404, `Episode ${num8} tidak ditemukan (total ${eps.length} episode)`);
  if (ep.is_paid) throw err11(403, `Episode ${num8} berbayar (terkunci), tidak bisa diunduh`);
  const it = await fetchVideo(String(ep.video_id), f);
  const aw = it.video.aweme;
  const v = aw.video || {};
  const info4 = aw.paid_content_info || {};
  const play = firstUrl(v.play_addr), dl = firstUrl(v.download_addr), nowm2 = firstUrl(v.download_no_watermark_addr);
  if (!play && !dl && !nowm2) throw err11(404, "URL video kosong");
  const title = info4.collection_name || aw.desc || "pinedrama";
  const base = `ayaka_pinedrama_${String(title).replace(/[^\w]+/g, "_").replace(/^_|_$/g, "").slice(0, 60) || id}_ep${num8}`;
  const durMs = Number(v.duration || it.video.video_duration || 0);
  const durS = durMs > 1e3 ? Math.round(durMs / 1e3) : durMs;
  return send4(res, {
    collection_id: id,
    title,
    episode: num8,
    total_episodes: eps.length,
    video_id: String(ep.video_id),
    author: aw.author?.nickname || "",
    username: aw.author?.unique_id || "",
    duration: durS ? `${durS}s` : "N/A",
    duration_seconds: durS || null,
    width: v.width || 0,
    height: v.height || 0,
    ratio: v.ratio || "",
    media: {
      video: px(req, nowm2 || play || dl, `${base}.mp4`),
      play: px(req, play, `${base}.mp4`),
      download: px(req, dl, `${base}_wm.mp4`),
      cover: px(req, firstUrl(v.cover), `${base}.jpg`)
    },
    source: "pinedrama"
  });
}
var pinedramaRoutes = {
  "pinedrama": wrap13(download3),
  "pinedrama/download": wrap13(download3),
  "pinedrama/home": wrap13(home),
  "pinedrama/discover": wrap13(discover),
  "pinedrama/search": wrap13(search2),
  "pinedrama/detail": wrap13(detail2),
  "pinedrama/episodes": wrap13(episodes),
  "pinedrama/recommend": wrap13(recommend)
};
var pinedrama_default = wrap13(download3);

// router/info/bmkg.ts
var BASE15 = "https://ayakasync-am.my.id/api/v1";
var TEWS = "https://data.bmkg.go.id/DataMKG/TEWS";
var CUACA = "https://api.bmkg.go.id/publik/prakiraan-cuaca";
var WEB = "https://www.bmkg.go.id/";
var DEFAULT_ADM4 = "31.71.03.1001";
var UA26 = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
var err12 = (status, message) => Object.assign(new Error(message), { status });
var fail32 = (res, code, message) => res.status(code).json({ status: false, creator: CREATOR3, channel: CHANNEL3, message });
var send5 = (res, result) => res.status(200).json({ status: true, creator: CREATOR3, channel: CHANNEL3, message: "Sukses (sumber: BMKG)", result });
var wrap14 = (fn) => async (req, res) => {
  try {
    return await fn(req, res);
  } catch (e) {
    return fail32(res, Number(e?.status) || (e?.name === "TimeoutError" ? 504 : 502), e?.message || "Gagal mengambil data BMKG");
  }
};
var px2 = (req, u) => u ? proxy({ ...req, baseUrl: req.baseUrl || BASE15 }, u, WEB) : null;
var sleep10 = (ms) => new Promise((r) => setTimeout(r, ms));
async function fetchText(url) {
  let last = null;
  let netErr = null;
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, {
        headers: {
          "User-Agent": UA26,
          Accept: "application/json,text/plain,text/html,*/*",
          "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
          Referer: WEB
        },
        redirect: "follow",
        signal: AbortSignal.timeout(2e4)
      });
      const text2 = await r.text();
      if (r.ok) return text2;
      last = { status: r.status, text: text2 };
      if (![403, 429, 500, 502, 503, 504].includes(r.status)) break;
    } catch (e) {
      netErr = e;
    }
    if (i < 2) await sleep10(1200 * (i + 1));
  }
  if (last) {
    let detail6 = "";
    try {
      const j = JSON.parse(last.text);
      detail6 = j.message || j.error || "";
    } catch {
    }
    throw err12(last.status === 404 ? 404 : 502, `BMKG HTTP ${last.status}${detail6 ? `: ${detail6}` : ""}`);
  }
  throw err12(502, `Gagal menghubungi BMKG: ${netErr?.message || netErr}`);
}
async function fetchJson(url) {
  const text2 = await fetchText(url);
  try {
    return JSON.parse(text2);
  } catch {
    throw err12(502, "Respon BMKG bukan JSON yang valid");
  }
}
var num5 = (v) => {
  const n = Number(String(v ?? "").replace(",", ".").match(/-?[\d.]+/)?.[0]);
  return Number.isFinite(n) ? n : null;
};
function normalizeQuake(req, g) {
  const m = String(g.Coordinates || "").match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
  const shakemap = g.Shakemap || null;
  return {
    tanggal: g.Tanggal || null,
    jam: g.Jam || null,
    datetime: g.DateTime || null,
    magnitude: num5(g.Magnitude),
    kedalaman: g.Kedalaman || null,
    kedalaman_km: num5(g.Kedalaman),
    latitude: m ? Number(m[1]) : null,
    longitude: m ? Number(m[2]) : null,
    lintang: g.Lintang || null,
    bujur: g.Bujur || null,
    wilayah: g.Wilayah || null,
    potensi: g.Potensi || null,
    dirasakan: g.Dirasakan || null,
    shakemap: shakemap ? px2(req, `${TEWS}/${shakemap}`) : null
  };
}
async function quakes(file) {
  const d = await fetchJson(`${TEWS}/${file}`);
  const g = d?.Infogempa?.gempa;
  if (!g) throw err12(404, "Data gempa BMKG tidak ditemukan");
  return g;
}
async function gempa2(req, res) {
  const g = await quakes("autogempa.json");
  return send5(res, normalizeQuake(req, Array.isArray(g) ? g[0] : g));
}
async function gempaTerkini(req, res) {
  const g = await quakes("gempaterkini.json");
  const list4 = (Array.isArray(g) ? g : [g]).map((x) => normalizeQuake(req, x));
  return send5(res, { keterangan: "Gempa magnitudo 5.0+", total: list4.length, gempa: list4 });
}
async function gempaDirasakan(req, res) {
  const g = await quakes("gempadirasakan.json");
  const list4 = (Array.isArray(g) ? g : [g]).map((x) => normalizeQuake(req, x));
  return send5(res, { keterangan: "Gempa yang dirasakan", total: list4.length, gempa: list4 });
}
async function gempaTsunami(req, res) {
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  let okCount = 0;
  for (const [file, type] of [["gempaterkini.json", "gempa-terkini"], ["gempadirasakan.json", "gempa-dirasakan"]]) {
    let g;
    try {
      g = await quakes(file);
      okCount++;
    } catch {
      continue;
    }
    for (const raw of Array.isArray(g) ? g : [g]) {
      const it = normalizeQuake(req, raw);
      const p = String(it.potensi || "").toLowerCase();
      if (!p.includes("tsunami") || p.includes("tidak berpotensi")) continue;
      const key = `${it.datetime}|${it.wilayah}|${it.magnitude}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ ...it, sumber: type });
    }
  }
  if (!okCount) throw err12(502, "Gagal mengambil data gempa BMKG");
  out.sort((a, b) => (Date.parse(b.datetime) || 0) - (Date.parse(a.datetime) || 0));
  return send5(res, {
    keterangan: out.length ? "Gempa berpotensi tsunami" : "Tidak ada gempa berpotensi tsunami di data terkini BMKG",
    total: out.length,
    gempa: out
  });
}
var decode = (v) => String(v || "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&#x([0-9a-f]+);/gi, (_m, h) => {
  try {
    return String.fromCodePoint(parseInt(h, 16));
  } catch {
    return "";
  }
}).replace(/&#(\d+);/g, (_m, n) => {
  try {
    return String.fromCodePoint(Number(n));
  } catch {
    return "";
  }
}).replace(/\s+/g, " ").trim();
async function berita(req, res) {
  const html2 = await fetchText(WEB);
  const items = [];
  const seen = /* @__PURE__ */ new Set();
  const re = /<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while (m = re.exec(html2)) {
    let href = m[1];
    if (!/\/(?:berita\/(?:utama|daerah|kegiatan)|siaran-pers)\/[^/?#]+/i.test(href)) continue;
    const inner = m[2];
    const all = decode(inner);
    if (all.length < 15) continue;
    href = new URL(href, WEB).toString();
    if (seen.has(href)) continue;
    seen.add(href);
    const date = decode(inner.match(/<time[^>]*>([\s\S]*?)<\/time>/i)?.[1] || "") || null;
    let title = decode(inner.match(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/i)?.[1] || "");
    const excerpt = decode(inner.match(/<\/h[1-6]>\s*<div[^>]*>([\s\S]*?)<\/div>/i)?.[1] || "") || null;
    if (!title) title = date && all.startsWith(date) ? all.slice(date.length).trim() : all;
    const kategori = /\/berita\/utama\//.test(href) ? "utama" : /\/berita\/daerah\//.test(href) ? "daerah" : /\/berita\/kegiatan\//.test(href) ? "kegiatan" : "siaran-pers";
    items.push({ title, date, excerpt, kategori, url: href });
  }
  if (!items.length) throw err12(404, "Berita BMKG tidak ditemukan");
  return send5(res, { total: items.length, berita: items });
}
function flatten(req, data) {
  const out = [];
  const walk = (arr) => {
    if (!Array.isArray(arr)) return;
    for (const it of arr) {
      if (Array.isArray(it)) {
        walk(it);
        continue;
      }
      if (!it || typeof it !== "object") continue;
      out.push({
        datetime: it.datetime || null,
        local_datetime: it.local_datetime || null,
        cuaca: it.weather_desc || null,
        cuaca_en: it.weather_desc_en || null,
        kode_cuaca: it.weather ?? null,
        suhu_c: it.t ?? null,
        kelembapan_persen: it.hu ?? null,
        tutupan_awan_persen: it.tcc ?? null,
        angin_kmh: it.ws ?? null,
        arah_angin: it.wd || null,
        arah_angin_ke: it.wd_to || null,
        arah_angin_derajat: it.wd_deg ?? null,
        jarak_pandang: it.vs_text || null,
        jarak_pandang_m: it.vs ?? null,
        icon: px2(req, it.image ? String(it.image).replace(/ /g, "%20") : null)
      });
    }
  };
  for (const g of data || []) walk(g?.cuaca);
  out.sort((a, b) => (Date.parse(a.datetime) || Infinity) - (Date.parse(b.datetime) || Infinity));
  return out;
}
async function cuaca2(req, res) {
  const code = q(req, "adm4", "kode", "code") || DEFAULT_ADM4;
  if (!/^\d{2}\.\d{2}\.\d{2}\.\d{4}$/.test(code)) {
    return fail32(res, 400, "Parameter 'adm4' tidak valid. Format kode wilayah kelurahan/desa: 31.71.03.1001 (Kemayoran, Jakarta Pusat).");
  }
  const d = await fetchJson(`${CUACA}?adm4=${encodeURIComponent(code)}`);
  const l = d?.lokasi;
  if (!l) throw err12(404, `Data prakiraan cuaca untuk adm4 ${code} tidak ditemukan`);
  let list4 = flatten(req, d.data);
  const hours = Number(q(req, "hours", "jam"));
  if (Number.isFinite(hours) && hours > 0) {
    const now = Date.now();
    list4 = list4.filter((x) => {
      const t = Date.parse(x.datetime);
      return Number.isFinite(t) && t >= now - 36e5 && t <= now + hours * 36e5;
    });
  }
  return send5(res, {
    lokasi: {
      adm4: l.adm4 || code,
      desa: l.desa || null,
      kecamatan: l.kecamatan || null,
      kotkab: l.kotkab || null,
      provinsi: l.provinsi || null,
      latitude: l.lat ?? null,
      longitude: l.lon ?? null,
      timezone: l.timezone || null
    },
    total: list4.length,
    prakiraan: list4
  });
}
var bmkgRoutes = {
  "bmkg/gempa": wrap14(gempa2),
  "bmkg/gempa-terkini": wrap14(gempaTerkini),
  "bmkg/gempa-dirasakan": wrap14(gempaDirasakan),
  "bmkg/gempa-tsunami": wrap14(gempaTsunami),
  "bmkg/berita": wrap14(berita),
  "bmkg/cuaca": wrap14(cuaca2)
};

// router/download/ucbrowser.ts
var CREATOR14 = "AyakaSync";
var CHANNEL14 = "https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o";
var BASE16 = "https://ayakasync-am.my.id/api/v1";
var SITE4 = "https://www.ucweb.com";
var ANDROID_FALLBACK = "https://pdds.ucweb.com/download/newest?product=UCBrowser&pfid=145&lang=en-us&bid=354&from=preinstall";
var HEADERS4 = {
  "User-Agent": "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
  Accept: "text/html,application/xhtml+xml,*/*;q=0.8",
  "Accept-Language": "id-ID,id;q=0.9,en;q=0.8"
};
var err13 = (status, message) => Object.assign(new Error(message), { status });
var fail33 = (res, code, message) => res.status(code).json({ status: false, creator: CREATOR14, channel: CHANNEL14, message });
var send6 = (res, result) => res.status(200).json({ status: true, creator: CREATOR14, channel: CHANNEL14, message: "Sukses", result });
var wrap15 = (fn) => async (req, res) => {
  try {
    return await fn(req, res);
  } catch (e) {
    return fail33(res, Number(e?.status) || (e?.name === "TimeoutError" ? 504 : 502), e?.message || "Gagal mengambil data UC Browser");
  }
};
async function fetchText2(url) {
  const r = await fetch(url, { headers: HEADERS4, signal: AbortSignal.timeout(2e4) });
  if (!r.ok) throw err13(502, `HTTP ${r.status} dari ucweb.com`);
  return r.text();
}
var parseVersion = (u) => {
  const m = String(u || "").match(/_V([\d.]+)_/i) || String(u || "").match(/version[=/]([\d.]+)/i);
  return m ? m[1] : null;
};
var parseBuild = (u) => String(u || "").match(/Build(\d+)/i)?.[1] || null;
var formatSize = (bytes) => {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return null;
  const units = ["B", "KB", "MB", "GB"];
  let v = n, i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(i === 0 ? 0 : 2)} ${units[i]}`;
};
var cache3 = null;
async function siteLinks() {
  if (cache3 && Date.now() - cache3.t < 30 * 6e4) return cache3.v;
  const html2 = await fetchText2(`${SITE4}/download/android`);
  const boot = html2.match(/src="([^"]*download_bootstrap[^"]*\.js)"/);
  if (!boot) throw err13(502, "Script download_bootstrap tidak ditemukan di ucweb.com");
  const js = await fetchText2(new URL(boot[1], SITE4).toString());
  const pc = js.match(/"(https:\/\/pdds\.ucweb\.com\/pkgdown\/UCWinIntl\/[^"]+\.exe)"/);
  const mac = [...new Set([...js.matchAll(/"(https:\/\/pdds\.ucweb\.com\/pkgdown\/UCMacIntl\/[^"]+\.dmg)"/g)].map((m) => m[1]))];
  const an = js.match(/redirect=(https%3A%2F%2Fpdds\.ucweb\.com%2Fdownload%2Fnewest[^"]*)"/);
  const v = { android: an ? decodeURIComponent(an[1]) : ANDROID_FALLBACK, windows: pc ? pc[1] : null, macos: mac };
  cache3 = { t: Date.now(), v };
  return v;
}
async function resolve2(url) {
  const r = await fetch(url, { method: "HEAD", headers: HEADERS4, redirect: "follow", signal: AbortSignal.timeout(2e4) });
  const size = Number(r.headers.get("content-length")) || null;
  const finalUrl = r.url || url;
  let fileName = null;
  try {
    fileName = decodeURIComponent(new URL(finalUrl).pathname.split("/").pop() || "") || null;
  } catch {
  }
  return { ok: r.ok, status: r.status, finalUrl, fileName, version: parseVersion(finalUrl) || parseVersion(url), build: parseBuild(finalUrl) || parseBuild(url), size, contentType: r.headers.get("content-type") };
}
function pack(req, platform, source, info4, ext) {
  const name = info4.fileName || `UCBrowser_${platform}.${ext}`;
  return {
    platform,
    version: info4.version,
    build: info4.build,
    size: info4.size,
    size_text: formatSize(info4.size),
    file_name: name,
    content_type: info4.contentType,
    download: proxyUrl2({ ...req, baseUrl: req.baseUrl || BASE16 }, source, `${SITE4}/`, name.replace(/[()]/g, "")),
    source_url: source
  };
}
async function android(req) {
  const { android: src } = await siteLinks();
  const info4 = await resolve2(src);
  if (!info4.ok) throw err13(502, `Link Android UC Browser gagal (HTTP ${info4.status})`);
  return { ...pack(req, "android", src, info4, "apk"), package: "com.UCMobile.intl", play_store: "https://play.google.com/store/apps/details?id=com.UCMobile.intl" };
}
async function windows(req) {
  const { windows: src } = await siteLinks();
  if (!src) throw err13(404, "Link UC Browser Windows tidak ditemukan di ucweb.com");
  const info4 = await resolve2(src);
  if (!info4.ok) throw err13(502, `Link Windows UC Browser gagal (HTTP ${info4.status})`);
  return pack(req, "windows", src, info4, "exe");
}
async function macos(req) {
  const { macos: list4 } = await siteLinks();
  if (!list4.length) throw err13(404, "Link UC Browser macOS tidak ditemukan di ucweb.com");
  const out = await Promise.all(list4.map(async (src) => {
    const info4 = await resolve2(src);
    return info4.ok ? pack(req, "macos", src, info4, "dmg") : null;
  }));
  const ok10 = out.filter(Boolean);
  if (!ok10.length) throw err13(502, "Semua link macOS UC Browser gagal di-resolve");
  return ok10;
}
var PLATFORMS = { android, windows, pc: windows, win: windows, macos, mac: macos };
async function handler3(req, res) {
  const p = String(req.query.platform || req.body?.platform || "").trim().toLowerCase();
  if (p) {
    const fn = PLATFORMS[p];
    if (!fn) return fail33(res, 400, "Parameter 'platform' harus android, windows, atau macos (kosongkan untuk semua).");
    return send6(res, { name: "UC Browser", ...p === "macos" || p === "mac" ? { platform: "macos", builds: await fn(req) } : await fn(req) });
  }
  const [a, w3, m] = await Promise.allSettled([android(req), windows(req), macos(req)]);
  if (a.status === "rejected" && w3.status === "rejected" && m.status === "rejected") throw a.reason;
  return send6(res, {
    name: "UC Browser",
    developer: "UCWeb Singapore Pte. Ltd.",
    website: SITE4,
    android: a.status === "fulfilled" ? a.value : null,
    windows: w3.status === "fulfilled" ? w3.value : null,
    macos: m.status === "fulfilled" ? m.value : null
  });
}
var only = (p) => (req, res) => handler3({ ...req, query: { ...req.query || {}, platform: p } }, res);
var ucbrowserRoutes = {
  "ucbrowser": wrap15(handler3),
  "ucbrowser/android": wrap15(only("android")),
  "ucbrowser/windows": wrap15(only("windows")),
  "ucbrowser/macos": wrap15(only("macos"))
};
var ucbrowser_default = wrap15(handler3);

// router/tools/seomator.ts
var CREATOR15 = "AyakaSync";
var CHANNEL15 = "https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o";
var BASE17 = "https://ayakasync-am.my.id/api/v1";
var TOOLS_API = "https://seomator-geo-audit.emreelbeyoglu.workers.dev";
var SCHEMA_PROFILE_VERSION = "2026-07-26.2";
var UA27 = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36";
var TIMEOUT_MS2 = 5e4;
var AUTO_RETRY_MS = 8e3;
var err14 = (status, message, extra = {}) => Object.assign(new Error(message), { status, extra });
var fail34 = (res, code, message, extra = {}) => res.status(code).json({ status: false, creator: CREATOR15, channel: CHANNEL15, message, ...extra });
var ok7 = (res, message, result) => res.json({ status: true, creator: CREATOR15, channel: CHANNEL15, message, result });
var sleep11 = (ms) => new Promise((r) => setTimeout(r, ms));
var pick10 = (req, ...keys) => {
  for (const k of keys) {
    const v = req.body?.[k] ?? req.query?.[k];
    if (v !== void 0 && v !== null && String(v).trim() !== "") return v;
  }
  return void 0;
};
var need9 = (req, label, ...keys) => {
  const v = pick10(req, ...keys.length ? keys : [label]);
  const text2 = String(v ?? "").trim();
  if (!text2) throw err14(400, `Parameter '${label}' diperlukan.`);
  return text2;
};
var num6 = (v, def, min, max) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : def;
};
var locale = (req) => ({
  location_code: num6(pick10(req, "location_code", "location"), 2840, 1, 99999999),
  language_code: String(pick10(req, "language_code", "lang") || "en").trim().toLowerCase().slice(0, 8)
});
var device = (req) => String(pick10(req, "device") || "desktop").toLowerCase() === "mobile" ? "mobile" : "desktop";
async function callTool(name, body, retried = false) {
  let r;
  try {
    r = await fetch(`${TOOLS_API}/api/tools/${name}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Origin: "https://seomator.com",
        Referer: "https://seomator.com/free-tools",
        "User-Agent": UA27
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS2)
    });
  } catch (e) {
    throw err14(e?.name === "TimeoutError" ? 504 : 502, `SEOmator tidak terjangkau: ${e?.message || e}`);
  }
  const payload = await r.json().catch(() => ({}));
  if (r.status === 429 || payload?.code === "daily_limit") {
    const wait = Number(payload?.retryAfterMs) || 0;
    if (!retried && r.status === 429 && wait > 0 && wait <= AUTO_RETRY_MS) {
      await sleep11(wait + 300);
      return callTool(name, body, true);
    }
    const daily = payload?.code === "daily_limit";
    throw err14(
      429,
      daily ? "Batas harian tool SEOmator tercapai. Coba lagi besok." : `Tool SEOmator sedang penuh, coba lagi ${wait ? `dalam \xB1${Math.ceil(wait / 1e3)} detik` : "sebentar lagi"}.`,
      { retry_after_ms: wait || null }
    );
  }
  if (!r.ok) throw err14(r.status >= 500 ? 502 : r.status, payload?.error || `Tool SEOmator ${name} gagal (HTTP ${r.status})`);
  return payload?.data ?? payload;
}
var wrap16 = (fn) => async (req, res) => {
  try {
    return await fn(req, res);
  } catch (e) {
    return fail34(res, Number(e?.status) || 502, e?.message || "Gagal memproses tool SEO", e?.extra || {});
  }
};
var CATALOG = [
  { slug: "free-domain-authority-checker", name: "Domain Authority Checker", route: "domain-authority", live: true, params: "domain" },
  { slug: "page-authority-checker", name: "Page Authority Checker", route: "page-authority", live: true, params: "url" },
  { slug: "free-backlink-checker-tool", name: "Backlink Checker", route: "backlink", live: true, params: "target" },
  { slug: "free-keyword-research-tool", name: "Keyword Research Tool", route: "keyword-suggestions", live: true, params: "keyword, location_code, language_code" },
  { slug: "free-keyword-competition-checker", name: "Keyword Competition Checker", route: "keyword-competition", live: true, params: "keyword, location_code, language_code" },
  { slug: "find-competitor-keywords", name: "Competitor Keywords Finder", route: "ranked-keywords", live: true, params: "target, location_code, language_code" },
  { slug: "organic-traffic-checker-free", name: "Organic Traffic Checker", route: "organic-traffic", live: true, params: "target, location_code, language_code" },
  { slug: "google-serp-rank-checker", name: "Google SERP Rank Checker", route: "google-serp", live: true, params: "keyword, device, depth" },
  { slug: "bing-serp-rank-checker", name: "Bing SERP Rank Checker", route: "bing-serp", live: true, params: "keyword, device, depth" },
  { slug: "youtube-rank-checker", name: "YouTube Rank Checker", route: "youtube-serp", live: true, params: "keyword" },
  { slug: "google-ai-overview-keywords-checker", name: "Google AI Overview Checker", route: "ai-overview", live: true, params: "keyword" },
  { slug: "google-ai-mode-checker", name: "Google AI Mode Checker", route: "ai-mode", live: true, params: "keyword" },
  { slug: "ai-brand-visibility-checker", name: "AI Brand Visibility Checker", route: "ai-brand-visibility", live: true, params: "brand, limit" },
  { slug: "meta-tags-checker", name: "Meta Tags Checker", route: "meta-tags", live: true, params: "url" },
  { slug: "url-redirect-checker", name: "URL Redirect Checker", route: "redirect-chain", live: true, params: "url" },
  { slug: "http-header-checker", name: "HTTP Header Checker", route: "http-header", live: true, params: "url (boleh beberapa, pisah koma), user_agent" },
  { slug: "internal-link-checker", name: "Internal Link Checker", route: "internal-links", live: true, params: "url" },
  { slug: "keyword-density-checker", name: "Keyword Density Checker", route: "keyword-density", live: true, params: "url" },
  { slug: "mobile-friendly-test", name: "Mobile Friendly Test", route: "mobile-friendly", live: true, params: "url" },
  { slug: "robots-txt-tester", name: "Robots.txt Tester", route: "robots-txt", live: true, params: "url" },
  { slug: "sitemap-finder", name: "Sitemap Finder", route: "sitemap-finder", live: true, params: "url" },
  { slug: "website-crawl-test", name: "Website Crawl Test", route: "crawlability", live: true, params: "url" },
  { slug: "website-crawl-test", name: "Fetch as Google", route: "fetch-as-google", live: true, params: "url" },
  { slug: "schema-markup-generator", name: "Schema Markup Generator", route: "schema-generate", live: true, params: "input, mode (url|text), locale, canonical_url" },
  { slug: "url-seo-slug-generator-tool", name: "URL SEO Slug Generator", route: "slug", live: true, params: "text" },
  { slug: "free-seo-audit-tool", name: "SEO Audit Tool", route: null, live: false, reason: "Memakai embed dengan Turnstile; tidak ada endpoint guest di API tools publik" },
  { slug: "geo-audit-tool", name: "GEO Audit Tool", route: null, live: false, reason: "Memakai embed dengan Turnstile; tidak ada endpoint guest di API tools publik" },
  { slug: "free-website-speed-test", name: "Website Speed Test", route: null, live: false, reason: "Memakai embed dengan Turnstile; tidak ada endpoint guest di API tools publik" },
  { slug: "google-business-profile-audit", name: "Google Business Profile Audit", route: null, live: false, reason: "Butuh link Google Maps berisi business ID; belum terbukti jalan sebagai guest" }
];
var run2 = (label, tool2, build3, check2) => wrap16(async (req, res) => {
  const data = await callTool(tool2, build3(req));
  if (check2) check2(data);
  return ok7(res, `Berhasil (${label})`, data);
});
var urlTool = (label, tool2) => run2(label, tool2, (req) => ({ url: need9(req, "url") }));
var kwTool = (label, tool2) => run2(label, tool2, (req) => ({ keyword: need9(req, "keyword", "keyword", "q", "query"), ...locale(req) }));
var targetTool = (label, tool2, withLocale = true) => run2(label, tool2, (req) => ({ target: need9(req, "target", "target", "domain", "url"), ...withLocale ? locale(req) : {} }));
var serpTool = (label, tool2) => run2(label, tool2, (req) => ({
  keyword: need9(req, "keyword", "keyword", "q", "query"),
  ...locale(req),
  device: device(req),
  depth: num6(pick10(req, "depth"), 10, 1, 100)
}));
function slugify(text2) {
  return text2.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
async function seoTools(req, res) {
  const base = req.baseUrl || BASE17;
  return ok7(res, "Daftar tool SEO (SEOmator) di server Ayaka", {
    total: CATALOG.length,
    live: CATALOG.filter((t) => t.live).length,
    tools: CATALOG.map((t) => ({
      name: t.name,
      live: t.live,
      endpoint: t.route ? `${base}/tools/seo/${t.route}` : null,
      params: t.params || null,
      reason: t.reason,
      source: `https://seomator.com/${t.slug}`
    }))
  });
}
var seomatorRoutes = {
  seo: wrap16(seoTools),
  "seo/domain-authority": run2("Domain Authority", "domain-authority", (req) => ({ domain: need9(req, "domain", "domain", "url") }), (d) => {
    if (!d?.found) throw err14(404, `Domain tidak ditemukan di data Moz: ${d?.domain || ""}`);
  }),
  "seo/page-authority": urlTool("Page Authority", "page-authority"),
  "seo/backlink": targetTool("Backlink Summary", "backlink-summary", false),
  "seo/keyword-suggestions": kwTool("Keyword Research", "keyword-suggestions"),
  "seo/keyword-competition": kwTool("Keyword Competition", "keyword-competition"),
  "seo/ranked-keywords": targetTool("Competitor Keywords", "ranked-keywords"),
  "seo/organic-traffic": targetTool("Organic Traffic", "organic-traffic"),
  "seo/google-serp": serpTool("Google SERP", "google-serp"),
  "seo/bing-serp": serpTool("Bing SERP", "bing-serp"),
  "seo/youtube-serp": kwTool("YouTube SERP", "youtube-serp"),
  "seo/ai-overview": kwTool("Google AI Overview", "google-ai-overview"),
  "seo/ai-mode": run2("Google AI Mode", "google-ai-mode", (req) => ({
    keyword: need9(req, "keyword", "keyword", "q", "query"),
    location_code: locale(req).location_code,
    language_code: "en"
  })),
  "seo/ai-brand-visibility": run2("AI Brand Visibility", "ai-brand-visibility", (req) => ({
    brand: need9(req, "brand"),
    limit: num6(pick10(req, "limit"), 10, 1, 50)
  })),
  "seo/meta-tags": urlTool("Meta Tags", "meta-tags"),
  "seo/redirect-chain": urlTool("Redirect Chain", "redirect-chain"),
  "seo/http-header": run2("HTTP Header", "bulk-status", (req) => {
    const raw = pick10(req, "urls", "url");
    const list4 = (Array.isArray(raw) ? raw : String(raw ?? "").split(/[\s,]+/)).map((u) => String(u).trim()).filter(Boolean);
    if (!list4.length) throw err14(400, "Parameter 'url' diperlukan (boleh beberapa, pisah koma).");
    if (list4.length > 20) throw err14(400, "Maksimal 20 URL sekali cek.");
    const ua = pick10(req, "user_agent", "userAgent");
    return { urls: list4, ...ua ? { userAgent: String(ua) } : {} };
  }),
  "seo/internal-links": urlTool("Internal Links", "link-analysis"),
  "seo/keyword-density": urlTool("Keyword Density", "keyword-density"),
  "seo/mobile-friendly": urlTool("Mobile Friendly", "mobile-support"),
  "seo/robots-txt": urlTool("Robots.txt", "robots"),
  "seo/sitemap-finder": urlTool("Sitemap Finder", "sitemap-finder"),
  "seo/crawlability": urlTool("Crawlability", "crawlability"),
  "seo/fetch-as-google": urlTool("Fetch as Google", "fetch-as-google"),
  "seo/schema-generate": run2("Schema Markup", "schema-generate", (req) => {
    const mode = String(pick10(req, "mode") || "url").toLowerCase() === "text" ? "text" : "url";
    const canonical = pick10(req, "canonical_url", "canonicalUrl");
    return {
      mode,
      input: need9(req, "input", "input", "url", "text"),
      locale: String(pick10(req, "locale", "lang") || "en"),
      ...canonical ? { canonicalUrl: String(canonical) } : {},
      profileVersion: SCHEMA_PROFILE_VERSION
    };
  }),
  "seo/slug": wrap16(async (req, res) => {
    const text2 = need9(req, "text", "text", "q");
    return ok7(res, "Berhasil (URL SEO Slug)", { text: text2, slug: slugify(text2) });
  })
};

// router/tools/web2apk.ts
var CREATOR16 = "AyakaSync";
var CHANNEL16 = "https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o";
var ORIGIN2 = "https://rfweb2apk.rfdevv.com";
var DEFAULT_ICON = "https://ayakasync-am.my.id/images/favicon-192x192.png";
var UA28 = "Mozilla/5.0 (Linux; Android 14; Pixel 8 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Mobile Safari/537.36";
var BUILD_TIMEOUT_MS = 57e3;
var MAX_ICON_BYTES = 2 * 1024 * 1024;
var FALLBACK_ICON = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
var err15 = (status, message, extra = {}) => Object.assign(new Error(message), { status, extra });
var fail35 = (res, code, message, extra = {}) => res.status(code).json({ status: false, creator: CREATOR16, channel: CHANNEL16, message, ...extra });
var ok8 = (res, message, result) => res.json({ status: true, creator: CREATOR16, channel: CHANNEL16, message, result });
var pick11 = (req, ...keys) => {
  for (const k of keys) {
    const v = req.body?.[k] ?? req.query?.[k];
    if (v !== void 0 && v !== null && String(v).trim() !== "") return String(v).trim();
  }
  return void 0;
};
function publicHttpUrl(raw, label) {
  let u;
  try {
    u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    throw err15(400, `Parameter '${label}' bukan URL yang valid.`);
  }
  if (!/^https?:$/.test(u.protocol)) throw err15(400, `Parameter '${label}' harus http/https.`);
  const h = u.hostname.toLowerCase();
  if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal") || /^(127\.|10\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h) || h === "[::1]" || !h.includes(".")) {
    throw err15(400, `Parameter '${label}' harus URL publik.`);
  }
  return u.toString();
}
var slugPart = (s) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "").replace(/^[0-9]+/, "").slice(0, 24);
function makePackage(appName, url) {
  let host = "";
  try {
    host = new URL(url).hostname.replace(/^www\./, "");
  } catch {
  }
  const labels = host.split(".");
  const main = slugPart(labels[0] === "m" && labels.length > 2 ? labels[1] : labels[0]) || "ayakasync";
  const name = slugPart(appName) || "app";
  return main === name ? `com.${main}.app` : `com.${main}.${name}`;
}
async function getIcon(iconUrl) {
  const tryFetch = async (u) => {
    const r = await fetch(u, { headers: { "User-Agent": UA28 }, redirect: "follow", signal: AbortSignal.timeout(15e3) });
    if (!r.ok) throw err15(400, `Gagal mengambil ikon (HTTP ${r.status}).`);
    const type = (r.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    if (!/^image\/(png|jpe?g|webp)$/.test(type)) throw err15(400, "Ikon harus gambar PNG / JPG / WEBP.");
    const buffer = Buffer.from(await r.arrayBuffer());
    if (!buffer.length) throw err15(400, "File ikon kosong.");
    if (buffer.length > MAX_ICON_BYTES) throw err15(413, "Ukuran ikon maksimal 2 MB.");
    const ext = type.includes("jpeg") || type.includes("jpg") ? "jpg" : type.includes("webp") ? "webp" : "png";
    return { buffer, filename: `icon.${ext}`, type };
  };
  if (iconUrl) return { ...await tryFetch(publicHttpUrl(iconUrl, "icon")), source: "user" };
  try {
    return { ...await tryFetch(DEFAULT_ICON), source: "default" };
  } catch {
    return { buffer: FALLBACK_ICON, filename: "icon.png", type: "image/png", source: "fallback" };
  }
}
var build2 = async (req, res) => {
  const rawUrl = pick11(req, "url", "link", "web");
  if (!rawUrl) return fail35(res, 400, "Parameter 'url' (website yang dijadikan APK) diperlukan.");
  const url = publicHttpUrl(rawUrl, "url");
  const appName = (pick11(req, "name", "appName", "app_name") || "").slice(0, 50);
  if (!appName) return fail35(res, 400, "Parameter 'name' (nama aplikasi) diperlukan.");
  const packageName = (pick11(req, "package", "packageName", "package_name") || makePackage(appName, url)).toLowerCase();
  if (!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*){1,}$/.test(packageName) || packageName.length > 100) {
    return fail35(res, 400, "Parameter 'package' tidak valid. Contoh: com.ayakasync.app (huruf kecil, minimal 2 bagian, diawali huruf).");
  }
  const versionName = (pick11(req, "version", "versionName", "version_name") || "1.0").slice(0, 20);
  if (!/^[0-9A-Za-z._-]+$/.test(versionName)) return fail35(res, 400, "Parameter 'version' tidak valid. Contoh: 1.0.0");
  const versionCode = Number(pick11(req, "version_code", "versionCode") || 1);
  if (!Number.isSafeInteger(versionCode) || versionCode < 1 || versionCode > 21e8) return fail35(res, 400, "Parameter 'version_code' harus angka >= 1.");
  const orientation = (pick11(req, "orientation") || "auto").toLowerCase();
  if (!["auto", "portrait", "landscape"].includes(orientation)) return fail35(res, 400, "Parameter 'orientation' harus auto, portrait, atau landscape.");
  const icon = await getIcon(pick11(req, "icon", "icon_url", "iconUrl"));
  const fd = new FormData();
  fd.append("appName", appName);
  fd.append("packageName", packageName);
  fd.append("versionName", versionName);
  fd.append("versionCode", String(versionCode));
  fd.append("url", url);
  fd.append("splashType", "image");
  fd.append("orientation", orientation);
  fd.append("icon", new Blob([icon.buffer], { type: icon.type }), icon.filename);
  const ownerKey = process.env.RFWEB2APK_API_KEY;
  const endpoint = ownerKey ? "/api/apk/build-api" : "/api/apk/build";
  const headers3 = { "User-Agent": UA28, Accept: "application/json", Origin: ORIGIN2, Referer: ORIGIN2 + "/" };
  if (ownerKey) headers3["X-API-Key"] = ownerKey;
  const started = Date.now();
  let r;
  try {
    r = await fetch(ORIGIN2 + endpoint, { method: "POST", headers: headers3, body: fd, signal: AbortSignal.timeout(BUILD_TIMEOUT_MS) });
  } catch (e) {
    if (e?.name === "TimeoutError" || e?.name === "AbortError") {
      throw err15(504, "Build APK di RFWeb2APK lebih lama dari batas waktu server (~57 detik). Coba lagi nanti.");
    }
    throw err15(502, `Gagal menghubungi RFWeb2APK: ${e?.message || e}`);
  }
  const text2 = await r.text();
  let j;
  try {
    j = JSON.parse(text2);
  } catch {
    throw err15(502, `Respon RFWeb2APK tidak valid (HTTP ${r.status}).`);
  }
  if (r.status === 429 || j?.code === "LIMIT_REACHED" || j?.limitReached) {
    return fail35(
      res,
      429,
      ownerKey ? `Limit harian akun RFWeb2APK sudah habis: ${j?.error || j?.message || "LIMIT_REACHED"}` : "Limit build tamu RFWeb2APK (1x per hari per IP server) sudah habis. Coba lagi besok, atau isi env RFWEB2APK_API_KEY dengan API key akun RFWeb2APK untuk limit lebih banyak.",
      { upstream_message: j?.error || j?.message || null }
    );
  }
  if (r.status === 401 || r.status === 403) {
    throw err15(502, ownerKey ? "RFWEB2APK_API_KEY ditolak RFWeb2APK, cek kembali API key akunnya." : j?.error || `RFWeb2APK menolak request (HTTP ${r.status}).`);
  }
  if (!r.ok || !j?.success || !j?.downloadUrl) {
    const msg = j?.error || j?.message || `Build gagal (HTTP ${r.status}).`;
    throw err15(r.status >= 400 && r.status < 500 ? 400 : 502, `RFWeb2APK: ${msg}`);
  }
  const original = /^https?:/i.test(j.downloadUrl) ? j.downloadUrl : ORIGIN2 + j.downloadUrl;
  const fileName = j.fileName || `${appName.replace(/[^\w.-]+/g, "_")}.apk`;
  return ok8(res, j.message || "APK berhasil dibuild.", {
    build_id: j.buildId || null,
    app_name: appName,
    package_name: packageName,
    version_name: versionName,
    version_code: versionCode,
    url,
    orientation,
    icon: icon.source,
    file_name: fileName,
    size: j.size ?? null,
    size_kb: typeof j.size === "number" ? Math.round(j.size / 102.4) / 10 : null,
    download: proxyUrl2(req, original, ORIGIN2 + "/", fileName),
    original_url: original,
    mode: ownerKey ? "api-key" : "guest",
    build_time_ms: Date.now() - started
  });
};
var wrap17 = (fn) => async (req, res) => {
  try {
    return await fn(req, res);
  } catch (e) {
    return fail35(res, e?.status || 500, e?.message || "Terjadi kesalahan.", e?.extra || {});
  }
};
var web2apkRoutes = {
  "web2apk": wrap17(build2)
};

// router/tools/imagetools.ts
import sharp3 from "sharp";

// router/tools/_imagetools.ts
import { deflateSync, inflateSync } from "node:zlib";
var BASE18 = "https://www.imagetools.to";
var UA29 = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36";
var HEADERS5 = { "user-agent": UA29, accept: "text/html,application/xhtml+xml" };
var CATEGORIES2 = { popular: "Most popular", convert: "Format converters", edit: "Editing", layout: "Transform & layout", effects: "Effects", pdf: "PDF & documents", social: "Social media", bulk: "Bulk processing", color: "Colour", dev: "Metadata & developer", generators: "Generators" };
var fail36 = (code, message) => {
  throw Object.assign(new Error(message), { code });
};
var clean3 = (text2) => String(text2 || "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
var getText = async (path5) => {
  const res = await fetch(`${BASE18}${path5}`, { headers: HEADERS5, signal: AbortSignal.timeout(2e4) });
  if (res.status === 404) fail36(404, `Tool '${path5.replace(/\//g, "")}' tidak ditemukan`);
  if (!res.ok) fail36("IMAGETOOLS_HTTP", `GET ${path5} gagal (HTTP ${res.status})`);
  return res.text();
};
var catalogCache = null;
var catalogAt = 0;
var catalog2 = async () => {
  if (catalogCache && Date.now() - catalogAt < 6 * 36e5) return catalogCache;
  const html2 = await getText("/");
  const tools2 = [];
  for (const section of html2.matchAll(/<section[^>]*id="([a-z]+)"[^>]*>([\s\S]*?)(?=<section[^>]*id=|<\/main>)/g)) {
    const category2 = CATEGORIES2[section[1]];
    if (!category2) continue;
    for (const card2 of section[2].matchAll(/<a class="tc" href="\/([^"/]+)\/">([\s\S]*?)<\/a>/g)) {
      const name = clean3(card2[2].match(/class="tc-n">([\s\S]*?)<\/span>/)?.[1]).replace(/ New$/, "");
      const description = clean3(card2[2].match(/class="tc-d">([\s\S]*?)<\/span>/)?.[1]);
      tools2.push({ slug: card2[1], name, description, category: category2, categoryId: section[1], url: `${BASE18}/${card2[1]}/`, isNew: /class="[^"]*new/i.test(card2[2]) || />New</.test(card2[2]) });
    }
  }
  const categories2 = Object.entries(CATEGORIES2).map(([id, name]) => ({ id, name, count: tools2.filter((tool2) => tool2.categoryId === id).length }));
  catalogCache = { total: tools2.length, categories: categories2, tools: tools2 };
  catalogAt = Date.now();
  return catalogCache;
};
var tools = async (category2) => {
  const data = await catalog2();
  return category2 ? data.tools.filter((tool2) => tool2.categoryId === category2 || tool2.category.toLowerCase() === String(category2).toLowerCase()) : data.tools;
};
var searchTools = async (query2) => {
  const needle = String(query2 || "").toLowerCase();
  return (await tools()).filter((tool2) => `${tool2.name} ${tool2.slug} ${tool2.description} ${tool2.category}`.toLowerCase().includes(needle));
};
var toolInfo = async (slug) => {
  const cleanSlug = String(slug).replace(/^\/|\/$/g, "").replace(/[^a-z0-9-]/gi, "");
  const html2 = await getText(`/${cleanSlug}/`);
  const title = clean3(html2.match(/<title>([\s\S]*?)<\/title>/i)?.[1]);
  const description = clean3(html2.match(/<meta name="description" content="([^"]*)"/i)?.[1]);
  const known = (await tools()).find((tool2) => tool2.slug === cleanSlug) || null;
  return { slug: cleanSlug, url: `${BASE18}/${cleanSlug}/`, title, description, catalog: known, clientSide: !/FormData|WebSocket|\/api\//.test(html2) };
};
var CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
  return c >>> 0;
});
var crc32 = (buffer) => {
  let crc = 4294967295;
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 255] ^ crc >>> 8;
  return (crc ^ 4294967295) >>> 0;
};
var chunk = (type, data) => {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
};
var decodePng = (input) => {
  const buffer = Buffer.from(input);
  if (buffer.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") fail36("IMAGETOOLS_FORMAT", "Input must be a PNG buffer");
  let offset = 8, width = 0, height = 0, bitDepth = 8, colorType = 6, palette3 = null, transparency = null;
  const idat = [];
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset), type = buffer.toString("ascii", offset + 4, offset + 8), data = buffer.subarray(offset + 8, offset + 8 + length);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      if (data[12]) fail36("IMAGETOOLS_FORMAT", "Interlaced PNG is not supported");
    }
    if (type === "PLTE") palette3 = data;
    if (type === "tRNS") transparency = data;
    if (type === "IDAT") idat.push(data);
    offset += 12 + length;
  }
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[colorType];
  if (!channels || ![8, 16].includes(bitDepth)) fail36("IMAGETOOLS_FORMAT", `Unsupported PNG colorType ${colorType} bitDepth ${bitDepth}`);
  const bytesPerPixel = channels * (bitDepth / 8), stride = width * bytesPerPixel;
  const raw = inflateSync(Buffer.concat(idat)), rows = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)], row2 = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)), out = rows.subarray(y * stride, (y + 1) * stride), prev = y ? rows.subarray((y - 1) * stride, y * stride) : null;
    for (let x = 0; x < stride; x++) {
      const left = x >= bytesPerPixel ? out[x - bytesPerPixel] : 0, up = prev ? prev[x] : 0, upLeft = prev && x >= bytesPerPixel ? prev[x - bytesPerPixel] : 0;
      let predictor = 0;
      if (filter === 1) predictor = left;
      if (filter === 2) predictor = up;
      if (filter === 3) predictor = Math.floor((left + up) / 2);
      if (filter === 4) {
        const p = left + up - upLeft, pa = Math.abs(p - left), pb = Math.abs(p - up), pc = Math.abs(p - upLeft);
        predictor = pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft;
      }
      out[x] = row2[x] + predictor & 255;
    }
  }
  const pixels = new Uint8ClampedArray(width * height * 4), step = bitDepth / 8;
  for (let i = 0; i < width * height; i++) {
    const src = i * bytesPerPixel, dst = i * 4;
    if (colorType === 0) {
      pixels[dst] = pixels[dst + 1] = pixels[dst + 2] = rows[src];
      pixels[dst + 3] = 255;
    }
    if (colorType === 2) {
      pixels[dst] = rows[src];
      pixels[dst + 1] = rows[src + step];
      pixels[dst + 2] = rows[src + step * 2];
      pixels[dst + 3] = 255;
    }
    if (colorType === 3) {
      const index = rows[src];
      pixels[dst] = palette3[index * 3];
      pixels[dst + 1] = palette3[index * 3 + 1];
      pixels[dst + 2] = palette3[index * 3 + 2];
      pixels[dst + 3] = transparency?.[index] ?? 255;
    }
    if (colorType === 4) {
      pixels[dst] = pixels[dst + 1] = pixels[dst + 2] = rows[src];
      pixels[dst + 3] = rows[src + step];
    }
    if (colorType === 6) {
      pixels[dst] = rows[src];
      pixels[dst + 1] = rows[src + step];
      pixels[dst + 2] = rows[src + step * 2];
      pixels[dst + 3] = rows[src + step * 3];
    }
  }
  return { width, height, pixels };
};
var encodePng = ({ width, height, pixels }) => {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc(height * (width * 4 + 1));
  for (let y = 0; y < height; y++) Buffer.from(pixels.buffer, pixels.byteOffset + y * width * 4, width * 4).copy(raw, y * (width * 4 + 1) + 1);
  return Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
};
var transform = (input, fn) => {
  const image3 = decodePng(input);
  fn(image3.pixels, image3.width, image3.height);
  return encodePng(image3);
};
var grayscale = (input) => transform(input, (pixels) => {
  for (let i = 0; i < pixels.length; i += 4) {
    const value = Math.round(0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2]);
    pixels[i] = pixels[i + 1] = pixels[i + 2] = value;
  }
});
var invert = (input) => transform(input, (pixels) => {
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = 255 - pixels[i];
    pixels[i + 1] = 255 - pixels[i + 1];
    pixels[i + 2] = 255 - pixels[i + 2];
  }
});
var sepia = (input) => transform(input, (pixels) => {
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
    pixels[i] = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189);
    pixels[i + 1] = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168);
    pixels[i + 2] = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131);
  }
});
var adjust = (input, { brightness = 0, contrast: contrast2 = 0, saturation = 0 } = {}) => transform(input, (pixels) => {
  const factor = 259 * (contrast2 + 255) / (255 * (259 - contrast2));
  for (let i = 0; i < pixels.length; i += 4) {
    let r = factor * (pixels[i] + brightness - 128) + 128, g = factor * (pixels[i + 1] + brightness - 128) + 128, b = factor * (pixels[i + 2] + brightness - 128) + 128;
    const gray = 0.299 * r + 0.587 * g + 0.114 * b, amount = 1 + saturation / 100;
    pixels[i] = gray + (r - gray) * amount;
    pixels[i + 1] = gray + (g - gray) * amount;
    pixels[i + 2] = gray + (b - gray) * amount;
  }
});
var threshold = (input, level = 128) => transform(input, (pixels) => {
  for (let i = 0; i < pixels.length; i += 4) {
    const value = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2] >= level ? 255 : 0;
    pixels[i] = pixels[i + 1] = pixels[i + 2] = value;
  }
});
var resize = (input, width, height) => {
  const source = decodePng(input), targetHeight = height || Math.round(source.height * width / source.width), pixels = new Uint8ClampedArray(width * targetHeight * 4);
  for (let y = 0; y < targetHeight; y++) for (let x = 0; x < width; x++) {
    const src = (Math.floor(y * source.height / targetHeight) * source.width + Math.floor(x * source.width / width)) * 4, dst = (y * width + x) * 4;
    pixels.set(source.pixels.subarray(src, src + 4), dst);
  }
  return encodePng({ width, height: targetHeight, pixels });
};
var crop = (input, { x = 0, y = 0, width, height } = {}) => {
  const source = decodePng(input), cropWidth = width || source.width - x, cropHeight = height || source.height - y, pixels = new Uint8ClampedArray(cropWidth * cropHeight * 4);
  for (let row2 = 0; row2 < cropHeight; row2++) pixels.set(source.pixels.subarray(((y + row2) * source.width + x) * 4, ((y + row2) * source.width + x + cropWidth) * 4), row2 * cropWidth * 4);
  return encodePng({ width: cropWidth, height: cropHeight, pixels });
};
var flip = (input, horizontal = true) => {
  const source = decodePng(input), pixels = new Uint8ClampedArray(source.pixels.length);
  for (let y = 0; y < source.height; y++) for (let x = 0; x < source.width; x++) {
    const src = (y * source.width + x) * 4, dst = ((horizontal ? y : source.height - 1 - y) * source.width + (horizontal ? source.width - 1 - x : x)) * 4;
    pixels.set(source.pixels.subarray(src, src + 4), dst);
  }
  return encodePng({ ...source, pixels });
};
var rotate90 = (input, clockwise = true) => {
  const source = decodePng(input), width = source.height, height = source.width, pixels = new Uint8ClampedArray(source.pixels.length);
  for (let y = 0; y < source.height; y++) for (let x = 0; x < source.width; x++) {
    const src = (y * source.width + x) * 4, dst = (clockwise ? x * width + (width - 1 - y) : (height - 1 - x) * width + y) * 4;
    pixels.set(source.pixels.subarray(src, src + 4), dst);
  }
  return encodePng({ width, height, pixels });
};
var blur = (input, radius = 2) => {
  const source = decodePng(input), pixels = new Uint8ClampedArray(source.pixels.length);
  for (let y = 0; y < source.height; y++) for (let x = 0; x < source.width; x++) {
    let r = 0, g = 0, b = 0, a = 0, count = 0;
    for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
      const sx = x + dx, sy = y + dy;
      if (sx < 0 || sy < 0 || sx >= source.width || sy >= source.height) continue;
      const src = (sy * source.width + sx) * 4;
      r += source.pixels[src];
      g += source.pixels[src + 1];
      b += source.pixels[src + 2];
      a += source.pixels[src + 3];
      count++;
    }
    const dst = (y * source.width + x) * 4;
    pixels[dst] = r / count;
    pixels[dst + 1] = g / count;
    pixels[dst + 2] = b / count;
    pixels[dst + 3] = a / count;
  }
  return encodePng({ ...source, pixels });
};
var addBorder = (input, size = 10, color = [0, 0, 0, 255]) => {
  const source = decodePng(input), width = source.width + size * 2, height = source.height + size * 2, pixels = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) pixels.set(color, i * 4);
  for (let y = 0; y < source.height; y++) pixels.set(source.pixels.subarray(y * source.width * 4, (y + 1) * source.width * 4), ((y + size) * width + size) * 4);
  return encodePng({ width, height, pixels });
};
var circleCrop = (input) => transform(input, (pixels, width, height) => {
  const cx = width / 2, cy = height / 2, radius = Math.min(width, height) / 2;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if ((x - cx) ** 2 + (y - cy) ** 2 > radius ** 2) pixels[(y * width + x) * 4 + 3] = 0;
});
var pixelate = (input, size = 8) => {
  const source = decodePng(input), small = decodePng(resize(input, Math.max(1, Math.round(source.width / size)), Math.max(1, Math.round(source.height / size))));
  return resize(encodePng(small), source.width, source.height);
};
var compressPng = (input) => encodePng(decodePng(input));
var pngToBmp = (input) => {
  const { width, height, pixels } = decodePng(input), rowSize = Math.ceil(width * 3 / 4) * 4, dataSize = rowSize * height, buffer = Buffer.alloc(54 + dataSize);
  buffer.write("BM");
  buffer.writeUInt32LE(buffer.length, 2);
  buffer.writeUInt32LE(54, 10);
  buffer.writeUInt32LE(40, 14);
  buffer.writeInt32LE(width, 18);
  buffer.writeInt32LE(-height, 22);
  buffer.writeUInt16LE(1, 26);
  buffer.writeUInt16LE(24, 28);
  buffer.writeUInt32LE(dataSize, 34);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const src = (y * width + x) * 4, dst = 54 + y * rowSize + x * 3;
    buffer[dst] = pixels[src + 2];
    buffer[dst + 1] = pixels[src + 1];
    buffer[dst + 2] = pixels[src];
  }
  return buffer;
};
var pngToPpm = (input) => {
  const { width, height, pixels } = decodePng(input), body = Buffer.alloc(width * height * 3);
  for (let i = 0; i < width * height; i++) {
    body[i * 3] = pixels[i * 4];
    body[i * 3 + 1] = pixels[i * 4 + 1];
    body[i * 3 + 2] = pixels[i * 4 + 2];
  }
  return Buffer.concat([Buffer.from(`P6
${width} ${height}
255
`), body]);
};
var averageColor = (input) => {
  const { pixels } = decodePng(input);
  let r = 0, g = 0, b = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    r += pixels[i];
    g += pixels[i + 1];
    b += pixels[i + 2];
  }
  const count = pixels.length / 4;
  return rgbToHex(Math.round(r / count), Math.round(g / count), Math.round(b / count));
};
var palette = (input, limit = 8) => {
  const { pixels } = decodePng(input), counts = /* @__PURE__ */ new Map();
  for (let i = 0; i < pixels.length; i += 4) {
    const key = rgbToHex(pixels[i] & 248, pixels[i + 1] & 248, pixels[i + 2] & 248);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([hex3, count]) => ({ hex: hex3, count, percent: Number((count / (pixels.length / 4) * 100).toFixed(2)) }));
};
var histogram = (input) => {
  const { pixels } = decodePng(input), bins = Array(256).fill(0);
  for (let i = 0; i < pixels.length; i += 4) bins[Math.round(0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2])]++;
  return bins;
};
var asciiArt = (input, width = 40) => {
  const source = decodePng(input), height = Math.max(1, Math.round(width * source.height / source.width / 2)), small = decodePng(resize(input, width, height)), chars = " .:-=+*#%@", lines = [];
  for (let y = 0; y < height; y++) {
    let line = "";
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4, value = 0.299 * small.pixels[i] + 0.587 * small.pixels[i + 1] + 0.114 * small.pixels[i + 2];
      line += chars[Math.min(9, Math.floor(value / 25.6))];
    }
    lines.push(line);
  }
  return lines.join("\n");
};
var imageToBase64 = (input, mime = "image/png") => `data:${mime};base64,${Buffer.from(input).toString("base64")}`;
var hexToRgb = (hex3) => {
  const value = String(hex3).replace("#", "");
  return { r: parseInt(value.slice(0, 2), 16), g: parseInt(value.slice(2, 4), 16), b: parseInt(value.slice(4, 6), 16) };
};
var rgbToHex = (r, g, b) => `#${[r, g, b].map((value) => Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, "0")).join("")}`;
var contrastRatio = (first, second) => {
  const luminance = (hex3) => {
    const { r, g, b } = hexToRgb(hex3);
    return [r, g, b].map((value) => {
      const channel = value / 255;
      return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    }).reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
  };
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return Number(((light + 0.05) / (dark + 0.05)).toFixed(2));
};
var gradientSvg = ({ width = 800, height = 600, from = "#6366f1", to = "#ec4899" } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${clean3(from)}"/><stop offset="1" stop-color="${clean3(to)}"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`;
var placeholderSvg = ({ width = 600, height = 400, text: text2 = `${width}\xD7${height}` } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#e5e7eb"/><text x="50%" y="50%" font-family="sans-serif" font-size="32" fill="#6b7280" text-anchor="middle" dominant-baseline="middle">${clean3(text2)}</text></svg>`;

// router/tools/imagetools.ts
var MAX_SIDE = 3e3;
var MAX_B64 = 4 * 1024 * 1024;
var wrap18 = (fn) => async (req, res) => {
  try {
    return await fn(req, res);
  } catch (e) {
    const up = e?.response?.status;
    const code = up && up < 500 ? 400 : e?.code === 400 || e?.code === "IMAGETOOLS_FORMAT" ? 400 : e?.code === 404 ? 404 : up ? 502 : 500;
    const notImage = /unsupported image format|Input buffer contains unsupported|corrupt header|bad seek|Input file is missing/i.test(e?.message || "");
    if (notImage) return fail17(res, 400, "File bukan gambar yang didukung (JPG, PNG, WEBP, GIF, AVIF, TIFF)");
    const msg = e?.message;
    return fail17(res, code, up ? `Gagal mengambil gambar dari URL (HTTP ${up})` : msg || "Gagal memproses gambar");
  }
};
var num7 = (req, name, def, min, max) => {
  const v = q(req, name);
  if (v === "") return def;
  const n = Number(v);
  if (!Number.isFinite(n)) throw bad(`Parameter '${name}' harus angka`);
  if (n < min || n > max) throw bad(`Parameter '${name}' harus antara ${min} sampai ${max}`);
  return Math.round(n);
};
var HEX_RE = /^#?([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
function hex2(v, name) {
  if (!HEX_RE.test(v)) throw bad(`Parameter '${name}' harus kode warna hex, contoh: #ff0000`);
  let h = v.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  return "#" + h.toLowerCase();
}
var rgba = (h) => {
  const s = h.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16)).concat(s.length === 8 ? parseInt(s.slice(6, 8), 16) : 255);
};
async function inputPng(req, opts2 = {}) {
  let buf;
  const url = q(req, "url", "image_url");
  if (url) {
    if (!/^https?:\/\//i.test(url)) throw bad("Parameter 'url' harus diawali http:// atau https://");
    buf = await getBuffer(url);
  } else {
    const raw = q(req, "image", "file", "base64");
    if (!raw) throw bad("Parameter 'url' (link gambar) atau 'image' (base64 via POST) wajib diisi");
    const m = raw.match(/^data:[^;]+;base64,(.*)$/s);
    buf = Buffer.from(m ? m[1] : raw, "base64");
    if (buf.length < 50) throw bad("Parameter 'image' bukan base64 gambar yang valid");
    if (buf.length > MAX_B64) throw bad("Gambar base64 maksimal 4 MB, untuk gambar besar gunakan parameter url");
  }
  let img2 = sharp3(buf, { animated: false, limitInputPixels: 1e8 }).rotate();
  const meta3 = await sharp3(buf, { animated: false }).metadata();
  let w3 = meta3.width || 0, h = meta3.height || 0;
  if (meta3.orientation && meta3.orientation >= 5) [w3, h] = [h, w3];
  let scale = Math.min(1, MAX_SIDE / Math.max(w3, h, 1));
  if (opts2.maxPixels && w3 * h * scale * scale > opts2.maxPixels) scale = Math.sqrt(opts2.maxPixels / (w3 * h));
  if (scale < 1) img2 = img2.resize(Math.max(1, Math.round(w3 * scale)), Math.max(1, Math.round(h * scale)));
  if (opts2.flatten) img2 = img2.flatten({ background: "#ffffff" });
  return img2.ensureAlpha().png({ compressionLevel: 1 }).toBuffer();
}
async function output(req, res, buf, type = "image/png", name = "ayakasync") {
  if (/^(1|true|yes|ya)$/i.test(q(req, "json"))) {
    const m = await sharp3(buf).metadata().catch(() => ({}));
    return ok2(res, { mimetype: type, width: m.width ?? null, height: m.height ?? null, size: buf.length, base64: imageToBase64(buf, type) });
  }
  const ext = type === "image/png" ? "png" : type === "image/bmp" ? "bmp" : type === "image/svg+xml" ? "svg" : "ppm";
  const headers3 = { "Content-Type": type, "Content-Disposition": `inline; filename="${name}.${ext}"`, "X-Creator": CREATOR3, "X-Channel": CHANNEL3, "Content-Length": String(buf.length) };
  if (buf.length > 4 * 1024 * 1024 && res.stream) return res.stream(new Blob([buf]).stream(), 200, headers3);
  res.set(headers3);
  return res.send(buf);
}
var op = (name, fn, opts2 = {}) => wrap18(async (req, res) => {
  const png2 = await inputPng(req, opts2);
  return output(req, res, await fn(png2, req), "image/png", `ayakasync-${name}`);
});
var grayscale2 = op("grayscale", (p) => grayscale(p));
var invert2 = op("invert", (p) => invert(p));
var sepia2 = op("sepia", (p) => sepia(p));
var adjust2 = op("adjust", (p, r) => adjust(p, {
  brightness: num7(r, "brightness", 0, -255, 255),
  contrast: num7(r, "contrast", 0, -254, 254),
  saturation: num7(r, "saturation", 0, -100, 300)
}));
var threshold2 = op("threshold", (p, r) => threshold(p, num7(r, "level", 128, 0, 255)));
var blur2 = op("blur", (p, r) => blur(p, num7(r, "radius", 2, 1, 10)), { maxPixels: 1e6 });
var pixelate2 = op("pixelate", (p, r) => pixelate(p, num7(r, "size", 8, 2, 200)));
var circle = op("circle", (p) => circleCrop(p));
var border = op("border", (p, r) => addBorder(p, num7(r, "size", 10, 1, 500), rgba(hex2(q(r, "color") || "#000000", "color"))));
var compress3 = op("compress", (p) => compressPng(p));
var resize2 = op("resize", (p, r) => {
  const width = num7(r, "width", 0, 1, MAX_SIDE), height = num7(r, "height", 0, 1, MAX_SIDE);
  if (!width && !height) throw bad("Parameter 'width' atau 'height' wajib diisi, contoh: ?width=500");
  if (width) return resize(p, width, height || void 0);
  const src = decodePng(p);
  return resize(p, Math.max(1, Math.round(src.width * height / src.height)), height);
});
var crop2 = op("crop", (p, r) => {
  const src = decodePng(p);
  const x = num7(r, "x", 0, 0, src.width - 1), y = num7(r, "y", 0, 0, src.height - 1);
  const width = Math.min(num7(r, "width", src.width - x, 1, MAX_SIDE), src.width - x);
  const height = Math.min(num7(r, "height", src.height - y, 1, MAX_SIDE), src.height - y);
  return crop(p, { x, y, width, height });
});
var flip2 = op("flip", (p, r) => {
  const d = (q(r, "direction", "arah") || "horizontal").toLowerCase();
  if (!/^(h|horizontal|v|vertical)$/.test(d)) throw bad("Parameter 'direction' harus horizontal atau vertical");
  return flip(p, d.startsWith("h"));
});
var rotate = op("rotate", (p, r) => {
  const d = (q(r, "direction", "arah") || "cw").toLowerCase();
  if (d === "180") return rotate90(rotate90(p, true), true);
  if (!/^(cw|ccw|90|-90|270|kanan|kiri)$/.test(d)) throw bad("Parameter 'direction' harus cw (kanan), ccw (kiri), atau 180");
  return rotate90(p, /^(cw|90|kanan)$/.test(d));
});
var toBmp = wrap18(async (req, res) => output(req, res, pngToBmp(await inputPng(req)), "image/bmp", "ayakasync-image"));
var toPpm = wrap18(async (req, res) => output(req, res, pngToPpm(await inputPng(req)), "image/x-portable-pixmap", "ayakasync-image"));
var toBase64 = wrap18(async (req, res) => {
  const png2 = await inputPng(req);
  const src = decodePng(png2);
  return ok2(res, { mimetype: "image/png", width: src.width, height: src.height, size: png2.length, base64: imageToBase64(png2) });
});
var averageColor2 = wrap18(async (req, res) => {
  const hx = averageColor(await inputPng(req, { flatten: true, maxPixels: 4e6 }));
  return ok2(res, { hex: hx, rgb: hexToRgb(hx) });
});
var palette2 = wrap18(async (req, res) => {
  const colors = palette(await inputPng(req, { flatten: true, maxPixels: 4e6 }), num7(req, "limit", 8, 1, 32));
  return ok2(res, { total: colors.length, colors: colors.map((c) => ({ ...c, rgb: hexToRgb(c.hex) })) });
});
var histogram2 = wrap18(async (req, res) => {
  const bins = histogram(await inputPng(req, { flatten: true, maxPixels: 4e6 }));
  const total = bins.reduce((a, b) => a + b, 0);
  const mean = bins.reduce((a, b, i) => a + b * i, 0) / (total || 1);
  return ok2(res, { total_pixel: total, rata_rata_kecerahan: Number(mean.toFixed(2)), bins });
});
var ascii = wrap18(async (req, res) => {
  const art = asciiArt(await inputPng(req, { flatten: true, maxPixels: 4e6 }), num7(req, "width", 60, 10, 200));
  if (/^(1|true|yes|ya|text)$/i.test(q(req, "text", "raw"))) {
    res.set({ "Content-Type": "text/plain; charset=utf-8", "X-Creator": CREATOR3 });
    return res.send(Buffer.from(art));
  }
  return ok2(res, { width: art.split("\n")[0].length, height: art.split("\n").length, ascii: art });
});
var hex2rgb = wrap18(async (req, res) => {
  const h = hex2(q(req, "hex", "color") || "", "hex").slice(0, 7);
  const { r, g, b } = hexToRgb(h);
  return ok2(res, { hex: h, r, g, b, rgb: `rgb(${r}, ${g}, ${b})` });
});
var rgb2hex = wrap18(async (req, res) => {
  const r = num7(req, "r", NaN, 0, 255), g = num7(req, "g", NaN, 0, 255), b = num7(req, "b", NaN, 0, 255);
  if ([r, g, b].some((v) => Number.isNaN(v))) throw bad("Parameter 'r', 'g', 'b' wajib diisi (0-255), contoh: ?r=255&g=136&b=0");
  return ok2(res, { r, g, b, hex: rgbToHex(r, g, b) });
});
var contrast = wrap18(async (req, res) => {
  const a = hex2(q(req, "color1", "fg", "foreground") || "", "color1").slice(0, 7);
  const b = hex2(q(req, "color2", "bg", "background") || "", "color2").slice(0, 7);
  const ratio = contrastRatio(a, b);
  return ok2(res, {
    color1: a,
    color2: b,
    ratio,
    rasio: `${ratio}:1`,
    wcag: { aa_teks_normal: ratio >= 4.5, aa_teks_besar: ratio >= 3, aaa_teks_normal: ratio >= 7, aaa_teks_besar: ratio >= 4.5 }
  });
});
var asSvg = (req) => /^svg$/i.test(q(req, "format"));
var gradient = wrap18(async (req, res) => {
  const svg = gradientSvg({
    width: num7(req, "width", 800, 1, 4e3),
    height: num7(req, "height", 600, 1, 4e3),
    from: hex2(q(req, "from") || "#6366f1", "from"),
    to: hex2(q(req, "to") || "#ec4899", "to")
  });
  if (asSvg(req)) return output(req, res, Buffer.from(svg), "image/svg+xml", "ayakasync-gradient");
  return output(req, res, await svgToPng(svg), "image/png", "ayakasync-gradient");
});
var placeholder = wrap18(async (req, res) => {
  const width = num7(req, "width", 600, 1, 4e3), height = num7(req, "height", 400, 1, 4e3);
  const text2 = esc((q(req, "text") || `${width}\xD7${height}`).slice(0, 60));
  const svg = placeholderSvg({ width, height, text: text2 });
  if (asSvg(req)) return output(req, res, Buffer.from(svg), "image/svg+xml", "ayakasync-placeholder");
  return output(req, res, await svgToPng(svg), "image/png", "ayakasync-placeholder");
});
var catalog3 = wrap18(async (req, res) => {
  const cat = q(req, "category", "kategori");
  const data = await catalog2();
  const list4 = cat ? await tools(cat) : data.tools;
  if (cat && !list4.length) throw bad(`Kategori '${cat}' tidak ada. Pilihan: ${data.categories.map((c) => c.id).join(", ")}`);
  return ok2(res, { total: list4.length, categories: data.categories, tools: list4.map(({ url, ...t }) => t) });
});
var search3 = wrap18(async (req, res) => {
  const query2 = q(req, "q", "query");
  if (!query2) throw bad("Parameter 'q' wajib diisi, contoh: ?q=png");
  const list4 = await searchTools(query2);
  return ok2(res, { query: query2, total: list4.length, tools: list4.map(({ url, ...t }) => t) });
});
var info3 = wrap18(async (req, res) => {
  const slug = q(req, "slug", "tool");
  if (!slug) throw bad("Parameter 'slug' wajib diisi, contoh: ?slug=png-to-jpg (lihat /tools/image/catalog)");
  const d = await toolInfo(slug);
  return ok2(res, { slug: d.slug, title: d.title.replace(/&#8212;/g, "\u2014"), description: d.description, catalog: d.catalog ? (({ url, ...t }) => t)(d.catalog) : null });
});
var imageRoutes = {
  "image/grayscale": grayscale2,
  "image/invert": invert2,
  "image/sepia": sepia2,
  "image/adjust": adjust2,
  "image/threshold": threshold2,
  "image/blur": blur2,
  "image/pixelate": pixelate2,
  "image/circle": circle,
  "image/border": border,
  "image/compress": compress3,
  "image/resize": resize2,
  "image/crop": crop2,
  "image/flip": flip2,
  "image/rotate": rotate,
  "image/to-bmp": toBmp,
  "image/to-ppm": toPpm,
  "image/to-base64": toBase64,
  "image/average-color": averageColor2,
  "image/palette": palette2,
  "image/histogram": histogram2,
  "image/ascii": ascii,
  "image/hex2rgb": hex2rgb,
  "image/rgb2hex": rgb2hex,
  "image/contrast": contrast,
  "image/gradient": gradient,
  "image/placeholder": placeholder,
  "image/catalog": catalog3,
  "image/search": search3,
  "image/info": info3
};

// router/image/ezmaker.ts
import sharp4 from "sharp";

// router/image/_ezmaker.ts
import crypto9 from "node:crypto";
var API5 = "https://api.ezmaker.ai/api/v1";
var SITE5 = "https://ezmaker.ai";
var BRAND_ID = 37;
var APP_ID = "pixnova";
var PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQCwlO+boC6cwRo3UfXVBadaYwcX
0zKS2fuVNY2qZ0dgwb1NJ+/Q9FeAosL4ONiosD71on3PVYqRUlL5045mvH2K9i8b
AFVMEip7E6RMK6tKAAif7xzZrXnP1GZ5Rijtqdgwh+YmzTo39cuBCsZqK9oEoeQ3
r/myG9S+9cR5huTuFQIDAQAB
-----END PUBLIC KEY-----`;
var WATERMARK_TYPES = ["auto", "mark", "text", "logo", "emoji", "objects"];
var fail37 = (code, message) => {
  throw Object.assign(new Error(message), { code });
};
var sleep12 = (ms) => new Promise((resolve3) => setTimeout(resolve3, ms));
var BRAND_KEY = crypto9.createHash("md5").update("ezmaker.ai").digest("hex").substring(8, 24);
var THEME_VERSION = "83EmcUoQTUv50LhNx0VrdcK8rcGexcP35FcZDcpgWsAXEyO4xqL5shCY6sFIWB2Q";
var UA30 = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
var CHARS2 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
var randKey = () => Array.from(crypto9.randomBytes(16), (b) => CHARS2[b % 62]).join("");
var aesB64 = (text2, key) => {
  const c = crypto9.createCipheriv("aes-128-cbc", Buffer.from(key), Buffer.from(key));
  return Buffer.concat([c.update(text2, "utf8"), c.final()]).toString("base64");
};
var rsaB64 = (text2) => crypto9.publicEncrypt({ key: PUBLIC_KEY, padding: crypto9.constants.RSA_PKCS1_PADDING }, Buffer.from(text2)).toString("base64");
var FINGERPRINT = crypto9.randomBytes(16).toString("hex");
var baseHeaders = () => ({ "brand-key": BRAND_KEY, "theme-version": THEME_VERSION, "X-code": String(Date.now()), origin: SITE5, referer: `${SITE5}/`, "user-agent": UA30 });
var apiHeaders = (fnName, options2 = {}) => {
  const fp = options2.fingerprint || FINGERPRINT, key = randKey(), guide = rsaB64(key);
  return { ...baseHeaders(), fp, fp1: aesB64(`${APP_ID}:${fp}`, key), "x-guide": guide, ...fnName ? { nonce: fnName } : {}, "content-type": "application/json" };
};
var uploadHeaders = () => {
  const key = randKey(), guide = rsaB64(key);
  return { ...baseHeaders(), "x-guide": guide, "x-sign": aesB64(`${APP_ID}:${crypto9.randomUUID()}:${guide}`, key) };
};
var readJson = async (response) => {
  const data = await response.json().catch(() => null);
  if (!response.ok || data?.code !== 200) fail37(data?.detail?.code || data?.code || response.status, data?.detail?.message || (typeof data?.detail === "string" ? data.detail : "") || data?.message || `Permintaan AI gagal (${response.status})`);
  return data.data;
};
var post = async (path5, body, fnName, options2 = {}) => {
  const response = await fetch(`${API5}${path5}`, { method: "POST", headers: apiHeaders(fnName, options2), body: JSON.stringify({ ...body, request_from: BRAND_ID, origin_from: BRAND_KEY }), signal: AbortSignal.timeout(2e4) });
  return readJson(response);
};
var uploadImage = async (buffer, fnName, mime = "image/jpeg", filename = "image.jpg") => {
  const fd = new FormData();
  fd.append("file", new Blob([buffer], { type: mime }), filename);
  fd.append("fn_name", fnName);
  fd.append("request_from", String(BRAND_ID));
  fd.append("origin_from", BRAND_KEY);
  const data = await readJson(await fetch(`${API5}/aikit/upload-img-cdn`, { method: "POST", headers: uploadHeaders(), body: fd, signal: AbortSignal.timeout(25e3) }));
  const path5 = data?.url || data?.path;
  if (!path5) fail37("EZMAKER_UPLOAD", "Upload gambar ke server AI gagal");
  return path5;
};
var createTask = async (fnName, input = {}, options2 = {}) => {
  const data = await post("/aikit/create", { fn_name: fnName, call_type: options2.callType ?? 3, input: { ...input, request_from: BRAND_ID } }, fnName, options2);
  return { taskId: data.task_id, fnName, callType: options2.callType ?? 3, consumeType: data.points_type ?? data.point_type ?? 0, queueLength: data.queue_len ?? null, rank: data.rank ?? null };
};
var checkStatus = async (task, options2 = {}) => {
  const data = await post("/aikit/check-status", { task_id: task.taskId, fn_name: task.fnName, call_type: task.callType ?? 3, consume_type: task.consumeType ?? 0 }, task.fnName, options2);
  const result = Array.isArray(data.result_image) ? data.result_image[0] : data.result_image || data.result_video || data.result_url || null;
  return { status: data.status, statusName: data.status === 2 ? "done" : data.status === 1 ? "running" : data.status === 0 ? "queued" : "failed", resultUrl: result ? /^https?:\/\//.test(result) ? result : `https://temp.ezmaker.ai/${result}` : null, error: data.error || null, raw: data };
};
var runTool = async (fnName, input = {}, options2 = {}) => {
  const task = await createTask(fnName, input, options2);
  const deadline = Date.now() + (options2.timeoutMs ?? 3e5);
  while (Date.now() < deadline) {
    await sleep12(options2.pollMs ?? 3e3);
    const state = await checkStatus(task, options2);
    if (state.status === 2) return { ...task, ...state };
    if (state.status !== 0 && state.status !== 1) fail37("EZMAKER_TASK_FAILED", state.error || "Proses AI gagal");
  }
  fail37("EZMAKER_TIMEOUT", "Proses AI terlalu lama, coba lagi");
};
var TOOLS2 = {
  removebg: { fn: "remove-bg", callType: 3 },
  enhance: { fn: "enhance-img", callType: 1 },
  upscale: { fn: "demo-image-upscaler", callType: 3 },
  watermark: { fn: "remove-mark", callType: 3 },
  eraser: { fn: "demo-magic-eraser", callType: 1 },
  object: { fn: "demo-object-remover-v1", callType: 3 },
  colorize: { fn: "demo-photo-colorizer", callType: 3 }
};
var run3 = (tool2, buffer, input = {}, options2 = {}) => {
  const t = TOOLS2[tool2];
  return uploadImage(buffer, t.fn, options2.mime, options2.filename).then((src) => runTool(t.fn, { source_image: src, ...input }, { ...options2, callType: t.callType }));
};
var removeBackground = (buffer, options2 = {}) => run3("removebg", buffer, {}, options2);
var enhancePhoto = (buffer, options2 = {}) => run3("enhance", buffer, { creative: options2.creative ?? 0.35 }, options2);
var upscaleImage = (buffer, options2 = {}) => run3("upscale", buffer, { scale: options2.scale ?? 2 }, options2);
var removeWatermark = (buffer, options2 = {}) => {
  const type = options2.type || "auto";
  if (!WATERMARK_TYPES.includes(type)) fail37("EZMAKER_BAD_TYPE", `type harus salah satu: ${WATERMARK_TYPES.join(", ")}`);
  return run3("watermark", buffer, { type, ...options2.prompt ? { prompt: options2.prompt } : {} }, options2);
};
var magicEraser = (buffer, options2 = {}) => run3("eraser", buffer, { type: "objects", prompt: options2.prompt || "" }, options2);
var removeObject = (buffer, options2 = {}) => run3("object", buffer, { type: "remover", prompt: options2.prompt || "" }, options2);
var colorizePhoto = (buffer, options2 = {}) => run3("colorize", buffer, {}, options2);

// router/image/ezmaker.ts
var BASE19 = "https://ayakasync-am.my.id/api/v1";
var MAX_SIDE2 = 2048;
var RUN2 = { timeoutMs: 45e3, pollMs: 2500 };
var RESULT_HOSTS = /^(art-global|temp|oss-global|art)\.ezmaker\.ai$/i;
var wrap19 = (fn) => async (req, res) => {
  try {
    return await fn(req, res);
  } catch (e) {
    const up = e?.response?.status;
    const notImage = /unsupported image format|Input buffer contains unsupported|corrupt header|bad seek/i.test(e?.message || "");
    if (notImage) return fail17(res, 400, "File bukan gambar yang didukung (JPG, PNG, WEBP, GIF, AVIF, TIFF)");
    if (up) return fail17(res, up < 500 ? 400 : 502, `Gagal mengambil gambar dari URL (HTTP ${up})`);
    if (/usage limit|quota|come back tomorrow/i.test(e?.message || "")) return fail17(res, 429, "Kuota gratis harian tool ini sudah habis, coba lagi besok (reset jam 08:00 WITA)");
    const code = e?.code === 400 || e?.code === "EZMAKER_BAD_TYPE" ? 400 : e?.code === "EZMAKER_TIMEOUT" ? 504 : 500;
    return fail17(res, code, e?.message || "Gagal memproses gambar");
  }
};
var encodeId2 = (u) => Buffer.from(u).toString("base64url");
var decodeId2 = (id) => {
  try {
    return Buffer.from(id, "base64url").toString("utf8");
  } catch {
    return "";
  }
};
var dlLink = (req, url) => {
  const key = req.apiKey;
  return `${req.baseUrl || BASE19}/image/download?id=${encodeId2(url)}${key ? `&apikey=${encodeURIComponent(key)}` : ""}`;
};
var wantsJson = (req) => /^(1|true|yes|ya|json)$/i.test(q(req, "json", "response"));
function parseAreas(raw) {
  return raw.split(";").map((s) => s.trim()).filter(Boolean).map((part) => {
    const n = part.split(",").map((v) => Number(v.trim()));
    if (n.length !== 4 || n.some((v) => !Number.isFinite(v)) || n[2] <= 0 || n[3] <= 0 || n[0] < 0 || n[1] < 0)
      throw bad("Format 'area' salah. Contoh: area=100,50,200,150 (x,y,lebar,tinggi) \u2014 bisa banyak dipisah ';'");
    return n;
  }).slice(0, 20);
}
async function paintMask(buffer, req, origW, outW, outH) {
  const area = q(req, "area", "box");
  const maskUrl = q(req, "mask");
  if (!area && !maskUrl) throw bad("Isi parameter 'area' (x,y,lebar,tinggi) atau 'mask' (link gambar mask: putih = dihapus) untuk menandai objek");
  const k = outW / origW;
  const layers = [];
  if (area) {
    const rects = parseAreas(area).map(([x, y, w3, h]) => `<rect x="${Math.round(x * k)}" y="${Math.round(y * k)}" width="${Math.max(1, Math.round(w3 * k))}" height="${Math.max(1, Math.round(h * k))}" rx="${Math.round(Math.min(w3, h) * k * 0.15)}" fill="#ffffff"/>`).join("");
    layers.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${outW}" height="${outH}">${rects}</svg>`) });
  }
  if (maskUrl) {
    const m = await sharp4(await getBuffer(maskUrl)).resize(outW, outH, { fit: "fill" }).flatten({ background: "#000" }).greyscale().threshold(128).toBuffer();
    const white = await sharp4({ create: { width: outW, height: outH, channels: 3, background: "#ffffff" } }).joinChannel(m).png().toBuffer();
    layers.push({ input: white });
  }
  return sharp4(buffer).composite(layers).jpeg({ quality: 92 }).toBuffer();
}
async function loadImage(req, needMask = false) {
  const url = q(req, "url", "image", "img");
  if (!url) throw bad("Parameter 'url' (link gambar) wajib diisi");
  const buf = await getBuffer(url);
  const img2 = sharp4(buf, { animated: false }).rotate();
  const meta3 = await img2.metadata();
  if (!meta3.width || !meta3.height) throw bad("File bukan gambar yang valid");
  const resized = img2.resize({ width: MAX_SIDE2, height: MAX_SIDE2, fit: "inside", withoutEnlargement: true });
  if (needMask) {
    const flat = await resized.flatten({ background: "#ffffff" }).jpeg({ quality: 92 }).toBuffer({ resolveWithObject: true });
    const out = await paintMask(flat.data, req, (meta3.orientation || 1) >= 5 ? meta3.height : meta3.width, flat.info.width, flat.info.height);
    return { buffer: out, mime: "image/jpeg", filename: "image.jpg", width: meta3.width, height: meta3.height };
  }
  if (meta3.hasAlpha) return { buffer: await resized.png().toBuffer(), mime: "image/png", filename: "image.png", width: meta3.width, height: meta3.height };
  return { buffer: await resized.jpeg({ quality: 92 }).toBuffer(), mime: "image/jpeg", filename: "image.jpg", width: meta3.width, height: meta3.height };
}
async function sendResult(req, res, url, tool2, extra = {}) {
  if (wantsJson(req)) return ok2(res, { tool: tool2, ...extra, url: dlLink(req, url) }, "Gambar berhasil diproses");
  return pipeImage(res, url, `${tool2}-ayaka.png`);
}
async function pipeImage(res, url, filename) {
  const r = await fetch(url, { signal: AbortSignal.timeout(25e3) });
  if (!r.ok || !r.body) return fail17(res, 404, "Hasil gambar tidak ditemukan atau sudah kedaluwarsa, ulangi proses");
  const headers3 = { "Content-Type": r.headers.get("content-type") || "image/png", "Content-Disposition": `inline; filename="${filename}"`, "X-Creator": CREATOR3, "X-Channel": CHANNEL3 };
  const len = Number(r.headers.get("content-length") || 0);
  if (res.stream && (!len || len > 4 * 1024 * 1024)) {
    if (len) headers3["Content-Length"] = String(len);
    return res.stream(r.body, 200, headers3);
  }
  const buf = Buffer.from(await r.arrayBuffer());
  res.set(headers3);
  return res.send(buf);
}
var tool = (name, run4, extra, needMask = false) => wrap19(async (req, res) => {
  const opts2 = extra ? extra(req) : {};
  const img2 = await loadImage(req, needMask);
  const out = await run4(img2, req);
  if (!out?.resultUrl) throw new Error("Hasil gambar kosong, coba lagi");
  return sendResult(req, res, out.resultUrl, name, opts2);
});
var optsOf = (img2, more = {}) => ({ ...RUN2, mime: img2.mime, filename: img2.filename, ...more });
var creativeOf = (req) => {
  const v = q(req, "creative", "level");
  if (v === "") return 0.35;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0.01 || n > 1) throw bad("Parameter 'creative' harus angka 0.01 sampai 1");
  return Math.round(n * 100) / 100;
};
var scaleOf = (req) => {
  const v = q(req, "scale");
  if (v === "") return 2;
  const n = Number(v);
  if (![2, 3, 4].includes(n)) throw bad("Parameter 'scale' harus 2, 3, atau 4");
  return n;
};
var typeOf = (req) => {
  const t = (q(req, "type") || "auto").toLowerCase();
  if (!WATERMARK_TYPES.includes(t)) throw bad(`Parameter 'type' harus salah satu: ${WATERMARK_TYPES.join(", ")}`);
  return t;
};
var ezRoutes = {
  removebg: tool("removebg", (img2) => removeBackground(img2.buffer, optsOf(img2))),
  enhance: tool("enhance", (img2, req) => enhancePhoto(img2.buffer, optsOf(img2, { creative: creativeOf(req) })), (req) => ({ creative: creativeOf(req) })),
  upscale: tool("upscale", (img2, req) => upscaleImage(img2.buffer, optsOf(img2, { scale: scaleOf(req) })), (req) => ({ scale: scaleOf(req) })),
  "remove-watermark": tool("remove-watermark", (img2, req) => removeWatermark(img2.buffer, optsOf(img2, { type: typeOf(req), prompt: q(req, "prompt") })), (req) => ({ type: typeOf(req) })),
  "magic-eraser": tool("magic-eraser", (img2, req) => magicEraser(img2.buffer, optsOf(img2, { prompt: q(req, "prompt", "object") })), void 0, true),
  "remove-object": tool("remove-object", (img2, req) => removeObject(img2.buffer, optsOf(img2, { prompt: q(req, "prompt", "object") })), void 0, true),
  colorize: tool("colorize", (img2) => colorizePhoto(img2.buffer, optsOf(img2))),
  download: wrap19(async (req, res) => {
    const id = q(req, "id");
    if (!id) throw bad("Parameter 'id' wajib diisi");
    const url = decodeId2(id);
    let host = "";
    try {
      host = new URL(url).hostname;
    } catch {
    }
    if (!/^https:\/\//.test(url) || !RESULT_HOSTS.test(host)) throw bad("ID download tidak valid");
    return pipeImage(res, url, "ayaka-image.png");
  })
};

// router/berita/scrape.ts
import axios23 from "axios";
var BASE20 = "https://www.finz.web.id";
var HEADERS6 = { "User-Agent": UA15, Accept: "application/json", Referer: BASE20 + "/" };
async function upstream4(path5, opt2 = {}) {
  const headers3 = { ...HEADERS6 };
  if (opt2.login) {
    const token = process.env.BERITA_TOKEN || process.env.FINZ_TOKEN || "";
    if (!token) {
      const e = new Error("Fitur ini belum aktif di server (token belum diisi)");
      e.code = 503;
      throw e;
    }
    headers3.Authorization = "Bearer " + token;
  }
  if (opt2.body) headers3["Content-Type"] = "application/json";
  const r = await axios23.request({
    url: BASE20 + path5,
    method: opt2.method || "GET",
    headers: headers3,
    data: opt2.body,
    timeout: 2e4,
    validateStatus: () => true,
    responseType: "text",
    transformResponse: (x) => x
  });
  let data;
  try {
    data = JSON.parse(String(r.data));
  } catch {
    data = { raw: String(r.data).slice(0, 300) };
  }
  if (r.status >= 400 || data?.ok === false) {
    const e = new Error(data?.error || data?.message || `Upstream HTTP ${r.status}`);
    e.response = { status: r.status };
    throw e;
  }
  return data;
}
var clamp = (v, def, max) => Math.max(1, Math.min(Number(v) || def, max));
var need10 = (v, name) => {
  if (!v) throw bad(`Parameter "${name}" wajib diisi`);
  return v;
};
var todayJkt = (fmt2) => {
  const d = new Date(Date.now() + 7 * 36e5);
  const dd = String(d.getUTCDate()).padStart(2, "0"), mm = String(d.getUTCMonth() + 1).padStart(2, "0"), yy = d.getUTCFullYear();
  return fmt2 === "dmy" ? `${dd}-${mm}-${yy}` : `${yy}${mm}${dd}`;
};
var w = (fn) => wrap(async (req, res) => {
  try {
    return await fn(req, res);
  } catch (e) {
    if (e?.code === 503) return fail17(res, 503, e.message);
    throw e;
  }
});
var berita2 = w(async (req, res) => {
  const data = await upstream4("/api/news");
  const items = Array.isArray(data.items) ? data.items : [];
  return ok2(res, { total: items.length, results: items.slice(0, clamp(q(req, "limit"), 10, 50)) });
});
async function geo2(name) {
  const data = await upstream4("/api/ext?a=geo&name=" + encodeURIComponent(name));
  return Array.isArray(data.results) ? data.results : [];
}
var kota = w(async (req, res) => {
  const query2 = need10(q(req, "q", "query", "kota"), "q");
  const results = await geo2(query2);
  return ok2(res, { query: query2, total: results.length, results });
});
var cuaca3 = w(async (req, res) => {
  const city = need10(q(req, "kota", "city", "q"), "kota");
  const place = (await geo2(city))[0];
  if (!place) throw bad("Kota tidak ditemukan");
  const qs = new URLSearchParams({
    latitude: String(place.latitude),
    longitude: String(place.longitude),
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m",
    hourly: "temperature_2m,weather_code,precipitation_probability",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
    forecast_days: "7",
    timezone: place.timezone || "auto"
  });
  const f = await upstream4("/api/ext?a=forecast&" + qs.toString());
  return ok2(res, {
    city: place.name,
    region: place.admin1 || "",
    country: place.country || "",
    latitude: place.latitude,
    longitude: place.longitude,
    timezone: f.timezone || place.timezone || "",
    current: f.current || {},
    units: f.current_units || {},
    daily: f.daily || {},
    hourly: f.hourly || {}
  });
});
var lirik = w(async (req, res) => {
  const query2 = need10(q(req, "q", "query", "judul"), "q");
  const data = await upstream4("/api/ext?a=lrclib&q=" + encodeURIComponent(query2));
  const items = Array.isArray(data) ? data : [];
  return ok2(res, {
    query: query2,
    total: items.length,
    results: items.slice(0, clamp(q(req, "limit"), 3, 10)).map((it) => ({
      id: it.id,
      title: it.trackName || it.name || "",
      artist: it.artistName || "",
      album: it.albumName || "",
      duration: it.duration ?? null,
      instrumental: Boolean(it.instrumental),
      plainLyrics: it.plainLyrics || "",
      syncedLyrics: it.syncedLyrics || ""
    }))
  });
});
var lirikSuggest = w(async (req, res) => {
  const query2 = need10(q(req, "q", "query"), "q");
  const data = await upstream4("/api/ext?a=ovh_suggest&q=" + encodeURIComponent(query2));
  const items = Array.isArray(data.data) ? data.data : [];
  return ok2(res, {
    query: query2,
    total: items.length,
    results: items.slice(0, clamp(q(req, "limit"), 10, 25)).map((it) => ({
      id: it.id,
      title: it.title || "",
      duration: it.duration ?? null,
      artist: it.artist?.name || "",
      album: it.album?.title || "",
      cover: it.album?.cover_medium || "",
      preview: it.preview || ""
    }))
  });
});
var lirikOvh = w(async (req, res) => {
  const artist2 = need10(q(req, "artist", "artis"), "artist");
  const title = need10(q(req, "title", "judul"), "title");
  const data = await upstream4("/api/ext?a=lyrics_ovh&artist=" + encodeURIComponent(artist2) + "&title=" + encodeURIComponent(title));
  if (!data.lyrics) throw bad("Lirik tidak ditemukan");
  return ok2(res, { artist: artist2, title, lyrics: data.lyrics });
});
var currencies = w(async (_req, res) => {
  const data = await upstream4("/api/ext?a=fx_currencies");
  return ok2(res, { total: Object.keys(data).length, results: data });
});
var kurs = w(async (req, res) => {
  const from = need10(q(req, "from", "dari"), "from").toUpperCase();
  const to = need10(q(req, "to", "ke"), "to").toUpperCase();
  const amount = Number(q(req, "amount", "jumlah")) || 1;
  const data = await upstream4("/api/ext?a=fx_latest&base=" + encodeURIComponent(from) + "&symbols=" + encodeURIComponent(to));
  const rate = data.rates?.[to];
  if (rate == null) throw bad("Kurs tidak ditemukan");
  return ok2(res, { from, to, amount, rate, converted: amount * rate, date: data.date || "" });
});
var kursAll = w(async (req, res) => {
  const base = (q(req, "base") || "USD").toUpperCase();
  const data = await upstream4("/api/ext?a=er_latest&base=" + encodeURIComponent(base));
  return ok2(res, { base: data.base_code || base, updated: data.time_last_update_utc || "", rates: data.rates || {} });
});
var jadwalShalat = w(async (req, res) => {
  const city = need10(q(req, "kota", "city"), "kota");
  const day = q(req, "tanggal", "date") || todayJkt("dmy");
  if (!/^\d{2}-\d{2}-\d{4}$/.test(day)) throw bad("Format tanggal harus dd-mm-yyyy");
  const data = await upstream4("/api/ext?a=prayer&p=timingsByCity/" + encodeURIComponent(day) + "&city=" + encodeURIComponent(city) + "&country=Indonesia&method=20");
  const d = data.data || {};
  return ok2(res, { city, date: day, readableDate: d.date?.readable || "", hijri: d.date?.hijri?.date || "", timings: d.timings || {}, timezone: d.meta?.timezone || "" });
});
var bola = w(async (req, res) => {
  const day = q(req, "tanggal", "date") || todayJkt("ymd");
  if (!/^\d{8}$/.test(day)) throw bad("Format tanggal harus yyyymmdd");
  let data;
  try {
    data = await upstream4("/api/ext?a=espn&league=all&dates=" + day + "&limit=200");
  } catch {
    data = (await axios23.get(`https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard?dates=${day}&limit=200`, { timeout: 2e4, headers: { "User-Agent": UA15 } })).data;
  }
  const events = Array.isArray(data?.events) ? data.events : [];
  return ok2(res, {
    date: day,
    total: events.length,
    results: events.slice(0, clamp(q(req, "limit"), 20, 100)).map((ev) => {
      const c = (ev.competitions || [])[0] || {};
      return {
        id: ev.id,
        name: ev.name || "",
        shortName: ev.shortName || "",
        date: ev.date || "",
        league: ev.season?.slug || "",
        status: ev.status?.type?.description || "",
        venue: c.venue?.fullName || "",
        teams: (c.competitors || []).map((t) => ({ name: t.team?.displayName || "", score: t.score ?? null, homeAway: t.homeAway || "", winner: Boolean(t.winner) }))
      };
    })
  });
});
var bratImg = (video) => w(async (req, res) => {
  const text2 = need10(q(req, "text", "teks", "q"), "text").slice(0, 300);
  const r = await axios23.get(BASE20 + (video ? "/api/bratvid?text=" : "/api/brat?text=") + encodeURIComponent(text2), {
    responseType: "arraybuffer",
    timeout: 3e4,
    headers: { "User-Agent": UA15, Referer: BASE20 + "/" }
  });
  const buf = Buffer.from(r.data);
  if (buf.length < 100) throw new Error("Gagal membuat gambar brat");
  return sendImage(res, buf, String(r.headers["content-type"] || (video ? "image/gif" : "image/png")));
});
var DOWNLOADERS = {
  youtube: "/api/youtube",
  tiktok: "/api/ext?a=tiktok",
  instagram: "/api/instagram",
  facebook: "/api/facebook",
  twitter: "/api/twitter",
  snackvideo: "/api/snackvideo",
  applemusic: "/api/applemusic",
  spotify: "/api/spotify",
  mediafire: "/api/mediafire",
  sfile: "/api/sfile",
  pinterest: "/api/chess?route=apihub&s=pinterest",
  soundcloud: "/api/chess?route=apihub&s=soundcloud"
};
var strip = (d) => {
  if (d && typeof d === "object") {
    delete d.ok;
  }
  return d;
};
var download4 = w(async (req, res) => {
  const platform = need10(q(req, "platform"), "platform").toLowerCase();
  const url = need10(q(req, "url"), "url");
  if (!DOWNLOADERS[platform]) throw bad("Platform harus: " + Object.keys(DOWNLOADERS).join(", "));
  let path5 = DOWNLOADERS[platform] + (DOWNLOADERS[platform].includes("?") ? "&url=" : "?url=") + encodeURIComponent(url);
  if (platform === "youtube") path5 += "&info=1";
  return ok2(res, { platform, data: strip(await upstream4(path5, { login: true })) });
});
var gempa3 = w(async (_req, res) => ok2(res, strip(await upstream4("/api/chess?route=gempa", { login: true }))));
var kodepos = w(async (req, res) => {
  const query2 = need10(q(req, "q", "query"), "q");
  const d = await upstream4("/api/chess?route=kodepos&q=" + encodeURIComponent(query2), { login: true });
  return ok2(res, { query: query2, total: d.total ?? (d.results || []).length, results: d.results || [] });
});
var whois2 = w(async (req, res) => {
  const domain = need10(q(req, "domain"), "domain");
  return ok2(res, { domain, data: strip(await upstream4("/api/whois", { login: true, method: "POST", body: { domain } })) });
});
var tts = w(async (req, res) => {
  const text2 = need10(q(req, "text", "teks"), "text");
  const lang = q(req, "lang") || "id";
  return ok2(res, { text: text2, lang, data: strip(await upstream4("/api/tts", { login: true, method: "POST", body: { text: text2, lang, slow: false } })) });
});
var chord = w(async (req, res) => {
  const query2 = need10(q(req, "q", "query"), "q");
  return ok2(res, { query: query2, data: strip(await upstream4("/api/chord?q=" + encodeURIComponent(query2), { login: true })) });
});
var spotifySearch = w(async (req, res) => {
  const query2 = need10(q(req, "q", "query"), "q");
  return ok2(res, { query: query2, data: strip(await upstream4("/api/spotify?action=search&q=" + encodeURIComponent(query2), { login: true })) });
});
var tiktokFinder = w(async (req, res) => {
  const username = need10(q(req, "username", "user"), "username").replace(/^@/, "");
  return ok2(res, { username, data: strip(await upstream4("/api/tiktokfinder", { login: true, method: "POST", body: { username } })) });
});
var gdrive = w(async (req, res) => {
  const url = need10(q(req, "url"), "url");
  return ok2(res, { url, data: strip(await upstream4("/api/chess?route=gdrive&url=" + encodeURIComponent(url), { login: true })) });
});
var beritaRoutes = {
  berita: berita2,
  cuaca: cuaca3,
  kota,
  lirik,
  "lirik-suggest": lirikSuggest,
  "lirik-ovh": lirikOvh,
  currencies,
  kurs,
  "kurs-all": kursAll,
  "jadwal-shalat": jadwalShalat,
  bola,
  brat: bratImg(false),
  bratvid: bratImg(true),
  download: download4,
  gempa: gempa3,
  kodepos,
  whois: whois2,
  tts,
  chord,
  "spotify-search": spotifySearch,
  tiktokfinder: tiktokFinder,
  gdrive
};

// router/stalker/galaxy_arena.ts
var TITLE_ID = "F69AF";
var BASE21 = `https://${TITLE_ID}.playfabapi.com`;
var STATISTICS = ["ArenaScore", "Level", "Victories"];
var UA31 = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36";
var DEVICE_ID = () => process.env.GALAXY_ARENA_DEVICE_ID || "ayakasync-galaxyarena-server";
var session2 = null;
var PfError = class extends Error {
  pf;
  status;
  constructor(pf, status, msg) {
    super(msg);
    this.pf = pf;
    this.status = status;
  }
};
async function call3(path5, body, ticket2) {
  const headers3 = { "content-type": "application/json", "user-agent": UA31 };
  if (ticket2) headers3["x-authorization"] = ticket2;
  const r = await fetch(BASE21 + path5, { method: "POST", headers: headers3, body: JSON.stringify(body), signal: AbortSignal.timeout(2e4) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.code !== 200) throw new PfError(d.error || "PlayFabError", r.status, d.errorMessage || d.error || `PlayFab HTTP ${r.status}`);
  return d.data || {};
}
var pending = null;
async function ticket(force = false) {
  if (!force && session2 && Date.now() - session2.at < 12 * 36e5) return session2.ticket;
  if (pending) return pending;
  pending = (async () => {
    try {
      const d = await call3("/Client/LoginWithAndroidDeviceID", { TitleId: TITLE_ID, AndroidDeviceId: DEVICE_ID(), CreateAccount: true });
      session2 = { ticket: d.SessionTicket, at: Date.now() };
      return session2.ticket;
    } finally {
      pending = null;
    }
  })();
  return pending;
}
async function authed(path5, body) {
  try {
    return await call3(path5, body, await ticket());
  } catch (e) {
    if (e instanceof PfError && (e.status === 401 || /NotAuthenticated|SessionTicket/i.test(e.pf))) return call3(path5, body, await ticket(true));
    throw e;
  }
}
var PROFILE = { ShowDisplayName: true };
var row = (x) => ({ position: x.Position + 1, playFabId: x.PlayFabId, displayName: x.DisplayName || x.Profile?.DisplayName || null, value: x.StatValue });
var stat = (s, def) => {
  const v = s || def;
  const m = STATISTICS.find((x) => x.toLowerCase() === v.toLowerCase());
  if (!m) throw bad(`Parameter "stat" harus salah satu: ${STATISTICS.join(", ")}`);
  return m;
};
var lim2 = (v, def) => Math.max(1, Math.min(Number(v) || def, 100));
var w2 = (fn) => wrap(async (req, res) => {
  try {
    return await fn(req, res);
  } catch (e) {
    if (e instanceof PfError) {
      if (e.pf === "AccountNotFound") return fail17(res, 404, "Pemain tidak ditemukan");
      if (e.pf === "InvalidParams" || e.status === 400) return fail17(res, 400, e.pf === "InvalidParams" ? "Parameter tidak valid: " + e.message : e.message);
      return fail17(res, 502, "Server Galaxy Arena error: " + e.message);
    }
    throw e;
  }
});
async function findByName(name) {
  const d = await authed("/Client/GetAccountInfo", { TitleDisplayName: name });
  return d.AccountInfo || {};
}
async function profileOf(playFabId) {
  const [acc, prof, ...boards] = await Promise.all([
    authed("/Client/GetAccountInfo", { PlayFabId: playFabId }),
    authed("/Client/GetPlayerProfile", { PlayFabId: playFabId, ProfileConstraints: PROFILE }),
    ...STATISTICS.map((s) => authed("/Client/GetLeaderboardAroundPlayer", { StatisticName: s, PlayFabId: playFabId, MaxResultsCount: 1, ProfileConstraints: PROFILE }).catch(() => ({ Leaderboard: [] })))
  ]);
  const info4 = acc.AccountInfo || {};
  const statistics = {};
  STATISTICS.forEach((s, i) => {
    const r = (boards[i].Leaderboard || []).find((x) => x.PlayFabId === playFabId);
    statistics[s] = r ? { rank: r.Position + 1, value: r.StatValue } : null;
  });
  return {
    playFabId,
    displayName: prof.PlayerProfile?.DisplayName || info4.TitleInfo?.DisplayName || null,
    avatar: info4.TitleInfo?.AvatarUrl || null,
    created: info4.Created || info4.TitleInfo?.Created || null,
    statistics
  };
}
var isId2 = (s) => /^[0-9A-F]{14,16}$/i.test(s);
var stalk2 = w2(async (req, res) => {
  let id = q(req, "id", "playfabid");
  const name = q(req, "name", "username", "nama");
  if (!id && !name) throw bad('Isi parameter "id" (PlayFab ID) atau "name" (nama tampilan persis)');
  if (id && !isId2(id)) {
    if (!name) throw bad('Parameter "id" bukan PlayFab ID yang valid (14-16 karakter hex, contoh BF1610692AC235F)');
    id = "";
  }
  if (!id && isId2(name)) id = name.toUpperCase();
  if (!id) id = (await findByName(name)).PlayFabId;
  if (!id) return fail17(res, 404, "Pemain tidak ditemukan");
  return ok2(res, await profileOf(id.toUpperCase()));
});
var search4 = w2(async (req, res) => {
  const name = q(req, "name", "username", "nama", "q");
  if (!name) throw bad('Parameter "name" wajib diisi (nama tampilan persis)');
  try {
    const info4 = await findByName(name);
    return ok2(res, { found: true, playFabId: info4.PlayFabId, displayName: info4.TitleInfo?.DisplayName || name, avatar: info4.TitleInfo?.AvatarUrl || null, created: info4.Created || null });
  } catch (e) {
    if (e instanceof PfError && e.pf === "AccountNotFound") return ok2(res, { found: false, displayName: name }, "Pemain tidak ditemukan");
    throw e;
  }
});
var leaderboard = w2(async (req, res) => {
  const s = stat(q(req, "stat", "statistic"), "ArenaScore");
  const start = Math.max(0, (Number(q(req, "start")) || 1) - 1);
  const d = await authed("/Client/GetLeaderboard", { StatisticName: s, StartPosition: start, MaxResultsCount: lim2(q(req, "limit"), 20), ProfileConstraints: PROFILE });
  return ok2(res, { statistic: s, entries: (d.Leaderboard || []).map(row) });
});
var around = w2(async (req, res) => {
  const id = q(req, "id", "playfabid");
  if (!id) throw bad('Parameter "id" (PlayFab ID) wajib diisi');
  const s = stat(q(req, "stat", "statistic"), "Level");
  const d = await authed("/Client/GetLeaderboardAroundPlayer", { StatisticName: s, PlayFabId: id.toUpperCase(), MaxResultsCount: lim2(q(req, "limit"), 10), ProfileConstraints: PROFILE });
  return ok2(res, { statistic: s, playFabId: id.toUpperCase(), entries: (d.Leaderboard || []).map(row) });
});
var catalog4 = w2(async (req, res) => {
  const d = await authed("/Client/GetCatalogItems", { CatalogVersion: q(req, "version") || "1" });
  const items = (d.Catalog || []).map((x) => ({ itemId: x.ItemId, displayName: x.DisplayName || null, itemClass: x.ItemClass || null, description: x.Description || null, prices: x.VirtualCurrencyPrices || {} }));
  return ok2(res, { total: items.length, items });
});
var titleData = w2(async (_req, res) => {
  const d = await authed("/Client/GetTitleData", {});
  return ok2(res, { keys: Object.keys(d.Data || {}) });
});
var time = w2(async (_req, res) => ok2(res, { time: (await authed("/Client/GetTime", {})).Time || null }));
var galaxyArenaRoutes = {
  "galaxy-arena": stalk2,
  "galaxy-arena/search": search4,
  "galaxy-arena/leaderboard": leaderboard,
  "galaxy-arena/around": around,
  "galaxy-arena/catalog": catalog4,
  "galaxy-arena/title-data": titleData,
  "galaxy-arena/time": time
};

// router/search/ebook.ts
import axios24 from "axios";
var SITE6 = "https://bacagratis.my.id";
var REST = "https://bejicowolnkzvrwspwki.supabase.co/rest/v1";
var UA32 = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36";
var FALLBACK_KEY = "sb_publishable_ezK0-R8nHeF9n59-6Ap3uw_MI2qFBOv";
var KEY_RE = /sb_publishable_[A-Za-z0-9_-]{20,}|eyJhbGciOi[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/;
var cached = null;
async function siteKey(force = false) {
  if (!force && cached && Date.now() - cached.at < 6 * 36e5) return cached.key;
  let key = "";
  try {
    const { data: html2 } = await axios24.get(SITE6, { timeout: 15e3, headers: { "User-Agent": UA32 } });
    const scripts = [...String(html2).matchAll(/src=["']([^"']+\.js)["']/g)].map((m) => new URL(m[1], SITE6).href);
    for (const u of scripts) {
      try {
        const { data: js } = await axios24.get(u, { timeout: 2e4, responseType: "text", headers: { "User-Agent": UA32 } });
        const m = String(js).match(KEY_RE);
        if (m) {
          key = m[0];
          break;
        }
      } catch {
      }
    }
  } catch {
  }
  cached = { key: key || FALLBACK_KEY, at: Date.now() };
  return cached.key;
}
async function supa(method, path5, opt2 = {}) {
  const go = async (key) => axios24.request({
    method,
    url: REST + path5,
    params: opt2.params,
    data: opt2.body,
    timeout: 2e4,
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Origin: SITE6, Referer: SITE6 + "/", "User-Agent": UA32 }
  });
  try {
    return (await go(await siteKey())).data;
  } catch (e) {
    if ([401, 403].includes(e?.response?.status)) return (await go(await siteKey(true))).data;
    throw e;
  }
}
var book = (b) => ({
  id: b.id,
  title: b.title || "",
  slug: b.slug,
  author: b.author || "",
  description: b.description || "",
  category: b.categories ? { name: b.categories.name, slug: b.categories.slug } : null,
  cover: b.cover_url || null,
  access: b.access_type || "free",
  featured: Boolean(b.is_featured),
  views: b.view_count ?? 0,
  allow_read_online: Boolean(b.allow_online_reading),
  allow_download: Boolean(b.allow_download),
  published_at: b.published_at || b.created_at || null,
  url: `${SITE6}/ebook/${b.slug}`
});
var search5 = wrap(async (req, res) => {
  const query2 = q(req, "q", "query", "judul");
  if (!query2) throw bad('Parameter "q" wajib diisi');
  const limit = Math.max(1, Math.min(Number(q(req, "limit")) || 20, 50));
  const data = await supa("POST", "/rpc/search_ebooks_fuzzy", { body: { query: query2 } });
  const list4 = (Array.isArray(data) ? data : []).filter((b) => b.is_visible !== false);
  return ok2(res, { query: query2, total: list4.length, results: list4.slice(0, limit).map(book) }, list4.length ? "Sukses" : "Ebook tidak ditemukan");
});
var detail3 = wrap(async (req, res) => {
  let slug = q(req, "slug", "id");
  const url = q(req, "url");
  if (!slug && url) slug = (url.match(/\/ebook\/([^/?#]+)/) || [])[1] || "";
  if (!slug) throw bad('Parameter "slug" (atau "url" halaman ebook) wajib diisi');
  const data = await supa("GET", "/ebooks", { params: { select: "*,categories(name,slug)", slug: `eq.${slug}`, is_visible: "eq.true" } });
  const b = Array.isArray(data) ? data[0] : null;
  if (!b) return fail17(res, 404, "Ebook tidak ditemukan");
  return ok2(res, {
    ...book(b),
    preview: { enabled: Boolean(b.preview_enabled), page_limit: b.preview_page_limit ?? null, chapter_limit: b.preview_chapter_limit ?? null },
    premium: { start_at: b.premium_start_at || null, end_at: b.premium_end_at || null, badge: Boolean(b.show_premium_badge), message: b.custom_paywall_message || null },
    status: b.published_status || null,
    created_at: b.created_at || null,
    updated_at: b.updated_at || null
  });
});
var ebookRoutes = {
  "ebook": search5,
  "ebook/detail": detail3
};

// router/search/applemusic.ts
var SOURCE2 = "https://music.apple.com/";
var SEARCH_URL = "https://itunes.apple.com/search";
var LOOKUP_URL = "https://itunes.apple.com/lookup";
var LYRICS_URL = "https://lrclib.net/api/search";
var notFound2 = (msg) => {
  const e = new Error(msg);
  e.notFound = true;
  return e;
};
var wrap20 = (fn) => wrap(async (req, res) => {
  try {
    return await fn(req, res);
  } catch (e) {
    if (e?.notFound) return fail17(res, 404, e.message);
    throw e;
  }
});
function artwork(url) {
  if (!url) return null;
  const t = String(url);
  return /\d+x\d+bb/i.test(t) ? t.replace(/\d+x\d+bb/i, "600x600bb") : t.replace("100x100", "600x600");
}
var media2 = (req, u, name) => u ? proxy(req, u, SOURCE2, name) : null;
function numericId(raw) {
  const c = String(raw || "").trim().replace(/^id/i, "");
  if (!/^\d+$/.test(c)) return null;
  const n = Number(c);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}
var country2 = (c, fb = "ID") => {
  const x = String(c || fb).trim().toUpperCase();
  return /^[A-Z]{2}$/.test(x) ? x : fb;
};
var mapSong = (req, i) => ({
  type: "song",
  id: i.trackId || null,
  title: i.trackName || "",
  artist: i.artistName || "",
  artist_id: i.artistId || null,
  album: i.collectionName || "",
  album_id: i.collectionId || null,
  genre: i.primaryGenreName || "",
  release_date: i.releaseDate || null,
  duration_ms: i.trackTimeMillis || 0,
  track_number: i.trackNumber || null,
  disc_number: i.discNumber || null,
  explicit: i.trackExplicitness === "explicit",
  artwork: media2(req, artwork(i.artworkUrl100), "artwork.jpg"),
  preview_url: media2(req, i.previewUrl, "preview.m4a"),
  url: i.trackViewUrl || null,
  artist_url: i.artistViewUrl || null,
  album_url: i.collectionViewUrl || null
});
var mapAlbum = (req, i) => ({
  type: "album",
  id: i.collectionId || null,
  title: i.collectionName || "",
  artist: i.artistName || "",
  artist_id: i.artistId || null,
  genre: i.primaryGenreName || "",
  release_date: i.releaseDate || null,
  track_count: i.trackCount || 0,
  explicit: i.collectionExplicitness === "explicit",
  artwork: media2(req, artwork(i.artworkUrl100), "artwork.jpg"),
  url: i.collectionViewUrl || null,
  artist_url: i.artistViewUrl || null
});
var mapArtist = (i) => ({
  type: "artist",
  id: i.artistId || null,
  name: i.artistName || "",
  genre: i.primaryGenreName || "",
  url: i.artistViewUrl || null
});
function mapItem(req, i) {
  if (!i || typeof i !== "object") return null;
  if (i.wrapperType === "track") return i.kind && i.kind !== "song" ? null : mapSong(req, i);
  if (i.wrapperType === "collection") return mapAlbum(req, i);
  if (i.wrapperType === "artist") return mapArtist(i);
  return null;
}
async function getJson3(url, timeout = 15e3, tries = 3) {
  let last;
  for (let n = 0; n < tries; n++) {
    try {
      const r = await fetch(String(url), { headers: { Accept: "application/json", "User-Agent": UA15 }, signal: AbortSignal.timeout(timeout) });
      if (r.ok) return r.json();
      last = Object.assign(new Error(`Server sumber gagal (HTTP ${r.status})`), { response: { status: r.status } });
      if (r.status < 500 && r.status !== 429) throw last;
    } catch (e) {
      if (e === last && e.response.status < 500 && e.response.status !== 429) throw e;
      last = e?.response ? e : Object.assign(new Error("Server sumber tidak merespons, coba lagi"), { response: { status: 504 } });
    }
    await new Promise((ok10) => setTimeout(ok10, 400 * (n + 1)));
  }
  throw last;
}
async function lookup(id, entity, opt2 = {}) {
  const n = numericId(id);
  if (!n) throw bad("ID tidak valid (harus angka)");
  const u = new URL(LOOKUP_URL);
  u.searchParams.set("id", String(n));
  u.searchParams.set("country", country2(opt2.country));
  if (entity) u.searchParams.set("entity", entity);
  const l = Number(opt2.limit);
  if (Number.isFinite(l) && l > 0) u.searchParams.set("limit", String(Math.min(Math.floor(l), 200)));
  const j = await getJson3(u);
  if (!Array.isArray(j.results) || !j.results.length) throw notFound2("Data tidak ditemukan");
  return j.results;
}
async function getTrack(req, id, c) {
  const s = (await lookup(id, null, { country: c })).find((i) => i.wrapperType === "track");
  if (!s) throw notFound2("Track tidak ditemukan");
  return mapSong(req, s);
}
async function getAlbum(req, id, c) {
  const r = await lookup(id, "song", { country: c });
  const a = r.find((i) => i.wrapperType === "collection");
  if (!a) throw notFound2("Album tidak ditemukan");
  return { ...mapAlbum(req, a), tracks: r.filter((i) => i.wrapperType === "track").map((i) => mapSong(req, i)) };
}
async function getArtist(req, id, c, songLimit = 25) {
  const [albums, songs] = await Promise.all([lookup(id, "album", { country: c }), lookup(id, "song", { country: c, limit: songLimit || 25 })]);
  const a = albums.find((i) => i.wrapperType === "artist");
  if (!a) throw notFound2("Artist tidak ditemukan");
  return {
    ...mapArtist(a),
    albums: albums.filter((i) => i.wrapperType === "collection").map((i) => mapAlbum(req, i)),
    top_songs: songs.filter((i) => i.wrapperType === "track").map((i) => mapSong(req, i))
  };
}
function parseUrl(input) {
  let u;
  try {
    u = new URL(String(input || "").trim());
  } catch {
    throw bad("URL Apple Music tidak valid");
  }
  if (!/(^|\.)music\.apple\.com$/i.test(u.hostname)) throw bad("URL harus berasal dari music.apple.com");
  const parts = u.pathname.split("/").filter(Boolean);
  const c = parts.length && /^[a-z]{2}$/i.test(parts[0]) ? parts[0].toUpperCase() : void 0;
  const ti = u.searchParams.get("i");
  if (ti) {
    const id2 = numericId(ti);
    if (!id2) throw bad("ID track pada URL tidak valid");
    return { type: "song", id: id2, country: c };
  }
  if (parts.includes("playlist")) throw bad("URL playlist Apple Music belum didukung");
  const type = parts.includes("album") ? "album" : parts.includes("artist") ? "artist" : parts.includes("song") ? "song" : null;
  if (!type) throw bad("URL Apple Music tidak dikenali (gunakan link song / album / artist)");
  let id = null;
  for (let i = parts.length - 1; i >= 0; i--) if (/^(?:id)?\d+$/i.test(parts[i])) {
    id = numericId(parts[i]);
    break;
  }
  if (!id) throw bad("ID pada URL Apple Music tidak ditemukan");
  return { type, id, country: c };
}
async function lrclib(params) {
  const u = new URL(LYRICS_URL);
  for (const [k, v] of Object.entries(params)) if (v) u.searchParams.set(k, v);
  const j = await getJson3(u);
  return Array.isArray(j) ? j : [];
}
var search6 = wrap20(async (req, res) => {
  const query2 = q(req, "q", "query", "text");
  if (!query2) throw bad('Parameter "q" wajib diisi. Contoh: about you');
  const type = (q(req, "type") || "song").toLowerCase();
  const entities = { song: "song", track: "song", album: "album", artist: "musicArtist", all: "song,album,musicArtist" };
  if (!entities[type]) throw bad('Parameter "type" harus song, album, artist, atau all');
  const limit = Math.max(1, Math.min(Math.floor(Number(q(req, "limit")) || 10), 50));
  const c = country2(q(req, "country"));
  const u = new URL(SEARCH_URL);
  u.searchParams.set("term", query2);
  u.searchParams.set("media", "music");
  u.searchParams.set("entity", entities[type]);
  u.searchParams.set("limit", String(limit));
  u.searchParams.set("country", c);
  const j = await getJson3(u);
  const results = (Array.isArray(j.results) ? j.results : []).map((i) => mapItem(req, i)).filter(Boolean).slice(0, limit);
  return ok2(res, { query: query2, type, country: c, total: results.length, results }, results.length ? "Sukses" : "Tidak ada hasil");
});
var detail4 = wrap20(async (req, res) => {
  const url = q(req, "url", "link");
  if (!url) throw bad('Parameter "url" wajib diisi (link song / album / artist Apple Music)');
  const p = parseUrl(url);
  const c = q(req, "country") || p.country || "ID";
  const result = p.type === "song" ? await getTrack(req, p.id, c) : p.type === "album" ? await getAlbum(req, p.id, c) : await getArtist(req, p.id, c, q(req, "limit"));
  return ok2(res, result);
});
var track = wrap20(async (req, res) => {
  const id = q(req, "id", "track_id");
  if (!id) throw bad('Parameter "id" (Track ID) wajib diisi');
  return ok2(res, await getTrack(req, id, q(req, "country")));
});
var album = wrap20(async (req, res) => {
  const id = q(req, "id", "album_id");
  if (!id) throw bad('Parameter "id" (Album ID) wajib diisi');
  return ok2(res, await getAlbum(req, id, q(req, "country")));
});
var artist = wrap20(async (req, res) => {
  const id = q(req, "id", "artist_id");
  if (!id) throw bad('Parameter "id" (Artist ID) wajib diisi');
  return ok2(res, await getArtist(req, id, q(req, "country"), q(req, "limit")));
});
var lyrics = wrap20(async (req, res) => {
  const raw = q(req, "q", "query", "title");
  if (!raw) throw bad('Parameter "q" wajib diisi. Format: Judul - Artis (atau judul saja)');
  const parts = raw.split(/\s+[-–—]\s+/).map((s) => s.trim()).filter(Boolean);
  let title = raw, by = "", list4 = [];
  if (parts.length >= 2) {
    title = parts[0];
    by = parts.slice(1).join(" - ");
    list4 = await lrclib({ track_name: title, artist_name: by });
    if (!list4.length) list4 = await lrclib({ track_name: by, artist_name: title });
    if (!list4.length) list4 = await lrclib({ q: raw });
  } else list4 = await lrclib({ q: raw });
  const it = list4.find((e) => e?.syncedLyrics) || list4.find((e) => e?.plainLyrics) || list4[0];
  if (!it) throw notFound2("Lirik tidak ditemukan");
  return ok2(res, {
    id: it.id || null,
    title: it.trackName || title,
    artist: it.artistName || by,
    album: it.albumName || "",
    duration: it.duration || 0,
    instrumental: Boolean(it.instrumental),
    mode: it.syncedLyrics ? "synced" : it.plainLyrics ? "plain" : "instrumental",
    plain_lyrics: it.plainLyrics || "",
    synced_lyrics: it.syncedLyrics || ""
  });
});
var applemusicRoutes = {
  "applemusic": search6,
  "applemusic/detail": detail4,
  "applemusic/track": track,
  "applemusic/album": album,
  "applemusic/artist": artist,
  "applemusic/lyrics": lyrics
};

// router/tools/wink.ts
import crypto10 from "crypto";
import fs5 from "fs";
var SOURCE3 = "https://wink.ai/";
var BASE22 = "https://vesdk.meitu.com";
var SIGN_ID = "6363893335161044992";
var WEB_CLIENT_ID = "1189857476";
var UPLOAD_SIGN_ID = "6184556760494309377";
var VIDEO_TYPE = "vesdk-wink-video";
var PHOTO_TYPE = "vesdk-wink-photo";
var APP_VERSION = "3.22.5";
var UA33 = "okhttp/4.12.0";
var STRATEGY_HOSTS = ["https://strategy.app.meitudata.com/", "https://strategy-secondary.app.meituyun.com/"];
var SECRETS = { [SIGN_ID]: "Emgp*Euwy+$f8#bT", [UPLOAD_SIGN_ID]: "aTq3qEh_1ILmsPIt" };
var GID_CACHE = "/tmp/.ayaka_wink_gid";
var WAIT_MS = 45e3;
var MAX_INPUT = 50 * 1024 * 1024;
var MAX_B642 = 4 * 1024 * 1024;
var MODES2 = { hd: 1, superhd: 2, portrait: 3, uhd: 4 };
var FEATURES = {
  "quality-hd": { type: "2", media: "photo", title: "Quality HD", note: "upscale foto 2x", aliases: ["hd-photo", "upscale"] },
  "super-res": { type: "6", media: "photo", title: "Super resolution (foto)", params: { sr_mode: "1" }, gears: { "1080p": "1", "2k": "2", "4k": "3", "8k": "4" }, note: "gear: 1080p, 2k, 4k, 8k", aliases: ["super", "sr"] },
  "portrait-enhance": { type: "10", media: "photo", title: "Portrait enhance", aliases: ["portrait"] },
  "color-enhance": { type: "11", media: "photo", title: "Color boost", note: "hasil MP4 1 frame", aliases: ["color-boost", "vivid"] },
  "color-unify": { type: "12", media: "photo", title: "Color unify", note: "upscale ~3.3x + tone", aliases: ["white-balance"] },
  "night-enhance": { type: "14", media: "photo", title: "Night enhance", aliases: ["night"] },
  denoise: { type: "8", media: "photo", title: "Denoise", aliases: ["noise"] },
  "text-erase": { type: "15", media: "photo", title: "Hapus teks", aliases: ["remove-text"] },
  "concert-restore": { type: "73", media: "photo", title: "Concert restore" },
  "face-hd": { type: "90", media: "photo", title: "Face HD", note: "hasil MP4 singkat" },
  "head-wrap": { type: "91", media: "photo", title: "Head wrap" },
  "cinematic-photo": { type: "126", media: "photo", title: "Cinematic restore (foto)" },
  "de-gray": { type: "124", media: "photo", title: "De-gray color adjust", note: "upscale foto 2x" },
  "old-photo-restore": { type: "174", media: "photo", title: "Restorasi foto lama", aliases: ["old-photo", "restore"] },
  "night-enhance-video": { type: "13", media: "video", title: "Night enhance (video)", aliases: ["night-video"] },
  "super-res-video": { type: "4", media: "video", title: "Super resolution 1080P (video)", params: { sr_mode: "1" }, gears: { "1080p": "1" }, aliases: ["super-video"] },
  "frame-interpolation": { type: "3", media: "video", title: "Frame interpolation", aliases: ["frames", "interpolate"] },
  "color-enhance-video": { type: "9", media: "video", title: "Color boost (video)" },
  "watermark-erase": { type: "5", media: "video", title: "Hapus watermark (video)", aliases: ["remove-watermark"] },
  "expand-video": { type: "36", media: "video", title: "AI expand (video)", aliases: ["ai-expand"] },
  cutout: { type: "44", media: "video", title: "Video cutout", aliases: ["bg-remove"] }
};
var ALIASES = {};
for (const [k, f] of Object.entries(FEATURES)) for (const a of f.aliases || []) ALIASES[a] = k;
var LEVEL_POLLING = { "v1": 1, "v2": 11, "v3": 13, "v4": 54, "p1": 2, "p2": 12, "p3": 24 };
var err16 = (status, message) => Object.assign(new Error(message), { status });
var fail38 = (res, code, message) => res.status(code).json({ status: false, creator: CREATOR3, channel: CHANNEL3, source: SOURCE3, message });
var send7 = (res, result, message = "Sukses") => res.status(200).json({ status: true, creator: CREATOR3, channel: CHANNEL3, message, source: SOURCE3, result });
var wrap21 = (fn) => async (req, res) => {
  try {
    return await fn(req, res);
  } catch (e) {
    return fail38(res, Number(e?.status) || (e?.name === "TimeoutError" || e?.name === "AbortError" ? 504 : 502), e?.message || "Gagal memproses Wink AI");
  }
};
var sleep13 = (ms) => new Promise((r) => setTimeout(r, ms));
var randHex = (n) => crypto10.randomBytes(n).toString("hex");
var randomGid = () => String(Math.floor(1e9 + Math.random() * 9e9));
var parseJson2 = (t) => {
  try {
    return JSON.parse(t);
  } catch {
    return null;
  }
};
function md5NibbleSwapHex(buf) {
  let out = "";
  for (const b of crypto10.createHash("md5").update(buf).digest()) out += (b & 15).toString(16) + (b >> 4).toString(16);
  return out;
}
function pathOf(p) {
  if (p.startsWith("/v")) {
    const i = p.indexOf("/", 2);
    return i !== -1 ? p.slice(i + 1) : p;
  }
  return p.startsWith("/") ? p.slice(1) : p;
}
function sign2(urlPath, values, clientId) {
  const ts = String(Date.now());
  const parts = [Buffer.from(pathOf(urlPath))];
  for (const v of values.map(String).slice().sort()) parts.push(Buffer.from(v));
  parts.push(Buffer.from(SECRETS[clientId] || ""), Buffer.from(ts));
  return { sig: md5NibbleSwapHex(Buffer.concat(parts)), sigTime: ts, sigVersion: "1.2" };
}
var GID_APP_KEY = Buffer.from("844506C7C008CF1B", "hex");
var GID_RSA_PUB = crypto10.createPublicKey({
  key: Buffer.from("MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQCIG21isWaUasAwETI38MyRC6mSW4iibBzBD08Pco3Kz/4f+bP39zLT7NACtVtQ3C1L20g99r2OStlcPrzWs76GnjR6ypsMNh8SxWI4w72IEuyF4yoaQKHYNmiQDApM8IlkPIdEN8NptVLNkKk5XyVj/cP/KCzRy0Ig4qbak5VFgQIDAQAB", "base64"),
  format: "der",
  type: "spki"
});
var GID_HOSTS = ["https://gondar.meitustat.com", "https://gm.meiba.com", "https://gm.meitubase.com"];
function makeGuuid() {
  const u = crypto10.randomUUID();
  let c = 4294967295;
  for (const ch of Buffer.from(("tatstm01" + u).toLowerCase())) {
    c ^= ch;
    for (let i = 0; i < 8; i++) c = c >>> 1 ^ 3988292384 & -(c & 1);
  }
  return "a0" + ((c ^ 4294967295) >>> 0).toString(16) + "-" + u;
}
function gidPayload() {
  const empty = { imei: "", iccid: "", android_id: "", mac_addr: "", advertising_id: "", g_uuid: "", vaid: "", oaid: "", aaid: "", model: "", deviceInitTime: "" };
  return {
    gid: "",
    sdk_version: "7.12.11",
    old_info: empty,
    current_info: { ...empty, android_id: randHex(8), g_uuid: makeGuuid(), model: "Pixel 6", deviceInitTime: "0" },
    device_info: { device_model: "Pixel 6", brand: "Google", os_type: "Android", os_version: "14", carrier: "", network: "wifi", cpu_processor: "", cpu_abis: "[arm64-v8a]" },
    android_update_count: "",
    p_ver: 1,
    old_token: ""
  };
}
async function mintGid() {
  const aesKey = crypto10.randomBytes(16), aesIv = crypto10.randomBytes(16);
  const c = crypto10.createCipheriv("aes-128-cbc", aesKey, aesIv);
  const body = Buffer.concat([c.update(Buffer.from(JSON.stringify(gidPayload()))), c.final()]);
  const ts = Date.now();
  const forSign = Buffer.concat([Buffer.alloc(8), body]);
  forSign.writeBigUInt64BE(BigInt(ts), 0);
  const md5 = crypto10.createHash("md5").update(forSign).digest();
  const rsa = crypto10.publicEncrypt({ key: GID_RSA_PUB, padding: crypto10.constants.RSA_PKCS1_PADDING }, aesKey);
  const hdr = Buffer.alloc(2 + GID_APP_KEY.length + 8 + md5.length + aesIv.length + rsa.length);
  let o = 0;
  hdr.writeUInt16BE(1, o);
  o += 2;
  GID_APP_KEY.copy(hdr, o);
  o += GID_APP_KEY.length;
  hdr.writeBigUInt64BE(BigInt(ts), o);
  o += 8;
  md5.copy(hdr, o);
  o += md5.length;
  aesIv.copy(hdr, o);
  o += aesIv.length;
  rsa.copy(hdr, o);
  const head = Buffer.alloc(7);
  head.writeUInt8(4, 0);
  head.writeInt32BE(7 + hdr.length + body.length, 1);
  head.writeInt16BE(hdr.length, 5);
  const frame = Buffer.concat([head, hdr, body]);
  for (const h of GID_HOSTS) {
    try {
      const r = await fetch(h + "/refresh_gid", { method: "POST", headers: { "Content-Type": "text/plain" }, body: frame, signal: AbortSignal.timeout(8e3) });
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length < 8) continue;
      const total = buf.readInt32BE(0), s = buf.readInt16BE(4), state = buf.readInt16BE(6);
      if (state !== 1 && state !== 2) continue;
      const off = 8 + (s - 2);
      const d = crypto10.createDecipheriv("aes-128-cbc", aesKey, aesIv);
      const json = parseJson2(Buffer.concat([d.update(buf.subarray(off, off + (total - s - 6))), d.final()]).toString());
      if (json?.gid) return String(json.gid);
    } catch {
    }
  }
  return null;
}
var memGid = null;
async function getGid() {
  if (memGid) return memGid;
  try {
    const c = fs5.readFileSync(GID_CACHE, "utf8").trim();
    if (c) return memGid = c;
  } catch {
  }
  memGid = await mintGid() || randomGid();
  try {
    fs5.writeFileSync(GID_CACHE, memGid);
  } catch {
  }
  return memGid;
}
async function renewGid() {
  memGid = await mintGid() || randomGid();
  try {
    fs5.writeFileSync(GID_CACHE, memGid);
  } catch {
  }
  return memGid;
}
async function api2(method, urlPath, extra, gid) {
  const m = /* @__PURE__ */ new Map([
    ["client_id", WEB_CLIENT_ID],
    ["version", APP_VERSION],
    ["vesdk_version", "7.11.4"],
    ["client_language", "zh_CN"],
    ["client_os", "14"],
    ["client_model", "Pixel 6"],
    ["client_network", "wifi"],
    ["client_channel_id", "official"],
    ["invoke_from", "1"],
    ["gid", gid],
    ["client_timestamp", String(Date.now())]
  ]);
  for (const [k, v] of extra) m.set(k, v);
  const params = [...m.entries()];
  const { sig, sigTime, sigVersion } = sign2(urlPath, params.map(([, v]) => v), SIGN_ID);
  const qs = new URLSearchParams([...params, ["sig", sig], ["sigTime", sigTime], ["sigVersion", sigVersion]]).toString();
  const headers3 = { "User-Agent": UA33, "MT-User-Agent": `mtxx-${APP_VERSION}-Pixel 6-android-14 VESDK/7.11.4 ${UA33}`, Accept: "application/json" };
  const init = { method, headers: headers3, signal: AbortSignal.timeout(2e4) };
  if (method === "POST") {
    headers3["Content-Type"] = "application/x-www-form-urlencoded";
    init.body = qs;
  }
  const r = await fetch(`${BASE22}/${urlPath.replace(/^\//, "")}${method === "GET" ? `?${qs}` : ""}`, init);
  const text2 = await r.text();
  return { status: r.status, body: text2, json: parseJson2(text2) || { meta: { code: -1, error: text2.slice(0, 200) } } };
}
function jpegSize(b) {
  if (b.length < 4 || b[0] !== 255 || b[1] !== 216) return null;
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 255) {
      i++;
      continue;
    }
    const mk = b[i + 1];
    if (mk === 216 || mk === 1 || mk >= 208 && mk <= 215) {
      i += 2;
      continue;
    }
    const len = b.readUInt16BE(i + 2);
    if (mk >= 192 && mk <= 207 && mk !== 196 && mk !== 200 && mk !== 204) return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
    if (mk === 218 || mk === 217) break;
    i += 2 + len;
  }
  return null;
}
var pngSize = (b) => b.length >= 24 && b.readUInt32BE(0) === 2303741511 ? { width: b.readUInt32BE(16), height: b.readUInt32BE(20) } : null;
function webpSize(b) {
  if (b.length < 30 || b.toString("ascii", 0, 4) !== "RIFF" || b.toString("ascii", 8, 12) !== "WEBP") return null;
  const t = b.toString("ascii", 12, 16);
  if (t === "VP8X") return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
  if (t === "VP8 ") return { width: b.readUInt16LE(26) & 16383, height: b.readUInt16LE(28) & 16383 };
  if (t === "VP8L") {
    const v = b.readUInt32LE(21);
    return { width: (v & 16383) + 1, height: (v >> 14 & 16383) + 1 };
  }
  return null;
}
function box(b, pos, end) {
  if (pos + 8 > end) return null;
  let size = b.readUInt32BE(pos);
  const type = b.toString("ascii", pos + 4, pos + 8);
  let header = 8;
  if (size === 1) {
    if (pos + 16 > end) return null;
    size = Number(b.readBigUInt64BE(pos + 8));
    header = 16;
  } else if (size === 0) size = end - pos;
  if (size < header || pos + size > end) return null;
  return { type, start: pos, header, end: pos + size };
}
function parseMp4(b) {
  const root = box(b, 0, b.length);
  if (!root || root.type !== "ftyp") return null;
  const info4 = { timescale: 0, duration: 0, tracks: [] };
  const containers = /* @__PURE__ */ new Set(["moov", "trak", "mdia", "minf", "stbl", "edts", "dinf", "udta"]);
  const walk = (start, end) => {
    let pos = start;
    while (pos + 8 <= end) {
      const x = box(b, pos, end);
      if (!x) break;
      const bd = x.start + x.header;
      const tr = info4.tracks[info4.tracks.length - 1];
      try {
        if (x.type === "mvhd") {
          const v1 = b[bd] === 1;
          info4.timescale = b.readUInt32BE(bd + (v1 ? 20 : 12));
          info4.duration = v1 ? Number(b.readBigUInt64BE(bd + 24)) : b.readUInt32BE(bd + 16);
        } else if (x.type === "tkhd") {
          const off = b[bd] === 1 ? 88 : 76;
          info4.tracks.push({ width: Math.round(b.readUInt32BE(bd + off) / 65536), height: Math.round(b.readUInt32BE(bd + off + 4) / 65536) });
        } else if (x.type === "hdlr" && tr) tr.handler = b.toString("ascii", bd + 8, bd + 12);
        else if (x.type === "mdhd" && tr) tr.timescale = b.readUInt32BE(bd + (b[bd] === 1 ? 20 : 12));
        else if (x.type === "stts" && tr && b.readUInt32BE(bd + 4) > 0) tr.delta = b.readUInt32BE(bd + 12);
        else if (x.type === "stsz" && tr) tr.frames = b.readUInt32BE(bd + 8);
      } catch {
      }
      if (containers.has(x.type)) walk(bd, x.end);
      pos = x.end;
    }
  };
  walk(root.end, b.length);
  const v = info4.tracks.find((t) => t.handler === "vide");
  if (!v) return null;
  const duration = info4.timescale > 0 ? Math.round(info4.duration / info4.timescale * 1e3) : 0;
  let fps = 0;
  if (v.timescale > 0 && v.delta > 0) fps = v.timescale / v.delta;
  else if (v.frames > 0 && duration > 0) fps = v.frames / (duration / 1e3);
  return { width: v.width, height: v.height, duration, fps: Math.round(fps * 1e3) / 1e3, frames: v.frames || 0 };
}
function inspectMedia(b) {
  const jpg = jpegSize(b), png2 = jpg ? null : pngSize(b), webp = jpg || png2 ? null : webpSize(b);
  const s = jpg || png2 || webp;
  if (s) return { kind: "photo", mime: jpg ? "image/jpeg" : png2 ? "image/png" : "image/webp", ext: jpg ? "jpg" : png2 ? "png" : "webp", ...s, size: b.length };
  const mp4 = parseMp4(b);
  if (mp4) return { kind: "video", mime: "video/mp4", ext: "mp4", ...mp4, size: b.length };
  return null;
}
async function upload2(data, info4) {
  const type = info4.kind === "video" ? VIDEO_TYPE : PHOTO_TYPE;
  const params = [["app", "vesdk"], ["type", type], ["count", "1"], ["version", "1.2.0.9"], ["app_version", APP_VERSION], ["support_s3_upload", "true"], ["suffix", info4.ext], ["platform", "android"]];
  const { sig, sigTime, sigVersion } = sign2("upload/policy", params.map(([, v]) => v), UPLOAD_SIGN_ID);
  const qs = new URLSearchParams([...params, ["sig", sig], ["sigTime", sigTime], ["sigVersion", sigVersion]]).toString();
  let policy = null, lastErr = "";
  for (const h of STRATEGY_HOSTS) {
    try {
      const r = await fetch(h + "upload/policy?" + qs, { headers: { "User-Agent": UA33 }, signal: AbortSignal.timeout(15e3) });
      const t = await r.text();
      const j = parseJson2(t);
      if (Array.isArray(j) && j[0]) {
        policy = j[0];
        break;
      }
      lastErr = t.slice(0, 200);
    } catch (e) {
      lastErr = e?.message || String(e);
    }
  }
  if (!policy) throw err16(502, "Gagal meminta izin upload Wink: " + lastErr);
  const filename = `ayaka.${info4.ext}`;
  if ((policy.order || ["qiniu"]).includes("qiniu") && policy.qiniu) {
    const qi = policy.qiniu;
    const boundary = "----ayaka" + randHex(12);
    const body = Buffer.concat([
      Buffer.from(`--${boundary}\r
Content-Disposition: form-data; name="token"\r
\r
${qi.token}\r
--${boundary}\r
Content-Disposition: form-data; name="key"\r
\r
${qi.key}\r
`),
      Buffer.from(`--${boundary}\r
Content-Disposition: form-data; name="file"; filename="${filename}"\r
Content-Type: ${info4.mime}\r
\r
`),
      data,
      Buffer.from(`\r
--${boundary}--\r
`)
    ]);
    const r = await fetch((qi.url || "https://up-qagw.meitudata.com") + "/", { method: "POST", headers: { "Content-Type": `multipart/form-data; boundary=${boundary}`, "User-Agent": UA33 }, body, signal: AbortSignal.timeout(3e4) });
    const t = await r.text();
    const j = parseJson2(t);
    if (j?.url) return j.url;
    throw err16(502, "Upload ke Wink gagal: " + t.slice(0, 200));
  }
  const oss = policy.oss;
  if (oss?.credentials) {
    const date = (/* @__PURE__ */ new Date()).toISOString().replace(/[-:]|\.\d{3}/g, "");
    const dateShort = date.slice(0, 8);
    const host = String(oss.url || "https://upload.meitudata.com").replace(/^https?:\/\//, "");
    const md5 = crypto10.createHash("md5").update(data).digest("base64");
    const scope = `${dateShort}/${oss.region}/oss/aliyun_v4_request`;
    const canonical = ["PUT", "/" + oss.key, "", `content-md5:${md5}
host:${host}
x-oss-date:${date}
x-oss-security-token:${oss.credentials.session_token}
`, "content-md5;host;x-oss-date;x-oss-security-token", crypto10.createHash("sha256").update(data).digest("hex")].join("\n");
    const toSign = ["OSS4-HMAC-SHA256", date, scope, crypto10.createHash("sha256").update(canonical).digest("hex")].join("\n");
    const hmac = (k, s) => crypto10.createHmac("sha256", k).update(s).digest();
    const key = hmac(hmac(hmac(hmac("aliyun_v4" + oss.credentials.secret_key, dateShort), oss.region), "oss"), "aliyun_v4_request");
    const signature = crypto10.createHmac("sha256", key).update(toSign).digest("hex");
    const r = await fetch(`https://${host}/${oss.key}`, {
      method: "PUT",
      body: data,
      signal: AbortSignal.timeout(3e4),
      headers: { "Content-MD5": md5, "x-oss-date": date, "x-oss-security-token": oss.credentials.session_token, "x-oss-content-sha256": "UNSIGNED-PAYLOAD", Authorization: `OSS4-HMAC-SHA256 Credential=${oss.credentials.access_key}/${scope}, Signature=${signature}` }
    });
    if (r.ok) return oss.access_url || `https://${host}/${oss.key}`;
    throw err16(502, "Upload ke Wink gagal: HTTP " + r.status);
  }
  throw err16(502, "Provider upload Wink tidak tersedia");
}
function buildDelivery(src, info4, feature, level) {
  const base = { source_url: src, media_info: "{}", j420_trans: "0" };
  if (feature) {
    const f = { type: feature.type, ...base, width: String(info4.width || 0), height: String(info4.height || 0), size: String(info4.size || 0) };
    if (feature.media === "video") Object.assign(f, { duration: String(info4.duration || 0), fps: String(info4.fps || 0), frames: String(info4.frames || 0), orientation_tag: "0" });
    return Object.assign(f, feature.params || {});
  }
  const video = info4.kind === "video";
  const key = LEVEL_POLLING[(video ? "v" : "p") + level];
  const p = {};
  if (!video && [1, 2, 3].includes(level)) p.return_ext = 1;
  return {
    type: video ? "22" : "23",
    ...base,
    quality_ai_params: JSON.stringify(key != null ? { [String(key)]: p } : {}),
    ext_params: JSON.stringify({ operationList: [{ type: 1, level }] })
  };
}
async function deliver(fields) {
  let gid = await getGid();
  for (let i = 0; i < 5; i++) {
    const d = await api2("POST", "/meitu_ai/delivery", Object.entries(fields), gid);
    const code = d.json?.meta?.code;
    if (d.status === 200 && code === 0) {
      const msgId = d.json?.response?.msg_id || d.json?.response?.msgId;
      if (!msgId) throw err16(502, "Server Wink tidak mengembalikan msg_id");
      return { msgId: String(msgId), gid };
    }
    if (code === 1999) {
      gid = i === 0 ? await renewGid() : randomGid();
      await sleep13(800 + i * 700);
      continue;
    }
    throw err16(502, `Task Wink ditolak: ${d.json?.meta?.error || d.json?.meta?.msg || "HTTP " + d.status}`);
  }
  throw err16(503, "Antrean Wink sedang penuh, coba lagi beberapa saat lagi");
}
async function query(msgId, gid) {
  const r = (await api2("GET", "/meitu_ai/query", [["msg_id", msgId], ["invoke_from", "1"]], gid)).json?.response || {};
  if (r.media_info_list?.length && r.error_code === 0) return { state: "done", item: r.media_info_list[0], r };
  if (r.error_code && r.error_code !== 0 && r.error_code !== 29901) return { state: "failed", r };
  return { state: r.error_code === 29901 ? "queued" : "processing", r };
}
var progressUrl = (req, msgId) => `${req.baseUrl || "https://ayakasync-am.my.id/api/v1"}/tools/wink-progress?msg_id=${encodeURIComponent(msgId)}${req.apiKey ? `&apikey=${encodeURIComponent(req.apiKey)}` : ""}`;
function doneResult(req, item, extra) {
  const url = String(item.media_data || "");
  if (!/^https?:\/\//i.test(url)) throw err16(502, "Hasil Wink tidak berisi URL media");
  const p = item.media_profiles || {};
  return { ...extra, state: "done", width: p.media_data_width ?? null, height: p.media_data_height ?? null, size: p.media_data_size ?? null, url: proxy(req, url, void 0, `wink_${extra.mode || "result"}.${(url.split("?")[0].match(/\.([a-z0-9]{2,5})$/i) || [, "jpg"])[1].toLowerCase()}`), urlOriginal: url };
}
async function readInput2(req) {
  const url = q(req, "url", "link");
  let buf;
  if (url) {
    if (!/^https?:\/\//i.test(url)) throw err16(400, "Parameter 'url' harus diawali http:// atau https://");
    const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" }, redirect: "follow", signal: AbortSignal.timeout(2e4) });
    if (!r.ok) throw err16(400, `Gagal mengambil file dari URL (HTTP ${r.status})`);
    if (Number(r.headers.get("content-length") || 0) > MAX_INPUT) throw err16(400, "File maksimal 50 MB");
    buf = Buffer.from(await r.arrayBuffer());
  } else {
    const raw = q(req, "image", "file", "base64");
    if (!raw) throw err16(400, "Parameter 'url' (link foto/video) wajib diisi, atau kirim POST { image: base64 }");
    const m = raw.match(/^data:[^;]+;base64,(.*)$/s);
    buf = Buffer.from(m ? m[1] : raw, "base64");
    if (buf.length > MAX_B642) throw err16(400, "File base64 maksimal 4 MB, untuk file besar gunakan parameter url");
  }
  if (buf.length > MAX_INPUT) throw err16(400, "File maksimal 50 MB");
  const info4 = inspectMedia(buf);
  if (!info4) throw err16(400, "File harus foto JPG/PNG/WEBP atau video MP4");
  return { buf, info: info4 };
}
function resolveFeature(req) {
  const name = q(req, "feature", "fitur").toLowerCase();
  if (!name) return null;
  const key = ALIASES[name] || name;
  const f = FEATURES[key];
  if (!f) throw err16(400, `Feature "${name}" tidak dikenal. Lihat daftar di /tools/wink-features`);
  const out = { key, ...f, params: { ...f.params || {} } };
  const gear = q(req, "gear").toLowerCase();
  if (gear) {
    if (!f.gears) throw err16(400, `Feature "${key}" tidak punya gear`);
    if (!f.gears[gear]) throw err16(400, `Gear "${gear}" tidak dikenal (pilihan: ${Object.keys(f.gears).join(", ")})`);
    out.params.sr_mode = f.gears[gear];
  }
  return out;
}
var wink = wrap21(async (req, res) => {
  let feature = resolveFeature(req);
  const mode = (q(req, "mode") || "uhd").toLowerCase();
  if (!feature && MODES2[mode] == null) throw err16(400, `Parameter 'mode' harus salah satu: ${Object.keys(MODES2).join(", ")}`);
  const { buf, info: info4 } = await readInput2(req);
  const video = info4.kind === "video";
  if (feature && feature.media !== info4.kind) throw err16(400, `Feature "${feature.key}" khusus ${feature.media === "video" ? "video" : "foto"}, tapi file yang dikirim ${video ? "video" : "foto"}`);
  let level = MODES2[mode] ?? 1;
  if (!feature && !video && level === 4) {
    const g = q(req, "gear").toLowerCase() || "4k";
    const sr = FEATURES["super-res"];
    if (!sr.gears[g]) throw err16(400, `Gear "${g}" tidak dikenal (pilihan: ${Object.keys(sr.gears).join(", ")})`);
    feature = { key: "super-res", ...sr, params: { sr_mode: sr.gears[g] } };
  }
  const label = feature ? feature.key : mode;
  const src = await upload2(buf, info4);
  const { msgId, gid } = await deliver(buildDelivery(src, info4, feature, level));
  const meta3 = { mode: label, media: info4.kind, input: { width: info4.width, height: info4.height, size: info4.size }, msg_id: msgId };
  const deadline = Date.now() + WAIT_MS;
  while (Date.now() < deadline) {
    await sleep13(3e3);
    const s = await query(msgId, gid);
    if (s.state === "done") return send7(res, doneResult(req, s.item, meta3));
    if (s.state === "failed") throw err16(502, `Task Wink gagal: ${s.r.error_code} ${s.r.error_msg || ""}`.trim());
  }
  return send7(res, { ...meta3, state: "processing", progress: progressUrl(req, `${msgId}.${gid}`) }, "Masih diproses, cek hasilnya lewat link progress");
});
var winkProgress = wrap21(async (req, res) => {
  const raw = q(req, "msg_id", "id");
  if (!raw) throw err16(400, "Parameter 'msg_id' wajib diisi (dari hasil /tools/wink)");
  const i = raw.lastIndexOf(".");
  const msgId = i > 0 ? raw.slice(0, i) : raw;
  const gid = i > 0 ? raw.slice(i + 1) : await getGid();
  const s = await query(msgId, gid);
  if (s.state === "done") return send7(res, doneResult(req, s.item, { msg_id: raw }));
  if (s.state === "failed") throw err16(502, `Task Wink gagal: ${s.r.error_code} ${s.r.error_msg || ""}`.trim());
  return send7(res, { msg_id: raw, state: s.state, progress: progressUrl(req, raw) }, s.state === "queued" ? "Masih antre" : "Masih diproses");
});
var winkFeatures = wrap21(async (_req, res) => send7(res, {
  modes: { uhd: "AI UHD (video) / Super Resolution 4K (foto)", hd: "HD", superhd: "Super HD", portrait: "Portrait" },
  features: Object.entries(FEATURES).map(([key, f]) => ({ key, media: f.media, title: f.title, note: f.note || "", gears: f.gears ? Object.keys(f.gears) : [], aliases: f.aliases || [] }))
}));
var winkRoutes = { "wink": wink, "wink-progress": winkProgress, "wink-features": winkFeatures };

// router/download/_capcut_lib.ts
import { createHash } from "node:crypto";
var APP = "CapCut";
var WEB_APP_ID = 348188;
var WEB2 = "https://www.capcut.com";
var EDIT_API = "https://edit-api-sg.capcut.com";
var EDIT_API_US = "https://web-edit-us-ttp2.us.capcut.com";
var FEED_API = "https://feed-api.capcutapi.com";
var PASSPORT_WEB_QUERY = `aid=${WEB_APP_ID}&account_sdk_source=web&sdk_version=2.1.10-tiktok`;
var UA34 = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 AyakaSync/1.0";
var NOT_LIVE_REASONS = {
  renderTemplate: "cloud render with one replaced own-photo slot is only live for free templates (biz_vip_pay 0) with a caller-supplied SG-stack session; this template is Pro/premium or its premium status is unknown, so nothing was uploaded, no draft was saved and no render task was submitted",
  saveDraft: "saving a draft with one replaced own-photo slot is only live for free templates (biz_vip_pay 0) with a caller-supplied SG-stack session; this template is Pro/premium or its premium status is unknown, so no assets were synced and no draft was saved",
  downloadTemplateNoWatermark: "the clean origin video and editable template package are only served anonymously for free templates (biz_vip_pay 0); this template is Pro/premium or its premium status is unknown, so the no-watermark download is not live for it and no origin file was fetched",
  templatePackage: "the editable template package and draft are only served anonymously for free templates (biz_vip_pay 0); this template is Pro/premium or its premium status is unknown, so the package is not live for it and no package file was fetched",
  searchCreatorByUsername: "username search answers anonymously with an empty user list on both the web and app planes and the profile slug route only accepts the opaque public_id, so creators are reachable by public_id or numeric uid only"
};
var fail39 = (code, message, extra = {}) => {
  throw Object.assign(new Error(message), { code, ...extra });
};
var prune = (value) => Array.isArray(value) ? value.map(prune) : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, prune(item)]).filter(([, item]) => item !== void 0 && item !== null && item !== "" && !(Array.isArray(item) && !item.length))) : value;
var int = (value) => Number.isFinite(Number(value)) && value !== "" && value !== null && value !== void 0 ? Number(value) : void 0;
var positiveInt = (value) => {
  const parsed = int(value);
  return parsed > 0 ? parsed : void 0;
};
var iso = (epoch) => Number(epoch) > 0 ? new Date(Number(epoch) * 1e3).toISOString() : void 0;
var clamp2 = (value, fallback, min, max) => Math.min(max, Math.max(min, Math.trunc(Number(value)) || fallback));
var cleanText2 = (value) => typeof value === "string" ? value.trim() || void 0 : void 0;
var detailUrl = (id) => `${WEB2}/template-detail/${id}`;
var requireTemplateId = (value) => {
  const id = String(value ?? "").trim();
  if (!/^\d{10,}$/.test(id)) fail39("CAPCUT_INVALID_INPUT", "template id must be a numeric CapCut template id");
  return id;
};
var parseBigIds = (text2) => JSON.parse(text2.replace(/"(id|uid|web_uid|template_id|music_id|vid|pageID|pageId|package_id|task_id|asset_id|entry_id|file_id)":(\d{15,})/g, '"$1":"$2"'));
async function request2(url, options2 = {}) {
  let response;
  try {
    response = await fetch(url, { ...options2, headers: { "user-agent": UA34, ...options2.headers || {} }, signal: AbortSignal.timeout(3e4) });
  } catch (error) {
    fail39("CAPCUT_NETWORK_ERROR", `Request failed for ${new URL(url).hostname}: ${error.message}`);
  }
  if (response.status === 429) fail39("CAPCUT_RATE_LIMITED", `${new URL(url).hostname} returned HTTP 429; stop and back off before retrying`);
  return response;
}
async function getText2(url) {
  const response = await request2(url, { headers: { accept: "text/html" } });
  const text2 = await response.text();
  if (response.status === 404) fail39("CAPCUT_NOT_FOUND", `${new URL(url).pathname} returned HTTP 404`);
  if (!response.ok) fail39("CAPCUT_API_ERROR", `${new URL(url).hostname} returned HTTP ${response.status}`);
  return text2;
}
async function postJson2(url, body, headers3 = {}) {
  const response = await request2(url, { method: "POST", headers: { accept: "application/json", "content-type": "application/json", ...headers3 }, body: typeof body === "string" ? body : JSON.stringify(body) });
  const text2 = await response.text();
  if (!response.ok) fail39("CAPCUT_API_ERROR", `${new URL(url).hostname} returned HTTP ${response.status}: ${text2.slice(0, 120)}`);
  try {
    return parseBigIds(text2);
  } catch {
    fail39("CAPCUT_PARSE_ERROR", `${new URL(url).hostname} returned non-JSON`);
  }
}
function routerData(html2) {
  const match = html2.match(/id="__MODERN_ROUTER_DATA__"[^>]*>(\{[\s\S]*?\})<\/script>/);
  if (!match) fail39("CAPCUT_PARSE_ERROR", "CapCut SSR page carried no __MODERN_ROUTER_DATA__ block");
  try {
    return JSON.parse(match[1]);
  } catch {
    fail39("CAPCUT_PARSE_ERROR", "CapCut SSR router data was not valid JSON");
  }
}
var findKey = (value, key) => {
  if (!value || typeof value !== "object") return void 0;
  if (value[key] !== void 0 && value[key] !== null) return value[key];
  for (const item of Object.values(value)) {
    const found = findKey(item, key);
    if (found !== void 0) return found;
  }
  return void 0;
};
function templateItem(item) {
  const structured = item.structuredData || item.structured_data || {};
  const creator = structured.creator || {};
  const id = String(item.templateId || item.template_id || item.id || "");
  return prune({
    id: id || void 0,
    title: cleanText2(item.title),
    description: cleanText2(item.titleDesc || item.title_desc || item.desc),
    url: id ? detailUrl(id) : void 0,
    useCount: int(item.useCount ?? item.use_count ?? item.usageAmount ?? item.usage_amount),
    likeCount: int(item.likeCount ?? item.like_count ?? item.likeAmount),
    commentCount: int(item.commentCount ?? item.comment_count ?? item.commentAmount),
    playCount: int(item.playAmount ?? item.play_amount),
    durationMs: positiveInt(item.templateDuration ?? item.template_duration ?? item.duration),
    slotCount: positiveInt(structured.clipsCount ?? item.segmentAmount ?? item.fragment_count),
    aspectRatio: cleanText2(structured.aspectRatio || item.videoRatio || item.video_ratio),
    coverWidth: positiveInt(item.coverWidth ?? item.cover_width),
    coverHeight: positiveInt(item.coverHeight ?? item.cover_height),
    coverUrl: cleanText2(item.coverUrl || item.cover_url),
    previewUrl: cleanText2(item.videoUrl || item.video_url),
    previewWatermark: "CapCut logo burned into the public preview video",
    uploadedAt: iso(structured.uploadDate || item.createTime || item.create_time),
    creatorName: cleanText2(creator.name || item.author?.name)
  });
}
function kepItem(item, keyword) {
  const mapped = templateItem(item);
  const tokens = String(keyword || "").toLowerCase().split(/[^a-z0-9]+/).filter((token) => token.length > 2);
  const haystack = `${mapped.title || ""} ${mapped.description || ""}`.toLowerCase();
  return prune({ ...mapped, keywordMatched: tokens.length ? tokens.some((token) => haystack.includes(token)) : void 0 });
}
function relevance(templates) {
  const keywordMatchedCount = templates.filter((item) => item.keywordMatched).length;
  const relevanceNote = !templates.length ? void 0 : keywordMatchedCount === 0 ? "no returned title or hashtag matched the keyword; CapCut falls back to a trending list for unknown keywords, so treat this as trending, not search results" : keywordMatchedCount * 2 < templates.length ? `only ${keywordMatchedCount} of ${templates.length} returned titles or hashtags matched the keyword; CapCut search is semantic/trending-mixed, not strict keyword search, so check keywordMatched per item` : void 0;
  return prune({ keywordMatchedCount, relevanceNote });
}
async function categories() {
  const data = routerData(await getText2(`${WEB2}/template`));
  const shelves = findKey(data, "videoTemplateLists") || [];
  return prune({
    source: `${WEB2}/template`,
    categories: shelves.map((shelf) => prune({ id: shelf.tagId, name: cleanText2(shelf.tagName), url: shelf.href || `${WEB2}/template/${shelf.tagId}` }))
  });
}
async function categoryTemplates(tag, options2 = {}) {
  const slug = String(tag || "").trim().replace(/^\/+|\/+$/g, "");
  if (!/^[a-z0-9][a-z0-9/-]*$/i.test(slug)) fail39("CAPCUT_INVALID_INPUT", "category tag must be a CapCut template tag slug such as anniversary");
  const page2 = clamp2(options2.page, 1, 1, 1e3);
  const data = routerData(await getText2(`${WEB2}/template/${slug}${page2 > 1 ? `?page=${page2}` : ""}`));
  const resolved = findKey(data, "videoTemplateListResolved");
  const list4 = resolved?.data?.videoTemplates || [];
  const childPages = findKey(data, "childPages") || [];
  return prune({
    category: slug,
    page: page2,
    hasMore: resolved?.data?.hasMore,
    childCategories: childPages.map((child) => prune({ name: cleanText2(child.keyword), url: child.canonicalPath ? `${WEB2}${child.canonicalPath}` : void 0 })),
    templates: list4.map((item) => templateItem(item))
  });
}
async function home2() {
  const [shelves, trending] = await Promise.all([categories(), categoryTemplates("editors-pick")]);
  return prune({ source: `${WEB2}/template`, categories: shelves.categories, trending: trending.templates, trendingHasMore: trending.hasMore });
}
async function kepPost(path5, body) {
  const data = await postJson2(`${WEB2}${path5}?app_id=${WEB_APP_ID}`, body);
  if (data.status !== void 0 && Number(data.status) !== 1e3) fail39("CAPCUT_API_ERROR", `CapCut KEP ${path5} returned status ${data.status}`);
  return data.data || {};
}
async function relatedTemplates(templateId) {
  const id = requireTemplateId(templateId);
  const data = await kepPost("/kep/api/getTemplateRelatedKep", { templateId: id });
  return prune({
    templateId: id,
    relatedKeywordPages: (data.pageInfoList || []).map((page2) => prune({
      pageId: String(page2.pageID || page2.pageId || "") || void 0,
      keyword: cleanText2(page2.keyword),
      url: page2.canonicalPath ? `${WEB2}${page2.canonicalPath}` : void 0
    }))
  });
}
async function searchTemplates(keyword, options2 = {}) {
  const query2 = cleanText2(keyword);
  if (!query2) fail39("CAPCUT_INVALID_INPUT", "keyword is required");
  const regionCode = cleanText2(options2.regionCode) || "US";
  const language = cleanText2(options2.language) || "en";
  const cursor = String(options2.cursor ?? "0");
  let pageId = cleanText2(options2.pageId);
  if (!pageId) {
    const seed = await kepPost("/kep/api/getSimilarTemplates", { keyword: query2, tabs: ["video"], size: 1, regionCode, language });
    const seedId = seed.videoTemplateList?.videoTemplates?.[0]?.templateId;
    if (seedId) pageId = (await relatedTemplates(seedId)).relatedKeywordPages?.[0]?.pageId;
  }
  if (!pageId) fail39("CAPCUT_API_ERROR", "CapCut KEP search could not harvest a valid pageID for this keyword");
  const data = await kepPost("/kep/api/getKepTemplateList", {
    appID: WEB_APP_ID,
    pageID: pageId,
    regionCode,
    language,
    locale: cleanText2(options2.locale) || "en-US",
    keyword: query2,
    reqSource: 1,
    selectedConditions: [],
    cursor,
    normalizedKeyword: query2.toLowerCase().replace(/[^a-z0-9]+/g, "-")
  });
  const templates = (data.videoTemplates || []).map((item) => kepItem(item, query2));
  return prune({
    keyword: query2,
    pageId,
    cursor,
    nextCursor: data.nextCursor !== void 0 ? String(data.nextCursor) : void 0,
    hasMore: data.hasMore,
    ...relevance(templates),
    recommendPages: (data.recommendPages || []).map((page2) => prune({
      pageId: String(page2.pageID || page2.pageId || "") || void 0,
      keyword: cleanText2(page2.keyword),
      url: page2.canonicalPath ? `${WEB2}${page2.canonicalPath}` : void 0
    })),
    templates
  });
}
async function similarTemplates(keyword, options2 = {}) {
  const query2 = cleanText2(keyword);
  if (!query2) fail39("CAPCUT_INVALID_INPUT", "keyword is required");
  const data = await postJson2(`${WEB2}/template-detail/api/similar-templates?app_id=${WEB_APP_ID}`, {
    template_id: options2.templateId ? requireTemplateId(options2.templateId) : "",
    region_code: (cleanText2(options2.regionCode) || "us").toLowerCase(),
    keyword: query2,
    tabs: "video",
    language: cleanText2(options2.language) || "en",
    cursor: String(options2.cursor ?? ""),
    size: clamp2(options2.size, 10, 1, 50)
  });
  const list4 = data.data?.video_template_list?.video_template_list || [];
  const templates = list4.map((item) => kepItem(item, query2));
  return prune({
    keyword: query2,
    hasMore: data.data?.video_template_list?.has_more,
    ...relevance(templates),
    templates
  });
}
async function resolveTemplateId(input) {
  const value = String(input ?? "").trim();
  if (/^\d{10,}$/.test(value)) return value;
  const inUrl = value.match(/template-detail\/(?:[^/?#]+\/)?(\d{10,})/) || value.match(/[?&]template_id=(\d{10,})/);
  if (inUrl) return inUrl[1];
  if (/^https:\/\/(www\.)?capcut\.com\/(tv2|t)\//.test(value)) {
    const response = await request2(value, { redirect: "manual", headers: { accept: "text/html" } });
    const location2 = response.headers.get("location") || "";
    const resolved = location2.match(/template-detail\/(?:[^/?#]+\/)?(\d{10,})/) || location2.match(/[?&]template_id=(\d{10,})/);
    if (resolved) return resolved[1];
    fail39("CAPCUT_NOT_FOUND", "CapCut share link did not resolve to a template id");
  }
  fail39("CAPCUT_INVALID_INPUT", "template id, template-detail URL, or capcut.com/tv2 share link is required");
}
async function templateDetail(input) {
  const id = await resolveTemplateId(input);
  const data = routerData(await getText2(detailUrl(id)));
  const detail6 = findKey(data, "templateDetail");
  if (!detail6 || String(detail6.templateId || "") !== id || !cleanText2(detail6.title)) {
    fail39("CAPCUT_NOT_FOUND", `CapCut template ${id} was not found or is region-locked`);
  }
  const recommend2 = findKey(data, "recommendList") || [];
  return prune({
    id,
    title: cleanText2(detail6.title),
    description: cleanText2(detail6.desc),
    url: detailUrl(id),
    deepLink: `capcut://template/detail?template_id=${id}`,
    useTemplateUrl: `${WEB2}/login?redirect_url=${encodeURIComponent(`/editor-template?create_id=${id}&enter_from=main_btn`)}`,
    useCount: int(detail6.usageAmount),
    likeCount: int(detail6.likeAmount),
    playCount: int(detail6.playAmount),
    commentCount: int(detail6.commentAmount),
    slotCount: int(detail6.segmentAmount),
    durationMs: int(detail6.templateDuration),
    aspectRatio: cleanText2(detail6.videoRatio),
    videoWidth: int(detail6.videoWidth),
    videoHeight: int(detail6.videoHeight),
    coverUrl: cleanText2(detail6.coverUrl),
    previewUrl: cleanText2(detail6.videoUrl),
    previewWatermark: "CapCut logo burned into the public preview video",
    capabilities: detail6.capabilityName || [],
    language: cleanText2(detail6.ugcLang),
    createdAt: iso(detail6.createTime),
    creator: prune({
      name: cleanText2(detail6.author?.name),
      avatarUrl: cleanText2(detail6.author?.avatarUrl),
      description: cleanText2(detail6.author?.description)
    }),
    relatedKeywordPages: (detail6.kepInfos || []).map((page2) => prune({
      pageId: String(page2.pageId || page2.pageID || "") || void 0,
      keyword: cleanText2(page2.keyword),
      url: page2.canonicalPath ? `${WEB2}${page2.canonicalPath}` : void 0
    })),
    recommended: recommend2.map((item) => templateItem(item))
  });
}
async function probeFile(url) {
  try {
    const response = await request2(url, { headers: { range: "bytes=0-0" } });
    const contentType = response.headers.get("content-type") || void 0;
    const range = response.headers.get("content-range") || "";
    const sizeBytes = int(range.split("/")[1]) || int(response.headers.get("content-length"));
    await response.arrayBuffer();
    return { contentType, sizeBytes };
  } catch {
    return {};
  }
}
async function previewDownload(input) {
  const detail6 = await templateDetail(input);
  if (!detail6.previewUrl) fail39("CAPCUT_NOT_FOUND", `CapCut template ${detail6.id} served no public preview video`);
  const { contentType, sizeBytes } = await probeFile(detail6.previewUrl);
  return prune({
    id: detail6.id,
    title: detail6.title,
    label: "Template Preview Download (with CapCut watermark)",
    watermark: true,
    watermarkNote: "moving CapCut logo is burned into the preview pixels; this is not a no-watermark download",
    previewUrl: detail6.previewUrl,
    coverUrl: detail6.coverUrl,
    format: "mp4",
    contentType,
    sizeBytes,
    videoWidth: detail6.videoWidth,
    videoHeight: detail6.videoHeight,
    durationMs: detail6.durationMs,
    slotCount: detail6.slotCount,
    creatorName: detail6.creator?.name,
    url: detail6.url,
    deepLink: detail6.deepLink,
    expiryNote: "signed CDN URL expires; refetch previewDownload instead of storing the URL"
  });
}
function webSignHeaders(path5) {
  const deviceTime = Math.floor(Date.now() / 1e3);
  const sign3 = createHash("md5").update(`9e2c|${path5.slice(-7)}|7|5.8.0|${deviceTime}||11ac`).digest("hex");
  return { loc: "sg", lan: "en", pf: "7", appvr: "5.8.0", tdid: "", "sign-ver": "1", "app-sdk-version": "48.0.0", "device-time": String(deviceTime), sign: sign3 };
}
async function signedPostRaw(host, path5, body, headers3 = {}) {
  const data = await postJson2(`${host}${path5}`, body, { ...webSignHeaders(path5), ...headers3 });
  if (String(data.ret) !== "0") fail39("CAPCUT_API_ERROR", `CapCut ${path5} returned ret ${data.ret}: ${data.errmsg || "unknown error"}`);
  return data;
}
async function signedPost(host, path5, body, headers3 = {}) {
  const data = await signedPostRaw(host, path5, body, headers3);
  return data.data || {};
}
var editPost = (path5, body) => signedPost(EDIT_API, path5, body);
var feedPost = (path5, body) => signedPost(FEED_API, path5, body);
async function ccWebTemplate(id) {
  let lastError;
  for (const host of [EDIT_API, EDIT_API_US]) {
    try {
      const data = await signedPost(host, "/lv/v1/cc_web/replicate/multi_get_templates", {
        biz_id: null,
        id: [id],
        enter_from: "template_editor",
        sdk_version: "180.0.0",
        cc_web_version: 1
      });
      const item = (data.templates || []).find((entry) => String(entry.id) === id);
      if (item) return item;
      lastError = new Error("empty template list");
    } catch (error) {
      lastError = error;
    }
  }
  fail39("CAPCUT_NOT_FOUND", `CapCut template ${id} was not found on the cc_web plane (${lastError?.message || "no response"})`);
}
function assertFreeTemplate(item, feature) {
  if (item?.biz_vip_pay !== 0 && item?.biz_vip_pay !== "0") {
    fail39("CAPCUT_NOT_LIVE", `${APP} ${feature} is not live: ${NOT_LIVE_REASONS[feature]}`, { feature, bizVipPay: item?.biz_vip_pay });
  }
  return item;
}
async function freeTemplate(id, feature) {
  return assertFreeTemplate(await ccWebTemplate(id), feature);
}
function assertFeedFreeTemplate(item, feature) {
  if (!item || "biz_vip_pay" in item && item.biz_vip_pay !== 0 && item.biz_vip_pay !== "0") {
    fail39("CAPCUT_NOT_LIVE", `${APP} ${feature} is not live: ${NOT_LIVE_REASONS[feature]}`, { feature, bizVipPay: item?.biz_vip_pay });
  }
  let needPurchase;
  try {
    needPurchase = JSON.parse(item.sign_info?.json_str || "").capcut_commerce_info?.need_purchase;
  } catch {
    needPurchase = void 0;
  }
  if (needPurchase !== false) {
    fail39("CAPCUT_NOT_LIVE", `${APP} ${feature} is not live: ${NOT_LIVE_REASONS[feature]}`, { feature, bizVipPay: item.biz_vip_pay, needPurchase });
  }
  return item;
}
async function downloadTemplateNoWatermark(input) {
  const id = await resolveTemplateId(input);
  const free = await freeTemplate(id, "downloadTemplateNoWatermark");
  const data = await feedPost("/lv/v1/replicate/multi_get_templates", { id: [id] });
  const item = assertFeedFreeTemplate((data.templates || []).find((entry) => String(entry.id) === id), "downloadTemplateNoWatermark");
  await freeTemplate(id, "downloadTemplateNoWatermark");
  const originUrl = cleanText2(item.origin_video_info?.video_url);
  if (!originUrl) fail39("CAPCUT_API_ERROR", `CapCut template ${id} is free but served no clean origin video anonymously`);
  const { contentType, sizeBytes } = await probeFile(originUrl);
  return prune({
    id,
    title: cleanText2(item.title || free.title),
    label: "Template Download No Watermark (free template only)",
    watermark: false,
    premium: false,
    bizVipPay: 0,
    originUrl,
    coverUrl: cleanText2(item.cover_url || free.cover_url),
    format: "mp4",
    contentType,
    sizeBytes,
    definition: cleanText2(item.origin_video_info?.play_addr?.definition),
    bitrate: positiveInt(item.origin_video_info?.play_addr?.bitrate),
    coverWidth: positiveInt(item.cover_width),
    coverHeight: positiveInt(item.cover_height),
    durationMs: positiveInt(item.duration),
    slotCount: positiveInt(item.fragment_count),
    useCount: int(item.usage_amount),
    playCount: int(item.play_amount),
    creatorName: cleanText2(item.author?.name),
    creatorUsername: cleanText2(item.author?.unique_id),
    url: detailUrl(id),
    deepLink: `capcut://template/detail?template_id=${id}`,
    note: "clean origin video of the template itself, served anonymously because the template is free; this is not a render with your replaced own-photo slot",
    expiryNote: "signed CDN URL expires; refetch downloadTemplateNoWatermark instead of storing the URL"
  });
}
var draftStringInfo = (value) => typeof value === "string" && value ? prune({
  length: value.length,
  entries: (() => {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.length : void 0;
    } catch {
      return void 0;
    }
  })()
}) : void 0;
async function templatePackage(input, options2 = {}) {
  const id = await resolveTemplateId(input);
  const free = assertFreeTemplate(await freeTemplate(id, "templatePackage"), "templatePackage");
  const packageUrl = cleanText2(free.template_url);
  if (!packageUrl) fail39("CAPCUT_API_ERROR", `CapCut template ${id} is free but served no editable template package anonymously`);
  const { contentType, sizeBytes } = await probeFile(packageUrl);
  const draft = free.draft_parse_info || {};
  return prune({
    id,
    title: cleanText2(free.title),
    label: "Template Package (free template only)",
    premium: false,
    bizVipPay: 0,
    packageUrl,
    format: "zip",
    contentType,
    sizeBytes,
    durationMs: positiveInt(free.duration),
    slotCount: positiveInt(free.fragment_count),
    useCount: int(free.usage_amount),
    playCount: int(free.play_amount),
    creatorName: cleanText2(free.author?.name),
    creatorUsername: cleanText2(free.author?.unique_id),
    url: detailUrl(id),
    draftInfo: prune({
      textSegmentCount: int(free.draft_seg_info?.text_seg_len),
      videoSegmentCount: int(free.draft_seg_info?.video_seg_len),
      fileInfo: draftStringInfo(draft.FileInfo),
      localDraftInfo: draftStringInfo(draft.LocalDraftInfo),
      totalDraft: prune({
        draft: draftStringInfo(draft.TotalDraft?.Draft),
        preload: draftStringInfo(draft.TotalDraft?.Preload),
        materialList: draftStringInfo(draft.TotalDraft?.MaterialList)
      })
    }),
    draft: options2.includeDraft ? prune({
      fileInfo: cleanText2(draft.FileInfo),
      localDraftInfo: cleanText2(draft.LocalDraftInfo),
      totalDraft: prune({
        draft: cleanText2(draft.TotalDraft?.Draft),
        preload: cleanText2(draft.TotalDraft?.Preload),
        materialList: cleanText2(draft.TotalDraft?.MaterialList)
      })
    }) : void 0,
    note: "editable template package ZIP (template.json, materials, beats) plus draft info, served anonymously because the template is free; pass includeDraft to also return the raw draft JSON strings",
    expiryNote: "signed package URL expires; refetch templatePackage instead of storing the URL"
  });
}
async function transferId(uid) {
  const value = String(uid ?? "").trim();
  if (!/^\d{10,}$/.test(value)) fail39("CAPCUT_INVALID_INPUT", "uid must be a numeric CapCut creator uid");
  const data = await editPost("/lv/v1/web/transfer_id", { uid: value });
  if (!data.public_id) fail39("CAPCUT_NOT_FOUND", `CapCut uid ${value} did not resolve to a public_id`);
  return prune({ uid: value, publicId: data.public_id, profileUrl: `${WEB2}/profile/${data.public_id}` });
}
function creatorRef(input) {
  const value = String(input ?? "").trim();
  const inUrl = value.match(/\/profile\/([A-Za-z0-9_-]{20,})/);
  if (inUrl) return { public_id: inUrl[1] };
  if (/^\d{10,}$/.test(value)) return { uid: value };
  if (/^[A-Za-z0-9_-]{20,}$/.test(value)) return { public_id: value };
  fail39("CAPCUT_INVALID_INPUT", "creator public_id, numeric uid, or capcut.com/profile URL is required; username lookup is not live");
}
async function creatorProfile(input) {
  const ref = creatorRef(input);
  const data = await editPost("/lv/v1/web/homepage/profile", ref);
  if (!data.public_id && !data.uid) fail39("CAPCUT_NOT_FOUND", "CapCut creator was not found");
  return prune({
    uid: data.uid ? String(data.uid) : void 0,
    publicId: data.public_id,
    name: cleanText2(data.name),
    avatarUrl: cleanText2(data.avatar_url),
    description: cleanText2(data.description),
    profileUrl: data.public_id ? `${WEB2}/profile/${data.public_id}` : void 0,
    isCreator: data.is_creator,
    isAppVideoCreator: data.is_app_video_creator,
    isWebVideoCreator: data.is_web_video_creator,
    isWebPicCreator: data.is_web_pic_creator,
    accountStatus: int(data.account_status),
    accountStatusName: Number(data.account_status) === 1 ? "active" : `status ${data.account_status}`,
    isConnectUser: data.is_connect_user
  });
}
async function resolveUid(input) {
  const ref = creatorRef(input);
  if (ref.uid) return ref.uid;
  const profile = await creatorProfile(input);
  if (!profile.uid) fail39("CAPCUT_NOT_FOUND", "CapCut creator public_id did not resolve to a numeric uid");
  return profile.uid;
}
var creatorSummary = (user2) => prune({
  uid: user2?.uid ? String(user2.uid) : void 0,
  username: cleanText2(user2?.unique_id),
  name: cleanText2(user2?.name),
  avatarUrl: cleanText2(user2?.avatar_url),
  description: cleanText2(user2?.description),
  creatorLevel: int(user2?.creator_info?.level),
  creatorLevelV2: int(user2?.creator_info?.level_v2),
  creatorScore: int(user2?.creator_info?.score_v2),
  isAgency: user2?.is_agency
});
async function followerCounts(input) {
  const uid = await resolveUid(input);
  const data = await feedPost("/lv/v1/homepage/profile", `{"uid":${uid}}`);
  const user2 = data.user || {};
  if (!user2.uid) fail39("CAPCUT_NOT_FOUND", `CapCut creator uid ${uid} was not found on the app profile plane`);
  const statistics = data.user_statistics || {};
  return prune({
    ...creatorSummary(user2),
    followerCount: int(user2.relation_info?.statistics?.follower_count),
    followingCount: int(user2.relation_info?.statistics?.following_count),
    statistics: prune({
      templateCount: int(statistics.template_count),
      workCount: int(statistics.work_count),
      videoWorkCount: int(statistics.video_work_count),
      likeCount: int(statistics.like_count),
      favoriteCount: int(statistics.favorite_count),
      replicateWorkCount: int(statistics.replicate_work_count),
      effectCount: int(statistics.effect_count),
      businessTemplateCount: int(statistics.business_template_count)
    })
  });
}
async function relationList(kind, input, options2 = {}) {
  const uid = await resolveUid(input);
  const cursor = String(options2.cursor ?? "0").trim();
  if (!/^\d+$/.test(cursor)) fail39("CAPCUT_INVALID_INPUT", "cursor must be a non-negative integer cursor from the previous page");
  const count = clamp2(options2.count, 20, 1, 20);
  const data = await feedPost(`/lv/v1/relation/${kind}_list`, `{"uid":${uid},"count":${count},"cursor":${cursor}}`);
  const users = (data.relation_list || []).map((entry) => creatorSummary(entry.user || entry));
  return prune({
    uid,
    label: kind === "follower" ? "Follower List" : "Following List",
    count: users.length,
    hasMore: data.has_more,
    nextCursor: data.next_cursor !== void 0 ? String(data.next_cursor) : void 0,
    [kind === "follower" ? "followers" : "following"]: users
  });
}
async function followerList(input, options2 = {}) {
  return relationList("follower", input, options2);
}
async function followingList(input, options2 = {}) {
  return relationList("following", input, options2);
}
async function creatorTemplates(input, options2 = {}) {
  const ref = creatorRef(input);
  const data = await editPost("/lv/v1/cc_web/homepage/profile/templates", {
    cursor: String(options2.cursor ?? "0"),
    count: 20,
    uid: ref.uid || "",
    public_id: ref.public_id || "",
    status_list: [],
    template_type_list: [1]
  });
  const templates = (data.templates || []).map((item) => prune({
    id: String(item.id || "") || void 0,
    title: cleanText2(item.title),
    url: item.id ? detailUrl(String(item.id)) : void 0,
    useCount: int(item.usage_amount),
    likeCount: int(item.like_count),
    favoriteCount: int(item.favorite_count),
    shareCount: int(item.share_count),
    playCount: int(item.play_amount),
    durationMs: int(item.duration),
    slotCount: int(item.fragment_count),
    createdAt: iso(item.create_time)
  }));
  const author = data.templates?.[0]?.author || {};
  return prune({
    hasMore: data.has_more,
    nextCursor: data.new_cursor ? String(data.new_cursor) : void 0,
    creator: prune({
      uid: author.web_uid ? String(author.web_uid) : void 0,
      username: cleanText2(author.unique_id),
      name: cleanText2(author.name),
      creatorLevel: int(author.creator_info?.level),
      creatorLevelV2: int(author.creator_info?.level_v2),
      creatorScore: int(author.creator_info?.score_v2),
      isAgency: author.is_agency
    }),
    templates
  });
}
async function creatorShowcase(input, options2 = {}) {
  const ref = creatorRef(input);
  const data = await editPost("/lv/v1/cc_web/homepage/profile/show_case", {
    cursor: String(options2.cursor ?? "0"),
    count: 20,
    uid: ref.uid || "",
    public_id: ref.public_id || ""
  });
  const showcase = (data.show_case_list || []).map((item) => prune({
    id: String(item.file_id || item.id || "") || void 0,
    title: cleanText2(item.title || item.name),
    createdAt: iso(item.create_time)
  }));
  return prune({
    hasMore: data.has_more,
    nextCursor: cleanText2(data.next_cursor),
    showcase,
    showcaseNote: showcase.length ? "showcase items are mapped defensively (id/title/createdAt); the non-empty showcase shape is not fully proven" : "showcase endpoint answered live with an empty list for this creator; showcase content is only present when the creator has showcase items"
  });
}
async function stalkCreator(input, options2 = {}) {
  const ref = creatorRef(input);
  const transferred = ref.uid ? await transferId(ref.uid) : void 0;
  const profileInput = transferred?.publicId || input;
  const profile = await creatorProfile(profileInput);
  const uid = profile.uid || ref.uid;
  const [templates, showcase, counts] = await Promise.all([
    creatorTemplates(profileInput, options2),
    creatorShowcase(profileInput, options2),
    uid ? followerCounts(uid) : Promise.resolve(void 0)
  ]);
  return prune({
    profile: prune({
      ...profile,
      username: counts?.username || templates.creator?.username,
      creatorLevel: counts?.creatorLevel ?? templates.creator?.creatorLevel,
      creatorLevelV2: counts?.creatorLevelV2 ?? templates.creator?.creatorLevelV2,
      creatorScore: counts?.creatorScore ?? templates.creator?.creatorScore,
      isAgency: counts?.isAgency ?? templates.creator?.isAgency,
      followerCount: counts?.followerCount,
      followingCount: counts?.followingCount,
      statistics: counts?.statistics
    }),
    transferId: transferred,
    templates: templates.templates,
    templatesHasMore: templates.hasMore,
    templatesNextCursor: templates.nextCursor,
    showcase: showcase.showcase,
    showcaseHasMore: showcase.hasMore,
    showcaseNote: showcase.showcaseNote
  });
}

// router/download/capcut_ayaka.ts
var SOURCE4 = "https://www.capcut.com/";
var CODE = {
  CAPCUT_INVALID_INPUT: 400,
  CAPCUT_NOT_FOUND: 404,
  CAPCUT_NOT_LIVE: 403,
  CAPCUT_RATE_LIMITED: 429,
  CAPCUT_NETWORK_ERROR: 502,
  CAPCUT_API_ERROR: 502,
  CAPCUT_PARSE_ERROR: 502
};
var MSG = {
  CAPCUT_NOT_LIVE: "Template ini Pro / premium, jadi download tanpa watermark & paket template tidak tersedia. Gunakan /download/capcut-preview (dengan watermark).",
  CAPCUT_RATE_LIMITED: "CapCut membatasi permintaan (HTTP 429), coba lagi beberapa saat lagi."
};
var fail40 = (res, code, message) => res.status(code).json({ status: false, creator: CREATOR3, channel: CHANNEL3, source: SOURCE4, message });
var send8 = (res, result) => res.status(200).json({ status: true, creator: CREATOR3, channel: CHANNEL3, message: "Sukses", source: SOURCE4, result });
var bad2 = (message) => Object.assign(new Error(message), { code: "CAPCUT_INVALID_INPUT" });
var MEDIA_KEY = /(cover|preview|origin|package|avatar|download|play)Url$/i;
function proxied(req, v, key = "") {
  if (Array.isArray(v)) return v.map((x) => proxied(req, x, key));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, proxied(req, x, k)]));
  if (typeof v === "string" && MEDIA_KEY.test(key) && /^https?:\/\//i.test(v)) return proxy(req, v, SOURCE4);
  return v;
}
function clean4(v) {
  if (Array.isArray(v)) return v.map(clean4);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).filter(([k]) => !/^(note|expiryNote|watermarkNote|previewWatermark|label)$/.test(k)).map(([k, x]) => [k, clean4(x)]));
  return v;
}
var wrap22 = (fn) => async (req, res) => {
  try {
    return send8(res, proxied(req, clean4(await fn(req))));
  } catch (e) {
    const code = CODE[e?.code] || (e?.name === "TimeoutError" ? 504 : 500);
    return fail40(res, code, MSG[e?.code] || e?.message || "Gagal mengambil data CapCut");
  }
};
var need11 = (req, label, ...names) => {
  const v = q(req, ...names);
  if (!v) throw bad2(`Parameter '${names[0]}' wajib diisi (${label})`);
  return v;
};
var tplInput = (req) => need11(req, "link template CapCut / ID template / link share capcut.com/t/...", "url", "id", "link");
var creatorInput = (req) => need11(req, "UID angka atau public_id / link profil kreator CapCut", "id", "uid", "url");
var nowm = wrap22((req) => downloadTemplateNoWatermark(tplInput(req)));
var preview = wrap22((req) => previewDownload(tplInput(req)));
var pack2 = wrap22((req) => templatePackage(tplInput(req), { includeDraft: /^(1|true|ya)$/i.test(q(req, "draft")) }));
var search7 = wrap22((req) => searchTemplates(need11(req, "kata kunci", "q", "query", "keyword"), {
  cursor: q(req, "cursor") || "0",
  pageId: q(req, "pageId", "page_id") || void 0,
  regionCode: q(req, "region") || void 0,
  language: q(req, "lang") || void 0
}));
var similar = wrap22((req) => similarTemplates(need11(req, "kata kunci", "q", "query", "keyword"), {
  templateId: q(req, "templateId", "template_id") || void 0,
  size: Number(q(req, "size")) || 10,
  regionCode: q(req, "region") || void 0,
  language: q(req, "lang") || void 0
}));
var detail5 = wrap22((req) => templateDetail(tplInput(req)));
var related = wrap22((req) => relatedTemplates(need11(req, "ID template CapCut", "id", "templateId")));
var category = wrap22(async (req) => {
  const tag = q(req, "tag", "category");
  if (!tag) return categories();
  return categoryTemplates(tag, { page: Number(q(req, "page")) || 1 });
});
var home3 = wrap22(() => home2());
var stalk3 = wrap22((req) => stalkCreator(creatorInput(req), { cursor: q(req, "cursor") || void 0 }));
var followers = wrap22((req) => followerList(creatorInput(req), { cursor: q(req, "cursor") || void 0 }));
var following = wrap22((req) => followingList(creatorInput(req), { cursor: q(req, "cursor") || void 0 }));
var capcutDownloadRoutes = { "capcut-nowm": nowm, "capcut-preview": preview, "capcut-package": pack2 };
var capcutSearchRoutes = {
  "capcut-template": search7,
  "capcut-similar": similar,
  "capcut-detail": detail5,
  "capcut-related": related,
  "capcut-category": category,
  "capcut-home": home3
};
var capcutStalkRoutes = { "capcut": stalk3, "capcut-followers": followers, "capcut-following": following };

// router/tools/uploader.ts
var SOURCE5 = "https://uploader.chalxz.my.id/";
var UPLOAD_URL = "https://uploader.chalxz.my.id/api/upload";
var MAX_FILES = 20;
var MAX_TOTAL = 48 * 1024 * 1024;
var MIME3 = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  gif: "image/gif",
  webp: "image/webp",
  svg: "image/svg+xml",
  mp4: "video/mp4",
  mkv: "video/x-matroska",
  webm: "video/webm",
  mov: "video/quicktime",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  ogg: "audio/ogg",
  m4a: "audio/mp4",
  flac: "audio/flac",
  pdf: "application/pdf",
  zip: "application/zip",
  rar: "application/vnd.rar",
  "7z": "application/x-7z-compressed",
  tar: "application/x-tar",
  gz: "application/gzip",
  txt: "text/plain",
  json: "application/json",
  js: "application/javascript",
  html: "text/html",
  css: "text/css",
  apk: "application/vnd.android.package-archive",
  jar: "application/java-archive"
};
var EXT = Object.fromEntries(Object.entries(MIME3).reverse().map(([e, m]) => [m, e]));
var err17 = (status, message) => Object.assign(new Error(message), { status });
var fail41 = (res, code, message) => res.status(code).json({ status: false, creator: CREATOR3, channel: CHANNEL3, source: SOURCE5, message });
var ok9 = (res, message, result) => res.status(200).json({ status: true, creator: CREATOR3, channel: CHANNEL3, source: SOURCE5, message, result });
var wrap23 = (fn) => async (req, res) => {
  try {
    return await fn(req, res);
  } catch (e) {
    const status = Number(e?.status) || (e?.name === "TimeoutError" || e?.name === "AbortError" ? 504 : 502);
    return fail41(res, status, status === 504 ? "Upload timeout, coba lagi atau kecilkan ukuran file" : e?.message || "Gagal mengupload file");
  }
};
var formatBytes = (b) => {
  if (!Number.isFinite(b) || b < 1024) return `${b || 0} B`;
  const u = ["KB", "MB", "GB"];
  let v = b / 1024, i = 0;
  while (v >= 1024 && i < u.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(2)} ${u[i]}`;
};
var safeName5 = (s) => String(s || "").replace(/[^\w.\- ]+/g, "").replace(/\s+/g, "_").slice(0, 120);
var extOf3 = (n) => (n.match(/\.([a-z0-9]{1,8})$/i)?.[1] || "").toLowerCase();
var mimeOf2 = (name, given) => {
  const g = String(given || "").split(";")[0].trim().toLowerCase();
  return MIME3[extOf3(name)] || (g && g !== "application/octet-stream" ? g : "application/octet-stream");
};
var withExt = (name, type) => extOf3(name) ? name : `${name}.${EXT[type] || (type.split("/")[1] || "bin").replace(/[^a-z0-9]/gi, "").slice(0, 8) || "bin"}`;
var autoName = (i) => `ayakasync-${Date.now()}${i ? "-" + (i + 1) : ""}`;
var read = (req, ...keys) => {
  for (const k of keys) {
    const v = (req.body && !Buffer.isBuffer(req.body) ? req.body[k] : void 0) ?? req.query?.[k];
    if (v !== void 0 && v !== null && !(typeof v === "string" && !v.trim())) return v;
  }
  return void 0;
};
var list3 = (v) => (Array.isArray(v) ? v : String(v ?? "").split(",")).map((s) => String(s ?? "").trim()).filter(Boolean);
function publicUrl2(raw) {
  let u;
  try {
    u = new URL(raw);
  } catch {
    throw err17(400, `Url tidak valid: ${raw.slice(0, 80)}`);
  }
  if (!/^https?:$/.test(u.protocol)) throw err17(400, "Url harus diawali http:// atau https://");
  const h = u.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal") || h === "0.0.0.0" || h === "::1" || /^(127|10)\./.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h) || /^f[cd][0-9a-f]{2}:/i.test(h) || /^fe80:/i.test(h)) throw err17(400, "Host url tidak diizinkan");
  return u;
}
async function fromUrl(raw, i, given) {
  const u = publicUrl2(raw);
  const r = await fetch(u, { headers: { "User-Agent": UA15 }, redirect: "follow", signal: AbortSignal.timeout(25e3) });
  if (!r.ok) throw err17(400, `Gagal mengambil file dari url (HTTP ${r.status}): ${raw.slice(0, 80)}`);
  if (Number(r.headers.get("content-length") || 0) > MAX_TOTAL) throw err17(413, `Total file maksimal ${formatBytes(MAX_TOTAL)}`);
  const buffer = Buffer.from(await r.arrayBuffer());
  if (!buffer.length) throw err17(400, `File dari url kosong (0 B): ${raw.slice(0, 80)}`);
  const last = safeName5(decodeURIComponent(u.pathname.split("/").filter(Boolean).pop() || ""));
  const base = safeName5(given || "") || (extOf3(last) ? last : autoName(i));
  const type = mimeOf2(base, r.headers.get("content-type") || "");
  return { buffer, filename: withExt(base, type), type };
}
function fromBase64(s, i, given) {
  const m = String(s).match(/^data:([^;,]+)?(?:;[^,]*)?;base64,(.*)$/s);
  const buffer = Buffer.from((m ? m[2] : String(s)).replace(/\s+/g, ""), "base64");
  if (!buffer.length) throw err17(400, "Parameter 'file' bukan base64 yang valid");
  const base = safeName5(given || "") || autoName(i);
  const type = mimeOf2(base, m?.[1]);
  return { buffer, filename: withExt(base, type), type };
}
async function fromMultipart(req) {
  const ct = String(req.headers?.["content-type"] || "");
  const body = req.body;
  if (!/multipart\/form-data/i.test(ct) || !(Buffer.isBuffer(body) || body instanceof Uint8Array)) return [];
  const form = await new globalThis.Response(body, { headers: { "content-type": ct } }).formData();
  const out = [];
  for (const [, v] of form.entries()) {
    if (typeof v === "string") continue;
    const buffer = Buffer.from(await v.arrayBuffer());
    if (!buffer.length) continue;
    const name = safeName5(v.name || "") || autoName(out.length);
    const type = mimeOf2(name, v.type);
    out.push({ buffer, filename: withExt(name, type), type });
  }
  return out;
}
async function collect(req) {
  const items = await fromMultipart(req);
  const names = list3(read(req, "filename", "name"));
  const arr = read(req, "files");
  if (Array.isArray(arr)) {
    for (const f of arr) {
      const idx = items.length;
      if (typeof f === "string") items.push(/^https?:\/\//i.test(f) ? await fromUrl(f, idx) : fromBase64(f, idx));
      else if (f && (f.url || f.link)) items.push(await fromUrl(String(f.url || f.link), idx, f.filename || f.name));
      else if (f && (f.file || f.base64 || f.data)) items.push(fromBase64(String(f.file || f.base64 || f.data), idx, f.filename || f.name));
      if (items.length > MAX_FILES) throw err17(400, `Maksimal ${MAX_FILES} file sekaligus`);
    }
  }
  const urls = list3(read(req, "url", "urls", "link"));
  const b64 = read(req, "file", "base64");
  const b64s = Array.isArray(b64) ? b64.map(String) : b64 ? [String(b64)] : [];
  if (items.length + urls.length + b64s.length > MAX_FILES) throw err17(400, `Maksimal ${MAX_FILES} file sekaligus`);
  let n = 0;
  for (const u of urls) items.push(await fromUrl(u, items.length, names[n++]));
  for (const s of b64s) items.push(fromBase64(s, items.length, names[n++]));
  if (!items.length) throw err17(400, "Parameter 'url' (link file publik, bisa banyak dipisah koma), 'file' (base64 via POST JSON), 'files' (array) atau multipart field 'files' diperlukan");
  const total = items.reduce((a, it) => a + it.buffer.length, 0);
  if (total > MAX_TOTAL) throw err17(413, `Total file ${formatBytes(total)} melebihi batas ${formatBytes(MAX_TOTAL)}`);
  return items;
}
var uploader = wrap23(async (req, res) => {
  const items = await collect(req);
  const form = new FormData();
  for (const it of items) form.append("files", new Blob([it.buffer], { type: it.type }), it.filename);
  const r = await fetch(UPLOAD_URL, { method: "POST", body: form, headers: { "User-Agent": "AyakaSync/1.0" }, signal: AbortSignal.timeout(5e4) });
  const text2 = await r.text();
  if (/Just a moment\.\.\.|Attention Required!|cf-browser-verification|challenge-platform|Verify you are human/i.test(text2))
    throw err17(502, "Server upload sedang memblokir permintaan (Cloudflare), coba lagi nanti");
  let json = null;
  try {
    json = text2 ? JSON.parse(text2) : null;
  } catch {
    json = null;
  }
  if (r.status === 413) throw err17(413, "File terlalu besar untuk server upload (maksimal \xB150 MB per request)");
  if (!r.ok) throw err17(502, json?.error || json?.message || `Server upload error (HTTP ${r.status})`);
  if (!json?.ok || !Array.isArray(json.files)) throw err17(502, json?.error || json?.message || "Upload gagal");
  const https = (u) => String(u || "").replace(/^http:\/\//i, "https://");
  const files = json.files.map((f) => ({
    id: f.id,
    name: f.originalName,
    size: f.size,
    sizeFormatted: formatBytes(f.size),
    mime: f.mime,
    uploadedAt: f.uploadedAt,
    url: https(f.url),
    downloadUrl: https(f.downloadUrl),
    proxyUrl: proxy(req, https(f.downloadUrl), SOURCE5, f.originalName)
  }));
  const totalBytes = items.reduce((a, it) => a + it.buffer.length, 0);
  return ok9(res, `${files.length} file berhasil diupload`, { totalFiles: files.length, totalBytes, totalSize: formatBytes(totalBytes), files });
});
var uploaderRoutes = { "uploader": uploader };

// router/index.ts
var prefixed = (folder, r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [`${folder}/${k}`, v]));
var routers = {
  ...prefixed("cek", cekRoutes),
  ...prefixed("canvas", canvasRoutes),
  ...prefixed("canvas", fakeytprofileRoutes),
  ...prefixed("comic", hatsuRoutes),
  ...prefixed("stalker", instagramStalkRoutes),
  ...prefixed("ai", aiRoutes),
  ...prefixed("search", searchRoutes),
  ...prefixed("random", randomRoutes),
  ...prefixed("game", gameExtraRoutes),
  ...prefixed("news", newsRoutes),
  ...prefixed("random", randomKataRoutes),
  ...prefixed("random", wallpaperRoutes),
  ...prefixed("primbon", primbonRoutes),
  ...prefixed("emoji", emojiRoutes),
  ...prefixed("tools", toolsExtraRoutes),
  ...prefixed("tools", convertRoutes),
  ...prefixed("tools", cdnRoutes),
  ...prefixed("tools", reactchRoutes),
  ...prefixed("mail", mailRoutes),
  ...prefixed("download", playchRoutes),
  ...prefixed("download", freemakeRoutes),
  ...prefixed("download", dracinRoutes),
  ...prefixed("download", douyinDownloaderRoutes),
  ...prefixed("download", savetiktokRoutes),
  ...prefixed("download", pinedramaRoutes),
  ...prefixed("info", bmkgRoutes),
  ...prefixed("download", ucbrowserRoutes),
  ...prefixed("tools", seomatorRoutes),
  ...prefixed("tools", web2apkRoutes),
  ...prefixed("tools", imageRoutes),
  ...prefixed("image", ezRoutes),
  ...prefixed("islamic", islamicExtraRoutes),
  ...prefixed("search", searchExtraRoutes),
  ...prefixed("stalker", stalkerExtraRoutes),
  ...prefixed("berita", beritaRoutes),
  ...prefixed("stalker", galaxyArenaRoutes),
  ...prefixed("search", ebookRoutes),
  ...prefixed("search", applemusicRoutes),
  ...prefixed("tools", winkRoutes),
  ...prefixed("download", capcutDownloadRoutes),
  ...prefixed("search", capcutSearchRoutes),
  ...prefixed("stalker", capcutStalkRoutes),
  ...prefixed("tools", uploaderRoutes),
  //@@SPREADS@@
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
  "anime/nimegami": animeNimegami,
  // AyakaSync (Scrape)
  "anime/waifu": animeWaifu,
  "anime/neko": animeNeko,
  "anime/husbu": animeHusbu,
  "anime/megumin": animeMegumin,
  "anime/shinobu": animeShinobu,
  "anime/waifu2": animeWaifu2,
  "anime/quote": animeQuote,
  "anime/otakudesu-search": animeOtakudesuSearch,
  "fun/alay": funAlay,
  "fun/hilih": funHilih,
  "fun/reverse": funReverse,
  "fun/apakah": funApakah,
  "fun/bisakah": funBisakah,
  "fun/kapankah": funKapankah,
  "fun/bucin": funBucin,
  "fun/dare": funDare,
  "fun/truth": funTruth,
  "fun/fakta": funFakta,
  "fun/joke": funJoke,
  "fun/pantun": funPantun,
  "fun/quote": funQuote,
  "fun/emot": funEmot,
  "fun/dadu": funDadu,
  "fun/koin": funKoin,
  "fun/cantikcek": funCantikcek,
  "fun/gantengcek": funGantengcek,
  "fun/cewek": funCewek,
  "fun/cowok": funCowok,
  "fun/jadian": funJadian,
  "fun/jodoh": funJodoh,
  "fun/khodam": funKhodam,
  "fun/rate": funRate,
  "fun/suit": funSuit,
  "fun/zodiak": funZodiak,
  "game/asahotak": gameAsahotak,
  "game/caklontong": gameCaklontong,
  "game/siapakahaku": gameSiapakahaku,
  "game/susunkata": gameSusunkata,
  "game/tebakkata": gameTebakkata,
  "game/tebaktebakan": gameTebaktebakan,
  "game/tebakkimia": gameTebakkimia,
  "game/tebakgambar": gameTebakgambar,
  "game/tebakbendera": gameTebakbendera,
  "game/family100": gameFamily100,
  "game/math": gameMath,
  "game/tebakangka": gameTebakangka,
  "islamic/bismillah": islamicBismillah,
  "islamic/istighfar": islamicIstighfar,
  "islamic/tasbih": islamicTasbih,
  "islamic/tahmid": islamicTahmid,
  "islamic/takbir": islamicTakbir,
  "islamic/tahlil": islamicTahlil,
  "islamic/tahlilan": islamicTahlilan,
  "islamic/dzikir": islamicDzikir,
  "islamic/wirid": islamicWirid,
  "islamic/hadist": islamicHadist,
  "islamic/asmaulhusna": islamicAsmaulhusna,
  "islamic/doa": islamicDoa,
  "islamic/doaharian": islamicDoaharian,
  "islamic/niatsholat": islamicNiatsholat,
  "islamic/surah": islamicSurah,
  "islamic/randomayat": islamicRandomayat,
  "islamic/jadwalsholat": islamicJadwalsholat,
  "info/waktu": infoWaktu,
  "info/tanggal": infoTanggal,
  "maker/bratfoto": makerBratfoto,
  "maker/fakegithub": makerFakegithub,
  "maker/fakenotif": makerFakenotif,
  "maker/fakecall": makerFakecall,
  "maker/applemusic": makerApplemusic,
  "maker/faketiktok": makerFaketiktok,
  "maker/igprofile": makerIgprofile,
  "maker/iqc": makerIqc,
  "maker/meledak": makerMeledak,
  "stalker/github": stalkerGithub,
  "stalker/tiktok": stalkerTiktok,
  "sticker/stiker": stickerStiker,
  "sticker/wm": stickerWm,
  "sticker/brat": stickerBrat,
  "sticker/bratvid": stickerBratvid
};
export {
  routers
};
