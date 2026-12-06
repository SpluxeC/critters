import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../hoshino-terrain.js';
import '../hoshino-settlements.js';
import '../hoshino-world-layout.js';
const blueprint=JSON.parse(readFileSync(new URL('../data/hoshino-world-design-09.critters.json',import.meta.url),'utf8'));
const terrain=globalThis.CRITTERS_HOSHINO_TERRAIN.create(blueprint),settlements=globalThis.CRITTERS_HOSHINO_SETTLEMENTS.create(blueprint,terrain),layout=globalThis.CRITTERS_HOSHINO_WORLD_LAYOUT.create(blueprint,terrain,settlements);
test('all outdoor settlements have nonoverlapping world coordinates and exact local tile projection',()=>{
 const charts=layout.charts();assert.equal(charts.length,14);
 for(const c of charts){
  const m=blueprint.details[c.id],marker=blueprint.region.places.find(p=>p.id===c.id);
  assert.deepEqual(layout.project({map:c.id,x:Math.floor(m.w/2),y:Math.floor(m.h/2)}),{x:marker.x*25+12,y:marker.y*25+12});
  for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){
   const p={map:c.id,x,y},q=layout.project(p);
   assert.deepEqual(layout.locate(q.x,q.y),p);
   assert.equal(layout.sample(q.x,q.y).tile,m.terrain[y*m.w+x]);
  }
  assert.ok(layout.visible(c.x-5,c.y-5,10,10).some(p=>p.id===c.id));
 }
 assert.equal(layout.project({map:'interior:example',x:0,y:0}),null);
 assert.equal(layout.locate(-1,0),null);
});
test('every original outdoor connector retains authored junction and requirements; unresolved pier is explicit',()=>{
 const links=settlements.portals(),connections=layout.connections();
 assert.equal(connections.length,30);
 for(const c of connections){
  const original=links.find(l=>l.id===c.id);
  assert.deepEqual(c.regional,original.regional);
  assert.deepEqual(c.requirements,original.requirements);
  assert.equal(c.routeId,original.routeId);
  assert.deepEqual({x:c.inside[0].x,y:c.inside[0].y},original.local);
  assert.equal(layout.locate(c.exterior.x,c.exterior.y).map,'region');
 }
 assert.equal(connections.filter(c=>c.waterGap).length,1);
 assert.equal(connections.filter(c=>c.regionalOwner!=='region').length,1);
});
