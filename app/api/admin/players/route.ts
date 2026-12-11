import { connection } from 'next/server';
import { createAdminPlayer,listAdminPlayers } from '@/lib/players/admin';
import { authorizePlayerRequest,playerError,refreshPlayers } from '@/lib/players/api';
import { privateJson,readJson } from '@/lib/news/http';
export async function GET(request:Request){await connection();try{const identity=await authorizePlayerRequest(request),p=new URL(request.url).searchParams;return privateJson(await listAdminPlayers(identity,Number(p.get('page')??1),p.get('position')??undefined,p.get('q')??'',p.get('view')??'active')); }catch(error){return playerError(error);}}
export async function POST(request:Request){try{const identity=await authorizePlayerRequest(request,true);const result=await createAdminPlayer(identity,await readJson(request));refreshPlayers();return privateJson(result,201);}catch(error){return playerError(error);}}
