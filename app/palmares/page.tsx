import { PageHeading } from "@/components/editorial";
import TrophyExplorer from "@/components/trophy-explorer";
export const metadata = { title: "Palmarès · USM Alger · Démo" };
export default function TrophiesPage() {
    return (<main id="main" className="wrap page-content">
      <PageHeading title="Les sacres de l’USMA." description="Les titres de l’équipe masculine senior, compétition par compétition. Choisissez une année pour retrouver le rang du sacre et son histoire."/>
      <TrophyExplorer />
    </main>);
}
