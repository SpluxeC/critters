/* Continuous surface geometry and seam guard. Independent of game state.
 * Existing navigation still owns actors, local buildings, furniture, and save data.
 * Only registered seam edges cross charts; all source regional gates remain enforced. */
(function(root){
'use strict';
function create(terrain,layout,baked){
 const key=(x,y)=>x+','+y,edgeKey=(a,b)=>key(a.x,a.y)+'>'+key(b.x,b.y);
 const byId=new Map(layout.connections().map(c=>[c.id,c])),regional=new Map(),local=new Map(),edges=new Map(),lanes=[],boundaryForest=new Set();
 if(baked?.version!==1||baked.plans.length!==byId.size)throw Error('Invalid continuous connector data');
 const seen=new Set();
 for(const p of baked.plans){
  const c=byId.get(p.id);
  if(!c||seen.has(p.id)||p.status!=='candidate'||p.routeId!==c.routeId||!p.tiles.length)throw Error('Invalid connector '+p.id);
  seen.add(p.id);
  if(p.tiles[0].x!==c.exterior.x||p.tiles[0].y!==c.exterior.y)throw Error('Incorrect connector origin '+p.id);
  for(const q of p.tiles){
   const k=key(q.x,q.y);if(layout.locate(q.x,q.y)?.map!=='region')throw Error('Connector intersects settlement '+p.id);
   if(!regional.has(k))regional.set(k,[]);regional.get(k).push(c.placeId===layout.charts().find(c=>c.name==='Village')?.id&&p.routeType!=='bridge'?{...p,regionalOverlay:'path'}:p);
  }
  for(const q of c.inside){
   const world=layout.project({map:c.placeId,x:q.x,y:q.y}),k=key(world.x,world.y);
   if(local.has(k))throw Error('Overlapping settlement exits '+p.id);
   const pier=q.terrain==='water'&&q.restriction==='water'&&p.requiresPier&&p.routeType==='bridge';
   local.set(k,{id:p.id,kind:pier?'bridge':layout.localInfo(c.placeId,q.x,q.y)?.theme==='orchard'||layout.charts().find(q=>q.id===c.placeId)?.name==='Village'?'path':'road',pier,requirements:p.requirements});
  }
  const q=c.inside[c.inside.length-1],a=layout.project({map:c.placeId,x:q.x,y:q.y}),b=c.exterior;
  if(Math.abs(a.x-b.x)+Math.abs(a.y-b.y)!==1)throw Error('Disconnected settlement edge '+p.id);
  edges.set(edgeKey(a,b),p);edges.set(edgeKey(b,a),p);lanes.push({id:p.id,placeId:c.placeId,local:{x:q.x,y:q.y},exterior:{...b}});
 }
 // Expand each dry seam into parallel pedestrian lanes, only through the
 // authored chart's shallow perimeter. Original portal IDs and gates remain.
 const fullCap={badges:8,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true,waterCritter:false,saddle:false,homesteadOwned:true};
 const chartMap=new Map(layout.charts().map(c=>[c.id,c]));
 for(const p of baked.plans){
  if(p.requiresPier)continue;
  const c=byId.get(p.id),chart=chartMap.get(c.placeId),q=c.inside.at(-1),{dx,dy}=c.outward;
  const tx=dy,ty=-dx,kind=chart.name==='Village'?'path':'road';
  const samePlan=k=>!(regional.get(k)||[]).some(other=>other.id!==p.id);
  const legalRegional=(x,y,base)=>{
   if(layout.locate(x,y)?.map!=='region'||!samePlan(key(x,y)))return false;
   const t=terrain.tile(x,y),b=terrain.tile(base.x,base.y);
   return !!t&&!!b&&t.terrain!=='water'&&!t.restriction&&!t.cutter&&t.elevationKind!=='cliff'&&t.level===b.level&&(t.zone||0)<=(b.zone||0)&&terrain.passable({...t,path:true,naturalBorder:null,ledgeDirection:null},fullCap);
  };
  for(const sign of [-1,1])for(let offset=1;offset<=2;offset++){
   const off=sign*offset,localTiles=[],regionalTiles=[];
   // Existing four-cell roads keep all four lanes. Single-tile authored
   // doors gain one shoulder per side, not an unlimited opening.
   const edgeInfo=layout.localInfo(c.placeId,q.x+tx*off,q.y+ty*off);
   if(!edgeInfo||offset===2&&edgeInfo.restriction)break;
   let ok=true;
   const depth=Math.max(c.inside.length,3);
   for(let i=0;i<depth;i++){
    const x=q.x+tx*off-dx*i,y=q.y+ty*off-dy*i,t=layout.localInfo(c.placeId,x,y);
    if(!t||t.elevation||t.encounter||t.occupied||local.has(key(chart.x+x,chart.y+y))){ok=false;break;}
    const perimeter=t.boundaryDepth<=2&&['forest','rock'].includes(t.terrain)&&['land','boundary'].includes(t.restriction);
    if(!perimeter&&(t.restriction||!['road','path','door','grass','yard','stone','plaza','sand','snow','wood','rice','swamp'].includes(t.terrain))){ok=false;break;}
    localTiles.push({x,y,openBoundary:perimeter});
   }
   // A shoulder must join the original connector, not lead into free space.
   for(let i=0;i<Math.min(chart.name==='Village'?12:4,p.tiles.length)&&ok;i++){
    const base=p.tiles[i],x=base.x+tx*off,y=base.y+ty*off;
    if(i&&(Math.abs(base.x-p.tiles[i-1].x)!==Math.abs(dx)||Math.abs(base.y-p.tiles[i-1].y)!==Math.abs(dy)))break;
    if(!legalRegional(x,y,base)){if(i===0)ok=false;break;}
    regionalTiles.push({x,y});
   }
   if(!ok||!regionalTiles.length)break;
   for(const t of localTiles){const k=key(chart.x+t.x,chart.y+t.y);local.set(k,{id:p.id,kind,pier:false,openBoundary:t.openBoundary,requirements:p.requirements});}
   for(const t of regionalTiles){const k=key(t.x,t.y);if(!regional.has(k))regional.set(k,[]);regional.get(k).push(p.regionalOverlay==='path'?p:{...p,regionalOverlay:'path'});}
   const a={x:chart.x+q.x+tx*off,y:chart.y+q.y+ty*off},b={x:c.exterior.x+tx*off,y:c.exterior.y+ty*off};
   edges.set(edgeKey(a,b),p);edges.set(edgeKey(b,a),p);lanes.push({id:p.id,placeId:c.placeId,local:{x:q.x+tx*off,y:q.y+ty*off},exterior:b});
  }
 }
 // A continuous green woodland belt outside Hinode prevents players from
 // walking around the village's cosmetic tree line into featureless grass.
 const village=layout.charts().find(c=>c.name==='Village');
 if(village)for(let y=village.y-4;y<village.y+village.h+4;y++)for(let x=village.x-4;x<village.x+village.w+4;x++){
  const k=key(x,y);if(layout.locate(x,y)?.map!=='region'||regional.has(k))continue;
  const t=terrain.tile(x,y);if(!t||!['grass','forest'].includes(t.terrain)||t.path||t.bridge||t.restriction||t.cutter||t.elevationKind||t.ledgeDirection)continue;
  boundaryForest.add(k);
 }

 // Extend the two forest shoulders along the actual Route 1 approach until
 // the authored route joins Route 2. Preserve its own trail and progression.
 if(village){
  const south=layout.connections().find(c=>c.placeId===village.id&&c.outward.dy===1);
  if(south){
   const size=terrain.cellSize,startY=village.y+village.h,lastY=south.regional.y+size*2+Math.floor(size/2);
   for(let y=startY;y<lastY;y++)for(let x=south.exterior.x-size;x<=south.exterior.x+size;x++){
    const k=key(x,y);if(layout.locate(x,y)?.map!=='region'||regional.has(k))continue;
    const t=terrain.tile(x,y);
    if(!t||!['grass','forest'].includes(t.terrain)||t.path||t.bridge||t.restriction||t.cutter||t.elevationKind||t.ledgeDirection||!t.routeIds.includes(south.routeId))continue;
    boundaryForest.add(k);
   }
  }
 }

 // Disable an entire ledge strip in any planner cell touched by a
 // settlement chart or baked connector, including its approach and landing.
 const ledgeProtected=new Set(),size=terrain.cellSize;
 for(const k of regional.keys()){const [x,y]=k.split(',').map(Number);ledgeProtected.add(key(Math.floor(x/size),Math.floor(y/size)));}
 for(const c of layout.charts())for(let y=Math.floor(c.y/size);y<=Math.floor((c.y+c.h-1)/size);y++)
  for(let x=Math.floor(c.x/size);x<=Math.floor((c.x+c.w-1)/size);x++)ledgeProtected.add(key(x,y));
 const meets=(requirements,cap)=>requirements.every(r=>terrain.meets(r,cap));
 const worldEditTiles=new Map();
 function regionalTile(x,y){return worldEditTiles.get(key(x,y))||nativeRegionalTile(x,y)}
 function setWorldEditTile(x,y,t){if(layout.locate(x,y)?.map!=='region'||!t)throw Error('Invalid regional world edit');worldEditTiles.set(key(x,y),Object.freeze({...t}));}
 function nativeRegionalTile(x,y){
  let t=terrain.tile(x,y);if(!t)return null;
  if(t.ledgeDirection&&ledgeProtected.has(key(t.cellX,t.cellY)))t={...t,ledgeDirection:null};
  // Preserve the exposed Ascension Pass seam beside Takamine's chart.
  // The chart covers the centerline, so the surviving northern shoulder
  // must remain open on both sides of this existing authored route edge.
  if(t.cellY===18&&(t.cellX===130||t.cellX===131)&&x>=3273&&x<=3276&&y>=450&&y<=459&&t.naturalBorder&&!t.restriction&&!t.cutter&&!t.ledgeDirection)t={...t,naturalBorder:null};
  const links=regional.get(key(x,y));if(!links)return boundaryForest.has(key(x,y))?{...t,naturalBorder:'forest',settlementBoundaryTheme:'woodland',landGrass:false}:t;
  const bridge=links.some(p=>p.regionalOverlay==='bridge')&&(t.terrain==='water'||t.bridge);
  const path=!bridge&&(t.path||links.some(p=>p.regionalOverlay==='path'||p.regionalOverlay==='bridge'));
  return {...t,bridge:bridge||t.bridge,path,overlay:bridge||t.bridge?'bridge':path?'path':t.overlay,landGrass:false,naturalBorder:null,ledgeDirection:null,connectorIds:links.map(p=>p.id)};
 }
 function regionalPassable(x,y,cap={}){
  const links=regional.get(key(x,y))||[];
  const t=regionalTile(x,y);if(t?.editorCollision==='block')return false;
  const open=t?.editorCollision==='open'&&t.terrain!=='water'&&!t.ledgeDirection&&t.elevationKind!=='cliff';
  const physical=open?{...t,naturalBorder:null,worldEditBlocked:false,restriction:t.restriction==='boundary'?null:t.restriction,terrain:['rock','mountain','volcanic','forest'].includes(t.terrain)?'grass':t.terrain}:t;
  return !physical?.worldEditBlocked&&links.every(p=>meets(p.requirements,cap))&&terrain.passable(physical,cap);
 }
 function localOverride(map,x,y){
  const w=layout.project({map,x,y});if(!w||map==='region')return null;
  const v=local.get(key(w.x,w.y));return v?{...v,requirements:[...v.requirements]}:null;
 }
 // The approved second map relocates Komorebi's north road westward.
 // Rebind that entrance to the actual painted road instead of the old portal lanes.
 function reconcileEditedTownEntrance(){
  const id='hoshino-066e3863e12e5dc9a58e',p=baked.plans.find(v=>v.id===id),c=byId.get(id),chart=c&&chartMap.get(c.placeId);
  if(!p||!chart||p.requirements.length||c.outward.dy!==-1)return [];
  const replacements=[];
  for(let lx=0;lx<chart.w;lx++){
   const x=chart.x+lx,y=chart.y-1,inside=layout.localInfo(chart.id,lx,0),t=regionalTile(x,y);
   if(!inside||!['path','road'].includes(inside.terrain)||inside.occupied||inside.elevation||inside.encounter||
    ![null,'boundary','land'].includes(inside.restriction)||!t||!['path','road'].includes(t.worldEditMaterial)||
    t.worldEditBlocked||t.worldEditConstruction?.blocking||t.naturalBorder||t.ledgeDirection||t.elevationKind==='cliff'||t.cutter||
    t.restriction||!regionalPassable(x,y,{badges:0,starterReceived:true,rivalBattleCompleted:true,introComplete:true}))continue;
   replacements.push({id,placeId:chart.id,local:{x:lx,y:0},exterior:{x,y}});
  }
  if(!replacements.length)return [];
  // Keep other entrances, and their requirements, entirely unchanged.
  for(const [k,v] of edges)if(v.id===id)edges.delete(k);
  for(const [k,v] of local)if(v.id===id)local.delete(k);
  for(let i=lanes.length-1;i>=0;i--)if(lanes[i].id===id)lanes.splice(i,1);
  for(const lane of replacements){
   const a={x:chart.x+lane.local.x,y:chart.y},b=lane.exterior;
   edges.set(edgeKey(a,b),p);edges.set(edgeKey(b,a),p);
   local.set(key(a.x,a.y),{id,kind:'path',pier:false,openBoundary:true,requirements:[...p.requirements]});
   lanes.push(lane);
  }
  return JSON.parse(JSON.stringify(replacements));
 }
 function crossing(from,to,cap={}){
  const a=layout.project(from),b=layout.project(to);
  if(!a||!b||Math.abs(a.x-b.x)+Math.abs(a.y-b.y)!==1||from.map===to.map)return null;
  const origin=layout.locate(a.x,a.y),destination=layout.locate(b.x,b.y);
  if(origin?.map!==from.map||destination?.map!==to.map)return null;
  const link=edges.get(edgeKey(a,b));if(!link||!meets(link.requirements,cap))return null;
  const outside=from.map==='region'?from:to.map==='region'?to:null;
  if(!outside||!regionalPassable(outside.x,outside.y,cap))return null;
  return {id:link.id,routeId:link.routeId};
 }
 function sample(x,y){
  const p=layout.locate(x,y);if(!p)return null;
  if(p.map==='region')return {position:p,tile:regionalTile(x,y)};
  return {position:p,tile:localOverride(p.map,p.x,p.y)?.kind||layout.sample(x,y).tile};
 }
 return {seamLanes:()=>JSON.parse(JSON.stringify(lanes)),project:layout.project,locate:layout.locate,visible:layout.visible,sample,regionalTile,regionalPassable,localOverride,crossing,setWorldEditTile,reconcileEditedTownEntrance};
}
root.CRITTERS_HOSHINO_WORLD_SURFACE={create};
})(typeof window==='undefined'?globalThis:window);
