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
const key=(x,y)=>x+','+y,dirs=[[0,-1],[1,0],[0,1],[-1,0]],maps=Object.keys(composition.plans),baseline=new Map(),snapshots=new Map();
for(const map of maps){const m=b.details[map];snapshots.set(map,JSON.stringify(m));baseline.set(map,api.caps.map(cap=>{const set=new Set();for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++)if(nav.valid({map,x,y},cap))set.add(key(x,y));return set;}));}
const report=api.apply(b,nav,composition,opts),after=create();
function reachable(map,start,allowed){const seen=new Set([start]),q=[start];for(let i=0;i<q.length;i++){const [x,y]=q[i].split(',').map(Number);for(const [dx,dy] of dirs){const k=key(x+dx,y+dy);if(!seen.has(k)&&allowed(k)&&after.localElevationStep(map,x,y,x+dx,y+dy)){seen.add(k);q.push(k);}}}return seen;}
test('both styles, reciprocal cardinal masks, corners and unchanged source map',()=>{
 assert.equal(report.length,14);let brown=0,white=0,corners=0;
 for(const r of report){const m=b.details[r.map],{residentialYards,...original}=m;assert.equal(JSON.stringify(original),snapshots.get(r.map));assert.equal(r.lots.length,composition.plans[r.map].homes.length);const occupied=new Set();
 for(const h of r.lots){if(h.style==='none')assert.equal(h.fence.length,0);if(h.fence.length){assert.ok(h.fence.length>=3);if(h.style==='brown')brown++;else white++;}for(const q of h.cells){const k=key(q.x,q.y);assert.ok(!occupied.has(k)&&!r.fences[k]);occupied.add(k);}}
 for(const [k,f] of Object.entries(r.fences)){assert.equal(f.mask,root.HoshinoFences.maskAt(f.x,f.y,(x,y)=>r.fences[key(x,y)]?.property===f.property));assert.ok(f.mask>0);if([3,6,9,12].includes(f.mask))corners++;assert.ok(!surface.localOverride(r.map,f.x,f.y));}
 }assert.ok(brown&&white&&corners);
});
test('all local tiles retain original navigation except fence cells; legal old saves recover locally',()=>{
 for(const r of report){const m=b.details[r.map];for(let i=0;i<api.caps.length;i++){const cap=api.caps[i],old=baseline.get(r.map)[i];for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){const k=key(x,y),p={map:r.map,x,y};assert.equal(after.valid(p,cap),old.has(k)&&!r.fences[k]);if(r.fences[k]&&old.has(k)){assert.ok(after.recoverResidentialYard(p,cap));assert.equal(after.position().map,r.map);assert.ok(after.valid(after.position(),cap));}}}}
});
test('original reachable doors and seams remain reachable in all three profiles',()=>{
 for(const r of report){const points=[...after.endpoints(r.map),...surface.seamLanes().filter(q=>q.placeId===r.map).map(q=>q.local)];for(let i=0;i<api.caps.length;i++){const old=baseline.get(r.map)[i],ends=points.map(q=>key(q.x,q.y)).filter(k=>old.has(k));for(const start of new Set(ends)){const a=reachable(r.map,start,k=>old.has(k)),z=reachable(r.map,start,k=>old.has(k)&&!r.fences[k]);for(const end of ends)if(a.has(end))assert.ok(z.has(end));}}}
});
test('runtime loads assets before adding collision and draws fences in depth queue',()=>{assert.ok(game.includes('if(await window.HoshinoFences.load())'));assert.ok(game.includes('depth.push({y:y+1,draw:()=>window.HoshinoFences.draw'));assert.ok(game.includes('nav.recoverResidentialYard(state.hoshinoPosition,cap)'));assert.match(read('index.html'),/src="hoshino-residential-yards\.js\?v=[^"]+"/);assert.ok(read('index.html').indexOf('src="hoshino-residential-yards.js?')<read('index.html').indexOf('src="game.js?'));});
