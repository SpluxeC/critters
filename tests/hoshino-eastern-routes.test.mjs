import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=n=>readFileSync(new URL('../'+n,import.meta.url),'utf8');
const root={};
for(const n of ['hoshino-terrain.js','hoshino-settlements.js','hoshino-world-layout.js','hoshino-world-surface.js','hoshino-navigation.js'])vm.runInNewContext(read(n),{window:root});
const b=JSON.parse(read('data/hoshino-world-design-09.critters.json')),m=root.CRITTERS_HOSHINO_TERRAIN.create(b);
const routes=b.region.routes.filter(q=>/^Route 2[0-4]$/.test(q.name)),names=new Map(routes.map(q=>[q.id,q.name]));
const cap={badges:2,starterReceived:true,rivalBattleCompleted:true,vegetationCutter:true,waterCritter:true,saddle:true};
const cells=[];
for(let y=115;y<=156;y++)for(let x=101;x<=167;x++){const c=m.cell(x,y),ids=c.routeIds.filter(id=>names.has(id));if(ids.length)cells.push({x,y,ids});}
const tile=(x,y)=>m.tile(x*25+12,y*25+12);
test('11.22.7 all five routes preserve authored metadata, road cores, stairs and aquatic gates',()=>{
 const other=JSON.parse(JSON.stringify(b));for(const q of other.region.routes)if(names.has(q.id))q.name='Baseline '+q.name;
 const baseline=root.CRITTERS_HOSHINO_TERRAIN.create(other),counts=new Map();
 for(const {x,y,ids} of cells){
  const c=m.chunk(x,y),old=baseline.chunk(x,y);assert.ok(c.routeDesign);assert.deepEqual(c.cell,old.cell);
  assert.equal(c.borders[312],0);assert.equal(c.ledges[312],0);
  for(const id of ids)counts.set(id,(counts.get(id)||0)+1);
  for(let i=0;i<625;i++){
   if(old.overlays[i])assert.equal(c.overlays[i],old.overlays[i]);
   if(c.cell.elevationKind==='stairs'||c.cell.terrain==='water'){
    assert.equal(c.overlays[i],old.overlays[i]);assert.equal(c.borders[i],old.borders[i]);assert.equal(c.ledges[i],old.ledges[i]);
   }
  }
  if(c.cell.waterRoute){
   const t=tile(x,y);assert.equal(t.terrain,'water');assert.equal(t.encounter,'water');assert.equal(t.landGrass,false);
   assert.equal(m.passable(t,cap),true);assert.equal(m.passable(t,{...cap,badges:1}),false);
   assert.equal(m.passable(t,{...cap,saddle:false}),false);assert.equal(m.passable(t,{...cap,waterCritter:false}),false);
  }
 }
 assert.deepEqual(routes.map(q=>counts.get(q.id)),[46,28,28,33,23]);
});
test('11.22.7 Route 22 has three grass cross-sections, deterministic patches and legal return ledges',()=>{
 let drops=0,crosses=0;
 for(const {x,y,ids} of cells){
  const c=m.chunk(x,y);
  for(let i=0;i<625;i++){
   if(c.landGrass[i]){assert.equal(c.cell.encounter,'land');assert.ok(ids.some(id=>names.get(id)==='Route 22'));assert.equal(c.overlays[i]+c.borders[i]+c.ledges[i],0);}
   if(c.ledges[i]){
    const tx=x*25+i%25,ty=y*25+Math.floor(i/25),t=m.tile(tx,ty),[dx,dy]=({N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]})[t.ledgeDirection];
    const a=m.tile(tx-dx,ty-dy),z=m.tile(tx+dx,ty+dy);
    if(m.passable(a,cap)&&m.passable(z,cap)){assert.equal(m.ledgeHop(a,t,z,dx,dy,cap),true);assert.equal(m.ledgeHop(z,t,a,-dx,-dy,cap),false);drops++;}
   }
  }
  if(c.routeDesign==='forestCrossing'){
   crosses++;const horizontal=x===140&&y===129;
   for(let u=0;u<25;u++)for(let v=10;v<=14;v++){
    const i=horizontal?u*25+v:v*25+u;assert.ok(c.borders[i]||c.landGrass[i]);
   }
   const original=Array.from(c.landGrass);m.clearCache();assert.deepEqual(Array.from(m.chunk(x,y).landGrass),original);
  }
 }
 assert.equal(crosses,3);assert.ok(drops>0);
});
test('11.22.7 blocked wetland pools share visual and collision classifications; connectors and save recovery remain legal',()=>{
 const settlements=root.CRITTERS_HOSHINO_SETTLEMENTS.create(b,m),layout=root.CRITTERS_HOSHINO_WORLD_LAYOUT.create(b,m,settlements);
 const baked=JSON.parse(read('data/hoshino-world-connectors.json')),surface=root.CRITTERS_HOSHINO_WORLD_SURFACE.create(m,layout,baked);
 const source=read('game.js'),ctx=vm.createContext({});
 vm.runInContext(source.slice(source.indexOf('function hoshinoHabitatRule('),source.indexOf('// Published layered sprite atlas:')),ctx);
 vm.runInContext(source.slice(source.indexOf('function hoshinoVisualKind('),source.indexOf('function hoshinoGroundAsset(')),ctx);
 let pools=0,candidate=null;
 for(const {x,y} of cells){
  const c=m.chunk(x,y);
  for(let i=0;i<625;i++)if(c.borders[i]===3){
   const t=m.tile(x*25+i%25,y*25+Math.floor(i/25));pools++;
   assert.equal(t.terrain,'swamp');assert.equal(t.naturalBorder,'pond');assert.equal(ctx.hoshinoVisualKind(t),'water');
   assert.equal(m.passable(t,cap),false);assert.equal(ctx.hoshinoHabitatRule(t,null,t.x,t.y),null);
   assert.equal(t.landGrass,false);assert.equal(t.overlay,null);
   if(!candidate&&surface.locate(t.x,t.y)?.map==='region'&&surface.regionalTile(t.x,t.y).naturalBorder==='pond')candidate={map:'region',x:t.x,y:t.y};
  }
 }
 assert.ok(pools>0&&candidate);
 for(const p of baked.plans)for(const q of p.tiles){const t=surface.regionalTile(q.x,q.y);assert.equal(t.naturalBorder,null);assert.equal(t.ledgeDirection,null);}
 const nav=root.CRITTERS_HOSHINO_NAVIGATION.create(b,m,settlements,candidate,{surface});
 assert.equal(nav.recoverNaturalBorder(candidate,cap),true);assert.ok(nav.valid(nav.position(),cap));
 assert.equal(Math.floor(nav.position().x/25),Math.floor(candidate.x/25));assert.equal(Math.floor(nav.position().y/25),Math.floor(candidate.y/25));
});
