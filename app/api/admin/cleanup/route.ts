import { connection } from 'next/server';
import { authorizeNewsRequest, refreshNews } from '@/lib/news/api';
import { refreshMatches } from '@/lib/matches/api';
import { refreshPlayers } from '@/lib/players/api';
import { privateJson, readJson, newsError } from '@/lib/news/http';
import { reviewCleanup, applyCleanup } from '@/lib/news/cleanup-admin';
export async function GET(request:Request){await connection();try{return privateJson(await reviewCleanup(await authorizeNewsRequest(request)));}catch(error){return newsError(error);}}
export async function POST(request:Request){try{const identity=await authorizeNewsRequest(request,true);const result=await applyCleanup(identity,await readJson(request));refreshNews();refreshMatches();refreshPlayers();return privateJson(result);}catch(error){return newsError(error);}}
