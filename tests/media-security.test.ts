import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { CloudinaryStorage, assertPresetPolicy, signUpload } from "../lib/media/cloudinary";
import { mediaConfig } from "../lib/media/config";
import { imageDeliveryUrl, isManagedImageUrl } from "../lib/media/urls";
import { storedPhoto } from "../lib/media/photo";
import { mediaCommand } from "../lib/media/admin";
import { articleInput } from "../lib/news/validation";
import { MAX_UPLOAD_BYTES } from "../lib/media/types";

const config = { cloud: "test-cloud", key: "123456789012345", secret: "test-private-provider-secret", preset: "usma_news_signed" };
const key = `usma/news/test/${randomUUID()}`;
const source = `https://res.cloudinary.com/test-cloud/image/upload/v123456/${key}.webp`;
test("media config rejects missing, placeholder and unsafe provider identifiers without exposing secrets", () => {
  const env = { CLOUDINARY_CLOUD_NAME: config.cloud, CLOUDINARY_API_KEY: config.key, CLOUDINARY_API_SECRET: config.secret, CLOUDINARY_UPLOAD_PRESET: config.preset };
  assert.deepEqual(mediaConfig(env), config);
  for (const field of Object.keys(env)) assert.equal(mediaConfig({ ...env, [field]: "" }), null);
  for (const cloud of ["../other", "https://evil.example", "YOUR_CLOUD", "a?b=1"]) assert.equal(mediaConfig({ ...env, CLOUDINARY_CLOUD_NAME: cloud }), null);
});
test("only signed image presets with narrow formats and no path overrides are accepted", () => {
  const valid = { unsigned: false, settings: { allowed_formats: ["jpg", "jpeg", "png", "webp"] } };
  assert.doesNotThrow(() => assertPresetPolicy(valid));
  assert.doesNotThrow(() => assertPresetPolicy({ unsigned: false, settings: { allowed_formats: "jpg,png,webp" } }));
  assert.doesNotThrow(() => assertPresetPolicy({ unsigned: false, settings: {} }));
  assert.doesNotThrow(() => assertPresetPolicy({ unsigned: false, settings: { allowed_formats: "" } }));
  for (const invalid of [null, {}, { ...valid, unsigned: true }, { ...valid, settings: { allowed_formats: ["svg", "pdf"] } }, { ...valid, settings: { ...valid.settings, folder: "surprise" } }]) {
    assert.throws(() => assertPresetPolicy(invalid), /preset/);
  }
});
test("upload grants sign a fixed destination, formats, normalization and no-overwrite policy", () => {
  const storage = new CloudinaryStorage(config);
  const ticket = storage.createUpload("test-id", key);
  assert.equal(ticket.endpoint, "https://api.cloudinary.com/v1_1/test-cloud/image/upload");
  assert.equal(ticket.fields.public_id, key);
  assert.equal(ticket.fields.overwrite, "false");
  assert.match(ticket.fields.transformation, /2400/);
  assert.match(ticket.fields.signature, /^[a-f0-9]{64}$/);
  assert.ok(!JSON.stringify(ticket).includes(config.secret));
  const fields = { public_id: "usma/news/test/example", timestamp: "1315060510", overwrite: "false", allowed_formats: "jpg,png" };
  assert.equal(signUpload(fields, "abcd"), "a720133368c1f13a8e7d972853a9934b8c7e49732e542582aee338ce01ed2544");
  assert.notEqual(signUpload({ ...fields, overwrite: "true" }, "abcd"), signUpload(fields, "abcd"));
});
test("provider confirmation trusts authenticated metadata, rejects forged/oversized/animated assets, and redacts failures", async () => {
  const valid = { public_id: key, resource_type: "image", type: "upload", width: 1200, height: 800, bytes: 42000, format: "webp", version: 123456 };
  let data: Record<string, unknown> = valid;
  const calls: string[] = [];
  const provider = new CloudinaryStorage(config, async (url, options) => {
    calls.push(String(url));
    assert.ok(new Headers(options?.headers).get("Authorization")?.startsWith("Basic "));
    assert.equal(options?.redirect, "error");
    return Response.json(data);
  });
  assert.equal((await provider.inspect(key)).sourceUrl, source);
  assert.equal(calls.length, 1);
  assert.ok(calls[0].includes(encodeURIComponent(key)));
  for (const changes of [{ public_id: "other" }, { resource_type: "video" }, { type: "authenticated" }, { format: "svg" }, { bytes: MAX_UPLOAD_BYTES + 1 }, { bytes: 0 }, { width: 2401 }, { height: -1 }, { version: "1?evil" }, { pages: 2 }]) {
    data = { ...valid, ...changes };
    await assert.rejects(provider.inspect(key), /Photo refusée/);
  }
  const failing = new CloudinaryStorage(config, async () => Response.json({ error: config.secret }, { status: 401 }));
  await assert.rejects(failing.inspect(key), (error: Error) => !error.message.includes(config.secret) && /indisponible/.test(error.message));
});
test("public image URLs use a fixed host/path and bounded responsive variants", () => {
  assert.ok(isManagedImageUrl(source));
  assert.match(imageDeliveryUrl(source, 650), /f_auto\/q_auto\/c_limit,w_960\/v123456/);
  assert.match(imageDeliveryUrl(source, 9000), /w_2400/);
  for (const url of [source + "?x=1", source.replace("res.cloudinary.com", "evil.example"), source.replace(".webp", ".svg"), source.replace("/image/upload/v", "/image/fetch/v")]) {
    assert.equal(isManagedImageUrl(url), false);
    assert.equal(storedPhoto({ title: "Test", coverImageUrl: url, coverWidth: 100, coverHeight: 100 }).managed, false);
  }
  assert.equal(storedPhoto({ title: "Test", coverImageUrl: source, coverWidth: 100, coverHeight: 150 }).managed, true);
});
test("upload commands reject client URLs, metadata forgery and oversize declarations; cover descriptions are optional and bounded", () => {
  const file = { name: "photo.webp", mime: "image/webp", bytes: 1000 };
  assert.ok(mediaCommand.safeParse({ action: "start", file }).success);
  for (const change of [{ mime: "image/svg+xml" }, { bytes: MAX_UPLOAD_BYTES + 1 }, { name: "../photo" }]) {
    assert.equal(mediaCommand.safeParse({ action: "start", file: { ...file, ...change } }).success, false);
  }
  assert.equal(mediaCommand.safeParse({ action: "confirm", id: randomUUID(), url: "https://evil.example/photo" }).success, false);
  const article = { title: "Article photo", slug: "article-photo", excerpt: "Introduction assez longue.", body: "Un paragraphe avec suffisamment de caractères.", category: "Le club", cover: "crowd", coverAssetId: randomUUID() };
  assert.equal(articleInput.safeParse(article).success, true);
  assert.ok(articleInput.safeParse({ ...article, coverAlt: "Le groupe à l’entraînement" }).success);
  assert.equal(articleInput.safeParse({ ...article, coverAlt: "x".repeat(251) }).success, false);
});

test("preset failures identify the missing setting without exposing provider configuration", () => {
  assert.throws(() => assertPresetPolicy({ unsigned: false, settings: { allowed_formats: ["svg"] } }), /Allowed formats doit contenir uniquement/);
  assert.throws(() => assertPresetPolicy({ unsigned: true, settings: {} }), /mode Signed/);
  assert.throws(() => assertPresetPolicy({ unsigned: false, settings: { allowed_formats: ["webp"], public_id_prefix: "private-account-path" } }), (error: Error) => /Public ID prefix/.test(error.message) && !error.message.includes("private-account-path"));
});

test("article albums accept at most eight distinct verified IDs, never provider URLs or duplicate positions", () => {
  const article = { title: "Album du club", slug: "album-club", excerpt: "Introduction suffisamment longue.", body: "Un contenu de test pour les albums de photos.", category: "Le club", cover: "none" };
  assert.ok(articleInput.safeParse({ ...article, galleryAssetIds: [] }).success);
  assert.ok(articleInput.safeParse({ ...article, galleryAssetIds: Array.from({ length: 8 }, () => randomUUID()) }).success);
  const id = randomUUID();
  for (const galleryAssetIds of [[id, id], Array.from({ length: 9 }, () => randomUUID()), ["https://evil.example/photo.jpg"], [{ id, position: 0 }]])
    assert.equal(articleInput.safeParse({ ...article, galleryAssetIds }).success, false);
});

test("album composition uses every photo: all portraits split, horizontal/square stack, mixed stays stacked regardless of cover", async () => {
  const { galleryLayout } = await import("../lib/media/layout");
  const portrait = { width: 800, height: 1200 }, landscape = { width: 1600, height: 900 }, square = { width: 1000, height: 1000 };
  assert.equal(galleryLayout([portrait, { width: 600, height: 900 }]), "portrait");
  assert.equal(galleryLayout([landscape, square]), "landscape");
  assert.equal(galleryLayout([portrait, landscape]), "mixed");
  assert.equal(galleryLayout([landscape, portrait]), "mixed");
  assert.equal(galleryLayout([portrait, square]), "mixed");
  assert.equal(galleryLayout([portrait]), "portrait");
  assert.equal(galleryLayout([]), "landscape");
});
