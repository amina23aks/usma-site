import "server-only";
import { getDatabaseClient } from "../database/client";
import { NewsHttpError } from "../news/http";
import type { ArticleInput } from "../news/types";
import type { Prisma } from "../../generated/prisma/client";

export async function galleryAvailable() {
  try { await getDatabaseClient().articlePhoto.findFirst({ select: { articleId: true } }); return true; }
  catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2021") return false;
    throw error;
  }
}
export async function savedGallery(articleId: string) {
  try {
    const rows = await getDatabaseClient().articlePhoto.findMany({ where: { articleId }, orderBy: { position: "asc" }, take: 8, include: { asset: true } });
    return rows.filter((row) => row.asset.state === "READY" && row.asset.sourceUrl).map((row) => row.asset);
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2021") return [];
    throw error;
  }
}
export async function planGallery(input: ArticleInput, articleId?: string) {
  const ids = input.galleryAssetIds;
  if (ids === undefined) {
    // An older editor may save text, but cannot unknowingly replace a saved gallery.
    if (articleId && input.coverAssetId !== undefined) {
      const current = await savedGallery(articleId);
      if (current.length && input.coverAssetId !== current[0].id)
        throw new NewsHttpError(409, "Cet article possède un album. Rechargez le nouvel éditeur avant de modifier ses photos.");
    }
    return { ids: undefined, ready: false };
  }
  if (input.coverAssetId !== undefined && (input.coverAssetId ?? null) !== (ids[0] ?? null))
    throw new NewsHttpError(422, "La première photo de l’album doit être la couverture.");
  if (ids.length) {
    const rows = await getDatabaseClient().mediaAsset.findMany({ where: { id: { in: ids }, state: "READY", sourceUrl: { not: null } }, select: { id: true } });
    if (rows.length !== ids.length) throw new NewsHttpError(422, "Terminez la vérification de toutes les photos avant d’enregistrer l’album.");
  }
  const ready = await galleryAvailable();
  if (!ready && ids.length > 1)
    throw new NewsHttpError(503, "L’album nécessite la migration 20261207230000_article_photos et les droits sur article_photos. Une couverture seule reste disponible.");
  return { ids, ready };
}
export async function writeGallery(tx: Prisma.TransactionClient, articleId: string, plan: Awaited<ReturnType<typeof planGallery>>) {
  if (!plan.ready || plan.ids === undefined) return;
  await tx.articlePhoto.deleteMany({ where: { articleId } });
  if (plan.ids.length) await tx.articlePhoto.createMany({ data: plan.ids.map((mediaAssetId, position) => ({ articleId, mediaAssetId, position })) });
}
