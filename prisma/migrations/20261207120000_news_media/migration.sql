-- Additive only: no existing article, match or cover is changed.
CREATE TABLE "media_assets" (
  "id" UUID NOT NULL,
  "provider" VARCHAR(24) NOT NULL,
  "namespace" VARCHAR(100) NOT NULL,
  "storage_key" VARCHAR(240) NOT NULL,
  "source_url" TEXT,
  "version" VARCHAR(32),
  "format" VARCHAR(8),
  "width" INTEGER,
  "height" INTEGER,
  "bytes" INTEGER,
  "original_name" VARCHAR(120) NOT NULL,
  "created_by" VARCHAR(64) NOT NULL,
  "environment" VARCHAR(16) NOT NULL,
  "state" VARCHAR(16) NOT NULL DEFAULT 'PENDING',
  "expires_at" TIMESTAMPTZ(3) NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "media_assets_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "media_assets_state" CHECK ("state" IN ('PENDING', 'READY')),
  CONSTRAINT "media_assets_provider" CHECK ("provider" IN ('cloudinary')),
  CONSTRAINT "media_assets_dimensions" CHECK (
    "state" <> 'READY' OR (
      "source_url" IS NOT NULL AND "version" IS NOT NULL AND
      "format" IS NOT NULL AND "format" IN ('jpg','jpeg','png','webp') AND
      "width" IS NOT NULL AND "height" IS NOT NULL AND "bytes" IS NOT NULL AND
      "width" BETWEEN 1 AND 2400 AND "height" BETWEEN 1 AND 2400 AND
      "bytes" BETWEEN 1 AND 5242880
    )
  )
);
CREATE UNIQUE INDEX "media_assets_storage_key_key" ON "media_assets"("storage_key");
CREATE UNIQUE INDEX "media_assets_source_url_key" ON "media_assets"("source_url");
CREATE INDEX "media_assets_state_created_at_idx" ON "media_assets"("state", "created_at" DESC);
