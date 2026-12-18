'use strict';
// Compile exported room drafts, verify actual native startup, then optionally publish.
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto'),os=require('node:os'),assert=require('node:assert/strict');
const I=require('../../hoshino-interior-edits.js'),M=require('./interior-model.js'),W=require('../../hoshino-world-edits.js'),{baseline}=require('./server.cjs'),{browserSession}=require('./compile-draft.cjs');
const ROOT=path.resolve(__dirname,'../..'),MANIFEST=W.MANIFEST,sha=b=>crypto.createHash('sha256').update(b).digest('hex'),bytes=o=>Buffer.from(JSON.stringify(o,null,2)+'\n');
function compile(raw,original,proof,manifest,snapshots,id){
 if(raw?.format!=='critters-interior-draft'||raw.version!==1||!Array.isArray(raw.rooms)||!raw.rooms.length)throw Error('Interior draft must match the current published world');
 const exact=M.same(raw.base,proof.manifest),withoutLayer=a=>Array.isArray(a)?a.filter(v=>v.path!==W.MANIFEST):null;
 // A room drafted before its parent building was published has an old manifest.
 // Permit only generated rooms with the same source geography and byte-exact
 // current room baseline; all existing room drafts retain the strict guard.
 if(!exact&&(!Array.isArray(raw.base)||raw.base.length!==proof.manifest.length||!M.same(withoutLayer(raw.base),withoutLayer(proof.manifest))||!raw.rooms.every(r=>/^interior:editor-new-/.test(r.id))))throw Error('Interior draft must match the current published world');
 if(I.descriptors(manifest).some(d=>d.id===id))throw Error('Interior batch already published');
 for(const r of raw.rooms){const b=snapshots[r.id];if(!b||!M.same(b,r.before))throw Error('Native room baseline changed: '+r.id);}
 const batch=I.validateBatch({format:'critters-interior-batch',version:1,id,draftSha256:sha(original),rooms:raw.rooms.map(r=>({id:r.id,before:r.before,operations:r.operations,after:r.after}))},id);
 const batchBytes=bytes(batch),descriptor={id,path:'data/world-edits/interiors/'+id+'.json',bytes:batchBytes.length,sha256:sha(batchBytes)};
 const candidate=W.validateManifest({...manifest,interiorBatches:[...I.descriptors(manifest),descriptor]});
 return {batch,batchBytes,descriptor,manifestBytes:bytes(candidate)};
}
async function prepare(root,input,id){
 const original=await fs.readFile(input);if(original.length>64*1024*1024)throw Error('Interior draft too large');
 const raw=JSON.parse(original),proof=await baseline(root),originalManifest=await fs.readFile(path.join(root,MANIFEST)),manifest=W.validateManifest(JSON.parse(originalManifest));
 if(!Array.isArray(raw.rooms)||!raw.rooms.length||raw.rooms.length>1000)throw Error('No interior rooms to compile');
 const {chromium}=require('playwright'),browser=await chromium.launch({headless:true});let c,report;
 try{
  const snapshots=await browserSession(browser,root,null,page=>page.evaluate(async ids=>{const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY;return Object.fromEntries(ids.map(id=>[id,api.interiorSnapshot(id)]));},raw.rooms.map(r=>r.id)));
  c=compile(raw,original,proof,manifest,snapshots,id);
  const result=await browserSession(browser,root,null,page=>page.evaluate(async rooms=>{
   const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY;
   const actual=rooms.map(r=>api.interiorSnapshot(r.id)),canvas=document.createElement('canvas');canvas.width=640;canvas.height=480;
   for(const r of actual)api.renderInterior(canvas,r.id,r,{x:0,y:0,z:24},{still:true});
   return {actual,report:api.interiorReleaseReport()};
  },c.batch.rooms),null,async page=>{
   await page.route('**/'+MANIFEST,route=>route.fulfill({status:200,contentType:'application/json',body:c.manifestBytes}));
   await page.route('**/'+c.descriptor.path,route=>route.fulfill({status:200,contentType:'application/json',body:c.batchBytes}));
  });
  assert.deepEqual(result.actual.map(I.content),c.batch.rooms.map(r=>I.content(r.after)));
  const native=result.report?.batches.find(b=>b.id===id);assert.deepEqual(native,{id,rooms:c.batch.rooms.length,operations:c.batch.rooms.reduce((n,r)=>n+r.operations.length,0)});report=native;
 }finally{await browser.close();}
 if((await baseline(root)).revision!==proof.revision||!originalManifest.equals(await fs.readFile(path.join(root,MANIFEST))))throw Error('World changed during interior verification');
 return {...c,originalManifest,original,proof,report:{...report,sourceRevision:proof.revision,draftSha256:sha(original),batchSha256:c.descriptor.sha256,nativeBrowserVerified:true,productionReady:false}};
}
async function stage(root,input,output,id){
 const resolved=path.resolve(output),realRoot=await fs.realpath(root),parent=await fs.realpath(path.dirname(resolved)),destination=path.join(parent,path.basename(resolved));
 if(destination===realRoot||destination.startsWith(realRoot+path.sep))throw Error('Stage must be outside game checkout');
 const c=await prepare(root,input,id);await fs.mkdir(destination);
 try{await fs.writeFile(path.join(destination,'original.json'),c.original,{flag:'wx'});await fs.writeFile(path.join(destination,'baseline-manifest.json'),c.originalManifest,{flag:'wx'});for(const [name,data] of [[MANIFEST,c.manifestBytes],[c.descriptor.path,c.batchBytes],['review.json',bytes(c.report)]]){const p=path.join(destination,name);await fs.mkdir(path.dirname(p),{recursive:true});await fs.writeFile(p,data,{flag:'wx'});}}catch(e){await fs.rm(destination,{recursive:true,force:true});throw e;}
 return c.report;
}
async function replaceManifest(root,before,after){
 const p=path.join(root,MANIFEST),temp=p+'.interior-'+crypto.randomBytes(8).toString('hex')+'.tmp';
 try{await fs.writeFile(temp,after,{flag:'wx'});if(!before.equals(await fs.readFile(p)))throw Error('Published manifest changed');await fs.rename(temp,p);}finally{await fs.rm(temp,{force:true});}
}
// Explicit publish is local only; Git commit and deployment are separate.
async function publish(root,input,id){
 const c=await prepare(root,input,id),p=path.join(root,c.descriptor.path);await fs.mkdir(path.dirname(p),{recursive:true});await fs.writeFile(p,c.batchBytes,{flag:'wx'});
 try{await replaceManifest(root,c.originalManifest,c.manifestBytes);}catch(e){await fs.rm(p,{force:true});throw e;}
 return {...c.report,localManifestActivated:true,productionReady:false};
}
async function rollback(root,id){
 const old=await fs.readFile(path.join(root,MANIFEST)),m=W.validateManifest(JSON.parse(old)),list=I.descriptors(m);
 if(list.at(-1)?.id!==id)throw Error('Only the latest interior batch can be rolled back');
 // Keep archived immutable batch data, and leave exterior batches intact.
 const next={...m,interiorBatches:list.slice(0,-1)};if(!next.interiorBatches.length)delete next.interiorBatches;
 await replaceManifest(root,old,bytes(next));return {id,localManifestRolledBack:true,productionReady:false};
}
module.exports={compile,prepare,stage,publish,rollback};
if(require.main===module)(async()=>{const [mode,input,a,b]=process.argv.slice(2);let r;if(mode==='stage'&&input&&a&&b)r=await stage(ROOT,input,a,b);else if(mode==='publish'&&input&&a&&!b)r=await publish(ROOT,input,a);else if(mode==='rollback'&&input&&!a)r=await rollback(ROOT,input);else throw Error('Usage: interior-compiler.cjs stage draft.json /outside/stage interior-name | publish draft.json interior-name | rollback interior-name');console.log(JSON.stringify(r,null,2));})().catch(e=>{console.error(e);process.exitCode=1});
