/* Approved item artwork bridge. No gameplay definitions or saved-state changes. */
(function(root){
'use strict';
const BASE='assets/item-icons/v1/';
const pathPattern=/^[a-z0-9-]+\/[a-z0-9-]+\.png$/;
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function resolve(manifest,kind,key){
 if(manifest?.schema_version!==1)return null;
 const runtime=manifest.by_runtime_key,names=manifest.by_name,id=kind+':'+String(key);
 const path=runtime&&Object.hasOwn(runtime,id)?runtime[id]:kind==='inventory'&&names&&Object.hasOwn(names,String(key))?names[String(key)]:null;
 return typeof path==='string'&&pathPattern.test(path)?BASE+path:null;
}
function create({document:doc,fetch:fetcher,enabled=false}={}){
 let manifest=null,pending=null;
 const unavailable=new Set();
 function fill(node){
  const src=resolve(manifest,node.dataset.itemIconKind,node.dataset.itemIconKey);
  if(!src||unavailable.has(src)||node.querySelector('img'))return;
  const image=doc.createElement('img');image.alt='';image.width=32;image.height=32;image.decoding='async';
  image.addEventListener('load',()=>{node.classList.add('itemIconLoaded');},{once:true});
  image.addEventListener('error',()=>{unavailable.add(src);image.remove();node.classList.remove('itemIconLoaded');},{once:true});
  node.appendChild(image);image.src=src;
 }
 function refresh(){if(doc)doc.querySelectorAll('.itemIcon[data-item-icon-key]').forEach(fill);}
 function load(){
  if(!enabled||typeof fetcher!=='function')return Promise.resolve(false);
  if(pending)return pending;
  pending=Promise.resolve().then(()=>fetcher(BASE+'manifest.json')).then(r=>{if(!r.ok)throw Error('Item icon pack unavailable');return r.json();}).then(data=>{
   if(data?.schema_version!==1||!data.by_runtime_key||!data.by_name)throw Error('Invalid item icon manifest');
   manifest=data;refresh();return true;
  }).catch(()=>false);
  return pending;
 }
 function html(key,kind='inventory',fallback=''){
  if(!enabled)return escape(fallback);
  return '<span class="itemIcon" aria-hidden="true" data-item-icon-kind="'+escape(kind)+'" data-item-icon-key="'+escape(key)+'"><span class="itemIconFallback">'+escape(fallback)+'</span></span>';
 }
 // Dynamic shop and bag HTML is replaced as the user navigates. Only attach
 // images to matching icon nodes; never rebuild menus or disturb selection.
 if(enabled&&doc&&root.MutationObserver){
  const observer=new root.MutationObserver(records=>{
   for(const record of records)for(const node of record.addedNodes){
    if(node.nodeType!==1)continue;
    if(node.matches('.itemIcon[data-item-icon-key]'))fill(node);
    node.querySelectorAll('.itemIcon[data-item-icon-key]').forEach(fill);
   }
  });
  observer.observe(doc.documentElement,{childList:true,subtree:true});
 }
 return {html,load,refresh,resolve:(kind,key)=>resolve(manifest,kind,key)};
}
root.CRITTERS_ITEM_ICONS={create,resolve,base:BASE};
if(root.document){
 const enabled=root.document.currentScript?.dataset.packReady==='true';
 const instance=create({document:root.document,fetch:root.fetch?.bind(root),enabled});
 root.CRITTERS_ITEM_ICONS.instance=instance;
 if(enabled)instance.load();
}
})(typeof window==='undefined'?globalThis:window);
