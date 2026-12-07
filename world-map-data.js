/* Shared world-patch codec and read-only runtime. No DOM or localStorage access. */
(function(global){
'use strict';
const blank=()=>({version:1,areas:{}});
const isInt=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi;
const LAYOUT_EXTRA=64;
function canonical(value){
 if(Array.isArray(value))return value.map(canonical);
 if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])]));
 return value;
}
function fingerprint(value){
 const v=JSON.stringify(canonical(value));let h=2166136261;
 for(let i=0;i<v.length;i++)h=Math.imul(h^v.charCodeAt(i),16777619);
 return (h>>>0).toString(36)+':'+v.length;
}
function createCodec(api){
 const assets=Array.isArray(global.CRITTERS_EDITOR_ASSETS)?global.CRITTERS_EDITOR_ASSETS:[],allowed=new Set(assets);
 const animations=new Map((Array.isArray(global.CRITTERS_EDITOR_ANIMATIONS)?global.CRITTERS_EDITOR_ANIMATIONS:[]).map(a=>[a.id,a]));
 const areaNames=new Set(api.areas().map(a=>a.id).filter(id=>id!=='@world'));
 function normalizeEncounter(raw){if(raw==='off'||raw?.off)return 'off';if(typeof raw==='string'){try{raw=JSON.parse(raw)}catch{return null}}if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;if(raw.off===true)return 'off';if(raw.pool&&!(typeof raw.pool==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(raw.pool)))return null;if(raw.rate!==undefined&&(!Number.isFinite(raw.rate)||raw.rate<.001||raw.rate>.35))return null;if((raw.min!==undefined||raw.max!==undefined)&&!(Number.isInteger(raw.min)&&Number.isInteger(raw.max)&&raw.min>=1&&raw.max<=100&&raw.min<=raw.max))return null;const rule={};if(typeof raw.pool==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(raw.pool))rule.pool=raw.pool;if(Number.isFinite(raw.rate)&&raw.rate>=.001&&raw.rate<=.35)rule.rate=raw.rate;if(Number.isInteger(raw.min)&&Number.isInteger(raw.max)&&raw.min>=1&&raw.max<=100&&raw.min<=raw.max){rule.min=raw.min;rule.max=raw.max}if(Array.isArray(raw.times)){const times=[...new Set(raw.times.filter(t=>['dawn','day','dusk','night'].includes(t)))].sort();if(raw.times.length&&!times.length)return null;if(times.length)rule.times=times}if(Array.isArray(raw.species)){const ids=[...new Set(raw.species.filter(t=>typeof t==='string'&&/^[a-zA-Z0-9_.:-]{1,100}$/.test(t)))].slice(0,24).sort();if(raw.species.length&&!ids.length)return null;if(ids.length)rule.species=ids}return JSON.stringify(rule)}
 function normalizeLayout(raw){
  if(raw==null)return undefined;
  if(!api.layoutBase)throw Error('World dimensions require the updated game renderer.');
  const base=api.layoutBase(),out={};
  for(const key of ['cols','rows']){
   const v=raw[key];if(!Array.isArray(v)||v.length!==base[key].length||v.some((n,i)=>!Number.isInteger(n)||n<base[key][i]||n>base[key][i]+LAYOUT_EXTRA))throw Error('Invalid world dimensions.');
   out[key]=v.slice();
  }
  return ['cols','rows'].every(k=>out[k].every((n,i)=>n===base[k][i]))?undefined:out;
 }
 function normalizeAnimRule(raw,animation,type){
  const a=animations.get(animation);
  // New outdoor gate presets are interactive even if an older patch omits a rule.
  if(a?.outdoorGate&&type==='sign')raw={trigger:'interaction',playback:'hold',speed:raw?.speed,passable:true,autoClose:raw?.autoClose!==false};
  if(!a||type==='npc'||type==='chest'||!raw||typeof raw!=='object'||!['continuous','ambient','contact','proximity','interaction','conditional','event'].includes(raw.trigger))return null;
  let trigger=raw.trigger;if(trigger==='contact'&&type!=='decoration')return null;if(trigger==='interaction'&&type!=='sign')return null;
  const playback=['once','loop','reverse','hold'].includes(raw.playback)?raw.playback:'once',speed=Number(raw.speed),radius=Number(raw.radius);
  const passable=!!raw.passable&&trigger==='interaction'&&a.kind==='door'&&type==='sign';
  const condition=trigger==='conditional'?(['night','day','dawn','dusk'].includes(raw.condition)?raw.condition:'night'):trigger==='event'?(['intro','badge','champion'].includes(raw.condition)?raw.condition:'badge'):'';
  return {trigger,playback:passable?'hold':trigger==='continuous'||trigger==='ambient'?'loop':playback,speed:Number.isFinite(speed)?Math.max(.25,Math.min(4,speed)):1,radius:isInt(radius,1,8)?radius:2,condition,persistent:!passable&&trigger==='event'&&!!raw.persistent,passable,autoClose:passable&&raw.autoClose!==false};
 }
 function animFields(raw,animation,type){const rule=normalizeAnimRule(raw,animation,type);return rule?{animRule:rule}:{}}
 function sanitize(raw){
  if(!raw||raw.version!==1||!raw.areas||typeof raw.areas!=='object'||Array.isArray(raw.areas))throw Error('Unsupported map patch file.');
  const out=blank(),layout=normalizeLayout(raw.layout);if(layout)out.layout=layout;
  for(const [area,src] of Object.entries(raw.areas)){
   if(!areaNames.has(area)||!src||typeof src!=='object')continue;
   const {w,h}=api.sizeForLayout?api.sizeForLayout(area,out.layout):api.size(area),a={tiles:{},native:{},added:[]};
   for(const [key,t] of Object.entries(src.tiles||{})){
    if(!/^\d+,\d+$/.test(key))continue;const [x,y]=key.split(',').map(Number);
    if(isInt(x,0,w-1)&&isInt(y,0,h-1)&&isInt(t,0,Math.max(...Object.values(api.tileTypes))))a.tiles[key]=t;
   }
   for(const [key,p] of Object.entries(src.native||{})){
    if(!/^(npc|interior|object|route|yard|public|building):[a-zA-Z0-9_ ,.:/-]+$/.test(key)||key.length>220||!p||typeof p!=='object')continue;
    const change={};if(p.deleted===true)change.deleted=true;
    if(isInt(p.x,0,w-1)&&isInt(p.y,0,h-1)){change.x=p.x;change.y=p.y}
    if(allowed.has(p.art))change.art=p.art;
    if(Object.keys(change).length)a.native[key]=change;
   }
   for(const p of Array.isArray(src.added)?src.added.slice(0,10000):[]){
    if(!p||typeof p.id!=='string'||!/^editor-[a-zA-Z0-9-]+$/.test(p.id)||!allowed.has(p.art)||!['decoration','solid','sign','chest','npc'].includes(p.type))continue;
    if(!isInt(p.x,0,w-1)||!isInt(p.y,0,h-1)||!isInt(p.w,1,16)||!isInt(p.h,1,16)||p.x+p.w>w||p.y+p.h>h||a.added.some(o=>o.id===p.id))continue;
    a.added.push({id:p.id,type:p.type,art:p.art,x:p.x,y:p.y,w:p.w,h:p.h,text:String(p.text||'').slice(0,400),reward:p.type==='chest'?'Potion':null,...(animations.get(p.animation)?.frames[0]===p.art?{animation:p.animation,...animFields(p.animRule,p.animation,p.type)}:{})});
   }
   for(const [k,v] of Object.entries(src.encounters||{})){if(!/^\d+,\d+$/.test(k))continue;const [x,y]=k.split(',').map(Number),rule=normalizeEncounter(v);if(rule&&isInt(x,0,w-1)&&isInt(y,0,h-1))(a.encounters||(a.encounters={}))[k]=rule}
   if(Object.keys(a.tiles).length||Object.keys(a.native).length||a.added.length||Object.keys(a.encounters||{}).length)out.areas[area]=a;
  }return out;
 }

 function published(raw=global.CRITTERS_PUBLISHED_WORLD){
  if(raw==null)return {release:'unpublished',patch:blank()};
  if(raw.version!==1||typeof raw.release!=='string'||!/^[a-zA-Z0-9._-]{1,80}$/.test(raw.release))throw Error('Invalid published world release.');
  const patch=sanitize(raw.patch);
  if(fingerprint(patch)!==raw.fingerprint)throw Error('Published world fingerprint mismatch or incompatible map data.');
  return {release:raw.release,patch};
 }
 function packageWorld(raw,release){
  if(typeof release!=='string'||!/^[a-zA-Z0-9._-]{1,80}$/.test(release))throw Error('Use 1–80 letters, numbers, dots, underscores or hyphens for the release ID.');
  const patch=sanitize(raw),ids=new Set();
  // Compare normalized counts to catch invalid or silently discarded content.
  const count=p=>Object.values(p.areas||{}).reduce((a,v)=>a+Object.keys(v.tiles||{}).length+Object.keys(v.native||{}).length+(v.added||[]).length+Object.keys(v.encounters||{}).length,0);
  if(count(raw)!==count(patch))throw Error('Some edits failed validation; fix them before publishing.');
  for(const a of Object.values(patch.areas))for(const o of a.added){if(ids.has(o.id))throw Error('Duplicate placed object ID: '+o.id);ids.add(o.id)}
  return {version:1,release,fingerprint:fingerprint(patch),patch};
 }
 return {blank,sanitize,normalizeLayout,normalizeEncounter,normalizeAnimRule,published,packageWorld,fingerprint};
}
function reader(getData){
 const encounterCache=new Map();
 function areaPatch(id){return getData().areas[id]||{tiles:{},native:{},added:[]}}
 function hasEdits(id){const p=areaPatch(id);return !!(Object.keys(p.tiles).length||Object.keys(p.native).length||p.added.length||Object.keys(p.encounters||{}).length)}
 function encounterAt(id,x,y){const raw=areaPatch(id).encounters?.[x+','+y];if(!raw)return null;if(raw==='off')return {off:true};if(!encounterCache.has(raw)){if(encounterCache.size>=512)encounterCache.clear();try{encounterCache.set(raw,JSON.parse(raw))}catch{return null}}return encounterCache.get(raw)}
 function patchList(id,items,refOf){const changes=areaPatch(id).native;if(!Object.keys(changes).length)return items;return items.flatMap((o,i)=>{const ref=refOf(o,i),p=changes[ref];if(p?.deleted)return [];return [{...o,...(p?.x!==undefined?{x:p.x,y:p.y}:{}),...(p?.art?{art:p.art,name:p.art,editorArt:p.art}:{}),editorRef:ref}]})}
 function applyTilePatch(id,tiles){for(const [k,v] of Object.entries(areaPatch(id).tiles)){const [x,y]=k.split(',').map(Number);if(tiles[y]&&x<tiles[y].length)tiles[y][x]=v}}
 return {get layout(){return getData().layout},get active(){return false},areaPatch,hasEdits,encounterAt,patchList,applyTilePatch,nativeChange:(id,ref)=>areaPatch(id).native[ref]||null,added:id=>areaPatch(id).added};
}
global.CRITTERS_WORLD_MAP={createCodec,reader};
})(window);
