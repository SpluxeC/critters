'use strict';
const crypto=require('node:crypto'),{ANCHOR}=require('./terrain-compiler.cjs'),{chartConnectivity,compareChartConnectivity}=require('./traversal-compiler.cjs');
const MARK='/* CRITTERS_EDITOR_ENTRANCE_CANDIDATE */',hash=s=>crypto.createHash('sha256').update(s).digest('hex');
function normalizeEntrancePlan(plan){
 if(!Array.isArray(plan)||!plan.length||plan.length>1000)throw Error('Expected 1–1000 entrance edits');
 const ids=new Set(),lots=new Set(),cells=new Set();
 return plan.map(o=>{
  const s=o?.source;
  if(!o||Object.keys(o).sort().join(',')!=='map,source,terrain,x,y'||typeof o.map!=='string'||!o.map||o.map==='region'||!Number.isInteger(o.x)||!Number.isInteger(o.y)||o.x<1||o.y<1||!['grass','yard','path','road','plaza','stone','wall','floor'].includes(o.terrain)||!s||Object.keys(s).sort().join(',')!=='buildingId,exitId,id,map,x,y'||![s.id,s.exitId,s.buildingId,s.map].every(v=>typeof v==='string'&&v.length>0)||s.id===s.exitId||!Number.isInteger(s.x)||!Number.isInteger(s.y)||s.x<1||s.y!==o.y||Math.abs(s.x-o.x)!==1)throw Error('Entrance must move one tile sideways on its own front facade');
  const k=o.map+':'+o.x+','+o.y,l=o.map+':'+s.buildingId;
  if(ids.has(s.id)||ids.has(s.exitId)||lots.has(l)||cells.has(k))throw Error('Duplicate entrance identity, building or destination');
  ids.add(s.id);ids.add(s.exitId);lots.add(l);cells.add(k);
  return {map:o.map,x:o.x,y:o.y,terrain:o.terrain,source:{id:s.id,exitId:s.exitId,buildingId:s.buildingId,map:s.map,x:s.x,y:s.y}};
 }).sort((a,b)=>a.map.localeCompare(b.map)||a.y-b.y||a.x-b.x);
}
// Remap a single replaced threshold in the graph, preserving all other cells.
// Graph edge changes within the same native strong component are allowed.
function remapEntranceGraph(graph,aliases){
 const labels=new Map(),edges=new Map(),id=n=>aliases.get(n)??n;
 for(const [n,l] of graph.labels){const k=id(n);if(labels.has(k))throw Error('Entrance graph alias collides');labels.set(k,l)}
 for(const [n,out] of graph.edges)edges.set(id(n),out.map(id));
 return {labels,edges};
}
async function applyNativeEntrances(blueprint,terrain,settlements,surface,layout,ops,createNav,town,chartGraph,compareGraph,remapGraph){
 const initial={badges:0,storyFlags:{},puzzles:{},defeated:{}},caps=[initial,{...initial,starterReceived:true,rivalBattleCompleted:true,introComplete:true,badges:1,vegetationCutter:true},{...initial,badges:8,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true,waterCritter:true,saddle:true,homesteadOwned:true,paragonRegistered:true,storyFlags:{storyResolved:true}}];
 const create=()=>createNav(blueprint,terrain,settlements,{map:'region',x:0,y:0},{surface}),before=create(),charts=new Set(layout.charts().map(c=>c.id)),groups=new Map(),seen=new Set(),topology={CARD:[[0,-1],[1,0],[0,1],[-1,0]]};
 const key=(x,y)=>x+','+y,same=(a,b)=>a?.map===b?.map&&a?.x===b?.x&&a?.y===b?.y;
 const protectedAt=(m,map,x,y,ignore)=>{const k=key(x,y);return !!(surface.localOverride(map,x,y)||m.restrictions?.[k]||m.elevation?.[k]||m.encounters?.[k]||m.encounterConfig?.[k]||m.residentialYards?.fences?.[k]||m.hinodeLandscape?.solids?.[k]||m.hinodeLandscape?.placements?.[k]||m.hinodeLandscape?.materials?.[k]||m.hinodeSpatial?.privateCells?.[k]||[...(m.interactive||[]),...(m.gates||[]),...(m.npcs||[]),...(m.npcs||[]).flatMap(n=>n.patrol||[])].some(n=>n.id!==ignore&&n.x===x&&n.y===y))};
 for(const o of ops){
  const m=blueprint.details[o.map],s=o.source,b=m?.places?.find(b=>b.id===s.buildingId),l=before.buildingLinks().find(l=>l.id===s.id),d=m?.interactive?.find(d=>d.id===s.id&&d.type==='door'),target={map:o.map,x:o.x,y:o.y},old={map:o.map,x:s.x,y:s.y},p={map:o.map,x:o.x,y:o.y+1},oldApproach={map:o.map,x:s.x,y:s.y+1};
  if(!charts.has(o.map)||!m?.approvedLayout||!b?.interior||!['home','shop','center','public'].includes(b.type)||b.name==='Player home'||b.name==='Personal Home'||!l||l.kind!=='building'||l.rear||l.requirement||!same(l.a,old)||l.b.map!==s.map||l.exitId!==s.exitId||l.b.map!=='interior:'+b.id||!d||d.requirement||d.x!==s.x||d.y!==s.y||s.y!==b.y+b.h-1||o.y!==s.y||o.x<b.x+1||o.x>=b.x+b.w-1||Math.abs(o.x-s.x)!==1||!m.facadeCollision?.[b.id]||m.terrain[s.y*m.w+s.x]!=='door'||m.terrain[o.y*m.w+o.x]!==o.terrain||seen.has(s.id)||m.editorEntrances)throw Error('Protected or changed native entrance');
  if(before.buildingLinks().some(q=>q.id!==l.id&&(q.a.map===o.map&&q.a.x>=b.x&&q.a.x<b.x+b.w&&q.a.y>=b.y&&q.a.y<=b.y+b.h||q.b.map===l.b.map))||before.endpoints(o.map).some(e=>e.id!==l.id&&(same({map:o.map,...e},target)||same({map:o.map,...e},p)))||protectedAt(m,o.map,s.x,s.y,d.id)||protectedAt(m,o.map,o.x,o.y)||protectedAt(m,o.map,p.x,p.y)||protectedAt(m,o.map,oldApproach.x,oldApproach.y))throw Error('Entrance or approach overlaps protected native data');
  if(!caps.every(c=>before.valid(old,c)&&before.valid(oldApproach,c)&&before.valid(p,c)&&!before.valid(target,c)&&before.localElevationStep(o.map,oldApproach.x,oldApproach.y,old.x,old.y)))throw Error('Entrance requires a solid facade socket and two safe approaches');
  if(!before.endpoints(l.b.map).some(e=>e.id===s.exitId&&e.x===l.b.x&&e.y===l.b.y))throw Error('Missing reciprocal native doorway');
  // Existing save coordinates are preserved by the unchanged map IDs; old
  // threshold saves still require separate migration review before release.
  let u=groups.get(o.map);if(!u){u={m,map:o.map,changes:[],original:{terrain:m.terrain,interactive:m.interactive,facadeCollision:m.facadeCollision},graphs:caps.map(c=>chartGraph(m,o.map,before,c,topology))};groups.set(o.map,u)}
  u.changes.push({o,b,l,d,target,old,p,oldApproach});seen.add(s.id);
 }
 try{
  for(const u of groups.values()){
   const m=u.m;m.terrain=m.terrain.slice();m.interactive=m.interactive.map(d=>({...d}));m.editorEntrances=Object.create(null);
   for(const q of u.changes){const {o,d,old,target}=q,n=m.interactive.find(v=>v.id===d.id);
    m.terrain[old.y*m.w+old.x]=o.terrain;m.terrain[target.y*m.w+target.x]='door';n.x=target.x;n.y=target.y;
    m.editorEntrances[key(target.x,target.y)]=Object.freeze({...o,returnPoint:{...q.l.b}});
   }
   // Recompute collision from the actual remapped facade artwork; reject
   // missing art and changes to unrelated building masks.
   await town.prepareCollision({details:{[u.map]:m}});
   const changed=new Set(u.changes.map(q=>q.b.id));
   for(const [id,mask] of Object.entries(u.original.facadeCollision))if(!changed.has(id)&&JSON.stringify(mask)!==JSON.stringify(m.facadeCollision?.[id]))throw Error('Unrelated facade collision changed');
   for(const q of u.changes)if(!m.facadeCollision?.[q.b.id])throw Error('Updated facade collision artwork unavailable');
  }
  const after=create();
  for(const u of groups.values()){
   const aliases=new Map(u.changes.map(q=>[q.target.y*u.m.w+q.target.x,q.old.y*u.m.w+q.old.x]));
   for(let i=0;i<caps.length;i++){
    const cap=caps[i],g=chartGraph(u.m,u.map,after,cap,topology),remapped=remapGraph(g,aliases),original=u.graphs[i];
    if(remapped.labels.size!==original.labels.size||[...original.labels.keys()].some(n=>!remapped.labels.has(n)))throw Error('Facade relocation changed unrelated walkable cells');
    compareGraph(original,remapped);
    for(const q of u.changes){
     const l=after.buildingLinks().find(l=>l.id===q.l.id);
     if(!l||!same(l.a,q.target)||!same(l.b,q.l.b)||l.exitId!==q.l.exitId||l.requirement!==q.l.requirement||after.valid(q.old,cap)||!after.valid(q.target,cap))throw Error('Native facade/reciprocal link mismatch');
     const session=create();if(!session.restore(q.p,cap)||!session.step(0,-1,cap)||!same(session.position(),q.target)||!session.transition(l.id,cap)||!same(session.position(),l.b)||!session.transition(l.exitId,cap)||!same(session.position(),q.target)||!session.step(0,1,cap)||!same(session.position(),q.p))throw Error('Native entrance and return traversal failed');
    }
   }
  }
 }catch(e){for(const u of groups.values()){Object.assign(u.m,u.original);delete u.m.editorEntrances}throw e}
}
function compileEntrances(source,plan){
 if(Array.isArray(plan)&&plan.length&&plan.every(o=>Number.isInteger(o.source?.w)))return require('./building-compiler.cjs').compileBuildings(source,plan);
 if(typeof source!=='string'||/\/\* CRITTERS_EDITOR_(?:TERRAIN|ASSET|CONSTRUCTION|FOREST|GAMEPLAY|ENTRANCE|UNIFIED|REGIONAL)_CANDIDATE \*\//.test(source)||source.split(ANCHOR).length!==2)throw Error('Native loader anchor changed or candidate already present');
 const operations=normalizeEntrancePlan(plan),insertion='  '+MARK+'\n  await ('+applyNativeEntrances.toString()+')(blueprint,terrain,settlements,surface,layout,'+JSON.stringify(operations)+',window.CRITTERS_HOSHINO_NAVIGATION.create,window.CRITTERS_TOWN_ART,'+chartConnectivity.toString()+','+compareChartConnectivity.toString()+','+remapEntranceGraph.toString()+');\n';
 const candidate=source.replace(ANCHOR,()=>insertion+ANCHOR);new(require('node:vm').Script)(candidate);
 return {candidate,operations,sourceSha256:hash(source),candidateSha256:hash(candidate)};
}
module.exports={normalizeEntrancePlan,applyNativeEntrances,remapEntranceGraph,compileEntrances,MARK};
