import "server-only";
import { randomUUID } from "node:crypto";
import { getDatabaseClient } from "../database/client";
import { allowedAdminEmails, type AdminIdentity } from "../auth/policy";
import {
  articleCreate,
  articleUpdate,
  articleInput,
  articleId,
  makeArticleSlug,
  type AdminArticle,
  type AdminArticleSummary,
} from "./validation";
import { coverKeyForUrl, newsAssets } from "./assets";
import { stories } from "../demo-content";
import { NewsHttpError } from "./http";
import type { Article } from "../../generated/prisma/client";
import { mediaDto } from "../media/admin";
import { isManagedImageUrl } from "../media/urls";
import type { ArticleInput } from "./types";
import { categories as defaultCategories } from "./types";
import { planGallery, savedGallery, writeGallery } from "../media/gallery";

async function assertArticleCategory(name: string) {
  try {
    if (await getDatabaseClient().newsCategory.findUnique({ where: { name }, select: { id: true } })) return;
  } catch (error) {
    if (!error || typeof error !== "object" || !("code" in error) || error.code !== "P2021") throw error;
    if (defaultCategories.some((item) => item === name)) return;
  }
  throw new NewsHttpError(409, "Cette catégorie n’est plus disponible. Actualisez les catégories puis choisissez une catégorie existante.");
}

export function assertAdmin(identity: AdminIdentity | null) {
  if (!identity)
    throw new NewsHttpError(401, "Connectez-vous pour accéder à la gestion.");
  if (!identity.subject || !allowedAdminEmails().has(identity.email))
    throw new NewsHttpError(403, "Ce compte n’est pas autorisé.");
}
async function recordDto(row: Article): Promise<AdminArticle> {
  const media = row.coverImageUrl && isManagedImageUrl(row.coverImageUrl)
    ? await getDatabaseClient().mediaAsset.findUnique({ where: { sourceUrl: row.coverImageUrl } })
    : null;
  const album = await savedGallery(row.id);
  const photos = album.length ? album.map(mediaDto) : media?.state === "READY" ? [mediaDto(media)] : [];
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    body: row.body,
    category: row.category,
    cover: coverKeyForUrl(row.coverImageUrl),
    coverAssetId: photos[0]?.id ?? null,
    coverAlt: row.coverAlt ?? "",
    photo: photos[0] ?? null,
    photos,
    galleryAssetIds: photos.map((photo) => photo.id),
    status: row.status,
    updatedAt: row.updatedAt.toISOString(),
    publishedAt: row.publishedAt?.toISOString() ?? null,
  };
}
async function inputCover(input: ArticleInput, current?: Article) {
  if (input.coverAssetId) {
    const image = await getDatabaseClient().mediaAsset.findUnique({ where: { id: input.coverAssetId } });
    if (!image || image.state !== "READY" || !image.sourceUrl) {
      throw new NewsHttpError(422, "Importez et vérifiez la photo avant d’enregistrer l’article.");
    }
    return { coverImageUrl: image.sourceUrl, coverAlt: input.coverAlt?.trim() || input.title, coverWidth: image.width, coverHeight: image.height };
  }
  // Preserve an existing managed photo when a stale client omits the new field.
  // An explicit null from the new editor selects a local catalogue illustration.
  if (input.coverAssetId === undefined && current?.coverImageUrl && isManagedImageUrl(current.coverImageUrl)) {
    return { coverImageUrl: current.coverImageUrl, coverAlt: current.coverAlt, coverWidth: current.coverWidth, coverHeight: current.coverHeight };
  }
  return coverFields(input.cover);
}
function coverFields(key: keyof typeof newsAssets) {
  const image = newsAssets[key];
  return {
    coverImageUrl: image.src,
    coverAlt: image.alt,
    coverWidth: image.width,
    coverHeight: image.height,
  };
}
function articleFields(input: ArticleInput) {
  return { title: input.title, slug: input.slug, excerpt: input.excerpt, body: input.body, category: input.category };
}
export async function listAdminArticles(
  identity: AdminIdentity | null,
  page = 1,
) {
  assertAdmin(identity);
  const db = getDatabaseClient();
  const currentPage =
    Number.isSafeInteger(page) && page > 0 && page <= 10000 ? page : 1;
  const [records, total] = await Promise.all([
    db.article.findMany({
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      skip: (currentPage - 1) * 12,
      take: 12,
      select: {
        id: true,
        slug: true,
        title: true,
        status: true,
        updatedAt: true,
        publishedAt: true,
      },
    }),
    db.article.count(),
  ]);
  const articles: AdminArticleSummary[] = records.map((row) => ({
    ...row,
    updatedAt: row.updatedAt.toISOString(),
    publishedAt: row.publishedAt?.toISOString() ?? null,
  }));
  return {
    articles,
    total,
    page: currentPage,
    pages: Math.max(1, Math.ceil(total / 12)),
  };
}
export async function readAdminArticle(
  identity: AdminIdentity | null,
  id: string,
) {
  assertAdmin(identity);
  if (!articleId.safeParse(id).success)
    throw new NewsHttpError(400, "Identifiant invalide.");
  const row = await getDatabaseClient().article.findUnique({ where: { id } });
  if (!row) throw new NewsHttpError(404, "Article introuvable.");
  return recordDto(row);
}
export async function createAdminArticle(
  identity: AdminIdentity | null,
  input: unknown,
) {
  assertAdmin(identity);
  const parsed = articleCreate.safeParse(input);
  if (!parsed.success)
    throw new NewsHttpError(
      422,
      "Vérifiez le titre, le lien, la catégorie, l’introduction et le texte. Les champs inconnus sont refusés.",
    );
  const db = getDatabaseClient();
  if (parsed.data.action === "import-demo") {
    let available: { name: string }[];
    try { available = await db.newsCategory.findMany({ orderBy: { name: "asc" } }); }
    catch (error) {
      if (!error || typeof error !== "object" || !("code" in error) || error.code !== "P2021") throw error;
      available = defaultCategories.map((name) => ({ name }));
    }
    if (!available.length) throw new NewsHttpError(422, "Créez une catégorie avant d’importer des articles.");
    await db.$transaction(
      stories.map((story) =>
        db.article.upsert({
          where: { slug: story.slug },
          update: {},
          create: {
            slug: story.slug,
            title: story.title,
            excerpt: story.description,
            body: story.paragraphs.join("\n\n"),
            category: available.find((item) => item.name === story.category)?.name ?? available[0].name,
            ...coverFields(story.image as keyof typeof newsAssets),
            status: "PUBLISHED",
            publishedAt: new Date("2026-11-28T12:00:00Z"),
          },
        }),
      ),
    );
    return { imported: stories.length };
  }
  const command = parsed.data;
  await assertArticleCategory(command.article.category);
  const gallery = await planGallery(command.article);
  const cover = gallery.ids === undefined ? command.article : { ...command.article, coverAssetId: gallery.ids[0] ?? null };
  const fields = { ...articleFields(command.article), ...await inputCover(cover) };
  const baseSlug = makeArticleSlug(command.article.title) || "actualite";
  for (let attempt = 0; attempt < 3; attempt++) {
    const slug = command.autoSlug
      ? attempt === 0 ? baseSlug : `${baseSlug.slice(0, 171).replace(/-+$/, "")}-${randomUUID().slice(0, 8)}`
      : fields.slug;
    try {
      const row = await db.$transaction(async (tx) => {
        const created = await tx.article.create({ data: { ...fields, slug, status: "DRAFT", publishedAt: null } });
        await writeGallery(tx, created.id, gallery);
        return created;
      });
      return { article: await recordDto(row) };
    } catch (error) {
      if (!command.autoSlug || !error || typeof error !== "object" || !("code" in error) || error.code !== "P2002" || attempt === 2) throw error;
    }
  }
  throw new NewsHttpError(409, "Le lien n’a pas pu être créé. Réessayez l’enregistrement.");
}
export async function updateAdminArticle(
  identity: AdminIdentity | null,
  id: string,
  input: unknown,
) {
  assertAdmin(identity);
  if (!articleId.safeParse(id).success)
    throw new NewsHttpError(400, "Identifiant invalide.");
  const parsed = articleUpdate.safeParse(input);
  if (!parsed.success)
    throw new NewsHttpError(
      422,
      "Modification invalide. Rechargez l’article et vérifiez les champs.",
    );
  const db = getDatabaseClient();
  const current = await db.article.findUnique({ where: { id } });
  if (!current) throw new NewsHttpError(404, "Article introuvable.");
  const command = parsed.data;
  let data;
  let gallery: Awaited<ReturnType<typeof planGallery>> | undefined;
  if (command.action === "save") {
    await assertArticleCategory(command.article.category);
    if (command.article.slug !== current.slug)
      throw new NewsHttpError(
        422,
        "Le lien d’un article enregistré reste inchangé.",
      );
    gallery = await planGallery(command.article, id);
    const cover = gallery.ids === undefined ? command.article : { ...command.article, coverAssetId: gallery.ids[0] ?? null };
    data = { ...articleFields(command.article), ...await inputCover(cover, current) };
  } else if (command.action === "publish") {
    const valid = articleInput.safeParse({
      title: current.title,
      slug: current.slug,
      excerpt: current.excerpt,
      body: current.body,
      category: current.category,
      cover: coverKeyForUrl(current.coverImageUrl),
    });
    if (!valid.success)
      throw new NewsHttpError(422, "Complétez l’article avant de le publier.");
    data = {
      status: "PUBLISHED" as const,
      publishedAt: current.publishedAt ?? new Date(),
    };
  } else {
    data = {
      status:
        command.action === "archive"
          ? ("ARCHIVED" as const)
          : ("DRAFT" as const),
      publishedAt: null,
    };
  }
  await db.$transaction(async (tx) => {
    const result = await tx.article.updateMany({
      where: { id, updatedAt: new Date(command.updatedAt) },
      data: {
        ...data,
        updatedAt: new Date(
          Math.max(Date.now(), current.updatedAt.getTime() + 1),
        ),
      },
    });
    if (result.count !== 1)
      throw new NewsHttpError(
        409,
        "Cet article a changé dans une autre fenêtre. Rechargez-le avant de modifier.",
      );
    if (gallery) await writeGallery(tx, id, gallery);
  });
  return readAdminArticle(identity, id);
}
