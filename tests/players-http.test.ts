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
