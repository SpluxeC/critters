/* Hoshino navigation session: owns coordinates independently of legacy save data. */
(function(root){
'use strict';
const SETTLEMENT_NAMES=Object.freeze({'0d5f6b6d-ae76-4f69-9a67-6d8bf2424a31':'Hinode Village','29076a8a-1935-4865-9855-e466f7af7305':'Komorebi Town'});
// Keep planner keys and saved IDs unchanged.
const placeName=p=>SETTLEMENT_NAMES[p.id]||p.name;
function create(blueprint,terrain,settlements,initial,{surface=null}={}){
 const portals=settlements.portals();
 const caves=terrain.caves().flatMap(c=>[...new Map(c.ends.map(e=>[e.placeId,e])).values()].map(e=>{
  const detail=blueprint.details[c.detailId];
  const door=detail.interactive.find(i=>i.type==='door'&&i.destination.includes('('+e.x+','+e.y+')'));
  if(!door)throw Error('Missing authored cave doorway '+e.placeId);
  return {id:door.id,placeId:e.placeId,detailId:c.detailId,routeId:c.id,local:{x:door.x,y:door.y},regional:{x:e.x*25+12,y:e.y*25+12}};
 }));
 const links=[...portals.map(p=>({...p,detailId:p.placeId,kind:'settlement'})),...caves.map(p=>({...p,kind:'cave'}))];
 const byId=new Map(links.map(p=>[p.id,p]));

 // Index authored nested interiors and connect each exterior door to its exact
 // return doorway. Standalone home/Gym layouts retain their regional IDs.
 const maps={...blueprint.details},buildingLinks=[],mapNames=new Map(),mapKinds=new Map(),footprints=new Map();
 const placeByName=new Map(blueprint.region.places.map(p=>[p.name,p]));
 const occupied=new Set(links.map(l=>l.id));
 const doors=m=>(m.interactive||[]).filter(i=>i.type==='door');
 const point=d=>({x:d.x,y:d.y});
 for(const [map,detail] of Object.entries(blueprint.details)){
  const place=blueprint.region.places.find(p=>p.id===map);
  mapNames.set(map,place?placeName(place):map);mapKinds.set(map,place?.type||detail.kind);
  const all=detail.places||[];
  const buildings=all.filter(p=>p.interior||p.type==='gym'||p.name==='Player home');
  footprints.set(map,all);
  for(const b of buildings){
   let candidates=doors(detail).filter(d=>!occupied.has(d.id)&&d.x>=b.x&&d.x<b.x+b.w&&d.y>=b.y&&d.y<=b.y+b.h);
   const exact=candidates.filter(d=>d.destination.toLowerCase().startsWith(b.name.toLowerCase()));
   if(exact.length)candidates=exact;
   if(candidates.length!==1)throw Error('Ambiguous building doorway '+b.name);
   const entrance=candidates[0],target=b.interior?'interior:'+b.id:placeByName.get(b.name==='Player home'?'Starting home':b.name)?.id;
   if(!target)throw Error('Missing building interior '+b.name);
   if(b.interior){maps[target]=b.interior;mapNames.set(target,b.name);mapKinds.set(target,b.type);}
   const exit=doors(maps[target])[0];
   if(!exit)throw Error('Missing return doorway '+b.name);
   occupied.add(entrance.id);occupied.add(exit.id);
   buildingLinks.push({id:entrance.id,exitId:exit.id,kind:'building',name:b.name,buildingType:b.type,a:{map,...point(entrance)},b:{map:target,...point(exit)},requirement:b.name==='Personal Home'?'Badge 4 + homestead owned':entrance.requirement||''});
  }
 }
 // Explicit second doors are indexed separately, never replacing a building's original front door.
 for(const m of Object.values(blueprint.details))for(const link of m.hinodeSpatial?.rearLinks||[]){if(!maps[link.a.map]||!maps[link.b.map]||occupied.has(link.id)||occupied.has(link.exitId))throw Error('Invalid private yard doorway');occupied.add(link.id);occupied.add(link.exitId);buildingLinks.push(link);}
 // Authored special facilities with independent regional entrances.
 for(const p of blueprint.region.places.filter(p=>['secret','league','landmark'].includes(p.type)&&maps[p.id])){
  const exit=doors(maps[p.id]).find(d=>!occupied.has(d.id));if(!exit)continue;
  const requirement=p.type==='league'?'Badge 8':p.type==='secret'?'Vegetation cutter learned':/survey facility/i.test(p.name)?'Badge 6 + eclipseOperationsComplete + dragonStoryComplete + primordialStoryComplete + beastStoryComplete':'';
  buildingLinks.push({id:'regional:'+p.id,exitId:exit.id,kind:'facility',name:p.name,a:{map:'region',x:p.x*25+12,y:p.y*25+12},b:{map:p.id,...point(exit)},requirement});
 }
 const endpoints=map=>[
  ...links.flatMap(l=>map==='region'?[{id:l.id,kind:l.kind,...l.regional}]:map===l.detailId?[{id:l.id,kind:l.kind,...l.local}]:[]),
  ...buildingLinks.flatMap(l=>map===l.a.map?[{id:l.id,kind:l.kind,name:l.name,...(l.rear?{rear:true}:{}),...point(l.a)}]:map===l.b.map?[{id:l.exitId,kind:l.kind,name:l.name,...(l.rear?{rear:true}:{}),...point(l.b)}]:[])
 ];
 const localMap=id=>maps[id];
 let actorProvider=null,extraBlocker=()=>false;
 const actors=id=>actorProvider?actorProvider(id):(localMap(id)?.npcs||[]);
 const occupiedByActor=(id,x,y,ignore)=>extraBlocker({map:id,x,y})||actors(id).some(o=>o.id!==ignore&&o.x===x&&o.y===y);
 const localPassable=(id,x,y,cap,ignore,ignoreYard=false)=>{
  const m=localMap(id);if(!m||!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=m.w||y>=m.h)return false;
  const override=surface?.localOverride(id,x,y),k=x+','+y,t=override?.kind||(ignoreYard&&m.hinodeSpatial?.woods?.[k])||m.terrain[y*m.w+x];
  if(override&&!override.requirements.every(r=>terrain.meets(r,cap)))return false;
  const collision=m.editorCollision?.[k];
  if(collision==='block'||m.elevation[k]?.kind==='cliff'||(!override?.pier&&!override?.openBoundary&&m.restrictions[k]==='water'))return false;
  if(collision!=='open'&&(m.editorWorldBlocks?.[k]||['wall','cavewall','forest','rock','counter'].includes(t)||(!override?.pier&&!override?.openBoundary&&['boundary','land'].includes(m.restrictions[k]))))return false;
  if(t==='water'&&!(cap.waterCritter&&cap.saddle))return false;
  if(collision!=='open'&&!endpoints(id).some(p=>p.x===x&&p.y===y)&&(footprints.get(id)||[]).some(b=>!['gate','landmark'].includes(b.type)&&x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h&&!m.facadeCollision?.[b.id]?.[k]))return false;
  if(collision!=='open'&&(m.interactive||[]).some(o=>o.type==='furniture'&&o.x===x&&o.y===y))return false;
  if(collision!=='open'&&!ignoreYard&&(m.residentialYards?.fences?.[k]||m.hinodeLandscape?.solids?.[k]))return false;
  if(occupiedByActor(id,x,y,ignore))return false;
  return !m.gates.some(g=>g.x===x&&g.y===y&&!terrain.meets(g.requirement,cap));
 };
 const localTile=(id,x,y)=>{const m=localMap(id);return m&&x>=0&&y>=0&&x<m.w&&y<m.h?(surface?.localOverride(id,x,y)?.kind||m.terrain[y*m.w+x]):null;};
 const regionalTile=(x,y)=>surface?surface.regionalTile(x,y):terrain.tile(x,y);
 const regionalPassable=(x,y,cap)=>surface?surface.locate(x,y)?.map==='region'&&surface.regionalPassable(x,y,cap):terrain.passable(terrain.tile(x,y),cap);
 const regionalStep=(x,y,nx,ny,cap)=>surface?regionalPassable(x,y,cap)&&regionalPassable(nx,ny,cap)&&terrain.elevationStep(regionalTile(x,y),regionalTile(nx,ny),nx-x,ny-y):terrain.canStep(x,y,nx,ny,cap);
 let pos={...initial};
 function valid(p,cap,ignore){return p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&(p.map==='region'?regionalPassable(p.x,p.y,cap)&&!occupiedByActor(p.map,p.x,p.y,ignore):localPassable(p.map,p.x,p.y,cap,ignore));}
 function localElevationStep(map,x,y,nx,ny){const m=localMap(map),e=m.elevation,privateCells=m.hinodeSpatial?.privateCells;if(!!privateCells?.[x+','+y]!==!!privateCells?.[nx+','+ny])return false;const permanentA=m.editorWorldConstruction?.[x+','+y],permanentB=m.editorWorldConstruction?.[nx+','+ny];if(permanentA?.family==='ledge'||permanentB?.family==='ledge')return false;for(const [v,z] of [[permanentA,permanentB],[permanentB,permanentA]])if(v?.family==='stairs'){const lateral='NS'.includes(v.direction)?nx!==x:ny!==y;if(lateral&&!(z?.family==='stairs'&&z.direction===v.direction&&z.level===v.level))return false;}return terrain.elevationStep(e[x+','+y],e[nx+','+ny],nx-x,ny-y);}
 function actorStep(map,x,y,nx,ny,cap,ignore){return Math.abs(nx-x)+Math.abs(ny-y)===1&&!endpoints(map).some(p=>p.x===nx&&p.y===ny)&&!(pos.map===map&&pos.x===nx&&pos.y===ny)&&valid({map,x:nx,y:ny},cap,ignore)&&(map==='region'?regionalStep(x,y,nx,ny,cap):localElevationStep(map,x,y,nx,ny));}
 function step(dx,dy,cap={},blocked=()=>false){
  if(!Number.isInteger(dx)||!Number.isInteger(dy)||Math.abs(dx)+Math.abs(dy)!==1)return false;
  let next={map:pos.map,x:pos.x+dx,y:pos.y+dy};
  const global=surface?.project(pos);
  if(global){
   next=surface.locate(global.x+dx,global.y+dy);
   if(!next)return false;
   if(next.map!==pos.map){
    if(localMap(pos.map)?.hinodeSpatial?.privateCells?.[pos.x+','+pos.y]||localMap(next.map)?.hinodeSpatial?.privateCells?.[next.x+','+next.y]||!surface.crossing(pos,next,cap)||!valid(pos,cap)||!valid(next,cap))return false;
    pos=next;return true;
   }
  }
  if(pos.map!=='region'){
   const m=localMap(pos.map),ledge=m?.editorWorldConstruction?.[next.x+','+next.y];
   if(ledge?.family==='ledge'){
    const d=({N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]})[ledge.direction],landing={map:pos.map,x:next.x+dx,y:next.y+dy},level=q=>m.elevation?.[q.x+','+q.y]?.level||0;
    if(!d||d[0]!==dx||d[1]!==dy||!valid(pos,cap)||!valid(landing,cap)||level(pos)!==ledge.level||level(landing)!==ledge.level-1)return false;
    if(surface){const w=surface.project(landing);if(!w||surface.locate(w.x,w.y)?.map!==pos.map)return false;}
    if([pos,next,landing].some(q=>m.hinodeSpatial?.privateCells?.[q.x+','+q.y]||endpoints(q.map).some(e=>e.x===q.x&&e.y===q.y))||[next,landing].some(q=>blocked(q)||occupiedByActor(q.map,q.x,q.y)))return false;
    pos=landing;return true;
   }
  }
  if(pos.map==='region'&&regionalTile(next.x,next.y)?.ledgeDirection){
   const landing={map:'region',x:next.x+dx,y:next.y+dy},middle=regionalTile(next.x,next.y),end=regionalTile(landing.x,landing.y);
   if(surface&&surface.locate(landing.x,landing.y)?.map!=='region')return false;
   if(!terrain.ledgeHop(regionalTile(pos.x,pos.y),middle,end,dx,dy,cap)||!valid(pos,cap)||!valid(landing,cap))return false;
   if([next,landing].some(p=>blocked(p)||occupiedByActor('region',p.x,p.y)||endpoints('region').some(e=>e.x===p.x&&e.y===p.y)))return false;
   pos=landing;return true;
  }
  if(pos.map==='region'?(!regionalStep(pos.x,pos.y,next.x,next.y,cap)||occupiedByActor('region',next.x,next.y)):(!localPassable(pos.map,next.x,next.y,cap)||!localElevationStep(pos.map,pos.x,pos.y,next.x,next.y)))return false;
  pos=next;return true;
 }
 function options(){return endpoints(pos.map).filter(p=>p.x===pos.x&&p.y===pos.y);}
 function transition(id,cap={}){
  if(!options().some(o=>o.id===id))return false;
  const building=buildingLinks.find(l=>l.id===id||l.exitId===id);
  if(building){const entering=id===building.id,next=entering?building.b:building.a;if(entering&&!terrain.meets(building.requirement,cap)||!valid(next,cap))return false;pos={...next};return true;}
  const p=byId.get(id);if(!p)return false;
  let next;
  if(p.kind==='settlement'){
   if(surface)return false;
   if(pos.map==='region'){const q=settlements.enter(id,pos.x,pos.y,cap);if(q)next={map:q.detailId,x:q.x,y:q.y};}
   else {const q=settlements.leave(p.placeId,id,cap);if(q)next={map:'region',x:q.x,y:q.y};}
  }else{
   if(pos.map==='region'&&terrain.caveEntrance(p.placeId,cap))next={map:p.detailId,...p.local};
   else if(pos.map===p.detailId&&terrain.caveExit(p.routeId,p.placeId,cap))next={map:'region',...p.regional};
  }
  if(!next||!valid(next,cap))return false;
  pos=next;return true;
 }
 function restore(candidate,cap={}){
  if(candidate?.map==='region'&&surface){const owner=surface.locate(candidate.x,candidate.y);if(owner&&owner.map!=='region')candidate=owner;}
  if(!candidate||!valid(candidate,cap))return false;
  if(candidate.map!=='region'&&!endpoints(candidate.map).length)return false;
  // An interior save must not skip a cave's entry gate or strand the
  // player inside when both exits would reject their current capabilities.
  const caveLinks=links.filter(l=>l.kind==='cave'&&l.detailId===candidate.map);
  if(caveLinks.length&&!caveLinks.some(l=>terrain.caveEntrance(l.placeId,cap)))return false;
  if(mapNames.get(candidate.map)==='Personal Home'&&!cap.homesteadOwned)return false;
  pos={map:candidate.map,x:candidate.x,y:candidate.y};return true;
 }
 // Compatibility for saves made before the natural boundary overlay. Never
 // cross planner cells, settlement seams, gates or elevation during recovery.
 function recoverNaturalBorder(candidate,cap={}){
  if(candidate?.map!=='region'||!Number.isInteger(candidate.x)||!Number.isInteger(candidate.y)||surface&&surface.locate(candidate.x,candidate.y)?.map!=='region')return false;
  const original=regionalTile(candidate.x,candidate.y);
  if(!(original?.naturalBorder||original?.ledgeDirection)||!terrain.passable({...original,naturalBorder:null,ledgeDirection:null},cap))return false;
  const ox=original.cellX*terrain.cellSize,oy=original.cellY*terrain.cellSize,size=terrain.cellSize;
  const extended=original.explorationDesign==='offRouteMass',margin=extended?size:0;
  const queue=[candidate],seen=new Set([candidate.x+','+candidate.y]);
  for(let i=0;i<queue.length;i++){
   const p=queue[i];
   if(valid(p,cap)){pos={map:'region',x:p.x,y:p.y};return true;}
   for(const [dx,dy] of [[0,-1],[-1,0],[1,0],[0,1]]){
    const x=p.x+dx,y=p.y+dy,k=x+','+y;
    if(seen.has(k)||x<ox-margin||x>=ox+size+margin||y<oy-margin||y>=oy+size+margin||surface&&surface.locate(x,y)?.map!=='region')continue;
    const t=regionalTile(x,y);
    if(!t||t.level!==original.level||!terrain.passable({...t,naturalBorder:null,ledgeDirection:null},cap)||surface&&!t.naturalBorder&&!t.ledgeDirection&&!surface.regionalPassable(x,y,cap))continue;
    if(extended&&(t.zone!==original.zone||t.cutter!==original.cutter||t.restriction!==original.restriction))continue;
    seen.add(k);queue.push({map:'region',x,y});
   }
  }
  return false;
 }
 function recoverResidentialYard(candidate,cap={}){
  if(candidate?.map==='region'&&surface){const q=surface.locate(candidate.x,candidate.y);if(q&&q.map!=='region')candidate=q;}
  if(!candidate||!Number.isInteger(candidate.x)||!Number.isInteger(candidate.y))return false;
  const {map,x,y}=candidate,m=localMap(map),k=x+','+y;
  if(!(m?.residentialYards?.fences?.[k]||m?.hinodeLandscape?.solids?.[k])||!localPassable(map,x,y,cap,undefined,true))return false;
  for(const [dx,dy] of [[0,1],[1,0],[-1,0],[0,-1]]){
   const q={map,x:x+dx,y:y+dy};
   if(endpoints(map).some(e=>e.x===q.x&&e.y===q.y)||m.gates.some(g=>g.x===q.x&&g.y===q.y)||!valid(q,cap)||!localElevationStep(map,x,y,q.x,q.y))continue;
   return restore(q,cap);
  }return false;
 }
 function recoverHinodeSpatial(candidate,cap={}){
  if(candidate?.map==='region'&&surface){const q=surface.locate(candidate.x,candidate.y);if(q&&q.map!=='region')candidate=q;}
  if(!candidate||!Number.isInteger(candidate.x)||!Number.isInteger(candidate.y))return false;
  const {map,x,y}=candidate,m=localMap(map),k=x+','+y,sp=m?.hinodeSpatial;
  if(!sp||!(sp.woods[k]||m.residentialYards?.fences?.[k])||!localPassable(map,x,y,cap,undefined,true))return false;
  const seen=new Set([k]),queue=[candidate];
  for(let i=0;i<queue.length;i++){const p=queue[i];for(const [dx,dy] of [[0,1],[1,0],[-1,0],[0,-1]]){const nx=p.x+dx,ny=p.y+dy,n=nx+','+ny,q={map,x:nx,y:ny};if(seen.has(n)||sp.privateCells[n]||endpoints(map).some(e=>e.x===nx&&e.y===ny)||m.gates.some(g=>g.x===nx&&g.y===ny)||!localElevationStep(map,p.x,p.y,nx,ny))continue;seen.add(n);if(valid(q,cap))return restore(q,cap);if((sp.woods[n]||m.residentialYards?.fences?.[n])&&localPassable(map,nx,ny,cap,undefined,true))queue.push(q);}}
  return false;
 }
 function tile(x,y){
  const world=surface?.project({map:pos.map,x,y});
  if(world)return surface.sample(world.x,world.y)?.tile||null;
  return pos.map==='region'?terrain.tile(x,y):localTile(pos.map,x,y);
 }
 return {position:()=>({...pos}),surface,restore,recoverResidentialYard,recoverHinodeSpatial,recoverNaturalBorder,step,localElevationStep,options,transition,tile,valid,links:()=>JSON.parse(JSON.stringify(links)),endpoints:(map=pos.map)=>endpoints(map),detail:()=>localMap(pos.map)||null,mapName:()=>pos.map==='region'?'Hoshino Region':mapNames.get(pos.map)||'Hoshino',mapKind:()=>mapKinds.get(pos.map)||'region',buildingLinks:()=>JSON.parse(JSON.stringify(buildingLinks)),setActorProvider:fn=>{actorProvider=fn},setExtraBlocker:fn=>{extraBlocker=typeof fn==='function'?fn:()=>false},actorStep,mapDetail:id=>localMap(id)||null,footprints:id=>(footprints.get(id)||[]).map(({id,type,name,x,y,w,h})=>({id,type,name,x,y,w,h,solid:!['gate','landmark'].includes(type)}))};
}
root.CRITTERS_HOSHINO_NAVIGATION={create,placeName};
})(typeof window==='undefined'?globalThis:window);
