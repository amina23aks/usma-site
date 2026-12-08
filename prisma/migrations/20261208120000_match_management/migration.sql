-- Additive rollout: existing matches stay private until explicitly published.
-- No existing article, media or sporting result is changed.
ALTER TABLE "matches" ADD COLUMN "is_home" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "is_published" BOOLEAN NOT NULL DEFAULT false;
CREATE INDEX "matches_is_published_status_kickoff_at_idx"
  ON "matches"("is_published", "status", "kickoff_at");
