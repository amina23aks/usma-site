import 'server-only';
import { z } from 'zod';
import type { AdminIdentity } from '../auth/policy';
import { getDatabaseClient } from '../database/client';
import { assertAdmin } from '../news/admin';
import { NewsHttpError } from '../news/http';
import { mediaDto } from '../media/admin';
import { isManagedImageUrl } from '../media/urls';
import { clubSearchKey, findClub, searchClubs } from './catalogue';
import type { ClubListing, ManagedClub } from './types';
import type { Prisma } from '../../generated/prisma/client';
const text=z.string().trim().transform(s=>s.normalize("NFC").replace(/\s+/g," ")).pipe(z.string().min(2).max(100)).refine(s=>!/[\x00-\x1f\x7f]/.test(s)&&clubSearchKey(s).length>0);
export const clubInput=z.object({name:text,code:z.string().trim().min(1).max(12).regex(/^[A-Za-z0-9]+$/),logoAssetId:z.uuid().nullable()}).strict();
export const clubCommand=z.discriminatedUnion('action',[
 z.object({action:z.literal('create'),club:clubInput}).strict(),
 z.object({action:z.literal('save'),id:z.uuid(),updatedAt:z.iso.datetime(),club:clubInput}).strict(),
]);
type Row=Prisma.OpponentClubGetPayload<{include:{logoAsset:true}}>;
function dto(row:Row):ManagedClub {const photo=row.logoAsset?.state==='READY'&&row.logoAsset.sourceUrl&&isManagedImageUrl(row.logoAsset.sourceUrl)?mediaDto(row.logoAsset):null;return {id:row.id,name:row.name,code:row.code,division:'Club ajouté',logo:photo?.src,photo,logoAssetId:row.logoAssetId,updatedAt:row.updatedAt.toISOString()};}
export async function listOpponentClubs(identity:AdminIdentity|null):Promise<ClubListing>{
 assertAdmin(identity);const bundled=searchClubs('');
 try{const rows=await getDatabaseClient().opponentClub.findMany({include:{logoAsset:true},orderBy:{name:'asc'},take:100});const custom=rows.map(dto);return {ready:true,clubs:[...bundled,...custom],custom};}
 catch{return {ready:false,clubs:bundled,custom:[]};}
}
export async function saveOpponentClub(identity:AdminIdentity|null,input:unknown){
 assertAdmin(identity);const parsed=clubCommand.safeParse(input);if(!parsed.success)throw new NewsHttpError(422,'Vérifiez le nom, le sigle et le logo du club.');
 const command=parsed.data,club=command.club;
 if(findClub(club.name)||findClub(club.code))throw new NewsHttpError(409,'Ce club ou ce sigle existe déjà dans le catalogue intégré. Choisissez-le dans la liste.');
 const db=getDatabaseClient();
 try{return await db.$transaction(async tx=>{
   let logo:string|null=null;
   if(club.logoAssetId){const asset=await tx.mediaAsset.findUnique({where:{id:club.logoAssetId}});if(!asset||asset.state!=='READY'||!asset.sourceUrl||!isManagedImageUrl(asset.sourceUrl)||!asset.bytes||asset.bytes>1024*1024||!asset.width||!asset.height||asset.width>1024||asset.height>1024)throw new NewsHttpError(422,'Importez un logo vérifié de 1024 px et 1 Mo maximum.');logo=asset.sourceUrl;}
   let previousName=club.name;
   if(command.action==='save'){const previous=await tx.opponentClub.findUnique({where:{id:command.id}});if(!previous||previous.updatedAt.toISOString()!==command.updatedAt)throw new NewsHttpError(409,'Ce club a changé. Actualisez avant de modifier.');previousName=previous.name;}
   else if(await tx.opponentClub.count()>=100)throw new NewsHttpError(422,'La limite de 100 clubs ajoutés est atteinte. Réutilisez un club existant.');
   const conflict=await tx.opponentClub.findFirst({where:{OR:[{nameKey:{in:[clubSearchKey(club.name),club.code.toLowerCase()]}},{code:{in:[club.code.toUpperCase(),clubSearchKey(club.name).toUpperCase()]}}],...(command.action==='save'?{id:{not:command.id}}:{})}});if(conflict)throw new NewsHttpError(409,'Un club utilise déjà ce nom ou ce sigle.');
   const data={name:club.name,nameKey:clubSearchKey(club.name),code:club.code.toUpperCase(),logoAssetId:club.logoAssetId};
   const row=command.action==='create'?await tx.opponentClub.create({data,include:{logoAsset:true}}):await tx.opponentClub.update({where:{id:command.id},data:{...data,updatedAt:new Date(Math.max(Date.now(),new Date(command.updatedAt).getTime()+1))},include:{logoAsset:true}});
   await tx.$executeRaw`UPDATE matches SET opponent=${club.name}, opponent_logo_url=${logo}, updated_at=GREATEST(clock_timestamp(), updated_at + interval '1 millisecond') WHERE opponent=${previousName}`;
   return dto(row);
 },{isolationLevel:'Serializable',maxWait:5000,timeout:15000});}
 catch(error){if(error&&typeof error==='object'&&'code'in error&&error.code==='P2002')throw new NewsHttpError(409,'Un club utilise déjà ce nom.');throw error;}
}
export async function opponentFields(name:string){
 const bundled=findClub(name);if(bundled?.id==='dz-673')throw new NewsHttpError(422,'Choisissez un adversaire différent de l’USMA.');
 if(bundled)return {opponent:bundled.name,opponentLogoUrl:bundled.logo};
 try{
   const db=getDatabaseClient();
   // The catalogue is optional during rollout. Probe access without querying an
   // absent/inaccessible table, so existing free-text fixtures remain editable.
   const [access]=await db.$queryRaw<Array<{ready:boolean|null}>>`SELECT has_table_privilege(current_user, to_regclass('public.opponent_clubs'), 'SELECT') AS ready`;
   if(!access?.ready)return {opponent:name,opponentLogoUrl:null};
   const custom=await db.opponentClub.findFirst({where:{OR:[{nameKey:clubSearchKey(name)},{code:clubSearchKey(name).toUpperCase()}]},include:{logoAsset:true}});if(custom){const result=dto(custom);return {opponent:result.name,opponentLogoUrl:result.logo??null};}}
 catch(error){if(!error||typeof error!=='object'||!('code'in error)||!['P2021','P2022','P1010'].includes(String(error.code)))throw error;}
 return {opponent:name,opponentLogoUrl:null};
}
