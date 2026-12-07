# News photos: Cloudinary setup and acceptance

The owner selected Cloudinary for the current demo, with a possible later R2
migration. This change implements news covers only, not squad uploads or a full
media-management product. No real cloud account, credential, database or quota
was used by automated verification.

## What changes

- Selecting JPG, PNG or WebP automatically prepares and uploads the photo directly
  to Cloudinary with a server-issued SHA-256 signature, then confirms it with the
  app. No separate import button is needed. Cancel preserves the saved cover;
  retry controls appear only after a failed import or confirmation.
- The browser accepts sources up to 20 MiB and 48 MP, preserves orientation,
  limits the longest edge to 2400 px and prepares a file no larger than 5 MiB.
- The signed incoming transformation also limits dimensions, converts to a still
  WebP and strips metadata. The app re-reads actual metadata with Cloudinary's
  authenticated Admin API before accepting the image. No client URL or dimensions
  are trusted. SVG/GIF/documents and arbitrary external URLs are refused.
- Pending tickets are bound to the current admin, environment and cloud account.
  Confirmation expires after ten minutes. Cloudinary signatures themselves are
  valid for one hour; overwrite=false and a random pinned public ID prevent
  replacing another photo. Issuance is limited to 20/hour and 60/day per admin
  and application environment, in addition to existing request limits.
- The editor offers the 12 most recently verified photos for reuse. An optional
  accessible description is in Options avancées; an empty description uses the
  article title. Save attaches the verified photo and preserves article status;
  publication remains a separate action. The old demo-image selector is removed,
  while existing covers remain unchanged. New articles without a photo show a
  neutral placeholder. Links are generated automatically, with a unique suffix
  for repeated titles, and remain fixed after creation. Category selection remains.
- Homepage, archive, related cards and article detail render the uploaded photo.
  Portrait/landscape layout remains responsive. Cloudinary performs optimization
  through a custom Next Image loader; these photos bypass Vercel's image optimizer.
  The six supported widths are 320/640/960/1440/1920/2400, with automatic quality
  and format. These are bounded sizes, not a guarantee of six total billed assets.
- A local neutral placeholder appears on delivery failure. News text remains
  readable. This placeholder is not an image backup or a service-availability guarantee.

## 1. Cloudinary account and signed preset

1. Use Image and Video APIs / Free in https://cloudinary.com/pricing. Keep the
   account under the owner's control. Do not activate a paid plan for this setup.
2. In the Cloudinary Console find Settings (gear) > Upload > Upload presets,
   then add a preset. Console navigation can also group this under Product
   environment settings; select the image product environment used by the site.
3. Name: `usma_news_signed` (or another explicit name entered in the env setting).
4. Signing mode: **Signed**, not Unsigned.
5. Allowed formats may be left empty: every server-signed upload request pins
   `jpg,jpeg,png,webp`, and confirmation verifies the stored format again. If you
   configure the preset field, use only these formats. An empty field is not an
   upload error; the earlier redundant check was removed.
6. Leave Folder / Public ID prefix empty, and keep "use asset folder as public
   ID prefix" off. Do not add automatic public ID naming or a conversion that
   conflicts with the app's signed parameters. Save the preset.
7. In Settings > API Keys find Cloud name, API Key and API Secret. Copy privately
   to the owner's settings, never into a chat, GitHub file or screenshot.

Important: Cloudinary upload presets do **not** provide a per-preset byte limit.
The app checks its prepared file and the provider's stored result against 5 MiB;
Cloudinary applies the account's own ingress limit. A modified authorized client
can send a larger source within that account limit, but an invalid stored result
cannot be linked to an article. This is not a promise of a provider-enforced
5 MiB ingress cap. Signed presets and quota monitoring still matter.

References: https://cloudinary.com/documentation/upload_presets and
https://cloudinary.com/documentation/authentication_signatures.

## 2. Apply the additive hosted migration

Target: the existing shared hosted demonstration database `neondb`. Migration
`20261207120000_news_media` adds only `media_assets`, constraints and indexes.
It does not modify articles/matches, rewrite covers, seed records or delete data.
Both web deployments share this database, but older code ignores the new table.

In VS Code on Windows, first inspect `git status`. Preserve any existing edits.
With a clean working tree, update the existing feature branch:

```powershell
cd C:\usma\usma-site
git fetch origin
git switch feat/admin-news
git pull --ff-only origin feat/admin-news
npm ci
node --conditions=react-server --import tsx scripts/database.ts migrate --env-file .env.preview.local --target neondb
```

Keep `.env.preview.local`'s existing hosted owner/direct URL, limited app URL,
APP_ENV=preview and EXPECTED_DATABASE_NAME=neondb. Do not replace the local `.env`
with this file. The owner migration URL stays on the PC, not in Vercel runtime.

After successful migration, open **Neon > SQL Editor**, select the same branch,
database `neondb` and its owner role (normally `neondb_owner`). This is not the
desktop pgAdmin connection to `usma_dev`. If the existing runtime role has been
renamed, use its verified name instead of inventing a new role.

```sql
DO $$ BEGIN
  IF current_database() <> 'neondb' THEN
    RAISE EXCEPTION 'Select the hosted neondb demonstration database first.';
  END IF;
END $$;
GRANT SELECT, INSERT, UPDATE ON TABLE public.media_assets TO usma_preview_app;
```

The runtime does not need ownership, schema CREATE or media DELETE privileges.
Do not run reset/drop/schema-push commands to troubleshoot.

## 3. Configure Vercel Preview

In Vercel > usma-site > Settings > Environment Variables, add these four entries
for Preview. Edit an existing entry for that environment rather than duplicating.

| Name | Value |
| --- | --- |
| CLOUDINARY_CLOUD_NAME | Cloud name from Cloudinary |
| CLOUDINARY_API_KEY | API Key from Cloudinary |
| CLOUDINARY_API_SECRET | API Secret from Cloudinary |
| CLOUDINARY_UPLOAD_PRESET | `usma_news_signed`, or the actual preset name |

Use plain values, not `NAME=value` and not surrounding quotes in Vercel's value
field. API Secret is server-only. API Key, Cloud name and a short-lived upload
signature necessarily reach the browser during direct upload. None uses a
NEXT_PUBLIC_ prefix. Keep DB and Google settings as they already work.

Redeploy the latest feat/admin-news Preview so the new values take effect.
Open the stable branch alias ending in `/admin`; the Google callback host remains
the existing registered one. Missing media settings disable only photo import;
text editing and existing covers remain available. Configured
media with a missing table/grant shows an error instead of accepting a fake image.

## 4. Acceptance before merging

1. Create a **test** draft and choose a real permitted photo. Preparation, upload
   and verification start automatically. Wait for Photo prête, then save. Reload:
   the cover persists. Options avancées contains an optional accessible description;
   leave it empty to use the title. The link needs no manual entry. Create another
   draft with the same title and verify that it gets a different link.
2. The draft article URL is 404. Publish, open the URL in a visitor window and
   check the photo on homepage/archive/detail. Test portrait and landscape on
   phone and desktop: all-portrait albums place text right on wide screens, while
   horizontal/mixed albums place it below; all phone layouts stack image first.
   For multiple photos, also apply [the album migration/grant](news-albums.md).
3. Edit text without selecting another photo. Save and reload; the cover remains.
   Reuse a recent photo without a second upload. Cancel an in-progress import,
   then select another photo; only the current selection should be attached.
4. Try SVG or a file above the source limit; it is refused. Temporarily interrupt
   the network while importing: the form stays open, the saved cover is preserved,
   and retry is available. A retry after a failed confirmation avoids re-uploading
   an already successful provider upload. Unsaved text is not automatically saved.
5. Log out: `/api/admin/media` is unavailable to a visitor. Review Cloudinary
   Media Library and Usage to confirm the uploaded asset and actual consumption.

Preview/Production share news data. A test article published in Preview is also
in Production's DB. Until this PR is merged, older Production code can still use
the catalogue fallback for a new custom cover. Avoid editing the same test article
in the old Production admin during rollout. Merge after acceptance, then verify
https://usma-site.vercel.app with the new renderer.

## 5. Production and optional local setup

After Preview acceptance, set the same four Cloudinary values for Production,
using the same cloud account for this shared demo, and merge the PR to master.
The hosted migration/grant was already applied to the shared DB; it is not run
again automatically by Vercel. Verify a real upload and public display there.

For local testing, add the four Cloudinary values to the existing `.env` privately;
keep APP_ENV=development, EXPECTED_DATABASE_NAME=usma_dev and local DB URLs.

```powershell
node --conditions=react-server --import tsx scripts/database.ts migrate --target usma_dev
```

Then in pgAdmin, Query Tool on **usma_dev** as postgres:

```sql
DO $$ BEGIN
  IF current_database() <> 'usma_dev' THEN RAISE EXCEPTION 'Select usma_dev first.'; END IF;
END $$;
GRANT SELECT, INSERT, UPDATE ON TABLE public.media_assets TO usma_dev_app;
```

Restart `npm run dev`. Local articles/metadata remain separate from Neon, even
with the same Cloudinary account. Upload paths identify the application environment.

## Retention, quotas and later migration

- Public news photos are public CDN assets by URL. A draft protects the article,
  not the media URL. Do not upload confidential images or photos without permission.
- No automatic provider deletion is implemented. Removing a cover, archiving an
  article, cancelling the editor or abandoning an upload may leave an asset in
  Cloudinary. Review pending/unreferenced assets before an owner-authorized cleanup.
  A missing app confirmation does not prove that the provider stored nothing.
- Keep original source files in an independent owner backup. Export ready media
  metadata along with the database backup. Cloudinary normalizes the uploaded
  copy; it is not a lossless archive of the original phone file. Backups and a
  tested restore are operational work, not claimed complete by this PR.

  A read-only manifest for an owner backup/export is:

  ```sql
  SELECT id, provider, namespace, storage_key, version, source_url,
         format, width, height, bytes, original_name
  FROM public.media_assets WHERE state = 'READY' ORDER BY created_at;
  ```
- Review Cloudinary Usage/email notifications regularly. Issuance limits protect
  upload volume only; they do not cap public delivery traffic or guarantee a bill.
  The placeholder cannot recover the original image if a provider blocks delivery.
- Provider-specific upload/inspection code lives behind `ImageStorage`, while
  URL generation is centralized. The table retains provider, namespace, key,
  version, format, dimensions and bytes. R2 is **not** implemented. A switch needs
  a copy/verification job, renderer/adapter support and coordinated DB references,
  then acceptance before any old asset deletion. An env toggle alone cannot migrate.

Verification record and any remaining hosted checks are reported in README.md.
