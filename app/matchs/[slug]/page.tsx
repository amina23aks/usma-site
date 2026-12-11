import { editorialRelease, isTestMatch } from "@/lib/editorial-release";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import TeamIdentity from "@/components/team-identity";
import RelatedMatchResults from "@/components/related-match-results";
import { publicMatchBySlug } from "@/lib/matches/public";
import { matchDate, matchLabel, matchScore, statusLabels } from "@/lib/matches/types";
export const instant = false;
export const metadata = { title: "Rencontre · USM Alger" };
async function MatchDetail({ params }: { params: Promise<{ slug: string }> }) {
  const match = await publicMatchBySlug((await params).slug);
  if (!match) notFound();
  return <><div className="match-detail-heading"><Link className="match-back-link" href="/matchs" prefetch={false}><span aria-hidden="true">←</span> Calendrier & résultats</Link>{(!process.env.DATABASE_URL || isTestMatch(match)) && <span className="match-demo-tag">Démonstration</span>}</div>
    <section className="match-scoreboard" aria-labelledby="match-title"><div className="match-scoreboard-top"><p className="category">{match.competition}</p><span className={`match-status match-status-${match.status.toLowerCase()}`}><i aria-hidden="true" />{statusLabels[match.status]}</span></div>
      <h1 id="match-title" className="sr-only">{matchLabel(match)}</h1>
      <div className="match-scoreboard-duel"><div className="match-scoreboard-team"><TeamIdentity name={match.isHome?'USMA':match.opponent} logo={!match.isHome?match.opponentLogoUrl:undefined} /><span>Domicile</span></div><div className="match-scoreboard-result"><strong className="score">{matchScore(match)}</strong><span>{match.status==='LIVE'?'Score en cours':match.status==='FINISHED'?'Score final':'Rencontre'}</span></div><div className="match-scoreboard-team"><TeamIdentity name={match.isHome?match.opponent:'USMA'} logo={match.isHome?match.opponentLogoUrl:undefined} /><span>Extérieur</span></div></div>
      <dl className="match-facts"><div><dt>Coup d’envoi</dt><dd>{matchDate(match.kickoffAt)}</dd></div><div><dt>Stade</dt><dd>{match.venue||'Stade à confirmer'}</dd></div><div><dt>Compétition</dt><dd>{match.competition}</dd></div></dl>
    </section>
    {match.status==='POSTPONED'&&<p className="match-state-note">Rencontre reportée. Le nouveau coup d’envoi sera annoncé après confirmation.</p>}
    {match.status==='CANCELLED'&&<p className="match-state-note">Cette rencontre est annulée.</p>}
    {editorialRelease.matches.find(row => row.slug === match.slug) && <p className="small muted"><a className="text-link" href={editorialRelease.matches.find(row => row.slug === match.slug)!.source} target="_blank" rel="noreferrer">Source de la rencontre ↗</a></p>}
    <RelatedMatchResults slug={match.slug}/>
  </>;
}
export default function MatchPage(props: { params: Promise<{ slug: string }> }) { return <main id="main" className="wrap page-content match-detail-page"><Suspense fallback={<p role="status">Chargement de la rencontre…</p>}><MatchDetail {...props} /></Suspense></main>; }
