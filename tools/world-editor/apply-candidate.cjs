'use strict';
// Explicit PC-only transaction. No commit, push, browser storage or deployment.
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const {baseline}=require('./server.cjs'),{stage,browserSession}=require('./compile-draft.cjs'),P=require('./persistence.js'),S=require('./save-recovery.cjs');
const ROOT=path.resolve(__dirname,'../..'),FILES=['game.js','hoshino-navigation.js'],FORMAT='critters-local-map-transaction',digest=b=>crypto.createHash('sha256').update(b).digest('hex');
const isHash=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
async function plainFile(p){const st=await fs.lstat(p);if(!st.isFile()||st.isSymbolicLink())throw Error('Not a regular file: '+p);return fs.readFile(p)}
async function externalPath(root,p){
 const r=await fs.realpath(root),parent=await fs.realpath(path.dirname(path.resolve(p))),out=path.join(parent,path.basename(path.resolve(p)));
 if(out===r||out.startsWith(r+path.sep))throw Error('Backup and save files must be outside the checkout');
 return out;
}
async function durableNew(p,data,mode=0o600){const f=await fs.open(p,'wx',mode);try{await f.writeFile(data);await f.sync()}finally{await f.close()}}
async function replaceFile(p,data,mode){
 const tmp=path.join(path.dirname(p),'.critters-map-'+crypto.randomUUID()+'.tmp');
 try{await durableNew(tmp,data,mode);await fs.rename(tmp,p)}finally{await fs.rm(tmp,{force:true})}
}
async function withLock(root,fn){
 const lock=path.join(root,'.critters-editor-apply.lock');try{await fs.mkdir(lock)}catch(e){if(e.code==='EEXIST')throw Error('Map transaction locked; verify no application process is running before removing a stale empty lock directory');throw e}
 try{return await fn()}finally{await fs.rmdir(lock)}
}
function validateJournal(j,root){
 if(!j||j.format!==FORMAT||j.version!==1||j.root!==root||!isHash(j.sourceRevision)||!Array.isArray(j.files)||j.files.length<1||j.files.length>FILES.length||j.files[0]?.name!=='game.js')throw Error('Invalid or foreign backup journal');
 const seen=new Set();for(const f of j.files){if(!FILES.includes(f.name)||seen.has(f.name)||!isHash(f.before)||!isHash(f.after)||f.before===f.after||!Number.isInteger(f.mode)||f.mode<0||f.mode>0o777)throw Error('Invalid backup file manifest');seen.add(f.name)}
 return j;
}
async function readJournal(root,backup){
 const dir=await fs.realpath(await externalPath(root,backup));
 if(dir!==await externalPath(root,backup))throw Error('Backup directory must not be a symlink');
 const j=validateJournal(JSON.parse(await plainFile(path.join(dir,'journal.json'))),root);
 return {dir,j};
}
async function classify(root,dir,j){
 const entries=[];
 for(const f of j.files){
  const dest=path.join(root,f.name),original=await plainFile(path.join(dir,'original',f.name)),candidate=await plainFile(path.join(dir,'candidate',f.name)),current=await plainFile(dest);
  if(digest(original)!==f.before||digest(candidate)!==f.after)throw Error('Backup or candidate bytes changed: '+f.name);
  const now=digest(current),state=now===f.before?'original':now===f.after?'candidate':null;
  if(!state)throw Error('Refusing to overwrite unrelated changes: '+f.name);
  entries.push({f,dest,original,candidate,state});
 }
 return entries;
}
async function restoreEntries(entries){
 for(const e of entries){
  const now=digest(await plainFile(e.dest));if(now!==e.f.before&&now!==e.f.after)throw Error('Recovery conflict: '+e.f.name);
  if(now===e.f.after)await replaceFile(e.dest,e.original,e.f.mode);
 }
}
async function rollback(root,backup){
 root=await fs.realpath(root);
 return withLock(root,async()=>{const {dir,j}=await readJournal(root,backup),entries=await classify(root,dir,j);await restoreEntries(entries);for(const e of entries)if(digest(await plainFile(e.dest))!==e.f.before)throw Error('Rollback verification failed');return {restored:true,files:j.files.map(f=>f.name),backup:dir}});
}
async function createJournal(root,dir,report,proof){
 if(report.sourceRevision!==proof.revision||report.nativeCandidateBrowserVerified!==true||report.productionReady!==false)throw Error('Candidate was not verified against this checkout');
 const entries=[{name:'game.js',before:report.sourceSha256,after:report.candidateSha256}];
 if(report.navigationSourceSha256||report.navigationCandidateSha256)entries.push({name:'hoshino-navigation.js',before:report.navigationSourceSha256,after:report.navigationCandidateSha256});
 await fs.mkdir(path.join(dir,'original'),{mode:0o700});
 for(const f of entries){const dest=path.join(root,f.name),st=await fs.lstat(dest),original=await plainFile(dest),candidate=await plainFile(path.join(dir,'candidate',f.name));f.mode=st.mode&0o777;if(digest(original)!==f.before||digest(candidate)!==f.after)throw Error('Source/candidate changed: '+f.name);new vm.Script(candidate.toString('utf8'));await durableNew(path.join(dir,'original',f.name),original)}
 const journal=validateJournal({format:FORMAT,version:1,root,sourceRevision:proof.revision,files:entries},root);
 // Journal is written last, before any checkout write. It is immutable and
 // sufficient to recover a partially applied transaction after a crash.
 await durableNew(path.join(dir,'journal.json'),JSON.stringify(journal,null,2)+'\n');return journal;
}
async function install(root,dir,j,verifyRevision=()=>baseline(root)){
 return withLock(root,async()=>{
  if((await verifyRevision()).revision!==j.sourceRevision)throw Error('Checkout changed since review; recompile the draft');
  const entries=await classify(root,dir,j);if(entries.some(e=>e.state!=='original'))throw Error('Candidate already applied or partially applied; rollback first');
  try{for(const e of entries){if(digest(await plainFile(e.dest))!==e.f.before)throw Error('Checkout file changed during apply');await replaceFile(e.dest,e.candidate,e.f.mode)}
   for(const e of entries)if(digest(await plainFile(e.dest))!==e.f.after)throw Error('Application verification failed');
  }catch(error){try{await restoreEntries(entries)}catch(recovery){throw Error('Application interrupted; use explicit rollback with the retained journal. '+recovery.message,{cause:error})}throw error}
  return {applied:true,files:j.files.map(f=>f.name),backup:dir,productionReady:false};
 });
}
async function prepareOfflineSave(root,dir,raw,report){
 const s=S.parseSave(raw),p=s.hoshinoPosition,{chromium}=require('playwright'),browser=await chromium.launch({headless:true});
 try{
  const reachable=await browserSession(browser,root,null,page=>page.evaluate(async p=>{const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY;return api.saveRecoveryReachable(p)},p));
  const candidate=await fs.readFile(path.join(dir,'candidate','game.js'),'utf8'),nav=report.navigationCandidateSha256?await fs.readFile(path.join(dir,'candidate','hoshino-navigation.js'),'utf8'):null;
  const accepted=await browserSession(browser,root,candidate,page=>page.evaluate(async points=>{const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY;return api.saveRecoveryAccepted(points)},reachable),nav);
  const result=S.recoverSave(raw,reachable,accepted);
  await durableNew(path.join(dir,'save-original.json'),raw);await durableNew(path.join(dir,'save-recovered.json'),result.raw);
  await durableNew(path.join(dir,'save-review.json'),JSON.stringify({from:result.from,to:result.to,changed:result.changed,scope:'initial capability; native same-map four-step old-world reachability; offline copy only'},null,2)+'\n');
  return {changed:result.changed,from:result.from,to:result.to};
 }finally{await browser.close()}
}
async function applyReviewed(bundle,backup,{root=ROOT,savePath=null}={}){
 root=await fs.realpath(root);const dir=await externalPath(root,backup),proof=await baseline(root);
 let raw=null;if(savePath){const p=await externalPath(root,savePath);if(await fs.realpath(p)!==p)throw Error('Save input must not be a symlink');raw=(await plainFile(p)).toString('utf8');S.parseSave(raw)}
 await fs.mkdir(dir,{mode:0o700});
 // Fresh native browser staging, never trust a user-edited review.json alone.
 // Failed staging leaves the external directory for inspection, no source writes.
 const report=await stage(bundle,path.join(dir,'candidate'),root);
 if(report.worldAudit?.passed!==true)throw Error('Candidate-wide native progression audit is required');
 const recovery=raw===null?null:await prepareOfflineSave(root,dir,raw,report);
 const j=await createJournal(root,dir,report,proof);
 const result=await install(root,dir,j);
 return {...result,saveRecovery:recovery,notice:'Local checkout only. Close/restart game and editor; no commit or deployment. Full regression and owner approval still required.'};
}
if(require.main===module)(async()=>{
 const [mode,input,backup,...extra]=process.argv.slice(2);
 if(mode==='--rollback-local'&&input&&!backup)return console.log(JSON.stringify(await rollback(ROOT,input),null,2));
 if(mode!=='--apply-local'||!input||!backup||extra.length!==0&&(extra.length!==2||extra[0]!=='--save'))throw Error('Usage: node tools/world-editor/apply-candidate.cjs --apply-local reviewed.json /absolute/new/backup-folder [--save /absolute/exported-save.json] OR --rollback-local /absolute/backup-folder');
 const st=await fs.stat(input);if(st.size>P.MAX_BYTES*2)throw Error('Review bundle exceeds size limit');
 console.log(JSON.stringify(await applyReviewed(JSON.parse(await plainFile(input)),backup,{savePath:extra[1]}),null,2));
})().catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={applyReviewed,rollback,createJournal,install,validateJournal,classify,externalPath,digest};
