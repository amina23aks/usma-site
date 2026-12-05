import "server-only";
import { getServerSession, type NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { verifyAdminPassword } from "./password";
import {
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
      CredentialsProvider({
        name: "Email et mot de passe",
        credentials: {
          email: { label: "Adresse e-mail", type: "email" },
          password: { label: "Mot de passe", type: "password" },
        },
        async authorize(credentials) {
          // Always verify the hash for a well-formed password, even for another email.
          const valid = await verifyAdminPassword(
            credentials?.password,
            config.passwordHash,
          );
          const email =
            typeof credentials?.email === "string"
              ? credentials.email.trim().toLowerCase()
              : "";
          return valid && email === config.email
            ? { id: "admin", email, credentialVersion: config.version }
            : null;
        },
      }),
    ],
    session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
    useSecureCookies: config.origin.startsWith("https:"),
    pages: { signIn: "/connexion", error: "/connexion" },
    callbacks: {
      signIn({ account, user }) {
        return (
          account?.provider === "credentials" &&
          user.id === "admin" &&
          user.email === config.email
        );
      },
      jwt({ token, account, user }) {
        // Client session updates never assign identity or extend credential validity.
        if (account) {
          if (
            account.provider !== "credentials" ||
            user?.id !== "admin" ||
            user.email !== config.email ||
            (user as { credentialVersion?: unknown }).credentialVersion !==
              config.version
          )
            return {};
          return {
            sub: user.id,
            email: user.email,
            provider: "credentials",
            credentialVersion: config.version,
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
          "Authentication request failed. Check private configuration.",
        );
      },
      warn() {
        /* Never log credentials, password hashes or token details. */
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
