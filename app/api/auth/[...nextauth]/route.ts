import NextAuth from "next-auth";
import { NextRequest, connection } from "next/server";
import { authConfiguration } from "@/lib/auth/policy";
import { getAuthOptions } from "@/lib/auth/session";
import { enforceRateLimit, requestClientKey } from "@/lib/auth/rate-limit";
import {
  assertSameOrigin,
  newsError,
  privateJson,
  readBoundedText,
} from "@/lib/news/http";

type Context = { params: Promise<{ nextauth: string[] }> };
async function handler(request: NextRequest, context: Context) {
  await connection();
  if (!authConfiguration())
    return privateJson({ error: "Authentification à configurer." }, 503);
  try {
    let boundedRequest = request;
    if (request.method === "POST") {
      assertSameOrigin(request);
      const body = await readBoundedText(request, 16000);
      boundedRequest = new NextRequest(request.url, {
        method: request.method,
        headers: request.headers,
        body,
      });
      const { nextauth } = await context.params;
      if (
        nextauth[0] === "signin" ||
        (nextauth[0] === "callback" && nextauth[1] === "credentials")
      ) {
        await enforceRateLimit("sign-in", requestClientKey(request), 10, 600);
        // A second, deployment-wide budget bounds expensive hashing across source IPs.
        if (nextauth[0] === "callback")
          await enforceRateLimit("password-budget", "admin", 50, 600);
      }
    }
    const response: Response = await NextAuth(getAuthOptions())(
      boundedRequest,
      context,
    );
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  } catch (error) {
    return newsError(error);
  }
}
export { handler as GET, handler as POST };
