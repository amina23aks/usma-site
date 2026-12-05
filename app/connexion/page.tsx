import { Suspense } from "react";
import { connection } from "next/server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { authConfiguration } from "@/lib/auth/policy";
import { getAdminIdentity } from "@/lib/auth/session";
import { PasswordSignIn } from "@/components/auth-buttons";
import Link from "next/link";
export const metadata = {
  title: "Connexion à la gestion · USM Alger",
  robots: { index: false, follow: false },
};
async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await connection();
  const config = authConfiguration();
  if (config) {
    const requestHeaders = await headers();
    const currentHost =
      requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
    // Keep login and session cookies on the configured stable host.
    if (currentHost !== new URL(config.origin).host)
      redirect(`${config.origin}/connexion`);
    if (await getAdminIdentity()) redirect("/admin");
  }
  const { error } = await searchParams;
  return (
    <section className="admin-entry form-panel auth-panel">
      <p className="eyebrow red">Administration</p>
      <h1>L’éditorial vous attend.</h1>
      <p>
        Connectez-vous avec votre adresse e-mail et le mot de passe du site pour
        gérer les actualités du site.
      </p>
      {error && (
        <p className="form-error" role="alert">
          La connexion n’a pas abouti. Vérifiez vos identifiants ou réessayez
          plus tard.
        </p>
      )}
      {!config && (
        <p className="information-note">
          Connexion à configurer. Le propriétaire doit renseigner l’adresse du
          site, le secret de session, le compte administrateur et son empreinte
          de mot de passe. Aucun accès à la gestion n’est ouvert.
        </p>
      )}
      <PasswordSignIn disabled={!config} />
      <p className="small muted">
        Accès réservé à la gestion. Utilisez un mot de passe propre à ce site,
        différent de celui de votre messagerie.
      </p>
      <Link className="text-link" href="/">
        Revenir au site ↗
      </Link>
    </section>
  );
}
export default function LoginPage(props: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <main id="main" className="wrap page-content">
      <Suspense fallback={<p role="status">Préparation de la connexion…</p>}>
        <Login {...props} />
      </Suspense>
    </main>
  );
}
