'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright'),{browserSession}=require('./compile-draft.cjs'),{baseline}=require('./server.cjs'),W=require('./world-audit.js');
(async()=>{
 const root=path.resolve(__dirname,'../..'),proof=await baseline(root),browser=await chromium.launch({headless:true});
 try{
  const audit=await browserSession(browser,root,null,page=>page.evaluate(async()=>{const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY;return api.auditNativeWorld()}));
  const again=await browserSession(browser,root,null,page=>page.evaluate(async()=>{const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY;return api.auditNativeWorld()}));
  const result=W.compare(audit,again);assert.ok(result.maps>=34);assert.ok(result.detailCells>=70080);assert.equal(result.capabilityProfiles,13);assert.ok(result.links>0);assert.ok(result.seams>0);assert.equal((await baseline(root)).revision,proof.revision);
  console.log('Native world audit coverage:',JSON.stringify(result));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
