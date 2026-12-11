import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { getDatabaseClient } from '../lib/database/client';
import { listOpponentClubs, saveOpponentClub, opponentFields } from '../lib/clubs/admin';
import { createAdminMatch, updateAdminMatch } from '../lib/matches/admin';
const target = process.env.TEST_DATABASE_URL;
if (!target || !['localhost', '127.0.0.1'].includes(new URL(target).hostname) || new URL(target).pathname !== '/usma_test') throw new Error('Only isolated loopback usma_test is permitted.');
Object.assign(process.env, { DATABASE_URL: target, DIRECT_URL: target, APP_ENV: 'test', EXPECTED_DATABASE_NAME: 'usma_test', ADMIN_EMAIL: 'editor@example.test' });
delete process.env.VERCEL_ENV;
const db = getDatabaseClient(), identity = { subject: 'club-database', email: 'editor@example.test' };
const match = { opponent: '', competition: 'Coupe isolée', venue: '', kickoffAt: null, status: 'FINISHED', isHome: false, usmaGoals: 3, opponentGoals: 2 };
after(async () => { await db.$disconnect(); });
async function logo(width = 512) {
 const id = randomUUID(), key = `usma/news/test/${id}`;
 return db.mediaAsset.create({ data: { id, provider: 'cloudinary', namespace: 'test-cloud', storageKey: key, sourceUrl: `https://res.cloudinary.com/test-cloud/image/upload/v12345/${key}.webp`, version: '12345', format: 'webp', width, height: 512, bytes: 10000, originalName: 'club-logo.webp', createdBy: 'isolated', environment: 'test', state: 'READY', expiresAt: new Date(Date.now() + 600000) } });
}
test('club services require exact admin, reject catalogue duplicates and validate verified bounded logos', async () => {
 await assert.rejects(listOpponentClubs(null), /Connectez/);
 await assert.rejects(saveOpponentClub({ ...identity, email: 'other@example.test' }, {}), /autorisé/);
 for (const club of [{ name: 'MC Alger', code: 'ZZZ', logoAssetId: null }, { name: 'Nouveau club', code: 'MCA', logoAssetId: null }]) await assert.rejects(saveOpponentClub(identity, { action: 'create', club }), /catalogue/);
 for (const asset of [await logo(1200), { id: randomUUID() }]) await assert.rejects(saveOpponentClub(identity, { action: 'create', club: { name: 'Logo refusé', code: 'NOLOGO', logoAssetId: asset.id } }), /logo vérifié/);
 await assert.rejects(createAdminMatch(identity, { match: { ...match, opponent: 'Forgé', opponentLogoUrl: 'https://attacker.test/logo.png' } }));
});
test('club create/edit persists, canonicalizes aliases and updates fixture logo snapshots without changing scores or URLs', async () => {
 const asset = await logo(), name = `Club ${randomUUID()}`, code = randomUUID().replaceAll('-', '').slice(0, 12);
 const existing = await createAdminMatch(identity, { match: { ...match, opponent: name } });
 const club = await saveOpponentClub(identity, { action: 'create', club: { name, code, logoAssetId: asset.id } });
 const before = await db.match.findUniqueOrThrow({ where: { id: existing.id } });
 assert.equal(before.opponentLogoUrl, asset.sourceUrl);
 assert.notEqual(before.updatedAt.toISOString(), existing.updatedAt);
 assert.equal((await opponentFields(code)).opponent, name);
 assert.ok((await listOpponentClubs(identity)).clubs.some(item => item.id === club.id && item.logo === asset.sourceUrl));
 let created = await createAdminMatch(identity, { match: { ...match, opponent: name } });
 assert.equal(created.opponentLogoUrl, asset.sourceUrl);
 created = await updateAdminMatch(identity, created.id, { action: 'publish', updatedAt: created.updatedAt });
 const renamed = await saveOpponentClub(identity, { action: 'save', id: club.id, updatedAt: club.updatedAt, club: { name: name + ' renommé', code, logoAssetId: null } });
 assert.equal(renamed.logoAssetId, null);
 for (const original of [existing, created]) {
  const row = await db.match.findUniqueOrThrow({ where: { id: original.id } });
  assert.equal(row.opponent, renamed.name); assert.equal(row.opponentLogoUrl, null);
  assert.equal(row.slug, original.slug); assert.equal(row.isPublished, original.isPublished);
  assert.equal(row.usmaGoals, 3); assert.equal(row.opponentGoals, 2); assert.equal(row.isHome, false);
  await assert.rejects(updateAdminMatch(identity, row.id, { action: 'unpublish', updatedAt: original.updatedAt }), /autre fenêtre/);
 }
 assert.equal((await db.mediaAsset.findUniqueOrThrow({ where: { id: asset.id } })).state, 'READY');
 await assert.rejects(saveOpponentClub(identity, { action: 'save', id: club.id, updatedAt: club.updatedAt, club: { name, code, logoAssetId: null } }), /Actualisez/);
 await assert.rejects(saveOpponentClub(identity, { action: 'create', club: { name: renamed.name.toUpperCase(), code: 'OTHER', logoAssetId: null } }), /déjà/);
 await assert.rejects(saveOpponentClub(identity, { action: 'create', club: { name: 'Autre nom ' + randomUUID(), code, logoAssetId: null } }), /déjà/);
});
test('simultaneous duplicate club creation produces one record; free-text opponents remain supported', async () => {
 const name = `Concurrent ${randomUUID()}`, code = randomUUID().replaceAll('-', '').slice(0, 12);
 const results = await Promise.allSettled([0, 1].map(() => saveOpponentClub(identity, { action: 'create', club: { name, code, logoAssetId: null } })));
 assert.equal(results.filter(item => item.status === 'fulfilled').length, 1);
 assert.equal(await db.opponentClub.count({ where: { name } }), 1);
 const unknown = await createAdminMatch(identity, { match: { ...match, opponent: `Libre ${randomUUID()}` } });
 assert.equal(unknown.opponentLogoUrl, undefined);
});
