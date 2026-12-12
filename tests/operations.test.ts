import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { probeHealth } from '../lib/operations/health-probe';
import { requestErrorEvent, authErrorEvent } from '../lib/operations/events';
import { restoreTarget } from '../scripts/operations/backup';
import { isSupportedAuthPath } from '../lib/auth/policy';

test('availability probe rejects sign-in redirects, HTML false positives, invalid/large JSON, errors and timeouts',async()=>{
  let kind='ok';
  const server=createServer((_req,res)=>{
    if(kind==='timeout')return;
    if(kind==='redirect'){res.writeHead(307,{Location:'https://vercel.com/login'}).end();return;}
    if(kind==='html'){res.writeHead(200,{'Content-Type':'text/html'}).end('<html>Sign in</html>');return;}
    res.writeHead(kind==='unavailable'?503:200,{'Content-Type':kind==='mime'?'application/jsonp':'application/json'});
    res.end((kind==='ok'||kind==='mime')?' {"status":"ok"} ':kind==='unavailable'?'{}':kind==='large'?' '.repeat(1500):kind==='malformed'?'{':JSON.stringify({status:'ok',password:'must-not-be-accepted'}));
  });
  server.listen(0,'127.0.0.1');await once(server,'listening');const address=server.address();assert.ok(address&&typeof address!=='string');const url=`http://127.0.0.1:${address.port}/api/health`;
  try{for(const [input,expected] of [['ok','ok'],['redirect','protected'],['html','invalid-response'],['mime','invalid-response'],['unavailable','unavailable'],['malformed','invalid-response'],['large','invalid-response'],['extra','invalid-response'],['timeout','timeout']]){kind=input;assert.equal((await probeHealth(url,input==='timeout'?20:1000)).status,expected);}}
  finally{server.closeAllConnections();server.close();}
});
test('health URLs reject embedded credentials, non-HTTPS external hosts, arbitrary paths and query secrets',async()=>{
  for(const url of ['http://example.test/api/health','https://user:password@example.test/api/health','https://example.test/api/health?token=secret','https://example.test/admin'])await assert.rejects(probeHealth(url));
});
test('operational events never include messages, stacks, headers, query strings, slugs or raw digests',async()=>{
  const error=Object.assign(new Error('postgresql://user:password@host/neondb'),{digest:'secret-cookie@example.test'});
  const event=await requestErrorEvent(error,'GET','/app/actualites/private-slug?token=secret','render');
  assert.equal(event.route,'/actualites');assert.match(event.fingerprint!,/^[a-f0-9]{16}$/);
  assert.ok(!JSON.stringify(event).match(/password|cookie|secret|private-slug|neondb/));
  assert.deepEqual(authErrorEvent('OAUTH_CALLBACK_ERROR'),{event:'auth_error',code:'OAUTH_CALLBACK_ERROR'});
  assert.deepEqual(authErrorEvent('private-token'),{event:'auth_error',code:'AUTH_ERROR'});
});
test('restore targets can never point to hosted databases, development or the active test source',()=>{
  for(const url of ['postgresql://u:p@neon.example/usma_restore_test','postgresql://u:p@localhost/usma_dev','postgresql://u:p@localhost/usma_test','postgresql://u:p@localhost/usma_restore_test?host=example.test','postgresql://u:p@localhost/usma_restore_test?service=other'])assert.throws(()=>restoreTarget(url,'usma_restore_test'));
  assert.equal(restoreTarget('postgresql://u:p@127.0.0.1:5432/usma_restore_test','usma_restore_test').pathname,'/usma_restore_test');
});
test('only complete supported Google auth paths reach NextAuth',()=>{
  for(const parts of [['callback','google','models'],['callback','google','v1','models'],['callback','credentials'],['signin','github'],[],['session','extra']])assert.equal(isSupportedAuthPath(parts),false);
  for(const parts of [['providers'],['csrf'],['session'],['signin','google'],['callback','google'],['signout']])assert.equal(isSupportedAuthPath(parts),true);
});

test('the Next instrumentation hook emits only the sanitized operational event',async()=>{
  const {onRequestError}=await import('../instrumentation');const original=console.error,events:string[]=[];
  console.error=(value:unknown)=>{events.push(String(value));};
  try{
    await onRequestError(Object.assign(new Error('private database password'),{digest:'private-digest'}),{method:'GET',path:'/actualites/private?token=secret',headers:{cookie:'session=secret'}},{routerKind:'App Router',routePath:'/actualites/[slug]',routeType:'render',renderSource:'react-server-components',revalidateReason:undefined});
  }finally{console.error=original;}
  assert.equal(events.length,1);assert.equal(JSON.parse(events[0]).event,'server_error');assert.ok(!events[0].match(/password|private|secret|cookie|token/));
});
