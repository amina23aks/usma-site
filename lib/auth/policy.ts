import { z } from "zod";

export type AdminIdentity = { subject: string; email: string };
export type AdminClaims = {
  sub?: unknown;
  email?: unknown;
  googleVerified?: unknown;
  provider?: unknown;
};
export function allowedAdminEmails(
  value = process.env.ADMIN_EMAIL,
): Set<string> {
  const email = (value ?? "").trim().toLowerCase();
  return z.email().safeParse(email).success ? new Set([email]) : new Set();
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
      !allowedAdminEmails(env.ADMIN_EMAIL ?? "").size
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


export function isSupportedAuthPath(parts: readonly string[]) {
  return (parts.length===1 && ['providers','csrf','session','signin','signout','error'].includes(parts[0])) ||
    (parts.length===2 && ['signin','callback'].includes(parts[0]) && parts[1]==='google');
}
