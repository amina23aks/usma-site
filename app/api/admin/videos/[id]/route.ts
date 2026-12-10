import { authorizeNewsRequest } from "@/lib/news/api";
import { privateJson, readJson } from "@/lib/news/http";
import { updateAdminVideo } from "@/lib/videos/admin";
import { refreshVideos, videoError } from "@/lib/videos/api";
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const identity = await authorizeNewsRequest(request, true);
    const video = await updateAdminVideo(identity, (await context.params).id, await readJson(request));
    refreshVideos(); return privateJson({ video });
  } catch (error) { return videoError(error); }
}
