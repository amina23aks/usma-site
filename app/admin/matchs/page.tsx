import { Suspense } from "react";
import "../admin.css";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getAdminIdentity } from "@/lib/auth/session";
import { listAdminMatches } from "@/lib/matches/admin";
import AdminWorkspace from "@/components/admin-workspace";
import AdminMatches from "@/components/admin-matches";
export const metadata = { title: "Gestion des matchs · USM Alger", robots: { index: false, follow: false } };
async function ProtectedMatches() {
  await connection();
  const identity = await getAdminIdentity(); if (!identity) redirect("/connexion");
  let initial;
  try { initial = await listAdminMatches(identity); }
  catch { return <AdminWorkspace email={identity.email} section="Matchs"><section className="workspace-empty"><h1>Gestion des matchs indisponible.</h1><p>Vérifiez la migration 20261208120000_match_management et les droits de lecture/écriture sur matches. Les articles restent accessibles.</p><a className="button outline" href="/admin/matchs">Réessayer</a></section></AdminWorkspace>; }
  return <AdminWorkspace email={identity.email} section="Matchs"><AdminMatches initial={initial} /></AdminWorkspace>;
}
export default function AdminMatchesPage() { return <Suspense fallback={<main id="main" className="workspace-loading" role="status">Ouverture des matchs…</main>}><ProtectedMatches /></Suspense>; }
