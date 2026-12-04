import { cities, periods, scene, scrollStage } from '../public/assets/city-history-data.js';
import { countdownParts } from '../public/assets/countdown.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/app.js';
import { openStore, passwordHash } from '../src/store.js';

const origin = 'http://competition.test';
const password = 'Test-only example phrase 2026';

async function setup(t, options = {}) {
  const directory = await mkdtemp(join(tmpdir(), 'common-ground-test-'));
  const dbPath = join(directory, 'competition.sqlite');
  const store = openStore(dbPath);
  const app = createApp({ store, uploadDir: join(directory, 'uploads'), ...options });
  t.after(async () => {
    store.sql.close();
    await rm(directory, { recursive: true, force: true });
  });
  const staff = store.change(
    "INSERT INTO users(email,password,name,role,realm) VALUES (?,?,?,'admin','staff')",
    'admin@example.test',
    passwordHash(password),
    'Test admin',
  ).lastInsertRowid;
  return { store, app, directory, dbPath, staff };
}

function browser(app, ip) {
  const cookies = new Map();
  async function send(path, options = {}) {
    const headers = new Headers(options.headers);
    if (cookies.size) headers.set('cookie', Array.from(cookies, (entry) => entry.join('=')).join('; '));
    const response = await app(new Request(new URL(path, origin), { ...options, headers }), ip);
    for (const cookie of response.headers.getSetCookie()) {
      const [pair] = cookie.split(';');
      const [name, value] = pair.split('=');
      if (value) cookies.set(name, value);
      else cookies.delete(name);
    }
    return response;
  }
  async function post(path, values, controls = {}) {
    const multipart = controls.multipart ?? false;
    const body = multipart ? new FormData() : new URLSearchParams();
    for (const [key, value] of Object.entries(values)) body.set(key, value);
    if (!controls.omitCsrf && cookies.has('cg_cs')) body.set('csrf', cookies.get('cg_cs'));
    return send(path, { method: 'POST', headers: { origin: controls.origin ?? origin }, body });
  }
  return { send, post };
}

test('every public page, news article and counterpart serves in both directions', async (t) => {
  const { app, store } = await setup(t);
  const client = browser(app, 'pages');
  const pages = [
    '',
    ...store.records('pages').map((item) => '/' + item.key),
    '/news/' + store.records('news')[0].id,
  ];
  for (const locale of ['en', 'fa']) {
    const other = locale === 'fa' ? 'en' : 'fa';
    const direction = locale === 'fa' ? 'rtl' : 'ltr';
    for (const page of pages) {
      const response = await client.send('/' + locale + page);
      assert.equal(response.status, 200, locale + page);
      const html = await response.text();
      assert.match(html, new RegExp('<html lang="' + locale + '" dir="' + direction + '"'));
      assert.ok(html.includes('href="/' + other + page + '"'));
      assert.match(html, /<h1>/);
      assert.match(html, /<main id="main"/);
      assert.doesNotMatch(html, /<a[^>]+href=""/);
    }
  }
  assert.equal((await client.send('/en/nonexistent')).status, 404);
  assert.equal((await client.send('/')).headers.get('location'), '/fa');
  assert.equal(
    (await client.send('/', { headers: { 'accept-language': 'en-US' } })).headers.get('location'),
    '/en',
  );
});

test('imagery, fonts, downloadable document and ranged video respond with the expected formats', async (t) => {
  const { app } = await setup(t);
  const client = browser(app, 'media');
  for (const [file, type] of [
    ['/assets/hero.webp', 'image/webp'],
    ['/assets/site.webp', 'image/webp'],
    ['/assets/film.webp', 'image/webp'],
    ['/assets/material.webp', 'image/webp'],
    ['/assets/entry-worksheet.pdf', 'application/pdf'],
    ['/fonts/vazirmatn.woff2', 'font/woff2'],
  ]) {
    const response = await client.send(file, { method: 'HEAD' });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), type);
    assert.ok(Number(response.headers.get('content-length')) > 100);
  }
  const video = await client.send('/assets/study.mp4', { headers: { range: 'bytes=0-31' } });
  assert.equal(video.status, 206);
  assert.equal(Buffer.from(await video.arrayBuffer()).toString('ascii', 4, 8), 'ftyp');
  assert.equal(
    (await client.send('/assets/study.mp4', { headers: { range: 'bytes=9999999999-99999999999' } }))
      .status,
    416,
  );
});

test('participant registration, validated upload, immutable confirmation and private tracking', async (t) => {
  const { app, store } = await setup(t);
  const participant = browser(app, 'participant');
  const outsider = browser(app, 'outsider');
  await participant.send('/en/participate');
  const initial = await participant.post('/en/participate/register', {
    name: 'Preview Participant',
    email: 'entrant@example.test',
    phone: '09123456780',
    terms: 'on',
    confirmation: password,
    password,
  });
  assert.equal(initial.status, 303);
  const details = await participant.post('/fa/participate/details', {
    title: 'Shared Shade',
    description: 'An illustrative project using planted courtyards.',
  });
  assert.equal(details.status, 303);
  assert.equal((await participant.post('/en/participate/finalize', { confirm: 'on' })).status, 400);
  const slot = store.records('requirements')[0].id;
  const path = '/en/participate/upload/' + slot;
  assert.equal(
    (
      await participant.post(
        path,
        { file: new File(['unrelated content'], 'fake.pdf', { type: 'application/pdf' }) },
        { multipart: true },
      )
    ).status,
    415,
  );
  const pdf = await readFile('public/assets/entry-worksheet.pdf');
  assert.equal(
    (
      await participant.post(
        path,
        { file: new File([pdf], 'test-entry.pdf', { type: 'application/pdf' }) },
        { multipart: true },
      )
    ).status,
    303,
  );
  const draft = store.one('SELECT * FROM entries');
  const file = store.filesFor(draft.id)[0];
  const privatePath = '/private/' + file.id;
  assert.equal((await outsider.send(privatePath)).status, 404);
  assert.equal((await clientBodyAdmin(outsider)).status, 303);
  assert.equal((await outsider.send(privatePath)).status, 404, 'staff cannot see draft files');
  const ownFile = await participant.send(privatePath);
  assert.equal(ownFile.status, 200);
  assert.match(ownFile.headers.get('content-disposition'), /^attachment/);
  assert.deepEqual(Buffer.from(await ownFile.arrayBuffer()), pdf);
  assert.equal((await participant.post('/en/participate/finalize', { confirm: 'on' })).status, 303);
  const entry = store.one('SELECT * FROM entries');
  assert.equal(entry.status, 'submitted');
  assert.match(entry.receipt, /^CG-/);
  assert.equal((await participant.post('/en/participate/finalize', { confirm: 'on' })).status, 303);
  assert.equal(store.one('SELECT * FROM entries').receipt, entry.receipt);
  assert.equal((await participant.post('/en/participate/remove/' + slot, {})).status, 409);
  assert.match(await (await participant.send('/fa/participate')).text(), new RegExp(entry.receipt));
  assert.equal((await participant.send('/media/' + file.id)).status, 404);
  const adminFile = await outsider.send(privatePath);
  assert.equal(adminFile.status, 200);
  await adminFile.body.cancel();
  assert.equal(
    (await outsider.post('/admin/en/entries/' + entry.id + '/status', { status: 'review' })).status,
    303,
  );
  assert.match(await (await participant.send('/en/participate')).text(), /Under review/);
});

async function clientBodyAdmin(client) {
  await client.send('/admin/en');
  return client.post('/admin/en/login', { email: 'admin@example.test', password });
}

test('admin changes persist and publish; preview access and file references are protected', async (t) => {
  const { app, store, dbPath } = await setup(t);
  const editor = browser(app, 'editor');
  const guest = browser(app, 'guest');
  await guest.send('/admin/en');
  assert.equal((await guest.post('/admin/en/news/new', { title_en: 'Unauthorized' })).status, 401);
  assert.equal((await clientBodyAdmin(editor)).status, 303);
  const page = await editor.post('/admin/en/pages/new', {
    key: 'briefing',
    title_en: 'Briefing',
    title_fa: 'جلسه توجیهی',
    body_en: 'Visit the briefing.',
    body_fa: 'در جلسه توجیهی شرکت کنید.',
    published: 'on',
  });
  assert.equal(page.status, 303);
  assert.match(await (await guest.send('/fa/briefing')).text(), /جلسه توجیهی/);
  const news = await editor.post('/admin/en/news/new', {
    title_en: 'Organizer update',
    title_fa: 'اطلاعیه دبیرخانه',
    body_en: 'Update content',
    body_fa: 'متن اطلاعیه',
    published: 'on',
  });
  const itemId = news.headers.get('location').match(/\/(\d+)\?/)[1];
  assert.match(await (await guest.send('/en/news/' + itemId)).text(), /Organizer update/);
  assert.equal(
    (await editor.post('/admin/en/news/' + itemId, { title_en: 'Draft update' })).status,
    303,
  );
  assert.equal((await guest.send('/en/news/' + itemId)).status, 404);
  const [first, second] = store.records('home');
  assert.equal(
    (await editor.post('/admin/en/home/' + second.id + '/move', { direction: '-1' })).status,
    303,
  );
  assert.equal(store.records('home')[0].id, second.id);
  assert.equal(
    (
      await editor.post('/admin/en/home/' + first.id, {
        title_en: 'Home facts',
        title_fa: 'اطلاعات',
        body_en: 'Optional description',
      })
    ).status,
    303,
  );
  assert.doesNotMatch(await (await guest.send('/en')).text(), /class="facts-shell"/);
  const fileBytes = await readFile('public/assets/entry-worksheet.pdf');
  const added = await editor.post(
    '/admin/en/resources/new',
    {
      title_en: 'Site drawing',
      title_fa: 'نقشه سایت',
      published: 'on',
      file_upload: new File([fileBytes], 'site.pdf'),
    },
    { multipart: true },
  );
  assert.equal(added.status, 303);
  const item = store.records('resources').find((item) => item.title.en === 'Site drawing');
  assert.match(item.file, /^\/media\/[a-f0-9]{40}$/);
  const mediaResponse = await guest.send(item.file);
  assert.equal(mediaResponse.status, 200);
  assert.match(mediaResponse.headers.get('content-disposition'), /^attachment/);
  await mediaResponse.body.cancel();
  assert.equal((await editor.post('/admin/en' + item.file + '/delete', {})).status, 409);
  assert.equal((await editor.post('/admin/en/resources/' + item.id + '/delete', {})).status, 303);
  assert.equal((await editor.post('/admin/en' + item.file + '/delete', {})).status, 303);
  assert.equal((await guest.send(item.file)).status, 404);
  const reopened = openStore(dbPath);
  assert.ok(reopened.records('pages').some((p) => p.key === 'briefing'));
  reopened.sql.close();
});

test('live activation needs dates, Vimeo settings render, and form requests enforce CSRF', async (t) => {
  const { app, store } = await setup(t);
  const editor = browser(app, 'settings');
  const user = browser(app, 'contact');
  await user.send('/fa/contact');
  assert.equal(
    (
      await user.post(
        '/fa/contact',
        { name: 'Name', email: 'user@example.test', message: 'Message' },
        { omitCsrf: true },
      )
    ).status,
    403,
  );
  assert.equal(
    (
      await user.post(
        '/fa/contact',
        { name: 'Name', email: 'user@example.test', message: 'Message' },
        { origin: 'https://another.test' },
      )
    ).status,
    403,
  );
  assert.equal(
    (await user.post('/fa/contact', { name: 'Name', email: 'user@example.test', message: 'Message' }))
      .status,
    303,
  );
  assert.equal(store.one('SELECT realm FROM messages').realm, 'demo');
  assert.equal((await clientBodyAdmin(editor)).status, 303);
  const settings = {
    name_en: 'Common Ground',
    name_fa: 'زمین مشترک',
    descriptor_en: 'Landscape',
    descriptor_fa: 'منظر',
    heroTitle_en: 'Common Ground',
    heroTitle_fa: 'زمین مشترک',
    heroLead_en: 'Intro',
    heroLead_fa: 'معرفی',
    primaryLabel_en: 'Enter',
    primaryLabel_fa: 'ورود',
    secondaryLabel_en: 'Rules',
    secondaryLabel_fa: 'راهنما',
    timezone: 'Asia/Tehran',
    filmSource: 'vimeo',
    filmUrl: 'https://vimeo.com/123456789/ABCDE',
    entryMode: 'live',
  };
  const failed = await editor.post('/admin/en/settings', settings);
  assert.equal(failed.status, 400);
  const saved = await editor.post('/admin/en/settings', {
    ...settings,
    preview: 'on',
    entryMode: 'demo',
  });
  assert.equal(saved.status, 303);
  assert.match(
    await (await user.send('/en')).text(),
    /https:\/\/player\.vimeo\.com\/video\/123456789\?h=ABCDE/,
  );
  assert.match(await (await editor.send('/admin/en/messages')).text(), /user@example\.test/);
});

test('architectural homepage has localized shortcuts, distinct content sections and click-to-play media', async (t) => {
  const { app } = await setup(t);
  const visitor = browser(app, 'architecture');
  for (const locale of ['en', 'fa']) {
    const html = await (await visitor.send('/' + locale)).text();
    assert.match(html, /src="\/assets\/history-square-1300\.webp"/);
    assert.match(html, /data-src="\/assets\/history-open-site-1400\.webp"/);
    assert.ok(html.includes('<div class="history-ending"><h2>' +
      (locale === 'fa' ? 'ساختن آینده' : 'Building the Future') + '</h2></div>'));
    assert.match(html, /aria-current="step" data-period="0"/);
    assert.doesNotMatch(html, /data-history-city|data-history-step/);
    assert.equal((html.match(/ data-history-frame=/g) || []).length, 6);
    assert.equal((html.match(/ data-period=/g) || []).length, 6);
    assert.match(html, /class="facts-shell"/);
    assert.match(html, /class="quick-links"/);
    for (const page of ['project', 'jury', 'criteria', 'resources']) {
      assert.ok(html.includes('href="/' + locale + '/' + page + '"'));
    }
    assert.doesNotMatch(html, /class="section-space partners-section"/);
    const order = [
      'data-history', 'submission-clock', 'id="home-project"', 'id="home-context"', 'id="home-competition"', 'id="video"',
      'id="home-site"', 'id="home-invitation"', 'id="home-resources"', 'id="home-jury"',
      'id="home-awards"', 'id="home-process"', 'id="home-timeline"',
      'id="home-news"', 'id="home-faq"', 'id="home-closing"', 'site-footer',
    ];
    let previous = -1;
    for (const section of order) {
      const current = html.indexOf(section);
      assert.ok(current > previous, section + ' is missing or out of order');
      previous = current;
    }
    assert.match(html, /data-editorial-gallery/);
    assert.match(html, /id="home-faq".*?<details>/s);
    assert.match(html, /href="\/assets\/entry-worksheet(?:-fa)?\.pdf" download/);
    assert.match(html, /To be announced|متعاقباً اعلام می‌شود/);
    assert.match(html, /class="file-details"/);
    assert.match(html, /data-play hidden/);
    assert.doesNotMatch(html, /<video[^>]*\bautoplay/);
  }
  assert.equal((await visitor.send('/assets/innovation-hero.webp', { method: 'HEAD' })).status, 200);
  assert.match(await (await visitor.send('/fa/site')).text(), /گالری تصاویر/);
});

test('editors can preview a draft and manage a bilingual gallery without exposing the draft', async (t) => {
  const { app, store } = await setup(t);
  const editor = browser(app, 'gallery-editor');
  const visitor = browser(app, 'gallery-visitor');
  assert.equal((await clientBodyAdmin(editor)).status, 303);
  const saved = await editor.post('/admin/en/pages/new', {
    key: 'design-study',
    title_en: 'Design study',
    title_fa: 'مطالعه طراحی',
    body_en: 'Saved draft description.',
  });
  assert.equal(saved.status, 303);
  const page = store.records('pages', true).find((item) => item.key === 'design-study');
  const editorPage = await editor.send('/admin/en/pages/' + page.id);
  assert.equal(editorPage.status, 200);
  assert.ok((await editorPage.text()).includes('href="/admin/fa/pages/' + page.id + '" hreflang="fa"'));
  const previewPath = '/admin/en/preview/pages/' + page.id;
  assert.equal((await visitor.send('/en/design-study')).status, 404);
  assert.equal((await visitor.send(previewPath)).status, 401);
  const preview = await editor.send(previewPath);
  assert.equal(preview.status, 200);
  const markup = await preview.text();
  assert.match(markup, /Saved draft description/);
  assert.match(markup, /Editor preview of saved content/);
  assert.match(markup, new RegExp('/admin/fa/preview/pages/' + page.id));
  const image = {
    title_en: 'Terrace variation',
    title_fa: 'گزینه تراس',
    alt_en: 'Terraces',
    alt_fa: 'تراس‌ها',
    image: '/assets/civic-site.webp',
    published: 'on',
  };
  assert.equal(
    (await editor.post('/admin/en/gallery/new', { ...image, pageKey: 'nonexistent' })).status,
    400,
  );
  assert.equal((await editor.post('/admin/en/gallery/new', { ...image, pageKey: 'site' })).status, 303);
  assert.match(await (await visitor.send('/fa/site')).text(), /گزینه تراس/);
});

test('required team details and custom fields can be saved in drafts and are enforced at submission', async (t) => {
  const { app, store } = await setup(t);
  const participant = browser(app, 'fields-participant');
  const editor = browser(app, 'fields-editor');
  assert.equal((await clientBodyAdmin(editor)).status, 303);
  assert.equal(
    (
      await editor.post('/admin/en/entryFields/new', {
        title_en: 'Project location',
        title_fa: 'موقعیت پروژه',
        body_en: 'Specify a city.',
        required: 'on',
        published: 'on',
      })
    ).status,
    303,
  );
  const field = store.records('entryFields')[0];
  const settings = { ...store.settings(), teamMode: 'required' };
  store.change("UPDATE metadata SET value=? WHERE name='settings'", JSON.stringify(settings));
  await participant.send('/fa/participate');
  assert.equal(
    (
      await participant.post('/fa/participate/register', {
        name: 'Participant',
        email: 'team-entry@example.test',
        phone: '09123456789',
        terms: 'on',
        confirmation: password,
        password,
      })
    ).status,
    303,
  );
  assert.equal(
    (
      await participant.post('/fa/participate/profile', {
        name: 'Edited participant',
        phone: '۰۹۱۲۳۴۵۶۷۸۹',
      })
    ).status,
    303,
  );
  assert.equal(store.one("SELECT phone FROM users WHERE role='participant'").phone, '09123456789');
  assert.equal(
    (await participant.post('/en/participate/details', { title: 'A project in progress' })).status,
    303,
  );
  assert.match(await (await participant.send('/fa/participate')).text(), /موقعیت پروژه/);
  const slot = store.records('requirements')[0];
  const pdf = await readFile('public/assets/entry-worksheet.pdf');
  assert.equal(
    (
      await participant.post(
        '/en/participate/upload/' + slot.id,
        {
          file: new File([pdf], 'project.pdf'),
        },
        { multipart: true },
      )
    ).status,
    303,
  );
  assert.equal((await participant.post('/en/participate/finalize', { confirm: 'on' })).status, 400);
  assert.equal(
    (
      await participant.post('/fa/participate/details', {
        title: 'Courtyard study',
        description: 'Study of a shaded gathering space.',
        team_name: 'Preview studio',
        team_members: 'One contributor',
        ['field_' + field.id]: 'نمونه آزمایشی',
      })
    ).status,
    303,
  );
  assert.equal((await participant.post('/en/participate/finalize', { confirm: 'on' })).status, 303);
  assert.equal(
    (await participant.post('/fa/participate/profile', { name: 'Changed after submission' })).status,
    409,
  );
  const entry = store.one('SELECT * FROM entries');
  assert.equal(JSON.parse(entry.field_snapshot)[0].title.fa, 'موقعیت پروژه');
  assert.match(await (await editor.send('/admin/en/entries/' + entry.id)).text(), /Preview studio/);
  assert.match(await (await participant.send('/fa/participate')).text(), /نمونه آزمایشی/);
});

test('login and registration use separate localized routes with terms, confirmation and remembered mobile login', async (t) => {
  const { app, store } = await setup(t);
  const guest = browser(app, 'separate-auth');
  assert.equal((await guest.send('/login')).headers.get('location'), '/fa/login');
  assert.equal(
    (await guest.send('/register', { headers: { 'accept-language': 'en-US' } })).headers.get('location'),
    '/en/register',
  );
  for (const locale of ['en', 'fa']) {
    const signIn = await (await guest.send('/' + locale + '/login')).text();
    const register = await (await guest.send('/' + locale + '/register')).text();
    assert.match(signIn, /name="identifier"/);
    assert.match(signIn, /name="remember"/);
    assert.match(signIn, /forgot-password/);
    assert.doesNotMatch(signIn, /name="confirmation"|name="terms"/);
    assert.match(register, /name="phone"/);
    assert.match(register, /name="confirmation"/);
    assert.match(register, /name="terms"/);
    assert.doesNotMatch(register, /name="identifier"|name="remember"/);
  }
  assert.doesNotMatch(await (await guest.send('/fa/participate')).text(), /<form /);
  const account = {
    name: 'Participant',
    email: 'separate@example.test',
    phone: '۰۹۱۲۳۴۵۶۷۲۲',
    password,
    confirmation: password,
  };
  const withoutTerms = await guest.post('/en/register', account);
  assert.equal(withoutTerms.status, 400);
  assert.match(await withoutTerms.text(), /Accept the account terms/);
  const mismatch = await guest.post('/fa/register', {
    ...account,
    terms: 'on',
    confirmation: 'different password',
  });
  assert.equal(mismatch.status, 400);
  assert.match(await mismatch.text(), /یکسان نیستند/);
  const created = await guest.post('/fa/register', { ...account, terms: 'on' });
  assert.equal(created.status, 303);
  assert.match(created.headers.get('location'), /\/fa\/participate/);
  assert.doesNotMatch(created.headers.get('set-cookie'), /Max-Age/);
  assert.ok(
    store.one("SELECT terms_accepted FROM users WHERE email='separate@example.test'").terms_accepted,
  );
  const other = browser(app, 'mobile-sign-in');
  await other.send('/en/login');
  const login = await other.post('/en/login', { identifier: '+989123456722', password, remember: 'on' });
  assert.equal(login.status, 303);
  assert.match(login.headers.get('set-cookie'), /Max-Age=2592000/);
  assert.match(await (await other.send('/en/participate')).text(), /Submission status/);
});

test('password recovery delivers a private one-time link and revokes older sessions', async (t) => {
  const delivered = [];
  const { app, store } = await setup(t, {
    configuredOrigin: origin,
    sendReset: async (message) => delivered.push(message),
  });
  const participant = browser(app, 'password-participant');
  const visitor = browser(app, 'password-reset');
  await participant.send('/en/register');
  const created = await participant.post('/en/register', {
    name: 'Recovery participant',
    email: 'password@example.test',
    phone: '09123456733',
    password,
    confirmation: password,
    terms: 'on',
  });
  assert.equal(created.status, 303);
  await visitor.send('/fa/forgot-password');
  const outcome = await visitor.post('/fa/forgot-password', { email: 'password@example.test' });
  const unknown = await visitor.post('/fa/forgot-password', { email: 'unknown@example.test' });
  assert.equal(outcome.status, 303);
  assert.equal(outcome.headers.get('location'), unknown.headers.get('location'));
  assert.equal(delivered.length, 1);
  assert.equal(delivered[0].to, 'password@example.test');
  assert.equal(delivered[0].locale, 'fa');
  const target = new URL(delivered[0].url);
  const token = target.searchParams.get('token');
  assert.notEqual(store.one('SELECT token FROM password_resets').token, token);
  const form = await visitor.send(target.pathname + target.search);
  assert.equal(form.headers.get('referrer-policy'), 'no-referrer');
  assert.match(await form.text(), /name="confirmation"/);
  const replacement = 'Updated sample password phrase';
  assert.equal(
    (
      await visitor.post('/fa/reset-password', {
        token,
        password: replacement,
        confirmation: replacement,
      })
    ).status,
    303,
  );
  assert.equal(
    (
      await visitor.post('/fa/reset-password', {
        token,
        password: replacement,
        confirmation: replacement,
      })
    ).status,
    400,
  );
  assert.doesNotMatch(await (await participant.send('/en/participate')).text(), /Submission status/);
  assert.equal(
    (await visitor.post('/en/login', { identifier: 'password@example.test', password })).status,
    401,
  );
  assert.equal(
    (await visitor.post('/en/login', { identifier: 'password@example.test', password: replacement }))
      .status,
    303,
  );
});

test('interior templates share the reference shell and keep page-specific layouts', async (t) => {
  const { app, store } = await setup(t);
  const visitor = browser(app, 'interiors');
  for (const [section, title] of [
    ['jury', 'Jury fixture'],
    ['organizers', 'Organizer fixture'],
  ]) {
    store.change(
      'INSERT INTO records(section,position,data) VALUES (?,?,?)',
      section,
      0,
      JSON.stringify({ title: { en: title, fa: title }, image: '/assets/innovation-sketch.webp' }),
    );
  }
  const variants = {
    project: 'project-layout',
    competition: 'competition-overview',
    organizers: 'partner-directory',
    guidelines: 'guidelines-layout',
    site: 'site-feature',
    jury: 'jury-directory',
    criteria: 'criteria-layout',
    timeline: 'timeline-vertical',
    resources: 'resource-library',
    faq: 'faq-answer',
    news: 'news-edition',
    participate: 'entry-workspace',
    contact: 'contact-panel',
    login: 'auth-layout',
    register: 'auth-layout',
  };
  for (const locale of ['en', 'fa']) {
    for (const [path, variant] of Object.entries(variants)) {
      const response = await visitor.send('/' + locale + '/' + path);
      assert.equal(response.status, 200);
      const html = await response.text();
      assert.match(html, /class="page-hero"/);
      assert.match(html, /class="wrap page-sheet/);
      assert.ok(html.includes('class="breadcrumbs"'));
      assert.ok(html.includes(variant), path + ' layout');
      assert.ok(html.includes('/assets/interior.css'));
    }
    const newsId = store.records('news')[0].id;
    const article = await (await visitor.send('/' + locale + '/news/' + newsId)).text();
    assert.match(article, /class="news-article"/);
    assert.ok(article.includes('href="/' + locale + '/news"'));
  }
  assert.equal(
    (await visitor.send('/assets/competition-masthead.webp', { method: 'HEAD' })).status,
    200,
  );
  assert.equal((await visitor.send('/assets/innovation-aerial.webp', { method: 'HEAD' })).status, 200);
});

test('the homepage countdown follows the saved CMS deadline and stops at zero', async (t) => {
  const { app, store } = await setup(t);
  const visitor = browser(app, 'countdown');
  const unpublished = await (await visitor.send('/en')).text();
  assert.match(unpublished, /submission deadline has not been announced/);
  assert.doesNotMatch(unpublished, /data-countdown="/);
  assert.deepEqual(countdownParts(90061001, 0), [1, 1, 1, 2]);
  assert.deepEqual(countdownParts(10, 10), [0, 0, 0, 0]);
  assert.equal(countdownParts(NaN, 0), null);
  const target = new Date(Date.now() + 86400000).toISOString();
  const settings = { ...store.settings(), submissionClose: target };
  store.change("UPDATE metadata SET value=? WHERE name='settings'", JSON.stringify(settings));
  const live = await (await visitor.send('/fa')).text();
  assert.ok(live.includes('data-countdown="' + Date.parse(target) + '"'));
  assert.match(live, /ثانیه/);
  settings.submissionClose = '2020-01-01T00:00:00Z';
  store.change("UPDATE metadata SET value=? WHERE name='settings'", JSON.stringify(settings));
  const expired = await (await visitor.send('/en')).text();
  assert.match(expired, /Submissions have closed/);
});

test('each of the 36 city and period images is distinct and can be served', async (t) => {
  const { app } = await setup(t);
  const visitor = browser(app, 'city-periods');
  const files = cities.flatMap((city) => periods.map((period) => scene(city, period)));
  assert.equal(new Set(files).size, 36);
  for (const file of files) {
    const response = await visitor.send(file, { method: 'HEAD' });
    assert.equal(response.status, 200, file);
    assert.equal(response.headers.get('content-type'), 'image/webp');
    assert.ok(Number(response.headers.get('content-length')) < 160_000, file);
  }
});

test('historical scroll progress blends the matching eras and reaches the last era before release', () => {
  const stops = [0, 0.18, 0.36, 0.54, 0.72, 0.9];
  assert.deepEqual(
    stops.map((stop) => scrollStage(stop).active),
    [0, 1, 2, 3, 4, 5],
  );
  assert.deepEqual(
    stops.toReversed().map((stop) => scrollStage(stop).active),
    [5, 4, 3, 2, 1, 0],
  );
  const midpoint = scrollStage(0.09);
  assert.equal(midpoint.from, 0);
  assert.equal(midpoint.to, 1);
  assert.ok(Math.abs(midpoint.mix - 0.5) < 0.00001);
  assert.equal(scrollStage(-0.2).journey, 0);
  assert.equal(scrollStage(0.91).journey, 1);
  assert.equal(scrollStage(1.2).active, 5);
});


test('historical periods and featured brief are editable through the bilingual CMS', async (t) => {
  const { app, store } = await setup(t);
  const editor = browser(app, 'editorial-cms-admin');
  const visitor = browser(app, 'editorial-cms-public');
  assert.equal((await clientBodyAdmin(editor)).status, 303);
  const period = store.records('history')[2];
  const fields = {
    title_en: 'Modernist civic plaza',
    title_fa: 'میدان شهری نوگرا',
    body_en: 'A new caption in English.',
    body_fa: 'شرح تازه برای گاه‌شمار.',
    year: '۱۳۴۰',
    image: '/assets/history-square-1340.webp',
    imageStart: '/assets/city-shiraz-1340.webp',
    published: 'on',
    illustrative: 'on',
  };
  assert.equal((await editor.post('/admin/en/history/new', fields)).status, 409);
  assert.equal((await editor.post('/admin/fa/history/' + period.id, fields)).status, 303);
  assert.equal(store.record('history', period.id).year, '1340');
  assert.equal((await editor.post('/admin/en/resources/new', {
    title_en: 'Official brief fixture',
    title_fa: 'فراخوان آزمایشی',
    file: '/assets/entry-worksheet.pdf',
    fileFa: '/assets/entry-worksheet-fa.pdf',
    brief: 'on',
    published: 'on',
  })).status, 303);
  const english = await (await visitor.send('/en')).text();
  const persian = await (await visitor.send('/fa')).text();
  assert.match(english, /A new caption in English/);
  assert.match(persian, /شرح تازه برای گاه‌شمار/);
  assert.doesNotMatch(english, /شرح تازه برای گاه‌شمار/);
  assert.match(english, /href="\/assets\/entry-worksheet\.pdf" download>Download brief/);
  assert.match(persian, /href="\/assets\/entry-worksheet-fa\.pdf" download>دریافت فراخوان/);
});
