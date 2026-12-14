'use strict';
const el=id=>document.getElementById(id), canvas=el('map'),ctx=canvas.getContext('2d');
const colors={grass:'#83a66c',forest:'#426845',water:'#4b8ba7',beach:'#d1bc83',mountain:'#827c76',rock:'#77766b',volcanic:'#8a6055',desert:'#c8aa72',snow:'#dde6e8',rice:'#a5b365',swamp:'#667d69',path:'#c6ad81',road:'#b6aa92',plaza:'#c5c3ae',bridge:'#a68b61',yard:'#92ac71',wood:'#b28a65',stone:'#a7a39a',wall:'#4b5553',door:'#d1a071',floor:'#9b998b',sand:'#d7c18c',cavefloor:'#847c6f',cavewall:'#4e4b4b'};
const cam={x:0,y:0,z:1};let api,meta,overview,proof,drag,queued=false;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
function resize(){const r=canvas.getBoundingClientRect();canvas.width=Math.max(1,Math.round(r.width));canvas.height=Math.max(1,Math.round(r.height));schedule()}
function limit(){cam.x=clamp(cam.x,Math.min(0,(meta.width-canvas.width/cam.z)/2),Math.max(0,meta.width-canvas.width/cam.z));cam.y=clamp(cam.y,Math.min(0,(meta.height-canvas.height/cam.z)/2),Math.max(0,meta.height-canvas.height/cam.z))}
function fit(){if(!meta)return;cam.z=Math.min(canvas.width/meta.width,canvas.height/meta.height);cam.x=(meta.width-canvas.width/cam.z)/2;cam.y=(meta.height-canvas.height/cam.z)/2;schedule()}
function schedule(){if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;try{draw()}catch(e){el('status').textContent=e.message}})}}
function draw(){
 if(!api)return;ctx.fillStyle='#142c34';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.imageSmoothingEnabled=false;
 if(cam.z<.7){
  ctx.drawImage(overview,-cam.x*cam.z,-cam.y*cam.z,meta.width*cam.z,meta.height*cam.z);
  for(const c of meta.charts){ctx.strokeStyle='#ecdf9c';ctx.lineWidth=1;ctx.strokeRect((c.x-cam.x)*cam.z,(c.y-cam.y)*cam.z,c.w*cam.z,c.h*cam.z)}
 }else{
  const x=Math.max(0,Math.floor(cam.x)),y=Math.max(0,Math.floor(cam.y)),w=Math.min(meta.width-x,Math.ceil(canvas.width/cam.z)+2),h=Math.min(meta.height-y,Math.ceil(canvas.height/cam.z)+2);
  if(w>0&&h>0){let step=1;while(Math.ceil(w/step)*Math.ceil(h/step)>45000)step++;const tiles=api.sampleWindow(x,y,w,h,step);let i=0;
   for(let yy=y;yy<y+h;yy+=step)for(let xx=x;xx<x+w;xx+=step){ctx.fillStyle=colors[tiles[i++]]||'#4b5952';ctx.fillRect(Math.floor((xx-cam.x)*cam.z),Math.floor((yy-cam.y)*cam.z),Math.ceil(step*cam.z),Math.ceil(step*cam.z))}
  }
 }
 el('status').textContent='Read-only · '+cam.z.toFixed(2)+' px/tile';
}
canvas.addEventListener('wheel',e=>{if(!meta)return;e.preventDefault();const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,wx=cam.x+x/cam.z,wy=cam.y+y/cam.z;cam.z=clamp(cam.z*Math.exp(-e.deltaY*.0015),Math.min(canvas.width/meta.width,canvas.height/meta.height),48);cam.x=wx-x/cam.z;cam.y=wy-y/cam.z;limit();schedule()},{passive:false});
canvas.addEventListener('pointerdown',e=>{if(!meta||e.button!==0)return;canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,cx:cam.x,cy:cam.y,moved:false,id:e.pointerId}});
canvas.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.moved ||= Math.hypot(dx,dy)>3;cam.x=drag.cx-dx/cam.z;cam.y=drag.cy-dy/cam.z;limit();schedule()});
canvas.addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.id)return;if(!drag.moved){const r=canvas.getBoundingClientRect(),x=Math.floor(cam.x+(e.clientX-r.left)/cam.z),y=Math.floor(cam.y+(e.clientY-r.top)/cam.z);el('tile').textContent=JSON.stringify({world:{x,y},sample:api.sample(x,y)},null,2)}drag=null});
canvas.addEventListener('pointercancel',()=>drag=null);
el('fit').onclick=fit;el('locations').onchange=()=>{const c=meta.charts.find(c=>c.id===el('locations').value);if(!c)return fit();cam.z=Math.min(32,canvas.width/(c.w+8),canvas.height/(c.h+8));cam.x=c.x+c.w/2-canvas.width/cam.z/2;cam.y=c.y+c.h/2-canvas.height/cam.z/2;limit();schedule()};
el('export').onclick=()=>{const blob=new Blob([JSON.stringify(proof.patch,null,2)+'\n'],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='hoshino-empty-editor-patch.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
new ResizeObserver(resize).observe(canvas);
async function start(){
 try{
  const frame=el('runtime');if(!frame.contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY)await new Promise((resolve,reject)=>{let attempts=0;const timer=setInterval(()=>{if(frame.contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY){clearInterval(timer);resolve()}else if(++attempts>=300){clearInterval(timer);reject(Error('Native loader did not initialize'))}},100)});
  if(!frame.contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY)throw Error('Native loader bridge unavailable');
  api=await frame.contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY;meta=api.metadata();
  const o=api.overview();overview=document.createElement('canvas');overview.width=o.w;overview.height=o.h;const g=overview.getContext('2d');o.tiles.forEach((t,i)=>{g.fillStyle=colors[t]||'#4b5952';g.fillRect(i%o.w,Math.floor(i/o.w),1,1)});
  for(const c of meta.charts){const option=document.createElement('option');option.value=c.id;option.textContent=c.name;el('locations').append(option)}
  const registry=api.assetRegistry();el('stats').textContent=JSON.stringify({world:[meta.width,meta.height],logicalTilePixels:meta.tilePixels,charts:meta.charts.length,maps:meta.maps.length,connectors:meta.connectors,seams:meta.seams,legacyAssetPaths:registry.legacyPaths.length,legacyAnimationDefinitions:registry.legacyAnimations.length},null,2);
  el('fit').disabled=el('locations').disabled=false;resize();fit();
  const response=await fetch('/__editor/baseline');if(!response.ok)throw Error('Source baseline unavailable');proof=await response.json();el('proof').textContent=JSON.stringify({byteExact:proof.byteExact,files:proof.manifest},null,2);el('export').disabled=!proof.byteExact;
 }catch(e){el('status').textContent='Error: '+e.message;el('proof').textContent=e.stack||String(e)}
}
start();
