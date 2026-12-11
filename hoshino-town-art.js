// Original Hoshino settlement art. Presentation-only: the native world retains
// its authored lots, navigation and door transition state. Asset paths are unique
// and the original procedural renderer is the loading/missing-image fallback.
(function (root) {
 'use strict';
 const BASE='assets/hoshino-town-art/v1/';
 const themes=Object.freeze(Object.fromEntries(Object.entries({
  orchard:['Two Hamlets',false], 'garden-market':['Market Cross',false],
  harbor:['Canal Neighborhoods',true], memorial:['Old Quarter',true],
  wetland:['Raised Boardwalk',true], 'wind-garden':['Observatory Circuit',true],
  woodland:['Woodland Lane',false], quarry:['Switchback City',true],
  alpine:['Sheltered Court',true], 'rice-basin':['Rice Lane',false],
  canal:['Canal Walk',false], thermal:['Kiln Quarter',true],
  championship:['Training Courts',true], lakeside:['Garden Byways',false]
 }).map(([theme,[layout,civic]])=>[theme,Object.freeze({layout,civic})])));
 const roles=new Set(['home','shop','center','landmark','tree','doors','civic']);
 function asset(theme,role){return Object.hasOwn(themes,theme)&&roles.has(role)&&(role!=='civic'||themes[theme].civic)?BASE+theme+'/'+role+'.png':null;}
 function facadeAsset(theme,b){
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
 // Match the authored collision lot: preserve the full-width base and use
 // the artwork's roof as an overhang above it, rather than shrinking the walls.
 function drawFacade(ctx,load,theme,b,x,y,w,h,door){
  const im=loadArt(load,facadeAsset(theme,b));if(!im||!im.naturalWidth||!im.naturalHeight||w<=0||h<=0)return false;
  const rect={x,y,w,h},socket=facadeDoorRect(im,rect);
  // A 15x26 frame is always drawn at a uniform scale. The opening is
  // one tile wide even on the largest civic buildings.
  const threshold=door?door.x+16:socket.x+socket.w/2;
  const left=socket.x-x,right=left+socket.w;
  const scale=Math.min(2,Math.max(1,Math.floor(socket.h/26)));
  const dw=Math.max(1,Math.min(w-2,15*scale));
  const destLeft=Math.max(1,Math.min(w-dw-1,Math.round(threshold-x-dw/2)));
  const destRight=destLeft+dw;
  if(door){
   const dh=dw*26/15,bottom=door.y+31;
   door.artRect={x:x+destLeft,y:bottom-dh,w:dw,h:dh};
  }
  ctx.save();ctx.imageSmoothingEnabled=false;
  ctx.fillStyle='rgba(44,48,38,.16)';ctx.fillRect(x,y+h-3,w,3);
  if(door&&w>2&&left>0&&right<w){
   const iw=im.naturalWidth,ih=im.naturalHeight,sl=Math.max(1,Math.min(iw-2,Math.round(left/w*iw))),sr=Math.max(sl+1,Math.min(iw-1,Math.round(right/w*iw)));
   ctx.drawImage(im,0,0,sl,ih,x,y,destLeft,h);
   ctx.drawImage(im,sl,0,sr-sl,ih,x+destLeft,y,dw,h);
   ctx.drawImage(im,sr,0,iw-sr,ih,x+destRight,y,w-destRight,h);
   // Fill the remapped blank socket above/below the actual door with
   // adjacent facade pixels, so oversized sockets cannot look like doors.
   const r=door.artRect,top=Math.max(y,socket.y),bottom=Math.min(y+h,socket.y+socket.h);
   const sy=Math.max(0,Math.min(ih-1,Math.floor((top-y)/h*ih)));
   const sh=Math.max(1,Math.min(ih-sy,Math.ceil((bottom-top)/h*ih)));
   const sx=Math.max(0,sl-2);
   if(r.y>top)ctx.drawImage(im,sx,sy,1,sh,x+destLeft,top,dw,Math.min(bottom,r.y)-top);
   if(r.y+r.h<bottom)ctx.drawImage(im,sx,sy,1,sh,x+destLeft,r.y+r.h,dw,bottom-r.y-r.h);
  }else{
   ctx.drawImage(im,x,y,w,h);
  }
  ctx.restore();return true;
 }

 function drawDoor(ctx,load,theme,door){
  if(!door)return false;const im=loadArt(load,asset(theme,'doors'));if(!im||im.naturalWidth!==60||im.naturalHeight!==26)return false;
  const frame=Math.max(0,Math.min(3,Math.trunc(door.frame)||0)),r=door.artRect||{x:door.x+1,y:door.y-21,w:30,h:52};
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.fillStyle='#302c29';ctx.fillRect(r.x,r.y,r.w,r.h);
  ctx.drawImage(im,frame*15,0,15,26,r.x,r.y,r.w,r.h);ctx.restore();return true;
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
 root.CRITTERS_TOWN_ART=Object.freeze({themes,asset,facadeAsset,facadeRect,facadeDoorRect,drawFacade,drawDoor,drawTree,groundMaterial});
})(window);
