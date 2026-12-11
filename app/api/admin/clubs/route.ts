import { connection } from 'next/server';
import { revalidatePath } from 'next/cache';
import { authorizeNewsRequest } from '@/lib/news/api';
import { refreshMatches } from '@/lib/matches/api';
import { privateJson,readJson,newsError } from '@/lib/news/http';
import { listOpponentClubs,saveOpponentClub } from '@/lib/clubs/admin';
export async function GET(request:Request){await connection();try{return privateJson(await listOpponentClubs(await authorizeNewsRequest(request)));}catch(error){return newsError(error);}}
export async function POST(request:Request){try{const identity=await authorizeNewsRequest(request,true);const club=await saveOpponentClub(identity,await readJson(request));refreshMatches();revalidatePath('/admin/adversaires');return privateJson({club});}catch(error){return newsError(error);}}
