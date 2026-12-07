import test, { after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { encode } from "next-auth/jwt";
import { getDatabaseClient } from "../lib/database/client";

const base = process.env.HTTP_TEST_BASE_URL;
const database = process.env.HTTP_TEST_DATABASE_URL;
if (!base || !database || !process.env.NEXTAUTH_SECRET ||
  !["localhost", "127.0.0.1"].includes(new URL(base).hostname) ||
  !["localhost", "127.0.0.1"].includes(new URL(database).hostname) ||
  new URL(database).pathname !== "/usma_test") throw new Error("Media HTTP tests require loopback and isolated usma_test only.");
const origin = new URL(base).origin;
async function session(subject = "media-http-editor") {
  return "next-auth.session-token=" + await encode({ secret: process.env.NEXTAUTH_SECRET!, maxAge: 3600, token: { sub: subject, email: "editor@example.test", provider: "google", googleVerified: true } });
}
after(async () => { try { await getDatabaseClient().$disconnect(); } catch { /* No test DB client was created. */ } });
async function request(body?: unknown, cookie?: string, requestOrigin = origin) {
  return fetch(new URL("/api/admin/media", base), {
    method: body ? "POST" : "GET", headers: {
      ...(cookie ? { Cookie: cookie } : {}),
      ...(body ? { Origin: requestOrigin, "Content-Type": "application/json" } : {}),
    }, body: body ? JSON.stringify(body) : undefined,
  });
}
test("media routes reject anonymous access, wrong origins, unsupported types and forged URLs", async () => {
  assert.equal((await request()).status, 401);
  assert.equal((await request({ action: "start" })).status, 401);
  const cookie = await session();
  assert.equal((await request({ action: "start" }, cookie, "https://evil.example")).status, 403);
  assert.equal((await request({ action: "confirm", id: randomUUID(), url: "https://evil.example" }, cookie)).status, 422);
  assert.equal((await request({ action: "start", file: { name: "vector.svg", mime: "image/svg+xml", bytes: 100 } }, cookie)).status, 422);
  assert.equal((await request({ action: "start", file: { name: "large.webp", mime: "image/webp", bytes: 5242881 } }, cookie)).status, 422);
  const multipart = await fetch(new URL("/api/admin/media", base), { method: "POST", headers: { Cookie: cookie, Origin: origin }, body: new FormData() });
  assert.equal(multipart.status, 415);
});
test("upload confirmations are bound to the issuing Google subject and expire before they can be attached", { skip: process.env.HTTP_TEST_MEDIA_ON !== "1" }, async () => {
  const cookie = await session();
  const issued = await request({ action: "start", file: { name: "expires.webp", mime: "image/webp", bytes: 1000 } }, cookie);
  assert.equal(issued.status, 200);
  const { ticket } = await issued.json();
  assert.equal((await request({ action: "confirm", id: ticket.id }, await session("another-google-subject"))).status, 404);
  const db = getDatabaseClient();
  await db.mediaAsset.update({ where: { id: ticket.id }, data: { expiresAt: new Date(Date.now() - 10000) } });
  assert.equal((await request({ action: "confirm", id: ticket.id }, cookie)).status, 410);
  assert.equal((await db.mediaAsset.findUniqueOrThrow({ where: { id: ticket.id } })).state, "PENDING");
});
test("signed photo ticket and server-verified confirmation work through real HTTP routes", { skip: process.env.HTTP_TEST_MEDIA_ON !== "1" }, async () => {
  const cookie = await session();
  const start = await request({ action: "start", file: { name: "photo.webp", mime: "image/webp", bytes: 1000 } }, cookie);
  assert.equal(start.status, 200);
  const { ticket } = await start.json();
  assert.match(ticket.fields.signature, /^[a-f0-9]{64}$/);
  assert.equal(ticket.fields.overwrite, "false");
  assert.ok(!JSON.stringify(ticket).includes(process.env.CLOUDINARY_API_SECRET!));
  // The test harness supplies an isolated fake provider transport for this key.
  const confirmed = await request({ action: "confirm", id: ticket.id }, cookie);
  assert.equal(confirmed.status, 200);
  const { asset } = await confirmed.json();
  assert.equal(asset.id, ticket.id);
  assert.ok(asset.src.startsWith("https://res.cloudinary.com/"));
  const repeated = await request({ action: "confirm", id: ticket.id }, cookie);
  assert.equal((await repeated.json()).asset.id, asset.id);
  assert.equal((await request({ action: "confirm", id: randomUUID() }, cookie)).status, 404);
  const library = await (await request(undefined, cookie)).json();
  assert.ok(library.configured);
  assert.ok(library.assets.some((item: { id: string }) => item.id === asset.id));
});
