import { readFileSync } from 'node:fs';

export const SITE = 'iloveimg';
export const BASE_URL = 'https://www.iloveimg.com';
export const USER_AGENT = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
export const DEFAULT_TIMEOUT_MS = 90000;
export const PAGE_CACHE_MS = 10 * 60 * 1000;
export const API_VERSION = 'v1';
export const UPSCALE_TOOL = 'upscaleimage';
export const SCALES = Object.freeze([2, 4]);
export const DEFAULT_SCALE = 2;
export const TIERS = Object.freeze(['standard', 'advanced']);
export const DEFAULT_TIER = 'standard';
export const MAX_INPUT_BYTES = 6 * 1024 * 1024;
export const TOOL_PAGES = Object.freeze({
  upscaleimage: '/upscale-image'
});
export const ENDPOINTS = Object.freeze({
  gensp: '/b/gensp/{tool}',
  upload: '/{apiVersion}/upload',
  upscale: '/{apiVersion}/upscale'
});

export class IloveimgError extends Error {
  constructor(message, details = {}) {
    super(message, details.cause ? { cause: details.cause } : undefined);
    this.name = 'IloveimgError';
    this.status = details.status ?? null;
    this.code = details.code ?? null;
    this.payload = details.payload ?? null;
    this.url = details.url ?? null;
    this.method = details.method ?? null;
  }
}

function optionsObject(options) {
  if (options === undefined || options === null) return {};
  if (typeof options !== 'object' || Array.isArray(options)) throw new TypeError('options must be an object');
  return options;
}

function requireText(value, name) {
  if (typeof value !== 'string' || !value.trim()) throw new TypeError(`${name} must be a non-empty string`);
  return value.trim();
}

function normalizeScale(value) {
  if (value === undefined || value === null || value === '') return DEFAULT_SCALE;
  const n = typeof value === 'string' ? Number(value) : value;
  if (!SCALES.includes(n)) throw new RangeError(`scale must be one of ${SCALES.join(', ')} (got: ${value})`);
  return n;
}

function normalizeTier(value) {
  if (value === undefined || value === null || value === '') return DEFAULT_TIER;
  const t = String(value).trim().toLowerCase();
  if (!TIERS.includes(t)) throw new TypeError(`tier must be one of ${TIERS.join(', ')} (got: ${value})`);
  return t;
}

function jpegSize(buffer) {
  let i = 2;
  while (i + 9 < buffer.length) {
    if (buffer[i] !== 0xff) {
      i += 1;
      continue;
    }
    const marker = buffer[i + 1];
    if (marker === 0xff) {
      i += 1;
      continue;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) {
      i += 2;
      continue;
    }
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { width: buffer.readUInt16BE(i + 7), height: buffer.readUInt16BE(i + 5) };
    }
    i += 2 + buffer.readUInt16BE(i + 2);
  }
  return { width: null, height: null };
}

export function sniffImage(buffer) {
  if (!Buffer.isBuffer(buffer)) buffer = Buffer.from(buffer ?? new Uint8Array());
  if (buffer.length > 24 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return { mime: 'image/png', ext: 'png', width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  }
  if (buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8) {
    return { mime: 'image/jpeg', ext: 'jpg', ...jpegSize(buffer) };
  }
  if (buffer.length > 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
    return { mime: 'image/webp', ext: 'webp', width: null, height: null };
  }
  if (buffer.length >= 10 && buffer.toString('ascii', 0, 4) === 'GIF8') {
    return { mime: 'image/gif', ext: 'gif', width: buffer.readUInt16LE(6), height: buffer.readUInt16LE(8) };
  }
  return { mime: 'application/octet-stream', ext: 'bin', width: null, height: null };
}

function resolveInput(data, opts = {}) {
  let buffer;
  if (typeof data === 'string') {
    buffer = readFileSync(data);
  } else if (Buffer.isBuffer(data)) {
    buffer = data;
  } else if (data instanceof Uint8Array) {
    buffer = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  } else {
    throw new TypeError('input must be a file path, Buffer, or Uint8Array');
  }
  if (!buffer.length) throw new RangeError('input is empty');
  if (buffer.length > MAX_INPUT_BYTES) throw new RangeError(`input exceeds the ${MAX_INPUT_BYTES / 1048576}MB limit`);
  const sniffed = sniffImage(buffer);
  const name = opts.name === undefined || opts.name === null || opts.name === ''
    ? `image.${sniffed.ext}`
    : requireText(opts.name, 'name');
  const mimeType = opts.mimeType ? requireText(opts.mimeType, 'mimeType') : sniffed.mime;
  return { buffer, name, mimeType, sniffed };
}

export function parseConfig(html) {
  const source = String(html ?? '');
  const marker = source.indexOf('ilovepdfConfig');
  if (marker === -1) throw new IloveimgError('ilovepdfConfig not found in page', { code: 'no_config' });
  const start = source.indexOf('{', marker);
  if (start === -1) throw new IloveimgError('ilovepdfConfig block malformed', { code: 'no_config' });
  let depth = 0;
  let end = -1;
  let inStr = false;
  let esc = false;
  for (let i = start; i < source.length; i += 1) {
    const c = source[i];
    if (esc) {
      esc = false;
      continue;
    }
    if (c === '\\') {
      esc = true;
      continue;
    }
    if (c === '"') {
      inStr = !inStr;
      continue;
    }
    if (inStr) continue;
    if (c === '{') depth += 1;
    else if (c === '}') {
      depth -= 1;
      if (depth === 0) {
        end = i + 1;
        break;
      }
    }
  }
  if (end === -1) throw new IloveimgError('ilovepdfConfig block unterminated', { code: 'no_config' });
  const config = tryParse(source.slice(start, end));
  if (!config) throw new IloveimgError('ilovepdfConfig is not valid JSON', { code: 'no_config' });
  const taskMatch = /ilovepdfConfig\.taskId\s*=\s*'([^']+)'/.exec(source);
  if (taskMatch) config.taskId = taskMatch[1];
  return config;
}

export function workerUrl(server, site = SITE) {
  const s = requireText(server, 'server');
  const t = requireText(site, 'site');
  return `https://${s}.${t}.com`;
}

export function pickWorker(servers, site = SITE, exclude = []) {
  if (!Array.isArray(servers) || !servers.length) throw new IloveimgError('No worker servers available', { code: 'no_servers' });
  const excluded = new Set(Array.isArray(exclude) ? exclude.map(String) : [String(exclude)]);
  const pool = [...new Set(servers.map(String))].filter((s) => !excluded.has(s));
  if (!pool.length) throw new IloveimgError('All worker servers exhausted', { code: 'no_servers' });
  const server = pool[Math.floor(Math.random() * pool.length)];
  return { server, url: workerUrl(server, site) };
}

function fixedWorker(worker, config) {
  const raw = requireText(worker, 'worker').replace(/\/+$/, '');
  const host = raw.startsWith('https://') ? raw.slice(8) : raw.startsWith('http://') ? raw.slice(7) : raw;
  const server = host.split('.')[0];
  const site = config?.site ?? SITE;
  if (!host.endsWith(`.${site}.com`)) throw new IloveimgError(`Worker host does not belong to ${site}: ${host}`, { code: 'bad_worker' });
  return { server, url: raw };
}

function tryParse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function firstLine(text) {
  const line = String(text ?? '').trim().split(/\r?\n/)[0].trim();
  return line && !line.startsWith('<') ? line.slice(0, 300) : '';
}

function errorBody(parsed) {
  return parsed?.error && typeof parsed.error === 'object' ? parsed.error : parsed;
}

function errorFromResponse(response, text, url, method) {
  const status = response.status;
  const parsed = tryParse(text);
  const err = errorBody(parsed);
  const message = (parsed ? null : firstLine(text)) || (typeof err?.message === 'string' && err.message) || `HTTP ${status}`;
  const raw = err?.code ?? err?.type ?? parsed?.code ?? null;
  const code = raw === 'free-premium-exhausted' ? 'limit_exceeded' : raw;
  return new IloveimgError(message, { status, code, payload: parsed, url, method });
}

async function send(url, options = {}) {
  const { method = 'GET', headers = {}, body, timeoutMs = DEFAULT_TIMEOUT_MS, as = 'text' } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response;
  let data;
  try {
    response = await fetch(url, { method, headers, body, signal: controller.signal });
    data = as === 'binary' ? Buffer.from(await response.arrayBuffer()) : await response.text();
  } catch (error) {
    clearTimeout(timer);
    const timedOut = error?.name === 'AbortError';
    throw new IloveimgError(timedOut ? 'Request timed out' : 'Network error', {
      code: timedOut ? 'timeout' : 'network_error',
      url,
      method,
      cause: error
    });
  }
  clearTimeout(timer);
  if (!response.ok) throw errorFromResponse(response, typeof data === 'string' ? data : '', url, method);
  return { status: response.status, headers: response.headers, data };
}

function authHeaders(options, config) {
  const headers = {
    'User-Agent': options.userAgent ?? USER_AGENT,
    Accept: 'application/json'
  };
  if (config?.token) headers.Authorization = `Bearer ${config.token}`;
  return headers;
}

const _pageCache = new Map();
export function clearPageCache() {
  _pageCache.clear();
}

export async function getToolPage(tool = UPSCALE_TOOL, options = {}) {
  const opts = optionsObject(options);
  const name = requireText(tool, 'tool');
  const page = TOOL_PAGES[name] ?? opts.page ?? null;
  if (!page) throw new IloveimgError(`No known page for tool: ${tool}`, { code: 'unknown_tool' });
  const cached = _pageCache.get(name);
  if (cached && !opts.refresh && Date.now() - cached.at < (opts.cacheMs ?? PAGE_CACHE_MS)) return cached.value;
  const url = `${BASE_URL}${page}`;
  const result = await send(url, {
    headers: {
      'User-Agent': opts.userAgent ?? USER_AGENT,
      Accept: 'text/html,application/xhtml+xml'
    },
    timeoutMs: opts.timeoutMs
  });
  const config = parseConfig(result.data);
  const value = { config, html: result.data, url };
  _pageCache.set(name, { at: Date.now(), value });
  return value;
}

export async function getSp(tool = UPSCALE_TOOL, options = {}) {
  const opts = optionsObject(options);
  const name = requireText(tool, 'tool');
  const tier = normalizeTier(opts.tier);
  const preview = opts.preview ?? true;
  const params = new URLSearchParams({ ts: String(Date.now()) });
  if (tier === 'advanced') params.set('ai_tier', 'advanced');
  if (preview) params.set('preview', '1');
  const url = `${BASE_URL}/b/gensp/${encodeURIComponent(name)}?${params}`;
  const result = await send(url, {
    headers: {
      'User-Agent': opts.userAgent ?? USER_AGENT,
      Accept: 'application/json',
      'Content-Type': 'application/json'
    },
    timeoutMs: opts.timeoutMs
  });
  const parsed = tryParse(result.data);
  if (!parsed || typeof parsed.payload !== 'string' || !parsed.payload) {
    throw new IloveimgError('Invalid gensp response', { code: 'bad_gensp', status: result.status, url, method: 'GET' });
  }
  return { payload: parsed.payload, exp: parsed.exp ?? null, remaining: parsed.remaining ?? null };
}

export async function upload(data, options = {}) {
  const opts = optionsObject(options);
  const config = opts.config;
  if (!config || typeof config !== 'object') throw new TypeError('options.config is required');
  if (!config.token) throw new IloveimgError('config missing token', { code: 'no_token' });
  if (!config.taskId) throw new IloveimgError('config missing taskId', { code: 'no_task' });
  const input = resolveInput(data, opts);
  const worker = opts.worker ?? pickWorker(config.servers, config.site).url;
  const form = new FormData();
  form.append('file', new Blob([input.buffer], { type: input.mimeType }), input.name);
  form.append('name', input.name);
  form.append('task', String(config.taskId));
  form.append('preview', '1');
  const url = `${worker}/${API_VERSION}/upload`;
  const result = await send(url, {
    method: 'POST',
    headers: authHeaders(opts, config),
    body: form,
    timeoutMs: opts.timeoutMs
  });
  const parsed = tryParse(result.data);
  if (!parsed || typeof parsed.server_filename !== 'string' || !parsed.server_filename) {
    throw new IloveimgError('Upload response missing server_filename', { code: 'bad_upload', status: result.status, url, method: 'POST' });
  }
  return { serverFilename: parsed.server_filename, worker, response: parsed };
}

export async function upscale(data, options = {}) {
  const opts = optionsObject(options);
  const scale = normalizeScale(opts.scale);
  const tier = normalizeTier(opts.tier);
  const input = resolveInput(data, opts);
  const retries = Number.isInteger(opts.retries) && opts.retries > 0 ? Math.min(opts.retries, 5) : 3;
  const pinned = opts.worker ? fixedWorker(opts.worker, opts.config) : null;
  const used = [];
  let lastError = null;
  for (let attempt = 0; attempt < retries; attempt += 1) {
    let config = opts.config ?? null;
    try {
      if (!config) {
        const page = await getToolPage(UPSCALE_TOOL, { refresh: attempt > 0 && used.length > 0, timeoutMs: opts.timeoutMs });
        config = page.config;
      }
      const worker = pinned ?? pickWorker(config.servers, config.site, used);
      used.push(worker.server);
      const sp = (await getSp(UPSCALE_TOOL, { tier, preview: opts.preview ?? true, timeoutMs: opts.timeoutMs })).payload;
      const up = await upload(input.buffer, {
        config,
        worker: worker.url,
        name: input.name,
        mimeType: input.mimeType,
        timeoutMs: opts.timeoutMs
      });
      const form = new FormData();
      form.append('task', String(config.taskId));
      form.append('server_filename', up.serverFilename);
      form.append('scale', String(scale));
      form.append('sp', sp);
      if (opts.customInt !== undefined && opts.customInt !== null) form.append('custom_int', String(opts.customInt));
      const url = `${worker.url}/${API_VERSION}/upscale`;
      const result = await send(url, {
        method: 'POST',
        headers: authHeaders(opts, config),
        body: form,
        timeoutMs: opts.timeoutMs,
        as: 'binary'
      });
      const image = sniffImage(result.data);
      if (!image.mime.startsWith('image/')) throw new IloveimgError('Upscale response is not an image', { code: 'bad_response', status: result.status, url, method: 'POST' });
      return { buffer: result.data, ...image, bytes: result.data.length, scale, tier, worker: worker.url, taskId: config.taskId, serverFilename: up.serverFilename };
    } catch (error) {
      lastError = error;
      if (error instanceof IloveimgError && error.status >= 400 && error.status < 500) {
        if (error.status === 400 && /task/i.test(`${error.code ?? ''} ${error.message ?? ''}`)) {
          clearPageCache();
          continue;
        }
        throw error;
      }
      if (attempt < retries - 1) await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
    }
  }
  throw lastError ?? new IloveimgError('Upscale failed', { code: 'unknown' });
}

export default {
  SITE,
  BASE_URL,
  USER_AGENT,
  DEFAULT_TIMEOUT_MS,
  PAGE_CACHE_MS,
  API_VERSION,
  UPSCALE_TOOL,
  SCALES,
  DEFAULT_SCALE,
  TIERS,
  DEFAULT_TIER,
  MAX_INPUT_BYTES,
  TOOL_PAGES,
  ENDPOINTS,
  IloveimgError,
  sniffImage,
  parseConfig,
  workerUrl,
  pickWorker,
  clearPageCache,
  getToolPage,
  getSp,
  upload,
  upscale
};

