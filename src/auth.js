import { button, choose, esc, field, img, route, txt } from './html.js';
import { actionForm, input, notice, submit } from './forms.js';
import { pageHero, pageSheet } from './page-shell.js';

export const authRoutes = new Set(['login', 'register', 'forgot-password', 'reset-password']);
export const authTitles = {
  login: ['Sign in', 'ورود به حساب'],
  register: ['Create your account', 'ایجاد حساب کاربری'],
  'forgot-password': ['Reset your password', 'بازیابی گذرواژه'],
  'reset-password': ['Choose a new password', 'انتخاب گذرواژه جدید'],
};

export function authView(ctx, settings, options = {}) {
  const { locale, cs, path } = ctx;
  const l = (en, fa) => choose(locale, en, fa);
  const title = l(...authTitles[path]);
  const values = options.values || {};
  const identityField = (label, name, attributes) =>
    field(label, name, input(name, values[name] || '', { required: true, ...attributes }));
  const password = (name, label, existing = false) =>
    field(
      label,
      name,
      input(name, '', {
        type: 'password',
        required: true,
        maxlength: 128,
        minlength: existing ? 1 : 12,
        autocomplete: existing ? 'current-password' : 'new-password',
      }),
      {
        help:
          !existing && name === 'password'
            ? l('Use at least 12 characters.', 'حداقل ۱۲ نویسه وارد کنید.')
            : '',
      },
    );
  const switchLink = (before, label, target) =>
    '<p class="auth-switch">' +
    before +
    ' <a href="' +
    route(locale, target) +
    '">' +
    label +
    '</a></p>';
  const accountLinks = {
    login: switchLink(
      l('New to the competition?', 'برای نخستین‌بار شرکت می‌کنید؟'),
      l('Create an account', 'ثبت‌نام کنید'),
      'register',
    ),
    register: switchLink(
      l('Already have an account?', 'قبلاً ثبت‌نام کرده‌اید؟'),
      l('Sign in', 'وارد شوید'),
      'login',
    ),
    'forgot-password': switchLink('', l('Back to sign in', 'بازگشت به ورود'), 'login'),
    'reset-password': switchLink('', l('Back to sign in', 'بازگشت به ورود'), 'login'),
  };
  let form = '';
  if (path === 'login') {
    form =
      identityField(l('Email or mobile number', 'ایمیل یا شماره همراه'), 'identifier', {
        autocomplete: 'username',
        maxlength: 254,
        dir: 'ltr',
      }) +
      password('password', l('Password', 'گذرواژه'), true) +
      '<div class="auth-form-options"><label class="auth-checkbox"><input type="checkbox" name="remember"' +
      (values.remember ? ' checked' : '') +
      '><span>' +
      l('Remember me', 'مرا به خاطر بسپار') +
      '</span></label><a href="' +
      route(locale, 'forgot-password') +
      '">' +
      l('Forgot your password?', 'گذرواژه را فراموش کرده‌اید؟') +
      '</a></div>' +
      submit(l('Sign in', 'ورود'));
  }
  if (path === 'register' && options.registrationOpen) {
    form =
      identityField(l('Full name', 'نام و نام خانوادگی'), 'name', {
        autocomplete: 'name',
        maxlength: 120,
      }) +
      identityField(l('Email address', 'نشانی ایمیل'), 'email', {
        type: 'email',
        autocomplete: 'email',
        maxlength: 254,
        dir: 'ltr',
      }) +
      identityField(l('Mobile number', 'شماره همراه'), 'phone', {
        type: 'tel',
        autocomplete: 'tel',
        maxlength: 40,
        dir: 'ltr',
      }) +
      password('password', l('Password', 'گذرواژه')) +
      password('confirmation', l('Confirm password', 'تکرار گذرواژه')) +
      '<div class="auth-consent"><label class="auth-checkbox"><input type="checkbox" name="terms" required' +
      (values.terms ? ' checked' : '') +
      '><span>' +
      l('I accept the account terms.', 'شرایط استفاده از حساب را می‌پذیرم.') +
      '</span></label> <a href="' +
      route(locale, 'terms') +
      '" target="_blank" rel="noopener">' +
      l('Read the terms', 'مطالعه شرایط') +
      '</a></div>' +
      submit(l('Create account', 'ایجاد حساب'));
  }
  if (path === 'forgot-password' && options.resetAvailable) {
    form =
      identityField(l('Account email address', 'نشانی ایمیل حساب'), 'email', {
        type: 'email',
        autocomplete: 'email',
        maxlength: 254,
        dir: 'ltr',
      }) + submit(l('Send reset link', 'ارسال پیوند بازیابی'));
  }
  if (path === 'reset-password' && options.token) {
    form =
      input('token', options.token, { type: 'hidden' }) +
      password('password', l('New password', 'گذرواژه جدید')) +
      password('confirmation', l('Confirm new password', 'تکرار گذرواژه جدید')) +
      submit(l('Update password', 'تغییر گذرواژه'));
  }

  const unavailable = {
    register: l(
      'Registration is currently unavailable. Check the timeline for updates.',
      'ثبت‌نام اکنون در دسترس نیست. برای اطلاع از تغییرات، گاه‌شمار را ببینید.',
    ),
    'forgot-password': l(
      'Email recovery is currently unavailable. Contact the competition office for help.',
      'بازیابی با ایمیل اکنون در دسترس نیست. برای راهنمایی با دبیرخانه تماس بگیرید.',
    ),
    'reset-password': l(
      'This reset link has expired or was already used. Request a new link.',
      'این پیوند منقضی شده یا قبلاً استفاده شده است. پیوند جدید درخواست کنید.',
    ),
  };
  const helper = {
    register: 'timeline',
    'forgot-password': 'contact',
    'reset-password': 'forgot-password',
  };
  const heading = {
    login: l(
      'Access your drafts, uploads, and submission receipt.',
      'به پیش‌نویس‌ها، فایل‌ها و رسید ارسال خود دسترسی پیدا کنید.',
    ),
    register: l(
      'Create a participant account to prepare and submit your project.',
      'برای آماده‌سازی و ارسال پروژه، حساب شرکت‌کننده ایجاد کنید.',
    ),
    'forgot-password': l(
      'We’ll send a reset link to the email address on your account.',
      'پیوند بازیابی را به نشانی ایمیل حساب شما می‌فرستیم.',
    ),
    'reset-password': l(
      'Set a new password for your participant account.',
      'برای حساب شرکت‌کننده گذرواژه جدید تعیین کنید.',
    ),
  };
  const body =
    '<div class="auth-layout"><section class="auth-content" aria-label="' +
    title +
    '">' +
    (options.message || '') +
    (settings.preview && path === 'register'
      ? notice(
          l(
            'Preview accounts use sample information.',
            'برای حساب پیش‌نمایش از اطلاعات نمونه استفاده کنید.',
          ),
        )
      : '') +
    (form
      ? actionForm(route(locale, path), cs, form)
      : notice(unavailable[path]) +
        button(l('Continue', 'ادامه'), route(locale, helper[path]), 'button-light')) +
    accountLinks[path] +
    '</section><div class="auth-visual">' +
    img(settings.heroImage, '', 'auth-image') +
    '<div><strong>' +
    txt(settings.descriptor, locale) +
    '</strong></div></div></div>';
  return (
    '<main id="main" class="internal-page auth-main">' +
    pageHero({ locale, title, lead: heading[path] }) +
    pageSheet(body, 'auth-sheet') +
    '</main>'
  );
}
