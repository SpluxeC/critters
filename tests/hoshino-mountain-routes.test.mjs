import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=n=>readFileSync(new URL('../'+n,import.meta.url),'utf8');
const root={};vm.runInNewContext(read('hoshino-terrain.js'),{window:root});
const b=JSON.parse(read('data/hoshino-world-design-09.critters.json')),m=root.CRITTERS_HOSHINO_TERRAIN.create(b);
const cap={badges:4,starterReceived:true,rivalBattleCompleted:true,vegetationCutter:true,waterCritter:true,saddle:true};
const routes=b.region.routes.filter(q=>/^Route (25|26|27|28|29|31)$/.test(q.name)),names=new Map(routes.map(q=>[q.id,q.name]));
const cells=[];
for(let y=38;y<=99;y++)for(let x=28;x<=63;x++)if(m.cell(x,y).routeIds.some(id=>names.has(id)))cells.push([x,y]);
test('11.22.8 mountain profiles preserve original road cores, elevation, grass and badge gates',()=>{
 const counts={},baseline=JSON.parse(JSON.stringify(b));
 for(const q of baseline.region.routes)if(names.has(q.id))q.name='Baseline '+q.name;
 const old=root.CRITTERS_HOSHINO_TERRAIN.create(baseline);
 let grass=0,cliffs=0,gate3=0,gate4=0;
 for(const [x,y] of cells){
  const c=m.chunk(x,y),p=old.chunk(x,y),t=m.tile(x*25+12,y*25+12);
  assert.deepEqual(c.cell,p.cell);assert.ok(c.routeDesign);
  assert.equal(c.borders[312]+c.ledges[312],0);
  for(const id of c.cell.routeIds.filter(id=>names.has(id)))counts[names.get(id)]=(counts[names.get(id)]||0)+1;
  for(let i=0;i<625;i++){
   if(p.overlays[i])assert.equal(c.overlays[i],p.overlays[i]);
   if(c.cell.elevationKind==='stairs'){assert.equal(c.overlays[i],p.overlays[i]);assert.equal(c.borders[i],p.borders[i]);assert.equal(c.ledges[i],p.ledges[i]);}
   if(c.landGrass[i]){grass++;assert.equal(c.cell.encounter,'land');assert.equal(c.overlays[i]+c.borders[i]+c.ledges[i],0);}
   if(c.borders[i]===2){cliffs++;assert.equal(m.passable(m.tile(x*25+i%25,y*25+Math.floor(i/25)),cap),false);}
  }
  if(c.cell.routeIds.length===1&&m.passable(t,cap)){
   const name=names.get(c.cell.routeIds[0]);
   if(name==='Route 25'){gate3++;assert.equal(m.passable(t,{...cap,badges:2}),false);}
   if(name==='Route 28'){gate4++;assert.equal(m.passable(t,{...cap,badges:3}),false);}
  }
 }
 assert.deepEqual(routes.map(q=>counts[q.name]),[8,42,22,41,5,5]);assert.ok(grass&&cliffs&&gate3&&gate4);
});
test('11.22.8 optional rocky ledges have legal directional hops and walk-around returns',()=>{
 let drops=0;
 for(const [x,y] of cells){
  const c=m.chunk(x,y);if(c.routeDesign!=='ishimineReturn')continue;
  for(let i=0;i<625;i++)if(c.ledges[i]){
   const tx=x*25+i%25,ty=y*25+Math.floor(i/25),t=m.tile(tx,ty),[dx,dy]=({N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]})[t.ledgeDirection];
   const a=m.tile(tx-dx,ty-dy),z=m.tile(tx+dx,ty+dy);
   assert.equal(m.ledgeHop(a,t,z,dx,dy,cap),true);assert.equal(m.ledgeHop(z,t,a,-dx,-dy,cap),false);
   assert.equal(m.passable(t,cap),false);drops++;
   const seen=new Set([a.x+','+a.y]),queue=[a];
   for(let j=0;j<queue.length;j++)for(const [ux,uy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const nx=queue[j].x+ux,ny=queue[j].y+uy,k=nx+','+ny;
    if(Math.floor(nx/25)!==x||Math.floor(ny/25)!==y||seen.has(k)||!m.canStep(queue[j].x,queue[j].y,nx,ny,cap))continue;
    seen.add(k);queue.push({x:nx,y:ny});
   }
   assert.ok(seen.has(z.x+','+z.y));
  }
 }
 assert.ok(drops>0);
});
test('11.22.8 both cave interiors preserve existing floor, encounters, gates and reachable portals',()=>{
 const copy=JSON.parse(JSON.stringify(b)),source=read('game.js'),ctx=vm.createContext({});
 vm.runInContext(source.slice(source.indexOf('function configureHoshinoMountainCaves('),source.indexOf('function configureHoshinoRuntime(')),ctx);
 ctx.configureHoshinoMountainCaves(copy);
 for(const cave of m.caves().filter(q=>['Route 30','Route 32'].includes(q.name))){
  const d=copy.details[cave.detailId],old=b.details[cave.detailId];
  assert.deepEqual(d.encounters,old.encounters);assert.deepEqual(d.encounterConfig,old.encounterConfig);assert.deepEqual(d.interactive,old.interactive);assert.deepEqual(d.elevation,old.elevation);
  const walk=t=>['cavefloor','door'].includes(t),start=d.interactive.find(p=>p.type==='door'),seen=new Set([start.y*d.w+start.x]),queue=[...seen];
  for(let j=0;j<queue.length;j++){const i=queue[j],x=i%d.w,y=Math.floor(i/d.w);
   for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=ny*d.w+nx;
    if(nx>=0&&ny>=0&&nx<d.w&&ny<d.h&&walk(d.terrain[k])&&!seen.has(k)){seen.add(k);queue.push(k);}
   }
  }
  assert.ok(old.terrain.every((v,i)=>!walk(v)||v===d.terrain[i]));
  assert.ok(d.terrain.every((v,i)=>!walk(v)||seen.has(i)));
  assert.ok(d.terrain.some((v,i)=>v==='cavefloor'&&old.terrain[i]!==v));assert.ok(d.terrain.includes('rock'));
  for(const e of cave.ends){assert.ok(m.caveEntrance(e.placeId,cap));assert.equal(m.caveEntrance(e.placeId,{...cap,badges:cave.minBadges-1}),null);assert.ok(m.caveExit(cave.id,e.placeId,cap));}
  const route=b.region.routes.find(q=>q.id===cave.id);
  for(const p of route.points)assert.ok(!m.cell(p.x,p.y).routeIds.includes(cave.id));
 }
});
