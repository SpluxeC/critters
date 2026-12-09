/* Phase 11.24.6: Emerald-derived horizontal tile coverage; portrait extends vertical view. */
(function(root){
'use strict';
const TILE=32,HORIZONTAL_TILES=15,MIN_VERTICAL_TILES=10;
function viewport(width,height){
 width=Math.max(1,Number(width)||1);height=Math.max(1,Number(height)||1);
 const zoom=Math.min(width/(TILE*HORIZONTAL_TILES),height/(TILE*MIN_VERTICAL_TILES));
 return {width,height,zoom,vw:width/zoom,vh:height/zoom};
}
function centered(width,height,x,y){
 const q=viewport(width,height);
 return {...q,ox:Math.round((x*TILE+TILE/2-q.vw/2)*q.zoom)/q.zoom,oy:Math.round((y*TILE+TILE/2-q.vh/2)*q.zoom)/q.zoom};
}
function tileAt(q,rect,clientX,clientY){
 if(!q||!rect.width||!rect.height||clientX<rect.left||clientY<rect.top||clientX>=rect.left+rect.width||clientY>=rect.top+rect.height)return null;
 return {x:Math.floor((q.ox+(clientX-rect.left)*q.width/rect.width/q.zoom)/TILE),y:Math.floor((q.oy+(clientY-rect.top)*q.height/rect.height/q.zoom)/TILE)};
}
const api=Object.freeze({TILE,HORIZONTAL_TILES,MIN_VERTICAL_TILES,viewport,centered,tileAt});
if(typeof module==='object'&&module.exports)module.exports=api;else root.CRITTERS_WORLD_CAMERA=api;
})(typeof globalThis!=='undefined'?globalThis:this);
