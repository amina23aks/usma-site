import { Suspense } from "react";
import Link from "next/link";
import { PageHeading } from "@/components/editorial";
import MatchList from "@/components/match-list";
import { publicMatches } from "@/lib/matches/public";
import { matchView } from "@/lib/matches/types";
export const metadata = { title: "Matchs · USM Alger · Démo" };
async function Calendar({ searchParams }: { searchParams: Promise<{ view?: string; page?: string }> }) {
  const params = await searchParams, view = matchView(params.view), requested = Number(params.page ?? 1);
  const page = Number.isSafeInteger(requested) && requested > 0 && requested <= 10000 ? requested : 1;
  const result = await publicMatches(view, page), pages = Math.max(1, Math.ceil(result.total / 12));
  return <><MatchList matches={result.items} view={view} failed={result.failed} />{pages > 1 && <nav className="pagination" aria-label="Pages des matchs">{page > 1 && <Link className="button outline" href={`/matchs?view=${view}&page=${page - 1}`} prefetch={false}>Précédent</Link>}<span>Page {page} / {pages}</span>{page < pages && <Link className="button outline" href={`/matchs?view=${view}&page=${page + 1}`} prefetch={false}>Suivant</Link>}</nav>}</>;
}
export default function MatchesPage({ searchParams }: { searchParams: Promise<{ view?: string; page?: string }> }) {
  return <main id="main" className="wrap page-content matches-page"><PageHeading label="Calendrier & résultats" title="Les rendez-vous." description="À venir, en direct ou au coup de sifflet final. Retrouvez les rencontres de l’USMA, en heure d’Alger." /><Suspense fallback={<p role="status">Chargement des rencontres…</p>}><Calendar searchParams={searchParams} /></Suspense></main>;
}
