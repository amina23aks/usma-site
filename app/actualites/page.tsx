import { Suspense } from "react";
import NewsArchive from "@/components/news-archive";
import { PageHeading } from "@/components/editorial";
import { publicNewsPage } from "@/lib/news/public";
import { categories } from "@/lib/news/validation";
export const metadata = { title: "Actualités · USM Alger · Démo" };
type Query = Promise<{ page?: string; categorie?: string }>;
async function Archive({ searchParams }: { searchParams: Query }) {
  const query = await searchParams;
  const requested = Number(query.page ?? 1);
  const page =
    Number.isSafeInteger(requested) && requested > 0 && requested <= 10000
      ? requested
      : 1;
  const category = categories.find((item) => item === query.categorie);
  return (
    <NewsArchive
      {...await publicNewsPage(page, category)}
      page={page}
      category={category}
    />
  );
}
export default function NewsPage(props: { searchParams: Query }) {
  return (
    <main id="main" className="wrap page-content">
      <PageHeading
        title="Au rythme du club."
        description="Le terrain, les tribunes et les histoires qui font battre Alger. Contenus de démonstration avant le lancement officiel."
      />
      <Suspense fallback={<p role="status">Chargement des actualités…</p>}>
        <Archive {...props} />
      </Suspense>
    </main>
  );
}
