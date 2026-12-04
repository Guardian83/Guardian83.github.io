const text = (en, fa) => ({ en, fa });

export const cities = [
  {
    id: 'tehran',
    name: text('Tehran', 'تهران'),
    landscape: text('Streets and squares below the Alborz', 'خیابان‌ها و میدان‌ها در دامنه البرز'),
  },
  {
    id: 'isfahan',
    name: text('Isfahan', 'اصفهان'),
    landscape: text(
      'Brick arcades, turquoise tile and the river landscape',
      'رواق‌های آجری، کاشی فیروزه‌ای و منظر رودخانه',
    ),
  },
  {
    id: 'shiraz',
    name: text('Shiraz', 'شیراز'),
    landscape: text(
      'Garden walls, cypress trees and foothills',
      'دیوار باغ‌ها، سروها و دامنه کوه‌ها',
    ),
  },
  {
    id: 'tabriz',
    name: text('Tabriz', 'تبریز'),
    landscape: text(
      'Vaulted brickwork and streets in a highland setting',
      'طاق‌های آجری و خیابان‌های شهر کوهستانی',
    ),
  },
  {
    id: 'yazd',
    name: text('Yazd', 'یزد'),
    landscape: text(
      'Earthen walls, windcatchers and shaded lanes',
      'دیوارهای خشتی، بادگیرها و گذرهای سایه‌دار',
    ),
  },
  {
    id: 'rasht',
    name: text('Rasht', 'رشت'),
    landscape: text(
      'Sloping roofs and rain-washed streets in the Caspian lowlands',
      'بام‌های شیب‌دار و خیابان‌های باران‌خورده در جلگه خزر',
    ),
  },
];

const eras = [
  [
    1300,
    'Traditional streets',
    'گذرهای سنتی',
    'Courtyards, narrow routes and the rhythm of low-rise buildings.',
    'حیاط‌ها، گذرهای باریک و ریتم بناهای کوتاه‌مرتبه.',
  ],
  [
    1320,
    'Civic avenues',
    'خیابان‌های شهری',
    'A broader view of the street, framed by public buildings and shopfronts.',
    'نمای بازتری از خیابان، در میان بناهای عمومی و ویترین‌ها.',
  ],
  [
    1340,
    'Modernist forms',
    'فرم‌های نوگرا',
    'Geometric façades and open spaces create a different street edge.',
    'نماهای هندسی و فضاهای باز، لبه‌ای متفاوت برای خیابان می‌سازند.',
  ],
  [
    1360,
    'Neighborhood life',
    'زندگی محله‌ای',
    'Housing and small public spaces frame everyday encounters.',
    'خانه‌ها و فضاهای عمومی کوچک، زمینه دیدارهای روزمره‌اند.',
  ],
  [
    1380,
    'Old and new',
    'هم‌نشینی قدیم و جدید',
    'New construction stands alongside older routes and materials.',
    'ساخت‌وساز تازه در کنار مسیرها و مصالح قدیمی دیده می‌شود.',
  ],
  [
    1400,
    'Building the Future',
    'ساختن آینده',
    'An open site for the next chapter of Iranian architecture.',
    'زمینی باز برای فصل بعدی معماری ایران.',
  ],
];
export const periods = eras.map(([year, en, fa, detailEn, detailFa]) => ({
  year,
  name: text(en, fa),
  description: text(detailEn, detailFa),
}));
export const scene = (city, period) => '/assets/city-' + city.id + '-' + period.year + '.webp';

const chronology = [
  ['isfahan', 'yazd', 'tabriz'],
  ['shiraz', 'rasht', 'isfahan'],
  ['yazd', 'tabriz', 'shiraz'],
  ['tehran', 'shiraz', 'yazd'],
  ['rasht', 'isfahan', 'tabriz'],
  ['tabriz', 'tehran', 'rasht'],
];

export const history = periods.map((period, index) => {
  const panelCities = chronology[index].map((id) => cities.find((city) => city.id === id));
  return {
    ...period,
    city: panelCities[1],
    images: panelCities.map((city) => scene(city, period)),
  };
});

export function scrollStage(progress, count = history.length) {
  const journey = Math.max(0, Math.min(1, progress / 0.9));
  const position = journey * (count - 1);
  const from = Math.floor(position);
  const to = Math.min(from + 1, count - 1);
  const fraction = position - from;
  return {
    journey,
    from,
    to,
    mix: fraction * fraction * (3 - 2 * fraction),
    active: Math.round(position),
  };
}
