-- Additive only: no existing fixture/player/article is removed or seeded.
CREATE TABLE "opponent_clubs" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "name" VARCHAR(100) NOT NULL,
  "name_key" VARCHAR(200) NOT NULL,
  "code" VARCHAR(12) NOT NULL,
  "logo_asset_id" UUID,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "opponent_clubs_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "opponent_clubs_name_check" CHECK (length(btrim("name")) BETWEEN 2 AND 100 AND "name" !~ '[[:cntrl:]]'),
  CONSTRAINT "opponent_clubs_key_check" CHECK (length("name_key") BETWEEN 1 AND 200),
  CONSTRAINT "opponent_clubs_code_check" CHECK (length("code") BETWEEN 1 AND 12),
  CONSTRAINT "opponent_clubs_logo_asset_id_fkey" FOREIGN KEY ("logo_asset_id") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "opponent_clubs_name_key_key" ON "opponent_clubs"("name_key");
CREATE UNIQUE INDEX "opponent_clubs_code_key" ON "opponent_clubs"("code");
CREATE INDEX "matches_opponent_idx" ON "matches"("opponent");
