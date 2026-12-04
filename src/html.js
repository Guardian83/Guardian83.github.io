import { language } from './content.js';

export const esc = (value = '') =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
  );
export const txt = (value, locale) => esc(language(value, locale));
export const lines = (value, locale) =>
  language(value, locale)
    .split(/\n\s*\n/)
    .filter(Boolean)
    .map((part) => '<p>' + esc(part).replace(/\n/g, '<br>') + '</p>')
    .join('');
export const choose = (locale, en, fa) => (locale === 'fa' ? fa : en);
export const route = (locale, path = '') =>
  '/' + locale + (path && path !== '/' ? '/' + path.replace(/^\//, '') : '');
export const safeUrl = (value = '') => {
  if (/^\/(?!\/)[^\\\u0000-\u0020]*$/.test(value)) return value;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
};
export const destination = (value, locale) => {
  const url = safeUrl(value);
  return url.startsWith('/') && !/^\/(?:fa|en|assets|media|admin)(?:\/|$)/.test(url)
    ? route(locale, url)
    : url;
};
const shapes = {
  arrow: '<path d="M3 12h17m-6-6 6 6-6 6"/>',
  diagonal: '<path d="M6 18 18 6M8 6h10v10"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  play: '<path d="m9 5 12 7-12 7z" fill="currentColor" stroke="none"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18m-9-9c-5 5-5 13 0 18m0-18c5 5 5 13 0 18"/>',
  menu: '<path d="M3 7h18M3 12h18M3 17h18"/>',
  file: '<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  status: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/>',
  calendar: '<rect x="4" y="6" width="16" height="14"/><path d="M8 4v4m8-4v4M4 10h16m-11 5h6"/>',
  award: '<circle cx="12" cy="9" r="6"/><path d="m8 14-2 7 6-3 6 3-2-7m-6-5 1 1 2-2"/>',
  plan: '<path d="M4 4h16v16H4zm0 6h7v10m0-7h9m-4-9v5"/>',
  people:
    '<path d="M3 19v-2a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v2m2-5h1a3 3 0 0 1 3 3v2"/><circle cx="9" cy="8" r="3"/><path d="M17 5a3 3 0 0 1 0 6"/>',
  criteria: '<path d="M5 5h14M5 12h14M5 19h14M9 3v4m6 3v4m-6 3v4"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  folder: '<path d="M3 19V5h6l2 3h10v11H3l3-9h15"/>',
  balance: '<path d="M12 3v17m-5 0h10M4 7h16M6 7l-4 8h8L6 7zm12 0-4 8h8l-4-8z"/>',
  send: '<path d="m21 3-6 18-4-8-8-4 18-6ZM11 13l10-10"/>',
  plus: '<path d="M4 12h16M12 4v16"/>',
  mail: '<rect x="3" y="5" width="18" height="14"/><path d="m3 6 9 7 9-7"/>',
  phone: '<path d="M8 3H4l-1 3c0 7 8 15 15 15l3-1v-4l-5-2-2 2c-2-1-5-4-6-6l2-2-2-5Z"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11s-7-6-7-11a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  upload: '<path d="M7 17H6a4 4 0 1 1 1-7 5 5 0 0 1 10-1 4 4 0 0 1 0 8h-1m-4-6v10m-3-7 3-3 3 3"/>',
};
export const icon = (name) =>
  '<svg class="icon icon-' +
  name +
  '" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  shapes[name] +
  '</svg>';
export const mark =
  '<svg width="62" height="56" viewBox="0 0 68 60" fill="none" aria-hidden="true"><path d="M4 47V34l8-5v13m3-1V23l8-5v18m3 0V12L34 5v27m3 1V9l8 7v20m3 2V22l8 6v14m3 2V33l5 4v9" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="m1 52 33-14 33 14M12 54l22-9 22 9m-29 1 7 3 7-3" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
export const button = (label, href, style = '', arrow = 'diagonal') =>
  '<a class="button ' +
  style +
  '" href="' +
  esc(href) +
  '">' +
  label +
  (arrow ? icon(arrow) : '') +
  '</a>';
export const link = (label, href, arrow = 'arrow') =>
  '<a class="text-link" href="' + esc(href) + '">' + label + icon(arrow) + '</a>';
export const img = (url, alt, classes = '', eager = false) =>
  safeUrl(url)
    ? '<img class="' +
      classes +
      '" src="' +
      esc(safeUrl(url)) +
      '" alt="' +
      esc(alt) +
      '" ' +
      (eager ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"') +
      '>'
    : '';
export const field = (label, name, content, options = {}) =>
  '<label class="field"><span>' +
  esc(label) +
  (options.required ? ' <span aria-hidden="true">*</span>' : '') +
  '</span>' +
  content +
  (options.help ? '<small>' + esc(options.help) + '</small>' : '') +
  '</label>';
export const csrf = (token) => '<input type="hidden" name="csrf" value="' + esc(token) + '">';
export function dateLabel(value, locale, timezone = 'Asia/Tehran', time = false) {
  if (!value) return choose(locale, 'To be announced', 'متعاقباً اعلام می‌شود');
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return esc(value);
  const options = {
    dateStyle: 'medium',
    timeZone: value.length === 10 ? 'UTC' : timezone,
    ...(time && value.length > 10 ? { timeStyle: 'short' } : {}),
  };
  return esc(
    new Intl.DateTimeFormat(
      locale === 'fa' ? 'fa-IR-u-ca-persian' : 'en-GB-u-ca-gregory',
      options,
    ).format(date),
  );
}
