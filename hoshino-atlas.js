/* Phase 11.14: authored Hoshino atlas and persistent travel discovery. */
(function(root){
'use strict';
function paintAtlasTerrain(r,terrain){
 const width=r.w*3,height=r.h*3;
 const colors={water:[62,125,157],beach:[228,208,151],mountain:[134,129,111],grass:[131,170,91],volcanic:[135,84,69],desert:[218,176,112],forest:[62,116,76],rock:[120,132,111],snow:[225,236,236],rice:[171,190,106],swamp:[96,133,107]};
 const n=r.w*r.h,cells=new Array(n),pixels=new Uint8ClampedArray(width*height*4);
 for(let i=0;i<n;i++){const t=terrain.cell(i%r.w,Math.floor(i/r.w));cells[i]={color:colors[t.terrain]||colors.grass,water:t.terrain==='water'?1:0,relief:['mountain','rock','volcanic','snow'].includes(t.terrain)?1:t.terrain==='forest'?.65:0,path:t.path&&!t.bridge?1:0,bridge:t.bridge?1:0};}
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
 const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
 for(let py=0;py<height;py++)for(let px=0;px<width;px++){
  const x=(px+.5)/3-.5,y=(py+.5)/3-.5;
  // Small, deterministic sub-cell bends soften the grid without relocating features.
  const u=clamp(x+.19*Math.sin(y*.71)+.10*Math.sin(x*.43+y*.32),0,r.w-1),v=clamp(y+.19*Math.sin(x*.67)+.10*Math.cos(y*.47-x*.36),0,r.h-1);
  const ix=Math.floor(u),iy=Math.floor(v),jx=Math.min(ix+1,r.w-1),jy=Math.min(iy+1,r.h-1),dx=u-ix,dy=v-iy;
  const a=cells[iy*r.w+ix],b=cells[iy*r.w+jx],d=cells[jy*r.w+ix],e=cells[jy*r.w+jx];
  const wa=(1-dx)*(1-dy),wb=dx*(1-dy),wd=(1-dx)*dy,we=dx*dy;
  const mix=k=>a[k]*wa+b[k]*wb+d[k]*wd+e[k]*we;
  const water=mix('water'),relief=mix('relief');
  const wave=Math.sin(y*2.1+Math.sin(x*.37)*.8),grain=Math.sin(x*1.7+y*.9)*Math.cos(y*1.3-x*.6);
  const coast=water*(1-water)*4;
  const light=(1-water)*(4*Math.sin(x*.24+y*.18)+3*grain+relief*(6*Math.sin(x*1.1+y*1.6)+3*grain))+water*(3*wave+3*Math.sin(y*.22))+coast*10;
  // Rounded, narrow trail and bridge overlays use the same authored cell masks.
  const bridge=smooth(.17,.69,mix('bridge')),path=smooth(.18,.72,mix('path'))*(1-bridge);
  const rim=smooth(.08,.37,mix('path'))*(1-path)*(1-bridge)*.26;
  const i=(py*width+px)*4;
  for(let k=0;k<3;k++){
   let val=a.color[k]*wa+b.color[k]*wb+d.color[k]*wd+e.color[k]*we+light;
   val=val*(1-rim)+[105,86,55][k]*rim;
   val=val*(1-path)+[242,218,161][k]*path;
   pixels[i+k]=val*(1-bridge)+[194,151,91][k]*bridge;
  }
  pixels[i+3]=255;
 }
 return pixels;
}
function shadeAtlasDiscovery(pixels,w,h,seen,out){
 const width=w*3,height=h*3;
 const xs=Array.from({length:width},(_,i)=>Math.max(0,Math.min(w-1,(i+.5)/3-.5)));
 const ys=Array.from({length:height},(_,i)=>Math.max(0,Math.min(h-1,(i+.5)/3-.5)));
 for(let py=0;py<height;py++){
  const y=ys[py],iy=Math.floor(y),jy=Math.min(iy+1,h-1),dy=y-iy;
  for(let px=0;px<width;px++){
   const x=xs[px],ix=Math.floor(x),jx=Math.min(ix+1,w-1),dx=x-ix;
   const visible=(seen[iy*w+ix]*(1-dx)+seen[iy*w+jx]*dx)*(1-dy)+(seen[jy*w+ix]*(1-dx)+seen[jy*w+jx]*dx)*dy;
   const fog=.30*(1-visible),i=(py*width+px)*4;
   out[i]=pixels[i]*(1-fog)+23*fog;out[i+1]=pixels[i+1]*(1-fog)+54*fog;out[i+2]=pixels[i+2]*(1-fog)+59*fog;out[i+3]=255;
  }
 }
}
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
 let paintedTerrain=null;
 function draw(canvas,state){
  const a=progress(state);canvas.width=r.w*3;canvas.height=r.h*3;const c=canvas.getContext('2d');if(!c)return;
  // Render cartography independently of the navigation grid; cache immutable terrain.
  if(!paintedTerrain)paintedTerrain=paintAtlasTerrain(r,terrain);
  const seen=new Uint8Array(r.w*r.h);
  for(let n=0;n<seen.length;n++)seen[n]=own(a.cells,n)?1:0;
  const image=c.createImageData(canvas.width,canvas.height);
  shadeAtlasDiscovery(paintedTerrain,r.w,r.h,seen,image.data);
  c.putImageData(image,0,0);
 }
 return {bounds:()=>({w:r.w,h:r.h}),point,record,unlockCenter,overviewPlaces,seenPlaces,seenRoutes,seenMaps,markers,destination,travelTarget,draw,place:id=>places.has(id)?displayPlace(places.get(id)):undefined,route:id=>routes.get(id),hasCenter:id=>destinations.has(id),isHome:id=>id===home?.id};
}
root.CRITTERS_HOSHINO_ATLAS={create};
})(typeof window==='undefined'?globalThis:window);
