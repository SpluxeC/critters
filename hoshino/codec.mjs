// Hoshino Phase 10.2 — lossless blueprint codec, browser/Node compatible.
export const SOURCE_SHA='6ef529d7fc4ac997c3e41a4f79a9a63e6eac825f58505c13dbe31a2fba1745f2';
export const SOURCE_BYTES=5508096;
export const REGISTRY_BLOB='b66c4ca72501a527905a26a3cab93b04760f95f7';
export const CHUNK=16;
const LAYERS=['encounters','elevation','restrictions','encounterConfig','progressionZones'];
const own=(o,k)=>Object.hasOwn(o,k);
const check=(ok,msg)=>{if(!ok)throw new Error(msg)};
const copy=o=>JSON.parse(JSON.stringify(o));
function intern(values,index,value){const key=JSON.stringify(value);if(!index.has(key)){index.set(key,values.length);values.push(copy(value))}return index.get(key)}
export async function sourceDigest(bytes){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('')}
export async function readSource(bytes){check(bytes.byteLength===SOURCE_BYTES,'Incorrect source length');check(await sourceDigest(bytes)===SOURCE_SHA,'Incorrect source checksum');return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))}
export function encode(project,registry){
 check(project.format==='critters-region-blueprint'&&project.version===4&&project.name==='Hoshino'&&project.tileScale===25,'Wrong blueprint');
 check(project.region.w===200&&project.region.h===200&&project.region.routes.length===66,'Unexpected region');
 const names=new Map(), ids=new Map();
 for(const s of registry.species){check(typeof s.speciesId==='string'&&!ids.has(s.speciesId),'Duplicate species ID');ids.set(s.speciesId,s);const a=names.get(s.name)||[];a.push(s);names.set(s.name,a)}
 const resolve=n=>{const matches=names.get(n)||[];return matches.length===1?matches[0]:null};
 const dictionaries={},indices={};for(const k of ['terrain',...LAYERS]){dictionaries[k]=[];indices[k]=new Map()}
 const add=(k,v)=>intern(dictionaries[k],indices[k],v);
 const maps=Object.create(null),details=Object.create(null), encounterSpecies=Object.create(null),teamBindings=[],deferredTeams=[];
 const summary={maps:0,cells:0,chunks:0,configuredEncounterCells:0};
 const {region,details:sourceDetails,...header}=project;
 function visit(m,id){
  check(!own(maps,id),'Duplicate map '+id);check(Number.isInteger(m.w)&&Number.isInteger(m.h)&&m.w>0&&m.h>0&&m.terrain.length===m.w*m.h,'Bad map '+id);
  const {terrain,places,...rest}=m;const meta=copy(rest);const layers=LAYERS.filter(k=>own(m,k));for(const k of layers)delete meta[k];
  const chunks=Object.create(null),interiors=Object.create(null);const rec={meta,places:[],interiors,layers,chunks};maps[id]=rec;
  summary.maps++;summary.cells+=terrain.length;
  for(let cy=0;cy<Math.ceil(m.h/CHUNK);cy++)for(let cx=0;cx<Math.ceil(m.w/CHUNK);cx++){
   const w=Math.min(CHUNK,m.w-cx*CHUNK),h=Math.min(CHUNK,m.h-cy*CHUNK),runs=[];
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=add('terrain',terrain[(cy*CHUNK+y)*m.w+cx*CHUNK+x]);if(runs.length&&runs[runs.length-2]===v)runs[runs.length-1]++;else runs.push(v,1)}
   chunks[cx+','+cy]={w,h,terrain:runs,overlays:{}};summary.chunks++;
  }
  for(const k of layers)for(const [key,value] of Object.entries(m[k])){
   const [x,y]=key.split(',').map(Number);check(key===x+','+y&&Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<m.w&&y<m.h,'Bad overlay '+id+' '+key);
   const c=chunks[Math.floor(x/CHUNK)+','+Math.floor(y/CHUNK)];(c.overlays[k]??=[]).push((y%CHUNK)*c.w+x%CHUNK,add(k,value));
   if(k==='encounterConfig'){summary.configuredEncounterCells++;for(const e of value.entries){const s=resolve(e.species);check(s,'Unresolved encounter species '+e.species);check(!s.starterFamily&&!['Dragon','Primordial','Beast'].some(t=>s.types.includes(t)),'Reserved encounter '+e.species);check(Number.isInteger(e.min)&&Number.isInteger(e.max)&&e.min>=1&&e.max<=100&&e.min<=e.max&&e.weight>0,'Bad encounter bounds');encounterSpecies[e.species]=s.speciesId}}
  }
  for(const [i,p] of places.entries()){const {interior,...record}=p;rec.places.push(copy(record));if(interior){const child=id+'/interior/'+encodeURIComponent(p.id);interiors[i]=child;visit(interior,child)}}
  for(const n of m.npcs){if(!n.team)continue;const slots=n.team.split(';').map(t=>t.trim().match(/^(.+) Lv\. (\d+)$/));const team=slots.map(v=>{const s=v&&resolve(v[1]);return s&&+v[2]>=1&&+v[2]<=100?{speciesId:s.speciesId,level:+v[2]}:null});if(team.every(Boolean))teamBindings.push({map:id,npc:n.id,team});else deferredTeams.push({map:id,npc:n.id,name:n.name,source:n.team})}
 }
 visit(region,'region');for(const [key,m] of Object.entries(sourceDetails)){const id='detail/'+encodeURIComponent(key);details[key]=id;visit(m,id)}
 check(summary.maps===137&&summary.configuredEncounterCells===6193,'Unexpected map/encounter count');
 const expected=[['Drakoryn','legendaryDrakoryn','cr-209-drakoryn',36,40],['Eonolith','legendaryEonolith','cr-101-eonolith',157,30],['Feralune','legendaryFeralune','cr-153-feralune',169,103]];
 const legends=region.npcs.filter(n=>n.type.startsWith('legendary'));check(legends.length===3,'Legendary count');
 for(const [name,type,speciesId,x,y] of expected){const n=legends.find(n=>n.type===type);check(n&&n.x===x&&n.y===y&&n.team===name+' Lv. 70'&&resolve(name)?.speciesId===speciesId,'Legendary mismatch '+name)}
 return {format:'critters-hoshino-runtime',version:1,source:{sha256:SOURCE_SHA,bytes:SOURCE_BYTES,registryBlob:REGISTRY_BLOB},chunkSize:CHUNK,header:copy(header),region:'region',details,maps,dictionaries,bindings:{encounterSpecies,teamBindings,deferredTeams},summary};
}
export function readChunk(pack,id,cx,cy){check(pack.format==='critters-hoshino-runtime'&&pack.version===1&&pack.chunkSize===CHUNK,'Unsupported runtime data');const m=pack.maps[id];const c=m?.chunks[cx+','+cy];if(!c)return null;const terrain=[];for(let i=0;i<c.terrain.length;i+=2){const v=pack.dictionaries.terrain[c.terrain[i]],n=c.terrain[i+1];check(typeof v==='string'&&Number.isInteger(n)&&n>0&&terrain.length+n<=c.w*c.h,'Invalid terrain run');for(let j=0;j<n;j++)terrain.push(v)}check(terrain.length===c.w*c.h,'Truncated chunk');const overlays={};for(const [k,a] of Object.entries(c.overlays)){const cells=overlays[k]=Object.create(null);for(let i=0;i<a.length;i+=2){check(Number.isInteger(a[i])&&a[i]>=0&&a[i]<terrain.length&&own(pack.dictionaries[k],a[i+1]),'Invalid overlay reference');cells[a[i]]=copy(pack.dictionaries[k][a[i+1]])}}return {w:c.w,h:c.h,terrain,overlays}}
export function readCell(pack,id,x,y){const m=pack.maps[id];if(!m||!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=m.meta.w||y>=m.meta.h)return null;const c=readChunk(pack,id,Math.floor(x/CHUNK),Math.floor(y/CHUNK));const i=(y%CHUNK)*c.w+x%CHUNK;const cell={terrain:c.terrain[i]};for(const k of m.layers)if(own(c.overlays[k]||{},i))cell[k]=c.overlays[k][i];return cell}
export function decode(pack){function visit(id){const r=pack.maps[id],m=copy(r.meta);m.terrain=new Array(m.w*m.h);m.places=copy(r.places);for(const k of r.layers)m[k]={};for(const key of Object.keys(r.chunks)){const [cx,cy]=key.split(',').map(Number),c=readChunk(pack,id,cx,cy);for(let i=0;i<c.terrain.length;i++){const x=cx*CHUNK+i%c.w,y=cy*CHUNK+Math.floor(i/c.w);m.terrain[y*m.w+x]=c.terrain[i];for(const [k,a] of Object.entries(c.overlays))if(own(a,i))m[k][x+','+y]=a[i]}}for(const [i,child] of Object.entries(r.interiors))m.places[i].interior=visit(child);return m}return {...copy(pack.header),region:visit(pack.region),details:Object.fromEntries(Object.entries(pack.details).map(([key,id])=>[key,visit(id)]))}}
