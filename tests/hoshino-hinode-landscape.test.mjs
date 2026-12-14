import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),root={};
const context=vm.createContext(root);root.window=root;
for(const p of ['hoshino-settlement-design.js','hoshino-opening-design.js','hoshino-terrain.js','hoshino-settlements.js','hoshino-world-layout.js','hoshino-world-surface.js','hoshino-navigation.js','hoshino-settlement-composition.js','npc-scenes.js','npc-decoration-scenes.js','hoshino-decoration-benchmark.js','hoshino-settlement-decoration.js','hoshino-fences.js','hoshino-residential-yards.js'])vm.runInContext(read(p),context);
const b=JSON.parse(read('data/hoshino-world-design-09.critters.json')),game=read('game.js');
root.CRITTERS_HOSHINO_SETTLEMENT_DESIGN.apply(b);root.CRITTERS_HOSHINO_OPENING_DESIGN.applyApproved(b);
vm.runInContext(game.slice(game.indexOf('function alignHoshinoBuildingThresholds'),game.indexOf('async function loadHoshino')),context);root.alignHoshinoBuildingThresholds(b);
const t=root.CRITTERS_HOSHINO_TERRAIN.create(b),s=root.CRITTERS_HOSHINO_SETTLEMENTS.create(b,t),l=root.CRITTERS_HOSHINO_WORLD_LAYOUT.create(b,t,s),surface=root.CRITTERS_HOSHINO_WORLD_SURFACE.create(t,l,JSON.parse(read('data/hoshino-world-connectors.json')));
root.CRITTERS_HOSHINO_SETTLEMENT_DESIGN.refineBoundaries(b,l.connections(),surface);root.CRITTERS_NPC_SCENES.apply(b,surface);root.CRITTERS_NPC_DECOR_SCENES.apply(b,surface,root.CRITTERS_DECOR_BENCHMARK,root.CRITTERS_SETTLEMENT_DECOR);
const create=()=>root.CRITTERS_HOSHINO_NAVIGATION.create(b,t,s,{map:'region',x:0,y:0},{surface}),nav=create(),api=root.CRITTERS_RESIDENTIAL_YARDS,composition=root.CRITTERS_SETTLEMENT_COMPOSITION,opts={surface,connectors:l.connections(),legacyCells:(map,m)=>[...(map==='0d5f6b6d-ae76-4f69-9a67-6d8bf2424a31'?root.CRITTERS_DECOR_BENCHMARK.villagePlan(m):root.CRITTERS_SETTLEMENT_DECOR.plan(map,m)).keys()]};

const map=root.CRITTERS_DECOR_BENCHMARK.VILLAGE,m=b.details[map],key=(x,y)=>x+','+y,dirs=[[0,-1],[1,0],[0,1],[-1,0]];
api.apply(b,nav,composition,opts);
const old=api.caps.map(cap=>{const set=new Set();for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++)if(nav.valid({map,x,y},cap))set.add(key(x,y));return set;});
const before=JSON.stringify(m);
assert.equal(api.landscape(b,nav,composition,opts,()=>false),null);assert.equal(JSON.stringify(m),before);
const plan=api.landscape(b,nav,composition,opts,()=>true),after=create();
function reach(start,allowed){const seen=new Set([start]),q=[start];for(let i=0;i<q.length;i++){const [x,y]=q[i].split(',').map(Number);for(const [dx,dy] of dirs){const k=key(x+dx,y+dy);if(!seen.has(k)&&allowed(k)&&after.localElevationStep(map,x,y,x+dx,y+dy)){seen.add(k);q.push(k);}}}return seen;}
test('six authored zones, atlas fallback, preserved maps and open park center',()=>{
 const {hinodeLandscape,...original}=m;assert.equal(JSON.stringify(original),before);assert.equal(Object.values(b.details).filter(m=>m.hinodeLandscape).length,1);
 assert.equal(new Set(Object.values(plan.placements).map(v=>v.owner)).size,6);assert.ok(Object.keys(plan.placements).length>=40);assert.ok(Object.keys(plan.solids).length>=10);assert.ok(Object.keys(plan.materials).length>=20);for(const k of ['33,16','34,16','35,16','36,16','37,16','38,16','39,16','36,17','37,17','38,17','39,17'])assert.equal(plan.materials[k],'path');
 for(const [k,p] of Object.entries(plan.placements)){assert.equal(api.landscapePlacement(m,p.x,p.y),p);assert.ok(!m.residentialYards.fences[k]&&!surface.localOverride(map,p.x,p.y));assert.equal(!!plan.solids[k],p.layer==='depth');if(p.owner.endsWith(':green:0'))assert.ok(p.x>=31&&p.x<=41&&p.y>=14&&p.y<=19);}
 assert.equal(api.landscape(b,after,composition,opts,()=>true),plan);assert.ok(Object.values(plan.placements).some(p=>p.id==='village-well'));assert.equal(m.residentialYards.lots.find(h=>h.name==='Player home').fence.length,10);assert.equal(m.residentialYards.lots.find(h=>h.name==='Garden cottage').fence.length,6);assert.equal(m.residentialYards.fences['4,10'].mask,3);assert.equal(m.residentialYards.fences['23,20'].mask,6);assert.ok(Object.values(plan.legacyKeep).length>=2);
});
test('new props alone change local collision; old legal saves recover and doors/seams remain connected',()=>{
 for(let i=0;i<api.caps.length;i++){const cap=api.caps[i],baseline=old[i];for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){const k=key(x,y),p={map,x,y};assert.equal(after.valid(p,cap),baseline.has(k)&&!plan.solids[k]);if(plan.solids[k]&&baseline.has(k)){assert.ok(after.recoverResidentialYard(p,cap));assert.equal(after.position().map,map);assert.ok(after.valid(after.position(),cap));}}
 const ends=[...after.endpoints(map),...surface.seamLanes().filter(q=>q.placeId===map).map(q=>q.local)].map(q=>key(q.x,q.y)).filter(k=>baseline.has(k));for(const start of new Set(ends)){const a=reach(start,k=>baseline.has(k)),z=reach(start,k=>baseline.has(k)&&!plan.solids[k]);for(const end of ends)if(a.has(end))assert.ok(z.has(end));}}
});
test('runtime loads atlases and renders ground/depth records',()=>{assert.ok(game.includes('await decorArt.loadArt(yardArt.landscapeIds())'));assert.ok(game.includes("landscape?.layer==='depth'"));assert.ok(game.includes("landscape?.layer==='ground'"));});
