# Operations and recovery

The single hosted demo database is still **neondb**, shared by Preview and
Production. These tools create no hosted database, change no provider plan and
perform no hosted restore. Code deployment/rollback and data recovery are separate
operations. A successful deployment is not evidence that a recoverable backup
exists.

## 1. Create an independent database backup on the owner's PC

Install the official PostgreSQL command-line tools (`pg_dump` and `pg_restore`).
Use a tool major version at least as new as the source database. If Windows cannot
find them, pass `--pg-bin "C:\Program Files\PostgreSQL\18\bin"`, replacing 18
with your installed compatible version. Keep the existing migration profile
private on the PC; its `DIRECT_URL` must be **direct/unpooled**, not the runtime
pooler endpoint. Do not copy that profile into Vercel or this documentation.

From the project terminal after pulling the feature branch. On Windows use Node
**directly** as below: some npm/PowerShell combinations consume named flags after
`npm run`, causing `Choose ...` instead of running the intended command. Keep each
command on one line; do not type the `PS C:\...>` prompt.

First run a read-only diagnostic (it creates no archive and changes no data):

```powershell
node --import tsx scripts/backup-database.ts diagnose --env-file ".env.preview.local" --target neondb --pg-bin "C:\Program Files\PostgreSQL\18\bin"
```

Expected: `"ready":true`, `"snapshot":true`, `"schemaProbe":true`. This checks the
Node connection, required public-table/sequence read permissions, tool/server
versions, exported snapshot and native pg_dump schema probe. Schema output is
discarded. It does not prove a full data export or recovery; run backup next:


```powershell
node --import tsx scripts/backup-database.ts backup --env-file .env.preview.local --target neondb --out-dir "C:\USMA-Backups" --pg-bin "C:\Program Files\PostgreSQL\18\bin"
```

The script verifies the live database name, opens a read-only repeatable-read
transaction and shares its exported snapshot with `pg_dump`. Table counts and
row-content fingerprints therefore describe the same snapshot as the dump even
while ordinary content edits continue. A private, uniquely named subdirectory
contains `database.dump` and `database.dump.json`. The JSON output supplies their
full paths. The manifest records the snapshot time, PostgreSQL major versions,
byte length, SHA-256 and per-table counts/content fingerprints, not connection
strings or passwords. Raw tool/driver messages are withheld. Failures now include
a fixed phase and safe code, for example `[schema-probe] PG_PERMISSION`.

If the diagnostic or backup fails, share **only its safe phase/code message**, not
private profiles, connection strings or raw PostgreSQL logs. `PG_AUTH` means review
credentials privately; `PG_PERMISSION` means review the backup identity and grants;
`PG_TLS` means review TLS/client setup (never disable TLS); `PG_SNAPSHOT` means
check direct/unpooled routing; `PG_VERSION` means incompatible tools/options;
`PG_CONNECTION` or `PG_TIMEOUT` means connectivity/activity investigation.
`PG_UNKNOWN` means the cause is still unclassified; do not guess or reset anything.
A passing diagnostic followed by a failing backup is not a completed backup.

The custom-format archive is compressed, **not encrypted**. Keep its directory in
private encrypted storage with access limited to the club's responsible people.
The script requests restrictive file modes; Windows folder ACLs/encryption still
need the owner's review. Backups must live outside the Git project. A checksum
detects damage, but does not authenticate a file obtained from somebody else.
Only restore trusted backups created from your own database.

Verify the saved files, using the actual full path returned by backup:

```powershell
node --import tsx scripts/backup-database.ts verify --backup "C:\USMA-Backups\YOUR_BACKUP_DIRECTORY\database.dump"
```

Expected: `verified: true`. Keep both files together. Handled export failures are cleaned from the script's newly created directory.
An abrupt interruption may leave a private `.partial` file; it is not a verified
backup and must not be restored. Existing backups are never
overwritten. No backup, restore, import or deletion runs during a build/page load.
Make a backup before permanent content cleanup or a data/schema release, and keep
another private copy independently of the PC. Automatic scheduling/retention has
not been enabled; agree a schedule and storage ownership before handover.

## 2. Prove restoration locally

Use pgAdmin on **local PostgreSQL** to create a fresh empty database named
`usma_restore_test`, owned by your local restore user. Its server must be at least
as new as the backup's dump-tool major version. This test target must not be
`usma_dev`, `usma_test` or hosted `neondb`.

```powershell
Copy-Item .env.restore.example .env.restore.local
```

Fill only `RESTORE_DATABASE_URL` privately with the local database's credentials.
Do not paste its contents into chat, Git or Vercel. Then:

```powershell
node --import tsx scripts/backup-database.ts restore-drill --backup "C:\USMA-Backups\YOUR_BACKUP_DIRECTORY\database.dump" --restore-env-file .env.restore.local --target usma_restore_test --pg-bin "C:\Program Files\PostgreSQL\18\bin"
```

The script rejects remote targets, the active development/test databases and any
nonempty target before invoking restore. It does not create/drop/reset a database
or use `--clean`. Restore runs in a single transaction with exit-on-error. The
already-existing empty `public` schema's creation entry alone is omitted from the
archive's restore list; data, tables, functions, keys and indexes are retained.
Table counts and content fingerprints must match the backup manifest exactly.
After the local restore, PUBLIC execution is revoked on restored SECURITY DEFINER
functions. Production-specific owners/grants are not copied into this local test;
this is not a command for restoring a hosted runtime identity.

Expected: `verified: true`, database `usma_restore_test`, and the verified table
count. Inspect representative articles, match scores, player statuses and media
URLs in pgAdmin. A second restore into that same populated target must refuse.
For another drill, the owner can inspect/remove the old local test copy in pgAdmin
and create a fresh empty `usma_restore_test`; the tool never deletes it for you.
Do not change the website's DATABASE_URL to the drill database.

### Check an existing local restore without deleting it

If `restore-drill` reports that the target is not empty, do not assume that the
backup is damaged or that tables need deletion. An earlier restore may already
have populated it. Table names alone do not prove that contents match. Use:

```powershell
node --import tsx scripts/backup-database.ts verify-restore --backup "C:\USMA-Backups\YOUR_BACKUP_DIRECTORY\database.dump" --restore-env-file .env.restore.local --target usma_restore_test
```

This validates the dump's integrity, restricts the target to the same loopback
test database, and reads table counts/content fingerprints in a read-only
repeatable-read transaction. It also refuses PUBLIC execution on any restored
public SECURITY DEFINER function. It does not invoke pg_restore, need `--pg-bin`,
write/delete data, change grants or repair mismatches. SELECT-only table access
is sufficient. It does not load any hosted profile or compare against today's
Neon data; it compares the local copy to the chosen backup snapshot.

Expected: `verified: true`, `readOnly: true`, `restrictedFunctions: true`, and the
manifest table count. A mismatch or unsafe permission fails without exposing row
contents or changing the local copy. Preserve that copy for review. Passing
confirms the checked table data and restricted-function PUBLIC permissions; it
does not prove full schema equivalence, hosted runtime ACLs, photos or account
recovery. The original `restore-drill` still refuses every nonempty target.

CI performs this exercise with synthetic data on its own temporary PostgreSQL 18
service, including checksum failure, target/overwrite refusal, unchanged source
records and restricted-function permissions. That proves the tool flow; it does
not prove that the owner's hosted database or real media have been backed up.

## 3. Keep media and account recovery separate

The database archive includes media metadata, album order, source URLs, article
content and migrations. **It does not contain Cloudinary image files**, the local
original photos, Google/Vercel/Neon settings or account credentials. Keep authorized
original photos in an independent private club folder. Git contains the site's
reviewed local static assets and code, not uploaded Cloudinary originals.

In Neon Console, inspect the actual history/restore window available on the
account and record it privately. Retention/plan support has not been changed or
verified by these scripts. If data recovery is required, first record the incident
time and last good backup, preserve the current state and pause editorial writes.
The owner must choose and review the provider's restore action/permissions before
changing shared hosted data. Preview and Production share that database, so a data
change affects both. A Vercel code rollback does not undo database writes.

## 4. Check availability without a false green result

```powershell
npm run ops:health -- https://usma-site.vercel.app/api/health
```

The probe makes one bounded request, follows no redirects, times out after ten
seconds and accepts only HTTP 200 with exactly `{"status":"ok"}` as JSON.
HTML sign-in pages, invalid/oversized JSON and other statuses fail. `protected`
(exit code 2) means a sign-in/protection response, not proof of a database outage;
use your signed-in Vercel session to review the deployment without disabling
protection. `unavailable` is the coarse database health 503; timeout/network errors
need investigation or a repeat check rather than an immediate data restore.

The existing health endpoint exposes no database identity, counts or error details.
Its core-table read check is coalesced/cached per instance for ten seconds on
success and two on failure. It does not test Google consent, every optional admin
feature, Cloudinary delivery or backup freshness.

After this PR is merged, GitHub **Actions → Manual availability check → Run
workflow** offers Production/Preview checks with fixed URLs. It installs no app
dependencies, uses no account secrets and has no schedule. No external monitor,
email/Slack alert, paid telemetry or recurring polling was activated. If the owner
later chooses automatic monitoring, agree its interval, alert recipient, provider
limits and database wake-up cost first.

## 5. Triage safely

- Check Vercel's deployment commit/READY state and runtime error counts first.
- Distinguish a protection/login response from a backend/data outage. Do not expose
  admin pages or disable protection just to make a monitor return green.
- Check Neon reachability/permissions, then the supplied `/api/health`; inspect
  Cloudinary usage/delivery independently for image-only failures.
- Application operational records use `auth_error` with an allowlisted code or
  `server_error` with a route group/method/type and hashed error fingerprint. They
  omit request headers/body/query, raw error messages/stacks, user slugs and OAuth
  objects. Vercel's platform-generated logs remain subject to its own access and
  retention settings. Do not paste raw private logs into public issues.
- Unexpected extra OAuth path segments are now real private 404 responses before
  NextAuth runs. The supported verified-Google flow, CSRF/state/PKCE and rate limits
  remain unchanged. Real Google/Cloudinary acceptance still belongs to the owner.
- For a code-only regression, the owner can revert the PR or review a previous
  Vercel READY deployment. Confirm schema compatibility; do not reset the database
  to fix a design/code deployment.
- Before handover, verify recovery email/MFA, account ownership, actual restore
  retention, independent image backups and usage/error alerts in the owner's
  accounts. These account settings are not claimed configured by a local test.

## Official references

- PostgreSQL pg_dump: https://www.postgresql.org/docs/current/app-pgdump.html
- PostgreSQL pg_restore: https://www.postgresql.org/docs/current/app-pgrestore.html
- Neon direct backup connection: https://neon.com/docs/manage/backup-pg-dump
- Neon recovery: https://neon.com/docs/postgres/backup-restore/branch-restore
- Next instrumentation: bundled `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/instrumentation.md`.
