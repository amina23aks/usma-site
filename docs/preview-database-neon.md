# Optional Neon Preview setup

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

In this NEW Preview project's SQL Editor, replace ONLY the password assignment below with a private random password (prefer a password manager, 32+ random alphanumeric characters for simple URL handling). Run it only in the intended Preview database. The untouched placeholder deliberately fails. Do not save a filled-in copy in Git or paste it into chat.

```sql
DO $setup$
DECLARE runtime_password text := 'REPLACE_WITH_PRIVATE_RANDOM_PASSWORD';
BEGIN
  IF runtime_password LIKE 'REPLACE_%' THEN
    RAISE EXCEPTION 'Set a private password in this editor first.';
  END IF;
  EXECUTE format('CREATE ROLE usma_preview_app WITH LOGIN PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS', runtime_password);
END $setup$;
```

The role must be new. If it already exists, review its privileges and credentials rather than resetting or recreating it blindly. For the default `neondb` database, grant:

```sql
GRANT CONNECT ON DATABASE neondb TO usma_preview_app;
GRANT USAGE ON SCHEMA public TO usma_preview_app;
```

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

Apply ONLY the reviewed initial migration to that Preview database:

```powershell
npm run db:migrate -- --env-file .env.preview.local --target neondb
```

No migration runs during a Vercel build. If a command fails because the database is not empty or the schema differs, stop and review; do not reset/drop it.

## D. Grant only application table access, seed and check

After migration, in the same Neon SQL Editor as the owner:

```sql
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.articles, public.matches TO usma_preview_app;
```

The app must not own these tables or have schema-creation or migration-table privileges. Verify permissions as in the main setup guide, replacing the local role name with `usma_preview_app`. If a new database has public schema CREATE granted to PUBLIC, review/revoke that grant in this isolated project before using the runtime role.

Then, locally:

```powershell
npm run db:check -- --env-file .env.preview.local
npm run db:seed -- --env-file .env.preview.local --target neondb
npm run db:check -- --env-file .env.preview.local
```

Expected after one or repeated seeds: two demo articles and two demo matches, provided the database had no other application records. Local `usma_dev` is untouched because this command explicitly loads a separate private profile.

## E. Configure ONLY Vercel Preview

In Vercel > usma-site > Settings > Environment Variables, add Preview-only `APP_ENV=preview`, `EXPECTED_DATABASE_NAME=neondb` (actual name), and the limited pooled `DATABASE_URL`. Restrict to the feature branch for this task if available. Save the URL as a sensitive/secret value. Do not add the migration owner's `DIRECT_URL`, and do not change Production variables or deployment protection.

Redeploy the feature branch after setting values. Open `<Preview URL>/setup/database`; it should report `Connexion et tables vérifiées`, `preview`, and the demo counts. Without variables, the expected state is `Configuration à compléter`. The public site still uses static demo stories until the authenticated publishing feature is implemented.

Official references:
- https://neon.com/docs/get-started/connect-neon
- https://neon.com/docs/manage/roles
- https://neon.com/docs/manage/database-access
- https://neon.com/docs/connect/connection-pooling
- https://neon.com/pricing
