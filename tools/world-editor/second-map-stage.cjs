'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{original}=require('./second-map-source.cjs'),B=require('./batch-compiler.cjs'),P=require('./persistence.js'),{baseline}=require('./server.cjs'),{browserSession}=require('./compile-draft.cjs');
const root=path.resolve(__dirname,'../..');
async function stage(output){
 const raw=original(),draft=JSON.parse(raw),published=B.loadPublished(root);B.verifyBase(draft,root,published);
 const proof=await baseline(root),cells=P.validate(draft,{...proof,revision:draft.sourceRevision},proof.region.w*proof.region.scale,proof.region.h*proof.region.scale);
 assert.equal(cells.length,42968);assert.equal(B.partition(draft).length,43419);
 const input=output+'-original.json',evidenceFile=output+'-evidence.json';fs.writeFileSync(input,raw,{flag:'wx'});
 const {chromium}=require('playwright'),browser=await chromium.launch({headless:true});let native;
 try{
  native=await browserSession(browser,root,null,async page=>{
   const baselines=[],assets=new Map();
   for(let i=0;i<cells.length;i+=8000){
    const e=await page.evaluate(async chunk=>{const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY;return api.sceneryEvidence(chunk);},cells.slice(i,i+8000));
    baselines.push(...e.baselines);for(const a of e.assets)assets.set(a.id,a);
    console.log('Native evidence coverage: '+baselines.length+'/'+cells.length);
   }
   return {baselines,assets:[...assets.values()]};
  });
 }finally{await browser.close();}
 assert.equal(native.baselines.length,cells.length);assert.equal((await baseline(root)).revision,proof.revision);
 fs.writeFileSync(evidenceFile,JSON.stringify({format:'critters-native-scenery-evidence',version:1,draft,...native,inspectedSourceRevision:proof.revision}),{flag:'wx'});
 const report=B.stage({root,output,draftFile:input,evidenceFile,batchId:'batch-second-map'});
 const reasons={};for(const op of report.operations)if(op.status!=='compiled')reasons[op.reason]=(reasons[op.reason]||0)+1;
 const summary={counts:report.counts,readyForCandidate:report.readyForCandidate,reasons,productionReady:false};
 fs.writeFileSync(path.join(output,'summary.json'),JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify(summary,null,2));
 if(!report.readyForCandidate)process.exitCode=2;
 return report;
}
if(require.main===module)stage(path.resolve(process.argv[2])).catch(e=>{console.error(e);process.exitCode=1});
module.exports={stage};
