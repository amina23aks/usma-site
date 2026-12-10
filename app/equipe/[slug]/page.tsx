import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { publicPlayerBySlug } from '@/lib/players/public';
import { positionLabels } from '@/lib/players/types';
import PlayerPortrait from '@/components/player-portrait';
export const instant=false;
export const metadata={title:'Joueur · USM Alger · Démo'};
async function Player({params}:{params:Promise<{slug:string}>}) {
 const player=await publicPlayerBySlug((await params).slug);if(!player)notFound();
 return <><Link className="match-back-link" href="/equipe" prefetch={false}>← Tout l’effectif</Link><article className="player-profile"><PlayerPortrait photo={player.photo} name={player.name} number={player.shirtNumber} sizes="(max-width:600px) calc(100vw - 40px), (max-width:1000px) 40vw, 480px" preload/><div className="player-profile-copy"><p className="eyebrow red">Équipe première{player.demo?' · Profil fictif':''}</p><h1>{player.name}</h1><p className="player-profile-role">{player.role||positionLabels[player.position]}</p><dl className="player-profile-facts"><div><dt>Numéro</dt><dd>{player.shirtNumber??'À confirmer'}</dd></div><div><dt>Nationalité</dt><dd>{player.nationality||'À confirmer'}</dd></div><div><dt>Saison de la fiche</dt><dd>{player.season}</dd></div></dl>{player.biography?player.biography.split(/\n\s*\n/).filter(Boolean).map((text,i)=><p className="player-biography" key={i}>{text}</p>):<p className="player-biography muted">La présentation du joueur sera complétée par le club.</p>}{player.photo?.src.startsWith('/images/editorial/player-')&&<p className="player-source-note"><Link href={`/credits-photos#${player.photo.src.split('/').pop()?.replace('.webp','')}`}>Photo d’archive du joueur · auteur, date et licence ↗</Link></p>}{player.sourceUrl&&<p className="player-source-note">Fiche initiale : <a href={player.sourceUrl} target="_blank" rel="noreferrer">LFP ↗</a>{player.sourceCheckedAt?` · consultée le ${new Intl.DateTimeFormat('fr-DZ',{dateStyle:'long',timeZone:'Africa/Algiers'}).format(new Date(player.sourceCheckedAt))}`:''}. Les informations peuvent être actualisées par l’administration.</p>}</div></article></>;
}
export default function PlayerPage(props:{params:Promise<{slug:string}>}){return <main id="main" className="wrap page-content player-detail-page"><Suspense fallback={<p role="status">Chargement du joueur…</p>}><Player {...props}/></Suspense></main>;}
