import { connection } from 'next/server';
import { readAdminPlayer,updateAdminPlayer } from '@/lib/players/admin';
import { authorizePlayerRequest,playerError,refreshPlayers } from '@/lib/players/api';
import { privateJson,readJson } from '@/lib/news/http';
type Context={params:Promise<{id:string}>};
export async function GET(request:Request,context:Context){await connection();try{return privateJson({player:await readAdminPlayer(await authorizePlayerRequest(request),(await context.params).id)});}catch(error){return playerError(error);}}
export async function PATCH(request:Request,context:Context){try{const identity=await authorizePlayerRequest(request,true);const player=await updateAdminPlayer(identity,(await context.params).id,await readJson(request));refreshPlayers();return privateJson({player});}catch(error){return playerError(error);}}
