"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { stories } from "@/lib/demo-content";
export default function NewsSpotlight() {
  const rail = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const lead = stories[0];
  function move(direction: number) {
    const track = rail.current;
    if (!track) return;
    track.scrollBy({ left: direction * track.clientWidth * 0.85, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }
  return <div className="news-spotlight">
    <Link className="news-feature" href={`/actualites/${lead.slug}`}>
      <div className="news-feature-photo" />
      <div className="news-feature-copy"><p className="eyebrow">À la une <span>Récit démo</span></p><h3>{lead.title}</h3><p>{lead.description}</p><span className="story-read">Lire le récit <span aria-hidden="true">↗</span></span></div>
      <span className="feature-index" aria-hidden="true">01</span>
    </Link>
    <div className="news-rail-heading"><p>Le fil rouge <span className="muted">/ {stories.length - 1} autres récits</span></p><div className="rail-buttons"><button type="button" aria-label="Actualités précédentes" aria-controls="news-rail" disabled={progress <= 0} onClick={() => move(-1)}>←</button><button type="button" aria-label="Actualités suivantes" aria-controls="news-rail" disabled={progress >= 99} onClick={() => move(1)}>→</button></div></div>
    <div id="news-rail" className="news-rail" ref={rail} role="region" aria-label="Autres actualités, défilement horizontal" tabIndex={0} onScroll={() => { const el = rail.current; if (el) setProgress(el.scrollLeft / Math.max(1, el.scrollWidth - el.clientWidth) * 100); }}>
      {stories.slice(1).map((story, index) => <Link className="rail-story" href={`/actualites/${story.slug}`} key={story.slug}><div className={`editorial-photo ${story.image} rail-photo`}><span className="rail-index">{String(index + 2).padStart(2, "0")}</span></div><div className="card-body"><p className="category">{story.category}</p><h3>{story.title}</h3><span className="small muted">Récit démo · 3 min <span aria-hidden="true">↗</span></span></div></Link>)}
    </div>
    <div className="rail-progress" aria-hidden="true"><span style={{ width: `${Math.max(12, progress)}%` }} /></div>
    <p className="rail-hint small muted">Glissez pour explorer les récits. Tous les articles sont des exemples de démonstration.</p>
  </div>;
}
