-- Preserve article rows and the existing category column for the previous release.
CREATE TABLE "news_categories" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "name" VARCHAR(80) NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "news_categories_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "news_categories_name_check" CHECK (length(btrim("name")) BETWEEN 1 AND 80 AND "name" !~ '[[:cntrl:]]')
);
CREATE UNIQUE INDEX "news_categories_name_key" ON "news_categories"("name");
-- Application normalization also collapses whitespace; this index protects case duplicates.
CREATE UNIQUE INDEX "news_categories_name_lower_key" ON "news_categories"(lower("name"));
INSERT INTO "news_categories" ("name")
SELECT name FROM (
  SELECT DISTINCT "category" AS name FROM "articles"
  UNION SELECT 'Équipe première'
  UNION SELECT 'Supporters'
  UNION SELECT 'Le club'
) AS existing_categories;
ALTER TABLE "articles" ADD CONSTRAINT "articles_category_fkey"
  FOREIGN KEY ("category") REFERENCES "news_categories"("name")
  ON UPDATE CASCADE ON DELETE RESTRICT;
CREATE INDEX "articles_category_idx" ON "articles"("category");
