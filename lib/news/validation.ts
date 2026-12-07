import { z } from "zod";

import { categories, coverKeys } from "./types";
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
    category: z.enum(categories),
    cover: z.enum(coverKeys),
    coverAssetId: z.uuid().nullable().optional(),
    coverAlt: z.string().trim().max(250).optional(),
  })
  .strict()
  .refine((value) => !value.coverAssetId || (value.coverAlt?.length ?? 0) >= 3, {
    message: "Décrivez la photo importée en au moins trois caractères.",
    path: ["coverAlt"],
  });
const version = z.iso.datetime({ offset: true });
export const articleCreate = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), article: articleInput }).strict(),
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
