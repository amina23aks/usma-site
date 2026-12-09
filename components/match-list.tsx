import Link from "next/link";
import MatchDuel from "./match-duel";
import { matchDate, statusLabels, type MatchView, type PublicMatch } from "@/lib/matches/types";
export default function MatchList({ matches, view, failed }: { matches: PublicMatch[]; view: MatchView; failed: boolean }) {
  return <><nav className="match-filters" aria-label="État des rencontres">{([["upcoming", "À venir / Direct"], ["results", "Résultats"], ["other", "Autres matchs"]] as const).map(([value,label])=><Link key={value} className="match-filter" href={`/matchs?view=${value}`} prefetch={false} aria-current={view===value?'page':undefined}><span className="match-filter-dot" aria-hidden="true" />{label}</Link>)}</nav>
    {!matches.length && <div className="match-empty"><span aria-hidden="true">—</span><h2>{failed?'Calendrier indisponible':'Aucune rencontre pour le moment'}</h2><p>{failed?'Réessayez dans un instant.':'Les rencontres publiées dans cette rubrique apparaîtront ici.'}</p></div>}
    <div className="match-fixtures">{matches.map(match=><Link className="match-fixture" key={match.slug} href={`/matchs/${match.slug}`} prefetch={false}>
      <div className="match-fixture-meta"><span className="category">{match.competition}</span><p>{matchDate(match.kickoffAt)}</p><span>{match.venue||'Stade à confirmer'}</span></div>
      <div className="match-fixture-duel"><h2 className="sr-only">{match.isHome?'USMA / '+match.opponent:match.opponent+' / USMA'}</h2><MatchDuel match={match} /></div>
      <div className="match-fixture-end"><span className={`match-status match-status-${match.status.toLowerCase()}`}><i aria-hidden="true" />{statusLabels[match.status]}</span><span className="match-fixture-link">Détails <span aria-hidden="true">↗</span></span></div>
    </Link>)}</div></>;
}
