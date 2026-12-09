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
 function drawFacade(ctx,load,theme,b,x,y,w,h,door){
  const im=loadArt(load,facadeAsset(theme,b)),rect=facadeRect(im,x,y,w,h);if(!rect)return false;
  // A wide authored entrance can be off center. Prefer the original footprint
  // if fitting the sprite would leave its door floating outside the facade.
  const threshold=door&&door.x+16;
  if(door&&(threshold-15<rect.x||threshold+15>rect.x+rect.w||door.y+30<rect.y||door.y+30>rect.y+rect.h+2))return false;
  ctx.save();ctx.imageSmoothingEnabled=false;
  // Low contact shadow follows the actual artwork instead of the whole lot.
  ctx.fillStyle='rgba(44,48,38,.16)';ctx.fillRect(rect.x+Math.floor(rect.w*.12),rect.y+rect.h-3,Math.max(1,Math.floor(rect.w*.76)),3);
  ctx.drawImage(im,rect.x,rect.y,rect.w,rect.h);ctx.restore();return true;
 }
 function drawDoor(ctx,load,theme,door){
  if(!door)return false;const im=loadArt(load,asset(theme,'doors'));if(!im||im.naturalWidth!==60||im.naturalHeight!==26)return false;
  const frame=Math.max(0,Math.min(3,Math.trunc(door.frame)||0));
  // Match existing taller threshold: outer art x+1, y-21; sill at y+30.
  // Each state is a separate transparent 15×26 native frame at 2× zoom.
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(im,frame*15,0,15,26,door.x+1,door.y-21,30,52);ctx.restore();return true;
 }
 function drawTree(ctx,load,theme,x,y){
  const im=loadArt(load,asset(theme,'tree'));if(!im||!(im.naturalWidth>0&&im.naturalHeight>0))return false;
  const scale=Math.min(48/im.naturalWidth,58/im.naturalHeight),w=Math.max(1,Math.round(im.naturalWidth*scale)),h=Math.max(1,Math.round(im.naturalHeight*scale));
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
 root.CRITTERS_TOWN_ART=Object.freeze({themes,asset,facadeAsset,facadeRect,drawFacade,drawDoor,drawTree,groundMaterial});
})(window);
