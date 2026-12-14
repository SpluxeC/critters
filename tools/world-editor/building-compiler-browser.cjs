'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),{chromium}=require('playwright'),{createServer,baseline}=require('./server.cjs'),{stage}=require('./compile-draft.cjs'),P=require('./persistence.js');
const root=path.resolve(__dirname,'../..');
(async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'critters-building-qa-')),original=await fs.readFile(path.join(root,'game.js')),proof=await baseline(root);let browser,server;
 try{
  server=createServer(root,0);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:900}});await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!document.getElementById('export').disabled,{},{timeout:120000});
  const fixtures=await page.evaluate(async()=>{
   const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY,target=document.createElement('canvas');target.width=target.height=960;
   const candidates=api.gameplayEntities().filter(e=>e.kind==='building'&&e.eligible),found=[];
   for(const e of candidates){
    const chart=api.metadata().charts.find(c=>c.id===e.map);if(!chart)continue;
    for(let y=chart.y+2;y<chart.y+chart.h-e.h-2;y+=24)for(let x=chart.x+2;x<chart.x+chart.w-e.w-2;x+=24){
     api.renderViewport(target,{x:x-2,y:y-2,z:20},{still:true,layers:{}});
     for(let yy=y;yy<Math.min(y+24,chart.y+chart.h-e.h-2);yy++)for(let xx=x;xx<Math.min(x+24,chart.x+chart.w-e.w-2);xx++){
      const b=api.editCell(xx,yy),g={entity:{kind:'building',id:e.id}};if(!b?.editable||b.asset||!api.gameplayCheck(b,g,b.asset))continue;
      const c={map:e.map,x:xx,y:yy,localX:b.localX,localY:b.localY,gameplay:g};
      try{await api.entranceCompilePlan([c]);api.setDraft({cells:[c]});let r;try{r=api.validateDraft({cells:[c]})}finally{api.setDraft({cells:[]})}if(!r.totalErrors&&r.checkedWindows===r.totalWindows&&!r.issues.some(i=>i.code==='local-disconnection'))found.push({c,r})}catch(_){}
      if(found.length>=8)return {eligible:candidates.length,found};
     }
    }
   }
   return {eligible:candidates.length,found};
  });
  await browser.close();browser=null;await new Promise(resolve=>server.close(resolve));server=null;
  assert.ok(fixtures.found.length,'No inspected detached building destination; eligible sources: '+fixtures.eligible);let report,last;
  for(const [i,f] of fixtures.found.entries()){try{report=await stage(P.review(P.pack({cells:[f.c]},proof),f.r),path.join(temp,'candidate-'+i),root);break}catch(e){last=e;console.log('Rejected building candidate:',e.message)}}
  if(!report)throw last||Error('No verified building candidate');
  assert.equal(report.format,'critters-entrance-candidate');assert.ok(report.operations[0].source.w>=2);assert.equal(report.nativeCandidateBrowserVerified,true);assert.equal(report.productionReady,false);assert.deepEqual(await fs.readFile(path.join(root,'game.js')),original);assert.equal((await baseline(root)).revision,proof.revision);
  console.log('Native linked building candidate verified:',JSON.stringify(report));
 }finally{if(browser)await browser.close();if(server)await new Promise(resolve=>server.close(resolve));await fs.rm(temp,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
