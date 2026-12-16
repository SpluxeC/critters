'use strict';
// Exercise real native release review in an isolated temporary checkout.
// This synthetic QA batch is never pushed or merged into a live branch.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process'),{randomBytes}=require('node:crypto');
const {chromium}=require('playwright'),{browserSession}=require('./compile-draft.cjs'),{baseline}=require('./server.cjs'),B=require('./batch-compiler.cjs'),R=require('./release-batch.cjs'),P=require('./persistence.js');
const root=path.resolve(__dirname,'../..'),temp=fs.mkdtempSync(path.join(os.tmpdir(),'critters-release-qa-')),checkout=path.join(temp,'checkout'),id='batch-native-release-qa-'+randomBytes(6).toString('hex'),refs=[];
const git=(r,args)=>execFileSync('git',['-C',r,...args],{encoding:'utf8'}).trim();
(async()=>{
 let worktree=false,browser;
 try{
  const originalHead=git(root,['rev-parse','HEAD']);
  git(root,['worktree','add','--detach',checkout,originalHead]);worktree=true;
  const proof=await baseline(checkout);
  browser=await chromium.launch({headless:true});
  const fixture=await browserSession(browser,checkout,null,page=>page.evaluate(async()=>{
   const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY,target=document.createElement('canvas');target.width=target.height=640;
   for(const chart of api.metadata().charts){
    for(let y=chart.y;y<chart.y+chart.h;y+=28)for(let x=chart.x;x<chart.x+chart.w;x+=28){
     api.renderViewport(target,{x,y,z:20},{still:true,layers:{}});
     for(let yy=y+2;yy<Math.min(y+26,chart.y+chart.h);yy++)for(let xx=x+2;xx<Math.min(x+26,chart.x+chart.w);xx++){
      const b=api.editCell(xx,yy);if(!b?.editable||b.asset||!b.sceneryInspected||b.map!==chart.id||!['grass','yard'].includes(b.terrain))continue;
      const c={x:xx,y:yy,map:b.map,localX:b.localX,localY:b.localY,asset:{id:'draft:1',assetId:'decor:flower-cluster',origin:'draft'}},ev=await api.sceneryEvidence([c]);
      if(ev.baselines[0]?.safe)return {cells:[c],ev};
     }
    }
   }throw Error('No inspected empty native scenery fixture');
  }));
  await browser.close();browser=null;
  const draft=P.pack({cells:fixture.cells},proof),draftFile=path.join(temp,'draft.json'),evidenceFile=path.join(temp,'evidence.json'),stage=path.join(temp,'stage');
  fs.writeFileSync(draftFile,JSON.stringify(draft));fs.writeFileSync(evidenceFile,JSON.stringify({format:'critters-native-scenery-evidence',version:1,draft,...fixture.ev}));
  const plan=B.stage({root:checkout,output:stage,draftFile,evidenceFile,batchId:id});assert.equal(plan.readyForCandidate,true);
  assert.equal(R.checkStage(checkout,stage).counts.compiled,1);
  const gitIdentity={name:'Critters release QA',email:'critters-qa@example.invalid'};
  const reviewed=await R.prepare(checkout,stage,{gitIdentity});refs.push(reviewed.branch);
  assert.equal(reviewed.reviewCommitCreated,true);assert.equal(reviewed.pushed,false);assert.equal(reviewed.productionReady,false);assert.equal(reviewed.native.checks.scenery,1);assert.equal(reviewed.global.passed,true);
  assert.equal(git(checkout,['rev-parse','HEAD']),originalHead);
  assert.equal(git(checkout,['show-ref','--verify','--hash','refs/heads/'+reviewed.branch]),reviewed.commit);
  git(checkout,['checkout','--detach',reviewed.commit]);
  const rolledBack=await R.prepare(checkout,id,{rollback:true,gitIdentity});refs.push(rolledBack.branch);
  assert.equal(rolledBack.rollback,true);assert.equal(rolledBack.global.passed,true);assert.equal(rolledBack.pushed,false);
  assert.deepEqual(JSON.parse(git(checkout,['show',rolledBack.commit+':data/world-edits/manifest.json'])).batches,JSON.parse(git(root,['show',originalHead+':data/world-edits/manifest.json'])).batches);
  assert.ok(git(checkout,['show',rolledBack.commit+':data/world-edits/batches/'+id+'.json']));
  assert.equal(git(root,['rev-parse','HEAD']),originalHead);
  console.log('Native staged batch and rollback review passed:',JSON.stringify({reviewed,rolledBack}));
 }finally{
  if(browser)await browser.close();
  if(worktree){git(root,['worktree','remove','--force',checkout]);for(const ref of refs)git(root,['branch','-D',ref]);}
  fs.rmSync(temp,{recursive:true,force:true});
 }
})().catch(e=>{console.error(e);process.exitCode=1});
