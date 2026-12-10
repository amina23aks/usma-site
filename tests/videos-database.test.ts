import test, { after } from "node:test";
import assert from "node:assert/strict";
import { getDatabaseClient } from "../lib/database/client";
import { readDatabaseConfig } from "../lib/database/config";
import { createAdminVideo, listAdminVideos, updateAdminVideo } from "../lib/videos/admin";
import { latestPublicVideos } from "../lib/videos/public";
if (!process.env.TEST_DATABASE_URL) throw new Error("Use isolated loopback usma_test.");
const target = new URL(process.env.TEST_DATABASE_URL);
if (!["localhost", "127.0.0.1"].includes(target.hostname) || target.pathname !== "/usma_test") throw new Error("Owner databases prohibited.");
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL; process.env.DIRECT_URL = process.env.TEST_DATABASE_URL;
process.env.APP_ENV = "test"; process.env.EXPECTED_DATABASE_NAME = "usma_test"; process.env.ADMIN_EMAIL = "editor@example.test"; delete process.env.VERCEL_ENV;
readDatabaseConfig();
const identity = { subject: "video-db-test", email: "editor@example.test" }, db = getDatabaseClient();
after(async () => { await db.$disconnect(); });
test("video services require the configured admin and enforce duplicate and malformed-record constraints", async () => {
  const permissions = await db.$queryRaw<Array<{ remove: boolean; create: boolean; migration_write: boolean }>>`SELECT has_table_privilege(current_user, 'club_videos', 'DELETE') AS remove, has_schema_privilege(current_user, 'public', 'CREATE') AS create, has_table_privilege(current_user, '_prisma_migrations', 'INSERT') AS migration_write`;
  assert.deepEqual(permissions[0], { remove: false, create: false, migration_write: false });
  const command = { action: "create", video: { title: "Bibliothèque isolée", url: "https://youtu.be/DbVideo0001" } };
  await assert.rejects(listAdminVideos(null), /Connectez/);
  await assert.rejects(createAdminVideo({ ...identity, email: "other@example.test" }, command), /autorisé/);
  const row = await createAdminVideo(identity, command); assert.equal(row.isPublished, true);
  await assert.rejects(createAdminVideo(identity, command));
  await assert.rejects(db.clubVideo.create({ data: { title: "Test", youtubeId: "../bad" } }));
  await assert.rejects(db.clubVideo.create({ data: { title: " ", youtubeId: "DbVideo0002" } }));
  await assert.rejects(updateAdminVideo(identity, "not-an-id", { action: "hide", updatedAt: row.updatedAt }), /Identifiant/);
});
test("five additions retain every record but display only the newest four; hiding backfills and edits keep order", async () => {
  const rows = [];
  for (let i = 0; i < 5; i++) {
    const row = await createAdminVideo(identity, { action: "create", video: { title: `Sélection ${i}`, url: `https://youtu.be/DbLatest00${i}` } });
    await db.clubVideo.update({ where: { id: row.id }, data: { createdAt: new Date(Date.UTC(2030, 0, i + 1)) } }); rows.push(row);
  }
  assert.deepEqual((await latestPublicVideos()).map(row => row.id), rows.slice(1).reverse().map(row => row.id));
  assert.equal(await db.clubVideo.count({ where: { id: { in: rows.map(row => row.id) } } }), 5);
  let latest = (await db.clubVideo.findUniqueOrThrow({ where: { id: rows[4].id } }));
  await updateAdminVideo(identity, latest.id, { action: "hide", updatedAt: latest.updatedAt.toISOString() });
  assert.deepEqual((await latestPublicVideos()).map(row => row.id), rows.slice(0, 4).reverse().map(row => row.id));
  const oldest = await db.clubVideo.findUniqueOrThrow({ where: { id: rows[0].id } });
  await updateAdminVideo(identity, oldest.id, { action: "save", updatedAt: oldest.updatedAt.toISOString(), video: { title: "Titre corrigé", url: `https://youtu.be/${oldest.youtubeId}` } });
  assert.equal((await latestPublicVideos())[3].title, "Titre corrigé");
  latest = await db.clubVideo.findUniqueOrThrow({ where: { id: latest.id } });
  await updateAdminVideo(identity, latest.id, { action: "show", updatedAt: latest.updatedAt.toISOString() });
  assert.equal((await latestPublicVideos())[0].id, latest.id);
  const page = await listAdminVideos(identity, 99999999); assert.equal(page.page, page.pages); assert.ok(page.videos.length <= 12);
});
test("stale and simultaneous edits cannot overwrite another editor's change", async () => {
  const row = await createAdminVideo(identity, { action: "create", video: { title: "Conflit isolé", url: "https://youtu.be/DbRace00001" } });
  const changes = await Promise.allSettled([updateAdminVideo(identity, row.id, { action: "hide", updatedAt: row.updatedAt }), updateAdminVideo(identity, row.id, { action: "save", updatedAt: row.updatedAt, video: { title: "Concurrent", url: `https://youtu.be/${row.youtubeId}` } })]);
  assert.equal(changes.filter(result => result.status === "fulfilled").length, 1);
  assert.equal(changes.filter(result => result.status === "rejected").length, 1);
  await assert.rejects(updateAdminVideo(identity, row.id, { action: "show", updatedAt: row.updatedAt }), /autre fenêtre/);
});
