import { z } from "zod";

export type AdminIdentity = { subject: string; email: string };
export type AdminClaims = {
  sub?: unknown;
  email?: unknown;
  googleVerified?: unknown;
  provider?: unknown;
};
export function allowedAdminEmails(
  value = process.env.ADMIN_EMAILS,
): Set<string> {
  const items = (value ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  if (!items.length || items.some((item) => !z.email().safeParse(item).success))
    return new Set();
  return new Set(items);
}
export function adminFromClaims(
  claims: AdminClaims | null | undefined,
  allowed = allowedAdminEmails(),
): AdminIdentity | null {
  if (
    !claims ||
    claims.provider !== "google" ||
    claims.googleVerified !== true ||
    typeof claims.sub !== "string" ||
    !claims.sub ||
    typeof claims.email !== "string"
  )
    return null;
  const email = claims.email.trim().toLowerCase();
  return allowed.has(email) ? { subject: claims.sub, email } : null;
}
export function acceptsGoogleProfile(
  profile:
    { sub?: unknown; email?: unknown; email_verified?: unknown } | undefined,
) {
  return (
    adminFromClaims({
      sub: profile?.sub,
      email: profile?.email,
      provider: "google",
      googleVerified: profile?.email_verified,
    }) !== null
  );
}
export function authConfiguration(
  env: Readonly<Record<string, string | undefined>> = process.env,
) {
  try {
    if (
      !env.NEXTAUTH_SECRET ||
      env.NEXTAUTH_SECRET.length < 32 ||
      /CHANGE_ME|YOUR_SECRET/.test(env.NEXTAUTH_SECRET) ||
      !env.GOOGLE_CLIENT_ID ||
      !env.GOOGLE_CLIENT_SECRET ||
      !allowedAdminEmails(env.ADMIN_EMAILS ?? "").size
    )
      return null;
    const url = new URL(env.NEXTAUTH_URL ?? "");
    if (
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      url.pathname !== "/"
    )
      return null;
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if (url.protocol !== "https:" && !(local && url.protocol === "http:"))
      return null;
    if (env.VERCEL && (local || url.protocol !== "https:")) return null;
    return {
      origin: url.origin,
      secret: env.NEXTAUTH_SECRET,
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
    };
  } catch {
    return null;
  }
}
