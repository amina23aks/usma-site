-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "ArticleStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "MatchStatus" AS ENUM ('SCHEDULED', 'LIVE', 'FINISHED', 'POSTPONED', 'CANCELLED');

-- CreateTable
CREATE TABLE "articles" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(180) NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "excerpt" VARCHAR(500) NOT NULL,
    "body" TEXT NOT NULL,
    "category" VARCHAR(80) NOT NULL DEFAULT 'Le club',
    "status" "ArticleStatus" NOT NULL DEFAULT 'DRAFT',
    "cover_image_url" TEXT,
    "cover_alt" VARCHAR(250),
    "cover_width" INTEGER,
    "cover_height" INTEGER,
    "published_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "articles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "matches" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(180) NOT NULL,
    "opponent" VARCHAR(100) NOT NULL,
    "opponent_logo_url" TEXT,
    "competition" VARCHAR(120) NOT NULL,
    "venue" VARCHAR(180),
    "kickoff_at" TIMESTAMPTZ(3),
    "status" "MatchStatus" NOT NULL DEFAULT 'SCHEDULED',
    "usma_goals" INTEGER,
    "opponent_goals" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "matches_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "articles_slug_key" ON "articles"("slug");

-- CreateIndex
CREATE INDEX "articles_status_published_at_idx" ON "articles"("status", "published_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "matches_slug_key" ON "matches"("slug");

-- CreateIndex
CREATE INDEX "matches_status_kickoff_at_idx" ON "matches"("status", "kickoff_at");


-- Domain rules are also enforced by PostgreSQL, including outside Prisma.
ALTER TABLE "articles" ADD CONSTRAINT "articles_published_at_check"
  CHECK ("status" <> 'PUBLISHED' OR "published_at" IS NOT NULL);
ALTER TABLE "articles" ADD CONSTRAINT "articles_cover_dimensions_check"
  CHECK (("cover_width" IS NULL AND "cover_height" IS NULL) OR
    ("cover_width" IS NOT NULL AND "cover_height" IS NOT NULL AND "cover_width" > 0 AND "cover_height" > 0));
ALTER TABLE "articles" ADD CONSTRAINT "articles_slug_check"
  CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
ALTER TABLE "matches" ADD CONSTRAINT "matches_scores_check"
  CHECK (("usma_goals" IS NULL AND "opponent_goals" IS NULL) OR
    ("usma_goals" IS NOT NULL AND "opponent_goals" IS NOT NULL AND "usma_goals" >= 0 AND "opponent_goals" >= 0));
ALTER TABLE "matches" ADD CONSTRAINT "matches_finished_score_check"
  CHECK ("status" <> 'FINISHED' OR ("usma_goals" IS NOT NULL AND "opponent_goals" IS NOT NULL));
