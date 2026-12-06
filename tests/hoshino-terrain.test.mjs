import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const root={};
vm.runInNewContext(readFileSync(new URL('../hoshino-terrain.js',import.meta.url),'utf8'),{window:root});
const blueprint=JSON.parse(readFileSync(new URL('../data/hoshino-world-design-09.critters.json',import.meta.url),'utf8'));
const create=root.CRITTERS_HOSHINO_TERRAIN.create;
test('Hoshino terrain preserves every source cell and layer',()=>{
 const m=create(blueprint),r=blueprint.region;
 assert.equal(m.width,5000);assert.equal(m.height,5000);
 for(let y=0;y<r.h;y++)for(let x=0;x<r.w;x++){
  const c=m.cell(x,y),k=x+','+y;
  assert.equal(c.terrain,r.terrain[y*r.w+x],k);
  assert.equal(c.restriction,r.restrictions[k]||null,k);
  assert.equal(c.level,r.elevation[k]?.level??0,k);
  assert.equal(c.zone,r.progressionZones[k]??null,k);
 }
});
test('Hoshino chunks load lazily and evict least recently used chunks',()=>{
 const m=create(blueprint,{maxChunks:9});
 assert.equal(m.cacheSize(),0);
 const a=m.chunk(0,0);assert.equal(a.tiles.length,625);assert.equal(m.chunk(0,0),a);
 assert.equal(m.visibleChunks(24,24,30,30).length,9);
 for(let x=3;x<50;x++)m.chunk(x,0);
 assert.equal(m.cacheSize(),9);assert.notEqual(m.chunk(0,0),a);
 assert.equal(m.tile(-1,0),null);assert.equal(m.tile(5000,0),null);
 m.clearCache();assert.equal(m.cacheSize(),0);
});
test('Hoshino restrictions remain effective with swimming equipment and badges',()=>{
 const m=create(blueprint),cap={badges:8,waterCritter:true,saddle:true};
 for(const [k,v] of Object.entries(blueprint.region.restrictions)){
  const [x,y]=k.split(',').map(Number),t=m.tile(x*25,y*25);
  if(v==='boundary'||v==='land'||(v==='water'&&!t.bridge))assert.equal(m.passable(t,cap),false,k);
 }
 assert.equal(m.canStep(-1,0,0,0,cap),false);
});
function fixture(){
 return {format:'critters-region-blueprint',version:4,tileScale:25,region:{w:4,h:2,terrain:['grass','grass','water','water','grass','grass','water','grass'],elevation:{'1,0':{kind:'stairs',level:1,direction:'E'},'1,1':{kind:'cliff',level:1}},restrictions:{'3,0':'water'},progressionZones:{'0,1':1},encounters:{},routes:[{id:'b',name:'bridge',type:'bridge',points:[{x:2,y:1}]},{id:'t',name:'tunnel',type:'tunnel',points:[{x:3,y:0},{x:3,y:1}]}]}};
}
test('Hoshino collision enforces stairs, cliffs, badges, swimming and bridge rules',()=>{
 const m=create(fixture());
 assert.equal(m.canStep(24,0,25,0),true);
 assert.equal(m.canStep(25,0,24,0),true);
 assert.equal(m.canStep(25,24,25,25),false);
 assert.equal(m.passable(m.tile(0,25)),false);
 assert.equal(m.passable(m.tile(0,25),{badges:1}),true);
 assert.equal(m.passable(m.tile(50,0),{waterCritter:true}),false);
 assert.equal(m.passable(m.tile(50,0),{saddle:true}),false);
 assert.equal(m.passable(m.tile(50,0),{waterCritter:true,saddle:true}),true);
 assert.equal(m.passable(m.tile(75,0),{waterCritter:true,saddle:true}),false);
 assert.equal(m.tile(50,25).terrain,'water');
 assert.equal(m.tile(50,25).overlay,null);
 assert.equal(m.passable(m.tile(50,25)),false);
 assert.equal(m.tile(62,37).overlay,'bridge');
 assert.equal(m.passable(m.tile(62,37)),true);
 assert.equal(m.tile(75,0).routeIds.length,0);
});

test('Phase 11.3: requirements fail closed and tutorial requires both events',()=>{
 const m=create(blueprint);
 assert.equal(m.meets('Starter received and rival battle completed',{starterReceived:true}),false);
 assert.equal(m.meets('Starter received and rival battle completed',{starterReceived:true,rivalBattleCompleted:true}),true);
 assert.equal(m.meets('Vegetation cutter learned',{vegetationCutter:true,badges:0}),false);
 assert.equal(m.meets('Vegetation cutter learned',{vegetationCutter:true,badges:1}),true);
 assert.equal(m.meets('Water Critter + saddle',{waterCritter:true}),false);
 assert.equal(m.meets('unknown requirement',{badges:8}),false);
});
test('Phase 11.3: all cave entrances share their canonical detail and enforce access',()=>{
 const m=create(blueprint),cap={badges:8,vegetationCutter:true};
 assert.equal(m.caves().length,7);
 for(const c of m.caves()){
  assert.ok(blueprint.details[c.detailId]);
  for(const e of c.ends){
   assert.equal(m.caveEntrance(e.placeId,{}),null);
   assert.equal(m.caveExit(c.id,e.placeId,{}),null);
   assert.equal(m.caveEntrance(e.placeId,cap).detailId,c.detailId);
   assert.equal(m.caveExit(c.id,e.placeId,cap).x,e.x);
  }
  assert.equal(m.caveExit(c.id,'invalid',cap),null);
 }
 assert.equal(m.caves().find(c=>c.name==='Route 30').ends[0].placeId,m.caves().find(c=>c.name==='Route 30').ends[1].placeId);
});
test('Phase 11.3: regional checkpoints deny unmet requirements',()=>{
 const m=create(blueprint);
 for(const g of blueprint.region.gates){
  if(/admission$/i.test(g.name))continue;
  assert.equal(m.passable(m.tile(g.x*25,g.y*25),{}),false,g.name);
 }
});

vm.runInNewContext(readFileSync(new URL('../hoshino-settlements.js',import.meta.url),'utf8'),{window:root});
test('Phase 11.3: settlement portals are explicit, unique and reversible when unlocked',()=>{
 const m=create(blueprint),nav=root.CRITTERS_HOSHINO_SETTLEMENTS.create(blueprint,m);
 const cap={badges:8,starterReceived:true,rivalBattleCompleted:true,vegetationCutter:true,waterCritter:true,saddle:true};
 const portals=nav.portals();assert.equal(portals.length,30);
 assert.equal(new Set(portals.map(p=>p.id)).size,30);
 for(const p of portals){
  const out=nav.leave(p.placeId,p.id,cap);assert.ok(out,p.id);
  const back=nav.enter(p.id,out.x,out.y,cap);assert.ok(back,p.id);
  assert.equal(back.detailId,p.placeId);assert.equal(back.x,p.local.x);assert.equal(back.y,p.local.y);
  assert.equal(nav.enter(p.id,out.x+1,out.y,cap),null);
  assert.equal(nav.leave('invalid',p.id,cap),null);
  if(p.requirements.length)assert.equal(nav.leave(p.placeId,p.id,{}),null);
 }
});

vm.runInNewContext(readFileSync(new URL('../hoshino-navigation.js',import.meta.url),'utf8'),{window:root});
test('Phase 11.3: navigation requires physical portal position and preserves local coordinates',()=>{
 const m=create(blueprint),settlements=root.CRITTERS_HOSHINO_SETTLEMENTS.create(blueprint,m);
 const cap={badges:8,starterReceived:true,rivalBattleCompleted:true,vegetationCutter:true,waterCritter:true,saddle:true};
 const p=settlements.portals()[0];
 const nav=root.CRITTERS_HOSHINO_NAVIGATION.create(blueprint,m,settlements,{map:'region',...p.regional});
 assert.equal(nav.transition(p.id,{}),false);
 assert.equal(nav.transition(p.id,cap),true);
 assert.equal(nav.position().map,p.placeId);
 assert.equal(nav.position().x,p.local.x);assert.equal(nav.position().y,p.local.y);
 assert.equal(nav.step(2,0,cap),false);
 assert.equal(nav.transition('invalid',cap),false);
 assert.equal(nav.transition(p.id,cap),true);
 assert.equal(nav.position().map,'region');
 assert.equal(nav.position().x,p.regional.x);assert.equal(nav.position().y,p.regional.y);
 const off=root.CRITTERS_HOSHINO_NAVIGATION.create(blueprint,m,settlements,{map:'region',x:p.regional.x+1,y:p.regional.y});
 assert.equal(off.transition(p.id,cap),false);
 assert.equal(nav.links().filter(p=>p.kind==='cave').length,13);
});

test('Phase 11.3.3: navigation save round trips and invalid restoration leaves current position intact',()=>{
 const m=create(blueprint),settlements=root.CRITTERS_HOSHINO_SETTLEMENTS.create(blueprint,m);
 const cap={badges:8,starterReceived:true,rivalBattleCompleted:true,vegetationCutter:true,waterCritter:true,saddle:true};
 for(const p of settlements.portals()){
  const nav=root.CRITTERS_HOSHINO_NAVIGATION.create(blueprint,m,settlements,{map:'region',...p.regional});
  assert.equal(nav.transition(p.id,cap),true,p.id);
  const saved=JSON.parse(JSON.stringify(nav.position()));
  const fresh=root.CRITTERS_HOSHINO_NAVIGATION.create(blueprint,m,settlements,{map:'region',...p.regional});
  assert.equal(fresh.restore(saved,cap),true,p.id);
  assert.deepEqual(JSON.parse(JSON.stringify(fresh.position())),saved);
  for(const invalid of [null,{map:'missing',x:0,y:0},{map:'region',x:-1,y:0},{map:'region',x:5000,y:0},{map:'region',x:1.5,y:0}]){
   assert.equal(fresh.restore(invalid,cap),false);
   assert.deepEqual(JSON.parse(JSON.stringify(fresh.position())),saved);
  }
  assert.equal(fresh.transition(p.id,cap),true);
 }
});
