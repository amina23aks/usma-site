# Google admin login and persistent news: owner setup

This feature replaces the public admin simulation with Google-only access for an explicit email allowlist, then connects article drafts, publishing, editing, unpublishing and archiving to PostgreSQL. It uses the stable pinned NextAuth package (4.24.15, from Auth.js) and pinned Zod 4.6.7. No custom password system or public registration is added.

The owner explicitly chose one Neon demonstration database shared by Vercel Preview and Production. A content edit made in one deployed environment is visible in the other after refresh. Local `usma_dev` remains separate. Do not create another hosted database or replace existing database URLs for this feature.

The coding task creates no Google account/client, credentials, hosted database, paid subscription or live application records. The owner performs private setup below. Real Google consent cannot be verified without that setup.

## 1. Get the branch on Windows

Save/commit existing code changes first; private `.env*` files must stay ignored.

```powershell
cd C:\usma\usma-site
git status
git fetch origin
git switch --track origin/feat/admin-news
npm ci
```

If the local branch already exists, use `git switch feat/admin-news`, then `git pull --ff-only origin feat/admin-news`. `npm ci` generates the updated Prisma client without connecting to a database.

## 2. Apply one additive migration and its table grant

Target locally: **usma_dev**. The new migration only creates `request_limits` plus an index and nonnegative-attempt constraint. It does not modify/delete articles or matches. These short-lived records support limits shared across server instances.

```powershell
node --conditions=react-server --import tsx scripts/database.ts migrate --target usma_dev
```

In pgAdmin, connected to **usma_dev** as `postgres`:

```sql
GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.request_limits TO usma_dev_app;
```

Target hosted: **the existing Neon neondb demonstration database**, using your private profile from the earlier setup:

```powershell
node --conditions=react-server --import tsx scripts/database.ts migrate --env-file .env.preview.local --target neondb
```

In **Neon SQL Editor**, choose **neondb** and its owner role, then run:

```sql
GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.request_limits TO usma_preview_app;

SELECT current_database();
SELECT tablename FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;
```

Expected: `neondb`, then `articles`, `matches`, `request_limits` and `_prisma_migrations`. The historical application role name `usma_preview_app` can remain unchanged even though the demo database is shared.

Check both connections:

```powershell
npm run db:check
node --conditions=react-server --import tsx scripts/database.ts check --env-file .env.preview.local
```

Existing record counts should remain unchanged. Do not run a reset, forced schema push, drop or demo seed to fix an error. The updated health/setup checks now also need read access to `request_limits`.

## 3. Create Google OAuth credentials manually

1. Open https://console.cloud.google.com/ and select or create your project, for example `USMA Demo Admin`.
2. Open **Google Auth Platform** (older interfaces may place these settings under **APIs & Services > OAuth consent screen / Credentials**).
3. Under **Branding**, enter an application name, your support email and developer contact. Do not claim an official club release for the demo.
4. Under **Audience**, use **External** if you are using a normal Gmail account. Keep the app in **Testing** and add the exact Google email(s) you will use under **Test users**.
5. Under **Data Access**, use only basic OpenID/email/profile scopes needed for sign-in. No Drive, Gmail inbox or other application data access is needed.
6. Under **Clients**, create an **OAuth client ID** of type **Web application**, named `USMA Admin`.
7. Under **Authorized redirect URIs**, add these exact values:

```text
http://localhost:3000/api/auth/callback/google
https://usma-site-git-feat-admin-news-amina23aks-projects.vercel.app/api/auth/callback/google
https://usma-site.vercel.app/api/auth/callback/google
```

This feature uses server-side OAuth redirects; **Authorized JavaScript origins** are not required for this flow and may remain empty. The Preview URI above must match the branch alias confirmed in the PR/deployment. Do not use a wildcard or a different deployment's temporary hostname.

8. Save the client. Store **Client ID** and **Client secret** privately. If the console only reveals a newly created secret once, save it immediately in your password manager.

Google's test-user list and the site's `ADMIN_EMAILS` list are separate checks. The Google email must be present in both while the OAuth app is in Testing. Google sign-in by itself does not grant admin access; this site also requires verified email, a Google subject identifier and membership in its exact allowlist.

## 4. Configure local login in .env

Preserve the existing local database entries (`APP_ENV=development`, `EXPECTED_DATABASE_NAME=usma_dev`, local runtime/migrator URLs). Append these entries to **.env**, not `.env.preview.local`:

```dotenv
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET="YOUR_PRIVATE_RANDOM_SESSION_SECRET"
GOOGLE_CLIENT_ID="YOUR_GOOGLE_CLIENT_ID"
GOOGLE_CLIENT_SECRET="YOUR_GOOGLE_CLIENT_SECRET"
ADMIN_EMAILS="your-google-email@example.com"
```

Generate a random secret in your own terminal:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Copy the generated value privately into `NEXTAUTH_SECRET`. It is not a Google password and not a PostgreSQL password. Use the actual authorized Google email for `ADMIN_EMAILS`; multiple exact addresses can be comma-separated. Do not use wildcard addresses or a whole email domain.

`.env.preview.local` remains a database migration/check profile. It does not need Google settings. `.env.example` is only a tracked blank template.

Restart `npm run dev` after saving `.env`. Open **http://localhost:3000/connexion** (use localhost, matching the registered callback) and test Google sign-in. Unconfigured login remains disabled; there is no demo-login bypass.

## 5. Configure Vercel Preview

Keep the working database variables untouched. In **Vercel > usma-site > Settings > Environment Variables**, add the following for **Preview** (restrict to branch `feat/admin-news` if available):

| Key | Value |
| --- | --- |
| `NEXTAUTH_URL` | `https://usma-site-git-feat-admin-news-amina23aks-projects.vercel.app` |
| `NEXTAUTH_SECRET` | A new private random session secret, at least 32 characters |
| `GOOGLE_CLIENT_ID` | The OAuth Client ID from Google |
| `GOOGLE_CLIENT_SECRET` | The OAuth Client secret from Google |
| `ADMIN_EMAILS` | The exact authorized Google email(s) |

Use sensitive values for secrets where the dashboard offers that setting. Never add `NEXT_PUBLIC_` to these keys. Do not put a real secret in Git, screenshots, PR comments or chat.

Redeploy the feature branch after saving variables. For OAuth, use the **stable branch alias** above. A temporary immutable deployment URL can display the site, but the login page redirects to the configured stable host before beginning OAuth so state cookies match the callback host. Existing Vercel access protection remains a separate outer gate; sign into Vercel if it requires you to do so.

Open `/connexion`, sign in and enter `/admin`. A new feature branch in a later task needs its own registered Preview callback and branch-scoped `NEXTAUTH_URL`; reuse the Google client where appropriate rather than creating accounts for every task.

## 6. Accept the news workflow

1. **Authorization:** in a private visitor window, `/admin` sends you to `/connexion`. GET `/api/admin/articles` returns 401. A Google account absent from `ADMIN_EMAILS` cannot enter, even if Google itself accepts the account. Removing an address from the allowlist takes effect on subsequent requests after the new environment configuration is deployed.
2. **Draft persistence:** create an article with a title, a unique lowercase/hyphen slug, introduction, body and an existing illustration. Save, reload `/admin`, reopen it and verify its fields remain. The draft is absent from `/actualites` and `/`; its `/actualites/<slug>` URL returns a real HTTP 404 to visitors.
3. **Publish and update:** click **Publier**, open the visitor URL in a separate window, and verify title, introduction, paragraphs, illustration and date. A published edit stays published. Check homepage and archive after refresh. Two edit windows must not silently overwrite each other; a stale version reports a conflict.
4. **Unpublish and archive:** confirm **Dépublier**. The record becomes a draft, disappears from public lists, and its direct URL returns 404. Archiving also removes it publicly but keeps the record in admin. No delete action is added.
5. **Presentation and logout:** test at 375px and desktop widths, keyboard navigation, long titles and reduced motion. Landscape illustrations appear above the text; portrait illustrations appear left of text on desktop and above it on phones. Sign out, then verify protected access is rejected again.

### Keep the eight prototype stories

With a configured database, it is the source of public news. The old static stories do not reappear when a database article is missing, unpublished or the database fails. Without any configured runtime database URL, an explicitly labelled static demo remains available for design-only builds.

To retain the approved prototype stories in the hosted demo, sign in and open **Conserver les récits de la maquette** in `/admin`, then choose **Importer les 8 récits de démonstration**. It publishes missing fictional stories using existing local illustrations. Repeating the import does not duplicate or overwrite existing articles, and it never changes an existing draft's status. Importing is an explicit authorized content write to the shared database; it can make those records visible to the Production news flow once that code is deployed.

### Read-only SQL confirmation

Use the database that the website under test actually uses: Neon SQL Editor for hosted Vercel, pgAdmin `usma_dev` for local.

```sql
SELECT slug, title, status, published_at, updated_at
FROM public.articles
ORDER BY updated_at DESC
LIMIT 20;
```

Expected: saving gives `DRAFT`; publishing gives `PUBLISHED` with a timestamp; unpublishing gives `DRAFT` and NULL `published_at`. Database records remain after restarting the website. There is no sitemap in this demo yet, so no draft URLs are emitted by one.

## 7. Production after Preview acceptance

Configure the same five OAuth keys for **Production**, with:

- `NEXTAUTH_URL=https://usma-site.vercel.app`
- A separately generated Production `NEXTAUTH_SECRET`.
- The same Google client credentials if its registered redirect URIs include Production.
- The authorized `ADMIN_EMAILS` list.

Keep `APP_ENV=production`, `EXPECTED_DATABASE_NAME=neondb` and the existing shared limited pooled `DATABASE_URL`. Do not add the database owner `DIRECT_URL` to Vercel. The additive migration above already prepared the shared database; no second database or repeat migration is needed for the merge.

After Preview acceptance, merge this PR to `master` when ready. It updates https://usma-site.vercel.app. Test `/api/health`, `/connexion`, `/admin`, publishing and logout there. `/setup/database` remains 404 on Production. A merge publishes code; it does not import/reset/migrate any database during the Vercel build.

## Scope and limitations

- JWT sessions use an eight-hour maximum lifetime. HTTPS deployments use HttpOnly, Secure, SameSite=Lax session cookies with no shared parent-domain cookie. OAuth state/PKCE and the library's CSRF checks remain enabled. Current allowlist membership is checked on every session-backed protected operation.
- All protected article reads/writes recheck authorization in their server entry points and data-access functions. Writes also require the configured same origin and bounded JSON input (128 KB maximum, 25,000 body characters), with no HTML execution or arbitrary external image URLs.
- Google sign-in initiation is limited to 20 requests per 10-minute fixed window per client key. Admin news writes are limited to 60 per minute per Google subject. Atomic counters live in PostgreSQL, work across instances, store HMAC-derived keys rather than raw IP/email identifiers and purge records older than 24 hours during later accepted activity. Limits are abuse controls, not a traffic-spike guarantee. Google handles password-entry security.
- The site uses Vercel's supplied client-IP header only when running on Vercel; other hosting needs its trusted-proxy policy reviewed. Database/limiter failure closes writes rather than bypassing authorization.
- No OAuth access/refresh token is persisted in the application database, no public account creation is added, and this feature does not read Gmail/Drive data.
- No upload, match-write endpoint, player admin, real contact delivery, checkout, payment or Arabic RTL is implemented here.
- No coding-agent session has private Google credentials or owner database credentials. A real Google consent/callback test on your Preview and Production remains required even when isolated tests pass. An independent pre-launch review and client-owned production configuration remain future handover work.

References:
- https://next-auth.js.org/configuration/nextjs
- https://next-auth.js.org/configuration/callbacks
- https://next-auth.js.org/providers/google
- https://developers.google.com/identity/protocols/oauth2/web-server
- https://vercel.com/docs/headers/request-headers
