import { connection } from "next/server";
import { authorizeNewsRequest, refreshNews } from "@/lib/news/api";
import { changeCategory, listAdminCategories } from "@/lib/news/categories";
import { newsError, privateJson, readJson } from "@/lib/news/http";
export async function GET(request: Request) {
  await connection();
  try { return privateJson(await listAdminCategories(await authorizeNewsRequest(request))); }
  catch (error) { return newsError(error); }
}
export async function POST(request: Request) {
  try {
    const identity = await authorizeNewsRequest(request, true);
    const result = await changeCategory(identity, await readJson(request));
    refreshNews();
    return privateJson(result);
  } catch (error) { return newsError(error); }
}
