import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getAdminIdentity } from "@/lib/auth/session";
import { listAdminArticles } from "@/lib/news/admin";
import AdminNews from "@/components/admin-news";
import { AdminSignOut } from "@/components/auth-buttons";
export const metadata = {
  title: "Gestion des actualités · USM Alger",
  robots: { index: false, follow: false },
};
async function ProtectedAdmin() {
  await connection();
  const identity = await getAdminIdentity();
  if (!identity) redirect("/connexion");
  let initial;
  try {
    initial = await listAdminArticles(identity);
  } catch {
    return (
      <section className="form-panel">
        <h1>Gestion temporairement indisponible.</h1>
        <p>
          Vérifiez la connexion, les migrations et les droits du compte de base
          de données, puis rechargez cette page.
        </p>
        <AdminSignOut />
      </section>
    );
  }
  return (
    <>
      <div className="admin-heading">
        <div>
          <p className="eyebrow red">Espace de gestion</p>
          <h1>La vie du club, à publier.</h1>
          <p className="small muted">Connecté : {identity.email}</p>
        </div>
        <AdminSignOut />
      </div>
      <AdminNews initial={initial} />
    </>
  );
}
export default function AdminPage() {
  return (
    <main id="main" className="wrap page-content">
      <Suspense fallback={<p role="status">Vérification de votre accès…</p>}>
        <ProtectedAdmin />
      </Suspense>
    </main>
  );
}
