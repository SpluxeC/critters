import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const ids=['cr-146-flurryfin','cr-195-veilwhisk','cr-196-darklilt'];
const names=['Bajik','Pugnar','Colossar'];
const registryFiles=['critters.json','critters-rebalanced.json'];
const registry=f=>new Map(JSON.parse(read('data/'+f)).species.map(p=>[p.speciesId,p]));
test('Bajik, Pugnar and Colossar replace exactly three draft slots with the approved 28/42 evolution line and original sprite pairs',()=>{
 for(const f of registryFiles){
  const reg=registry(f);
  assert.equal(reg.size,211);
  for(let i=0;i<3;i++){
   const p=reg.get(ids[i]);assert.equal(p.name,names[i]);assert.deepEqual(p.types,['Steel','Fighting']);
   assert.equal(p.art.status,'ready');
   assert.equal(p.evolvesFrom,ids[i-1]);
   assert.deepEqual(p.evolvesTo,i<2?{speciesId:ids[i+1],minLevel:[28,42][i]}:undefined);
   assert.ok(p.habitats.every(h=>h.minLevel>=([1,28,42][i])&&h.maxLevel<([28,42,101][i])));
   assert.notEqual(p.art.spritePath,p.art.rearSpritePath);
   for(const path of [p.art.spritePath,p.art.rearSpritePath]){
    const img=read(path);assert.equal(img.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.equal(img.readUInt32BE(16),96);assert.equal(img.readUInt32BE(20),96);assert.equal(img[25],6);
   }
  }
  assert.ok([...reg.values()].filter(p=>p.art.status==='ready').length>=181);
  assert.equal(Object.values(reg.get(ids[2]).baseStats).reduce((a,b)=>a+b,0),550);
 }
});
test('The production evolution rule holds each stage until its approved level, then evolves without stones or time conditions',()=>{
 const reg=registry('critters.json'),game=read('game.js').toString();
 const ctx=vm.createContext({speciesFor:p=>reg.get(p.speciesId),speciesRegistry:reg,worldHour:()=>12,s:{inventory:{},badges:0}});
 vm.runInContext(game.slice(game.indexOf('const EVOLUTION_STONE_TYPES='),game.indexOf('function registerEvolution(')),ctx);
 for(let i=0;i<2;i++){
  const p={speciesId:ids[i],level:[27,41][i],hp:10};
  assert.equal(ctx.evolutionReady(p),false);p.level++;
  assert.equal(ctx.evolutionReady(p),true);
  assert.equal(ctx.evolutionRule(p).speciesId,ids[i+1]);
 }
});
