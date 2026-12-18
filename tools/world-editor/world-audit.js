/* Native candidate-wide progression/anchor comparison. No save writes. */
(function(root){'use strict';
const point=p=>({map:p.map,x:p.x,y:p.y}),same=(a,b)=>!!a&&!!b&&a.map===b.map&&a.x===b.x&&a.y===b.y,sort=(a,b)=>a.id.localeCompare(b.id),key=p=>p.x+','+p.y;
function capabilitySamples(){
 const early={badges:0,storyFlags:{},puzzles:{},defeated:{}},starter={...early,starterReceived:true},intro={...starter,rivalBattleCompleted:true,introComplete:true};
 const out=[{id:'initial',cap:early},{id:'starter',cap:starter},{id:'tutorial',cap:intro}];
 for(let badges=1;badges<=8;badges++)out.push({id:'badge-'+badges,cap:{...intro,badges,vegetationCutter:true}});
 out.push({id:'water-and-home',cap:{...intro,badges:4,vegetationCutter:true,waterCritter:true,saddle:true,homesteadOwned:true}});
 out.push({id:'late',cap:{...intro,badges:8,vegetationCutter:true,waterCritter:true,saddle:true,homesteadOwned:true,paragonRegistered:true,paragonCleared:['paragon-1','paragon-2','paragon-3','paragon-4'],storyFlags:Object.fromEntries(['eclipseIntroduced','eclipseOperationsComplete','dragonStoryComplete','primordialStoryComplete','beastStoryComplete','storyResolved','regionalHistoryRevealed'].map(k=>[k,true])),puzzles:{ruinsOpened:true,archiveOpened:true},defeated:{'eclipse-hq-guard':true,'eclipse-hq-research':true,'eclipse-hq-commander':true}}});
 return out;
}
// Use the actual staged native graph routine, then reduce to anchor reachability.
// SCC labels are local to each graph; compare reachable anchor IDs, not labels.
function anchorMatrix(m,anchors,graph){
 const anchorNodes=anchors.map(a=>({id:a.id,node:a.x>=0&&a.y>=0&&a.x<m.w&&a.y<m.h?a.y*m.w+a.x:-1}));
 const adj=new Map();for(const [n,targets] of graph.edges){const a=graph.labels.get(n);if(!adj.has(a))adj.set(a,new Set());for(const t of targets){const b=graph.labels.get(t);if(b!==a)adj.get(a).add(b)}}
 const cache=new Map();
 const reachable=a=>{if(!cache.has(a)){const seen=new Set([a]),q=[a];for(let i=0;i<q.length;i++)for(const b of adj.get(q[i])||[])if(!seen.has(b)){seen.add(b);q.push(b)}cache.set(a,seen)}return cache.get(a)};
 return anchorNodes.map(a=>{const label=graph.labels.get(a.node);return {id:a.id,pass:label!==undefined,reaches:label===undefined?[]:anchorNodes.filter(b=>reachable(label).has(graph.labels.get(b.node))).map(b=>b.id)}});
}
function capture({nav,surface,maps,createSession,graph,graphTopology,seams,region,excludeEditorGates=false}){
 const stages=capabilitySamples(),session=createSession(),mapIds=[...new Set(maps.map(m=>m.id))].sort(),links=[...nav.buildingLinks().map(l=>({id:l.id,exitId:l.exitId,kind:l.kind,requirement:l.requirement||'',name:l.name||'',rear:!!l.rear,a:point(l.a),b:point(l.b)})),...nav.links().filter(l=>l.kind==='cave').map(l=>({id:l.id,exitId:l.id,kind:l.kind,routeId:l.routeId,placeId:l.placeId,a:{map:'region',...l.regional},b:{map:l.detailId,...l.local}}))].sort(sort);
 const ids=new Set();for(const l of links){if(ids.has(l.id))throw Error('Duplicate native link '+l.id);ids.add(l.id)}
 const transition=(from,id,to,cap)=>{
  const valid=session.valid(from,cap),restored=valid&&session.restore(from,cap)&&same(session.position(),from);
  const moved=!!(restored&&session.transition(id,cap));
  return [!!valid,!!restored,moved,moved&&same(session.position(),to)];
 };
 const linkResults=links.map(l=>({id:l.id,stages:stages.map(({id,cap})=>({id,a:transition(l.a,l.id,l.b,cap),b:transition(l.b,l.exitId,l.a,cap)}))}));
 const lanes=surface.seamLanes(),anchors=new Map(mapIds.map(id=>[id,[]]));
 const add=(p,id)=>{const a=anchors.get(p.map);if(a)a.push({id,x:p.x,y:p.y})};
 for(const l of links){add(l.a,'link:'+l.id+':a');add(l.b,'link:'+l.id+':b')}
 for(const [i,l] of lanes.entries())add({map:l.placeId,...l.local},'lane:'+l.id+':'+i);
 const mapsOut=[];let cells=0;
 for(const id of mapIds){
  const m=nav.mapDetail(id);if(!m)throw Error('Missing native detail map '+id);
  cells+=m.w*m.h;if(cells>300000||m.w*m.h>20000)throw Error('Native map audit exceeds tile budget');
  const gates=(m.gates||[]).filter(g=>!excludeEditorGates||g.editorWorldGate!==true).map(g=>({id:g.id||key(g),x:g.x,y:g.y,requirement:g.requirement||''})).sort(sort);
  for(const g of gates)add({map:id,...g},'gate:'+g.id+':'+key(g));
  const points=anchors.get(id).sort(sort);
  if(new Set(points.map(a=>a.id)).size!==points.length)throw Error('Duplicate native anchor '+id);
  const matrices=stages.filter(s=>['initial','badge-1','late'].includes(s.id)).map(({id:stage,cap})=>({id:stage,anchors:points.length?anchorMatrix(m,points,graph(m,id,nav,cap,graphTopology)):[]}));
  mapsOut.push({id,w:m.w,h:m.h,gates,matrices});
 }
 return {version:1,mapCount:mapIds.length,detailCells:cells,linkCount:links.length,profileCount:stages.length,links,linkResults,maps:mapsOut,seams,region};
}
function expectedDoorMoves(operations,categories){
 const out=new Map(),ops=categories.length>1?operations.entrance||[]:categories[0]==='entrance'?operations:[];
 for(const o of ops){const s=o.source;if(!s?.id||out.has(s.id))throw Error('Invalid audited door move');
  const building=Number.isInteger(s.w);
  out.set(s.id,{map:o.map,from:{map:o.map,x:building?s.doorX:s.x,y:building?s.doorY:s.y},to:{map:o.map,x:building?o.x+s.doorX-s.x:o.x,y:building?o.y+s.doorY-s.y:o.y}});
 }return out;
}
function compare(before,after,moves=new Map(),gateEdits=[],buildings=[],rollback=false){
 if(buildings.length){
  const B=typeof module==='object'&&module.exports?require('./building.js'):root.CrittersBuilding;
  const added=rollback?before:after,ids=new Set(),rooms=new Set();
  for(const r of buildings){const v=B.plan(r.proposal,r.map,r.localX,r.localY),l=added.links.find(l=>l.id===v.door.id),m=added.maps.find(m=>m.id===v.room.id),result=added.linkResults.find(q=>q.id===v.door.id);
   if(!l||l.kind!=='building'||l.rear||l.requirement||l.name!==r.proposal.name||l.exitId!==v.exit.id||!same(l.a,{map:r.map,x:v.door.x,y:v.door.y})||!same(l.b,{map:v.room.id,x:v.exit.x,y:v.exit.y})||!m||m.w!==v.room.w||m.h!==v.room.h||!result||result.stages.length!==added.profileCount||result.stages.some(s=>s.a.length!==4||s.b.length!==4||s.a.some(x=>x!==true)||s.b.some(x=>x!==true)))throw Error('New building audit coverage or traversal differs');
   if(ids.has(l.id)||rooms.has(m.id))throw Error('Duplicate new building audit identity');ids.add(l.id);rooms.add(m.id);
  }
  const anchors=new Set([...ids].flatMap(id=>['link:'+id+':a','link:'+id+':b']));
  const removed=added.maps.filter(m=>rooms.has(m.id));
  const normalized={...added,mapCount:added.mapCount-rooms.size,linkCount:added.linkCount-ids.size,detailCells:added.detailCells-removed.reduce((n,m)=>n+m.w*m.h,0),links:added.links.filter(l=>!ids.has(l.id)),linkResults:added.linkResults.filter(l=>!ids.has(l.id)),maps:added.maps.filter(m=>!rooms.has(m.id)).map(m=>({...m,matrices:m.matrices.map(v=>({...v,anchors:v.anchors.filter(a=>!anchors.has(a.id)).map(a=>({...a,reaches:a.reaches.filter(id=>!anchors.has(id))}))}))}))};
  const result=rollback?compare(normalized,after,moves,gateEdits):compare(before,normalized,moves,gateEdits);
  return {...result,newBuildings:buildings.length,rollback,actualMaps:after.mapCount,actualLinks:after.linkCount};
 }
 const equal=(a,b,msg)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(msg)};
 if(before?.version!==1||after?.version!==1)throw Error('Missing native world audit');
 for(const k of ['mapCount','detailCells','linkCount','profileCount'])equal(before[k],after[k],'Native audit coverage changed: '+k);
 const expected=before.links.map(l=>{const m=moves.get(l.id);if(!m)return l;if(!same(l.a,m.from)||l.kind!=='building'||l.requirement||l.rear)throw Error('Attempt to move protected native link '+l.id);moves.delete(l.id);return {...l,a:m.to}});
 if(moves.size)throw Error('Audited native door move was not found');
 equal(expected,after.links,'Native world link identity, coordinates or requirements changed');
 equal(before.linkResults,after.linkResults,'Native progression transition behavior changed');
 const changes=new Map();
 for(const r of gateEdits){if(r.kind!=='gate'||r.map==='region'||r.before?.editorWorldGate||r.after?.editorWorldGate)continue;const id=r.map+':'+r.id;if(changes.has(id))throw Error('Duplicate authored gate delta');changes.set(id,r)}
 const normalize=(maps,side)=>maps.map(m=>{
  const selected=[...changes.values()].filter(r=>r.map===m.id);if(!selected.length)return m;
  const ids=new Set(selected.map(r=>r.id)),gates=m.gates||[];
  for(const r of selected){const g=r[side],actual=gates.find(g=>g.id===r.id)||null,expected=g?{id:g.id,x:g.x,y:g.y,requirement:g.requirement||''}:null;equal(actual,expected,'Authored gate differs from explicit edit: '+r.id);}
  const editedAnchors=new Set(selected.flatMap(r=>[r.before,r.after].filter(Boolean).map(g=>'gate:'+g.id+':'+key(g))));
  return {...m,gates:gates.filter(g=>!ids.has(g.id)),matrices:m.matrices.map(v=>({...v,anchors:v.anchors.filter(q=>!editedAnchors.has(q.id)).map(q=>({...q,reaches:q.reaches.filter(id=>!editedAnchors.has(id))}))}))};
 });
 for(const r of changes.values())if(!before.maps.some(m=>m.id===r.map)||!after.maps.some(m=>m.id===r.map))throw Error('Edited gate map absent from audit');
 equal(normalize(before.maps,'before'),normalize(after.maps,'after'),'Native detail anchor accessibility changed');
 equal(before.seams,after.seams,'Native chart seam behavior changed');
 const regional=gateEdits.filter(r=>r.kind==='gate'&&r.map==='region'),regionIds=new Set(regional.map(r=>r.id));
 if(regionIds.size!==regional.length)throw Error('Duplicate regional checkpoint delta');
 const normalizeRegion=(region,side)=>{if(!regional.length)return region;const gates=region.gates||[];for(const r of regional)equal(gates.find(g=>g.id===r.id)||null,r[side],'Regional checkpoint differs from explicit edit: '+r.id);return {...region,gates:gates.filter(g=>!regionIds.has(g.id))}};
 equal(normalizeRegion(before.region,'before'),normalizeRegion(after.region,'after'),'Native regional route or progression metadata changed');
 if(before.seams.issues.length||after.seams.issues.length)throw Error('Native seam audit contains unresolved issues');
 return {version:1,passed:true,maps:after.mapCount,detailCells:after.detailCells,links:after.linkCount,capabilityProfiles:after.profileCount,anchorProfiles:3,seams:after.seams.laneCount,scope:'All native detail-map anchors and links; all registered chart seams; regional authored metadata. Not exhaustive regional tile or story playthrough proof.'};
}
const api={capabilitySamples,anchorMatrix,capture,expectedDoorMoves,compare};if(typeof module==='object'&&module.exports)module.exports=api;else root.CrittersWorldAudit=api;
})(typeof globalThis!=='undefined'?globalThis:this);
