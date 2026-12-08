import "server-only";
import type { UploadTicket } from "./types";

export type VerifiedImage = {
  sourceUrl: string;
  version: string;
  format: string;
  width: number;
  height: number;
  bytes: number;
};
// The news application depends on this boundary, not a Cloudinary SDK. A future
// provider needs an adapter plus a verified copy/migration of existing assets.
export interface ImageStorage {
  assertUploadPolicy(): Promise<void>;
  createUpload(id: string, key: string): UploadTicket;
  inspect(key: string): Promise<VerifiedImage>;
}
