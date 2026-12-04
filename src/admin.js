import { collections, language, localized } from './content.js';
import { esc, txt, field, mark, img, dateLabel } from './html.js';
import {
  actionForm,
  credentials,
  input,
  notice,
  submit,
  textarea,
  statusLabel,
  entryResponses,
} from './forms.js';
import {
  clean,
  fail,
  maxUpload,
  present,
  requireText,
  validateUrl,
  validEmail,
  uploadKinds,
  upload,
  insertFile,
  forgetFile,
} from './security.js';
import { iso } from './store.js';
import { vimeoEmbed } from './public.js';

const t = (locale, en, fa) => (locale === 'fa' ? fa : en);
const pair = localized;
const panels = {
  settings: pair('Site settings', 'تنظیمات سایت'),
  home: pair('Homepage', 'صفحه نخست'),
  pages: pair('Pages', 'صفحه‌ها'),
  ...collections,
  media: pair('Media library', 'کتابخانه رسانه'),
  entries: pair('Submissions', 'آثار ارسالی'),
  messages: pair('Contact inbox', 'پیام‌های تماس'),
};

const schemaByType = {
  pages: {
    translated: ['title', 'lead', 'body', 'alt', 'seoTitle', 'seoDescription'],
    fields: ['key', 'image', 'ogImage'],
  },
  history: { translated: ['title', 'body'], fields: ['year', 'image', 'imageStart', 'imageEnd', 'illustrative'] },
  home: { translated: ['title', 'body'], fields: ['enabled'] },
  jury: {
    translated: ['title', 'lead', 'body', 'education', 'experience', 'alt'],
    fields: ['image', 'featured'],
  },
  organizers: { translated: ['title', 'lead', 'body', 'alt'], fields: ['image', 'link', 'featured'] },
  dates: { translated: ['title', 'body'], fields: ['date'] },
  awards: { translated: ['title', 'lead', 'body'], fields: [] },
  criteria: { translated: ['title', 'body'], fields: ['weight'] },
  news: {
    translated: ['title', 'lead', 'body', 'category', 'alt', 'seoTitle', 'seoDescription'],
    fields: ['image', 'date', 'ogImage', 'featured'],
  },
  resources: {
    translated: ['title', 'body', 'category'],
    fields: ['file', 'fileFa', 'date', 'featured', 'brief'],
  },
  faq: { translated: ['title', 'body'], fields: [] },
  requirements: { translated: ['title', 'body'], fields: ['formats', 'limit', 'required'] },
  gallery: { translated: ['title', 'alt'], fields: ['pageKey', 'image'] },
  entryFields: { translated: ['title', 'body'], fields: ['required'] },
};

const quickText = {
  projectLabel: ['Project card title', 'عنوان کارت پروژه'],
  projectDescription: ['Project card description', 'توضیح کارت پروژه'],
  juryLabel: ['Jury card title', 'عنوان کارت داوران'],
  juryDescription: ['Jury card description', 'توضیح کارت داوران'],
  criteriaLabel: ['Criteria card title', 'عنوان کارت معیارها'],
  criteriaDescription: ['Criteria card description', 'توضیح کارت معیارها'],
  resourcesLabel: ['Documents card title', 'عنوان کارت مدارک'],
  resourcesDescription: ['Documents card description', 'توضیح کارت مدارک'],
};
const quickTranslations = (schema, item) =>
  item?.section === 'home' && item.key === 'quick'
    ? [...schema.translated, ...Object.keys(quickText)]
    : schema.translated;

const settingsGroups = [
  [
    'Brand and public contact',
    'هویت و اطلاعات تماس',
    ['name', 'descriptor', 'brandLogo', 'awardSummary', 'prizeFund', 'eligibility', 'address', 'email', 'phone', 'social', 'map'],
  ],
  [
    'Homepage hero',
    'بخش آغازین صفحه نخست',
    [
      'historyTitle',
      'historyLead',
      'heroTitle',
      'heroLead',
      'heroAlt',
      'heroImage',
      'primaryLabel',
      'primaryLink',
      'secondaryLabel',
      'secondaryLink',
    ],
  ],
  [
    'Introductory video',
    'فیلم معرفی',
    [
      'filmSource',
      'filmUrl',
      'filmPoster',
      'filmCaptionEn',
      'filmCaptionFa',
      'filmTitle',
      'filmLead',
      'filmTranscript',
    ],
  ],
  [
    'Competition availability',
    'وضعیت و زمان‌بندی مسابقه',
    [
      'preview',
      'entryMode',
      'publicState',
      'teamMode',
      'timezone',
      'registrationOpen',
      'registrationClose',
      'submissionOpen',
      'submissionClose',
      'questionsClose',
    ],
  ],
];
const terms = {
  ...quickText,
  title: ['Title', 'عنوان'],
  year: ['Solar Hijri year (for example 1300)', 'سال هجری خورشیدی (برای نمونه ۱۳۰۰)'],
  imageStart: ['Left supporting image URL', 'نشانی تصویر مکمل سمت چپ'],
  imageEnd: ['Right supporting image URL', 'نشانی تصویر مکمل سمت راست'],
  illustrative: ['Illustrative imagery', 'تصاویر مفهومی'],
  historyTitle: ['Historical hero title', 'عنوان بخش آغازین تاریخی'],
  historyLead: ['Historical hero introduction', 'معرفی بخش آغازین تاریخی'],
  prizeFund: ['Total prize fund (as published)', 'مجموع جوایز (مطابق فراخوان)'],
  eligibility: ['Participation eligibility', 'شرایط شرکت در مسابقه'],
  questionsClose: ['Questions deadline (UTC)', 'پایان مهلت پرسش‌ها (UTC)'],
  brief: ['Use as the competition brief download', 'استفاده به عنوان فایل فراخوان مسابقه'],
  lead: ['Subtitle / short description', 'زیرعنوان یا شرح کوتاه'],
  body: ['Content', 'محتوا'],
  image: ['Image URL', 'نشانی تصویر'],
  file: ['Document URL', 'نشانی فایل'],
  fileFa: ['Persian document URL (optional)', 'نشانی فایل فارسی (اختیاری)'],
  alt: ['Image alternative text', 'متن جایگزین تصویر'],
  category: ['Category', 'دسته'],
  date: ['Date', 'تاریخ'],
  link: ['Website URL', 'نشانی وب‌سایت'],
  weight: ['Published score or weight', 'امتیاز یا وزن قابل انتشار'],
  education: ['Education', 'تحصیلات'],
  experience: ['Experience', 'تجربه'],
  key: ['URL slug', 'نامک نشانی'],
  formats: ['Accepted formats', 'فرمت‌های مجاز'],
  limit: ['Maximum size (MB)', 'حداکثر حجم (مگابایت)'],
  required: ['Required document', 'مدرک الزامی'],
  enabled: ['Show section on homepage', 'نمایش بخش در صفحه نخست'],
  featured: ['Feature on homepage', 'نمایش برجسته در صفحه نخست'],
  brandLogo: ['Competition logo URL', 'نشانی نشان مسابقه'],
  pageKey: ['Page for this image', 'صفحه نمایش تصویر'],
  publicState: ['Public competition status', 'وضعیت عمومی مسابقه'],
  teamMode: ['Team information on entries', 'اطلاعات تیم در فرم ارسال'],
  name: ['Competition name', 'نام مسابقه'],
  descriptor: ['Competition type', 'نوع مسابقه'],
  awardSummary: ['Award summary', 'خلاصه جوایز'],
  address: ['Address', 'نشانی'],
  email: ['Public email', 'ایمیل دبیرخانه'],
  phone: ['Public telephone', 'تلفن دبیرخانه'],
  social: ['Social link', 'نشانی شبکه اجتماعی'],
  map: ['Map link', 'نشانی نقشه'],
  heroTitle: ['Hero title (one line per row)', 'عنوان اصلی (هر سطر جداگانه)'],
  heroLead: ['Hero introduction', 'معرفی بخش آغازین'],
  heroAlt: ['Hero image alternative text', 'متن جایگزین تصویر اصلی'],
  heroImage: ['Hero image URL', 'نشانی تصویر اصلی'],
  primaryLabel: ['Primary button text', 'متن دکمه اصلی'],
  primaryLink: ['Primary button link', 'نشانی دکمه اصلی'],
  secondaryLabel: ['Secondary button text', 'متن دکمه دوم'],
  secondaryLink: ['Secondary button link', 'نشانی دکمه دوم'],
  filmSource: ['Video source', 'منبع فیلم'],
  filmUrl: ['Video URL', 'نشانی فیلم'],
  filmPoster: ['Video cover image URL', 'نشانی تصویر جلد فیلم'],
  filmCaptionEn: ['English WebVTT captions URL', 'نشانی زیرنویس انگلیسی WebVTT'],
  filmCaptionFa: ['Persian WebVTT captions URL', 'نشانی زیرنویس فارسی WebVTT'],
  filmTitle: ['Video title', 'عنوان فیلم'],
  filmLead: ['Video summary', 'خلاصه فیلم'],
  filmTranscript: ['Video transcript', 'متن فیلم'],
  preview: ['Preview site and isolate test entries', 'پیش‌نمایش سایت و جداسازی آثار آزمایشی'],
  entryMode: ['Entry access', 'دسترسی ثبت‌نام و ارسال'],
  timezone: ['Display timezone', 'منطقه زمانی نمایش'],
  registrationOpen: ['Registration opens (UTC)', 'آغاز ثبت‌نام (UTC)'],
  registrationClose: ['Registration closes (UTC)', 'پایان ثبت‌نام (UTC)'],
  submissionOpen: ['Submissions open (UTC)', 'آغاز ارسال آثار (UTC)'],
  submissionClose: ['Submissions close (UTC)', 'پایان ارسال آثار (UTC)'],
  seoTitle: ['Search title', 'عنوان موتور جست‌وجو'],
  seoDescription: ['Search description', 'توضیحات موتور جست‌وجو'],
  ogImage: ['Social sharing image URL', 'نشانی تصویر اشتراک‌گذاری'],
};
const settingsLocalized = new Set([
  'name',
  'descriptor',
  'historyTitle',
  'historyLead',
  'prizeFund',
  'eligibility',
  'heroTitle',
  'heroLead',
  'heroAlt',
  'awardSummary',
  'address',
  'primaryLabel',
  'secondaryLabel',
  'filmTitle',
  'filmLead',
  'filmTranscript',
]);
const urlFields = new Set([
  'image',
  'imageStart',
  'imageEnd',
  'brandLogo',
  'file',
  'fileFa',
  'link',
  'ogImage',
  'social',
  'map',
  'heroImage',
  'primaryLink',
  'secondaryLink',
  'filmUrl',
  'filmPoster',
  'filmCaptionEn',
  'filmCaptionFa',
]);
const booleanFields = new Set(['preview', 'required', 'enabled', 'featured', 'brief', 'illustrative']);
const dates = new Set(['registrationOpen', 'registrationClose', 'submissionOpen', 'submissionClose', 'questionsClose']);
const attached = {
  image: 'image',
  imageStart: 'image',
  imageEnd: 'image',
  brandLogo: 'image',
  ogImage: 'image',
  heroImage: 'image',
  file: 'resource',
  fileFa: 'resource',
  filmUrl: 'video',
  filmPoster: 'image',
  filmCaptionEn: 'caption',
  filmCaptionFa: 'caption',
};
const textAreaFields = new Set(['body', 'heroTitle', 'eligibility', 'filmTranscript', 'seoDescription']);
const frozenKeys = new Set([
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
const helpFor = {
  formats: [
    'Comma-separated extensions, such as pdf,jpg.',
    'پسوندها را با ویرگول جدا کنید؛ مانند pdf,jpg.',
  ],
  timezone: [
    'Use the event timezone, such as Asia/Tehran.',
    'منطقه زمانی رویداد، مانند Asia/Tehran، وارد شود.',
  ],
  filmUrl: [
    'Choose a direct video, Vimeo URL, hosted video, or external watch link.',
    'فیلم مستقیم، نشانی Vimeo، فیلم میزبانی‌شده یا پیوند تماشا را انتخاب کنید.',
  ],
};

const adminRoute = (locale, suffix = '') => '/admin/' + locale + (suffix ? '/' + suffix : '');
const entryHref = (locale, path = '') => adminRoute(locale, 'entries' + (path ? '/' + path : ''));
const button = (label, href) =>
  '<a class="button button-quiet" href="' + esc(href) + '">' + esc(label) + '</a>';
const hidden = (name, value) => input(name, value, { type: 'hidden' });
const serverText = (k, locale) => t(locale, ...(terms[k] ?? [k, k]));
const dateField = (value) => String(value || '').slice(0, 16);
const optionList = {
  filmSource: {
    direct: ['Direct file / upload', 'فایل مستقیم یا بارگذاری'],
    vimeo: ['Vimeo embed', 'نمایش Vimeo'],
    cloud: ['Cloud-hosted video file', 'فایل ویدئوی ابری'],
    external: ['External watch page', 'صفحه خارجی تماشا'],
  },
  entryMode: {
    closed: ['Closed', 'بسته'],
    demo: ['Preview entries', 'آثار آزمایشی'],
    live: ['Use official dates', 'طبق تاریخ‌های رسمی'],
  },
  publicState: {
    automatic: ['Reflect registration and submission dates', 'براساس تاریخ ثبت‌نام و ارسال'],
    announced: ['Call announced', 'فراخوان منتشر شده'],
    evaluation: ['Under evaluation', 'در حال داوری'],
    results: ['Results published', 'نتایج منتشر شده'],
  },
  teamMode: {
    disabled: ['Hidden', 'پنهان'],
    optional: ['Optional', 'اختیاری'],
    required: ['Required', 'الزامی'],
  },
};
function select(name, values, active, locale) {
  return (
    '<select name="' +
    name +
    '">' +
    Object.entries(values)
      .map(
        ([v, labels]) =>
          '<option value="' +
          v +
          '"' +
          (v === active ? ' selected' : '') +
          '>' +
          esc(t(locale, ...labels)) +
          '</option>',
      )
      .join('') +
    '</select>'
  );
}
function translatedFields(keys, values, locale) {
  return (
    '<div class="translation-grid">' +
    ['en', 'fa']
      .map(
        (lang) =>
          '<fieldset dir="' +
          (lang === 'fa' ? 'rtl' : 'ltr') +
          '" lang="' +
          lang +
          '"><legend>' +
          t(lang, 'English', 'فارسی') +
          '</legend>' +
          keys
            .map((key) => {
              const name = key + '_' + lang;
              const value = language(values[key], lang);
              return field(
                serverText(key, lang),
                name,
                textAreaFields.has(key)
                  ? textarea(name, value, 10000)
                  : input(name, value, { maxlength: 500 }),
              );
            })
            .join('') +
          '</fieldset>',
      )
      .join('') +
    '</div>'
  );
}
function simpleField(key, value, locale, locked, optionsByValue = optionList[key]) {
  const title = serverText(key, locale);
  if (booleanFields.has(key))
    return (
      '<label class="checkbox"><input type="checkbox" name="' +
      key +
      '"' +
      (value ? ' checked' : '') +
      '> ' +
      esc(title) +
      '</label>'
    );
  const type = dates.has(key)
    ? 'datetime-local'
    : key === 'date'
      ? 'date'
      : key === 'limit'
        ? 'number'
        : key === 'email'
          ? 'email'
          : 'text';
  const options = {
    type,
    ...(key === 'limit' ? { min: 1, max: maxUpload, required: true } : {}),
    ...(locked || urlFields.has(key) || dates.has(key) || key === 'date' ? { dir: 'ltr' } : {}),
    ...(locked ? { readonly: 'readonly' } : {}),
  };
  const helper = helpFor[key] ? t(locale, ...helpFor[key]) : '';
  const control = optionsByValue
    ? select(key, optionsByValue, value, locale)
    : input(key, dates.has(key) ? dateField(value) : value, options);
  const uploadField = attached[key]
    ? field(
        t(locale, 'Or upload a replacement file', 'یا فایل جایگزین بارگذاری کنید'),
        key + '_upload',
        input(key + '_upload', '', {
          type: 'file',
          accept: uploadKinds[attached[key]].map((ext) => '.' + ext).join(','),
        }),
      )
    : '';
  return field(title, key, control, { help: helper }) + uploadField;
}
const checks = (locale, isOn) =>
  '<label class="checkbox"><input type="checkbox" name="published"' +
  (isOn ? ' checked' : '') +
  '> ' +
  t(locale, 'Published', 'منتشر شده') +
  '</label>';

function auth(locale, token, message) {
  return (
    '<main id="main" class="admin-login"><a class="brand" href="/' +
    locale +
    '">' +
    mark +
    '<span>' +
    t(locale, 'Competition site', 'سایت مسابقه') +
    '</span></a><h1>' +
    t(locale, 'Content administration', 'مدیریت محتوا') +
    '</h1>' +
    message +
    actionForm(
      adminRoute(locale, 'login'),
      token,
      credentials(locale, true) + submit(t(locale, 'Sign in', 'ورود')),
    ) +
    '</main>'
  );
}
function shell(locale, token, section, selected, main, message) {
  const lang = locale === 'en' ? 'fa' : 'en';
  return (
    '<div class="admin-shell"><aside><a class="brand" href="' +
    adminRoute(locale) +
    '">' +
    mark +
    '<span><strong>' +
    t(locale, 'Content studio', 'پنل محتوا') +
    '</strong></span></a><nav aria-label="' +
    t(locale, 'Admin sections', 'بخش‌های مدیریت') +
    '">' +
    Object.entries(panels)
      .map(
        ([key, title]) =>
          '<a href="' +
          adminRoute(locale, key) +
          '"' +
          (section === key ? ' aria-current="page"' : '') +
          '>' +
          txt(title, locale) +
          '</a>',
      )
      .join('') +
    '</nav></aside><main id="main" class="admin-main"><header class="admin-header"><a href="/' +
    locale +
    '">' +
    t(locale, 'View public site', 'مشاهده سایت') +
    '</a><a href="' +
    esc(adminRoute(lang, selected ? section + '/' + selected : section)) +
    '" hreflang="' +
    lang +
    '" lang="' +
    lang +
    '">' +
    t(lang, 'English', 'فارسی') +
    '</a>' +
    actionForm(adminRoute(locale, 'logout'), token, submit(t(locale, 'Sign out', 'خروج'))) +
    '</header>' +
    message +
    main +
    '</main></div>'
  );
}
const heading = (title, href, action) =>
  '<div class="admin-heading"><h1>' +
  esc(title) +
  '</h1>' +
  (href ? button(action, href) : '') +
  '</div>';

export function adminView(ctx, store, section, selected, message = '') {
  const { locale, cs, user } = ctx;
  const l = (en, fa) => t(locale, en, fa);
  if (user?.role !== 'admin') return auth(locale, cs, message);
  let html = heading(
    language(Object.hasOwn(panels, section) ? panels[section] : null, locale) ||
      l('Content studio', 'پنل محتوا'),
  );
  const base = adminRoute(locale, section);
  if (section === 'settings') {
    const settings = store.settings();
    html += actionForm(
      base,
      cs,
      settingsGroups
        .map(
          ([en, fa, keys]) =>
            '<section class="admin-panel"><h2>' +
            l(en, fa) +
            '</h2>' +
            (keys.some((key) => settingsLocalized.has(key))
              ? translatedFields(
                  keys.filter((key) => settingsLocalized.has(key)),
                  settings,
                  locale,
                )
              : '') +
            '<div class="admin-fields">' +
            keys
              .filter((key) => !settingsLocalized.has(key))
              .map((key) => simpleField(key, settings[key], locale))
              .join('') +
            '</div></section>',
        )
        .join('') + submit(l('Save settings', 'ذخیره تنظیمات')),
      { upload: true },
    );
  } else if (section === 'media') {
    html +=
      '<section class="admin-panel"><h2>' +
      l('Upload media', 'بارگذاری رسانه') +
      '</h2>' +
      actionForm(
        base,
        cs,
        field(
          l('Media type', 'نوع رسانه'),
          'kind',
          select(
            'kind',
            {
              image: ['Image', 'تصویر'],
              video: ['Video', 'فیلم'],
              caption: ['Captions', 'زیرنویس'],
              resource: ['Document', 'مدرک'],
            },
            'image',
            locale,
          ),
        ) +
          field(
            l('Select a file', 'انتخاب فایل'),
            'file',
            input('file', '', { type: 'file', required: true }),
            {
              help: l(
                '50 MB maximum. Replace content references before deleting a file.',
                'حداکثر ۵۰ مگابایت. پیش از حذف فایل، ارجاع‌های آن را جایگزین کنید.',
              ),
            },
          ) +
          submit(l('Upload to library', 'بارگذاری در کتابخانه')),
        { upload: true },
      ) +
      '</section>';
    const list = store.query("SELECT * FROM files WHERE visibility='public' ORDER BY created DESC");
    html +=
      '<ul class="admin-records">' +
      list
        .map(
          (file) =>
            '<li><div class="char-wrap"><strong>' +
            esc(file.name) +
            '</strong><br><a dir="ltr" href="/media/' +
            file.id +
            '">/media/' +
            file.id +
            '</a></div>' +
            actionForm(
              base + '/' + file.id + '/delete',
              cs,
              '<button class="button button-quiet" type="submit">' + l('Delete', 'حذف') + '</button>',
            ) +
            '</li>',
        )
        .join('') +
      '</ul>';
  } else if (section === 'messages') {
    const messages = store.query('SELECT * FROM messages ORDER BY created DESC LIMIT 200');
    html += messages.length
      ? '<ul class="admin-records messages">' +
        messages
          .map(
            (item) =>
              '<li><div class="char-wrap"><strong>' +
              esc(item.name) +
              '</strong> · <a href="mailto:' +
              esc(item.email) +
              '">' +
              esc(item.email) +
              '</a><p>' +
              esc(item.body) +
              '</p><small>' +
              (item.realm === 'demo' ? l('Preview · ', 'پیش‌نمایش · ') : '') +
              dateLabel(item.created, locale) +
              '</small></div>' +
              actionForm(
                base + '/' + item.id + '/read',
                cs,
                '<button class="button button-quiet" type="submit">' +
                  (item.read
                    ? l('Mark unread', 'علامت خوانده‌نشده')
                    : l('Mark read', 'علامت خوانده‌شده')) +
                  '</button>',
              ) +
              '</li>',
          )
          .join('') +
        '</ul>'
      : notice(l('No contact messages yet.', 'هنوز پیامی دریافت نشده است.'));
  } else if (section === 'entries') {
    const rows = store.query(
      "SELECT e.*,u.name,u.email,u.phone,u.realm FROM entries e JOIN users u ON e.user_id=u.id WHERE e.status<>'draft' ORDER BY e.submitted DESC LIMIT 200",
    );
    const entry = rows.find((row) => String(row.id) === selected);
    html += entry
      ? '<section class="admin-panel"><h2>' +
        esc(entry.title) +
        '</h2><p>' +
        esc(entry.name) +
        ' · <bdi>' +
        esc(entry.email) +
        '</bdi> · <bdi>' +
        esc(entry.phone) +
        '</bdi></p><p class="char-wrap">' +
        esc(entry.description) +
        '</p>' +
        entryResponses(entry, locale) +
        '<ul>' +
        store
          .filesFor(entry.id)
          .map((file) => '<li><a href="/private/' + file.id + '">' + esc(file.name) + '</a></li>')
          .join('') +
        '</ul>' +
        actionForm(
          entryHref(locale, entry.id + '/status'),
          cs,
          field(
            l('Public entry status', 'وضعیت اثر برای شرکت‌کننده'),
            'status',
            select(
              'status',
              {
                submitted: ['Received', 'دریافت شد'],
                review: ['Under review', 'در حال بررسی'],
                complete: ['Review complete', 'بررسی پایان یافته'],
              },
              entry.status,
              locale,
            ),
          ) + submit(l('Update status', 'به‌روزرسانی وضعیت')),
        ) +
        '</section>'
      : rows.length
        ? '<ul class="admin-records">' +
          rows
            .map(
              (row) =>
                '<li><div><a href="' +
                entryHref(locale, row.id) +
                '"><strong>' +
                esc(row.title) +
                '</strong></a><br><small>' +
                (row.realm === 'demo' ? l('Preview · ', 'پیش‌نمایش · ') : '') +
                esc(row.receipt) +
                ' · ' +
                esc(statusLabel(row.status, locale)) +
                '</small></div></li>',
            )
            .join('') +
          '</ul>'
        : notice(l('No submitted entries yet.', 'هنوز اثری ارسال نشده است.'));
  } else if (Object.hasOwn(schemaByType, section)) {
    const list = store.records(section, true);
    const schema = schemaByType[section];
    const record = list.find((item) => String(item.id) === selected);
    if (record || (selected === 'new' && section !== 'home')) {
      const current = record || {};
      const galleryPages =
        section === 'gallery'
          ? Object.fromEntries(
              store
                .records('pages', true)
                .map((page) => [page.key, [page.title.en || page.key, page.title.fa || page.key]]),
            )
          : undefined;
      html = heading(
        language(current.title, locale) || l('New item', 'مورد جدید'),
        base,
        l('Back to list', 'بازگشت به فهرست'),
      );
      if (section === 'pages' && record)
        html +=
          '<p class="admin-preview-link">' +
          button(
            l('Preview saved page', 'پیش‌نمایش صفحه ذخیره‌شده'),
            adminRoute(locale, 'preview/pages/' + record.id),
          ) +
          '</p>';
      html += actionForm(
        base + '/' + (record?.id ?? 'new'),
        cs,
        '<div class="admin-panel">' +
          translatedFields(quickTranslations(schema, record), current, locale) +
          '<div class="admin-fields">' +
          schema.fields
            .map((key) =>
              simpleField(
                key,
                current[key] ?? (key === 'limit' ? 10 : key === 'illustrative'),
                locale,
                key === 'key' && frozenKeys.has(current.key),
                key === 'pageKey' ? galleryPages : undefined,
              ),
            )
            .join('') +
          '</div>' +
          (section === 'home' ? '' : checks(locale, record?.published ?? true)) +
          '</div>' +
          submit(l('Save changes', 'ذخیره تغییرات')),
        { upload: true },
      );
      if (record && section !== 'home' && !(section === 'pages' && frozenKeys.has(record.key))) {
        html += actionForm(
          base + '/' + record.id + '/delete',
          cs,
          '<details class="delete-confirm"><summary>' +
            l('Remove this item', 'حذف این مورد') +
            '</summary><p>' +
            l(
              'This item will be removed from the website and its content list.',
              'این مورد از سایت و فهرست محتوا حذف می‌شود.',
            ) +
            '</p>' +
            submit(l('Confirm removal', 'تأیید حذف')) +
            '</details>',
        );
      }
    } else {
      html = heading(
        language(Object.hasOwn(panels, section) ? panels[section] : null, locale),
        section === 'home' ? '' : base + '/new',
        l('Add item', 'افزودن مورد'),
      );
      html +=
        '<ul class="admin-records">' +
        list
          .map(
            (item, index) =>
              '<li><div><a href="' +
              base +
              '/' +
              item.id +
              '"><strong>' +
              txt(item.title, locale) +
              '</strong></a><br><small>' +
              (section === 'home'
                ? item.enabled
                  ? l('Visible', 'نمایان')
                  : l('Hidden', 'پنهان')
                : item.published
                  ? l('Published', 'منتشر شده')
                  : l('Draft', 'پیش‌نویس')) +
              (!item.title?.en || !item.title?.fa ? l(' · Translation missing', ' · ترجمه ناقص') : '') +
              '</small></div><div class="reorder">' +
              [
                [-1, l('Move up', 'انتقال به بالا')],
                [1, l('Move down', 'انتقال به پایین')],
              ]
                .filter(([offset]) => list[index + offset])
                .map(([offset, name]) =>
                  actionForm(
                    base + '/' + item.id + '/move',
                    cs,
                    hidden('direction', offset) +
                      '<button class="button button-quiet" type="submit">' +
                      name +
                      '</button>',
                  ),
                )
                .join('') +
              '</div></li>',
          )
          .join('') +
        '</ul>';
      if (!list.length)
        html += notice(
          l('This collection is ready for its first item.', 'این مجموعه آماده افزودن نخستین مورد است.'),
        );
    }
  } else {
    html +=
      '<div class="admin-index">' +
      Object.entries(panels)
        .map(([key, title]) => button(language(title, locale), adminRoute(locale, key)))
        .join('') +
      '</div>';
  }
  return shell(locale, cs, section, selected, html, message);
}

const getTranslations = (form, keys) =>
  Object.fromEntries(
    keys.map((key) => [
      key,
      pair(
        clean(form, key + '_en', textAreaFields.has(key) ? 10000 : 500),
        clean(form, key + '_fa', textAreaFields.has(key) ? 10000 : 500),
      ),
    ]),
  );
function asDate(value, datetime) {
  if (!value) return '';
  const valid = datetime ? /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/ : /^\d{4}-\d{2}-\d{2}$/;
  const date = new Date(value + (datetime ? 'Z' : ''));
  if (
    !valid.test(value) ||
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, datetime ? 16 : 10) !== value
  )
    fail(400, 'Enter a valid date.', 'تاریخ معتبر وارد کنید.');
  return datetime ? date.toISOString() : value;
}
const validBoth = (value, label) => {
  if (!value.en || !value.fa)
    fail(400, 'Enter ' + label + ' in both languages.', 'مقدار این فیلد را به هر دو زبان وارد کنید.');
};
const validSome = (value, label) => {
  if (!value.en && !value.fa)
    fail(
      400,
      'Enter ' + label + ' in at least one language.',
      'مقدار این فیلد را دست‌کم به یک زبان وارد کنید.',
    );
};
const timestampFields = { registrationOpen: 'registrationClose', submissionOpen: 'submissionClose' };

async function fieldsFrom(form, fields, directory, staged) {
  const values = {};
  for (const key of fields) {
    const value = clean(form, key, 2000);
    if (booleanFields.has(key)) values[key] = form.has(key);
    else if (urlFields.has(key)) {
      if (attached[key] && present(form.get(key + '_upload'))) {
        const kind = attached[key];
        const media = await upload(
          form.get(key + '_upload'),
          uploadKinds[kind],
          maxUpload,
          'public',
          kind,
          directory,
        );
        staged.push(media);
        values[key] = '/media/' + media.id;
      } else values[key] = validateUrl(value);
    } else if (dates.has(key) || key === 'date') values[key] = asDate(value, dates.has(key));
    else values[key] = value;
  }
  return values;
}

export async function administer(ctx, store, directory, parts, form) {
  const { user, locale } = ctx;
  const [section, selected, action] = parts;
  const base = adminRoute(locale, section);
  const success = (path = base) => path + '?saved=1';
  const staged = [];
  try {
    if (section === 'settings' && !selected) {
      const localizedKeys = [...settingsLocalized];
      const other = settingsGroups
        .flatMap(([, , keys]) => keys)
        .filter((key) => !settingsLocalized.has(key));
      const settings = {
        ...getTranslations(form, localizedKeys),
        ...(await fieldsFrom(form, other, directory, staged)),
      };
      settings.teamMode ||= 'disabled';
      settings.publicState ||= 'automatic';
      for (const key of [
        'name',
        'descriptor',
        'heroTitle',
        'heroLead',
        'primaryLabel',
        'secondaryLabel',
      ])
        validBoth(settings[key], key);
      if (settings.email && !validEmail(settings.email))
        fail(400, 'Enter a valid public email.', 'ایمیل دبیرخانه معتبر نیست.');
      if (settings.phone && !/^[+\d ()-]+$/.test(settings.phone))
        fail(400, 'Enter a valid phone number.', 'شماره تلفن معتبر نیست.');
      try {
        new Intl.DateTimeFormat('en', { timeZone: settings.timezone });
      } catch {
        fail(400, 'Choose a valid timezone.', 'منطقه زمانی معتبر وارد کنید.');
      }
      if (
        !Object.hasOwn(optionList.filmSource, settings.filmSource) ||
        !Object.hasOwn(optionList.entryMode, settings.entryMode) ||
        !Object.hasOwn(optionList.teamMode, settings.teamMode) ||
        !Object.hasOwn(optionList.publicState, settings.publicState)
      )
        fail(400, 'Choose a supported mode.', 'حالت پشتیبانی‌شده انتخاب کنید.');
      if (settings.filmUrl && settings.filmSource === 'vimeo' && !vimeoEmbed(settings.filmUrl))
        fail(400, 'Enter a valid Vimeo video URL.', 'نشانی معتبر ویدئوی Vimeo وارد کنید.');
      if (
        settings.filmUrl &&
        ['vimeo', 'external'].includes(settings.filmSource) &&
        staged.some((file) => file.kind === 'video')
      )
        fail(
          400,
          'Choose Direct file for an uploaded video.',
          'برای فیلم بارگذاری‌شده منبع فایل مستقیم را انتخاب کنید.',
        );
      if (
        (settings.preview && settings.entryMode === 'live') ||
        (!settings.preview && settings.entryMode === 'demo')
      )
        fail(
          400,
          'Preview entries require preview mode; live entries require a public site.',
          'آثار آزمایشی به حالت پیش‌نمایش و آثار رسمی به سایت عمومی نیاز دارند.',
        );
      for (const [open, close] of Object.entries(timestampFields)) {
        if (
          (settings[open] && settings[close] && settings[open] >= settings[close]) ||
          (settings.entryMode === 'live' && (!settings[open] || !settings[close]))
        )
          fail(
            400,
            'Enter valid opening and closing times for each live window.',
            'زمان آغاز و پایان معتبر برای هر بازه وارد کنید.',
          );
      }
      store.atomic(() => {
        for (const file of staged) insertFile(store, file);
        store.change('UPDATE metadata SET value=? WHERE name=?', JSON.stringify(settings), 'settings');
        store.log('settings.save', user.id);
      });
      return success();
    }
    if (section === 'media') {
      if (!selected) {
        const kind = clean(form, 'kind', 30);
        if (!Object.hasOwn(uploadKinds, kind) || kind === 'entry')
          fail(400, 'Choose a media category.', 'دسته رسانه را انتخاب کنید.');
        const file = await upload(
          form.get('file'),
          uploadKinds[kind],
          maxUpload,
          'public',
          kind,
          directory,
        );
        staged.push(file);
        store.atomic(() => {
          insertFile(store, file);
          store.log('media.add', user.id, file.id);
        });
        return success();
      }
      if (
        action === 'delete' &&
        /^[a-f0-9]{40}$/.test(selected) &&
        store.file(selected)?.visibility === 'public'
      ) {
        store.atomic(() => {
          const ref = '/media/' + selected;
          if (
            JSON.stringify(store.settings()).includes(ref) ||
            store.one('SELECT id FROM records WHERE instr(data,?)>0', ref)
          )
            fail(
              409,
              'Replace all references to this file before deleting it.',
              'پیش از حذف فایل، همه ارجاع‌ها را جایگزین کنید.',
            );
          store.change('DELETE FROM files WHERE id=?', selected);
          store.log('media.delete', user.id, selected);
        });
        await forgetFile(directory, selected);
        return success();
      }
    }
    if (section === 'messages' && action === 'read' && /^\d+$/.test(selected)) {
      store.change('UPDATE messages SET read=1-read WHERE id=?', Number(selected));
      return success();
    }
    if (section === 'entries' && action === 'status' && /^\d+$/.test(selected)) {
      const status = clean(form, 'status', 20);
      if (!['submitted', 'review', 'complete'].includes(status))
        fail(400, 'Choose a valid entry status.', 'وضعیت معتبر انتخاب کنید.');
      store.atomic(() => {
        if (
          !store.change(
            "UPDATE entries SET status=?,updated=? WHERE id=? AND status<>'draft'",
            status,
            iso(),
            Number(selected),
          ).changes
        )
          fail(404, 'Entry unavailable.', 'اثر در دسترس نیست.');
        store.log('entry.status', user.id, selected);
      });
      return success(base + '/' + selected);
    }
    if (Object.hasOwn(schemaByType, section) && selected) {
      const current = /^\d+$/.test(selected) ? store.record(section, Number(selected)) : null;
      if ((!current && selected !== 'new') || (!current && section === 'home'))
        fail(404, 'Item unavailable.', 'مورد در دسترس نیست.');
      if (current && action === 'delete') {
        if (section === 'home' || (section === 'pages' && frozenKeys.has(current.key)))
          fail(409, 'This built-in item cannot be removed.', 'این مورد سیستمی قابل حذف نیست.');
        store.atomic(() => {
          if (section === 'pages')
            store.change(
              "UPDATE records SET published=0 WHERE section='gallery' AND json_extract(data,'$.pageKey')=?",
              current.key,
            );
          if (section === 'requirements')
            store.change('UPDATE records SET published=0 WHERE id=?', current.id);
          else store.change('DELETE FROM records WHERE section=? AND id=?', section, current.id);
          store.log('record.remove', user.id, section + '/' + current.id);
        });
        return success();
      }
      if (current && action === 'move') {
        const direction = clean(form, 'direction', 2);
        if (!['-1', '1'].includes(direction))
          fail(400, 'Choose a valid direction.', 'جهت معتبر انتخاب کنید.');
        store.atomic(() => {
          const list = store.records(section, true);
          const neighbor = list[list.findIndex((item) => item.id === current.id) + Number(direction)];
          if (neighbor) {
            store.change('UPDATE records SET position=? WHERE id=?', neighbor.position, current.id);
            store.change('UPDATE records SET position=? WHERE id=?', current.position, neighbor.id);
          }
          store.log('record.move', user.id, section + '/' + current.id);
        });
        return success();
      }
      if (action) fail(404, 'Action unavailable.', 'عملیات در دسترس نیست.');
      const schema = schemaByType[section];
      const item = {
        ...getTranslations(form, quickTranslations(schema, current)),
        ...(await fieldsFrom(form, schema.fields, directory, staged)),
      };
      const published = section === 'home' ? true : form.has('published');
      if (published) validBoth(item.title, 'a title');
      else validSome(item.title, 'a title');
      if (section === 'home') item.key = current.key;
      if (section === 'pages') {
        if (current && frozenKeys.has(current.key)) item.key = current.key;
        else if (
          !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.key) ||
          frozenKeys.has(item.key) ||
          [
            'admin',
            'assets',
            'media',
            'private',
            'error',
            'login',
            'register',
            'forgot-password',
            'reset-password',
          ].includes(item.key)
        )
          fail(
            400,
            'Use a unique URL slug with lowercase letters, digits and hyphens.',
            'نامک یکتا با حروف لاتین کوچک، رقم و خط تیره وارد کنید.',
          );
      }
      if (section === 'history') {
        item.year = item.year.replace(/[۰-۹٠-٩]/g, (digit) => String(digit.charCodeAt(0) - (digit >= '۰' ? 0x06f0 : 0x0660)));
        if (!/^[1-9]\d{3}$/.test(item.year))
          fail(400, 'Enter a four-digit Solar Hijri year.', 'سال چهاررقمی هجری خورشیدی وارد کنید.');
        if (published) {
          requireText(item.image, 'Add a main image for this period.', 'تصویر اصلی این دوره را وارد کنید.');
          validBoth(item.body, 'a description');
        }
      }
      if (section === 'resources' && published)
        requireText(
          item.file,
          'Publish a resource with a file URL or upload.',
          'برای انتشار منبع، نشانی فایل یا بارگذاری لازم است.',
        );
      if (section === 'gallery') {
        if (!store.records('pages', true).some((page) => page.key === item.pageKey))
          fail(400, 'Choose a page for this image.', 'صفحه نمایش تصویر را انتخاب کنید.');
        if (published)
          requireText(
            item.image,
            'Upload an image or enter its URL.',
            'تصویر را بارگذاری کنید یا نشانی آن را وارد کنید.',
          );
      }
      if (section === 'requirements') {
        item.formats = [
          ...new Set(
            item.formats
              .toLowerCase()
              .split(',')
              .map((part) => part.trim())
              .filter(Boolean),
          ),
        ].join(',');
        item.limit = Number(item.limit);
        if (
          !item.formats ||
          item.formats.split(',').some((ext) => !uploadKinds.entry.includes(ext)) ||
          !Number.isInteger(item.limit) ||
          item.limit < 1 ||
          item.limit > maxUpload
        )
          fail(
            400,
            'Use supported file extensions and a size from 1 to 50 MB.',
            'پسوند پشتیبانی‌شده و حجم ۱ تا ۵۰ مگابایت وارد کنید.',
          );
      }
      if (section === 'news' || section === 'resources')
        item.date ||= current?.date || iso().slice(0, 10);
      let id;
      store.atomic(() => {
        if (section === 'history' && published &&
            store.records('history').some((period) => period.year === item.year && period.id !== current?.id))
          fail(409, 'A published period already uses this year.', 'یک دوره منتشرشده همین سال را دارد.');
        if (
          section === 'pages' &&
          store.records('pages', true).some((page) => page.key === item.key && page.id !== current?.id)
        )
          fail(409, 'This URL slug is already in use.', 'این نامک پیش‌تر استفاده شده است.');
        for (const file of staged) insertFile(store, file);
        if (current) {
          if (section === 'pages' && current.key !== item.key)
            store.change(
              "UPDATE records SET data=json_set(data,'$.pageKey',?) WHERE section='gallery' AND json_extract(data,'$.pageKey')=?",
              item.key,
              current.key,
            );
          store.change(
            'UPDATE records SET data=?,published=? WHERE section=? AND id=?',
            JSON.stringify(item),
            Number(published),
            section,
            current.id,
          );
          id = current.id;
        } else {
          id = store.change(
            'INSERT INTO records(section,position,published,data) VALUES (?,COALESCE((SELECT MAX(position)+1 FROM records WHERE section=?),0),?,?)',
            section,
            section,
            Number(published),
            JSON.stringify(item),
          ).lastInsertRowid;
        }
        store.log('record.save', user.id, section + '/' + id);
      });
      return success(base + '/' + id);
    }
    fail(404, 'Admin action unavailable.', 'عملیات مدیریت در دسترس نیست.');
  } catch (error) {
    for (const file of staged) if (!store.file(file.id)) await forgetFile(directory, file.id);
    throw error;
  }
}
