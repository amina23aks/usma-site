import { Suspense } from "react";
import { connection } from "next/server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { authConfiguration } from "@/lib/auth/policy";
import { getAdminIdentity } from "@/lib/auth/session";
import { GoogleSignIn } from "@/components/auth-buttons";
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
    // Always begin OAuth on its configured stable host: state cookies are host-bound.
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
        Connectez-vous avec le compte Google autorisé pour gérer les actualités
        du site.
      </p>
      {error && (
        <p className="form-error" role="alert">
          La connexion n’a pas abouti ou ce compte n’est pas autorisé. Réessayez
          avec le compte prévu pour la gestion.
        </p>
      )}
      {!config && (
        <p className="information-note">
          Connexion à configurer. Le propriétaire doit renseigner les paramètres
          Google, l’adresse du site, le secret de session et le compte autorisé.
          Aucun accès à la gestion n’est ouvert.
          <br />
          <Link className="text-link" href="/setup/auth">
            Ouvrir les étapes de configuration Google →
          </Link>
        </p>
      )}
      <GoogleSignIn disabled={!config} />
      <p className="small muted">
        Aucune inscription publique. Votre mot de passe Google reste chez
        Google.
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
