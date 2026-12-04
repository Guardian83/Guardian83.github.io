import { historicalHero, historicalPeriods } from './historical-hero.js';
import { countdownParts } from '../public/assets/countdown.js';
import { navGroups, language } from './content.js';
import { pageHero, pageSheet } from './page-shell.js';
import {
  esc,
  txt,
  lines,
  choose,
  route,
  safeUrl,
  destination,
  icon,
  mark,
  img,
  link,
  button,
  dateLabel,
} from './html.js';

const knownPages = new Set([
  'project',
  'competition',
  'organizers',
  'guidelines',
  'site',
  'jury',
  'criteria',
  'timeline',
  'resources',
  'faq',
  'news',
  'contact',
  'participate',
  'terms',
]);
const label = (locale, pair) => choose(locale, ...pair);
const fallback = (locale, en, fa) => '<p class="empty-note">' + choose(locale, en, fa) + '</p>';
const translatedPath = (locale, path) =>
  path.startsWith('admin/preview/')
    ? '/admin/' + locale + '/' + path.slice('admin/'.length)
    : route(locale, path);
const pageOf = (content, key) => content.pages.find((page) => page.key === key);
const linkTo = (locale, page) => route(locale, page.key);
const describe = (item, locale) => language(item.alt, locale) || language(item.title, locale);
const sectionHeading = (title, href, action) =>
  '<div class="section-heading"><h2>' + title + '</h2>' + (href ? link(action, href) : '') + '</div>';
const deck = (item, locale) => txt(item.lead, locale);
const homePath = (locale, key) => route(locale, key);
function registrationAction(settings, locale) {
  const configuredOrigin = safeUrl(settings.staticAppOrigin);
  if (settings.staticPreview && !configuredOrigin) {
    return {
      label: choose(locale, 'Participation', 'شرکت در مسابقه'),
      href: route(locale, 'participate'),
    };
  }
  return {
    label:
      txt(settings.primaryLabel, locale) ||
      choose(locale, 'Register &amp; Submit', 'ثبت‌نام و ارسال اثر'),
    href: settings.staticPreview
      ? configuredOrigin.replace(/\/$/, '') + route(locale, 'register')
      : destination(settings.primaryLink, locale) || route(locale, 'register'),
  };
}

export function layout({
  locale,
  content,
  path = '',
  title,
  description,
  ogImage,
  canonicalOrigin = '',
  body,
  className = '',
  status = 200,
  localeQuery = '',
}) {
  const { settings } = content;
  const altLocale = locale === 'fa' ? 'en' : 'fa';
  const pageTitle = title
    ? title + ' | ' + language(settings.name, locale)
    : language(settings.name, locale) + ' — ' + language(settings.descriptor, locale);
  const canonical =
    canonicalOrigin && !path.startsWith('admin/') && className !== 'auth-page' && status === 200
      ? '<link rel="canonical" href="' +
        esc(canonicalOrigin + route(locale, path)) +
        '">' +
        ['en', 'fa']
          .map(
            (lang) =>
              '<link rel="alternate" hreflang="' +
              lang +
              '" href="' +
              esc(canonicalOrigin + route(lang, path)) +
              '">',
          )
          .join('')
      : '';
  const css =
    className === 'admin-page'
      ? '<link rel="stylesheet" href="/assets/admin.css">'
      : (path || className === 'auth-page'
          ? '<link rel="stylesheet" href="/assets/interior.css">'
          : '') +
        (className === 'auth-page' ? '<link rel="stylesheet" href="/assets/auth.css">' : '') +
        (!path && !className
          ? '<link rel="stylesheet" href="/assets/home.css"><link rel="stylesheet" href="/assets/editorial.css"><link rel="stylesheet" href="/assets/city-history.css"><script type="module" src="/assets/home.js"></script><script type="module" src="/assets/city-history.js"></script>'
          : '');
  return (
    '<!doctype html><html lang="' +
    locale +
    '" dir="' +
    (locale === 'fa' ? 'rtl' : 'ltr') +
    '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="description" content="' +
    esc(description || language(settings.heroLead, locale)) +
    '"><meta property="og:title" content="' +
    esc(pageTitle) +
    '"><meta property="og:description" content="' +
    esc(description || language(settings.heroLead, locale)) +
    '"><meta property="og:image" content="' +
    esc(ogImage || settings.heroImage) +
    '">' +
    (settings.preview || status >= 400 || /participate|admin|login|register|password/.test(path)
      ? '<meta name="robots" content="noindex,nofollow">'
      : '') +
    '<title>' +
    esc(pageTitle) +
    '</title><link rel="icon" href="/assets/favicon.svg"><link rel="stylesheet" href="/assets/site.css">' +
    css +
    canonical +
    '<script src="/assets/site.js" defer></script></head><body class="' +
    className +
    '"><a class="skip" href="#main">' +
    choose(locale, 'Skip to content', 'رفتن به محتوا') +
    '</a>' +
    (className === 'admin-page' ? '' : header(content, locale, path, altLocale, localeQuery)) +
    body +
    (className === 'admin-page' ? '' : footer(content, locale, path, altLocale, localeQuery)) +
    '</body></html>'
  );
}

function header(content, locale, path, alt, localeQuery) {
  const settings = content.settings;
  const entry = registrationAction(settings, locale);
  const ctaLabel = '<span class="cta-label">' + entry.label + '</span>';
  const ctaIcon = locale === 'fa' ? 'send' : 'arrow';
  const nav = navGroups
    .map(([target, title, children]) => {
      const links = content.pages.filter((page) => children.includes(page.key));
      if (!links.length)
        return (
          '<a class="nav-anchor" href="' +
          route(locale, target) +
          '"' +
          (path === target ? ' aria-current="page"' : '') +
          '>' +
          txt(title, locale) +
          '</a>'
        );
      return (
        '<details class="nav-group' +
        (links.some((page) => page.key === path) ? ' is-current' : '') +
        '"><summary>' +
        txt(title, locale) +
        icon('down') +
        '</summary><div class="nav-popover">' +
        links
          .map(
            (page) =>
              '<a href="' +
              linkTo(locale, page) +
              '"' +
              (path === page.key ? ' aria-current="page"' : '') +
              '>' +
              txt(page.title, locale) +
              '</a>',
          )
          .join('') +
        '</div></details>'
      );
    })
    .join('');
  return (
    '<header class="site-header"><div class="wrap header-inner"><a class="brand" href="' +
    route(locale) +
    '">' +
    (img(settings.brandLogo, '', 'brand-logo') || mark) +
    '<span><strong>' +
    txt(settings.name, locale) +
    '</strong><small>' +
    txt(settings.descriptor, locale) +
    '</small></span></a><button type="button" class="menu-toggle" aria-expanded="false" aria-controls="primary-nav">' +
    icon('menu') +
    '<span>' +
    choose(locale, 'Menu', 'منو') +
    '</span></button><nav id="primary-nav" class="site-nav" aria-label="' +
    choose(locale, 'Main navigation', 'ناوبری اصلی') +
    '">' +
    nav +
    button(ctaLabel, entry.href, 'header-cta mobile-entry', ctaIcon) +
    '</nav><div class="header-actions"><a class="language" href="' +
    esc(translatedPath(alt, path) + localeQuery) +
    '" lang="' +
    alt +
    '" aria-label="' +
    (alt === 'fa' ? 'فارسی' : 'English') +
    '" hreflang="' +
    alt +
    '">' +
    icon('globe') +
    (alt === 'fa' ? 'فارسی' : 'EN') +
    '</a>' +
    button(ctaLabel, entry.href, 'header-cta', ctaIcon) +
    '</div></div></header>'
  );
}

function contactChannels(settings, locale) {
  const channels = [];
  if (settings.phone)
    channels.push([
      'phone',
      '<a href="tel:' + esc(settings.phone) + '"><bdi>' + esc(settings.phone) + '</bdi></a>',
    ]);
  if (settings.email)
    channels.push([
      'mail',
      '<a href="mailto:' + esc(settings.email) + '"><bdi>' + esc(settings.email) + '</bdi></a>',
    ]);
  if (language(settings.address, locale)) channels.push(['pin', txt(settings.address, locale)]);
  if (safeUrl(settings.map))
    channels.push(['pin', link(choose(locale, 'Open map', 'باز کردن نقشه'), settings.map, 'diagonal')]);
  return channels.length
    ? '<ul class="contact-channels">' +
        channels
          .map(([symbol, value]) => '<li>' + icon(symbol) + '<span>' + value + '</span></li>')
          .join('') +
        '</ul>'
    : '';
}

function footer(content, locale, path, alt, localeQuery) {
  const settings = content.settings;
  const l = (en, fa) => choose(locale, en, fa);
  const links = (heading, keys, extra = []) =>
    '<nav class="footer-group" aria-label="' +
    heading +
    '"><h2>' +
    heading +
    '</h2><ul>' +
    keys
      .map((key) => pageOf(content, key))
      .filter(Boolean)
      .concat(extra)
      .map(
        (page) => '<li><a href="' + linkTo(locale, page) + '">' + txt(page.title, locale) + '</a></li>',
      )
      .join('') +
    '</ul></nav>';
  return (
    '<footer class="site-footer"><div class="wrap"><div class="footer-top">' +
    '<div class="footer-identity"><a class="brand brand-footer" href="' +
    route(locale) +
    '">' +
    (img(settings.brandLogo, '', 'brand-logo') || mark) +
    '<span><strong>' +
    txt(settings.name, locale) +
    '</strong><small>' +
    txt(settings.descriptor, locale) +
    '</small></span></a><p>' +
    txt(settings.heroLead, locale) +
    '</p></div>' +
    links(
      l('Competition', 'مسابقه'),
      ['project', 'competition', 'organizers', 'jury', 'timeline'],
      content.pages.filter((page) => !knownPages.has(page.key)),
    ) +
    links(l('Entry resources', 'منابع و ثبت اثر'), [
      'guidelines',
      'criteria',
      'resources',
      'faq',
      'participate',
    ]) +
    '<section class="footer-contact"><h2>' +
    l('Competition office', 'دبیرخانه مسابقه') +
    '</h2>' +
    contactChannels(settings, locale) +
    link(l('Contact', 'تماس با ما'), route(locale, 'contact')) +
    link(l('News & updates', 'اخبار و اطلاعیه‌ها'), route(locale, 'news')) +
    (safeUrl(settings.social)
      ? link(l('Social media', 'شبکه اجتماعی'), settings.social, 'diagonal')
      : '') +
    '</section></div><div class="footer-bottom"><span>' +
    (!path ? '© ' + txt(settings.name, locale) + ' · ' : '') +
    (settings.preview
      ? l('Competition website preview · Concept imagery', 'پیش‌نمایش سایت مسابقه · تصاویر مفهومی')
      : txt(settings.name, locale)) +
    '</span><a class="language" href="' +
    esc(translatedPath(alt, path) + localeQuery) +
    '" lang="' +
    alt +
    '" hreflang="' +
    alt +
    '">' +
    icon('globe') +
    (alt === 'fa' ? 'فارسی' : 'English') +
    '</a></div></div></footer>'
  );
}

export function phase(settings, kind, now = Date.now()) {
  if (settings.entryMode === 'demo' && settings.preview) return 'demo';
  if (settings.entryMode !== 'live') return 'closed';
  const open = Date.parse(settings[kind + 'Open']);
  const close = Date.parse(settings[kind + 'Close']);
  if (!Number.isFinite(open) || !Number.isFinite(close)) return 'pending';
  if (now < open) return 'pending';
  return now > close ? 'closed' : 'open';
}

function facts(content, locale) {
  const s = content.settings;
  const registration = phase(s, 'registration');
  const automatic =
    registration === 'open' || phase(s, 'submission') !== 'open' ? registration : 'submissions';
  const state = s.preview ? 'demo' : s.publicState === 'automatic' ? automatic : s.publicState;
  const status = {
    demo: ['Website preview', 'پیش‌نمایش سایت'],
    open: ['Registration open', 'ثبت‌نام باز است'],
    closed: ['Registration closed', 'ثبت‌نام بسته است'],
    pending: ['Awaiting opening', 'در انتظار آغاز'],
    submissions: ['Submissions open', 'مهلت ارسال آثار آغاز شده'],
    announced: ['Call announced', 'فراخوان منتشر شده'],
    evaluation: ['Under evaluation', 'در حال داوری'],
    results: ['Results published', 'نتایج منتشر شده'],
  }[state] ?? ['To be announced', 'متعاقباً اعلام می‌شود'];
  const rows = [
    [choose(locale, 'Competition status', 'وضعیت مسابقه'), label(locale, status)],
    [
      choose(locale, 'Registration deadline', 'مهلت ثبت‌نام'),
      dateLabel(s.registrationClose, locale, s.timezone, true),
    ],
    [
      choose(locale, 'Submission deadline', 'مهلت ارسال اثر'),
      dateLabel(s.submissionClose, locale, s.timezone, true),
    ],
    [
      choose(locale, 'Awards', 'جوایز'),
      txt(s.awardSummary, locale) || choose(locale, 'To be announced', 'متعاقباً اعلام می‌شود'),
    ],
  ];
  return (
    '<div class="facts wrap">' +
    rows
      .map(
        ([name, value], index) =>
          '<div>' +
          icon(['people', 'calendar', 'calendar', 'award'][index]) +
          '<dl><dt>' +
          name +
          '</dt><dd>' +
          (index === 0 && ['open', 'submissions'].includes(state)
            ? '<span class="status-live" aria-hidden="true"></span>'
            : '') +
          value +
          '</dd></dl></div>',
      )
      .join('') +
    '</div>'
  );
}

function timeline(content, locale, vertical = false, includeQuestions = false) {
  const { settings: s, dates } = content;
  const events = [
    [choose(locale, 'Registration opens', 'آغاز ثبت‌نام'), s.registrationOpen],
    [choose(locale, 'Registration closes', 'پایان ثبت‌نام'), s.registrationClose],
    [choose(locale, 'Submissions open', 'آغاز ارسال آثار'), s.submissionOpen],
    ...(includeQuestions ? [[choose(locale, 'Questions deadline', 'پایان مهلت پرسش‌ها'), s.questionsClose]] : []),
    [choose(locale, 'Submission deadline', 'پایان ارسال آثار'), s.submissionClose],
    ...dates.map((item) => [txt(item.title, locale), item.date, txt(item.body, locale)]),
  ].sort((a, b) => (a[1] && b[1] ? a[1].localeCompare(b[1]) : a[1] ? -1 : b[1] ? 1 : 0));
  return (
    '<ol class="timeline-list' +
    (vertical ? ' timeline-vertical' : '') +
    '">' +
    events
      .map(
        ([name, date, detail]) =>
          '<li><span class="time-marker"></span><strong>' +
          name +
          '</strong><span class="time-date">' +
          dateLabel(date, locale, s.timezone, true) +
          '</span>' +
          (detail ? '<p>' + detail + '</p>' : '') +
          '</li>',
      )
      .join('') +
    '</ol>'
  );
}

function vimeoEmbed(value) {
  try {
    const url = new URL(value);
    if (
      url.protocol !== 'https:' ||
      !['vimeo.com', 'www.vimeo.com', 'player.vimeo.com'].includes(url.hostname)
    )
      return '';
    const match = url.pathname.match(/^\/(?:video\/)?(\d{5,15})(?:\/([a-zA-Z0-9]+))?\/?$/);
    if (!match) return '';
    const hash = match[2] || url.searchParams.get('h');
    return (
      'https://player.vimeo.com/video/' +
      match[1] +
      (hash && /^[a-zA-Z0-9]+$/.test(hash) ? '?h=' + hash : '')
    );
  } catch {
    return '';
  }
}
export { vimeoEmbed };

function video(settings, locale) {
  const source = settings.filmSource;
  const url = safeUrl(settings.filmUrl);
  const title = txt(settings.filmTitle, locale);
  const play =
    '<span class="film-play-icon">' +
    icon('play') +
    '</span><span class="sr-only">' +
    choose(locale, 'Play introductory video', 'پخش فیلم معرفی') +
    '</span>';
  const captions = [
    ['en', settings.filmCaptionEn, 'English'],
    ['fa', settings.filmCaptionFa, 'فارسی'],
  ].filter(([, value]) => safeUrl(value));
  const unavailable = fallback(
    locale,
    'The introductory video will be published here.',
    'فیلم معرفی در این بخش منتشر خواهد شد.',
  );
  let player = unavailable;
  if (source === 'vimeo' && vimeoEmbed(url)) {
    player =
      '<a class="external-film" data-vimeo="' +
      esc(vimeoEmbed(url)) +
      '" data-title="' +
      title +
      '" href="' +
      esc(url) +
      '">' +
      img(settings.filmPoster, '') +
      play +
      '</a>';
  } else if (['direct', 'cloud'].includes(source) && url) {
    player =
      '<video controls preload="none" playsinline poster="' +
      esc(safeUrl(settings.filmPoster)) +
      '" src="' +
      esc(url) +
      '" aria-label="' +
      title +
      '">' +
      captions
        .map(
          ([lang, value, caption]) =>
            '<track kind="captions" src="' +
            esc(safeUrl(value)) +
            '" srclang="' +
            lang +
            '" label="' +
            caption +
            '"' +
            (locale === lang ? ' default' : '') +
            '>',
        )
        .join('') +
      '</video><button class="film-play" type="button" data-play hidden>' +
      play +
      '</button>';
  } else if (source === 'external' && url) {
    player =
      '<a class="external-film" href="' + esc(url) + '">' + img(settings.filmPoster, '') + play + '</a>';
  }
  return (
    '<figure class="video-figure"><div class="video-player">' +
    player +
    '</div><figcaption><div><strong>' +
    title +
    '</strong><p>' +
    txt(settings.filmLead, locale) +
    '</p></div>' +
    (url && source !== 'external'
      ? link(choose(locale, 'Open video separately', 'باز کردن جداگانه فیلم'), url, 'diagonal')
      : '') +
    '</figcaption>' +
    (language(settings.filmTranscript, locale)
      ? '<details class="transcript"><summary>' +
        choose(locale, 'Video transcript', 'متن فیلم') +
        '</summary>' +
        lines(settings.filmTranscript, locale) +
        '</details>'
      : '') +
    '</figure>'
  );
}

function people(items, locale, organizations = false, directory = false) {
  if (!items.length) return '';
  return (
    '<div class="profile-list' +
    (directory
      ? organizations
        ? ' profile-directory partner-directory'
        : ' profile-directory jury-directory'
      : '') +
    '">' +
    items
      .map(
        (item) =>
          '<article class="profile"' +
          (!organizations && directory ? ' id="juror-' + item.id + '"' : '') +
          '>' +
          img(item.image, describe(item, locale), organizations ? 'partner-logo' : 'portrait') +
          '<div><h3>' +
          txt(item.title, locale) +
          '</h3><p class="role">' +
          txt(item.lead, locale) +
          '</p>' +
          lines(item.body, locale) +
          (item.education?.[locale]
            ? '<p><strong>' +
              choose(locale, 'Education', 'تحصیلات') +
              '</strong> ' +
              txt(item.education, locale) +
              '</p>'
            : '') +
          (item.experience?.[locale]
            ? '<p><strong>' +
              choose(locale, 'Experience', 'تجربه') +
              '</strong> ' +
              txt(item.experience, locale) +
              '</p>'
            : '') +
          (safeUrl(item.link)
            ? link(choose(locale, 'Visit website', 'مشاهده وب‌سایت'), item.link, 'diagonal')
            : '') +
          '</div></article>',
      )
      .join('') +
    '</div>'
  );
}

function criteria(items, locale) {
  return items.length
    ? '<ol class="criteria-list">' +
        items
          .map(
            (item, index) =>
              '<li><span class="criterion-number">' +
              new Intl.NumberFormat(locale, { minimumIntegerDigits: 2 }).format(index + 1) +
              '</span><div><h3>' +
              txt(item.title, locale) +
              '</h3>' +
              lines(item.body, locale) +
              '</div>' +
              (item.weight ? '<strong class="criterion-weight">' + esc(item.weight) + '</strong>' : '') +
              '</li>',
          )
          .join('') +
        '</ol>'
    : fallback(
        locale,
        'Criteria will be published with the competition call.',
        'معیارها همراه با فراخوان منتشر می‌شوند.',
      );
}
function resources(items, locale, timezone, fileDetails = false) {
  return items.length
    ? '<ul class="resource-list">' +
        items
          .map((item) => {
            const persian = locale === 'fa' && item.fileFa;
            const file = persian || item.file;
            const meta = persian ? item.fileFaMeta : item.fileMeta;
            const extension = (meta?.name || file || '')
              .split('?')[0]
              .match(/\.([a-z0-9]{1,6})$/i)?.[1]
              ?.toUpperCase();
            const size =
              meta &&
              new Intl.NumberFormat(locale, {
                style: 'unit',
                unit: meta.size >= 1000000 ? 'megabyte' : 'kilobyte',
                maximumFractionDigits: 1,
              }).format(meta.size / (meta.size >= 1000000 ? 1000000 : 1000));
            const details = [extension, size].filter(Boolean).join(' · ');
            return (
              '<li>' +
              icon('file') +
              '<div><h3>' +
              txt(item.title, locale) +
              '</h3><p>' +
              txt(item.body, locale) +
              '</p><small>' +
              txt(item.category, locale) +
              (item.date ? ' · ' + dateLabel(item.date, locale, timezone) : '') +
              '</small></div>' +
              (fileDetails && details
                ? '<small class="file-details"><bdi>' + esc(details) + '</bdi></small>'
                : '') +
              (safeUrl(file)
                ? '<a class="download-link" href="' +
                  esc(safeUrl(file)) +
                  '" download>' +
                  icon('download') +
                  '<span>' +
                  choose(locale, 'Download', 'دریافت') +
                  '</span><span class="sr-only"> ' +
                  txt(item.title, locale) +
                  '</span></a>'
                : '') +
              '</li>'
            );
          })
          .join('') +
        '</ul>'
    : fallback(
        locale,
        'Published documents will appear here.',
        'فایل‌های منتشرشده در این بخش نمایش داده می‌شوند.',
      );
}
function news(items, locale, timezone) {
  return items.length
    ? '<div class="news-list' +
        (items.length === 1 ? ' single-news' : '') +
        '">' +
        items
          .map(
            (item) =>
              '<article>' +
              (item.image
                ? '<a href="' +
                  route(locale, 'news/' + item.id) +
                  '" tabindex="-1" aria-hidden="true">' +
                  img(item.image, '', '') +
                  '</a>'
                : '') +
              '<div><p class="article-meta">' +
              txt(item.category, locale) +
              (item.date ? ' · ' + dateLabel(item.date, locale, timezone) : '') +
              '</p><h3><a href="' +
              route(locale, 'news/' + item.id) +
              '">' +
              txt(item.title, locale) +
              '</a></h3><p>' +
              deck(item, locale) +
              '</p>' +
              link(choose(locale, 'Read update', 'خواندن اطلاعیه'), route(locale, 'news/' + item.id)) +
              '</div></article>',
          )
          .join('') +
        '</div>'
    : fallback(
        locale,
        'Published announcements will appear here.',
        'اطلاعیه‌های منتشرشده در این بخش نمایش داده می‌شوند.',
      );
}

function highlights(items) {
  return [...items.filter((item) => item.featured), ...items.filter((item) => !item.featured)].slice(
    0,
    3,
  );
}

function quickAccess(content, locale, title, body, block) {
  const links = [
    [
      'project',
      'layers',
      'About the project',
      'درباره پروژه',
      'Objectives and vision',
      'اهداف و چشم‌انداز',
    ],
    ['jury', 'people', 'Jury', 'هیئت داوران', 'Meet the competition jury', 'معرفی داوران مسابقه'],
    [
      'criteria',
      'balance',
      'Judging criteria',
      'معیارهای داوری',
      'How entries are evaluated',
      'شاخص‌های ارزیابی آثار',
    ],
    [
      'resources',
      'folder',
      'Resources & downloads',
      'اسناد و دانلودها',
      'Documents and site drawings',
      'دسترسی به مدارک و نقشه‌ها',
    ],
  ];
  return (
    '<section class="quick-section"><div class="wrap"><h2 class="sr-only">' +
    title +
    '</h2>' +
    body +
    '<ul class="quick-links">' +
    links
      .map(([key, symbol, en, fa, helpEn, helpFa]) => {
        const page = pageOf(content, key);
        return page
          ? '<li><a href="' +
              linkTo(locale, page) +
              '">' +
              icon(symbol) +
              '<strong>' +
              (txt(block[key + 'Label'], locale) || choose(locale, en, fa)) +
              '</strong><span>' +
              (txt(block[key + 'Description'], locale) || choose(locale, helpEn, helpFa)) +
              '</span>' +
              '</a></li>'
          : '';
      })
      .join('') +
    '</ul></div></section>'
  );
}

function galleryFor(content, page, locale) {
  const items = content.gallery.filter((item) => item.pageKey === page.key && safeUrl(item.image));
  if (!items.length) return '';
  return (
    '<section class="page-gallery"><h2>' +
    choose(locale, 'Image gallery', 'گالری تصاویر') +
    '</h2><div class="gallery-images">' +
    items
      .map(
        (item) =>
          '<figure><a href="' +
          esc(safeUrl(item.image)) +
          '">' +
          img(item.image, describe(item, locale)) +
          '</a><figcaption>' +
          txt(item.title, locale) +
          '</figcaption></figure>',
      )
      .join('') +
    '</div></section>'
  );
}

function submissionClock(settings, locale, title, body) {
  const deadline = Date.parse(settings.submissionClose);
  const parts = countdownParts(deadline);
  const closed = choose(locale, 'Submissions have closed.', 'مهلت ارسال آثار پایان یافته است.');
  const labels = [
    ['Days', 'روز'],
    ['Hours', 'ساعت'],
    ['Minutes', 'دقیقه'],
    ['Seconds', 'ثانیه'],
  ];
  const numbers = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false });
  return (
    '<section class="wrap submission-clock"' +
    (parts ? ' data-countdown="' + deadline + '" data-closed="' + esc(closed) + '"' : '') +
    '><div class="clock-heading">' +
    icon('calendar') +
    '<div><h2>' +
    title +
    '</h2>' +
    body +
    '</div></div>' +
    '<div class="clock-display"><div class="clock-units" role="timer" aria-live="off">' +
    labels
      .map(
        ([en, fa], index) =>
          '<div class="clock-unit"><strong data-value>' +
          (parts ? numbers.format(parts[index]) : '—') +
          '</strong><span>' +
          choose(locale, en, fa) +
          '</span></div>',
      )
      .join('') +
    '</div><p class="clock-status" data-countdown-status role="status">' +
    (!parts
      ? choose(
          locale,
          'The submission deadline has not been announced.',
          'مهلت ارسال آثار هنوز اعلام نشده است.',
        )
      : parts.every((value) => value === 0)
        ? closed
        : '') +
    '</p></div><div class="clock-art" aria-hidden="true"></div></section>'
  );
}

function juryCarousel(items, locale) {
  if (!items.length)
    return fallback(
      locale,
      'Jury profiles will be published when the panel is announced.',
      'معرفی داوران پس از اعلام هیئت داوران منتشر خواهد شد.',
    );
  const ordered = [...items.filter((item) => item.featured), ...items.filter((item) => !item.featured)];
  const control = (step, en, fa) =>
    '<button type="button" class="jury-step" aria-controls="home-jury-rail" data-jury-step="' +
    step +
    '" aria-label="' +
    choose(locale, en, fa) +
    '" hidden>' +
    icon('arrow') +
    '</button>';
  return (
    '<div class="jury-carousel">' +
    control(-1, 'Previous juror', 'داور قبلی') +
    '<ul class="jury-rail" id="home-jury-rail" tabindex="0" aria-label="' +
    choose(locale, 'Jury profiles', 'معرفی داوران') +
    '">' +
    ordered
      .map(
        (item) =>
          '<li>' +
          img(item.image, describe(item, locale), 'jury-portrait') +
          '<h3>' +
          txt(item.title, locale) +
          '</h3><p>' +
          txt(item.lead, locale) +
          '</p>' +
          (language(item.body, locale)
            ? '<details><summary>' +
              choose(locale, 'Biography', 'زندگی‌نامه') +
              '</summary>' +
              lines(item.body, locale) +
              '</details>'
            : '') +
          link(
            choose(locale, 'Jury profile', 'معرفی داور'),
            route(locale, 'jury') + '#juror-' + item.id,
          ) +
          '</li>',
      )
      .join('') +
    '</ul>' +
    control(1, 'Next juror', 'داور بعدی') +
    '</div>'
  );
}

function editorialGallery(items, locale) {
  const available = items.filter((item) => safeUrl(item.image));
  const [first] = available;
  if (!first) return '';
  const caption = (item) => language(item.title, locale);
  const title = choose(locale, 'Explore the site images', 'مرور تصاویر سایت');
  return (
    '<div class="editorial-gallery" data-editorial-gallery>' +
    '<figure><a class="gallery-main" data-gallery-full href="' + esc(safeUrl(first.image)) + '">' +
    img(first.image, describe(first, locale)) +
    '</a><figcaption data-gallery-caption aria-live="polite">' + esc(caption(first)) + '</figcaption></figure>' +
    (available.length > 1
      ? '<ul class="gallery-strip" aria-label="' + title + '">' +
        available.map((item, index) =>
          '<li><a href="' + esc(safeUrl(item.image)) + '" data-gallery-item data-image-alt="' +
          esc(describe(item, locale)) + '" data-caption="' + esc(caption(item)) + '"' +
          (index === 0 ? ' aria-current="true"' : '') + '>' +
          img(item.image, caption(item) || describe(item, locale)) + '</a></li>',
        ).join('') + '</ul>'
      : '') + '</div>'
  );
}

function faqItems(items, locale) {
  return items.length
    ? items.map((item) =>
        '<details><summary><span>' + txt(item.title, locale) + '</span>' + icon('plus') +
        '</summary><div class="faq-answer">' + lines(item.body, locale) + '</div></details>',
      ).join('')
    : fallback(locale, 'Questions and answers will appear here.', 'پرسش‌ها و پاسخ‌ها در این بخش منتشر می‌شوند.');
}

export function home(content, locale) {
  const s = content.settings;
  const periods = historicalPeriods(content);
  const blocks = new Map(content.home.map((block) => [block.key, block]));
  const show = (key, render) => {
    const block = blocks.get(key);
    return block?.enabled ? render(txt(block.title, locale), lines(block.body, locale), block) : '';
  };
  const l = (en, fa) => choose(locale, en, fa);
  const project = pageOf(content, 'project') || {};
  const competition = pageOf(content, 'competition') || {};
  const site = pageOf(content, 'site') || {};
  const registration = registrationAction(s, locale);
  const resourceUrl = (item) => safeUrl((locale === 'fa' && item.fileFa) || item.file);
  const brief = content.resources.find((item) => item.brief && resourceUrl(item));
  const briefFile = brief && resourceUrl(brief);
  const guide = route(locale, 'guidelines');
  const number = new Intl.NumberFormat(locale, { useGrouping: false });
  const guideLabel = l('Call & guidelines', 'فراخوان و راهنما');
  const guideButton = button(guideLabel, guide, 'button-glass');
  const guideDownload = briefFile
    ? '<a class="button button-glass" href="' + esc(briefFile) + '" download>' +
      l('Download brief', 'دریافت فراخوان') + icon('download') + '</a>'
    : guideButton;
  const register = button(registration.label, registration.href, 'button-light');
  const ctas = '<div class="editorial-actions">' + register + guideDownload + '</div>';
  const all = l('View all', 'مشاهده همه');
  const more = (key, action = all) => link(action, route(locale, key));
  const editorial = (key, kind, render) => show(key, (title, body, block) =>
    '<section class="editorial-section ' + kind + '" id="home-' + key + '"><div class="wrap">' +
    render(title, body, block) + '</div></section>',
  );
  const figure = (page) => page.image
    ? '<figure class="editorial-photo">' + img(page.image, describe(page, locale)) + '</figure>'
    : '';
  const firstParagraph = (page) => lines({ [locale]: language(page.body, locale).split(/\n\s*\n/)[0] }, locale);
  const film = show('video', (title, body) => {
    const url = safeUrl(s.filmUrl);
    if (!url) return '';
    return '<div class="home-film" id="video">' +
      video(s, locale) + '<div class="home-feature-copy"><h3>' + title + '</h3><strong>' +
      txt(s.filmTitle, locale) + '</strong>' + (body || '<p>' + txt(s.filmLead, locale) + '</p>') +
      '<a class="text-link" data-watch-film href="' + esc(url) + '">' + icon('play') +
      l('Watch video', 'مشاهده ویدئو') + '</a></div></div>';
  });
  const panels = show('facts', (title, body) =>
    '<div class="facts-shell"><h3 class="sr-only">' + title + '</h3>' + facts(content, locale) +
    (body ? '<div class="wrap facts-note">' + body + '</div>' : '') + '</div>',
  );
  const quick = show('quick', (title, body, block) => quickAccess(content, locale, title, body, block));
  const map = safeUrl(s.map);
  const siteImages = content.gallery.filter((item) => item.pageKey === 'site');
  if (site.image && !siteImages.some((item) => item.image === site.image))
    siteImages.unshift({ image: site.image, title: site.title, alt: site.alt });
  const context = periods.length > 1 ? [periods[0], periods.at(-1)] : periods;
  const process = [
    [l('Read the brief', 'فراخوان را بخوانید'), briefFile || guide],
    [l('Register for the competition', 'در مسابقه ثبت‌نام کنید'), registration.href],
    [l('Prepare your project', 'اثر خود را آماده کنید'), guide],
    [l('Upload the required files', 'مدارک لازم را بارگذاری کنید'), route(locale, 'participate')],
    [l('Confirm your submission', 'ارسال نهایی را تأیید کنید'), route(locale, 'participate')],
  ];
  const listedResources = content.resources.filter(resourceUrl);
  const featuredResources = brief
    ? [brief, ...highlights(listedResources).filter((item) => item !== brief)].slice(0, 7)
    : highlights(listedResources);

  return '<main id="main" class="homepage">' + historicalHero(s, periods, locale) +
    show('countdown', (heading, text) =>
      '<div class="editorial-countdown"><div class="wrap">' + submissionClock(s, locale, heading, text) + '</div></div>',
    ) +
    editorial('project', 'editorial-project', (title, body) =>
      '<div class="editorial-intro"><h2>' + title + '</h2><div class="editorial-prose"><p class="editorial-deck">' +
      deck(project, locale) + '</p>' + (body || firstParagraph(project)) +
      more('project', l('About the project', 'درباره پروژه')) + '</div></div>' + figure(project) + panels + quick,
    ) +
    (!blocks.get('project')?.enabled && (panels || quick) ? '<div class="wrap editorial-extras">' + panels + quick + '</div>' : '') +
    editorial('context', 'editorial-context', (title, body) =>
      '<div class="editorial-context-copy"><h2>' + title + '</h2><div class="editorial-prose">' + body + '</div></div>' +
      '<div class="context-images">' + context.map((item) =>
        '<figure>' + img(item.image, describe(item, locale)) + '<figcaption><strong>' +
        esc(number.format(item.year)) + '</strong><span>' +
        txt(item.title, locale) + (item.illustrative ? ' · ' + l('Illustration', 'تصویر مفهومی') : '') +
        '</span></figcaption></figure>',
      ).join('') + '</div>',
    ) +
    editorial('competition', 'editorial-competition', (title, body) =>
      '<div class="editorial-split">' + figure(competition) +
      '<div class="editorial-prose"><h2>' + title + '</h2><p class="editorial-deck">' + deck(competition, locale) +
      '</p>' + (body || firstParagraph(competition)) + more('competition', l('Explore the competition', 'معرفی مسابقه')) +
      '</div></div>' + film,
    ) +
    (!blocks.get('competition')?.enabled && film ? '<div class="wrap editorial-extras">' + film + '</div>' : '') +
    editorial('site', 'editorial-site', (title, body) =>
      '<div class="editorial-intro"><h2>' + title + '</h2><div class="editorial-prose"><p class="editorial-deck">' +
      deck(site, locale) + '</p>' + (body || lines(site.body, locale)) + '<div class="editorial-actions">' +
      more('site', l('Site details', 'اطلاعات سایت')) + more('resources', l('Site documents', 'مدارک سایت')) +
      (map ? link(l('Open map', 'نمایش نقشه'), map, 'pin') : '') + '</div></div></div>' +
      editorialGallery(siteImages, locale),
    ) +
    show('invitation', (title, body) =>
      '<section class="editorial-banner editorial-invitation" id="home-invitation">' +
      img(site.image || project.image || s.heroImage, '') +
      '<div class="wrap editorial-banner-copy"><h2>' + title + '</h2>' + body +
      (lines(s.eligibility, locale) || '<p>' + l('See the call for eligibility and entry requirements.', 'شرایط شرکت و مدارک لازم را در فراخوان بخوانید.') + '</p>') +
      ctas + '</div></section>',
    ) +
    editorial('resources', 'home-resources editorial-resources', (title, body) =>
      sectionHeading(title, route(locale, 'resources'), l('Full document library', 'کتابخانه کامل مدارک')) +
      body + resources(featuredResources, locale, s.timezone, true),
    ) +
    editorial('jury', 'home-jury jury-section editorial-jury', (title, body) =>
      sectionHeading(title, route(locale, 'jury'), l('Meet the jury', 'آشنایی با داوران')) +
      body + juryCarousel(content.jury, locale),
    ) +
    editorial('awards', 'editorial-awards', (title, body) =>
      '<div class="editorial-awards-intro"><h2>' + title + '</h2>' + body +
      (language(s.prizeFund, locale)
        ? '<p class="editorial-fund"><span>' + l('Total prize fund', 'مجموع جوایز') + '</span><strong>' +
          txt(s.prizeFund, locale) + '</strong></p>'
        : '') +
      '</div>' +
      (content.awards.length
        ? '<dl>' + content.awards.map((award) =>
            '<div><dt>' + txt(award.title, locale) + '</dt><dd><strong>' + txt(award.lead, locale) +
            '</strong>' + lines(award.body, locale) + '</dd></div>',
          ).join('') + '</dl>'
        : '<p>' + (txt(s.awardSummary, locale) || l('To be announced', 'متعاقباً اعلام می‌شود')) + '</p>'),
    ) +
    editorial('process', 'editorial-process', (title, body) =>
      '<h2>' + title + '</h2>' + body + '<ol>' +
      process.map(([text, path], index) =>
        '<li><span aria-hidden="true">' + esc(number.format(index + 1)) + '</span>' +
        link(text, path) + '</li>',
      ).join('') + '</ol>',
    ) +
    editorial('timeline', 'home-timeline editorial-timeline', (title, body) =>
      sectionHeading(title, route(locale, 'timeline'), l('Full schedule', 'همه زمان‌بندی')) + body +
      timeline(content, locale, false, true),
    ) +
    editorial('news', 'home-news editorial-news', (title, body) =>
      sectionHeading(title, route(locale, 'news'), all) + body + news(highlights(content.news).slice(0, 3), locale, s.timezone),
    ) +
    editorial('faq', 'editorial-faq', (title, body) =>
      '<div>' + sectionHeading(title, route(locale, 'faq'), all) + body + '</div><div class="faq-list">' +
      faqItems(content.faq.slice(0, 6), locale) + '</div>',
    ) +
    show('closing', (title, body) =>
      '<section class="editorial-banner editorial-closing" id="home-closing">' + img(s.heroImage || project.image, '') +
      '<div class="wrap editorial-banner-copy"><p class="editorial-competition-name">' + txt(s.name, locale) +
      '</p><h2>' + title + '</h2>' + body +
      '<div class="editorial-actions">' + register + guideButton + '</div></div></section>',
    ) + '</main>';
}

function contentHeading(text, body = '') {
  return '<div class="content-heading">' + (text ? '<h2>' + text + '</h2>' : '') + body + '</div>';
}

function guideLinks(items, locale, title = '') {
  return (
    '<nav class="section-guide" aria-label="' +
    (title || choose(locale, 'Related pages', 'صفحات مرتبط')) +
    '">' +
    (title ? '<h2>' + title + '</h2>' : '') +
    '<ul>' +
    items
      .map(
        ([en, fa, path, symbol]) =>
          '<li><a href="' +
          esc(path.startsWith('#') ? path : route(locale, path)) +
          '">' +
          icon(symbol) +
          '<span>' +
          choose(locale, en, fa) +
          '</span>' +
          icon('arrow') +
          '</a></li>',
      )
      .join('') +
    '</ul></nav>'
  );
}

function resourceLibrary(content, locale) {
  const groups = Array.from(Map.groupBy(content.resources, (item) => language(item.category, locale)));
  if (!groups.length) return resources([], locale, content.settings.timezone);
  const name = (value) => esc(value || choose(locale, 'General', 'عمومی'));
  return (
    (groups.length > 1
      ? '<nav class="library-index" aria-label="' +
        choose(locale, 'Document categories', 'دسته‌بندی مدارک') +
        '">' +
        groups
          .map(
            ([category], index) => '<a href="#documents-' + (index + 1) + '">' + name(category) + '</a>',
          )
          .join('') +
        '</nav>'
      : '') +
    groups
      .map(
        ([category, items], index) =>
          '<section class="resource-group" id="documents-' +
          (index + 1) +
          '"><h2>' +
          name(category) +
          '</h2>' +
          resources(items, locale, content.settings.timezone) +
          '</section>',
      )
      .join('')
  );
}

function awardsPanel(content, locale) {
  return (
    '<aside class="award-panel">' +
    icon('award') +
    '<h2>' +
    choose(locale, 'Awards', 'جوایز') +
    '</h2>' +
    (content.awards.length
      ? '<dl>' +
        content.awards
          .map(
            (item) =>
              '<div><dt>' +
              txt(item.title, locale) +
              '</dt><dd>' +
              txt(item.lead, locale) +
              lines(item.body, locale) +
              '</dd></div>',
          )
          .join('') +
        '</dl>'
      : '<p>' +
        (txt(content.settings.awardSummary, locale) ||
          choose(locale, 'To be announced', 'متعاقباً اعلام می‌شود')) +
        '</p>') +
    '</aside>'
  );
}

export function publicPage(page, content, locale, extra = '', previewNotice = '') {
  const { key } = page;
  const s = content.settings;
  const l = (en, fa) => choose(locale, en, fa);
  const stocked =
    s.preview &&
    ((key === 'project' && page.image === '/assets/civic-site.webp') ||
      (key === 'site' && page.image === '/assets/site.webp'));
  const image = stocked ? '/assets/innovation-aerial.webp' : page.image;
  const photo = img(
    image,
    stocked
      ? l('Concept aerial study of the competition landscape', 'تصویر هوایی مفهومی از منظر مسابقه')
      : describe(page, locale),
  );
  const body = lines(page.body, locale);
  const prose = body ? '<div class="prose">' + body + '</div>' : '';
  const related = l('Related pages', 'صفحات مرتبط');
  const mediaFrame = (source, caption = '') =>
    source
      ? '<figure class="interior-photo">' +
        source +
        (caption ? '<figcaption>' + caption + '</figcaption>' : '') +
        '</figure>'
      : '';
  let contentHTML;
  switch (key) {
    case 'project':
      contentHTML =
        '<div class="project-layout">' +
        mediaFrame(photo, stocked ? l('Concept site study', 'مطالعه مفهومی سایت') : '') +
        '<article>' +
        contentHeading(l('Project overview', 'معرفی پروژه'), prose) +
        '</article>' +
        guideLinks(
          [
            ['Competition site', 'زمین مسابقه', 'site', 'pin'],
            ['About the competition', 'درباره مسابقه', 'competition', 'layers'],
            ['Documents & downloads', 'منابع و اسناد', 'resources', 'folder'],
          ],
          locale,
          related,
        ) +
        '</div>';
      break;
    case 'competition':
      contentHTML =
        '<div class="competition-overview">' +
        contentHeading(l('Competition overview', 'معرفی مسابقه'), prose) +
        mediaFrame(photo) +
        '</div>' +
        '<div class="competition-pathways">' +
        guideLinks(
          [
            ['Call & guidelines', 'فراخوان و شرایط', 'guidelines', 'file'],
            ['Judging criteria', 'معیارهای داوری', 'criteria', 'balance'],
            ['Awards & timeline', 'جوایز و زمان‌بندی', 'timeline', 'award'],
          ],
          locale,
          l('Competition information', 'اطلاعات مسابقه'),
        ) +
        '</div>';
      break;
    case 'organizers':
      contentHTML =
        '<div class="directory-heading">' +
        contentHeading('', prose) +
        link(l('Contact the competition', 'تماس با دبیرخانه'), route(locale, 'contact')) +
        '</div>';
      contentHTML = content.organizers.length
        ? contentHTML + people(content.organizers, locale, true, true)
        : '<div class="jury-announcement">' +
          contentHTML +
          mediaFrame(photo || img('/assets/innovation-sketch.webp', '')) +
          '</div>';
      break;
    case 'guidelines':
      contentHTML =
        '<div class="guidelines-layout"><article>' +
        contentHeading(l('Call for entries', 'فراخوان مسابقه'), prose) +
        guideLinks(
          [
            ['View the schedule', 'مشاهده زمان‌بندی', 'timeline', 'calendar'],
            ['Register & submit', 'ثبت‌نام و ارسال اثر', 'participate', 'send'],
            ['Frequently asked questions', 'پرسش‌های متداول', 'faq', 'file'],
          ],
          locale,
          l('Before you enter', 'پیش از ثبت‌نام'),
        ) +
        '</article><section class="guidelines-documents">' +
        mediaFrame(photo || img('/assets/innovation-hero.webp', '', '')) +
        '<h2>' +
        l('Entry documents', 'مدارک ورود') +
        '</h2>' +
        resources(content.resources, locale, s.timezone) +
        '</section></div>';
      break;
    case 'site':
      contentHTML =
        '<div class="site-layout">' +
        (photo
          ? '<figure class="interior-photo site-feature">' +
            photo +
            '<figcaption>' +
            (s.preview ? l('Illustrative site study', 'مطالعه تصویری نمونه') : txt(page.title, locale)) +
            (safeUrl(s.map) ? link(l('Open map', 'باز کردن نقشه'), s.map, 'diagonal') : '') +
            '</figcaption></figure>'
          : '') +
        '<article>' +
        contentHeading(l('Site information', 'اطلاعات سایت مسابقه'), prose) +
        guideLinks(
          [
            ['Site documents', 'مدارک سایت', 'resources', 'folder'],
            ['Competition guidelines', 'شرایط مسابقه', 'guidelines', 'file'],
          ],
          locale,
        ) +
        (!photo && safeUrl(s.map) ? link(l('Open map', 'باز کردن نقشه'), s.map, 'diagonal') : '') +
        '</article></div>';
      break;
    case 'jury':
      contentHTML = content.jury.length
        ? '<div class="directory-heading">' +
          prose +
          '</div>' +
          people(content.jury, locale, false, true)
        : '<div class="jury-announcement">' +
          contentHeading(l('Jury announcement', 'اعلام هیئت داوران'), prose) +
          mediaFrame(photo || img('/assets/competition-masthead.webp', '')) +
          '</div>';
      break;
    case 'criteria':
      contentHTML =
        '<div class="criteria-layout"><section>' +
        contentHeading('', prose) +
        criteria(content.criteria, locale) +
        '</section>' +
        mediaFrame(photo || img('/assets/material.webp', '')) +
        '</div>';
      break;
    case 'timeline':
      contentHTML =
        prose +
        '<div class="schedule-layout"><section><h2>' +
        l('Competition schedule', 'زمان‌بندی مسابقه') +
        '</h2>' +
        timeline(content, locale, true) +
        '</section>' +
        awardsPanel(content, locale) +
        '</div>';
      break;
    case 'resources':
      contentHTML =
        prose + '<div class="resource-library">' + resourceLibrary(content, locale) + '</div>';
      break;
    case 'faq':
      contentHTML =
        '<div class="faq-content">' +
        prose +
        '<div class="faq-list">' +
        faqItems(content.faq, locale) +
        '</div><div class="faq-footer">' +
        link(l('Contact the competition office', 'تماس با دبیرخانه مسابقه'), route(locale, 'contact')) +
        '</div></div>';
      break;
    case 'news':
      contentHTML =
        prose + '<div class="news-edition">' + news(content.news, locale, s.timezone) + '</div>';
      break;
    case 'contact': {
      const channels = contactChannels(s, locale);
      contentHTML =
        '<div class="contact-layout"><div class="contact-panel"><h2>' +
        l('Send a message', 'ارسال پیام') +
        '</h2>' +
        extra +
        '</div>' +
        '<aside class="contact-aside">' +
        contentHeading(l('Contact information', 'اطلاعات تماس'), prose) +
        channels +
        (!channels ? link(l('Read the FAQ', 'مطالعه پرسش‌های متداول'), route(locale, 'faq')) : '') +
        '</aside></div>';
      break;
    }
    case 'participate':
      contentHTML = '<div class="entry-workspace">' + prose + extra + '</div>';
      break;
    default:
      contentHTML = '<div class="reading-page">' + mediaFrame(photo) + prose + '</div>';
  }
  return (
    '<main id="main" class="internal-page page-' +
    esc(key) +
    '">' +
    pageHero({ locale, title: txt(page.title, locale), lead: deck(page, locale) }) +
    pageSheet(previewNotice + contentHTML + galleryFor(content, page, locale)) +
    '</main>'
  );
}

export function article(item, content, locale) {
  const category = txt(item.category, locale);
  const date = item.date ? dateLabel(item.date, locale, content.settings.timezone) : '';
  const meta = [category, date].filter(Boolean).join(' · ');
  return (
    '<main id="main" class="internal-page page-article">' +
    pageHero({
      locale,
      title: txt(item.title, locale),
      lead: deck(item, locale),
      parent: {
        href: route(locale, 'news'),
        label: choose(locale, 'News & updates', 'اخبار و اطلاعیه‌ها'),
      },
    }) +
    pageSheet(
      '<article class="news-article">' +
        (meta ? '<p class="article-meta">' + meta + '</p>' : '') +
        img(item.image, describe(item, locale), 'article-image') +
        '<div class="prose article-prose">' +
        lines(item.body, locale) +
        '</div>' +
        '<div class="article-return">' +
        link(choose(locale, 'All news and updates', 'همه اخبار و اطلاعیه‌ها'), route(locale, 'news')) +
        '</div></article>',
    ) +
    '</main>'
  );
}
