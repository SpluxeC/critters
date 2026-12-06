import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../hoshino-terrain.js';
import '../hoshino-settlements.js';
import '../hoshino-navigation.js';
import '../hoshino-population.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const b=JSON.parse(read('data/hoshino-world-design-09.critters.json'));
const cap={badges:8,starterReceived:true,rivalBattleCompleted:true,vegetationCutter:true,waterCritter:true,saddle:true,homesteadOwned:true};
function runtime(initial={map:'region',x:0,y:0}){
 const t=globalThis.CRITTERS_HOSHINO_TERRAIN.create(b),st=globalThis.CRITTERS_HOSHINO_SETTLEMENTS.create(b,t),nav=globalThis.CRITTERS_HOSHINO_NAVIGATION.create(b,t,st,initial),pop=globalThis.CRITTERS_HOSHINO_POPULATION.create(b,nav,t);
 return {t,nav,pop};
}
test('11.16 inventories all 136 authored maps, all doors, footprints and local layers',()=>{
 const {nav}=runtime(),maps=Object.entries(b.details).flatMap(([id,m])=>[[id,m],...m.places.filter(p=>p.interior).map(p=>['interior:'+p.id,p.interior])]);
 const doors=new Set([...nav.links().map(l=>l.id),...nav.buildingLinks().flatMap(l=>[l.id,l.exitId])]);
 assert.equal(maps.length,136);let total=0;
 for(const [id,m] of maps){
  assert.equal(nav.mapDetail(id),m,id);assert.equal(m.terrain.length,m.w*m.h,id);
  assert.equal(nav.footprints(id).length,m.places.length,id);
  for(const o of m.interactive.filter(o=>o.type==='door')){assert.ok(doors.has(o.id),o.id);total++;}
  for(const o of [...m.npcs,...m.interactive,...m.gates])assert.ok(o.x>=0&&o.y>=0&&o.x<m.w&&o.y<m.h,o.id);
  for(const layer of ['restrictions','elevation','encounters','encounterConfig'])for(const k of Object.keys(m[layer]||{})){const [x,y]=k.split(',').map(Number);assert.ok(x>=0&&y>=0&&x<m.w&&y<m.h,id+' '+layer+' '+k);}
 }assert.equal(total,269);assert.equal(b.region.interactive.filter(o=>o.type==='door').length,11);
});
test('11.16 regional marker placement is deterministic, in-cell, non-overlapping, and adjacent to accessible terrain',()=>{
 const {t,pop}=runtime(),a=pop.placements(),other=runtime({map:'region',x:120,y:120}).pop.placements();
 assert.deepEqual(a,other);assert.equal(a.length,b.region.npcs.length+b.region.interactive.filter(o=>o.type!=='door').length);
 assert.equal(new Set(a.map(o=>o.runtime.x+','+o.runtime.y)).size,a.length);
 for(const o of a){const {x,y}=o.runtime;assert.equal(Math.floor(x/25),o.source.x);assert.equal(Math.floor(y/25),o.source.y);assert.ok([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>t.passable(t.tile(x+dx,y+dy),cap)),o.id);if(!o.exception)assert.ok(t.passable(t.tile(x,y),cap),o.id);}
});
test('11.16 Personal Home entry and restore require ownership',()=>{
 const {nav}=runtime(),link=nav.buildingLinks().find(l=>l.name==='Personal Home');assert.ok(link);
 assert.ok(nav.restore(link.a,cap));assert.equal(nav.transition(link.id,{...cap,homesteadOwned:false}),false);
 assert.ok(nav.transition(link.id,cap));assert.equal(nav.mapName(),'Personal Home');
 assert.equal(nav.restore(link.b,{...cap,homesteadOwned:false}),false);assert.ok(nav.transition(link.exitId,cap));
});
