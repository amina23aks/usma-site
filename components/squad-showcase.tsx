"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { squad } from "@/lib/demo-content";
const portraitPositions = ["32%", "58%", "87%", "100%"];
export default function SquadShowcase({ compact = false }: {
    compact?: boolean;
}) {
    const [group, setGroup] = useState("Tous");
    if (compact)
        return <div className="team-editorial"><div className="team-editorial-image"><Image src="/images/team-tunnel.webp" alt="Un collectif de joueurs fictifs en rouge et noir, illustration" fill sizes="(max-width: 800px) 100vw, 60vw"/><span>ENSEMBLE.</span></div><div className="team-editorial-copy"><p className="eyebrow">La force du collectif</p><h3>Des caractères.<br />Une même couleur.</h3><p>Sur le terrain, chaque rôle compte. Découvrez les visages du groupe.</p><div className="team-roster-mini">{squad.map(player => <Link key={player.slug} href={`/equipe/${player.slug}`}><span>{player.number.padStart(2, "0")}</span><strong>{player.name}</strong><small>{player.position}</small><span aria-hidden="true">↗</span></Link>)}</div><Link href="/equipe" className="text-link">Explorer l’effectif ↗</Link></div></div>;
    return <>
    <div className="squad-toolbar"><p>Le collectif <span className="muted">/ {squad.length} profils illustratifs</span></p><div className="filter-row" role="group" aria-label="Postes des joueurs">{["Tous", "Gardiens", "Défenseurs", "Milieux", "Attaquants"].map(value => <button className="filter-button" type="button" key={value} aria-pressed={group === value} onClick={() => setGroup(value)}>{value}</button>)}</div></div>
    <div className="squad-gallery">{squad.map((player, index) => (group === "Tous" || player.group === group) && <Link className="squad-editorial-card" href={`/equipe/${player.slug}`} key={player.slug}><div className="squad-portrait"><Image src="/images/team-tunnel.webp" alt="Portrait illustratif d’un joueur fictif" fill style={{ objectPosition: portraitPositions[index] }} sizes="(max-width: 600px) 50vw, 25vw"/><span className="squad-back-number" aria-hidden="true">{player.number.padStart(2, "0")}</span></div><div className="squad-card-caption"><span>{player.position}</span><h2>{player.name}</h2><span aria-hidden="true">↗</span></div></Link>)}</div>
    <p className="squad-visual-note">Les noms et visages sont illustratifs. L’effectif validé par le club remplacera ces profils.</p>
  </>;
}
