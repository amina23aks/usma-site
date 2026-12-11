import { Suspense } from 'react';
import '../admin.css';
import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import { getAdminIdentity } from '@/lib/auth/session';
import { listOpponentClubs } from '@/lib/clubs/admin';
import AdminWorkspace from '@/components/admin-workspace';
import AdminClubs from '@/components/admin-clubs';
export const metadata={title:'Gestion des adversaires · USM Alger',robots:{index:false,follow:false}};
async function Clubs(){await connection();const identity=await getAdminIdentity();if(!identity)redirect('/connexion');return <AdminWorkspace email={identity.email} section="Adversaires"><AdminClubs initial={await listOpponentClubs(identity)}/></AdminWorkspace>;}
export default function Page(){return <Suspense fallback={<main id="main" className="workspace-loading" role="status">Ouverture des adversaires…</main>}><Clubs/></Suspense>;}
