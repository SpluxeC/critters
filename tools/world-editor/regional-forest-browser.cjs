'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),{chromium}=require('playwright'),{createServer,baseline}=require('./server.cjs'),{stage}=require('./compile-draft.cjs'),P=require('./persistence.js');
const root=path.resolve(__dirname,'../..');
(async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'critters-regional-forest-qa-')),original=await fs.readFile(path.join(root,'game.js')),proof=await baseline(root);let browser,server;
 try{
  server=createServer(root,0);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:900}});await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!document.getElementById('export').disabled,{},{timeout:120000});
  const fixtures=await page.evaluate(async()=>{
   const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY,target=document.createElement('canvas');target.width=target.height=640;
   const found=[],seen=new Set(),meta=api.metadata();
   for(const chart of meta.charts){
    for(let y=Math.max(2,chart.y-40);y<Math.min(meta.height-30,chart.y+chart.h+40);y+=28)for(let x=Math.max(2,chart.x-40);x<Math.min(meta.width-30,chart.x+chart.w+40);x+=28){
     if(x>=chart.x&&x+28<chart.x+chart.w&&y>=chart.y&&y+28<chart.y+chart.h)continue;
     api.renderViewport(target,{x,y,z:20},{still:true,layers:{}});
     for(let yy=y+2;yy<y+26;yy++)for(let xx=x+2;xx<x+26;xx++){
      const b=api.editCell(xx,yy),k=xx+','+yy;if(seen.has(k)||b?.map!=='region'||!b.editable||b.asset||!b.groundSource?.startsWith('regional-')||b.terrain!=='grass')continue;seen.add(k);
      const c={map:'region',x:xx,y:yy,localX:xx,localY:yy,asset:{id:'draft:1',assetId:'forest:tree:woodland:small',origin:'draft',boundary:true}};
      try{await api.forestCompilePlan([c]);api.setDraft({cells:[c]});let r;try{r=api.validateDraft({cells:[c]})}finally{api.setDraft({cells:[]})}if(!r.totalErrors&&r.checkedWindows===r.totalWindows&&!r.issues.some(i=>i.code==='local-disconnection'))found.push({c,r})}catch(_){}
      if(found.length>=8)return found;
     }
    }
   }
   return found;
  });
  await browser.close();browser=null;await new Promise(resolve=>server.close(resolve));server=null;
  assert.ok(fixtures.length,'No inspected regional forest boundary fixture');let report,last;
  for(const [i,f] of fixtures.entries()){try{report=await stage(P.review(P.pack({cells:[f.c]},proof),f.r),path.join(temp,'candidate-'+i),root);break}catch(e){last=e;console.log('Rejected regional candidate:',e.message)}}
  if(!report)throw last||Error('No verified regional candidate');
  assert.equal(report.format,'critters-forest-candidate');assert.deepEqual(report.categories,['forest']);assert.equal(report.operations[0].mode,'plant');assert.equal(report.operations[0].boundary,true);assert.equal(report.operations[0].map,'region');assert.equal(report.nativeCandidateBrowserVerified,true);assert.equal(report.productionReady,false);assert.deepEqual(await fs.readFile(path.join(root,'game.js')),original);assert.equal((await baseline(root)).revision,proof.revision);
  console.log('Regional solid forest candidate verified:',JSON.stringify(report));
 }finally{if(browser)await browser.close();if(server)await new Promise(resolve=>server.close(resolve));await fs.rm(temp,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
