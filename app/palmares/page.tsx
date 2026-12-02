import { PageHeading } from "@/components/editorial";
import TrophyExplorer from "@/components/trophy-explorer";
export const metadata = { title: "Palmarès · USM Alger · Démo" };
export default function TrophiesPage() {
    return (<main id="main" className="wrap page-content">
      <PageHeading title="Le rouge. Le noir. L’or." description="De 1937 à aujourd’hui : les années victorieuses de l’équipe masculine senior. Choisissez une compétition et ouvrez son récit."/>
      <TrophyExplorer />
    </main>);
}
