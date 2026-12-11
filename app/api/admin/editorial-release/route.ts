import { connection } from "next/server";
import { authorizeNewsRequest, refreshNews } from "@/lib/news/api";
import { privateJson, readJson, newsError } from "@/lib/news/http";
import { reviewEditorialRelease, applyEditorialRelease } from "@/lib/news/editorial-release-admin";
import { refreshMatches } from "@/lib/matches/api";
export async function GET(request: Request) {
  await connection();
  try { return privateJson(await reviewEditorialRelease(await authorizeNewsRequest(request))); }
  catch (error) { return newsError(error); }
}
export async function POST(request: Request) {
  try {
    const identity = await authorizeNewsRequest(request, true);
    const result = await applyEditorialRelease(identity, await readJson(request));
    refreshNews(); refreshMatches();
    return privateJson(result);
  } catch (error) { return newsError(error); }
}
