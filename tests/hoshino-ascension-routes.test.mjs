import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=n=>readFileSync(new URL('../'+n,import.meta.url),'utf8');
const root={};vm.runInNewContext(read('hoshino-terrain.js'),{window:root});
const b=JSON.parse(read('data/hoshino-world-design-09.critters.json')),m=root.CRITTERS_HOSHINO_TERRAIN.create(b);
const cap={badges:8,starterReceived:true,rivalBattleCompleted:true,vegetationCutter:true,waterCritter:true,saddle:true};
const names=new Map(b.region.routes.map(q=>[q.id,q.name.trim()]));
const target=n=>/^(Route 54|Route 55|Ascension Pass)$/.test(n);
const cells=[];
for(let y=10;y<=45;y++)for(let x=75;x<=145;x++)if(m.cell(x,y).routeIds.some(id=>target(names.get(id))))cells.push([x,y]);
test('11.22.12 desert and summit retain authored gates, road cores, stairs and habitats',()=>{
 const baseline=JSON.parse(JSON.stringify(b));for(const q of baseline.region.routes)if(target(q.name.trim()))q.name='Baseline '+q.name;
 const old=root.CRITTERS_HOSHINO_TERRAIN.create(baseline),counts={};
 const source=read('game.js'),ctx=vm.createContext({});
 vm.runInContext(source.slice(source.indexOf('function hoshinoHabitatRule('),source.indexOf('// Published layered sprite atlas:')),ctx);
 vm.runInContext(source.slice(source.indexOf('function hoshinoVisualKind('),source.indexOf('function hoshinoGroundAsset(')),ctx);
 let rock=0,desert=0,cliffs=0,stairs=0;
 for(const [x,y] of cells){
  const c=m.chunk(x,y),p=old.chunk(x,y),n=c.cell.routeIds.map(id=>names.get(id)).find(target);
  counts[n]=(counts[n]||0)+1;assert.deepEqual(c.cell,p.cell);assert.ok(c.routeDesign);assert.equal(c.borders[312]+c.ledges[312],0);
  if(c.cell.elevationKind==='stairs'){stairs++;for(const k of ['overlays','borders','ledges','landGrass'])assert.deepEqual(c[k],p[k]);}
  for(let i=0;i<625;i++){
   const t=m.tile(x*25+i%25,y*25+Math.floor(i/25));
   if(p.overlays[i])assert.equal(c.overlays[i],p.overlays[i]);
   if(t.naturalBorder){assert.equal(m.passable(t,cap),false);if(t.naturalBorder==='cliff'){cliffs++;if(t.terrain==='desert')assert.equal(ctx.hoshinoVisualKind(t),'desert');}}
   if(n!=='Route 55')assert.equal(m.passable(t,{...cap,badges:n==='Route 54'?6:7}),false);
   if(c.landGrass[i]){assert.equal(n,'Route 54');assert.equal(t.encounter,'land');assert.equal(m.passable(t,cap),true);assert.equal(ctx.hoshinoTallGrassTile(t,null,t.x,t.y),true);if(t.terrain==='rock')rock++;if(t.terrain==='desert')desert++;}
  }
 }
 assert.deepEqual(counts,{'Ascension Pass':64,'Route 55':44,'Route 54':12});assert.equal(stairs,3);assert.ok(rock&&desert&&cliffs);
});
test('11.22.12 Ascension Pass optional drops have legal return paths and cannot bypass Badge 8',()=>{
 let count=0;
 for(const [x,y] of cells){
  const c=m.chunk(x,y);if(c.routeDesign!=='summitDrop')continue;
  for(let i=0;i<625;i++)if(c.ledges[i]){
   const tx=x*25+i%25,ty=y*25+Math.floor(i/25),t=m.tile(tx,ty),[dx,dy]=({N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]})[t.ledgeDirection],a=m.tile(tx-dx,ty-dy),z=m.tile(tx+dx,ty+dy);
   assert.equal(m.ledgeHop(a,t,z,dx,dy,cap),true);assert.equal(m.ledgeHop(z,t,a,-dx,-dy,cap),false);assert.equal(m.ledgeHop(a,t,z,dx,dy,{...cap,badges:7}),false);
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
