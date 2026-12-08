import "server-only";
import { getAdminIdentity } from "../auth/session";
import { enforceRateLimit } from "../auth/rate-limit";
import { assertAdmin } from "../news/admin";
import { assertSameOrigin, NewsHttpError, newsError, privateJson } from "../news/http";
import { revalidatePath } from "next/cache";
export async function authorizeMatchRequest(request: Request, write = false) {
  const identity = await getAdminIdentity();
  assertAdmin(identity);
  if (!identity) throw new NewsHttpError(401, "Connectez-vous avec un compte autorisé.");
  if (write) { assertSameOrigin(request); await enforceRateLimit("match-write", identity.subject, 60, 60); }
  return identity;
}
export function refreshMatches() {
  revalidatePath("/"); revalidatePath("/matchs"); revalidatePath("/matchs/[slug]", "page"); revalidatePath("/admin/matchs");
}
export function matchError(error: unknown) {
  if (error && typeof error === "object" && "code" in error && error.code === "P2002") return privateJson({ error: "Ce lien de match existe déjà. Réessayez l’enregistrement." }, 409);
  return newsError(error);
}
