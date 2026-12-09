import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { getDatabaseClient } from '../lib/database/client';
import { readDatabaseConfig } from '../lib/database/config';
import { createAdminPlayer,listAdminPlayers,readAdminPlayer,updateAdminPlayer } from '../lib/players/admin';
if(!process.env.TEST_DATABASE_URL)throw new Error('Use isolated loopback usma_test.');const url=new URL(process.env.TEST_DATABASE_URL);if(!['localhost','127.0.0.1'].includes(url.hostname)||url.pathname!=='/usma_test')throw new Error('Owner databases prohibited.');
process.env.DATABASE_URL=process.env.TEST_DATABASE_URL;process.env.DIRECT_URL=process.env.TEST_DATABASE_URL;process.env.APP_ENV='test';process.env.EXPECTED_DATABASE_NAME='usma_test';process.env.ADMIN_EMAIL='editor@example.test';delete process.env.VERCEL_ENV;readDatabaseConfig();const db=getDatabaseClient(),identity={subject:'player-db-test',email:'editor@example.test'};
const input={name:'Joueur isolé',position:'DEFENDER',role:'Défenseur',shirtNumber:null,nationality:'Algérie',biography:'Présentation conservée.',season:'2026/2027',photoAssetId:null};after(async()=>{await db.$disconnect();});
test('player services require exact admin, create drafts and preserve fixed URLs with stale-write conflicts',async()=>{
 await assert.rejects(listAdminPlayers(null),/Connectez/);await assert.rejects(createAdminPlayer({...identity,email:'other@example.test'},{action:'create',player:input}),/autorisé/);
 const result=await createAdminPlayer(identity,{action:'create',player:input});assert.ok('player'in result);const p=result.player!;assert.equal(p.status,'DRAFT');assert.equal(p.shirtNumber,null);
 const saved=await updateAdminPlayer(identity,p.id,{action:'save',updatedAt:p.updatedAt,player:{...input,name:'Nom corrigé',shirtNumber:7}});assert.equal(saved.slug,p.slug);
 await assert.rejects(updateAdminPlayer(identity,p.id,{action:'save',updatedAt:p.updatedAt,player:input}),/autre fenêtre/);
 const pub=await updateAdminPlayer(identity,p.id,{action:'publish',updatedAt:saved.updatedAt});assert.equal(pub.status,'PUBLISHED');const archived=await updateAdminPlayer(identity,p.id,{action:'archive',updatedAt:pub.updatedAt});assert.equal(archived.status,'ARCHIVED');assert.equal((await readAdminPlayer(identity,p.id)).shirtNumber,7);
});
test('LFP import creates only missing drafts and never overwrites or republishes edited/archived records',async()=>{
 const imports=await Promise.all([createAdminPlayer(identity,{action:'import-lfp'}),createAdminPlayer(identity,{action:'import-lfp'})]);assert.ok(imports.every(r=>'created'in r));assert.equal(imports.reduce((n,r)=>n+('created'in r?r.created!:0),0),28);
 const row=await db.player.findUniqueOrThrow({where:{sourceKey:'lfp:40804'}});const original=await readAdminPlayer(identity,row.id);assert.equal(original.status,'DRAFT');assert.equal(original.photo,null);
 const saved=await updateAdminPlayer(identity,row.id,{action:'save',updatedAt:original.updatedAt,player:{...input,name:'Correction manuelle à conserver',shirtNumber:16}});const archived=await updateAdminPlayer(identity,row.id,{action:'archive',updatedAt:saved.updatedAt});
 const again=await createAdminPlayer(identity,{action:'import-lfp'});assert.ok('created'in again);assert.equal(again.created,0);const after=await readAdminPlayer(identity,row.id);assert.equal(after.name,saved.name);assert.equal(after.status,'ARCHIVED');assert.equal(after.updatedAt,archived.updatedAt);
});
test('player portraits require verified assets and retain previous links on invalid updates',async()=>{
 const id=randomUUID();await db.mediaAsset.create({data:{id,provider:'cloudinary',namespace:'usma-test',storageKey:`usma/news/test/${id}`,originalName:'portrait.webp',createdBy:'test',environment:'test',expiresAt:new Date(Date.now()+600000)}});
 await assert.rejects(createAdminPlayer(identity,{action:'create',player:{...input,photoAssetId:id}}),/vérifiez/);
 const photo=await db.mediaAsset.update({where:{id},data:{state:'READY',sourceUrl:`https://res.cloudinary.com/usma-test/image/upload/v12345/usma/news/test/${id}.webp`,version:'12345',format:'webp',width:600,height:800,bytes:12000}});
 const created=await createAdminPlayer(identity,{action:'create',player:{...input,photoAssetId:id}});assert.ok('player'in created);const p=created.player!;assert.equal(p.photo?.src,photo.sourceUrl);
 await assert.rejects(updateAdminPlayer(identity,p.id,{action:'save',updatedAt:p.updatedAt,player:{...input,photoAssetId:randomUUID()}}));assert.equal((await readAdminPlayer(identity,p.id)).photoAssetId,id);
 await assert.rejects(db.player.update({where:{id:p.id},data:{shirtNumber:0}}));
});
