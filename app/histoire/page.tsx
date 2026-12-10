import Image from "next/image";
import HistoryExplorer from "@/components/history-explorer";
export const metadata = { title: "Notre histoire · USM Alger" };
export default function HistoryPage() {
  return <main id="main">
    <section className="heritage-hero heritage-hero-refined wrap" aria-labelledby="heritage-heading">
      <div className="heritage-title" data-reveal="left"><p className="eyebrow">USM Alger · Notre histoire</p><h1 id="heritage-heading">De Soustara<br/>à l’Afrique.</h1><p className="heritage-intro">Depuis 1937, des générations écrivent l’histoire de l’USMA. Retrouvez les visages, les dates et les conquêtes qui ont marqué le club.</p><a href="#chapitres" className="text-link">Découvrir les grandes dates ↓</a></div>
      <figure className="heritage-archive" data-reveal="right"><div className="heritage-image"><Image src="/images/editorial/archive-1937.webp" alt="La première équipe de l’USM Alger en 1937" width={1184} height={896} preload sizes="(max-width:800px) calc(100vw - 40px), 48vw"/></div></figure>
    </section>
    <div className="wrap section" id="chapitres"><HistoryExplorer/></div>
  </main>;
}
