import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const game=read('game.js');
const catalog=JSON.parse(read('data/critters.json')).species;
const registry=new Map(catalog.map(s=>[s.speciesId,s]));
const source=JSON.parse(read('data/hoshino-world-design-09.critters.json'));
const byName=Object.fromEntries(catalog.map(s=>[s.name,s]));
const withSource=(blueprint,overrides={})=>{
 const capless={};
 const nav={valid:p=>!capless[[p.map,p.x,p.y]],endpoints:()=>[]};
 const runtime={
  blueprint,terrain:{cellSize:1},
  surface:{sample:(x,y)=>{
   const k=x+','+y,m=blueprint.region;
   return {position:{map:'region',x,y},tile:{terrain:m.terrain[y*m.w+x],encounter:m.encounters[k],landGrass:true}};
  },localOverride:()=>null},nav
 };
 return {...runtime,...overrides};
};
const ctx=({runtime,select=null,area='all',filter=false,hs=true}={})=>{
 const c=vm.createContext({
  hoshinoRuntime:runtime, hoshinoActive:()=>hs, speciesDataReady:true,speciesRegistry:registry,
  breedingLegendary:q=>q.types.some(t=>['Dragon','Primordial','Beast'].includes(t)), hoshinoLegendForActor:()=>null, storyFlag:()=>false,
  CRITTER_AREA_LABELS:{legacy:'Legacy area'}, strengths:{Grass:{},Fire:{},Flying:{}},critterBookType:'All',
  critterBookArea:area,critterBookSelected:select,critterBookSearch:'',critterBookDiscovery:'all',indexCatalogFiltersOpen:filter,
  critterIndexNumber:q=>+q.speciesId.substring(3,6), discoveryStatus:()=> 'unseen', collectionCounts:()=>({captured:0}),
  collectionProgressUI:()=>'',registeredLearnset:()=>[], escapeHtml:String, evolutionRules:q=>q.evolvesTo?[q.evolvesTo]:[],
  evolutionConditionLabel:q=>'Lv '+q.minLevel,
  critterArtwork:()=>'',critterTypeLabels:()=>'',completeCritterArt:()=>true,abilityHTML:()=>'',critterStatTable:()=>'',collectionSpeciesHistory:()=>'',evolutionChainInfo:()=>'',critterSpriteTag:()=>'<img>',encounterConditionsLabel:()=>'',
 });
 for(const [a,b] of [
  ['function hoshinoHabitatRule(','function hoshinoTallGrassTile('],
  ['function resolveHoshinoHabitat(','function hoshinoEncounterLocation('],
  ['// Index catch information uses the native encounter pools.', 'function indexTools(']
 ]){
  const i=game.indexOf(a),j=game.indexOf(b,i+1);
  assert.ok(i>=0&&j>i,'native Index projection not installed yet');
  vm.runInContext(game.slice(i,j),c);
 }
 return c;
};
test('Index projects native pools, including supplemental forms, water and local caves',()=>{
 const runtime=withSource(source),c=ctx({runtime});
 const result=c.buildHoshinoIndexHabitats(runtime,registry);
 for(const [name,area,min,max,method] of [
  ['Pompom','Route 3',5,9,'Tall grass'],
  ['Glint','Route 10',12,17,'Tall grass'],
  ['Trefoli','Route 57 meadow',5,9,'Tall grass'],
  ['Plip','Route 58',17,23,'Swimming'],
 ]){
  const rows=result.get(byName[name].speciesId);
  assert.equal(rows.length,1,name);
  assert.equal(rows[0].areaName,area);assert.equal(rows[0].minLevel,min);assert.equal(rows[0].maxLevel,max);assert.equal(rows[0].method,method);
  assert.equal(rows[0].rarity,'uncommon');
 }
 assert.ok([...result.values()].flat().some(x=>x.method==='Cave floor'));
 assert.equal(result.has(byName.Skorvyr.speciesId),false);
 assert.equal(result.has(byName.Kaleidra.speciesId),false);
});
test('Native projection deduplicates zones without faking ranges or listing blocked habitat',()=>{
 const pool=(name,min,max)=>({name,rate:8,entries:[{species:'Cindlet',min,max,rarity:'uncommon',weight:6}]});
 const blueprint={region:{w:4,h:1,terrain:['grass','grass','grass','road'],encounters:{'0,0':'land','1,0':'land','2,0':'land','3,0':'land'},encounterConfig:{'0,0':pool('Route 3 — wild habitat',5,9),'1,0':pool('Route 3 — wild habitat',5,9),'2,0':pool('Route 3 — wild habitat',15,17),'3,0':pool('No active terrain',4,5)}},details:{}};
 const runtime=withSource(blueprint),c=ctx({runtime});
 const before=JSON.stringify(blueprint);
 const rows=c.buildHoshinoIndexHabitats(runtime,registry).get(byName.Pompom.speciesId);
 assert.equal(rows.length,2);
 assert.deepEqual(Array.from(rows,r=>[r.minLevel,r.maxLevel]),[[5,9],[15,17]]);
 assert.equal(JSON.stringify(blueprint),before);
});
test('Cards, catch details and habitat filter agree on the same native locations',()=>{
 const p=byName.Pompom.speciesId,k=byName.Skorvyr.speciesId;
 const runtime=withSource(source);
 const details=ctx({runtime,select:p}).indexCritters();
 assert.match(details,/Route 3 · Lv 5–9 · uncommon · Tall grass/);
 assert.doesNotMatch(details,/Mountain Cave|Volcanic Trail/);
 assert.match(ctx({runtime,select:k}).indexCritters(),/Evolve Gustle/);
 const filter=ctx({runtime,filter:true}).indexCritters();
 assert.match(filter,/value="hoshino:Route 3"/);
 const result=ctx({runtime,area:'hoshino:Route 3'}).indexCritters();
 assert.match(result,new RegExp('data-critter-id="'+p+'"'));
 assert.doesNotMatch(result,new RegExp('data-critter-id="'+k+'"'));
 assert.match(ctx({runtime,select:p,hs:false}).indexCritters(),/Mountain Cave/);
});
