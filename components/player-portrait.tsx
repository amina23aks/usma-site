import NewsImage from './news-image';
import type { CSSProperties } from 'react';
import type { NewsPhoto } from '@/lib/media/types';
export default function PlayerPortrait({photo,name,number,preload=false,sizes="(max-width:600px) 50vw, (max-width:1000px) 33vw, 280px"}:{photo:NewsPhoto|null;name:string;number:number|null;preload?:boolean;sizes?:string}) {
 const style={"--portrait-position":photo?.position??"50% 20%","--portrait-scale":photo?.zoom??1} as CSSProperties;
 const initials=name.split(/\s+/).filter(Boolean).slice(0,2).map(part=>part[0]).join('');
 return <div className={`player-portrait${photo?' has-photo':''}`} style={style}>{photo?<NewsImage photo={photo} fill sizes={sizes} preload={preload}/>:<div className="player-name-placeholder"><span className="player-placeholder-club">USMA</span><strong aria-hidden="true">{initials}</strong><span className="player-portrait-label">Portrait à venir</span></div>}<span className="sr-only">{photo?'':`Portrait de ${name} non renseigné. Numéro ${number??'à confirmer'}.`}</span></div>;
}
