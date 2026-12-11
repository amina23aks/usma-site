import "server-only";
import { z } from "zod";
import { getDatabaseClient } from "../database/client";
import type { AdminIdentity } from "../auth/policy";
import { assertAdmin } from "./admin";
import { NewsHttpError } from "./http";
import type { NewsCategory } from "./types";
import { categories as defaultCategories } from "./types";

export const categoryName = z.string().trim().transform((value) => value.normalize("NFC").replace(/\s+/g, " "))
  .pipe(z.string().min(1).max(80).regex(/^[^\u0000-\u001f\u007f]+$/))
  .refine((value) => value.toLocaleLowerCase("fr") !== "tous", "Nom réservé au filtre public.");
export const categoryCommand = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), name: categoryName }).strict(),
  z.object({ action: z.literal("rename"), id: z.uuid(), name: categoryName, updatedAt: z.iso.datetime({ offset: true }) }).strict(),
  z.object({ action: z.literal("delete"), id: z.uuid(), replacementId: z.uuid().optional(), updatedAt: z.iso.datetime({ offset: true }) }).strict(),
]);
export async function listAdminCategories(identity: AdminIdentity | null): Promise<{ categories: NewsCategory[]; ready: boolean }> {
  assertAdmin(identity);
  try {
    const rows = await getDatabaseClient().newsCategory.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { articles: true } } } });
    return { ready: true, categories: rows.map((row) => ({ id: row.id, name: row.name, updatedAt: row.updatedAt.toISOString(), articles: row._count.articles })) };
  } catch (error) {
    if (!error || typeof error !== "object" || !("code" in error) || error.code !== "P2021") throw error;
    // Read-only compatibility during rollout, before the owner applies the migration.
    return { ready: false, categories: defaultCategories.map((name) => ({ id: name, name, updatedAt: "", articles: 0 })) };
  }
}
export async function changeCategory(identity: AdminIdentity | null, input: unknown) {
  assertAdmin(identity);
  const result = categoryCommand.safeParse(input);
  if (!result.success) throw new NewsHttpError(422, "Vérifiez le nom (1 à 80 caractères), la catégorie et sa version. « Tous » est réservé au filtre public.");
  const command = result.data;
  const db = getDatabaseClient();
  try {
    await db.$transaction(async (tx) => {
      // Keep category operations ordered; FK checks serialize concurrent article writes.
      await tx.$queryRaw`SELECT id FROM news_categories ORDER BY id FOR UPDATE`;
      if (command.action === "create") {
        if (await tx.newsCategory.count() >= 100) throw new NewsHttpError(422, "La limite de 100 catégories est atteinte. Réutilisez une catégorie existante.");
        await tx.newsCategory.create({ data: { name: command.name } });
        return;
      }
      const current = await tx.newsCategory.findUnique({ where: { id: command.id } });
      if (!current) throw new NewsHttpError(404, "Catégorie introuvable. Actualisez la liste.");
      if (current.updatedAt.toISOString() !== command.updatedAt) throw new NewsHttpError(409, "Cette catégorie a changé dans une autre fenêtre. Actualisez avant de modifier.");
      if (command.action === "rename") {
        await tx.newsCategory.update({ where: { id: current.id }, data: { name: command.name, updatedAt: new Date(Math.max(Date.now(), current.updatedAt.getTime() + 1)) } });
        // The FK cascades the name. Mark affected editors stale without changing status/URLs.
        await tx.$executeRaw`UPDATE articles SET updated_at = GREATEST(clock_timestamp(), updated_at + interval '1 millisecond') WHERE category = ${command.name}`;
      } else {
        if (await tx.newsCategory.count() < 2) throw new NewsHttpError(422, "Conservez au moins une catégorie.");
        const articles = await tx.article.count({ where: { category: current.name } });
        if (command.replacementId === current.id) throw new NewsHttpError(422, "Choisissez une autre catégorie pour conserver les articles.");
        if (articles > 0) {
          if (!command.replacementId) throw new NewsHttpError(409, "Cette catégorie contient des articles. Choisissez leur catégorie de remplacement.");
          const replacement = await tx.newsCategory.findUnique({ where: { id: command.replacementId } });
          if (!replacement) throw new NewsHttpError(422, "La catégorie de remplacement n’est plus disponible. Actualisez la liste.");
          await tx.$executeRaw`UPDATE articles SET category = ${replacement.name}, updated_at = GREATEST(clock_timestamp(), updated_at + interval '1 millisecond') WHERE category = ${current.name}`;
        }
        await tx.newsCategory.delete({ where: { id: current.id } });
      }
    });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002")
      throw new NewsHttpError(409, "Une catégorie porte déjà ce nom. Choisissez un nom différent.");
    throw error;
  }
  return listAdminCategories(identity);
}
