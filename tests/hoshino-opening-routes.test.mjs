import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=n=>readFileSync(new URL('../'+n,import.meta.url),'utf8');
const root={};
for(const n of ['hoshino-terrain.js','hoshino-settlements.js','hoshino-world-layout.js','hoshino-world-surface.js'])vm.runInNewContext(read(n),{window:root});
const b=JSON.parse(read('data/hoshino-world-design-09.critters.json')),r=b.region;
const m=root.CRITTERS_HOSHINO_TERRAIN.create(b),settlements=root.CRITTERS_HOSHINO_SETTLEMENTS.create(b,m),layout=root.CRITTERS_HOSHINO_WORLD_LAYOUT.create(b,m,settlements),baked=JSON.parse(read('data/hoshino-world-connectors.json')),surface=root.CRITTERS_HOSHINO_WORLD_SURFACE.create(m,layout,baked);
const cap={badges:1,starterReceived:true,rivalBattleCompleted:true,vegetationCutter:true,waterCritter:false,saddle:false};
const source=read('game.js'),ctx=vm.createContext({});
vm.runInContext(source.slice(source.indexOf('function hoshinoHabitatRule('),source.indexOf('// Published layered sprite atlas:')),ctx);
test('11.22.5 opening routes have authored distinct motifs and preserved route centerlines',()=>{
 const motifs=new Set();let grass=0,forest=0,ledges=0;
 for(let y=90;y<=123;y++)for(let x=19;x<=37;x++){
  const ch=m.chunk(x,y);if(!ch.routeDesign)continue;motifs.add(ch.routeDesign);
  for(let i=0;i<625;i++){
   if(ch.landGrass[i]){grass++;assert.equal(ch.cell.encounter,'land');assert.equal(ch.borders[i],0);assert.equal(ch.ledges[i],0);assert.equal(ch.overlays[i],0);}
   if(ch.borders[i]===1)forest++;
   if(ch.ledges[i])ledges++;
  }
  assert.equal(ch.borders[312],0);assert.equal(ch.ledges[312],0);
 }
 assert.ok(motifs.size>=12);assert.ok(grass>0&&forest>0&&ledges>0);
 for(const q of r.routes.slice(0,5).filter(q=>q.type!=='tunnel'))for(const p of q.points){
  const t=m.tile(p.x*25+12,p.y*25+12);assert.equal(t.naturalBorder,null);assert.equal(t.ledgeDirection,null);
 }
 for(const p of baked.plans)for(const q of p.tiles){const t=surface.regionalTile(q.x,q.y);assert.equal(t.naturalBorder,null);assert.equal(t.ledgeDirection,null);}
 assert.equal(m.chunk(24,91).routeDesign,'avenue');assert.equal(m.chunk(24,93).routeDesign,'entryMeadow');
 assert.equal(m.chunk(33,107).routeDesign,'roadBend');assert.equal(m.chunk(27,98).routeDesign,'caveMouth');assert.equal(m.chunk(34,100).routeDesign,'hiddenGrove');
});
test('11.22.5 Route 1 stays safe and Route 5 encounters are accessible only after the cutter',()=>{
 for(let y=90;y<=92;y++)assert.equal(m.chunk(24,y).landGrass.some(Boolean),false);
 const gate=m.tile(24*25+12,90*25+12);
 assert.equal(m.passable(gate,{}),false);assert.equal(m.passable(gate,cap),true);
 let patches=0;
 for(const [x,y] of [[34,100],[35,100],[35,99],[35,98]]){
  const c=m.chunk(x,y);
  for(let i=0;i<625;i++)if(c.landGrass[i]){
   const t=m.tile(x*25+i%25,y*25+Math.floor(i/25));patches++;
   assert.equal(ctx.hoshinoHabitatRule(t,null,t.x,t.y),'land');
   assert.equal(ctx.hoshinoTallGrassTile(t,null,t.x,t.y),true);
   assert.equal(m.passable(t,cap),true);assert.equal(m.passable(t,{...cap,vegetationCutter:false}),false);
  }
 }
 assert.ok(patches>0);
});
test('11.22.5 Route 4 preserves the shared cave exits, all habitat tables and cache access',()=>{
 const id='9fcb15a5-8bc7-4ad8-98db-bfdec6d89161',copy=JSON.parse(JSON.stringify(b)),before=b.details[id],d=copy.details[id];
 vm.runInContext(source.slice(source.indexOf('function configureHoshinoOpeningCave('),source.indexOf('function configureHoshinoRuntime(')),ctx);
 ctx.configureHoshinoOpeningCave(copy);
 assert.ok(d.terrain.filter(t=>t==='rock').length>0);
 assert.deepEqual(d.encounters,before.encounters);assert.deepEqual(d.encounterConfig,before.encounterConfig);assert.deepEqual(d.interactive,before.interactive);
 const queue=[{x:0,y:12}],seen=new Set(['0,12']);
 for(let i=0;i<queue.length;i++){const p=queue[i];for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]){
  const x=p.x+dx,y=p.y+dy,k=x+','+y;if(x<0||y<0||x>=d.w||y>=d.h||seen.has(k)||!['cavefloor','door'].includes(d.terrain[y*d.w+x]))continue;
  queue.push({x,y});seen.add(k);
 }}
 for(const p of d.interactive)assert.ok(seen.has(p.x+','+p.y),p.name);
 for(const k of Object.keys(d.encounters)){const [x,y]=k.split(',').map(Number);assert.ok(seen.has(k));assert.equal(ctx.hoshinoTallGrassTile(d.terrain[y*d.w+x],d,x,y),false);}
});
