'use strict';
// Reinspect an already approved original draft directly in an isolated native
// browser, without opening the workspace or needing a new user export.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),B=require('./batch-compiler.cjs'),P=require('./persistence.js'),{baseline}=require('./server.cjs'),{browserSession}=require('./compile-draft.cjs');
async function stageApproved({root,draftFile,output,batchId}){
 const bytes=fs.readFileSync(draftFile),draft=JSON.parse(bytes),approval=B.ownerApproval(root,bytes,draft);
 if(!approval)throw Error('No owner approval for these exact original bytes');
 B.verifyBase(draft,root,B.loadPublished(root));
 const proof=await baseline(root);
 const cells=P.validate(draft,{revision:draft.sourceRevision,manifest:proof.manifest},proof.region.w*proof.region.scale,proof.region.h*proof.region.scale);
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'critters-approved-evidence-'));
 let browser;
 try{
  browser=await require('playwright').chromium.launch({headless:true});
  const native=await browserSession(browser,root,null,page=>page.evaluate(async cells=>{
   const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY;
   return api.sceneryEvidence(cells);
  },cells));
  if(native.baselines.length!==cells.length)throw Error('Native evidence coverage differs from approved draft');
  if((await baseline(root)).revision!==proof.revision)throw Error('Native checkout changed during evidence collection');
  const evidenceFile=path.join(temp,'evidence.json');
  fs.writeFileSync(evidenceFile,JSON.stringify({format:'critters-native-scenery-evidence',version:1,draft,...native,inspectedSourceRevision:proof.revision}),{flag:'wx'});
  return B.stage({root,output,draftFile,evidenceFile,batchId});
 }finally{try{if(browser)await browser.close()}finally{fs.rmSync(temp,{recursive:true,force:true})}}
}
module.exports={stageApproved};
if(require.main===module)(async()=>{
 const [draftFile,output,batchId]=process.argv.slice(2);
 if(!draftFile||!output||!batchId)throw Error('Usage: node tools/world-editor/stage-approved-draft.cjs original.json /outside/stage batch-first-map');
 const report=await stageApproved({root:path.resolve(__dirname,'../..'),draftFile,output,batchId});
 console.log(JSON.stringify({counts:report.counts,designApproval:report.designApproval,readyForCandidate:report.readyForCandidate,productionReady:false}));
 if(!report.readyForCandidate)process.exitCode=2;
})().catch(e=>{console.error(e);process.exitCode=1});
