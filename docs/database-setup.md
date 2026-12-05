# Database foundation: owner setup and acceptance

This guide describes local database onboarding. The admin/news feature now connects public news and protected editorial writes; see `admin-news-setup.md` for Google login and current deployment steps. Matches and squad pages remain illustrative. No unauthenticated write API is added.

Verified in the coding environment: PostgreSQL 18, initial migration, persistence across independent clients, repeatable demo seeding, public-query draft/future visibility rules, non-negative/nullable score rules, and a runtime role without schema/migration-table privileges. These checks used ONLY an isolated loopback database named `usma_test`.

Not verified yet: the owner's Windows `usma_dev`, a hosted Preview database, or any Production database. No hosted resource or paid subscription was created. No Vercel database credentials were configured by this PR.

## 1. Get the feature on Windows

Keep current work saved/committed before switching branches. In VS Code PowerShell:

```powershell
cd C:\usma\usma-site
git status
git fetch origin
git switch --track origin/feat/database-foundation
npm ci
```

If you already have that local branch, use `git switch feat/database-foundation` instead. `npm ci` installs the lockfile and generates Prisma Client; it does not connect to any database or apply migrations. Generated client files are ignored by Git. Use the committed Prisma 7.10.1 CLI via the npm scripts; do not install an unpinned `prisma@latest`.

## 2. Inspect existing usma_dev before changing it

Your existing PostgreSQL installation and `usma_dev` are sufficient for local development. Do not create another local server and do not delete existing databases.

Open pgAdmin > PostgreSQL server > Databases > usma_dev > Query Tool. Run these read-only checks:

```sql
SELECT current_database();
SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename;
```

Expected target: `usma_dev`. The initial migration assumes an empty application schema. If `articles`, `matches` or other application tables already exist, stop and review their schema/data before applying the migration. Do not reset, drop, force-push or delete data to get past a migration error.

## 3. Create separate local migration and runtime roles

Still connected to `usma_dev` as `postgres`, review and run `docs/sql/local-roles.sql`. It checks the database name before making changes, creates missing dedicated roles, and grants schema creation only to the migration role. PostgreSQL requires database-level CREATE for Prisma’s CREATE SCHEMA IF NOT EXISTS statement, even when public already exists; this permission is scoped to usma_dev and does not allow creating other databases. The runtime role receives neither database nor schema CREATE. If either role already exists with unexpected privileges or is used elsewhere, review it first.

In pgAdmin > Login/Group Roles, refresh the list. Open each role's Properties > Definition and enter a private password, then Save:

- `usma_dev_migrator`: schema migrations only.
- `usma_dev_app`: application queries only.

Do not paste the passwords into chat, commit them, or use the PostgreSQL superuser as the application's runtime identity.

## 4. Create your private local .env

The project consistently uses `.env` for Prisma CLI and Next.js. Preserve any existing file rather than overwriting it:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
code .env
```

Fill the real passwords privately:

```dotenv
APP_ENV=development
EXPECTED_DATABASE_NAME=usma_dev
DATABASE_URL="postgresql://usma_dev_app:YOUR_ENCODED_PASSWORD@localhost:5432/usma_dev?schema=public"
DIRECT_URL="postgresql://usma_dev_migrator:YOUR_ENCODED_PASSWORD@localhost:5432/usma_dev?schema=public"
```

Use URL-encoded credentials if the password contains URL-reserved characters such as `@`, `:`, `/`, `%`, `#` or `?`. A password manager can generate a long random alphanumeric password to simplify URL handling. `.env` and `.env.preview.local` are ignored; only the placeholder `.env.example` is tracked. Check for older `.env.local` files: Next.js gives them higher priority, so conflicting database values must be resolved privately before testing.

## 5. Apply the reviewed migration and grant table access

Target: local `usma_dev`. The migration only adds enums, `articles`, `matches`, indexes and CHECK constraints. It never resets or drops anything.

```powershell
npm run db:validate
node --conditions=react-server --import tsx scripts/database.ts migrate --target usma_dev
```

The command verifies BOTH connection strings resolve to the expected database before applying reviewed migrations. It requires an explicit target. Production is blocked by default; the separate hosted guide documents a deliberate migration-only confirmation. Demo seeding always refuses Production. These safeguards cover the supplied npm wrappers; direct administrator SQL/Prisma CLI access still has its own authority and must be handled carefully.

Use these direct Node commands on Windows: some PowerShell/npm combinations consume `--target` instead of forwarding it through `npm run`. The direct invocation keeps the same target guard. Keep Prisma pinned to 7.10.1; an update banner is not an instruction to install a release candidate.

After the migration succeeds, run `docs/sql/local-table-grants.sql` in pgAdmin as `postgres` on `usma_dev`. This grants the runtime role only the business-table CRUD privileges it needs, not table ownership, schema creation or migration-table writes.

Then:

```powershell
npm run db:check
node --conditions=react-server --import tsx scripts/database.ts seed --target usma_dev
npm run db:check
npm run dev
```

`db:seed` explicitly creates two fictional articles (one draft, one published) and two fictional matches (one 0–0 result, one unknown kickoff/score). Repeating it does not overwrite or duplicate those records. Do not use this demo seed on real Production data.

Open http://localhost:3000/setup/database. Expected: `Connexion et tables vérifiées`, environment `development`, and at least 2 articles / 2 matches after seeding. This screen proves connection/table access. Complete `admin-news-setup.md` to configure Google and test persistent news.

## 6. Confirm persistence with read-only SQL

In pgAdmin / `usma_dev`:

```sql
SELECT current_database();
SELECT slug, title, status, published_at FROM public.articles ORDER BY created_at;
SELECT slug, status, usma_goals, opponent_goals, kickoff_at FROM public.matches ORDER BY created_at;
```

Expected: both seed articles exist with different statuses. `demo-resultat-zero` has two zero scores. `demo-rencontre-a-confirmer` has NULL scores and kickoff. Restart the app and run `db:check` again; the records remain.

To verify runtime privileges without mutating data:

```sql
SELECT has_schema_privilege('usma_dev_app', 'public', 'CREATE') AS can_create_schema_objects,
       (has_table_privilege('usma_dev_app', 'public.articles', 'SELECT')
        AND has_table_privilege('usma_dev_app', 'public.articles', 'INSERT')
        AND has_table_privilege('usma_dev_app', 'public.articles', 'UPDATE')
        AND has_table_privilege('usma_dev_app', 'public.articles', 'DELETE')) AS can_use_articles,
       has_table_privilege('usma_dev_app', 'public._prisma_migrations', 'UPDATE') AS can_edit_migration_history;
```

Expected: false, true, false. The runtime role must not own the business tables or inherit their owner role.

## 7. Optional hosted Preview database

Local PostgreSQL remains the local development database. Vercel runs remotely and cannot connect to your PC's `localhost`. To exercise real database queries on Vercel Preview, configure a separate hosted PostgreSQL database. Neon is one option; Supabase and other standard PostgreSQL providers are also possible. The app uses Prisma's standard PostgreSQL adapter, not a Neon-specific API.

Do not buy a plan or connect a Production database just to finish this PR. A Preview without credentials still builds and displays the explicit configuration-required state at `/setup/database`. Production is unaffected because this feature remains in its review branch.

For optional Neon-specific setup, see `docs/preview-database-neon.md`. Provider choice can be deferred until the owner reviews costs and delivery requirements.

## 8. Preview environment variables

Once a hosted Preview database is ready, add these to Vercel > usma-site > Settings > Environment Variables:

| Key | Target | Value |
| --- | --- | --- |
| `APP_ENV` | Preview only | `preview` |
| `EXPECTED_DATABASE_NAME` | Preview only | actual Preview database name, e.g. `neondb` |
| `DATABASE_URL` | Preview only | hosted pooled URL using the limited runtime role and TLS |

For this task, restrict them to `feat/database-foundation` if the UI offers a branch selector. Use secret/sensitive storage for the connection string. Do not add migration-owner `DIRECT_URL` to the deployed application: migrations run manually from your private local profile. Never prefix database variables with `NEXT_PUBLIC_`.

After saving variables, redeploy the feature branch. Open its Preview URL plus `/setup/database`. Expected: environment `preview`, ready status and the seeded row counts. No hostname, username, password or connection URL is rendered. A bare environment label is not independent proof of the provider project: also confirm that both URLs were copied from the intended dedicated Preview project/branch.

Nothing applies migrations or seeds automatically during install/build. `/setup/database` is read-only, not linked in public navigation and returns 404 on Production builds. Preview access protection remains a separate Vercel setting and is not altered.

## 9. Developer verification

```powershell
npm run db:validate
npm test
npm run lint
npm run typecheck
npm run build
```

Integration tests require a fresh, separate LOOPBACK database named exactly `usma_test`, with the migration applied by a migration owner and a limited test runtime role granted only business-table access. Set `TEST_DATABASE_URL` privately to that runtime URL, then run `npm run test:db`. The tests deliberately write fictional rows only to `usma_test`; they do not reset/drop databases. No automatic skipping is used when the test URL is absent.

## Remaining work

- Confirm actual Windows and hosted Preview connectivity after owner configuration.
- Select and implement real admin authentication, then enforce session/role checks on every protected server operation.
- Connect the static public pages and admin prototype to the reviewed read/write paths.
- Add authorization/HTTP visibility tests, publishing cache invalidation, uploads, monitoring and backup restoration as those features are implemented.
- Keep the current Production demo unchanged until the owner approves a separate merge/release.

## 10. Browser verification on Production

After Preview acceptance, follow [the separate Production setup](production-database-neon.md). Production keeps `/setup/database` disabled (404); `/api/health` returns only `{"status":"ok"}` (200) or `{"status":"unavailable"}` (503). It checks connectivity, the intended database and table SELECT privileges, not the full admin workflow. No row counts, connection details or exceptions are exposed. A successful probe can be cached for up to ten seconds per running instance.
