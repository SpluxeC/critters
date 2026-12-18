'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),{browserSession}=require('./compile-draft.cjs'),{baseline}=require('./server.cjs'),B=require('./batch-compiler.cjs'),W=require('../../hoshino-world-edits.js'),Audit=require('./world-audit.js'),P=require('./persistence.js'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..');
(async()=>{const proof=await baseline(root),published=B.loadPublished(root),browser=await chromium.launch({headless:true});try{
 const fixture=await browserSession(browser,root,null,page=>page.evaluate(async()=>{
  const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY,target=document.createElement('canvas');target.width=target.height=640;
  for(const chart of api.metadata().charts)for(let y=chart.y;y<chart.y+chart.h;y+=26)for(let x=chart.x;x<chart.x+chart.w;x+=26){
   api.renderViewport(target,{x,y,z:20},{still:true,layers:{}});
   for(let yy=y+2;yy<Math.min(y+26,chart.y+chart.h-4);yy++)for(let xx=x+2;xx<Math.min(x+26,chart.x+chart.w-4);xx++){
    const b=api.editCell(xx,yy);if(!b||b.map!==chart.id||b.asset||!b.terrainEditable)continue;
    const p={action:'building-add',id:'building-draft:'+xx+','+yy,assetId:'town:orchard:home',name:'QA cottage',w:3,h:3,x:xx,y:yy};if(!api.newBuildingCheck(b,p))continue;
    const c={x:xx,y:yy,map:b.map,localX:b.localX,localY:b.localY,objectProposal:p},ev=await api.sceneryEvidence([c]);if(ev.baselines[0]?.buildingRecord)return {c,ev,audit:api.auditNativeWorld()};
   }
  }throw Error('No empty native new-building footprint found');
 }));
 const draft=P.pack({cells:[fixture.c]},proof),ev={format:'critters-native-scenery-evidence',version:1,draft,...fixture.ev},report=B.plan(draft,{evidence:ev,published:published.layers,batchId:'batch-new-building-qa'});assert.equal(report.readyForCandidate,true);
 const candidate=B.candidateFiles(report,crypto.createHash('sha256').update(JSON.stringify(draft)).digest('hex'),published);
 const live=await browserSession(browser,root,null,page=>page.evaluate(async batch=>{const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY,checks=await api.verifyPublishedBatch(batch),b=api.interiorAt(batch.buildings[0].x,batch.buildings[0].y),room=api.interiorSnapshot(b.id),canvas=document.createElement('canvas');canvas.width=640;canvas.height=480;api.renderInterior(canvas,room.id,room,{x:0,y:0,z:24},{still:true});return {checks,room,audit:api.auditNativeWorld()};},candidate.batch),null,async page=>{await page.route('**/'+W.MANIFEST,r=>r.fulfill({status:200,contentType:'application/json',body:candidate.manifestBytes}));await page.route('**/'+candidate.descriptor.path,r=>r.fulfill({status:200,contentType:'application/json',body:candidate.batchBytes}));});
 assert.equal(live.checks.checks.buildings,1);assert.equal(live.room.name,'QA cottage');const audit=Audit.compare(fixture.audit,live.audit,new Map(),[],candidate.batch.buildings);assert.equal(audit.newBuildings,1);assert.equal(audit.passed,true);console.log('Permanent building candidate verified:',JSON.stringify({checks:live.checks,audit}));
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
