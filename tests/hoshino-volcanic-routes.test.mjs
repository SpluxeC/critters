import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=n=>readFileSync(new URL('../'+n,import.meta.url),'utf8');
const root={};vm.runInNewContext(read('hoshino-terrain.js'),{window:root});
const b=JSON.parse(read('data/hoshino-world-design-09.critters.json')),m=root.CRITTERS_HOSHINO_TERRAIN.create(b);
const cap={badges:5,starterReceived:true,rivalBattleCompleted:true,vegetationCutter:true,waterCritter:true,saddle:true};
const routes=b.region.routes.filter(q=>/^Route (33|34|35|37|38|39)$/.test(q.name)),names=new Map(routes.map(q=>[q.id,q.name]));
const cells=[];
for(let y=15;y<=57;y++)for(let x=28;x<=112;x++)if(m.cell(x,y).routeIds.some(id=>names.has(id)))cells.push([x,y]);
test('11.22.9 six surface routes preserve road cores, stairs, habitats and gates',()=>{
 const counts={},baseline=JSON.parse(JSON.stringify(b));for(const q of baseline.region.routes)if(names.has(q.id))q.name='Baseline '+q.name;
 const old=root.CRITTERS_HOSHINO_TERRAIN.create(baseline);
 let ash=0,forest=0,water=0,gate=0;
 for(const [x,y] of cells){
  const c=m.chunk(x,y),p=old.chunk(x,y),t=m.tile(x*25+12,y*25+12);
  assert.deepEqual(c.cell,p.cell);assert.ok(c.routeDesign);assert.equal(c.borders[312]+c.ledges[312],0);
  for(const id of c.cell.routeIds.filter(id=>names.has(id)))counts[names.get(id)]=(counts[names.get(id)]||0)+1;
  for(let i=0;i<625;i++){
   if(p.overlays[i])assert.equal(c.overlays[i],p.overlays[i]);
   if(c.cell.elevationKind==='stairs'||c.cell.waterRoute){assert.equal(c.overlays[i],p.overlays[i]);if(!c.cell.waterRoute)assert.equal(c.borders[i],p.borders[i]);else assert.ok(c.borders[i]===0||c.borders[i]===4,'water shoulders use reef classification');assert.equal(c.ledges[i],p.ledges[i]);}
   assert.equal(c.landGrass[i],0);
   if(c.borders[i]){assert.equal(m.passable(m.tile(x*25+i%25,y*25+Math.floor(i/25)),cap),false);if(c.cell.terrain==='volcanic')ash++;if(c.borders[i]===1)forest++;}
  }
  if(c.cell.waterRoute){water++;assert.equal(t.encounter,'water');assert.equal(m.passable(t,cap),true);assert.equal(m.passable(t,{...cap,saddle:false}),false);assert.equal(m.passable(t,{...cap,waterCritter:false}),false);}
  if(c.cell.routeIds.length===1&&names.get(c.cell.routeIds[0])==='Route 35'&&m.passable(t,cap)){gate++;assert.equal(m.passable(t,{...cap,badges:4}),false);}
 }
 assert.deepEqual(routes.map(q=>counts[q.name]),[26,32,30,43,63,34]);assert.ok(ash&&forest&&gate);assert.equal(water,63);
 const source=read('game.js'),ctx=vm.createContext({});
 vm.runInContext(source.slice(source.indexOf('function hoshinoVisualKind('),source.indexOf('function hoshinoGroundAsset(')),ctx);
 assert.equal(ctx.hoshinoVisualKind({terrain:'volcanic',naturalBorder:'cliff'}),'volcanic');
});
test('11.22.9 high and descent drops have legal directions, returns and stable terrain',()=>{
 const drops=new Set();
 for(const [x,y] of cells){
  const c=m.chunk(x,y);if(!['highDrop','descentDrop'].includes(c.routeDesign))continue;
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
  const snapshot=Array.from(c.ledges);m.clearCache();assert.deepEqual(Array.from(m.chunk(x,y).ledges),snapshot);
 }
 assert.deepEqual([...drops].sort(),['descentDrop','highDrop']);
 let banks=0;
 for(let y=38;y<=51;y++)for(let x=80;x<=104;x++){const c=m.chunk(x,y);if(c.routeDesign==='basinBank'){assert.notEqual(c.cell.terrain,'water');assert.equal(c.cell.routeIds.length,0);banks+=c.borders.filter(Boolean).length;}}
 assert.ok(banks>0);
});
test('11.22.9 Route 36 keeps two reachable portals, original habitat and Badge 5 access',()=>{
 const copy=JSON.parse(JSON.stringify(b)),source=read('game.js'),ctx=vm.createContext({});
 vm.runInContext(source.slice(source.indexOf('function configureHoshinoAshCave('),source.indexOf('function configureHoshinoRuntime(')),ctx);ctx.configureHoshinoAshCave(copy);
 const cave=m.caves().find(q=>q.name==='Route 36'),d=copy.details[cave.detailId],old=b.details[cave.detailId],walk=t=>['cavefloor','door'].includes(t);
 for(const k of ['encounters','encounterConfig','interactive','npcs','elevation','restrictions'])assert.deepEqual(d[k],old[k]);
 const start=d.interactive.find(p=>p.type==='door'),seen=new Set([start.y*d.w+start.x]),queue=[...seen];
 for(let j=0;j<queue.length;j++){const i=queue[j],x=i%d.w,y=Math.floor(i/d.w);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const nx=x+dx,ny=y+dy,k=ny*d.w+nx;if(nx>=0&&ny>=0&&nx<d.w&&ny<d.h&&walk(d.terrain[k])&&!seen.has(k)){seen.add(k);queue.push(k);}
 }}
 assert.ok(old.terrain.every((v,i)=>!walk(v)||v===d.terrain[i]));assert.ok(d.terrain.every((v,i)=>!walk(v)||seen.has(i)));assert.ok(d.terrain.some((v,i)=>v==='cavefloor'&&old.terrain[i]!==v));assert.ok(d.terrain.includes('rock'));
 for(const e of cave.ends){assert.ok(m.caveEntrance(e.placeId,cap));assert.equal(m.caveEntrance(e.placeId,{...cap,badges:4}),null);assert.ok(m.caveExit(cave.id,e.placeId,cap));}
 for(const p of b.region.routes.find(q=>q.id===cave.id).points)assert.ok(!m.cell(p.x,p.y).routeIds.includes(cave.id));
});
