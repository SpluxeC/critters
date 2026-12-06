import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const bytes=readFileSync(new URL('../data/hoshino-world-design-09.critters.json',import.meta.url));
const b=JSON.parse(bytes),r=b.region;
const maps=Object.entries(b.details).flatMap(([id,m])=>[
 {id,m},...m.places.filter(p=>p.interior).map(p=>({id:'interior:'+p.id,m:p.interior}))
]);
const inside=(m,x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<m.w&&y<m.h;
const count=(m,k)=>Object.keys(m[k]).length;

test('11.12 immutable source blueprint and complete regional inventory',()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'6ef529d7fc4ac997c3e41a4f79a9a63e6eac825f58505c13dbe31a2fba1745f2','Preserve the uploaded blueprint; use a separate reviewed runtime overlay');
 assert.deepEqual([b.name,b.version,b.tileScale,r.w,r.h],['Hoshino',4,25,200,200]);
 assert.deepEqual([r.terrain.length,r.routes.length,r.places.length,r.gates.length,r.portalLinks.length,r.npcs.length,r.interactive.length,r.cutterZones.length],[40000,66,40,21,7,51,41,45]);
 assert.deepEqual(['elevation','restrictions','progressionZones','encounters','encounterConfig'].map(k=>count(r,k)),[11221,16232,21384,4435,4435]);
 for(const [name,x,y] of [['Drakoryn',36,40],['Feralune',169,103],['Eonolith',157,30]]){
  const markers=r.npcs.filter(n=>n.name===name);assert.equal(markers.length,1);
  assert.deepEqual([markers[0].x,markers[0].y,markers[0].team],[x,y,name+' Lv. 70']);
 }
 assert.deepEqual(r.places.filter(p=>p.type==='gym').sort((a,b)=>a.gymOrder-b.gymOrder).map(p=>p.specialty),['Grass','Water','Venom','Rock','Fire','Ice','Flying','Ghost']);
});

test('11.12 all authored standalone and nested maps have intact geometry and valid coordinates',()=>{
 assert.equal(Object.keys(b.details).length,34);assert.equal(maps.length,136);
 assert.equal(new Set(maps.map(q=>q.id)).size,136);
 assert.equal(maps.reduce((n,{m})=>n+m.terrain.length,0),100204);
 assert.deepEqual(['restrictions','elevation','encounters','encounterConfig','npcs','interactive','gates'].map(k=>maps.reduce((n,{m})=>n+count(m,k),0)),[22224,3468,1758,1758,231,786,21]);
 for(const {id,m} of maps){
  assert.equal(m.terrain.length,m.w*m.h,id);
  for(const layer of ['encounters','elevation','restrictions','encounterConfig'])for(const k of Object.keys(m[layer])){
   assert.match(k,/^\d+,\d+$/);assert.ok(inside(m,...k.split(',').map(Number)),id+' '+layer+' '+k);
  }
  for(const layer of ['npcs','interactive','gates'])for(const o of m[layer])assert.ok(inside(m,o.x,o.y),id+' '+layer+' '+o.name);
  for(const p of m.places)assert.ok(p.w>0&&p.h>0&&inside(m,p.x,p.y)&&inside(m,p.x+p.w-1,p.y+p.h-1),id+' footprint '+p.name);
 }
 const withoutDetails=r.places.filter(p=>!b.details[p.id]);
 assert.equal(withoutDetails.length,6);assert.ok(withoutDetails.every(p=>p.type==='cave'));
});
