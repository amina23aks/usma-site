import { connection } from "next/server";
import { readAdminMatch, updateAdminMatch } from "@/lib/matches/admin";
import { authorizeMatchRequest, matchError, refreshMatches } from "@/lib/matches/api";
import { privateJson, readJson } from "@/lib/news/http";
type Context = { params: Promise<{ id: string }> };
export async function GET(request: Request, context: Context) {
  await connection();
  try { return privateJson({ match: await readAdminMatch(await authorizeMatchRequest(request), (await context.params).id) }); }
  catch (error) { return matchError(error); }
}
export async function PATCH(request: Request, context: Context) {
  try { const identity = await authorizeMatchRequest(request, true); const match = await updateAdminMatch(identity, (await context.params).id, await readJson(request)); refreshMatches(); return privateJson({ match }); }
  catch (error) { return matchError(error); }
}
