import { history } from '../public/assets/city-history-data.js';

export const localized = (en, fa) => ({ en, fa });
const t = localized;
const page = (key, title, lead, body, image = '') => ({ key, title, lead, body, image });
export const language = (value, locale) => value?.[locale] ?? '';

export const seed = {
  settings: {
    name: t('Architectural Design Competition', 'مسابقه طراحی معماری'),
    descriptor: t('Innovation & Technology Center', 'مرکز نوآوری و فناوری'),
    brandLogo: '',
    heroTitle: t('Innovation Center\nDesign Competition', 'مسابقه ملی\nطراحی مرکز نوآوری'),
    heroLead: t(
      'An invitation to design an innovation and technology center shaped by its natural setting.',
      'دعوت به ارائه ایده‌های خلاقانه برای طراحی مرکز نوآوری و فناوری در بستر طبیعت',
    ),
    historyTitle: t('Iranian Cities Through Time', 'روایت شهرهای ایران در گذر زمان'),
    historyLead: t(
      'Explore how the built form and urban identity of Iranian cities have changed across decades.',
      'بازخوانی تحول کالبدی و هویت شهری ایران در دهه‌های مختلف؛ از گذشته تا امروز.',
    ),
    heroImage: '/assets/innovation-hero.webp',
    heroAlt: t(
      'Concept image of a cantilevered stone innovation center on a mountainside at sunset',
      'تصویر مفهومی یک مرکز نوآوری سنگی با سازه پیش‌آمده در دامنه کوه هنگام غروب',
    ),
    primaryLabel: t('Register & Submit', 'ثبت‌نام و ارسال اثر'),
    primaryLink: '/register',
    secondaryLabel: t('Call & guidelines', 'فراخوان و راهنما'),
    secondaryLink: '/guidelines',
    preview: true,
    entryMode: 'demo',
    publicState: 'automatic',
    teamMode: 'disabled',
    registrationOpen: '',
    registrationClose: '',
    submissionOpen: '',
    submissionClose: '',
    questionsClose: '',
    timezone: 'Asia/Tehran',
    prizeFund: t('', ''),
    eligibility: t('', ''),
    awardSummary: t('To be announced', 'متعاقباً اعلام می‌شود'),
    email: '',
    phone: '',
    address: t('', ''),
    social: '',
    map: '',
    filmSource: 'direct',
    filmUrl: '/assets/study.mp4',
    filmPoster: '/assets/film.webp',
    filmCaptionEn: '',
    filmCaptionFa: '',
    filmTitle: t('A study in common ground', 'مطالعه‌ای درباره زمین مشترک'),
    filmLead: t(
      'Concept film · a silent architectural study for the site preview.',
      'فیلم مفهومی · مطالعه‌ای تصویری و بی‌کلام برای نسخه پیش‌نمایش.',
    ),
    filmTranscript: t(
      'The film moves through a courtyard with a reflecting pool, a terraced landscape, and an earthen passage opening to a tree.',
      'فیلم، حیاطی با حوض بازتابنده، منظری پلکانی و گذرگاهی خاکی رو به یک درخت را نشان می‌دهد.',
    ),
  },
  pages: [
    page(
      'project',
      t('About the project', 'درباره پروژه'),
      t('A shared landscape begins with the everyday.', 'منظر مشترک از زندگی روزمره آغاز می‌شود.'),
      t(
        'Where do people pause, meet, and feel that they belong? This design study explores how the spaces between buildings can become part of the civic life of a place.\n\nThe concept starts with familiar elements of a southern Iranian landscape: a shaded threshold, earth walls, water and open ground. These are starting points for thinking about comfort, access and care.\n\nThe current project narrative and images are illustrative. The organizer can publish the approved background, objectives and site material here.',
        'مردم کجا مکث می‌کنند، یکدیگر را می‌بینند و احساس تعلق دارند؟ این مطالعه بررسی می‌کند که چگونه فضاهای میان ساختمان‌ها می‌توانند بخشی از زندگی جمعی یک مکان شوند.\n\nاین ایده از عناصر آشنای منظر جنوب ایران آغاز می‌شود: آستانه‌ای سایه‌دار، دیوارهای خاکی، آب و زمینی باز. این عناصر نقطه شروعی برای اندیشیدن به آسایش، دسترسی و مراقبت هستند.\n\nروایت و تصاویر این نسخه جنبه نمونه دارند. برگزارکننده می‌تواند پیشینه، اهداف و اطلاعات تأییدشده پروژه را در اینجا منتشر کند.',
      ),
      '/assets/civic-site.webp',
    ),
    page(
      'terms',
      t('Account terms', 'شرایط استفاده از حساب'),
      t(
        'Read the terms for using the competition portal.',
        'شرایط استفاده از سامانه مسابقه را مطالعه کنید.',
      ),
      t(
        'Use the participant portal to save your project details, upload documents, and confirm a submission. Keep your password private and only upload material you are entitled to share. Contact the competition office if you need help with an entry.\n\nIn the website preview, use sample information and files. Referring to these account terms does not determine eligibility for the competition. Check the published call for official entry rules.',
        'از پنل شرکت‌کنندگان برای ذخیره اطلاعات پروژه، بارگذاری مدارک و تأیید ارسال اثر استفاده کنید. گذرواژه خود را محرمانه نگه دارید و فقط فایل‌هایی را بارگذاری کنید که مجاز به اشتراک‌گذاری آن‌ها هستید. برای دریافت کمک درباره اثر ارسالی با دبیرخانه تماس بگیرید.\n\nدر پیش‌نمایش سایت از اطلاعات و فایل‌های نمونه استفاده کنید. شرایط رسمی شرکت در مسابقه را در فراخوان منتشرشده بررسی کنید.',
      ),
    ),
    page(
      'competition',
      t('About the competition', 'درباره مسابقه'),
      t('An invitation to design for everyday public life.', 'دعوتی برای طراحی زندگی جمعی روزمره.'),
      t(
        'This preview presents a competition format for architecture, landscape and public space. The design question is how a shared landscape can welcome different people through climate-aware design, thoughtful access and a strong relationship to place.\n\nWhen the call is published, use the guidelines to check eligibility and required files, the site page to review technical material, and the participation page to manage your entry. The timeline will carry the official dates.',
        'این پیش‌نمایش قالب مسابقه‌ای برای معماری، منظر و فضای عمومی را معرفی می‌کند. پرسش طراحی این است که چگونه یک منظر مشترک، با توجه به اقلیم، دسترسی و پیوند با مکان، می‌تواند پذیرای افراد مختلف باشد.\n\nپس از انتشار فراخوان، شرایط و مدارک لازم را در راهنما، اطلاعات فنی را در صفحه سایت و مراحل ثبت اثر را در بخش شرکت در مسابقه دنبال کنید. تاریخ‌های رسمی در گاه‌شمار منتشر می‌شوند.',
      ),
      '/assets/material.webp',
    ),
    page(
      'organizers',
      t('Organizers & partners', 'برگزارکنندگان و همکاران'),
      t('The organizations behind the competition.', 'سازمان‌های مسئول برگزاری مسابقه.'),
      t(
        'Organizer names, logos and contact roles will appear here once they have been approved for publication. In the meantime, the contact form can receive a test inquiry in this preview.',
        'نام، نشان و نقش ارتباطی سازمان‌ها پس از تأیید برای انتشار در این بخش درج می‌شود. در حال حاضر می‌توانید از طریق فرم تماس، پیام آزمایشی ارسال کنید.',
      ),
    ),
    page(
      'guidelines',
      t('Call & guidelines', 'فراخوان و راهنما'),
      t('Start here before preparing an entry.', 'پیش از آماده‌سازی اثر از اینجا شروع کنید.'),
      t(
        'The official call has not been published in this preview. The final guidelines will specify who can enter, how a team registers, what to submit, and how the evaluation is conducted.\n\nThe preparation worksheet below is an example of how downloads will be provided. Consult the approved call when it is published before preparing a competition entry.',
        'فراخوان رسمی در این پیش‌نمایش منتشر نشده است. راهنمای نهایی مشخص می‌کند چه کسانی می‌توانند شرکت کنند، تیم چگونه ثبت‌نام می‌کند، چه مدارکی لازم است و ارزیابی چگونه انجام می‌شود.\n\nکاربرگ آماده‌سازی پایین صفحه نمونه‌ای از دسترسی به فایل‌هاست. پیش از آماده‌سازی اثر، پس از انتشار فراخوان تأییدشده آن را مطالعه کنید.',
      ),
    ),
    page(
      'site',
      t('Competition site', 'سایت مسابقه'),
      t('Read the landscape before drawing a line.', 'پیش از نخستین خط، منظر را بخوانید.'),
      t(
        'The imagery is a conceptual study of a dry landscape, shaded passages and gathering spaces. It does not identify a confirmed project boundary.\n\nApproved surveys, site plans, location details and geographic information will be published here and in the resources library when available.',
        'تصاویر، مطالعه‌ای مفهومی درباره منظر خشک، گذرگاه‌های سایه‌دار و فضاهای گردهمایی هستند و مرز قطعی پروژه را نشان نمی‌دهند.\n\nنقشه‌برداری، پلان، اطلاعات مکانی و جغرافیایی پس از تأیید در این صفحه و کتابخانه منابع منتشر می‌شوند.',
      ),
      '/assets/site.webp',
    ),
    page(
      'jury',
      t('Jury', 'هیئت داوران'),
      t('Meet the people who will review the entries.', 'با ارزیابان آثار آشنا شوید.'),
      t(
        'The jury announcement is pending. Published profiles will include each juror’s role, biography, academic background and professional experience.',
        'معرفی هیئت داوران در انتظار اعلام رسمی است. در هر معرفی، سمت، شرح حال، پیشینه تحصیلی و تجربه حرفه‌ای داور درج خواهد شد.',
      ),
      '/assets/material.webp',
    ),
    page(
      'criteria',
      t('Judging criteria', 'معیارهای داوری'),
      t('Understand what the evaluation will consider.', 'با موضوعات مورد توجه در ارزیابی آشنا شوید.'),
      t(
        'These example topics show how criteria can be presented. Official criteria and any scoring weights will be published with the approved competition brief.',
        'موضوعات نمونه نشان می‌دهند معیارها چگونه ارائه می‌شوند. معیارهای رسمی و وزن‌های احتمالی همراه با فراخوان تأییدشده منتشر خواهند شد.',
      ),
    ),
    page(
      'timeline',
      t('Awards & timeline', 'جوایز و گاه‌شمار'),
      t('The competition calendar and prize announcement.', 'تقویم مسابقه و اعلام جوایز.'),
      t(
        'The organizer will publish the confirmed schedule and award categories here. Refer to the live dates on this page before registering or submitting.',
        'برگزارکننده زمان‌بندی و دسته‌بندی جوایز تأییدشده را در اینجا منتشر می‌کند. پیش از ثبت‌نام یا ارسال اثر، تاریخ‌های به‌روز این صفحه را بررسی کنید.',
      ),
    ),
    page(
      'resources',
      t('Resources & downloads', 'منابع و دریافت فایل‌ها'),
      t(
        'Keep briefs, drawings and supporting material close at hand.',
        'به راهنماها، نقشه‌ها و مدارک پشتیبان دسترسی داشته باشید.',
      ),
      t(
        'Download documents by category. Read the file description and update date before using it for an entry.',
        'فایل‌ها را بر اساس دسته دریافت کنید. پیش از استفاده در تهیه اثر، شرح فایل و تاریخ به‌روزرسانی را بررسی کنید.',
      ),
    ),
    page(
      'faq',
      t('Frequently asked questions', 'پرسش‌های متداول'),
      t(
        'Find guidance before contacting the competition team.',
        'پیش از تماس با دبیرخانه، پاسخ پرسش خود را پیدا کنید.',
      ),
      t('', ''),
    ),
    page(
      'news',
      t('News & updates', 'اخبار و اطلاعیه‌ها'),
      t(
        'Follow the latest changes to the site, call and calendar.',
        'تازه‌ترین تغییرات سایت، فراخوان و تقویم را دنبال کنید.',
      ),
      t('', ''),
    ),
    page(
      'participate',
      t('Registration & submission', 'ثبت‌نام و ارسال اثر'),
      t(
        'Manage your details, files and receipt in one place.',
        'اطلاعات، فایل‌ها و رسید خود را در یک جا مدیریت کنید.',
      ),
      t('', ''),
    ),
    page(
      'contact',
      t('Contact', 'تماس با ما'),
      t('Send a question to the competition team.', 'پرسش خود را برای تیم مسابقه بفرستید.'),
      t(
        'Check the FAQ for guidance on entry preparation and files. Include enough context to identify your question, and keep private documents in the submission area.',
        'برای راهنمایی درباره آماده‌سازی و فایل‌ها، پرسش‌های متداول را بررسی کنید. موضوع پرسش را روشن توضیح دهید و مدارک خصوصی را در بخش ارسال اثر نگه دارید.',
      ),
    ),
  ],
  history: history.map(({ year, name, description, images }) => ({
    year: String(year), title: name, body: description,
    imageStart: year === 1400 ? '' : images[0],
    image: year === 1400 ? '/assets/history-open-site-1400.webp' : '/assets/history-square-' + year + '.webp',
    imageEnd: year === 1400 ? '' : images[2],
    illustrative: true,
  })),
  home: [
    ['facts', 'Competition information', 'اطلاعات مسابقه'],
    ['countdown', 'Until the submission deadline', 'تا پایان مهلت ارسال آثار'],
    ['quick', 'Explore the competition', 'آشنایی با مسابقه'],
    ['project', 'A place to come together.', 'جایی برای باهم‌بودن.'],
    ['context', 'From the bazaar to the civic square', 'از بازار تا میدان شهر',
      'A series of architectural studies traces changes in street edges, materials, and places to gather.',
      'این مجموعه مطالعات معماری، دگرگونی جداره خیابان‌ها، مصالح و فضاهای گردهمایی را دنبال می‌کند.'],
    ['competition', 'The competition', 'مسابقه'],
    ['site', 'Read the landscape', 'خواندن منظر'],
    ['invitation', 'Your idea, the future of Iranian cities', 'ایده شما، آینده شهرهای ایران',
      'Bring a design idea that begins with the way people use the city.',
      'ایده‌ای ارائه کنید که از شیوه زندگی مردم در شهر آغاز شود.'],
    ['video', 'Introductory video', 'فیلم معرفی'],
    ['timeline', 'Competition timeline', 'گاه‌شمار مسابقه'],
    ['jury', 'Jury', 'هیئت داوران'],
    ['organizers', 'Organizers & partners', 'برگزارکنندگان و همکاران'],
    ['criteria', 'Judging criteria', 'معیارهای داوری'],
    ['awards', 'Awards & prizes', 'جوایز مسابقه'],
    ['process', 'How to participate', 'مراحل شرکت در مسابقه'],
    ['news', 'News & updates', 'اخبار و اطلاعیه‌ها'],
    ['faq', 'Frequently asked questions', 'پرسش‌های متداول'],
    ['closing', 'Take part in the competition', 'در مسابقه شرکت کنید',
      'Start with the brief and develop your response to the design challenge.',
      'با مطالعه فراخوان آغاز کنید و پاسخ خود را به مسئله طراحی شکل دهید.'],
    ['resources', 'Resources', 'منابع'],
  ].map(([key, en, fa, bodyEn = '', bodyFa = '']) => ({ key, title: t(en, fa), body: t(bodyEn, bodyFa), enabled: true })),
  jury: [],
  organizers: [],
  gallery: [
    {
      pageKey: 'site',
      image: '/assets/civic-site.webp',
      title: t('Concept landscape study', 'مطالعه مفهومی منظر'),
      alt: t(
        'Terraces and a water channel in an arid mountain landscape',
        'تراس‌ها و آبراهه در منظر خشک کوهستانی',
      ),
    },
    {
      pageKey: 'site',
      image: '/assets/material.webp',
      title: t('Concept material study', 'مطالعه مفهومی مصالح'),
      alt: t('Earthen walls and a shaded colonnade', 'دیوارهای خاکی و رواقی سایه‌دار'),
    },
  ],
  entryFields: [],
  dates: [
    { title: t('Jury evaluation', 'ارزیابی هیئت داوران'), body: t('', ''), date: '' },
    { title: t('Results announcement', 'اعلام نتایج'), body: t('', ''), date: '' },
  ],
  awards: [],
  criteria: [
    {
      title: t('Relationship to place', 'پیوند با مکان'),
      body: t(
        'How a proposal reads the landscape, its climate and the ways people use it.',
        'خوانش طرح از منظر، اقلیم و شیوه استفاده مردم از آن.',
      ),
    },
    {
      title: t('Quality of public space', 'کیفیت فضای عمومی'),
      body: t(
        'How the design supports daily use, access and gathering.',
        'نقش طراحی در استفاده روزمره، دسترسی و گردهمایی.',
      ),
    },
    {
      title: t('Care through design', 'مراقبت از طریق طراحی'),
      body: t(
        'How material, planting and maintenance decisions support the design over time.',
        'تأثیر انتخاب مصالح، کاشت و نگهداری در دوام کیفیت طرح.',
      ),
    },
  ],
  news: [
    {
      title: t('Explore the competition preview', 'پیش‌نمایش مسابقه را ببینید'),
      lead: t(
        'The public pages, downloads and entry area are ready to explore.',
        'صفحات عمومی، دریافت فایل‌ها و بخش ارسال اثر برای بررسی آماده‌اند.',
      ),
      body: t(
        'This is a website preview with sample editorial material. The organizer can publish approved information, names, dates, and the official call through the content panel. The participation area accepts test entries in preview mode.',
        'این نسخه پیش‌نمایش وب‌سایت با محتوای نمونه است. برگزارکننده می‌تواند اطلاعات، نام‌ها، تاریخ‌ها و فراخوان تأییدشده را از پنل محتوا منتشر کند. بخش شرکت در مسابقه در حالت پیش‌نمایش، آثار آزمایشی را می‌پذیرد.',
      ),
      image: '/assets/material.webp',
      category: t('Website preview', 'پیش‌نمایش سایت'),
      date: '',
    },
  ],
  resources: [
    {
      title: t('Entry preparation worksheet', 'کاربرگ آماده‌سازی اثر'),
      body: t(
        'Sample checklist for organizing your ideas and files.',
        'فهرست نمونه برای سامان‌دهی ایده‌ها و فایل‌ها.',
      ),
      category: t('Preparation', 'آماده‌سازی'),
      file: '/assets/entry-worksheet.pdf',
      fileFa: '/assets/entry-worksheet-fa.pdf',
      date: '',
    },
  ],
  faq: [
    {
      title: t('Where will official dates be published?', 'تاریخ‌های رسمی کجا منتشر می‌شوند؟'),
      body: t(
        'Check Awards & Timeline for the schedule and News & Updates for changes.',
        'برای برنامه زمانی به جوایز و گاه‌شمار و برای تغییرات به اخبار و اطلاعیه‌ها مراجعه کنید.',
      ),
    },
    {
      title: t('How do I confirm that my entry was received?', 'از دریافت اثر خود چگونه مطلع می‌شوم؟'),
      body: t(
        'Sign in to Registration & Submission. A submitted entry has a receipt number, a recorded time and a status.',
        'وارد بخش ثبت‌نام و ارسال اثر شوید. اثر ارسال‌شده دارای شماره رسید، زمان ثبت و وضعیت است.',
      ),
    },
    {
      title: t('Where can I find site drawings and documents?', 'نقشه‌ها و مدارک سایت را کجا پیدا کنم؟'),
      body: t(
        'The Resources page groups published files by category. Official site drawings will appear there when available.',
        'صفحه منابع فایل‌های منتشرشده را بر اساس دسته نمایش می‌دهد. نقشه‌های رسمی سایت پس از انتشار در آنجا قرار می‌گیرند.',
      ),
    },
  ],
  requirements: [
    {
      title: t('Project document', 'مدرک پروژه'),
      body: t(
        'For this preview, upload an example PDF with no personal information.',
        'برای این پیش‌نمایش یک فایل PDF نمونه بدون اطلاعات شخصی بارگذاری کنید.',
      ),
      formats: 'pdf',
      limit: 10,
      required: true,
    },
  ],
};

export const navGroups = [
  ['', t('Home', 'خانه'), []],
  ['project', t('Project', 'درباره پروژه'), ['project', 'site']],
  [
    'competition',
    t('Competition', 'درباره مسابقه'),
    ['competition', 'guidelines', 'timeline', 'criteria', 'organizers'],
  ],
  ['jury', t('Jury', 'داوران'), []],
  ['resources', t('Resources', 'منابع'), []],
  ['news', t('News', 'اخبار'), []],
];

export const collections = {
  history: t('Historical periods', 'دوره‌های تاریخی'),
  jury: t('Jury', 'داوران'),
  organizers: t('Organizers', 'برگزارکنندگان'),
  dates: t('Schedule', 'زمان‌بندی'),
  awards: t('Awards', 'جوایز'),
  criteria: t('Criteria', 'معیارها'),
  news: t('News', 'اخبار'),
  resources: t('Resources', 'منابع'),
  faq: t('FAQ', 'پرسش‌ها'),
  requirements: t('Entry documents', 'مدارک ورود'),
  gallery: t('Page galleries', 'گالری صفحات'),
  entryFields: t('Entry form fields', 'فیلدهای فرم ارسال'),
};
