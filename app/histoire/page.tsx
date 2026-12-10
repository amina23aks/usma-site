import Image from "next/image";
import HistoryExplorer from "@/components/history-explorer";
export const metadata = { title: "Notre histoire · USM Alger" };
export default function HistoryPage() {
    return <main id="main"><section className="heritage-hero"><div className="heritage-title"><p className="eyebrow">USM Alger · Depuis 1937</p><h1>De Soustara<br />à l’Afrique.</h1><span className="heritage-founding">Depuis 1937</span><a href="#chapitres" className="text-link">Parcourir les années ↓</a></div><div className="heritage-image"><Image src="/images/editorial/archive-1937.webp" alt="La première équipe de l’USM Alger en 1937" fill preload sizes="(max-width: 800px) 100vw, 60vw"/><span>La première équipe · 1937</span></div></section><div className="wrap section" id="chapitres"><HistoryExplorer /></div></main>;
}
