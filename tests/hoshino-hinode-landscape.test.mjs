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
 assert.equal(new Set(Object.values(plan.placements).map(v=>v.owner)).size,6);assert.ok(Object.keys(plan.placements).length>=40);assert.ok(Object.keys(plan.solids).length>=10);assert.ok(Object.keys(plan.materials).length>=65);for(const k of ['33,16','34,16','33,17','34,17'])assert.equal(plan.materials[k],'path');for(let y=15;y<=18;y++)for(let x=35;x<=39;x++)assert.equal(plan.materials[key(x,y)],'plaza');assert.equal(plan.placements['37,16'].id,'village-well');assert.ok(!plan.solids['37,17']);assert.equal(plan.deferred.length,0);
 for(const [k,p] of Object.entries(plan.placements)){assert.equal(api.landscapePlacement(m,p.x,p.y),p);assert.ok(!m.residentialYards.fences[k]&&!surface.localOverride(map,p.x,p.y));assert.equal(!!plan.solids[k],p.layer==='depth');if(p.owner.endsWith(':green:0'))assert.ok(p.x>=31&&p.x<=41&&p.y>=14&&p.y<=19);}
 assert.equal(api.landscape(b,after,composition,opts,()=>true),plan);assert.ok(Object.values(plan.placements).some(p=>p.id==='village-well'));assert.equal(m.residentialYards.lots.find(h=>h.name==='Player home').fence.length,8);assert.equal(m.residentialYards.lots.find(h=>h.name==='Garden cottage').fence.length,6);assert.equal(m.residentialYards.fences['4,10'].mask,3);assert.equal(m.residentialYards.fences['23,20'].mask,6);assert.ok(Object.values(plan.legacyKeep).length>=2);
});
test('new props alone change local collision; old legal saves recover and doors/seams remain connected',()=>{
 for(let i=0;i<api.caps.length;i++){const cap=api.caps[i],baseline=old[i];for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){const k=key(x,y),p={map,x,y};assert.equal(after.valid(p,cap),baseline.has(k)&&!plan.solids[k]);if(plan.solids[k]&&baseline.has(k)){assert.ok(after.recoverResidentialYard(p,cap));assert.equal(after.position().map,map);assert.ok(after.valid(after.position(),cap));}}
 const ends=[...after.endpoints(map),...surface.seamLanes().filter(q=>q.placeId===map).map(q=>q.local)].map(q=>key(q.x,q.y)).filter(k=>baseline.has(k));for(const start of new Set(ends)){const a=reach(start,k=>baseline.has(k)),z=reach(start,k=>baseline.has(k)&&!plan.solids[k]);for(const end of ends)if(a.has(end))assert.ok(z.has(end));}}
});
test('runtime loads atlases and renders ground/depth records',()=>{assert.ok(game.includes('await decorArt.loadArt(yardArt.landscapeIds())'));assert.ok(game.includes("landscape?.layer==='depth'"));assert.ok(game.includes("landscape?.layer==='ground'"));});

test('facade masks open only marked building tiles, preserving the other walls and door',()=>{
 const house=m.places.find(p=>p.name==='Player home'),corner={map,x:house.x,y:house.y},wall={map,x:house.x+1,y:house.y},door=after.endpoints(map).find(e=>e.name===house.name);
 assert.equal(after.valid(corner,api.caps[2]),false);
 m.facadeCollision={[house.id]:{[key(corner.x,corner.y)]:true}};
 try{assert.equal(after.valid(corner,api.caps[2]),true);assert.equal(after.valid(wall,api.caps[2]),false);assert.ok(after.valid({map,x:door.x,y:door.y},api.caps[2]));}finally{delete m.facadeCollision;}
});
test('facade alpha mask opens exterior transparent cells, not opaque walls or enclosed holes',()=>{
 vm.runInContext(read('hoshino-town-art.js'),context);
 const art=root.CRITTERS_TOWN_ART,rgba=new Uint8ClampedArray(96*96*4);
 for(let y=0;y<96;y++)for(let x=32;x<64;x++)rgba[(y*96+x)*4+3]=255;
 assert.equal(art.facadeOpenCells(rgba,3,3).length,6);
 assert.ok(art.facadeOpenCells(rgba,3,3).every(([x])=>x!==1));
 assert.equal(art.facadeOpenCells(new Uint8ClampedArray(96*96*4),3,3),null);
 rgba.fill(255);for(let y=32;y<64;y++)for(let x=32;x<64;x++)rgba[(y*96+x)*4+3]=0;
 assert.equal(art.facadeOpenCells(rgba,3,3).length,0);
 assert.ok(game.includes('await window.CRITTERS_TOWN_ART.prepareCollision(blueprint)'));
});

test('ground footprint allows walking behind and under roof overhangs but keeps walls solid',()=>{
 vm.runInContext(read('hoshino-town-art.js'),context);
 const art=root.CRITTERS_TOWN_ART,tw=8,th=5,w=tw*32,h=th*32,rgba=new Uint8ClampedArray(w*h*4);
 // Wide roof, inset opaque lower wall, transparent window and faint shadow.
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(y<90||(x>=32&&x<224))rgba[(y*w+x)*4+3]=255;
 for(let y=110;y<122;y++)for(let x=100;x<115;x++)rgba[(y*w+x)*4+3]=0;
 for(let y=150;y<160;y++)for(let x=0;x<32;x++)rgba[(y*w+x)*4+3]=80;
 const fp=art.facadeGroundFootprint(rgba,tw,th),open=new Set(fp.open.map(([x,y])=>key(x,y)));
 assert.equal(fp.back,2);assert.equal(fp.left,1);assert.equal(fp.right,6);assert.equal(open.size,22);
 assert.ok(open.has('3,0')&&open.has('3,1')&&open.has('0,2')&&open.has('7,2'));
 assert.ok(!open.has('3,2')&&!open.has('3,3')&&!open.has('3,4'));
 assert.equal(art.facadeGroundFootprint(new Uint8Array(w*h*4),tw,th),null);
 const house=m.places.find(p=>p.name==='Garden cottage'),saved=m.facadeCollision,cap=api.caps[2];
 try{
  m.facadeCollision={...saved,[house.id]:Object.fromEntries(fp.open.map(([x,y])=>[key(house.x+x,house.y+y),true]))};
  const p=(x,y)=>({map,x:house.x+x,y:house.y+y});
  assert.ok(after.valid(p(3,0),cap));assert.ok(after.restore(p(3,0),cap));assert.ok(after.step(0,1,cap));assert.equal(after.step(0,1,cap),false);
  assert.ok(after.valid(p(0,2),cap));assert.ok(after.restore(p(0,2),cap));assert.ok(after.step(0,1,cap));assert.equal(after.step(1,0,cap),false);
  assert.ok(after.valid(p(7,2),cap));assert.equal(after.valid(p(3,3),cap),false);
  const door=after.endpoints(map).find(e=>e.name===house.name);assert.ok(after.valid({map,x:door.x,y:door.y},cap));
 }finally{if(saved===undefined)delete m.facadeCollision;else m.facadeCollision=saved;}
});
