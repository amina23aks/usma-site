import Image from "next/image";
import SquadShowcase from "@/components/squad-showcase";
export const metadata = { title: "Équipe première · USM Alger" };
export default function SquadPage() {
    return <main id="main"><section className="squad-campaign"><Image src="/images/team-tunnel.webp" alt="Joueurs fictifs réunis dans le tunnel, image de présentation" fill preload sizes="100vw"/><div className="wrap squad-campaign-copy"><p className="eyebrow">Le collectif rouge & noir</p><h1>Unis par<br />le maillot.</h1></div><span className="campaign-label">Visuel illustratif</span></section><section className="wrap section"><SquadShowcase /></section></main>;
}
