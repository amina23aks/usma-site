# Google-only admin and persistent news

The owner selected Google-only login for the single configured admin email. It
supersedes the password experiment. Do not create/store a website password hash.
The old `/setup/admin-password` URL redirects to `/setup/auth`.

## Account security

Open https://myaccount.google.com/security as the actual admin account. Enable
2-Step Verification, prefer a passkey or security key, and configure private
recovery methods. The app does not enforce/inspect Google MFA settings; Google
may reuse an existing account session rather than challenge on every OAuth login.

## Google Cloud registration

1. Open https://console.cloud.google.com/auth/overview and select or create the
   owner's Google Cloud project, for example `USMA Admin`.
2. Google Auth Platform → Branding → Get started if unconfigured. Set app name,
   support email and contact email; use External for a normal Gmail account.
3. Audience → Test users → Add users: add the actual admin Gmail address. Testing
   is a Google app setting distinct from Vercel's Production deployment target.
4. Data Access: use only basic `openid`, email and profile scopes; do not request
   Gmail inbox, Drive or other APIs. No service-account or AI-agent client is used.
5. Clients → Create client → Web application, name `USMA Admin Web`.
6. Authorized redirect URIs, one entry each:

```text
https://usma-site-git-feat-admin-news-amina23aks-projects.vercel.app/api/auth/callback/google
https://usma-site.vercel.app/api/auth/callback/google
```

For optional local testing also register:
`http://localhost:3000/api/auth/callback/google`.
Authorized JavaScript origins can remain empty for this server redirect flow.
Create the client and save Client ID and Client secret privately when shown; do
not commit a downloaded credential JSON or paste it in chat. The pinned NextAuth
Google provider uses both client ID and client secret for server-side exchange.

## Vercel values without terminal commands

Open `/setup/auth` on the new feature Preview. Press **Générer les secrets de
session**. This creates two independent random 32-byte values in the browser,
without a POST, local storage or server write. Copy them privately into Vercel.

Project Settings → Environment Variables:

| Key | Preview | Production |
| --- | --- | --- |
| `ADMIN_EMAIL` | One exact authorized admin email | Same authorized email |
| `GOOGLE_CLIENT_ID` | Client ID from Google | Same registered client ID |
| `GOOGLE_CLIENT_SECRET` | Client secret from Google | Same registered client secret |
| `NEXTAUTH_SECRET` | Generated Preview secret | Generated Production secret |
| `NEXTAUTH_URL` | `https://usma-site-git-feat-admin-news-amina23aks-projects.vercel.app` | `https://usma-site.vercel.app` |

Use ADMIN_EMAIL singular; multiple addresses and wildcards fail closed. Keep
existing APP_ENV, EXPECTED_DATABASE_NAME and DATABASE_URL unchanged. Preview and
Production still share the owner's existing Neon demo database. Do not put the
migration owner's DIRECT_URL into Vercel. Website-password settings are unused;
ADMIN_PASSWORD_HASH and old ADMIN_EMAILS are not needed. Do not decrypt or expose
existing secret values during development. Save and redeploy the feature Preview.

The Google button remains disabled until all five private values are valid.
An immutable deployment URL redirects to the configured stable alias before
starting OAuth, so callback cookies and origin checks match. Keep Vercel access
protection enabled; it is separate from the site's admin login. A new feature
branch needs a matching registered callback and its own scoped NEXTAUTH_URL.

## Database prerequisite, once

The reviewed migration adds only request_limits; it never resets articles or
matches. If already applied, do not repeat setup. Read-only check in **Neon SQL
Editor**, on existing `neondb` as owner:

```sql
SELECT current_database(), to_regclass('public.request_limits');
```

If the table exists, grant runtime privileges there:

```sql
GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.request_limits TO usma_preview_app;
```

If absent, use the current feature checkout and dependencies on Windows, then:

```powershell
node --conditions=react-server --import tsx scripts/database.ts migrate --env-file .env.preview.local --target neondb
```

Then grant privileges. Local pgAdmin is a separate PostgreSQL instance: on
`usma_dev`, the role is `usma_dev_app`, not `usma_preview_app`. Use the local role
only after the local migration. Do not create a Neon role on the PC to fix a role
not found error. Google setup itself needs no SQL and no terminal commands.

## Acceptance and release

1. Open `/connexion` on Preview: Continue with Google must open Google's actual
   account selector after setup. Use the configured verified email and enter admin.
   Do not enter a Google password anywhere outside Google's login domain.
2. Another account must be refused by Google test-user restrictions or the site's
   exact allowlist. The site's allowlist is tested separately in automation.
3. Create a draft: absent on public home/archive and 404 at its direct URL in a
   separate visitor window. Publish → visible; edit/reload → persisted;
   unpublish → hidden and direct URL 404 again.
4. Logout → admin requires login again and `/api/admin/articles` returns 401.
   Check mobile/desktop, keyboard focus and reduced motion.
5. Configure Production keys too, merge PR #3 into master only after acceptance,
   wait for Vercel Ready and repeat login/news checks on Production.

Merge publishes code, not a database copy. Since demo data is shared, changes made
in Preview affect connected Production views on refresh. git pull only downloads
code to the PC. `/setup/database` is intentionally 404 in Production; `/api/health`
is the coarse health probe. No production merge is done by the coding task.

## Security and verification limits

The stable NextAuth Google provider validates the provider flow; this app requires
a nonempty Google subject, boolean verified email and exact current allowed email.
It enables state/PKCE/nonce checks and account selection, encrypted JWT sessions,
HTTPS HttpOnly/Secure/SameSite=Lax cookies, per-operation server authorization,
canonical-origin/body validation and persistent request limits. No OAuth refresh/
access tokens are saved in application data. Client session updates cannot grant
admin claims. Password-provider JWTs are rejected.

Owner Google consent/callback, MFA activation/recovery and protected deployed
acceptance require the owner's private setup. Signed local test sessions are not
proof of those checks. Before official club handover, review individual staff
accounts, account ownership/recovery, monitoring and an independent auth review.

Primary references:
- https://next-auth.js.org/providers/google
- https://developers.google.com/identity/protocols/oauth2/web-server
- https://developers.google.com/workspace/guides/configure-oauth-consent
- https://support.google.com/accounts/answer/185839
