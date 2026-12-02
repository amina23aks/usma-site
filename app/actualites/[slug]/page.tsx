import Link from "next/link";
import Image from "next/image";
import { getArticleMedia } from "@/lib/article-media";
import { notFound } from "next/navigation";
import { stories } from "@/lib/demo-content";
import { StoryCard } from "@/components/editorial";
export function generateStaticParams() {
  return stories.map((story) => ({ slug: story.slug }));
}
export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const story = stories.find((item) => item.slug === slug);
  if (!story) notFound();
  const media = getArticleMedia(story.image);
  const portrait = media.image.height > media.image.width;
  return (
    <main id="main" className="wrap page-content">
      <div className="breadcrumbs">
        <Link href="/">Accueil</Link>
        <span>/</span>
        <Link href="/actualites">Actualités</Link>
        <span>/</span>
        <span>{story.category}</span>
      </div>
      <article className={`article-split ${portrait ? "article-portrait" : "article-landscape"}`} data-image-orientation={portrait ? "portrait" : "landscape"}>
        <figure className="article-visual">
          <div className="article-image-frame">
            <Image className="article-photo" src={media.image} alt={media.alt} sizes={portrait ? "(max-width: 760px) 100vw, 45vw" : "(max-width: 1000px) 100vw, 1100px"} preload />
            <span className="article-image-mark" aria-hidden="true">ROUGE / NOIR</span>
          </div>
          <figcaption>Image générée pour ce prototype. Récit fictif.</figcaption>
        </figure>
        <div className="article-copy">
          <p className="category">{story.category}</p>
          <h1>{story.title}</h1>
          <p className="small muted">{story.date}</p>
          <p className="article-intro">{story.description}</p>
          {story.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          <blockquote>Les couleurs se portent.<br />La passion se transmet.</blockquote>
        </div>
      </article>
      <section className="section">
        <h2>À lire aussi.</h2>
        <div className="archive-grid">
          {stories
            .filter((item) => item.slug !== slug)
            .slice(0, 3)
            .map((item) => (
              <StoryCard key={item.slug} story={item} />
            ))}
        </div>
      </section>
    </main>
  );
}
