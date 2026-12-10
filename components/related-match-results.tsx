import Link from "next/link";
import MatchDuel from "./match-duel";
import { publicRelatedResults } from "@/lib/matches/public";
import { matchDate, matchLabel } from "@/lib/matches/types";

export default async function RelatedMatchResults({ slug }: { slug: string }) {
  const results = await publicRelatedResults(slug);
  if (!results.length) return null;
  return <section className="related-results" aria-labelledby="related-results-title"><div className="section-heading"><div><p className="eyebrow red">Le calendrier usmiste</p><h2 id="related-results-title">Les autres résultats.</h2></div><Link href="/matchs?view=results" className="text-link" prefetch={false}>Tous les résultats ↗</Link></div><div className="related-results-grid">{results.map(match => <Link className="related-result-card" href={`/matchs/${match.slug}`} key={match.slug} prefetch={false} aria-label={matchLabel(match)}><div className="related-result-meta"><span>{match.competition}</span><span>Terminé</span></div><MatchDuel match={match}/><p>{matchDate(match.kickoffAt)}</p></Link>)}</div></section>;
}
