import { PageHeading } from "@/components/editorial";
import TrophyExplorer from "@/components/trophy-explorer";
export const metadata = { title: "Palmarès · USM Alger · Démo" };
export default function TrophiesPage() {
  return (
    <main id="main" className="wrap page-content">
      <PageHeading
        title="Le rouge. Le noir. L’or."
        description="Les grandes soirées prennent la lumière. Explorez une sélection de conquêtes de l’USMA, avec des récits sourcés et des illustrations conceptuelles."
      />
      <TrophyExplorer />
    </main>
  );
}
