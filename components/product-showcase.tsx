import Image from "next/image";
import Link from "next/link";
const collection = [
  { id: "maillot-domicile", name: "Le rouge originel", type: "Maillot domicile", image: "jersey-home", color: "#bc1730", description: "Rouge profond, bande noire et détails dorés. Une proposition graphique autour des couleurs du club." },
  { id: "maillot-exterieur", name: "Alger, en lumière", type: "Maillot extérieur", image: "jersey-away", color: "#eee7da", description: "Une base ivoire, de fines rayures et une touche de rouge. L’autre expression du même attachement." },
  { id: "veste", name: "Après le coup de sifflet", type: "Veste de sortie", image: "training-jacket", color: "#242426", description: "Noir mat, col montant et liserés rouges. Une veste imaginée pour prolonger les couleurs au quotidien." },
  { id: "echarpe", name: "La voix des tribunes", type: "Écharpe supporter", image: "supporter-scarf", color: "#a8102b", description: "Maille rouge et noire, franges et écusson. Un accessoire imaginé pour les soirs de match." },
];
export default function ProductShowcase({ detailed = false }: { detailed?: boolean }) {
  return <div className="kit-grid">{collection.map((item, index) => <article className="kit-card" id={item.id} key={item.id}>
    <div className="kit-image">
      <Image src={`/images/${item.image}.webp`} alt={`${item.type} USMA, création conceptuelle non officielle`} width={720} height={900} sizes="(max-width: 760px) 45vw, (max-width: 1050px) 45vw, 23vw" />
      <span className="kit-number" aria-hidden="true">0{index + 1}</span>
      <span className="kit-image-arrow" aria-hidden="true">↗</span>
    </div>
    <div className="kit-caption"><div><p>{item.type}</p><h3>{item.name}</h3></div><span className="kit-swatch" style={{ backgroundColor: item.color }} aria-hidden="true" /></div>
    {detailed ? <details className="kit-info"><summary>Le détail du modèle <span aria-hidden="true">+</span></summary><p>{item.description}</p><p className="small muted">Création de présentation non officielle. Prix, tailles, stock et commande ne sont pas disponibles.</p></details> : <Link className="kit-link" href={`/boutique#${item.id}`}>Découvrir <span className="sr-only">{item.type}</span> ↗</Link>}
  </article>)}</div>;
}
