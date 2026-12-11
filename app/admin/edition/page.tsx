import { Suspense } from "react";
import "../admin.css";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getAdminIdentity } from "@/lib/auth/session";
import { reviewEditorialRelease } from "@/lib/news/editorial-release-admin";
import AdminWorkspace from "@/components/admin-workspace";
import AdminEditorialRelease from "@/components/admin-editorial-release";
export const metadata = { title: "Préparation éditoriale · USM Alger", robots: { index: false, follow: false } };
async function Preparation() {
  await connection(); const identity = await getAdminIdentity(); if (!identity) redirect("/connexion");
  let initial;
  try { initial = await reviewEditorialRelease(identity); }
  catch { return <AdminWorkspace email={identity.email}><section className="workspace-empty"><h1>Préparation indisponible.</h1><p>Réessayez après avoir vérifié la connexion à la base.</p><a href="/admin/edition">Réessayer</a></section></AdminWorkspace>; }
  return <AdminWorkspace email={identity.email}><AdminEditorialRelease initial={initial} canApply={process.env.APP_ENV !== "preview"} /></AdminWorkspace>;
}
export default function EditorialPreparation() { return <Suspense fallback={<main id="main" className="workspace-loading" role="status">Préparation des contenus…</main>}><Preparation /></Suspense>; }
