# USM Alger Website Demo

A responsive website concept for USM Alger. The demo covers club news,
fixtures and results, squad and player profiles, club history and trophies,
sponsors, and a merchandise preview. The admin area will support editorial
publishing and match updates.

Use clearly labelled demo content and approved assets or placeholders.
Verify club facts and confirm permission to use official branding, player
photos, and sponsor assets before public release. Checkout, payments, and
customer accounts belong to the separate store project.

## Project status

- The Next.js starter runs locally on Windows.
- The repository is on GitHub and has been deployed to Vercel.
- French LTR public pages and an interactive admin UI prototype are implemented
  with fictional editorial/player content, sourced honours/history and locally stored images. Public database persistence and real admin authentication are planned.
- The database-foundation branch adds Prisma 7.10.1, reviewed PostgreSQL migrations,
  guarded setup commands and a read-only local/Preview status page. Its real-PostgreSQL
  tests used only an isolated `usma_test`; owner `usma_dev` and hosted Preview
  connectivity are pending private configuration. No hosted database was provisioned.
- Vercel Production is served from `master` at https://usma-site.vercel.app.
  Deployment metadata and alias mapping were verified on 2 December 2026.
  Vercel SSO protection is enabled with `all_except_custom_domains`; this was
  verified through project settings metadata, not a signed-out visual test.

Update this section as each milestone is verified.

## Local development

Use Node.js 24 LTS and npm. On a fresh checkout with the committed lockfile,
open PowerShell in the repository root and run:

    npm ci
    npm run dev

Open the URL printed in the terminal, usually http://localhost:3000.
Use Ctrl+C to stop the development server.

Run `npm run lint`, `npx tsc --noEmit`, and `npm run build` to check the
project. `npm test` runs database-configuration safety tests. `npm run test:db`
requires an explicitly configured isolated loopback `usma_test` database.
The demo uses locally hosted Barlow Condensed and Source Sans 3 fonts; the public
static pages still build without database credentials or an external image service.

## Stack and environments

- Foundation: Next.js App Router, TypeScript, Tailwind CSS, and npm.
- Database foundation: standard PostgreSQL, pinned Prisma 7.10.1, the `pg` driver
  adapter and reviewed migrations. Server-side Zod validation will accompany
  authenticated write features. No provider-specific Neon SDK is used.
- Planned admin authentication: Auth.js with an established provider.
- Local development: PostgreSQL 18 on `localhost:5432`. The application
  database is `usma_dev`. Verify the connection during the Prisma task.
- Vercel Preview: a separate hosted PostgreSQL database with demo data.
- Official production: dedicated credentials and a separate database,
  configured when the owner approves the release.

The public demo builds without database credentials. See
[Database setup and owner checks](docs/database-setup.md) for the exact Windows,
role, environment, migration and seed steps. [.env.example](.env.example) contains
local placeholders only. Use `.env` locally and an optional private
`.env.preview.local` when manually applying Preview migrations.

`npm ci` generates Prisma Client; it never connects, migrates or seeds a database.
`/setup/database` is a read-only configuration/connection check in local/Preview
and is disabled on Production builds. Missing credentials produce a clear setup
state without breaking the public demo. The status never reveals credentials,
server addresses or connection strings.

No hosted provider or paid plan is required to complete local setup. If the
owner selects Neon, [the optional Preview guide](docs/preview-database-neon.md)
explains separate runtime/migration roles and Vercel Preview variables. The
[Production guide](docs/production-database-neon.md) uses a second project,
an explicit migration confirmation and a minimal read-only `/api/health` probe.
Windows migration/seed examples invoke Node directly to preserve `--target`.

Enter real secrets in the documented local environment file or in the
appropriate Vercel environment. Keep secrets, database URLs, and database
backup files out of Git.

## Review and deployment

Work on a feature branch and open a pull request targeting `master`.
The owner reviews the Vercel Preview on a phone and desktop, then merges.

Before sharing a demo URL, verify access protection in a browser signed out
of Vercel. Apply `noindex` to deployments that are still demos, including
the Production URL if it serves the demo. Access protection controls who
can open the site. Indexing directives guide search engines.

Record which branch deploys to Production, which URLs a merge updates, and
how the demo is protected. Mark each item as pending until verified.
The owner controls when the official site becomes public.

## Milestones and acceptance

1. **Homepage foundation.** Verify the French LTR layout, working
   navigation, useful 404 page, readable typography, and easy-to-find
   latest score and next kickoff on a narrow phone.
2. **Database integration.** Verify the local application connects to
   `usma_dev` and Vercel Preview connects to a separate hosted database
   with demo data. Verify the migrations against their intended targets.
3. **News workflow.** Sign in, save a draft, publish it, and unpublish it.
   Check the public listing and direct URL in a separate visitor session.
   A draft or unpublished article returns 404 on its public URL. If the
   saved status needs confirmation, use a read-only pgAdmin query against
   the database used by the environment under test.
4. **Match workflow.** Update a score and verify it on the homepage and
   match centre. A `0–0` result is a valid score. An unknown score and an
   unknown kickoff have clear display states. The server rejects negative
   scores.
5. **Club pages and demo readiness.** Review news and player pages,
   history and trophies, sponsors, and merchandise links. Check image
   crops, keyboard navigation, reduced motion, and demo access. Restore
   a backup to a separate database and verify row counts and sample records.

See `AGENTS.md` for implementation and handoff instructions.

## Implemented visual routes

- `/`: homepage with linked news and player previews.
- `/actualites` and `/actualites/[slug]`: category filtering and article layouts.
- `/matchs` and `/matchs/[slug]`: fixtures, results, and match detail pages.
- `/equipe` and `/equipe/[slug]`: squad groups and player profiles.
- `/histoire`: sourced dated chapters and an interactive visual timeline.
- `/palmares`: seven senior honour categories, complete year register and expandable stories.
- `/partenaires`: sourced SERPORT, Macron and realme logo presentation.
- `/boutique`: merchandise preview and an explicit unavailable-store state.
- `/contact`: local form validation and a simulated confirmation.
- `/admin`: explicitly public UI prototype with local article editing,
  publishing/unpublishing previews, score editing, and a read-only squad view.

The admin prototype is a design review tool. It has no authentication or
server write endpoint. Its state resets when it is remounted or reloaded,
and changes do not update the static public pages. The contact form sends
and stores no data. Real authentication, persistence, uploads, and delivery
remain future work.

The demo emits `noindex, nofollow`. Verify Vercel access protection separately.

## Approved homepage direction

The homepage follows the owner-selected Claude prototype with warm off-white surfaces, white bordered cards, 14px image/card corners, 10px buttons, a photographic hero, and an overlapping match strip. It includes news, squad, history, trophy, merchandise, and partner previews. Navigation links to the corresponding visual routes.

`public/images/concept-assets.webp` was generated for this demo with OpenAI image generation. It depicts a fictional crowd, player, trophy, and kit. The same portrait and product composition are reused as temporary concept assets. Replace them with approved individual photographs before an official release. No external image or font download is required to build.

The GitHub default and Vercel Production branch are `master`. The verified
Production alias is https://usma-site.vercel.app. Production remains a noindex
demo; its current protection metadata is recorded above. The owner explicitly
requested this release to Production on 2 December 2026.

The font files in `app/fonts/` come from Google Fonts and are distributed with their SIL Open Font License files. They are loaded locally through `next/font/local`.

## Remaining delivery stages

1. Approve desktop/mobile layouts and replace repeated concept imagery.
2. Complete owner configuration for the prepared Prisma/migration foundation:
   verify local `usma_dev`, then a separate hosted Preview connection and safe
   runtime roles. Provider choice remains with the owner.
3. Add real admin authentication and authorization tests, then replace the
   local news simulation with persistent draft/publish/unpublish behaviour.
4. Connect fixtures and player data; verify cache freshness and validation.
5. Add approved upload handling if needed. Complete error states, monitoring,
   backup restoration, and pre-release checks.
6. Obtain verified content and asset permissions, review public-launch privacy
   requirements, and prepare indexing and metadata for the approved domain.
7. Add Arabic RTL and the independent store as separate subsequent scopes.


## Current visual refinement

The navbar overlays the homepage and squad hero transparently, then gains a
warm-white background after scrolling. Header and crest dimensions stay fixed
at each breakpoint; scroll uses separate enter/exit thresholds and requestAnimationFrame
to avoid resize feedback. Other routes reserve the same header space. The owner-requested top banner, navbar wordmark, right-hand
fixture CTA and default `USM Alger · Concept` page label have been removed.
A discreet footer explains the illustrative editorial/player/product content.

News: one large latest editorial selection on the left and three smaller
stories on the right. The owner-requested removal of the lower four-card rail
includes its arrow controls. All eight stories remain in the news archive.
The content is still fictional; no real-time feed exists.

Honours: `/palmares` and the homepage offer seven senior-men's categories,
all recorded winning editions/seasons, and a `+` disclosure that illuminates
the selected object and opens the story to its right (below on small phones).
The complete register separates four D2/group first places from major honours.
There are 25 listed major honours and four D2/group first places as of the
research date, 28 November 2026. Youth, friendly and regional competitions
are outside this register. Every category carries its source URL in
`lib/club-content.ts`. Trophy shapes remain artistic interpretations.

The team has a new campaign photograph, position filters and a shared layout
for illustrative player profiles. History now has a Casbah-led hero and seven
selectable dated chapters with original French copy. Historical source URLs remain
in `lib/club-content.ts`; the owner-requested visible history source link is removed.
The shop presents four distinct generated concepts (two jerseys, a jacket and a
scarf) with smaller images and expandable descriptions. The grid has four columns
above 1050px and two below; there is no checkout or stock.

Article detail derives orientation from static image imports and their intrinsic
width/height in `lib/article-media.ts`. Landscape (including square) assets appear
above a centred reading column. Portrait assets appear left of the copy on
desktop. Both stack image then text at 760px and below, with full-image
`object-fit: contain` rendering. Cover assets are the existing landscape crowd/
team photos and portrait trophy/jersey concepts. News filters stay underlined;
trophy competition buttons use the restored rounded, red-selected pill design. Trophy hover/focus adds a light sweep and glow;
clicking the object or `+` opens the same story. Reduced-motion preferences
disable motion. Results display the USMA crest; fictional opponents use neutral
letter shields. The sponsor strip remains without its old heading; the lower
news rail has been removed entirely.

The partner strip uses original files for SERPORT, Macron and realme in a
monochrome presentation. These are the partners supported by the researched
2026/27 kit and partnership reports, not a guaranteed complete sponsor roster.
The footer includes club social profile links, the Omar-Hamadi address and a
map link, plus the Stade du 5-Juillet landmark. A current general club phone
number was not reliably confirmed and has not been published. Social profile
ownership and the final sponsor roster should be confirmed with the club.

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

### Verification and owner review

ESLint, TypeScript and the production build pass. HTML checks cover 27 concrete
pages: one H1, noindex, unique IDs, valid internal routes and image references.
Production HTTP checks verify nine routes return 200 and an unknown route 404.
Interactive visual QA remains pending when the protected Vercel Preview cannot
be opened by the agent and the local browser relay is unavailable. No automated
security claims are made by these presentation checks.

1. At 375px and desktop width, scroll repeatedly through the first 100px on `/`
   and `/equipe`: the crest must remain the same size without a page jump. The
   header starts transparent, then becomes opaque; open/close the phone menu.
2. Open `/actualites/les-tribunes-donnent-le-tempo` (landscape): copy below the
   photo on desktop. Open `/actualites/les-couleurs-au-quotidien` (portrait):
   photo left/copy right. At 375px both must stack photo above text, without
   image distortion, horizontal overflow or headings hidden by the fixed header.
3. On `/palmares`, hover or keyboard-focus the cup, then click it or `+`. Select
   categories/years and confirm the correct story. Repeat with reduced motion.
4. On `/histoire`, read each dated chapter and use previous/next; the visible
   source CTA is absent. On `/matchs`, select results: crest visible, 0–0 preserved.
5. On `/`, confirm one lead story plus three supporting stories with no lower
   scrolling news rail or arrow controls. On `/palmares`, rounded competition
   buttons return and the selected one is red. Product previews still have
   four desktop columns and two phone columns. No purchasing action exists.

The previous visual release required no database configuration. For this
database foundation, follow the dedicated setup guide and keep this PR in
Preview until the owner reviews it. No Production credentials, migrations or
deployment protection settings are changed by this feature.


## Database foundation verification

- Models: `Article` and `Match`, draft/published/archived news states, nullable
  kickoff and score fields, UTC timestamps, unique slugs and list indexes.
- SQL CHECK constraints reject negative/incomplete scores, finished matches
  without a score, invalid cover dimensions and published articles without a timestamp.
- Server-only public-query helpers exclude drafts, archived articles and future
  publications. They are not wired into public pages yet; HTTP draft 404 and
  anonymous-write tests belong to the subsequent authenticated publishing feature.
- No new write endpoint or real admin login is added in this PR.
- Six configuration tests and eight real PostgreSQL integration tests passed
  against disposable `usma_test`, including persistence after reconnecting and
  a runtime role without schema creation, table ownership or migration-table writes.
- Demo seed was run twice and retained exactly two articles/two matches.
- HTTP tests verified ready/missing/unreachable states without exposing connection
  details, and a real Production build returned 404 for `/setup/database`.
- Fresh `npm ci` generated the client and built the Preview with no database credentials.
- Owner Windows `usma_dev` and hosted Preview remain unverified until privately
  configured. Production remains the existing static demo on `master`.

Migration-role setup also grants database-level CREATE only on `usma_dev` to
`usma_dev_migrator`, because Prisma can issue CREATE SCHEMA IF NOT EXISTS public.
The role remains NOSUPERUSER/NOCREATEDB/NOCREATEROLE; the runtime role gets no
CREATE privilege. This was verified with a separate non-owner PostgreSQL migration role.

### Hosted database handoff

Production migrations are refused unless the exact target and
`--confirm-production-migration` are supplied with a private migration URL.
Demo seeding is always refused in Production. No migration runs at Vercel
build time. `/api/health` is available for browser checks in either hosted
environment and returns only an OK/unavailable status; `/setup/database`
remains unavailable in Production. A health result does not prove publishing,
authentication, backups or that the static public pages read the database.
HTTP checks also confirmed `/api/health` returns 200 with a migrated limited-role
connection, 503 with missing Production configuration, and 405 for POST.
No owner database credentials or Vercel environment values were changed.
