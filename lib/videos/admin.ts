import "server-only";
import { z } from "zod";
import type { ClubVideo } from "../../generated/prisma/client";
import type { AdminIdentity } from "../auth/policy";
import { getDatabaseClient } from "../database/client";
import { assertAdmin } from "../news/admin";
import { NewsHttpError } from "../news/http";
import { videoCreate, videoUpdate } from "./validation";
import { parseYouTubeId } from "./youtube";
import type { AdminVideo, VideoPage } from "./types";

const order = [{ createdAt: "desc" }, { id: "desc" }] as const;
function dto(row: ClubVideo): AdminVideo {
  return { id: row.id, title: row.title, youtubeId: row.youtubeId, isPublished: row.isPublished, createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString() };
}
export async function listAdminVideos(identity: AdminIdentity | null, requestedPage = 1): Promise<VideoPage> {
  assertAdmin(identity);
  const db = getDatabaseClient();
  const total = await db.clubVideo.count();
  const pages = Math.max(1, Math.ceil(total / 12));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? Math.min(requestedPage, pages) : 1;
  const [rows, featured] = await Promise.all([
    db.clubVideo.findMany({ orderBy: [...order], skip: (page - 1) * 12, take: 12 }),
    db.clubVideo.findMany({ where: { isPublished: true }, orderBy: [...order], take: 4, select: { id: true } }),
  ]);
  return { videos: rows.map(dto), total, page, pages, featuredIds: featured.map(row => row.id) };
}
export async function createAdminVideo(identity: AdminIdentity | null, input: unknown) {
  assertAdmin(identity);
  const parsed = videoCreate.safeParse(input);
  if (!parsed.success) throw new NewsHttpError(422, "Saisissez un titre de 2 à 160 caractères et un lien YouTube valide.");
  const { title, url } = parsed.data.video;
  return dto(await getDatabaseClient().clubVideo.create({ data: { title, youtubeId: parseYouTubeId(url)!, isPublished: true } }));
}
export async function updateAdminVideo(identity: AdminIdentity | null, id: string, input: unknown) {
  assertAdmin(identity);
  if (!z.uuid().safeParse(id).success) throw new NewsHttpError(400, "Identifiant de vidéo invalide.");
  const parsed = videoUpdate.safeParse(input);
  if (!parsed.success) throw new NewsHttpError(422, "Vérifiez le titre, le lien YouTube et la version de la vidéo.");
  const db = getDatabaseClient(), command = parsed.data;
  const current = await db.clubVideo.findUnique({ where: { id } });
  if (!current) throw new NewsHttpError(404, "Vidéo introuvable.");
  const data = command.action === "save"
    ? { title: command.video.title, youtubeId: parseYouTubeId(command.video.url)! }
    : { isPublished: command.action === "show" };
  const changed = await db.clubVideo.updateMany({ where: { id, updatedAt: new Date(command.updatedAt) }, data: { ...data, updatedAt: new Date(Math.max(Date.now(), current.updatedAt.getTime() + 1)) } });
  if (changed.count !== 1) throw new NewsHttpError(409, "Cette vidéo a changé dans une autre fenêtre. Actualisez avant de modifier.");
  // Do not read again: another editor could change the record between operations.
  return { id };
}
