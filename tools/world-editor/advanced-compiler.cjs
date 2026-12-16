'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),W=require('../../hoshino-world-edits.js'),A=require('../../hoshino-advanced-edits.js'),{baseline}=require('./server.cjs'),{browserSession}=require('./compile-draft.cjs');
const root=path.resolve(__dirname,'../..'),bytes=o=>Buffer.from(JSON.stringify(o,null,2)+'\n'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
async function prepare(input,id){
 if(!/^advanced-[a-z0-9-]{1,64}$/.test(id))throw Error('Invalid release ID');
 const raw=await fs.readFile(input),draft=JSON.parse(raw),proof=await baseline(root),p=path.join(root,W.MANIFEST),old=await fs.readFile(p),manifest=W.validateManifest(JSON.parse(old));
 if(draft.format!=='critters-advanced-world-draft'||draft.version!==1||!W.same(draft.base,proof.manifest)||(manifest.advancedBatches||[]).some(d=>d.id===id))throw Error('Draft baseline or release ID mismatch');
 const batch=A.validate({format:'critters-advanced-world-batch',version:1,id,operations:draft.operations},id),data=bytes(batch),desc={id,path:'data/world-edits/advanced/'+id+'.json',bytes:data.length,sha256:sha(data)},next=bytes(W.validateManifest({...manifest,advancedBatches:[...(manifest.advancedBatches||[]),desc]}));
 const {chromium}=require('playwright'),browser=await chromium.launch({headless:true});try{
  const result=await browserSession(browser,root,null,page=>page.evaluate(async ops=>{const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY;return {report:api.advancedReport(),actual:ops.map(o=>{if(o.type==='npc')return api.advancedActor(o.map,o.id);const p=api.project({map:o.map,x:o.x,y:o.y});return api.advancedCollision(p.x,p.y)?.mode;})};},batch.operations),null,async page=>{
   await page.route('**/'+W.MANIFEST,r=>r.fulfill({status:200,contentType:'application/json',body:next}));
   await page.route('**/'+desc.path,r=>r.fulfill({status:200,contentType:'application/json',body:data}));
  });
  assert.deepEqual(result.report?.find(x=>x.id===id),{id,operations:batch.operations.length});assert.deepEqual(result.actual,batch.operations.map(o=>o.type==='npc'?{facing:o.facing,routine:o.routine,patrol:o.patrol}:o.mode));
 }finally{await browser.close();}
 if(!(await fs.readFile(p)).equals(old)||(await baseline(root)).revision!==proof.revision)throw Error('World changed during verification');
 return {desc,data,next,old,report:{id,operations:batch.operations.length,nativeBrowserVerified:true,draftSha256:sha(raw)}};
}
async function run(mode,input,id,output){
 const c=await prepare(input,id);
 if(mode==='stage'){const dir=path.resolve(output);if(dir===root||dir.startsWith(root+path.sep))throw Error('Stage outside checkout');await fs.mkdir(dir);for(const [name,data] of [[W.MANIFEST,c.next],[c.desc.path,c.data],['review.json',bytes(c.report)],['baseline-manifest.json',c.old]]){const p=path.join(dir,name);await fs.mkdir(path.dirname(p),{recursive:true});await fs.writeFile(p,data,{flag:'wx'});}}
 else if(mode==='publish'){const p=path.join(root,c.desc.path),m=path.join(root,W.MANIFEST),tmp=m+'.advanced.tmp';await fs.mkdir(path.dirname(p),{recursive:true});await fs.writeFile(p,c.data,{flag:'wx'});try{await fs.writeFile(tmp,c.next,{flag:'wx'});if(!(await fs.readFile(m)).equals(c.old))throw Error('Manifest changed');await fs.rename(tmp,m);}catch(e){await fs.rm(p,{force:true});throw e;}finally{await fs.rm(tmp,{force:true});}}
 else throw Error('Use stage or publish');return c.report;
}
module.exports={prepare,run};
if(require.main===module)(async()=>{const [mode,input,id,output]=process.argv.slice(2);if(!input||!id||mode==='stage'&&!output)throw Error('Usage: advanced-compiler.cjs stage draft.json advanced-name /outside/stage OR publish draft.json advanced-name');console.log(await run(mode,input,id,output));})().catch(e=>{console.error(e);process.exitCode=1});
