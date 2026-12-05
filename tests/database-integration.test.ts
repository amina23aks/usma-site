import test, { after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import { readDatabaseConfig } from "../lib/database/config";
import { getDatabaseClient } from "../lib/database/client";
import { findPublishedArticle, getPublishedArticles } from "../lib/database/articles";
import { getDatabaseReadiness } from "../lib/database/readiness";
import { isDatabaseHealthy } from "../lib/database/health";

if (!process.env.TEST_DATABASE_URL) throw new Error("Set TEST_DATABASE_URL to a fresh local usma_test database, then apply its migration. Never use usma_dev, Preview or Production.");
process.env.APP_ENV = "test";
process.env.EXPECTED_DATABASE_NAME = "usma_test";
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.DIRECT_URL = process.env.TEST_DATABASE_URL;
delete process.env.VERCEL_ENV;
readDatabaseConfig();
const db = getDatabaseClient();
const slug = () => `integration-${randomUUID()}`;
const articleData = () => ({ slug: slug(), title: "Test de persistance", excerpt: "Test isolé", body: "Donnée de test." });
after(async () => { await db.$disconnect(); });

test("a committed article persists across client connections", async () => {
  const record = await db.article.create({ data: articleData() });
  const independentClient = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.TEST_DATABASE_URL!, max: 1 }) });
  try { assert.equal((await independentClient.article.findUnique({ where: { id: record.id } }))?.title, record.title); }
  finally { await independentClient.$disconnect(); }
});
test("public queries hide drafts, archived articles and future publications, including direct lookups", async () => {
  const hidden = await Promise.all([
    db.article.create({ data: articleData() }),
    db.article.create({ data: { ...articleData(), status: "ARCHIVED" } }),
    db.article.create({ data: { ...articleData(), status: "PUBLISHED", publishedAt: new Date(Date.now() + 86400000) } }),
  ]);
  const published = await db.article.create({ data: { ...articleData(), status: "PUBLISHED", publishedAt: new Date(Date.now() - 1000) } });
  for (const record of hidden) assert.equal(await findPublishedArticle(record.slug), null);
  assert.equal((await findPublishedArticle(published.slug))?.slug, published.slug);
  const publicSlugs = (await getPublishedArticles()).map(item => item.slug);
  for (const record of hidden) assert.ok(!publicSlugs.includes(record.slug));
});
test("database rejects negative scores, incomplete score pairs and a finished match without scores", async () => {
  const base = { opponent: "Club test", competition: "Test" };
  await assert.rejects(db.match.create({ data: { ...base, slug: slug(), usmaGoals: -1, opponentGoals: 0 } }));
  await assert.rejects(db.match.create({ data: { ...base, slug: slug(), usmaGoals: 1 } }));
  await assert.rejects(db.match.create({ data: { ...base, slug: slug(), status: "FINISHED" } }));
});
test("zero scores persist and unknown kickoff/scores stay null", async () => {
  const zero = await db.match.create({ data: { slug: slug(), opponent: "Club test", competition: "Test", status: "FINISHED", usmaGoals: 0, opponentGoals: 0 } });
  assert.equal(zero.usmaGoals, 0); assert.equal(zero.opponentGoals, 0);
  const unknown = await db.match.create({ data: { slug: slug(), opponent: "Club test", competition: "Test" } });
  assert.equal(unknown.usmaGoals, null); assert.equal(unknown.opponentGoals, null); assert.equal(unknown.kickoffAt, null);
});
test("published content needs a timestamp and cover dimensions must be positive pairs", async () => {
  await assert.rejects(db.article.create({ data: { ...articleData(), status: "PUBLISHED" } }));
  await assert.rejects(db.article.create({ data: { ...articleData(), coverWidth: -1, coverHeight: 400 } }));
  await assert.rejects(db.article.create({ data: { ...articleData(), coverWidth: 400 } }));
});
test("readiness confirms the migrated target and never returns credentials or server details", async () => {
  const status = await getDatabaseReadiness();
  assert.equal(status.state, "ready");
  assert.equal(status.environment, "test");
  assert.ok(typeof status.articles === "number");
  assert.ok(!JSON.stringify(status).includes("postgresql://"));
  assert.ok(!JSON.stringify(status).includes("55432"));
});
test("runtime role has business-table access without schema creation or migration-table writes", async () => {
  const [permissions] = await db.$queryRaw<Array<{ create_schema: boolean; owns_articles: boolean; edit_migrations: boolean }>>`
    SELECT has_schema_privilege(current_user, 'public', 'CREATE') AS create_schema,
      pg_has_role(current_user, (SELECT relowner FROM pg_class WHERE oid = 'public.articles'::regclass), 'MEMBER') AS owns_articles,
      has_table_privilege(current_user, 'public._prisma_migrations', 'UPDATE') AS edit_migrations`;
  assert.equal(permissions.create_schema, false);
  assert.equal(permissions.owns_articles, false);
  assert.equal(permissions.edit_migrations, false);
});
test("the public health probe verifies the target without returning database details", async () => {
  assert.equal(await isDatabaseHealthy(), true);
  const previousTarget = process.env.EXPECTED_DATABASE_NAME;
  try {
    process.env.EXPECTED_DATABASE_NAME = "wrong_database";
    assert.equal(await isDatabaseHealthy(), false);
  } finally { process.env.EXPECTED_DATABASE_NAME = previousTarget; }
});
