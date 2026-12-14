import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('mine survey scene keeps the saved center walking lane open at Badge 3',()=>{
 const root={};
 for(const p of ['hoshino-settlement-design.js','hoshino-opening-design.js','hoshino-terrain.js','hoshino-settlements.js','hoshino-world-layout.js','hoshino-world-surface.js','hoshino-navigation.js','hoshino-population.js','npc-scenes.js'])vm.runInNewContext(read(p),p==='npc-scenes.js'?root:{window:root});
 const b=JSON.parse(read('data/hoshino-world-design-09.critters.json')),id='6fd3c61d-6659-4909-9f42-4fd8a9f1fd2a';
 root.CRITTERS_HOSHINO_SETTLEMENT_DESIGN.apply(b);root.CRITTERS_HOSHINO_OPENING_DESIGN.applyApproved(b);
 const t=root.CRITTERS_HOSHINO_TERRAIN.create(b),s=root.CRITTERS_HOSHINO_SETTLEMENTS.create(b,t),l=root.CRITTERS_HOSHINO_WORLD_LAYOUT.create(b,t,s),u=root.CRITTERS_HOSHINO_WORLD_SURFACE.create(t,l,JSON.parse(read('data/hoshino-world-connectors.json')));
 const scene=root.CRITTERS_NPC_SCENES.apply(b,u).find(q=>q.name==='Mine surveyor');assert.ok(scene.placed);assert.equal(scene.anchor.x,24);assert.equal(scene.anchor.y,27);
 const nav=root.CRITTERS_HOSHINO_NAVIGATION.create(b,t,s,{map:'region',x:0,y:0},{surface:u});root.CRITTERS_HOSHINO_POPULATION.create(b,nav,t);
 const p={map:id,x:23,y:26},cap={badges:3,starterReceived:true,rivalBattleCompleted:true,vegetationCutter:true,introComplete:true};
 assert.ok(nav.valid(p,cap));assert.ok(nav.restore(p,cap));assert.equal(JSON.stringify(nav.position()),JSON.stringify(p));assert.equal(nav.restore(p,{...cap,badges:2}),false);
});
