import test from 'node:test';
import assert from 'node:assert/strict';
import { playerInput,playerCreate,playerUpdate } from '../lib/players/validation';
import { lfpSquadSnapshot } from '../lib/players/lfp-snapshot';
const input={name:'Joueur de test',position:'DEFENDER',role:'Défenseur',shirtNumber:null,nationality:'Algérie',biography:'',season:'2026/2027',photoAssetId:null};
test('player inputs preserve unknown numbers and reject invalid numbers, seasons, positions and privileged fields',()=>{
 assert.ok(playerInput.safeParse(input).success);assert.ok(playerInput.safeParse({...input,shirtNumber:1}).success);
 for(const change of [{shirtNumber:0},{shirtNumber:-1},{shirtNumber:100},{shirtNumber:1.5},{shirtNumber:'7'},{season:'2026/2028'},{season:'2026-2027'},{position:'COACH'},{name:'A'},{status:'PUBLISHED'},{sourceUrl:'https://attacker.test'},{photoUrl:'https://attacker.test/photo'},{photoAssetId:'not-uuid'}])assert.equal(playerInput.safeParse({...input,...change}).success,false);
 assert.equal(playerUpdate.safeParse({action:'save',updatedAt:'today',player:input}).success,false);
 assert.equal(playerCreate.safeParse({action:'import-lfp',publish:true}).success,false);
});
test('the dated LFP snapshot has 28 distinct valid draft-importable records and no invented portraits/ages',()=>{
 assert.equal(lfpSquadSnapshot.length,28);assert.equal(new Set(lfpSquadSnapshot.map(p=>p.sourceId)).size,28);
 for(const p of lfpSquadSnapshot){assert.ok(playerInput.safeParse({...input,name:p.name,position:p.position,role:p.role,shirtNumber:p.shirtNumber,nationality:p.nationality}).success);assert.ok(!('imageUrl'in p));assert.ok(!('age'in p));}
});
