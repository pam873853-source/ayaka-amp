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
  const session = String(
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
      session || null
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

// router/index.ts
var routers = {
  "ai/ayaka": ayakaHandler,
  "download/facebook": facebookHandler,
  "download/tiktok": tiktokHandler,
  "maker/brat": bratHandler,
  "random/blue_archive": blueArchiveHandler,
  "search/yts": ytsHandler,
  "search/pinterest": pinterestHandler,
  "tools/shorturl": shortUrlHandler
};
export {
  routers
};
