import { seed } from './content.js';
import { button, choose, destination, esc, route, safeUrl, txt } from './html.js';

export function historicalPeriods(content) {
  return content.history
    .filter((period) => safeUrl(period.image))
    .sort((a, b) => Number(a.year) - Number(b.year));
}

export function historicalHero(settings, periods, locale) {
  const l = (en, fa) => choose(locale, en, fa);
  const digits = new Intl.NumberFormat(locale, { useGrouping: false });
  const first = periods[0];
  const future = periods.find((period) => Number(period.year) === 1400);
  const frames = periods.length ? periods : [{ image: settings.heroImage }];
  const caption = (period) => digits.format(period.year) + ' · ' + txt(period.title, locale);
  const panels = frames
    .map(
      (period, index) =>
        '<div class="history-frame" data-history-frame="' +
        index +
        '">' +
        [period.imageStart, period.image, period.imageEnd]
          .map((image, panel) => {
            const url = safeUrl(image);
            if (!url) return '';
            return (
              '<div class="history-panel' +
              [' history-start', ' history-focal', ' history-end'][panel] +
              '"><img ' +
              (index === 0 ? 'src' : 'data-src') +
              '="' +
              esc(url) +
              '" alt="" ' +
              (index === 0 && panel === 1 ? 'fetchpriority="high" ' : '') +
              'decoding="async"></div>'
            );
          })
          .join('') +
        '</div>',
    )
    .join('');
  const years = periods
    .map(
      (period, index) =>
        '<li class="history-period"' +
        (index === 0 ? ' aria-current="step"' : '') +
        ' data-period="' +
        index +
        '"' +
        (period === future ? ' data-history-future' : '') +
        '><span class="history-marker" aria-hidden="true"></span><strong>' +
        digits.format(period.year) +
        '</strong><span class="history-era-name">' +
        txt(period.title, locale) +
        '</span></li>',
    )
    .join('');
  const summary = first
    ? '<div class="wrap history-summary" id="historical-overview"><ol>' +
      periods
        .map(
          (period) =>
            '<li><strong data-era-caption>' +
            caption(period) +
            '</strong><p data-era-description>' +
            txt(period.body, locale) +
            '</p></li>',
        )
        .join('') +
      '</ol></div>'
    : '';
  const guidelines = destination(settings.secondaryLink, locale) || route(locale, 'guidelines');
  const explorer = first
    ? '<div class="history-explorer wrap" id="city-timeline"><div class="history-timeline">' +
      '<div class="history-track" aria-hidden="true"><span></span><i></i></div>' +
      '<ol class="history-periods" aria-label="' +
      l('Historical periods', 'دوره‌های تاریخی') +
      '">' +
      years +
      '</ol></div>' +
      '<div class="history-description" aria-live="polite"><strong data-history-heading>' +
      caption(first) +
      '</strong><p data-history-description>' +
      txt(first.body, locale) +
      '</p></div>' +
      '<p class="history-disclosure">' +
      (periods.some((period) => period.illustrative)
        ? l(
            'Solar Hijri years · Includes AI-generated or conceptual imagery',
            'سال‌ها به هجری خورشیدی · شامل تصاویر مفهومی یا ساخته‌شده با هوش مصنوعی',
          )
        : l('Solar Hijri years', 'سال‌ها به هجری خورشیدی')) +
      '</p></div>'
    : '';
  return (
    '<section class="historical-hero" data-history data-era-count="' +
    periods.length +
    '"' +
    (periods.length > 7 ? ' data-many-eras' : '') +
    '><div class="history-stage">' +
    '<div class="history-cinema"><div class="history-gallery" aria-hidden="true">' +
    panels +
    '</div><div class="history-copy wrap"><div class="history-intro"><h1>' +
    (txt(settings.historyTitle, locale) || txt(seed.settings.historyTitle, locale)) +
    '</h1><p>' +
    (txt(settings.historyLead, locale) || txt(seed.settings.historyLead, locale)) +
    '</p><div class="history-actions">' +
    (first
      ? button(
          l('Travel through time', 'سفر در زمان'),
          '#historical-overview',
          'button-light history-cta',
          'arrow',
        )
      : '') +
    button(
      txt(settings.secondaryLabel, locale) || l('Call & guidelines', 'فراخوان و شرایط'),
      guidelines,
      'button-glass history-guidelines',
      'download',
    ) +
    '</div></div>' +
    (future
      ? '<div class="history-ending"><h2>' + txt(future.title, locale) + '</h2></div>'
      : '') +
    '</div></div>' +
    explorer +
    '</div>' +
    summary +
    '</section>'
  );
}
