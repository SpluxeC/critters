/* Continuous surface geometry and seam guard. Independent of game state.
 * Existing navigation still owns actors, local buildings, furniture, and save data.
 * Only registered seam edges cross charts; all source regional gates remain enforced. */
(function(root){
'use strict';
function create(terrain,layout,baked){
 const key=(x,y)=>x+','+y,edgeKey=(a,b)=>key(a.x,a.y)+'>'+key(b.x,b.y);
 const byId=new Map(layout.connections().map(c=>[c.id,c])),regional=new Map(),local=new Map(),edges=new Map();
 if(baked?.version!==1||baked.plans.length!==byId.size)throw Error('Invalid continuous connector data');
 const seen=new Set();
 for(const p of baked.plans){
  const c=byId.get(p.id);
  if(!c||seen.has(p.id)||p.status!=='candidate'||p.routeId!==c.routeId||!p.tiles.length)throw Error('Invalid connector '+p.id);
  seen.add(p.id);
  if(p.tiles[0].x!==c.exterior.x||p.tiles[0].y!==c.exterior.y)throw Error('Incorrect connector origin '+p.id);
  for(const q of p.tiles){
   const k=key(q.x,q.y);if(layout.locate(q.x,q.y)?.map!=='region')throw Error('Connector intersects settlement '+p.id);
   if(!regional.has(k))regional.set(k,[]);regional.get(k).push(p);
  }
  for(const q of c.inside){
   const world=layout.project({map:c.placeId,x:q.x,y:q.y}),k=key(world.x,world.y);
   if(local.has(k))throw Error('Overlapping settlement exits '+p.id);
   const pier=q.terrain==='water'&&q.restriction==='water'&&p.requiresPier&&p.routeType==='bridge';
   local.set(k,{id:p.id,kind:pier?'bridge':'road',pier,requirements:p.requirements});
  }
  const q=c.inside[c.inside.length-1],a=layout.project({map:c.placeId,x:q.x,y:q.y}),b=c.exterior;
  if(Math.abs(a.x-b.x)+Math.abs(a.y-b.y)!==1)throw Error('Disconnected settlement edge '+p.id);
  edges.set(edgeKey(a,b),p);edges.set(edgeKey(b,a),p);
 }
 // Disable an entire ledge strip in any planner cell touched by a
 // settlement chart or baked connector, including its approach and landing.
 const ledgeProtected=new Set(),size=terrain.cellSize;
 for(const k of regional.keys()){const [x,y]=k.split(',').map(Number);ledgeProtected.add(key(Math.floor(x/size),Math.floor(y/size)));}
 for(const c of layout.charts())for(let y=Math.floor(c.y/size);y<=Math.floor((c.y+c.h-1)/size);y++)
  for(let x=Math.floor(c.x/size);x<=Math.floor((c.x+c.w-1)/size);x++)ledgeProtected.add(key(x,y));
 const meets=(requirements,cap)=>requirements.every(r=>terrain.meets(r,cap));
 function regionalTile(x,y){
  let t=terrain.tile(x,y);if(!t)return null;
  if(t.ledgeDirection&&ledgeProtected.has(key(t.cellX,t.cellY)))t={...t,ledgeDirection:null};
  // Preserve the exposed Ascension Pass seam beside Takamine's chart.
  // The chart covers the centerline, so the surviving northern shoulder
  // must remain open on both sides of this existing authored route edge.
  if(t.cellY===18&&(t.cellX===130||t.cellX===131)&&x>=3273&&x<=3276&&y>=450&&y<=459&&t.naturalBorder&&!t.restriction&&!t.cutter&&!t.ledgeDirection)t={...t,naturalBorder:null};
  const links=regional.get(key(x,y));if(!links)return t;
  const bridge=links.some(p=>p.regionalOverlay==='bridge')&&(t.terrain==='water'||t.bridge);
  const path=!bridge&&(t.path||links.some(p=>p.regionalOverlay==='path'||p.regionalOverlay==='bridge'));
  return {...t,bridge:bridge||t.bridge,path,overlay:bridge||t.bridge?'bridge':path?'path':t.overlay,landGrass:false,naturalBorder:null,ledgeDirection:null,connectorIds:links.map(p=>p.id)};
 }
 function regionalPassable(x,y,cap={}){
  const links=regional.get(key(x,y))||[];
  return links.every(p=>meets(p.requirements,cap))&&terrain.passable(regionalTile(x,y),cap);
 }
 function localOverride(map,x,y){
  const w=layout.project({map,x,y});if(!w||map==='region')return null;
  const v=local.get(key(w.x,w.y));return v?{...v,requirements:[...v.requirements]}:null;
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
 return {project:layout.project,locate:layout.locate,visible:layout.visible,sample,regionalTile,regionalPassable,localOverride,crossing};
}
root.CRITTERS_HOSHINO_WORLD_SURFACE={create};
})(typeof window==='undefined'?globalThis:window);
