import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync,statSync } from 'node:fs';
import { honours,milestones } from '../lib/club-content';
import { honourEditionStory } from '../lib/honours-editions';
import { editorialPhotos } from '../lib/editorial-photos';
import { reviewedPlayerPortrait } from '../lib/players/portraits';
import { lfpSquadSnapshot } from '../lib/players/lfp-snapshot';

test('each dated title has its own factual edition entry; senior and D2 totals remain separate',()=>{
 assert.equal(honours.filter(h=>h.id!=='division-deux').reduce((n,h)=>n+h.years.length,0),25);
 for(const h of honours){assert.equal(new Set(h.years).size,h.years.length);for(const y of h.years)assert.ok(honourEditionStory(h.id,y));}
 assert.equal(honours.find(h=>h.id==='division-deux')?.years.length,4);
 for(const chapter of milestones){const photo=editorialPhotos.find(p=>p.key===chapter.image);assert.ok(photo);assert.ok(!chapter.image.startsWith('trophy'));}
});
test('a reviewed portrait requires matching source ID, official URL and player name',()=>{
 const imported=lfpSquadSnapshot.filter(p=>editorialPhotos.some(a=>a.key===`player-${p.sourceId}`));assert.equal(imported.length,26);
 for(const p of imported){const key=`lfp:${p.sourceId}`,url=`https://www.lfp.dz/fr/player/${p.sourceId}`;assert.ok(reviewedPlayerPortrait(key,url,p.name));assert.ok(reviewedPlayerPortrait(key,url,p.name.toLowerCase()));assert.equal(reviewedPlayerPortrait(key,url,'Autre joueur'),null);assert.equal(reviewedPlayerPortrait(null,url,p.name),null);assert.equal(reviewedPlayerPortrait(key,'https://example.test/',p.name),null);}
 assert.equal(new Set(editorialPhotos.map(p=>p.key)).size,editorialPhotos.length);
 for(const p of editorialPhotos){assert.ok(existsSync(`public${p.src}`));assert.ok(statSync(`public${p.src}`).size<300*1024);assert.equal(new URL(p.source).protocol,'https:');if(p.key.startsWith('player-'))assert.ok(p.usmaKit);assert.ok(p.author&&p.license&&p.width>0&&p.height>0);assert.ok(p.display.zoom>=1&&p.display.zoom<=2);assert.match(p.display.position,/^\d+% \d+%$/);assert.match(p.src,/^\/images\/editorial\/(archive-\d{4}|player-\d+)\.webp$/);}
});
