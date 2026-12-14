'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {chromium}=require('playwright'),{createServer,baseline}=require('./server.cjs'),{stage}=require('./compile-draft.cjs'),P=require('./persistence.js');
const root=path.resolve(__dirname,'../..');
(async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'critters-forest-qa-')),original=await fs.readFile(path.join(root,'game.js')),proof=await baseline(root);
 let browser,server;
 try{
  server=createServer(root,0);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:900}});await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!document.getElementById('export').disabled,{},{timeout:120000});
  const fixture=await page.evaluate(async()=>{
   const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY,target=document.createElement('canvas');target.width=target.height=640;
   const make=(b,asset)=>({x:b.x,y:b.y,map:b.map,localX:b.localX,localY:b.localY,asset});
   for(const chart of api.metadata().charts){
    let tree=null;const empty=[];
    for(let y=chart.y;y<chart.y+chart.h;y+=28)for(let x=chart.x;x<chart.x+chart.w;x+=28){
     api.renderViewport(target,{x,y,z:20},{still:true,layers:{}});
     for(let yy=y;yy<Math.min(y+28,chart.y+chart.h);yy++)for(let xx=x;xx<Math.min(x+28,chart.x+chart.w);xx++){
      const b=api.editCell(xx,yy);if(!b||b.map!==chart.id)continue;
      if(!tree&&b.forestEditable&&api.sample(xx,yy)?.tile==='forest'){
       const c=make(b,{...b.asset,assetId:'forest:understory:leafy-shrub'});try{await api.forestCompilePlan([c]);tree=c}catch(_){}
      }
      if(empty.length<2&&b.editable&&b.forestEligible&&!b.asset&&b.groundSource==='settlement-ground'&&!api.collisionWindow(xx-1,yy-1,3,3).some(Boolean)){
       const c=make(b,{id:'draft:'+(empty.length+1),origin:'draft',assetId:empty.length?'forest:understory:fern-cluster':'forest:tree:woodland:small',boundary:empty.length===0});try{await api.forestCompilePlan([c]);empty.push(c)}catch(_){}
      }
     }
     if(tree&&empty.length===2){
      const cells=[tree,...empty];api.setDraft({cells});let r;try{r=api.validateDraft({cells})}finally{api.setDraft({cells:[]})}
      if(!r.totalErrors&&r.checkedWindows===r.totalWindows&&!r.issues.some(i=>i.code==='local-disconnection'))return {cells,r};
     }
    }
   }
   throw Error('No safe mixed forest planting and thinning fixture');
  });
  const bundle=P.review(P.pack({cells:fixture.cells},proof),fixture.r);await browser.close();browser=null;await new Promise(resolve=>server.close(resolve));server=null;
  const report=await stage(bundle,path.join(temp,'candidate'),root);assert.equal(report.format,'critters-forest-candidate');assert.equal(report.operations.length,3);assert.equal(report.nativeCandidateBrowserVerified,true);assert.equal(report.productionReady,false);assert.equal(report.operations.filter(o=>o.mode==='replant').length,1);assert.deepEqual(await fs.readFile(path.join(root,'game.js')),original);assert.equal((await baseline(root)).revision,proof.revision);
  console.log('Native forest planting and thinning candidate verified:',JSON.stringify(report));
 }finally{if(browser)await browser.close();if(server)await new Promise(resolve=>server.close(resolve));await fs.rm(temp,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
