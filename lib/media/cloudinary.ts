import "server-only";
import { createHash } from "node:crypto";
import { NewsHttpError } from "../news/http";
import { MAX_UPLOAD_BYTES, MAX_IMAGE_EDGE } from "./types";
import type { CloudinaryConfig } from "./config";
import type { ImageStorage, VerifiedImage } from "./storage";

type Fetcher = typeof fetch;
const formats = new Set(["jpg", "jpeg", "png", "webp"]);
let policyCache: { key: string; until: number } | undefined;
export function signUpload(fields: Record<string, string>, secret: string): string {
  const text = Object.keys(fields).sort().map((key) => `${key}=${fields[key]}`).join("&");
  return createHash("sha256").update(text + secret).digest("hex");
}
export function assertPresetPolicy(value: unknown): void {
  const preset = value as { unsigned?: boolean; settings?: Record<string, unknown> } | null;
  const settings = preset?.settings;
  const allowed = Array.isArray(settings?.allowed_formats)
    ? settings.allowed_formats
    : typeof settings?.allowed_formats === "string"
      ? settings.allowed_formats.split(",").map((item) => item.trim()).filter(Boolean) : [];
  if (preset?.unsigned !== false)
    throw new NewsHttpError(503, "Le preset Cloudinary : choisissez le mode Signed, puis enregistrez le preset.");
  // An unset preset allowlist is valid: every signed request pins allowed_formats.
  // Cloudinary gives signed request parameters precedence over preset defaults
  // (except merged eager/incoming transformations). Inspect still checks the result.
  if (allowed.some((format) => typeof format !== "string" || !formats.has(format)))
    throw new NewsHttpError(503, "Le preset Cloudinary : Allowed formats doit contenir uniquement jpg,jpeg,png,webp. Retirez les autres formats, puis enregistrez.");
  if (settings?.folder || settings?.public_id_prefix || settings?.use_asset_folder_as_public_id_prefix)
    throw new NewsHttpError(503, "Le preset Cloudinary : videz Folder et Public ID prefix, puis désactivez Prepend a path to the public ID avant d’enregistrer.");
}
export class CloudinaryStorage implements ImageStorage {
  constructor(private config: CloudinaryConfig, private request: Fetcher = fetch) {}

  private async admin(path: string): Promise<Record<string, unknown>> {
    let response: Response;
    try {
      response = await this.request(`https://api.cloudinary.com/v1_1/${this.config.cloud}/${path}`, {
        headers: { Authorization: `Basic ${Buffer.from(`${this.config.key}:${this.config.secret}`).toString("base64")}` },
        cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10000),
      });
    } catch {
      throw new NewsHttpError(503, "Cloudinary ne répond pas. Réessayez sans fermer le formulaire.");
    }
    if (response.status === 404) throw new NewsHttpError(422, "Photo ou preset introuvable dans le compte Cloudinary configuré.");
    if (!response.ok) throw new NewsHttpError(503, "Cloudinary est indisponible. Vérifiez les clés, le preset et l’utilisation du compte.");
    // Never forward provider bodies: they can contain configuration details.
    try { return await response.json(); }
    catch { throw new NewsHttpError(503, "Réponse Cloudinary indisponible. Réessayez."); }
  }
  async assertUploadPolicy(): Promise<void> {
    const key = createHash("sha256").update(JSON.stringify(this.config)).digest("hex");
    if (policyCache?.key === key && policyCache.until > Date.now()) return;
    const preset = await this.admin(`upload_presets/${encodeURIComponent(this.config.preset)}`);
    assertPresetPolicy(preset);
    policyCache = { key, until: Date.now() + 60000 };
  }
  createUpload(id: string, key: string) {
    const fields = {
      timestamp: String(Math.floor(Date.now() / 1000)),
      public_id: key,
      upload_preset: this.config.preset,
      overwrite: "false",
      allowed_formats: "jpg,jpeg,png,webp",
      // Re-encode/resize on Cloudinary as well as in the browser. Browser checks
      // are UX, not the security boundary. Metadata is re-read before linking.
      transformation: "c_limit,w_2400,h_2400/fl_force_strip,f_webp,q_85,pg_1",
    };
    return {
      id,
      endpoint: `https://api.cloudinary.com/v1_1/${this.config.cloud}/image/upload`,
      fields: { ...fields, api_key: this.config.key, signature: signUpload(fields, this.config.secret) },
    };
  }
  async inspect(key: string): Promise<VerifiedImage> {
    const data = await this.admin(`resources/image/upload/${encodeURIComponent(key)}`);
    const { width, height, bytes, format, version } = data;
    if (
      data.public_id !== key || data.resource_type !== "image" || data.type !== "upload" ||
      typeof format !== "string" || !formats.has(format) ||
      typeof width !== "number" || !Number.isInteger(width) || width < 1 || width > MAX_IMAGE_EDGE ||
      typeof height !== "number" || !Number.isInteger(height) || height < 1 || height > MAX_IMAGE_EDGE ||
      typeof bytes !== "number" || !Number.isInteger(bytes) || bytes < 1 || bytes > MAX_UPLOAD_BYTES ||
      !/^[0-9]{1,16}$/.test(String(version)) ||
      (typeof data.pages === "number" && data.pages > 1)
    ) throw new NewsHttpError(422, "Photo refusée : utilisez une image fixe JPG, PNG ou WebP, de 5 Mo maximum et 2400 px maximum après préparation.");
    return {
      sourceUrl: `https://res.cloudinary.com/${this.config.cloud}/image/upload/v${version}/${key}.${format}`,
      version: String(version), format, width, height, bytes,
    };
  }
}
