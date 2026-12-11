import "server-only";
import { getDatabaseClient } from "./client";

const publicSummaryFields = {
  slug: true,
  title: true,
  excerpt: true,
  category: true,
  coverImageUrl: true,
  coverAlt: true,
  coverWidth: true,
  coverHeight: true,
  publishedAt: true,
} as const;
function publicWhere() {
  return { status: "PUBLISHED" as const, publishedAt: { lte: new Date() } };
}
export async function getPublishedArticles(limit = 20) {
  return getDatabaseClient().article.findMany({
    where: publicWhere(),
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    take: Number.isSafeInteger(limit) && limit > 0 ? Math.min(limit, 20) : 20,
    select: publicSummaryFields,
  });
}
export async function getPublishedArticlePage(page = 1, category?: string) {
  const db = getDatabaseClient();
  const where = { ...publicWhere(), ...(category ? { category } : {}) };
  const [articles, total] = await Promise.all([
    db.article.findMany({
      where,
      orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * 12,
      take: 12,
      select: publicSummaryFields,
    }),
    db.article.count({ where }),
  ]);
  return { articles, total };
}
export async function findPublishedArticle(slug: string) {
  return getDatabaseClient().article.findFirst({
    where: { slug, ...publicWhere() },
    select: { ...publicSummaryFields, body: true, id: true },
  });
}
