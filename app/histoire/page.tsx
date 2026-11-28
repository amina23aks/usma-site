import Image from "next/image";
import HistoryExplorer from "@/components/history-explorer";
export const metadata = { title: "Notre histoire · USM Alger" };
export default function HistoryPage() {
    return <main id="main"><section className="heritage-hero"><div className="heritage-title"><p className="eyebrow">Nés à Alger. Liés pour toujours.</p><h1>Une ville.<br />Une mémoire.</h1><span className="heritage-founding">Depuis 1937</span><a href="#chapitres" className="text-link">Parcourir les années ↓</a></div><div className="heritage-image"><Image src="/images/history-casbah.webp" alt="Ruelle de la Casbah, ballon et écharpe rouge et noire : évocation générée" fill preload sizes="(max-width: 800px) 100vw, 60vw"/><span>Alger, source de nos histoires.</span></div></section><div className="wrap section" id="chapitres"><HistoryExplorer /></div></main>;
}
