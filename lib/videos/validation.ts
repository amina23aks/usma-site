import { z } from "zod";
import { parseYouTubeId } from "./youtube";
const videoFields = z.object({
  title: z.string().trim().min(2).max(160).regex(/^[^\u0000-\u001f\u007f]+$/),
  url: z.string().trim().max(2000).refine(value => parseYouTubeId(value) !== null, "Collez un lien YouTube public valide (vidéo, Short ou direct)."),
}).strict();
export const videoCreate = z.object({ action: z.literal("create"), video: videoFields }).strict();
const version = z.iso.datetime({ offset: true });
export const videoUpdate = z.discriminatedUnion("action", [
  z.object({ action: z.literal("save"), video: videoFields, updatedAt: version }).strict(),
  z.object({ action: z.enum(["show", "hide"]), updatedAt: version }).strict(),
]);
