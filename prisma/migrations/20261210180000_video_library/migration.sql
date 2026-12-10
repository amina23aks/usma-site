-- Additive link library: no video binaries, remote API requests or existing-record changes.
CREATE TABLE "club_videos" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "title" VARCHAR(160) NOT NULL,
  "youtube_id" VARCHAR(11) NOT NULL,
  "is_published" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "club_videos_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "club_videos_title_check" CHECK (length(trim("title")) BETWEEN 2 AND 160),
  CONSTRAINT "club_videos_youtube_id_check" CHECK ("youtube_id" ~ '^[A-Za-z0-9_-]{11}$')
);
CREATE UNIQUE INDEX "club_videos_youtube_id_key" ON "club_videos"("youtube_id");
CREATE INDEX "club_videos_is_published_created_at_id_idx" ON "club_videos"("is_published", "created_at" DESC, "id" DESC);
