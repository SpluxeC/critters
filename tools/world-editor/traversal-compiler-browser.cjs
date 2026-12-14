'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {chromium}=require('playwright'),{createServer,baseline}=require('./server.cjs'),{stage}=require('./compile-draft.cjs'),P=require('./persistence.js');
const root=path.resolve(__dirname,'../..');
(async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'critters-traversal-qa-')),original=await fs.readFile(path.join(root,'game.js')),navOriginal=await fs.readFile(path.join(root,'hoshino-navigation.js')),proof=await baseline(root);
 let browser,server;
 try{
  server=createServer(root,0);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:900}});await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!document.getElementById('export').disabled,{},{timeout:120000});
  const fixture=await page.evaluate(async()=>{
   const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY,target=document.createElement('canvas');target.width=target.height=640;
   for(const chart of api.metadata().charts){
    for(let y=chart.y;y<chart.y+chart.h;y+=28)for(let x=chart.x;x<chart.x+chart.w;x+=28)api.renderViewport(target,{x,y,z:20},{still:true,layers:{}});
    for(let y=chart.y+4;y<chart.y+chart.h-4;y++)for(let x=chart.x+4;x<chart.x+chart.w-4;x++){
     const open=api.collisionWindow(x-2,y-2,5,5);if(open.some(Boolean))continue;
     const points=[[0,0,'build:raised:1'],[0,1,'build:stairs:N:1'],[1,0,'build:ledge:E:1']].map(([dx,dy,assetId])=>({b:api.editCell(x+dx,y+dy),assetId}));
     if(points.some(({b})=>!b?.editable||b.asset||b.groundSource!=='settlement-ground'||!['grass','yard'].includes(b.terrain)))continue;
     if(points.some(({b})=>[[0,0],[0,-1],[1,0],[0,1],[-1,0]].some(([dx,dy])=>api.nativeStructure(b.x+dx,b.y+dy))))continue;
     const cells=points.map(({b,assetId},i)=>({x:b.x,y:b.y,map:b.map,localX:b.localX,localY:b.localY,asset:{id:'draft:'+(i+1),origin:'draft',assetId}}));
     try{await api.constructionCompilePlan(cells)}catch(_){continue}
     api.setDraft({cells});let r;try{r=api.validateDraft({cells})}finally{api.setDraft({cells:[]})}
     if(r.totalErrors||r.checkedWindows!==r.totalWindows||r.issues.some(i=>i.code==='local-disconnection'))continue;
     return {cells,r};
    }
   }
   throw Error('No safe native raised ground/stairs/ledge fixture');
  });
  const bundle=P.review(P.pack({cells:fixture.cells},proof),fixture.r);await browser.close();browser=null;await new Promise(resolve=>server.close(resolve));server=null;
  const dest=path.join(temp,'candidate'),report=await stage(bundle,dest,root);
  assert.equal(report.format,'critters-construction-candidate');assert.equal(report.operations.length,3);assert.equal(report.nativeCandidateBrowserVerified,true);assert.equal(report.productionReady,false);
  assert.ok(report.navigationCandidateSha256);assert.notDeepEqual(await fs.readFile(path.join(dest,'hoshino-navigation.js')),navOriginal);
  assert.deepEqual(await fs.readFile(path.join(root,'game.js')),original);assert.deepEqual(await fs.readFile(path.join(root,'hoshino-navigation.js')),navOriginal);assert.equal((await baseline(root)).revision,proof.revision);
  console.log('Native raised-ground, stair and ledge candidate verified:',JSON.stringify(report));
 }finally{if(browser)await browser.close();if(server)await new Promise(resolve=>server.close(resolve));await fs.rm(temp,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
