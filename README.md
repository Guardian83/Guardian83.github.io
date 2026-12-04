# Architectural Design Competition

This project is a Persian and English competition website and content studio. The supplied identity, copy, imagery, and entry worksheet are replaceable preview material. The initial official dates, prizes, and host organizations are unset.

## Run locally

Requires Node.js 24 or newer. The application uses Node's built-in HTTP server, test runner, and SQLite. There are no package dependencies.

```sh
npm install
npm start
```

Open [the English site](http://127.0.0.1:3000/en) or [the Persian site](http://127.0.0.1:3000/fa). The homepage and sign-up use preview mode on a new database. Use sample information in preview submissions and contact messages.

### Set up an administrator

From Bash in the project directory, provision an administrator with a unique email and a password of at least 12 characters. The password is read through standard input.

```bash
read -rsp 'Admin password: ' competition_admin_password
printf '\n'
printf '%s' "$competition_admin_password" | npm run admin -- admin@example.test
unset competition_admin_password
```

Sign in at [English admin](http://127.0.0.1:3000/admin/en) or [Persian admin](http://127.0.0.1:3000/admin/fa). Repeat the command with the same email to replace its password and invalidate its active sessions.

## Manage the competition

- **Site settings** covers the name, contact details, homepage hero, primary actions, awards summary, official time windows, and introductory video. Enter gate times in UTC. The public display uses the selected event timezone.
- **Homepage and pages** control section visibility and order, featured items, published copy, imagery, localized metadata, and new content pages. Open an existing page in the CMS to preview its saved draft. Use **Page galleries** to attach captioned images to a page. Translation fields appear side-by-side on wider screens.
- **Competition content** includes jury, organizations, schedule, awards, criteria, articles, resources, FAQs, and entry document rules. Draft records stay out of public pages.
- **Media library** accepts raster images, documents, WebVTT captions, and MP4 or WebM videos. Use a Vimeo link, a playable hosted URL, the direct upload option, or an external watch link. Configure language-specific captions separately.
- **Submissions and contact inbox** show received entries and messages. Staff can open finalized entry files and update entry status. Participants can save drafts, review progress, and return to retrieve their original receipt. **Entry form fields** adds optional or required bilingual text fields. Configure team information separately in **Site settings**.

To open real registration, replace preview copy and assets with approved materials, configure the required document slots and both date windows, turn off preview mode, and choose **Use official dates**. Preview accounts and submissions stay in their own database realm. The contact form stores messages in the admin inbox. It has no outbound email requirement.

## Operation

`COMPETITION_DB` and `COMPETITION_UPLOADS` default to `data/competition.sqlite` and `data/uploads`. Put both on persistent storage. Back up the database using a SQLite-aware method and retain its corresponding uploads. `HOST` and `PORT` default to `127.0.0.1` and `3000`.

For deployment, run behind an HTTPS reverse proxy. Set `NODE_ENV=production` and `PUBLIC_ORIGIN` to the HTTPS origin without a trailing slash. This enables secure cookies, HSTS, canonical URLs, and language alternates. The web server or gateway should enforce the site's chosen traffic limits as well. If a reverse proxy shares a single backend peer IP, tune traffic handling at that trusted proxy before opening entry. The current file validation checks size, extension and file signature. Add malware scanning and agree on participant data retention with the organizer before accepting real entries. Participants can sign in with their email or mobile number. There are separate registration and login routes. Existing participants can keep signing in with their email. The account terms in the CMS carry the text shown at registration.

### Password recovery

Set `RESEND_API_KEY` and `RESET_FROM_EMAIL` to an API key and verified sender address. `PUBLIC_ORIGIN` is the canonical HTTPS origin used to construct password links. The mail provider is called only after a recovery request. Without those settings, the recovery page directs participants to the competition office. Recovery links expire after 30 minutes and a successful password reset ends the account's existing sessions. [Resend email API](https://resend.com/docs/api-reference/emails/send-email)

```sh
npm test
```

The tests exercise the production request handler using real SQLite and file storage in temporary directories. Browser rendering and playback depend on the target browser environment.

## Homepage countdown

Edit **Submissions close (UTC)** under CMS **Site settings → Competition availability**. The homepage timer uses that same deadline as submissions. The timer shows an announcement state until a date is set and stops at zero when entries close. Homepage copy and visibility remain editable, including bilingual titles and descriptions for the four quick links. GitHub Pages builds the public preview from bundled data. Live CMS changes apply on the hosted Node.js app.

## Editorial homepage and Iranian cities hero

- Use **Site settings → Homepage hero** to change the bilingual historical headline and introduction. Use **Historical periods** to edit each Solar Hijri year, its bilingual captions, and the focal and optional side images. Published periods appear chronologically.
- Use **Homepage** to edit section copy and visibility. Use **Pages** and **Page galleries** for the project, competition and site. The site gallery displays thumbnails when several images are published. Add geographic information in the site page and the map link in **Site settings**.
- Use **Resources** to publish downloads in both languages and mark the official brief for the invitation buttons. Before a brief is published, these buttons open Call & guidelines. Eligibility and a total prize fund can be added under **Site settings**. Enter individual awards in **Awards**, and use **Schedule** and **Site settings → Competition availability** for dates.

Native scrolling reveals, transforms and crossfades the scenes in both directions. Reduced-motion mode displays the entire written chronology without pinning. The focal assets in `public/assets/history-square-*.webp` are six views of an imagined civic square. They were created with the built-in ImageGen tool from one aligned contact sheet showing an earthen bazaar gateway, brick municipal arch, concrete portico, tiled arcade, glass-and-stone colonnade, and contemporary terraced civic building. Each view shares the same camera and mountain backdrop. Both these views and the accompanying city images are illustrations.

## Browser screenshots

The **Browser layout checks** workflow visits the public pages and separate login and registration pages in Persian and English at desktop, tablet, and mobile widths. It captures full-page screenshots and uploads them as the `competition-page-screenshots` artifact. The run also exercises the mobile menu, FAQ, participant registration, and the forward and reverse historical hero, saving snapshots from its opening, middle, and final periods. [Playwright CI setup](https://playwright.dev/docs/ci)

To create the same screenshots locally with a Chromium-capable environment:

```sh
npm install --no-save --package-lock=false playwright@1.58.2
npx playwright install chromium
node scripts/capture-browser.js
```

The screenshots go into `dist/browser-screenshots`. The script starts its own test instance using a temporary SQLite database.

## Art direction and asset provenance

The interface uses charcoal `#15191F`, navy `#1C232D`, gold `#DDA45F`, champagne `#E8C18D`, and ivory `#F5F1EB`. It pairs an editorial English serif with Lato and self-hosted Vazirmatn. Concept imagery was generated with the built-in ImageGen tool and encoded as WebP. The sample film is a silent 12-second montage made from those images. Font notices are in `public/fonts`.

| Image | Built-in ImageGen prompt |
| --- | --- |
| `public/assets/competition-masthead.webp` | Built-in ImageGen, using the supplied approved multi-page contact sheet as visual inspiration. Recreate only the panoramic architectural photograph behind the interior titles. Use the limestone pavilion on an Iranian mountain slope, rhythmic columns, amber glazing, a wide blue-grey sky, and an open valley on the right. No text or UI. |
| `public/assets/innovation-aerial.webp` | Built-in ImageGen, using the site and project panels in the supplied contact sheet as visual inspiration. Photograph a hypothetical innovation center site obliquely from above, with limestone architecture, olive-green foothills, planted terraces, and paths. No map overlays, labels, or UI. |
| `public/assets/innovation-hero.webp` | Built-in ImageGen, using the supplied approved screenshot as a reference. Recreate only the photographic plate: the same strongly cantilevered angular pale limestone innovation center with glowing golden glass faces on the left of a rugged tree-lined mountainside. Match the silhouette, long glass expanse, rocks, layered mountains, peach sunset and slate clouds. Keep the right half open as a valley and sky. No interface elements, text, logo, icon, overlay, or panels. |
| `public/assets/innovation-sketch.webp` | Built-in ImageGen, using the supplied approved screenshot as a reference. Recreate only the graphite perspective sketch from its lower right. Use fine construction lines and hatch strokes on ivory paper, with the angular structure cropped at the lower right and the left side fading toward bare paper. No interface or lettering. |
| `public/assets/civic-hero.webp` | Cinematic ultra-wide architectural photograph for the full-bleed homepage of a prestigious Iranian landscape architecture competition. A contemporary public memorial pavilion made of honed, dark basalt walls and staggered bronze-toned stone fins, with glowing copper-gold vertical light from a recessed entrance and warm interior reflecting in a calm shallow reflecting pool. A mood of restrained architectural excellence and contemplative civic life. Blue hour, charcoal and inky navy sky and shadows, touches of warm champagne light, premium international architecture editorial photography, faithful real scale and rich stone texture, a tiny distant silhouette only if needed for scale. Place the principal pavilion mostly in the center-right and foreground on the right, with indigo open sky and deep shadow in the left half for separate website text. Horizontal, 3:2 or wider, no words no signage no logos no overlay. |
| `public/assets/civic-site.webp` | Horizontal architecture magazine photograph, a modern Iranian civic landscape for an illustrative competition site study viewed from a raised walkway, stone terraces along still water and shades of desert shrubs under misty blue-grey mountains, early evening with thin warm copper lighting at the paths and a quietly dark charcoal pavilion. Soft champagne stone highlights, naturally composed believable architecture, balanced warm ivory and dark charcoal, no text, logo, or watermarks. |
| `public/assets/hero.webp` | Wide 3:2 cinematic editorial architectural photograph for a fictional Iranian landscape-architecture competition. Monumental warm rammed-earth walls defining a desert courtyard, a still pale blue-green reflecting pool crossing the foreground, a single native tree and a tiny human figure in the distance for scale, distant Zagros ridgeline. Calm dusk light, terracotta and rust on right balanced by deep aubergine rock shadows on left, muted lavender sky, architectural magazine photography, shot on film. Full scene carefully composed with the principal monumental wall and pool on the right, dark foreground on the left suitable for white text. No words, signs, logo or graphic overlays. |
| `public/assets/site.webp` | Landscape 3:2 editorial photograph, elevated view of a fictional public landscape in a warm southern Iranian desert valley, rammed earth terraces and long stone paths with sparse olive trees, a slim water channel and distant arid mountains. Late afternoon natural light, warm clay and muted mauve tones, believable architectural competition site study. No text, logo, graphics or watermark. |
| `public/assets/material.webp` | Landscape 3:2 editorial architecture photograph, detail of unfinished earthen architectural walls and rhythmic concrete columns, filtered sunlight and calm long shadows, bands of warm terracotta and dark plum; a few soft dry grasses. Minimal but rich textures, architectural journal photography for a competition process feature. No people, text, logo or watermark. |
| `public/assets/film.webp` | Landscape 3:2 cinematic architecture film still, looking through a long open passage of sand colored monolithic walls toward a single green tree and distant arid mountain, late afternoon sky, deep burgundy shadows and warm dusty brick surfaces, real texture, horizontal, no text or logo. |

## Publish the public preview on GitHub Pages

Push the source to [Guardian83/Guardian83.github.io](https://github.com/Guardian83/Guardian83.github.io). Under [Settings → Pages](https://github.com/Guardian83/Guardian83.github.io/settings/pages), set **Source** to **GitHub Actions**. The workflow runs on pushes to `main` and can also be started in the [Actions tab](https://github.com/Guardian83/Guardian83.github.io/actions). Once deployment succeeds, share [guardian83.github.io](https://guardian83.github.io/).

```sh
npm run build:pages
```

The workflow deploys only the generated `dist/pages` preview, which includes both languages, the public content, documents, and the sample video. CMS, sign-in, contact messages, and submissions use the separate Node.js application. If you have deployed that application on its own HTTPS host, set the repository Actions variable `COMPETITION_APP_URL` to its origin to add links to the participant portal and contact form.
