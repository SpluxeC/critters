import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const ids=['cr-184-zappet','cr-185-sparkleap','cr-186-voltrit'];
const names=['Kapsul','Zirrun','Fulgaris'];
const aliases=['Zappet','Sparkleap','Voltrit'];
const registry=f=>new Map(JSON.parse(read('data/'+f)).species.map(p=>[p.speciesId,p]));
const game=read('game.js').toString();
test('Kapsul family occupies three existing slots; all six PNGs and actual Speed 167 are installed',()=>{
 for(const file of ['critters.json','critters-rebalanced.json']){
  const reg=registry(file);assert.equal(reg.size,211);
  for(let i=0;i<3;i++){
   const p=reg.get(ids[i]);assert.equal(p.name,names[i]);assert.equal(p.legacyDisplayName,aliases[i]);
   assert.deepEqual(p.types,['Steel','Electric']);assert.equal(p.role,i===0?'defender':'swift');
   assert.equal(p.evolvesFrom,ids[i-1]);assert.deepEqual(p.evolvesTo,i<2?{speciesId:ids[i+1],minLevel:[20,38][i]}:undefined);
   assert.equal(p.art.status,'ready');assert.notEqual(p.art.spritePath,p.art.rearSpritePath);
   assert.ok(p.habitats.every(h=>h.minLevel>=[1,20,38][i]));
   for(const path of [p.art.spritePath,p.art.rearSpritePath]){
    const img=read(path);assert.equal(img.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.equal(img.readUInt32BE(16),96);assert.equal(img.readUInt32BE(20),96);assert.equal(img[25],6);
   }
   assert.equal(Object.values(p.baseStats).reduce((a,b)=>a+b,0),[300,410,550][i]);
   assert.ok(p.levelUp.some(e=>e.moveId==='tin-tap'&&e.level===1));
   assert.ok(p.levelUp.some(e=>e.moveId==='spark-nudge'&&e.level===1));
  }
  assert.equal(reg.get(ids[2]).baseStats.speed,167);
  assert.ok([...reg.values()].filter(p=>p.speciesId!==ids[2]).every(p=>p.baseStats.speed<167));
  assert.ok([...reg.values()].filter(p=>p.art.status==='ready').length>=187);
 }
});
test('Production evolution gates are level 20/38 at any time of day',()=>{
 const reg=registry('critters.json');
 for(const hour of [12,23]){
  const ctx=vm.createContext({speciesFor:p=>reg.get(p.speciesId),speciesRegistry:reg,worldHour:()=>hour,s:{inventory:{},badges:0}});
  vm.runInContext(game.slice(game.indexOf('const EVOLUTION_STONE_TYPES='),game.indexOf('function registerEvolution(')),ctx);
  for(let i=0;i<2;i++){
   const p={speciesId:ids[i],level:[19,37][i],hp:10};
   assert.equal(ctx.evolutionReady(p),false);p.level++;assert.equal(ctx.evolutionReady(p),true);
   assert.equal(ctx.evolutionRule(p).speciesId,ids[i+1]);
  }
 }
});
test('Hoshino supplemental encounters are stage appropriate and existing encounter entries remain intact',()=>{
 const reg=registry('critters.json');
 const ctx=vm.createContext({breedingLegendary:()=>false});
 vm.runInContext(game.slice(game.indexOf('function resolveHoshinoHabitat('),game.indexOf('function hoshinoEncounterLocation(')),ctx);
 const ranges=[['Route 13 — wild habitat',14,18],['Route 30 — quarry chambers',26,30],['Ascension Pass — summit wilderness',57,65]];
 for(let i=0;i<3;i++){
  const [name,min,max]=ranges[i],entry={speciesId:'cr-022-pebblusk',min,max,weight:20,rarity:'common'};
  const zone=ctx.addApprovedHoshinoEncounters({name,aquatic:false,entries:[entry]},reg);
  assert.equal(zone.entries[0],entry);
  const added=zone.entries.find(e=>e.speciesId===ids[i]);assert.ok(added);assert.equal(added.min,min);assert.equal(added.max,max);
  assert.equal(ctx.addApprovedHoshinoEncounters({name,aquatic:true,entries:[entry]},reg).entries.length,1);
 }
});
test('Flying Gym retains Flying-type teams and original trainer levels; old elite loadouts remain legal',()=>{
 const reg=registry('critters.json');
 const block=game.slice(game.indexOf("{id:'highlandTown',room:"),game.indexOf("{id:'ancientTown',room:"));
 const rows=[...block.matchAll(/speciesId:'([^']+)',level:(\d+)/g)];
 assert.deepEqual(rows.map(r=>Number(r[2])),[46,47,47,48,48,49,49,49,50,50,50,51,52,53,54]);
 for(const [,id] of rows)assert.ok(reg.get(id).types.includes('Flying'),id);
 assert.ok(!rows.some(r=>ids.includes(r[1])));
 const elite=game.slice(game.indexOf('const PARAGON_MEMBERS='),game.indexOf('function buildChampionshipHall('));
 for(const match of elite.matchAll(/speciesId:'cr-184-zappet',level:(\d+),moves:\[([^\]]+)\]/g)){
  const level=Number(match[1]);
  for(const id of match[2].matchAll(/'([^']+)'/g))assert.ok(reg.get(ids[0]).levelUp.some(e=>e.moveId===id[1]&&e.level<=level),id[1]);
 }
});
