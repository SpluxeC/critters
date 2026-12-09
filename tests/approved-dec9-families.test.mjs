import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const map=JSON.parse(read('data/approved-dec9-mapping.json')),game=read('game.js').toString();
const registries=['critters.json','critters-rebalanced.json'].map(f=>new Map(JSON.parse(read('data/'+f)).species.map(p=>[p.speciesId,p])));
const registry=registries[0],moves=new Map(JSON.parse(read('data/moves.json')).moves.map(x=>[x.id,x]));
const load=(start,end,globals)=>{const ctx=vm.createContext(globals),a=game.indexOf(start),b=game.indexOf(end,a);assert.ok(a>=0&&b>a);vm.runInContext(game.slice(a,b),ctx);return ctx;};
test('Dec 9 all 17 named approved Critters have original transparent front/back battle art and stable names, IDs and links',()=>{
 assert.equal(new Set(map.readyIds).size,17);assert.equal(new Set(map.families.flatMap(f=>f.ids)).size,17);
 for(const reg of registries){
  assert.equal(reg.size,211);assert.equal([...reg.values()].filter(x=>x.art.status==='ready').length,178);
  for(const f of map.families){
   let lastBST=0;
   for(let i=0;i<f.ids.length;i++){
    const s=reg.get(f.ids[i]);assert.equal(s.name,f.names[i]);assert.deepEqual(s.types,f.types);assert.equal(s.legacyDisplayName,map.stableSlotAliases[s.speciesId]);
    assert.equal(s.art.status,'ready');
    for(const file of [s.art.spritePath,s.art.rearSpritePath]){const png=read(file);assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(png.readUInt32BE(16),96);assert.equal(png.readUInt32BE(20),96);assert.equal(png[25],6);}
    const bst=Object.values(s.baseStats).reduce((x,y)=>x+y,0);assert.ok(bst>lastBST);lastBST=bst;
    assert.equal(s.evolvesFrom,f.ids[i-1]);
    if(i<f.ids.length-1)assert.deepEqual(s.evolvesTo,{speciesId:f.ids[i+1],minLevel:f.levels[i],...(i===1&&f.condition?{condition:f.condition}:{}),...(i===0&&f.stone?{stone:f.stone}:{})});
    else assert.equal(s.evolvesTo,undefined);
    if(f.ids.length>1)assert.ok(s.habitats.every(h=>h.minLevel>=(f.levels[i-1]||1)&&h.maxLevel<(f.levels[i]||101)));
    for(const type of s.types)assert.ok(s.levelUp.some(l=>moves.get(l.moveId)?.type===type),'Native coverage: '+s.name+' '+type);
   }
  }
 }
 assert.equal(registry.get('cr-123-updrift').evolutionBranches.length,3);
});
test('Dec 9 family evolution thresholds and existing night condition work through production rules',()=>{
 let hour=12;
 const ctx=load('const EVOLUTION_STONE_TYPES=','function registerEvolution(',{speciesFor:p=>registry.get(p.speciesId),speciesRegistry:registry,worldHour:()=>hour,s:{inventory:{'Ghost Stone':1},badges:0}});
 for(const f of map.families.filter(f=>f.levels.length))for(let i=0;i<2;i++){
  hour=12;const p={speciesId:f.ids[i],level:f.levels[i]-1,hp:10};
  assert.equal(ctx.evolutionReady(p),false);p.level++;
  if(f.condition&&i===1){assert.equal(ctx.evolutionReady(p),false);hour=22;}
  if(f.stone&&i===0){assert.equal(ctx.evolutionReady(p),false);assert.equal(ctx.evolutionReady(p,true),true);}else assert.equal(ctx.evolutionReady(p),true);assert.equal(ctx.evolutionRule(p).speciesId,f.ids[i+1]);
 }
});
test('Dec 9 legacy display alias resolution keeps authored encounters valid and water only permits Water species',()=>{
 const ctx=load('function resolveHoshinoHabitat(','function hoshinoEncounterLocation(',{breedingLegendary:()=>false});
 for(const id of map.readyIds){
  const sp=registry.get(id),water=sp.types.includes('Water');
  const config={name:'alias test',rate:10,entries:[{species:sp.legacyDisplayName,min:7,max:13,weight:50,rarity:'common'}]};
  assert.equal(ctx.resolveHoshinoHabitat(config,registry,false).entries[0].speciesId,id);
  assert.equal(Boolean(ctx.resolveHoshinoHabitat(config,registry,true)),water);
 }
});
