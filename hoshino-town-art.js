// Original Hoshino settlement art. Authored lots remain placement reservations;
// navigation uses the visible facade mask when the original artwork is ready. Asset paths are unique
// and the original procedural renderer is the loading/missing-image fallback.
(function (root) {
 'use strict';
 const BASE='assets/hoshino-town-art/v1/',HD_BASE='assets/hoshino-town-art/v4/',FIRST_HD_BASE='assets/hoshino-town-art/v3/';
 const themes=Object.freeze(Object.fromEntries(Object.entries({
  orchard:['Two Hamlets',false], 'garden-market':['Market Cross',false],
  harbor:['Canal Neighborhoods',true], memorial:['Old Quarter',true],
  wetland:['Raised Boardwalk',true], 'wind-garden':['Observatory Circuit',true],
  woodland:['Woodland Lane',false], quarry:['Switchback City',true],
  alpine:['Sheltered Court',true], 'rice-basin':['Rice Lane',false],
  canal:['Canal Walk',false], thermal:['Kiln Quarter',true],
  championship:['Training Courts',true], lakeside:['Garden Byways',false]
 }).map(([theme,[layout,civic]])=>[theme,Object.freeze({layout,civic})])));
 const preparedArt=new Map();
 const roles=new Set(['home','shop','center','landmark','tree','doors','civic']);
 function asset(theme,role){return Object.hasOwn(themes,theme)&&roles.has(role)&&(role!=='civic'||themes[theme].civic)?BASE+theme+'/'+role+'.png':null;}
 function hdPath(path){return typeof path==='string'&&path.startsWith(BASE)&&/\/(home|shop|center|landmark|civic)\.png$/.test(path)?HD_BASE+path.slice(BASE.length):null;}
 function previewAsset(theme,role){const path=asset(theme,role);return hdPath(path)||path;}
 function facadeAsset(theme,b){
  if(b?.editorFacadeTheme&&b.editorFacadeRole)return asset(b.editorFacadeTheme,b.editorFacadeRole);
  if(!Object.hasOwn(themes,theme)||!b)return null;
  let role;
  if(b.type==='home')role='home';
  else if(b.type==='shop')role='shop';
  else if(b.type==='center')role='center';
  else if(b.type==='gym')role='landmark';
  else if(theme==='championship'&&/championship information/i.test(b.name||''))role='landmark';
  else if(theme==='championship'&&/visitor lodge/i.test(b.name||''))role='home';
  else if(themes[theme].civic)role='civic';
  else role='landmark';
  return asset(theme,role);
 }
 function loadArt(load,path){return path&&typeof load==='function'?load(path):null;}
 // Native asset proportions are preserved within the original authored lot.
 // Bottom anchoring keeps the facade threshold and depth sorting stable.
 function facadeRect(im,x,y,w,h){
  if(!im||!(im.naturalWidth>0&&im.naturalHeight>0)||!(w>0&&h>0))return null;
  const scale=Math.min(w/im.naturalWidth,h/im.naturalHeight);
  const width=Math.max(1,Math.min(w,Math.round(im.naturalWidth*scale))),height=Math.max(1,Math.min(h,Math.round(im.naturalHeight*scale)));
  return {x:x+Math.floor((w-width)/2),y:y+h-height,w:width,h:height};
 }
 // Door sockets are measured in the source sprite, not the 32px map tile.
 const socketCache=new WeakMap();
 function facadeSocket(im){
  if(socketCache.has(im))return socketCache.get(im);
  const w=im.naturalWidth,h=im.naturalHeight,cx=Math.floor(w/2);
  let socket={x:Math.round(w*.38),y:Math.round(h*.73),w:Math.round(w*.24),h:Math.round(h*.24)};
  try{
   const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);
   const data=g.getImageData(0,0,w,h).data,at=(x,y)=>Array.from(data.subarray((y*w+x)*4,(y*w+x)*4+4));
   // The blank socket is a contiguous, nearly uniform panel near the base.
   let best=null;
   for(let y=Math.floor(h*.69);y<Math.floor(h*.95);y++){
    const color=at(cx,y);if(color[3]<240)continue;
    const same=(x,z)=>{const p=at(x,z);return p[3]>=240&&Math.abs(p[0]-color[0])+Math.abs(p[1]-color[1])+Math.abs(p[2]-color[2])<=30;};
    let l=cx,r=cx;while(l>0&&same(l-1,y))l--;while(r<w-1&&same(r+1,y))r++;
    if(r-l+1<w*.10||r-l+1>w*.48)continue;
    let top=y,bottom=y;const q1=Math.round(l+(r-l)*.25),q2=Math.round(l+(r-l)*.75);
    const row=z=>same(q1,z)&&same(cx,z)&&same(q2,z);
    while(top>h*.45&&row(top-1))top--;while(bottom<h-1&&row(bottom+1))bottom++;
    const height=bottom-top+1,width=r-l+1,score=width*height;
    if(height>=h*.12&&bottom>=h*.82&&(!best||score>best.score))best={x:l,y:top,w:width,h:height,score};
   }
   if(best)socket=best;
  }catch(e){/* deterministic centered fallback for unavailable pixel reads */}
  socketCache.set(im,socket);return socket;
 }
 function facadeDoorRect(im,rect){
  const s=facadeSocket(im),kx=rect.w/im.naturalWidth,ky=rect.h/im.naturalHeight;
  return {x:rect.x+Math.round(s.x*kx),y:rect.y+Math.round(s.y*ky),w:Math.max(1,Math.round(s.w*kx)),h:Math.max(1,Math.round(s.h*ky))};
 }
 // Shadows use the opaque lower wall, never the roof silhouette or lot width.
 // Cache per decoded sprite; door remapping is applied to the resulting bounds.
 const shadowProfiles=new WeakMap();
 function facadeShadowProfile(data,w,h){
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||data?.length!==w*h*4)return null;
  const left=[],right=[],base=[],top=Math.floor(h*.75),bottom=Math.ceil(h*.94);
  for(let y=top;y<bottom;y++){
   let l=w,r=-1;
   for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>=192){if(l===w)l=x;r=x;}
   if(r-l+1>=Math.max(1,w*.25)){left.push(l);right.push(r+1);}
  }
  if(left.length<Math.max(1,Math.ceil((bottom-top)*.6)))return null;
  const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];
  const l=median(left),r=median(right);
  for(let x=Math.floor(l+(r-l)*.2);x<Math.ceil(r-(r-l)*.2);x++){
   for(let y=h-1;y>=top;y--)if(data[(y*w+x)*4+3]>=192){base.push(y+1);break;}
  }
  if(!base.length)return null;
  return {left:l/w,right:r/w,front:median(base)/h};
 }
 function spriteShadowProfile(im){
  if(!im?.naturalWidth||!im?.naturalHeight)return null;
  if(shadowProfiles.has(im))return shadowProfiles.get(im);
  let profile=null;
  try{
   const c=root.document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;
   const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);
   profile=facadeShadowProfile(g.getImageData(0,0,c.width,c.height).data,c.width,c.height);
  }catch(e){/* use a conservative contact shadow while art is unavailable */}
  shadowProfiles.set(im,profile);return profile;
 }
 function facadeShadowGeometry(x,y,w,h,profile,door,socket){
  if(!(w>0&&h>0))return null;
  const p=profile||{left:.08,right:.92,front:1};
  const remap=u=>{
   if(!door||!socket||w<=2)return u*w;
   const dw=Math.max(1,Math.min(w-2,30)),dl=Math.max(1,Math.min(w-dw-1,Math.round(door.x+16-x-dw/2)));
   const l=socket.x-x,r=l+socket.w;
   if(l<=0||r>=w||r<=l)return u*w;
   // Follow the same three source strips as drawFacade.
   const v=u*w;
   return v<l?v/l*dl:v<r?dl+(v-l)/(r-l)*dw:dl+dw+(v-r)/(w-r)*(w-dl-dw);
  };
  const left=x+remap(p.left),right=x+remap(p.right),front=y+h*p.front;
  // Compact 3/4-view contact/cast footprint, not a full-height facade shadow.
  const width=right-left,depth=Math.min(h*.25,Math.max(8,width*.20),36);
  const back=Math.max(y,front-depth),spread=Math.max(2,Math.min(5,width*.035));
  const cast=Math.min(15,Math.max(5,width*.08)),drop=Math.min(7,Math.max(3,depth*.20));
  return {left,right,front,back,spread,cast,drop};
 }
 function drawFacadeShadow(ctx,load,theme,b,x,y,w,h,door){
  const path=facadeAsset(theme,b),im=preparedArt.has(path)?preparedArt.get(path):loadArt(load,path);
  const q=facadeShadowGeometry(x,y,w,h,spriteShadowProfile(im),door,im?.naturalWidth?facadeDoorRect(im,{x,y,w,h}):null);
  if(!q)return false;
  const {left:l,right:r,front:f,back:bck,spread:s,cast:c,drop:d}=q;
  const poly=(points,alpha)=>{
   ctx.beginPath();for(let i=0;i<points.length;i++){const [px,py]=points[i];if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);}
   ctx.closePath();ctx.fillStyle='rgba(28,51,43,'+alpha+')';ctx.fill();
  };
  ctx.save();
  // The upper-left light in the approved sprites produces a short lower-right
  // cast shadow. Chamfered corners and low opacity keep walkable ground visible.
  poly([[l,bck],[r,bck],[r+c,bck+d],[r+c,f+d-2],[r+c-3,f+d],[l+3,f+d],[l,f]],.13);
  poly([[l-s,bck+s],[r+s,bck+s],[r+s,f],[r,f+s],[l,f+s],[l-s,f]],.11);
  ctx.restore();return true;
 }
 // Match the authored collision lot: preserve the full-width base and use
 // the artwork's roof as an overhang above it, rather than shrinking the walls.
 function drawFacade(ctx,load,theme,b,x,y,w,h,door,maskOnly=false){
  const path=facadeAsset(theme,b),im=preparedArt.has(path)?preparedArt.get(path):loadArt(load,path);if(!im||!im.naturalWidth||!im.naturalHeight||w<=0||h<=0)return false;
  const rect={x,y,w,h},socket=facadeDoorRect(im,rect);
  // Use the original sprite for all geometry and mask-only draws. HD art is visual only.
  const primary=hdPath(path),hd=maskOnly||!primary?null:loadArt(load,primary)||loadArt(load,FIRST_HD_BASE+primary.slice(HD_BASE.length)),factor=hd?.naturalWidth/im.naturalWidth;
  const visual=hd&&Number.isInteger(factor)&&factor>=4&&hd.naturalHeight===im.naturalHeight*factor?hd:im,k=visual===im?1:factor;
  const draw=(sx,sy,sw,sh,dx,dy,dw,dh)=>ctx.drawImage(visual,sx*k,sy*k,sw*k,sh*k,dx,dy,dw,dh);
  // A 15x26 frame is always drawn at a uniform scale. The opening is
  // one tile wide even on the largest civic buildings.
  const threshold=door?door.x+16:socket.x+socket.w/2;
  const left=socket.x-x,right=left+socket.w;
  const dw=Math.max(1,Math.min(w-2,30));
  const destLeft=Math.max(1,Math.min(w-dw-1,Math.round(threshold-x-dw/2)));
  const destRight=destLeft+dw;
  if(door){
   const dh=dw*26/15,bottom=door.y+31;
   door.artRect={x:x+destLeft,y:bottom-dh,w:dw,h:dh};
  }
  ctx.save();ctx.imageSmoothingEnabled=false;
  if(door&&w>2&&left>0&&right<w){
   const iw=im.naturalWidth,ih=im.naturalHeight,sl=Math.max(1,Math.min(iw-2,Math.round(left/w*iw))),sr=Math.max(sl+1,Math.min(iw-1,Math.round(right/w*iw)));
   draw(0,0,sl,ih,x,y,destLeft,h);
   draw(sl,0,sr-sl,ih,x+destLeft,y,dw,h);
   draw(sr,0,iw-sr,ih,x+destRight,y,w-destRight,h);
   // Fill the remapped blank socket above/below the actual door with
   // adjacent facade pixels, so oversized sockets cannot look like doors.
   const r=door.artRect,top=Math.max(y,socket.y),bottom=Math.min(y+h,socket.y+socket.h);
   const sy=Math.max(0,Math.min(ih-1,Math.floor((top-y)/h*ih)));
   const sh=Math.max(1,Math.min(ih-sy,Math.ceil((bottom-top)/h*ih)));
   const sx=Math.max(0,sl-2);
   if(r.y>top)draw(sx,sy,1,sh,x+destLeft,top,dw,Math.min(bottom,r.y)-top);
   if(r.y+r.h<bottom)draw(sx,sy,1,sh,x+destLeft,r.y+r.h,dw,bottom-r.y-r.h);
  }else{
   ctx.drawImage(visual,x,y,w,h);
  }
  ctx.restore();return true;
 }

 // The atlas uses one row per settlement and four frames per building role.
 const DOOR_ATLAS='assets/hoshino-town-art/v3/exterior-doors.svg',LEGACY_DOOR_ATLAS='assets/hoshino-town-art/v2/exterior-doors.svg';
 const DOOR_ROLES=Object.freeze(['home','shop','center','lab','gym','civic','rear']);
 const DOOR_THEMES=Object.freeze(Object.keys(themes));
 function doorRole(b,door){
  if(door?.rear)return 'rear';
  if(['home','shop','center','lab','gym'].includes(b?.type))return b.type;
  if(/research|laboratory|observatory|survey station/i.test(b?.name||''))return 'lab';
  return b?'civic':'home';
 }
 function doorAtlasFrame(theme,role,frame){
  const row=Math.max(0,DOOR_THEMES.indexOf(theme)),col=Math.max(0,DOOR_ROLES.indexOf(role));
  const f=Math.max(0,Math.min(3,Math.trunc(frame)||0));
  return {x:(col*4+f)*120,y:row*208,w:120,h:208};
 }
 function drawDoor(ctx,load,theme,door,b){
  if(!door)return false;
  const f=doorAtlasFrame(theme,doorRole(b,door),door.frame),r=door.artRect||{x:door.x+1,y:door.y-21,w:30,h:52};
  const im=loadArt(load,DOOR_ATLAS);
  if(im?.naturalWidth===3360&&im.naturalHeight===2912){
   ctx.save();ctx.imageSmoothingEnabled=false;
   // The sprite supplies its own frame, recess and threshold; no opaque
   // rectangle is painted behind its transparent trim.
   ctx.drawImage(im,f.x,f.y,f.w,f.h,r.x,r.y,r.w,r.h);ctx.restore();return true;
  }
  // Preserve the original animated atlas while the HD atlas loads or if it fails.
  const legacy=loadArt(load,LEGACY_DOOR_ATLAS);if(legacy?.naturalWidth===840&&legacy.naturalHeight===728){ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(legacy,f.x/4,f.y/4,f.w/4,f.h/4,r.x,r.y,r.w,r.h);ctx.restore();return true;}
  // Preserve a visible door during asynchronous atlas loading or a failed asset.
  const old=loadArt(load,asset(theme,'doors'));if(!old||old.naturalWidth!==60||old.naturalHeight!==26)return false;
  ctx.save();ctx.imageSmoothingEnabled=false;
  ctx.drawImage(old,(f.x/120%4)*15,0,15,26,r.x,r.y,r.w,r.h);ctx.restore();return true;
 }

 function drawTree(ctx,load,theme,x,y){
  const im=loadArt(load,asset(theme,'tree'));if(!im||!(im.naturalWidth>0&&im.naturalHeight>0))return false;
  const scale=Math.min(88/im.naturalWidth,108/im.naturalHeight),w=Math.max(1,Math.round(im.naturalWidth*scale)),h=Math.max(1,Math.round(im.naturalHeight*scale));
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(im,x+16-w/2,y+32-h,w,h);ctx.restore();return true;
 }
 // The old box-shaped facade fully covered its impassable source lot. A
 // transparent roof now reveals the lot corners, so use surrounding surface
 // *only as visual underlay* rather than exposing a dark collision rectangle.
 const groundChoices=new Set(['grass','yard','snow','stone','plaza','wood','path','road','sand','desert','rock','mountain','volcanic','swamp']);
 const materialCache=new WeakMap();
 function groundMaterial(detail,x,y){
  if(!detail?.approvedLayout||!Object.hasOwn(themes,detail.settlementTheme))return null;
  const isBuilding=b=>b.interior||b.type==='gym'||b.name==='Player home';
  const lot=detail.places.find(b=>isBuilding(b)&&x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h);if(!lot)return null;
  let cached=materialCache.get(detail);if(!cached){cached=new Map();materialCache.set(detail,cached);}
  if(cached.has(lot.id))return cached.get(lot.id);
  const fallback=detail.settlementTheme==='alpine'?'snow':'grass',counts=new Map([[fallback,1]]);
  const count=(px,py)=>{
   if(px<0||py<0||px>=detail.w||py>=detail.h||detail.restrictions?.[px+','+py]||detail.elevation?.[px+','+py])return;
   if(detail.places.some(b=>isBuilding(b)&&px>=b.x&&px<b.x+b.w&&py>=b.y&&py<b.y+b.h))return;
   let kind=detail.terrain[py*detail.w+px];if(kind==='yard')kind='grass';
   if(groundChoices.has(kind))counts.set(kind,(counts.get(kind)||0)+1);
  };
  for(let px=lot.x;px<lot.x+lot.w;px++){count(px,lot.y-1);count(px,lot.y+lot.h);}
  for(let py=lot.y;py<lot.y+lot.h;py++){count(lot.x-1,py);count(lot.x+lot.w,py);}
  const material=detail.settlementTheme==='alpine'?'snow':[...counts].sort((a,b)=>b[1]-a[1])[0][0];cached.set(lot.id,material);return material;
 }
 // Sample the exact rendered alpha around each tile's player-foot/body center.
 // Keep thin/opaque walls solid, ignore low-alpha shadows, and expose only
 // transparent cells connected to the exterior (never enclosed window holes).
 function facadeOpenCells(data,tw,th){
  const w=tw*32,h=th*32;if(!Number.isInteger(tw)||!Number.isInteger(th)||tw<1||th<1||data?.length!==w*h*4)return null;
  const clear=new Set(),key=(x,y)=>x+','+y;
  for(let y=0;y<th;y++)for(let x=0;x<tw;x++){
   let body=0,feet=0;
   for(let j=10;j<32;j++)for(let i=8;i<24;i++){
    if(data[((y*32+j)*w+x*32+i)*4+3]<160)continue;
    body++;if(j>=24&&i>=10&&i<22)feet++;
   }
   if(body<=28&&feet<=8)clear.add(key(x,y));
  }
  // Invalid/blank sprites must not make an entire building traversable.
  if(clear.size===tw*th)return null;
  const seen=new Set(),q=[];
  const add=(x,y)=>{const k=key(x,y);if(clear.has(k)&&!seen.has(k)){seen.add(k);q.push([x,y]);}};
  for(let x=0;x<tw;x++){add(x,0);add(x,th-1);}
  for(let y=0;y<th;y++){add(0,y);add(tw-1,y);}
  for(let i=0;i<q.length;i++){const [x,y]=q[i];add(x-1,y);add(x+1,y);add(x,y-1);add(x,y+1);}
  return q;
 }
 // Roof pixels are elevated, not solid ground. Measure the lower wall band
 // of the exact rendered sprite, then reserve a contiguous ground footprint.
 // Rear depth is an explicit 3/4-view projection convention: the back third
 // of a sufficiently tall facade is the space behind/under the roof.
 // Do not infer holes in walls from windows or alpha details in the roof.
 function facadeGroundFootprint(data,tw,th){
  const w=tw*32,h=th*32;
  if(!Number.isInteger(tw)||!Number.isInteger(th)||tw<1||th<1||data?.length!==w*h*4)return null;
  const left=[],right=[],top=Math.floor(h*.75),bottom=Math.ceil(h*.94);
  for(let y=top;y<bottom;y++){
   let l=w,r=-1;
   for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]>=192){if(l===w)l=x;r=x;}
   if(r-l+1>=Math.min(32,w/2)){left.push(l);right.push(r);}
  }
  if(left.length<Math.ceil((bottom-top)*.6))return null;
  const median=values=>values.sort((a,b)=>a-b)[Math.floor(values.length/2)];
  const wallLeft=median(left),wallRight=median(right);
  let first=0,last=tw-1;
  // Tile centers are the player's ground-contact coordinates. A roof lip
  // can cover the sprite while its feet remain outside the wall.
  while(first<tw&&first*32+16<wallLeft)first++;
  while(last>=0&&last*32+16>wallRight)last--;
  if(first>last)return null;
  const rear=th>=3?Math.min(th-1,Math.max(1,Math.round(th/3))):0,open=[];
  for(let y=0;y<th;y++)for(let x=0;x<tw;x++)if(y<rear||x<first||x>last)open.push([x,y]);
  return {left:first,right:last,back:rear,front:th-1,open};
 }
 // Load the unique facade assets before creating any navigation session.
 // The same decoded image is used for mask generation and every live draw;
 // a missing image keeps the original conservative lot collision and fallback.
 async function prepareCollision(blueprint){
  if(!root.document||typeof root.Image!=='function')return {buildings:0,openCells:0};
  const jobs=[];
  for(const m of Object.values(blueprint.details||{})){
   if(!m.approvedLayout||!Object.hasOwn(themes,m.settlementTheme))continue;
   m.facadeCollision={};
   for(const b of m.places||[]){
    if(!(b.interior||b.type==='gym'||b.name==='Player home'))continue;
    const path=facadeAsset(m.settlementTheme,b);if(!path)continue;
    const candidates=(m.interactive||[]).filter(o=>o.type==='door'&&o.x>=b.x&&o.x<b.x+b.w&&o.y>=b.y&&o.y<=b.y+b.h);
    const exact=candidates.filter(o=>o.destination?.toLowerCase().startsWith(b.name.toLowerCase()));
    const doors=exact.length?exact:candidates;
    if(doors.length!==1)continue;
    jobs.push({m,b,path,door:doors[0]});
   }
  }
  await Promise.all([...new Set(jobs.map(j=>j.path))].map(async path=>{
   try{const im=new root.Image();im.src=path;await im.decode();preparedArt.set(path,im.naturalWidth&&im.naturalHeight?im:null);}
   catch(e){preparedArt.set(path,null);}
  }));
  let buildings=0,openCells=0;
  for(const {m,b,path,door} of jobs){
   if(!preparedArt.get(path))continue;
   try{
    const c=root.document.createElement('canvas');c.width=b.w*32;c.height=b.h*32;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    const d={x:(door.x-b.x)*32,y:(door.y-b.y)*32,frame:0};
    if(!drawFacade(ctx,()=>null,m.settlementTheme,b,0,0,c.width,c.height,d,true))continue;
    const rgba=ctx.getImageData(0,0,c.width,c.height).data;
    const footprint=facadeGroundFootprint(rgba,b.w,b.h);
    const open=footprint?footprint.open:facadeOpenCells(rgba,b.w,b.h);
    if(!open?.length)continue;
    m.facadeCollision[b.id]=Object.fromEntries(open.map(([x,y])=>[(b.x+x)+','+(b.y+y),true]));
    buildings++;openCells+=open.length;
   }catch(e){/* retain the original collision if canvas reads fail */}
  }
  return {buildings,openCells};
 }
 root.CRITTERS_TOWN_ART=Object.freeze({themes,asset,previewAsset,hdPath,DOOR_ATLAS,facadeAsset,facadeRect,facadeDoorRect,facadeShadowProfile,facadeShadowGeometry,drawFacadeShadow,drawFacade,doorRole,doorAtlasFrame,drawDoor,drawTree,groundMaterial,facadeOpenCells,facadeGroundFootprint,prepareCollision});
})(window);
