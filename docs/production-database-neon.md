# Separate Production database: optional future setup

**Superseded for the current demo:** the owner chose a single shared Neon demonstration database for Preview and Production on 5 December 2026. Do not create a second project for this feature. Use [the current admin/news guide](admin-news-setup.md); retain this document only as an alternative for a future isolated official Production dataset.

Complete and accept the Preview steps in [the Neon Preview guide](preview-database-neon.md) first. Production uses a second project and different credentials. This prepares the database for the current demo's Production URL; it is not an approval to present the unfinished admin prototype as an official club system.

No hosted database has been created or paid for by the coding task. Review provider limits, the client's eventual ownership and backup requirements before choosing a plan. Keep fictional Preview content out of Production.

## 1. Create the Production target

In your Neon account, create a second project called `usma-production`, in a region near your Vercel runtime. In that project's **Databases**, create an empty database named `usma_prod`, owned by the project's migration owner. Do not rename, delete or reuse the Preview database. Select `usma_prod` in both SQL Editor and Connect.

The branch inside this new Neon project may be named `main` or `production`; that provider label is independent of the Git branch `master` and Vercel's environment name.

In SQL Editor, using the owner role, run the following ONLY on this new Production database:

```sql
DO $setup$
BEGIN
  IF current_database() <> 'usma_prod' THEN
    RAISE EXCEPTION 'Select the Production usma_prod database first.';
  END IF;
  EXECUTE format(
    'CREATE ROLE usma_prod_app WITH LOGIN PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS',
    replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')
  );
END $setup$;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT CONNECT ON DATABASE usma_prod TO usma_prod_app;
GRANT USAGE ON SCHEMA public TO usma_prod_app;
```

If the role already exists, review rather than recreate it. The password above is generated on the server. In **Roles**, choose the existing `usma_prod_app` > **Reset password**, then save that generated final password privately. Resetting a SQL-created role does not add administrative membership. Do not create the runtime identity using Console **Add role**.

## 2. Prepare an isolated private profile on Windows

Pull the latest `feat/database-foundation` before using the new migration option. Preserve local `.env` and Preview settings:

```powershell
if (-not (Test-Path .env.production.local)) { Copy-Item .env.example .env.production.local }
code .env.production.local
```

Fill all four entries using ONLY this second project's `usma_prod` database:

```dotenv
APP_ENV=production
EXPECTED_DATABASE_NAME=usma_prod
DATABASE_URL="postgresql://usma_prod_app:YOUR_PRIVATE_PASSWORD@YOUR_PRODUCTION_POOLED_HOST/usma_prod?sslmode=verify-full"
DIRECT_URL="postgresql://YOUR_PRODUCTION_OWNER:YOUR_PRIVATE_PASSWORD@YOUR_PRODUCTION_DIRECT_HOST/usma_prod?sslmode=verify-full"
```

Use Connect to obtain the role/host/database details: the runtime role uses pooling (`-pooler` in the hostname), and the owner uses the direct connection. Preserve TLS/provider connection options; URL-encode credentials when needed. An explicit `--env-file` loads this profile in the current command only, leaving your local `.env` unchanged.

Check that private profiles are ignored:

```powershell
git check-ignore .env .env.preview.local .env.production.local
```

Expected: the three paths, not their contents. Never commit or paste real URLs/passwords. The migration owner credential stays on your PC; it does not belong in Vercel's application environment.

## 3. Apply the reviewed migration deliberately

Target: **Production / usma_prod**, the new empty database, not Preview or local `usma_dev`. Inspect the committed migration SQL first. It creates tables, indexes, enum types and CHECK constraints. On a future migration, review its actual impact separately; the confirmation flag does not make arbitrary SQL safe.

```powershell
node --conditions=react-server --import tsx scripts/database.ts migrate --env-file .env.production.local --target usma_prod --confirm-production-migration
```

The CLI checks both live database names first. It refuses Production migration without the exact `--target`, confirmation flag and explicit private `DIRECT_URL`. It never invokes reset, drop or forced schema push. If the database already contains an application schema or the migration fails, stop and review the error; do not bypass it with a reset.

After success, run in the same Production SQL Editor as owner:

```sql
GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.articles, public.matches, public.request_limits TO usma_prod_app;

SELECT current_database();
SELECT has_schema_privilege('usma_prod_app', 'public', 'CREATE') AS can_create_objects,
       has_table_privilege('usma_prod_app', 'public.articles', 'SELECT') AS can_read_articles,
       has_table_privilege('usma_prod_app', 'public._prisma_migrations', 'UPDATE') AS can_edit_migrations;
```

Expected: `usma_prod`, then `false / true / false`. The runtime role must not own application tables or inherit the owner role. Run the local read-only check:

```powershell
node --conditions=react-server --import tsx scripts/database.ts check --env-file .env.production.local
```

An empty new Production database should show zero articles and zero matches. **Do not run the demo seed on Production**: the CLI always rejects it, even with the confirmation flag. Publishing real content belongs to the later authenticated workflow.

## 4. Configure Vercel Production separately

In **Vercel > usma-site > Settings > Environment Variables**, save entries targeted ONLY to **Production**:

| Key | Value |
| --- | --- |
| `APP_ENV` | `production` |
| `EXPECTED_DATABASE_NAME` | `usma_prod` |
| `DATABASE_URL` | This project's limited `usma_prod_app` pooled TLS URL |

Preview retains its own `APP_ENV=preview`, database name and URL. Do not share one database between targets. Never add the owner `DIRECT_URL` to Vercel or any `NEXT_PUBLIC_` key. Changing a value requires a new deployment; it does not update an already running deployment.

After reviewing the feature Preview, merge PR #2 to `master` yourself when ready. This publishes the database foundation to the existing Production alias. If it was already merged before environment values were saved, redeploy Production from `master` after saving them. Keep current demo access protection and noindex settings.

## 5. Verify in the browser

Open **https://usma-site.vercel.app/api/health** after the Production deployment is ready (sign into Vercel if its current protection requires it):

- `{"status":"ok"}` with HTTP 200: the deployed server reached the expected database, found both application tables and confirmed runtime SELECT access.
- `{"status":"unavailable"}` with HTTP 503: review environment scope, latest deployment, TLS, migrations and grants. The response intentionally contains no credentials, hostname, database name, record counts or driver exception.
- 404 at `/api/health`: the feature is not on that deployment yet. Check the deployment's source commit.
- 404 at `/setup/database` on Production is intentional; the richer setup screen remains local/Preview only.

The health probe runs at request time, uses a single metadata query rather than table counts, coalesces concurrent calls per running instance and reuses success for up to ten seconds (failure for two). Driver connection/query timeouts are five seconds. It adds no write API and does not change deployment protection.

The homepage and existing admin UI still use static/local demo data. A healthy database does **not** prove that news publishing, login, authorization, backups or restore work. Those are separate acceptance checks in the next feature. Production credentials and the online result remain unverified until you privately configure and test them.

References:
- https://neon.com/docs/manage/databases
- https://neon.com/docs/manage/roles
- https://neon.com/docs/get-started/connect-neon
- https://vercel.com/docs/environment-variables
