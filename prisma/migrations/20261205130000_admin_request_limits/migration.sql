-- Adds only transient rate-limit metadata. Existing articles/matches are untouched.
CREATE TABLE "request_limits" (
  "key" VARCHAR(64) NOT NULL,
  "window_start" TIMESTAMPTZ(3) NOT NULL,
  "attempts" INTEGER NOT NULL DEFAULT 1,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "request_limits_pkey" PRIMARY KEY ("key"),
  CONSTRAINT "request_limits_attempts_nonnegative" CHECK ("attempts" >= 0)
);
CREATE INDEX "request_limits_updated_at_idx" ON "request_limits"("updated_at");
