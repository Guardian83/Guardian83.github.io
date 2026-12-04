import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { language } from '../src/content.js';
import { button, choose, route, safeUrl } from '../src/html.js';
import { article, home, layout, publicPage } from '../src/public.js';
import { openStore } from '../src/store.js';

const output = resolve('dist/pages');
const locales = ['en', 'fa'];

function origin(value, name) {
  if (!value) return '';
  const safe = safeUrl(value);
  if (!safe.startsWith('https://') || new URL(safe).origin + '/' !== safe) {
    throw new Error(name + ' must be an HTTPS origin, for example https://example.com');
  }
  return new URL(safe).origin;
}

const canonicalOrigin = origin(process.env.PAGES_ORIGIN, 'PAGES_ORIGIN');
const serverOrigin = origin(process.env.COMPETITION_APP_URL, 'COMPETITION_APP_URL');
const database = openStore(':memory:');
const content = database.content();
database.sql.close();

content.settings.staticPreview = true;
content.settings.staticAppOrigin = serverOrigin;

function hostedAction(page, locale) {
  const localize = (en, fa) => choose(locale, en, fa);
  if (!['participate', 'contact'].includes(page.key)) return '';
  if (serverOrigin) {
    return button(
      page.key === 'contact'
        ? localize('Open the contact form', 'باز کردن فرم تماس')
        : localize('Open the participant portal', 'باز کردن پنل شرکت‌کنندگان'),
      serverOrigin + route(locale, page.key),
    );
  }
  if (page.key === 'contact') {
    return (
      '<p class="notice">' +
      localize(
        'The contact form is unavailable in this shared preview. You can browse the frequently asked questions.',
        'فرم تماس در نسخه پیش‌نمایش در دسترس نیست. می‌توانید پرسش‌های متداول را بررسی کنید.',
      ) +
      '</p>' +
      button(localize('Read the FAQ', 'مطالعه پرسش‌های متداول'), route(locale, 'faq'), 'button-quiet')
    );
  }
  return (
    '<p class="notice">' +
    localize(
      'This shared preview shows the competition information. Registration, uploads, and submission tracking are currently unavailable.',
      'این پیش‌نمایش اطلاعات مسابقه را نشان می‌دهد. ثبت‌نام، بارگذاری و پیگیری آثار در حال حاضر در دسترس نیست.',
    ) +
    '</p>' +
    button(localize('Read the guidelines', 'مطالعه راهنما'), route(locale, 'guidelines'), 'button-quiet')
  );
}

async function emit(file, options) {
  const target = join(output, file);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, layout({ content, canonicalOrigin, ...options }), 'utf8');
}

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await cp('public', output, { recursive: true });
await emit('index.html', { locale: 'fa', body: home(content, 'fa') });
await writeFile(join(output, '.nojekyll'), '');

for (const locale of locales) {
  await emit(locale + '/index.html', { locale, body: home(content, locale) });
  for (const page of content.pages) {
    await emit(locale + '/' + page.key + '/index.html', {
      locale,
      path: page.key,
      title: language(page.title, locale),
      description: language(page.lead, locale),
      body: publicPage(page, content, locale, hostedAction(page, locale)),
    });
  }
  for (const story of content.news) {
    const path = 'news/' + story.id;
    await emit(locale + '/' + path + '/index.html', {
      locale,
      path,
      title: language(story.title, locale),
      description: language(story.lead, locale),
      body: article(story, content, locale),
    });
  }
}

console.log('GitHub Pages preview built at dist/pages.');
