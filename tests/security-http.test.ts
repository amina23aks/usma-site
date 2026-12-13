import test from "node:test";
import assert from "node:assert/strict";
const base = process.env.HTTP_TEST_BASE_URL;
if (!base || !["localhost", "127.0.0.1"].includes(new URL(base).hostname)) throw new Error("Use a loopback HTTP test server.");
test("production-mode HTML carries browser protections without breaking public pages or exposing powered-by", async () => {
  for (const path of ["/", "/actualites", "/connexion"]) {
    const response: Response = await fetch(new URL(path, base)); assert.equal(response.status, 200);
    assert.equal(response.headers.get("x-content-type-options"), "nosniff"); assert.equal(response.headers.get("x-frame-options"), "DENY");
    assert.match(response.headers.get("content-security-policy") ?? "", /frame-ancestors 'none'/);
    assert.ok(response.headers.get("content-security-policy-report-only")); assert.equal(response.headers.get("x-powered-by"), null);
  }
  const api = await fetch(new URL("/api/admin/editorial-release", base)); assert.equal(api.status, 401); assert.equal(api.headers.get("cache-control"), "no-store");
  const write = await fetch(new URL("/api/admin/editorial-release", base), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "apply" }) }); assert.equal(write.status, 401);
});

test('unsupported auth subpaths return private real 404 without invoking OAuth',async()=>{
  for(const path of ['/api/auth/callback/google/models','/api/auth/callback/google/v1/models','/api/auth/callback/credentials','/api/auth/signin/github']){
    const response:Response=await fetch(base+path,{redirect:'manual'});assert.equal(response.status,404);assert.equal(response.headers.get('cache-control'),'no-store');assert.deepEqual(await response.json(),{error:'Page introuvable.'});
  }
});
