import "server-only";
import { connection } from "next/server";
import { stories } from "../demo-content";
import {
  readDatabaseConfig,
  DatabaseConfigurationError,
} from "../database/config";
import {
  findPublishedArticle,
  getPublishedArticlePage,
  getPublishedArticles,
} from "../database/articles";
import { coverKeyForUrl } from "./assets";
import { storedPhoto } from "../media/photo";
import type { NewsPhoto } from "../media/types";
import { categories as demoCategories } from "./types";
import { getDatabaseClient } from "../database/client";
import { savedGallery } from "../media/gallery";

export type PublicStory = (typeof stories)[number] & { photo?: NewsPhoto; photos?: NewsPhoto[] };
function databaseConfigured() {
  try {
    readDatabaseConfig();
    return true;
  } catch (error) {
    // Demo fallback is only possible with no runtime database URL at all.
    // An invalid/unreachable configured database must never resurrect static articles.
    if (
      error instanceof DatabaseConfigurationError &&
      error.kind === "missing" &&
      !process.env.DATABASE_URL
    )
      return false;
    throw error;
  }
}
function publicStory(row: {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  coverImageUrl: string | null;
  coverAlt?: string | null;
  coverWidth?: number | null;
  coverHeight?: number | null;
  publishedAt: Date | null;
  body?: string;
}): PublicStory {
  return {
    slug: row.slug,
    title: row.title,
    description: row.excerpt,
    category: row.category,
    image: coverKeyForUrl(row.coverImageUrl),
    photo: storedPhoto(row),
    paragraphs: (row.body ?? "").split(/\n\s*\n/).filter(Boolean),
    date: row.publishedAt
      ? new Intl.DateTimeFormat("fr-DZ", {
          dateStyle: "long",
          timeZone: "Africa/Algiers",
        }).format(row.publishedAt)
      : "Publication",
  };
}
export async function publicNewsPage(page: number, requestedCategory?: string) {
  await connection();
  try {
    if (!databaseConfigured()) {
      const category = demoCategories.find((item) => item === requestedCategory);
      const filtered = stories.filter(
        (story) => !category || story.category === category,
      );
      return {
        items: filtered.slice((page - 1) * 12, page * 12),
        total: filtered.length,
        source: "demo" as const,
        failed: false,
        categories: [...demoCategories] as string[], category,
      };
    }
    let rows;
    try { rows = await getDatabaseClient().newsCategory.findMany({ where: { articles: { some: { status: "PUBLISHED", publishedAt: { lte: new Date() } } } }, select: { name: true }, orderBy: { name: "asc" } }); }
    catch (error) {
      if (!error || typeof error !== "object" || !("code" in error) || error.code !== "P2021") throw error;
      rows = demoCategories.map((name) => ({ name }));
    }
    const categories = rows.map((item) => item.name);
    const category = categories.find((item) => item === requestedCategory);
    const result = await getPublishedArticlePage(page, category);
    return {
      items: result.articles.map(publicStory),
      total: result.total,
      source: "database" as const,
      failed: false,
      categories, category,
    };
  } catch {
    return { items: [], total: 0, source: "database" as const, failed: true, categories: [] as string[], category: undefined };
  }
}
export async function publicNewsSpotlight() {
  await connection();
  try {
    if (!databaseConfigured())
      return { items: stories.slice(0, 4), failed: false };
    return {
      items: (await getPublishedArticles()).slice(0, 4).map(publicStory),
      failed: false,
    };
  } catch {
    return { items: [], failed: true };
  }
}
export async function publicStoryBySlug(slug: string): Promise<PublicStory | null> {
  await connection();
  if (!databaseConfigured())
    return stories.find((story) => story.slug === slug) ?? null;
  try {
    const row = await findPublishedArticle(slug);
    if (!row) return null;
    const photos = await savedGallery(row.id);
    return { ...publicStory(row), photos: photos.map((asset, index) => storedPhoto({
      title: row.title, coverImageUrl: asset.sourceUrl, coverWidth: asset.width, coverHeight: asset.height,
      coverAlt: index === 0 ? row.coverAlt || row.title : `${row.title} — photo ${index + 1}`,
    })) };
  } catch {
    throw new Error("Article temporarily unavailable.");
  }
}
