# Ordered news photo albums

An article can contain zero to eight verified Cloudinary photos. Selecting multiple
JPG/PNG/WebP files automatically prepares and uploads them **sequentially**, so the
browser does not decode eight large originals at once. Existing per-file limits
(20 MiB source, 48 MP, prepared/stored maximum 2400px and 5 MiB) and ticket limits
(20/hour, 60/day per admin/environment) remain. Uploading eight photos consumes
eight uploads; batching does not bypass those limits.

The first photo is the cover on homepage/archive/related cards. Left/right order
buttons in the editor change the cover/order. Removing an item only removes its
article reference after Save; no Cloudinary file is deleted. Recent verified
photos can be reused in several articles without uploading again. Save preserves
publication status and attaches the current album; Publish is separate.

If one file fails, already verified photos stay selected and remaining files stay
queued in the open editor. Retry resumes the failing file; a failed confirmation
rechecks its ticket without uploading again. Cancel discards the pending queue,
keeps already verified selections and lets the owner save that selection or remove
it. Unsaved article text/album changes are not autosaved.

## Public layout

The layout is selected once from the complete album, never the active slide:

- All portrait photos: photo left / text right on screens wider than 1000px.
- Horizontal/square photos only: gallery above text.
- Mixed orientations: gallery above text for the entire album, without switching
  the text to the side when a portrait becomes active.
- Tablet/phone: every layout stacks photos above text.

The outer frame, beige background and inset padding are removed. The article can
use the site's 1160px content width, with a 700px / 72svh photo-height bound on wide
screens. Arrow buttons sit at the photo edges, not the edges of empty canvas.
Phones use a smaller viewport-height bound; horizontal albums use their aspect
ratios and mixed albums a stable square area to reduce empty space. Full main
photos use contain and remain uncropped. Thumbnail previews may crop to their
small navigation tiles.

Prev/next, visible thumbnails, keyboard arrows and horizontal touch swipe navigate
the album without autoplay. The thumbnail rail scrolls independently to reveal the
active item, without scrolling the page. One large photo renders at a time; small
responsive thumbnails make the rest of the album discoverable. A single photo has
no controls. Default title-based alt text remains accessible but is not repeated
as a visible caption; supplied descriptions and demo-image labels remain visible.
Reduced motion and the local image-failure placeholder remain supported.

This visual refinement needs no new migration, environment setting or upload.

## Additive migration and owner setup

Target the existing shared hosted demonstration database **neondb**. Migration
`20261207230000_article_photos` creates ordered references in `article_photos`,
linked to `articles` and `media_assets`. Position is bounded 0..7, photos/positions
cannot repeat within an article, and existing cover columns/files are unchanged.
No reset, article deletion or provider deletion occurs. Existing covers need no
backfill. Article/cover/order changes commit together; failed writes roll back.

In the VS Code PowerShell terminal, check `git status` and preserve edits. With a
clean worktree, update the existing feature branch:

```powershell
cd C:\usma\usma-site
git fetch origin
git switch feat/admin-news
git pull --ff-only origin feat/admin-news
npm ci
node --conditions=react-server --import tsx scripts/database.ts migrate --env-file .env.preview.local --target neondb
```

The command applies only pending migrations, including the categories migration if
it is not yet applied. Expected result: migration `20261207230000_article_photos`
and successful completion. Keep private database URLs/passwords on the owner's PC.

Then in **Neon > SQL Editor**, select the same hosted branch, `neondb` and its
owner role. Use the actual limited runtime role if it was renamed:

```sql
BEGIN;
DO $$ BEGIN
  IF current_database() <> 'neondb' THEN
    RAISE EXCEPTION 'Select the shared hosted neondb database first.';
  END IF;
END $$;
GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.news_categories TO usma_preview_app;
GRANT SELECT, INSERT, DELETE
ON TABLE public.article_photos TO usma_preview_app;
GRANT SELECT, INSERT, UPDATE
ON TABLE public.media_assets TO usma_preview_app;
COMMIT;
```

Existing article CRUD grants stay in place. Album UPDATE, provider-file DELETE,
schema CREATE and migration ownership are not required by runtime. No additional
Vercel env variable, Cloudinary preset or Google callback is required.

Refresh Preview after saving open text. Before this migration, one-cover editing
and display remain usable and multiple-photo input is disabled with guidance.
After migration but before grants, correct permissions before testing. Missing
permissions must not be worked around with owner credentials in Vercel.

Read-only verification in Neon:

```sql
SELECT a.slug, p.position, m.original_name
FROM public.article_photos p
JOIN public.articles a ON a.id = p.article_id
JOIN public.media_assets m ON m.id = p.media_asset_id
ORDER BY a.slug, p.position;
```

## Owner acceptance and Production

1. Select two photos together, one portrait/one landscape. Wait until all are ready,
   save and reopen; both and their order persist. Draft URL remains 404.
2. Reorder: first photo becomes the cover. Publish and check homepage/archive/detail.
   All-portrait albums place text right on wide screens; horizontal/mixed albums
   place it below. Every phone layout stacks image first, with no horizontal overflow.
3. Test arrows, dots, keyboard and swipe. A single photo hides the controls.
4. Remove a photo, save and reload. Reuse it from the recent library; it still exists
   and does not upload again. Interrupt an import and test retry/cancel.
5. Merge only after Preview acceptance. PR #5 updates `master`, which updates
   https://usma-site.vercel.app. Current Production predates managed-photo rendering,
   so its demo-image fallback does not prove the uploaded file was lost. Shared data
   is already present; the new release is needed to render it.

Preview and Production share demo content. Use test articles. If several photos
were uploaded with the previous single-cover editor, only its last selected cover
was attached to that article; add the other verified photos from the recent
library rather than assuming they were automatically grouped into an album.
