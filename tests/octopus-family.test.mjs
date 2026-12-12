import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const read=(path)=>readFileSync(new URL('../'+path,import.meta.url));
const files=['data/critters.json','data/critters-rebalanced.json'];
const reg=new Map(JSON.parse(read(files[0])).species.map(row=>[row.speciesId,row]));
const game=read('game.js').toString();
const base='cr-165-fumefin', evolved='cr-166-acidillo';

test('Octopus battle assets fill two existing slots, with exact art dimensions and no duplicate sprites',()=>{
 const hashes=new Set();
 for(const filename of files){
  const roster=JSON.parse(read(filename)).species;
  assert.equal(new Set(roster.map(q=>q.speciesId)).size,211);
  const lookup=new Map(roster.map(q=>[q.speciesId,q]));
  for(const [id,name,types,alias,legacyId] of [[base,'Plip',['Water'],'Fumefin','cr-155-fumefin'],[evolved,'Oculurker',['Water','Psychic'],'Acidillo','cr-156-acidillo']]){
   const q=lookup.get(id);
   assert.equal(q.name,name);
   assert.deepEqual(q.types,types);
   assert.equal(q.legacyDisplayName,alias);
   assert.equal(q.legacySpeciesId,legacyId);
   assert.equal(q.art.status,'ready');
   for(const p of [q.art.spritePath,q.art.rearSpritePath]){
    const png=read(p);
    assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.equal(png.readUInt32BE(16),96);
    assert.equal(png.readUInt32BE(20),96);
    assert.equal(png[25],6);
    hashes.add(createHash('sha256').update(png).digest('hex'));
   }
  }
 }
 assert.equal(hashes.size,4);
});

test('Route 58 has a catchable Plip, which evolves to Oculurker on leveling up from Lv 22',()=>{
 const ctx=vm.createContext({speciesFor:p=>reg.get(p.speciesId),speciesRegistry:reg,worldHour:()=>12,s:{inventory:{},badges:2},breedingLegendary:()=>false});
 vm.runInContext(game.slice(game.indexOf('function resolveHoshinoHabitat('),game.indexOf('function hoshinoEncounterLocation(')),ctx);
 vm.runInContext(game.slice(game.indexOf('const EVOLUTION_STONE_TYPES='),game.indexOf('function registerEvolution(')),ctx);
 const data=JSON.parse(read('data/hoshino-world-design-09.critters.json'));
 const zoneMeta=Object.values(data.region.encounterConfig).find(q=>q.name==='Route 58 — water habitat');
 assert.ok(zoneMeta);
 const z=ctx.resolveHoshinoHabitat(zoneMeta,reg,true);
 const pool=ctx.addApprovedHoshinoEncounters(z,reg);
 assert.ok(pool.entries.some(e=>e.speciesId===base && e.min===17 && e.max===23 && e.weight>0));
 assert.ok(!pool.entries.some(e=>e.speciesId===evolved));
 assert.equal(reg.get(evolved).evolvesFrom,base);
 const critter={speciesId:base,level:22,hp:10};
 assert.equal(ctx.evolutionReady(critter),false);
 critter.level=23;
 assert.equal(ctx.evolutionReady(critter),true);
 assert.equal(ctx.evolutionRule(critter).speciesId,evolved);
});

test('The Marsh Gym retains its Venom coverage, exact team counts, and levels',()=>{
 const text=game.slice(game.indexOf("{id:'marshTown',room:"),game.indexOf("{id:'canyonTown',room:"));
 const rows=[...text.matchAll(/speciesId:'([^']+)',level:(\d+)/g)];
 assert.deepEqual(rows.map(q=>+q[2]),[22,23,23,24,24,25,26,27,28]);
 for(const [,id] of rows) assert.ok(reg.get(id).types.includes('Venom'),id);
});
