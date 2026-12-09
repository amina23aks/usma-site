import { NextResponse, type NextRequest } from "next/server";
import { getDatabaseClient } from "./lib/database/client";
import { stories, fixtures, squad } from "./lib/demo-content";

// Check visibility before streaming starts so hidden URLs have a real HTTP 404.
// The page rechecks visibility when reading content; this is not write authorization.
export async function proxy(request: NextRequest) {
  const slug = request.nextUrl.pathname.split("/")[2];
  if (!slug) return NextResponse.next();
  const isPlayer = request.nextUrl.pathname.startsWith("/equipe/");
  const isMatch = request.nextUrl.pathname.startsWith("/matchs/");
  try {
    const published = process.env.DATABASE_URL
      ? isPlayer ? await getDatabaseClient().player.findFirst({ where: { slug, status: "PUBLISHED" }, select: { id: true } }) : isMatch ? await getDatabaseClient().match.findFirst({ where: { slug, isPublished: true }, select: { id: true } }) : await getDatabaseClient().article.findFirst({
          where: {
            slug,
            status: "PUBLISHED",
            publishedAt: { lte: new Date() },
          },
          select: { id: true },
        })
      : (isPlayer ? squad : isMatch ? fixtures : stories).find((item) => item.slug === slug);
    if (published) return NextResponse.next();
    const response = NextResponse.rewrite(new URL("/_not-found", request.url), {
      status: 404,
    });
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  } catch {
    return new NextResponse(
      "Contenu temporairement indisponible. Réessayez dans un instant.",
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store",
          "X-Robots-Tag": "noindex, nofollow",
          "Content-Type": "text/plain; charset=utf-8",
        },
      },
    );
  }
}
export const config = { matcher: ["/actualites/:slug", "/matchs/:slug", "/equipe/:slug"] };
