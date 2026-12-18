/* 11.34.6 progressive exterior area interchange. No world or save mutation. */
(function(root){
'use strict';
const names=['Foundation','Framing','Walls and roofing','Finishing work','Complete'];
const LIMIT=25000,key=p=>p.x+','+p.y,clone=v=>JSON.parse(JSON.stringify(v));
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const badgeStage=badges=>Math.max(0,Math.min(4,Math.floor(Number(badges)||0)));
const stages=names.map((name,badge)=>({name,badge}));
function validate(raw,{base,width,height,locate,assets}){
 if(raw?.format!=='critters-progressive-area-draft'||raw.version!==1||raw.id!=='homestead'||!equal(raw.base,base)||!Array.isArray(raw.boundary)||!raw.boundary.length||raw.boundary.length>LIMIT||!Array.isArray(raw.stages)||![1,5].includes(raw.stages.length))throw Error('Invalid progressive area or published baseline has changed');
 const ids=new Set(),bound=new Map(),catalog=new Map(assets.map(a=>[a.id,a]));
 for(const p of raw.boundary){if(!p||!Number.isInteger(p.x)||!Number.isInteger(p.y)||p.x<0||p.y<0||p.x>=width||p.y>=height||bound.has(key(p)))throw Error('Invalid progressive area tile');const q=locate(p.x,p.y);if(!q||p.map!==q.map||p.localX!==q.x||p.localY!==q.y)throw Error('Progressive area coordinates no longer match world');bound.set(key(p),p)}
 const asset=a=>a===null||a&&typeof a.id==='string'&&['draft','native'].includes(a.origin)&&catalog.get(a.assetId)?.placeable&&!catalog.get(a.assetId)?.building;
 for(const s of raw.stages){
  if(!s||!Number.isInteger(s.badge)||s.badge<0||s.badge>4||ids.has(s.badge)||!Array.isArray(s.cells)||s.cells.length>bound.size)throw Error('Invalid stage draft');ids.add(s.badge);
  const used=new Set();for(const c of s.cells){const p=c&&bound.get(key(c));if(!p||used.has(key(c))||c.map!==p.map||c.localX!==p.localX||c.localY!==p.localY||c.objectProposal||c.gameplay?.entity||Object.hasOwn(c,'asset')&&!asset(c.asset)||c.stack&&(!Array.isArray(c.stack)||c.stack.length>32||c.stack.some(a=>!a||!asset(a))))throw Error('Stage contains an invalid or out-of-bound edit');used.add(key(c))}
 }
 return clone(raw);
}
function openStore(){
 return new Promise((resolve,reject)=>{if(!root.indexedDB)return reject(Error('IndexedDB unavailable'));const r=root.indexedDB.open('critters-progressive-area-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('areas');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Storage blocked'))});
}
async function read(){const db=await openStore();try{return await new Promise((resolve,reject)=>{const t=db.transaction('areas','readonly'),r=t.objectStore('areas').get('homestead');r.onsuccess=()=>resolve(r.result||null);r.onerror=()=>reject(r.error)})}finally{db.close()}}
async function write(value){const db=await openStore();try{await new Promise((resolve,reject)=>{const t=db.transaction('areas','readwrite');if(value)t.objectStore('areas').put(value,'homestead');else t.objectStore('areas').delete('homestead');t.oncomplete=resolve;t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error||Error('Storage aborted'))})}finally{db.close()}}
const api={LIMIT,key,clone,equal,badgeStage,stages,validate,read,write};if(typeof module==='object'&&module.exports)module.exports=api;else root.CrittersProgressiveArea=api;
})(typeof globalThis==='undefined'?globalThis:this);
