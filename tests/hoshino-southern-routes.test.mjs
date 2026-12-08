import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=n=>readFileSync(new URL('../'+n,import.meta.url),'utf8');
const root={};
for(const n of ['hoshino-terrain.js','hoshino-settlements.js','hoshino-world-layout.js','hoshino-world-surface.js'])vm.runInNewContext(read(n),{window:root});
const b=JSON.parse(read('data/hoshino-world-design-09.critters.json')),m=root.CRITTERS_HOSHINO_TERRAIN.create(b);
const routes=b.region.routes.filter(q=>/^Route (?:[6-9]|1[0-9])$/.test(q.name));
const names=new Map(routes.map(q=>[q.id,q.name]));
const cap={badges:1,starterReceived:true,rivalBattleCompleted:true,vegetationCutter:true,waterCritter:true,saddle:true};
const cells=[];
for(let y=120;y<=167;y++)for(let x=28;x<=101;x++){
 const c=m.cell(x,y),ids=c.routeIds.filter(id=>names.has(id));if(ids.length)cells.push({x,y,ids});
}
test('11.22.6 all fourteen routes have design profiles; centers and original metadata are retained',()=>{
 const counts=new Map(),motifs=new Set(),other=JSON.parse(JSON.stringify(b));
 for(const q of other.region.routes)if(names.has(q.id))q.name='Baseline '+q.name;
 const baseline=root.CRITTERS_HOSHINO_TERRAIN.create(other);
 for(const {x,y,ids} of cells){
  const c=m.chunk(x,y),before=baseline.chunk(x,y);
  assert.ok(c.routeDesign);motifs.add(c.routeDesign);
  for(const id of ids)counts.set(id,(counts.get(id)||0)+1);
  assert.deepEqual(c.cell,before.cell);
  assert.equal(c.borders[312],0);assert.equal(c.ledges[312],0);
  for(let i=0;i<625;i++){
   if(before.overlays[i])assert.equal(c.overlays[i],before.overlays[i]);
   if(c.cell.bridge||c.cell.waterRoute||c.cell.terrain==='water')assert.equal(c.overlays[i],before.overlays[i]);
   if(c.borders[i]){assert.equal(c.overlays[i],0);assert.equal(c.landGrass[i],0);}
   if(c.cell.elevationKind==='stairs'||c.cell.restriction)assert.equal(c.borders[i],before.borders[i]);
  }
 }
 assert.equal(counts.size,14);assert.ok(motifs.size>=25);
 assert.deepEqual(routes.map(q=>counts.get(q.id)),[45,41,3,20,10,14,3,29,3,13,3,4,19,19]);
});
test('11.22.6 wilderness patches, border collision, cache determinism and directional returns',()=>{
 let ledges=0;const patches=new Map();
 for(const {x,y,ids} of cells){
  const c=m.chunk(x,y);
  for(let i=0;i<625;i++){
   const tx=x*25+i%25,ty=y*25+Math.floor(i/25);
   if(c.landGrass[i]){
    assert.equal(c.cell.encounter,'land');assert.equal(c.overlays[i]+c.borders[i]+c.ledges[i],0);
    for(const id of ids)patches.set(names.get(id),(patches.get(names.get(id))||0)+1);
   }
   if(c.borders[i])assert.equal(m.passable(m.tile(tx,ty),cap),false);
   if(c.ledges[i]){
    const t=m.tile(tx,ty),[dx,dy]=({N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]})[t.ledgeDirection];
    const a=m.tile(tx-dx,ty-dy),z=m.tile(tx+dx,ty+dy);
    if(m.passable(a,cap)&&m.passable(z,cap)){
     assert.equal(m.ledgeHop(a,t,z,dx,dy,cap),true);assert.equal(m.ledgeHop(z,t,a,-dx,-dy,cap),false);ledges++;
    }
   }
  }
  if(c.routeDesign==='terraceGrass'||c.routeDesign==='ridgeGrass'){
   const original=Array.from(c.landGrass);m.clearCache();assert.deepEqual(Array.from(m.chunk(x,y).landGrass),original);
  }
 }
 assert.ok(patches.get('Route 7')>0&&patches.get('Route 9')>0&&ledges>0);
 assert.ok([...patches.keys()].every(n=>n==='Route 7'||n==='Route 9'));
});
test('11.22.6 Route 6 badge, Route 8 saddle and four walking bridges remain enforced',()=>{
 const tile=(x,y)=>m.tile(x*25+12,y*25+12),noSwim={...cap,waterCritter:false,saddle:false};
 assert.equal(m.passable(tile(41,130),{...cap,badges:0}),false);
 assert.equal(m.passable(tile(41,130),cap),true);
 for(const [x,y] of [[61,128],[62,128],[62,129]]){
  const t=tile(x,y);assert.equal(t.terrain,'water');assert.equal(t.landGrass,false);
  assert.equal(m.passable(t,cap),true);assert.equal(m.passable(t,{...cap,saddle:false}),false);assert.equal(m.passable(t,{...cap,waterCritter:false}),false);
 }
 for(const {x,y,ids} of cells.filter(c=>c.ids.some(id=>['Route 12','Route 14','Route 16','Route 17'].includes(names.get(id))))){
  const t=tile(x,y);assert.equal(t.bridge,true);assert.equal(m.passable(t,noSwim),true);
  if(t.terrain==='water'){
   const outside=m.tile(x*25+3,y*25+3);assert.equal(outside.bridge,false);assert.equal(m.passable(outside,noSwim),false);
  }
 }
 const settlements=root.CRITTERS_HOSHINO_SETTLEMENTS.create(b,m),layout=root.CRITTERS_HOSHINO_WORLD_LAYOUT.create(b,m,settlements);
 const baked=JSON.parse(read('data/hoshino-world-connectors.json')),surface=root.CRITTERS_HOSHINO_WORLD_SURFACE.create(m,layout,baked);
 for(const p of baked.plans)for(const q of p.tiles){const t=surface.regionalTile(q.x,q.y);assert.equal(t.naturalBorder,null);assert.equal(t.ledgeDirection,null);}
});
