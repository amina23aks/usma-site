import test from 'node:test';
import assert from 'node:assert/strict';
import { Client } from 'pg';
const base=process.env.HTTP_TEST_BASE_URL,owner=process.env.TEST_OWNER_DATABASE_URL;
if(process.env.APP_ENV!=='test'||!base||!owner||!['localhost','127.0.0.1'].includes(new URL(base).hostname)||!['localhost','127.0.0.1'].includes(new URL(owner).hostname)||new URL(owner).pathname!=='/usma_test')throw new Error('Operational outage checks accept only isolated loopback usma_test.');
test('a temporary local read-permission failure gives coarse health 503, safe article failure and recovery',async()=>{
  const db=new Client({connectionString:owner});await db.connect();
  try{
    const row=(await db.query<{slug:string}>("SELECT slug FROM articles WHERE status='PUBLISHED' AND published_at<=now() LIMIT 1")).rows[0];assert.ok(row);
    await db.query('REVOKE SELECT ON TABLE public.articles FROM test_app');
    // The documented success cache lasts at most ten seconds per instance.
    await new Promise(resolve=>setTimeout(resolve,11000));
    const health=await fetch(base+'/api/health');assert.equal(health.status,503);assert.deepEqual(await health.json(),{status:'unavailable'});assert.equal(health.headers.get('cache-control'),'no-store');
    const page=await fetch(base+'/actualites/'+encodeURIComponent(row.slug));assert.equal(page.status,503);const html=await page.text();assert.ok(!html.includes('postgresql://'));assert.ok(!html.includes('isolated_owner'));assert.ok(!html.includes('permission denied'));
  }finally{
    await db.query('GRANT SELECT ON TABLE public.articles TO test_app');await db.end();
  }
  await new Promise(resolve=>setTimeout(resolve,2200));
  const recovered=await fetch(base+'/api/health');assert.equal(recovered.status,200);assert.deepEqual(await recovered.json(),{status:'ok'});
});
