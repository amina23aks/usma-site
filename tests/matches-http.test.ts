import test from "node:test";
import assert from "node:assert/strict";
import { encode } from "next-auth/jwt";
const base = process.env.HTTP_TEST_BASE_URL, db = process.env.HTTP_TEST_DATABASE_URL, secret = process.env.NEXTAUTH_SECRET;
if (!base || !db || !secret) throw new Error("Use isolated loopback usma_test and test-only HTTP server/auth.");
if (!["localhost", "127.0.0.1"].includes(new URL(base).hostname) || !["localhost", "127.0.0.1"].includes(new URL(db).hostname) || new URL(db).pathname !== "/usma_test") throw new Error("Owner databases are prohibited.");
const origin = new URL(base).origin;
async function cookie(email = "editor@example.test", verified = true) { return `next-auth.session-token=${await encode({ secret: secret!, maxAge: 3600, token: { sub: "match-http-editor", email, provider: "google", googleVerified: verified } })}`; }
async function req(path: string, options: { method?: string; body?: unknown; cookie?: string; origin?: string } = {}) {
  return fetch(new URL(path, base), { method: options.method ?? "GET", redirect: "manual", headers: { ...(options.cookie ? { cookie: options.cookie } : {}), ...(options.body ? { "Content-Type": "application/json", Origin: options.origin ?? origin } : {}) }, body: options.body ? JSON.stringify(options.body) : undefined });
}
const fixture = { opponent: "Club HTTP isolé", competition: "Coupe HTTP", venue: "Stade HTTP", kickoffAt: null, status: "SCHEDULED", isHome: true, usmaGoals: null, opponentGoals: null };
test("match HTTP endpoints reject anonymous, non-admin, unverified, cross-origin and privileged input", async () => {
  for (const method of ["GET", "POST"]) { const r = await req("/api/admin/matches", { method, body: method === "POST" ? { match: fixture } : undefined }); assert.equal(r.status, 401); assert.equal(r.headers.get("cache-control"), "no-store"); }
  for (const token of [await cookie("other@example.test"), await cookie("editor@example.test", false)]) assert.equal((await req("/api/admin/matches", { cookie: token })).status, 401);
  assert.equal((await req("/api/admin/matches", { method: "POST", cookie: await cookie(), origin: "https://attacker.test", body: { match: fixture } })).status, 403);
  assert.equal((await req("/api/admin/matches", { method: "POST", cookie: await cookie(), body: { match: { ...fixture, isPublished: true } } })).status, 422);
  assert.equal((await req("/api/admin/matches", { method: "POST", cookie: await cookie(), body: { match: { ...fixture, status: "FINISHED" } } })).status, 422);
  const admin = await req("/admin/matchs");
  if (admin.status === 307) assert.match(admin.headers.get("location") || "", /connexion/);
  else { assert.equal(admin.status, 200); const html = await admin.text(); assert.match(html, /NEXT_REDIRECT[\s\S]*connexion/); assert.doesNotMatch(html, /Club HTTP isolé/); }
});
test("a separate visitor sees published fixtures and changed 0–0 results; hidden match URLs are real 404", async () => {
  const auth = await cookie();
  const response = await req("/api/admin/matches", { method: "POST", cookie: auth, body: { match: fixture } }); assert.equal(response.status, 201);
  let { match } = await response.json();
  const path = `/matchs/${match.slug}`; assert.equal((await req(path)).status, 404);
  async function update(body: object) { const r = await req(`/api/admin/matches/${match.id}`, { method: "PATCH", cookie: auth, body: { ...body, updatedAt: match.updatedAt } }); assert.equal(r.status, 200); match = (await r.json()).match; }
  await update({ action: "publish" });
  const visitor = await req(path); assert.equal(visitor.status, 200); assert.match(await visitor.text(), /Club HTTP isolé/);
  assert.match(await (await req("/matchs")).text(), new RegExp(match.slug));
  const oldVersion = match.updatedAt;
  await update({ action: "save", match: { ...fixture, status: "FINISHED", usmaGoals: 0, opponentGoals: 0, kickoffAt: "2170-12-08T18:30:00Z", isHome: false } });
  const finished = await (await req(path)).text(); assert.match(finished, /0 – 0/); assert.match(finished, /19:30/); assert.match(finished, /Extérieur/);
  assert.match(await (await req("/matchs?view=results")).text(), new RegExp(match.slug));
  assert.doesNotMatch(await (await req("/matchs?view=upcoming")).text(), new RegExp(match.slug));
  assert.match(await (await req("/")).text(), new RegExp(match.slug));
  assert.equal((await req(`/api/admin/matches/${match.id}`, { method: "PATCH", cookie: auth, body: { action: "unpublish", updatedAt: oldVersion } })).status, 409);
  await update({ action: "unpublish" });
  assert.equal((await req(path)).status, 404);
  assert.doesNotMatch(await (await req("/matchs?view=results")).text(), new RegExp(match.slug));
  assert.doesNotMatch(await (await req("/")).text(), new RegExp(match.slug));
  const persisted = await (await req(`/api/admin/matches/${match.id}`, { cookie: auth })).json(); assert.equal(persisted.match.usmaGoals, 0); assert.equal(persisted.match.isPublished, false);
});
