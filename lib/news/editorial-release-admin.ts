import "server-only";
import { z } from "zod";
import { getDatabaseClient } from "../database/client";
import type { AdminIdentity } from "../auth/policy";
import { assertAdmin } from "./admin";
import { NewsHttpError } from "./http";
import { editorialRelease, isTestArticle, isTestMatch } from "../editorial-release";

const selected = z.array(z.object({ id: z.uuid(), updatedAt: z.iso.datetime({ offset: true }) }).strict()).max(100).refine(rows => new Set(rows.map(row => row.id)).size === rows.length);
export const releaseCommand = z.object({ action: z.literal("apply"), release: z.literal("2026-12-10"), archiveArticles: selected, hideMatches: selected }).strict();
export async function reviewEditorialRelease(identity: AdminIdentity | null) {
  assertAdmin(identity);
  const db = getDatabaseClient();
  const [articles, matches, existingArticles, existingMatches] = await Promise.all([
    db.article.findMany({ where: { status: { not: "ARCHIVED" } }, take: 200, orderBy: { updatedAt: "desc" }, select: { id: true, title: true, slug: true, status: true, updatedAt: true } }),
    db.match.findMany({ where: { isPublished: true }, take: 200, orderBy: { updatedAt: "desc" }, select: { id: true, slug: true, competition: true, opponent: true, updatedAt: true } }),
    db.article.findMany({ where: { slug: { in: editorialRelease.articles.map(row => row.slug) } }, select: { slug: true, status: true } }),
    db.match.findMany({ where: { slug: { in: editorialRelease.matches.map(row => row.slug) } }, select: { slug: true, isPublished: true } }),
  ]);
  return { articles: articles.filter(isTestArticle).map(row => ({ ...row, updatedAt: row.updatedAt.toISOString() })), matches: matches.filter(isTestMatch).map(row => ({ ...row, updatedAt: row.updatedAt.toISOString() })), existingArticles, existingMatches };
}
export async function applyEditorialRelease(identity: AdminIdentity | null, input: unknown) {
  assertAdmin(identity);
  if (process.env.APP_ENV === "preview") throw new NewsHttpError(409, "Validez le code en Preview, puis appliquez cette sélection depuis l’administration Production après son déploiement. Les deux environnements partagent la même base.");
  const parsed = releaseCommand.safeParse(input);
  if (!parsed.success) throw new NewsHttpError(422, "Vérifiez la sélection et rechargez la préparation éditoriale.");
  const command = parsed.data, db = getDatabaseClient();
  return db.$transaction(async tx => {
    // Archive only individually selected, recognized tests, with optimistic locks.
    for (const item of command.archiveArticles) {
      const row = await tx.article.findUnique({ where: { id: item.id } });
      if (!row || !isTestArticle(row)) throw new NewsHttpError(422, "Une sélection ne correspond pas à un article de test reconnu.");
      const changed = await tx.article.updateMany({ where: { id: item.id, updatedAt: new Date(item.updatedAt) }, data: { status: "ARCHIVED", publishedAt: null, updatedAt: new Date(Math.max(Date.now(), row.updatedAt.getTime() + 1)) } });
      if (changed.count !== 1) throw new NewsHttpError(409, "Un article sélectionné a changé. Actualisez la préparation.");
    }
    for (const item of command.hideMatches) {
      const row = await tx.match.findUnique({ where: { id: item.id } });
      if (!row || !isTestMatch(row)) throw new NewsHttpError(422, "Une sélection ne correspond pas à une rencontre de test reconnue.");
      const changed = await tx.match.updateMany({ where: { id: item.id, updatedAt: new Date(item.updatedAt) }, data: { isPublished: false, updatedAt: new Date(Math.max(Date.now(), row.updatedAt.getTime() + 1)) } });
      if (changed.count !== 1) throw new NewsHttpError(409, "Une rencontre sélectionnée a changé. Actualisez la préparation.");
    }
    let articlesAdded = 0, matchesAdded = 0;
    for (const article of editorialRelease.articles) {
      // Existing records, including edited or unpublished ones, are never replaced.
      if (await tx.article.findUnique({ where: { slug: article.slug }, select: { id: true } })) continue;
      await tx.newsCategory.upsert({ where: { name: article.category }, create: { name: article.category }, update: {} });
      const photo = editorialRelease.photos[article.cover];
      await tx.article.create({ data: { slug: article.slug, title: article.title, excerpt: article.excerpt, body: article.paragraphs.join("\n\n"), category: article.category, status: "PUBLISHED", publishedAt: new Date(article.date), coverImageUrl: photo.src, coverAlt: photo.alt, coverWidth: photo.width, coverHeight: photo.height } });
      articlesAdded++;
    }
    for (const match of editorialRelease.matches) {
      if (await tx.match.findUnique({ where: { slug: match.slug }, select: { id: true } })) continue;
      await tx.match.create({ data: { slug: match.slug, opponent: match.opponent, competition: match.competition, venue: match.venue, kickoffAt: new Date(match.kickoffAt), isHome: match.isHome, status: match.status, usmaGoals: match.usmaGoals, opponentGoals: match.opponentGoals, isPublished: true } });
      matchesAdded++;
    }
    return { articlesAdded, matchesAdded, articlesArchived: command.archiveArticles.length, matchesHidden: command.hideMatches.length };
  }, { isolationLevel: "Serializable", maxWait: 5000, timeout: 15000 });
}
