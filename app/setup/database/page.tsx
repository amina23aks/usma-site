import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getDatabaseReadiness } from "@/lib/database/readiness";

export const metadata = { title: "Vérification PostgreSQL · USMA", robots: { index: false, follow: false } };
function isProduction() {
  return process.env.VERCEL_ENV === "production" || process.env.APP_ENV === "production";
}
async function DatabaseStatus() {
  await connection();
  if (isProduction()) notFound();
  const result = await getDatabaseReadiness();
  const messages = {
    missing: ["Configuration à compléter", "Renseignez DATABASE_URL, APP_ENV et EXPECTED_DATABASE_NAME dans cette seule prévisualisation, puis redéployez."],
    invalid: ["Configuration à vérifier", "L’environnement, le nom de base attendu ou les paramètres de connexion ne correspondent pas. Aucune donnée de connexion n’est affichée ici."],
    unreachable: ["Connexion indisponible", "Vérifiez la connexion et les droits du compte, puis réessayez. Aucun détail sensible n’est affiché."],
    "migration-required": ["Tables à préparer", "La base répond. Appliquez la migration revue avec le guide docs/database-setup.md, puis rechargez cette page."],
    ready: ["Connexion et tables vérifiées", "La base répond et les tables articles, matches et request_limits peuvent être lues. Cette page ne crée ni ne modifie de données."],
  };
  const [title, description] = messages[result.state];
  return <div className="information-note" data-database-state={result.state}>
    <p className="eyebrow red">{result.environment ? `Environnement : ${result.environment}` : "Initialisation"}</p>
    <h2>{title}</h2><p>{description}</p>
    {result.state === "ready" && <p>{result.articles} article(s) · {result.matches} rencontre(s)</p>}
    <p className="small muted">L’adresse du serveur, les identifiants et la chaîne de connexion restent côté serveur. Les actualités peuvent être reliées à cette base ; les autres contenus restent illustratifs.</p>
  </div>;
}
export default function DatabaseSetupPage() {
  if (isProduction()) notFound();
  return <main id="main" className="wrap page-content">
    <div className="page-heading"><p className="eyebrow red">Préparation technique · Lecture seule</p><h1>Connexion à la base.</h1><p>Vérification réservée au développement et au Preview. Aucun accès d’administration ni formulaire d’écriture n’est ajouté.</p></div>
    <Suspense fallback={<p role="status">Vérification de la connexion…</p>}><DatabaseStatus /></Suspense>
    <p><Link className="text-link" href="/">Revenir au site ↗</Link></p>
  </main>;
}
