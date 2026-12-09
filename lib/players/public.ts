import 'server-only';
import { reviewedPlayerPortrait } from './portraits';
import { connection } from 'next/server';
import { getDatabaseClient } from '../database/client';
import { DatabaseConfigurationError,readDatabaseConfig } from '../database/config';
import { squad } from '../demo-content';
import { isManagedImageUrl } from '../media/urls';
import type { Prisma } from '../../generated/prisma/client';
import { playerPosition, type PublicPlayer, type PlayerPosition } from './types';
type Row=Prisma.PlayerGetPayload<{include:{photoAsset:true}}>;
function configured(){try{readDatabaseConfig();return true;}catch(error){if(error instanceof DatabaseConfigurationError&&error.kind==='missing'&&!process.env.DATABASE_URL)return false;throw error;}}
function dto(row:Row):PublicPlayer {const a=row.photoAsset;return {slug:row.slug,name:row.name,position:row.position,role:row.role,shirtNumber:row.shirtNumber,nationality:row.nationality,biography:row.biography,season:row.season,sourceUrl:row.sourceUrl&&/^https:\/\/www\.lfp\.dz\/fr\/player\/\d+$/.test(row.sourceUrl)?row.sourceUrl:null,sourceCheckedAt:row.sourceCheckedAt?.toISOString()??null,photo:a?.state==='READY'&&a.sourceUrl&&a.width&&a.height&&isManagedImageUrl(a.sourceUrl)?{src:a.sourceUrl,width:a.width,height:a.height,alt:`Portrait de ${row.name}`,managed:true}:reviewedPlayerPortrait(row.sourceKey,row.sourceUrl,row.name)};}
export function demoPlayers():PublicPlayer[]{const positions:Record<string,PlayerPosition>={Gardiens:'GOALKEEPER',Défenseurs:'DEFENDER',Milieux:'MIDFIELDER',Attaquants:'FORWARD'};return squad.map(p=>({slug:p.slug,name:p.name,position:positions[p.group]??'MIDFIELDER',role:p.position,shirtNumber:Number(p.number)||null,nationality:'',biography:'Profil fictif de présentation.',season:'2026/2027',photo:null,sourceUrl:null,sourceCheckedAt:null,demo:true}));}
export async function publicSquad(page=1,requestedPosition?:string,compact=false){await connection();const position=playerPosition(requestedPosition),take=compact?28:12;
 try{if(!configured()){const rows=demoPlayers().filter(p=>!position||p.position===position);return {players:rows.slice((page-1)*take,page*take),total:rows.length,failed:false};}
 const where={status:'PUBLISHED' as const,position};const [rows,total]=await Promise.all([getDatabaseClient().player.findMany({where,include:{photoAsset:true},orderBy:[{position:'asc'},{shirtNumber:{sort:'asc',nulls:'last'}},{name:'asc'},{id:'asc'}],take,skip:(page-1)*take}),getDatabaseClient().player.count({where})]);return {players:rows.map(dto),total,failed:false};
 }catch{return {players:[],total:0,failed:true};}}
export async function publicPlayerBySlug(slug:string){await connection();if(!configured())return demoPlayers().find(p=>p.slug===slug)??null;const row=await getDatabaseClient().player.findFirst({where:{slug,status:'PUBLISHED'},include:{photoAsset:true}});return row?dto(row):null;}
