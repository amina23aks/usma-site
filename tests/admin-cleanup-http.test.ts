import test from 'node:test';
import assert from 'node:assert/strict';
import { encode } from 'next-auth/jwt';
const base=process.env.HTTP_TEST_BASE_URL;
if(!base||!['localhost','127.0.0.1'].includes(new URL(base).hostname))throw new Error('Only local HTTP fixture.');
test('cleanup HTTP requires verified admin, same origin and strict server-owned selection',async()=>{
 for(const method of ['GET','POST']){const r:Response=await fetch(base+'/api/admin/cleanup',{method,headers:method==='POST'?{'Content-Type':'application/json',Origin:base}:{},body:method==='POST'?'{}':undefined});assert.equal(r.status,401);assert.equal(r.headers.get('cache-control'),'no-store');}
 const cookie='next-auth.session-token='+await encode({secret:process.env.NEXTAUTH_SECRET!,token:{sub:'cleanup-http',email:'editor@example.test',provider:'google',googleVerified:true},maxAge:3600});
 const read:Response=await fetch(base+'/api/admin/cleanup',{headers:{Cookie:cookie}});assert.equal(read.status,200);assert.equal(read.headers.get('cache-control'),'no-store');
 const bad:Response=await fetch(base+'/api/admin/cleanup',{method:'POST',headers:{Cookie:cookie,'Content-Type':'application/json',Origin:'https://attacker.example'},body:'{}'});assert.equal(bad.status,403);
 const forged:Response=await fetch(base+'/api/admin/cleanup',{method:'POST',headers:{Cookie:cookie,'Content-Type':'application/json',Origin:base},body:JSON.stringify({action:'cleanup',deleteAll:true})});assert.equal(forged.status,422);
 const unverified='next-auth.session-token='+await encode({secret:process.env.NEXTAUTH_SECRET!,token:{sub:'old',email:'editor@example.test',provider:'google',googleVerified:false},maxAge:3600});assert.equal((await fetch(base+'/api/admin/cleanup',{headers:{Cookie:unverified}})).status,401);
});
