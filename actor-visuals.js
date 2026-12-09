/* Phase 11.24.7 — shared actor presentation geometry; no gameplay changes. */
(function(root){
'use strict';
const HEIGHT=40,WIDTH=32;
function bounds(x,y){return {x:x-WIDTH/2,y:y-HEIGHT,w:WIDTH,h:HEIGHT};}
function shadow(ctx,x,y,lift=0){const t=Math.max(0,Math.min(1,lift/18));ctx.save();ctx.fillStyle='rgba(31,40,29,'+(.23-.09*t)+')';ctx.beginPath();ctx.ellipse(x,y-2,9-2*t,3-t,0,0,Math.PI*2);ctx.fill();ctx.restore();}
function marker(ctx,x,y,kind='interact',offset=0){const top=Math.round(y-HEIGHT-14+offset),left=Math.round(x-5);ctx.save();ctx.fillStyle='#392f29';ctx.fillRect(left+2,top,6,12);ctx.fillRect(left,top+2,10,8);ctx.fillStyle=kind==='alert'?'#fff0b2':'#ffdf50';ctx.fillRect(left+3,top+1,4,10);ctx.fillRect(left+1,top+3,8,6);ctx.fillStyle='#62402b';ctx.fillRect(left+4,top+2,2,5);ctx.fillRect(left+4,top+8,2,2);ctx.restore();}
// One distance-driven gait for all humanoid actors. A full stride spans two cells.
function gaitPhase(distance,moving,mode='walk'){
 if(!moving)return 0;
 const cycle=mode==='run'?1.5:2;
 return ((Math.floor((Number(distance)||0)/cycle*4)%4)+4)%4;
}
function motionSample(fromX,fromY,toX,toY,start,duration,now,distance=0){
 const t=Math.max(0,Math.min(1,(now-start)/Math.max(1,duration)));
 return {x:fromX+(toX-fromX)*t,y:fromY+(toY-fromY)*t,distance:distance+Math.hypot(toX-fromX,toY-fromY)*t,moving:t<1&&(fromX!==toX||fromY!==toY)};
}
function npcMotion(n,now){
 if(!n.walking||!Number.isFinite(n.fromX)||!Number.isFinite(n.fromY))return {x:n.x,y:n.y,distance:n.walkDistance||0,moving:false};
 return motionSample(n.fromX,n.fromY,n.x,n.y,n.walkStart,n.walkDuration||220,now,n.walkDistance||0);
}
const api=Object.freeze({HEIGHT,WIDTH,bounds,shadow,marker,gaitPhase,motionSample,npcMotion});if(typeof module==='object'&&module.exports)module.exports=api;else root.CRITTERS_ACTOR_VISUALS=api;
})(typeof globalThis!=='undefined'?globalThis:this);
