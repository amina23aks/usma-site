import "server-only";
import { createHmac } from "node:crypto";
import { getDatabaseClient } from "../database/client";
import { NewsHttpError } from "../news/http";

export async function enforceRateLimit(
  scope: string,
  identity: string,
  limit: number,
  windowSeconds: number,
) {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw new NewsHttpError(503, "Authentification à configurer.");
  const key = createHmac("sha256", secret)
    .update(`${process.env.APP_ENV}:${scope}:${identity}`)
    .digest("hex");
  const windowStart = new Date(
    Math.floor(Date.now() / (windowSeconds * 1000)) * windowSeconds * 1000,
  );
  const db = getDatabaseClient();
  // Atomic across concurrent requests and Vercel instances; raw identifiers are not stored.
  const [row] = await db.$queryRaw<Array<{ attempts: number }>>`
    INSERT INTO request_limits (key, window_start, attempts, updated_at)
    VALUES (${key}, ${windowStart}, 1, CURRENT_TIMESTAMP)
    ON CONFLICT (key) DO UPDATE SET
      attempts = CASE WHEN request_limits.window_start = EXCLUDED.window_start
        THEN request_limits.attempts + 1 ELSE 1 END,
      window_start = EXCLUDED.window_start, updated_at = CURRENT_TIMESTAMP
    RETURNING attempts`;
  if (!row || row.attempts > limit) {
    const retryAfter = Math.max(
      1,
      Math.ceil(
        (windowStart.getTime() + windowSeconds * 1000 - Date.now()) / 1000,
      ),
    );
    throw new NewsHttpError(
      429,
      "Trop de tentatives. Réessayez après le délai indiqué.",
      retryAfter,
    );
  }
  // Retain short-lived abuse-control records for at most 24 hours of subsequent activity.
  await db.requestLimit.deleteMany({
    where: { updatedAt: { lt: new Date(Date.now() - 86400000) } },
  });
}
export function requestClientKey(request: Request) {
  // Only trust Vercel's proxy-supplied IP header on Vercel itself.
  return process.env.VERCEL
    ? request.headers
        .get("x-vercel-forwarded-for")
        ?.split(",")[0]
        .trim()
        .slice(0, 80) || "unknown"
    : "local";
}
