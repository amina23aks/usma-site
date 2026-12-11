import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { encode } from 'next-auth/jwt';
const base = process.env.HTTP_TEST_BASE_URL, database = process.env.HTTP_TEST_DATABASE_URL;
if (!base || !database || !['localhost', '127.0.0.1'].includes(new URL(base).hostname) || !['localhost', '127.0.0.1'].includes(new URL(database).hostname) || new URL(database).pathname !== '/usma_test') throw new Error('Only isolated loopback HTTP and database.');
async function cookie(verified = true) { return 'next-auth.session-token=' + await encode({ secret: process.env.NEXTAUTH_SECRET!, maxAge: 3600, token: { sub: 'clubs-http', email: 'editor@example.test', provider: 'google', googleVerified: verified } }); }
async function request(path: string, body?: unknown, auth?: string, origin = base) { return fetch(base + path, { method: body ? 'POST' : 'GET', headers: { ...(auth ? { Cookie: auth } : {}), ...(body ? { 'Content-Type': 'application/json', Origin: origin! } : {}) }, body: body ? JSON.stringify(body) : undefined }); }
test('clubs endpoint protects private catalogue writes and refuses forged logo URLs', async () => {
 for (const body of [undefined, {}]) { const response = await request('/api/admin/clubs', body); assert.equal(response.status, 401); assert.equal(response.headers.get('cache-control'), 'no-store'); }
 assert.equal((await request('/api/admin/clubs', undefined, await cookie(false))).status, 401);
 const auth = await cookie();
 assert.equal((await request('/api/admin/clubs', {}, auth, 'https://attacker.test')).status, 403);
 assert.equal((await request('/api/admin/clubs', { action: 'create', club: { name: 'Forgé', code: 'FAKE', logoAssetId: null, logoUrl: 'https://evil.test/logo' } }, auth)).status, 422);
 const response = await request('/api/admin/clubs', undefined, auth); assert.equal(response.status, 200); assert.equal(response.headers.get('cache-control'), 'no-store'); assert.equal((await response.json()).ready, true);
});
test('a saved custom opponent can be selected and renamed through HTTP while preserving a published visitor result', async () => {
 const auth = await cookie(), name = 'Club HTTP ' + randomUUID(), code = randomUUID().replaceAll('-', '').slice(0, 12);
 const response = await request('/api/admin/clubs', { action: 'create', club: { name, code, logoAssetId: null } }, auth);
 assert.equal(response.status, 200); const { club } = await response.json();
 const fixture = { opponent: code, competition: 'Coupe HTTP', venue: '', kickoffAt: null, status: 'FINISHED', isHome: false, usmaGoals: 0, opponentGoals: 0 };
 const created = await request('/api/admin/matches', { match: fixture }, auth); assert.equal(created.status, 201); const { match } = await created.json(); assert.equal(match.opponent, name);
 const published = await fetch(`${base}/api/admin/matches/${match.id}`, { method: 'PATCH', headers: { Cookie: auth, Origin: base!, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'publish', updatedAt: match.updatedAt }) }); assert.equal(published.status, 200);
 const next = name + ' renommé';
 assert.equal((await request('/api/admin/clubs', { action: 'save', id: club.id, updatedAt: club.updatedAt, club: { name: next, code, logoAssetId: null } }, auth)).status, 200);
 const visitor = await fetch(`${base}/matchs/${match.slug}`); assert.equal(visitor.status, 200); const html = await visitor.text(); assert.ok(html.includes(next)); assert.match(html, /0 – 0/);
 assert.equal((await request('/api/admin/clubs', { action: 'save', id: club.id, updatedAt: club.updatedAt, club: { name, code, logoAssetId: null } }, auth)).status, 409);
});
