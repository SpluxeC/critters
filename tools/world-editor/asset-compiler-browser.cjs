'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {chromium}=require('playwright'),{createServer,baseline}=require('./server.cjs'),{stage}=require('./compile-draft.cjs'),P=require('./persistence.js');
const root=path.resolve(__dirname,'../..');
(async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'critters-asset-qa-')),original=await fs.readFile(path.join(root,'game.js')),proof=await baseline(root);
 let browser,server;
 try{
  server=createServer(root,0);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:900}});await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!document.getElementById('export').disabled,{},{timeout:120000});
  const fixture=await page.evaluate(async()=>{
   const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY;
   const target=document.createElement('canvas');target.width=target.height=640;
   const fresh={id:'draft:1',assetId:'decor:flower-cluster',origin:'draft'};
   const charts=api.metadata().charts;
   for(const chart of charts){
    let native=null;const empty=[];
    for(let y=chart.y;y<chart.y+chart.h;y+=30)for(let x=chart.x;x<chart.x+chart.w;x+=30){
     api.renderViewport(target,{x,y,z:20},{still:true,layers:{}});
     for(let yy=Math.max(y,chart.y+2);yy<Math.min(y+30,chart.y+chart.h-2);yy++)for(let xx=Math.max(x,chart.x+2);xx<Math.min(x+30,chart.x+chart.w-2);xx++){
      const b=api.editCell(xx,yy);if(!b?.editable||b.groundSource!=='settlement-ground'||b.asset&&native||!b.asset&&empty.length>=2)continue;
      const c={x:xx,y:yy,map:b.map,localX:b.localX,localY:b.localY,asset:b.asset?null:fresh};
      try{await api.assetCompilePlan([c])}catch(_){continue}
      if(b.asset)native={c,asset:b.asset};else empty.push(c);
     }
     if(native&&empty.length>=2){
      const cells=[native.c,{...empty[0],asset:native.asset},empty[1]];
      await api.assetCompilePlan(cells);api.setDraft({cells});let r;try{r=api.validateDraft({cells})}finally{api.setDraft({cells:[]})}
      if(r.totalErrors||r.checkedWindows!==r.totalWindows)throw Error('Native validation prevents asset fixture: '+JSON.stringify(r.issues.slice(0,5)));
      return {cells,r};
     }
    }
   }
   throw Error('No native decoration move/placement fixture');
  });
  const bundle=P.review(P.pack({cells:fixture.cells},proof),fixture.r);
  await browser.close();browser=null;await new Promise(resolve=>server.close(resolve));server=null;
  const dest=path.join(temp,'candidate'),report=await stage(bundle,dest,root);
  assert.equal(report.format,'critters-decoration-candidate');assert.equal(report.operations.length,3);assert.equal(report.nativeCandidateBrowserVerified,true);assert.equal(report.productionReady,false);
  assert.equal(report.operations.filter(o=>o.after===null).length,1);
  assert.deepEqual(await fs.readFile(path.join(root,'game.js')),original);assert.equal((await baseline(root)).revision,proof.revision);
  console.log('Native decoration move and placement candidate verified:',JSON.stringify(report));
 }finally{if(browser)await browser.close();if(server)await new Promise(resolve=>server.close(resolve));await fs.rm(temp,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
