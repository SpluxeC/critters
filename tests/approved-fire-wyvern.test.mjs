import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const json=p=>JSON.parse(read(p));
const rows=json('data/critters.json').species;
const reg=new Map(rows.map(s=>[s.speciesId,s]));
const moves=new Set(json('data/moves.json').moves.map(m=>m.id));
const game=read('game.js').toString();
const ids=['cr-177-cindlet','cr-178-flarefox','cr-179-coalbit'];
test('Pompom, Gustle and Skorvyr use the exact approved battle art and preserve old IDs',()=>{
 const staged=json('data/critters-rebalanced.json').species;
 assert.equal(reg.size,212);
 assert.deepEqual(staged.map(s=>s.speciesId),rows.map(s=>s.speciesId));
 const expected=[
  ['Pompom','Cindlet','6fc6a883333d','9160b13dc153'],
  ['Gustle','Flarefox','f76cff22a846','d36baf399bfe'],
  ['Skorvyr','Coalbit','6aa6f43d8658','f18d7fe5db6f'],
 ];
 for(const [i,id] of ids.entries()){
  const s=reg.get(id),[name,legacy,...hashes]=expected[i];
  assert.equal(s.name,name);assert.equal(s.legacyDisplayName,legacy);
  assert.deepEqual(s.types,['Fire']);
  assert.equal(s.art.status,'ready');assert.deepEqual(staged.find(r=>r.speciesId===id),s);
  assert.ok(s.levelUp.every(m=>moves.has(m.moveId)));
  for(const [k,path] of [s.art.spritePath,s.art.rearSpritePath].entries()){
   const png=read(path);assert.equal(png.readUInt32BE(16),96);assert.equal(png.readUInt32BE(20),96);
   assert.equal(png[25],6);assert.ok(createHash('sha256').update(png).digest('hex').startsWith(hashes[k]));
  }
 }
});
test('Pompom is the only native wild form and both existing level thresholds work in Hoshino',()=>{
 const c=vm.createContext({speciesFor:p=>reg.get(p.speciesId),speciesRegistry:reg,worldHour:()=>12,breedingLegendary:()=>false,s:{area:'village',inventory:{},badges:0}});
 vm.runInContext(game.slice(game.indexOf('const EVOLUTION_STONE_TYPES='),game.indexOf('function registerEvolution(')),c);
 vm.runInContext(game.slice(game.indexOf('function resolveHoshinoHabitat('),game.indexOf('function hoshinoEncounterLocation(')),c);
 const cfg=Object.values(json('data/hoshino-world-design-09.critters.json').region.encounterConfig).find(x=>x.name==='Route 3 — wild habitat');
 const z=c.resolveHoshinoHabitat(cfg,reg,false),p=c.addApprovedHoshinoEncounters(z,reg);
 assert.equal(p.rate,z.rate);assert.deepEqual(p.entries.slice(0,z.entries.length),z.entries);
 const hits=p.entries.filter(e=>ids.includes(e.speciesId));assert.equal(hits.length,1);
 assert.equal(hits[0].speciesId,ids[0]);assert.equal(hits[0].min,5);assert.equal(hits[0].max,9);assert.equal(hits[0].weight,6);
 for(const [i,l] of [[0,12],[1,28]]){
  assert.equal(reg.get(ids[i+1]).evolvesFrom,ids[i]);
  const q={speciesId:ids[i],level:l-1,hp:1};
  assert.equal(c.evolutionReady(q),false);q.level++;
  assert.equal(c.evolutionReady(q),true);assert.equal(c.evolutionRule(q).speciesId,ids[i+1]);
 }
 assert.equal(c.evolutionRule({speciesId:ids[2]})??null,null);
});
