import TeamIdentity from "./team-identity";
import { matchScore, type PublicMatch } from "@/lib/matches/types";
export default function MatchDuel({ match }: { match: PublicMatch }) {
  return <div className="match-teams managed-match-teams"><strong><TeamIdentity name={match.isHome ? "USMA" : match.opponent} logo={!match.isHome ? match.opponentLogoUrl : undefined} /></strong><span className="score">{matchScore(match)}</span><strong><TeamIdentity name={match.isHome ? match.opponent : "USMA"} logo={match.isHome ? match.opponentLogoUrl : undefined} /></strong></div>;
}
