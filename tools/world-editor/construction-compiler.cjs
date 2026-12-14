'use strict';
const crypto=require('node:crypto'),{ANCHOR}=require('./terrain-compiler.cjs'),T=require('./construction.js'),{validateElevationPlan,chartConnectivity,compareChartConnectivity}=require('./traversal-compiler.cjs');
const {regionalForestGuard}=require('./regional-boundary.cjs'),{planRegionalConstruction,installRegionalConstruction,applyRegionalConstruction}=require('./regional-construction.cjs');
const MARK='/* CRITTERS_EDITOR_CONSTRUCTION_CANDIDATE */', DRAW="  const yardFence=!inside&&window.CRITTERS_RESIDENTIAL_YARDS.placement(local,q.x,q.y);";
const digest=s=>crypto.createHash('sha256').update(s).digest('hex');
function normalizeConstructionPlan(plan){
 if(!Array.isArray(plan)||!plan.length||plan.length>10000)throw Error('Expected 1–10000 construction cells');
 const cells=new Set(),ids=new Set();
 return plan.map(o=>{
  const a=T.spec(o?.assetId);
  if(!o||Object.keys(o).sort().join(',')!=='assetId,id,map,terrain,x,y'||typeof o.map!=='string'||!Number.isInteger(o.x)||!Number.isInteger(o.y)||o.x<2||o.y<2||!['grass','yard'].includes(o.terrain)||!a||!['fence','cliff','ledge','stairs','raised','pond'].includes(a.family)||o.map==='region'&&(o.terrain!=='grass'||a.family==='ledge'&&a.level!==1)||o.map!=='region'&&a.family==='pond'||typeof o.id!=='string'||!/^draft:[1-9][0-9]*$/.test(o.id))throw Error('Unsupported construction record');
  const k=o.map+':'+o.x+','+o.y;if(cells.has(k)||ids.has(o.id))throw Error('Duplicate construction coordinate or identity');cells.add(k);ids.add(o.id);
  return {map:o.map,x:o.x,y:o.y,terrain:o.terrain,assetId:o.assetId,id:o.id};
 }).sort((a,b)=>a.map.localeCompare(b.map)||a.y-b.y||a.x-b.x);
}
// Self-contained native loader insertion, sharing the editor's cardinal topology.
async function applyNativeConstruction(blueprint,terrain,settlements,surface,layout,ops,createNav,visualTile,benchmark,settlementDecor,fences,loadCliff,topology,validateElevation,chartGraph,compareGraph){
 const nav=createNav(blueprint,terrain,settlements,{map:'region',x:0,y:0},{surface}),charts=new Set(layout.charts().map(c=>c.id)),cap={badges:0,storyFlags:{},puzzles:{},defeated:{}},plans=new Map(),updates=[];
 const key=(x,y)=>x+','+y;
 for(const o of ops){
  const m=blueprint.details[o.map],k=key(o.x,o.y),p={map:o.map,x:o.x,y:o.y},w=surface.project(p),raw=w&&surface.sample(w.x,w.y),a=topology.spec(o.assetId);
  if(!charts.has(o.map)||!m||!a||!['fence','cliff','ledge','stairs','raised'].includes(a.family)||o.x<2||o.y<2||o.x>=m.w-2||o.y>=m.h-2||!['grass','yard'].includes(o.terrain)||raw?.position.map!==o.map||raw.position.x!==o.x||raw.position.y!==o.y||raw.tile!==o.terrain||visualTile({nav,surface},raw)!==o.terrain||m.terrain[o.y*m.w+o.x]!==o.terrain||!nav.valid(p,cap)||surface.localOverride(o.map,o.x,o.y)||m.editorConstruction||m.restrictions?.[k]||m.elevation?.[k]||m.encounters?.[k]||m.encounterConfig?.[k]||m.residentialYards?.fences?.[k]||m.hinodeLandscape?.solids?.[k]||m.hinodeLandscape?.placements?.[k]||m.hinodeLandscape?.materials?.[k]||m.hinodeSpatial?.privateCells?.[k]||nav.endpoints(o.map).some(e=>Math.abs(e.x-o.x)+Math.abs(e.y-o.y)<=2)||(m.places||[]).some(b=>o.x>=b.x-1&&o.x<b.x+b.w+1&&o.y>=b.y-1&&o.y<b.y+b.h+1)||[...(m.interactive||[]),...(m.gates||[]),...(m.npcs||[]),...(m.npcs||[]).flatMap(n=>n.patrol||[])].some(n=>Math.abs(n.x-o.x)+Math.abs(n.y-o.y)<=1))throw Error('Protected construction target '+o.map+':'+k);
  if(a.family==='fence'&&!m.residentialYards)throw Error('Native yard collision adapter unavailable for this chart');
  const scope=benchmark.scope(p,raw.tile),expanded=settlementDecor.scope(p,m);
  if(scope!=='village'&&!expanded)throw Error('Unsupported native ground scope');
  const decor=scope==='village'?(!m.hinodeLandscape||m.hinodeLandscape.legacyKeep[k]?benchmark.localPlacement(m,o.x,o.y):null):settlementDecor.placement(o.map,m,o.x,o.y);
  if(decor)throw Error('Construction would replace native decoration');
  let group=plans.get(o.map);if(!group){group={m,records:new Map(),native:{...(m.residentialYards?.fences||{})}};plans.set(o.map,group)}
  if(group.records.has(k))throw Error('Duplicate construction target');group.records.set(k,{...o,...a});
 }
 for(const [map,{m,records,native}] of plans){
  if([...records.values()].some(a=>['stairs','ledge','raised'].includes(a.family)))validateElevation(m,records,topology,nav,map);
  const read=(x,y)=>{const k=key(x,y),f=native[k],e=m.elevation?.[k];return records.get(k)||(f?{family:'fence',style:f.style,axis:null,native:true}:e&&['cliff','stairs'].includes(e.kind)?{family:e.kind,level:e.level,direction:e.direction,native:true}:null)};
  for(const [k,a] of records){
   for(let i=0;i<4;i++){const [dx,dy]=topology.CARD[i],b=read(a.x+dx,a.y+dy);if(b&&(topology.conflicts(a,b,i)||b.native&&b.family!=='fence'))throw Error('Incompatible native construction join '+k)}
   const mask=topology.maskAt(a.x,a.y,a,read);
   if(a.gate&&mask!==(a.axis==='horizontal'?10:5))throw Error('Gate must connect to fence on both ends');
   a.mask=mask;
  }
  const nextFences={...native},nextElevation={...m.elevation},compiled=Object.create(null);
  for(const [k,a] of records){
   compiled[k]=Object.freeze({id:a.id,assetId:a.assetId,family:a.family,style:a.style||null,gate:a.gate||null,mask:a.mask,direction:a.direction||null,level:a.level||0,blocking:a.blocking||a.family==='ledge'});
   if(a.family==='fence'&&a.blocking)nextFences[k]={x:a.x,y:a.y,style:a.style,mask:a.mask,property:'editor:'+a.id};
   if(a.family==='cliff'||a.family==='stairs'||a.family==='raised')nextElevation[k]={kind:a.family==='raised'?'high':a.family,level:a.level,direction:a.direction||'N'};
  }
  for(const [k,f] of Object.entries(native)){
   const [x,y]=k.split(',').map(Number),mask=f.mask|topology.CARD.reduce((n,[dx,dy],i)=>{const a=records.get(key(x+dx,y+dy));return n|(a&&topology.compatible({family:'fence',style:f.style},a,i)?1<<i:0)},0);
   if(mask!==f.mask)nextFences[k]={...f,mask};
  }
  const directional=[...records.values()].some(a=>['stairs','ledge','raised'].includes(a.family));
  const caps=directional?[cap,{...cap,starterReceived:true,rivalBattleCompleted:true,introComplete:true,badges:1,vegetationCutter:true},{...cap,starterReceived:true,rivalBattleCompleted:true,introComplete:true,badges:8,vegetationCutter:true,waterCritter:true,saddle:true,homesteadOwned:true}]:[];
  const baseline=caps.map(c=>chartGraph(m,map,nav,c,topology));
  updates.push({m,map,compiled,nextFences,nextElevation,oldYards:m.residentialYards,oldElevation:m.elevation,caps,baseline});
 }
 if(ops.some(o=>topology.spec(o.assetId).family==='fence')&&!await fences.load())throw Error('Native fence atlases unavailable');
 if(ops.some(o=>['cliff','stairs','ledge'].includes(topology.spec(o.assetId).family))&&!await loadCliff())throw Error('Native cliff atlas unavailable');
 try{
  for(const u of updates){u.m.editorConstruction=u.compiled;if(u.oldYards)u.m.residentialYards={...u.oldYards,fences:u.nextFences};u.m.elevation=u.nextElevation}
  for(const u of updates)u.caps.forEach((c,i)=>compareGraph(u.baseline[i],chartGraph(u.m,u.map,nav,c,topology)));
  for(const o of ops){const a=topology.spec(o.assetId);if(nav.valid({map:o.map,x:o.x,y:o.y},cap)===(a.blocking||a.family==='ledge'))throw Error('Construction collision postcondition failed')}
 }catch(e){for(const u of updates){delete u.m.editorConstruction;if(u.oldYards===undefined)delete u.m.residentialYards;else u.m.residentialYards=u.oldYards;u.m.elevation=u.oldElevation}throw e}
}
function compileConstruction(source,plan){
 if(typeof source!=='string'||/\/\* CRITTERS_EDITOR_(?:TERRAIN|ASSET|CONSTRUCTION|FOREST|GAMEPLAY|ENTRANCE|UNIFIED|REGIONAL)_CANDIDATE \*\//.test(source)||source.split(ANCHOR).length!==2||source.split(DRAW).length!==2)throw Error('Native construction anchors changed or candidate already present');
 const operations=normalizeConstructionPlan(plan),regional=operations.filter(o=>o.map==='region'),local=operations.filter(o=>o.map!=='region');
 const topo='(()=>{const CARD='+JSON.stringify(T.CARD)+';const spec='+T.spec.toString()+';const compatible='+T.compatible.toString()+';const maskAt='+T.maskAt.toString()+';const conflicts='+T.conflicts.toString()+';return {CARD,spec,compatible,maskAt,conflicts}})()';
 let injection='  '+MARK+'\n  await ('+applyNativeConstruction.toString()+')(blueprint,terrain,settlements,surface,layout,'+JSON.stringify(local)+',window.CRITTERS_HOSHINO_NAVIGATION.create,hoshinoProjectedVisualTile,window.CRITTERS_DECOR_BENCHMARK,window.CRITTERS_SETTLEMENT_DECOR,window.HoshinoFences,async()=>{const im=new Image();im.src=HOSHINO_CLIFF_ATLAS;try{await im.decode();return im.naturalWidth===128&&im.naturalHeight===192}catch{return false}},'+topo+','+validateElevationPlan.toString()+','+chartConnectivity.toString()+','+compareChartConnectivity.toString()+');\n';
 if(regional.length)injection+='  await ('+applyRegionalConstruction.toString()+')(blueprint,terrain,settlements,surface,'+JSON.stringify(regional)+',window.CRITTERS_HOSHINO_NAVIGATION.create,'+topo+','+regionalForestGuard.toString()+','+planRegionalConstruction.toString()+','+installRegionalConstruction.toString()+',window.HoshinoFences,async()=>{const im=new Image();im.src=HOSHINO_CLIFF_ATLAS;try{await im.decode();return im.naturalWidth===128&&im.naturalHeight===192}catch{return false}});\n';
 const draw="  const compiledConstruction=!inside&&(q.map==='region'?blueprint.editorRegionalConstruction?.[k]:local?.editorConstruction?.[k]);\n  if(compiledConstruction?.family==='fence'){const sx=x*S-ox,sy=y*S-oy;depth.push({y:y+1,draw:()=>window.HoshinoFences.draw(ctx,sx,sy,S,compiledConstruction.style,compiledConstruction.mask,compiledConstruction.gate)});continue;}\n  if(compiledConstruction?.family==='ledge'){drawHoshinoLedge(x*S-ox,y*S-oy,compiledConstruction.direction,h,x,y,kind,[0,1,2,3].map(i=>!!(compiledConstruction.mask&1<<i)));continue;}\n  if(compiledConstruction?.family==='pond')continue;\n  if(compiledConstruction?.family==='raised'||compiledConstruction?.family==='stairs'||compiledConstruction?.family==='cliff')continue;\n";
 const candidate=source.replace(ANCHOR,()=>injection+ANCHOR).replace(DRAW,()=>draw+DRAW);new(require('node:vm').Script)(candidate);
 return {candidate,operations,sourceSha256:digest(source),candidateSha256:digest(candidate)};
}
module.exports={normalizeConstructionPlan,applyNativeConstruction,compileConstruction,MARK,DRAW};
