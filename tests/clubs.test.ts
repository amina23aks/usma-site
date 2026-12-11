import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { algerianClubs, findClub, searchClubs } from "../lib/clubs/catalogue";
test("club catalogue has 48 distinct verified local crests and no runtime external image URLs", () => {
  assert.equal(algerianClubs.length,48); assert.equal(new Set(algerianClubs.map(c=>c.id)).size,48);
  assert.equal(algerianClubs.filter(c=>c.division==='Ligue 1').length,16);
  assert.equal(algerianClubs.filter(c=>c.division==='Ligue 2').length,32);
  for(const club of algerianClubs){assert.ok(club.code);assert.ok(club.logo.startsWith('/images/'));assert.ok(existsSync('public'+club.logo));}
});
test("opponent search accepts French/Arabic aliases, accents and abbreviations without confusing clubs",()=>{
  assert.equal(findClub('mca')?.name,'MC Alger');assert.equal(findClub('M.C. Alger')?.name,'MC Alger');assert.equal(findClub('مولودية الجزائر')?.code,'MCA');
  assert.equal(findClub('ES Setif')?.name,'ES Sétif');assert.equal(findClub('crb')?.name,'CR Belouizdad');assert.equal(findClub('CR Beni Thour')?.code,'CRBT');
  assert.equal(searchClubs('').length,48);assert.ok(searchClubs('m').some(c=>c.code==='MCA'));assert.ok(!searchClubs('USMA').some(c=>c.id==='dz-673'));
  assert.equal(findClub('Unknown club'),undefined);assert.equal(findClub(''),undefined);
});

test('Black Bulls aliases resolve to a local crest on existing result cards without a database rewrite',()=>{for(const name of ['Black Bulls','Black Bulls Maputo','Associação Black Bulls'])assert.equal(findClub(name)?.logo,'/images/clubs/mz-black-bulls.webp');assert.ok(existsSync('public/images/clubs/mz-black-bulls.webp'));});
