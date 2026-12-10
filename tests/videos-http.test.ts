import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { encode } from "next-auth/jwt";
const base = process.env.HTTP_TEST_BASE_URL, database = process.env.HTTP_TEST_DATABASE_URL, secret = process.env.NEXTAUTH_SECRET;
if (!base || !database || !secret || !["localhost", "127.0.0.1"].includes(new URL(base).hostname) || !["localhost", "127.0.0.1"].includes(new URL(database).hostname) || new URL(database).pathname !== "/usma_test") throw new Error("Use isolated test server/database only.");
const origin = new URL(base).origin;
async function cookie(email = "editor@example.test", verified = true) { return `next-auth.session-token=${await encode({ secret: secret!, maxAge: 3600, token: { sub: "video-http", email, provider: "google", googleVerified: verified } })}`; }
async function req(path: string, method = "GET", auth?: string, body?: unknown, from = origin) { return fetch(new URL(path, base), { method, redirect: "manual", headers: { ...(auth ? { Cookie: auth } : {}), ...(body ? { "Content-Type": "application/json", Origin: from } : {}) }, body: body ? JSON.stringify(body) : undefined }); }
test("video HTTP endpoints reject anonymous, unverified, unauthorized, cross-site and forged writes", async () => {
  const command = { action: "create", video: { title: "Test HTTP", url: "https://youtu.be/HttpVideo01" } };
  for (const auth of [undefined, await cookie("other@example.test"), await cookie("editor@example.test", false)]) {
    assert.equal((await req("/api/admin/videos", "GET", auth)).status, 401);
    assert.equal((await req("/api/admin/videos", "POST", auth, command)).status, 401);
    assert.equal((await req("/api/admin/videos/00000000-0000-4000-a000-000000000000", "PATCH", auth, { action: "hide", updatedAt: new Date().toISOString() })).status, 401);
  }
  const auth = await cookie();
  assert.equal((await req("/api/admin/videos", "POST", auth, command, "https://attacker.test")).status, 403);
  for (const extra of [{ url: "https://youtube.com.evil.test/watch?v=HttpVideo01" }, { thumbnailUrl: "https://evil.test/x" }, { isPublished: true }, { createdAt: new Date().toISOString() }]) assert.equal((await req("/api/admin/videos", "POST", auth, { ...command, video: { ...command.video, ...extra } })).status, 422);
});
test("video HTTP lifecycle keeps canonical links, duplicate/stale conflicts and private no-store responses", async () => {
  const auth = await cookie(), id = randomBytes(8).toString("base64url").slice(0, 11);
  const command = { action: "create", video: { title: "Titre HTTP <script>isolé</script>", url: `https://youtu.be/${id}?si=tracking` } };
  const created = await req("/api/admin/videos", "POST", auth, command); assert.equal(created.status, 201);
  const { video } = await created.json(); assert.equal(video.youtubeId, id);
  assert.equal((await req("/api/admin/videos", "POST", auth, command)).status, 409);
  assert.equal((await req(`/api/admin/videos/${video.id}`, "PATCH", auth, { action: "hide", updatedAt: video.updatedAt })).status, 200);
  assert.equal((await req(`/api/admin/videos/${video.id}`, "PATCH", auth, { action: "show", updatedAt: video.updatedAt })).status, 409);
  const result = await req("/api/admin/videos", "GET", auth); assert.equal(result.headers.get("cache-control"), "no-store");
  const data = await result.json(); assert.equal(data.videos.find((row: { id: string }) => row.id === video.id).isPublished, false);
});
