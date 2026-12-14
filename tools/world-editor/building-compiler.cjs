'use strict';
const crypto=require('node:crypto'),{ANCHOR}=require('./terrain-compiler.cjs'),B=require('./building.js'),{chartConnectivity,compareChartConnectivity}=require('./traversal-compiler.cjs');
const MARK='/* CRITTERS_EDITOR_ENTRANCE_CANDIDATE */',hash=s=>crypto.createHash('sha256').update(s).digest('hex');
function normalizeBuildingPlan(ops){
 if(!Array.isArray(ops)||!ops.length||ops.length>100)throw Error('Expected 1–100 detached building moves');
 const ids=new Set(),reserved=new Set();
 return ops.map(o=>{const s=o?.source;
  if(!o||Object.keys(o).sort().join(',')!=='map,source,x,y'||typeof o.map!=='string'||!o.map||o.map==='region'||!s||Object.keys(s).sort().join(',')!=='buildingId,doorX,doorY,exitId,h,id,w,x,y'||![s.id,s.exitId,s.buildingId].every(v=>typeof v==='string'&&v)||![o.x,o.y,s.x,s.y,s.w,s.h,s.doorX,s.doorY].every(Number.isInteger)||o.x<2||o.y<2||s.x<2||s.y<2||s.w<2||s.h<2||s.w>20||s.h>20||s.doorY!==s.y+s.h-1||s.doorX<s.x||s.doorX>=s.x+s.w||ids.has(s.buildingId))throw Error('Invalid detached building move');
  const from={x:s.x,y:s.y,w:s.w,h:s.h},to={x:o.x,y:o.y,w:s.w,h:s.h};if(B.overlaps(from,to))throw Error('Move requires a separate empty lot');
  ids.add(s.buildingId);for(const r of [from,to])for(const p of B.footprint(r.x,r.y,r.w,r.h,1)){const k=o.map+':'+p.x+','+p.y;if(reserved.has(k))throw Error('Building source, destination or approach overlap');reserved.add(k)}
  return {map:o.map,x:o.x,y:o.y,source:{...s}};
 }).sort((a,b)=>a.map.localeCompare(b.map)||a.y-b.y||a.x-b.x);
}
// Preserve connectivity among all retained cells and reject isolated newly
// accessible cells. Comparing original component labels retains directionality.
function compareBuildingGraph(before,after,excluded,compare){
 const shared=new Set([...before.labels.keys()].filter(n=>after.labels.has(n)&&!excluded.has(n)));
 for(const n of before.labels.keys())if(!excluded.has(n)&&!after.labels.has(n))throw Error('Unrelated walkable cell lost');
 for(const n of after.labels.keys())if(!excluded.has(n)&&!before.labels.has(n))throw Error('Unrelated walkable cell opened');
 const restrict=g=>({labels:new Map([...g.labels].filter(([n])=>shared.has(n))),edges:new Map([...g.edges].filter(([n])=>shared.has(n)).map(([n,v])=>[n,v.filter(k=>shared.has(k))]))});
 compare(restrict(before),restrict(after));
 const retained=new Set([...shared].map(n=>after.labels.get(n)));for(const l of after.labels.values())if(!retained.has(l))throw Error('Building move creates isolated walkable ground');
}
async function applyNativeBuildings(bp,terrain,settlements,surface,layout,ops,createNav,town,benchmark,settlementDecor,footprint,overlaps,eligible,graph,compare,compareFootprint){
 const create=()=>createNav(bp,terrain,settlements,{map:'region',x:0,y:0},{surface}),before=create(),links=before.buildingLinks(),charts=new Set(layout.charts().map(c=>c.id)),initial={badges:0,storyFlags:{},puzzles:{},defeated:{}},caps=[initial,{...initial,badges:1,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true},{...initial,badges:8,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true,waterCritter:true,saddle:true,homesteadOwned:true}],topology={CARD:[[0,-1],[1,0],[0,1],[-1,0]]},groups=new Map(),same=(a,b)=>a?.map===b?.map&&a?.x===b?.x&&a?.y===b?.y;
 for(const o of ops){
  const m=bp.details[o.map],s=o.source,b=m?.places?.find(q=>q.id===s.buildingId),l=links.find(q=>q.id===s.id),door=m?.interactive?.find(q=>q.id===s.id&&q.type==='door'),dest={x:o.x,y:o.y,w:s.w,h:s.h};
  if(!charts.has(o.map)||!eligible(m,b,l,links)||!door||door.requirement||b.x!==s.x||b.y!==s.y||b.w!==s.w||b.h!==s.h||door.x!==s.doorX||door.y!==s.doorY||l.exitId!==s.exitId||l.a.map!==o.map||!same(l.a,{map:o.map,x:door.x,y:door.y})||overlaps(b,dest)||m.editorBuildings)throw Error('Protected or stale linked building');
  const src=footprint(b.x,b.y,b.w,b.h),dst=footprint(o.x,o.y,b.w,b.h),dx=o.x-b.x,dy=o.y-b.y,newDoor={map:o.map,x:door.x+dx,y:door.y+dy};
  const isLot=(x,y)=>(m.residentialYards?.lots||[]).some(q=>[...(q.cells||[]),...(q.fence||[])].some(p=>typeof p==='string'?p===x+','+y:p.x===x&&p.y===y));
  const safe=(p,source)=>{const {x,y}=p,k=x+','+y,t=m.terrain[y*m.w+x],w=surface.project({map:o.map,x,y}),raw=w&&surface.sample(w.x,w.y);
   if(x<2||y<2||x>=m.w-2||y>=m.h-2||raw?.position.map!==o.map||raw.position.x!==x||raw.position.y!==y||raw.tile!==t||!(source?['grass','yard','wall','floor','door','path','road','stone','plaza']:['grass','yard']).includes(t)||surface.localOverride(o.map,x,y)||m.restrictions?.[k]||m.elevation?.[k]||m.encounters?.[k]||m.encounterConfig?.[k]||m.residentialYards?.fences?.[k]||m.hinodeLandscape?.placements?.[k]||m.hinodeLandscape?.materials?.[k]||m.hinodeLandscape?.solids?.[k]||isLot(x,y)||(m.places||[]).some(q=>q.id!==b.id&&overlaps(q,{x,y,w:1,h:1}))||[...(m.interactive||[]),...(m.gates||[]),...(m.npcs||[]),...(m.npcs||[]).flatMap(n=>n.patrol||[])].some(q=>q.id!==door.id&&q.x===x&&q.y===y)||before.endpoints(o.map).some(q=>q.id!==l.id&&q.x===x&&q.y===y))throw Error('Protected building footprint '+k);
   if(!source){if(!caps.every(c=>before.valid({map:o.map,x,y},c)))throw Error('Destination is not empty walkable ground');const scope=benchmark.scope({map:o.map,x,y},t),expanded=settlementDecor.scope({map:o.map,x,y},m);if(scope!=='village'&&!expanded)throw Error('Unverified building ground scope');const art=scope==='village'?(!m.hinodeLandscape||m.hinodeLandscape.legacyKeep[k]?benchmark.localPlacement(m,x,y):null):settlementDecor.placement(o.map,m,x,y);if(art)throw Error('Building would overwrite native scenery')}
  };
  for(const p of src)safe(p,true);for(const p of footprint(dest.x,dest.y,dest.w,dest.h,1))safe(p,false);
  for(const cap of caps)if(!before.valid({map:o.map,x:door.x,y:door.y+1},cap))throw Error('Original doorway approach is blocked');
  let u=groups.get(o.map);if(!u){u={map:o.map,m,original:{places:m.places,terrain:m.terrain,interactive:m.interactive,facadeCollision:m.facadeCollision},graphs:caps.map(c=>graph(m,o.map,before,c,topology)),changes:[],excluded:new Set()};groups.set(o.map,u)}
  for(const p of [...src,...dst])u.excluded.add(p.y*m.w+p.x);
  u.changes.push({o,b,l,door,src,dst,newDoor,dx,dy});
 }
 try{
  for(const u of groups.values()){
   const m=u.m;m.places=m.places.map(b=>({...b}));m.interactive=m.interactive.map(d=>({...d}));m.terrain=m.terrain.slice();m.editorBuildings=Object.create(null);
   for(const q of u.changes){const b=m.places.find(b=>b.id===q.b.id),d=m.interactive.find(d=>d.id===q.door.id);
    for(let i=0;i<q.src.length;i++){const a=q.src[i],z=q.dst[i],ai=a.y*m.w+a.x,zi=z.y*m.w+z.x;m.terrain[ai]=u.original.terrain[zi];m.terrain[zi]=u.original.terrain[ai]}
    b.x=q.o.x;b.y=q.o.y;d.x=q.newDoor.x;d.y=q.newDoor.y;m.editorBuildings[b.id]={...q.o,w:b.w,h:b.h,door:{...q.newDoor},returnPoint:{...q.l.b}};
   }
   await town.prepareCollision({details:{[u.map]:m}});
   for(const [id,mask] of Object.entries(u.original.facadeCollision)){const q=u.changes.find(v=>v.b.id===id),expected=q?Object.fromEntries(Object.entries(mask).map(([k,v])=>{const [x,y]=k.split(',').map(Number);return [(x+q.dx)+','+(y+q.dy),v]})):mask;if(JSON.stringify(expected)!==JSON.stringify(m.facadeCollision?.[id]))throw Error('Native facade collision did not translate exactly')}
  }
  const after=create();
  for(const u of groups.values())for(let i=0;i<caps.length;i++){
   const cap=caps[i];compareFootprint(u.graphs[i],graph(u.m,u.map,after,cap,topology),u.excluded,compare);
   for(const q of u.changes){const l=after.buildingLinks().find(l=>l.id===q.l.id),p={...q.newDoor,y:q.newDoor.y+1};
    if(!l||!same(l.a,q.newDoor)||!same(l.b,q.l.b)||l.exitId!==q.l.exitId||l.requirement!==q.l.requirement)throw Error('Building link identity changed');
    const session=create();if(!session.restore(p,cap)||!session.step(0,-1,cap)||!same(session.position(),l.a)||!session.transition(l.id,cap)||!same(session.position(),l.b)||!session.transition(l.exitId,cap)||!same(session.position(),l.a)||!session.step(0,1,cap)||!same(session.position(),p))throw Error('Moved building reciprocal traversal failed');
   }
  }
 }catch(e){for(const u of groups.values()){Object.assign(u.m,u.original);delete u.m.editorBuildings}throw e}
}
function compileBuildings(source,plan){
 if(typeof source!=='string'||/\/\* CRITTERS_EDITOR_[A-Z_]+_CANDIDATE \*\//.test(source)||source.split(ANCHOR).length!==2)throw Error('Building compilation needs pristine native loader');
 const operations=normalizeBuildingPlan(plan),args='blueprint,terrain,settlements,surface,layout,'+JSON.stringify(operations)+',window.CRITTERS_HOSHINO_NAVIGATION.create,window.CRITTERS_TOWN_ART,window.CRITTERS_DECOR_BENCHMARK,window.CRITTERS_SETTLEMENT_DECOR,'+[B.footprint,B.overlaps,B.detachedBuilding,chartConnectivity,compareChartConnectivity,compareBuildingGraph].map(f=>f.toString()).join(',');
 const candidate=source.replace(ANCHOR,()=> '  '+MARK+'\n  await ('+applyNativeBuildings.toString()+')('+args+');\n'+ANCHOR);new(require('node:vm').Script)(candidate);
 return {candidate,operations,sourceSha256:hash(source),candidateSha256:hash(candidate)};
}
module.exports={normalizeBuildingPlan,applyNativeBuildings,compileBuildings,compareBuildingGraph};
