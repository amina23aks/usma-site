import "server-only";
import { getAdminIdentity } from "../auth/session";
import { enforceRateLimit } from "../auth/rate-limit";
import { NewsHttpError, assertSameOrigin } from "./http";
import { revalidatePath } from "next/cache";
export async function authorizeNewsRequest(request: Request, write = false) {
  const identity = await getAdminIdentity();
  if (!identity)
    throw new NewsHttpError(401, "Connectez-vous avec un compte autorisé.");
  if (write) {
    assertSameOrigin(request);
    await enforceRateLimit("news-write", identity.subject, 60, 60);
  }
  return identity;
}
export function refreshNews(slug?: string) {
  revalidatePath("/");
  revalidatePath("/actualites");
  revalidatePath("/actualites/[slug]", "page");
  if (slug) revalidatePath(`/actualites/${slug}`);
}
