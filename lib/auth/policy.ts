import { createHash } from "node:crypto";
import { z } from "zod";
import { validPasswordHash } from "./password-format";
export type AdminIdentity = { subject: string; email: string };
export type AdminClaims = {
  sub?: unknown;
  email?: unknown;
  provider?: unknown;
  credentialVersion?: unknown;
};
export function allowedAdminEmails(
  value = process.env.ADMIN_EMAIL,
): Set<string> {
  const email = (value ?? "").trim().toLowerCase();
  return z.email().safeParse(email).success ? new Set([email]) : new Set();
}
export function credentialVersion(
  env: Readonly<Record<string, string | undefined>> = process.env,
) {
  if (
    !validPasswordHash(env.ADMIN_PASSWORD_HASH) ||
    !allowedAdminEmails(env.ADMIN_EMAIL ?? "").size
  )
    return "";
  return createHash("sha256")
    .update(
      `${env.ADMIN_EMAIL!.trim().toLowerCase()}:${env.ADMIN_PASSWORD_HASH}`,
    )
    .digest("hex");
}
export function adminFromClaims(
  claims: AdminClaims | null | undefined,
  allowed = allowedAdminEmails(),
  version = credentialVersion(),
): AdminIdentity | null {
  if (
    !claims ||
    claims.provider !== "credentials" ||
    !version ||
    claims.credentialVersion !== version ||
    typeof claims.sub !== "string" ||
    !claims.sub ||
    typeof claims.email !== "string"
  )
    return null;
  const email = claims.email.trim().toLowerCase();
  return allowed.has(email) ? { subject: claims.sub, email } : null;
}
export function authConfiguration(
  env: Readonly<Record<string, string | undefined>> = process.env,
) {
  try {
    if (
      !env.NEXTAUTH_SECRET ||
      env.NEXTAUTH_SECRET.length < 32 ||
      /CHANGE_ME|YOUR_SECRET/.test(env.NEXTAUTH_SECRET) ||
      !validPasswordHash(env.ADMIN_PASSWORD_HASH) ||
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
      email: env.ADMIN_EMAIL!.trim().toLowerCase(),
      passwordHash: env.ADMIN_PASSWORD_HASH!,
      version: credentialVersion(env),
    };
  } catch {
    return null;
  }
}
