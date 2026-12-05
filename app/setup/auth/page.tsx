import Link from "next/link";
import AuthSetup from "@/components/auth-setup";
export const metadata = {
  title: "Configurer l’accès Google · USM Alger",
  robots: { index: false, follow: false },
};
export default function AuthSetupPage() {
  return (
    <main id="main" className="wrap page-content">
      <section className="form-panel auth-panel auth-setup">
        <p className="eyebrow red">Configuration de l’administration</p>
        <h1>Un accès. Votre compte Google.</h1>
        <p>
          Le site accepte uniquement le compte Google que vous autorisez dans
          Vercel. Aucun mot de passe de messagerie n’est demandé sur cette page.
        </p>
        <ol className="auth-setup-steps">
          <li>
            <strong>Sécuriser votre compte.</strong>
            <p>
              Activez la validation en deux étapes dans votre compte Google, ou
              utilisez une clé d’accès. Cette option se règle chez Google.
            </p>
            <a
              className="text-link"
              href="https://myaccount.google.com/security"
              target="_blank"
              rel="noreferrer"
            >
              Ouvrir la sécurité Google ↗
            </a>
          </li>
          <li>
            <strong>Enregistrer la connexion du site.</strong>
            <p>
              Dans Google Cloud, choisissez votre projet, puis Google Auth
              Platform : Branding, Audience (External, votre compte de test),
              puis Clients → Web application. Copiez le Client ID et le Client
              secret dans vos paramètres privés Vercel.
            </p>
            <a
              className="text-link"
              href="https://console.cloud.google.com/auth/overview"
              target="_blank"
              rel="noreferrer"
            >
              Ouvrir Google Auth Platform ↗
            </a>
            <p>Authorized redirect URIs :</p>
            <code className="setup-url">
              https://usma-site-git-feat-admin-news-amina23aks-projects.vercel.app/api/auth/callback/google
            </code>
            <code className="setup-url">
              https://usma-site.vercel.app/api/auth/callback/google
            </code>
          </li>
          <li>
            <strong>Préparer les secrets de session.</strong>
            <p>
              Le bouton ci-dessous crée deux valeurs aléatoires dans votre
              navigateur. Il ne lit aucun secret existant et ne change pas votre
              configuration.
            </p>
            <AuthSetup />
          </li>
          <li>
            <strong>Enregistrer dans Vercel et redéployer.</strong>
            <p>
              Settings → Environment Variables : ADMIN_EMAIL, GOOGLE_CLIENT_ID,
              GOOGLE_CLIENT_SECRET, NEXTAUTH_SECRET et NEXTAUTH_URL. Utilisez un
              secret de session différent pour Preview et Production, et leur
              adresse respective. Conservez les variables de base de données
              existantes.
            </p>
            <a
              className="text-link"
              href="https://vercel.com/amina23aks-projects/usma-site/settings/environment-variables"
              target="_blank"
              rel="noreferrer"
            >
              Ouvrir les variables Vercel ↗
            </a>
          </li>
        </ol>
        <p className="information-note">
          Cette page n’active aucun compte et ne donne aucun accès à la gestion.
          Les paramètres privés doivent être enregistrés par le propriétaire.
          L’activation de la validation en deux étapes est à vérifier
          directement chez Google.
        </p>
        <Link className="button" href="/connexion">
          Aller à la connexion →
        </Link>
      </section>
    </main>
  );
}
