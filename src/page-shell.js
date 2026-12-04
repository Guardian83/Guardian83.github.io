import { choose, esc, route } from './html.js';

export function pageHero({ locale, title, lead = '', parent }) {
  const home = choose(locale, 'Home', 'خانه');
  const trail = parent ? '<li><a href="' + esc(parent.href) + '">' + parent.label + '</a></li>' : '';
  return (
    '<header class="page-hero"><div class="wrap page-hero-inner"><h1>' +
    title +
    '</h1>' +
    '<nav class="breadcrumbs" aria-label="' +
    choose(locale, 'Breadcrumb', 'مسیر صفحه') +
    '"><ol><li><a href="' +
    route(locale) +
    '">' +
    home +
    '</a></li>' +
    trail +
    '<li aria-current="page">' +
    title +
    '</li></ol></nav>' +
    (lead ? '<p class="page-lead">' + lead + '</p>' : '') +
    '</div></header>'
  );
}

export function pageSheet(body, variant = '') {
  return '<div class="wrap page-sheet' + (variant ? ' ' + variant : '') + '">' + body + '</div>';
}
