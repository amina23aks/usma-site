# Admin email/password and persistent news

The owner selected a single admin using email and a site-specific password.
Google OAuth setup is superseded. Keep the existing shared Neon demo database;
Preview and Production have separate deployment configuration, not separate data.

## 1. Prepare the existing database once

Use the current `feat/admin-news` checkout and dependencies. The existing reviewed
migration adds only `request_limits`. No news/match records are reset or replaced.
From the owner's Windows repository, with the private hosted profile:

```powershell
node --conditions=react-server --import tsx scripts/database.ts migrate --env-file .env.preview.local --target neondb
```

Do not repeat it if it already reports no pending migrations. In **Neon SQL Editor**,
select the existing demo project's database `neondb`, with the migration owner:

```sql
SELECT current_database(), to_regclass('public.request_limits');
GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.request_limits TO usma_preview_app;
```

In local pgAdmin connected to `usma_dev`, the role is different:

```sql
GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.request_limits TO usma_dev_app;
```

The local table must already have been migrated. Do not create `usma_preview_app`
on the PC to address a Neon-role error. The name belongs to the hosted instance.

## 2. Generate private values without a terminal

Open the new Preview at `/setup/admin-password` on HTTPS. Choose a unique site
password of 15–128 characters, distinct from the mailbox password, and confirm it.
Press **Générer les valeurs privées**. Computation is entirely in the browser:
no POST, local storage, server write or email is involved. Copy the displayed
`ADMIN_PASSWORD_HASH` and a `NEXTAUTH_SECRET` privately. The page does not register
an account or enable access by itself. Treat hashes as private too.

## 3. Configure Vercel

Project **Settings → Environment Variables**. Update an existing matching key
instead of creating a duplicate. Do not select Development for these hosted values.

| Key | Preview | Production |
| --- | --- | --- |
| `ADMIN_EMAIL` | The owner's chosen admin email | Same chosen email |
| `ADMIN_PASSWORD_HASH` | Generated Argon2id value | Generated Argon2id value |
| `NEXTAUTH_SECRET` | Generated private Preview secret | Different private Production secret |
| `NEXTAUTH_URL` | `https://usma-site-git-feat-admin-news-amina23aks-projects.vercel.app` | `https://usma-site.vercel.app` |
| `APP_ENV` | `preview` | `production` |
| `EXPECTED_DATABASE_NAME` | `neondb` | `neondb` |
| `DATABASE_URL` | Existing limited pooled Neon application URL | Same shared demo application URL |

No `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` or `ADMIN_EMAILS` is required.
Do not add the plaintext password, migration owner's `DIRECT_URL`, or `NEXT_PUBLIC_`
variants to Vercel. Save and redeploy the Preview of **feat/admin-news**, not master.
Environment changes affect new deployments only. Leave access protection enabled.

## 4. Owner acceptance in Preview

1. Open `/connexion`. Wrong password gives a generic failure; correct credentials
   enter `/admin`. No public registration exists. Try mobile and keyboard focus.
2. Save a clearly named test draft. It must stay absent from `/actualites`, home,
   and its public direct URL (404) in a separate visitor session.
3. Publish, refresh the visitor view and see the article. Edit and reload to prove
   persistence; unpublish and confirm its direct URL returns 404 again.
4. Sign out. `/admin` requires login and `/api/admin/articles` returns 401.
5. Do not repeatedly test the password more than ten times in ten minutes; the
   limiter deliberately blocks further attempts. Publishing in Preview also
   changes the shared database seen by Production after the feature is deployed.

## 5. Production and local updates

After acceptance, merge PR #3 into **master** on GitHub. This publishes code to
Production; it does not copy or reset the database. Verify the Production deployment
is Ready, open `/connexion` on the Production domain, then repeat the above checks.
`/setup/database` is intentionally 404 in Production; use the coarse `/api/health`.

For optional local work, get the feature branch/current merged master, run `npm ci`
when dependencies changed, and add localhost `NEXTAUTH_URL`, `ADMIN_EMAIL`, the
password hash and a separate local session secret to `.env`. Keep `APP_ENV=development`
and local `usma_dev` URLs. In a local Next.js `.env` file only, escape every `$`
in the hash as `\$`, since Next.js expands dollar-prefixed environment references.
For example the local prefix is `ADMIN_PASSWORD_HASH="\$argon2id\$v=19..."`.
In Vercel's value field paste the original hash with ordinary `$`, no backslashes
and no surrounding quotes. `git pull` downloads code; it does not publish to Vercel.

## Recovery and boundaries

To reset the admin password, use the browser tool to create a new hash, replace
`ADMIN_PASSWORD_HASH` privately and redeploy each applicable environment. Old
sessions then fail current-version checks. Changing `NEXTAUTH_SECRET` also signs
users out. Keep secure account access to Vercel; there is no email reset service.
This single-admin design is for the current demo. Review MFA, recovery and individual
staff accounts before a club production handover.

Sources: https://next-auth.js.org/providers/credentials and
https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
