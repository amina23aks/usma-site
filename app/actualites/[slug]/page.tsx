import Link from "next/link";
import { Suspense } from "react";
import { storyPhoto } from "@/lib/media/photo";
import NewsImage from "@/components/news-image";
import { notFound } from "next/navigation";
import { publicStoryBySlug, publicNewsSpotlight } from "@/lib/news/public";
import { StoryCard } from "@/components/editorial";
// Unknown article slugs need the current URL before the shared header can render.
export const instant = false;
export const metadata = { title: "Actualité · USM Alger" };
async function Article({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const story = await publicStoryBySlug(slug);
  if (!story) notFound();
  const media = storyPhoto(story);
  const portrait = media.height > media.width;
  const related = (await publicNewsSpotlight()).items
    .filter((item) => item.slug !== slug)
    .slice(0, 3);
  return (
    <>
      <div className="breadcrumbs">
        <Link href="/">Accueil</Link>
        <span>/</span>
        <Link href="/actualites">Actualités</Link>
        <span>/</span>
        <span>{story.category}</span>
      </div>
      <article
        className={`article-split ${portrait ? "article-portrait" : "article-landscape"}`}
        data-image-orientation={portrait ? "portrait" : "landscape"}
      >
        <figure className="article-visual">
          <div className="article-image-frame">
            <NewsImage
              className="article-photo"
              photo={media}
              sizes={
                portrait
                  ? "(max-width: 760px) 100vw, 45vw"
                  : "(max-width: 1000px) 100vw, 1100px"
              }
              preload
            />
            <span className="article-image-mark" aria-hidden="true">
              ROUGE / NOIR
            </span>
          </div>
          <figcaption>
            {media.managed || story.image === "none" ? media.alt : "Illustration générée pour ce site de démonstration."}
          </figcaption>
        </figure>
        <div className="article-copy">
          <p className="category">{story.category}</p>
          <h1>{story.title}</h1>
          <p className="small muted">{story.date}</p>
          <p className="article-intro">{story.description}</p>
          {story.paragraphs.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
      </article>
      {related.length > 0 && (
        <section className="section">
          <h2>À lire aussi.</h2>
          <div className="archive-grid">
            {related.map((item) => (
              <StoryCard key={item.slug} story={item} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
export default function ArticlePage(props: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <main id="main" className="wrap page-content">
      <Suspense fallback={<p role="status">Chargement de l’article…</p>}>
        <Article {...props} />
      </Suspense>
    </main>
  );
}
