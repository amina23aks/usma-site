import { connection } from "next/server";
import { authorizeNewsRequest } from "@/lib/news/api";
import { readJson, newsError, privateJson } from "@/lib/news/http";
import { mediaLibrary, mediaAction } from "@/lib/media/admin";

export async function GET(request: Request) {
  await connection();
  try {
    return privateJson(await mediaLibrary(await authorizeNewsRequest(request), new URL(request.url).searchParams.get("recent") !== "0"));
  } catch (error) { return newsError(error); }
}
export async function POST(request: Request) {
  try {
    const identity = await authorizeNewsRequest(request, true);
    return privateJson(await mediaAction(identity, await readJson(request)));
  } catch (error) { return newsError(error); }
}
