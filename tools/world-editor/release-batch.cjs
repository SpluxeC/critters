'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const W=require('../../hoshino-world-edits.js'),B=require('./batch-compiler.cjs'),P=require('./persistence.js'),Audit=require('./world-audit.js');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),read=(root,p)=>fs.readFileSync(path.join(root,p)),json=(root,p)=>JSON.parse(read(root,p));
const git=(root,args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8',maxBuffer:16*1024*1024}).trim();
const equalBytes=(a,b,label)=>{if(!a.equals(b))throw Error(label+' bytes differ')};
function checkStage(root,stage){
 const original=read(stage,'original-draft.json'),draft=JSON.parse(original),evidence=json(stage,'original-evidence.json'),report=json(stage,'report.json'),published=B.loadPublished(root);
 equalBytes(read(stage,'baseline-manifest.json'),published.manifestBytes,'Active manifest');
 B.verifyBase(draft,root,published);
 const world=json(root,'data/hoshino-world-design-09.critters.json');
 P.validate(draft,{revision:draft.sourceRevision,manifest:draft.base},world.region.w*world.tileScale,world.region.h*world.tileScale);
 const catalog=new Set(json(root,'assets/hoshino-decoration/catalog.json').entries.map(e=>e.id));
 const computed=B.annotateApproval(B.plan(draft,{evidence,published:published.layers,batchId:report.batchId,catalog}),B.ownerApproval(root,original,draft));
 if(!computed.readyForCandidate||computed.counts.pending||computed.counts.operations!==computed.counts.compiled)throw Error('Uncompiled original draft actions remain');
 if(!W.same(report,{...computed,draftSha256:sha(original)}))throw Error('Staged ledger differs from independently rebuilt plan');
 const c=B.candidateFiles(computed,sha(original),published);
 equalBytes(read(stage,W.MANIFEST),c.manifestBytes,'Candidate manifest');equalBytes(read(stage,c.descriptor.path),c.batchBytes,'Candidate batch');
 return {...c,counts:computed.counts,draftSha256:sha(original),evidenceSha256:sha(read(stage,'original-evidence.json'))};
}
function checkRollback(root,id){
 const published=B.loadPublished(root),last=published.manifest.batches.at(-1);
 if(!last||last.id!==id)throw Error('Only the latest active batch can be rolled back; later dependencies must be removed first');
 const manifest={...published.manifest,batches:published.manifest.batches.slice(0,-1)};
 W.buildLayers(manifest,published.batches.slice(0,-1));
 return {id,manifestBytes:Buffer.from(JSON.stringify(manifest,null,2)+'\n'),archivedBatch:last.path,batch:published.batches.at(-1)};
}
function cleanHead(root){
 if(git(root,['status','--porcelain','--untracked-files=no']))throw Error('Commit or discard tracked changes before preparing a release');
 return git(root,['rev-parse','HEAD']);
}
function writeCandidate(worktree,c){
 const file=path.join(worktree,c.descriptor.path);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,c.batchBytes,{flag:'wx'});fs.writeFileSync(path.join(worktree,W.MANIFEST),c.manifestBytes);
}
async function prepare(root,arg,{rollback=false,gitIdentity=null}={}){
 const base=cleanHead(root),c=rollback?checkRollback(root,arg):checkStage(root,arg),id=rollback?c.id:c.descriptor.id;
 const branch='world-edit-review/'+(rollback?'rollback-':'')+id;
 try{git(root,['show-ref','--verify','--quiet','refs/heads/'+branch]);throw Error('Review branch already exists: '+branch)}catch(e){if(e.status!==1)throw e}
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'critters-release-')),worktree=path.join(tmp,'checkout');
 let browser,added=false;
 try{
  git(root,['worktree','add','--detach',worktree,base]);added=true;
  // Verify against a pristine committed checkout. No user saves or live server.
  const {chromium}=require('playwright'),{browserSession}=require('./compile-draft.cjs');
  browser=await chromium.launch({headless:true});
  const audit=page=>page.evaluate(async()=>{const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY;return api.auditNativeWorld({excludeEditorGates:true})});
  const before=await browserSession(browser,worktree,null,audit);
  if(rollback)fs.writeFileSync(path.join(worktree,W.MANIFEST),c.manifestBytes);else writeCandidate(worktree,c);
  const candidate=await browserSession(browser,worktree,null,async page=>{
   const native=rollback?null:await page.evaluate(async batch=>{const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY;return api.verifyPublishedBatch(batch)},c.batch);
   return {native,audit:await audit(page)};
  });
  const gateEdits=(c.batch.rules||[]).filter(r=>r.kind==='gate').map(r=>rollback?{...r,before:r.after,after:r.before}:r);
  const moves=Audit.expectedDoorMoves((c.batch.entrances||[]).map(v=>({map:v.map,x:v.localX,y:v.localY,source:v.source})),['entrance']);
  if(rollback)for(const v of moves.values()){const p=v.from;v.from=v.to;v.to=p}
  const global=Audit.compare(before,candidate.audit,moves,gateEdits,c.batch.buildings||[],rollback);
  if(!rollback){
   const expected=Object.fromEntries(['scenery','terrain','encounters','construction','objects','rules','layered','entrances',...(c.batch.buildings?.length?['buildings']:[])].map(k=>[k,c.batch[k]?.length||0]));
   if(!W.same(candidate.native?.checks,expected)||candidate.native.batchId!==id||candidate.native.capabilityProfiles!==13)throw Error('Incomplete native per-record acceptance');
  }
  if(cleanHead(root)!==base)throw Error('Source checkout changed during candidate review');
  const names=rollback?[W.MANIFEST]:[W.MANIFEST,c.descriptor.path];
  git(worktree,['add','--',...names]);
  const actual=git(worktree,['diff','--cached','--name-only']).split('\n').filter(Boolean).sort();
  if(!W.same(actual,names.sort()))throw Error('Unexpected release commit files');
  const commitMessage=(rollback?'Rollback active world batch ':'Publish reviewed world batch ')+id;
  const author=gitIdentity?['-c','user.name='+gitIdentity.name,'-c','user.email='+gitIdentity.email]:[];
  git(worktree,[...author,'commit','-m',commitMessage]);
  const commit=git(worktree,['rev-parse','HEAD']);git(root,['branch',branch,commit]);
  return {format:'critters-world-release-review',version:1,base,commit,branch,batchId:id,rollback,global,native:candidate.native,manifestSha256:sha(c.manifestBytes),...(rollback?{archivedBatch:c.archivedBatch}:{draftSha256:c.draftSha256,evidenceSha256:c.evidenceSha256,counts:c.counts,batchSha256:c.descriptor.sha256}),reviewCommitCreated:true,pushed:false,productionReady:false};
 }finally{if(browser)await browser.close();if(added)git(root,['worktree','remove','--force',worktree]);fs.rmSync(tmp,{recursive:true,force:true})}
}
module.exports={checkStage,checkRollback,prepare};
if(require.main===module){
 const [mode,arg]=process.argv.slice(2),root=path.resolve(__dirname,'../..');
 (async()=>{if(!arg||!['check','prepare','rollback'].includes(mode))throw Error('Usage: node release-batch.cjs check|prepare /outside/stage OR rollback batch-id');
  if(mode==='check'){const c=checkStage(root,arg);console.log(JSON.stringify({batchId:c.descriptor.id,counts:c.counts,manifestSha256:sha(c.manifestBytes),productionReady:false},null,2));return}
  console.log(JSON.stringify(await prepare(root,arg,{rollback:mode==='rollback'}),null,2));
 })().catch(e=>{console.error(e);process.exitCode=1});
}
