import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const json=p=>JSON.parse(read(p));
const game=read('game.js').toString();
const main=json('data/critters.json');
const id=['cr-119-rimesnout','cr-212-rimesnout-middle','cr-120-snowwhisk'];
const registry=new Map(main.species.map(sp=>[sp.speciesId,sp]));
test('Rimesnout gains only the #212 middle slot, keeping existing Critter IDs and both catalog entries in parity',()=>{
 assert.equal(main.species.length,212);
 const alt=json('data/critters-rebalanced.json');
 assert.deepEqual(alt.species,main.species);
 assert.equal(main.species[211].speciesId,id[1]);
 assert.equal(registry.get(id[0]).legacySpeciesId,'cr-089-rimesnout');
 assert.equal(registry.get(id[2]).legacySpeciesId,'cr-090-snowwhisk');
 assert.equal(registry.get('cr-148-sootsprite').name,'Cinderwisp');
 assert.deepEqual(registry.get(id[0]).evolvesTo,{speciesId:id[1],minLevel:18});
 assert.equal(registry.get(id[1]).evolvesFrom,id[0]);
 assert.deepEqual(registry.get(id[1]).evolvesTo,{speciesId:id[2],minLevel:30,stone:'Ice Stone'});
 assert.equal(registry.get(id[2]).evolvesFrom,id[1]);
 assert.equal(registry.get(id[2]).evolvesTo,undefined);
});
test('all three forms provide distinct front and rear RGBA battle sprites',()=>{
 const images=[];
 for(const key of id){
  const sp=registry.get(key);
  assert.equal(sp?.art?.status,'ready');
  for(const path of [sp.art.spritePath,sp.art.rearSpritePath]){
   const png=read(path);
   assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[96,96,6]);
   images.push(png.toString('base64'));
  }
 }
 assert.equal(new Set(images).size,6);
});
test('the production evolution gates enforce the level and stone separately',()=>{
 const state={inventory:{'Ice Stone':1,'Fire Stone':1}};
 const src=game.slice(game.indexOf('const EVOLUTION_STONE_TYPES='),game.indexOf('function registerEvolution('));
 const ready=vm.runInNewContext(src+'\nevolutionReady',{speciesFor:p=>registry.get(p.speciesId),speciesRegistry:registry,s:state});
 const p=(i,level)=>({speciesId:id[i],level,hp:50});
 assert.equal(ready(p(0,17)),false);
 assert.equal(ready(p(0,18)),true);
 assert.equal(ready(p(0,18),true,'Ice Stone'),false);
 assert.equal(ready(p(1,29),true,'Ice Stone'),false);
 assert.equal(ready(p(1,30)),false);
 assert.equal(ready(p(1,30),true,'Fire Stone'),false);
 assert.equal(ready(p(1,30),true,'Ice Stone'),true);
 state.inventory['Ice Stone']=0;
 assert.equal(ready(p(1,30),true,'Ice Stone'),false);
 assert.equal(ready(p(2,100),true),false);
});
