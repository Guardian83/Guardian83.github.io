# Competition website redesign and technical report

## 1. Current status and audit findings

The requested redesign depends on an audit of the existing implementation. The supplied workspace, `/home/odin/Documents/channels`, contains no application source, dependency manifests, migrations, tests, or assets. Its empty `.git` directory does not identify a usable checkout. The public Minab URL returned a DNS resolution error from the workspace. The web fetch also could not load it, and the in-app browser connection failed before navigation. These are access findings for this session. The public site's availability to other visitors is unverified.

| Audit area | Evidence available | What to verify once source access is available |
| --- | --- | --- |
| Frontend and reusable components | The supplied URL uses `/fa`. Live routes and rendered behavior are unverified. | Framework and versions, route and redirect inventory, locale handling, templates, UI components, media assets, and responsive baseline |
| Backend and database | No backend, schema, or migration files were available. | Runtime, database engine, migrations, indexes, data relationships, integrations, background jobs, and backup and restore process |
| Authentication and administration | No authentication code or admin environment was available. | Sign-in and recovery, existing user roles, server-enforced permissions, publishing workflow, media handling, and audit history |
| Registration and submission | A media partner reports that the reference competition publishes eligibility and entry requirements. The actual workflow is unverified. | Entry forms, team handling, upload constraints, deadlines, receipts, status transitions, staff review, and historical submissions |
| Bugs and missing features | Code defects, coverage gaps, and existing feature gaps remain unverified. | Run the application and its tests against a sanitized staging dataset. Reproduce key journeys on desktop and mobile, then map every requested feature to what can be reused or needs development. |

The Minab competition's media partner reports receiving its official brief and follow-up pack. The coverage organizes information around the call, site and design program, jury, evaluation criteria, prizes, dates, and submission requirements. It also mentions anonymous evaluation and separate deliverables for design boards, a rendering, and a design statement. Those details suggest putting entry instructions beside their supporting downloads and keeping the deadline and schedule update visible. Treat the media coverage as secondary evidence and verify any contest rules against the organizer's current brief before publishing or enforcing them. [AKI competition announcement](https://www.aki.com.cn/news/detail/37?l=en) · [AKI follow-up based on the organizer's brief](https://www.aki.com.cn/news/detail/45?l=en)

The audit can resume with a read-only checkout or source archive containing the frontend and backend, schema or migrations, and setup instructions. Approved competition rules and a sanitized staging environment would allow the audit to verify admin permissions, registration and release readiness. Production credentials and participant files are unnecessary for the initial review.

## 2. Information architecture

Use the competition name as the home link. Give the primary navigation four groups: **Project**, **Competition**, **Resources**, and **News**. Keep the current participation action and the language selector visible beside them. Use the same grouping inside the mobile menu and place Contact in the footer and relevant support links. These labels and paths are provisional. Map them against current routes before introducing redirects.

| Location | Pages and priority content |
| --- | --- |
| Home | Competition identity, current status, key dates, prize summary, and actions for participation and guidelines. Follow with short project and competition introductions, a compact timeline, video, selected jury and organizers, the latest news, and essential downloads. Use links to full profiles, archives, and technical material. |
| Project | **About the Project** covers background, objectives, vision, mission, and media. **Competition Site** brings together the location, map and text directions, site specifications, photographs, supporting documents, and relevant video. |
| Competition | **About the Competition**, **Call & Guidelines**, **Awards & Timeline**, **Jury**, **Judging Criteria**, and **Organizers & Partners**. Guidelines open with eligibility, deadlines, submission requirements, and the official download. Jury profiles include biography, education, and professional experience. The criteria page shows scores or weights only when published. |
| Resources | **Resources & Downloads** groups guidelines, PDFs, images, ZIP archives, drawings, and video by category. Show format, file size, description and update date where available. **FAQ** uses accessible accordion controls and links to the relevant rule or resource. |
| News | **News & Updates** index and article pages with featured image, summary, full article, publish date, and categories. Give deadline or rule changes a visible link back to the affected guidance. |
| Participation | **Registration**, **Project Submission**, and **Submission Status**. The public action follows the relevant competition dates. Private screens keep completed registrations and receipts accessible after the relevant deadline. |
| Contact and footer | **Contact Us** with published email, phone, address, a form and a map where useful. Footer includes navigation, official social links, and language selection. |

### Main journeys

- **Understand the opportunity.** Home → project or competition overview → site and technical material.
- **Decide whether to enter.** Home → guidelines → eligibility and dates → registration.
- **Prepare and submit.** Participant area → requirements and downloads → project details and files → review and confirmation → status.
- **Follow a change.** Home or News → dated announcement → updated schedule, guidance, or file.
- **Publish an update.** CMS → edit the relevant record once → preview both languages → publish and verify the corresponding public pages.

## 3. Provisional design system

The proposed direction uses a large, approved photograph of the actual site. Follow it with a compact facts band and a page rhythm that alternates photographs, reading sections, and structured lists. Confirm the subject, visual identity, and media rights before finalizing the design. This palette and typography are proposals pending comparison with the organizer's assets and the existing implementation.

| Element | Proposed system |
| --- | --- |
| Color | Warm paper `#F7F4ED`, ink `#242822`, deep olive `#37443A` for the main action and occasional dark sections, and muted border `#D3CDC1`. Add accessible semantic colors for status and errors. |
| Typography | Vazirmatn for Persian. Instrument Serif for English display headings and Source Sans 3 for English body and UI. Start with 16–18 px body and 40–76 px responsive display type, tuned separately by language. Load only required font subsets and weights. |
| Spacing and grid | Use a 4 px base with 8, 12, 16, 24, 32, 48, 64, and 96 px steps. Use logical inline margins and separate a readable text measure from the wider image grid. Start at one column, introduce a wider grid at 768 px, and expand navigation and section layouts around 1100 px when the content fits. |
| Buttons and navigation | One solid primary action, outlined secondary actions, and text links with visible hover and focus states. Use 44 px touch areas where possible. Mobile navigation opens with a labeled control and returns focus on close. |
| Cards and sections | Use consistent portrait crops for jury and image-led news previews. Use lists for timelines and resources, a compact table or stacked layout for weighted criteria, and a single readable column for long rules and articles. |
| Inputs and feedback | Persistent labels, required-field indicators, descriptions beside upload controls, keyboard-operable inputs, an error summary with links to fields, and file-level progress and recovery. |
| Icons and motion | A small, consistent set for actions such as download, external links, and navigation. Mirror directional icons where appropriate. Keep interaction transitions around 150–200 ms and respect reduced motion. |

The homepage should answer three questions on the first screen: what the competition is, whether visitors can participate now, and where to read the rules. Place prizes and dates in the next band. Use one reusable editorial layout for long content, a distinct layout for people and organizations, and a task-focused layout for registration and submissions. Evaluate keyboard access, focus visibility, contrast, zoom, touch targets, video captions, and form errors against WCAG 2.2 AA. [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/)

### Bilingual behavior

Keep each item connected to its translations by a stable identifier. Use localized routes and slugs, root-level `lang` and `dir`, and CSS logical properties. The language switch links to the same translated page or article when available. Preserve form progress on a locale change by reading the same authorized draft. Give visitors an explicit unavailable-translation state when needed. Use Persian digits and the Persian calendar for Persian-facing dates, and Gregorian formatting for English. Store a single authoritative instant plus the organizer’s event timezone for competition deadlines. Apply bidirectional isolation where Persian text mixes with emails, file names, or receipt identifiers. Localize SEO titles, descriptions, Open Graph images, sitemap entries, alt text, captions, notifications, and validation copy.

## 4. Recommended architecture and backend work

Keep the existing frontend, backend, database, and authentication where the audit shows they can support the release. Organize changes around public pages, content administration, and a private participant area. Keep entry-state and access rules on the server so that the website, CMS, and any future judging interface can share the same decisions.

- **Content and data.** Map existing records to pages, localized content, typed sections, competition settings, deadlines, awards, criteria, profiles, articles, FAQs, and assets. Reuse models where possible. Preserve stable IDs, submission histories, existing file references, and inbound links. Dry-run schema and data changes on a sanitized copy and verify record counts, file references, and critical URLs before release.
- **Authentication and API.** Reuse the current account and recovery flows where adequate. Enforce server-side ownership and authorization on every private operation. Give content editors, publishers, and entry staff only their required permissions. Apply CSRF protection as appropriate to the existing session model, rate limits, database constraints, input validation, and safe rendering of editor content. Record security and administrative events without exposing passwords, access tokens, or entry contents in logs.
- **Files.** Keep public resources and private submissions in separate access scopes. Validate approved sizes and types using server-side checks, quarantine uploads pending any configured malware review, retain uploaded files under non-guessable storage identifiers, and authorize private downloads on each request. Link files to finalized entries only after checking ownership, validation status, and completeness.
- **Contact and notifications.** Route contact messages to the confirmed inbox with abuse protection and approval on retention. Validate localized delivery templates and make delivery failures visible to staff. Persist submission receipts so a notification failure leaves a reliable confirmation in the participant area.
- **Operations.** Verify staging parity and deployment permissions. Back up the database and referenced assets, rehearse a restore, and agree on recovery targets with the operator. Monitor failed uploads, delivery failures, private-storage errors, and deadline traffic. Keep migrations and deployment rollback procedures compatible with data written during rollout.

## 5. CMS implementation

Use the existing CMS if it can provide reliable localization, permission checks, and structured records. Configure editors around the collections they manage and show a contextual preview of changes before publication. Keep the homepage separate from generic pages so frequently edited information remains easy to find.

| CMS area | Required controls |
| --- | --- |
| Pages and homepage | Create, edit, publish, and remove pages. Edit translated headings, body, images, metadata, and slugs. Manage typed sections, order, and visibility. Control hero image, title, video, buttons, and featured content through labeled fields. Warn about broken references before page removal. |
| Competition | Edit overview, status, deadlines, awards and award categories, rules, published criteria with optional weights, and featured guidelines. Draw status and dates from one authoritative record across the home, timeline, guidelines, and participant pages. |
| Jury and organizers | Manage names, localized biographies and backgrounds, photos, titles, organizer descriptions, roles, logos, external links, ordering, and visibility. |
| News and FAQs | Edit, categorize, publish, and unpublish translated articles. Edit or remove FAQ entries and change display order. |
| Documents and media | Upload and replace resources, edit descriptions and categories, manage file type and upload date, handle replacement links, and support safe removal. Manage images, alt text, posters, introductory videos, captions, and cloud links. |
| Publishing and SEO | Show translation completeness and localized preview. Use publish permissions and an edit history where the existing CMS supports it. Manage canonical slugs, redirects for changed URLs, titles, meta descriptions, and Open Graph images. |

An administrator should be able to publish a bilingual announcement, replace a guidelines file, reorder homepage sections, change a deadline, and switch the introductory video source using the CMS alone. Verify these tasks in staging with an editor account and a publisher account. Include an operator handover covering publication, file replacement, translations, and entry support.

## 6. Introductory video

Expose an administrator-selectable source with localized title, poster, optional language-specific video, captions and transcript, and a preview. Support Vimeo from a validated link, approved external embeds or direct playable HTTPS URLs, and cloud-hosted playback from the approved storage/CDN. Enable uploads through the existing media pipeline if it supports file validation, storage quotas, and playback delivery. A direct upload can go to managed object storage where the infrastructure supports it.

Render the selected source inside a responsive player with no autoplay, a visible fallback link, and clear copy when playback fails. Validate provider and URL format and constrain embeds to approved origins. Confirm that the selected Vimeo owner's embedding settings permit playback on staging and production. Test player access on mobile and from audience-relevant networks before choosing the primary host. [Vimeo embed instructions](https://help.vimeo.com/hc/en-us/articles/12426259908881-How-to-embed-my-video/)

## 7. Registration and submission proposal

**Confirmed scope** is participant registration, participant and project details, required documents, file uploads, confirmation, and status. **Proposed workflow** below needs to be reconciled with the current workflow and approved rules.

1. **Check eligibility.** Show the rules, dates and timezone, required documents, and contact route before asking for participant information.
2. **Register.** Reuse the existing account or registration mechanism where appropriate. Capture approved participant and contact details, apply the confirmed eligibility and team rules, and show a registration confirmation.
3. **Prepare the entry.** Use a labeled checklist for project information and each required file. Save authorized drafts and show upload progress, accepted types and limits, current verification state, and actionable error messages.
4. **Review and submit.** Show the summary and applicable declarations. At final confirmation, validate access, deadlines, and file state on the server. Make repeated confirmations safe so retries create one receipt and one finalized entry. Apply the approved replacement policy and show it before final submission.
5. **Track the entry.** Show the recorded submission time, reference, status, and any allowed next action. Staff see only entries and personal data their role permits. Keep entrant identity separate from the review materials if blind judging applies.

Confirm the existing account method, team and entry limits, required fields and declarations, accepted formats and per-file limits, deadline timezone and edit policy, anonymity rules, staff review, status vocabulary, confirmation channel, retention, and expected traffic. Also confirm how to handle uploads that start before a deadline and finish after it. Use the organizer’s approved rules and verify them against the incumbent process before implementing validation or changing existing records.

## 8. Testing, deployment, and risks

| Verification area | Release checks |
| --- | --- |
| Pages and mobile | Visit every public route in both languages on mobile, tablet, and desktop. Check direct links, navigation, locale switching, direction, mixed-script text, date formatting, and old URL redirects. |
| Forms and uploads | Complete registration, contact, and submission in both languages. Test interrupted and rejected files, expired sessions, retry and duplicate confirmation, private file access, and deadline boundaries with a controlled clock. Verify translated receipts and valid post-deadline read access. |
| CMS and media | Exercise CRUD, reordering, translation visibility, publishing and permissions. Download current and replaced resources. Test responsive playback with the chosen sources and a blocked-player fallback. |
| Accessibility and performance | Use keyboard and screen-reader walkthroughs, contrast and focus checks, mobile browser checks, responsive images, performance profiling over mobile network conditions, and load tests against agreed submission peaks. |
| Release and recovery | Verify migration and redirects against staging, review logs for sensitive data, test backup restoration and rollback, verify role restrictions and private asset access, and run production smoke checks with controlled test data. |

The largest risks are unknown legacy dependencies, existing data that may require migration, hard deadline traffic, exposure of private entries or identity data, and incomplete bilingual content. Confirm the source and schema early, rehearse migrations, test capacity against expected peak demand, and check matching translations for rules and deadlines before publishing. Approved imagery and video reachability affect the design and launch schedule. Preserve authoritative versions of rules and entry requirements when they are amended during an active competition.

## 9. Optional online judging proposal

Keep public jury profiles independent of login permissions. Plan stable entry identifiers, private file access, and an auditable submission state for the initial release. If judging is approved later, add role-scoped jury accounts, assignment-based entry access, a review view for eligible submissions, versioned criteria and scoring, private comments, saved drafts, final score aggregation, and a staff-controlled review and locking process.

The optional estimate assumes one judging round, a fixed scoring model, manual assignments, and reuse of the initial release's authentication and private file storage. Confirm anonymity, conflicts and recusals, moderation, tie rules, rounding, judge access after evaluation, exports, and result publication separately. Multiple rounds or complex deliberation would change the estimate.

| Optional judging work | Working days |
| --- | ---: |
| Confirm scoring rules and judging workflow | 2–3 |
| Jury access, assignments, and private review view | 3–5 |
| Evaluation drafts, comments, scoring, and finalization | 4–7 |
| Administration, permission checks, and acceptance testing | 3–5 |
| **Optional judging total** | **12–20** |

## 10. Initial-release estimate

These are provisional person-working days. The estimate assumes a maintainable existing stack, usable authentication and hosting, a single competition and participant workflow, and organizer-supplied bilingual copy, source documents, photography, and footage. The frontend estimate covers the public site. CMS and participant estimates cover their respective interfaces and workflows. Backend covers shared services and migration support. Re-estimate after inspecting the source, rules, and deployment environment. Parallel work can reduce elapsed time. Translation, asset production, client review, and infrastructure procurement are outside the effort figures.

| Workstream | Working days |
| --- | ---: |
| Existing project audit and implementation scope | 2–4 |
| Website UI/UX redesign, information architecture, and design system | 5–8 |
| Responsive bilingual frontend development across the sitemap | 9–15 |
| Shared backend, storage and media integration, and migration support | 5–9 |
| CMS development, localization, and publishing | 7–12 |
| Registration and project submission system | 8–14 |
| Testing, deployment, and operator handover | 5–8 |
| **Initial-release total** | **41–70** |

Initial-release scope comes from the project brief. The implementation sequence is source audit, information architecture and design, public frontend and CMS, confirmed registration and submission flow, and staging verification before deployment. Online judging is an optional release with its own approval and estimate. Direct video upload depends on infrastructure support. Website implementation and verification are pending source access.
