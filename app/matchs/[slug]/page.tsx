import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import MatchDuel from "@/components/match-duel";
import { publicMatchBySlug } from "@/lib/matches/public";
import { matchDate, matchLabel, statusLabels } from "@/lib/matches/types";
// Newly created match URLs need runtime pathname data in the shared header.
export const instant = false;
export const metadata = { title: "Rencontre · USM Alger · Démo" };
async function MatchDetail({ params }: { params: Promise<{ slug: string }> }) {
  const match = await publicMatchBySlug((await params).slug);
  if (!match) notFound();
  return <><div className="breadcrumbs"><Link href="/matchs">Matchs</Link><span>/</span><span>{match.competition}</span></div><section className="match-detail managed-match-detail"><p className="eyebrow">Démonstration · {statusLabels[match.status]}</p><h1>{matchLabel(match)}</h1><MatchDuel match={match} /><p>{matchDate(match.kickoffAt)}</p><p>{match.competition} · {match.isHome ? "Domicile" : "Extérieur"}</p><p className="small">{match.venue || "Stade à confirmer"}</p>{match.status === "POSTPONED" && <p className="information-note">Rencontre reportée. Le nouveau coup d’envoi sera annoncé après confirmation.</p>}{match.status === "CANCELLED" && <p className="information-note">Cette rencontre est annulée.</p>}{match.status === "LIVE" && <p className="information-note">Score en cours saisi par l’administration. Actualisez la page pour voir la dernière mise à jour.</p>}</section><section className="article-body section"><p className="small muted">Fiche de démonstration. Les informations inconnues restent à confirmer.</p><Link className="button outline" href="/matchs" prefetch={false}>Toutes les rencontres</Link></section></>;
}
export default function MatchPage(props: { params: Promise<{ slug: string }> }) { return <main id="main" className="wrap page-content"><Suspense fallback={<p role="status">Chargement de la rencontre…</p>}><MatchDetail {...props} /></Suspense></main>; }
