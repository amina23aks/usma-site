import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import TeamIdentity from "@/components/team-identity";
import { publicMatchBySlug } from "@/lib/matches/public";
import { matchDate, matchLabel, matchScore, statusLabels } from "@/lib/matches/types";
export const instant = false;
export const metadata = { title: "Rencontre · USM Alger · Démo" };
async function MatchDetail({ params }: { params: Promise<{ slug: string }> }) {
  const match = await publicMatchBySlug((await params).slug);
  if (!match) notFound();
  return <><div className="match-detail-heading"><Link className="match-back-link" href="/matchs" prefetch={false}><span aria-hidden="true">←</span> Calendrier & résultats</Link><span className="match-demo-tag">Démonstration</span></div>
    <section className="match-scoreboard" aria-labelledby="match-title"><div className="match-scoreboard-top"><p className="category">{match.competition}</p><span className={`match-status match-status-${match.status.toLowerCase()}`}><i aria-hidden="true" />{statusLabels[match.status]}</span></div>
      <h1 id="match-title" className="sr-only">{matchLabel(match)}</h1>
      <div className="match-scoreboard-duel"><div className="match-scoreboard-team"><TeamIdentity name={match.isHome?'USMA':match.opponent} /><span>Domicile</span></div><div className="match-scoreboard-result"><strong className="score">{matchScore(match)}</strong><span>{match.status==='LIVE'?'Score en cours':match.status==='FINISHED'?'Score final':'Rencontre'}</span></div><div className="match-scoreboard-team"><TeamIdentity name={match.isHome?match.opponent:'USMA'} /><span>Extérieur</span></div></div>
      <dl className="match-facts"><div><dt>Coup d’envoi</dt><dd>{matchDate(match.kickoffAt)}</dd></div><div><dt>Stade</dt><dd>{match.venue||'Stade à confirmer'}</dd></div><div><dt>Compétition</dt><dd>{match.competition}</dd></div></dl>
    </section>
    {match.status==='POSTPONED'&&<p className="match-state-note">Rencontre reportée. Le nouveau coup d’envoi sera annoncé après confirmation.</p>}
    {match.status==='CANCELLED'&&<p className="match-state-note">Cette rencontre est annulée.</p>}
    {match.status==='LIVE'&&<p className="match-state-note"><span className="match-live-dot" aria-hidden="true" />Score saisi par l’administration. Actualisez la page pour voir la dernière mise à jour.</p>}
    <div className="match-detail-footer"><p>Fiche de démonstration. Les informations non confirmées restent indiquées comme telles.</p><Link className="match-calendar-link" href="/matchs" prefetch={false}>Toutes les rencontres <span aria-hidden="true">→</span></Link></div>
  </>;
}
export default function MatchPage(props: { params: Promise<{ slug: string }> }) { return <main id="main" className="wrap page-content match-detail-page"><Suspense fallback={<p role="status">Chargement de la rencontre…</p>}><MatchDetail {...props} /></Suspense></main>; }
