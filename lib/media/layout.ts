import type { NewsPhoto } from "./types";

// Classify the entire album once, so navigation never moves the article text.
export function galleryLayout(photos: Pick<NewsPhoto, "width" | "height">[]): "portrait" | "landscape" | "mixed" {
  if (photos.length && photos.every((photo) => photo.height > photo.width)) return "portrait";
  return photos.some((photo) => photo.height > photo.width) ? "mixed" : "landscape";
}
