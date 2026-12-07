# Managed news categories

The owner can add, rename and delete categories at `/admin/categories`. Existing
article category strings remain in place; the additive migration imports current
names and adds a foreign key to `news_categories.name` with update cascade and
delete restriction. Article IDs, slugs, photos, status and publication dates stay
unchanged. Rename and transfer/delete also advance affected article versions so
an old editor cannot silently restore a previous category name.

Google authorization, same-origin JSON validation and persistent write limits
apply to every category API operation. Names are normalized, limited to 80
characters, and unique ignoring case. `Tous` is reserved for the public filter.
The app limits management to 100 categories. Deletion requires another existing
category and moves all associated articles, including drafts/archives, in one
transaction before deleting only the category. At least one category remains.

## Owner setup on Windows and Neon

Target is the existing shared hosted demonstration database `neondb`, not local
`usma_dev`. Migration `20261207220000_news_categories` creates the category table,
imports names, adds the relationship/index and never deletes article rows. It
also imports the three existing default category names. No schema reset or forced
push is used. The previous release works with these names during rollout; after
renaming/deleting defaults, use the new admin because older editors only know
three fixed choices.

In VS Code's PowerShell terminal, inspect `git status` and preserve local changes.
With a clean worktree, update the same feature branch:

```powershell
cd C:\usma\usma-site
git fetch origin
git switch feat/admin-news
git pull --ff-only origin feat/admin-news
npm ci
node --conditions=react-server --import tsx scripts/database.ts migrate --env-file .env.preview.local --target neondb
```

Expected output includes `20261207220000_news_categories` and successful migration.
Already-applied migrations are skipped. Keep the existing private hosted profile;
do not replace local `.env` or send connection URLs/passwords to a chat.

Then use **Neon > SQL Editor**, the same branch/database `neondb`, as its owner.
Use the actual limited runtime role if it was renamed:

```sql
BEGIN;
DO $$ BEGIN
  IF current_database() <> 'neondb' THEN
    RAISE EXCEPTION 'Select the shared hosted neondb demonstration database first.';
  END IF;
END $$;
GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.news_categories TO usma_preview_app;
COMMIT;
```

The existing article CRUD grants remain. No owner credentials or schema CREATE
are needed by runtime. No new Vercel variables, OAuth callbacks or paid resources
are needed. Refresh the Preview category page. Before migration, the app keeps the
three existing categories available in article editing/public filters and shows a
setup notice with category management disabled. Missing grants after migration
produce an unavailable state until corrected.

Read-only Neon verification:

```sql
SELECT c.name, count(a.id) AS articles
FROM public.news_categories c
LEFT JOIN public.articles a ON a.category = c.name
GROUP BY c.name ORDER BY c.name;
```

## Acceptance

1. Add `Centre de formation`; reload. It persists in management, the article
   dropdown and the public archive filter. A case-only duplicate is refused.
2. Publish a test article in that category. Rename it; the article badge and
   archive filter change, while its URL/status/photo remain unchanged.
3. Open delete and cancel/Escape: no change. Confirm with a replacement: the
   category disappears and all articles remain in the replacement category.
4. Review long names and the confirmation on a phone. Selection is required;
   a failed request leaves the dialog open for retry.
5. A visitor cannot call the management APIs. Concurrent/stale changes produce
   a conflict rather than silently overwriting a newer category/article version.

Preview and Production share demo data. Renaming or deleting from Preview affects
Production data immediately, even before the new code is merged. Use a new test
category and avoid changing established labels until the new admin is released.
After acceptance, owner merges the PR to `master`, which updates
https://usma-site.vercel.app. No hosted migration or release is run by these docs.
