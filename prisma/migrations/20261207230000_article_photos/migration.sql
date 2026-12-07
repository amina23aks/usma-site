-- Ordered references only. Existing covers and provider files are unchanged.
CREATE TABLE "article_photos" (
  "article_id" UUID NOT NULL,
  "media_asset_id" UUID NOT NULL,
  "position" INTEGER NOT NULL,
  CONSTRAINT "article_photos_pkey" PRIMARY KEY ("article_id", "media_asset_id"),
  CONSTRAINT "article_photos_position_check" CHECK ("position" BETWEEN 0 AND 7),
  CONSTRAINT "article_photos_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "articles"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "article_photos_media_asset_id_fkey" FOREIGN KEY ("media_asset_id") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "article_photos_article_id_position_key" ON "article_photos"("article_id", "position");
CREATE INDEX "article_photos_media_asset_id_idx" ON "article_photos"("media_asset_id");
