'use strict';
const crypto=require('node:crypto'),T=require('./terrain-compiler.cjs'),A=require('./asset-compiler.cjs'),C=require('./construction-compiler.cjs'),F=require('./forest-compiler.cjs'),G=require('./gameplay-compiler.cjs'),E=require('./entrance-compiler.cjs'),topology=require('./construction.js'),{chartConnectivity,compareChartConnectivity}=require('./traversal-compiler.cjs');
const R=require('./regional-compiler.cjs');
const ORDER=['regional','terrain','decoration','forest','construction','gameplay','entrance'],MARK='/* CRITTERS_EDITOR_UNIFIED_CANDIDATE */',ANCHOR=T.ANCHOR;
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const ground=new Set(['grass','yard','path','road','plaza','stone']);
function assetCategory(a){
 if(a===null||a?.assetId?.startsWith('decor:'))return 'decoration';
 if(a?.assetId?.startsWith('forest:'))return 'forest';
 if(topology.spec(a?.assetId))return 'construction';
 throw Error('Unsupported asset family');
}
function compatibleLayer(terrain,kind,other){
 if(!ground.has(terrain))throw Error('Unsupported layered ground material');
 if(kind==='decoration'||kind==='forest'||kind==='construction'){
  if(!['grass','yard'].includes(terrain))throw Error('Layered scenery requires grass or yard');
  if(kind==='decoration'&&!other.after)throw Error('Layered native decoration deletion is not supported');
  if(kind==='forest'&&(other.mode!=='plant'||other.boundary))throw Error('Solid or native forest overrides the ground layer');
  if(kind==='construction'&&topology.spec(other.assetId)?.family!=='fence')throw Error('Directional or cliff elevation needs its own ground cell');
 }else if(kind==='gameplay'){
  if(other.kind==='encounter'&&!['grass','yard'].includes(terrain))throw Error('Land habitat requires grass or yard');
  if(!['encounter','npc'].includes(other.kind))throw Error('Collision restriction overrides ground appearance');
 }else throw Error('Entrance thresholds cannot share a ground edit');
}
function partitionDraft(cells){
 if(!Array.isArray(cells)||!cells.length||cells.length>10000)throw Error('Expected 1–10000 reviewed draft cells');
 const groups=Object.fromEntries(ORDER.map(k=>[k,[]])),seen=new Set();
 for(const c of cells){
  if(c.structuralProposal||c.terrainProposal||c.objectProposal||c.recoveryProposal)throw Error('Visual layout proposals cannot be compiled');
  const key=c.map+':'+c.localX+','+c.localY,world=c.x+','+c.y;
  if(seen.has('l:'+key)||seen.has('w:'+world))throw Error('Duplicate draft cell');seen.add('l:'+key);seen.add('w:'+world);
  const {terrain,asset,gameplay,...coords}=c,hasTerrain=Object.hasOwn(c,'terrain'),hasAsset=Object.hasOwn(c,'asset'),hasGameplay=Object.hasOwn(c,'gameplay');
  if(c.map==='region'&&(!hasAsset||asset===null||asset?.assetId?.startsWith('decor:'))){if(hasGameplay||!hasTerrain&&!hasAsset)throw Error('Regional gameplay is protected');groups.regional.push(c);continue;}
  if(!hasTerrain&&!hasAsset&&!hasGameplay||hasAsset&&hasGameplay)throw Error('Incompatible scenery and gameplay layers at '+world);
  if(c.map==='region'&&hasTerrain)throw Error('Regional construction and forest require separate ground cells');
  if(hasTerrain)groups.terrain.push({...coords,terrain});
  if(hasAsset){
   const kind=assetCategory(asset);
   if(hasTerrain)compatibleLayer(terrain,kind,kind==='decoration'?{after:asset}:kind==='forest'?{mode:asset?.origin==='draft'?'plant':'replant',boundary:asset?.boundary}:asset);
   groups[kind].push({...coords,asset});
  }
  if(hasGameplay){
   const kind=['entrance','building'].includes(gameplay?.entity?.kind)?'entrance':'gameplay';
   if(hasTerrain)compatibleLayer(terrain,kind,{kind:gameplay?.encounter?'encounter':gameplay?.entity?.kind==='npc'?'npc':'block'});
   groups[kind].push({...coords,gameplay});
  }
 }
 if(cells.some(c=>c.gameplay?.entity?.kind==='building')&&!cells.every(c=>c.gameplay?.entity?.kind==='building'&&Object.keys(c.gameplay).length===1&&!Object.hasOwn(c,'asset')&&!Object.hasOwn(c,'terrain')))throw Error('Use a separate building-only reviewed draft');
 return Object.fromEntries(ORDER.filter(k=>groups[k].length).map(k=>[k,groups[k]]));
}
// Resolve only explicitly compatible same-cell layers. Original native plans
// retain their pre-edit materials in the report; adapters receive rebased records.
function resolveLayers(plans){
 const targets=new Map(),effective={},layers=[];
 for(const kind of ORDER){if(!Object.hasOwn(plans,kind))continue;effective[kind]=plans[kind].map(o=>({...o}));
  for(const o of effective[kind]){
   const k=o.map+':'+o.x+','+o.y,prior=targets.get(k);
   if(!prior){targets.set(k,{kind,o});continue}
   if(prior.kind!=='terrain'||prior.layered)throw Error('Compiler operations overlap at '+k);
   compatibleLayer(prior.o.after,kind,o);
   if(o.terrain!==prior.o.before)throw Error('Layer baseline material mismatch at '+k);
   if(kind==='decoration'&&o.before)throw Error('Layered terrain cannot overwrite native decoration at '+k);
   prior.layered=true;layers.push({map:o.map,x:o.x,y:o.y,groundBefore:prior.o.before,groundAfter:prior.o.after,overlay:kind});
   o.terrain=prior.o.after;if(kind==='forest')o.biome=prior.o.after;
  }
 }
 return {effective,layers};
}
const adapters={
 regional:{compile:R.compileRegional,anchors:[ANCHOR,R.DRAW,R.VIS,R.PATH_ANCHOR]},
 terrain:{compile:T.compile,anchors:[ANCHOR]},
 decoration:{compile:A.compileAssets,anchors:[ANCHOR,A.DRAW_ANCHOR]},
 forest:{compile:F.compileForest,anchors:[ANCHOR,'async function loadHoshino(){',C.DRAW,"    if(plan.entranceClearance){art.drawUnderstory(ctx,x*S-ox,y*S-oy,plan,t.terrain,uploadedArt);continue;}","   if(plan.entranceClearance){art.drawUnderstory(ctx,x*S-ox,y*S-oy,plan,biome,uploadedArt);continue;}"]},
 construction:{compile:C.compileConstruction,anchors:[ANCHOR,C.DRAW]},
 gameplay:{compile:G.compileGameplay,anchors:[ANCHOR]},
 entrance:{compile:E.compileEntrances,anchors:[ANCHOR]}
};
// Each adapter compiles pristine source independently. Only exact insertions at
// explicitly declared original anchors may compose; unknown rewrites fail closed.
function extractInsertions(source,candidate,anchors){
 const points=anchors.map(a=>{if(!a||source.split(a).length!==2||candidate.split(a).length!==2)throw Error('Ambiguous adapter anchor');return {a,at:source.indexOf(a)}}).sort((a,b)=>a.at-b.at);
 let src=0,dst=0;const edits=[];
 for(const {a,at} of points){
  const unchanged=source.slice(src,at);
  if(candidate.slice(dst,dst+unchanged.length)!==unchanged)throw Error('Adapter changed text outside declared insertion anchors');
  dst+=unchanged.length;
  const end=candidate.indexOf(a,dst);if(end<dst)throw Error('Adapter lost its anchor');
  const insert=candidate.slice(dst,end);if(insert)edits.push({at,insert});
  src=at+a.length;dst=end+a.length;
 }
 if(source.slice(src)!==candidate.slice(dst))throw Error('Adapter changed trailing native source');
 return edits;
}
// This function is embedded in the unified candidate, once before and once after
// all adapters. It compares combined effects, not just each adapter in isolation.
function unifiedGraph(blueprint,terrain,settlements,surface,layout,plans,createNav,graph,compare,remap,baseline){
 const topology={CARD:[[0,-1],[1,0],[0,1],[-1,0]]},initial={badges:0,storyFlags:{},puzzles:{},defeated:{}},caps=[initial,{...initial,badges:1,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true},{...initial,badges:8,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true,waterCritter:true,saddle:true,homesteadOwned:true,storyFlags:{storyResolved:true}}];
 const nav=createNav(blueprint,terrain,settlements,{map:'region',x:0,y:0},{surface}),maps=[...new Set(Object.values(plans).flat().map(o=>o.map).filter(m=>m!=='region'))],moved=new Set((plans.gameplay||[]).filter(o=>o.kind==='npc').map(o=>o.source.id));
 if(!baseline)nav.setActorProvider(map=>(blueprint.details[map]?.npcs||[]).filter(n=>!moved.has(n.id)));
 const results=new Map();
 for(const map of maps){
  const m=blueprint.details[map];if(!m)throw Error('Unified chart missing');
  const aliases=new Map((plans.entrance||[]).filter(o=>o.map===map).map(o=>[o.y*m.w+o.x,o.source.y*m.w+o.source.x]));
  const graphs=caps.map(c=>graph(m,map,nav,c,topology));
  if(!baseline){results.set(map,graphs);continue}
  for(let i=0;i<caps.length;i++)compare(baseline.graphs.get(map)[i],remap(graphs[i],aliases));
 }
 const links=nav.buildingLinks().map(l=>({id:l.id,exitId:l.exitId,a:l.a,b:l.b,requirement:l.requirement,kind:l.kind,rear:!!l.rear}));
 if(!baseline)return {graphs:results,links};
 // All native links must survive, with only explicitly edited exterior coordinates changed.
 const expected=baseline.links.map(l=>{const o=(plans.entrance||[]).find(o=>o.source.id===l.id);return o?{...l,a:{map:o.map,x:o.x,y:o.y}}:l});
 if(JSON.stringify(expected)!==JSON.stringify(links))throw Error('Unified candidate changed an unapproved reciprocal link');
 return true;
}
function compileUnified(source,plans){
 if(typeof source!=='string'||/\/\* CRITTERS_EDITOR_[A-Z_]+_CANDIDATE \*\//.test(source)||source.split(ANCHOR).length!==2)throw Error('Unified compilation requires pristine native source');
 if(!plans||typeof plans!=='object'||Object.keys(plans).some(k=>!ORDER.includes(k)))throw Error('Unknown compiler category');
 const kinds=ORDER.filter(k=>Object.hasOwn(plans,k));if(kinds.length<2)throw Error('Unified compilation requires at least two edit categories');
 if(plans.entrance?.some(o=>Number.isInteger(o.source?.w)))throw Error('Linked building moves require a separate candidate');
 const operations={},insertions=new Map(),cells=new Set(),assetIds=new Set();
 const normalized={};for(const kind of kinds)normalized[kind]=adapters[kind].compile(source,plans[kind]).operations;
 const {effective,layers}=resolveLayers(normalized);
 for(const kind of kinds){
  const adapter=adapters[kind],out=adapter.compile(source,effective[kind]);
  operations[kind]=normalized[kind];
  for(const o of out.operations){const key=o.map+':'+o.x+','+o.y;cells.add(key);const id=kind==='regional'?o.afterAsset?.id:kind==='decoration'?o.after?.id:kind==='forest'||kind==='construction'?o.id:null;if(id){if(assetIds.has(id))throw Error('Duplicate cross-category asset identity');assetIds.add(id)}}
  for(const {at,insert} of extractInsertions(source,out.candidate,adapter.anchors)){const v=insertions.get(at)||[];v.push(insert);insertions.set(at,v)}
 }
 if(cells.size>10000)throw Error('Unified operation budget exceeded');
 // Preserve actual entrance approaches and elevation landing tiles from edits
 // in other families. Runtime checks and final graph remain authoritative.
 for(const o of operations.entrance||[])for(const [x,y] of [[o.source.x,o.source.y],[o.x,o.y+1],[o.source.x,o.source.y+1]])if(cells.has(o.map+':'+x+','+y))throw Error('Edit conflicts with native doorway or approach');
 for(const o of operations.construction||[]){const a=topology.spec(o.assetId);if(!['stairs','ledge'].includes(a.family))continue;const [dx,dy]=topology.CARD[['N','E','S','W'].indexOf(a.direction)];for(const sign of [-1,1]){const x=o.x+dx*sign,y=o.y+dy*sign;for(const kind of kinds.filter(k=>k!=='construction'))if(operations[kind].some(v=>v.map===o.map&&v.x===x&&v.y===y))throw Error('Edit conflicts with directional traversal approach')}}
 for(const o of operations.forest||[])if(o.map==='region'&&o.mode==='plant')for(const p of operations.regional||[])if(Math.abs(o.x-p.x)<=2&&Math.abs(o.y-p.y)<=3)throw Error('Regional ground edit conflicts with forest safety buffer');
 const at=source.indexOf(ANCHOR),body=insertions.get(at);
 const fn='('+unifiedGraph.toString()+')',args='blueprint,terrain,settlements,surface,layout,unifiedPlans,window.CRITTERS_HOSHINO_NAVIGATION.create,'+chartConnectivity.toString()+','+compareChartConnectivity.toString()+','+E.remapEntranceGraph.toString();
 const start='  '+MARK+'\n  const unifiedPlans='+JSON.stringify(operations)+';\n  const unifiedBaseline='+fn+'('+args+',null);\n';
 const finish='  '+fn+'('+args+',unifiedBaseline);\n';
 // Pass the entire baseline object; graph lookup uses its graphs Map.
 insertions.set(at,[start,...body,finish]);
 let candidate=source;for(const [offset,parts] of [...insertions].sort((a,b)=>b[0]-a[0]))candidate=candidate.slice(0,offset)+parts.join('')+candidate.slice(offset);
 new(require('node:vm').Script)(candidate);
 return {candidate,operations,sourceSha256:hash(source),candidateSha256:hash(candidate),categories:kinds,layers};
}
// Legacy source-injection adapters remain available for their existing narrow
// verification suites. New complete drafts use the lossless batch planner.
const completeBatch=require('./batch-compiler.cjs');
module.exports={ORDER,MARK,partitionDraft,resolveLayers,extractInsertions,compileUnified,unifiedGraph,partitionCompleteDraft:completeBatch.partition,planCompleteDraft:completeBatch.plan,stageCompleteDraft:completeBatch.stage};
if(require.main===module){
 const path=require('node:path'),[draftFile,output,batchId,evidenceFile]=process.argv.slice(2);
 if(!draftFile||!output||!batchId)throw Error('Usage: node unified-compiler.cjs draft.json /outside/staging-folder batch-0001 [scenery-evidence.json]');
 const report=completeBatch.stage({root:path.resolve(__dirname,'../..'),draftFile,output,batchId,evidenceFile});
 console.log(JSON.stringify({counts:report.counts,readyForCandidate:report.readyForCandidate,productionReady:false}));
 if(!report.readyForCandidate)process.exitCode=2;
}
