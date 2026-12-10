import Link from 'next/link';
import { Suspense } from 'react';
import { publicSquad } from '@/lib/players/public';
import { playerGroups,playerPosition,positionLabels } from '@/lib/players/types';
import PlayerPortrait from './player-portrait';
import SquadCarousel from './squad-carousel';
async function LiveSquad({compact=false,searchParams}:{compact?:boolean;searchParams?:Promise<{poste?:string;page?:string}>}) {
 const params=await searchParams,position=playerPosition(params?.poste),requested=Number(params?.page??1),page=Number.isSafeInteger(requested)&&requested>0&&requested<=10000?requested:1;
 const result=await publicSquad(page,position,compact),pages=Math.max(1,Math.ceil(result.total/12));
 return <>{!compact&&<div className="squad-live-toolbar"><p>{result.total} joueur(s) publié(s)</p><nav className="squad-position-filters" aria-label="Postes des joueurs">{playerGroups.map(g=><Link key={g.value} href={g.value?`/equipe?poste=${g.value}`:'/equipe'} prefetch={false} aria-current={(position??'')===g.value?'page':undefined}>{g.label}</Link>)}</nav></div>}
 {!result.players.length?<p className="squad-live-empty">{result.failed?'L’effectif est temporairement indisponible. Réessayez dans un instant.':'Les fiches publiées par le club apparaîtront ici.'}</p>:compact?(result.players.some(player=>player.photo)?<SquadCarousel players={result.players.filter(player=>player.photo).slice(0,12)}/>:<p className="squad-live-empty">Les portraits de l’équipe seront bientôt disponibles.</p>):<div className="squad-live-grid">{result.players.map(p=><Link key={p.slug} className="squad-live-card" href={`/equipe/${p.slug}`} prefetch={false}><PlayerPortrait photo={p.photo} name={p.name} number={p.shirtNumber}/><div className="squad-live-caption"><p>{p.role||positionLabels[p.position]}{p.demo?' · Profil fictif':''}</p><h2>{p.name}</h2><span className="squad-card-number">{p.shirtNumber??'—'}</span><span className="squad-card-arrow" aria-hidden="true">↗</span></div></Link>)}</div>}
 {!compact&&pages>1&&<nav className="pagination" aria-label="Pages de l’effectif">{page>1&&<Link className="match-calendar-link" href={`/equipe?page=${page-1}${position?`&poste=${position}`:''}`} prefetch={false}>Précédent</Link>}<span>Page {page} / {pages}</span>{page<pages&&<Link className="match-calendar-link" href={`/equipe?page=${page+1}${position?`&poste=${position}`:''}`} prefetch={false}>Suivant</Link>}</nav>}
 {!compact&&<p className="squad-data-note">Retrouvez les fiches, les postes et les numéros de l’effectif publié par le club.</p>}</>;
}
export default function SquadShowcase(props:{compact?:boolean;searchParams?:Promise<{poste?:string;page?:string}>}) {return <Suspense fallback={<p role="status">Chargement de l’effectif…</p>}><LiveSquad {...props}/></Suspense>;}
