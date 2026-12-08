import type { NewsPhoto } from "./types";
import { isManagedImageUrl } from "./urls";
import { newsAssets, coverKeyForUrl } from "../news/assets";

export function storedPhoto(row: {
  coverImageUrl: string | null;
  coverAlt?: string | null;
  coverWidth?: number | null;
  coverHeight?: number | null;
  title: string;
}): NewsPhoto {
  if (
    row.coverImageUrl && isManagedImageUrl(row.coverImageUrl) &&
    row.coverWidth && row.coverWidth > 0 && row.coverWidth <= 2400 &&
    row.coverHeight && row.coverHeight > 0 && row.coverHeight <= 2400
  ) return {
    src: row.coverImageUrl, width: row.coverWidth, height: row.coverHeight,
    alt: row.coverAlt || row.title, managed: true,
  };
  const image = newsAssets[coverKeyForUrl(row.coverImageUrl)];
  return { ...image, managed: false };
}
export function storyPhoto(story: { image: string; photo?: NewsPhoto }): NewsPhoto {
  return story.photo ?? { ...(newsAssets[story.image as keyof typeof newsAssets] ?? newsAssets.crowd), managed: false };
}
