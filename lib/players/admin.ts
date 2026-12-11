import 'server-only';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { getDatabaseClient } from '../database/client';
import { assertAdmin } from '../news/admin';
import { NewsHttpError } from '../news/http';
import { mediaDto } from '../media/admin';
import { isManagedImageUrl } from '../media/urls';
import type { AdminIdentity } from '../auth/policy';
import type { Prisma } from '../../generated/prisma/client';
import { reviewedPlayerPortrait } from './portraits';
import { lfpSquadSnapshot } from './lfp-snapshot';
import { playerCreate, playerInput, playerSlug, playerUpdate, playerValidationMessage } from './validation';
import { playerPosition, type AdminPlayer, type PlayerInput, type PlayerPage } from './types';
type Row=Prisma.PlayerGetPayload<{include:{photoAsset:true}}>;
export function playerDto(row:Row):AdminPlayer {
 return {portrait:reviewedPlayerPortrait(row.sourceKey,row.sourceUrl,row.name),id:row.id,slug:row.slug,name:row.name,position:row.position,role:row.role,shirtNumber:row.shirtNumber,nationality:row.nationality,biography:row.biography,season:row.season,status:row.status,photoAssetId:row.photoAssetId,photo:row.photoAsset?.state==='READY'&&row.photoAsset.sourceUrl&&isManagedImageUrl(row.photoAsset.sourceUrl)?mediaDto(row.photoAsset):null,updatedAt:row.updatedAt.toISOString(),sourceUrl:row.sourceUrl,sourceCheckedAt:row.sourceCheckedAt?.toISOString()??null};
}
function inputFields(input:PlayerInput) { return {name:input.name,position:input.position,role:input.role,shirtNumber:input.shirtNumber,nationality:input.nationality,biography:input.biography,season:input.season,photoAssetId:input.photoAssetId}; }
async function assertPhoto(id:string|null) {
 if(!id)return;
 const asset=await getDatabaseClient().mediaAsset.findUnique({where:{id}});
 if(!asset||asset.state!=='READY'||!asset.sourceUrl||!isManagedImageUrl(asset.sourceUrl))throw new NewsHttpError(422,'Importez et vérifiez le portrait avant d’enregistrer.');
 mediaDto(asset);
}
export async function listAdminPlayers(identity:AdminIdentity|null,page=1,position?:string,query='',view='active'):Promise<PlayerPage> {
 assertAdmin(identity);const currentPage=Number.isSafeInteger(page)&&page>0&&page<=10000?page:1;
 const status = view==='published'?'PUBLISHED' as const:view==='drafts'?'DRAFT' as const:view==='archived'?'ARCHIVED' as const:{not:'ARCHIVED' as const};
 const where={status,position:playerPosition(position),...(query.trim()?{name:{contains:query.trim().slice(0,80),mode:'insensitive' as const}}:{})};const db=getDatabaseClient();
 const [rows,total]=await Promise.all([db.player.findMany({where,include:{photoAsset:true},orderBy:[{updatedAt:'desc'},{id:'asc'}],skip:(currentPage-1)*12,take:12}),db.player.count({where})]);
 return {players:rows.map(playerDto),total,page:currentPage,pages:Math.max(1,Math.ceil(total/12))};
}
export async function readAdminPlayer(identity:AdminIdentity|null,id:string) {
 assertAdmin(identity);if(!z.uuid().safeParse(id).success)throw new NewsHttpError(400,'Identifiant invalide.');
 const row=await getDatabaseClient().player.findUnique({where:{id},include:{photoAsset:true}});if(!row)throw new NewsHttpError(404,'Joueur introuvable.');return playerDto(row);
}
export async function createAdminPlayer(identity:AdminIdentity|null,input:unknown) {
 assertAdmin(identity);const parsed=playerCreate.safeParse(input);if(!parsed.success)throw new NewsHttpError(422,playerValidationMessage(parsed.error));
 const db=getDatabaseClient();
 if(parsed.data.action==='import-lfp'){
  const existing=await db.player.findMany({select:{name:true,sourceKey:true}}),key=(s:string)=>s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
  const names=new Set(existing.map(p=>key(p.name))),ids=new Set(existing.map(p=>p.sourceKey));
  const records=lfpSquadSnapshot.filter(p=>!ids.has(`lfp:${p.sourceId}`)&&!names.has(key(p.name)));
  const result=await db.player.createMany({skipDuplicates:true,data:records.map(p=>({name:p.name,position:p.position,role:p.role,shirtNumber:p.shirtNumber,nationality:p.nationality,biography:'',season:'2026/2027',status:'DRAFT' as const,slug:`${playerSlug(p.name)}-${p.sourceId}`,sourceKey:`lfp:${p.sourceId}`,sourceUrl:`https://www.lfp.dz/fr/player/${p.sourceId}`,sourceCheckedAt:new Date('2026-12-08T00:00:00Z')}))});
  return {created:result.count,skipped:lfpSquadSnapshot.length-result.count};
 }
 const data=parsed.data.player;await assertPhoto(data.photoAssetId);
 const row=await db.player.create({data:{...inputFields(data),slug:`${playerSlug(data.name)}-${randomUUID().slice(0,8)}`,status:'DRAFT'},include:{photoAsset:true}});return {player:playerDto(row)};
}
export async function updateAdminPlayer(identity:AdminIdentity|null,id:string,input:unknown) {
 const current=await readAdminPlayer(identity,id),parsed=playerUpdate.safeParse(input);if(!parsed.success)throw new NewsHttpError(422,playerValidationMessage(parsed.error));
 const command=parsed.data;let data:Prisma.PlayerUpdateManyMutationInput;
 if(command.action==='save'){await assertPhoto(command.player.photoAssetId);data=inputFields(command.player);}
 else if(command.action==='publish'){
  const valid=playerInput.safeParse(inputFields(current));if(!valid.success)throw new NewsHttpError(422,'Complétez la fiche avant publication.');await assertPhoto(current.photoAssetId);data={status:'PUBLISHED'};
 }else data={status:command.action==='archive'?'ARCHIVED':'DRAFT'};
 const result=await getDatabaseClient().player.updateMany({where:{id,updatedAt:new Date(command.updatedAt)},data:{...data,updatedAt:new Date(Math.max(Date.now(),new Date(current.updatedAt).getTime()+1))}});
 if(result.count!==1)throw new NewsHttpError(409,'Cette fiche a changé dans une autre fenêtre. Rechargez-la avant de modifier.');
 return readAdminPlayer(identity,id);
}
