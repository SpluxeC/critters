import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),root={};
const context=vm.createContext(root);root.window=root;
for(const p of ['hoshino-settlement-design.js','hoshino-opening-design.js','hoshino-terrain.js','hoshino-settlements.js','hoshino-world-layout.js','hoshino-world-surface.js','hoshino-navigation.js','hoshino-settlement-composition.js','npc-scenes.js','npc-decoration-scenes.js','hoshino-decoration-benchmark.js','hoshino-settlement-decoration.js','hoshino-fences.js','hoshino-residential-yards.js','hoshino-hinode-spatial.js'])vm.runInContext(read(p),context);
const b=JSON.parse(read('data/hoshino-world-design-09.critters.json')),game=read('game.js');
root.CRITTERS_HOSHINO_SETTLEMENT_DESIGN.apply(b);root.CRITTERS_HOSHINO_OPENING_DESIGN.applyApproved(b);
vm.runInContext(game.slice(game.indexOf('function alignHoshinoBuildingThresholds'),game.indexOf('async function loadHoshino')),context);root.alignHoshinoBuildingThresholds(b);
const t=root.CRITTERS_HOSHINO_TERRAIN.create(b),s=root.CRITTERS_HOSHINO_SETTLEMENTS.create(b,t),l=root.CRITTERS_HOSHINO_WORLD_LAYOUT.create(b,t,s),surface=root.CRITTERS_HOSHINO_WORLD_SURFACE.create(t,l,JSON.parse(read('data/hoshino-world-connectors.json')));
root.CRITTERS_HOSHINO_SETTLEMENT_DESIGN.refineBoundaries(b,l.connections(),surface);root.CRITTERS_NPC_SCENES.apply(b,surface);root.CRITTERS_NPC_DECOR_SCENES.apply(b,surface,root.CRITTERS_DECOR_BENCHMARK,root.CRITTERS_SETTLEMENT_DECOR);
const create=()=>root.CRITTERS_HOSHINO_NAVIGATION.create(b,t,s,{map:'region',x:0,y:0},{surface}),nav=create(),api=root.CRITTERS_RESIDENTIAL_YARDS,composition=root.CRITTERS_SETTLEMENT_COMPOSITION,opts={surface,connectors:l.connections(),legacyCells:(map,m)=>[...(map==='0d5f6b6d-ae76-4f69-9a67-6d8bf2424a31'?root.CRITTERS_DECOR_BENCHMARK.villagePlan(m):root.CRITTERS_SETTLEMENT_DECOR.plan(map,m)).keys()]};

const map=root.CRITTERS_DECOR_BENCHMARK.VILLAGE,m=b.details[map],key=(x,y)=>x+','+y,dirs=[[0,-1],[1,0],[0,1],[-1,0]];
api.apply(b,nav,composition,opts);
const baselinePlan=api.landscape(b,nav,composition,opts,()=>true),spatial=root.CRITTERS_HINODE_SPATIAL;
const pre=create(),old=api.caps.map(cap=>{const cells=new Set();for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++)if(pre.valid({map,x,y},cap))cells.add(key(x,y));return cells;});
function flood(n,start,allowed){const seen=new Set([start]),q=[start];for(let i=0;i<q.length;i++){const [x,y]=q[i].split(',').map(Number);for(const [dx,dy] of dirs){const k=key(x+dx,y+dy);if(!seen.has(k)&&allowed.has(k)&&n.localElevationStep(map,x,y,x+dx,y+dy)){seen.add(k);q.push(k);}}}return seen;}
const oldEnds=[...pre.endpoints(map),...surface.seamLanes().filter(q=>q.placeId===map).map(q=>q.local)].map(q=>key(q.x,q.y));
const oldReach=old.map(cells=>oldEnds.filter(k=>cells.has(k)).map(start=>({start,seen:flood(pre,start,cells)})));
const oldLots=m.places.map(({id,x,y,w,h})=>({id,x,y,w,h})),oldGates=JSON.stringify(m.gates),oldNPCs=JSON.stringify(m.npcs);
const report=spatial.apply(b,create,surface,api.caps),after=create();
assert.ok(report);
test('spatial composition reclaims substantial empty green space without moving buildings, NPCs or gates',()=>{
 assert.ok(Object.keys(report.woods).length>=90);assert.ok(report.groups.find(g=>g.name==='Southwest orchard').cells.length>=50);
 assert.equal(m.places.length,oldLots.length);assert.deepEqual(m.places.map(({id,x,y,w,h})=>({id,x,y,w,h})),oldLots);assert.equal(JSON.stringify(m.gates),oldGates);assert.equal(JSON.stringify(m.npcs),oldNPCs);
 for(const k of Object.keys(report.woods)){const [x,y]=k.split(',').map(Number),p=surface.project({map,x,y});assert.equal(m.terrain[y*m.w+x],'forest');assert.equal(surface.sample(p.x,p.y).tile,'forest');assert.equal(after.valid({map,x,y},api.caps[2]),false);}
 assert.equal(spatial.apply(b,create,surface,api.caps),report);
});
test('every formerly connected public door, exit and surviving public tile remains reachable',()=>{
 for(let i=0;i<api.caps.length;i++){const cap=api.caps[i],now=new Set();for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){const k=key(x,y);if(!report.privateCells[k]&&after.valid({map,x,y},cap))now.add(k);}
  for(const {start,seen} of oldReach[i]){assert.ok(now.has(start));const reach=flood(after,start,now);for(const k of seen)if(now.has(k))assert.ok(reach.has(k),k);for(const k of oldEnds)if(seen.has(k))assert.ok(reach.has(k),k);}
 }
});
test('garden cottage front door remains intact and second door can be walked through in both directions',()=>{
 const cap=api.caps[2],rear=report.rearLinks[0],front=after.buildingLinks().find(l=>l.name==='Garden cottage');
 assert.ok(after.restore({...front.a,y:front.a.y+1},cap));assert.ok(after.step(0,-1,cap));assert.ok(after.transition(front.id,cap));assert.equal(after.position().map,front.b.map);
 for(let y=front.b.y;y>0;y--)assert.ok(after.step(0,-1,cap),'interior aisle '+y);
 assert.ok(after.transition(rear.exitId,cap));assert.equal(after.position().map,map);assert.equal(after.position().x,27);assert.equal(after.position().y,24);
 assert.ok(after.step(0,-1,cap));assert.ok(after.step(0,1,cap));assert.ok(after.transition(rear.id,cap));assert.equal(after.position().map,rear.b.map);
 for(let y=0;y<front.b.y;y++)assert.ok(after.step(0,1,cap),'return aisle '+y);assert.ok(after.transition(front.exitId,cap));assert.equal(after.position().map,map);
});
test('enclosure uses connected fence masks and denies all public boundary crossings, including exposed roof cells',()=>{
 const lot=m.residentialYards.lots.find(l=>l.id===spatial.GARDEN),fences=m.residentialYards.fences,cap=api.caps[2];assert.equal(lot.fence.length,20);assert.equal(Object.keys(report.privateCells).length,30);
 for(const k of lot.fence){const [x,y]=k.split(',').map(Number);assert.equal(fences[k].mask,dirs.reduce((mask,[dx,dy],i)=>mask|(lot.fence.includes(key(x+dx,y+dy))?1<<i:0),0));assert.equal(after.valid({map,x,y},cap),false);}
 for(const k of Object.keys(report.privateCells)){const [x,y]=k.split(',').map(Number);assert.ok(after.valid({map,x,y},cap));for(const [dx,dy] of dirs)if(!report.privateCells[key(x+dx,y+dy)]){assert.equal(after.localElevationStep(map,x,y,x+dx,y+dy),false);assert.equal(after.localElevationStep(map,x+dx,y+dy,x,y),false);}}
 assert.ok(after.restore({map,x:27,y:23},cap));assert.ok(after.step(0,-1,cap));assert.ok(after.step(0,1,cap));assert.ok(after.step(0,1,cap));assert.equal(after.step(0,1,cap),false);assert.equal(after.valid({map,x:27,y:25},cap),false);
});
test('old saves on new woodland and fence cells recover to legal public tiles without crossing gates',()=>{
 const lot=m.residentialYards.lots.find(l=>l.id===spatial.GARDEN);
 for(let i=0;i<api.caps.length;i++)for(const k of [...Object.keys(report.woods),...lot.fence])if(old[i].has(k)){const [x,y]=k.split(',').map(Number);assert.ok(after.recoverHinodeSpatial({map,x,y},api.caps[i]),k);const p=after.position();assert.equal(p.map,map);assert.ok(after.valid(p,api.caps[i]));assert.ok(!report.privateCells[key(p.x,p.y)]);}
 assert.ok(game.includes('CRITTERS_HINODE_SPATIAL.apply'));assert.ok(game.includes('recoverHinodeSpatial'));
});

test('both backyard fences align with their houses and the shifted public lane remains open',()=>{
 const house=m.places.find(p=>p.id===spatial.GARDEN),yard=m.residentialYards.lots.find(l=>l.id===house.id),rear=report.rearLinks[0].a;
 assert.equal(Math.min(...yard.fence.map(k=>Number(k.split(',')[0]))),house.x);
 for(const k of [...yard.fence,...Object.keys(report.privateCells)]){const [x,y]=k.split(',').map(Number);assert.ok(x>=house.x&&x<house.x+house.w);assert.ok(y<=house.y+2);}
 assert.equal(rear.y,house.y+1);
 for(let y=house.y-1;y<=house.y+1;y++)for(let x=house.x+1;x<house.x+house.w-1;x++){assert.ok(report.privateCells[key(x,y)]);assert.ok(after.valid({map,x,y},api.caps[2]));assert.ok(!m.residentialYards.fences[key(x,y)]);}
 for(let y=19;y<=house.y+2;y++)for(const x of [house.x,house.x+house.w-1])assert.ok(yard.fence.includes(key(x,y)));
 assert.ok(game.includes('A rear-facing door belongs to the facade'));assert.equal(rear.x,house.x+Math.floor((house.w-1)/2));
 assert.equal(Math.max(...yard.fence.map(k=>Number(k.split(',')[0]))),house.x+house.w-1);
 for(let y=18;y<=22;y++)for(let x=32;x<=34;x++){assert.equal(m.terrain[y*m.w+x],'path');assert.ok(!m.residentialYards.fences[key(x,y)]);assert.ok(after.valid({map,x,y},api.caps[2]));const q=surface.project({map,x,y});assert.equal(surface.sample(q.x,q.y).tile,'path');}
 const home=m.places.find(p=>p.name==='Player home'),side=m.residentialYards.lots.find(l=>l.id===home.id);
 assert.equal(Math.min(...side.fence.map(k=>Number(k.split(',')[0]))),home.x-1);
 assert.equal(Math.max(...side.fence.map(k=>Number(k.split(',')[0]))),home.x+home.w);
 for(const k of side.fence){const [x,y]=k.split(',').map(Number);assert.ok(y<home.y);assert.equal(m.residentialYards.fences[k].mask,dirs.reduce((mask,[dx,dy],i)=>mask|(side.fence.includes(key(x+dx,y+dy))?1<<i:0),0));}
 for(let x=home.x;x<home.x+home.w;x++){assert.ok(after.valid({map,x,y:home.y-1},api.caps[2]));assert.ok(side.cells.some(c=>c.x===x&&c.y===home.y-1));}
 assert.ok(after.valid({map,x:home.x-1,y:home.y-1},api.caps[2]));assert.ok(after.valid({map,x:home.x-1,y:home.y},api.caps[2]));
 assert.ok(!Object.values(m.residentialYards.fences).some(f=>f.property===home.id&&f.y>=home.y));
});
