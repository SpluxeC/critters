'use strict';
const crypto=require('node:crypto'),{ANCHOR}=require('./terrain-compiler.cjs'),{chartConnectivity,compareChartConnectivity}=require('./traversal-compiler.cjs');
const MARK='/* CRITTERS_EDITOR_GAMEPLAY_CANDIDATE */',hash=s=>crypto.createHash('sha256').update(s).digest('hex');
function normalizeGameplayPlan(plan){
 if(!Array.isArray(plan)||!plan.length||plan.length>10000)throw Error('Expected 1–10000 gameplay edits');
 const seen=new Set(),moved=new Set();
 return plan.map(o=>{
  if(!o||Object.keys(o).sort().join(',')!=='kind,map,source,terrain,x,y'||typeof o.map!=='string'||!o.map||o.map==='region'||!Number.isInteger(o.x)||!Number.isInteger(o.y)||o.x<2||o.y<2||!['grass','yard','road','path','plaza','stone'].includes(o.terrain))throw Error('Invalid gameplay target');
  const k=o.map+':'+o.x+','+o.y;if(seen.has(k))throw Error('Duplicate gameplay target');seen.add(k);
  let source=null;
  if(o.kind==='block'){if(o.source!==null)throw Error('Invalid collision source')}
  else if(o.kind==='encounter'){if(!['grass','yard'].includes(o.terrain)||typeof o.source!=='string'||!/^\d+,\d+$/.test(o.source))throw Error('Use an existing local land habitat');source=o.source}
  else if(o.kind==='npc'){
   const s=o.source;if(!s||Object.keys(s).sort().join(',')!=='id,x,y'||typeof s.id!=='string'||!s.id||!Number.isInteger(s.x)||!Number.isInteger(s.y)||s.x<0||s.y<0||s.x===o.x&&s.y===o.y||moved.has(s.id))throw Error('Invalid or duplicate resident move');moved.add(s.id);source={id:s.id,x:s.x,y:s.y};
  }else throw Error('Entrance and warp moves require a dedicated facade and reciprocal-link adapter');
  return {map:o.map,x:o.x,y:o.y,terrain:o.terrain,kind:o.kind,source};
 }).sort((a,b)=>a.map.localeCompare(b.map)||a.y-b.y||a.x-b.x);
}
// The loader applies the records after all native settlement/NPC derivation.
function applyNativeGameplay(blueprint,terrain,settlements,surface,layout,ops,createNav,visualTile,habitatRule,benchmark,settlementDecor,chartGraph,compareGraph){
 const nav=createNav(blueprint,terrain,settlements,{map:'region',x:0,y:0},{surface}),charts=new Set(layout.charts().map(c=>c.id)),cap={badges:0,storyFlags:{},puzzles:{},defeated:{}},groups=new Map(),ids=new Set(),seen=new Set();
 const caps=[cap,{...cap,starterReceived:true,rivalBattleCompleted:true,introComplete:true,badges:1,vegetationCutter:true},{...cap,starterReceived:true,rivalBattleCompleted:true,introComplete:true,badges:8,vegetationCutter:true,waterCritter:true,saddle:true,homesteadOwned:true,paragonRegistered:true,storyFlags:{storyResolved:true}}];
 const topology={CARD:[[0,-1],[1,0],[0,1],[-1,0]]},key=(x,y)=>x+','+y;
 for(const o of ops){
  const m=blueprint.details[o.map],k=key(o.x,o.y),p={map:o.map,x:o.x,y:o.y},w=surface.project(p),raw=w&&surface.sample(w.x,w.y);
  if(!charts.has(o.map)||!m||seen.has(o.map+':'+k)||m.editorGameplay||o.x<2||o.y<2||o.x>=m.w-2||o.y>=m.h-2||raw?.position.map!==o.map||raw.position.x!==o.x||raw.position.y!==o.y||raw.tile!==o.terrain||m.terrain[o.y*m.w+o.x]!==o.terrain||visualTile({nav,surface},raw)!==o.terrain||!['grass','yard','road','path','plaza','stone'].includes(o.terrain)||!caps.every(c=>nav.valid(p,c))||surface.localOverride(o.map,o.x,o.y)||m.restrictions?.[k]||m.elevation?.[k]||m.encounters?.[k]||m.encounterConfig?.[k]||m.residentialYards?.fences?.[k]||m.hinodeLandscape?.solids?.[k]||m.hinodeLandscape?.placements?.[k]||m.hinodeLandscape?.materials?.[k]||m.hinodeSpatial?.privateCells?.[k]||nav.endpoints(o.map).some(e=>Math.abs(e.x-o.x)+Math.abs(e.y-o.y)<=2)||(m.places||[]).some(b=>o.x>=b.x-1&&o.x<b.x+b.w+1&&o.y>=b.y-1&&o.y<b.y+b.h+1)||[...(m.interactive||[]),...(m.gates||[]),...(m.npcs||[]),...(m.npcs||[]).flatMap(n=>n.patrol||[])].some(n=>n.x===o.x&&n.y===o.y))throw Error('Protected gameplay target '+o.map+':'+k);
  seen.add(o.map+':'+k);
  const scope=benchmark.scope(p,raw.tile),expanded=settlementDecor.scope(p,m);
  if(scope!=='village'&&!expanded)throw Error('Unverified gameplay ground scope');
  const d=scope==='village'?(!m.hinodeLandscape||m.hinodeLandscape.legacyKeep[k]?benchmark.localPlacement(m,o.x,o.y):null):settlementDecor.placement(o.map,m,o.x,o.y);
  if(d)throw Error('Gameplay target would overwrite native decoration');
  let group=groups.get(o.map);if(!group){group={map:o.map,m,records:Object.create(null),npcs:m.npcs.slice(),restrictions:{...m.restrictions},encounters:{...m.encounters},configs:{...m.encounterConfig},moved:new Set()};groups.set(o.map,group)}
  if(o.kind==='block')group.restrictions[k]='land';
  else if(o.kind==='encounter'){
   const config=m.encounterConfig?.[o.source],xy=o.source.split(',').map(Number);
   if(!['grass','yard'].includes(o.terrain)||m.encounters?.[o.source]!=='land'||!config||!Number.isFinite(config.rate)||config.rate<=0||config.rate>100||!Array.isArray(config.entries)||!config.entries.length||habitatRule(m.terrain[xy[1]*m.w+xy[0]],m,xy[0],xy[1])!=='land')throw Error('Native encounter source missing or invalid');
   group.encounters[k]='land';group.configs[k]=JSON.parse(JSON.stringify(config));
  }else if(o.kind==='npc'){
   const n=m.npcs.find(n=>n.id===o.source.id);
   if(!n||n.x!==o.source.x||n.y!==o.source.y||n.type!=='resident'||n.requirement||n.quest||n.team||n.sight||n.legendarySpeciesId||(n.patrol||[]).length||ids.has(n.id)||nav.endpoints(o.map).some(e=>Math.abs(e.x-n.x)+Math.abs(e.y-n.y)<=1)||m.hinodeSpatial?.privateCells?.[key(n.x,n.y)])throw Error('Native resident identity or eligibility changed');
   ids.add(n.id);group.moved.add(n.id);
   group.npcs=group.npcs.map(a=>a.id===n.id?{...a,x:o.x,y:o.y}:a);
  }else throw Error('Unsupported gameplay operation');
  group.records[k]=Object.freeze({...o});
 }
 const updates=[...groups.values()];
 // Treat the moved residents' old positions as free in the comparison, but
 // preserve the existing topology and check the new occupied positions.
 for(const u of updates){
  u.original={npcs:u.m.npcs,restrictions:u.m.restrictions,encounters:u.m.encounters,encounterConfig:u.m.encounterConfig};
  nav.setActorProvider(map=>(blueprint.details[map]?.npcs||[]).filter(n=>map!==u.map||!u.moved.has(n.id)));
  u.baseline=caps.map(c=>chartGraph(u.m,u.map,nav,c,topology));
 }
 nav.setActorProvider(map=>blueprint.details[map]?.npcs||[]);
 try{
  for(const u of updates){Object.assign(u.m,{npcs:u.npcs,restrictions:u.restrictions,encounters:u.encounters,encounterConfig:u.configs,editorGameplay:u.records});caps.forEach((c,i)=>compareGraph(u.baseline[i],chartGraph(u.m,u.map,nav,c,topology)))}
  for(const o of ops){const p={map:o.map,x:o.x,y:o.y},m=blueprint.details[o.map],k=key(o.x,o.y);if(caps.some(c=>nav.valid(p,c)!==(o.kind==='encounter')))throw Error('Gameplay collision postcondition failed');
   if(o.kind==='encounter'&&(habitatRule(m.terrain[o.y*m.w+o.x],m,o.x,o.y)!=='land'||JSON.stringify(m.encounterConfig[k])!==JSON.stringify(m.encounterConfig[o.source])))throw Error('Native encounter postcondition failed');
   if(o.kind==='npc'&&(!m.npcs.some(n=>n.id===o.source.id&&n.x===o.x&&n.y===o.y)||m.npcs.some(n=>n.id===o.source.id&&n.x===o.source.x&&n.y===o.source.y)||!topology.CARD.some(([dx,dy])=>caps.every(c=>nav.valid({map:o.map,x:o.x+dx,y:o.y+dy},c)))))throw Error('Resident destination is inaccessible');
  }
 }catch(e){for(const u of updates){Object.assign(u.m,u.original);delete u.m.editorGameplay}throw e}
}
function compileGameplay(source,plan){
 if(typeof source!=='string'||/\/\* CRITTERS_EDITOR_(?:TERRAIN|ASSET|CONSTRUCTION|FOREST|GAMEPLAY|ENTRANCE|UNIFIED|REGIONAL)_CANDIDATE \*\//.test(source)||source.split(ANCHOR).length!==2)throw Error('Native loader anchor changed or candidate already present');
 const operations=normalizeGameplayPlan(plan),insertion='  '+MARK+'\n  ('+applyNativeGameplay.toString()+')(blueprint,terrain,settlements,surface,layout,'+JSON.stringify(operations)+',window.CRITTERS_HOSHINO_NAVIGATION.create,hoshinoProjectedVisualTile,hoshinoHabitatRule,window.CRITTERS_DECOR_BENCHMARK,window.CRITTERS_SETTLEMENT_DECOR,'+chartConnectivity.toString()+','+compareChartConnectivity.toString()+');\n';
 const candidate=source.replace(ANCHOR,()=>insertion+ANCHOR);new(require('node:vm').Script)(candidate);
 return {candidate,operations,sourceSha256:hash(source),candidateSha256:hash(candidate)};
}
module.exports={normalizeGameplayPlan,applyNativeGameplay,compileGameplay,MARK};
