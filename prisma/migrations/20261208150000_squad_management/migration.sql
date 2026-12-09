-- Additive squad foundation. No hosted import or publication is automatic.
CREATE TYPE "PlayerPosition" AS ENUM ('GOALKEEPER','DEFENDER','MIDFIELDER','FORWARD');
CREATE TYPE "PlayerStatus" AS ENUM ('DRAFT','PUBLISHED','ARCHIVED');
CREATE TABLE "players" (
 "id" UUID NOT NULL DEFAULT gen_random_uuid(),
 "slug" VARCHAR(180) NOT NULL,
 "name" VARCHAR(100) NOT NULL,
 "position" "PlayerPosition" NOT NULL,
 "role" VARCHAR(80) NOT NULL DEFAULT '',
 "shirt_number" INTEGER,
 "nationality" VARCHAR(80) NOT NULL DEFAULT '',
 "biography" TEXT NOT NULL DEFAULT '',
 "season" VARCHAR(9) NOT NULL DEFAULT '2026/2027',
 "status" "PlayerStatus" NOT NULL DEFAULT 'DRAFT',
 "photo_asset_id" UUID,
 "source_key" VARCHAR(80),
 "source_url" TEXT,
 "source_checked_at" TIMESTAMPTZ(3),
 "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "players_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "players_number_check" CHECK ("shirt_number" IS NULL OR "shirt_number" BETWEEN 1 AND 99),
 CONSTRAINT "players_name_check" CHECK (length(trim("name")) BETWEEN 2 AND 100),
 CONSTRAINT "players_slug_check" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 CONSTRAINT "players_photo_asset_id_fkey" FOREIGN KEY ("photo_asset_id") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "players_slug_key" ON "players"("slug");
CREATE UNIQUE INDEX "players_source_key_key" ON "players"("source_key");
CREATE INDEX "players_status_position_name_idx" ON "players"("status","position","name");
