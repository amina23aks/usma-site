import Link from "next/link";
import { Suspense } from "react";
import { publicNewsSpotlight } from "@/lib/news/public";
import { newsAssets, type CoverKey } from "@/lib/news/assets";
async function LiveSpotlight() {
  const result = await publicNewsSpotlight();
  const [lead, ...supporting] = result.items;
  if (!lead)
    return (
      <p className="news-empty">
        {result.failed
          ? "Les actualités sont temporairement indisponibles."
          : "Les prochaines actualités publiées apparaîtront ici."}
      </p>
    );
  return (
    <div className="news-spotlight news-layout-v2">
      <div className="news-front-row">
        <Link
          className="news-cover-story"
          href={`/actualites/${lead.slug}`}
          prefetch={false}
        >
          <div
            className="news-cover-image"
            style={{
              backgroundImage: `url("${newsAssets[lead.image as CoverKey]?.src ?? newsAssets.crowd.src}")`,
            }}
          />
          <div className="news-cover-copy">
            <p className="eyebrow">Dernière publication / {lead.category}</p>
            <h3>{lead.title}</h3>
            <p>{lead.description}</p>
            <span>
              Lire l’article <span aria-hidden="true">↗</span>
            </span>
          </div>
        </Link>
        {supporting.length > 0 && (
          <div className="news-side-list" aria-label="Autres actualités">
            {supporting.map((story, index) => (
              <Link
                href={`/actualites/${story.slug}`}
                key={story.slug}
                className="news-side-story"
                prefetch={false}
              >
                <div
                  className={`editorial-photo ${story.image} side-story-image`}
                  role="img"
                  aria-label={`Illustration générée — ${story.category}`}
                />
                <div>
                  <p className="category">{story.category}</p>
                  <h3>{story.title}</h3>
                  <span className="small muted">0{index + 2} / Lire ↗</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
export default function NewsSpotlight() {
  return (
    <Suspense
      fallback={<p role="status">Chargement des dernières publications…</p>}
    >
      <LiveSpotlight />
    </Suspense>
  );
}
