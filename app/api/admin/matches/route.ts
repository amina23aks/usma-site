import { connection } from "next/server";
import { createAdminMatch, listAdminMatches } from "@/lib/matches/admin";
import { authorizeMatchRequest, matchError, refreshMatches } from "@/lib/matches/api";
import { privateJson, readJson } from "@/lib/news/http";
export async function GET(request: Request) {
  await connection();
  try { return privateJson(await listAdminMatches(await authorizeMatchRequest(request), Number(new URL(request.url).searchParams.get("page") ?? 1))); }
  catch (error) { return matchError(error); }
}
export async function POST(request: Request) {
  try { const identity = await authorizeMatchRequest(request, true); const match = await createAdminMatch(identity, await readJson(request)); refreshMatches(); return privateJson({ match }, 201); }
  catch (error) { return matchError(error); }
}
