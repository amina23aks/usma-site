import Link from "next/link";
import MatchDuel from "./match-duel";
import { matchDate, statusLabels, type MatchView, type PublicMatch } from "@/lib/matches/types";
export default function MatchList({ matches, view, failed }: { matches: PublicMatch[]; view: MatchView; failed: boolean }) {
  return <><nav className="filter-row" aria-label="État des rencontres">{([["upcoming", "À venir / En direct"], ["results", "Résultats"], ["other", "Reportés / Annulés"]] as const).map(([value, label]) => <Link key={value} className="filter-button" href={`/matchs?view=${value}`} prefetch={false} aria-current={view === value ? "page" : undefined}>{label}</Link>)}</nav>
    {!matches.length && <p className="news-empty">{failed ? "Les rencontres sont temporairement indisponibles. Réessayez dans un instant." : "Aucune rencontre publiée dans cette rubrique."}</p>}
    <div className="fixture-list">{matches.map((match) => <Link className="fixture-row managed-fixture-row" key={match.slug} href={`/matchs/${match.slug}`} prefetch={false}>
      <div><span className="category">{match.competition}</span><p className="small muted">{matchDate(match.kickoffAt)}</p></div><MatchDuel match={match} /><div><strong className="small">{statusLabels[match.status]}</strong><span className="small muted">{match.venue || "Stade à confirmer"}</span></div><span className="fixture-detail">Détails ↗</span>
    </Link>)}</div></>;
}
