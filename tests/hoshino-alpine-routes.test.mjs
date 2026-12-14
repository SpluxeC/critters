import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=n=>readFileSync(new URL('../'+n,import.meta.url),'utf8');
const root={};vm.runInNewContext(read('hoshino-terrain.js'),{window:root});
const b=JSON.parse(read('data/hoshino-world-design-09.critters.json')),m=root.CRITTERS_HOSHINO_TERRAIN.create(b);
const cap={badges:6,starterReceived:true,rivalBattleCompleted:true,vegetationCutter:true,waterCritter:true,saddle:true};
const routes=b.region.routes.filter(q=>/^Route (40|42|43|44|45)$/.test(q.name)),names=new Map(routes.map(q=>[q.id,q.name]));
const cells=[];
for(let y=52;y<=99;y++)for(let x=110;x<=175;x++)if(m.cell(x,y).routeIds.some(id=>names.has(id)))cells.push([x,y]);
test('11.22.10 alpine routes retain road cores, stairs, habitats and Badge 6',()=>{
 const counts={},baseline=JSON.parse(JSON.stringify(b));for(const q of baseline.region.routes)if(names.has(q.id)||/^Route (4[6-9]|5[0-2])$/.test(q.name))q.name='Baseline '+q.name;
 const old=root.CRITTERS_HOSHINO_TERRAIN.create(baseline);
 const source=read('game.js'),ctx=vm.createContext({});
 vm.runInContext(source.slice(source.indexOf('function hoshinoHabitatRule('),source.indexOf('// Published layered sprite atlas:')),ctx);
 vm.runInContext(source.slice(source.indexOf('function hoshinoVisualKind('),source.indexOf('function hoshinoGroundAsset(')),ctx);
 let forest=0,mountain=0,snow=0,pines=0,gate=0;
 for(const [x,y] of cells){
  const c=m.chunk(x,y),p=old.chunk(x,y),center=m.tile(x*25+12,y*25+12);
  assert.deepEqual(c.cell,p.cell);assert.ok(c.routeDesign);assert.equal(c.borders[312]+c.ledges[312],0);
  for(const id of c.cell.routeIds.filter(id=>names.has(id)))counts[names.get(id)]=(counts[names.get(id)]||0)+1;
  for(let i=0;i<625;i++){
   const t=m.tile(x*25+i%25,y*25+Math.floor(i/25));
   if(p.overlays[i])assert.equal(c.overlays[i],p.overlays[i]);
   if(c.cell.elevationKind==='stairs'){assert.equal(c.overlays[i],p.overlays[i]);assert.equal(c.borders[i],p.borders[i]);assert.equal(c.ledges[i],p.ledges[i]);}
   if(c.landGrass[i]){assert.equal(c.cell.encounter,'land');assert.equal(c.overlays[i]+c.borders[i]+c.ledges[i],0);assert.equal(m.passable(t,cap),true);assert.equal(ctx.hoshinoTallGrassTile(t,null,t.x,t.y),true);if(t.terrain==='forest')forest++;if(t.terrain==='mountain'){mountain++;assert.equal(t.alpineTrail,true);}if(t.terrain==='snow')snow++;}
   if(t.naturalBorder){assert.equal(m.passable(t,cap),false);if(t.terrain==='snow'){assert.equal(ctx.hoshinoVisualKind(t),'snow');if(t.naturalBorder==='forest')pines++;}}
   if(t.terrain==='mountain'&&t.alpineTrail){assert.ok(c.cell.routeIds.some(id=>names.get(id)==='Route 42'));assert.ok(Math.abs(i%25-12)<=4||Math.abs(Math.floor(i/25)-12)<=4);}
  }
  if(c.cell.routeIds.length===1&&names.get(c.cell.routeIds[0])==='Route 45'&&m.passable(center,cap)){gate++;assert.equal(m.passable(center,{...cap,badges:5}),false);}
 }
 assert.deepEqual(routes.map(q=>counts[q.name]),[55,28,37,50,65]);assert.ok(forest&&mountain&&snow&&pines&&gate);
});
test('11.22.10 forest and snow ledges are optional and directional',()=>{
 const drops=new Set();
 for(const [x,y] of cells){
  const c=m.chunk(x,y);if(!['canopyDrop','snowDrop'].includes(c.routeDesign))continue;
  for(let i=0;i<625;i++)if(c.ledges[i]){
   const tx=x*25+i%25,ty=y*25+Math.floor(i/25),t=m.tile(tx,ty),[dx,dy]=({N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]})[t.ledgeDirection],a=m.tile(tx-dx,ty-dy),z=m.tile(tx+dx,ty+dy);
   assert.equal(m.ledgeHop(a,t,z,dx,dy,cap),true);assert.equal(m.ledgeHop(z,t,a,-dx,-dy,cap),false);
   const seen=new Set([a.x+','+a.y]),queue=[a];
   for(let j=0;j<queue.length;j++)for(const [ux,uy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const nx=queue[j].x+ux,ny=queue[j].y+uy,k=nx+','+ny;
    if(Math.floor(nx/25)!==x||Math.floor(ny/25)!==y||seen.has(k)||!m.canStep(queue[j].x,queue[j].y,nx,ny,cap))continue;
    seen.add(k);queue.push({x:nx,y:ny});
   }
   assert.ok(seen.has(z.x+','+z.y));drops.add(c.routeDesign);
  }
 }
 assert.deepEqual([...drops].sort(),['canopyDrop','snowDrop']);
});
test('11.22.10 Route 41 cave keeps both portals, original floor and habitat',()=>{
 const copy=JSON.parse(JSON.stringify(b)),source=read('game.js'),ctx=vm.createContext({});
 vm.runInContext(source.slice(source.indexOf('function configureHoshinoGlacierCave('),source.indexOf('function configureHoshinoRuntime(')),ctx);ctx.configureHoshinoGlacierCave(copy);
 const cave=m.caves().find(q=>q.name==='Route 41'),d=copy.details[cave.detailId],old=b.details[cave.detailId],walk=t=>['cavefloor','door'].includes(t);
 for(const k of ['encounters','encounterConfig','interactive','npcs','elevation','restrictions'])assert.deepEqual(d[k],old[k]);
 const start=d.interactive.find(p=>p.type==='door'),seen=new Set([start.y*d.w+start.x]),queue=[...seen];
 for(let j=0;j<queue.length;j++){const i=queue[j],x=i%d.w,y=Math.floor(i/d.w);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const nx=x+dx,ny=y+dy,k=ny*d.w+nx;if(nx>=0&&ny>=0&&nx<d.w&&ny<d.h&&walk(d.terrain[k])&&!seen.has(k)){seen.add(k);queue.push(k);}
 }}
 assert.ok(old.terrain.every((v,i)=>!walk(v)||v===d.terrain[i]));assert.ok(d.terrain.every((v,i)=>!walk(v)||seen.has(i)));assert.ok(d.terrain.some((v,i)=>v==='cavefloor'&&old.terrain[i]!==v));assert.ok(d.terrain.includes('rock'));
 for(const e of cave.ends){assert.ok(m.caveEntrance(e.placeId,cap));assert.equal(m.caveEntrance(e.placeId,{...cap,badges:4}),null);assert.ok(m.caveExit(cave.id,e.placeId,cap));}
 for(const p of b.region.routes.find(q=>q.id===cave.id).points)assert.ok(!m.cell(p.x,p.y).routeIds.includes(cave.id));
});
