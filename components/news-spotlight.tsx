import Link from "next/link";
import { stories } from "@/lib/demo-content";
export default function NewsSpotlight() {
    const lead = stories[0];
    return <div className="news-spotlight news-layout-v2">
    <div className="news-front-row">
      <Link className="news-cover-story" href={`/actualites/${lead.slug}`}>
        <div className="news-cover-image"/><div className="news-cover-copy"><p className="eyebrow">Dernière publication / Supporters</p><h3>{lead.title}</h3><p>{lead.description}</p><span>Lire l’article <span aria-hidden="true">↗</span></span></div>
      </Link>
      <div className="news-side-list" aria-label="Trois autres actualités">
        {stories.slice(1, 4).map((story, index) => <Link href={`/actualites/${story.slug}`} key={story.slug} className="news-side-story"><div className={`editorial-photo ${story.image} side-story-image`}/><div><p className="category">{story.category}</p><h3>{story.title}</h3><span className="small muted">0{index + 2} / Lire ↗</span></div></Link>)}
      </div>
    </div>
  </div>;
}
