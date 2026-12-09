/* Phase 11.14: authored Hoshino atlas and persistent travel discovery. */
(function(root){
'use strict';
const COLORS={water:'#548ea9',beach:'#dac698',mountain:'#827d75',grass:'#78a568',volcanic:'#79564a',desert:'#c8a76e',forest:'#477958',rock:'#777b75',snow:'#e1eaf0',rice:'#a0b879',swamp:'#617c69',path:'#e9d0a2',bridge:'#b58d59'};
function create(blueprint,terrain,nav,settlements){
 const r=blueprint.region,scale=terrain.cellSize,places=new Map(r.places.map(p=>[p.id,p])),routes=new Map(r.routes.map(p=>[p.id,p]));
 const links=nav.links(),buildings=nav.buildingLinks(),home= r.places.find(p=>p.name==='Route 57 homestead');
 const destinations=new Map(buildings.filter(l=>l.buildingType==='center'&&places.has(l.a.map)).map(l=>[l.a.map,l]));
 const house=buildings.find(l=>l.a.map===home?.id&&l.name==='Personal Home');
 const startingHome=r.places.find(p=>p.type==='start');
 const hinode=r.places.find(p=>p.type==='village'&&root.CRITTERS_HOSHINO_NAVIGATION.placeName(p)==='Hinode Village');
 const hinodePortals=settlements.portals().filter(l=>l.placeId===hinode?.id);
 const own=(obj,k)=>Object.prototype.hasOwnProperty.call(obj,k)&&obj[k]===true;
 function progress(state){
  let a=state.hoshinoAtlas;
  if(!a||typeof a!=='object'||Array.isArray(a))a=state.hoshinoAtlas={};
  for(const k of ['cells','places','routes','maps','centers','caveAnchors'])if(!a[k]||typeof a[k]!=='object'||Array.isArray(a[k]))a[k]={};
  // A previous native healer interaction is the only reliable older unlock.
  const previous=state.hoshinoLastCenter;
  const center=[...destinations].find(([,l])=>l.b.map===previous?.map);
  if(center){a.centers[center[0]]=true;a.places[center[0]]=true;a.maps[previous.map]=true;}
  // Older saves may have recorded only the starting home interior.
  if(hinode&&startingHome&&own(a.places,startingHome.id))a.places[hinode.id]=true;
  return a;
 }
 function localPlace(map,a){
  const cave=links.filter(l=>l.kind==='cave'&&l.detailId===map);
  if(cave.length)return places.get(cave.find(l=>l.placeId===a.caveAnchors[map])?.placeId||cave[0].placeId);
  return places.get(map)||places.get(buildings.find(l=>l.b.map===map)?.a.map);
 }
 function location(state,p=nav.position()){
  const world=nav.surface?.project(p);
  if(world)return {x:(world.x+.5)/scale,y:(world.y+.5)/scale};
  if(p.map==='region')return {x:p.x/scale+.5/scale,y:p.y/scale+.5/scale};
  const a=progress(state),place=localPlace(p.map,a);return place?{x:place.x+.5,y:place.y+.5}:null;
 }
 function point(state){const p=location(state);return p?{x:100*p.x/r.w,y:100*p.y/r.h}:null}
 function reveal(a,x,y){
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
   const cx=x+dx,cy=y+dy;if(cx>=0&&cy>=0&&cx<r.w&&cy<r.h)a.cells[cy*r.w+cx]=true;
  }
 }
 function record(state,p=nav.position(),from=null){
  const a=progress(state);
  if(p.map==='region'){
   const x=Math.floor(p.x/scale),y=Math.floor(p.y/scale),t=terrain.cell(x,y);if(!t)return;
   reveal(a,x,y);for(const id of t.routeIds)a.routes[id]=true;
  }else{
   if(from?.map==='region'){
    const entry=links.find(l=>l.kind==='cave'&&l.detailId===p.map&&l.regional.x===from.x&&l.regional.y===from.y);
    if(entry){a.caveAnchors[p.map]=entry.placeId;a.routes[entry.routeId]=true;}
   }
   const place=localPlace(p.map,a);if(place){a.places[place.id]=true;reveal(a,place.x,place.y);}
   const parent=buildings.find(l=>l.b.map===p.map)?.a.map;
   if(places.has(parent)){const q=places.get(parent);a.places[parent]=true;reveal(a,q.x,q.y);}
   if(nav.mapDetail(p.map))a.maps[p.map]=true;
  }
  if(state.homestead?.owned&&home){a.places[home.id]=true;reveal(a,home.x,home.y);}
  return a;
 }
 function unlockCenter(state,p=nav.position()){
  const found=[...destinations].find(([,l])=>l.b.map===p.map);if(!found)return false;
  const [id,l]=found;if(!nav.mapDetail(l.b.map)?.npcs.some(n=>n.type==='healer'))return false;
  record(state,p).centers[id]=true;return true;
 }
 const displayPlace=p=>{const name=root.CRITTERS_HOSHINO_NAVIGATION.placeName(p);return name===p.name?p:{...p,name};};
 function overviewPlaces(){return r.places.map(displayPlace);}
 function seenPlaces(state){const a=progress(state);return r.places.filter(p=>own(a.places,p.id)).map(displayPlace);}
 function seenRoutes(state){const a=progress(state);return r.routes.filter(p=>own(a.routes,p.id));}
 // Route pins sit halfway along the authored polyline, not the bounding box.
 function routePoint(route){
  const points=route.points||[];if(!points.length)return null;
  const lengths=points.slice(1).map((p,i)=>Math.hypot(p.x-points[i].x,p.y-points[i].y));
  let remaining=lengths.reduce((a,b)=>a+b,0)/2;
  for(let i=0;i<lengths.length;i++){
   if(lengths[i]>0&&remaining<=lengths[i]){
    const a=points[i],b=points[i+1],t=remaining/lengths[i];
    return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
   }
   remaining-=lengths[i];
  }
  return {x:points[0].x,y:points[0].y};
 }
 function markers(state){
  const a=progress(state),major=new Set(['village','town','city','gym','league']);
  const result=[];
  for(const p of overviewPlaces()){
   const discovered=own(a.places,p.id);
   // Never expose undiscovered pins, even at maximum zoom.
   if(!discovered||p.type==='start'||p.type==='water'||p.type==='bridge')continue;
   result.push({...p,discovered,markerKind:p.type,tier:major.has(p.type)?0:1});
  }
  for(const route of routes.values()){
   const discovered=own(a.routes,route.id);
   // Water and bridge traversal remains recorded, but never gets a pin.
   if(!discovered||route.type==='water'||route.type==='bridge')continue;
   const point=routePoint(route);if(!point)continue;
   result.push({id:route.id,name:route.name.trim(),type:'route',markerKind:route.type,routeType:route.type,discovered,tier:2,...point});
  }
  return result;
 }
 function seenMaps(state){const a=progress(state);return buildings.filter(l=>own(a.maps,l.b.map)).map(l=>({id:l.b.map,name:l.name,parent:places.has(l.a.map)?displayPlace(places.get(l.a.map)).name:'Hoshino'}));}
 function destination(state,id){
  const a=progress(state);
  if(id===hinode?.id&&own(a.places,id)&&hinodePortals.length)return {b:{map:id,...hinodePortals[0].local},requirement:''};
  return id===home?.id&&state.homestead?.owned?house:own(a.centers,id)?destinations.get(id):null;
 }
 function travelTarget(state,id,cap){
  if(!cap.starterReceived||!cap.rivalBattleCompleted||!cap.introComplete)return null;
  const link=destination(state,id),p=places.get(id);if(!link||!p||nav.position().map===link.b.map)return null;
  if(!terrain.placeAccess(id,cap)||!terrain.meets(link.requirement,cap))return null;
  if((terrain.cell(p.x,p.y)?.zone||0)>cap.badges)return null;
  if(id===home?.id){if(!cap.homesteadOwned||cap.badges<4)return null;}
  else if(!settlements.portals().some(l=>l.placeId===id&&settlements.leave(id,l.id,cap)))return null;
  // Hinode arrives outdoors from an accessible authored village entrance, not the home interior.
  const portal=id===hinode?.id?hinodePortals.find(l=>settlements.leave(id,l.id,cap)):null;
  if(id===hinode?.id&&!portal)return null;
  const exit=portal?{map:id,...portal.local}:link.b,detail=nav.mapDetail(exit.map);if(!detail)return null;
  // Choose a dry, collision-checked tile reachable by a short cardinal path from the authored return door.
  const q=[{...exit,d:0}],seen=new Set([exit.x+','+exit.y]),doors=nav.endpoints(exit.map);
  for(let i=0;i<q.length;i++){
   const n=q[i],tile=detail.terrain[n.y*detail.w+n.x];
   if(n.d>=2&&['floor','wood','stone','plaza','yard','road','path'].includes(tile)&&nav.valid(n,cap)&&!doors.some(p=>p.x===n.x&&p.y===n.y))return {map:n.map,x:n.x,y:n.y};
   if(n.d>=4)continue;
   for(const [dx,dy] of [[0,-1],[-1,0],[1,0],[0,1]]){
    const next={map:exit.map,x:n.x+dx,y:n.y+dy,d:n.d+1},key=next.x+','+next.y;
    if(seen.has(key)||!nav.valid(next,cap)||detail.terrain[next.y*detail.w+next.x]==='water')continue;
    seen.add(key);q.push(next);
   }
  }
  return null;
 }
 function draw(canvas,state){
  const a=progress(state);canvas.width=r.w*3;canvas.height=r.h*3;const c=canvas.getContext('2d');if(!c)return;
  c.fillStyle='#233e40';c.fillRect(0,0,canvas.width,canvas.height);
  // Always display the complete authored coastline and terrain layout.
  // Discovery is a subdued overlay, not an opaque mask over the map.
  for(let n=0;n<r.w*r.h;n++){
   const x=n%r.w,y=Math.floor(n/r.w),t=terrain.cell(x,y);
   c.fillStyle=COLORS[t.bridge?'bridge':t.path?'path':t.terrain]||'#87977b';c.fillRect(x*3,y*3,3,3);
   if(!own(a.cells,n)){c.fillStyle='rgba(22,43,47,.38)';c.fillRect(x*3,y*3,3,3);}
  }
 }
 return {bounds:()=>({w:r.w,h:r.h}),point,record,unlockCenter,overviewPlaces,seenPlaces,seenRoutes,seenMaps,markers,destination,travelTarget,draw,place:id=>places.has(id)?displayPlace(places.get(id)):undefined,route:id=>routes.get(id),hasCenter:id=>destinations.has(id),isHome:id=>id===home?.id};
}
root.CRITTERS_HOSHINO_ATLAS={create};
})(typeof window==='undefined'?globalThis:window);
