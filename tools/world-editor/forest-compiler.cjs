'use strict';
const crypto=require('node:crypto'),{ANCHOR}=require('./terrain-compiler.cjs'),{chartConnectivity,compareChartConnectivity}=require('./traversal-compiler.cjs');
const {regionalForestGuard,installRegionalForest}=require('./regional-boundary.cjs');
const MARK='/* CRITTERS_EDITOR_FOREST_CANDIDATE */';
const LOAD='async function loadHoshino(){',GROUND='  const yardFence=!inside&&window.CRITTERS_RESIDENTIAL_YARDS.placement(local,q.x,q.y);';
const NATURAL="    if(plan.entranceClearance){art.drawUnderstory(ctx,x*S-ox,y*S-oy,plan,t.terrain,uploadedArt);continue;}";
const LOCAL="   if(plan.entranceClearance){art.drawUnderstory(ctx,x*S-ox,y*S-oy,plan,biome,uploadedArt);continue;}";
const DRAW_NEW="  if(compiledWoodland?.mode==='plant'&&drawCompiledWoodland(compiledWoodland,x,y,x*S-ox,y*S-oy,depth,benchmark,null,compiledWoodland.biome))continue;";
const DRAW_NATURAL="    if(compiledWoodland?.mode==='replant'&&plan.tree&&!plan.entranceClearance&&compiledWoodland.before==='forest:tree:'+plan.theme&&drawCompiledWoodland(compiledWoodland,x,y,x*S-ox,y*S-oy,depth,benchmark,plan,t.terrain))continue;";
const DRAW_LOCAL="   if(compiledWoodland?.mode==='replant'&&plan.tree&&!plan.entranceClearance&&compiledWoodland.before==='forest:tree:'+plan.theme&&drawCompiledWoodland(compiledWoodland,x,y,x*S-ox,y*S-oy,depth,benchmark,plan,biome))continue;";
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
function forestSpec(id){
 let m=/^forest:tree:([a-z][a-z-]*)(:small)?$/.exec(id||'');
 if(m)return {kind:'tree',theme:m[1],small:!!m[2],solid:true};
 m=/^forest:understory:(leafy-shrub|snow-shrub|fern-cluster|wildflower-grass|flower-cluster|moss-rock|cattails)$/.exec(id||'');
 return m?{kind:'understory',naturalId:m[1],solid:['leafy-shrub','snow-shrub'].includes(m[1])}:null;
}
function normalizeForestPlan(plan){
 if(!Array.isArray(plan)||!plan.length||plan.length>10000)throw Error('Expected 1–10000 forest edits');
 const seen=new Set(),ids=new Set();
 return plan.map(o=>{
  const a=forestSpec(o?.assetId),b=forestSpec(o?.before);
  if(!o||Object.keys(o).sort().join(',')!=='assetId,before,biome,boundary,id,map,mode,terrain,x,y'||typeof o.map!=='string'||!o.map||!Number.isInteger(o.x)||!Number.isInteger(o.y)||o.x<0||o.y<0||typeof o.boundary!=='boolean'||!a||o.boundary&&!a.solid||typeof o.biome!=='string'||!['grass','yard','snow','forest','rice','swamp','sand','desert','rock','mountain','volcanic','beach'].includes(o.biome)||typeof o.id!=='string')throw Error('Invalid forest operation');
  if(o.mode==='plant'){if(o.map==='region'&&o.terrain!=='grass'||o.before!==null||!['grass','yard'].includes(o.terrain)||o.biome!==o.terrain||!/^draft:[1-9][0-9]*$/.test(o.id))throw Error('New woodland requires empty dry ground')}
  else if(o.mode==='replant'){if(!o.boundary||o.terrain!=='forest'||b?.kind!=='tree'||b.small||o.before===o.assetId||o.id!=='native-forest:'+o.map+':'+o.x+','+o.y)throw Error('Native boundary replacement must preserve identity and collision')}
  else throw Error('Invalid forest operation mode');
  const k=o.map+':'+o.x+','+o.y;if(seen.has(k)||ids.has(o.id))throw Error('Duplicate forest cell or identity');seen.add(k);ids.add(o.id);
  return {map:o.map,x:o.x,y:o.y,mode:o.mode,terrain:o.terrain,biome:o.biome,before:o.before,assetId:o.assetId,id:o.id,boundary:o.boundary};
 }).sort((a,b)=>a.map.localeCompare(b.map)||a.y-b.y||a.x-b.x);
}
// Embedded in the candidate game loader, with original art registries supplied.
async function applyNativeForest(blueprint,terrain,settlements,surface,layout,ops,createNav,visualTile,benchmark,settlementDecor,town,natural,loadImages,spec,chartGraph,compareGraph,regionalGuard,installRegional){
 const nav=createNav(blueprint,terrain,settlements,{map:'region',x:0,y:0},{surface}),charts=new Set(layout.charts().map(c=>c.id)),cap={badges:0,storyFlags:{},puzzles:{},defeated:{}},groups=new Map(),regional=Object.create(null),images=new Set(),decorIds=new Set(),seen=new Set();
 const regionalPlants=ops.filter(o=>o.map==='region'&&o.mode==='plant');
 const topology={CARD:[[0,-1],[1,0],[0,1],[-1,0]]};
 const caps=[cap,{...cap,starterReceived:true,rivalBattleCompleted:true,introComplete:true,badges:1,vegetationCutter:true},{...cap,starterReceived:true,rivalBattleCompleted:true,introComplete:true,badges:8,vegetationCutter:true,waterCritter:true,saddle:true,homesteadOwned:true,paragonRegistered:true,storyFlags:{storyResolved:true}}];
 for(const o of ops){
  const a=spec(o.assetId),p={map:o.map,x:o.x,y:o.y},m=o.map==='region'?null:blueprint.details[o.map],k=o.x+','+o.y,w=surface.project(p),raw=w&&surface.sample(w.x,w.y),t=raw?.tile;
  if(!a||o.boundary&&!a.solid||!raw||raw.position.map!==o.map||raw.position.x!==o.x||raw.position.y!==o.y||o.map!=='region'&&(!charts.has(o.map)||!m)||seen.has(o.map+':'+k))throw Error('Invalid native forest coordinate');
  seen.add(o.map+':'+k);
  if(a.kind==='tree'){const path=town.asset(a.theme,'tree');if(!Object.hasOwn(town.themes,a.theme)||!path)throw Error('Unknown native tree theme');images.add(path)}
  else{if(!natural.source(a.naturalId))throw Error('Unknown native understory');decorIds.add(a.naturalId)}
  if(o.mode==='replant'){
   if(!o.boundary||spec(o.before)?.kind!=='tree'||caps.some(c=>nav.valid(p,c))||o.map==='region'&&(t?.naturalBorder!=='forest'||t.overlay||t.connectorIds?.length)||m&&t!=='forest')throw Error('Native forest replacement is not a permanent blocked forest cell');
  }else if(o.map!=='region'){
   if(!m||o.x<3||o.y<3||o.x>=m.w-3||o.y>=m.h-4||t!==o.terrain||m.terrain[o.y*m.w+o.x]!==o.terrain||visualTile({nav,surface},raw)!==o.terrain||!['grass','yard'].includes(t)||!nav.valid(p,cap)||surface.localOverride(o.map,o.x,o.y)||m.restrictions?.[k]||m.elevation?.[k]||m.encounters?.[k]||m.encounterConfig?.[k]||m.hinodeLandscape?.materials?.[k]||nav.endpoints(o.map).some(e=>Math.abs(e.x-o.x)<=3&&Math.abs(e.y-o.y)<=4)||(m.places||[]).some(b=>o.x>=b.x-2&&o.x<b.x+b.w+2&&o.y>=b.y-3&&o.y<b.y+b.h+4))throw Error('New forest target changed or protected');
   const scope=benchmark.scope(p,t),expanded=settlementDecor.scope(p,m);
   if(scope!=='village'&&!expanded)throw Error('Unverified native ground scope');
   const d=scope==='village'?(!m.hinodeLandscape||m.hinodeLandscape.legacyKeep[k]?benchmark.localPlacement(m,o.x,o.y):null):settlementDecor.placement(o.map,m,o.x,o.y);
   if(d)throw Error('New woodland would overwrite native decoration');
  }
  if(m&&(m.residentialYards?.fences?.[k]||m.hinodeLandscape?.solids?.[k]||m.hinodeLandscape?.placements?.[k]||m.hinodeSpatial?.privateCells?.[k]||m.editorForest||[...(m.interactive||[]),...(m.gates||[]),...(m.npcs||[]),...(m.npcs||[]).flatMap(n=>n.patrol||[])].some(n=>n.x===o.x&&n.y===o.y)))throw Error('Forest target contains a protected object');
  const record=Object.freeze({...o,...a});
  if(!m)regional[k]=record;
  else {let g=groups.get(o.map);if(!g){g={m,map:o.map,records:Object.create(null),changes:[]};groups.set(o.map,g)}g.records[k]=record;if(o.mode==='plant'&&o.boundary)g.changes.push({i:o.y*m.w+o.x,before:o.terrain})}
 }
 const blocked=regionalPlants.length?regionalGuard(blueprint,terrain,surface,nav,regionalPlants,caps):new Map();
 // New blocked tiles must not disconnect previously connected settlement ground.
 for(const g of groups.values())if(g.changes.length)g.baseline=caps.map(c=>chartGraph(g.m,g.map,nav,c,topology));
 if(images.size&&!await loadImages([...images]))throw Error('Native tree artwork unavailable');
 if(decorIds.size&&!await benchmark.loadArt([...decorIds]))throw Error('Native understory artwork unavailable');
 let undoRegional=null;
 try{
  if(blocked.size)undoRegional=installRegional(surface,blocked);
  for(const g of groups.values()){g.m.editorForest=g.records;for(const q of g.changes)g.m.terrain[q.i]='forest';if(g.baseline)caps.forEach((c,i)=>compareGraph(g.baseline[i],chartGraph(g.m,g.map,nav,c,topology)))}
  for(const o of ops){const p={map:o.map,x:o.x,y:o.y};if((o.map==='region'?caps:[cap]).some(c=>nav.valid(p,c)===o.boundary))throw Error('Native forest collision postcondition failed')}
  blueprint.editorRegionalForest=regional;
 }catch(e){if(undoRegional)undoRegional();for(const g of groups.values()){delete g.m.editorForest;for(const q of g.changes)g.m.terrain[q.i]=q.before}delete blueprint.editorRegionalForest;throw e}
}
// Native depth sorting, shadow and motion-aware atlas drawing. No new artwork.
function drawCompiledWoodland(o,x,y,sx,sy,depth,benchmark,original,biome){
 const art=window.CRITTERS_ENVIRONMENT_ART,town=window.CRITTERS_TOWN_ART;
 let seed=Math.imul(x+17,374761393)^Math.imul(y,668265263);seed=Math.imul(seed^(seed>>>13),1274126177);seed=(seed^(seed>>>16))>>>0;
 if(o.kind==='tree'){
  const path=town.asset(o.theme,'tree'),load=p=>compiledForestImages.get(p)||uploadedArt(p);
  if(!load(path))return false;
  const plan={tree:true,theme:o.theme,width:Math.min(original?.width||88,o.small?54:80+seed%8),height:Math.min(original?.height||108,o.small?70:98+seed%10),dx:original?.dx??seed%7-3,seed};
  art.drawTreeShadow(ctx,load,plan,sx,sy,town,biome);
  depth.push({y:y+1,draw:()=>art.drawTree(ctx,load,plan,sx,sy,town)});
 }else{
  const id=o.naturalId;if(!benchmark?.ready(id))return false;
  depth.push({y:y+1,draw:()=>benchmark.draw(ctx,id,sx,sy,S,30,o.boundary?27:20)});
 }
 return true;
}
function compileForest(source,plan){
 if(typeof source!=='string'||/\/\* CRITTERS_EDITOR_(?:TERRAIN|ASSET|CONSTRUCTION|FOREST|GAMEPLAY|ENTRANCE|UNIFIED|REGIONAL)_CANDIDATE \*\//.test(source))throw Error('Candidate already present');
 for(const a of [ANCHOR,LOAD,GROUND,NATURAL,LOCAL])if(source.split(a).length!==2)throw Error('Native forest renderer/loader anchor changed');
 const operations=normalizeForestPlan(plan);
 const insertion='  '+MARK+'\n  await ('+applyNativeForest.toString()+')(blueprint,terrain,settlements,surface,layout,'+JSON.stringify(operations)+',window.CRITTERS_HOSHINO_NAVIGATION.create,hoshinoProjectedVisualTile,window.CRITTERS_DECOR_BENCHMARK,window.CRITTERS_SETTLEMENT_DECOR,window.CRITTERS_TOWN_ART,window.CRITTERS_NATURAL_ART,async paths=>{try{for(const p of paths){const im=new Image();im.src=p;await im.decode();if(!im.naturalWidth||!im.naturalHeight)return false;compiledForestImages.set(p,im)}return true}catch{return false}},'+forestSpec.toString()+','+chartConnectivity.toString()+','+compareChartConnectivity.toString()+','+regionalForestGuard.toString()+','+installRegionalForest.toString()+');\n';
 const candidate=source.replace(LOAD,()=> 'const compiledForestImages=new Map();\n'+drawCompiledWoodland.toString()+'\n'+LOAD).replace(ANCHOR,()=>insertion+ANCHOR).replace(GROUND,()=> "  const compiledWoodland=!inside&&(q.map==='region'?blueprint.editorRegionalForest?.[k]:local?.editorForest?.[k]);\n"+DRAW_NEW+'\n'+GROUND).replace(NATURAL,()=>DRAW_NATURAL+'\n'+NATURAL).replace(LOCAL,()=>DRAW_LOCAL+'\n'+LOCAL);
 new(require('node:vm').Script)(candidate);
 return {candidate,operations,sourceSha256:hash(source),candidateSha256:hash(candidate)};
}
module.exports={forestSpec,normalizeForestPlan,applyNativeForest,compileForest,MARK,DRAW_NEW,DRAW_NATURAL,DRAW_LOCAL};
