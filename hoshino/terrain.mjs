// Phase 10.4: deterministic visual terrain only. Never writes to the world data.
import {TILE_CHUNK} from './world.mjs';
export const PIXELS=4;
export const ASSETS={grass:'assets/grass-plain.png',water:'assets/water-01.png',beach:'assets/sand-full.png',sand:'assets/sand-full.png',rice:'assets/rice-gold-01.png',floor:'assets/floor-1.png',plaza:'assets/cobblestone.png'};
const colors={water:[56,117,148],volcanic:[111,66,53],mountain:[133,128,115],desert:[207,175,109],beach:[224,206,150],grass:[124,161,89],forest:[66,111,64],rock:[123,126,116],snow:[210,226,229],rice:[155,168,75],swamp:[103,127,77],wall:[80,82,85],floor:[194,180,151],door:[172,120,76],yard:[149,169,108],road:[184,164,128],plaza:[194,190,176],counter:[121,88,68],cavewall:[72,68,65],cavefloor:[146,130,111],sand:[220,198,143],void:[20,27,26]};
const soft=new Set(['volcanic','mountain','desert','beach','grass','forest','rock','snow','rice','swamp','yard','sand']);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function hash(x,y){let n=Math.imul(x,374761393)^Math.imul(y,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295}
function mix(a,b,t){return a+(b-a)*t}
function noise(x,y,scale){const a=x/scale,b=y/scale,i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j;return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)}
function color(type,px,py,textures){const base=colors[type]||colors.void;let shade=(noise(px,py,21)-.5)*13+(noise(px,py,5)-.5)*7+(hash(px,py)-.5)*5;
 if(type==='water')shade+=(Math.sin(px*.16+Math.sin(py*.08)*2+py*.48)>.91?11:0);
 if(type==='rice')shade+=(Math.sin(px*.73+py*.09)>.65?10:-3);
 if(type==='forest')shade+=(noise(px,py,9)>.64?-12:3);
 if(type==='snow')shade*=.55;
 const tex=textures[type];let delta=0;if(tex){const u=((px%tex.w)+tex.w)%tex.w,v=((py%tex.h)+tex.h)%tex.h,k=(v*tex.w+u)*4;delta=clamp((tex.data[k]+tex.data[k+1]+tex.data[k+2])/3-tex.mean,-50,50)*.30*(tex.data[k+3]/255)}
 return base.map(v=>v+shade+delta);
}
// Global pixel coordinates and a one-tile halo make output independent of chunk boundaries.
export function raster(world,id,x0,y0,w,h,textures={}){
 const d=world.dimensions(id);if(!d||!Number.isInteger(x0)||!Number.isInteger(y0)||!Number.isInteger(w)||!Number.isInteger(h)||x0<0||y0<0||w<1||h<1||x0+w>d.w||y0+h>d.h)throw Error('Invalid raster bounds');
 const stride=w+2,halo=new Array(stride*(h+2)),chunks=new Map();
 for(let y=-1;y<=h;y++)for(let x=-1;x<=w;x++){const wx=x0+x,wy=y0+y;let type=null;if(wx>=0&&wy>=0&&wx<d.w&&wy<d.h){const cx=Math.floor(wx/TILE_CHUNK),cy=Math.floor(wy/TILE_CHUNK),k=cx+','+cy;if(!chunks.has(k))chunks.set(k,world.chunk(id,cx,cy));const c=chunks.get(k);type=world.palette[c.terrain[(wy-c.y)*c.w+wx-c.x]]}halo[(y+1)*stride+x+1]=type}
 const width=w*PIXELS,height=h*PIXELS,data=new Uint8ClampedArray(width*height*4);
 for(let py=0;py<height;py++)for(let px=0;px<width;px++){const tx=Math.floor(px/PIXELS),ty=Math.floor(py/PIXELS),k=(ty+1)*stride+tx+1,type=halo[k],fx=(px%PIXELS+.5)/PIXELS,fy=(py%PIXELS+.5)/PIXELS,gx=x0*PIXELS+px,gy=y0*PIXELS+py;let rgb=color(type,gx,gy,textures);
  const sides=[[halo[k-1],fx],[halo[k+1],1-fx],[halo[k-stride],fy],[halo[k+stride],1-fy]];
  if(soft.has(type)){let total=1,acc=rgb.slice();for(const [neighbor,dist] of sides)if(soft.has(neighbor)&&neighbor!==type){const t=Math.max(0,.56-dist+(noise(gx,gy,9)-.5)*.15)*1.4;if(t>0){const c=color(neighbor,gx,gy,textures);for(let i=0;i<3;i++)acc[i]+=c[i]*t;total+=t}}rgb=acc.map(v=>v/total)}
  if(type==='water'){let distance=1.5;for(const [neighbor,dist] of sides)if(neighbor&&neighbor!=='water'&&neighbor!=='void')distance=Math.min(distance,dist);for(const [dx,dy] of [[-1,-1],[1,-1],[-1,1],[1,1]]){const n=halo[k+dy*stride+dx];if(n&&n!=='water'&&n!=='void')distance=Math.min(distance,Math.hypot(dx<0?fx:1-fx,dy<0?fy:1-fy))}const shore=clamp((1-distance)*.72,0,.72);rgb=rgb.map((v,i)=>mix(v,[107,169,173][i],shore));if(distance<.24+(noise(gx,gy,10)-.5)*.13)rgb=rgb.map((v,i)=>mix(v,[210,232,216][i],.73))}
  const o=(py*width+px)*4;data[o]=rgb[0];data[o+1]=rgb[1];data[o+2]=rgb[2];data[o+3]=255;
 }return {width,height,data};
}
export async function loadTerrainTextures(resolve=path=>new URL('../'+path,import.meta.url).href){const textures={},failed=[];await Promise.all(Object.entries(ASSETS).map(async([type,path])=>{try{const image=new Image();image.src=resolve(path);await image.decode();const c=document.createElement('canvas');c.width=c.height=16;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;ctx.drawImage(image,0,0,16,16);const {data}=ctx.getImageData(0,0,16,16);let sum=0,count=0;for(let i=0;i<data.length;i+=4)if(data[i+3]){sum+=(data[i]+data[i+1]+data[i+2])/3;count++}if(!count)throw Error('Empty texture');textures[type]={w:16,h:16,data,mean:sum/count}}catch{failed.push(type)}}));return {textures,failed}}
export class TerrainRenderer{
 constructor(world,{limit=128,textures={}}={}){if(!Number.isInteger(limit)||limit<1||limit>128)throw Error('Invalid raster cache limit');this.world=world;this.limit=limit;this.textures=textures;this.cache=new Map();this.hits=0;this.misses=0}
 clear(){this.cache.clear()}
 setTextures(textures){this.textures=textures;this.clear()}
 surface(id,cx,cy){const key=JSON.stringify([id,cx,cy]);if(this.cache.has(key)){const v=this.cache.get(key);this.cache.delete(key);this.cache.set(key,v);this.hits++;return v}const c=this.world.chunk(id,cx,cy);if(!c)return null;this.misses++;const p=raster(this.world,id,c.x,c.y,c.w,c.h,this.textures),canvas=document.createElement('canvas');canvas.width=p.width;canvas.height=p.height;canvas.getContext('2d').putImageData(new ImageData(p.data,p.width,p.height),0,0);const v={x:c.x,y:c.y,w:c.w,h:c.h,canvas};this.cache.set(key,v);if(this.cache.size>this.limit)this.cache.delete(this.cache.keys().next().value);return v}
 draw(ctx,id,x,y,zoom,width,height){const d=this.world.dimensions(id);if(!d)return;ctx.imageSmoothingEnabled=false;const right=Math.min(d.w,Math.ceil(x+width/zoom)),bottom=Math.min(d.h,Math.ceil(y+height/zoom));for(let cy=Math.floor(y/TILE_CHUNK);cy<Math.ceil(bottom/TILE_CHUNK);cy++)for(let cx=Math.floor(x/TILE_CHUNK);cx<Math.ceil(right/TILE_CHUNK);cx++){const c=this.surface(id,cx,cy);if(!c)continue;const l=Math.round((c.x-x)*zoom),t=Math.round((c.y-y)*zoom),r=Math.round((c.x+c.w-x)*zoom),b=Math.round((c.y+c.h-y)*zoom);ctx.drawImage(c.canvas,l,t,r-l,b-t)}}
 stats(){return {size:this.cache.size,limit:this.limit,hits:this.hits,misses:this.misses,assetTextures:Object.keys(this.textures).length}}
}
