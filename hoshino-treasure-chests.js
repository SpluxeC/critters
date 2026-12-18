/* Configurable editor treasure chests; independent of authored story containers. */
(function(root){
'use strict';
const FILE='hoshino-treasure-chests.json',LIMIT=10000,copy=v=>JSON.parse(JSON.stringify(v)),key=(map,x,y)=>map+':'+x+','+y,own=(o,k)=>Object.hasOwn(o||{},k);
function validate(raw,items,base){
 if(raw?.format!=='critters-treasure-chests'||raw.version!==1||!Array.isArray(raw.base)||base&&JSON.stringify(raw.base)!==JSON.stringify(base)||!Array.isArray(raw.chests)||raw.chests.length>LIMIT)throw Error('Invalid chest draft or changed world baseline');
 const catalog=new Map(items.map(i=>[i.id,i])),ids=new Set(),tiles=new Set();
 for(const c of raw.chests){
  if(!c||!/^editor-chest-[a-z0-9-]{8,80}$/.test(c.id)||ids.has(c.id)||typeof c.map!=='string'||!c.map||c.map.length>200||![c.x,c.y].every(n=>Number.isSafeInteger(n)&&n>=0)||tiles.has(key(c.map,c.x,c.y))||typeof c.name!=='string'||!c.name.trim()||c.name.length>80||!Array.isArray(c.rewards)||!c.rewards.length||c.rewards.length>20||!Number.isInteger(c.badges)||c.badges<0||c.badges>8||!Number.isInteger(c.respawnDays)||c.respawnDays<0||c.respawnDays>365||typeof c.keyItem!=='string'||typeof c.consumeKey!=='boolean')throw Error('Invalid or duplicate chest');
  const seen=new Set();for(const r of c.rewards){const item=catalog.get(r?.item);if(!item||seen.has(r.item)||!Number.isInteger(r.quantity)||r.quantity<1||r.quantity>(item.unique?1:999))throw Error('Unknown or invalid chest reward');seen.add(r.item)}
  if(c.keyItem&&catalog.get(c.keyItem)?.kind!=='inventory'||c.consumeKey&&(!c.keyItem||catalog.get(c.keyItem)?.unique))throw Error('Invalid chest lock item');
  ids.add(c.id);tiles.add(key(c.map,c.x,c.y));
 }return copy(raw);
}
const day=s=>Math.max(1,Math.floor(Number(s?.worldDay)||1));
function collected(c,s){const v=s?.editorChestClaims?.[c.id];return Number.isInteger(v)&&v>=1&&(c.respawnDays===0||day(s)<v+c.respawnDays)}
function attempt(c,s,items){
 if(collected(c,s))return {ok:false,message:c.respawnDays?'This chest has not restocked yet.':'This chest is empty.'};
 if((Number(s.badges)||0)<c.badges)return {ok:false,message:'Requires '+c.badges+' badge(s).'};
 if(c.keyItem&&!(Number(s.inventory?.[c.keyItem])>0))return {ok:false,message:'Requires '+c.keyItem+'.'};
 const catalog=new Map(items.map(i=>[i.id,i])),inventory={...s.inventory},modules=[...(s.modules||[])],claims={...s.editorChestClaims},found=[];
 if(c.consumeKey)inventory[c.keyItem]--;
 for(const r of c.rewards){const item=catalog.get(r.item);if(!item)return {ok:false,message:'Chest reward is no longer available.'};if(item.kind==='module'){for(let i=0;i<r.quantity;i++)modules.push(item.id);found.push(item.id+' ×'+r.quantity)}else{const prior=Math.max(0,Number(inventory[item.id])||0);if(item.unique){inventory[item.id]=1;if(!prior)found.push(item.id)}else{inventory[item.id]=prior+r.quantity;found.push(item.id+' ×'+r.quantity)}}}
 claims[c.id]=day(s);return {ok:true,inventory,modules,claims,message:found.length?'Found '+found.join(', ')+'.':'Already own the equipment in this chest.'};
}
function create(records){const maps=new Map(),positions=new Map();for(const c of records){if(!maps.has(c.map))maps.set(c.map,[]);maps.get(c.map).push({...c,type:'container',editorChest:true});positions.set(key(c.map,c.x,c.y),c)}return {records:copy(records),props:map=>maps.get(map)||[],at:(map,x,y)=>positions.get(key(map,x,y))||null}}
async function load({items,check}){
 const res=await fetch(FILE+'?v=11.34.10',{cache:'no-store'});if(res.status===404)return create([]);if(!res.ok)throw Error('Chest layout unavailable');
 const raw=validate(await res.json(),items),allowed=new Set(['data/hoshino-world-design-09.critters.json','data/hoshino-world-connectors.json','data/world-edits/manifest.json']),seen=new Set();
 for(const f of raw.base){if(!allowed.has(f.path)||seen.has(f.path)||!Number.isSafeInteger(f.bytes)||!/^[a-f0-9]{64}$/.test(f.sha256))throw Error('Invalid chest baseline');seen.add(f.path);const pinned=root.CRITTERS_PINNED_WORLD_EDITS?.[f.path],bytes=typeof pinned==='string'?new TextEncoder().encode(pinned):new Uint8Array(await fetch(f.path,{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Missing chest baseline');return r.arrayBuffer()}));const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(n=>n.toString(16).padStart(2,'0')).join('');if(bytes.length!==f.bytes||hash!==f.sha256)throw Error('Chest layout baseline changed: '+f.path)}
 if(!seen.has('data/hoshino-world-design-09.critters.json')||!seen.has('data/hoshino-world-connectors.json'))throw Error('Incomplete chest baseline');
 for(const c of raw.chests){const reason=check(c);if(reason)throw Error(c.name+': '+reason)}
 return create(raw.chests);
}
// Placeholder pixel art used in the editor until dedicated art is approved.
function draw(ctx,x,y,z,frame=0){ctx.save();ctx.translate(x,y);ctx.scale(z/32,z/32);const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};box(3,24,26,5,'#24352b77');box(4,14,24,14,'#513b29');box(6,16,20,10,'#a57848');box(8,17,2,9,'#725037');box(22,17,2,9,'#725037');const rise=Math.min(3,Math.max(0,frame))*2;box(4,9-rise,24,9,'#513b29');box(6,10-rise,20,6,'#c5965b');if(rise)box(6,18-rise,20,rise,'#292c2b');box(14,17,4,5,'#e5c47a');ctx.restore()}
root.CRITTERS_TREASURE_CHESTS=Object.freeze({FILE,LIMIT,validate,create,load,collected,attempt,draw});
})(typeof window==='undefined'?globalThis:window);
