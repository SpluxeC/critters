/* Versioned drafts, bounded local revisions, and reviewed export. */
(function(root){
'use strict';
const FORMAT='critters-hoshino-editor-draft',VERSION=2,MAX=10000,MAX_BYTES=3500000,KEY='critters-editor-drafts-v2';
const clone=v=>JSON.parse(JSON.stringify(v));
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const same=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
function pack(snapshot,proof){if(!proof?.revision)throw Error('Source fingerprint unavailable');return {format:FORMAT,version:VERSION,base:clone(proof.manifest),sourceRevision:proof.revision,cells:clone(snapshot.cells)}}
function validate(p,proof,width,height){
 if(!p||p.format!==FORMAT||p.version!==VERSION)throw Error('Unsupported draft version; older drafts need explicit migration');
 if(!proof?.revision||p.sourceRevision!==proof.revision||!same(p.base,proof.manifest))throw Error('Draft source revision differs; no changes applied');
 if(!Array.isArray(p.cells)||p.cells.length>MAX)throw Error('Invalid draft cell count');
 const seen=new Set(),ids=new Set();
 for(const c of p.cells){
  if(!c||!['x','y','localX','localY'].every(k=>Number.isInteger(c[k]))||c.x<0||c.y<0||c.x>=width||c.y>=height||c.localX<0||c.localY<0||typeof c.map!=='string'||Object.keys(c).some(k=>!['x','y','map','localX','localY','terrain','asset','gameplay','structuralProposal','terrainProposal','objectProposal','recoveryProposal'].includes(k)))throw Error('Malformed draft cell');
  const k=c.x+','+c.y;if(seen.has(k))throw Error('Duplicate draft coordinate');seen.add(k);
  if(c.recoveryProposal!==undefined&&(c.recoveryProposal!==true||Object.hasOwn(c,'gameplay')))throw Error('Invalid visual recovery marker');
  if(c.structuralProposal!==undefined&&(c.structuralProposal!==true||!Object.hasOwn(c,'asset')))throw Error('Invalid structural proposal marker');
  if(c.terrainProposal!==undefined&&(c.terrainProposal!==true||!Object.hasOwn(c,'terrain')))throw Error('Invalid ground proposal marker');
  if(c.objectProposal!==undefined){const o=c.objectProposal;if(!o||typeof o.id!=='string'||o.id.length>500||!['delete','move','gate-add','gate-update','gate-delete'].includes(o.action)||Object.keys(o).sort().join(',')!==(o.action==='move'?'action,id,x,y':['gate-add','gate-update'].includes(o.action)?'action,id,name,requirement,x,y':'action,id')||(['gate-add','gate-update'].includes(o.action)&&(typeof o.name!=='string'||!o.name.trim()||o.name.length>100||typeof o.requirement!=='string'||!o.requirement||o.requirement.length>300))||['move','gate-add','gate-update'].includes(o.action)&&(!Number.isInteger(o.x)||!Number.isInteger(o.y)||o.x<0||o.y<0||o.x>=width||o.y>=height))throw Error('Invalid object proposal')}
  if(!['terrain','asset','gameplay','objectProposal'].some(k=>Object.hasOwn(c,k)))throw Error('Empty draft cell');
  if(c.asset!==undefined&&c.asset!==null){const a=c.asset;if(typeof a.id!=='string'||typeof a.assetId!=='string'||!['draft','native'].includes(a.origin)||ids.has(a.id)||Object.keys(a).some(k=>!['id','assetId','origin','boundary','w','h'].includes(k))||a.boundary!==undefined&&typeof a.boundary!=='boolean'||['w','h'].some(k=>a[k]!==undefined&&(!Number.isFinite(a[k])||a[k]<=0||a[k]>128)))throw Error('Invalid or duplicate asset identity');ids.add(a.id)}
  if(c.gameplay!==undefined&&(!c.gameplay||typeof c.gameplay!=='object'||Array.isArray(c.gameplay)))throw Error('Malformed gameplay record');
 }
 return clone(p.cells);
}
// Explicit hosted recovery only. Keep strict validate() for compiler and local use.
// Matching world files do not guarantee unchanged native artwork/occupancy;
// the caller must confirm and recapture, restore and validate against the current runtime.
function prepareHostedImport(p,proof,w,h){
 if(!p||p.format!==FORMAT||p.version!==VERSION)throw Error('Unsupported draft file. Use an Export draft JSON (version 2), not an empty patch.');
 if(!proof?.revision)throw Error('Source fingerprint unavailable');
 if(!same(p.base,proof.manifest))throw Error('Underlying world data changed. Keep your original draft; manual reconciliation is required.');
 if(p.sourceRevision===proof.revision)return {cells:validate(p,proof,w,h),migrated:false};
 if(!proof.hosted||!/^hosted-[a-f0-9]{64}$/.test(proof.revision)||!/^hosted-[a-f0-9]{64}$/.test(p.sourceRevision||''))throw Error('Draft source revision differs; this file needs manual migration.');
 // Validate the original envelope and every cell, not a file with a forged current revision.
 return {cells:validate(p,{...proof,revision:p.sourceRevision},w,h),migrated:true};
}
// A recovery draft is never a compiled patch. Preserve every original value,
// but visibly gate the records when current occupancy no longer certifies them.
function visualRecovery(cells){
 if(!Array.isArray(cells)||cells.some(c=>Object.hasOwn(c,'gameplay')))throw Error('Gameplay drafts need manual reconciliation');
 return clone(cells).map(c=>({...c,recoveryProposal:true,...(Object.hasOwn(c,'terrain')?{terrainProposal:true}:{}),...(Object.hasOwn(c,'asset')?{structuralProposal:true}:{})}));
}
function parse(raw,proof,w,h){if(typeof raw!=='string'||raw.length>MAX_BYTES)throw Error('Draft exceeds import size limit');return validate(JSON.parse(raw),proof,w,h)}
function createStore(storage,clock=()=>new Date().toISOString()){
 function read(){const raw=storage.getItem(KEY);if(!raw)return {current:null,revisions:[]};const v=JSON.parse(raw);if(!v||!Array.isArray(v.revisions))throw Error('Saved history is corrupt; export or clear manually');return v}
 function write(v){const raw=JSON.stringify(v);if(raw.length>MAX_BYTES)throw Error('Local storage limit; export draft to a file');storage.setItem(KEY,raw)}
 function save(p){const v=read();v.current={at:clock(),draft:clone(p)};write(v);return v.current}
 function checkpoint(p,label){const v=read(),r={at:clock(),label:String(label||'Checkpoint').slice(0,80),draft:clone(p)};v.revisions.unshift(r);v.revisions=v.revisions.slice(0,8);v.current={at:r.at,draft:clone(p)};while(JSON.stringify(v).length>MAX_BYTES&&v.revisions.length>1)v.revisions.pop();write(v);return r}
 return {read,save,checkpoint};
}
function review(p,validation){const counts={terrain:0,assets:0,gameplay:0};for(const c of p.cells){if(Object.hasOwn(c,'terrain'))counts.terrain++;if(Object.hasOwn(c,'asset'))counts.assets++;if(c.gameplay)counts.gameplay++}
 const errors=validation.totalErrors??validation.issues.filter(i=>i.severity==='error').length;
 return {format:'critters-hoshino-reviewed-local-draft',version:1,draft:clone(p),review:{counts,checkedTiles:validation.checkedTiles,checkedWindows:validation.checkedWindows,totalWindows:validation.totalWindows,totalIssues:validation.totalIssues,errors,scope:validation.scope},productionReady:false};
}
const api={pack,validate,prepareHostedImport,visualRecovery,parse,createStore,review,KEY,MAX_BYTES};if(typeof module==='object'&&module.exports)module.exports=api;else root.CrittersPersistence=api;
})(typeof globalThis!=='undefined'?globalThis:this);
