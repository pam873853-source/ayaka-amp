/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Klien generator.email (temp mail) — dipakai router/mail/mail.ts
 * Sumber asli: github.com/Fanzadigital/Tempmail (generator_mail.js), bagian CLI dibuang
 * dan penyimpanan cookie dipindah ke /tmp agar jalan di Vercel serverless.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BASE_URL = 'https://generator.email';
const USER_AGENT =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/126.0 Safari/537.36';
// Serverless (Vercel): hanya /tmp yang bisa ditulis
const COOKIE_FILE = path.join(os.tmpdir(), 'ayaka_genmail_cookies.json');

const NAMED_ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  hellip: '\u2026', mdash: '\u2014', ndash: '\u2013', copy: '\u00a9',
};

function decodeEntities(str) {
  return String(str || '').replace(
    /&(#x?[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]+);/g,
    (whole, ent) => {
      if (ent[0] === '#') {
        const hex = ent[1] === 'x' || ent[1] === 'X';
        const code = parseInt(ent.slice(hex ? 2 : 1), hex ? 16 : 10);
        if (Number.isFinite(code) && code >= 0 && code <= 0x10ffff) {
          try { return String.fromCodePoint(code); } catch { return whole; }
        }
        return whole;
      }
      const lower = ent.toLowerCase();
      return Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, lower)
        ? NAMED_ENTITIES[lower]
        : whole;
    }
  );
}

function htmlToText(fragment) {
  if (!fragment) return '';
  let s = String(fragment).replace(
    /<(script|style|head|title)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,
    ' '
  );
  s = s.replace(/<br\s*\/?>/gi, '\n');
  s = s.replace(
    /<\/?(p|div|li|tr|table|ul|ol|blockquote|h[1-6]|section|article|header|footer|pre)\b[^>]*>/gi,
    '\n'
  );
  s = s.replace(/<\/?(td|th)\b[^>]*>/gi, ' ');
  s = s.replace(/<!--[\s\S]*?-->/g, '');
  s = s.replace(/<[^>]+>/g, '');
  s = decodeEntities(s).replace(/\u00a0/g, ' ').replace(/\r\n?/g, '\n');
  const lines = s.split('\n').map((line) => line.replace(/[ \t]+/g, ' ').trim());
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

function cleanInline(fragment) {
  return htmlToText(fragment).replace(/\s+/g, ' ').trim();
}

function extractDivInner(html, startIdx) {
  const tagRe = /<(\/?)div\b[^>]*>/gi;
  tagRe.lastIndex = startIdx;
  let depth = 0;
  let innerStart = startIdx;
  let match;
  while ((match = tagRe.exec(html)) !== null) {
    const closing = match[1] === '/';
    if (!closing) {
      depth += 1;
      if (depth === 1) innerStart = tagRe.lastIndex;
    } else {
      depth -= 1;
      if (depth === 0) return html.slice(innerStart, match.index);
    }
  }
  return html.slice(innerStart);
}

const KW_PATTERN =
  '(?:verification|verify|confirmation|confirm|security|login|sign[ -]?in|' +
  'one[ -]?time|otp|code|pin|passcode|password|auth|token|' +
  'kode|verifikasi|konfirmasi|masuk|keamanan|sandi|rahasiakan)';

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
  return /^\d{3}[ -]\d{3}$/.test(t) ? t.replace(/[ -]/g, '') : t;
}

function extractOtps(text) {
  if (!text) return [];
  const cleaned = String(text).replace(/\u00a0/g, ' ');
  const found = [];

  const add = (tok) => {
    const normalized = normalizeOtp(tok);
    if (isPlausibleOtp(normalized) && !found.includes(normalized)) {
      found.push(normalized);
    }
  };

  const tokenRe = /(?<![A-Za-z0-9])([A-Za-z0-9]{4,8}|\d{3}[ -]\d{3})(?![A-Za-z0-9])/g;
  const kwRe = new RegExp(KW_PATTERN, 'gi');
  let km;
  while ((km = kwRe.exec(cleaned)) !== null) {
    const kwStart = km.index;
    const kwEnd = kwStart + km[0].length;
    const lineStart = cleaned.lastIndexOf('\n', kwStart - 1) + 1;
    let lineEnd = cleaned.indexOf('\n', kwEnd);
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

function extractOtp(text) {
  const candidates = extractOtps(text);
  return candidates.length ? candidates[0] : null;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class GeneratorMailError extends Error {}
export class MessageNotFoundError extends GeneratorMailError {}
export class TimeoutError extends Error {}

export class GeneratorMail {
  constructor({
    timeout = 25,
    userAgent = USER_AGENT,
    baseUrl = BASE_URL,
    cookieFile = COOKIE_FILE,
  } = {}) {
    this.timeout = timeout;
    this.userAgent = userAgent;
    this.baseUrl = baseUrl;
    this.cookieFile = cookieFile;
    this.user = null;
    this.domain = null;
    this._cookies = new Map();
    this._inboxCtxCookie = null;
    this._apiToken = null;
    this._domainsCache = null;
    this._domainsCachedAt = 0;
    this._loadCookies();
  }

  _loadCookies() {
    if (!this.cookieFile) return;
    try {
      const data = JSON.parse(fs.readFileSync(this.cookieFile, 'utf8'));
      if (data && typeof data === 'object') {
        for (const [name, value] of Object.entries(data)) {
          if (typeof value === 'string') this._cookies.set(name, value);
        }
      }
    } catch {}
  }

  _saveCookies() {
    if (!this.cookieFile) return;
    try {
      fs.mkdirSync(path.dirname(this.cookieFile), { recursive: true });
      fs.writeFileSync(
        this.cookieFile,
        JSON.stringify(Object.fromEntries(this._cookies)),
        'utf8'
      );
    } catch {}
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

  _ctxPage(page) {
    return `${this.domain}/${this.user}/page_is_${Number(page)}/`;
  }

  _ctxMsg(msgId) {
    return `${this.domain}/${this.user}/${msgId}`;
  }

  _cookieHeader() {
    const jar = new Map(this._cookies);
    jar.set('inbox_n', '8');
    if (this._inboxCtxCookie !== null) jar.set('inbox_ctx', this._inboxCtxCookie);
    return [...jar.entries()].map(([k, v]) => `${k}=${v}`).join('; ');
  }

  _storeCookies(res) {
    let cookies = [];
    if (typeof res.headers.getSetCookie === 'function') {
      cookies = res.headers.getSetCookie();
    } else {
      const sc = res.headers.get('set-cookie');
      if (sc) cookies = [sc];
    }
    let changed = false;
    for (const raw of cookies) {
      const first = raw.split(';', 1)[0];
      const idx = first.indexOf('=');
      if (idx <= 0) continue;
      const name = first.slice(0, idx).trim();
      const value = first.slice(idx + 1).trim();
      if (name === 'inbox_ctx') continue;
      if (this._cookies.get(name) !== value) changed = true;
      this._cookies.set(name, value);
    }
    if (changed) this._saveCookies();
  }

  async _request(url, opts = {}) {
    let method = opts.method || 'GET';
    let body = opts.body;
    let current = url;
    for (let hop = 0; hop < 8; hop += 1) {
      const headers = {
        'User-Agent': this.userAgent,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        ...(opts.headers || {}),
      };
      const cookie = this._cookieHeader();
      if (cookie) headers.Cookie = cookie;
      const res = await fetch(current, {
        method,
        headers,
        body,
        redirect: 'manual',
        signal: AbortSignal.timeout(Math.max(1, this.timeout) * 1000),
      });
      this._storeCookies(res);
      if ([301, 302, 303, 307, 308].includes(res.status)) {
        const location = res.headers.get('location');
        if (location) {
          try { if (res.body) await res.body.cancel(); } catch {}
          const nextUrl = new URL(location, current).toString();
          if (res.status === 303 || ((res.status === 301 || res.status === 302) && method === 'POST')) {
            method = 'GET';
            body = undefined;
          }
          current = nextUrl;
          continue;
        }
      }
      return res;
    }
    throw new GeneratorMailError('Terlalu banyak redirect');
  }

  async _getPage(ctx = null) {
    if (ctx !== null) this._setCookie(ctx);
    const res = await this._request(`${this.baseUrl}/`);
    if (!res.ok) {
      if (res.status === 503 && res.headers.get('x-ab-interstitial')) {
        throw new GeneratorMailError(
          'Situs menampilkan anti-bot interstitial (HTTP 503). Coba lagi beberapa saat atau buka generator.email di browser untuk mendapatkan sesi valid.'
        );
      }
      throw new GeneratorMailError(`HTTP ${res.status}`);
    }
    const text = await res.text();
    const token = GeneratorMail._parseApiToken(text);
    if (token) this._apiToken = token;
    return text;
  }

  static _parseApiToken(html) {
    const m =
      html.match(/<meta\s+name="api-token"\s+content="([^"]+)"/) ||
      html.match(/<meta\s+content="([^"]+)"\s+name="api-token"/);
    return m ? m[1] : null;
  }

  static _parseSiteData(html) {
    const data = {};
    for (const key of ['cur_domain', 'cur_user', 'cur_domain_ascii']) {
      const re = new RegExp(
        `(?<![A-Za-z0-9_])${key}:"((?:[^"\\\\]|\\\\.)*)"`
      );
      const m = html.match(re);
      if (m) data[key] = m[1].split('\\/').join('/');
    }
    for (const key of ['num_mess', 'mess_id_raw', 'secret_del_mess']) {
      const re = new RegExp(
        `(?<![A-Za-z0-9_])${key}:"((?:[^"\\\\]|\\\\.)*)"|` +
        `(?<![A-Za-z0-9_])${key}:(\\d+)`
      );
      const m = html.match(re);
      if (m) data[key] = m[1] !== undefined ? m[1] : Number(m[2]);
    }
    const cm = html.match(/cur_msg_id:"((?:[^"\\]|\\.)*)"|cur_msg_id:(null)/);
    data.cur_msg_id = cm ? (cm[1] !== undefined ? cm[1] : null) : null;
    if (typeof data.num_mess === 'string') {
      data.num_mess = parseInt(data.num_mess, 10) || 0;
    }
    return data;
  }

  async domains({ force = false, ttl = 600 } = {}) {
    const now = Date.now();
    if (
      !force &&
      this._domainsCache !== null &&
      now - this._domainsCachedAt < ttl * 1000
    ) {
      return this._domainsCache;
    }

    if (!this._apiToken) await this._getPage();

    for (let attempt = 0; attempt < 2; attempt += 1) {
      const res = await this._request(`${this.baseUrl}/api/domains.php`, {
        headers: {
          Origin: this.baseUrl,
          Referer: `${this.baseUrl}/`,
          'X-Requested-With': 'XMLHttpRequest',
          'X-API-Token': this._apiToken || '',
          Accept: 'application/json, text/javascript, */*; q=0.01',
        },
      });
      if ((res.status === 401 || res.status === 403) && attempt === 0) {
        try { if (res.body) await res.body.cancel(); } catch {}
        await this._getPage();
        continue;
      }
      if (!res.ok) throw new GeneratorMailError(`HTTP ${res.status}`);
      const data = await res.json();
      if (!Array.isArray(data)) {
        throw new GeneratorMailError('Format respons domains tidak dikenal');
      }
      const clean = [];
      for (const item of data) {
        if (typeof item === 'string') {
          clean.push({
            ascii: item.toLowerCase(),
            display: item,
            idn: false,
            wc: '',
          });
        } else if (item && typeof item === 'object' && item.ascii) {
          clean.push({
            ascii: String(item.ascii).toLowerCase(),
            display: item.display || item.ascii,
            idn: Boolean(item.idn),
            wc: item.wc || '',
          });
        }
      }
      this._domainsCache = clean;
      this._domainsCachedAt = Date.now();
      return clean;
    }
    throw new GeneratorMailError('Gagal mengambil daftar domain');
  }

  static randomUsername(length = 10) {
    const len = Math.max(6, Math.min(25, length));
    const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let out =
      'abcdefghijklmnopqrstuvwxyz'[crypto.randomInt(26)];
    for (let i = 1; i < len; i += 1) {
      out += alphabet[crypto.randomInt(alphabet.length)];
    }
    return out;
  }

  async newInbox(username = null, domain = null) {
    if (!domain) {
      const domains = await this.domains();
      if (!domains.length) throw new GeneratorMailError('Daftar domain kosong');
      domain = domains[crypto.randomInt(domains.length)].ascii;
    }
    domain = String(domain).trim().toLowerCase().replace(/^@+/, '');
    username = String(username || GeneratorMail.randomUsername())
      .trim()
      .toLowerCase();
    if (!/^[a-z0-9][a-z0-9._+-]{0,24}$/.test(username)) {
      throw new Error(
        'Username hanya boleh huruf kecil/angka/._+- (maks 25, diawali alfanumerik)'
      );
    }
    this.user = username;
    this.domain = domain;
    const html = await this._getPage(this._ctxList());
    const rendered = html.match(/id="email_ch_text"[^>]*>([^<]+)</);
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
    let user;
    let dom;
    if (domain) {
      user = String(email).trim().toLowerCase();
      dom = String(domain).trim().toLowerCase().replace(/^@+/, '');
    } else {
      const raw = String(email || '').trim().toLowerCase();
      if (!raw.includes('@')) throw new Error('Format email harus user@domain');
      const idx = raw.lastIndexOf('@');
      user = raw.slice(0, idx);
      dom = raw.slice(idx + 1).replace(/^@+/, '');
    }
    if (!user || !dom) throw new Error('Email tidak valid');
    this.user = user;
    this.domain = dom;
    await this._getPage(this._ctxList());
    return this.email;
  }

  _requireInbox() {
    if (!(this.user && this.domain)) {
      throw new GeneratorMailError(
        'Belum ada inbox aktif. Panggil newInbox()/setInbox() dulu.'
      );
    }
  }

  static _parseRow(html, onclickPath, rowClass, pos) {
    const segment = html.slice(pos, pos + 2500);
    const field = (cls) => {
      const m = segment.match(
        new RegExp(`class="[^"]*\\b${cls}\\b[^"]*">([\\s\\S]*?)</div>`)
      );
      return m ? cleanInline(m[1]) : '';
    };
    const link = onclickPath.trim().replace(/^\/+|\/+$/g, '');
    return {
      id: link.split('/').pop(),
      link,
      sender: field('from_div_45g45gg'),
      subject: field('subj_div_45g45gg'),
      date: field('time_div_45g45gg'),
      unread: rowClass.includes('list-group-item-success'),
    };
  }

  static _parseSummaryHead(html) {
    const marker = html.match(/<div id="mail-summary-head"[^>]*>/);
    if (!marker) return null;
    const inner = extractDivInner(html, marker.index);
    const field = (cls) => {
      const m = inner.match(
        new RegExp(`class="[^"]*\\b${cls}\\b[^"]*">([\\s\\S]*?)</div>`)
      );
      return m ? cleanInline(m[1]) : '';
    };
    return {
      sender: field('from_div_45g45gg'),
      subject: field('subj_div_45g45gg'),
      date: field('time_div_45g45gg'),
    };
  }

  async listMessages(page = 1) {
    this._requireInbox();
    const ctx = page === 1 ? this._ctxList() : this._ctxPage(page);
    const html = await this._getPage(ctx);
    const messages = [];
    const rowRe = /onclick="loadInboxClientSide\('([^']+)'\)"\s+class="([^"]*)"/g;
    let m;
    while ((m = rowRe.exec(html)) !== null) {
      messages.push(
        GeneratorMail._parseRow(html, m[1], m[2], rowRe.lastIndex)
      );
    }
    if (!messages.length) {
      const summary = GeneratorMail._parseSummaryHead(html);
      const site = GeneratorMail._parseSiteData(html);
      const msgId = site.cur_msg_id;
      if (summary && msgId && msgId !== 'page_is_1') {
        messages.push({
          id: msgId,
          link: `${this.domain}/${this.user}/${msgId}`,
          sender: summary.sender,
          subject: summary.subject,
          date: summary.date,
          unread: null,
        });
      }
    }
    return messages;
  }

  async getMessage(msgId) {
    this._requireInbox();
    msgId = String(msgId).trim().replace(/^\/+|\/+$/g, '').split('/').pop();
    const html = await this._getPage(this._ctxMsg(msgId));
    const marker = html.match(/<div[^>]*id="mail-summary-body"[^>]*>/);
    if (!marker) {
      throw new MessageNotFoundError(
        `Pesan ${msgId} tidak ditemukan di ${this.email}`
      );
    }
    const summaryHtml = html.slice(marker.index);

    const headerAfter = (label) => {
      const m = summaryHtml.match(
        new RegExp(
          `<span[^>]*>${label}: </span>\\s*<span[^>]*>([\\s\\S]*?)</span>`
        )
      );
      return m ? cleanInline(m[1]) : '';
    };

    let sender = headerAfter('From');
    const to = headerAfter('To');
    if (!sender) {
      const head = GeneratorMail._parseSummaryHead(html) || {};
      sender = head.sender || '';
    }

    const subjectMatch = summaryHtml.match(
      /<h1 class="g8r subj-h1">([\s\S]*?)<\/h1>/
    );
    const subject = subjectMatch ? cleanInline(subjectMatch[1]) : '';

    const dateMatch = summaryHtml.match(/<span>Received: <\/span><span>([^<]*)/);
    let date = dateMatch ? cleanInline(dateMatch[1]) : '';
    if (!date) {
      const head = GeneratorMail._parseSummaryHead(html) || {};
      date = head.date || '';
    }

    let bodyHtml = '';
    let plain = false;
    const bodyMarker = summaryHtml.match(
      /<div[^>]*class="[^"]*\bmess_bodiyy\b[^"]*"[^>]*>/
    );
    if (bodyMarker) {
      const clsMatch = bodyMarker[0].match(/class="([^"]*)"/);
      plain = clsMatch ? clsMatch[1].split(/\s+/).includes('plain') : false;
      bodyHtml = extractDivInner(summaryHtml, bodyMarker.index).trim();
    }
    const bodyText = htmlToText(bodyHtml);

    const links = [];
    const linkRe = /<a\s+[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
    let lm;
    while ((lm = linkRe.exec(bodyHtml)) !== null) {
      const url = decodeEntities(lm[1]).trim();
      const text = cleanInline(decodeEntities(lm[2]));
      if (!url || url.startsWith('#')) continue;
      links.push({ url, text });
    }

    const attachments = [];
    const attRe =
      /<a\s+[^>]*class="[^"]*atch-link[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>(?:\s*<span[^>]*class="[^"]*atch-size[^"]*">\(([\s\S]*?)\)<\/span>)?/gi;
    let am;
    while ((am = attRe.exec(summaryHtml)) !== null) {
      const href = decodeEntities(am[1]).trim();
      let filename = cleanInline(decodeEntities(am[2]));
      filename = filename.replace(/^[^\w.\-()[\] ]+\s*/u, '').trim();
      attachments.push({
        filename,
        size: cleanInline(am[3] || ''),
        url: new URL(href, `${this.baseUrl}/`).toString(),
        path: href,
      });
    }

    const otps = extractOtps(`${subject}\n${bodyText}`);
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
      otps,
    };
  }

  async waitForMessage(timeout = 120, poll = 2, includeExisting = false) {
    this._requireInbox();
    let seen = new Set();
    if (includeExisting) {
      const existing = await this.listMessages();
      if (existing.length) return this.getMessage(existing[0].id);
    } else {
      seen = new Set((await this.listMessages()).map((m) => m.id));
    }
    const deadline = Date.now() + timeout * 1000;
    for (;;) {
      for (const summary of await this.listMessages()) {
        if (!seen.has(summary.id)) return this.getMessage(summary.id);
      }
      if (Date.now() >= deadline) {
        throw new TimeoutError(
          `Tidak ada email baru dalam ${timeout} detik untuk ${this.email}`
        );
      }
      await sleep(Math.max(0.2, poll) * 1000);
    }
  }

  async waitForOtp(timeout = 120, poll = 2, includeExisting = false) {
    this._requireInbox();
    if (includeExisting) {
      for (const summary of await this.listMessages()) {
        const detail = await this.getMessage(summary.id);
        if (detail.otp) {
          return {
            email: this.email,
            otp: detail.otp,
            otps: detail.otps,
            message: detail,
          };
        }
      }
      return this._waitNewOtp(new Set(), timeout, poll);
    }
    const seen = new Set((await this.listMessages()).map((m) => m.id));
    return this._waitNewOtp(seen, timeout, poll);
  }

  async _waitNewOtp(seen, timeout, poll) {
    this._requireInbox();
    const deadline = Date.now() + timeout * 1000;
    for (;;) {
      const summaries = await this.listMessages();
      for (const summary of [...summaries].reverse()) {
        if (seen.has(summary.id)) continue;
        seen.add(summary.id);
        const detail = await this.getMessage(summary.id);
        if (detail.otp) {
          return {
            email: this.email,
            otp: detail.otp,
            otps: detail.otps,
            message: detail,
          };
        }
      }
      if (Date.now() >= deadline) {
        throw new TimeoutError(
          `Tidak menemukan OTP dalam ${timeout} detik untuk ${this.email}`
        );
      }
      await sleep(Math.max(0.2, poll) * 1000);
    }
  }

  async downloadAttachment(msgId, index = 1, outDir = '.') {
    const detail = await this.getMessage(msgId);
    const atts = detail.attachments;
    if (index < 1 || index > atts.length) {
      throw new RangeError(`Pesan ${msgId} hanya punya ${atts.length} attachment`);
    }
    const att = atts[index - 1];
    const res = await this._request(att.url, {
      headers: { Referer: `${this.baseUrl}/` },
    });
    if (!res.ok) throw new GeneratorMailError(`HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    let filename = att.filename || `attachment_${index}`;
    const cd = res.headers.get('content-disposition') || '';
    const cdMatch = cd.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
    if (cdMatch) filename = decodeEntities(cdMatch[1]);
    filename = path.basename(filename) || `attachment_${index}`;
    fs.mkdirSync(outDir, { recursive: true });
    const target = path.join(outDir, filename);
    fs.writeFileSync(target, buf);
    return target;
  }

  _secret(html) {
    const site = GeneratorMail._parseSiteData(html);
    const secret = site.secret_del_mess || '';
    if (!secret) {
      throw new GeneratorMailError('secret_del_mess tidak ditemukan di halaman');
    }
    return String(secret);
  }

  async _postAction(data) {
    const body = new URLSearchParams(data).toString();
    const res = await this._request(`${this.baseUrl}/mark_remove.php`, {
      method: 'POST',
      headers: {
        Origin: this.baseUrl,
        Referer: `${this.baseUrl}/`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
    });
    if (!res.ok) throw new GeneratorMailError(`HTTP ${res.status}`);
    return (await res.text()).trim();
  }

  async deleteMessage(msgId) {
    this._requireInbox();
    msgId = String(msgId).trim().replace(/^\/+|\/+$/g, '').split('/').pop();
    const html = await this._getPage(this._ctxMsg(msgId));
    const secret = this._secret(html);
    const result = await this._postAction({ delete_mess: secret });
    if (!result.toLowerCase().includes('deleted successfully')) {
      throw new GeneratorMailError(`Gagal hapus pesan: ${result.slice(0, 120)}`);
    }
    return true;
  }

  async deleteAll() {
    this._requireInbox();
    const html = await this._getPage(this._ctxList());
    const secret = this._secret(html);
    const result = await this._postAction({ delete_all: secret });
    if (!result.toLowerCase().includes('deleted successfully')) {
      throw new GeneratorMailError(
        `Gagal hapus semua pesan: ${result.slice(0, 120)}`
      );
    }
    return true;
  }

  async markAllRead() {
    this._requireInbox();
    const html = await this._getPage(this._ctxList());
    const secret = this._secret(html);
    const result = await this._postAction({ mark: secret });
    if (!result.toLowerCase().includes('marked successfully')) {
      throw new GeneratorMailError(
        `Gagal menandai pesan: ${result.slice(0, 120)}`
      );
    }
    return true;
  }
}

export { extractOtp, extractOtps, htmlToText };

