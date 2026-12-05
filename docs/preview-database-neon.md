# Neon hosted demo setup

**Current owner decision (5 December 2026): use this ONE hosted demonstration database for both Vercel Preview and Production. The original separate-Production instructions below are an alternative for a future official dataset, not a requirement for the current demo. Follow `admin-news-setup.md` for the current shared-database deployment and Google setup.**

Neon hosts PostgreSQL online; no new desktop program is needed. Local `usma_dev` stays on your PC. This guide is optional: the same foundation can use another standard hosted PostgreSQL service.

No Neon account, resource, paid plan or connection was created by the coding task. Review current provider pricing and limits before selecting a plan. Production hosting, backup retention, traffic, storage and support requirements must be agreed with the client before a commercial handover. Client-owned hosting accounts and separate development/maintenance/operating costs are recommended.

## A. Create an isolated Preview project

1. Open https://console.neon.tech and use your own account.
2. Create a project named `usma-preview`. Choose a region near the Vercel runtime (currently `iad1`, Northern Virginia); review available regions and plan limits in the console. Do not activate a paid plan without your own billing decision.
3. Use PostgreSQL 18 if offered to match your local installation. Keep the default database name if desired, often `neondb`; record the actual value for `EXPECTED_DATABASE_NAME`.
4. This project's branch may be named `main` or `production` by the provider. It is still only OUR Preview database because it is isolated in `usma-preview`. Do not confuse the provider's branch label with Vercel Production.
5. Open Connect and select this project/branch/database. Save the default owner's DIRECT connection privately as `DIRECT_URL` in your local `.env.preview.local` profile. Do not put that owner credential in the deployed app.

## B. Create a limited runtime identity

Neon Console/API-created roles can receive administrative membership. Create the limited runtime role with SQL instead; never use the default owner as the deployed application's `DATABASE_URL` identity.

In this NEW Preview project's SQL Editor, select the owner role and the intended database. This script creates a new limited role with a server-generated temporary password. It deliberately stops on the wrong database or if the role already exists. No password needs to be typed into SQL or chat.

```sql
DO $setup$
BEGIN
  IF current_database() <> 'neondb' THEN
    RAISE EXCEPTION 'Select the Preview neondb database first.';
  END IF;
  EXECUTE format(
    'CREATE ROLE usma_preview_app WITH LOGIN PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS',
    replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')
  );
END $setup$;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT CONNECT ON DATABASE neondb TO usma_preview_app;
GRANT USAGE ON SCHEMA public TO usma_preview_app;
```

Now go to **Roles**, select `usma_preview_app` and choose **Reset password**. Save the generated final password privately. Resetting this existing SQL-created role does not change its privileges. This also avoids putting the final password into SQL Editor query history. Do not use Console **Add role**, which can grant administrative membership.

Replace `neondb` if your actual database name differs.

## C. Prepare a private local migration profile

In VS Code PowerShell, preserve your existing local `.env`:

```powershell
if (-not (Test-Path .env.preview.local)) { Copy-Item .env.example .env.preview.local }
code .env.preview.local
```

Fill only this private file:

```dotenv
APP_ENV=preview
EXPECTED_DATABASE_NAME=neondb
DATABASE_URL="postgresql://usma_preview_app:YOUR_PRIVATE_PASSWORD@YOUR_POOLED_HOST/neondb?sslmode=verify-full"
DIRECT_URL="postgresql://YOUR_MIGRATION_OWNER:YOUR_PRIVATE_PASSWORD@YOUR_DIRECT_HOST/neondb?sslmode=verify-full"
```

Copy hosts/connection details from the SAME Neon project/branch/database. The app URL uses pooling (`-pooler` hostname) and the limited `usma_preview_app` credentials; the migration URL is direct/unpooled and uses the owner credentials. Preserve provider-required connection options and TLS verification. Credentials containing reserved characters need URL encoding. Neither URL belongs in source code, screenshots, PR text or chat.

Use the direct Node command on Windows to avoid npm/PowerShell swallowing flags. An explicit private profile overrides inherited values for keys defined in that file; keep all four entries present. It does not overwrite your local `.env`.

Apply ONLY the reviewed initial migration to that Preview database:

```powershell
node --conditions=react-server --import tsx scripts/database.ts migrate --env-file .env.preview.local --target neondb
```

No migration runs during a Vercel build. If a command fails because the database is not empty or the schema differs, stop and review; do not reset/drop it.

## D. Grant only application table access, seed and check

After migration, in the same Neon SQL Editor as the owner:

```sql
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.articles, public.matches, public.request_limits TO usma_preview_app;
```

The app must not own these tables or have schema-creation or migration-table privileges. Verify permissions as in the main setup guide, replacing the local role name with `usma_preview_app`. If a new database has public schema CREATE granted to PUBLIC, review/revoke that grant in this isolated project before using the runtime role.

Then, locally:

```powershell
node --conditions=react-server --import tsx scripts/database.ts check --env-file .env.preview.local
node --conditions=react-server --import tsx scripts/database.ts seed --env-file .env.preview.local --target neondb
node --conditions=react-server --import tsx scripts/database.ts check --env-file .env.preview.local
```

Expected after one or repeated seeds: two demo articles and two demo matches, provided the database had no other application records. Local `usma_dev` is untouched because this command explicitly loads a separate private profile.

## E. Configure the shared Vercel demo database

The owner chose this same hosted database for Preview and Production. In Vercel > usma-site > Settings > Environment Variables, set:

| Key | Value | Target |
| --- | --- | --- |
| DATABASE_URL | Limited pooled usma_preview_app TLS URL | Preview and Production |
| EXPECTED_DATABASE_NAME | neondb (actual database name) | Preview and Production |
| APP_ENV | preview | Preview only |
| APP_ENV | production | Production only |

Keep the migration owner's DIRECT_URL private on the PC. Do not add it to Vercel. A project/role name containing preview does not restrict its deployment target. Redeploy after changing variables. Test Preview first, then merge to master and verify Production's health endpoint.

For Google credentials, the new request_limits grant, news acceptance and the stable OAuth Preview alias, use [the current admin/news guide](admin-news-setup.md). /setup/database is available only locally/Preview; /api/health is available in either environment.

Official references:
- https://neon.com/docs/get-started/connect-neon
- https://neon.com/docs/manage/roles
- https://neon.com/docs/manage/database-access
- https://neon.com/docs/connect/connection-pooling
- https://neon.com/pricing

## F. Future official hosting

A separate official Production dataset is an optional later client decision, not required for this shared demo. Do not provision a second project or migrate official data without the owner's instruction.
