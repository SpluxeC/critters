import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=n=>readFileSync(new URL('../'+n,import.meta.url),'utf8');
const root={};vm.runInNewContext(read('hoshino-terrain.js'),{window:root});
const b=JSON.parse(read('data/hoshino-world-design-09.critters.json')),m=root.CRITTERS_HOSHINO_TERRAIN.create(b);
const cap={badges:8,starterReceived:true,rivalBattleCompleted:true,vegetationCutter:true,waterCritter:true,saddle:true};
const names=new Map(b.region.routes.map(q=>[q.id,q.name]));
const target=n=>/^Route (5[789]|6[0-4])$/.test(n);
const cells=[];
for(let y=0;y<b.region.h;y++)for(let x=0;x<b.region.w;x++)if(m.cell(x,y).routeIds.some(id=>target(names.get(id))))cells.push([x,y]);
const game=read('game.js');
const ctx=vm.createContext({});
vm.runInContext(game.slice(game.indexOf('function hoshinoHabitatRule('),game.indexOf('// Published layered sprite atlas:')),ctx);
test('11.22.13 sanctuary routes preserve authored cells, gates, swimming, stairs and bridge cores',()=>{
 const oldBlueprint=JSON.parse(JSON.stringify(b));
 for(const r of oldBlueprint.region.routes)if(target(r.name)||r.name==='Route 60 channel bridge')r.name='Baseline '+r.name;
 const old=root.CRITTERS_HOSHINO_TERRAIN.create(oldBlueprint),counts={},grass={},borders={};
 let bridge=0,stairs=0,water=0;
 for(const [x,y] of cells){
  const q=m.chunk(x,y),p=old.chunk(x,y),c=q.cell,n=c.routeIds.map(id=>names.get(id)).find(target);
  counts[n]=(counts[n]||0)+1;assert.ok(q.routeDesign);assert.deepEqual(c,p.cell);
  if(c.bridge||c.waterRoute||c.elevationKind==='stairs'||c.elevationKind==='cliff'){
   for(const k of ['overlays','landGrass','ledges'])assert.deepEqual(q[k],p[k]);
   if(!c.waterRoute)assert.deepEqual(q.borders,p.borders);else{assert.equal(q.borders[312],0);for(const border of q.borders)assert.ok(border===0||border===4,'water shoulders use reef classification');}
   if(c.bridge)bridge++;if(c.waterRoute)water++;if(c.elevationKind==='stairs')stairs++;
  }
  for(let i=0;i<625;i++){
   const t=m.tile(x*25+i%25,y*25+Math.floor(i/25));
   if(p.overlays[i])assert.equal(q.overlays[i],p.overlays[i]);
   if(t.naturalBorder){borders[n]=(borders[n]||0)+1;assert.equal(m.passable(t,cap),false);}
   if(t.landGrass){grass[n]=(grass[n]||0)+1;assert.equal(t.encounter,'land');assert.ok(!t.overlay&&!t.naturalBorder&&!t.ledgeDirection);assert.equal(m.passable(t,cap),true);assert.equal(ctx.hoshinoTallGrassTile(t,null,t.x,t.y),true);}
   if(c.waterRoute){assert.equal(m.passable(t,{...cap,saddle:false}),false);assert.equal(m.passable(t,{...cap,waterCritter:false}),false);assert.equal(ctx.hoshinoTallGrassTile(t,null,t.x,t.y),false);}
   if(n==='Route 63'||n==='Route 64'||n==='Route 62')assert.equal(m.passable(t,{...cap,badges:7}),false);
   if(t.bridge){assert.equal(m.passable(t,{...cap,saddle:false,waterCritter:false}),true);assert.equal(m.passable(t,{...cap,badges:5}),false);assert.equal(ctx.hoshinoHabitatRule(t,null,t.x,t.y),null);}
  }
 }
 assert.deepEqual(counts,{'Route 57':11,'Route 58':61,'Route 59':4,'Route 60':56,'Route 61':43,'Route 62':14,'Route 63':28,'Route 64':6});
 assert.equal(bridge,4);assert.equal(water,89);assert.equal(stairs,11);
 for(const n of ['Route 57','Route 59','Route 60','Route 62'])assert.ok(grass[n]);
 for(const n of ['Route 58','Route 61','Route 63','Route 64'])assert.equal(grass[n],undefined);
 for(const n of ['Route 57','Route 60','Route 61','Route 62','Route 64'])assert.ok(borders[n]);
});
test('11.22.13 optional drops remain directional and have walking returns',()=>{
 let count=0;
 for(const [x,y] of cells){
  const c=m.chunk(x,y);
  for(let i=0;i<625;i++)if(c.ledges[i]){
   const tx=x*25+i%25,ty=y*25+Math.floor(i/25),t=m.tile(tx,ty),[dx,dy]=({N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]})[t.ledgeDirection],a=m.tile(tx-dx,ty-dy),z=m.tile(tx+dx,ty+dy);
   assert.equal(m.ledgeHop(a,t,z,dx,dy,cap),true);assert.equal(m.ledgeHop(z,t,a,-dx,-dy,cap),false);
   if(c.cell.zone>0)assert.equal(m.ledgeHop(a,t,z,dx,dy,{...cap,badges:c.cell.zone-1}),false);
   const seen=new Set([a.x+','+a.y]),q=[a];
   for(let j=0;j<q.length;j++)for(const [ux,uy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const nx=q[j].x+ux,ny=q[j].y+uy,k=nx+','+ny;
    if(Math.floor(nx/25)!==x||Math.floor(ny/25)!==y||seen.has(k)||!m.canStep(q[j].x,q[j].y,nx,ny,cap))continue;
    seen.add(k);q.push({x:nx,y:ny});
   }
   assert.ok(seen.has(z.x+','+z.y));count++;
  }
 }
 assert.ok(count);
});
test('11.22.13 Route 65 cave preserves portals, original habitat and connected alcoves without surface road',()=>{
 const id='0fafa04f-0760-4d05-ab72-7b86e132c57a',caveRoute=b.region.routes.find(r=>r.name==='Route 65'),old=b.details[id],next=JSON.parse(JSON.stringify(b));
 vm.runInContext(game.slice(game.indexOf('function configureHoshinoIslandCave('),game.indexOf('function configureHoshinoRuntime(')),ctx);
 ctx.configureHoshinoIslandCave(next);const cave=next.details[id];
 for(const k of Object.keys(old))if(k!=='terrain')assert.deepEqual(cave[k],old[k]);
 let floors=0,rocks=0;
 for(let i=0;i<cave.terrain.length;i++){
  if(cave.terrain[i]!==old.terrain[i]){assert.equal(old.terrain[i],'cavewall');if(cave.terrain[i]==='cavefloor')floors++;else if(cave.terrain[i]==='rock')rocks++;else assert.fail('unexpected cave material');}
  assert.equal(ctx.hoshinoTallGrassTile(cave.terrain[i],cave,i%cave.w,Math.floor(i/cave.w)),false);
 }
 assert.equal(floors,18);assert.equal(rocks,8);
 const seen=new Set([35*cave.w+6]),queue=[35*cave.w+6];
 for(let j=0;j<queue.length;j++){
  const i=queue[j],x=i%cave.w,y=Math.floor(i/cave.w);
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const nx=x+dx,ny=y+dy,k=ny*cave.w+nx;
   if(nx<0||ny<0||nx>=cave.w||ny>=cave.h||seen.has(k)||!['door','cavefloor'].includes(cave.terrain[k]))continue;
   seen.add(k);queue.push(k);
  }
 }
 assert.ok(seen.has(49));assert.ok(cave.terrain.every((t,i)=>t!=='cavefloor'||seen.has(i)));
 for(const end of [caveRoute.from,caveRoute.to]){
  assert.equal(m.caveEntrance(end,{...cap,badges:7}),null);assert.ok(m.caveEntrance(end,cap));assert.ok(m.caveExit(caveRoute.id,end,cap));
 }
 for(const p of caveRoute.points)assert.ok(!m.cell(p.x,p.y).routeIds.includes(caveRoute.id));
});
