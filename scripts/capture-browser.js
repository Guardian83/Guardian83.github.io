import { openStore, passwordHash } from '../src/store.js';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';
import { seed } from '../src/content.js';
import { history } from '../public/assets/city-history-data.js';

const origin = 'http://127.0.0.1:4319';
const output = resolve(process.env.SCREENSHOT_DIR || 'dist/browser-screenshots');
const temporary = await mkdtemp(join(tmpdir(), 'competition-browser-'));
const fixture = openStore(join(temporary, 'fixture.sqlite'));
const fixtureSettings = {
  ...fixture.settings(),
  submissionClose: new Date(Date.now() + 12 * 86400000).toISOString(),
};
fixture.change("UPDATE metadata SET value=? WHERE name='settings'", JSON.stringify(fixtureSettings));
const staffEmail = 'browser-staff@example.test';
const staffPassword = 'Fixture-only browser staff';
fixture.change(
  "INSERT INTO users(email,password,name,role,realm) VALUES (?,?,?,'admin','staff')",
  staffEmail,
  passwordHash(staffPassword),
  'Preview staff',
);
fixture.sql.close();
const server = spawn(process.execPath, ['src/server.js'], {
  stdio: 'inherit',
  env: {
    ...process.env,
    NODE_ENV: 'test',
    HOST: '127.0.0.1',
    PORT: '4319',
    PUBLIC_ORIGIN: origin,
    COMPETITION_DB: join(temporary, 'fixture.sqlite'),
    COMPETITION_UPLOADS: join(temporary, 'uploads'),
  },
});
let browser;

async function scrollWithInput(page, mobile, viewport, distance) {
  const x = Math.round(viewport.width / 2);
  if (!mobile) {
    await page.mouse.move(x, Math.round(viewport.height / 2));
    await page.mouse.wheel(0, distance);
    return;
  }

  const session = await page.context().newCDPSession(page);
  const start = Math.round(viewport.height * 0.76);
  const dispatch = (type, y) => session.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: y === undefined ? [] : [{ x, y }],
  });
  try {
    await dispatch('touchStart', start);
    for (let step = 1; step <= 12; step++) {
      await dispatch('touchMove', Math.round(start - distance * step / 12));
      await delay(16);
    }
    await dispatch('touchEnd');
  } finally {
    await session.detach();
  }
}

try {
  for (let attempt = 0; ; attempt++) {
    const ready = await fetch(origin + '/en').then(
      (response) => response.ok,
      () => false,
    );
    if (ready) break;
    assert.ok(attempt < 30 && server.exitCode === null, 'The fixture server did not start');
    await delay(250);
  }
  browser = await chromium.launch();
  const viewports = [
    ['desktop', { width: 1440, height: 1000 }],
    ['tablet', { width: 820, height: 1080 }],
    ['mobile', { width: 390, height: 844 }],
    ['small-phone', { width: 320, height: 568 }],
  ];
  const directories = [
    '', ...seed.pages.map((item) => item.key), 'login', 'register', 'forgot-password', 'reset-password',
  ];
  const failures = [];
  for (const [device, viewport] of viewports) {
    for (const locale of ['en', 'fa']) {
      const context = await browser.newContext({
        viewport,
        locale: locale === 'fa' ? 'fa-IR' : 'en-US',
        reducedMotion: 'reduce',
      });
      const page = await context.newPage();
      const direction = locale === 'fa' ? 'rtl' : 'ltr';
      const target = join(output, device, locale);
      await mkdir(target, { recursive: true });
      const paths = [...directories];
      for (const path of paths) {
        try {
          const address = origin + '/' + locale + (path ? '/' + path : '');
          const response = await page.goto(address, { waitUntil: 'domcontentloaded' });
          assert.equal(response?.status(), 200, address);
          await page.locator('#main h1').waitFor();
          assert.equal(await page.locator('html').getAttribute('dir'), direction);
          if (path === '') {
            assert.ok(await page.locator('.history-summary').isVisible());
            assert.equal(await page.locator('[data-history-ready]').count(), 0);
            const editorialSections = [
              'project', 'context', 'competition', 'site', 'invitation', 'resources', 'jury',
              'awards', 'process', 'timeline', 'news', 'faq', 'closing',
            ];
            assert.deepEqual(
              await page.locator('section[id^="home-"]').evaluateAll((sections) =>
                sections.map((section) => section.id.slice(5))),
              editorialSections,
            );
            assert.ok(await page.locator('.site-footer').isVisible());
            assert.ok(await page.locator('#home-invitation .button').first().getAttribute('href'));
            assert.ok(await page.locator('#home-resources .download-link[download]').first().isVisible());
            const seconds = page.locator('.clock-unit [data-value]').last();
            const value = await seconds.textContent();
            await page.waitForFunction(
              (initial) =>
                document.querySelector('.clock-unit:last-child [data-value]').textContent !== initial,
              value,
              { timeout: 3500 },
            );
          }

          await page.evaluate(async () => {
            const pictures = Array.from(document.images).filter((image) => image.hasAttribute('src'));
            pictures.forEach((image) => {
              image.loading = 'eager';
            });
            await Promise.all([document.fonts.ready, ...pictures.map((image) => image.decode())]);
          });
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth,
          );
          assert.ok(overflow <= 1, address + ' overflows by ' + overflow + 'px at ' + viewport.width);
          await page.screenshot({
            path: join(target, (path.replaceAll('/', '-') || 'home') + '.jpg'),
            type: 'jpeg',
            quality: 85,
            fullPage: true,
            animations: 'disabled',
          });
          if (path === 'news') {
            const article = await page.locator('.news-list article h3 a').first().getAttribute('href');
            if (article?.startsWith('/' + locale + '/news/'))
              paths.push(article.slice(locale.length + 2));
          }
          if (path === 'faq') {
            const disclosure = page.locator('.faq-list details').first();
            await disclosure.locator('summary').click();
            assert.notEqual(await disclosure.getAttribute('open'), null);
          }
          if (path === '') {
            const second = page.locator('[data-gallery-item]').nth(1);
            const nextSource = await second.getAttribute('href');
            await second.click();
            await page.waitForFunction(
              (source) => document.querySelector('[data-gallery-full]').getAttribute('href') === new URL(source, location.href).href,
              nextSource,
            );
            const disclosure = page.locator('#home-faq details').first();
            await disclosure.locator('summary').click();
            assert.notEqual(await disclosure.getAttribute('open'), null);
          }
          if (path === '' && viewport.width <= 620) {
            const header = page.locator('.site-header');
            const size = await header.boundingBox();
            await page.locator('.menu-toggle').click();
            assert.equal(await page.locator('.menu-toggle').getAttribute('aria-expanded'), 'true');
            assert.ok(await page.locator('#primary-nav').isVisible());
            assert.equal((await header.boundingBox()).height, size.height, 'Menu should not shift the page');
            await page.keyboard.press('Escape');
            assert.equal(await page.locator('.menu-toggle').getAttribute('aria-expanded'), 'false');
          }
          if (path === 'login')
            assert.equal(await page.locator('form input[name="identifier"]').count(), 1);
          if (path === 'register')
            assert.equal(await page.locator('form input[name="confirmation"]').count(), 1);
          if (path === 'login' || path === 'register') {
            const fields = await page.locator('.auth-content .field input').evaluateAll((inputs) =>
              inputs.map((input) => {
                const { left, width, height } = input.getBoundingClientRect();
                return { left, width, height };
              }),
            );
            assert.ok(fields.length >= 2 && fields.every(({ left, width, height }) =>
              height >= 48 && Math.abs(left - fields[0].left) < 1 &&
              Math.abs(width - fields[0].width) < 1 && Math.abs(height - fields[0].height) < 1,
            ), 'Authentication fields should have the same size and alignment');
          }
        } catch (error) {
          failures.push(device + '/' + locale + '/' + (path || 'home') + ': ' + error.message);
        }
      }
      await context.close();
    }
  }
  for (const [device, locale, viewport] of [
    ['desktop', 'en', { width: 1440, height: 900 }],
    ['desktop', 'fa', { width: 1440, height: 900 }],
    ['tablet', 'en', { width: 820, height: 1080 }],
    ['tablet-landscape', 'fa', { width: 1180, height: 820 }],
    ['mobile', 'en', { width: 390, height: 844 }],
    ['mobile', 'fa', { width: 390, height: 844 }],
    ['small-phone', 'en', { width: 320, height: 568 }],
    ['small-phone', 'fa', { width: 320, height: 568 }],
  ]) {
    const mobile = viewport.width <= 620;
    const touch = device !== 'desktop';
    await mkdir(join(output, device, locale), { recursive: true });
    const scenario = device + '/' + locale;
    console.log('Checking historical hero: ' + scenario);
    const page = await browser.newPage({
      viewport,
      hasTouch: touch,
      isMobile: touch,
      reducedMotion: 'no-preference',
    });
    await page.goto(origin + '/' + locale);
    await page.locator('[data-history-ready]').waitFor();
    await page.evaluate(() => document.fonts.ready);
    const layout = () =>
      page.evaluate(() => {
        const hero = document.querySelector('[data-history]');
        const stage = hero.querySelector('.history-stage').getBoundingClientRect();
        return {
          start:
            hero.getBoundingClientRect().top +
            scrollY -
            document.querySelector('.site-header').offsetHeight,
          span: hero.offsetHeight - stage.height,
          stageTop: stage.top,
          stageBottom: stage.bottom,
          headerBottom: document.querySelector('.site-header').getBoundingClientRect().bottom,
          galleryTop: hero.querySelector('.history-gallery').getBoundingClientRect().top,
          galleryBottom: hero.querySelector('.history-gallery').getBoundingClientRect().bottom,
          headingTop: hero.querySelector('h1').getBoundingClientRect().top,
          countdownTop: document.querySelector('.editorial-countdown').getBoundingClientRect().top,
          windowHeight: innerHeight,
        };
      });
    const first = await layout();
    assert.ok(first.countdownTop >= first.windowHeight, 'Only the hero should appear on entry');
    assert.ok(
      Math.abs(first.stageBottom - first.windowHeight) <= 1,
      'Hero should fill the initial viewport',
    );
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    if (mobile) {
      assert.ok(Math.abs(first.galleryTop - first.headerBottom) <= 1, 'Photo should start at the header');
      assert.ok(first.galleryBottom > first.galleryTop, 'Photo should have visible height');
      assert.ok(first.headingTop - first.galleryBottom >= 0 && first.headingTop - first.galleryBottom <= 16,
        'The headline should follow the photo with a small gap');
    }
    assert.ok(await page.locator('.history-actions').evaluate((actions) => {
      const { bottom } = actions.getBoundingClientRect();
      return bottom <= actions.closest('.history-cinema').getBoundingClientRect().bottom + 1;
    }), 'Hero actions should fit above the timeline');
    const at = (progress) =>
      page.evaluate(
        (y) => window.scrollTo({ top: y, behavior: 'instant' }),
        first.start + first.span * progress,
      );
    const waitForEra = (index) =>
      page.waitForFunction((era) => {
        const step = document.querySelector('[aria-current="step"][data-period]');
        const frame = document.querySelector('[data-history-frame="' + era + '"]');
        return (
          Number(step?.dataset.period) === era &&
          Number(getComputedStyle(frame).opacity) >= 0.98 &&
          [...frame.querySelectorAll('img')].every((image) => image.naturalWidth > 0)
        );
      }, index);
    const capture = (name) =>
      page.screenshot({
        path: join(output, device, locale, 'historical-hero-' + name + '.jpg'),
        type: 'jpeg',
        quality: 85,
      });

    await waitForEra(0);
    if (touch) {
      const continuous = await page.locator('[data-history-frame="0"]').evaluate((frame) => {
        const gallery = frame.parentElement.getBoundingClientRect();
        const panels = [...frame.querySelectorAll('.history-panel')].map((panel) => {
          const box = panel.getBoundingClientRect();
          const skew = new DOMMatrix(getComputedStyle(panel).transform).c;
          const inset = Math.abs(skew) * box.height / 2;
          return {
            left: (y) => box.left + inset + skew * (y - (box.top + box.height / 2)),
            right: (y) => box.right - inset + skew * (y - (box.top + box.height / 2)),
            skew,
          };
        });
        return panels.every((panel) => panel.skew < 0) &&
          [gallery.top, gallery.bottom].every((y) =>
            panels[0].left(y) <= gallery.left && panels.at(-1).right(y) >= gallery.right &&
            panels.slice(1).every((panel, index) => panel.left(y) <= panels[index].right(y)),
          );
      });
      assert.ok(continuous, scenario + ' hero photos should cover the gallery without seams');
    }
    await capture('01-opening');
    await at(0.06);
    await page.waitForFunction(() => {
      const incoming = document.querySelector('[data-history-frame="1"]');
      const layers = ['--focal-cut', '--start-cut', '--end-cut'].map((property) =>
        parseFloat(incoming.style.getPropertyValue(property)),
      );
      return layers[0] > 0 && layers[0] < 50 && layers[0] < layers[1] && layers[1] < layers[2];
    });
    await capture('01b-layered-transition');
    await at(0);
    await waitForEra(0);
    const input = touch ? 'touch swipe' : 'mouse wheel';
    const distance = Math.round(first.span * 0.18);
    try {
      await scrollWithInput(page, touch, viewport, distance);
      await page.waitForFunction(() => window.scrollY > 0, undefined, { timeout: 5000 });
      await page.waitForFunction(
        () => Number(document.querySelector('[aria-current="step"][data-period]')?.dataset.period) > 0,
        undefined,
        { timeout: 5000 },
      );
    } catch (error) {
      const state = await page.evaluate(() => ({
        scrollY: window.scrollY,
        period: document.querySelector('[aria-current="step"][data-period]')?.textContent,
        progress: document.querySelector('[data-history]').style.getPropertyValue('--journey'),
      }));
      failures.push(
        scenario + ' hero ' + input + ' did not advance. ' + JSON.stringify(state) + '\n' +
        error.message,
      );
    }

    for (const index of history.keys()) {
      await at((index * 0.9) / (history.length - 1));
      await waitForEra(index);
      const pinned = await layout();
      assert.ok(
        Math.abs(pinned.stageTop - pinned.headerBottom) <= 1,
        'Hero should stay pinned throughout',
      );
      if (index === 2) await capture('02-middle');
      if (index === history.length - 1) await capture('03-final');
    }
    await at(1.17);
    const released = await layout();
    assert.ok(
      released.countdownTop < released.windowHeight && released.stageTop < released.headerBottom - 20,
    );
    await capture('04-release');
    for (const index of [...history.keys()].toReversed()) {
      await at((index * 0.9) / (history.length - 1));
      await waitForEra(index);
    }
    await page.close();
  }
  for (const locale of ['en', 'fa']) {
    const admin = await browser.newPage({
      viewport: { width: 320, height: 568 },
      reducedMotion: 'reduce',
    });
    const address = origin + '/admin/' + locale;
    await admin.goto(address);
    await admin.locator('input[name="email"]').fill(staffEmail);
    await admin.locator('input[name="password"]').fill(staffPassword);
    await admin.locator('form button[type="submit"]').click();
    await admin.locator('.admin-shell').waitFor();
    const sections = await admin.locator('.admin-shell aside nav a').evaluateAll(
      (links) => links.map((link) => link.href),
    );
    for (const url of sections) {
      try {
        const response = await admin.goto(url);
        assert.equal(response?.status(), 200);
        await admin.locator('#main h1').waitFor();
        await admin.evaluate(() => document.fonts.ready);
        assert.ok(await admin.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
        await admin.screenshot({
          path: join(output, 'small-phone', locale, 'admin-' + new URL(url).pathname.split('/').pop() + '.jpg'),
          type: 'jpeg',
          quality: 85,
          fullPage: true,
        });
      } catch (error) {
        failures.push('small-phone/' + locale + ' ' + url + ': ' + error.message);
      }
    }
    await admin.close();
  }
  const participant = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  });
  await participant.goto(origin + '/en/register');
  await participant.locator('input[name="name"]').fill('Preview Participant');
  await participant.locator('input[name="email"]').fill('browser-check@example.test');
  await participant.locator('input[name="phone"]').fill('09123450055');
  await participant.locator('input[name="password"]').fill('Preview-only browser check');
  await participant.locator('input[name="confirmation"]').fill('Preview-only browser check');
  await participant.locator('input[name="terms"]').check();
  await Promise.all([
    participant.waitForURL(/\/en\/participate/),
    participant.locator('form button[type="submit"]').click(),
  ]);
  await participant.locator('.step-link[href="#documents"]').click();
  assert.equal(new URL(participant.url()).hash, '#documents');
  for (const locale of ['en', 'fa']) {
    await participant.setViewportSize({ width: 320, height: 568 });
    await participant.goto(origin + '/' + locale + '/participate');
    await participant.locator('.entry-workspace .step-link').first().waitFor();
    assert.ok(await participant.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await participant.screenshot({
      path: join(output, 'small-phone', locale, 'participant-workspace.jpg'),
      type: 'jpeg',
      quality: 85,
      fullPage: true,
      animations: 'disabled',
    });
  }
  await participant.setViewportSize({ width: 390, height: 844 });
  await participant.goto(origin + '/en/participate');
  await participant.screenshot({
    path: join(output, 'mobile', 'en', 'participant-workspace.jpg'),
    type: 'jpeg',
    quality: 85,
    fullPage: true,
    animations: 'disabled',
  });
  assert.equal(failures.length, 0, failures.join('\n'));
  console.log('Captured both languages at desktop, tablet, and mobile widths.');
} finally {
  await browser?.close();
  if (server.exitCode === null && server.signalCode === null) {
    await new Promise((resolveExit) => {
      server.once('exit', resolveExit);
      server.kill();
    });
  }
  await rm(temporary, { recursive: true, force: true });
}
