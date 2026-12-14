import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),root={};
const ctx=vm.createContext({window:root,globalThis:root});
for(const p of ['hoshino-boundary-standards.js','hoshino-settlement-design.js','hoshino-opening-design.js','hoshino-terrain.js','hoshino-settlements.js','hoshino-world-layout.js','hoshino-world-surface.js','hoshino-navigation.js','npc-scenes.js','npc-decoration-scenes.js','hoshino-decoration-benchmark.js','hoshino-settlement-decoration.js'])vm.runInContext(read(p),ctx);
const bp=JSON.parse(read('data/hoshino-world-design-09.critters.json'));
root.CRITTERS_HOSHINO_SETTLEMENT_DESIGN.apply(bp);root.CRITTERS_HOSHINO_OPENING_DESIGN.applyApproved(bp);
const game=read('game.js');vm.runInContext(game.slice(game.indexOf('function alignHoshinoBuildingThresholds('),game.indexOf('async function loadHoshino(')),ctx);ctx.alignHoshinoBuildingThresholds(bp);
const t=root.CRITTERS_HOSHINO_TERRAIN.create(bp),s=root.CRITTERS_HOSHINO_SETTLEMENTS.create(bp,t),l=root.CRITTERS_HOSHINO_WORLD_LAYOUT.create(bp,t,s),u=root.CRITTERS_HOSHINO_WORLD_SURFACE.create(t,l,JSON.parse(read('data/hoshino-world-connectors.json')));
root.CRITTERS_HOSHINO_SETTLEMENT_DESIGN.refineBoundaries(bp,l.connections(),u);root.CRITTERS_NPC_SCENES.apply(bp,u);
const old=JSON.parse(JSON.stringify(bp)),b=root.CRITTERS_DECOR_BENCHMARK,d=root.CRITTERS_SETTLEMENT_DECOR,api=root.CRITTERS_NPC_DECOR_SCENES;
const plan=(map,m)=>map===b.VILLAGE?b.villagePlan(m):d.plan(map,m);
const before=new Map(l.charts().map(c=>[c.id,plan(c.id,bp.details[c.id])]));
const report=api.apply(bp,u,b,d),json=JSON.stringify;
const nav=root.CRITTERS_HOSHINO_NAVIGATION.create(bp,t,s,{map:'region',x:0,y:0},{surface:u}),cap={badges:8,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true,waterCritter:false,saddle:false,homesteadOwned:true};
test('decorative NPC scenes preserve map geometry and authored interactions',()=>{
 assert.ok(report.length>0);assert.equal(json(bp.region),json(old.region));
 for(const [map,m] of Object.entries(bp.details)){
  const prev=old.details[map];
  for(const prop of ['terrain','places','interactive','gates','restrictions','elevation','encounters','encounterConfig'])assert.equal(json(m[prop]),json(prev[prop]),map+' '+prop);
  for(const a of m.npcs||[]){
   const p=prev.npcs.find(n=>n.id===a.id);
   if(!a.sceneDecoration){assert.equal(json(a),json(p));continue;}
   for(const k of ['id','name','type','quest','requirement','dialogue','team'])assert.equal(json(a[k]),json(p[k]));
   assert.ok(api.exception(a,a.sceneDecoration.x,a.sceneDecoration.y));assert.ok(nav.valid({map,x:a.x,y:a.y},cap,a.id));
   assert.ok([[0,-1],[1,0],[0,1],[-1,0]].some(([dx,dy])=>nav.valid({map,x:a.x+dx,y:a.y+dy},cap)));
   assert.ok(plan(map,m).has(a.sceneDecoration.x+','+a.sceneDecoration.y));
   assert.equal(a.ambientDialogue.milestone,p.ambientDialogue?.milestone);assert.equal(a.ambientDialogue.after,p.ambientDialogue?.after);
  }
  if(before.has(map))for(const k of before.get(map).keys())assert.ok(plan(map,m).has(k),map+' '+k);
 }
 assert.equal(api.apply(bp,u,b,d).length,0);
});
test('matching source art only for ambient outdoor furniture',()=>{
 const catalog=new Set(JSON.parse(read('assets/hoshino-decoration/catalog.json')).entries.filter(e=>e.status!=='excluded').map(e=>e.id));
 for(const c of l.charts())for(const o of bp.details[c.id].interactive){const id=api.art(o);if(id)assert.ok(catalog.has(id));}
 assert.equal(api.art({type:'furniture',name:'reed weaving table',ambientScene:true}),null);
 assert.equal(api.art({type:'furniture',name:'flower planter'}),null);
});
