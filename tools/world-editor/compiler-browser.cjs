'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {chromium}=require('playwright'),{createServer,baseline}=require('./server.cjs'),{stage}=require('./compile-draft.cjs'),P=require('./persistence.js');
const root=path.resolve(__dirname,'../..');
(async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'critters-compiler-qa-')),original=await fs.readFile(path.join(root,'game.js')),proof=await baseline(root);
 let browser,server,bundle;
 try{
  server=createServer(root,0);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!document.getElementById('export').disabled,{},{timeout:120000});
  const fixture=await page.evaluate(async()=>{
   const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY;
   const chart=api.metadata().charts.find(c=>c.id==='0d5f6b6d-ae76-4f69-9a67-6d8bf2424a31');
   if(!chart)throw Error('Hinode chart missing');
   const target=document.createElement('canvas');target.width=target.height=640;
   for(let y=chart.y;y<chart.y+chart.h;y+=30)for(let x=chart.x;x<chart.x+chart.w;x+=30){
    api.renderViewport(target,{x,y,z:20},{still:true,layers:{}});
    for(let yy=Math.max(y,chart.y+2);yy<Math.min(y+30,chart.y+chart.h-2);yy++)for(let xx=Math.max(x,chart.x+2);xx<Math.min(x+30,chart.x+chart.w-2);xx++){
     const b=api.editCell(xx,yy);if(!b?.editable||!b.sceneryInspected||b.asset)continue;
     const c={x:xx,y:yy,map:b.map,localX:b.localX,localY:b.localY,terrain:b.terrain==='road'?'path':'road'};
     try{await api.terrainCompilePlan([c])}catch(_){continue}
     api.setDraft({cells:[c]});let r;try{r=api.validateDraft({cells:[c]})}finally{api.setDraft({cells:[]})}
     if(r.totalErrors||r.checkedWindows!==r.totalWindows)throw Error('Existing native validation prevents compiler fixture: '+JSON.stringify(r.issues.slice(0,5)));
     return {c,r};
    }
   }
   throw Error('No safe Hinode terrain compiler fixture');
  });
  bundle=P.review(P.pack({cells:[fixture.c]},proof),fixture.r);
  await browser.close();browser=null;await new Promise(resolve=>server.close(resolve));server=null;
  const dest=path.join(temp,'candidate'),report=await stage(bundle,dest,root);
  assert.equal(report.operations.length,1);assert.equal(report.nativeCandidateBrowserVerified,true);assert.equal(report.productionReady,false);
  assert.notDeepEqual(await fs.readFile(path.join(dest,'game.js')),original);
  assert.deepEqual(await fs.readFile(path.join(root,'game.js')),original);
  assert.equal((await baseline(root)).revision,proof.revision);
  await assert.rejects(stage(bundle,dest,root),/already exists/);
  await assert.rejects(stage({...bundle,draft:{...bundle.draft,sourceRevision:'stale'}},path.join(temp,'stale'),root),/revision differs/);
  console.log('Native staged terrain compiler verified:',JSON.stringify(report));
 }finally{if(browser)await browser.close();if(server)await new Promise(resolve=>server.close(resolve));await fs.rm(temp,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
