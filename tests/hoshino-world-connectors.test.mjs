import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../hoshino-terrain.js';
import '../hoshino-settlements.js';
import '../hoshino-world-layout.js';
import '../hoshino-world-connectors.js';
const blueprint=JSON.parse(readFileSync(new URL('../data/hoshino-world-design-09.critters.json',import.meta.url),'utf8'));
const terrain=globalThis.CRITTERS_HOSHINO_TERRAIN.create(blueprint),settlements=globalThis.CRITTERS_HOSHINO_SETTLEMENTS.create(blueprint,terrain),layout=globalThis.CRITTERS_HOSHINO_WORLD_LAYOUT.create(blueprint,terrain,settlements);
const plans=globalThis.CRITTERS_HOSHINO_CONNECTORS.create(blueprint,terrain,layout).plans();
const links=new Map(layout.connections().map(c=>[c.id,c]));
const routes=new Map(blueprint.region.routes.map(r=>[r.id,r]));
test('each authored outdoor connection has contiguous candidate geometry with original requirements',()=>{
 assert.equal(plans.length,30);
 assert.equal(new Set(plans.map(p=>p.id)).size,30);
 const used=new Map();
 for(const p of plans){
  const c=links.get(p.id),r=routes.get(p.routeId);
  assert.equal(p.status,'candidate',p.id);
  assert.deepEqual(p.requirements,[...new Set([...c.requirements,r.requirement].filter(Boolean))]);
  assert.deepEqual(p.regional,c.regional);
  assert.deepEqual(p.local,c.inside);
  assert.deepEqual(p.tiles[0],c.exterior);
  assert.deepEqual(p.tiles.at(-1),p.connectionTarget);
  const zoneLimit=Math.max(terrain.tile(c.exterior.x,c.exterior.y).zone||0,terrain.tile(c.regional.x,c.regional.y).zone||0);
  const sig=p.routeId+'|'+p.requirements.slice().sort().join('|');
  for(let i=0;i<p.tiles.length;i++){
   const a=p.tiles[i],t=terrain.tile(a.x,a.y),k=a.x+','+a.y;
   assert.equal(layout.locate(a.x,a.y).map,'region');
   assert.ok(!['boundary','land','water'].includes(t.restriction));
   assert.notEqual(t.elevationKind,'cliff');
   assert.ok((t.zone||0)<=zoneLimit);
   if(t.terrain==='water')assert.equal(p.routeType,'bridge');
   if(used.has(k))assert.equal(used.get(k),sig);
   used.set(k,sig);
   if(i){const b=p.tiles[i-1],dx=a.x-b.x,dy=a.y-b.y,prev=terrain.tile(b.x,b.y);
    assert.equal(Math.abs(dx)+Math.abs(dy),1);
    assert.ok(terrain.elevationStep(prev,t,dx,dy));
    assert.ok(terrain.elevationStep(t,prev,-dx,-dy));
   }
  }
 }
});
test('only Mizuhama west is retargeted and only Mizuhama pier needs a local water exception',()=>{
 const retargeted=plans.filter(p=>p.retargeted),piers=plans.filter(p=>p.requiresPier);
 assert.equal(retargeted.length,1);
 assert.equal(retargeted[0].id,'hoshino-rp3-294e2709749f5de0891f');
 const a=retargeted[0],t=terrain.tile(a.connectionTarget.x,a.connectionTarget.y);
 assert.ok(t.path&&t.routeIds.includes(a.routeId));
 assert.equal(piers.length,1);
 assert.equal(piers[0].id,'hoshino-rp3-5eeeda4480ff5a1f9bc7');
 assert.equal(piers[0].routeType,'bridge');
 assert.equal(piers[0].local.filter(t=>t.terrain==='water'&&t.restriction==='water').length,4);
});
