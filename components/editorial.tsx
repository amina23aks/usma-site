import Link from "next/link";
import type { PublicStory } from "@/lib/news/public";
import { storyPhoto } from "@/lib/media/photo";
import NewsImage from "./news-image";
export function PageHeading({ title, description, label, }: {
    title: string;
    description: string;
    label?: string;
}) {
    return (<div className="page-heading">
      {label && <p className="eyebrow red">{label}</p>}
      <h1>{title}</h1>
      <p className="muted">{description}</p>
    </div>);
}
export function StoryCard({ story }: {
    story: PublicStory;
}) {
    return (<Link className="news-card archive-card" href={`/actualites/${story.slug}`} prefetch={false}>
      <div className="news-photo managed-news-frame"><NewsImage photo={storyPhoto(story)} fill sizes="(max-width: 600px) 100vw, (max-width: 1000px) 50vw, 33vw" /></div>
      <div className="card-body">
        <p className="category">{story.category}</p>
        <h2>{story.title}</h2>
        <p className="muted">{story.description}</p>
        <span className="small muted">{story.date}</span>
      </div>
    </Link>);
}
