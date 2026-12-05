import "server-only";
import { getServerSession, type NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import {
  acceptsGoogleProfile,
  adminFromClaims,
  authConfiguration,
  type AdminIdentity,
} from "./policy";

export function getAuthOptions(): NextAuthOptions {
  const config = authConfiguration();
  if (!config) throw new Error("Authentication configuration is incomplete.");
  return {
    secret: config.secret,
    providers: [
      GoogleProvider({
        clientId: config.clientId,
        clientSecret: config.clientSecret,
        checks: ["pkce", "state", "nonce"],
        authorization: {
          params: { scope: "openid email profile", prompt: "select_account" },
        },
      }),
    ],
    session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
    useSecureCookies: config.origin.startsWith("https:"),
    pages: { signIn: "/connexion", error: "/connexion" },
    callbacks: {
      signIn({ account, profile }) {
        return account?.provider === "google" && acceptsGoogleProfile(profile);
      },
      jwt({ token, account, profile }) {
        // Never trust a client session update to assign claims or permissions.
        if (account) {
          if (account.provider !== "google" || !acceptsGoogleProfile(profile))
            return {};
          return {
            sub: profile?.sub,
            email: profile?.email?.trim().toLowerCase(),
            provider: "google",
            googleVerified: true,
          };
        }
        return token;
      },
      session({ session, token }) {
        const admin = adminFromClaims(token);
        return {
          ...session,
          user: admin ? { ...admin, role: "admin" } : undefined,
        };
      },
      redirect({ url }) {
        // Only navigate within the configured authentication origin.
        try {
          const destination = new URL(url, config.origin);
          return destination.origin === config.origin
            ? destination.href
            : `${config.origin}/admin`;
        } catch {
          return `${config.origin}/admin`;
        }
      },
    },
    logger: {
      error() {
        console.error(
          "Authentication request failed. Check private configuration and provider settings.",
        );
      },
      warn() {
        /* Never log OAuth objects, authorization codes or token details. */
      },
      debug() {
        /* Disabled, including in development. */
      },
    },
  };
}
export async function getAdminIdentity(): Promise<AdminIdentity | null> {
  if (!authConfiguration()) return null;
  try {
    const session = await getServerSession(getAuthOptions());
    const user = session?.user as
      (AdminIdentity & { role?: string }) | undefined;
    return user?.role === "admin"
      ? { subject: user.subject, email: user.email }
      : null;
  } catch {
    return null;
  }
}
