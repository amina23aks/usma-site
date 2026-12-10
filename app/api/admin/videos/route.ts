import { connection } from "next/server";
import { authorizeNewsRequest } from "@/lib/news/api";
import { privateJson, readJson } from "@/lib/news/http";
import { createAdminVideo, listAdminVideos } from "@/lib/videos/admin";
import { refreshVideos, videoError } from "@/lib/videos/api";
export async function GET(request: Request) {
  await connection();
  try { return privateJson(await listAdminVideos(await authorizeNewsRequest(request), Number(new URL(request.url).searchParams.get("page") ?? 1))); }
  catch (error) { return videoError(error); }
}
export async function POST(request: Request) {
  try {
    const identity = await authorizeNewsRequest(request, true);
    const video = await createAdminVideo(identity, await readJson(request));
    refreshVideos(); return privateJson({ video }, 201);
  } catch (error) { return videoError(error); }
}
