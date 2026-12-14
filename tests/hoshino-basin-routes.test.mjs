import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=n=>readFileSync(new URL('../'+n,import.meta.url),'utf8');
const root={};vm.runInNewContext(read('hoshino-terrain.js'),{window:root});
const b=JSON.parse(read('data/hoshino-world-design-09.critters.json')),m=root.CRITTERS_HOSHINO_TERRAIN.create(b);
const cap={badges:6,starterReceived:true,rivalBattleCompleted:true,vegetationCutter:true,waterCritter:true,saddle:true};
const names=new Map(b.region.routes.map(q=>[q.id,q.name]));
test('11.22.11 basin routes retain water, gates, habitats, stairs and road cores',()=>{
 const baseline=JSON.parse(JSON.stringify(b));
 for(const q of baseline.region.routes)if(/^Route (4[6-9]|5[0-2])$/.test(q.name))q.name='Baseline '+q.name;
 const old=root.CRITTERS_HOSHINO_TERRAIN.create(baseline),counts={};
 let pools=0,banks=0,grass=0,changedGrass=0;
 for(let y=40;y<=145;y++)for(let x=80;x<=135;x++){
  const c=m.chunk(x,y),rs=c.cell.routeIds.map(id=>names.get(id)),phase=rs.filter(n=>/^Route (4[6-9]|5[0-2])$/.test(n));
  if(!phase.length&&c.routeDesign!=='riceBasinBank')continue;
  const p=old.chunk(x,y);assert.deepEqual(c.cell,p.cell);
  for(const n of phase)counts[n]=(counts[n]||0)+1;
  if(c.cell.terrain==='water'){for(const k of ['overlays','ledges','landGrass'])assert.deepEqual(c[k],p[k]);assert.equal(c.borders[312],0);for(const border of c.borders)assert.ok(border===0||border===4,'water shoulders use reef classification');}
  for(let i=0;i<625;i++){
   const t=m.tile(x*25+i%25,y*25+Math.floor(i/25));
   if(p.overlays[i])assert.equal(c.overlays[i],p.overlays[i]);
   if(c.cell.elevationKind==='stairs'){assert.equal(c.overlays[i],p.overlays[i]);assert.equal(c.borders[i],p.borders[i]);assert.equal(c.ledges[i],p.ledges[i]);}
   if(t.naturalBorder){assert.equal(m.passable(t,cap),false);if(t.naturalBorder==='pond'&&c.cell.terrain==='rice'){assert.equal(t.encounter,null);pools++;}if(c.routeDesign==='riceBasinBank'&&c.borders[i]!==p.borders[i])banks++;}
   if(c.landGrass[i]){assert.equal(t.encounter,'land');assert.equal(m.passable(t,cap),true);assert.ok(!t.overlay&&!t.naturalBorder&&!t.ledgeDirection);if(phase.includes('Route 52')){grass++;assert.ok(Math.abs(i%25-12)>6);}}
   if(phase.includes('Route 52')&&c.landGrass[i]!==p.landGrass[i])changedGrass++;
   if(c.cell.terrain==='water'&&phase.length){assert.equal(m.passable(t,{...cap,saddle:false}),false);assert.equal(m.passable(t,{...cap,waterCritter:false}),false);if(rs.length===1)assert.equal(m.passable(t,{...cap,badges:5}),false);}
  }
 }
 assert.deepEqual(counts,{'Route 51':57,'Route 50':36,'Route 52':4,'Route 46':75,'Route 49':49,'Route 47':12,'Route 48':21});
 assert.ok(pools&&banks&&grass&&changedGrass);
});
test('11.22.11 Route 53 connected cave alcoves preserve portals and encounters',()=>{
 const copy=JSON.parse(JSON.stringify(b)),source=read('game.js'),ctx=vm.createContext({});
 vm.runInContext(source.slice(source.indexOf('function configureHoshinoWindCave('),source.indexOf('function configureHoshinoRuntime(')),ctx);ctx.configureHoshinoWindCave(copy);
 const cave=m.caves().find(q=>q.name==='Route 53'),d=copy.details[cave.detailId],old=b.details[cave.detailId],walk=v=>['cavefloor','door'].includes(v);
 for(const k of ['encounters','encounterConfig','interactive','npcs','gates','elevation','restrictions'])assert.deepEqual(d[k],old[k]);
 const start=d.interactive.find(q=>q.type==='door'),seen=new Set([start.y*d.w+start.x]),queue=[...seen];
 for(let j=0;j<queue.length;j++){const i=queue[j],x=i%d.w,y=Math.floor(i/d.w);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const nx=x+dx,ny=y+dy,k=ny*d.w+nx;if(nx>=0&&ny>=0&&nx<d.w&&ny<d.h&&walk(d.terrain[k])&&!seen.has(k)){seen.add(k);queue.push(k);}
 }}
 assert.ok(old.terrain.every((v,i)=>!walk(v)||v===d.terrain[i]));assert.ok(d.terrain.every((v,i)=>!walk(v)||seen.has(i)));
 assert.ok(d.terrain.some((v,i)=>v==='cavefloor'&&old.terrain[i]!==v));assert.ok(d.terrain.some((v,i)=>v==='rock'&&old.terrain[i]!==v));
 for(const e of cave.ends){assert.ok(m.caveEntrance(e.placeId,cap));assert.equal(m.caveEntrance(e.placeId,{...cap,badges:5}),null);assert.ok(m.caveExit(cave.id,e.placeId,cap));}
 for(const p of b.region.routes.find(q=>q.id===cave.id).points)assert.ok(!m.cell(p.x,p.y).routeIds.includes(cave.id));
});
