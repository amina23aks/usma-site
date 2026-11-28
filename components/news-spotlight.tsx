"use client";
import Link from "next/link";
import { useRef } from "react";
import { stories } from "@/lib/demo-content";
export default function NewsSpotlight() {
    const rail = useRef<HTMLDivElement>(null);
    const lead = stories[0];
    function move(direction: number) {
        const track = rail.current;
        if (track)
            track.scrollBy({ left: direction * track.clientWidth * .8, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    }
    return <div className="news-spotlight news-layout-v2">
    <div className="news-front-row">
      <Link className="news-cover-story" href={`/actualites/${lead.slug}`}>
        <div className="news-cover-image"/><div className="news-cover-copy"><p className="eyebrow">Dernière publication / Supporters</p><h3>{lead.title}</h3><p>{lead.description}</p><span>Lire l’article <span aria-hidden="true">↗</span></span></div>
      </Link>
      <div className="news-side-list" aria-label="Trois autres actualités">
        {stories.slice(1, 4).map((story, index) => <Link href={`/actualites/${story.slug}`} key={story.slug} className="news-side-story"><div className={`editorial-photo ${story.image} side-story-image`}/><div><p className="category">{story.category}</p><h3>{story.title}</h3><span className="small muted">0{index + 2} / Lire ↗</span></div></Link>)}
      </div>
    </div>
    <div className="news-rail-heading"><p>Le fil du club</p><div className="rail-buttons"><button type="button" aria-controls="news-rail" aria-label="Défiler vers les articles précédents" onClick={() => move(-1)}>←</button><button type="button" aria-controls="news-rail" aria-label="Défiler vers les articles suivants" onClick={() => move(1)}>→</button></div></div>
    <div className="news-rail small-news-rail" id="news-rail" ref={rail} role="region" aria-label="Autres articles à faire défiler" tabIndex={0}>
      {stories.slice(4).map(story => <Link className="rail-story" href={`/actualites/${story.slug}`} key={story.slug}><div className={`editorial-photo ${story.image} rail-photo`}/><div className="card-body"><p className="category">{story.category}</p><h3>{story.title}</h3><span className="small muted">Lire le récit ↗</span></div></Link>)}
    </div>
  </div>;
}
