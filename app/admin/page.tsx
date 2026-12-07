import { Suspense } from "react";
import "./admin.css";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getAdminIdentity } from "@/lib/auth/session";
import { listAdminArticles } from "@/lib/news/admin";
import { listAdminCategories } from "@/lib/news/categories";
import AdminNews from "@/components/admin-news";
import AdminWorkspace from "@/components/admin-workspace";
export const metadata = {
  title: "Gestion des actualités · USM Alger",
  robots: { index: false, follow: false },
};
async function ProtectedAdmin() {
  await connection();
  const identity = await getAdminIdentity();
  if (!identity) redirect("/connexion");
  let initial;
  let categories;
  try {
    [initial, { categories }] = await Promise.all([listAdminArticles(identity), listAdminCategories(identity)]);
  } catch {
    return (
      <AdminWorkspace email={identity.email}>
        <section className="workspace-empty">
          <h1>Gestion temporairement indisponible.</h1>
          <p>
            Les articles ne peuvent pas être chargés. Réessayez dans quelques
            instants.
          </p>
          <a href="/admin" className="button">
            Recharger la gestion
          </a>
        </section>
      </AdminWorkspace>
    );
  }
  return (
    <AdminWorkspace email={identity.email}>
      <AdminNews initial={initial} initialCategories={categories} />
    </AdminWorkspace>
  );
}
export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <main id="main" className="workspace-loading" role="status">
          Ouverture de votre espace de gestion…
        </main>
      }
    >
      <ProtectedAdmin />
    </Suspense>
  );
}
