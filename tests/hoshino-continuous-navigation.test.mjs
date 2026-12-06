import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../hoshino-terrain.js';
import '../hoshino-settlements.js';
import '../hoshino-world-layout.js';
import '../hoshino-world-surface.js';
import '../hoshino-navigation.js';
const blueprint=JSON.parse(readFileSync(new URL('../data/hoshino-world-design-09.critters.json',import.meta.url),'utf8'));
const baked=JSON.parse(readFileSync(new URL('../data/hoshino-world-connectors.json',import.meta.url),'utf8'));
const terrain=globalThis.CRITTERS_HOSHINO_TERRAIN.create(blueprint),settlements=globalThis.CRITTERS_HOSHINO_SETTLEMENTS.create(blueprint,terrain),layout=globalThis.CRITTERS_HOSHINO_WORLD_LAYOUT.create(blueprint,terrain,settlements),surface=globalThis.CRITTERS_HOSHINO_WORLD_SURFACE.create(terrain,layout,baked);
const cap={badges:8,starterReceived:true,rivalBattleCompleted:true,vegetationCutter:true,waterCritter:true,saddle:true,introComplete:true,storyFlags:{regionalHistoryRevealed:true,eclipseIntroduced:true,eclipseOperationsComplete:true,dragonStoryComplete:true,primordialStoryComplete:true,beastStoryComplete:true,storyResolved:true},puzzles:{ruinsOpened:true,archiveOpened:true}};
const create=p=>globalThis.CRITTERS_HOSHINO_NAVIGATION.create(blueprint,terrain,settlements,p,{surface});
test('walk every continuous connector in both directions through the actual navigation engine',()=>{
 for(const c of layout.connections()){
  const plan=baked.plans.find(p=>p.id===c.id),start={map:c.placeId,x:c.inside[0].x,y:c.inside[0].y};
  const nav=create(start);assert.ok(nav.valid(start,cap),c.id);
  assert.equal(nav.transition(c.id,cap),false,'outdoor teleport disabled');
  const positions=[...c.inside.map(q=>({map:c.placeId,x:q.x,y:q.y})),...plan.tiles.map(q=>({map:'region',x:q.x,y:q.y}))];
  const walk=steps=>{for(const p of steps){const a=surface.project(nav.position()),b=surface.project(p);assert.ok(nav.step(b.x-a.x,b.y-a.y,cap),c.id+' '+JSON.stringify(p));assert.deepEqual(nav.position(),p);}};
  walk(positions.slice(1));walk(positions.slice(0,-1).reverse());
 }
});
test('continuous mode retains gate requirements and save coordinate format',()=>{
 const c=layout.connections().find(c=>c.requirements.includes('Starter received and rival battle completed'));
 const q=c.inside.at(-1),start={map:c.placeId,x:q.x,y:q.y},nav=create(start),limited={...cap,rivalBattleCompleted:false};
 assert.equal(nav.step(c.outward.dx,c.outward.dy,limited),false);
 assert.deepEqual(nav.position(),start);
 assert.ok(nav.step(c.outward.dx,c.outward.dy,cap));
 assert.deepEqual(nav.position(),{map:'region',...c.exterior});
 assert.ok(nav.restore(start,cap));assert.deepEqual(nav.position(),start);
});
