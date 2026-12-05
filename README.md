# USM Alger website demo

A French LTR club website with a connected editorial workflow: homepage, news,
fixtures/results, squad, history, honours, partners and a merchandise preview.
Arabic RTL and the independent store remain later scopes. Keep fictional content
and generated imagery identifiable until the club supplies approved material.

## Verified state and current feature

- The owner demonstrated local PostgreSQL `usma_dev` and Vercel Preview/Neon
  connectivity with two articles/two matches on 5 December 2026.
- Database foundation PR #2 is merged into `master`, the Production branch.
  The Production alias is https://usma-site.vercel.app. Online Production
  database health and password-login acceptance still require owner verification.
- The owner chose ONE hosted Neon demonstration database (`neondb`) shared
  by Preview and Production. Local `usma_dev` stays separate. Deployment
  environment labels do not create separate databases. Do not provision a
  second hosted database for this demo without a new instruction.
- `feat/admin-news` replaces the public local-state admin simulation with
  single-admin email/password access and persistent news. The private admin email
  and Argon2id password hash are configured by the owner; no public registration.
- Homepage news, the paginated/category archive and article detail read published
  database records. Drafts, archived items and future publications are excluded.
  A pre-stream visibility check gives hidden article URLs a real HTTP 404.
- No owner database, account, secret, paid resource, Vercel environment
  variable or deployment-protection setting was changed by the implementation.
  Private admin configuration and owner acceptance remain pending.

## Stack and commands

Next.js 16.4.6 App Router, React 19, TypeScript, Tailwind 4, PostgreSQL, pinned
Prisma 7.10.1/pg adapter, stable NextAuth 4.24.15 (Auth.js) and Zod 4.6.7.
NextAuth provides Credentials sign-in, encrypted JWT sessions and CSRF protection.
`hash-wasm` 4.13.0 provides portable Argon2id hashing on Windows, Node and browsers
without a native compiler or external hashing service; Zod validates server inputs.
No provider-specific database SDK, animation library or upload service is added. Fonts and approved concept images are served locally.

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

`npm test` covers configuration, credential versioning and identity restrictions, origin/body validation
and input constraints. `npm run test:db` needs an explicitly isolated loopback
`usma_test` with both migrations and a limited runtime role. `npm run test:http`
needs a loopback production test server, that isolated database and test-only
auth credentials. It creates records and must never target Neon or `usma_dev`.

Read [Password admin/news setup](docs/admin-news-setup.md) for exact migration,
password preparation, environment-variable and browser acceptance steps.
[Arabic owner walkthrough](docs/admin-news-setup.ar.md) explains each manual step
and the remaining delivery plan. [Database setup](docs/database-setup.md) retains
local onboarding details.

## Three settings locations

| Location | Purpose |
| --- | --- |
| `.env` on the owner's PC | Local `APP_ENV=development`, `usma_dev` DB URLs and local login settings |
| `.env.preview.local` on the owner's PC | Private migration/check profile for the shared hosted demo DB; `APP_ENV=preview`, expected DB `neondb` |
| Vercel Environment Variables | Runtime DB and admin settings scoped to Preview or Production |

Real `.env*` files remain ignored; only [.env.example](.env.example) is tracked.
Never prefix credentials with `NEXT_PUBLIC_`, commit backups, or paste secrets
in chat/PRs. Database migration-owner `DIRECT_URL` stays on the owner's PC.

Vercel Preview and Production use the same limited pooled `DATABASE_URL` and
`EXPECTED_DATABASE_NAME=neondb`, but their `APP_ENV` values are respectively
`preview` and `production`. Each has its own canonical `NEXTAUTH_URL` and private
session secret. `ADMIN_EMAIL` is one exact authorized email; `ADMIN_PASSWORD_HASH`
is an Argon2id PHC value, never a plaintext password. `/setup/admin-password`
creates a hash and random session secrets entirely in the owner's browser. It
sends no password/hash to the server, changes no configuration, creates no account
and never reads server secrets. Copy values privately into Vercel; no Google Cloud
client, mailbox password or email delivery service is required.

## News and admin behaviour

- `/connexion`: email and site-password sign-in. Missing settings disable login; no test bypass
  is deployed. A temporary deployment URL redirects to the configured stable
  host so credentials and cookies stay on the configured host.
- `/admin`: protected, paginated article management. Save creates a draft;
  publish, edit, unpublish and archive persist in PostgreSQL. Images are chosen
  from the existing local asset catalogue; arbitrary URLs/uploads are deferred.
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
- Landscape illustrations appear above the text; portrait illustrations appear
  left of text on desktop and above it on phones. Existing photo framing,
  typography, news hierarchy and reduced-motion handling are retained.

The additive migration `20261205130000_admin_request_limits` creates only the
transient `request_limits` table/index/check. Existing articles/matches remain
untouched. Grant its CRUD access to the limited runtime role after migration.
Password sign-in allows 10 attempts per ten-minute fixed window/client key,
plus 50 verification attempts per ten-minute window/deployment across source
IPs. Rate limits are checked before password verification. News writes allow
60/minute/admin subject. Atomic counters work across
instances, use HMAC-derived identifiers and expire through cleanup during later
accepted activity. These controls do not replace monitoring or traffic budgets.

`/setup/database` is a read-only local/Preview diagnostic and is 404 in Production.
`/api/health` is a coarse read-only 200/503 probe for expected DB and required table
read access. A healthy result does not prove admin login, uploads or backups.

## Review and release

1. Work in a feature branch and open a PR targeting `master`.
2. Push for Vercel Preview; the owner privately configures admin credentials and applies the
   reviewed migration/grant before testing login and publishing.
3. Verify a draft stays hidden, publishing appears in a visitor session,
   unpublishing returns 404, values survive reload, unauthorized writes fail,
   logout closes access and mobile/keyboard layouts remain usable.
4. The owner merges when satisfied. A merge to `master` publishes code to
   https://usma-site.vercel.app; it does not move/reset/import database contents.
5. Configure Production admin values before accepting the Production admin flow.

The demo remains `noindex, nofollow`, including Production. Vercel access
protection is separate from application admin authorization and indexing.
Previously verified metadata showed SSO protection `all_except_custom_domains`;
current signed-out behaviour needs an owner check. Do not weaken protection or
create public bypass/share links as part of implementation.

## Routes and remaining work

| Area | Current state / next acceptance |
| --- | --- |
| Homepage, history, honours, partners, shop preview | Visual routes implemented; verify approved club facts/assets and final mobile composition |
| `/actualites`, `/actualites/[slug]`, `/admin`, `/connexion` | Connected news implementation prepared; owner private admin setup and deployed acceptance pending |
| `/matchs`, `/matchs/[slug]` | Still illustrative; next feature connects admin score/fixture edits, statuses, zero vs NULL and Algerian kickoff display |
| `/equipe`, `/equipe/[slug]` | Still illustrative; connect player data and approved portraits, then add protected management |
| `/contact` | Local validation and simulated confirmation only; choose and implement real mail delivery with spam controls if required |
| Images | Local curated/generated assets; later approve storage, upload permissions, size/type limits, responsive variants and deletion rules |
| Store | Four concept products, no stock/cart/payment/customer accounts; independent store is separate scope |

Delivery order after news acceptance:

1. Match and fixture persistence, protected edits and public freshness tests.
2. Player/squad persistence and approved individual media.
3. Approved image uploads and real contact delivery, if included in the MVP.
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


## Password login details

The owner changed the authentication choice from Google to email/password on
5 December 2026. The site password must be unique and different from the mailbox
password. Minimum 15 and maximum 128 Unicode characters; spaces are supported.
The setup form also rejects passwords with fewer than five distinct characters;
this is not a comprehensive breached-password check. Use a password manager.

Argon2id uses 64 MiB, three iterations, parallelism one, a random 16-byte salt
and 32-byte output. The server accepts only this reviewed PHC format and compares
the derived bytes using `timingSafeEqual`. A different email still incurs the same
hash check for a well-formed password. Signed JWT claims bind identity to the
current hash/email version; changing either and redeploying invalidates old
sessions. Old Google sessions are rejected. Login errors do not disclose which
credential failed. Cookies remain HttpOnly, Secure on HTTPS and SameSite=Lax.

This single-admin deployment does not include self-service registration,
password-reset emails, multiple admin accounts or MFA. Reset is owner-controlled:
generate a new hash, update private environment values and redeploy. Before a
client launch, review MFA/passkeys, recovery, monitoring, abuse thresholds and
individual staff access. Password login is not inherently stronger than a
well-protected Google account with MFA.

## Verification record

On 5 December 2026 the replacement password flow passed:

- ESLint, TypeScript and the production build; `npm audit --omit=dev` reported
  zero known vulnerabilities with the documented compatible overrides.
- 14 configuration/security unit tests, 14 real PostgreSQL integration tests
  and six HTTP tests (34 total), all writes isolated to loopback `usma_test`.
- Actual Credentials/CSRF sign-in with correct and incorrect passwords, restricted
  email, old Google/stale credential/tampered/expired session rejection, and the
  persistent login limiter. Argon2id verification supports Unicode and spaces.
- Real Chromium login/logout and news draft/publish/unpublish forms, saved records
  after reload/server restart, phone/desktop portrait layout, keyboard focus,
  reduced motion and no phone overflow.
- Browser-only setup generated a hash accepted by an independent library verify
  call, sent no POST and cleared its displayed values on request.
- HTTPS auth emitted HttpOnly/Secure/SameSite=Lax cookies. Missing private config
  kept login disabled and protected reads at HTTP 401.

Owner-configured login on the protected deployed Preview and Production remains
an acceptance step. No owner/Neon/Production data, cloud credentials or protection
settings were changed. No independent security audit is claimed.
