import Image from "next/image";
import { partners } from "@/lib/club-content";
export default function PartnerStrip({ detailed = false }: {
    detailed?: boolean;
}) {
    return <div className={`sponsor-strip ${detailed ? "sponsors-detailed" : ""}`}>
    {partners.map(partner => <a className="sponsor-mark" href={partner.url} target="_blank" rel="noreferrer" key={partner.name} aria-label={`${partner.name}, site externe`}><Image src={partner.image} alt={partner.name} width={260} height={80} unoptimized/>{detailed && <span>{partner.role}</span>}</a>)}
  </div>;
}
