/* Phase 11.28.8: bounded, original-atlas-only decoration motion. */
(function(root){
 'use strict';
 const kinds=Object.freeze({"flower-cluster":"plant","wildflower-grass":"plant","fern-cluster":"plant","leafy-shrub":"plant","cattails":"plant","flower-planter":"planter","stone-flower-planter":"planter","basalt-planter":"planter","civic-banner":"banner","fountain":"water","stone-lantern":"lantern"});
 function hash(x,y){let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263);return Math.imul(h^(h>>>13),1274126177)>>>0}
 function pose(id,x,y,now,still,dark){const kind=kinds[id];if(still||!kind||!Number.isFinite(now)||kind==='lantern'&&!dark)return 0;const h=hash(x,y);if(kind==='plant'&&h%3===0)return 0;const ms=kind==='water'?170:kind==='lantern'?280:kind==='banner'?210:260;return ((Math.floor(now/ms)+(h>>>8)%8)%8+8)%8}
 function pixels(src,w,h,kind,phase){
 const out=new Uint8ClampedArray(src);
 if(!phase)return out;
 const wave=[0,1,2,1,0,-1,-2,-1][phase];
 if(kind==='plant'||kind==='planter'){
  const fixed=kind==='planter'?Math.floor(h*.49):Math.max(1,h-5);
  for(let y=0;y<fixed;y++){
   let l=0,r=w-1;while(l<w&&!src[(y*w+l)*4+3])l++;while(r>=l&&!src[(y*w+r)*4+3])r--;if(l>r)continue;
   const d=Math.max(-l,Math.min(w-1-r,Math.round(wave*(fixed-y)/fixed)));
   if(!d)continue;
   const a=y*w*4;out.fill(0,a,a+w*4);out.set(src.subarray(a+l*4,a+(r+1)*4),a+(l+d)*4);
  }
 }else{
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=(y*w+x)*4,r=src[i],g=src[i+1],b=src[i+2];if(!src[i+3])continue;
   const water=kind==='water'&&g>r+10&&b>r+8&&g>80;
   const cloth=kind==='banner'&&x>w*.19&&x<w*.82&&y>h*.14&&y<h*.70&&g>r+8&&b>r+5;
   const glow=kind==='lantern'&&x>w*.30&&x<w*.70&&y>h*.29&&y<h*.57&&r>155&&g>90&&r>g+12&&g>b+12;
   if(!water&&!cloth&&!glow)continue;
   const d=glow?[0,7,13,5,10,2,9,4][phase]:[0,5,10,5,0,-5,-10,-5][(phase+Math.floor(y/3)+Math.floor(x/5))%8];
   out[i]=r+d;out[i+1]=g+d;out[i+2]=b+(glow?Math.round(d*.35):d);
  }
 }
 return out;
}
 function frameController(){let budget=0,ox=0,oy=0,now=0,still=true,dark=false;return {begin(x,y,time,reduced,night){ox=x;oy=y;now=time;still=reduced;dark=night;budget=40},take(id,sx,sy,size){if(budget<=0||!size)return 0;const phase=pose(id,Math.round((sx+ox)/size),Math.round((sy+oy)/size),now,still,dark);if(phase)budget--;return phase}}}
 function sourceFrame(root,cache,id,im,rect,phase){
 if(!phase||!root.document?.createElement)return null;
 const key=id+':'+phase;if(cache.has(key))return cache.get(key);
 let canvas=null;
 try{
  const [x,y,w,h]=rect;canvas=root.document.createElement('canvas');canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Canvas unavailable');
  ctx.imageSmoothingEnabled=false;ctx.drawImage(im,x,y,w,h,0,0,w,h);
  const data=ctx.getImageData(0,0,w,h);data.data.set(pixels(data.data,w,h,kinds[id],phase));ctx.putImageData(data,0,0);
 }catch(_){canvas=null}
 cache.set(key,canvas);return canvas;
}
 const api=Object.freeze({kinds,pose,pixels,frameController,sourceFrame});
 if(typeof module==='object'&&module.exports)module.exports=api;
 root.CRITTERS_DECOR_MOTION=api;
})(typeof globalThis!=='undefined'?globalThis:this);
