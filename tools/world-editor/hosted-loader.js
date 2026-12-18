/* Static GitHub Pages bootstrap. No credentials, writes, or local server. */
(function(){
'use strict';
const base=new URL(document.baseURI),frame=document.getElementById('runtime');
const files=new Map(),urls=[];
const worldPaths=['data/hoshino-world-design-09.critters.json','data/hoshino-world-connectors.json'];
async function read(name){
 const url=new URL(name,base);if(url.origin!==base.origin||!url.pathname.startsWith(base.pathname))throw Error('Unexpected source URL');
 const key=url.pathname.slice(base.pathname.length);
 if(!files.has(key))files.set(key,(async()=>{
  const response=await fetch(url,{cache:'no-store'});if(!response.ok)throw Error('Source unavailable: '+key+' ('+response.status+')');
  const bytes=await response.arrayBuffer(),hash=await crypto.subtle.digest('SHA-256',bytes);
  return {path:key,bytes:bytes.byteLength,sha256:[...new Uint8Array(hash)].map(n=>n.toString(16).padStart(2,'0')).join(''),text:new TextDecoder().decode(bytes)};
 })());
 return files.get(key);
}
function blobScript(source){const u=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));urls.push(u);return u}
function isolatedStorage(){
 function memory(){
  const data=new Map();
  return Object.freeze({get length(){return data.size},key(i){return [...data.keys()][i]??null},getItem(k){return data.get(String(k))??null},setItem(k,v){data.set(String(k),String(v))},removeItem(k){data.delete(String(k))},clear(){data.clear()}});
 }
 Object.defineProperty(window,'localStorage',{value:memory(),configurable:false,writable:false});
 Object.defineProperty(window,'sessionStorage',{value:memory(),configurable:false,writable:false});
 window.CRITTERS_EDITOR_STORAGE_ISOLATED=true;
}
async function start(){
 if(!crypto.subtle)throw Error('Use the HTTPS editor address.');
 const [index,game,bridge,...world]=await Promise.all(['index.html','game.js','tools/world-editor/runtime-bridge.js',...worldPaths].map(read));
 const layerFile=await read('data/world-edits/manifest.json'),layers=JSON.parse(layerFile.text);
 if(layers.format!=='critters-world-edits'||layers.version!==1||!Array.isArray(layers.batches))throw Error('Invalid published world manifest');
 const publishedFiles=[layerFile];
 for(const b of layers.batches){if(!/^batch-[a-z0-9-]{1,64}$/.test(b.id)||b.path!=='data/world-edits/batches/'+b.id+'.json')throw Error('Invalid world batch path');const f=await read(b.path);if(f.bytes!==b.bytes||f.sha256!==b.sha256)throw Error('Published world batch digest mismatch');publishedFiles.push(f);}
 if(layers.firstMap){const f=layers.firstMap;if(f.packed?.path!=='preview/packed.txt'||f.metadata?.path!=='preview/metadata.txt')throw Error('Invalid first map release paths');publishedFiles.push(...await Promise.all([f.packed.path,f.metadata.path].map(read)),...world);}
 if(layers.secondMap){const d=layers.secondMap;if(d.path!=='data/world-edits/second-map/release.txt')throw Error('Invalid second map path');const f=await read(d.path);if(f.bytes!==d.bytes||f.sha256!==d.sha256)throw Error('Second map digest mismatch');publishedFiles.push(f);}
 for(const d of layers.advancedBatches||[]){if(!/^advanced-[a-z0-9-]{1,64}$/.test(d.id)||d.path!=='data/world-edits/advanced/'+d.id+'.json')throw Error('Invalid advanced batch path');const f=await read(d.path);if(f.bytes!==d.bytes||f.sha256!==d.sha256)throw Error('Advanced batch digest mismatch');publishedFiles.push(f);}
 for(const d of layers.interiorBatches||[]){if(!/^interior-[a-z0-9-]{1,64}$/.test(d.id)||d.path!=='data/world-edits/interiors/'+d.id+'.json')throw Error('Invalid interior batch path');const f=await read(d.path);if(f.bytes!==d.bytes||f.sha256!==d.sha256)throw Error('Interior batch digest mismatch');publishedFiles.push(f);}
 if(layers.batches.length||layers.firstMap||layers.interiorBatches?.length||layers.advancedBatches?.length)world.push(layerFile);
 const adapter=window.CrittersHostedAdapter;
 const doc=new DOMParser().parseFromString(adapter.instrumentIndex(index.text),'text/html');
 doc.querySelector('base').href=base.href;
 const prelude=doc.createElement('script');prelude.textContent='('+isolatedStorage.toString()+')();';doc.head.insertBefore(prelude,doc.head.firstChild);
 // Pin layer bytes to the same manifest used in the draft proof.
 const pinned=Object.fromEntries(publishedFiles.map(f=>[f.path,f.text]));
 const init=doc.createElement('script');init.textContent='window.CRITTERS_PINNED_WORLD_EDITS='+JSON.stringify(pinned).replace(/</g,'\\u003c')+';';
 doc.head.insertBefore(init,prelude.nextSibling);

 // Use the exact fetched JS bytes; do not refetch scripts from a newer deploy.
 const scripts=[...doc.querySelectorAll('script[src]')];
 await Promise.all(scripts.map(async script=>{
  const raw=script.getAttribute('src');
  if(raw==='/__editor/game.js'){script.setAttribute('src',blobScript(adapter.instrumentGame(game.text,bridge.text)));return}
  const name=raw.replace(/^\//,'');
  const file=await read(name);script.setAttribute('src',blobScript(file.text));
 }));
 await Promise.all(['tools/world-editor/hosted-adapter.js','tools/world-editor/hosted-loader.js','tools/world-editor/viewer.js','tools/world-editor/session-controls.js','tools/world-editor/editor-controls.js','tools/world-editor/progressive-area.js','tools/world-editor/chest-editor.js','tools/world-editor/project-editor.js','tools/world-editor/persistence.js','tools/world-editor/runtime-bridge.js','tools/world-editor/interior-model.js','tools/world-editor/draft-model.js','tools/world-editor/advanced-editor.js','tools/world-editor/interior-editor.js','assets/hoshino-decoration/catalog.json'].map(read));
 const all=(await Promise.all(files.values())).map(({path,bytes,sha256})=>({path,bytes,sha256})).sort((a,b)=>a.path.localeCompare(b.path));
 const manifest=world.map(({path,bytes,sha256})=>({path,bytes,sha256}));
 const fingerprint=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(all)));
 const revision='hosted-'+[...new Uint8Array(fingerprint)].map(n=>n.toString(16).padStart(2,'0')).join('');
 const map=JSON.parse(world[0].text),connectors=JSON.parse(world[1].text);
 const proof={hosted:true,manifest,revision,byteExact:true,patch:{format:'critters-hoshino-editor-patch',version:1,base:manifest,operations:[]},region:{w:map.region.w,h:map.region.h,scale:map.tileScale},details:Object.keys(map.details).length,connectors:connectors.plans.length};
 // The draft is bound to this loaded session's source snapshot, not a Git checkout.
 frame.srcdoc='<!doctype html>'+doc.documentElement.outerHTML;
 return proof;
}
const ready=start().catch(e=>{document.getElementById('status').textContent='Online editor: '+e.message;document.getElementById('proof').textContent=e.stack||String(e);throw e});
ready.catch(()=>{});
window.readEditorBaseline=()=>ready;
window.hostedEditorReady=ready;
window.addEventListener('pagehide',()=>{for(const u of urls)URL.revokeObjectURL(u)},{once:true});
})();
