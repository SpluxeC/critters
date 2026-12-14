import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const root={};
for(const file of ['hoshino-terrain.js','hoshino-settlements.js','hoshino-world-layout.js','hoshino-world-surface.js'])vm.runInNewContext(read(file),{window:root});
const create=root.CRITTERS_HOSHINO_TERRAIN.create;
const blueprint=JSON.parse(read('data/hoshino-world-design-09.critters.json'));
const source=read('game.js'),ctx=vm.createContext({});
vm.runInContext(source.slice(source.indexOf('function hoshinoHabitatRule('),source.indexOf('// Published layered sprite atlas:')),ctx);
const fixture=()=>({format:'critters-region-blueprint',version:4,tileScale:25,region:{w:4,h:4,terrain:Array(16).fill('grass'),elevation:{},restrictions:{},progressionZones:{},routes:[],encounters:Object.fromEntries(Array.from({length:16},(_,i)=>[i%4+','+Math.floor(i/4),'land'])),encounterConfig:{}}});
test('11.22.2 irregular clustered grass is deterministic, varied, and stable across chunk reloads',()=>{
 const b=fixture(),m=create(b,{maxChunks:1}),second=create(b);
 let grass=0,safe=0,crossings=0,adjacent=0;
 const patterns=new Set();
 for(let cy=0;cy<4;cy++)for(let cx=0;cx<4;cx++){
  const a=m.chunk(cx,cy).landGrass.slice(),copy=second.chunk(cx,cy).landGrass;
  assert.deepEqual(Array.from(a),Array.from(copy));
  const n=a.reduce((sum,v)=>sum+v,0);assert.ok(n>30&&n<550,'mixed grass and clearings in '+cx+','+cy);
  grass+=n;safe+=625-n;patterns.add(a.join(''));
  for(let y=0;y<25;y++)for(let x=0;x<25;x++){
   const i=y*25+x;if(!a[i])continue;
   if(x>0&&a[i-1]||x<24&&a[i+1]||y>0&&a[i-25]||y<24&&a[i+25])adjacent++;
   if(x===24&&cx<3&&second.chunk(cx+1,cy).landGrass[y*25])crossings++;
   if(y===24&&cy<3&&second.chunk(cx,cy+1).landGrass[x])crossings++;
  }
  m.chunk((cx+1)%4,cy);assert.deepEqual(Array.from(m.chunk(cx,cy).landGrass),Array.from(a));
 }
 assert.equal(patterns.size,16);assert.ok(grass/(grass+safe)>.20&&grass/(grass+safe)<.65);
 assert.ok(adjacent/grass>.97,'grass is clustered rather than scattered noise');assert.ok(crossings>0,'patches cross chunk seams');
});
test('11.22.2 preserves authored habitats, water, elevation and protected tiles',()=>{
 const b=fixture(),r=b.region;
 r.terrain[1]='water';r.encounters['1,0']='water';
 r.elevation['2,0']={kind:'stairs',level:1,direction:'N'};
 r.elevation['3,0']={kind:'cliff',level:1};
 r.restrictions['0,1']='boundary';delete r.encounters['1,1'];
 r.places=[{id:'marker',x:2,y:1}];r.cutterZones=['3,1'];
 r.routes=[{id:'road',name:'road',type:'path',points:[{x:0,y:2},{x:1,y:2}]},{id:'bridge',name:'bridge',type:'bridge',points:[{x:2,y:2}]}];
 const m=create(b),cap={badges:8,waterCritter:true,saddle:true,vegetationCutter:true};
 for(const [cx,cy] of [[1,0],[2,0],[3,0],[0,1],[1,1],[3,1]])assert.equal(m.chunk(cx,cy).landGrass.some(Boolean),false);
 for(let y=31;y<=43;y++)for(let x=56;x<=68;x++)assert.equal(m.tile(x,y).landGrass,false,'marker clearing');
 for(let y=50;y<75;y++)for(let x=0;x<75;x++){const t=m.tile(x,y);if(t.overlay)assert.equal(t.landGrass,false);}
 assert.equal(m.tile(37,12).encounter,'water');assert.equal(m.passable(m.tile(37,12),cap),true);
 assert.equal(m.cell(2,0).level,1);assert.equal(m.passable(m.tile(87,12),cap),false);
 assert.equal(m.cell(0,3).encounter,'land');
 for(let x=0;x<25;x++)assert.equal(m.passable(m.tile(x,87),cap),true,'grass does not alter walking');
});
test('11.22.2 visible grass and encounter eligibility use one classifier; cave and water remain separate',()=>{
 const m=create(fixture());let on=0,off=0;
 for(let y=0;y<25;y++)for(let x=0;x<25;x++){
  const t=m.tile(x,y),rule=ctx.hoshinoHabitatRule(t,null,x,y),visible=ctx.hoshinoTallGrassTile(t,null,x,y);
  assert.equal(rule,t.landGrass?'land':null);assert.equal(visible,t.landGrass);
  if(visible)on++;else off++;
 }
 assert.ok(on>0&&off>0);
 const grass={terrain:'grass',encounter:'land',landGrass:true};
 for(const t of [{...grass,overlay:'path'},{...grass,connectorIds:['seam']},{...grass,restriction:'boundary'},{...grass,elevationKind:'stairs'},{...grass,cutter:true}]){
  assert.equal(ctx.hoshinoHabitatRule(t,null,0,0),null);assert.equal(ctx.hoshinoTallGrassTile(t,null,0,0),false);
 }
 const water={terrain:'water',encounter:'water',landGrass:false};
 assert.equal(ctx.hoshinoHabitatRule(water,null,0,0),'water');assert.equal(ctx.hoshinoTallGrassTile(water,null,0,0),false);
 const cave={kind:'cave',encounters:{'0,0':'land'}};
 assert.equal(ctx.hoshinoHabitatRule('cavefloor',cave,0,0),'land');assert.equal(ctx.hoshinoTallGrassTile('cavefloor',cave,0,0),false);
 const local={kind:'outdoor',encounters:{'0,0':'land','1,0':'land'},places:[{x:0,y:0,w:1,h:1}]};
 assert.equal(ctx.hoshinoHabitatRule('grass',local,0,0),null);assert.equal(ctx.hoshinoTallGrassTile('grass',local,1,0),true);
});
test('11.22.2 actual Hoshino retains all authored encounter cells and clears every baked connector',()=>{
 const m=create(blueprint),r=blueprint.region;
 const settlements=root.CRITTERS_HOSHINO_SETTLEMENTS.create(blueprint,m);
 const layout=root.CRITTERS_HOSHINO_WORLD_LAYOUT.create(blueprint,m,settlements);
 const baked=JSON.parse(read('data/hoshino-world-connectors.json'));
 const surface=root.CRITTERS_HOSHINO_WORLD_SURFACE.create(m,layout,baked);
 let land=0,patch=0,clear=0;
 for(const [k,rule] of Object.entries(r.encounters)){
  const [cx,cy]=k.split(',').map(Number),c=m.chunk(cx,cy);
  assert.equal(c.cell.encounter,rule);
  if(rule==='water'){assert.equal(c.landGrass.some(Boolean),false);continue;}
  if(rule!=='land')continue;
  land++;for(let i=0;i<625;i++){if(c.landGrass[i]){patch++;assert.equal(c.overlays[i],0);}else clear++;}
 }
 assert.ok(land>0&&patch>0&&clear>0);
 for(const plan of baked.plans)for(const p of plan.tiles){const t=surface.regionalTile(p.x,p.y);assert.equal(t.landGrass,false);assert.notEqual(ctx.hoshinoHabitatRule(t,null,p.x,p.y),'land');}
});
