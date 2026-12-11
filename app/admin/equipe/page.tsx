import { Suspense } from 'react';
import '../admin.css';
import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import { getAdminIdentity } from '@/lib/auth/session';
import { listAdminPlayers } from '@/lib/players/admin';
import AdminWorkspace from '@/components/admin-workspace';
import AdminPlayers from '@/components/admin-players';
export const metadata={title:'Gestion de l’effectif · USM Alger',robots:{index:false,follow:false}};
async function ProtectedPlayers(){await connection();const identity=await getAdminIdentity();if(!identity)redirect('/connexion');let initial;try{initial=await listAdminPlayers(identity,1,undefined,'','published');}catch{return <AdminWorkspace email={identity.email} section="Joueurs"><section className="workspace-empty"><h1>Gestion de l’effectif indisponible.</h1><p>Vérifiez la migration 20261208150000_squad_management et les droits sur players. Aucun import n’est automatique.</p><a href="/admin/equipe" className="button outline">Réessayer</a></section></AdminWorkspace>;}return <AdminWorkspace email={identity.email} section="Joueurs"><AdminPlayers initial={initial}/></AdminWorkspace>;}
export default function AdminSquadPage(){return <Suspense fallback={<main id="main" className="workspace-loading" role="status">Ouverture de l’effectif…</main>}><ProtectedPlayers/></Suspense>;}
