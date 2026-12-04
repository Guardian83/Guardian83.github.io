import { extname, resolve } from 'node:path';
import { timingSafeEqual } from 'node:crypto';
import { openStore, hash, random, iso, passwordHash, passwordMatches } from './store.js';
import { layout, home, publicPage, article, phase } from './public.js';
import { adminView, administer } from './admin.js';
import { participant, contact, notice } from './forms.js';
import { choose, esc, route } from './html.js';
import { language } from './content.js';
import { answersFor, projectComplete, documentsComplete, fileFits } from './entry-state.js';
import { authRoutes, authTitles, authView } from './auth.js';
import { localizedDigits, phoneKey } from './identity.js';
import { passwordMailer } from './password-mail.js';
import {
  clean,
  readForm,
  requireText,
  fail,
  validPassword,
  validEmail,
  currentRealm,
  sendFile,
  assetTypes,
  upload,
  insertFile,
  forgetFile,
} from './security.js';

const policy = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "font-src 'self'",
  "img-src 'self' https:",
  "media-src 'self' https:",
  'frame-src https://player.vimeo.com',
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');
const hours = 60 * 60;
const cookieName = 'cg_session';
const csrfName = 'cg_cs';
const redirect = (location, cookie = '') =>
  new Response(null, {
    status: 303,
    headers: { location, ...(cookie ? { 'set-cookie': cookie } : {}) },
  });
const textResponse = (message, status) =>
  new Response(message, { status, headers: { 'content-type': 'text/plain; charset=utf-8' } });
function cookies(request) {
  return Object.fromEntries(
    (request.headers.get('cookie') || '')
      .split(';')
      .map((part) => part.trim().split(/=(.*)/s))
      .filter((parts) => parts.length > 1)
      .map(([key, value]) => [key, value]),
  );
}
const same = (left, right) =>
  typeof right === 'string' &&
  left.length === right.length &&
  timingSafeEqual(Buffer.from(hash(left)), Buffer.from(hash(right)));
const sessionUser = (store, token) =>
  /^[a-f0-9]{48}$/.test(token || '')
    ? store.one(
        'SELECT u.id,u.email,u.name,u.phone,u.role,u.realm FROM sessions s JOIN users u ON s.user_id=u.id WHERE s.token=? AND s.expires>?',
        hash(token),
        Date.now(),
      )
    : null;
const available = (value) => value === 'open' || value === 'demo';
const phoneFrom = (form) => {
  const phone = localizedDigits(clean(form, 'phone', 40));
  if (phone && !phoneKey(phone)) fail(400, 'Enter a valid phone number.', 'شماره تلفن معتبر وارد کنید.');
  return phone;
};
const resetTokenPattern = /^[a-f0-9]{64}$/;
const selectableLocale = (request) =>
  request.headers.get('accept-language')?.trim().toLowerCase().startsWith('en') ? 'en' : 'fa';

export function createApp({
  store = openStore(),
  publicDir = resolve('public'),
  uploadDir = resolve(process.env.COMPETITION_UPLOADS || 'data/uploads'),
  configuredOrigin = process.env.PUBLIC_ORIGIN || '',
  secureCookies = process.env.NODE_ENV === 'production',
  sendReset = passwordMailer(),
} = {}) {
  const limits = new Map();
  function rate(key, count, interval = 600_000) {
    const now = Date.now();
    const row = limits.get(key);
    if (!row || row.until < now) {
      if (limits.size > 2000) {
        for (const [id, value] of limits) if (value.until < now) limits.delete(id);
        if (limits.size > 2000) limits.delete(limits.keys().next().value);
      }
      limits.set(key, { until: now + interval, used: 1 });
    } else if (++row.used > count)
      fail(
        429,
        'Too many attempts. Try again in a few minutes.',
        'تعداد تلاش‌ها بیش از حد است. چند دقیقه دیگر دوباره تلاش کنید.',
      );
  }
  const cookie = (key, value, age) =>
    key +
    '=' +
    value +
    '; Path=/' +
    (age == null ? '' : '; Max-Age=' + age) +
    '; HttpOnly; SameSite=Lax' +
    (secureCookies ? '; Secure' : '');
  function signIn(user, old, target, remember = false) {
    const token = random();
    const lifetime = remember ? 30 * 24 * hours : 8 * hours;
    store.atomic(() => {
      if (old) store.change('DELETE FROM sessions WHERE token=?', hash(old));
      store.change('DELETE FROM sessions WHERE expires<=?', Date.now());
      store.change(
        'INSERT INTO sessions VALUES (?,?,?)',
        hash(token),
        user.id,
        Date.now() + lifetime * 1000,
      );
    });
    return redirect(target, cookie(cookieName, token, remember ? lifetime : undefined));
  }
  const signOut = (token, target) => {
    if (token) store.change('DELETE FROM sessions WHERE token=?', hash(token));
    return redirect(target, cookie(cookieName, '', 0));
  };
  function login(form, role, realm, ip) {
    const identifier = (clean(form, 'identifier', 254) || clean(form, 'email', 254)).toLowerCase();
    const phone = role === 'participant' && !identifier.includes('@') ? phoneKey(identifier) : '';
    const pw = typeof form.get('password') === 'string' ? form.get('password').slice(0, 129) : '';
    rate('login:' + ip, 20);
    rate('login-identity:' + (phone || identifier), 8);
    const matches = phone
      ? store.query(
          'SELECT * FROM users WHERE phone_login=? AND role=? AND realm=? LIMIT 2',
          phone,
          role,
          realm,
        )
      : [];
    const user = phone
      ? matches.length === 1
        ? matches[0]
        : null
      : store.one('SELECT * FROM users WHERE email=? AND role=? AND realm=?', identifier, role, realm);
    const valid = passwordMatches(pw, user?.password);
    if (!valid || !user || pw.length > 128)
      fail(
        401,
        role === 'participant'
          ? 'Check your email or mobile number and password.'
          : 'Check your email and password.',
        role === 'participant'
          ? 'ایمیل یا شماره همراه و گذرواژه را بررسی کنید.'
          : 'ایمیل و گذرواژه را بررسی کنید.',
      );
    return user;
  }
  const view = (ctx, content, data) => {
    const { locale, path } = ctx;
    return new Response(layout({ locale, content, path, canonicalOrigin: configuredOrigin, ...data }), {
      status: data.status || 200,
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
    });
  };
  function errorView(ctx, status, message) {
    const { locale, path } = ctx;
    const c = store.content();
    const isAdmin = path.startsWith('admin');
    if (authRoutes.has(path)) return authResponse(ctx, c, status, notice(message, 'error'));
    const info = ctx.failed ? notice(message, 'error') : notice(message);
    const redirectView =
      '<main id="main" class="wrap section-space"><h1>' +
      esc(
        choose(
          locale,
          status === 404 ? 'Page unavailable' : 'Request unavailable',
          status === 404 ? 'صفحه در دسترس نیست' : 'درخواست در دسترس نیست',
        ),
      ) +
      '</h1>' +
      info +
      '<a href="' +
      route(locale) +
      '">' +
      choose(locale, 'Return to homepage', 'بازگشت به صفحه نخست') +
      '</a></main>';
    if (isAdmin && status !== 500) {
      return view(ctx, c, {
        className: 'admin-page',
        body: adminView(ctx, store, ctx.parts[0], ctx.parts[1], info),
        status,
      });
    }
    const match = c.pages.find((page) => page.key === path.split('/')[0]);
    if (match?.key === 'participate' && status !== 500)
      return view(ctx, c, {
        title: language(match.title, locale),
        body: publicPage(match, c, locale, info + participant(ctx, participantData(ctx, c))),
        status,
      });
    if (match?.key === 'contact' && status !== 500)
      return view(ctx, c, {
        title: language(match.title, locale),
        body: publicPage(match, c, locale, info + contact(locale, ctx.cs, c.settings)),
        status,
      });
    return view(ctx, c, { body: redirectView, status });
  }
  function participantData(ctx, c) {
    const user =
      ctx.user?.realm === currentRealm(c.settings) && ctx.user.role === 'participant' ? ctx.user : null;
    const entry = user && store.one('SELECT * FROM entries WHERE user_id=?', user.id);
    return {
      user,
      entry,
      files: entry ? store.filesFor(entry.id) : [],
      requirements: c.requirements,
      fields: c.entryFields,
      settings: c.settings,
      registration: phase(c.settings, 'registration'),
      submission: phase(c.settings, 'submission'),
    };
  }
  function authorizeEntry(ctx) {
    const settings = store.settings();
    if (ctx.user?.role !== 'participant' || ctx.user.realm !== currentRealm(settings))
      fail(401, 'Sign in to manage your entry.', 'برای مدیریت اثر وارد حساب شوید.');
    const entry = store.one('SELECT * FROM entries WHERE user_id=?', ctx.user.id);
    if (!entry) fail(404, 'Entry unavailable.', 'اثر در دسترس نیست.');
    return { entry, settings };
  }
  function checkEditable(entry, settings) {
    if (entry.status !== 'draft')
      fail(409, 'This entry has already been submitted.', 'این اثر قبلاً ارسال شده است.');
    if (!available(phase(settings, 'submission')))
      fail(403, 'The submission window is closed.', 'بازه ارسال آثار بسته است.');
  }
  const termsPage = () => store.records('pages').find((page) => page.key === 'terms');
  const registrationOpen = (settings) =>
    available(phase(settings, 'registration')) && Boolean(termsPage());
  function ensureUniquePhone(number, realm, userId = 0) {
    if (
      number &&
      store.one(
        "SELECT id FROM users WHERE role='participant' AND realm=? AND phone_login=? AND id<>?",
        realm,
        number,
        userId,
      )
    )
      fail(409, 'An account already uses this mobile number.', 'حسابی با این شماره همراه وجود دارد.');
  }
  function newPassword(form) {
    const password = form.get('password');
    if (typeof password !== 'string' || !validPassword(password))
      fail(400, 'Use a password of 12 to 128 characters.', 'گذرواژه‌ای با ۱۲ تا ۱۲۸ نویسه وارد کنید.');
    if (password !== form.get('confirmation'))
      fail(400, 'The passwords do not match.', 'گذرواژه و تکرار آن یکسان نیستند.');
    return password;
  }
  function register(ctx, form, ip) {
    rate('register:' + ip, 12);
    if (!registrationOpen(store.settings()))
      fail(403, 'Registration is currently unavailable.', 'ثبت‌نام در حال حاضر در دسترس نیست.');
    const email = clean(form, 'email', 254).toLowerCase();
    const name = requireText(
      clean(form, 'name', 120),
      'Enter your full name.',
      'نام و نام خانوادگی را وارد کنید.',
    );
    const phone = requireText(phoneFrom(form), 'Enter your mobile number.', 'شماره همراه را وارد کنید.');
    if (!validEmail(email)) fail(400, 'Enter a valid email address.', 'نشانی ایمیل معتبر وارد کنید.');
    const password = newPassword(form);
    if (!form.has('terms'))
      fail(
        400,
        'Accept the account terms to continue.',
        'برای ادامه، شرایط استفاده از حساب را بپذیرید.',
      );
    const id = store.atomic(() => {
      const current = store.settings();
      const terms = termsPage();
      const realm = currentRealm(current);
      if (!available(phase(current, 'registration')) || !terms)
        fail(403, 'Registration is currently unavailable.', 'ثبت‌نام در حال حاضر در دسترس نیست.');
      if (
        store.one("SELECT id FROM users WHERE email=? AND role='participant' AND realm=?", email, realm)
      )
        fail(
          409,
          'An account already uses this email. Sign in to continue.',
          'حسابی با این ایمیل وجود دارد. برای ادامه وارد شوید.',
        );
      const number = phoneKey(phone);
      ensureUniquePhone(number, realm);
      const time = iso();
      const termVersion = hash(JSON.stringify(terms.body));
      const id = store.change(
        "INSERT INTO users(email,password,name,phone,role,realm,phone_login,terms_accepted,terms_version) VALUES (?,?,?,?,'participant',?,?,?,?)",
        email,
        passwordHash(password),
        name,
        phone,
        realm,
        number,
        time,
        termVersion,
      ).lastInsertRowid;
      store.change('INSERT INTO entries(user_id,updated) VALUES (?,?)', id, time);
      store.log('entry.register', id);
      return id;
    });
    return signIn({ id }, ctx.session, route(ctx.locale, 'participate') + '?registered=1');
  }
  function savedReset(token, realm) {
    if (!resetTokenPattern.test(token || '')) return null;
    return store.one(
      "SELECT r.user_id FROM password_resets r JOIN users u ON u.id=r.user_id WHERE r.token=? AND r.expires>? AND u.role='participant' AND u.realm=?",
      hash(token),
      Date.now(),
      realm,
    );
  }
  const resetAvailable = Boolean(configuredOrigin && sendReset);
  function authResponse(ctx, content, status = 200, message = '') {
    const token = ctx.authToken;
    const validToken = savedReset(token, currentRealm(content.settings)) ? token : '';
    return view(ctx, content, {
      status,
      className: 'auth-page',
      title: choose(ctx.locale, ...authTitles[ctx.path]),
      localeQuery: ctx.path === 'reset-password' && validToken ? '?token=' + validToken : '',
      body: authView(ctx, content.settings, {
        values: ctx.authValues,
        message,
        token: validToken,
        resetAvailable,
        registrationOpen: registrationOpen(content.settings),
      }),
    });
  }
  function authAction(ctx, form, ip) {
    const realm = currentRealm(store.settings());
    const make = (name, length) => clean(form, name, length);
    ctx.authValues = {
      identifier: make('identifier', 254) || make('email', 254),
      email: make('email', 254),
      name: make('name', 120),
      phone: make('phone', 40),
      remember: form.has('remember'),
      terms: form.has('terms'),
    };
    if (ctx.path === 'login')
      return signIn(
        login(form, 'participant', realm, ip),
        ctx.session,
        route(ctx.locale, 'participate'),
        form.has('remember'),
      );
    if (ctx.path === 'register') return register(ctx, form, ip);
    if (ctx.path === 'forgot-password') {
      if (!resetAvailable)
        fail(503, 'Email recovery is currently unavailable.', 'بازیابی با ایمیل اکنون در دسترس نیست.');
      const email = make('email', 254).toLowerCase();
      if (!validEmail(email)) fail(400, 'Enter a valid email address.', 'نشانی ایمیل معتبر وارد کنید.');
      rate('reset-ip:' + ip, 12, 30 * 60_000);
      rate('reset-email:' + email, 4, 30 * 60_000);
      const user = store.one(
        "SELECT id FROM users WHERE email=? AND role='participant' AND realm=?",
        email,
        realm,
      );
      if (user) {
        const token = random(32);
        const hashed = hash(token);
        store.atomic(() => {
          store.change('DELETE FROM password_resets WHERE expires<=? OR user_id=?', Date.now(), user.id);
          store.change(
            'INSERT INTO password_resets VALUES (?,?,?)',
            hashed,
            user.id,
            Date.now() + 30 * 60_000,
          );
        });
        const url = configuredOrigin + route(ctx.locale, 'reset-password') + '?token=' + token;
        void Promise.resolve()
          .then(() => sendReset({ to: email, url, locale: ctx.locale }))
          .catch(() => {
            store.change('DELETE FROM password_resets WHERE token=?', hashed);
            console.error('Password reset email delivery failed.');
          });
      }
      return redirect(route(ctx.locale, 'forgot-password') + '?requested=1');
    }
    const token = make('token', 64);
    ctx.authToken = token;
    rate('reset-complete:' + ip, 16, 30 * 60_000);
    const password = newPassword(form);
    store.atomic(() => {
      const reset = savedReset(token, currentRealm(store.settings()));
      if (!reset)
        fail(
          400,
          'This reset link has expired or was already used.',
          'این پیوند منقضی شده یا قبلاً استفاده شده است.',
        );
      store.change('UPDATE users SET password=? WHERE id=?', passwordHash(password), reset.user_id);
      store.change('DELETE FROM password_resets WHERE user_id=?', reset.user_id);
      store.change('DELETE FROM sessions WHERE user_id=?', reset.user_id);
      store.log('account.password-reset', reset.user_id);
    });
    return redirect(route(ctx.locale, 'login') + '?reset=1');
  }
  async function entryAction(ctx, parts, form, ip) {
    const [action, slot] = parts;
    const root = route(ctx.locale, 'participate');
    const settings = store.settings();
    if (action === 'logout') return signOut(ctx.session, root);
    const { entry } = authorizeEntry(ctx);
    if (action === 'finalize' && entry.status !== 'draft') return redirect(root + '?received=1');
    if (action === 'profile') {
      const name = requireText(
        clean(form, 'name', 120),
        'Enter your full name.',
        'نام و نام خانوادگی را وارد کنید.',
      );
      const phone = phoneFrom(form);
      store.atomic(() => {
        if (authorizeEntry(ctx).entry.status !== 'draft')
          fail(409, 'This entry has already been submitted.', 'این اثر قبلاً ارسال شده است.');
        const number = phoneKey(phone);
        if (number !== phoneKey(ctx.user.phone)) ensureUniquePhone(number, ctx.user.realm, ctx.user.id);
        store.change(
          'UPDATE users SET name=?,phone=?,phone_login=? WHERE id=?',
          name,
          phone,
          number,
          ctx.user.id,
        );
      });
      return redirect(root + '?saved=1#profile');
    }
    checkEditable(entry, settings);
    if (action === 'details') {
      const title = clean(form, 'title', 150);
      const description = clean(form, 'description', 4000);
      store.atomic(() => {
        const fresh = authorizeEntry(ctx);
        checkEditable(fresh.entry, fresh.settings);
        const answers = answersFor(fresh.entry);
        for (const field of store.records('entryFields')) {
          const key = 'field_' + field.id;
          if (form.has(key)) answers[field.id] = clean(form, key, 1000);
        }
        const allowTeams = fresh.settings.teamMode !== 'disabled';
        store.change(
          "UPDATE entries SET title=?,description=?,team_name=?,team_members=?,answers=?,updated=? WHERE id=? AND status='draft'",
          title,
          description,
          allowTeams ? clean(form, 'team_name', 180) : fresh.entry.team_name,
          allowTeams ? clean(form, 'team_members', 1600) : fresh.entry.team_members,
          JSON.stringify(answers),
          iso(),
          entry.id,
        );
      });
      return redirect(root + '?saved=1');
    }
    if ((action === 'upload' || action === 'remove') && /^\d+$/.test(slot)) {
      rate('file:' + ctx.user.id, 40);
      const requirementId = Number(slot);
      const rule = store.record('requirements', requirementId);
      if (!rule?.published && action === 'upload')
        fail(404, 'File slot unavailable.', 'جایگاه فایل در دسترس نیست.');
      const item =
        action === 'upload'
          ? await upload(
              form.get('file'),
              rule.formats.split(','),
              rule.limit,
              'private',
              'entry',
              uploadDir,
            )
          : null;
      let previous;
      try {
        previous = store.atomic(() => {
          const fresh = authorizeEntry(ctx);
          checkEditable(fresh.entry, fresh.settings);
          const freshRule = store.record('requirements', requirementId);
          if (item && (!freshRule?.published || !fileFits(item, freshRule)))
            fail(
              409,
              'File requirements changed. Check the latest requirements and try again.',
              'نیازمندی‌های فایل تغییر کرده‌اند. موارد جدید را بررسی و دوباره تلاش کنید.',
            );
          const old = store.one(
            'SELECT file_id FROM entry_files WHERE entry_id=? AND requirement_id=?',
            entry.id,
            requirementId,
          )?.file_id;
          if (old) {
            store.change(
              'DELETE FROM entry_files WHERE entry_id=? AND requirement_id=?',
              entry.id,
              requirementId,
            );
            store.change('DELETE FROM files WHERE id=?', old);
          }
          if (item) {
            insertFile(store, item);
            store.change('INSERT INTO entry_files VALUES (?,?,?)', entry.id, requirementId, item.id);
          }
          store.change('UPDATE entries SET updated=? WHERE id=?', iso(), entry.id);
          return old;
        });
      } catch (error) {
        if (item) await forgetFile(uploadDir, item.id);
        throw error;
      }
      if (previous) await forgetFile(uploadDir, previous);
      return redirect(root + '?saved=1');
    }
    if (action === 'finalize') {
      if (!form.has('confirm'))
        fail(400, 'Confirm your submission before continuing.', 'پیش از ادامه ارسال را تأیید کنید.');
      store.atomic(() => {
        const { entry: fresh, settings: latest } = authorizeEntry(ctx);
        if (fresh.status !== 'draft') return;
        checkEditable(fresh, latest);
        const rules = store.records('requirements');
        const files = store.filesFor(fresh.id);
        const fields = store.records('entryFields');
        if (!projectComplete(fresh, fields, latest.teamMode) || !documentsComplete(rules, files))
          fail(
            400,
            'Complete the required project fields and upload all required files in an accepted format.',
            'فیلدهای الزامی پروژه را تکمیل و فایل‌های لازم را با فرمت پذیرفته‌شده ارسال کنید.',
          );
        const receipt = 'CG-' + random(8).toUpperCase();
        const timestamp = iso();
        const answers = answersFor(fresh);
        const submittedAnswers = Object.fromEntries(
          fields.map((item) => [item.id, answers[item.id] || '']),
        );
        const allowTeams = latest.teamMode !== 'disabled';
        store.change(
          "UPDATE entries SET status='submitted',receipt=?,submitted=?,updated=?,checklist=?,field_snapshot=?,answers=?,team_name=?,team_members=? WHERE id=? AND status='draft'",
          receipt,
          timestamp,
          timestamp,
          JSON.stringify(rules),
          JSON.stringify(fields.map(({ id, title }) => ({ id, title }))),
          JSON.stringify(submittedAnswers),
          allowTeams ? fresh.team_name : '',
          allowTeams ? fresh.team_members : '',
          fresh.id,
        );
        store.log('entry.submit', ctx.user.id, fresh.id.toString());
      });
      return redirect(root + '?received=1');
    }
    fail(404, 'Entry action unavailable.', 'این عملیات در دسترس نیست.');
  }

  async function queryRoute(request, ctx, url, ip) {
    const pathname = url.pathname;
    const post = request.method === 'POST';
    if (!['GET', 'HEAD', 'POST'].includes(request.method))
      return new Response(null, { status: 405, headers: { allow: 'GET, HEAD, POST' } });
    if (request.method === 'GET' || request.method === 'HEAD') {
      const unlocalized = pathname.match(/^\/(login|register|forgot-password|reset-password)\/?$/);
      if (unlocalized) return redirect(route(selectableLocale(request), unlocalized[1]) + url.search);
      const legacy = pathname.match(/^\/(en|fa)\/participate\/(login|register)\/?$/);
      if (legacy) return redirect(route(legacy[1], legacy[2]));
    }
    if (!post) {
      const asset = pathname.match(/^\/(assets|fonts)\/([a-zA-Z0-9][-a-zA-Z0-9_.]*)$/);
      if (asset && assetTypes[extname(asset[2])])
        return (
          (await sendFile(
            request,
            resolve(publicDir, asset[1], asset[2]),
            assetTypes[extname(asset[2])],
          )) || textResponse('File unavailable', 404)
        );
      const ref = pathname.match(/^\/(media|private)\/([a-f0-9]{40})$/);
      if (ref) {
        const file = store.file(ref[2]);
        if (!file || file.visibility !== (ref[1] === 'media' ? 'public' : 'private'))
          return textResponse('File unavailable', 404);
        if (file.visibility === 'private') {
          const owner = store.one(
            'SELECT entries.user_id,entries.status FROM entry_files JOIN entries ON entries.id=entry_files.entry_id WHERE entry_files.file_id=?',
            file.id,
          );
          const allowed =
            owner &&
            (ctx.user?.id === owner.user_id || (ctx.user?.role === 'admin' && owner.status !== 'draft'));
          if (!allowed) return textResponse('File unavailable', 404);
        }
        return (
          (await sendFile(request, resolve(uploadDir, file.id), file.type, {
            filename:
              ['private', 'public'].includes(file.visibility) &&
              (file.visibility === 'private' || file.kind === 'resource')
                ? file.name
                : undefined,
            privateFile: file.visibility === 'private',
          })) || textResponse('File unavailable', 404)
        );
      }
      if (pathname === '/')
        return redirect(
          request.headers.get('accept-language')?.trim().toLowerCase().startsWith('en') ? '/en' : '/fa',
        );
      if (pathname === '/admin') return redirect('/admin/en');
      if (pathname.length > 1 && pathname.endsWith('/'))
        return redirect(pathname.replace(/\/+$/, '') + url.search);
    }
    if (post) {
      rate('post:' + ip, 140);
      const origin = request.headers.get('origin');
      if (
        (origin && origin !== (configuredOrigin || url.origin)) ||
        request.headers.get('sec-fetch-site') === 'cross-site'
      )
        fail(403, 'Refresh the page and try again.', 'صفحه را تازه‌سازی و دوباره تلاش کنید.');
      if (!/^[a-f0-9]{48}$/.test(ctx.cookies[csrfName] || ''))
        fail(403, 'Refresh the page and try again.', 'صفحه را تازه‌سازی و دوباره تلاش کنید.');
      if (ctx.admin && ctx.parts[0] !== 'login' && ctx.user?.role !== 'admin')
        fail(401, 'Sign in as an administrator.', 'به عنوان مدیر وارد شوید.');
      const form = await readForm(request);
      if (!same(ctx.cs, form.get('csrf')))
        fail(403, 'Refresh the page and try again.', 'صفحه را تازه‌سازی و دوباره تلاش کنید.');
      if (ctx.admin) {
        if (ctx.parts[0] === 'login')
          return signIn(login(form, 'admin', 'staff', ip), ctx.session, '/admin/' + ctx.locale);
        if (ctx.parts[0] === 'logout') return signOut(ctx.session, '/admin/' + ctx.locale);
        return redirect(await administer(ctx, store, uploadDir, ctx.parts, form));
      }
      if (ctx.path === 'participate/login' || ctx.path === 'participate/register')
        ctx.path = ctx.path.split('/')[1];
      if (authRoutes.has(ctx.path)) return authAction(ctx, form, ip);
      if (ctx.path.startsWith('participate/') && ctx.path.split('/').length <= 3)
        return entryAction(ctx, ctx.path.split('/').slice(1), form, ip);
      if (ctx.path === 'contact') {
        rate('contact:' + ip, 5);
        if (!clean(form, 'website', 200)) {
          const name = requireText(
            clean(form, 'name', 120),
            'Enter your name.',
            'نام خود را وارد کنید.',
          );
          const email = clean(form, 'email', 254);
          const message = requireText(
            clean(form, 'message', 4000),
            'Enter a message.',
            'پیام خود را وارد کنید.',
          );
          if (!validEmail(email))
            fail(400, 'Enter a valid email address.', 'نشانی ایمیل معتبر وارد کنید.');
          store.change(
            'INSERT INTO messages(name,email,body,created,realm) VALUES (?,?,?,?,?)',
            name,
            email,
            message,
            iso(),
            currentRealm(store.settings()),
          );
        }
        return redirect(route(ctx.locale, 'contact') + '?sent=1');
      }
    }
    const c = store.content();
    const { locale, path } = ctx;
    const l = (en, fa) => choose(locale, en, fa);
    if (!post && ctx.admin) {
      if (ctx.parts[0] === 'preview') {
        if (ctx.user?.role !== 'admin')
          fail(401, 'Sign in as an administrator.', 'به عنوان مدیر وارد شوید.');
        const [, , id] = ctx.parts;
        const page =
          ctx.parts[1] === 'pages' && /^\d+$/.test(id || '') ? store.record('pages', Number(id)) : null;
        if (!page) fail(404, 'This page is unavailable.', 'این صفحه در دسترس نیست.');
        const banner = notice(
          l('Editor preview of saved content.', 'پیش‌نمایش محتوای ذخیره‌شده برای ویرایشگر.'),
        );
        return view(ctx, c, {
          title: l('Page preview', 'پیش‌نمایش صفحه'),
          body: publicPage(page, c, locale, '', banner),
        });
      }
      const message = url.searchParams.has('saved')
        ? notice(l('Changes saved.', 'تغییرات ذخیره شد.'), 'success')
        : '';
      return view(ctx, c, {
        className: 'admin-page',
        title: l('Content studio', 'پنل محتوا'),
        body: adminView(ctx, store, ctx.parts[0], ctx.parts[1], message),
      });
    }
    if (post || !/^\/(en|fa)(?:\/|$)/.test(pathname))
      fail(404, 'This page is unavailable.', 'این صفحه در دسترس نیست.');
    if (authRoutes.has(path)) {
      if (
        ['login', 'register'].includes(path) &&
        ctx.user?.role === 'participant' &&
        ctx.user.realm === currentRealm(c.settings)
      )
        return redirect(route(locale, 'participate'));
      if (path === 'reset-password') ctx.authToken = url.searchParams.get('token');
      const message =
        path === 'forgot-password' && url.searchParams.has('requested')
          ? notice(
              l(
                'If an account uses that email, a reset link will be sent.',
                'اگر حسابی با این ایمیل وجود داشته باشد، پیوند بازیابی ارسال می‌شود.',
              ),
              'success',
            )
          : path === 'login' && url.searchParams.has('reset')
            ? notice(
                l(
                  'Password updated. Sign in with your new password.',
                  'گذرواژه تغییر کرد. با گذرواژه جدید وارد شوید.',
                ),
                'success',
              )
            : '';
      return authResponse(ctx, c, 200, message);
    }
    if (!path) return view(ctx, c, { body: home(c, locale) });
    if (/^news\/\d+$/.test(path)) {
      const item = c.news.find((entry) => entry.id === Number(path.split('/')[1]));
      if (item)
        return view(ctx, c, {
          title: language(item.seoTitle, locale) || language(item.title, locale),
          description: language(item.seoDescription, locale) || language(item.lead, locale),
          ogImage: item.ogImage,
          body: article(item, c, locale),
        });
    }
    const page = c.pages.find((item) => item.key === path);
    if (!page) fail(404, 'This page is unavailable.', 'این صفحه در دسترس نیست.');
    let body = '';
    if (page.key === 'contact')
      body =
        (url.searchParams.has('sent')
          ? notice(l('Your message was received.', 'پیام شما دریافت شد.'), 'success')
          : '') + contact(locale, ctx.cs, c.settings);
    if (page.key === 'participate') {
      const data = participantData(ctx, c);
      const message =
        data.user &&
        (url.searchParams.has('saved')
          ? l('Changes saved.', 'تغییرات ذخیره شد.')
          : url.searchParams.has('registered')
            ? l('Registration completed.', 'ثبت‌نام انجام شد.')
            : url.searchParams.has('received') && data.entry.status !== 'draft'
              ? l(
                  'Your entry was received. The receipt is shown below.',
                  'اثر شما دریافت شد. رسید در پایین نمایش داده می‌شود.',
                )
              : '');
      body = notice(message, 'success') + participant(ctx, data);
    }
    return view(ctx, c, {
      title: language(page.seoTitle, locale) || language(page.title, locale),
      description: language(page.seoDescription, locale) || language(page.lead, locale),
      ogImage: page.ogImage,
      body: publicPage(page, c, locale, body),
    });
  }

  return async function handle(request, ip = 'local') {
    const url = new URL(request.url);
    const admin = /^\/admin\/(en|fa)(?:\/|$)/.test(url.pathname);
    const segments = url.pathname.slice(1).split('/');
    const locale = (admin ? segments[1] : segments[0]) === 'fa' ? 'fa' : 'en';
    const path = admin ? 'admin/' + segments.slice(2).join('/') : segments.slice(1).join('/');
    const parts = admin ? segments.slice(2) : [];
    const jar = cookies(request);
    const session = jar[cookieName];
    const cs = /^[a-f0-9]{48}$/.test(jar[csrfName] || '') ? jar[csrfName] : random();
    const user = sessionUser(store, session);
    const ctx = { locale, path, user, admin, parts, cs, session, cookies: jar };
    let response;
    try {
      response = await queryRoute(request, ctx, url, ip);
    } catch (error) {
      const status = error.status || 500;
      if (status === 500) console.error('Request error:', request.method, url.pathname, error);
      const message =
        status === 500
          ? choose(locale, 'An error occurred. Please try again.', 'خطایی رخ داد. دوباره تلاش کنید.')
          : choose(locale, error.message, error.fa || error.message);
      ctx.failed = true;
      response = errorView(ctx, status, message);
    }
    response.headers.set('content-security-policy', policy);
    response.headers.set('x-content-type-options', 'nosniff');
    response.headers.set(
      'referrer-policy',
      ctx.path === 'reset-password' ? 'no-referrer' : 'strict-origin-when-cross-origin',
    );
    response.headers.set('permissions-policy', 'camera=(), microphone=(), geolocation=()');
    if (secureCookies) response.headers.set('strict-transport-security', 'max-age=31536000');
    if (response.headers.get('content-type')?.startsWith('text/html') && cs !== jar[csrfName])
      response.headers.append('set-cookie', cookie(csrfName, cs, 24 * hours));
    if (request.method === 'HEAD')
      return new Response(null, { status: response.status, headers: response.headers });
    return response;
  };
}
