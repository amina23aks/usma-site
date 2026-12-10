import Link from "next/link";
import type { PublicStory } from "@/lib/news/public";
import { StoryCard } from "./editorial";
function pageUrl(page: number, category?: string) {
  const query = new URLSearchParams();
  if (category) query.set("categorie", category);
  if (page > 1) query.set("page", String(page));
  return `/actualites${query.size ? `?${query}` : ""}`;
}
export default function NewsArchive({
  items,
  total,
  page,
  category,
  categories,
  failed,
  source,
}: {
  items: PublicStory[];
  total: number;
  page: number;
  category?: string;
  categories: string[];
  failed: boolean;
  source: "database" | "demo";
}) {
  const pages = Math.max(1, Math.ceil(total / 12));
  return (
    <>
      <nav className="filter-row news-category-filters" aria-label="Catégories d’actualités">
        {["Tous", ...categories].map((item) => (
          <Link
            key={item}
            className="filter-button"
            href={pageUrl(1, item === "Tous" ? undefined : item)}
            aria-current={(category ?? "Tous") === item ? "page" : undefined}
            prefetch={false}
          >
            {item}
          </Link>
        ))}
      </nav>
      {failed ? (
        <p className="news-empty" role="status">
          Les actualités sont temporairement indisponibles. Réessayez dans un
          instant.
        </p>
      ) : !items.length ? (
        <p className="news-empty">
          Aucun article publié sur cette page.{" "}
          <Link href="/actualites">Voir toutes les actualités ↗</Link>
        </p>
      ) : (
        <div className="archive-grid">
          {items.map((story) => (
            <StoryCard key={story.slug} story={story} />
          ))}
        </div>
      )}
      {!failed && (
        <>
          <p className="small muted result-count">
            {total} article{total > 1 ? "s" : ""} publié{total > 1 ? "s" : ""}
            {source === "demo" ? " · Maquette sans base configurée" : ""}
          </p>
          {pages > 1 && (
            <nav className="pagination" aria-label="Pages d’actualités">
              {page > 1 && (
                <Link
                  className="button outline"
                  href={pageUrl(page - 1, category)}
                  prefetch={false}
                >
                  Précédent
                </Link>
              )}
              <span>
                Page {page} / {pages}
              </span>
              {page < pages && (
                <Link
                  className="button outline"
                  href={pageUrl(page + 1, category)}
                  prefetch={false}
                >
                  Suivant
                </Link>
              )}
            </nav>
          )}
        </>
      )}
    </>
  );
}
