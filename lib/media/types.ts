// Shared serializable values. No provider credentials or server imports here.
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const MAX_SOURCE_BYTES = 20 * 1024 * 1024;
export const MAX_IMAGE_EDGE = 2400;
export const IMAGE_WIDTHS = [320, 640, 960, 1440, 1920, 2400] as const;
export const MAX_ARTICLE_PHOTOS = 8;
export type ManagedPhoto = {
  id: string;
  provider: "cloudinary";
  src: string;
  width: number;
  height: number;
  bytes: number;
  name: string;
};
export type NewsPhoto = {
  src: string;
  width: number;
  height: number;
  alt: string;
  managed: boolean;
  position?: string;
  zoom?: number;
};
export type UploadTicket = {
  id: string;
  endpoint: string;
  fields: Record<string, string>;
};
export type MediaLibrary = {
  configured: boolean;
  galleryReady: boolean;
  assets: ManagedPhoto[];
};
