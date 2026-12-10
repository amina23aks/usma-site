import test, { after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { getDatabaseClient } from "../lib/database/client";
import { applyEditorialRelease, reviewEditorialRelease } from "../lib/news/editorial-release-admin";
import { readAdminArticle, updateAdminArticle } from "../lib/news/admin";
import { editorialRelease } from "../lib/editorial-release";
const target = process.env.TEST_DATABASE_URL;
if (!target || !["127.0.0.1", "localhost"].includes(new URL(target).hostname) || new URL(target).pathname !== "/usma_test") throw new Error("Use isolated loopback usma_test only.");
process.env.DATABASE_URL = target; process.env.DIRECT_URL = target; process.env.APP_ENV = "test"; process.env.EXPECTED_DATABASE_NAME = "usma_test"; process.env.ADMIN_EMAIL = "editor@example.test"; delete process.env.VERCEL_ENV;
const db = getDatabaseClient(), identity = { subject: "release-test", email: "editor@example.test" };
const command = { action: "apply", release: "2026-12-10", archiveArticles: [], hideMatches: [] };
after(async () => { await db.$disconnect(); });
async function article(title: string) {
  await db.newsCategory.upsert({ where: { name: "Le club" }, create: { name: "Le club" }, update: {} });
  return db.article.create({ data: { slug: `isolated-${randomUUID()}`, title, category: "Le club", excerpt: "Résumé conservé", body: "Texte conservé", status: "PUBLISHED", publishedAt: new Date() } });
}
test("review/apply requires the configured administrator and never accepts client-authored release contents", async () => {
  await assert.rejects(reviewEditorialRelease(null), /Connectez/);
  process.env.APP_ENV = "preview";
  try { await assert.rejects(applyEditorialRelease(identity, command), /Production/); } finally { process.env.APP_ENV = "test"; }
  await assert.rejects(applyEditorialRelease({ ...identity, email: "other@example.test" }, command), /autorisé/);
  await assert.rejects(applyEditorialRelease(identity, { ...command, articles: [{ title: "Forgé" }] }), /sélection/);
});
test("selected tests are soft-hidden atomically; real articles and existing edited release content survive repeat application", async () => {
  const real = await article("Une actualité du propriétaire"), demo = await article("test brouillon isolé");
  const match = await db.match.create({ data: { slug: `demo-${randomUUID()}`, opponent: "MCA", competition: "Championnat démo", status: "FINISHED", usmaGoals: 9, opponentGoals: 9, isPublished: true } });
  const result = await applyEditorialRelease(identity, { ...command, archiveArticles: [{ id: demo.id, updatedAt: demo.updatedAt.toISOString() }], hideMatches: [{ id: match.id, updatedAt: match.updatedAt.toISOString() }] });
  assert.equal(result.articlesAdded, 4); assert.equal(result.matchesAdded, 2);
  assert.equal((await db.article.findUniqueOrThrow({ where: { id: demo.id } })).status, "ARCHIVED");
  assert.equal((await db.article.findUniqueOrThrow({ where: { id: demo.id } })).body, demo.body);
  assert.equal((await db.match.findUniqueOrThrow({ where: { id: match.id } })).isPublished, false);
  assert.equal((await db.article.findUniqueOrThrow({ where: { id: real.id } })).status, "PUBLISHED");
  // An ordinary owner edit must retain the sourced local cover, not pick a demo.
  const training = await db.article.findUniqueOrThrow({ where: { slug: editorialRelease.articles[1].slug } });
  const edit = await readAdminArticle(identity, training.id);
  assert.equal(edit.cover, "newsTraining");
  const saved = await updateAdminArticle(identity, training.id, { action: "save", updatedAt: edit.updatedAt, article: { title: edit.title, slug: edit.slug, excerpt: edit.excerpt, body: edit.body, category: edit.category, cover: edit.cover, coverAssetId: null } });
  assert.equal(saved.cover, "newsTraining");
  assert.equal((await db.article.findUniqueOrThrow({ where: { id: training.id } })).coverImageUrl, editorialRelease.photos.newsTraining.src);
  const slug = editorialRelease.articles[0].slug;
  await db.article.update({ where: { slug }, data: { title: "Correction du propriétaire", status: "DRAFT", publishedAt: null } });
  const repeated = await applyEditorialRelease(identity, command); assert.equal(repeated.articlesAdded, 0); assert.equal(repeated.matchesAdded, 0);
  const kept = await db.article.findUniqueOrThrow({ where: { slug } }); assert.equal(kept.title, "Correction du propriétaire"); assert.equal(kept.status, "DRAFT");
  assert.equal(await db.article.count({ where: { slug: { in: editorialRelease.articles.map(row => row.slug) } } }), 4);
});
test("stale selections roll back the entire cleanup and forged real-record IDs are refused", async () => {
  const a = await article("test one"), b = await article("test two"), real = await article("À préserver");
  await db.article.update({ where: { id: b.id }, data: { updatedAt: new Date(b.updatedAt.getTime() + 1000) } });
  await assert.rejects(applyEditorialRelease(identity, { ...command, archiveArticles: [a, b].map(row => ({ id: row.id, updatedAt: row.updatedAt.toISOString() })) }), /changé/);
  assert.equal((await db.article.findUniqueOrThrow({ where: { id: a.id } })).status, "PUBLISHED");
  await assert.rejects(applyEditorialRelease(identity, { ...command, archiveArticles: [{ id: real.id, updatedAt: real.updatedAt.toISOString() }] }), /test reconnu/);
  assert.equal((await db.article.findUniqueOrThrow({ where: { id: real.id } })).status, "PUBLISHED");
});
