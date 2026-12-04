import { createReadStream } from 'node:fs';
import { mkdir, writeFile, unlink, stat } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import { Readable } from 'node:stream';
import { random, iso } from './store.js';
import { safeUrl } from './html.js';

export const MB = 1024 * 1024;
export const maxUpload = 50;
export const validEmail = (value) =>
  value.length <= 254 && /^[^\s@/<>]+@[^\s@/<>]+\.[^\s@/<>]+$/.test(value);
export const validPassword = (value) => value.length >= 12 && value.length <= 128;
export const clean = (data, key, limit = 500) => {
  const value = data.get(key);
  return typeof value === 'string' ? value.trim().slice(0, limit) : '';
};
export const present = (value) => typeof value === 'object' && value?.size > 0;
export const fail = (status, message, fa = '') => {
  throw Object.assign(new Error(message), { status, fa });
};
export const requireText = (value, message, fa) => {
  if (!value) fail(400, message, fa);
  return value;
};
export const currentRealm = (settings) => (settings.preview ? 'demo' : 'live');
const tiff = (bytes) =>
  bytes.subarray(0, 4).equals(Buffer.from([73, 73, 42, 0])) ||
  bytes.subarray(0, 4).equals(Buffer.from([77, 77, 0, 42]));
const zip = (bytes) =>
  bytes[0] === 80 &&
  bytes[1] === 75 &&
  [
    [3, 4],
    [5, 6],
    [7, 8],
  ].some(([x, y]) => bytes[2] === x && bytes[3] === y);
export const formats = {
  pdf: [
    'application/pdf',
    (b) => b.toString('ascii', 0, 5) === '%PDF-' && b.subarray(-4096).includes(Buffer.from('%%EOF')),
  ],
  jpg: ['image/jpeg', (b) => b[0] === 255 && b[1] === 216 && b[2] === 255],
  jpeg: ['image/jpeg', (b) => b[0] === 255 && b[1] === 216 && b[2] === 255],
  png: ['image/png', (b) => b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))],
  webp: [
    'image/webp',
    (b) => b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP',
  ],
  tiff: ['image/tiff', tiff],
  tif: ['image/tiff', tiff],
  zip: ['application/zip', zip],
  dwg: ['application/acad', (b) => /^AC10\d{2}/.test(b.toString('ascii', 0, 6))],
  dxf: [
    'application/dxf',
    (b) => /SECTION[\r\n\s]+2[\r\n\s]+(?:HEADER|TABLES|ENTITIES)/.test(b.toString('ascii', 0, 1024)),
  ],
  mp4: ['video/mp4', (b) => b.toString('ascii', 4, 8) === 'ftyp'],
  webm: ['video/webm', (b) => b.subarray(0, 4).equals(Buffer.from([26, 69, 223, 163]))],
  vtt: ['text/vtt; charset=utf-8', (b) => /^\uFEFF?WEBVTT(?:[\t \r\n]|$)/.test(b.toString('utf8'))],
};
export const uploadKinds = {
  image: ['jpg', 'jpeg', 'png', 'webp'],
  video: ['mp4', 'webm'],
  caption: ['vtt'],
  resource: ['pdf', 'jpg', 'jpeg', 'png', 'webp', 'tiff', 'tif', 'zip', 'dwg', 'dxf', 'mp4', 'webm'],
  entry: ['pdf', 'jpg', 'jpeg', 'png', 'webp', 'tiff', 'tif', 'zip', 'dwg', 'dxf'],
};

export async function upload(file, allowed, limit, visibility, kind, directory) {
  if (!present(file)) fail(400, 'Choose a file.', 'فایلی انتخاب کنید.');
  if (file.size > limit * MB)
    fail(413, 'The file exceeds the allowed size.', 'اندازه فایل بیش از حد مجاز است.');
  const rawName = file.name
    .split(/[\\/]/)
    .at(-1)
    .replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g, '');
  const extension = extname(rawName).slice(1).toLowerCase();
  const format = formats[extension];
  if (!allowed.includes(extension) || !format)
    fail(415, 'This file format is not accepted.', 'این فرمت فایل پذیرفته نمی‌شود.');
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!format[1](bytes))
    fail(415, 'The file contents do not match its format.', 'محتوای فایل با فرمت آن مطابقت ندارد.');
  const item = {
    id: random(20),
    type: format[0],
    size: bytes.length,
    name: rawName.slice(0, 160),
    visibility,
    kind,
    created: iso(),
  };
  await mkdir(directory, { recursive: true, mode: 0o700 });
  await writeFile(resolve(directory, item.id), bytes, { flag: 'wx', mode: 0o600 });
  return item;
}

export const forgetFile = (directory, id) =>
  unlink(resolve(directory, id)).catch((error) => {
    if (error.code !== 'ENOENT') console.error('File cleanup failed', id, error.code);
  });

export function insertFile(store, file) {
  store.change(
    'INSERT INTO files VALUES (?,?,?,?,?,?,?)',
    file.id,
    file.visibility,
    file.kind,
    file.type,
    file.name,
    file.size,
    file.created,
  );
}

export const assetTypes = Object.freeze({
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.pdf': 'application/pdf',
});
export async function sendFile(request, location, type, { filename, privateFile = false } = {}) {
  const info = await stat(location).catch((error) =>
    error.code === 'ENOENT' ? null : Promise.reject(error),
  );
  if (!info?.isFile()) return null;
  let start = 0;
  let end = info.size - 1;
  let status = 200;
  const headers = {
    'content-type': type,
    'accept-ranges': 'bytes',
    'cache-control': privateFile ? 'private, no-store' : 'public, max-age=300',
  };
  if (filename)
    headers['content-disposition'] =
      "attachment; filename*=UTF-8''" +
      encodeURIComponent(filename).replace(/['()*]/g, (char) => '%' + char.charCodeAt(0).toString(16));
  const range = request.headers.get('range');
  if (range) {
    const match = range.match(/^bytes=(\d{0,16})-(\d{0,16})$/);
    if (!match || (!match[1] && !match[2]))
      return new Response(null, { status: 416, headers: { 'content-range': 'bytes */' + info.size } });
    if (match[1]) {
      start = Number(match[1]);
      if (match[2]) end = Math.min(end, Number(match[2]));
    } else {
      start = Math.max(0, info.size - Number(match[2]));
    }
    if (start > end)
      return new Response(null, { status: 416, headers: { 'content-range': 'bytes */' + info.size } });
    status = 206;
    headers['content-range'] = `bytes ${start}-${end}/${info.size}`;
  }
  headers['content-length'] = end - start + 1;
  const body =
    request.method === 'HEAD' || end < 0
      ? null
      : Readable.toWeb(createReadStream(location, { start, end }));
  return new Response(body, { status, headers });
}
export async function readForm(request) {
  const type = request.headers.get('content-type') || '';
  if (!/^application\/x-www-form-urlencoded(?:;|$)|^multipart\/form-data;/.test(type))
    fail(415, 'Unsupported form format.', 'فرمت فرم پشتیبانی نمی‌شود.');
  const limit = type.startsWith('multipart/') ? (maxUpload + 2) * MB : 128 * 1024;
  if (Number(request.headers.get('content-length')) > limit)
    fail(413, 'The upload exceeds the request limit.', 'اندازه بارگذاری بیش از حد مجاز است.');
  if (!request.body) fail(400, 'The form was empty.', 'فرم خالی است.');
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        void reader.cancel().catch(() => undefined);
        fail(413, 'The upload exceeds the request limit.', 'اندازه بارگذاری بیش از حد مجاز است.');
      }
      chunks.push(Buffer.from(value));
    }
    return await new Response(Buffer.concat(chunks, size), {
      headers: { 'content-type': type },
    }).formData();
  } catch (error) {
    if (error.status) throw error;
    fail(400, 'The form could not be read.', 'فرم قابل خواندن نیست.');
  }
}
export function validateUrl(value) {
  if (value && !safeUrl(value))
    fail(
      400,
      'Enter an HTTPS URL or a path beginning with /.',
      'نشانی HTTPS یا مسیری که با / آغاز می‌شود وارد کنید.',
    );
  return value;
}
