// @ts-nocheck
/*
 * Ayaka Motion Rest Api | ayakasync.biz.id
 * ©Ayaka
 * EzMaker AI engine (guest) — dipakai oleh router/image/ezmaker.ts
 */
import crypto from 'node:crypto';
const API = 'https://api.ezmaker.ai/api/v1';
const SITE = 'https://ezmaker.ai';
const BRAND_ID = 37;
const APP_ID = 'pixnova';
const PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQCwlO+boC6cwRo3UfXVBadaYwcX
0zKS2fuVNY2qZ0dgwb1NJ+/Q9FeAosL4ONiosD71on3PVYqRUlL5045mvH2K9i8b
AFVMEip7E6RMK6tKAAif7xzZrXnP1GZ5Rijtqdgwh+YmzTo39cuBCsZqK9oEoeQ3
r/myG9S+9cR5huTuFQIDAQAB
-----END PUBLIC KEY-----`;
export const WATERMARK_TYPES = ['auto', 'mark', 'text', 'logo', 'emoji', 'objects'];
const fail = (code, message) => { throw Object.assign(new Error(message), { code }); };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const BRAND_KEY = crypto.createHash('md5').update('ezmaker.ai').digest('hex').substring(8, 24);
const THEME_VERSION = '83EmcUoQTUv50LhNx0VrdcK8rcGexcP35FcZDcpgWsAXEyO4xqL5shCY6sFIWB2Q';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const randKey = () => Array.from(crypto.randomBytes(16), b => CHARS[b % 62]).join('');
const aesB64 = (text, key) => { const c = crypto.createCipheriv('aes-128-cbc', Buffer.from(key), Buffer.from(key)); return Buffer.concat([c.update(text, 'utf8'), c.final()]).toString('base64'); };
const rsaB64 = text => crypto.publicEncrypt({ key: PUBLIC_KEY, padding: crypto.constants.RSA_PKCS1_PADDING }, Buffer.from(text)).toString('base64');
// fingerprint acak per instance server (hex 32)
const FINGERPRINT = crypto.randomBytes(16).toString('hex');
const baseHeaders = () => ({ 'brand-key': BRAND_KEY, 'theme-version': THEME_VERSION, 'X-code': String(Date.now()), origin: SITE, referer: `${SITE}/`, 'user-agent': UA });
const apiHeaders = (fnName, options = {}) => {
  const fp = options.fingerprint || FINGERPRINT, key = randKey(), guide = rsaB64(key);
  return { ...baseHeaders(), fp, fp1: aesB64(`${APP_ID}:${fp}`, key), 'x-guide': guide, ...(fnName ? { nonce: fnName } : {}), 'content-type': 'application/json' };
};
const uploadHeaders = () => { const key = randKey(), guide = rsaB64(key); return { ...baseHeaders(), 'x-guide': guide, 'x-sign': aesB64(`${APP_ID}:${crypto.randomUUID()}:${guide}`, key) }; };
const readJson = async response => {
  const data = await response.json().catch(() => null);
  if (!response.ok || data?.code !== 200) fail(data?.detail?.code || data?.code || response.status, data?.detail?.message || (typeof data?.detail === 'string' ? data.detail : '') || data?.message || `Permintaan AI gagal (${response.status})`);
  return data.data;
};
const post = async (path, body, fnName, options = {}) => {
  const send = opts => fetch(`${API}${path}`, { method: 'POST', headers: apiHeaders(fnName, opts), body: JSON.stringify({ ...body, request_from: BRAND_ID, origin_from: BRAND_KEY }), signal: AbortSignal.timeout(20000) });
  let response = await send(options);
  // kuota tamu per fingerprint habis (429) -> coba sekali lagi dengan fingerprint baru (hanya untuk membuat task)
  if (response.status === 429 && !options.fingerprint && path === '/aikit/create') {
    const fp = crypto.randomBytes(16).toString('hex');
    response = await send({ ...options, fingerprint: fp });
    if (response.ok) options.fingerprint = fp;
  }
  return readJson(response);
};
/** Upload gambar (Buffer) ke CDN EzMaker, hasilnya path yang dipakai sebagai source_image */
export const uploadImage = async (buffer, fnName, mime = 'image/jpeg', filename = 'image.jpg') => {
  const fd = new FormData();
  fd.append('file', new Blob([buffer], { type: mime }), filename);
  fd.append('fn_name', fnName);
  fd.append('request_from', String(BRAND_ID));
  fd.append('origin_from', BRAND_KEY);
  const data = await readJson(await fetch(`${API}/aikit/upload-img-cdn`, { method: 'POST', headers: uploadHeaders(), body: fd, signal: AbortSignal.timeout(25000) }));
  const path = data?.url || data?.path;
  if (!path) fail('EZMAKER_UPLOAD', 'Upload gambar ke server AI gagal');
  return path;
};
export const createTask = async (fnName, input = {}, options = {}) => {
  const data = await post('/aikit/create', { fn_name: fnName, call_type: options.callType ?? 3, input: { ...input, request_from: BRAND_ID } }, fnName, options);
  return { taskId: data.task_id, fnName, callType: options.callType ?? 3, consumeType: data.points_type ?? data.point_type ?? 0, queueLength: data.queue_len ?? null, rank: data.rank ?? null };
};
export const checkStatus = async (task, options = {}) => {
  const data = await post('/aikit/check-status', { task_id: task.taskId, fn_name: task.fnName, call_type: task.callType ?? 3, consume_type: task.consumeType ?? 0 }, task.fnName, options);
  const result = Array.isArray(data.result_image) ? data.result_image[0] : data.result_image || data.result_video || data.result_url || null;
  return { status: data.status, statusName: data.status === 2 ? 'done' : data.status === 1 ? 'running' : data.status === 0 ? 'queued' : 'failed', resultUrl: result ? (/^https?:\/\//.test(result) ? result : `https://temp.ezmaker.ai/${result}`) : null, error: data.error || null, raw: data };
};
export const runTool = async (fnName, input = {}, options = {}) => {
  const task = await createTask(fnName, input, options);
  const deadline = Date.now() + (options.timeoutMs ?? 300000);
  while (Date.now() < deadline) {
    await sleep(options.pollMs ?? 3000);
    const state = await checkStatus(task, options);
    if (state.status === 2) return { ...task, ...state };
    if (state.status !== 0 && state.status !== 1) fail('EZMAKER_TASK_FAILED', state.error || 'Proses AI gagal');
  }
  fail('EZMAKER_TIMEOUT', 'Proses AI terlalu lama, coba lagi');
};
// semua tool menerima Buffer gambar -> upload -> proses -> hasil URL
const TOOLS = {
  removebg: { fn: 'remove-bg', callType: 3 },
  enhance: { fn: 'enhance-img', callType: 1 },
  upscale: { fn: 'demo-image-upscaler', callType: 3 },
  watermark: { fn: 'remove-mark', callType: 3 },
  eraser: { fn: 'demo-magic-eraser', callType: 1 },
  object: { fn: 'demo-object-remover-v1', callType: 3 },
  colorize: { fn: 'demo-photo-colorizer', callType: 3 },
};
const run = (tool, buffer, input = {}, options = {}) => {
  const t = TOOLS[tool];
  return uploadImage(buffer, t.fn, options.mime, options.filename).then(src => runTool(t.fn, { source_image: src, ...input }, { ...options, callType: t.callType }));
};
export const removeBackground = (buffer, options = {}) => run('removebg', buffer, {}, options);
export const enhancePhoto = (buffer, options = {}) => run('enhance', buffer, { creative: options.creative ?? 0.35 }, options);
export const upscaleImage = (buffer, options = {}) => run('upscale', buffer, { scale: options.scale ?? 2 }, options);
export const removeWatermark = (buffer, options = {}) => {
  const type = options.type || 'auto';
  if (!WATERMARK_TYPES.includes(type)) fail('EZMAKER_BAD_TYPE', `type harus salah satu: ${WATERMARK_TYPES.join(', ')}`);
  return run('watermark', buffer, { type, ...(options.prompt ? { prompt: options.prompt } : {}) }, options);
};
// demo-magic-eraser sering error di server EzMaker -> cadangan ke object remover (hasil setara)
export const magicEraser = (buffer, options = {}) => run('eraser', buffer, { type: 'objects', prompt: options.prompt || '' }, options)
  .catch(() => run('object', buffer, { type: 'remover', prompt: options.prompt || '' }, options));
export const removeObject = (buffer, options = {}) => run('object', buffer, { type: 'remover', prompt: options.prompt || '' }, options);
export const colorizePhoto = (buffer, options = {}) => run('colorize', buffer, {}, options);
