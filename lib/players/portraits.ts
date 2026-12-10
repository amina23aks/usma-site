import { editorialPhotos } from '../editorial-photos';
import type { NewsPhoto } from '../media/types';
import { lfpSquadSnapshot } from './lfp-snapshot';
const normalize = (name:string) => name.normalize('NFD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]/gu,'').toLowerCase();
// Match the reviewed LFP identity, never guess from a filename or an arbitrary name.
// An owner's READY Cloudinary photo takes precedence in the public DTO.
export function reviewedPlayerPortrait(sourceKey: string|null, sourceUrl:string|null, name:string): NewsPhoto|null {
  const player=lfpSquadSnapshot.find(p=>sourceKey===`lfp:${p.sourceId}`&&sourceUrl===`https://www.lfp.dz/fr/player/${p.sourceId}`&&normalize(name)===normalize(p.name));
  if(!player)return null;
  const asset=editorialPhotos.find(p=>p.key===`player-${player.sourceId}`);
  return asset?.usmaKit?{src:asset.src,width:asset.width,height:asset.height,alt:`${name}, avec l’USM Alger`,managed:false,position:asset.display.position,zoom:asset.display.zoom}:null;
}
