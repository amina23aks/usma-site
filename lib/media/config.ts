import "server-only";
import { NewsHttpError } from "../news/http";

export type CloudinaryConfig = {
  cloud: string;
  key: string;
  secret: string;
  preset: string;
};
export function mediaConfig(env: Readonly<Record<string, string | undefined>> = process.env): CloudinaryConfig | null {
  const cloud = env.CLOUDINARY_CLOUD_NAME ?? "";
  const key = env.CLOUDINARY_API_KEY ?? "";
  const secret = env.CLOUDINARY_API_SECRET ?? "";
  const preset = env.CLOUDINARY_UPLOAD_PRESET ?? "";
  if (
    !/^[a-z0-9_-]{1,100}$/.test(cloud) ||
    !/^[0-9]{8,32}$/.test(key) ||
    secret.length < 16 || secret.length > 200 ||
    !/^[a-zA-Z0-9_-]{1,100}$/.test(preset) ||
    [cloud, key, secret, preset].some((value) => /CHANGE_ME|PASTE_|YOUR_/i.test(value))
  ) return null;
  return { cloud, key, secret, preset };
}
export function requireMediaConfig(): CloudinaryConfig {
  const config = mediaConfig();
  if (!config) throw new NewsHttpError(503, "Ajoutez les quatre paramètres Cloudinary privés pour activer l’import de photos.");
  return config;
}
