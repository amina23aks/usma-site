import ProductShowcase from "@/components/product-showcase";
export const metadata = { title: "Collection supporter · USM Alger" };
export default function ShopPage() {
    return <main id="main" className="wrap page-content"><header className="shop-heading"><div><p className="eyebrow red">La collection supporter</p><h1>Le rouge<br />vous va bien.</h1></div><p>Deux expressions du même attachement. Découvrez nos propositions de maillots ; la vente sera disponible dans une prochaine étape.</p></header><ProductShowcase detailed/><div className="shop-signature"><span>ROUGE.</span><span>NOIR.</span><p>Les couleurs se portent.<br />La passion se transmet.</p></div></main>;
}
