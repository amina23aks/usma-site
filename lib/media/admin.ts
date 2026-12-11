import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import { getDatabaseClient } from "../database/client";
import { readDatabaseConfig } from "../database/config";
import { allowedAdminEmails, type AdminIdentity } from "../auth/policy";
import { enforceRateLimit } from "../auth/rate-limit";
import { NewsHttpError } from "../news/http";
import { mediaConfig, requireMediaConfig } from "./config";
import { CloudinaryStorage } from "./cloudinary";
import { MAX_UPLOAD_BYTES, type ManagedPhoto } from "./types";
import type { MediaAsset } from "../../generated/prisma/client";
import { galleryAvailable } from "./gallery";

export const mediaCommand = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("start"),
    file: z.object({
      name: z.string().trim().min(1).max(120).regex(/^[^\x00-\x1f\x7f/\\]+$/),
      mime: z.enum(["image/jpeg", "image/png", "image/webp"]),
      bytes: z.number().int().positive().max(MAX_UPLOAD_BYTES),
    }).strict(),
  }).strict(),
  z.object({ action: z.literal("confirm"), id: z.uuid() }).strict(),
]);
function admin(identity: AdminIdentity | null): asserts identity is AdminIdentity {
  if (!identity || !identity.subject || !allowedAdminEmails().has(identity.email)) {
    throw new NewsHttpError(401, "Connectez-vous avec le compte autorisé.");
  }
}
const ownerKey = (identity: AdminIdentity) => createHash("sha256").update(`google:${identity.subject}`).digest("hex");
export function mediaDto(row: MediaAsset): ManagedPhoto {
  if (row.state !== "READY" || !row.sourceUrl || !row.width || !row.height || !row.bytes) {
    throw new NewsHttpError(422, "La photo n’a pas encore été vérifiée.");
  }
  return {
    id: row.id, provider: "cloudinary", src: row.sourceUrl,
    width: row.width, height: row.height, bytes: row.bytes, name: row.originalName,
  };
}
export async function mediaLibrary(identity: AdminIdentity | null, recent = true) {
  admin(identity);
  const config = mediaConfig();
  const galleryReady = await galleryAvailable();
  if (!config) return { configured: false, galleryReady, assets: [] };
  const rows = recent ? await getDatabaseClient().mediaAsset.findMany({
    where: { state: "READY", namespace: config.cloud },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 12,
  }) : [];
  return { configured: true, galleryReady, assets: rows.map(mediaDto) };
}
export async function mediaAction(identity: AdminIdentity | null, input: unknown) {
  admin(identity);
  const parsed = mediaCommand.safeParse(input);
  if (!parsed.success) throw new NewsHttpError(422, "Photo invalide. Utilisez JPG, PNG ou WebP et 5 Mo maximum après préparation.");
  const config = requireMediaConfig();
  const environment = readDatabaseConfig().environment;
  const storage = new CloudinaryStorage(config);
  const db = getDatabaseClient();
  if (parsed.data.action === "start") {
    await enforceRateLimit("photo-hour", identity.subject, 20, 3600);
    await enforceRateLimit("photo-day", identity.subject, 60, 86400);
    await storage.assertUploadPolicy();
    const id = randomUUID();
    const key = `usma/news/${environment}/${id}`;
    await db.mediaAsset.create({ data: {
      id, provider: "cloudinary", namespace: config.cloud, storageKey: key,
      originalName: parsed.data.file.name, createdBy: ownerKey(identity), environment,
      expiresAt: new Date(Date.now() + 10 * 60000),
    } });
    return { ticket: storage.createUpload(id, key) };
  }
  const asset = await db.mediaAsset.findUnique({ where: { id: parsed.data.id } });
  if (!asset || asset.createdBy !== ownerKey(identity) || asset.namespace !== config.cloud || asset.environment !== environment) {
    throw new NewsHttpError(404, "Demande de photo introuvable.");
  }
  if (asset.state === "READY") return { asset: mediaDto(asset) };
  if (asset.expiresAt.getTime() < Date.now()) {
    throw new NewsHttpError(410, "La demande de photo a expiré. Relancez l’import ; le formulaire reste ouvert.");
  }
  // Re-read the asset from the authenticated provider API. No client-supplied URL,
  // dimensions, MIME or upload response is trusted as proof of a successful upload.
  const verified = await storage.inspect(asset.storageKey);
  const row = await db.mediaAsset.update({
    where: { id: asset.id }, data: { ...verified, state: "READY" },
  });
  return { asset: mediaDto(row) };
}
