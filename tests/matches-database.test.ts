import test, { after } from "node:test";
import assert from "node:assert/strict";
import { getDatabaseClient } from "../lib/database/client";
import { readDatabaseConfig } from "../lib/database/config";
import { createAdminMatch, listAdminMatches, readAdminMatch, updateAdminMatch } from "../lib/matches/admin";
if (!process.env.TEST_DATABASE_URL) throw new Error("Use only isolated loopback usma_test.");
const url = new URL(process.env.TEST_DATABASE_URL);
if (!["localhost", "127.0.0.1"].includes(url.hostname) || url.pathname !== "/usma_test") throw new Error("Never run write tests against owner data.");
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL; process.env.DIRECT_URL = process.env.TEST_DATABASE_URL; process.env.APP_ENV = "test"; process.env.EXPECTED_DATABASE_NAME = "usma_test"; process.env.ADMIN_EMAIL = "editor@example.test"; delete process.env.VERCEL_ENV; readDatabaseConfig();
const db = getDatabaseClient(), identity = { subject: "match-db-test", email: "editor@example.test" };
const input = { opponent: "Club de test", competition: "Coupe isolée", venue: "", kickoffAt: null, status: "SCHEDULED", isHome: false, usmaGoals: null, opponentGoals: null };
after(async () => { await db.$disconnect(); });
test("every match service requires the exact admin; new matches are private with unique fixed links", async () => {
  await assert.rejects(listAdminMatches(null), /Connectez/);
  await assert.rejects(createAdminMatch({ ...identity, email: "other@example.test" }, { match: input }), /autorisé/);
  const a = await createAdminMatch(identity, { match: input }), b = await createAdminMatch(identity, { match: input });
  assert.notEqual(a.slug, b.slug); assert.equal(a.isPublished, false); assert.equal(a.kickoffAt, null); assert.equal(a.usmaGoals, null);
  const changed = await updateAdminMatch(identity, a.id, { action: "save", updatedAt: a.updatedAt, match: { ...input, opponent: "Nom corrigé" } });
  assert.equal(changed.slug, a.slug); assert.equal(changed.isHome, false);
  await assert.rejects(updateAdminMatch(identity, a.id, { action: "save", updatedAt: a.updatedAt, match: input }), /autre fenêtre/);
});
test("match publication, 0–0, kickoff instants and unpublishing persist without losing sporting data", async () => {
  const created = await createAdminMatch(identity, { match: { ...input, kickoffAt: "2026-12-08T19:30:00+01:00", status: "FINISHED", usmaGoals: 0, opponentGoals: 0 } });
  assert.equal(created.kickoffAt, "2026-12-08T18:30:00.000Z");
  const published = await updateAdminMatch(identity, created.id, { action: "publish", updatedAt: created.updatedAt });
  assert.equal(published.isPublished, true); assert.equal(published.usmaGoals, 0); assert.equal(published.opponentGoals, 0);
  const hidden = await updateAdminMatch(identity, created.id, { action: "unpublish", updatedAt: published.updatedAt });
  const reread = await readAdminMatch(identity, hidden.id); assert.equal(reread.isPublished, false); assert.equal(reread.usmaGoals, 0); assert.equal(reread.kickoffAt, created.kickoffAt);
  await assert.rejects(db.match.update({ where: { id: hidden.id }, data: { usmaGoals: -1 } }));
});
test("invalid sporting results and unexpected privileged fields never write a match", async () => {
  const where = { opponent: "Invalid input isolated" };
  const before = await db.match.count({ where });
  for (const match of [{ ...input, isPublished: true }, { ...input, status: "FINISHED" }, { ...input, status: "LIVE", usmaGoals: 1 }, { ...input, status: "SCHEDULED", usmaGoals: 0, opponentGoals: 0 }]) await assert.rejects(createAdminMatch(identity, { match: { ...match, ...where } }));
  assert.equal(await db.match.count({ where }), before);
});

test("known opponent aliases use canonical catalogue names and safe local logos; custom opponents stay supported", async()=>{
  const created=await createAdminMatch(identity,{match:{...input,opponent:'mca'}});
  assert.equal(created.opponent,'MC Alger');
  const row=await db.match.findUniqueOrThrow({where:{id:created.id}});assert.equal(row.opponentLogoUrl,'/images/clubs/dz-677.webp');
  const edited=await updateAdminMatch(identity,created.id,{action:'save',updatedAt:created.updatedAt,match:{...input,opponent:'JSK'}});
  assert.equal(edited.opponent,'JS Kabylie');assert.equal(edited.slug,created.slug);
  await assert.rejects(createAdminMatch(identity,{match:{...input,opponent:'USMA'}}),/différent/);
});
