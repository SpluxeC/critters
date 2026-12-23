// Phase 11.30.5 — native 32px waterfront sprite composition.
// Art is presentation-only: no terrain, passability, encounter or save mutation.
(function(root){
'use strict';
const ATLAS='assets/hoshino-waterfront-art/v1/waterfront-atlas.png';
const CARDINALS=Object.freeze([[0,-1],[1,0],[0,1],[-1,0]]);
const CORNERS=Object.freeze([[-1,-1,3,0],[1,-1,0,1],[1,1,1,2],[-1,1,2,3]]);
const mod=(v,n)=>((v%n)+n)%n;
function valid(im){return !!im&&im.naturalWidth===128&&im.naturalHeight===256;}
function variant(x,y,salt=0){return (Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(salt,83492791))>>>0&1;}
function bankRow(kind){
 if(!kind||['water','bridge','road','path','seawall','seawall-access'].includes(kind))return null;
 if(['sand','beach','desert'].includes(kind))return 3;
 if(['rock','mountain','volcanic','cavewall'].includes(kind))return 4;
 if(kind==='snow')return 5;
 if(['wood','plaza','stone','wall','floor','counter','door','concrete','sidewalk','brick','cobblestone','sandstone-paving','seawall'].includes(kind))return 6;
 return 2;
}
function bankPlan(neighbor,x,y){
 const sides=CARDINALS.map(([dx,dy])=>bankRow(neighbor(dx,dy)));
 const edges=sides.flatMap((row,side)=>row===null?[]:[{row,col:variant(x,y,side),side,prev:sides[(side+3)%4]!==null,next:sides[(side+1)%4]!==null}]);
 const corners=CORNERS.flatMap(([dx,dy,a,b],side)=>{
  const row=bankRow(neighbor(dx,dy));return row!==null&&sides[a]===null&&sides[b]===null?[{row,col:2,side}]:[];
 });
 return {edges,corners};
}
function bridgePlan(neighbor){
 const sides=CARDINALS.map(([dx,dy])=>neighbor(dx,dy));
 const open=k=>!!k&&k!=='water',h=Number(open(sides[1]))+Number(open(sides[3])),v=Number(open(sides[0]))+Number(open(sides[2]));
 const hb=Number(sides[1]==='bridge')+Number(sides[3]==='bridge'),vb=Number(sides[0]==='bridge')+Number(sides[2]==='bridge');
 const col=hb&&vb?(hb===vb?2:hb>vb?0:1):hb?0:vb?1:h>v?0:v>h?1:0;
 return {col,edges:sides.flatMap((k,side)=>k==='water'?[side]:[])};
}
function reefPlan(neighbor,x,y){
 const sides=CARDINALS.map(([dx,dy])=>!neighbor(dx,dy));
 return {col:variant(x,y),edges:sides.flatMap((edge,side)=>edge?[{side,prev:sides[(side+3)%4],next:sides[(side+1)%4]}]:[]),
  corners:CORNERS.flatMap(([dx,dy,a,b],side)=>!neighbor(dx,dy)&&!sides[a]&&!sides[b]?[side]:[])};
}
function waterfallFrame(now,still=false){return still?0:mod(Math.floor(now/120),4);}
function blit(target,im,col,row,x,y,side=0,miter=null){
 target.save();target.imageSmoothingEnabled=false;
 target.translate(x+16,y+16);if(side)target.rotate(side*Math.PI/2);
 if(miter&&(miter.prev||miter.next)){
  // Adjacent bands meet at a diagonal instead of overpainting square corners.
  target.beginPath();target.moveTo(-16,-16);target.lineTo(16,-16);
  target.lineTo(16-(miter.next?8:0),-8);target.lineTo(-16+(miter.prev?8:0),-8);
  target.closePath();target.clip();
 }
 target.drawImage(im,col*32,row*32,32,32,-16,-16,32,32);target.restore();
}
function drawBank(target,im,x,y,wx,wy,neighbor){
 if(!valid(im))return false;
 const p=bankPlan(neighbor,wx,wy);
 for(const e of p.edges)blit(target,im,e.col,e.row,x,y,e.side,e);
 for(const c of p.corners)blit(target,im,c.col,c.row,x,y,c.side);
 return true;
}
function drawBridge(target,im,x,y,neighbor){
 if(!valid(im))return false;
 const p=bridgePlan(neighbor);blit(target,im,p.col,0,x,y);
 for(const side of p.edges)blit(target,im,side,1,x,y,side);
 return true;
}
function drawReef(target,im,x,y,wx,wy,neighbor){
 if(!valid(im))return false;
 const p=reefPlan(neighbor,wx,wy);blit(target,im,p.col,7,x,y);
 for(const e of p.edges)blit(target,im,2,7,x,y,e.side,e);
 for(const side of p.corners)blit(target,im,3,7,x,y,side);
 return true;
}
function drawWaterfall(target,im,x,y,side,now,still=false){
 if(!valid(im)||!Number.isInteger(side)||side<0||side>3)return false;
 blit(target,im,3,2+waterfallFrame(now,still),x,y,side);return true;
}
const MODULAR_ATLAS='assets/hoshino-waterfront-art/v2/modular-bridges.svg';
function modularSlot(s){if(s?.family!=='bridge')return null;const n=((s.width===5?6:0)+(s.bridgeAxis==='ns'?s.width:0)+s.lane)*5+['start','mid-a','mid-b','mid-c','end'].indexOf(s.part);return {x:n%10*64,y:Math.floor(n/10)*64}}
function drawModular(target,im,s,x,y){const r=modularSlot(s);if(!r||im?.naturalWidth!==640||im?.naturalHeight!==512)return false;target.drawImage(im,r.x,r.y,64,64,x,y,32,32);return true}
const SEAWALL_ATLAS='assets/hoshino-waterfront-art/v2/concrete-seawalls.svg',SEAWALL_IDS=Object.freeze(["build:seawall:straight:n","build:seawall:straight:e","build:seawall:straight:s","build:seawall:straight:w","build:seawall:outer:ne","build:seawall:inner:ne","build:seawall:outer:se","build:seawall:inner:se","build:seawall:outer:sw","build:seawall:inner:sw","build:seawall:outer:nw","build:seawall:inner:nw","build:seawall:cap:n:start","build:seawall:cap:n:end","build:seawall:cap:e:start","build:seawall:cap:e:end","build:seawall:cap:s:start","build:seawall:cap:s:end","build:seawall:cap:w:start","build:seawall:cap:w:end","build:seawall:stairs:n","build:seawall:stairs:e","build:seawall:stairs:s","build:seawall:stairs:w","build:seawall:lip:n","build:seawall:lip:e","build:seawall:lip:s","build:seawall:lip:w"]);
function seawallSlot(s){if(s?.family!=='seawall')return null;const i=SEAWALL_IDS.indexOf('build:seawall:'+s.wallKind+':'+s.waterSide+(s.end?':'+s.end:''));return i<0?null:{x:i%7*64,y:Math.floor(i/7)*64}}
function seawallArt(s,neighbor){if(s?.wallKind!=='straight')return s;const i=['n','e','s','w'].indexOf(s.waterSide),[dx,dy]=CARDINALS[(i+1)%4],a=neighbor(-dx,-dy),b=neighbor(dx,dy),connected=v=>v?.family==='seawall'&&(v.waterSide.includes(s.waterSide)||v.wallKind==='inner');if(connected(a)===connected(b))return s;return {...s,wallKind:'cap',end:connected(a)?'end':'start'}}
function drawSeawall(target,im,s,x,y,neighbor){const r=seawallSlot(seawallArt(s,neighbor));if(!r||im?.naturalWidth!==448||im?.naturalHeight!==256)return false;target.drawImage(im,r.x,r.y,64,64,x,y,32,32);return true}
root.CRITTERS_WATERFRONT_ART=Object.freeze({SEAWALL_ATLAS,SEAWALL_IDS,seawallSlot,seawallArt,drawSeawall,MODULAR_ATLAS,modularSlot,drawModular,ATLAS,valid,variant,bankRow,bankPlan,bridgePlan,reefPlan,waterfallFrame,drawBank,drawBridge,drawReef,drawWaterfall});
})(typeof window!=='undefined'?window:globalThis);
