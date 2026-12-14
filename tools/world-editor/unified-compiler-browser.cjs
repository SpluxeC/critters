'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),{chromium}=require('playwright'),{createServer,baseline}=require('./server.cjs'),{stage}=require('./compile-draft.cjs'),P=require('./persistence.js');
const root=path.resolve(__dirname,'../..');
(async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'critters-unified-qa-')),original=await fs.readFile(path.join(root,'game.js')),proof=await baseline(root);
 let browser,server;
 try{
  server=createServer(root,0);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:900}});await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!document.getElementById('export').disabled,{},{timeout:120000});
  const fixture=await page.evaluate(async()=>{
   const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY,target=document.createElement('canvas');target.width=target.height=640;
   const chosen={},used=new Set(),methods={terrain:'terrainCompilePlan',decoration:'assetCompilePlan',gameplay:'gameplayCompilePlan'};
   for(const chart of api.metadata().charts){
    for(let y=chart.y;y<chart.y+chart.h;y+=28)for(let x=chart.x;x<chart.x+chart.w;x+=28){
     api.renderViewport(target,{x,y,z:20},{still:true,layers:{}});
     for(let yy=Math.max(y,chart.y+3);yy<Math.min(y+28,chart.y+chart.h-3);yy++)for(let xx=Math.max(x,chart.x+3);xx<Math.min(x+28,chart.x+chart.w-3);xx++){
      const b=api.editCell(xx,yy),key=xx+','+yy;if(!b?.editable||b.asset||b.groundSource!=='settlement-ground'||used.has(key)||api.collisionWindow(xx-1,yy-1,3,3).some(Boolean))continue;
      const proposals={terrain:{terrain:b.terrain==='path'?'road':'path'},decoration:{asset:{id:'draft:1',assetId:'decor:flower-cluster',origin:'draft'}},gameplay:{gameplay:{collision:'block'}}};
      for(const [kind,edit] of Object.entries(proposals)){if(chosen[kind])continue;
       const c={x:xx,y:yy,map:b.map,localX:b.localX,localY:b.localY,...edit};try{await api[methods[kind]]([c])}catch(_){continue}
       const cells=[...Object.values(chosen),c];api.setDraft({cells});let r;try{r=api.validateDraft({cells})}finally{api.setDraft({cells:[]})}
       if(r.totalErrors||r.checkedWindows!==r.totalWindows||r.totalIssues>r.issues.length||r.issues.some(i=>i.code==='local-disconnection'))continue;
       chosen[kind]=c;used.add(key);if(Object.keys(chosen).length===3)return {cells,r};break;
      }
     }
    }
   }
   throw Error('No safe three-family native fixture');
  });
  await browser.close();browser=null;await new Promise(resolve=>server.close(resolve));server=null;
  const report=await stage(P.review(P.pack({cells:fixture.cells},proof),fixture.r),path.join(temp,'candidate'),root);
  assert.equal(report.format,'critters-unified-candidate');assert.deepEqual(report.categories,['terrain','decoration','gameplay']);assert.equal(Object.values(report.operations).flat().length,3);assert.equal(report.nativeCandidateBrowserVerified,true);assert.equal(report.productionReady,false);
  assert.deepEqual(await fs.readFile(path.join(root,'game.js')),original);assert.equal((await baseline(root)).revision,proof.revision);console.log('Native mixed candidate verified:',JSON.stringify(report));
 }finally{if(browser)await browser.close();if(server)await new Promise(resolve=>server.close(resolve));await fs.rm(temp,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
