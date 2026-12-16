(async()=>{
'use strict';
const status=document.querySelector('#status'),frame=document.querySelector('#gameFrame'),base=new URL('../',location.href),api=window.CRITTERS_FIRST_MAP_PREVIEW;
const read=async(name)=>{
 let last;
 for(let i=0;i<4;i++){try{const r=await fetch(new URL(name,base),{cache:'no-store'});if(!r.ok)throw Error(name+' HTTP '+r.status);return new Uint8Array(await r.arrayBuffer());}catch(e){last=e;if(i<3)await new Promise(r=>setTimeout(r,300*(i+1)));}}
 throw last;
};
const txt=b=>new TextDecoder().decode(b),hash=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');
const unpack=async b=>new Uint8Array(await new Response(new Blob([Uint8Array.from(atob(txt(b)),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
try{
 status.textContent='Verifying the complete first-map candidate…';
 const [packed,metadata,index,game]=await Promise.all(['preview/packed.txt','preview/metadata.txt','index.html','game.js'].map(read));
 const [bytes,metaBytes]=await Promise.all([unpack(packed),unpack(metadata)]);
 if(await hash(bytes)!==api.packedSha256||await hash(metaBytes)!==api.metadataSha256)throw Error('Map preview integrity check failed');
 const candidate=api.decode(bytes,JSON.parse(txt(metaBytes))),pins={};
 for(const b of candidate.base){const raw=await read(b.path);if(raw.length!==b.bytes||await hash(raw)!==b.sha256)throw Error('Original world baseline differs: '+b.path);pins[new URL(b.path,base).href]=raw;}
 const html=new DOMParser().parseFromString(txt(index),'text/html'),baseTag=html.createElement('base');baseTag.href=base.href;html.head.prepend(baseTag);
 const source=api.instrumentGame(txt(game)),blob=URL.createObjectURL(new Blob([source],{type:'text/javascript'})),script=[...html.scripts].find(s=>/^game\.js(?:\?|$)/.test(s.getAttribute('src')||''));
 if(!script)throw Error('Native game script missing');
 let saved=null;try{saved=localStorage.getItem('critters-v1')}catch{}
 window.__crittersPreview={candidate,pins,saved,api,base:base.href};
 window.__crittersPreviewReport=r=>{status.textContent=r.operations.toLocaleString()+' approved edits applied in the game · '+r.warnings.length+' diagnostic warnings · save isolated';window.__crittersPreviewLastReport=r;};
 window.CRITTERS_FIRST_MAP_REPORT=window.__crittersPreviewReport;
 const pre=html.createElement('script');
 pre.textContent='('+function(){
  const p=parent.__crittersPreview;
  function memory(seed){const m=new Map(seed);return Object.freeze({get length(){return m.size},key:i=>[...m.keys()][i]??null,getItem:k=>m.get(String(k))??null,setItem:(k,v)=>{m.set(String(k),String(v))},removeItem:k=>m.delete(String(k)),clear:()=>m.clear()});}
  Object.defineProperty(window,'localStorage',{value:memory(p.saved?[['critters-v1',p.saved]]:[]),configurable:false,writable:false});
  Object.defineProperty(window,'sessionStorage',{value:memory([]),configurable:false,writable:false});
  const originalFetch=window.fetch.bind(window);window.fetch=(input,init)=>{const u=new URL(typeof input==='string'||input instanceof URL?input:input.url,p.base).href;return Object.hasOwn(p.pins,u)?Promise.resolve(new Response(p.pins[u].slice(),{status:200,headers:{'Content-Type':'application/json'}})):originalFetch(input,init);};
  window.CRITTERS_FIRST_MAP_PREVIEW=p.api;window.CRITTERS_FIRST_MAP_PREVIEW_DATA=p.candidate;window.CRITTERS_FIRST_MAP_REPORT=parent.__crittersPreviewReport;
  window.addEventListener('error',e=>{if(e.error)parent.document.querySelector('#status').textContent='Preview error: '+e.message;});
 } .toString()+')();';
 baseTag.after(pre);script.src=blob;
 frame.srcdoc='<!doctype html>'+html.documentElement.outerHTML;
 status.textContent='18,637 cells compiled · Start or Continue in the game below · normal save stays unchanged';
 document.querySelector('#reload').disabled=false;
 document.querySelector('#reload').onclick=()=>location.reload();
}catch(e){status.textContent='Preview could not start: '+e.message;console.error(e);}
})();
