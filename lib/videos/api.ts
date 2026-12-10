import "server-only";
import { revalidatePath } from "next/cache";
import { newsError, privateJson } from "../news/http";
export function refreshVideos() { revalidatePath("/"); revalidatePath("/admin/videos"); }
export function videoError(error: unknown) {
  if (error && typeof error === "object" && "code" in error && error.code === "P2002") return privateJson({ error: "Cette vidéo est déjà enregistrée. Retrouvez-la dans la liste pour la modifier ou la réafficher." }, 409);
  return newsError(error);
}
