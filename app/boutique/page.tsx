import ProductShowcase from "@/components/product-showcase";
export const metadata = { title: "Collection supporter · USM Alger" };
export default function ShopPage() {
    return <main id="main" className="wrap page-content"><header className="shop-heading"><div><p className="eyebrow red">La collection supporter</p><h1>Le rouge<br />vous va bien.</h1></div><p>Quatre façons de porter les couleurs. Maillots, veste et écharpe : une collection de présentation, imaginée pour les supporters. La vente n’est pas encore disponible.</p></header><ProductShowcase detailed/><div className="shop-signature"><span>ROUGE.</span><span>NOIR.</span><p>Les couleurs se portent.<br />La passion se transmet.</p></div></main>;
}
