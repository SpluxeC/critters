import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const source=process.argv[2]||'data/hoshino-world-design-09.critters.json';
const bytes=readFileSync(source);
const sha=createHash('sha256').update(bytes).digest('hex');
assert.equal(sha,'6ef529d7fc4ac997c3e41a4f79a9a63e6eac825f58505c13dbe31a2fba1745f2','Source differs from the supplied Phase 9 blueprint');
const d=JSON.parse(bytes);
assert.equal(d.format,'critters-region-blueprint');
assert.equal(d.version,4);assert.equal(d.name,'Hoshino');assert.equal(d.tileScale,25);
const r=d.region;
assert.equal(r.w,200);assert.equal(r.h,200);assert.equal(r.terrain.length,r.w*r.h);
const inside=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<r.w&&y<r.h;
for(const key of ['encounters','elevation','restrictions','progressionZones','encounterConfig']){
 for(const coord of Object.keys(r[key])){assert.match(coord,/^\d+,\d+$/);assert.ok(inside(...coord.split(',').map(Number)),key+' '+coord);}
}
assert.equal(r.routes.length,66);assert.equal(r.places.length,40);assert.equal(r.gates.length,21);
for(const route of r.routes)for(const p of route.points)assert.ok(inside(p.x,p.y),route.name);
assert.equal(Object.keys(d.details).length,34);
for(const [id,m] of Object.entries(d.details))assert.equal(m.terrain.length,m.w*m.h,id);
assert.deepEqual(r.places.filter(p=>p.type==='gym').sort((a,b)=>a.gymOrder-b.gymOrder).map(p=>p.specialty),['Grass','Water','Venom','Rock','Fire','Ice','Flying','Ghost']);
for(const [name,x,y] of [['Drakoryn',36,40],['Eonolith',157,30],['Feralune',169,103]]){
 const matches=r.npcs.filter(n=>n.name===name);assert.equal(matches.length,1,name);
 const n=matches[0];assert.equal(n.x,x);assert.equal(n.y,y);assert.match(n.notes,/Fixed level 70/);
}
console.log(JSON.stringify({source,sha,region:d.name,dimensions:[r.w*d.tileScale,r.h*d.tileScale],routes:r.routes.length,places:r.places.length,details:Object.keys(d.details).length,legendaryLevel:70},null,2));
