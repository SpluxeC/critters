import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const ids=['cr-109-cliffmole','cr-149-rubblit','cr-183-rockoon'];
const names=['Rivvo','Chisarn','Tecturion'];
const aliases=['Cliffmole','Rubblit','Rockoon'];
const registry=f=>new Map(JSON.parse(read('data/'+f)).species.map(p=>[p.speciesId,p]));
const game=read('game.js').toString();
test('Rivvo, Chisarn and Tecturion occupy three existing slots with original battle sprites and 18/32 evolution',()=>{
 for(const file of ['critters.json','critters-rebalanced.json']){
  const reg=registry(file);assert.equal(reg.size,211);
  for(let i=0;i<3;i++){
   const p=reg.get(ids[i]);assert.equal(p.name,names[i]);assert.equal(p.legacyDisplayName,aliases[i]);
   assert.deepEqual(p.types,['Steel','Ground']);assert.equal(p.role,'defender');
   assert.equal(p.evolvesFrom,ids[i-1]);assert.deepEqual(p.evolvesTo,i<2?{speciesId:ids[i+1],minLevel:[18,32][i]}:undefined);
   assert.equal(p.art.status,'ready');assert.notEqual(p.art.spritePath,p.art.rearSpritePath);
   assert.ok(p.habitats.every(h=>h.minLevel>=[1,18,32][i]&&h.maxLevel<[18,32,101][i]));
   for(const path of [p.art.spritePath,p.art.rearSpritePath]){
    const img=read(path);assert.equal(img.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.equal(img.readUInt32BE(16),96);assert.equal(img.readUInt32BE(20),96);assert.equal(img[25],6);
   }
   assert.equal(Object.values(p.baseStats).reduce((a,b)=>a+b,0),[300,410,520][i]);
   assert.ok(p.baseStats.defense>p.baseStats.attack);
  }
  assert.ok([...reg.values()].filter(p=>p.art.status==='ready').length>=184);
 }
});
test('Production evolution requirements are 18 and 32, without a stone, badge or night requirement',()=>{
 const reg=registry('critters.json');
 const ctx=vm.createContext({speciesFor:p=>reg.get(p.speciesId),speciesRegistry:reg,worldHour:()=>12,s:{inventory:{},badges:0}});
 vm.runInContext(game.slice(game.indexOf('const EVOLUTION_STONE_TYPES='),game.indexOf('function registerEvolution(')),ctx);
 for(let i=0;i<2;i++){
  const p={speciesId:ids[i],level:[17,31][i],hp:10};
  assert.equal(ctx.evolutionReady(p),false);p.level++;assert.equal(ctx.evolutionReady(p),true);
  assert.equal(ctx.evolutionRule(p).speciesId,ids[i+1]);
 }
});
test('Hoshino aliases continue to resolve the existing late Rockoon encounters, with earlier habitat access for Rivvo and Chisarn',()=>{
 const reg=registry('critters.json');
 const ctx=vm.createContext({breedingLegendary:()=>false});
 vm.runInContext(game.slice(game.indexOf('function resolveHoshinoHabitat('),game.indexOf('function hoshinoEncounterLocation(')),ctx);
 const config={rate:16,name:'Route 54 — ancient desert approach',entries:[{species:'Rockoon',min:50,max:53,weight:16,rarity:'uncommon'}]};
 assert.equal(ctx.resolveHoshinoHabitat(config,reg,false).entries[0].speciesId,ids[2]);
 const earlier=[['Route 6 — wild habitat',10,15],['Route 26 — mountain foothills',25,30]];
 for(let i=0;i<earlier.length;i++){
  const [name,min,max]=earlier[i];
  const zone=ctx.addApprovedHoshinoEncounters({name,aquatic:false,entries:[{speciesId:'cr-022-pebblusk',min,max}]},reg);
  const entry=zone.entries.find(e=>e.speciesId===ids[i]);assert.ok(entry);assert.equal(entry.min,min);assert.equal(entry.max,max);
 }
});
test('Rock Gym retains Rock-type teams, levels and size after the three slots change type',()=>{
 const reg=registry('critters.json');
 const block=game.slice(game.indexOf("{id:'canyonTown',room:"),game.indexOf("{id:'volcanicTown',room:"));
 const rows=[...block.matchAll(/speciesId:'([^']+)',level:(\d+)/g)];
 assert.deepEqual(rows.map(r=>Number(r[2])),[27,28,28,29,29,30,30,31,31,31,32,33,34]);
 for(const [,id] of rows)assert.ok(reg.get(id).types.includes('Rock'),id);
 assert.ok(!rows.some(r=>ids.includes(r[1])));
});
