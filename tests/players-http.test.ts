import test from 'node:test';
import assert from 'node:assert/strict';
import { encode } from 'next-auth/jwt';
const base=process.env.HTTP_TEST_BASE_URL,db=process.env.HTTP_TEST_DATABASE_URL,secret=process.env.NEXTAUTH_SECRET;if(!base||!db||!secret)throw new Error('Use isolated test server and database.');if(!['localhost','127.0.0.1'].includes(new URL(base).hostname)||!['localhost','127.0.0.1'].includes(new URL(db).hostname)||new URL(db).pathname!=='/usma_test')throw new Error('Owner targets prohibited.');const origin=new URL(base).origin;
async function cookie(email='editor@example.test',verified=true){return `next-auth.session-token=${await encode({secret:secret!,maxAge:3600,token:{sub:'player-http',email,provider:'google',googleVerified:verified}})}`;}
async function req(path:string,method='GET',auth?:string,body?:unknown,from=origin){return fetch(new URL(path,base),{method,redirect:'manual',headers:{...(auth?{Cookie:auth}:{}),...(body?{'Content-Type':'application/json',Origin:from}:{})},body:body?JSON.stringify(body):undefined});}
const input={name:'Profil HTTP isolé',position:'MIDFIELDER',role:'Milieu',shirtNumber:8,nationality:'Algérie',biography:'Texte sûr <script>not-executable</script>',season:'2026/2027',photoAssetId:null};
test('player HTTP routes reject anonymous/unverified/cross-origin and privilege/portrait forgery',async()=>{
 assert.equal((await req('/api/admin/players')).status,401);assert.equal((await req('/api/admin/players','POST',undefined,{action:'import-lfp'})).status,401);
 assert.equal((await req('/api/admin/players','GET',await cookie('other@example.test'))).status,401);assert.equal((await req('/api/admin/players','GET',await cookie('editor@example.test',false))).status,401);
 const auth=await cookie();assert.equal((await req('/api/admin/players','POST',auth,{action:'create',player:input},'https://attacker.test')).status,403);
 for(const changed of [{status:'PUBLISHED'},{shirtNumber:0},{photoUrl:'https://attacker.test'}])assert.equal((await req('/api/admin/players','POST',auth,{action:'create',player:{...input,...changed}})).status,422);
});
test('a separate visitor sees only published player pages, safe biography and updated profiles; hidden URLs return 404',async()=>{
 const auth=await cookie();const r=await req('/api/admin/players','POST',auth,{action:'create',player:input});assert.equal(r.status,201);let {player}=await r.json();const path='/equipe/'+player.slug;assert.equal((await req(path)).status,404);
 async function update(body:object){const response=await req('/api/admin/players/'+player.id,'PATCH',auth,{...body,updatedAt:player.updatedAt});assert.equal(response.status,200);player=(await response.json()).player;}
 await update({action:'publish'});const visible=await req(path);assert.equal(visible.status,200);const html=await visible.text();assert.match(html,/Profil HTTP isolé/);assert.ok(!html.includes('<script>not-executable</script>'));
 assert.match(await(await req('/equipe?poste=MIDFIELDER')).text(),new RegExp(player.slug));assert.doesNotMatch(await(await req('/equipe?poste=GOALKEEPER')).text(),new RegExp(player.slug));
 const version=player.updatedAt;await update({action:'save',player:{...input,name:'Profil HTTP corrigé',shirtNumber:9}});assert.match(await(await req(path)).text(),/Profil HTTP corrigé/);
 assert.equal((await req('/api/admin/players/'+player.id,'PATCH',auth,{action:'archive',updatedAt:version})).status,409);
 await update({action:'unpublish'});assert.equal((await req(path)).status,404);assert.doesNotMatch(await(await req('/equipe')).text(),new RegExp(player.slug));
 assert.equal((await req('/api/admin/players/'+player.id,'GET',auth)).headers.get('cache-control'),'no-store');
});

test('public squad cards omit biographies and private media metadata while profile edits and hiding stay fresh', async () => {
 const { getDatabaseClient }=await import('../lib/database/client');
 const { randomUUID }=await import('node:crypto');
 const dbClient=getDatabaseClient(),id=randomUUID(),key=`usma/news/test/${id}`;
 const asset=await dbClient.mediaAsset.create({data:{id,provider:'cloudinary',namespace:'usma-test',storageKey:key,sourceUrl:`https://res.cloudinary.com/usma-test/image/upload/v123456/${key}.webp`,version:'123456',format:'webp',width:512,height:512,bytes:12000,originalName:'PRIVATE_MEDIA_NAME_'+id,createdBy:'PRIVATE_MEDIA_OWNER_'+id,environment:'test',state:'READY',expiresAt:new Date(Date.now()+600000)}});
 const auth=await cookie(),marker='BIOGRAPHY_PROFILE_ONLY_'+id;
 const playerInput={...input,name:'Carte légère '+id,position:'GOALKEEPER',shirtNumber:1,biography:marker+' '+ 'texte '.repeat(800),photoAssetId:asset.id};
 let response=await req('/api/admin/players','POST',auth,{action:'create',player:playerInput});assert.equal(response.status,201);let {player}=await response.json();
 response=await req('/api/admin/players/'+player.id,'PATCH',auth,{action:'publish',updatedAt:player.updatedAt});assert.equal(response.status,200);player=(await response.json()).player;
 for(const path of ['/','/equipe']){const html=await(await req(path)).text();assert.ok(html.includes(player.name));assert.ok(!html.includes(marker));assert.ok(!html.includes(asset.originalName));assert.ok(!html.includes(asset.createdBy));}
 const profile='/equipe/'+player.slug;assert.ok((await(await req(profile)).text()).includes(marker));
 const edited=marker+'_EDITED';response=await req('/api/admin/players/'+player.id,'PATCH',auth,{action:'save',updatedAt:player.updatedAt,player:{...playerInput,biography:edited}});assert.equal(response.status,200);player=(await response.json()).player;
 assert.ok((await(await req(profile)).text()).includes(edited));
 response=await req('/api/admin/players/'+player.id,'PATCH',auth,{action:'unpublish',updatedAt:player.updatedAt});assert.equal(response.status,200);
 assert.equal((await req(profile)).status,404);assert.ok(!(await(await req('/')).text()).includes(player.name));
 await dbClient.$disconnect();
});
