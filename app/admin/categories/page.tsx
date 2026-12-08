import { Suspense } from "react";
import "../admin.css";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getAdminIdentity } from "@/lib/auth/session";
import { listAdminCategories } from "@/lib/news/categories";
import AdminWorkspace from "@/components/admin-workspace";
import AdminCategories from "@/components/admin-categories";
export const metadata = { title: "Catégories · USM Alger", robots: { index: false, follow: false } };
async function Categories() {
  await connection();
  const identity = await getAdminIdentity();
  if (!identity) redirect("/connexion");
  let initial;
  try { initial = await listAdminCategories(identity); }
  catch {
    return <AdminWorkspace email={identity.email} section="Catégories"><section className="workspace-empty"><h1>Catégories temporairement indisponibles.</h1><p>Vérifiez la migration des catégories et les droits de la base, puis réessayez.</p><a href="/admin/categories" className="button">Réessayer</a></section></AdminWorkspace>;
  }
  return <AdminWorkspace email={identity.email} section="Catégories"><AdminCategories initial={initial.categories} ready={initial.ready} /></AdminWorkspace>;
}
export default function CategoriesPage() {
  return <Suspense fallback={<main id="main" className="workspace-loading" role="status">Chargement des catégories…</main>}><Categories /></Suspense>;
}
