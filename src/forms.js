import { choose, esc, txt, csrf, dateLabel, route, button, field, icon } from './html.js';
import { answersFor, fieldsFor, projectComplete, documentsComplete } from './entry-state.js';
import { language } from './content.js';

export const phrase = (locale, en, fa) => choose(locale, en, fa);
export const notice = (message, kind = '') =>
  message
    ? '<p role="' +
      (kind === 'error' ? 'alert' : 'status') +
      '" class="notice ' +
      kind +
      '">' +
      esc(message) +
      '</p>'
    : '';
export function input(name, value = '', options = {}) {
  const { type = 'text', required = false, ...attributes } = options;
  return (
    '<input type="' +
    type +
    '" name="' +
    esc(name) +
    '"' +
    (type === 'file' || type === 'password' ? '' : ' value="' + esc(value) + '"') +
    (required ? ' required' : '') +
    Object.entries(attributes)
      .map(([key, val]) => ' ' + key + '="' + esc(val) + '"')
      .join('') +
    '>'
  );
}
export const textarea = (name, value = '', length = 10000, required = false, rows = 4) =>
  '<textarea name="' +
  esc(name) +
  '" maxlength="' +
  length +
  '" rows="' +
  rows +
  '"' +
  (required ? ' required' : '') +
  '>' +
  esc(value) +
  '</textarea>';
export const submit = (value) =>
  '<button class="button-input" type="submit">' + esc(value) + '</button>';
export const actionForm = (url, token, body, { upload = false, className = 'form-stack' } = {}) =>
  '<form class="' +
  className +
  '" action="' +
  esc(url) +
  '" method="post"' +
  (upload ? ' enctype="multipart/form-data"' : '') +
  '>' +
  csrf(token) +
  body +
  '</form>';
export const statusLabel = (key, locale) => {
  const pairs = {
    draft: ['Draft', 'پیش‌نویس'],
    submitted: ['Received', 'دریافت شد'],
    review: ['Under review', 'در حال بررسی'],
    complete: ['Review complete', 'بررسی پایان یافته'],
  };
  return choose(locale, ...(pairs[key] ?? pairs.draft));
};

export function credentials(locale, existing = false) {
  const lambda = (en, fa) => choose(locale, en, fa);
  return (
    field(
      lambda('Email address', 'نشانی ایمیل'),
      'email',
      input('email', '', {
        type: 'email',
        autocomplete: 'username',
        maxlength: 254,
        required: true,
        dir: 'ltr',
      }),
    ) +
    field(
      lambda('Password', 'گذرواژه'),
      'password',
      input('password', '', {
        type: 'password',
        autocomplete: existing ? 'current-password' : 'new-password',
        minlength: existing ? 1 : 12,
        maxlength: 128,
        required: true,
      }),
      { help: existing ? '' : lambda('Use at least 12 characters.', 'حداقل ۱۲ نویسه وارد کنید.') },
    )
  );
}
const standardField = (title, name, value, options = {}) =>
  field(title, name, input(name, value, options));
const group = (name, markup, id = '') =>
  '<section' + (id ? ' id="' + id + '"' : '') + '><h2>' + name + '</h2>' + markup + '</section>';
const statusText = (value, locale) => esc(statusLabel(value, locale));

export function entryResponses(entry, locale) {
  const answers = answersFor(entry);
  const rows = fieldsFor(entry)
    .filter((item) => answers[item.id])
    .map((item) => [txt(item.title, locale), answers[item.id]]);
  if (entry.team_name) rows.unshift([choose(locale, 'Team name', 'نام تیم'), entry.team_name]);
  if (entry.team_members) rows.push([choose(locale, 'Team members', 'اعضای تیم'), entry.team_members]);
  return rows.length
    ? '<dl class="entry-answers">' +
        rows
          .map(([name, value]) => '<div><dt>' + name + '</dt><dd>' + esc(value) + '</dd></div>')
          .join('') +
        '</dl>'
    : '';
}

function progress(locale, completed, destinations = []) {
  const labels = [
    ['Account', 'حساب کاربری'],
    ['Project details', 'اطلاعات پروژه'],
    ['Documents', 'مدارک'],
    ['Review & submit', 'بازبینی و ارسال'],
  ];
  const current = completed.indexOf(false);
  const step = new Intl.NumberFormat(locale);
  return (
    '<ol class="entry-progress" aria-label="' +
    choose(locale, 'Submission progress', 'پیشرفت ارسال اثر') +
    '">' +
    labels
      .map(([en, fa], index) => {
        const href = destinations[index];
        return (
          '<li' +
          (current === index ? ' aria-current="step"' : '') +
          (completed[index] ? ' class="is-complete"' : '') +
          '>' +
          (href ? '<a href="' + href + '" class="step-link">' : '') +
          '<span class="progress-marker" aria-hidden="true">' +
          (completed[index] ? icon('check') : step.format(index + 1)) +
          '</span><span>' +
          choose(locale, en, fa) +
          (completed[index]
            ? '<span class="sr-only"> · ' + choose(locale, 'complete', 'تکمیل شده') + '</span>'
            : '') +
          '</span>' +
          (href ? '</a>' : '') +
          '</li>'
        );
      })
      .join('') +
    '</ol>'
  );
}

export function participant(ctx, data) {
  const { locale, cs } = ctx;
  const { user, entry, files, requirements, fields, registration, submission, settings } = data;
  const l = (en, fa) => choose(locale, en, fa);
  const number = (value) => new Intl.NumberFormat(locale).format(value);
  const path = route(locale, 'participate');
  const href = (suffix) => path + '/' + suffix;
  const within = (value) => ['open', 'demo'].includes(value);
  const preview = settings.preview
    ? notice(
        l(
          'Preview entries are stored separately. Use fictitious details and sample files.',
          'آثار پیش‌نمایش جداگانه ذخیره می‌شوند. از مشخصات فرضی و فایل‌های نمونه استفاده کنید.',
        ),
      )
    : '';
  if (!user || user.role !== 'participant') {
    const canRegister = within(registration);
    return (
      preview +
      progress(locale, [false, false, false, false]) +
      '<section class="participation-start"><h2>' +
      l('Participant account', 'حساب شرکت‌کننده') +
      '</h2><p>' +
      (canRegister
        ? l(
            'Create an account to prepare an entry, or sign in to continue a draft.',
            'برای آماده‌سازی اثر حساب ایجاد کنید یا برای ادامه پیش‌نویس وارد شوید.',
          )
        : l(
            'Sign in to review an existing entry. Check the timeline for registration dates.',
            'برای بررسی اثر ثبت‌شده وارد شوید. تاریخ ثبت‌نام را در گاه‌شمار ببینید.',
          )) +
      '</p><div class="stack-links">' +
      (canRegister ? button(l('Create an account', 'ایجاد حساب'), route(locale, 'register')) : '') +
      button(l('Sign in', 'ورود'), route(locale, 'login'), canRegister ? 'button-quiet' : '') +
      '</div></section>'
    );
  }
  const draft = entry.status === 'draft';
  const detailsDone = !draft || projectComplete(entry, fields, settings.teamMode);
  const filesDone = !draft || documentsComplete(requirements, files);
  const editable = draft && within(submission);
  const destinations = editable
    ? ['#profile', '#project-details', '#documents', '#review']
    : draft
      ? ['#profile']
      : [];
  const currentProgress = progress(locale, [true, detailsDone, filesDone, !draft], destinations);
  const header =
    '<div class="entry-head"><p class="char-wrap"><strong>' +
    esc(user.name) +
    '</strong> · <bdi>' +
    esc(user.email) +
    '</bdi></p>' +
    actionForm(href('logout'), cs, submit(l('Sign out', 'خروج'))) +
    '</div>';
  const profile = draft
    ? group(
        l('Participant information', 'اطلاعات شرکت‌کننده'),
        actionForm(
          href('profile'),
          cs,
          standardField(l('Full name', 'نام و نام خانوادگی'), 'name', user.name, {
            required: true,
            maxlength: 120,
            autocomplete: 'name',
          }) +
            standardField(l('Phone (optional)', 'تلفن (اختیاری)'), 'phone', user.phone, {
              maxlength: 40,
              type: 'tel',
              autocomplete: 'tel',
              dir: 'ltr',
            }) +
            submit(l('Save participant information', 'ذخیره اطلاعات شرکت‌کننده')),
        ),
        'profile',
      )
    : '';
  const tracking =
    '<section class="entry-tracker"><h2>' +
    l('Submission status', 'وضعیت ارسال اثر') +
    '</h2><dl><div><dt>' +
    l('Status', 'وضعیت') +
    '</dt><dd>' +
    statusText(entry.status, locale) +
    '</dd></div>' +
    (entry.receipt
      ? '<div><dt>' +
        l('Receipt', 'رسید') +
        '</dt><dd><bdi>' +
        esc(entry.receipt) +
        '</bdi></dd></div><div><dt>' +
        l('Received at', 'زمان دریافت') +
        '</dt><dd>' +
        dateLabel(entry.submitted, locale, settings.timezone, true) +
        '</dd></div>'
      : '') +
    '</dl></section>';
  if (!editable) {
    const summary =
      entry.status === 'draft'
        ? notice(
            l(
              'Project editing and file uploads are available during the submission window.',
              'ویرایش پروژه و بارگذاری فایل‌ها در بازه ارسال آثار در دسترس است.',
            ),
          )
        : '<section class="prose"><h2>' +
          esc(entry.title) +
          '</h2><p>' +
          esc(entry.description) +
          '</p>' +
          entryResponses(entry, locale) +
          '<ul>' +
          files
            .map(
              (file) =>
                '<li><a href="/private/' + file.id + '"><bdi>' + esc(file.name) + '</bdi></a></li>',
            )
            .join('') +
          '</ul></section>';
    return (
      preview +
      currentProgress +
      header +
      tracking +
      (profile ? '<div class="participation-grid">' + profile + '</div>' : '') +
      summary
    );
  }
  const answers = answersFor(entry);
  const details = actionForm(
    href('details'),
    cs,
    standardField(l('Project title', 'عنوان پروژه'), 'title', entry.title, {
      maxlength: 150,
    }) +
      field(
        l('Project description', 'توضیحات پروژه'),
        'description',
        textarea('description', entry.description, 4000),
      ) +
      (settings.teamMode !== 'disabled'
        ? standardField(l('Team name', 'نام تیم'), 'team_name', entry.team_name, { maxlength: 180 }) +
          field(
            l('Team members', 'اعضای تیم'),
            'team_members',
            textarea('team_members', entry.team_members, 1600),
            {
              help: l(
                'List member names. Your organizer may require this before final submission.',
                'نام اعضا را فهرست کنید. ممکن است ثبت این اطلاعات پیش از ارسال نهایی الزامی باشد.',
              ),
            },
          )
        : '') +
      fields
        .map((item) =>
          field(
            language(item.title, locale),
            'field_' + item.id,
            input('field_' + item.id, answers[item.id] || '', { maxlength: 1000 }),
            {
              help: [
                item.required
                  ? l('Required before final submission.', 'پیش از ارسال نهایی الزامی است.')
                  : '',
                language(item.body, locale),
              ]
                .filter(Boolean)
                .join(' '),
            },
          ),
        )
        .join('') +
      submit(l('Save project draft', 'ذخیره پیش‌نویس پروژه')),
  );
  const uploads = requirements.length
    ? '<div class="entry-files">' +
      requirements
        .map((requirement) => {
          const file = files.find((item) => item.requirement_id === requirement.id);
          const fileLabel = l('Choose file', 'انتخاب فایل');
          return (
            '<div class="entry-file"><h3>' +
            icon('upload') +
            txt(requirement.title, locale) +
            ' · ' +
            (requirement.required ? l('Required', 'الزامی') : l('Optional', 'اختیاری')) +
            '</h3><p>' +
            txt(requirement.body, locale) +
            '</p>' +
            (file
              ? '<p><a href="/private/' + file.id + '"><bdi>' + esc(file.name) + '</bdi></a></p>'
              : '') +
            actionForm(
              href('upload/' + requirement.id),
              cs,
              field(
                fileLabel,
                'file',
                input('file', '', {
                  type: 'file',
                  required: true,
                  accept: requirement.formats
                    .split(',')
                    .map((ext) => '.' + ext)
                    .join(','),
                }),
                {
                  help:
                    requirement.formats.toUpperCase() +
                    ' · ' +
                    number(requirement.limit) +
                    ' ' +
                    l('MB maximum', 'مگابایت حداکثر'),
                },
              ) + submit(file ? l('Replace file', 'جایگزینی فایل') : l('Upload file', 'بارگذاری فایل')),
              { upload: true },
            ) +
            (file
              ? actionForm(
                  href('remove/' + requirement.id),
                  cs,
                  '<button type="submit" class="button button-quiet">' +
                    l('Remove file', 'حذف فایل') +
                    '</button>',
                )
              : '') +
            '</div>'
          );
        })
        .join('') +
      '</div>'
    : notice(l('No documents are currently requested.', 'در حال حاضر مدرکی درخواست نشده است.'));
  const ready = detailsDone && filesDone;
  const review = ready
    ? actionForm(
        href('finalize'),
        cs,
        '<p>' +
          l(
            'Review the saved details and files above before confirming.',
            'پیش از تأیید، اطلاعات و فایل‌های ذخیره‌شده را بررسی کنید.',
          ) +
          '</p><label><input type="checkbox" name="confirm" required> ' +
          l(
            'I confirm that these are the details and files I want to submit.',
            'تأیید می‌کنم که همین اطلاعات و فایل‌ها را می‌خواهم ارسال کنم.',
          ) +
          '</label>' +
          submit(l('Confirm submission', 'تأیید ارسال')),
      )
    : '<p>' +
      l(
        'Save the project details and upload all required files to enable submission.',
        'برای فعال شدن ارسال، اطلاعات پروژه را ذخیره و همه فایل‌های الزامی را بارگذاری کنید.',
      ) +
      '</p>';
  return (
    preview +
    currentProgress +
    header +
    tracking +
    '<div class="participation-grid">' +
    profile +
    group(l('Project details', 'اطلاعات پروژه'), details, 'project-details') +
    group(l('Documents', 'مدارک'), uploads, 'documents') +
    group(l('Review & submit', 'بازبینی و ارسال'), review, 'review') +
    '</div>'
  );
}

export function contact(locale, token, settings) {
  const l = (en, fa) => choose(locale, en, fa);
  return (
    '<div>' +
    (settings.preview
      ? notice(
          l(
            'Preview contact form. Use sample contact details.',
            'فرم تماس آزمایشی است. از اطلاعات نمونه استفاده کنید.',
          ),
        )
      : '') +
    actionForm(
      route(locale, 'contact'),
      token,
      standardField(l('Name', 'نام'), 'name', '', {
        required: true,
        maxlength: 120,
        autocomplete: 'name',
      }) +
        standardField(l('Email address', 'نشانی ایمیل'), 'email', '', {
          required: true,
          type: 'email',
          maxlength: 254,
          autocomplete: 'email',
          dir: 'ltr',
        }) +
        field(l('Message', 'پیام'), 'message', textarea('message', '', 4000, true)) +
        '<label class="sr-only" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>' +
        submit(l('Send message', 'ارسال پیام')),
    ) +
    '</div>'
  );
}
