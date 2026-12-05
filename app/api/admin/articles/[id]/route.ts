import { connection } from "next/server";
import { readAdminArticle, updateAdminArticle } from "@/lib/news/admin";
import { authorizeNewsRequest, refreshNews } from "@/lib/news/api";
import { readJson, privateJson, newsError } from "@/lib/news/http";
type Context = { params: Promise<{ id: string }> };
export async function GET(request: Request, context: Context) {
  await connection();
  try {
    const identity = await authorizeNewsRequest(request);
    return privateJson({
      article: await readAdminArticle(identity, (await context.params).id),
    });
  } catch (error) {
    return newsError(error);
  }
}
export async function PATCH(request: Request, context: Context) {
  try {
    const identity = await authorizeNewsRequest(request, true);
    const article = await updateAdminArticle(
      identity,
      (await context.params).id,
      await readJson(request),
    );
    refreshNews(article.slug);
    return privateJson({ article });
  } catch (error) {
    return newsError(error);
  }
}
