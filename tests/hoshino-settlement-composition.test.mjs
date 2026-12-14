import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),root={};
for(const f of ['hoshino-settlement-design.js','hoshino-opening-design.js','hoshino-terrain.js','hoshino-settlements.js','hoshino-world-layout.js','hoshino-world-surface.js'])vm.runInNewContext(read(f),{window:root});
const b=JSON.parse(read('data/hoshino-world-design-09.critters.json'));
root.CRITTERS_HOSHINO_SETTLEMENT_DESIGN.apply(b);root.CRITTERS_HOSHINO_OPENING_DESIGN.applyApproved(b);
const t=root.CRITTERS_HOSHINO_TERRAIN.create(b),s=root.CRITTERS_HOSHINO_SETTLEMENTS.create(b,t),l=root.CRITTERS_HOSHINO_WORLD_LAYOUT.create(b,t,s),connectors=l.connections(),surface=root.CRITTERS_HOSHINO_WORLD_SURFACE.create(t,l,JSON.parse(read('data/hoshino-world-connectors.json')));
root.CRITTERS_HOSHINO_SETTLEMENT_DESIGN.refineBoundaries(b,connectors,surface);
const sandbox={};vm.runInNewContext(read('hoshino-settlement-composition.js'),sandbox);
const api=sandbox.CRITTERS_SETTLEMENT_COMPOSITION,opts={surface,connectors},key=q=>q.x+','+q.y,entries=Object.keys(api.plans);
test('14 approved layouts, every home anchored by stable ID, explicit fences and catalog art',()=>{
 assert.equal(entries.length,14);
 const catalog=JSON.parse(read('assets/hoshino-decoration/catalog.json')),ids=new Set(catalog.entries.filter(e=>e.status==='placement-review-candidate').map(e=>e.id)),count={brown:0,white:0,none:0};
 for(const id of entries){const p=api.plans[id],m=b.details[id];assert.equal(p.option,m.approvedLayout.option);assert.equal(p.homes.length,m.places.filter(q=>q.type==='home').length);for(const h of p.homes){assert.ok(m.places.some(q=>q.id===h.id&&q.type==='home'&&q.name===h.name));count[h.fence]++;}for(const z of [...p.homes,...p.parks,...p.frontages])for(const a of z.art)assert.ok(ids.has(a),a);}
 assert.deepEqual(count,{"brown":20,"white":8,"none":34});assert.equal(api.compile('region',{},opts),null);
});
test('candidate ownership is deterministic, exclusive, guarded and non-mutating on transformed maps',()=>{
 for(const id of entries){const m=b.details[id],before=JSON.stringify(m),r=api.compile(id,m,opts);assert.equal(JSON.stringify(r),JSON.stringify(api.compile(id,m,opts)));assert.equal(JSON.stringify(m),before);assert.ok(r.parks[0].cells.length||r.deferred.some(z=>z.id===r.parks[0].id),r.name);
 const cells=[...r.homes,...r.frontages,...r.parks].flatMap(z=>z.cells);assert.equal(new Set(cells.map(key)).size,cells.length);assert.equal(cells.length,r.candidateCount);
 for(const q of cells){const k=key(q);assert.ok(!m.restrictions[k]&&!m.elevation[k]&&!m.encounters[k]&&!m.encounterConfig[k]&&!surface.localOverride(id,q.x,q.y));assert.ok(!m.places.some(o=>o.type!=='landmark'&&q.x>=o.x&&q.x<o.x+o.w&&q.y>=o.y&&q.y<o.y+o.h));assert.ok(![...m.interactive,...m.gates,...m.npcs,...m.npcs.flatMap(n=>n.patrol||[])].some(o=>Math.abs(o.x-q.x)+Math.abs(o.y-q.y)<=2));}
 for(const h of r.homes)for(const q of h.cells.filter(q=>q.fenceEligible)){assert.notEqual(h.fence,'none');assert.ok(['grass','yard','sand','snow'].includes(q.terrain));}
 if(cells.length){const q=cells[0],revised=api.compile(id,m,{...opts,reservedCells:[q]});assert.ok(![...revised.homes,...revised.frontages,...revised.parks].flatMap(z=>z.cells).some(v=>key(v)===key(q)));}
 }
});
test('changed layout and missing home fail closed; live context required',()=>{
 const id=entries[0],m=b.details[id];assert.equal(api.compile(id,{...m,approvedLayout:{option:'wrong'}},opts),null);assert.throws(()=>api.compile(id,m),/Live surface/);assert.throws(()=>api.compile(id,{...m,places:m.places.filter(q=>q.id!==api.plans[id].homes[0].id)},opts),/inventory changed/);
 assert.ok(read('index.html').includes('hoshino-settlement-composition.js?v=11.29.1'));
});
