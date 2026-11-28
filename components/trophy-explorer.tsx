"use client";
import { useId, useState, type PointerEvent } from "react";
import { trophyStories } from "@/lib/demo-content";
export default function TrophyExplorer({ compact = false }: { compact?: boolean }) {
  const [selected, setSelected] = useState<number | null>(1);
  const panelId = useId();
  const trophy = selected === null ? null : trophyStories[selected];
  function light(event: PointerEvent<HTMLButtonElement>) {
    if (event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--light-x", `${(event.clientX - box.left) / box.width * 100}%`);
    event.currentTarget.style.setProperty("--light-y", `${(event.clientY - box.top) / box.height * 100}%`);
  }
  return <div className={`museum-gallery ${compact ? "compact-museum" : ""}`}>
    <p className="museum-instruction">Touchez un trophée. Faites revivre la lumière.</p>
    <div className="museum-cards" role="group" aria-label="Éclairer un trophée du musée">
      {trophyStories.map((item, index) => <button key={item.label} type="button" className={`museum-card ${selected === index ? "is-lit" : ""}`} aria-pressed={selected === index} aria-controls={panelId} onPointerMove={light} onClick={() => setSelected(selected === index ? null : index)}>
        <span className="trophy-halo" aria-hidden="true" /><span className={`museum-object ${item.image}`} aria-hidden="true" />
        <span className="museum-card-copy"><span className="museum-card-number">0{index + 1}</span><strong>{item.label}</strong><span>{item.years}</span></span>
        <span className="museum-toggle" aria-hidden="true">{selected === index ? "−" : "+"}</span>
      </button>)}
    </div>
    <div id={panelId} className="museum-story" aria-live="polite" aria-atomic="true">
      {trophy ? <><div><p className="eyebrow">{trophy.years}</p><h3>{trophy.title}</h3></div><p>{trophy.text} <a href={trophy.source} target="_blank" rel="noreferrer">Source : CAF ↗</a></p></> : <p>Sélectionnez une coupe pour découvrir son récit.</p>}
    </div>
    <p className="museum-credit">Illustrations générées : interprétations artistiques, formes non contractuelles. Sélection de titres documentés, palmarès non exhaustif.</p>
  </div>;
}
