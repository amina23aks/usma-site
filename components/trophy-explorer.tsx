"use client";
import Image from "next/image";
import TrophyIcon from "./trophy-icon";
import { useId, useState } from "react";
import { honours } from "@/lib/club-content";
import { honourEditionStory, honourOrdinal } from "@/lib/honours-editions";
export default function TrophyExplorer({ compact = false }: {
    compact?: boolean;
}) {
    const [selected, setSelected] = useState(1);
    const [expanded, setExpanded] = useState(true);
    const [edition, setEdition] = useState<string | null>(null);
    const panelId = useId();
    const trophy = honours[selected];
    const year = edition ?? trophy.years[trophy.years.length - 1];
    const ordinal = honourOrdinal(trophy.years.indexOf(year));
    return <div className={`honours-explorer ${compact ? "honours-compact" : ""}`}>
    <div className="honours-summary" aria-label="Palmarès de l’équipe masculine senior, hors deuxième division">
      {[
        {label:"Titres remportés",value:honours.filter(item=>item.id!=="division-deux").reduce((sum,item)=>sum+item.years.length,0)},
        {label:"En Algérie",value:honours.filter(item=>item.id!=="division-deux"&&item.scope.startsWith("National")).reduce((sum,item)=>sum+item.years.length,0)},
        {label:"Sur la scène africaine",value:honours.filter(item=>item.scope.startsWith("Afrique")).reduce((sum,item)=>sum+item.years.length,0)},
        {label:"En Coupe arabe",value:honours.filter(item=>item.id==="arabe").reduce((sum,item)=>sum+item.years.length,0)},
      ].map((stat,index)=><div className={`honours-stat${index===0?" honours-stat-total":""}`} key={stat.label}><span className="honours-stat-icon"><TrophyIcon/></span><strong>{stat.value}</strong><p>{stat.label}</p></div>)}
    </div>
    <div className="honours-tabs" role="group" aria-label="Choisir une compétition">
      {honours.map((item, index) => <button key={item.id} type="button" aria-pressed={selected === index} onClick={() => { setSelected(index); setEdition(null); setExpanded(true); }}><span>{item.years.length}</span>{item.short}</button>)}
    </div>
    <section className={`honours-stage ${expanded ? "is-open" : ""}`}>
      <button className="honours-art" key={trophy.id} type="button"
        aria-label={`${expanded ? "Fermer" : "Lire"} l’histoire du trophée : ${trophy.label}`}
        aria-expanded={expanded} aria-controls={panelId} onClick={() => setExpanded(!expanded)}
        onPointerMove={(event) => {
          if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          event.currentTarget.style.setProperty("--shine-x", `${((event.clientX - bounds.left) / bounds.width) * 100}%`);
          event.currentTarget.style.setProperty("--shine-y", `${((event.clientY - bounds.top) / bounds.height) * 100}%`);
        }}>
        <span className="honours-ring" aria-hidden="true"/>
        <span className="honours-art-count" aria-hidden="true">{String(trophy.years.length).padStart(2, "0")}</span>
        <Image className="honours-cup" src={`/images/trophy-${trophy.image}.webp`} alt={`Interprétation artistique du trophée : ${trophy.label}`} width={500} height={600}/>
        <span className="honours-art-caption">{trophy.scope}</span>
      </button>
      <div className="honours-description">
        <p className="eyebrow">La collection / {String(selected + 1).padStart(2, "0")}</p>
        <div className="honours-title-row"><h3>{trophy.label}</h3><button className="honours-plus" type="button" aria-expanded={expanded} aria-controls={panelId} aria-label={`${expanded ? "Fermer" : "Lire"} l’histoire : ${trophy.label}`} onClick={() => setExpanded(!expanded)}>{expanded ? "−" : "+"}</button></div>
        <p className="honours-count">{trophy.years.length} {trophy.id === "division-deux" ? "premières places" : trophy.years.length > 1 ? "titres remportés" : "titre remporté"}</p>
        <div className="honours-years" role="group" aria-label="Éditions victorieuses">
          {trophy.years.map((value) => <button key={value} type="button" aria-pressed={value === year} onClick={() => { setEdition(value); setExpanded(true); }}>{value}</button>)}
        </div>
        <p className="honours-invitation">Choisissez une année pour retrouver ce sacre.</p>
        <div id={panelId} className="honours-story" hidden={!expanded} aria-live="polite">
          <p className="eyebrow">Édition {year}</p><h4>{ordinal} {trophy.id === "division-deux" ? "succès de groupe / D2" : "titre dans cette compétition"}</h4><p>{honourEditionStory(trophy.id, year)}</p>
          <a href={trophy.source} target="_blank" rel="noreferrer">{trophy.sourceLabel} ↗</a>
        </div>
      </div>
    </section>
    {!compact && <div className="honours-register"><div><p className="eyebrow">Le registre</p><h2>Toutes les années de victoire.</h2></div><div>{honours.map(item => <div className="honours-register-row" key={item.id}><strong>{item.label} <span>({item.years.length})</span></strong><p>{item.years.join(" · ")}</p></div>)}</div></div>}
    <p className="honours-note">Équipe masculine senior · Années d’édition pour les coupes, saisons pour les championnats. D2 présentée séparément. Visuels artistiques des trophées.</p>
  </div>;
}
