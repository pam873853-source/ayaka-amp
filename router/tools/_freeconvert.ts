// @ts-nocheck
/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * FreeConvert engine (guest / tanpa akun) — dipakai oleh router/tools/freeconvert.ts
 * Semua proses jalan di server Ayaka sendiri, user cukup pakai base URL + API key Ayaka.
 */
const SITE = 'https://www.freeconvert.com';
const API = 'https://api.freeconvert.com/v1';
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const CHUNK_SIZE = 2097152;
const MAX_FILE_BYTES = 1073741824;
const NULL_BEARER = null;
export const TARGETS = [
  '3gp', '7z', 'aac', 'aiff', 'alac', 'amr', 'android-audio', 'android-video', 'apng', 'avi', 'azw3', 'bmp', 'csv',
  'doc', 'docx', 'emf', 'eps', 'epub', 'excel', 'flac', 'flv', 'gif', 'gz', 'html', 'ico', 'ipad-audio', 'ipad-video',
  'iphone-audio', 'iphone-video', 'ipod-audio', 'jpeg', 'jpg', 'kindle-video', 'm4a', 'mkv', 'mobi', 'mobile-video',
  'mov', 'mp3', 'mp4', 'odd', 'odp', 'ods', 'odt', 'ogg', 'ogv', 'pdf', 'png', 'ppt', 'pptx', 'ps', 'psd', 'psp-video',
  'rar', 'rtf', 'svg', 'tar', 'targz', 'text', 'tga', 'tgz', 'tiff', 'txt', 'wav', 'webm', 'webp', 'wma', 'wmf', 'wmv',
  'word', 'xbox-video', 'xls', 'xlsx', 'xml', 'zip'
];
const CATEGORIES = [
  { slug: 'video', name: 'Video Converter', sources: 33, pairs: 849 },
  { slug: 'audio', name: 'Audio Converter', sources: 27, pairs: 611 },
  { slug: 'image', name: 'Image / Vector / RAW Converter', sources: 76, pairs: 923 },
  { slug: 'document', name: 'Document / Office Converter', sources: 33, pairs: 203 },
  { slug: 'ebook', name: 'Ebook / Comic Converter', sources: 10, pairs: 49 },
  { slug: 'archive', name: 'Archive Converter', sources: 7, pairs: 42 }
];
const TOOLS = [
  { slug: 'video-converter', name: 'Video Converter', category: 'Convert', operation: 'convert', provenLive: true, note: 'mp4 to webm proven live anon' },
  { slug: 'audio-converter', name: 'Audio Converter', category: 'Convert', operation: 'convert', provenLive: true, note: 'wav to mp3 proven live anon' },
  { slug: 'image-converter', name: 'Image Converter', category: 'Convert', operation: 'convert', provenLive: true, note: 'png to jpg proven live anon, upload and URL import' },
  { slug: 'document-converter', name: 'Document Converter', category: 'Convert', operation: 'convert', provenLive: true, note: 'pdf to docx proven live anon' },
  { slug: 'ebook-converter', name: 'Ebook Converter', category: 'Convert', operation: 'convert', provenLive: false, note: 'mapped via generic convert, sparse epub/mobi/azw3/pdf graph' },
  { slug: 'pdf-converter', name: 'PDF Converter', category: 'Convert', operation: 'convert', provenLive: true, note: 'pdf to docx proven live anon' },
  { slug: 'archive-converter', name: 'Archive Converter', category: 'Convert', operation: 'convert', provenLive: false, note: 'mapped via generic convert, zip/rar/7z/tar/targz/tgz/gz cross-product' },
  { slug: 'vector-converter', name: 'Vector Converter', category: 'Convert', operation: 'convert', provenLive: false, note: 'mapped via generic convert' },
  { slug: 'ocr-converter', name: 'OCR Converter', category: 'Convert', operation: 'convert', provenLive: false, note: 'mapped, image to text/word pair pages' },
  { slug: 'gif-maker', name: 'GIF Maker / Video to GIF', category: 'Convert', operation: 'convert', provenLive: false, note: 'mapped via generic convert to gif' },
  { slug: 'compress-pdf', name: 'Compress PDF', category: 'Compress', operation: 'compress', provenLive: true, note: 'pdf_compression_level defaults to screen; tiny PDFs may grow instead of shrink' },
  { slug: 'compress-jpeg', name: 'Compress JPEG', category: 'Compress', operation: 'compress', provenLive: false },
  { slug: 'compress-png', name: 'Compress PNG', category: 'Compress', operation: 'compress', provenLive: false },
  { slug: 'image-compressor', name: 'Image Compressor', category: 'Compress', operation: 'compress', provenLive: false },
  { slug: 'video-compressor', name: 'Video Compressor', category: 'Compress', operation: 'compress', provenLive: false, note: 'nvenc codecs are premium' },
  { slug: 'mp3-compressor', name: 'MP3 Compressor', category: 'Compress', operation: 'compress', provenLive: false },
  { slug: 'wav-compressor', name: 'WAV Compressor', category: 'Compress', operation: 'compress', provenLive: false },
  { slug: 'gif-compressor', name: 'GIF Compressor', category: 'Compress', operation: 'compress', provenLive: false },
  { slug: 'merge-pdf', name: 'Merge PDF', category: 'PDF Tools', operation: 'merge', provenLive: true, note: 'merge task takes output_format only; free merge limit 15 files' },
  { slug: 'split-pdf', name: 'Split PDF', category: 'PDF Tools', operation: 'convert', provenLive: false, note: 'mapped pdf to pdf options' },
  { slug: 'crop-pdf', name: 'Crop PDF', category: 'PDF Tools', operation: 'convert', provenLive: false, note: 'mapped pdf to pdf options' },
  { slug: 'rotate-pdf', name: 'Rotate PDF', category: 'PDF Tools', operation: 'convert', provenLive: false, note: 'mapped pdf to pdf options' },
  { slug: 'organize-pdf', name: 'Organize PDF', category: 'PDF Tools', operation: 'convert', provenLive: false, note: 'mapped pdf to pdf options' },
  { slug: 'pdf-page-remover', name: 'PDF Page Remover', category: 'PDF Tools', operation: 'convert', provenLive: false, note: 'mapped pdf to pdf options' },
  { slug: 'extract-pages-from-pdf', name: 'Extract Pages from PDF', category: 'PDF Tools', operation: 'convert', provenLive: false, note: 'mapped pdf to pdf options' },
  { slug: 'extract-images-from-pdf', name: 'Extract Images from PDF', category: 'PDF Tools', operation: 'convert', provenLive: false, note: 'mapped convert_or_extract extract' },
  { slug: 'flatten-pdf', name: 'Flatten PDF', category: 'PDF Tools', operation: 'convert', provenLive: false, note: 'mapped flatten_pdf option' },
  { slug: 'resize-pdf', name: 'Resize PDF', category: 'PDF Tools', operation: 'convert', provenLive: false, note: 'mapped pdf to pdf options' },
  { slug: 'password-protect-pdf', name: 'Password Protect PDF', category: 'PDF Tools', operation: 'convert', provenLive: false, note: 'mapped pdf_protect_password option, own password only' },
  { slug: 'unlock-pdf', name: 'Unlock PDF', category: 'PDF Tools', operation: 'convert', provenLive: false, note: 'own-file password removal, not a cracker' },
  { slug: 'crop-video', name: 'Crop Video', category: 'Editors', operation: 'convert', provenLive: false, note: 'mapped via convert options' },
  { slug: 'video-trimmer', name: 'Video Trimmer', category: 'Editors', operation: 'trim', provenLive: false, note: 'mapped cut_start_trim/cut_end_trim options' },
  { slug: 'unit-converter', name: 'Unit Converter', category: 'Others', operation: null, provenLive: false, note: '732 catalog pages, not run by this module' },
  { slug: 'time-converter', name: 'Time Zone Converter', category: 'Others', operation: null, provenLive: false, note: '3080 catalog pair pages, not run by this module' }
];
const MIME = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp',
  svg: 'image/svg+xml', mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', flac: 'audio/flac', m4a: 'audio/mp4',
  mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', mkv: 'video/x-matroska', avi: 'video/x-msvideo',
  pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', epub: 'application/epub+zip',
  zip: 'application/zip', txt: 'text/plain', csv: 'text/csv', html: 'text/html'
};
export const mimeOf = (ext) => MIME[ext] || 'application/octet-stream';

const fail = (code, message, extra = {}) => { throw Object.assign(new Error(message), { code, ...extra }); };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const isBytes = value => Buffer.isBuffer(value) || value instanceof Uint8Array || value instanceof ArrayBuffer;
const toBuffer = value => Buffer.isBuffer(value) ? value : Buffer.from(value instanceof ArrayBuffer ? new Uint8Array(value) : value);
export const cleanFormat = value => String(value || '').trim().toLowerCase().replace(/^\./, '');
export const extOf = filename => cleanFormat(String(filename || '').split(/[?#]/)[0].split('.').pop());
const baseOf = filename => String(filename || 'file').split(/[\\/]/).pop().replace(/\.[^.]*$/, '') || 'file';
const sanitize = text => String(text || '')
  .replace(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g, '[token]')
  .replace(/Bearer\s+\S+/gi, 'Bearer [redacted]')
  .replace(/(signature|token|api[_-]?key|password|secret)\s*[=:]\s*\S+/gi, '$1=[redacted]')
  .replace(/<[^>]+>/g, ' ').replace(/https?:\/\/\S+/g, '[url]').replace(/\/[A-Za-z0-9._/-]{12,}/g, '[path]')
  .replace(/\s+/g, ' ').trim().slice(0, 300);

export const tools = () => TOOLS.map(item => ({ ...item, url: `${SITE}/${item.slug}` }));

export const catalog = () => ({
  pairs: 2677, sources: 186, targets: TARGETS.length, targetFormats: [...TARGETS],
  categories: CATEGORIES.map(item => ({ ...item })),
  compressors: TOOLS.filter(item => item.category === 'Compress').map(item => item.slug),
  pdfTools: TOOLS.filter(item => item.category === 'PDF Tools').map(item => item.slug)
});

const headers = token => ({
  'user-agent': UA, accept: 'application/json', origin: SITE, referer: `${SITE}/`,
  ...(token !== undefined ? { authorization: `Bearer ${token}` } : {})
});

const readBody = async response => {
  const text = await response.text();
  try { return JSON.parse(text); } catch { return { message: text.slice(0, 300) }; }
};

const apiError = (stage, response, data) => {
  const detail = sanitize(data?.errors?.[0]?.message || data?.message || data?.error || '');
  if (/captcha|recaptcha|challenge/i.test(detail)) fail('FREECONVERT_CAPTCHA', `Converter meminta captcha saat ${stage}`, { status: response.status });
  if (response.status === 402 || /limit exceeded|daily operations/i.test(detail)) fail('FREECONVERT_LIMIT', 'Batas harian converter gratis sudah habis, coba lagi nanti', { status: response.status });
  if (response.status === 429) fail('FREECONVERT_RATE_LIMITED', `Converter sedang dibatasi (rate limit) saat ${stage}`, { status: 429 });
  if (response.status === 401 || response.status === 403) fail('FREECONVERT_NOT_LIVE', `Akses guest ditolak saat ${stage} (${response.status})${detail ? `: ${detail}` : ''}`, { status: response.status });
  fail(`FREECONVERT_${stage.toUpperCase()}_FAILED`, `Proses ${stage} gagal (${response.status})${detail ? `: ${detail}` : ''}`, { status: response.status });
};

const request = async (stage, url, init: any = {}, retries = 3) => {
  let lastError = null;
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      const response = await fetch(url, { ...init, signal: AbortSignal.timeout(init.timeoutMs || 120000) });
      if (response.status >= 500 && attempt < retries - 1) {
        await response.text().catch(() => '');
        await sleep(1500 * (attempt + 1));
        continue;
      }
      return response;
    } catch (error) { lastError = error; if (attempt < retries - 1) await sleep(1500 * (attempt + 1)); }
  }
  fail(`FREECONVERT_${stage.toUpperCase()}_FAILED`, `Gangguan jaringan saat ${stage}: ${sanitize(lastError?.message || 'unknown')}`);
};

const guestToken = async options => {
  try {
    const response = await request('guest', `${API}/account/guest`, { headers: headers(), timeoutMs: options.timeoutMs }, 2);
    if (!response.ok) return null;
    const token = (await response.text()).trim();
    return token.length > 40 && !token.includes(' ') ? token : null;
  } catch { return null; }
};

const normalizeInput = (input, options) => {
  if (typeof input === 'string' && /^https?:\/\//i.test(input)) {
    return { url: input, filename: options.filename || decodeURIComponent(input.split(/[?#]/)[0].split('/').pop() || 'file') };
  }
  if (isBytes(input)) {
    return { buffer: toBuffer(input), filename: options.filename || `file.${cleanFormat(options.from || options.inputFormat) || 'bin'}` };
  }
  if (input && typeof input === 'object' && input.url) {
    return { url: String(input.url), filename: input.filename || options.filename || decodeURIComponent(String(input.url).split(/[?#]/)[0].split('/').pop() || 'file') };
  }
  const data = input?.buffer ?? input?.data ?? input?.bytes;
  if (isBytes(data)) {
    return { buffer: toBuffer(data), filename: input.filename || options.filename || `file.${cleanFormat(options.from || options.inputFormat) || 'bin'}` };
  }
  fail('FREECONVERT_INVALID_INPUT', 'Input harus URL publik http(s) atau file (base64)');
};

const identifierFor = (buffer, filename) => {
  const clean = filename.replace(/[^0-9a-zA-Z_-]/g, '');
  const short = clean.length >= 40 ? `${clean.slice(0, 20)}-${clean.slice(-20)}` : clean;
  return `${buffer.length}-${5000 + Math.floor(Math.random() * 1000)}-${short}.${extOf(filename) || 'bin'}`;
};

const uploadFile = async (form, file, options) => {
  const buffer = file.buffer;
  if (buffer.length > MAX_FILE_BYTES) fail('FREECONVERT_PREMIUM', 'File melebihi batas 1 GB', { size: buffer.length });
  const identifier = identifierFor(buffer, file.filename);
  const chunkUrl = form.url.replace('api/upload', 'api/resumable').replace('server', 's');
  const joinUrl = form.url.replace('api/upload', 'api/resumable/join').replace('server', 's');
  const completeUrl = form.url.replace('server', 's');
  const totalChunks = Math.max(1, Math.ceil(buffer.length / CHUNK_SIZE));
  const h = { 'user-agent': UA, origin: SITE, referer: `${SITE}/` };
  for (let index = 0; index < totalChunks; index++) {
    const chunk = buffer.subarray(index * CHUNK_SIZE, Math.min(buffer.length, (index + 1) * CHUNK_SIZE));
    const fields = { resumableChunkNumber: String(index + 1), resumableChunkSize: String(CHUNK_SIZE),
      resumableCurrentChunkSize: String(chunk.length), resumableTotalSize: String(buffer.length),
      resumableType: MIME[extOf(file.filename)] || 'application/octet-stream', resumableIdentifier: identifier,
      resumableFilename: file.filename, resumableRelativePath: file.filename, resumableTotalChunks: String(totalChunks) };
    const body = new FormData();
    for (const [key, value] of Object.entries(fields)) body.append(key, value);
    body.append('file', new Blob([chunk]), file.filename);
    const response = await request('upload', `${chunkUrl}?${new URLSearchParams(fields)}`, { method: 'POST', headers: h, body, timeoutMs: options.timeoutMs });
    const data = await readBody(response);
    if (!response.ok) apiError('upload', response, data);
  }
  const joinBody = new FormData();
  joinBody.append('identifier', identifier);
  joinBody.append('fileSize', String(buffer.length));
  const joinResponse = await request('join', joinUrl, { method: 'POST', headers: h, body: joinBody, timeoutMs: options.timeoutMs });
  const joinData = await readBody(joinResponse);
  if (!joinResponse.ok) apiError('join', joinResponse, joinData);
  const completeBody = new FormData();
  completeBody.append('identifier', identifier);
  completeBody.append('fileName', file.filename);
  completeBody.append('signature', form.parameters?.signature || '');
  const completeResponse = await request('complete', completeUrl, { method: 'POST', headers: h, body: completeBody, timeoutMs: options.timeoutMs });
  const completeData = await readBody(completeResponse);
  if (!completeResponse.ok) apiError('complete', completeResponse, completeData);
};

const runJob = async (tasks, uploads, options) => {
  const token = await guestToken(options);
  const auth = token || NULL_BEARER;
  const createResponse = await request('create', `${API}/process/jobs`,
    { method: 'POST', headers: { ...headers(auth), 'content-type': 'application/json' }, body: JSON.stringify({ tasks }), timeoutMs: options.timeoutMs });
  const job = await readBody(createResponse);
  if (!createResponse.ok) apiError('create', createResponse, job);
  if (!job.id || !Array.isArray(job.tasks)) fail('FREECONVERT_CREATE_FAILED', 'Respon job tidak berisi id/tasks');
  for (const upload of uploads) {
    const task = job.tasks.find(item => item.name === upload.name) || job.tasks.find(item => item.operation === 'import/upload' && item.result?.form);
    if (!task?.result?.form?.url) fail('FREECONVERT_CREATE_FAILED', 'Task import tidak punya form upload');
    await uploadFile(task.result.form, upload.file, options);
  }
  const deadline = Date.now() + (options.pollTimeoutMs || 600000);
  let current = job;
  while (Date.now() < deadline) {
    await sleep(options.pollIntervalMs || 2000);
    const pollResponse = await request('poll', `${API}/process/jobs/${encodeURIComponent(job.id)}?short=yes`, { headers: headers(auth), timeoutMs: options.timeoutMs });
    const data = await readBody(pollResponse);
    if (!pollResponse.ok) apiError('poll', pollResponse, data);
    current = data;
    if (data.status === 'completed' || data.status === 'failed' || data.status === 'deleted') break;
  }
  if (current.status !== 'completed') {
    const failedTask = (current.tasks || []).find(item => item.status === 'failed');
    const code = sanitize(failedTask?.result?.errorCode || '');
    const detail = sanitize(failedTask?.result?.msg || failedTask?.result?.message || '');
    if (/out_of_conversion_minutes|daily_operations/i.test(code)) fail('FREECONVERT_LIMIT', 'Batas harian converter gratis sudah habis, coba lagi nanti', { errorCode: code });
    if (/captcha/i.test(`${code} ${detail}`)) fail('FREECONVERT_CAPTCHA', 'Converter meminta captcha', { errorCode: code });
    if (!current.status || current.status === 'processing' || current.status === 'created') {
      fail('FREECONVERT_TIMEOUT', 'Konversi terlalu lama (melebihi batas waktu server). Coba file yang lebih kecil.', { jobId: job.id });
    }
    fail('FREECONVERT_JOB_FAILED', `Konversi ${current.status}${code ? ` (${code})` : ''}${detail ? `: ${detail}` : ''}`, { errorCode: code || null, status: current.status || null });
  }
  const exportTask = (current.tasks || []).find(item => item.operation === 'export/url') || (current.tasks || []).at(-1);
  const url = exportTask?.result?.url || exportTask?.output?.url;
  if (!url) fail('FREECONVERT_EXPORT_FAILED', 'Konversi selesai tapi link hasil tidak ada');
  if (options.skipDownload) return { buffer: null, url, size: null, contentType: null, jobStatus: current.status, jobId: job.id };
  const downloadResponse = await request('download', url, { headers: { 'user-agent': UA }, timeoutMs: options.timeoutMs });
  if (!downloadResponse.ok) apiError('download', downloadResponse, await readBody(downloadResponse));
  const buffer = Buffer.from(await downloadResponse.arrayBuffer());
  if (!buffer.length) fail('FREECONVERT_EXPORT_FAILED', 'File hasil kosong');
  return { buffer, url, size: buffer.length, contentType: downloadResponse.headers.get('content-type'), jobStatus: current.status, jobId: job.id };
};

const advancedOf = options => options.options || options.advanced || {};
const checkCodecs = options => {
  const values = Object.values(advancedOf(options)).map(value => String(value));
  if (values.some(value => value.endsWith('_nvenc'))) fail('FREECONVERT_PREMIUM', 'Codec GPU NVENC hanya untuk premium');
};
export const outExt = to => to === 'word' ? 'docx' : to === 'excel' ? 'xlsx' : to === 'text' ? 'txt' : to;

const singleJob = async (operation, input, options) => {
  checkCodecs(options);
  const file = normalizeInput(input, options);
  const from = cleanFormat(options.from || options.inputFormat || extOf(file.filename));
  const to = cleanFormat(options.to || options.outputFormat || (operation === 'compress' ? from : ''));
  if (!from || !to) fail('FREECONVERT_INVALID_INPUT', "Parameter 'from' dan 'to' diperlukan (from bisa otomatis dari nama file)");
  const advanced = { ...advancedOf(options) };
  if (operation === 'compress' && from === 'pdf' && to === 'pdf' && !advanced.pdf_compression_level) advanced.pdf_compression_level = 'screen';
  const work = { operation, input: 'import', input_format: from, output_format: to, options: advanced };
  const tasks = file.url
    ? { import: { operation: 'import/url', url: file.url, filename: file.filename }, work, 'export-url': { operation: 'export/url', input: 'work' } }
    : { import: { operation: 'import/upload' }, work, 'export-url': { operation: 'export/url', input: 'work' } };
  const result = await runJob(tasks, file.url ? [] : [{ name: 'import', file }], options);
  const filename = options.outputFilename || `${baseOf(file.filename)}.${outExt(to)}`;
  return { filename, from, to, operation, size: result.size, buffer: result.buffer, contentType: result.contentType, url: result.url, jobId: result.jobId };
};

export const convert = (input, options: any = {}) => singleJob('convert', input, options);
export const compress = (input, options: any = {}) => singleJob('compress', input, options);

export const merge = async (inputs, options: any = {}) => {
  checkCodecs(options);
  if (!Array.isArray(inputs) || inputs.length < 2) fail('FREECONVERT_INVALID_INPUT', 'Merge butuh minimal 2 file');
  if (inputs.length > 15) fail('FREECONVERT_PREMIUM', 'Merge gratis maksimal 15 file');
  const files = inputs.map(input => normalizeInput(input, options));
  const from = cleanFormat(options.from || options.inputFormat || extOf(files[0].filename) || 'pdf');
  const to = cleanFormat(options.to || options.outputFormat || from);
  const tasks = {};
  const uploads = [];
  files.forEach((file, index) => {
    const name = `import-${index}`;
    if (file.url) tasks[name] = { operation: 'import/url', url: file.url, filename: file.filename };
    else { tasks[name] = { operation: 'import/upload' }; uploads.push({ name, file }); }
  });
  tasks['work'] = { operation: 'merge', input: files.map((_f, index) => `import-${index}`), output_format: to, options: advancedOf(options) };
  tasks['export-url'] = { operation: 'export/url', input: 'work' };
  const result = await runJob(tasks, uploads, options);
  return { filename: options.outputFilename || `merged.${outExt(to)}`, from, to, operation: 'merge', inputs: files.length,
    size: result.size, buffer: result.buffer, contentType: result.contentType, url: result.url, jobId: result.jobId };
};

export const formats = async (operation = 'convert', inputFormat, options: any = {}) => {
  const op = cleanFormat(operation) || 'convert';
  const from = cleanFormat(inputFormat);
  if (!from) fail('FREECONVERT_INVALID_INPUT', "Parameter 'from' diperlukan");
  const response = await request('formats', `${API}/query/view/options?operation=${encodeURIComponent(op)}&input_format=${encodeURIComponent(from)}`, { headers: headers(), timeoutMs: options.timeoutMs });
  const data = await readBody(response);
  if (!response.ok) apiError('formats', response, data);
  if (data.type === false) return { operation: op, inputFormat: from, type: null, supported: false, defaultTarget: null, targetCount: 0, targets: [] };
  const targets = Object.entries(data.targets || {}).flatMap(([category, list]: any) => (list || []).map(item => ({
    name: item.name, slug: item.slug, ext: item.ext, type: item.type, category, device: Boolean(item.device)
  })));
  return { operation: op, inputFormat: from, type: data.type, supported: true, defaultTarget: data.defaultTarget || null, targetCount: targets.length, targets };
};

export const advancedOptions = async (operation, inputFormat, outputFormat, options: any = {}) => {
  const op = cleanFormat(operation) || 'convert';
  const from = cleanFormat(inputFormat);
  const to = cleanFormat(outputFormat);
  if (!from || !to) fail('FREECONVERT_INVALID_INPUT', "Parameter 'from' dan 'to' diperlukan");
  const response = await request('options', `${API}/query/options/${encodeURIComponent(op)}?input_format=${encodeURIComponent(from)}&output_format=${encodeURIComponent(to)}`, { headers: headers(), timeoutMs: options.timeoutMs });
  const data = await readBody(response);
  if (response.status === 404) fail('FREECONVERT_NOT_SUPPORTED', `Tidak ada opsi ${op} untuk ${from} ke ${to}; pasangan format mungkin tidak didukung`, { status: 404 });
  if (!response.ok) apiError('options', response, data);
  const list = (data.options || []).map(item => ({
    name: item.name, label: item.label || item.name, hint: item.hint || null, dataType: item.data_type || null,
    type: item.type || null, defaultValue: item.default_value ?? null,
    enumValues: (item.enum_values || []).map(entry => ({ value: entry.value, label: entry.label || String(entry.value) })),
    conditions: item.conditions || null
  }));
  return { operation: op, inputFormat: from, outputFormat: to, optionCount: list.length, options: list };
};

export const limits = async (options: any = {}) => {
  const response = await request('limits', `${API}/process/user/free-subscription`, { headers: headers(NULL_BEARER), timeoutMs: options.timeoutMs });
  const data = await readBody(response);
  if (!response.ok) apiError('limits', response, data);
  const plan = data.plan || data;
  let minutesPerTask = null;
  try {
    const settingResponse = await request('limits', `${API}/server/settings/guest_minutes_per_task`, { headers: headers(), timeoutMs: options.timeoutMs }, 2);
    if (settingResponse.ok) {
      const setting = await readBody(settingResponse);
      const parsed = Number(setting.value);
      minutesPerTask = Number.isFinite(parsed) ? parsed : null;
    }
  } catch { minutesPerTask = null; }
  return { plan: data.planName || plan.name || 'Free',
    conversionMinutesPerDay: plan.conversionMinutes ?? null, conversionsPerDay: plan.conversionsPerDay ?? null,
    maxConcurrentConversions: plan.maxConcurrentConversions ?? null, maxMergeFiles: plan.maxMergeLimit ?? null,
    downloadsPerFile: plan.downloadsPerFile ?? null, maxFileSizeGb: plan.maxFileSizeInGb ?? null, minutesPerTask };
};
