import Image from "next/image";
import Link from "next/link";
export default function ProductShowcase({ detailed = false }: {
    detailed?: boolean;
}) {
    return <div className="kit-grid">{[
            { id: "domicile", name: "Le rouge originel", type: "Maillot domicile", image: "home", color: "#bc1730", description: "Rouge profond, bande noire et détails dorés. Une proposition graphique autour des couleurs du club." },
            { id: "exterieur", name: "Alger, en lumière", type: "Maillot extérieur", image: "away", color: "#eee7da", description: "Une base ivoire, de fines rayures et une touche de rouge. L’autre expression du même attachement." },
        ].map(kit => <article className="kit-card" id={`maillot-${kit.id}`} key={kit.id}>
    <div className="kit-image"><Image src={`/images/jersey-${kit.image}.webp`} alt={`${kit.type} USMA, création conceptuelle`} width={900} height={1125} sizes="(max-width: 600px) 100vw, 50vw"/><span className="kit-tag">Collection supporter</span></div>
    <div className="kit-caption"><div><p>{kit.type}</p><h3>{kit.name}</h3></div><span className="kit-swatch" style={{ backgroundColor: kit.color }} aria-label={`Couleur ${kit.id === "domicile" ? "rouge" : "ivoire"}`}/></div>
    {detailed ? <details className="kit-info"><summary>Découvrir le modèle <span aria-hidden="true">+</span></summary><p>{kit.description}</p><p className="small muted">Modèle de présentation généré, non officiel. Prix, tailles, stock et commande ne sont pas encore disponibles.</p></details> : <Link className="kit-link" href={`/boutique#maillot-${kit.id}`}>Voir le modèle ↗</Link>}
  </article>)}</div>;
}
