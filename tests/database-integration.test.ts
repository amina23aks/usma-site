import test, { after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import { readDatabaseConfig } from "../lib/database/config";
import { getDatabaseClient } from "../lib/database/client";
import {
  findPublishedArticle,
  getPublishedArticles,
} from "../lib/database/articles";
import { getDatabaseReadiness } from "../lib/database/readiness";
import { isDatabaseHealthy } from "../lib/database/health";

if (!process.env.TEST_DATABASE_URL)
  throw new Error(
    "Set TEST_DATABASE_URL to a fresh local usma_test database, then apply its migration. Never use usma_dev, Preview or Production.",
  );
process.env.APP_ENV = "test";
process.env.EXPECTED_DATABASE_NAME = "usma_test";
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.DIRECT_URL = process.env.TEST_DATABASE_URL;
delete process.env.VERCEL_ENV;
readDatabaseConfig();
const db = getDatabaseClient();
const slug = () => `integration-${randomUUID()}`;
const articleData = () => ({
  slug: slug(),
  title: "Test de persistance",
  excerpt: "Test isolé",
  body: "Donnée de test.",
});
after(async () => {
  await db.$disconnect();
});

test("automatic article links are unique for repeated titles, accept non-Latin titles, and stay fixed on edit", async () => {
  const { createAdminArticle, updateAdminArticle } = await import("../lib/news/admin");
  process.env.ADMIN_EMAIL = "editor@example.test";
  const identity = { subject: "auto-link-test", email: "editor@example.test" };
  const input = { title: `Un même titre ${randomUUID()}`, slug: "automatic-placeholder", excerpt: "Introduction suffisamment longue.", body: "Texte de test pour vérifier les liens automatiques.", category: "Le club", cover: "none" };
  const first = await createAdminArticle(identity, { action: "create", autoSlug: true, article: input });
  const second = await createAdminArticle(identity, { action: "create", autoSlug: true, article: input });
  assert.ok("article" in first && "article" in second);
  assert.notEqual(first.article!.slug, input.slug);
  assert.notEqual(first.article!.slug, second.article!.slug);
  const saved = await updateAdminArticle(identity, first.article!.id, { action: "save", updatedAt: first.article!.updatedAt, article: { ...input, title: "Titre corrigé", slug: first.article!.slug } });
  assert.equal(saved.slug, first.article!.slug);
  const arabic = await createAdminArticle(identity, { action: "create", autoSlug: true, article: { ...input, title: "أخبار الفريق" } });
  assert.ok("article" in arabic && arabic.article!.slug.startsWith("actualite"));
  const row = await db.article.findUniqueOrThrow({ where: { id: first.article!.id } });
  assert.equal(row.coverImageUrl, "/images/photo-placeholder.svg");
});

test("managed photos require verified metadata, survive edits/archive, and never replace a cover on a failed selection", async () => {
  const { createAdminArticle, updateAdminArticle, readAdminArticle } = await import("../lib/news/admin");
  process.env.ADMIN_EMAIL = "editor@example.test";
  const identity = { subject: "media-db-test", email: "editor@example.test" };
  const id = randomUUID();
  const key = `usma/news/test/${id}`;
  const sourceUrl = `https://res.cloudinary.com/test-cloud/image/upload/v12345/${key}.webp`;
  const asset = await db.mediaAsset.create({ data: {
    id, provider: "cloudinary", namespace: "test-cloud", storageKey: key,
    createdBy: "test-owner", environment: "test", expiresAt: new Date(Date.now() + 600000), originalName: "photo.webp",
  } });
  const input = { title: "Actualité avec photo", slug: slug(), excerpt: "Introduction suffisamment longue.", body: "Un paragraphe conservé pendant le test de photo.", category: "Le club", cover: "crowd", coverAssetId: id, coverAlt: "Les joueurs à l’entraînement" };
  await assert.rejects(createAdminArticle(identity, { action: "create", article: input }), /vérifiez|vérifiée|vérifier/);
  await assert.rejects(db.mediaAsset.update({ where: { id }, data: { state: "READY" } }));
  await db.mediaAsset.update({ where: { id }, data: { state: "READY", sourceUrl, width: 800, height: 1200, format: "webp", bytes: 12345, version: "12345" } });
  const created = await createAdminArticle(identity, { action: "create", article: input });
  assert.ok("article" in created);
  const record = created.article!;
  assert.equal(record.photo?.src, sourceUrl);
  assert.equal(record.coverAlt, input.coverAlt);
  const invalid = { ...input, coverAssetId: randomUUID() };
  await assert.rejects(updateAdminArticle(identity, record.id, { action: "save", updatedAt: record.updatedAt, article: invalid }));
  assert.equal((await db.article.findUniqueOrThrow({ where: { id: record.id } })).coverImageUrl, sourceUrl);
  const oldClient = { title: "Titre modifié", slug: input.slug, excerpt: input.excerpt, body: input.body, category: input.category, cover: "crowd" };
  const saved = await updateAdminArticle(identity, record.id, { action: "save", updatedAt: record.updatedAt, article: oldClient });
  assert.equal(saved.photo?.src, sourceUrl);
  const published = await updateAdminArticle(identity, record.id, { action: "publish", updatedAt: saved.updatedAt });
  assert.equal((await findPublishedArticle(input.slug))?.coverImageUrl, sourceUrl);
  const archived = await updateAdminArticle(identity, record.id, { action: "archive", updatedAt: published.updatedAt });
  assert.equal(await findPublishedArticle(input.slug), null);
  assert.equal((await readAdminArticle(identity, archived.id)).photo?.id, asset.id);
  assert.equal((await db.mediaAsset.findUniqueOrThrow({ where: { id } })).state, "READY");
});

test("a committed article persists across client connections", async () => {
  const record = await db.article.create({ data: articleData() });
  const independentClient = new PrismaClient({
    adapter: new PrismaPg({
      connectionString: process.env.TEST_DATABASE_URL!,
      max: 1,
    }),
  });
  try {
    assert.equal(
      (await independentClient.article.findUnique({ where: { id: record.id } }))
        ?.title,
      record.title,
    );
  } finally {
    await independentClient.$disconnect();
  }
});
test("public queries hide drafts, archived articles and future publications, including direct lookups", async () => {
  const hidden = await Promise.all([
    db.article.create({ data: articleData() }),
    db.article.create({ data: { ...articleData(), status: "ARCHIVED" } }),
    db.article.create({
      data: {
        ...articleData(),
        status: "PUBLISHED",
        publishedAt: new Date(Date.now() + 86400000),
      },
    }),
  ]);
  const published = await db.article.create({
    data: {
      ...articleData(),
      status: "PUBLISHED",
      publishedAt: new Date(Date.now() - 1000),
    },
  });
  for (const record of hidden)
    assert.equal(await findPublishedArticle(record.slug), null);
  assert.equal(
    (await findPublishedArticle(published.slug))?.slug,
    published.slug,
  );
  const publicSlugs = (await getPublishedArticles()).map((item) => item.slug);
  for (const record of hidden) assert.ok(!publicSlugs.includes(record.slug));
});
test("database rejects negative scores, incomplete score pairs and a finished match without scores", async () => {
  const base = { opponent: "Club test", competition: "Test" };
  await assert.rejects(
    db.match.create({
      data: { ...base, slug: slug(), usmaGoals: -1, opponentGoals: 0 },
    }),
  );
  await assert.rejects(
    db.match.create({ data: { ...base, slug: slug(), usmaGoals: 1 } }),
  );
  await assert.rejects(
    db.match.create({ data: { ...base, slug: slug(), status: "FINISHED" } }),
  );
});
test("zero scores persist and unknown kickoff/scores stay null", async () => {
  const zero = await db.match.create({
    data: {
      slug: slug(),
      opponent: "Club test",
      competition: "Test",
      status: "FINISHED",
      usmaGoals: 0,
      opponentGoals: 0,
    },
  });
  assert.equal(zero.usmaGoals, 0);
  assert.equal(zero.opponentGoals, 0);
  const unknown = await db.match.create({
    data: { slug: slug(), opponent: "Club test", competition: "Test" },
  });
  assert.equal(unknown.usmaGoals, null);
  assert.equal(unknown.opponentGoals, null);
  assert.equal(unknown.kickoffAt, null);
});
test("published content needs a timestamp and cover dimensions must be positive pairs", async () => {
  await assert.rejects(
    db.article.create({ data: { ...articleData(), status: "PUBLISHED" } }),
  );
  await assert.rejects(
    db.article.create({
      data: { ...articleData(), coverWidth: -1, coverHeight: 400 },
    }),
  );
  await assert.rejects(
    db.article.create({ data: { ...articleData(), coverWidth: 400 } }),
  );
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
  const [permissions] = await db.$queryRaw<
    Array<{
      create_schema: boolean;
      owns_articles: boolean;
      edit_migrations: boolean;
    }>
  >`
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
  } finally {
    process.env.EXPECTED_DATABASE_NAME = previousTarget;
  }
});

test("admin data access rejects anonymous or non-allowlisted identities before any write", async () => {
  const { createAdminArticle, listAdminArticles } =
    await import("../lib/news/admin");
  process.env.ADMIN_EMAIL = "editor@example.test";
  await assert.rejects(
    createAdminArticle(null, {}),
    (error) =>
      error instanceof Error && "status" in error && error.status === 401,
  );
  await assert.rejects(
    listAdminArticles({ subject: "not-admin", email: "other@example.test" }),
    (error) =>
      error instanceof Error && "status" in error && error.status === 403,
  );
});

test("the real news workflow persists drafts, validates publication, preserves edits and hides unpublished URLs", async () => {
  const { createAdminArticle, updateAdminArticle, readAdminArticle } =
    await import("../lib/news/admin");
  process.env.ADMIN_EMAIL = "editor@example.test";
  const editor = { subject: "google-editor", email: "editor@example.test" };
  const input = {
    title: "Actualité intégrée",
    slug: slug(),
    excerpt: "Introduction de test de publication.",
    body: "Premier paragraphe du texte enregistré.\n\nDeuxième paragraphe de test.",
    category: "Le club",
    cover: "trophy",
  };
  const created = await createAdminArticle(editor, {
    action: "create",
    article: input,
  });
  assert.ok("article" in created);
  const draft = created.article!;
  assert.equal(draft.status, "DRAFT");
  assert.equal(await findPublishedArticle(draft.slug), null);
  const stored = await readAdminArticle(editor, draft.id);
  assert.equal(stored.body, input.body);
  const published = await updateAdminArticle(editor, draft.id, {
    action: "publish",
    updatedAt: draft.updatedAt,
  });
  assert.equal((await findPublishedArticle(draft.slug))?.title, input.title);
  const saved = await updateAdminArticle(editor, draft.id, {
    action: "save",
    updatedAt: published.updatedAt,
    article: { ...input, title: "Titre modifié et conservé" },
  });
  assert.equal(saved.status, "PUBLISHED");
  assert.equal(
    (await findPublishedArticle(draft.slug))?.title,
    "Titre modifié et conservé",
  );
  const unpublished = await updateAdminArticle(editor, draft.id, {
    action: "unpublish",
    updatedAt: saved.updatedAt,
  });
  assert.equal(unpublished.status, "DRAFT");
  assert.equal(unpublished.publishedAt, null);
  assert.equal(await findPublishedArticle(draft.slug), null);
});

test("stale editors cannot overwrite a newer version, and unknown publication fields are rejected", async () => {
  const { createAdminArticle, updateAdminArticle } =
    await import("../lib/news/admin");
  process.env.ADMIN_EMAIL = "editor@example.test";
  const editor = { subject: "google-editor", email: "editor@example.test" };
  const input = {
    title: "Version initiale",
    slug: slug(),
    excerpt: "Introduction de test suffisamment longue.",
    body: "Texte de l’article avec assez de caractères.",
    category: "Supporters",
    cover: "crowd",
  };
  const result = await createAdminArticle(editor, {
    action: "create",
    article: input,
  });
  assert.ok("article" in result);
  const first = result.article!;
  await updateAdminArticle(editor, first.id, {
    action: "save",
    updatedAt: first.updatedAt,
    article: { ...input, title: "Version récente" },
  });
  await assert.rejects(
    updateAdminArticle(editor, first.id, {
      action: "publish",
      updatedAt: first.updatedAt,
    }),
    (error) =>
      error instanceof Error && "status" in error && error.status === 409,
  );
  await assert.rejects(
    createAdminArticle(editor, {
      action: "create",
      article: { ...input, status: "PUBLISHED" },
    }),
    (error) =>
      error instanceof Error && "status" in error && error.status === 422,
  );
});

test("retired demo import cannot recreate or republish fictional news", async () => {
  const { createAdminArticle } = await import("../lib/news/admin");
  process.env.ADMIN_EMAIL = "editor@example.test";
  const editor = { subject: "google-editor", email: "editor@example.test" };
  const protectedSlug = "les-tribunes-donnent-le-tempo";
  const existing = await db.article.create({
    data: {
      ...articleData(),
      slug: protectedSlug,
      title: "Titre privé à conserver",
    },
  });
  await assert.rejects(createAdminArticle(editor, { action: "import-demo" }), error => error instanceof Error && "status" in error && error.status === 410);
  const count = await db.article.count();
  await assert.rejects(createAdminArticle(editor, { action: "import-demo" }), error => error instanceof Error && "status" in error && error.status === 410);
  assert.equal(await db.article.count(), count);
  const unchanged = await db.article.findUniqueOrThrow({
    where: { id: existing.id },
  });
  assert.equal(unchanged.title, "Titre privé à conserver");
  assert.equal(unchanged.status, "DRAFT");
  assert.equal(await findPublishedArticle(protectedSlug), null);
});

test("published archive pages are bounded, exclude drafts and have distinct records", async () => {
  const { getPublishedArticlePage } = await import("../lib/database/articles");
  for (let i = 0; i < 13; i++)
    await db.article.create({
      data: {
        ...articleData(),
        category: "Supporters",
        status: "PUBLISHED",
        publishedAt: new Date(Date.now() - i * 1000),
      },
    });
  const first = await getPublishedArticlePage(1, "Supporters");
  const second = await getPublishedArticlePage(2, "Supporters");
  assert.equal(first.articles.length, 12);
  assert.ok(second.articles.length > 0);
  assert.ok(
    first.articles.every(
      (article) =>
        !second.articles.some((other) => other.slug === article.slug),
    ),
  );
  assert.ok(first.articles.every((article) => !("body" in article)));
});

test("database-backed rate limits stay atomic across concurrent requests and return a retry interval", async () => {
  const { enforceRateLimit } = await import("../lib/auth/rate-limit");
  process.env.NEXTAUTH_SECRET =
    "integration-test-only-secret-not-a-real-credential";
  const scope = randomUUID();
  const results = await Promise.allSettled(
    Array.from({ length: 8 }, () =>
      enforceRateLimit(scope, "test-identity", 2, 3600),
    ),
  );
  assert.equal(
    results.filter((result) => result.status === "fulfilled").length,
    2,
  );
  for (const result of results)
    if (result.status === "rejected") {
      assert.equal(result.reason.status, 429);
      assert.ok(result.reason.retryAfter > 0);
    }
});

test("category CRUD preserves article IDs, URLs, status and covers, and prevents unknown/dangling categories", async () => {
  const { changeCategory, listAdminCategories } = await import("../lib/news/categories");
  const { createAdminArticle, updateAdminArticle } = await import("../lib/news/admin");
  process.env.ADMIN_EMAIL = "editor@example.test";
  const identity = { subject: "category-test", email: "editor@example.test" };
  await assert.rejects(listAdminCategories(null), /Connectez/);
  await assert.rejects(changeCategory({ ...identity, email: "other@example.test" }, { action: "create", name: "Refusée" }), /autorisé/);
  const name = `Formation ${randomUUID()}`;
  let result = await changeCategory(identity, { action: "create", name });
  let category = result.categories.find((item) => item.name === name)!;
  await assert.rejects(changeCategory(identity, { action: "create", name: name.toUpperCase() }), /déjà/);
  const input = { title: "Une nouvelle catégorie", slug: slug(), excerpt: "Introduction suffisamment longue.", body: "Un contenu de test conservé pendant les changements de catégorie.", category: name, cover: "none" };
  const created = await createAdminArticle(identity, { action: "create", article: input });
  const article = created.article!;
  const published = await updateAdminArticle(identity, article.id, { action: "publish", updatedAt: article.updatedAt });
  const before = await db.article.findUniqueOrThrow({ where: { id: article.id } });
  await assert.rejects(db.newsCategory.delete({ where: { id: category.id } }), /Foreign key|constraint/i);
  result = await changeCategory(identity, { action: "rename", id: category.id, name: name + " renommée", updatedAt: category.updatedAt });
  const renamed = await db.article.findUniqueOrThrow({ where: { id: article.id } });
  assert.equal(renamed.category, name + " renommée");
  assert.equal((await findPublishedArticle(article.slug))?.category, renamed.category);
  assert.ok(renamed.updatedAt > before.updatedAt);
  await assert.rejects(updateAdminArticle(identity, article.id, { action: "save", updatedAt: published.updatedAt, article: { ...input, category: renamed.category } }), /autre fenêtre/);
  await assert.rejects(createAdminArticle(identity, { action: "create", article: { ...input, slug: slug(), category: "inconnue-" + randomUUID() } }));
  category = result.categories.find((item) => item.id === category.id)!;
  const replacement = result.categories.find((item) => item.name === "Le club")!;
  await changeCategory(identity, { action: "delete", id: category.id, replacementId: replacement.id, updatedAt: category.updatedAt });
  const moved = await db.article.findUniqueOrThrow({ where: { id: article.id } });
  assert.equal(moved.category, replacement.name);
  for (const field of ["id", "slug", "title", "body", "status", "coverImageUrl", "coverWidth", "coverHeight"] as const) assert.equal(moved[field], before[field]);
  assert.equal(moved.publishedAt?.toISOString(), before.publishedAt?.toISOString());
  assert.equal(await db.newsCategory.count({ where: { id: category.id } }), 0);
});

test("category operations reject stale versions, self replacement and concurrent duplicate renames", async () => {
  const { changeCategory } = await import("../lib/news/categories");
  process.env.ADMIN_EMAIL = "editor@example.test";
  const identity = { subject: "category-race-test", email: "editor@example.test" };
  const name = `Version ${randomUUID()}`;
  const initial = await changeCategory(identity, { action: "create", name });
  const category = initial.categories.find((item) => item.name === name)!;
  await assert.rejects(changeCategory(identity, { action: "delete", id: category.id, replacementId: category.id, updatedAt: category.updatedAt }), /autre catégorie/);
  const results = await Promise.allSettled(["A", "B"].map((suffix) => changeCategory(identity, { action: "rename", id: category.id, updatedAt: category.updatedAt, name: `${name} ${suffix}` })));
  assert.equal(results.filter((item) => item.status === "fulfilled").length, 1);
  assert.equal(results.filter((item) => item.status === "rejected").length, 1);
  await assert.rejects(changeCategory(identity, { action: "delete", id: category.id, replacementId: initial.categories.find((item) => item.name === "Le club")!.id, updatedAt: category.updatedAt }), /autre fenêtre/);
});

test("ordered albums persist, mirror their first cover, preserve old-client text edits and never delete provider assets", async () => {
  const { createAdminArticle, updateAdminArticle, readAdminArticle } = await import("../lib/news/admin");
  const { savedGallery } = await import("../lib/media/gallery");
  process.env.ADMIN_EMAIL = "editor@example.test";
  const identity = { subject: "album-test", email: "editor@example.test" };
  const assets = await Promise.all([0, 1, 2].map((index) => {
    const id = randomUUID(), key = `usma/news/test/${id}`;
    return db.mediaAsset.create({ data: { id, provider: "cloudinary", namespace: "test-cloud", storageKey: key, sourceUrl: `https://res.cloudinary.com/test-cloud/image/upload/v12345/${key}.webp`, version: "12345", format: "webp", width: index ? 1600 : 800, height: index ? 900 : 1200, bytes: 10000, originalName: `album-${index}.webp`, createdBy: "test-owner", environment: "test", state: "READY", expiresAt: new Date(Date.now() + 600000) } });
  }));
  const [first, second, third] = assets;
  const input = { title: "Album avec orientations mixtes", slug: slug(), excerpt: "Introduction suffisamment longue.", body: "Les photos et le texte doivent rester associés après chaque enregistrement.", category: "Le club", cover: "none", galleryAssetIds: [first.id, second.id], coverAssetId: first.id };
  const created = (await createAdminArticle(identity, { action: "create", article: input })).article!;
  assert.deepEqual(created.photos!.map((item) => item.id), input.galleryAssetIds);
  assert.equal((await db.article.findUniqueOrThrow({ where: { id: created.id } })).coverImageUrl, first.sourceUrl);
  await assert.rejects(db.articlePhoto.create({ data: { articleId: created.id, mediaAssetId: third.id, position: 8 } }));
  const published = await updateAdminArticle(identity, created.id, { action: "publish", updatedAt: created.updatedAt });
  const oldInput = { title: "Texte modifié depuis un ancien éditeur", slug: input.slug, excerpt: input.excerpt, body: input.body, category: input.category, cover: "none" };
  const oldSaved = await updateAdminArticle(identity, created.id, { action: "save", updatedAt: published.updatedAt, article: oldInput });
  assert.deepEqual((await savedGallery(created.id)).map((item) => item.id), input.galleryAssetIds);
  await assert.rejects(updateAdminArticle(identity, created.id, { action: "save", updatedAt: oldSaved.updatedAt, article: { ...oldInput, coverAssetId: third.id } }), /nouvel éditeur/);
  const reordered = await updateAdminArticle(identity, created.id, { action: "save", updatedAt: oldSaved.updatedAt, article: { ...input, galleryAssetIds: [second.id, first.id], coverAssetId: second.id } });
  assert.equal(reordered.photo!.id, second.id);
  assert.deepEqual((await savedGallery(created.id)).map((item) => item.id), [second.id, first.id]);
  assert.equal((await findPublishedArticle(input.slug))?.coverImageUrl, second.sourceUrl);
  await assert.rejects(updateAdminArticle(identity, created.id, { action: "save", updatedAt: oldSaved.updatedAt, article: { ...input, galleryAssetIds: [], coverAssetId: null } }), /autre fenêtre/);
  assert.equal((await savedGallery(created.id)).length, 2);
  const reused = (await createAdminArticle(identity, { action: "create", article: { ...input, slug: slug() } })).article!;
  assert.deepEqual(reused.galleryAssetIds, input.galleryAssetIds);
  const cleared = await updateAdminArticle(identity, created.id, { action: "save", updatedAt: reordered.updatedAt, article: { ...input, galleryAssetIds: [], coverAssetId: null } });
  assert.equal(cleared.photos!.length, 0);
  assert.equal((await savedGallery(created.id)).length, 0);
  assert.equal(await db.mediaAsset.count({ where: { id: { in: assets.map((item) => item.id) } } }), 3);
  assert.equal((await readAdminArticle(identity, reused.id)).photos!.length, 2);
});

test("unverified, unknown or inconsistent gallery references cannot partially overwrite an article", async () => {
  const { createAdminArticle, updateAdminArticle } = await import("../lib/news/admin");
  process.env.ADMIN_EMAIL = "editor@example.test";
  const identity = { subject: "album-invalid-test", email: "editor@example.test" };
  const input = { title: "Article conservé", slug: slug(), excerpt: "Introduction suffisamment longue.", body: "Un article qui ne doit pas être remplacé après une sélection invalide.", category: "Le club", cover: "none" };
  const article = (await createAdminArticle(identity, { action: "create", article: input })).article!;
  const id = randomUUID();
  await db.mediaAsset.create({ data: { id, provider: "cloudinary", namespace: "test-cloud", storageKey: `usma/news/test/${id}`, originalName: "pending.webp", createdBy: "test-owner", environment: "test", expiresAt: new Date(Date.now() + 600000) } });
  for (const asset of [id, randomUUID()]) {
    await assert.rejects(updateAdminArticle(identity, article.id, { action: "save", updatedAt: article.updatedAt, article: { ...input, title: "Ne pas conserver ce titre", galleryAssetIds: [asset], coverAssetId: asset } }));
  }
  await assert.rejects(updateAdminArticle(identity, article.id, { action: "save", updatedAt: article.updatedAt, article: { ...input, galleryAssetIds: [id], coverAssetId: randomUUID() } }));
  const after = await db.article.findUniqueOrThrow({ where: { id: article.id } });
  assert.equal(after.title, input.title); assert.equal(after.updatedAt.toISOString(), article.updatedAt);
  assert.equal(await db.articlePhoto.count({ where: { articleId: article.id } }), 0);
});


test("empty categories delete directly; a stale empty count never deletes articles without a replacement", async () => {
  const { changeCategory } = await import("../lib/news/categories");
  process.env.ADMIN_EMAIL = "editor@example.test";
  const identity = { subject: "category-empty", email: "editor@example.test" };
  const name = `Vide ${randomUUID()}`;
  let result = await changeCategory(identity, { action: "create", name });
  const empty = result.categories.find(item => item.name === name)!;
  await changeCategory(identity, { action: "delete", id: empty.id, updatedAt: empty.updatedAt });
  assert.equal(await db.newsCategory.findUnique({ where: { id: empty.id } }), null);
  result = await changeCategory(identity, { action: "create", name });
  const stale = result.categories.find(item => item.name === name)!;
  const article = await db.article.create({ data: { slug: slug(), title: "Article arrivé après ouverture", excerpt: "Une introduction conservée.", body: "Son statut et son lien doivent être conservés.", category: name, status: "ARCHIVED" } });
  await assert.rejects(changeCategory(identity, { action: "delete", id: stale.id, updatedAt: stale.updatedAt }), /contient des articles/);
  assert.equal((await db.article.findUniqueOrThrow({ where: { id: article.id } })).category, name);
  const replacement = result.categories.find(item => item.name === "Le club")!;
  await changeCategory(identity, { action: "delete", id: stale.id, updatedAt: stale.updatedAt, replacementId: replacement.id });
  const moved = await db.article.findUniqueOrThrow({ where: { id: article.id } });
  assert.equal(moved.category, replacement.name);
  assert.equal(moved.status, "ARCHIVED"); assert.equal(moved.slug, article.slug);
});


test('spotlight article query requests only its bounded four published summaries', async () => {
 const rows=await getPublishedArticles(4);assert.equal(rows.length,4);
 assert.ok(rows.every(row=>!('body' in row)));
 assert.ok((await getPublishedArticles(999)).length<=20);
});
