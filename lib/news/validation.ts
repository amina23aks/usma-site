import { z } from "zod";

import { coverKeys } from "./types";
import { MAX_ARTICLE_PHOTOS } from "../media/types";
export { categories, coverKeys, makeArticleSlug } from "./types";
export type { AdminArticle, AdminArticleSummary, ArticleInput } from "./types";
export const articleInput = z
  .object({
    title: z.string().trim().min(3).max(180),
    slug: z
      .string()
      .trim()
      .min(1)
      .max(180)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    excerpt: z.string().trim().min(10).max(500),
    body: z.string().trim().min(20).max(25000),
    category: z.string().trim().min(1).max(80).regex(/^[^\u0000-\u001f\u007f]+$/),
    cover: z.enum(coverKeys),
    coverAssetId: z.uuid().nullable().optional(),
    coverAlt: z.string().trim().max(250).optional(),
    galleryAssetIds: z.array(z.uuid()).max(MAX_ARTICLE_PHOTOS).refine((ids) => new Set(ids).size === ids.length).optional(),
  })
  .strict();
const version = z.iso.datetime({ offset: true });
export const articleCreate = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), article: articleInput, autoSlug: z.literal(true).optional() }).strict(),
  z.object({ action: z.literal("import-demo") }).strict(),
]);
export const articleUpdate = z.discriminatedUnion("action", [
  z
    .object({
      action: z.literal("save"),
      updatedAt: version,
      article: articleInput,
    })
    .strict(),
  z
    .object({
      action: z.enum(["publish", "unpublish", "archive"]),
      updatedAt: version,
    })
    .strict(),
]);
export const articleId = z.uuid();
