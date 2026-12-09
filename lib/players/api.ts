import 'server-only';
import { getAdminIdentity } from '../auth/session';
import { enforceRateLimit } from '../auth/rate-limit';
import { assertAdmin } from '../news/admin';
import { assertSameOrigin,NewsHttpError,newsError,privateJson } from '../news/http';
import { revalidatePath } from 'next/cache';
export async function authorizePlayerRequest(request:Request,write=false){const identity=await getAdminIdentity();assertAdmin(identity);if(!identity)throw new NewsHttpError(401,'Connectez-vous.');if(write){assertSameOrigin(request);await enforceRateLimit('player-write',identity.subject,60,60);}return identity;}
export function refreshPlayers(){revalidatePath('/');revalidatePath('/equipe');revalidatePath('/equipe/[slug]','page');revalidatePath('/admin/equipe');}
export function playerError(error:unknown){if(error&&typeof error==='object'&&'code'in error){if(error.code==='P2002')return privateJson({error:'Une fiche utilise déjà ce lien ou cet identifiant. Actualisez puis réessayez.'},409);if(error.code==='P2003')return privateJson({error:'Le portrait n’est plus disponible. Sélectionnez une photo vérifiée.'},409);}return newsError(error);}
