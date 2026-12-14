# USM Alger website demo

A French LTR club website with a connected editorial workflow: homepage, news,
fixtures/results, squad, history, honours, partners and a merchandise preview.
Arabic RTL and the independent store remain later scopes. Keep fictional content
and generated imagery identifiable until the club supplies approved material.

## Verified state and current feature

- The owner demonstrated local PostgreSQL `usma_dev` and Vercel Preview/Neon
  connectivity with two articles/two matches on 5 December 2026.
- Database foundation PR #2 is merged into `master`, the Production branch.
  The Production alias is https://usma-site.vercel.app. The owner demonstrated
  authenticated Production admin access and saved/published articles on 6 December 2026.
  The owner confirmed real Google login on the feature Preview on 5 December 2026.
- The owner chose ONE hosted Neon demonstration database (`neondb`) shared
  by Preview and Production. Local `usma_dev` stays separate. Deployment
  environment labels do not create separate databases. Do not provision a
  second hosted database for this demo without a new instruction.
- `feat/admin-news` replaces the public local-state admin simulation with
  Google-only admin access and persistent news. Only the single configured
  verified Google email may enter; there is no public registration or password login.
- PRs #3, #4 and #5 are merged, including Cloudinary news uploads, managed
  categories, ordered albums and the compact admin workspace. Their hosted
  migrations/grants and private configuration are described below.
- PR #6 is merged: protected fixture/result management connects
  public matches/homepage cards to PostgreSQL. It preserves the registered
  `feat/admin-news` Preview Google callback. The owner demonstrated a live-result
  record on 8 December. The next follow-up refines filters/detail design and adds
  a searchable LFP/LNFA club catalogue with local optimized crests.
- Homepage news, the paginated/category archive and article detail read published
  database records. Drafts, archived items and future publications are excluded.
  A pre-stream visibility check gives hidden article URLs a real HTTP 404.
- No owner database, OAuth account/client, secret, paid resource, Vercel environment
  variable or deployment-protection setting was changed by the implementation.
  The owner configured Google login privately and demonstrated Preview admin access.
  Final hosted acceptance remains an owner check after each Preview update.

## Presentation-ready admin cleanup · 11 December 2026

PR #11 is merged (`4dde997`). The owner applied its four reviewed news items and
archived the six old test articles. This follow-up separates active articles
from Archives, removes the dated preparation link, shared-demo notices and the
fictional article importer from the ordinary workspace. The retired import API
returns 410 and cannot recreate the eight fictional stories. Published and draft
owner articles remain editable; archived records have their own explicit view.

Player admin now uses the same reviewed local portraits as the public squad when
no verified Cloudinary portrait exists. Owner-uploaded portraits take precedence.
An existing local portrait is shown in the editor and is preserved when saving
without uploading another. Status filters separate current/published/draft/archive
records. No player is published automatically. The owner clarified that players
already published on the website must be retained, with only untouched extra LFP
drafts archived. The earlier import created drafts deliberately for review.

A compact **Nettoyer les anciens essais** action appears only while eligible
records remain. Its dialog lists exact archived test titles, hidden demo matches
and obsolete categories, and separately offers archiving untouched imported LFP
drafts. The authenticated server accepts only selected IDs with current versions,
recomputes eligibility inside a serializable transaction and refuses stale or
forged selections. Published players/matches/news, owner-edited imported drafts,
media assets and custom categories are excluded. The six known old test article
slugs must also still be archived and retain recognized test titles. Categories
are removed only when all associated records are selected archived tests; any
remaining legitimate article prevents category removal and rolls back that batch.
No Cloudinary file is deleted. Player archiving remains recoverable in Archives.
Old article and hidden demo-match deletion is permanent and is explicitly stated
in the dialog. Nothing runs automatically during build, deployment or page load.

Target for the optional cleanup: existing shared hosted Neon **neondb**, using the
current limited application permissions. No migration, role grant, private
configuration or additional dependency is required. Preview can review but cannot
apply cleanup; after the owner merges and Production is READY, open `/admin`,
choose the compact cleanup action, review the listed records and confirm once.
The action disappears after eligible records are cleared. A Google admin session
is required; a merged PR alone does not delete hosted records.

Black Bulls has a local 192px optimized transparent crest, cross-checked between
TheSportsDB and Global Sports Archive. Provenance and reserved trademark rights
are in `docs/data/clubs-sources.json`. Existing result cards resolve it by the
opponent name without rewriting stored scores. The Algerian catalogue remains
48 clubs, with the continental opponent listed separately. Navigation scrollbars
are dark and thin in desktop and mobile menus; focus and keyboard scrolling stay
available. No paid image/API request is introduced at runtime.

Verification: lint, TypeScript, the production build and 39 unit + 35 isolated database + 20 HTTP tests passed without skips. Desktop/390px/320px browser acceptance verified the actual cleanup dialog, cancel/Escape, current/archive filters, real portraits and crest. It compared every published player/news record and media count before/after cleanup: all were unchanged. Only disposable local `usma_test` was written; hosted Google/Cloudinary/data actions remain owner checks. Production browser-protection headers from PR #11 were also verified over HTTP.

Acceptance: current news view shows the four real items; old archive selection
is explicit; cancellation/Escape changes nothing; cleanup removes only the listed
trials/categories and archives selected untouched drafts; all previously published
players and their URLs/portraits remain unchanged; two real matches remain; Black
Bulls displays its crest; phone/desktop navigation and Google/Cloudinary flows
continue to work. Hosted deletion needs the owner's authenticated application.
Remaining launch work: measured performance/cache freshness, hosted backup and
restore verification, monitoring/quota alerts, broader CSP enforcement after
observation, then club-approved assets/domain/SEO. Contact email, RTL and the
independent store remain separate scopes.

## Security and sourced editorial preparation · 10 December 2026

PR #10 is merged into `master` (`6bd59ac`). This follow-up adds browser protection,
a reproducible isolated CI job and a dated, explicitly reviewed editorial release.
It does not run any hosted write during a build, migration or deployment.

- Enforced headers: `nosniff`, frame denial, strict-origin referrers, disabled
  camera/microphone/geolocation, and CSP restrictions for objects/base/forms/frames.
  The broader script/style/image/connect policy is **report-only**, allowing
  the existing Next.js inline code, Cloudinary images/uploads and YouTube thumbnails.
  No per-request nonce is inserted into PPR/static HTML. This is not a claim that
  a strict script CSP is already enforced. `X-Powered-By` is disabled.
- The compatible lockfile-only minimatch update resolves the reviewed development
  dependency alert. The complete npm audit returned zero known findings at the
  time of this check; that does not replace application/security testing.
- `.github/workflows/quality.yml` runs on PRs to `master` and pushes to `master`,
  with read-only repository permission, SHA-pinned official checkout/setup actions,
  Node 24, a disposable PostgreSQL 18 service, limited runtime/migrator roles,
  lint/types/unit/database/HTTP/build checks and an audit threshold. No owner
  credentials or paid provider are used. The owner must select the successful
  check as a required branch-protection rule if merge blocking is desired.
- The Cloudinary HTTP fixture is explicitly guarded by loopback `usma_test`,
  `APP_ENV=test` and a dedicated fake cloud name. Only the test server is started
  with this preload. Application code never imports it, and Vercel does not load it.
  Previously skipped media HTTP scenarios can now run without provider requests.
- The requested bottom demo sentence, photo-credit link and admin link are removed
  from the public footer. The photo-credit page, inline attribution and noindex
  remain, as do local labels for fictional shop/concept material.

Verification on the reviewed tree: lint, generated route types/TypeScript and the production build passed; 38 unit, 33 isolated database and 19 HTTP tests passed with no skips. Browser acceptance at 1440/390/320px exercised the authenticated release form, separate visitor photos/categories/404, real away-score ordering and repeat application. Ordinary admin edits retain the new sourced local cover. Previously verified video/portrait/history regression and missing-video-table/grant recovery remain passing. Local PostgreSQL 19 was disposable; the committed CI targets PostgreSQL 18. Live Google/Cloudinary and hosted content publication remain owner acceptance checks.

### Reviewed articles and match data

`lib/editorial-release.ts` contains three original short articles and one brief:
USMA–MCO on 11 December, training/Benbot/Azzi as reported on 8 December, the
25 December derby programme, and the confirmed Black Bulls 2–3 USMA result on
6 December. Source links, dates, photo provenance and reserved rights travel with
this selection. It is four **recent verified items**, not a claim to have read the
latest four official social posts: the club site was under maintenance and its
complete Instagram/Facebook feeds could not be retrieved.

Three actual USMA photographs are stored as optimized local WebP assets. Two
sources explicitly credit the club's official Facebook page; the Benbot image
has the club mark and is reproduced by Compétition. Original post URLs or the
photographer/free licence are not inferred. Training/calendar pictures are
labelled as illustration when the exposure date is unknown. Rights remain
reserved; use approved club originals/permission for official handover.
Source article dates without a time are represented at midnight in Algeria for
sorting, not as a claim about the original publication time.

`/admin/edition` requires the existing verified Google admin. It previews the
texts, sources, photos and individually identified test records. Applying the
selection creates only missing curated articles/matches, preserves existing
owner-edited/unpublished curated records, archives only selected recognized test
articles and unpublishes selected test matches. No record, gallery or provider
file is deleted. The transaction uses version checks and serializable isolation;
a stale selection rolls back the batch. Repeating a fresh selection adds nothing.
At most the 200 latest eligible records are examined for test candidates; normal
admin management remains available for older/unrecognized content.

Public news filters now list categories with published, non-future articles only.
Unused test categories stay available in the admin, retaining their archived
articles, rather than being deleted or silently renamed. Actual curated matches
show sources and no demo badge; static/offline examples remain identified.

### Owner rollout — no SQL or new private configuration

1. Inspect the feature Preview, texts/photos and the Quality and security check.
   The editorial preparation is **read-only in Preview**, on the server as well
   as in the UI, because this demo shares its database with Production.
2. Merge the PR after acceptance, then wait for Production to be READY on that
   merge. New local photo assets must be deployed before publishing DB records.
3. Open `https://usma-site.vercel.app/admin/edition` and sign in with the existing
   Google admin. Review the test checkboxes and shared-database notice, then
   choose **Appliquer la sélection vérifiée**. The news and fixtures refresh.
4. In a separate visitor window, inspect four sourced news cards, their real
   photographs, cleaned category filters, Black Bulls 2–3 USMA and USMA–MCO at
   18h Algeria time. Selected test article URLs should return 404. Refresh and
   repeat the preparation to confirm it creates no duplicate or replacement.
5. Check the simplified footer, mobile layouts, login/logout, photo upload and
   browser security headers. Keep demo noindex until official launch approval.

The hosted content application is a separate authenticated owner action; a READY
Preview or merged PR alone does not publish this prepared selection. No hosted
DB/OAuth/Cloudinary secret or deployment protection setting is changed by code.
Remaining work: enforce the broader CSP after report review, public-data caching
with cross-deployment freshness tests, hosted backup/restore verification,
measured performance and monitoring/cost alerts, then approved club content,
domain/SEO handover. Contact email remains deferred; RTL/store are later scopes.

## Club presentation · 10 December 2026

PRs #7 (match centre/clubs), #8 (squad management) and #9 (editorial refresh)
are merged into `master` (`ccea380`). This follow-up refines that presentation:

- Homepage copy now leads with “USMA. Alger, pour toujours.” and distinct
  news, first-team and honours headings. The manual player reel keeps arrows,
  keyboard navigation and touch scrolling, without autoplay or a dependency.
- Twenty-six reviewed portraits now show players with USMA, including training
  and presentation photographs. Three earlier-club photos are replaced. Six
  historical photographs remain. All 32 assets are local optimized WebP files
  (about 2 MB total), without external photo requests at runtime. Exact sources,
  rights, dates, preparation and presentation framing are recorded once in
  `docs/data/editorial-photo-sources.json`, used by `/credits-photos`.
- Nineteen new/replacement photographs come from public club/editorial sources
  without an identified free licence; their records explicitly retain reserved
  rights. Public availability is not permission for official reuse. Before club
  handover, obtain approved originals or permission for these photographs.
  The existing Commons assets retain their individual licences and credits.
- Bayoud and Bachiri still need verified club portraits. No substitute face is
  used: the full squad has a named initials placeholder, while the homepage reel
  includes only published players with a photo. Exact reviewed LFP source key,
  official URL and player name are still required for a bundled portrait.
  An owner's READY Cloudinary upload always wins. Nothing imports or publishes
  player records automatically, and private player URLs retain their 404 checks.
- History has a smaller, uncropped introductory archive photo, no corner label,
  and naturally coloured modern photographs. The dated chapter captions and
  credits remain; historical black-and-white originals are not colourized.
- Four cup-icon summary cards show 25 senior major titles, 20 national titles,
  four CAF titles and one Arab title, with readable light/dark contrast. Four
  D2/group first places stay separate. The edition-specific stories from PR #9
  remain unchanged; title figures were checked on 9 December 2026.
- Homepage/history sections reveal gently on scroll, including streamed content.
  Content stays visible without JavaScript or animation support. Reduced-motion
  preferences disable the reveals; focus cancels an in-progress reveal.
  Demo/noindex, authentication and owner deployment protection remain intact.

Verified locally: lint, TypeScript, production build, 33 unit/security checks and
27 isolated database checks passed. Production-mode browser checks cover
1440/390/320px, light/dark number and label contrast of at least 4.5:1, four cup
icons, loaded USMA portraits, arrows/keyboard/touch, streamed section reveals,
reduced motion, no-JavaScript visibility, the compact history intro and coloured
2026 chapter, private-player 404 and owner-uploaded photo priority. Tests used
only a disposable loopback `usma_test`, never the owner's databases or accounts.
Live Google OAuth and hosted content acceptance remain owner checks.

The presentation changes above need **no migration, SQL grant, API key or Vercel variable**. The managed video feature below adds one reviewed table.
Owner acceptance on the stable `feat/admin-news` Preview:

1. Read the new hero and section headings on desktop and phone.
2. Swipe/arrow through the first-team portraits; inspect a player profile and
   confirm any owner-uploaded portrait still takes priority.
3. Open `/histoire`: check the smaller intro, missing corner label and colour
   photograph when choosing 2026.
4. Open `/palmares`: read all four cup-icon counts on desktop and phone; compare
   them with the dark honours section on the homepage.
5. Scroll both pages and enable the device's Reduce Motion preference to check
   the still, immediately readable version.

Merge the new presentation PR after Preview acceptance; this updates
https://usma-site.vercel.app. To bring merged code into Windows VS Code, preserve
local edits first, switch to `master`, then use **Git: Pull** from the command
palette. Local `usma_dev` and shared hosted `neondb` keep separate content.

## Managed YouTube selection and news filters · 10 December 2026

The homepage now has an optional “L’USMA en vidéo.” selection after the news.
The owner pastes a public YouTube link and supplies its title at `/admin/videos`.

- Exactly the newest **up to four visible records**, ordered by addition time
  then ID, appear. A fifth addition replaces the oldest card in the selection
  without deleting its record. Hiding a selected item backfills from the next
  visible record. Editing a title/link or re-showing an old record preserves its
  original addition order. All records remain available in the paginated admin.
- Videos, Shorts and live links normalize to a canonical watch URL. Duplicate
  video IDs return a clear conflict. Only HTTPS links on the exact reviewed
  YouTube hosts are accepted; channels/playlists, executable URLs, arbitrary
  thumbnails, client-supplied visibility/dates and stale writes are rejected.
- Playback opens YouTube in a new tab. There is no embedded player, autoplay,
  YouTube Data API, API key, polling, background synchronization or provider SDK.
  Four lazy thumbnail images come directly from `i.ytimg.com`; Vercel image
  optimization is skipped for them. A failed thumbnail keeps the title, link
  and play treatment usable. This avoids video storage/streaming charges in
  PostgreSQL/Cloudinary and API quota usage, not normal website/database costs.
- Link availability, channel ownership and the video's true YouTube publication
  date are not fetched. The owner checks playback before adding a public link.
  “Latest” means latest added to this library, not automatic channel ingestion.
- Admin reads/writes use the existing verified Google identity, same-origin JSON
  checks, write rate limit and server-side validation. Changes refresh the home
  route. The public query reads four indexed rows only and hides the optional
  section on an empty library, missing migration/grant or database failure.
- News category filters now use complete rounded, 44px touch targets with a
  distinct red current state, keyboard focus and wrapping for narrow screens.

### One-time video activation on the owner's PC

The reviewed additive `20261210180000_video_library` migration creates only
`club_videos`, its unique/index/check constraints; it changes no existing content.
No migration runs during a Vercel build. First fetch/pull the current
`feat/admin-news` code in VS Code, preserving any local edits and private env files.
In the VS Code terminal at `C:\usma\usma-site`, generate the updated local client:

```powershell
npm run db:generate
```

Then activate the **shared hosted demo database `neondb`**, using the existing
private runtime `DATABASE_URL` and migration `DIRECT_URL` in `.env.preview.local`:

```powershell
node --conditions=react-server --import tsx scripts/database.ts setup-videos --env-file .env.preview.local --target neondb
```

The command verifies both database targets, applies pending reviewed migrations,
identifies the actual runtime role through `current_user`, grants only
SELECT/INSERT/UPDATE on `club_videos`, then verifies those permissions and a read.
It does not guess a role name or grant DELETE/schema/migration-table privileges.
Expected final output: **Videos ready: runtime read/create/update verified.**
Re-running setup is safe; it does not add or publish video records. Its grant is
additive and does not revoke any privileges already held by the configured role.
A read-only follow-up is `check-videos --env-file .env.preview.local` with the same
Node invocation. Production-labelled migration profiles retain the explicit
production confirmation and private DIRECT_URL requirements.

For **local `usma_dev` only**, use the same setup command with `--target usma_dev`
and omit `--env-file .env.preview.local`. Its video content remains separate.
No new environment variable, Google API configuration or Cloudinary change is
needed. Hosted Preview/Production keep sharing their existing demo database.

Verified for this update: lint, TypeScript, production build, 36 unit/security
checks, 30 isolated database checks and 15 HTTP checks passed. Three existing
Cloudinary-provider HTTP fixture checks were skipped because the fixture was not
configured; no real provider or live Google session was used. Browser checks at
1440/390/320px cover the real admin add/edit/hide/show form, five retained links
versus four public cards, thumbnail failure, no-JavaScript links, category
navigation and page overflow. The presentation/portrait/history/reduced-motion
regressions also passed. Setup was run twice on fresh isolated `usma_test` to
verify idempotence, the automatically selected limited role, and read-only check.
Missing-table/grant rollout and recovery checks keep the homepage available;
no owner database was accessed. Hosted activation and real video playback remain
owner acceptance checks.

Owner acceptance after setup: add five distinct real YouTube links/titles and
check that only the newest four appear on desktop/phone; open a card in YouTube;
hide a selected video and check the next record returns; edit/re-show and reload;
check the category pills and keyboard navigation. A YouTube-private/deleted video
must be hidden manually; the site does not independently monitor its availability.

## Stack and commands

Next.js 16.4.6 App Router, React 19, TypeScript, Tailwind 4, PostgreSQL, pinned
Prisma 7.10.1/pg adapter, stable NextAuth 4.24.15 (Auth.js) and Zod 4.6.7.
NextAuth provides Google OAuth, encrypted JWT sessions and CSRF/state/PKCE/nonce
protections; Zod validates server inputs. No provider-specific database SDK,
new animation library or custom password/session implementation is added.
Cloudinary uses signed direct browser uploads and authenticated server inspection
through its REST APIs, without adding a provider SDK/dependency. Fonts and
approved concept images are served locally; verified uploaded news photos are
delivered by Cloudinary's responsive custom Image loader.

Temporary compatible security overrides pin `cross-spawn` 7.1.1 and
`@prisma/config`’s `effect` 3.22.1 to address GHSA-w3gc-668g-rf8f and
GHSA-7589-6fvf-x4pw without changing Prisma’s major version. Revisit these
when upstream dependency ranges include the fixes.

Use Node 24 LTS and npm. On Windows in `C:\usma\usma-site`:

```powershell
npm ci
npm run dev
```

Open http://localhost:3000. `npm ci` generates Prisma Client; it never connects,
migrates, imports or seeds a database. No migration runs during a Vercel build.

```powershell
npm run lint
npm run typecheck
npm test
npm run build
```

`npm test` covers configuration, identity allowlisting, origin/body validation
and input constraints. `npm run test:db` needs an explicitly isolated loopback
`usma_test` with all eight migrations and a limited runtime role. `npm run test:http`
needs a loopback production test server, that isolated database and test-only
auth credentials. It creates records and must never target Neon or `usma_dev`.

Read [Google admin/news setup](docs/admin-news-setup.md) for exact migration,
Google Cloud, environment-variable and browser acceptance steps.
[Arabic owner walkthrough](docs/admin-news-setup.ar.md) explains each manual step
and the remaining delivery plan. [Database setup](docs/database-setup.md) retains
local onboarding details.
Read [news photo setup](docs/news-photos.md) for the exact signed preset, additive
migration/grant, Vercel settings, rollout, retention policy and acceptance steps.
Read [category setup](docs/news-categories.md) for the additional category migration,
limited runtime grant, safe transfer/delete workflow and acceptance checks.
Read [ordered album setup](docs/news-albums.md) for multiple-photo migration/grants,
queue/retry behaviour, bounded gallery layout and Production rollout.

## Three settings locations

| Location | Purpose |
| --- | --- |
| `.env` on the owner's PC | Local `APP_ENV=development`, `usma_dev` DB URLs and local Google login settings |
| `.env.preview.local` on the owner's PC | Private migration/check profile for the shared hosted demo DB; `APP_ENV=preview`, expected DB `neondb` |
| Vercel Environment Variables | Runtime DB and Google settings scoped to Preview or Production |

Real `.env*` files remain ignored; only [.env.example](.env.example) is tracked.
Never prefix credentials with `NEXT_PUBLIC_`, commit backups, or paste secrets
in chat/PRs. Database migration-owner `DIRECT_URL` stays on the owner's PC.

Vercel Preview and Production use the same limited pooled `DATABASE_URL` and
`EXPECTED_DATABASE_NAME=neondb`, but their `APP_ENV` values are respectively
`preview` and `production`. Each has its own canonical `NEXTAUTH_URL` and private
session secret. Google client credentials can be reused when their registered
redirect URIs cover each environment. The single exact Google admin email is configured
through `ADMIN_EMAIL` (not a comma-separated list). See the setup guide before adding values.

## News and admin behaviour

- `/connexion`: Google sign-in. Missing settings disable login; no test bypass
  is deployed. A temporary deployment URL redirects to the configured stable
  host before OAuth so callback state cookies stay on the same host.
- `/admin` has its own compact workspace: a desktop sidebar with logout at the
  bottom, a native modal navigation on phones, a small new-article button,
  status/date rows, mobile article cards and a two-column desktop editor. Public
  header/footer stay on public routes. Server authorization is unchanged.
- Unpublishing and archiving open a centred confirmation dialog with the article
  title and the effect on its public URL. Cancel, the close button, Escape and a
  backdrop click dismiss it without writing; initial keyboard focus is on Cancel.
  Pending requests disable its controls, and request errors remain inside the
  dialog. The compact desktop card becomes full-width actions on narrow phones.
- `/admin`: protected, paginated article management. Save creates a draft;
  publish, edit, unpublish and archive persist in PostgreSQL. Selecting a photo
  automatically prepares, uploads and verifies it with Cloudinary. Multiple
  selections upload sequentially into an ordered album of up to eight photos; the
  first is the cover. Order/removal persists on Save without provider-file deletion.
  The optional
  accessible description is under Options avancées, with the title as fallback.
  Links are automatic and unique for repeated titles, then fixed after creation.
  Categories are managed at `/admin/categories`: add, rename and transfer/delete
  without deleting articles. The article dropdown and public filters read them
  from PostgreSQL. The demo-image selector is removed; existing covers
  remain unchanged and new articles without a photo use a neutral placeholder.
  Arbitrary external URLs and anonymous uploads remain refused.
- `/api/admin/media`: protected photo library and signed upload/confirmation
  requests. Source files up to 20 MiB are prepared to a maximum 2400px edge and
  5 MiB; the server checks the provider's actual stored result before linking.
  Provider limits still apply to ingress. A signed preset without Allowed formats
  is valid because each signed request pins the image allowlist. An unsigned or
  path-conflicting preset fails
  closed. Cloudinary has no per-preset byte cap; no unsupported setting is required.
- The additive `20261207120000_news_media` migration creates only `media_assets`.
  Article columns/covers are unchanged, so the old release can keep working during
  rollout. Grant media SELECT/INSERT/UPDATE to the limited runtime role. Missing
  Cloudinary config disables import while text editing and existing covers remain available.
- Uploads are limited to 20/hour and 60/day per admin/environment. Failed upload
  or confirmation keeps the editor open; text is not autosaved. Retry after a
  successful upload but failed confirmation rechecks the same ticket. A local
  placeholder handles delivery errors; it is not a copy of the missing photo.
- Photo records retain provider/namespace/key/version/size/dimensions for a later
  controlled migration. No provider asset deletion or automatic backup is added.
  Media URLs are public even for draft articles. Review usage/quotas and keep
  independent source-file and database backups before client handover.
- `20261207220000_news_categories` creates/imports categories and links existing
  article category names with update cascade/delete restriction. Rename and
  transfer/delete preserve URLs, photos/status and bump article versions. Names
  are bounded/normalized and case duplicates are rejected. Before migration,
  existing category choices stay available; category management shows setup
  guidance. Grant category SELECT/INSERT/UPDATE/DELETE to the limited runtime role.
- Article slugs stay fixed after creation. Stale edits produce a conflict rather
  than overwriting a newer version. Writes check authorization, configured
  origin, input shape/size and database-backed request limits on the server.
- The admin may explicitly import the eight fictional prototype stories.
  Importing is repeatable and never overwrites or republishes an existing record.
- With a configured database, public news has no static fallback that could
  revive a hidden article. Empty data has an empty state; failures have an
  unavailable state. A no-database design build retains labelled static stories.
- News is read per request, with no public caching of drafts. Article links avoid
  stale prefetches; article writes revalidate news paths. Since hosted data is
  shared, public views on either deployment see changes on refresh. Live updates
  to already-open browser tabs are not implemented.
- Album composition is chosen from every photo: all portraits use photos left /
  text right on wide screens; horizontal/square and mixed albums keep text below.
  At 1000px and below all layouts stack image first. Navigation never changes the
  composition. Large photos have no outer border, beige canvas or inset padding.
  Horizontal/square and mixed stages are slightly wider/taller; portrait slides keep their previous independent size cap, including inside a mixed album.
  Main photos preserve their proportions, with a desktop viewport-height bound
  and more compact, ratio-aware phone sizing. Prev/next, visible photo thumbnails,
  keyboard arrows and touch swipe navigate the album; single photos hide controls.
- The additive `20261207230000_article_photos` migration stores ordered photo
  references only. The first photo mirrors the existing cover columns for older
  releases. Gallery saves are transactional with the article/cover update. Grant
  album SELECT/INSERT/DELETE to runtime. Before migration, one-cover editing
  works and multiple-photo selection explains the missing setup.

The additive migration `20261205130000_admin_request_limits` creates only the
transient `request_limits` table/index/check. Existing articles/matches remain
untouched. Grant its CRUD access to the limited runtime role after migration.
Google sign-in initiation allows 20 starts per ten-minute fixed window/client
key; news writes allow 60/minute/Google subject. Atomic counters work across
instances, use HMAC-derived identifiers and expire through cleanup during later
accepted activity. These controls do not replace monitoring or traffic budgets.

`/setup/database` is a read-only local/Preview diagnostic and is 404 in Production.
`/api/health` is a coarse read-only 200/503 probe for expected DB and required table
read access. A healthy result does not prove Google consent, uploads or backups.


## Match management (8 December 2026)

The next feature reuses `feat/admin-news` and its registered Google Preview host.
`/admin/matchs` provides protected, paginated creation/editing with competitor,
competition, venue, Algeria kickoff time, home/away order and sporting status.
Creation is always private. Publish/Hide is separate from scheduled/live/finished/
postponed/cancelled. Hiding opens a responsive native confirmation dialog and
preserves the result and other fields. No hard-delete or automatic result feed is added.

- `20261208120000_match_management` adds only `matches.is_home` (default true),
  `matches.is_published` (default false) and their read index. Existing matches
  remain intact and private. Articles/categories/media are unchanged.
- Google admin verification, configured Origin, bounded strict JSON/Zod, a separate
  60/minute write limit and optimistic `updatedAt` conflicts protect the routes.
  Result fields must both be integers 0–99 or both be null. Finished requires a
  score; scheduled/postponed/cancelled reject scores. Only live/finished may have one.
- Dates entered in the editor are explicitly Algeria local time; UTC instants are
  stored. Unknown dates/stadiums stay unknown. Home/away changes the public team
  and score order, never the meaning of the USMA-goals input.
- `/matchs` has bounded server-side tabs/pages; public detail and homepage result/
  next-or-live cards read published database matches per request. Hidden URLs have
  a pre-stream HTTP 404. Write revalidation updates paths; visitors refresh to see
  edits. No live polling, fake fallback on configured DB failures or automatic
  prototype import occurs. Without any database, labelled design fixtures remain.
- Opponent names use neutral short monograms. Official opponent logos and a match
  report editor remain future enhancements; arbitrary image URL input is refused.

### Owner steps (Windows terminal inside VS Code)

First bring the feature code onto the PC, preserving any local changes. Fetch,
select `feat/admin-news` and Pull using Source Control; if Git reports a conflict,
stop and review it rather than resetting. In `C:\usma\usma-site` run `npm ci`.
Do not edit, commit, print or send private `.env*` values.

Target **shared hosted Neon `neondb`**, using the existing private migration profile:

```powershell
node --conditions=react-server --import tsx scripts/database.ts migrate --env-file .env.preview.local --target neondb
node --conditions=react-server --import tsx scripts/database.ts check --env-file .env.preview.local
```

Expected: all migrations applied, including `20261208120000_match_management`,
then a ready tables check. This changes the schema of the one shared demo DB;
applying it once also prepares Production. It does not publish any match. Runtime
needs SELECT/INSERT/UPDATE on `public.matches`, normally already granted during
foundation setup. Only if missing, grant them to the **actual limited runtime role**
from Neon SQL Editor connected to `neondb`; do not substitute the owner/migrator.
No new Google/Cloudinary variables, credentials or resources are required.

Local `usma_dev` is separate. If testing localhost, apply the same migration there:

```powershell
node --conditions=react-server --import tsx scripts/database.ts migrate --target usma_dev
npm run dev
```

This local command uses `.env` (`APP_ENV=development`, target `usma_dev`), not the
hosted profile. Local and hosted data are intentionally different. No seed/reset
is necessary. Existing read/write table grants cover the added columns.

Acceptance in the stable feature Preview before merging:
1. Create an away fixture at 19:30 Algeria time, or leave its date unknown. It stays
   private after Save and survives refresh; the unpublished public URL is 404.
2. Publish. A separate signed-out visitor sees the fixture in its tab and detail.
   The confirmed date displays 19:30 and away ordering puts the opponent first.
3. Edit to Finished with USMA 0/opponent 0, then save. The results tab/detail reflect
   0–0; the homepage shows the latest dated finished match, or the latest updated
   undated result if none have a confirmed date. Blank/negative/half scores fail.
4. Hide: Cancel/Escape writes nothing; confirming removes it publicly with 404 and
   keeps its values in admin. Two stale editor windows produce a conflict.
5. Check desktop/phone menu, forms and modal, portrait-left news, larger landscapes,
   stable mixed albums and swipe. The owner merges and verifies Production after acceptance.

A Neon read-only schema check (no credentials or content exposed):

```sql
SELECT current_database();
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'matches'
  AND column_name IN ('is_home', 'is_published')
ORDER BY column_name;
```

Automated acceptance uses an isolated loopback PostgreSQL 18 `usma_test`, fake OAuth
session tokens signed with a temporary test-only secret and local provider fixtures.
It never proves real Google consent/Cloudinary quotas or owner-hosted grants. The
owner's existing Google login remains the hosted verification path.

## Review and release

1. Work in a feature branch and open a PR targeting `master`.
2. Push for Vercel Preview; the owner privately configures Google and applies the
   reviewed migration/grant before testing login and publishing.
3. Verify a draft stays hidden, publishing appears in a visitor session,
   unpublishing returns 404, values survive reload, unauthorized writes fail,
   logout closes access and mobile/keyboard layouts remain usable.
4. The owner merges when satisfied. A merge to `master` publishes code to
   https://usma-site.vercel.app; it does not move/reset/import database contents.
5. Configure Production OAuth values before accepting the Production admin flow.

The demo remains `noindex, nofollow`, including Production. Vercel access
protection is separate from application admin authorization and indexing.
Previously verified metadata showed SSO protection `all_except_custom_domains`;
current signed-out behaviour needs an owner check. Do not weaken protection or
create public bypass/share links as part of implementation.

## Routes and remaining work

| Area | Current state / next acceptance |
| --- | --- |
| Homepage, history, honours, partners, shop preview | Visual routes implemented; verify approved club facts/assets and final mobile composition |
| `/actualites`, `/actualites/[slug]`, `/admin`, `/connexion` | News/auth and responsive confirmations are merged; photo/category follow-up awaits hosted migrations/grants and owner acceptance |
| `/matchs`, `/matchs/[slug]`, `/admin/matchs` | Persistent protected fixtures/results, home/away, explicit publication, status/score validation and Algeria time implemented; owner applies the additive match migration and accepts Preview |
| `/equipe`, `/equipe/[slug]`, `/admin/equipe` | Protected player profiles, verified portraits, publication/archive, sourced optional 28-player LFP draft import and public squad are implemented; apply the squad migration/grant and accept Preview |
| `/admin/videos`, homepage videos | Managed latest-four YouTube selection; apply the video setup command above and accept real links in Preview |
| `/contact` | Local validation and simulated confirmation only; choose and implement real mail delivery with spam controls if required |
| Images | Cloudinary selected on 7 December; news upload/preview/verification and optimized rendering implemented. Owner cloud account setup and a real hosted upload remain to be verified; player portraits reuse verified uploads; full media cleanup/provider migration remain later scopes |
| Store | Four concept products, no stock/cart/payment/customer accounts; independent store is separate scope |

Delivery order after news acceptance:

1. News/photo/category/album code is merged in PR #5. Complete any outstanding hosted acceptance: privately configure Cloudinary, apply the media
   migration/grant and test a real upload, publication, reuse, replacement and retry.
   Apply the album migration/grant and test mixed-photo order, removal and swipe.
   Apply category migration/grant and accept create, rename and transfer/delete
   using a new test category; shared demo data also appears in Production.
   Merge only after acceptance; verify Production with the same shared demo account.
2. Accept the match-management Preview: apply its additive migration, create a private fixture, publish, edit a 0–0 result, unpublish and verify visitor freshness before merging.
3. Accept player/squad management and the optional LFP draft import; provide approved portraits. Activate and accept the latest-four YouTube library requested on 10 December. Real contact delivery/spam controls remain the next functional feature if included in the MVP.
4. UX/performance pass: phone/tablet/desktop, image crops, font loading, keyboard,
   reduced motion, loading/empty/error states and measured Core Web Vitals.
5. Operations/security: monitoring, error logs without secrets, dependency checks,
   request/spending limits, hosted backup and an actual restore test, session and
   authorization review. Training restore exercises do not verify hosted backups.
6. Club handover: verified official content, branding/photo/sponsor permissions,
   client-owned accounts, hosting/data-location review, domain and operating costs.
7. Launch SEO: unique titles/descriptions, canonical URLs, Open Graph, published-only
   sitemap, robots rules, internal links, image alt text, redirects and Search Console.
   Keep the demo unindexed until the owner approves launch.
8. Arabic RTL/localization and the independent store as subsequent scopes.

### Assets and sources

All new raster concept artwork was created using the built-in OpenAI image
generator, then exported as local WebP assets:

- `jersey-home.webp`, `jersey-away.webp`: separate ecommerce photographs of
  conceptual red/black and ivory USMA supporter jerseys, supplied crest as
  reference, realistic fabric, warm seamless backdrop, no sponsor claims.
- `training-jacket.webp`, `supporter-scarf.webp`: independently generated black
  training jacket and red/black knitted scarf, supplied crest reference, ivory
  studio backdrop, no sponsor or manufacturer claim; non-official concepts.
- `team-tunnel.webp`: four distinct fictional adult footballers in coordinated
  red/black kits, stadium tunnel, dramatic sidelight, wide editorial frame.
- `history-casbah.webp`: symbolic contemporary Casbah alley, scarf and football,
  warm stone textures and Mediterranean light; not an archival photograph.
- `trophy-{league,national-super,arab,division-two}.webp`: artistic metallic
  trophy interpretations, generated on one transparent four-cell sheet and
  exported individually. Existing domestic/CAF trophy artwork is reused.

Original partner artwork:
- SERPORT: https://g-serport.dz/storage/serport-1.png
- Macron: https://commons.wikimedia.org/wiki/File:Macron_SPA_(2019)_logo.svg
- realme: https://commons.wikimedia.org/wiki/File:Realme_2024_logo.svg

Partnership evidence:
- https://www.footyheadlines.com/7598979143/usm-alger-26-27-home-away-kits-released.html
- https://infosport.dz/realme-nouveau-sponsor-de-lusma/

Historical sources include CAF, UAFA, Radio Algérienne, RSSSF and the documented
D2 register. Each honour exposes its source link; timeline provenance is retained in the data file.
The public 2026 club procurement notice used for the headquarters address is:
https://web-staging.dztenders.com/en/archive/395380/selection-dune-agence-de-voyages-chargee-dachat-et-reservations-dhebergement-et-billet-davion/

The existing crest remains the community-hosted CC0 rendition by YamiiDZ:
https://commons.wikimedia.org/wiki/File:USMAlger4Stars.png
Replace concept photographs, crest and product mockups with approved club
masters before presenting them as official media or selling actual products.


## Google account security and setup

On the owner's instruction, Google-only login supersedes the earlier password
experiment. The password form/hash generator and hash-wasm dependency are removed.
Old Credentials session tokens cannot become administrators. The old
`/setup/admin-password` URL redirects to `/setup/auth`, which contains owner setup
links and a browser-only generator for separate Preview/Production session secrets.
Generating a secret changes no configuration and grants no access. No account,
provider credential or server secret is displayed by the setup page.

The owner must enable Google 2-Step Verification or a passkey on the actual admin
account, review recovery methods and keep recovery codes privately. Google decides
when to challenge an existing account session. This application neither inspects
nor enforces the Google account's MFA settings and does not claim to ask for a
second factor on every sign-in. Google login alone is not a guarantee of security.
The site validates the verified email and Google subject, allows one exact private
ADMIN_EMAIL, requests only openid/email/profile, and retains server authorization,
CSRF/state/PKCE/nonce checks, secure cookies and persistent login/write limits.
No website-password fallback or public registration is provided.

## Verification record

On 5 December 2026, the Google-only return passed ESLint, type checking,
production build, 14 unit/config tests, 14 real PostgreSQL tests and six HTTP
tests (34 total). npm audit --omit=dev reported zero known vulnerabilities.
Chromium checked Google login UI, protected admin news forms, logout, persistence,
phone/desktop layouts, keyboard focus, reduced motion, the old-setup redirect and
browser-only generation of two different secrets without POST. HTTPS cookies
were HttpOnly/Secure/SameSite=Lax; absent config kept access closed.
Validation uses isolated loopback `usma_test`, fake provider credentials and
signed local test sessions for admin UI checks. These do not prove a real Google
consent/callback or MFA challenge.
The owner confirmed real Google login on Preview and demonstrated the merged
Production workspace on 6 December. Follow-up changes require owner acceptance. No owner/Neon/
Production data, cloud credentials or protection settings are changed. No
independent security audit is claimed.

## Admin workspace design review

The owner requested a compact modern dashboard after confirming Google login.
The layout takes organizational cues from https://ui.shadcn.com/blocks/dashboard
and https://ui.shadcn.com/docs/components/base/sidebar; it uses original markup,
existing fonts and local CSS, without installing shadcn or another dependency.
Administration styles are imported only by the admin route. There are no decorative
analytics or invented metrics. Sidebar links to matches and squad open the public
pages; protected match editing is available under Matchs. Player editing is available under Joueurs after the squad migration.

This interface change requires no migration, environment-variable change, Google
client change or owner database write. PR #3 is merged; follow-up interface work
reuses the same feat/admin-news Preview with a new PR targeting master, preserving
the configured Google callback host. Current database contents remain shared
by connected demo deployments.

Workspace verification: lint, typecheck and production build passed. The 34
existing unit/config, PostgreSQL and HTTP tests passed during the change. Chromium
then verified the compact desktop geometry, bottom-left logout, real editor
save/publish/unpublish, mobile cards without horizontal overflow, native mobile
menu/Escape/logout, public header/footer presence and persistence after restart.
Only disposable local test data was used. No schema or authentication setting
changed in this interface update.

Confirmation-dialog verification (6 December 2026): lint, typecheck, the production
build and 14 unit/config tests passed. Chromium exercised real admin forms against
isolated loopback PostgreSQL `usma_test`, including desktop centering, a 320px phone,
long titles, initial Cancel focus, keyboard focus containment/restoration, Cancel,
Escape, close and backdrop dismissal without writes, an injected failed request
with retry, disabled controls during a pending request and a duplicate-submit
guard. Real unpublish/archive requests hid public URLs while preserving records.
Existing editor, mobile navigation/logout, visitor rendering and restart-persistence
checks also passed. Hosted Google login and final appearance remain owner checks;
no hosted data or settings were changed by these tests.

## News photo verification — 7 December 2026

Lint, typecheck and production build passed, along with 20 unit/config/security
tests, 16 real PostgreSQL integration tests and nine real HTTP tests (45 total).
All writes used a fresh loopback PostgreSQL 18 `usma_test` with a limited runtime
role; no owner database or hosted migration was touched.

Chromium checked direct multipart upload, source type/size rejection before the
network, automatic upload without an extra import button, 3600px-to-2400px
preparation, preview/progress, a failed provider
confirmation and retry without uploading twice, preserved form text, optional
advanced description and title fallback following edits, cancellation followed by
a new selection without stale results, persistence after edits/reload/server restart, draft HTTP 404/published
HTTP 200, homepage/archive/detail images, portrait/landscape layouts on desktop
and phone, responsive Cloudinary URLs without double optimization, recent-photo
reuse without a new upload, delivery-failure fallback and no horizontal overflow.
Cloudinary API/delivery and the Google session were isolated test fixtures, not
real cloud uploads or real consent. A real signed-preset upload, account quotas,
hosted grants, final photo quality/crops and Preview/Production acceptance remain
owner checks. No new provider dependency, paid plan, cloud configuration or
Production deployment was created by this implementation.

## Managed categories and preset compatibility — 7 December 2026

The category editor and the upload-preset compatibility fix passed lint,
typecheck, production build, 22 unit/config/security tests, 18 PostgreSQL
integration tests and 11 HTTP tests (51 total) in isolated `usma_test`.
Browser checks covered category creation/duplicate rejection, article dropdown and
public filters, rename propagation, transfer/delete preserving published URLs,
modal cancel/Escape, injected request failure/retry, long labels and phone layouts.
The upload regression used a signed preset **without** preset-level Allowed
formats; the signed request still pins jpg/jpeg/png/webp and metadata inspection
still rejects unsupported results. Existing upload/render/reuse tests also passed.
Cloudinary/OAuth remain fixtures, so the real owner upload is still required.

The hosted category migration/grant has not been run. Before it is applied,
category management is disabled with setup guidance and existing article category
choices remain usable. An isolated rollout probe also checked existing admin/public
news, article writes and demo import with the category table temporarily unavailable,
then confirmed management resumes after it is restored. After rollout, use the new admin for custom category names;
old Production code knows only the original three choices. No hosted settings,
owner content or Production release was changed during verification.

## Ordered albums and bounded article photos — 7 December 2026

Lint, typecheck and production build passed. The unit/config/security suite has
23 passing tests, PostgreSQL integration has 20 and real HTTP has 12 (55 total).
All writes/migrations used isolated loopback `usma_test` with limited runtime
permissions; Cloudinary transport and Google sessions were fixtures.

Chromium checked selection of two files together, partial batch confirmation
failure/retry without duplicate uploads, the eight-photo limit, reordered cover
and album persistence, removal/reuse, draft 404/publication, bounded portrait and
landscape frames with text below, previous/next/dots/keyboard/real touch swipe,
unchanged frame/text position across mixed orientations and phone overflow.
Existing upload, category, placeholder and public-page checks also passed.
An isolated rollout probe verified that failed album INSERT rolls back article,
cover and ordering together; before the album table exists a single cover still
saves/publishes, while multi-photo creation fails without a partial article.
Recovery preserves saved ordering, and media survives a server restart.

The owner must apply the reviewed album/category migrations and runtime grants,
then test a real multi-photo upload. No hosted migration, cloud setting, owner
content or Production release was changed. Production still predates the managed
photo renderer until the owner merges the feature PR to `master`.

## Album-aware editorial layout — 7 December 2026

The latest visual refinement removes the gallery's outer border, beige background
and image padding, enlarges the main photo and anchors arrows to the photo edges.
All-portrait albums show photos left/text right on wide screens; horizontal/square
and mixed albums keep text below. Every tablet/phone layout stacks image first.
The classification uses every photo and remains fixed while navigating. Visible
optimized thumbnails replace dots; their rail reveals the active item without
scrolling the page. Default title-based captions are hidden visually while image
alt text, custom descriptions and generated-image labels remain accessible.

Latest checks: lint, typecheck, a clean production build and 24 unit/config/security
tests passed. Chromium checked portrait-only, horizontal-only, mixed and single
albums at 1440px, 900px, 390px and a short 844x390 viewport. Checks included exact
phone sizing, border/padding/background removal, unchanged composition/text
position across slides, thumbnail rail navigation, arrows/keyboard/real touch
swipe, reduced motion, failure fallback and absence of horizontal overflow.
All media/data/auth were isolated fixtures in loopback usma_test. No hosted data,
Cloudinary quota, schema, credentials or settings were changed. This refinement
requires no migration or new environment variable; actual hosted photo quality
and final Preview appearance remain owner acceptance.

Organizational references reviewed for the club-photo presentation:
https://fcbayern.com/en/photos/2026/11/gallery-final-training-ahead-of-bundesliga-game-against-koeln
and https://www.fcbarcelona.com/en/photos/3944551/photos-from-the-training-session.
The layout, palette and orientation rules remain specific to this USMA site.


## Club selection and match-centre refinement (8 December 2026)

The opponent field is a searchable keyboard/touch combobox. It includes 16 Ligue 1
and 32 Ligue 2 clubs from the 2026/2027 LFP/LNFA directories, with exact source
URLs retained in `docs/data/clubs-sources.json`. This is a dated top-two-division
catalogue, not a claim to include every Algerian amateur club. Other opponents can
still be entered as text. MCA/JSK/French/Arabic aliases resolve to canonical names;
USMA is not offered as its own opponent. The server resolves only catalogue logos
and accepts no client-supplied logo URL. Existing `mca` records acquire the correct
public identity without changing their slug, score, visibility or stored data until
an explicit save. Static crests are small local WebP files; a failure falls back to
a neutral monogram. No provider account, API request per visitor, new dependency,
new environment variable or database migration is required for this UI/catalogue.

Match tabs now use compact padded segmented links with visible keyboard focus.
Fixture cards show club crests, readable score/status and venue/date. Detail has
a responsive white scoreboard, home/away labels, Algeria kickoff/stadium/competition
facts and a compact return link. Unknown information and demo/source states remain
explicit. It includes no invented statistics, polling or automatic score feed.

API research checked the official API-Football coverage/pricing/docs: Algeria Ligue 1,
Ligue 2 and national cups are listed; the free plan has 100 requests/day but limited
seasons, so current-season coverage must be checked in the owner's account before
integration. See https://www.api-football.com/coverage and
https://www.api-football.com/pricing . No API key/account/subscription or automatic
import was configured. A later connector should retrieve server-side, keep last
verified snapshots through outages, budget calls and preserve manual overrides.

Acceptance: search `m`, choose MCA by keyboard or touch, save/reload and see MC Alger
with its crest on public fixtures/detail. Check a custom non-catalogue opponent,
all three public tabs, 320/390px phone and desktop details, result 0–0, unknown time,
postponed/cancelled/live states, and hidden URLs remaining 404. No SQL is needed
beyond the already required `20261208120000_match_management` migration from PR #6.


## Persistent squad management (8 December 2026)

The squad follow-up builds on PR #7. The combined owner-testing host remains
https://usma-site-git-feat-admin-news-amina23aks-projects.vercel.app, preserving its
Google callback. Both PRs target master: accept/merge the match-club PR first, then
the squad PR. No Production merge or hosted data import is performed by the agent.

`/admin/equipe` supports bounded searchable/position-filtered lists, create/edit,
verified optional Cloudinary portrait, explicit publish/unpublish and archive.
Native confirmation dialogs focus Cancel and handle Escape/backdrop/pending/errors.
Player links remain fixed after renames; stale versions return conflicts.
Every read/write verifies the same exact Google administrator on the server.
Writes additionally enforce configured Origin, bounded strict JSON/Zod and a
separate 60/minute database-backed limit. Numbers are 1–99 or unknown, seasons
must be consecutive years, and client status/source/URL injection is rejected.
Only READY media assets with valid managed delivery URLs can become portraits.
The existing upload/verification/compression/quotas are reused in single-photo mode;
news retains its eight-photo behavior. Replacing/removing/archiving a portrait
never deletes the provider file.

Public squad/position pages, individual profiles and homepage squad cards read
only published database players per request, with bounded pagination and route
revalidation. Hidden/archived profile URLs have real HTTP 404. Configured database
failures have unavailable states, not resurrected prototype players. No-database
visual builds retain explicitly fictional sample profiles. Missing real portraits
use a jersey illustration rather than a fabricated face. Profile biographies are
escaped text, and missing nationality/number/presentation remain explicit.

The optional import includes the 28 player records displayed by LFP club 673 for
2026/2027, checked 2026-12-08. See `docs/data/usma-squad-source.json` and
https://www.lfp.dz/fr/club/673 . It is a dated, owner-reviewed source snapshot, not
a live feed or a guarantee of current availability. Only names, positions/roles,
numbers and nationality are included; source ages and placeholder portraits are
not copied. Import always creates drafts. Stable source keys, duplicate skipping
and name matching preserve existing manual edits, portraits, URLs and archived
states across repeat/concurrent imports. No import runs at build/migration time.

### Owner rollout for the squad

After pulling the combined `feat/admin-news` branch, generate the updated client:

```powershell
npm run db:generate
node --conditions=react-server --import tsx scripts/database.ts migrate --env-file .env.preview.local --target neondb
node --conditions=react-server --import tsx scripts/database.ts check --env-file .env.preview.local
```

Target: the existing **shared hosted demo Neon `neondb`**. Expected: seven reviewed
migrations, including `20261208150000_squad_management`. The new migration creates
only player enums/table/indexes/checks and a restricted photo FK. It does not
reset, drop, import or publish anything, nor change articles/matches/categories.
In Neon SQL Editor connected to that same database as owner, grant runtime access
(if `DATABASE_URL` still uses `usma_preview_app`):

```sql
GRANT SELECT, INSERT, UPDATE ON TABLE public.players TO usma_preview_app;
```

Use the actual limited runtime role if renamed; never add owner/migration
credentials to Vercel. The new table needs no runtime DELETE, schema CREATE or
migration-table access. Google/Cloudinary settings and the shared hosted database
choice stay unchanged. For localhost, use `.env`/`usma_dev`, migrate with
`--target usma_dev` and grant the same three player privileges to `usma_dev_app`
in local pgAdmin. These local data remain separate from Neon.

Open `/admin/equipe`, expand the LFP note and optionally import the 28 missing
players as drafts. Review/edit each record and publish only accepted profiles.
Importing does not supply approved portrait photography. Portrait uploads use the
existing automatic signed Cloudinary flow; a real hosted upload remains an owner
acceptance test, not something verified by fake-provider tests.

Acceptance: draft → publish → edit → unpublish/archive in an independent visitor
session; real 404 and persistence after refresh/restart; safe missing/replaced
portraits; repeated LFP import preserving edits and archived states; phone/desktop
forms, confirmations, source labels, search/position filters and public pagination.
Read-only Neon schema verification:

```sql
SELECT current_database(), to_regclass('public.players');
SELECT status, count(*) FROM public.players GROUP BY status ORDER BY status;
```

Remaining after acceptance: real contact delivery/spam controls, measured
performance/accessibility review, official content/assets and domain, hosted
backup/restore and monitoring/quota checks, then launch SEO/indexing approval.
API score automation, Arabic RTL and the independent store are later scoped work.

### Category deletion, article photos and opponent clubs (11 December)

Category deletion now recounts articles on the server while holding the existing
category locks. Empty categories need no replacement. Used categories show radio
choices excluding themselves, with a separately visible confirmation footer on
short/mobile screens. All article statuses, URLs and photos survive a transfer;
stale edits, a missing replacement and deleting the last category remain blocked.
The article photo editor no longer requests or displays recent-photo suggestions;
existing albums and automatic Cloudinary uploads stay available.

The squad dashboard opens on **published players**. Drafts and archives remain
explicit views; creating a new player opens its draft view. A draft is an
unpublished editorial record, not proof that someone left the first team. The
existing reviewed cleanup can archive untouched imported LFP drafts, preserving
published and edited players. No roster is deleted/published by this rollout.

`/admin/adversaires` adds/edit custom opponents (name, unique sigle, optional
verified logo) alongside the bundled catalogue. The match picker searches names
and sigles; its add-club link opens a separate tab to preserve unsaved match work,
and refocusing the picker reloads the directory. Logos use the existing signed
upload flow, prepared at 512 px maximum. Attachment requires a server-confirmed
READY asset within 1024 px / 1 MB; URLs/SVG/status injection are rejected. Removing
a logo never deletes its Cloudinary file. Custom club edits update exact matching
fixture names/logo snapshots atomically and invalidate stale match editors while
preserving scores, dates, publication and fixed URLs. New clubs do not publish
matches. Custom crests use bounded Cloudinary delivery sizes on public cards.

Owner setup after pulling the feature branch and installing/generating its client:

```powershell
node --conditions=react-server --import tsx scripts/database.ts setup-clubs --env-file .env.preview.local --target neondb
node --conditions=react-server --import tsx scripts/database.ts check-clubs --env-file .env.preview.local
```

This targets the same shared hosted demo Neon **neondb**, applies nine reviewed
additive migrations (the new one is `20261211180000_opponent_clubs`) and grants
only SELECT/INSERT/UPDATE on `opponent_clubs` to the configured runtime identity.
It imports/deletes/publishes nothing. Keep private migration credentials local;
no new Vercel variables, Cloudinary preset or hosted database are required.
Repeating setup is safe. For the separate local database, omit `--env-file` and
use `--target usma_dev`. Until setup, built-in opponents and free-text match
editing remain usable, while custom-club creation stays unavailable.

Acceptance: empty category deletion; used-category transfer/cancel/Escape and
visible footer at 320 px; article albums without recent suggestions; published
player default and new-player draft; new club with a real logo, picker search and
public home/away result crest; rename with an old open match editor returning a
conflict. Unit, isolated database and HTTP tests cover authorization, strict
input, verified media, duplicate/concurrent clubs and preservation of match data.
Local browser tests use an explicitly guarded fake upload provider, not a claim
that an owner Cloudinary upload or hosted cleanup has been performed.

### Permanent unused-player archives and public payload review (11 December)

PR #13 is merged (`f1fe827`). Published players remain the default admin view.
Archiving was deliberately recoverable; the owner now requested permanent removal
of surplus imported archives. Cleanup offers a separate, initially **unchecked**
permanent-deletion choice listing the exact archived names. The server recomputes
eligibility and versions in the existing serializable transaction. Published,
customized, photographed, unknown-source and still-draft players are excluded.
Existing draft archiving remains a distinct reviewed action. No Cloudinary asset
is deleted, and no cleanup runs during a build, page load or migration.

The new additive migration `20261211190000_unused_player_archives` installs a
restricted `SECURITY DEFINER` function with a fixed `pg_catalog` search path,
fully qualified objects, bound UUID/version arguments and no PUBLIC execution.
The function independently checks ARCHIVED status and the complete dated LFP
snapshot (source/name/position/role/number/nationality/season/empty biography/no
uploaded photo). Runtime receives EXECUTE on this function only, **not DELETE on
players**. Even a direct call cannot delete a published or customized player.
The migration installs behavior only: it changes no player record.

Owner activation from the project terminal after pulling this branch:

```powershell
node --conditions=react-server --import tsx scripts/database.ts setup-player-cleanup --env-file .env.preview.local --target neondb
node --conditions=react-server --import tsx scripts/database.ts check-player-cleanup --env-file .env.preview.local
```

Target remains the single shared hosted demo Neon **neondb**, with ten reviewed
migrations. Setup applies pending reviewed migrations, grants only restricted
EXECUTE to the configured runtime identity and verifies that general player
DELETE remains denied. Shared data do not imply shared role grants: if Production
uses a different runtime role, activate with that role’s private profile (and
`--confirm-production-migration` for APP_ENV=production), never an owner runtime
credential. It deletes nothing. Use the existing private local
migration profile; never place migration credentials in Vercel. Repeat setup is
safe. Preview can review cleanup but cannot apply it; after owner merge and
Production READY, open `/admin/equipe`, use **Nettoyer les anciens essais**, review
the archived names, explicitly select permanent deletion and confirm. This is
irreversible. Published and personalized profiles remain untouched. Without
activation, the permanent checkbox is disabled and the existing site still works.

Public homepage news now requests four summaries directly instead of fetching
20 and discarding 16. Squad card queries select only fields needed by cards and
portrait resolution; biographies and private media metadata are omitted. The
compact homepage squad skips its unused count query, remains bounded to 28 rows
before selecting 12 available portraits, and passes only card data to its client
carousel. Full player profiles keep their biography; the paginated squad keeps
its exact total. Public editorial data remain fresh per request, with existing
write revalidation, while static/PPR content and optimized CDN images retain their
existing caching. No cross-request cache of admin sessions or unpublished data,
new paid service, dependency or background polling was introduced.

Acceptance: declined/cancelled deletion preserves archives; missing function or
EXECUTE permission disables only permanent cleanup; confirmation removes only the
reviewed unchanged archives, retaining every published player and media file;
phone/desktop confirmation actions remain reachable; homepage squad/photo links
still work; profile edits appear after refresh and unpublishing returns real 404.
The automated suite exercises database-level protection, stale/forged batches,
HTTP authorization, lightweight public payloads and immediate visibility changes.
Hosted cleanup, a real Cloudinary upload, backup/restore, real-device performance
and quota/error monitoring remain owner acceptance or subsequent launch work.

### Backup/restore and operational checks (12 December)

PR #14 is merged (`7f9c87d`). The next operations pass adds a private-PC,
read-only logical backup with a shared PostgreSQL snapshot, integrity manifest
and per-table content/count verification. Its restore drill accepts only an empty
loopback `usma_restore_test`, refuses active/nonempty/hosted targets and restores
without clean/drop/reset. Runtime ACLs are not copied; PUBLIC execution is revoked
on restored restricted functions. Cloudinary binaries and private provider/account
settings require independent owner backup. No hosted backup/restore was run.

See [the operations and recovery guide](docs/operations-and-recovery.md) for exact
Windows commands, tool versions, private profiles, restore acceptance and incident
steps. Backups are compressed, not encrypted, and must live outside Git in private
encrypted storage. Nothing runs automatically at build/deploy/page load.

`npm run ops:health -- https://usma-site.vercel.app/api/health` validates exact JSON,
status, timeout and redirects, so Vercel login HTML cannot become a false success.
A manual-only GitHub availability workflow is supplied after merge, with no cron,
new service, outbound alert recipient or provider-secret requirement. The current
public health endpoint still reports only coarse core-table readiness.

Next's request-error hook logs only sanitized operational context/fingerprints;
the auth logger emits allowlisted codes without OAuth metadata. Unsupported extra
Google callback path segments now return private 404 before invoking NextAuth,
removing the specific unexpected-path error noise observed in read-only logs.
Authentication providers, allowlist, session security and deployment protection
are unchanged. Core outage/recovery and redaction checks use disposable databases.

Owner acceptance: make/verify a real private backup; restore it only to the empty
local drill target; inspect content/media links and restricted permissions;
run the health command (protected is distinct from unhealthy); verify real Google
login and the existing signed upload after Preview review. Hosted restore history,
independent photo backup, automatic monitoring/budget alerts and real-device
performance measurements remain owner or later launch checks.


Backup troubleshooting: Windows instructions now invoke
`node --import tsx scripts/backup-database.ts` directly, avoiding npm flag
forwarding issues. Run `diagnose --env-file .env.preview.local --target neondb
--pg-bin "C:\Program Files\PostgreSQL\18\bin"` first (one line). It exercises the
read-only native snapshot/schema path without creating an archive or exposing
schema/credentials. Native failures report bounded, fixed safe codes and phases;
raw stderr is never printed. See the recovery guide for the complete commands.
Hosted backup success remains an owner check; no real credentials are available
in CI and a passed diagnostic is not proof of a verified backup.

### Verify an existing local restore (14 December)

PR #15 is merged. When `restore-drill` refuses a nonempty `usma_restore_test`,
`verify-restore` now compares that existing local copy to the selected backup
without deleting or restoring anything. It verifies archive integrity, exact
public-table names/counts/content fingerprints and absence of PUBLIC execution on
public SECURITY DEFINER functions, using a read-only repeatable-read transaction.
The loopback/name/query-parameter guards remain enforced. A difference fails
without changing data or grants; the original restore still requires emptiness.
No native PostgreSQL tool is invoked for this verification.

```powershell
node --import tsx scripts/backup-database.ts verify-restore --backup "C:\USMA-Backups\YOUR_BACKUP_DIRECTORY\database.dump" --restore-env-file .env.restore.local --target usma_restore_test
```

Expected: `verified: true`, `readOnly: true`, `restrictedFunctions: true`. See
[the recovery guide](docs/operations-and-recovery.md) for scope and owner checks.
This verifies the backup snapshot, not current Neon content, full schema parity,
provider media or hosted grants. No migration, dependency, hosted data change or
provider configuration is required. The owner created and integrity-verified a
real Neon backup on 13 December and confirmed the existing local copy on
14 December: 10 matching tables, readOnly:true and restrictedFunctions:true.


### Public loading, navigation and readability review (14 December)

The next focused pass uses the same four local font families/weights in WOFF2:
644,064 source font bytes become 216,020 (about 66% smaller), with Unicode maps,
glyph counts and metrics preserved. Original TTFs and OFL licences remain.
Contact and Partners now close the mobile menu and identify the current page.
Viewport minimum heights prevent the footer from jumping when news/squad data
arrive, and secondary text/over-photo navigation contrast is stronger.

See [the public review and owner checks](docs/public-review.md) for before/after
file sizes, exact browser coverage and limitations. Lint/types/build, 48 unit
tests and 18 local production-mode page/viewport checks passed; the selected axe
rules reported no WCAG A/AA violations. This is a local sample-data review, not a
field Core Web Vitals measurement or real hosted admin acceptance. PR #16 is a
separate prerequisite. No database migration, account setting, production content,
mail service or provider plan changes are involved.
