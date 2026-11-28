"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { milestones } from "@/lib/club-content";
export default function HistoryExplorer() {
    const [selected, setSelected] = useState(0);
    const chapter = milestones[selected];
    return <div className="history-journey">
    <div className="history-year-track" role="group" aria-label="Explorer les dates de l’histoire">{milestones.map((item, index) => <button key={item.year} type="button" aria-pressed={selected === index} onClick={() => setSelected(index)}><span>{item.year}</span><span className="history-track-dot" aria-hidden="true"/></button>)}</div>
    <section className="history-spread" aria-live="polite" aria-atomic="true">
      <div className={`history-spread-art ${chapter.image.startsWith("trophy") ? "history-object" : ""}`} key={chapter.year}><Image src={`/images/${chapter.image}.webp`} alt={chapter.image.startsWith("trophy") ? "Interprétation artistique d’un trophée" : "Évocation générée d’une ruelle de la Casbah, pas une photographie d’archive"} fill sizes="(max-width: 800px) 100vw, 50vw"/><span>{chapter.year}</span></div>
      <div className="history-spread-copy"><p className="eyebrow red">Chapitre {String(selected + 1).padStart(2, "0")} / {milestones.length}</p><h2>{chapter.title}</h2><p>{chapter.text}</p><a className="history-source" href={chapter.source} target="_blank" rel="noreferrer">Consulter la source historique ↗</a><div className="history-step-controls"><button type="button" disabled={selected === 0} onClick={() => setSelected(selected - 1)}>← Précédent</button><button type="button" disabled={selected === milestones.length - 1} onClick={() => setSelected(selected + 1)}>Suivant →</button></div></div>
    </section>
    <div className="history-closing"><p className="eyebrow">D’hier à demain</p><h2>Les années passent.<br />Les couleurs restent.</h2><Link href="/palmares" className="button">Ouvrir le musée ↗</Link></div>
  </div>;
}
