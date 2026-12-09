/* Phase 11.24.7 — shared actor presentation geometry; no gameplay changes. */
(function(root){
'use strict';
const HEIGHT=40,WIDTH=32;
function bounds(x,y){return {x:x-WIDTH/2,y:y-HEIGHT,w:WIDTH,h:HEIGHT};}
function shadow(ctx,x,y,lift=0){const t=Math.max(0,Math.min(1,lift/18));ctx.save();ctx.fillStyle='rgba(31,40,29,'+(.23-.09*t)+')';ctx.beginPath();ctx.ellipse(x,y-2,9-2*t,3-t,0,0,Math.PI*2);ctx.fill();ctx.restore();}
function marker(ctx,x,y,kind='interact',offset=0){const top=Math.round(y-HEIGHT-14+offset),left=Math.round(x-5);ctx.save();ctx.fillStyle='#392f29';ctx.fillRect(left+2,top,6,12);ctx.fillRect(left,top+2,10,8);ctx.fillStyle=kind==='alert'?'#fff0b2':'#ffdf50';ctx.fillRect(left+3,top+1,4,10);ctx.fillRect(left+1,top+3,8,6);ctx.fillStyle='#62402b';ctx.fillRect(left+4,top+2,2,5);ctx.fillRect(left+4,top+8,2,2);ctx.restore();}
const api=Object.freeze({HEIGHT,WIDTH,bounds,shadow,marker});if(typeof module==='object'&&module.exports)module.exports=api;else root.CRITTERS_ACTOR_VISUALS=api;
})(typeof globalThis!=='undefined'?globalThis:this);
