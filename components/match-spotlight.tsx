import { isTestMatch } from "@/lib/editorial-release";
import { Suspense } from "react";
import Link from "next/link";
import { publicMatchSpotlight } from "@/lib/matches/public";
import { matchDate, matchLabel, statusLabels } from "@/lib/matches/types";
import MatchDuel from "./match-duel";
async function LiveMatches() {
  const { previous, next, failed } = await publicMatchSpotlight();
  return <div className="match-strip">{[{ title: "Dernier résultat", match: previous }, { title: next?.status === "LIVE" ? "En direct" : "Prochain rendez-vous", match: next }].map(({ title, match }) => <article key={title}>
    <p className="category">{title} {match && (!process.env.DATABASE_URL || isTestMatch(match)) && <span className="demo-label">Démo</span>}</p>
    {match ? <><Link href={`/matchs/${match.slug}`} prefetch={false} aria-label={`Détails : ${matchLabel(match)}`}><MatchDuel match={match} /></Link><p className="small muted">{statusLabels[match.status]} · {match.competition}</p><p className="small muted">{matchDate(match.kickoffAt)}</p></> : <p className="small muted">{failed ? "Les rencontres sont temporairement indisponibles." : "Aucune rencontre publiée pour le moment."}</p>}
  </article>)}</div>;
}
export default function MatchSpotlight() { return <Suspense fallback={<div className="match-strip"><article role="status">Chargement des rencontres…</article></div>}><LiveMatches /></Suspense>; }
