import { connection } from "next/server";
import { createAdminArticle, listAdminArticles } from "@/lib/news/admin";
import { authorizeNewsRequest, refreshNews } from "@/lib/news/api";
import { readJson, privateJson, newsError } from "@/lib/news/http";
export async function GET(request: Request) {
  await connection();
  try {
    const identity = await authorizeNewsRequest(request);
    return privateJson(
      await listAdminArticles(
        identity,
        Number(new URL(request.url).searchParams.get("page") ?? 1),
        new URL(request.url).searchParams.get("view") ?? "active",
      ),
    );
  } catch (error) {
    return newsError(error);
  }
}
export async function POST(request: Request) {
  try {
    const identity = await authorizeNewsRequest(request, true);
    const result = await createAdminArticle(identity, await readJson(request));
    refreshNews();
    return privateJson(result, 201);
  } catch (error) {
    return newsError(error);
  }
}
