'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),{chromium}=require('playwright'),{createServer,baseline}=require('./server.cjs'),{stage}=require('./compile-draft.cjs'),P=require('./persistence.js');
const root=path.resolve(__dirname,'../..'),B=require('./batch-compiler.cjs'),R=require('./release-batch.cjs'),{execFileSync}=require('node:child_process'),{randomBytes}=require('node:crypto');
(async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'critters-entrance-qa-')),original=await fs.readFile(path.join(root,'game.js')),proof=await baseline(root);
 let browser,server;
 try{
  server=createServer(root,0);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:900}});await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!document.getElementById('export').disabled,{},{timeout:120000});
  const fixtures=await page.evaluate(async()=>{
   const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY,target=document.createElement('canvas');target.width=target.height=320;const found=[];
   for(const e of api.gameplayEntities().filter(e=>e.eligible&&e.kind==='entrance')){
    for(const dx of [-1,1]){const w=api.project({map:e.map,x:e.x+dx,y:e.y});if(!w)continue;
     api.renderViewport(target,{x:w.x-5,y:w.y-5,z:20},{still:true,layers:{}});
     const b=api.editCell(w.x,w.y);if(b?.entranceTarget?.id!==e.id)continue;
     const c={x:w.x,y:w.y,map:e.map,localX:e.x+dx,localY:e.y,gameplay:{entity:{kind:'entrance',id:e.id}}};
     try{await api.entranceCompilePlan([c]);api.setDraft({cells:[c]});let r;try{r=api.validateDraft({cells:[c]})}finally{api.setDraft({cells:[]})}if(!r.totalErrors&&r.checkedWindows===r.totalWindows)found.push({c,r,ev:await api.sceneryEvidence([c])})}catch(_){}
     if(found.length>=12)return found;
    }
   }
   return found;
  });
  await browser.close();browser=null;await new Promise(resolve=>server.close(resolve));server=null;
  assert.ok(fixtures.length,'No eligible native facade fixture');let report,last,chosen;
  for(const [i,f] of fixtures.entries()){try{report=await stage(P.review(P.pack({cells:[f.c]},proof),f.r),path.join(temp,'candidate-'+i),root);chosen=f;break}catch(e){last=e;console.log('Rejected facade candidate:',e.message)}}
  if(!report)throw last||Error('No verified candidate');
  assert.equal(report.format,'critters-entrance-candidate');assert.equal(report.nativeCandidateBrowserVerified,true);assert.equal(report.productionReady,false);assert.deepEqual(await fs.readFile(path.join(root,'game.js')),original);assert.equal((await baseline(root)).revision,proof.revision);
  console.log('Native reciprocal entrance candidate verified:',JSON.stringify(report));
  const d=P.pack({cells:[chosen.c]},proof),draftFile=path.join(temp,'draft.json'),evidenceFile=path.join(temp,'evidence.json'),staged=path.join(temp,'release'),id='batch-native-entrance-qa-'+randomBytes(6).toString('hex');
  await fs.writeFile(draftFile,JSON.stringify(d));await fs.writeFile(evidenceFile,JSON.stringify({format:'critters-native-scenery-evidence',version:1,draft:d,...chosen.ev}));
  const plan=B.stage({root,output:staged,draftFile,evidenceFile,batchId:id});assert.equal(plan.readyForCandidate,true);assert.equal(plan.entrances.length,1);
  let review;try{review=await R.prepare(root,staged,{gitIdentity:{name:'Critters entrance QA',email:'critters-qa@example.invalid'}});assert.equal(review.native.checks.entrances,1);assert.equal(review.global.passed,true);assert.equal(review.pushed,false);console.log('Permanent native entrance release review verified:',JSON.stringify(review));}finally{if(review?.branch)execFileSync('git',['-C',root,'branch','-D',review.branch]);}
 }finally{if(browser)await browser.close();if(server)await new Promise(resolve=>server.close(resolve));await fs.rm(temp,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
