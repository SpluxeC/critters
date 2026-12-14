import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=n=>readFileSync(new URL('../'+n,import.meta.url),'utf8');
const root={};
for(const n of ['hoshino-terrain.js','hoshino-settlements.js','hoshino-world-layout.js','hoshino-world-surface.js','hoshino-navigation.js'])vm.runInNewContext(read(n),{window:root});
const create=root.CRITTERS_HOSHINO_TERRAIN.create;
const blueprint=JSON.parse(read('data/hoshino-world-design-09.critters.json'));
const cap={badges:8,starterReceived:true,rivalBattleCompleted:true,vegetationCutter:true,waterCritter:true,saddle:true};
const fixture=()=>({format:'critters-region-blueprint',version:4,tileScale:25,region:{w:6,h:3,terrain:Array.from({length:18},(_,i)=>i%6<3?'forest':'rock'),elevation:{},restrictions:{},progressionZones:{},routes:[{id:'r',name:'Wilderness',type:'wilderness',points:[{x:0,y:1},{x:5,y:1}]}],encounters:Object.fromEntries(Array.from({length:18},(_,i)=>[i%6+','+Math.floor(i/6),'land'])),encounterConfig:{}}});
test('11.22.3 natural masses are deterministic, clustered and leave cardinal corridors clear',()=>{
 const b=fixture(),m=create(b,{maxChunks:1}),n=create(b);
 let forest=0,cliff=0;
 for(let cx=0;cx<6;cx++){
  const c=m.chunk(cx,1),mask=Array.from(c.borders);
  assert.deepEqual(mask,Array.from(n.chunk(cx,1).borders));
  for(let y=0;y<25;y++)for(let x=0;x<25;x++){
   const i=y*25+x,t=n.tile(cx*25+x,25+y);
   // The current winding route is east-west, not an unrestricted cross.
   if(y>=10&&y<=14)assert.equal(t.naturalBorder,null);
   if(!mask[i])continue;
   if(mask[i]===1)forest++;else cliff++;
   assert.equal(n.passable(t,cap),false);assert.equal(t.landGrass,false);
   assert.equal(t.overlay,null);
  }
  m.chunk(cx,0);assert.deepEqual(Array.from(m.chunk(cx,1).borders),mask);
 }
 assert.ok(forest>0&&cliff>0);
 // Every wilderness center remains connected to the next at full progression.
 for(let x=0;x<149;x++)assert.equal(n.canStep(x,37,x+1,37,cap),true);
});
test('11.22.3 preserves roads, water, marker approaches and authored restrictions',()=>{
 const b=fixture(),r=b.region;
 r.places=[{id:'p',x:0,y:1}];r.elevation['3,1']={kind:'stairs',level:1,direction:'E'};
 r.restrictions['4,0']='boundary';r.terrain[5]='water';r.encounters['5,0']='water';
 r.routes.push({id:'road',name:'road',type:'path',points:[{x:2,y:1},{x:5,y:1}]});
 const m=create(b);
 for(const [x,y] of [[0,1],[1,1],[3,1],[4,0],[5,0]])assert.equal(m.chunk(x,y).borders.some(Boolean),false);
 for(let cx=2;cx<6;cx++){const c=m.chunk(cx,1);for(let i=0;i<625;i++)if(c.overlays[i])assert.equal(c.borders[i],0);}
 assert.equal(m.cell(3,1).level,1);
 assert.equal(m.passable(m.tile(137,12),cap),true);
 assert.equal(m.passable(m.tile(112,12),cap),false);
});
test('11.22.3 actual Hoshino connectors and protected route centers stay clear',()=>{
 const m=create(blueprint),settlements=root.CRITTERS_HOSHINO_SETTLEMENTS.create(blueprint,m);
 const layout=root.CRITTERS_HOSHINO_WORLD_LAYOUT.create(blueprint,m,settlements);
 const baked=JSON.parse(read('data/hoshino-world-connectors.json'));
 const surface=root.CRITTERS_HOSHINO_WORLD_SURFACE.create(m,layout,baked);
 for(const plan of baked.plans)for(const p of plan.tiles){
  const t=surface.regionalTile(p.x,p.y);assert.equal(t.naturalBorder,null);assert.equal(t.landGrass,false);
 }
 for(const route of blueprint.region.routes.filter(q=>q.type!=='tunnel'))for(const p of route.points)assert.equal(m.tile(p.x*25+12,p.y*25+12).naturalBorder,null,route.name);
 let forest=0,cliff=0,old=null;
 for(let cy=0;cy<blueprint.region.h;cy++)for(let cx=0;cx<blueprint.region.w;cx++){
  const cell=m.cell(cx,cy);if(!cell.routeIds.length)continue;
  const c=m.chunk(cx,cy);
  for(let i=0;i<625;i++)if(c.borders[i]){
   if(c.borders[i]===1)forest++;else cliff++;
   if(!old){const x=cx*25+i%25,y=cy*25+Math.floor(i/25),t=surface.regionalTile(x,y);if(surface.locate(x,y)?.map==='region'&&t.naturalBorder&&m.passable({...t,naturalBorder:null},cap))old={map:'region',x,y};}
  }
 }
 assert.ok(forest>0&&cliff>0&&old);
 const nav=root.CRITTERS_HOSHINO_NAVIGATION.create(blueprint,m,settlements,old,{surface});
 assert.equal(nav.restore(old,cap),false);assert.equal(nav.recoverNaturalBorder(old,cap),true);
 const p=nav.position();assert.equal(Math.floor(p.x/25),Math.floor(old.x/25));assert.equal(Math.floor(p.y/25),Math.floor(old.y/25));assert.ok(nav.valid(p,cap));
 assert.equal(nav.recoverNaturalBorder(p,cap),false);
});
test('11.22.3 renderer and encounters consume the same natural border classification',()=>{
 const source=read('game.js'),ctx=vm.createContext({});
 vm.runInContext(source.slice(source.indexOf('function hoshinoHabitatRule('),source.indexOf('// Published layered sprite atlas:')),ctx);
 for(const naturalBorder of ['forest','cliff']){
  const t={terrain:'grass',encounter:'land',landGrass:true,naturalBorder};
  assert.equal(ctx.hoshinoHabitatRule(t,null,0,0),null);assert.equal(ctx.hoshinoTallGrassTile(t,null,0,0),false);
 }
 const forest=source.slice(source.indexOf("if(t.naturalBorder==='forest'){",source.indexOf('function drawHoshino(){')),source.indexOf("if(t.naturalBorder==='pond'){",source.indexOf('function drawHoshino(){')));
 assert.match(forest,/!nav\.valid\(q,cap\)/);assert.match(forest,/art\.forestPlan/);assert.match(forest,/if\(plan\.tree\)\{[\s\S]*?depth\.push/);
 assert.match(source,/if\(t\.naturalBorder==='cliff'\)\{[\s\S]*?drawHoshinoNaturalCliff/);
});
