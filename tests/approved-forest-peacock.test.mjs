import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const json=p=>JSON.parse(read(p));
const rows=json('data/critters.json').species;
const reg=new Map(rows.map(s=>[s.speciesId,s]));
const game=read('game.js').toString();
const entries=[
 ['cr-162-pyrelark','Trefoli',['Grass'],'Pyrelark','9b04e62baedf','0dcbded4ce91'],
 ['cr-205-pallowl','Grovestep',['Grass'],'Pallowl','a52b8c17c061','9d03e8251a6a'],
 ['cr-207-comboon','Acerox',['Grass','Rock'],'Comboon','7d1629dd965f','98f393b6e944'],
 ['cr-141-jabmink','Glint',['Flying'],'Jabmink','042e1a8218ea','4d581f5a4744'],
 ['cr-142-pummelkin','Kaleidra',['Flying','Electric'],'Pummelkin','b838a7f86bd6','5ad7e86fdf29'],
];
const moves=new Set(json('data/moves.json').moves.map(m=>m.id));
test('Approved forest and peacock art use the exact ten original sprite files and five existing IDs',()=>{
 const reb=json('data/critters-rebalanced.json').species;
 assert.equal(reg.size,211);
 assert.deepEqual(reb.map(s=>s.speciesId),rows.map(s=>s.speciesId));
 for(const [id,name,types,old,...hashes] of entries){
  const s=reg.get(id);
  assert.equal(s.name,name);
  assert.equal(s.legacyDisplayName,old);
  assert.deepEqual(s.types,types);
  assert.deepEqual(s,reb.find(r=>r.speciesId===id));
  assert.equal(s.art.status,'ready');
  for(const [i,path] of [s.art.spritePath,s.art.rearSpritePath].entries()){
   const png=read(path);
   assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
   assert.equal(png.readUInt32BE(16),96);
   assert.equal(png.readUInt32BE(20),96);
   assert.equal(png[25],6);
   assert.ok(createHash('sha256').update(png).digest('hex').startsWith(hashes[i]));
  }
  assert.ok(s.levelUp.every(m=>moves.has(m.moveId)));
 }
});
test('Forest and peacock evolve at their stated levels and retain their final forms',()=>{
 const c=vm.createContext({speciesFor:p=>reg.get(p.speciesId),speciesRegistry:reg,worldHour:()=>12,s:{inventory:{},badges:0}});
 vm.runInContext(game.slice(game.indexOf('const EVOLUTION_STONE_TYPES='),game.indexOf('function registerEvolution(')),c);
 for(const [fi,ti,level] of [[0,1,18],[1,2,32],[3,4,23]]){
  const from=entries[fi][0], to=entries[ti][0];
  assert.equal(reg.get(to).evolvesFrom,from);
  assert.equal(c.evolutionReady({speciesId:from,level:level-1,hp:1}),false);
  assert.equal(c.evolutionReady({speciesId:from,level,hp:1}),true);
  assert.equal(c.evolutionRule({speciesId:from}).speciesId,to);
 }
 for(const i of [2,4])assert.equal(c.evolutionRule({speciesId:entries[i][0]})??null,null);
});
test('Route 57 and Route 10 add only base forms and preserve authored pool entries and rate',()=>{
 const c=vm.createContext({breedingLegendary:()=>false});
 vm.runInContext(game.slice(game.indexOf('function resolveHoshinoHabitat('),game.indexOf('function hoshinoEncounterLocation(')),c);
 const cfg=Object.values(json('data/hoshino-world-design-09.critters.json').region.encounterConfig);
 for(const [i,name,min,max] of [[0,'Route 57 meadow',5,9],[3,'Route 10 — wild habitat',12,17]]){
  const z=c.resolveHoshinoHabitat(cfg.find(x=>x.name===name),reg,false);
  assert.ok(z);
  const p=c.addApprovedHoshinoEncounters(z,reg);
  assert.equal(p.rate,z.rate);
  assert.deepEqual(p.entries.slice(0,z.entries.length),z.entries);
  assert.equal(p.entries.filter(e=>entries.some(([id])=>id===e.speciesId)).length,1);
  const e=p.entries.find(e=>e.speciesId===entries[i][0]);
  assert.equal(e?.min,min);assert.equal(e.max,max);assert.equal(e.weight,6);
 }
});
test('Existing Gym team slots stay the same level and keep their Gym typing',()=>{
 for(const [a,b,type,lvls] of [
  ['canyonTown','volcanicTown','Rock',[30,34]],
  ['volcanicTown','snowTown','Fire',[33,37]],
  ['snowTown','highlandTown','Ice',[42,45]],
  ['highlandTown','ancientTown','Flying',[49,52]],
 ]){
  const text=game.slice(game.indexOf("{id:'"+a+"',room:"),game.indexOf("{id:'"+b+"',room:"));
  const rows=[...text.matchAll(/speciesId:'([^']+)',level:(\d+)/g)];
  const replacement={Rock:'cr-159-brookettle',Fire:'cr-103-charhoof',Ice:'cr-117-glacibun',Flying:'cr-141-jabmink'}[type];
  assert.ok(reg.get(replacement).types.includes(type));
  const replaced=rows.filter(q=>q[1]===replacement&&lvls.includes(+q[2]));
  assert.deepEqual(replaced.map(q=>+q[2]),lvls);
 }
});
