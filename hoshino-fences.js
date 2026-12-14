/* Phase 11.28.F — asset-backed modular cardinal fences. */
(function fenceModule(root){
 'use strict';
 const STYLES=Object.freeze({brown:'assets/hoshino-fences/brown.png',white:'assets/hoshino-fences/white.png'});
 const MASKS=Object.freeze({1:'end-n',2:'end-e',3:'corner-ne',4:'end-s',5:'straight-ns',6:'corner-es',7:'tee-nes',8:'end-w',9:'corner-wn',10:'straight-ew',11:'tee-new',12:'corner-sw',13:'tee-nsw',14:'tee-esw',15:'cross'});
 const GATES=Object.freeze(['horizontal-closed','horizontal-open','vertical-closed','vertical-open']);
 const images={};
 function styleForCosmetic(id){return id==='style-32'?'white':'brown';}
 function styleForArea(area){return area==='village'?'white':'brown';}
 function preload(){
  if(typeof root.Image!=='function')return;
  for(const [style,path] of Object.entries(STYLES))if(!images[style]){
   const im=new root.Image();images[style]=im;im.src=path+'?v=1';
  }
 }
 function ready(style){const im=images[style];return !!(im&&im.complete&&im.naturalWidth===48&&im.naturalHeight===36);}
 async function load(){preload();const styles=Object.keys(STYLES);if(styles.some(s=>!images[s]))return false;await Promise.all(styles.map(s=>{const im=images[s];if(im.complete)return Promise.resolve();return new Promise(resolve=>{im.addEventListener('load',resolve,{once:true});im.addEventListener('error',resolve,{once:true});});}));return styles.every(ready);}
 // All destinations fit a single 32-unit tile. Adjacent half spans use consecutive
 // source pixels, with a common anchor and one shared center post per normal node.
 // North/south uses separately sourced side-view art, never a rotated front view.
 function commands(mask,gate=null){
  if(!Number.isInteger(mask)||mask<0||mask>15)throw new RangeError('Invalid cardinal mask');
  if(gate!==null&&!GATES.includes(gate))throw new RangeError('Invalid gate variant');
  if(gate==='horizontal-closed')return [[31,0,16,14,3,7,26,20],[0,0,8,19,0,3,10,28],[0,0,8,19,22,3,10,28]];
  if(gate==='horizontal-open')return [[0,20,13,13,0,8,14,19],[0,0,8,19,0,3,10,28],[0,0,8,19,22,3,10,28]];
  if(gate==='vertical-closed')return [[14,20,7,16,10,0,12,32],[0,0,8,19,10,0,12,17],[0,0,8,19,10,15,12,17]];
  if(gate==='vertical-open')return [[22,20,13,16,18,1,14,23],[0,0,8,19,10,0,12,17],[0,0,8,19,10,15,12,17]];
  const out=[];
  if(mask&1)out.push([24,8,7,8,10,0,12,16]);
  if(mask&2)out.push([8,0,8,12,16,7,16,18]);
  if(mask&4)out.push([24,0,7,8,10,16,12,16]);
  if(mask&8)out.push([16,0,8,12,0,7,16,18]);
  out.push([0,0,8,19,10,2,12,28]);
  return out;
 }
 function maskAt(x,y,contains){
  return [[0,-1],[1,0],[0,1],[-1,0]].reduce((m,[dx,dy],i)=>m|(contains(x+dx,y+dy)?1<<i:0),0);
 }
 const plans=Array.from({length:16},(_,i)=>commands(i));
 const gatePlans=Object.fromEntries(GATES.map(k=>[k,commands(0,k)]));
 function draw(ctx,x,y,size,style,mask,gate=null){
  if(!ready(style)||!Number.isInteger(mask)||mask<0||mask>15||!Number.isFinite(size)||size<=0||gate!==null&&!GATES.includes(gate))return false;
  const scale=size/32,im=images[style],plan=gate===null?plans[mask]:gatePlans[gate];
  ctx.save();ctx.imageSmoothingEnabled=false;
  for(const [sx,sy,sw,sh,dx,dy,dw,dh] of plan)ctx.drawImage(im,sx,sy,sw,sh,x+dx*scale,y+dy*scale,dw*scale,dh*scale);
  ctx.restore();return true;
 }
 const api=Object.freeze({STYLES,MASKS,GATES,commands,maskAt,styleForArea,styleForCosmetic,preload,load,ready,draw});
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 root.HoshinoFences=api;preload();
})(typeof globalThis!=='undefined'?globalThis:this);
