// Shared UI constants and DTOs; server validation lives separately to keep Zod off the client.
export const categories = ["Équipe première", "Supporters", "Le club"] as const;
export const coverKeys = ["crowd", "player", "trophy", "merchandise", "none", "newsMatch", "newsTraining", "newsCalendar"] as const;
export type ArticleInput = {
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  category: string;
  cover: (typeof coverKeys)[number];
  coverAssetId?: string | null;
  coverAlt?: string;
  galleryAssetIds?: string[];
};
export type AdminArticle = ArticleInput & {
  id: string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  updatedAt: string;
  publishedAt: string | null;
  photo?: import("../media/types").ManagedPhoto | null;
  photos?: import("../media/types").ManagedPhoto[];
};
export type AdminArticleSummary = Pick<
  AdminArticle,
  "id" | "slug" | "title" | "status" | "updatedAt" | "publishedAt"
>;
export type NewsCategory = { id: string; name: string; updatedAt: string; articles: number };
export function makeArticleSlug(title: string) {
  return title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 180)
    .replace(/^-|-$/g, "");
}
