import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../hoshino-terrain.js';
import '../hoshino-settlements.js';
import '../hoshino-world-layout.js';
import '../hoshino-world-connectors.js';
import '../hoshino-world-surface.js';
const blueprint=JSON.parse(readFileSync(new URL('../data/hoshino-world-design-09.critters.json',import.meta.url),'utf8'));
const baked=JSON.parse(readFileSync(new URL('../data/hoshino-world-connectors.json',import.meta.url),'utf8'));
const terrain=globalThis.CRITTERS_HOSHINO_TERRAIN.create(blueprint),settlements=globalThis.CRITTERS_HOSHINO_SETTLEMENTS.create(blueprint,terrain),layout=globalThis.CRITTERS_HOSHINO_WORLD_LAYOUT.create(blueprint,terrain,settlements),surface=globalThis.CRITTERS_HOSHINO_WORLD_SURFACE.create(terrain,layout,baked);
const cap={badges:8,starterReceived:true,rivalBattleCompleted:true,vegetationCutter:true,waterCritter:true,saddle:true,introComplete:true,storyFlags:{regionalHistoryRevealed:true,eclipseIntroduced:true,eclipseOperationsComplete:true,dragonStoryComplete:true,primordialStoryComplete:true,beastStoryComplete:true,storyResolved:true},puzzles:{ruinsOpened:true,archiveOpened:true}};
test('baked connector geometry matches deterministic planner',()=>{
 assert.deepEqual(baked.plans,globalThis.CRITTERS_HOSHINO_CONNECTORS.create(blueprint,terrain,layout).plans());
});
test('all 30 registered seams work both ways at full progression; gated seams reject missing requirements',()=>{
 for(const c of layout.connections()){
  const q=c.inside.at(-1),a={map:c.placeId,x:q.x,y:q.y},b={map:'region',...c.exterior};
  assert.equal(surface.crossing(a,b,cap)?.id,c.id);
  assert.equal(surface.crossing(b,a,cap)?.id,c.id);
  const plan=baked.plans.find(p=>p.id===c.id);
  for(const requirement of plan.requirements){
   const reduced={...cap};
   if(requirement==='Starter received and rival battle completed')reduced.rivalBattleCompleted=false;
   else if(/^Badge \d+$/.test(requirement))reduced.badges=Number(requirement.split(' ')[1])-1;
   else throw Error('Add a missing-requirement test for '+requirement);
   assert.equal(surface.crossing(a,b,reduced),null);
   assert.equal(surface.crossing(b,a,reduced),null);
  }
  for(const tile of plan.tiles)assert.ok(surface.regionalPassable(tile.x,tile.y,cap),c.id);
 }
});
test('every unregistered chart boundary is blocked; forged region coordinates cannot cross',()=>{
 const chart=layout.charts()[0],c=layout.connections().find(q=>q.placeId===chart.id),q=c.inside.at(-1),a={map:chart.id,x:q.x,y:q.y};
 const edgeWorld=layout.project(a);
 assert.equal(surface.crossing({map:'region',...edgeWorld},{map:chart.id,x:q.x+c.outward.dx,y:q.y+c.outward.dy},cap),null);
 const allowed=new Set(layout.connections().map(q=>q.exterior.x+','+q.exterior.y));
 for(const chart of layout.charts())for(const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]]){
  const count=dx?chart.h:chart.w;
  for(let i=0;i<count;i++){
   const x=dx<0?0:dx>0?chart.w-1:i,y=dy<0?0:dy>0?chart.h-1:i;
   const p={map:chart.id,x,y},w=layout.project(p),r={map:'region',x:w.x+dx,y:w.y+dy};
   if(!allowed.has(r.x+','+r.y))assert.equal(surface.crossing(p,r,cap),null);
  }
 }
});
test('Mizuhama bridge overrides exactly the four designated restricted water tiles without changing the blueprint',()=>{
 let n=0;
 for(const c of layout.connections())for(const q of c.inside){
  const override=surface.localOverride(c.placeId,q.x,q.y),w=layout.project({map:c.placeId,x:q.x,y:q.y});
  assert.ok(override);
  if(override.pier){
   n++;assert.equal(q.terrain,'water');assert.equal(q.restriction,'water');assert.equal(surface.sample(w.x,w.y).tile,'bridge');assert.equal(layout.sample(w.x,w.y).tile,'water');
  }
 }
 assert.equal(n,4);
});
