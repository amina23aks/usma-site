import { Suspense } from "react";
import "../admin.css";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getAdminIdentity } from "@/lib/auth/session";
import { listAdminVideos } from "@/lib/videos/admin";
import AdminWorkspace from "@/components/admin-workspace";
import AdminVideos from "@/components/admin-videos";
export const metadata = { title: "Vidéos · USM Alger", robots: { index: false, follow: false } };
async function ProtectedVideos() {
  await connection();
  const identity = await getAdminIdentity();
  if (!identity) redirect("/connexion");
  let initial;
  try { initial = await listAdminVideos(identity); } catch {
    return <AdminWorkspace email={identity.email} section="Vidéos"><section className="workspace-empty"><h1>La bibliothèque vidéo n’est pas encore disponible.</h1><p>Son activation ou la connexion à la base reste à vérifier. Les autres contenus de votre administration restent accessibles.</p><a className="button outline" href="/admin/videos">Réessayer</a></section></AdminWorkspace>;
  }
  return <AdminWorkspace email={identity.email} section="Vidéos"><AdminVideos initial={initial} /></AdminWorkspace>;
}
export default function VideosPage() { return <Suspense fallback={<main id="main" className="workspace-loading" role="status">Ouverture des vidéos…</main>}><ProtectedVideos /></Suspense>; }
