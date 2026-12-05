import "server-only";
import { getDatabaseClient } from "./client";

const publicFields = {
  slug: true, title: true, excerpt: true, body: true, category: true,
  coverImageUrl: true, coverAlt: true, coverWidth: true, coverHeight: true,
  publishedAt: true,
} as const;
// These are read-only building blocks. Public pages are still the static demo.
export async function getPublishedArticles() {
  return getDatabaseClient().article.findMany({
    where: { status: "PUBLISHED", publishedAt: { lte: new Date() } },
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }], take: 20, select: publicFields,
  });
}
export async function findPublishedArticle(slug: string) {
  return getDatabaseClient().article.findFirst({
    where: { slug, status: "PUBLISHED", publishedAt: { lte: new Date() } }, select: publicFields,
  });
}
