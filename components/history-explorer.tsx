"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { milestones } from "@/lib/club-content";
export default function HistoryExplorer() {
    const [selected, setSelected] = useState(0);
    const chapter = milestones[selected];
    return <div className="history-journey">
    <div data-reveal="up" className="history-year-track" role="group" aria-label="Explorer les dates de l’histoire">{milestones.map((item, index) => <button key={item.year} type="button" aria-pressed={selected === index} onClick={() => setSelected(index)}><span>{item.year}</span><span className="history-track-dot" aria-hidden="true"/></button>)}</div>
    <section className="history-spread" aria-live="polite" aria-atomic="true">
      <figure data-reveal="left" className="history-photo" key={chapter.year}><div className="history-spread-art"><Image src={`/images/editorial/${chapter.image}.webp`} alt={chapter.caption} fill sizes="(max-width:800px) 100vw, 50vw"/><span>{chapter.year}</span></div><figcaption>{chapter.caption} <Link href={`/credits-photos#${chapter.image}`}>Crédit photo ↗</Link></figcaption></figure>
      <div data-reveal="right" className="history-spread-copy"><p className="eyebrow red">Chapitre {String(selected + 1).padStart(2, "0")} / {milestones.length}</p><h2>{chapter.title}</h2><p>{chapter.text}</p><a className="history-fact-source" href={chapter.source} target="_blank" rel="noreferrer">Consulter la source ↗</a><div className="history-step-controls"><button type="button" disabled={selected === 0} onClick={() => setSelected(selected - 1)}>← Précédent</button><button type="button" disabled={selected === milestones.length - 1} onClick={() => setSelected(selected + 1)}>Suivant →</button></div></div>
    </section>
    <div data-reveal="up" className="history-closing"><p className="eyebrow">D’hier à demain</p><h2>Les années passent.<br />Les couleurs restent.</h2><Link href="/palmares" className="button">Ouvrir le musée ↗</Link></div>
  </div>;
}
