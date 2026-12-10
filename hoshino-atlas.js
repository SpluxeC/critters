/* Phase 11.14: authored Hoshino atlas and persistent travel discovery. */
(function(root){
'use strict';
function paintAtlasTerrain(r,terrain){
 const W=r.w,H=r.h,width=W*3,height=H*3;
 const colors={water:[29,77,105],beach:[231,210,153],mountain:[143,139,132],grass:[146,184,101],volcanic:[136,81,64],desert:[217,177,111],forest:[54,119,80],rock:[125,143,130],snow:[232,244,246],rice:[175,194,111],swamp:[81,140,106]};
 const cells=new Array(W*H),distance=new Float32Array(W*H),pixels=new Uint8ClampedArray(width*height*4);
 for(let i=0;i<cells.length;i++){
  const t=terrain.cell(i%W,Math.floor(i/W)),kind=t.terrain;
  cells[i]={color:colors[kind]||colors.grass,water:kind==='water'?1:0,relief:['mountain','rock','volcanic','snow'].includes(kind)?1:0,forest:kind==='forest'?1:0,snow:kind==='snow'?1:0};
  distance[i]=kind==='water'?1e5:0;
 }
 // Chamfer distance from land yields nested shallow-water contours without altering the coastline.
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;let d=distance[i];if(x)d=Math.min(d,distance[i-1]+1);if(y)d=Math.min(d,distance[i-W]+1);if(x&&y)d=Math.min(d,distance[i-W-1]+1.414);if(x+1<W&&y)d=Math.min(d,distance[i-W+1]+1.414);distance[i]=d;}
 for(let y=H-1;y>=0;y--)for(let x=W-1;x>=0;x--){const i=y*W+x;let d=distance[i];if(x+1<W)d=Math.min(d,distance[i+1]+1);if(y+1<H)d=Math.min(d,distance[i+W]+1);if(x+1<W&&y+1<H)d=Math.min(d,distance[i+W+1]+1.414);if(x&&y+1<H)d=Math.min(d,distance[i+W-1]+1.414);distance[i]=d;}
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
 const hash=(x,y)=>{let n=Math.imul(x+391,374761393)^Math.imul(y+617,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;};
 const noise=(x,y)=>{const ix=Math.floor(x),iy=Math.floor(y),a=smooth(0,1,x-ix),b=smooth(0,1,y-iy);return (hash(ix,iy)*(1-a)+hash(ix+1,iy)*a)*(1-b)+(hash(ix,iy+1)*(1-a)+hash(ix+1,iy+1)*a)*b;};
 const heightAt=(x,y)=>noise(x*.17,y*.17)*.62+noise(x*.39+y*.14,y*.33)*.27+noise(x*.83,y*.72)*.11;
 for(let py=0;py<height;py++)for(let px=0;px<width;px++){
  const x=(px+.5)/3-.5,y=(py+.5)/3-.5;
  const u=clamp(x+.36*Math.sin(y*.61)+.16*Math.sin(x*.43+y*.32),0,W-1),v=clamp(y+.34*Math.sin(x*.57)+.16*Math.cos(y*.47-x*.36),0,H-1);
  const ix=Math.floor(u),iy=Math.floor(v),jx=Math.min(ix+1,W-1),jy=Math.min(iy+1,H-1),dx=u-ix,dy=v-iy;
  const ia=iy*W+ix,ib=iy*W+jx,id=jy*W+ix,ie=jy*W+jx,a=cells[ia],b=cells[ib],d=cells[id],e=cells[ie];
  const wa=(1-dx)*(1-dy),wb=dx*(1-dy),wd=(1-dx)*dy,we=dx*dy;
  const mix=k=>a[k]*wa+b[k]*wb+d[k]*wd+e[k]*we;
  const water=mix('water'),relief=mix('relief'),forest=mix('forest'),snow=mix('snow');
  const depth=distance[ia]*wa+distance[ib]*wb+distance[id]*wd+distance[ie]*we;
  const bands=[[2.0,1],[3.6,.74],[5.4,.49],[7.5,.24]];
  let shallow=0;for(const [edge,strength] of bands)shallow=Math.max(shallow,(1-smooth(edge-.30,edge+.30,depth))*strength);
  const h=heightAt(x,y),slope=(heightAt(x+.55,y+.55)-heightAt(x-.55,y-.55));
  const ground=(noise(x*.18,y*.18)-.5)*32+(noise(x*.56,y*.56)-.5)*12;
  const ridge=relief*(slope*205+(h-.5)*55);
  // Tiny tree crowns in forest regions, anchored to a deterministic irregular lattice.
  const gx=Math.floor(x/2.5),gy=Math.floor(y/2.5),tx=(gx+hash(gx,gy)*.7+.15)*2.5,ty=(gy+hash(gx+19,gy+7)*.7+.15)*2.5;
  const radius=.29+hash(gx+7,gy+3)*.35,td=Math.hypot(x-tx,y-ty);
  const tree=forest>.7&&hash(gx+101,gy+31)>.29?(1-smooth(radius*.65,radius+.18,td))*(10+25*clamp((tx-x+ty-y)/radius,-.6,1)):0;
  const i=(py*width+px)*4,blend=smooth(.2,.8,water);
  for(let k=0;k<3;k++){
   const land=a.color[k]*wa+b.color[k]*wb+d.color[k]*wd+e.color[k]*we+ground*(1-snow*.55)+ridge+tree;
   const ocean=colors.water[k]+[47,94,85][k]*shallow+(noise(x*.16,y*.16)-.5)*3;
   pixels[i+k]=land*(1-blend)+ocean*blend;
  }
  pixels[i+3]=255;
 }
 return pixels;
}
function paintAtlasRoutes(r,pixels,visible){
 const W=r.w*3,H=r.h*3;
 // Draw the authored centerlines (not the entire route cell) with a fine dark casing.
 const secret=new Set((r.places||[]).filter(p=>p.type==='secret'||/sanctuary|survey facility/i.test(p.name)).map(p=>p.id));
 const routes=(r.routes||[]).filter(q=>visible[q.id]||(!secret.has(q.from)&&!secret.has(q.to)&&!/hidden area|secret|sanctuary|legendary|survey facility/i.test(q.notes||'')));
 for(const q of routes){
  const dashed=q.type==='water'||q.type==='tunnel',color=q.type==='water'?[171,224,235]:q.type==='tunnel'?[238,220,170]:[244,224,164];
  const edge=q.type==='water'?[38,88,109]:[64,74,54];
  let length=0;
  for(let n=1;n<(q.points||[]).length;n++){
   const a=q.points[n-1],b=q.points[n],ax=(a.x+.5)*3,ay=(a.y+.5)*3,bx=(b.x+.5)*3,by=(b.y+.5)*3,dx=bx-ax,dy=by-ay,L=Math.hypot(dx,dy);
   if(!L)continue;
   for(let y=Math.max(0,Math.floor(Math.min(ay,by)-2));y<Math.min(H,Math.ceil(Math.max(ay,by)+2));y++)for(let x=Math.max(0,Math.floor(Math.min(ax,bx)-2));x<Math.min(W,Math.ceil(Math.max(ax,bx)+2));x++){
    const t=Math.max(0,Math.min(1,((x+.5-ax)*dx+(y+.5-ay)*dy)/(L*L)));
    if(dashed&&(length+t*L)%6>=3.6)continue;
    const d=Math.hypot(x+.5-ax-t*dx,y+.5-ay-t*dy);
    const outer=Math.max(0,Math.min(1,1.65-d)),inner=Math.max(0,Math.min(1,1.05-d)),i=(y*W+x)*4;
    for(let k=0;k<3;k++){const v=pixels[i+k]*(1-outer)+edge[k]*outer;pixels[i+k]=v*(1-inner)+color[k]*inner;}
   }
   length+=L;
  }
 }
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
   const fog=.12*(1-visible),i=(py*width+px)*4;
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
  paintAtlasRoutes(r,image.data,a.routes);
  c.putImageData(image,0,0);
 }
 return {bounds:()=>({w:r.w,h:r.h}),point,record,unlockCenter,overviewPlaces,seenPlaces,seenRoutes,seenMaps,markers,destination,travelTarget,draw,place:id=>places.has(id)?displayPlace(places.get(id)):undefined,route:id=>routes.get(id),hasCenter:id=>destinations.has(id),isHome:id=>id===home?.id};
}
root.CRITTERS_HOSHINO_ATLAS={create};
})(typeof window==='undefined'?globalThis:window);
