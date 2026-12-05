import {readChunk,CHUNK,SOURCE_SHA} from './codec.mjs';
export const TILE_CHUNK=32;
const own=(o,k)=>Object.hasOwn(o,k);
const clone=o=>JSON.parse(JSON.stringify(o));
class LRU{
 constructor(limit){if(!Number.isInteger(limit)||limit<1||limit>256)throw Error('Invalid cache limit');this.limit=limit;this.data=new Map();this.hits=0;this.misses=0;this.evictions=0}
 get(key,load){if(this.data.has(key)){const v=this.data.get(key);this.data.delete(key);this.data.set(key,v);this.hits++;return v}this.misses++;const v=load();this.data.set(key,v);if(this.data.size>this.limit){this.data.delete(this.data.keys().next().value);this.evictions++}return v}
 clear(){this.data.clear()}
 stats(){return {size:this.data.size,limit:this.limit,hits:this.hits,misses:this.misses,evictions:this.evictions}}
}
export class HoshinoWorld{
 constructor(pack,{tileCache=48,sourceCache=24}={}){
  if(pack?.format!=='critters-hoshino-runtime'||pack.version!==1||pack.chunkSize!==CHUNK||pack.source?.sha256!==SOURCE_SHA||pack.header?.tileScale!==25||pack.maps?.[pack.region]?.meta?.w!==200||pack.maps[pack.region].meta.h!==200)throw Error('Expected Phase 10.2 Hoshino runtime pack');
  this.pack=pack;this.tiles=new LRU(tileCache);this.sources=new LRU(sourceCache);this.palette=pack.dictionaries.terrain.slice();this.terrainIds=new Map(this.palette.map((v,i)=>[v,i]));if(this.palette.length>65536)throw Error('Terrain palette too large');
 }
 map(id){return own(this.pack.maps,id)?this.pack.maps[id]:null}
 dimensions(id){const m=this.map(id);if(!m)return null;const scale=id===this.pack.region?this.pack.header.tileScale:1;return {w:m.meta.w*scale,h:m.meta.h*scale,scale}}
 authoredToWorld(id,x,y){const d=this.dimensions(id);if(!d||!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=d.w/d.scale||y>=d.h/d.scale)return null;return {x:x*d.scale+Math.floor(d.scale/2),y:y*d.scale+Math.floor(d.scale/2)}}
 worldToAuthored(id,x,y){const d=this.dimensions(id);if(!d||!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=d.w||y>=d.h)return null;return {x:Math.floor(x/d.scale),y:Math.floor(y/d.scale),localX:x%d.scale,localY:y%d.scale}}
 sourceCell(id,x,y){const cx=Math.floor(x/CHUNK),cy=Math.floor(y/CHUNK);const c=this.sources.get(JSON.stringify([id,cx,cy]),()=>readChunk(this.pack,id,cx,cy));const i=(y%CHUNK)*c.w+x%CHUNK;const cell={terrain:c.terrain[i]};for(const [k,v] of Object.entries(c.overlays))if(own(v,i))cell[k]=v[i];return cell}
 chunk(id,cx,cy){const d=this.dimensions(id);if(!d||!Number.isInteger(cx)||!Number.isInteger(cy)||cx<0||cy<0||cx*TILE_CHUNK>=d.w||cy*TILE_CHUNK>=d.h)return null;
  return this.tiles.get(JSON.stringify([id,cx,cy]),()=>{const x=cx*TILE_CHUNK,y=cy*TILE_CHUNK,w=Math.min(TILE_CHUNK,d.w-x),h=Math.min(TILE_CHUNK,d.h-y),terrain=new Uint16Array(w*h),cells=new Map();
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){const ax=Math.floor((x+i)/d.scale),ay=Math.floor((y+j)/d.scale),k=ax+','+ay;if(!cells.has(k))cells.set(k,this.sourceCell(id,ax,ay));const v=this.terrainIds.get(cells.get(k).terrain);if(v===undefined)throw Error('Unknown terrain');terrain[j*w+i]=v}
   return {id,cx,cy,x,y,w,h,terrain};});
 }
 tile(id,x,y){const a=this.worldToAuthored(id,x,y);if(!a)return null;const c=this.chunk(id,Math.floor(x/TILE_CHUNK),Math.floor(y/TILE_CHUNK));return {...clone(this.sourceCell(id,a.x,a.y)),terrain:this.palette[c.terrain[(y-c.y)*c.w+x-c.x]],authored:a}}
 anchors(id){const m=this.map(id);if(!m)return null;const center=p=>this.authoredToWorld(id,p.x,p.y);const records=(items)=>items.map(p=>({...clone(p),world:center(p)}));const places=records(m.places).map((p,i)=>({...p,detailId:id===this.pack.region?this.pack.details[p.id]??null:m.interiors[i]??null}));const portals=(m.meta.portalLinks||[]).map(p=>{const find=q=>places.find(v=>v.x===q.x&&v.y===q.y&&v.type==='cave');const a=find(p.a),b=find(p.b);return {...clone(p),worldA:center(p.a),worldB:center(p.b),detailId:a?.detailId||b?.detailId||null}});return {places,routes:(m.meta.routes||[]).map(r=>({...clone(r),worldPoints:r.points.map(center)})),gates:records(m.meta.gates||[]),npcs:records(m.meta.npcs||[]),interactive:records(m.meta.interactive||[]),portals}}
 stats(){return {tiles:this.tiles.stats(),source:this.sources.stats()}}
 clear(){this.tiles.clear();this.sources.clear()}
}
