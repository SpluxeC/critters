'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),{chromium}=require('playwright'),{createServer,baseline}=require('./server.cjs'),{stage}=require('./compile-draft.cjs'),P=require('./persistence.js');
const root=path.resolve(__dirname,'../..');
(async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'critters-layered-qa-')),original=await fs.readFile(path.join(root,'game.js')),proof=await baseline(root);
 let browser,server;
 try{
  server=createServer(root,0);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:900}});await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!document.getElementById('export').disabled,{},{timeout:120000});
  const fixtures=await page.evaluate(async()=>{
   const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY,target=document.createElement('canvas');target.width=target.height=640;
   const found=[];
   for(const chart of api.metadata().charts){
    for(let y=chart.y;y<chart.y+chart.h;y+=28)for(let x=chart.x;x<chart.x+chart.w;x+=28){
     api.renderViewport(target,{x,y,z:20},{still:true,layers:{}});
     for(let yy=Math.max(y,chart.y+3);yy<Math.min(y+28,chart.y+chart.h-3);yy++)for(let xx=Math.max(x,chart.x+3);xx<Math.min(x+28,chart.x+chart.w-3);xx++){
      const b=api.editCell(xx,yy);if(!b?.editable||b.asset||b.groundSource!=='settlement-ground'||!['grass','yard'].includes(b.terrain))continue;
      const point={x:xx,y:yy,map:b.map,localX:b.localX,localY:b.localY},terrain=b.terrain==='grass'?'yard':'grass',asset={id:'draft:1',assetId:'decor:flower-cluster',origin:'draft'},c={...point,terrain,asset};
      try{await api.terrainCompilePlan([{...point,terrain}]);await api.assetCompilePlan([{...point,asset}]);api.setDraft({cells:[c]});let r;try{r=api.validateDraft({cells:[c]})}finally{api.setDraft({cells:[]})}if(!r.totalErrors&&r.checkedWindows===r.totalWindows&&r.totalIssues===r.issues.length&&!r.issues.some(i=>i.code==='local-disconnection'))found.push({c,r,before:b.terrain})}catch(_){}
      if(found.length>=5)return found;
     }
    }
   }
   return found;
  });
  await browser.close();browser=null;await new Promise(resolve=>server.close(resolve));server=null;
  assert.ok(fixtures.length,'No inspected layered grass/yard fixture');let report,last,selected;
  for(const [i,f] of fixtures.entries()){try{report=await stage(P.review(P.pack({cells:[f.c]},proof),f.r),path.join(temp,'candidate-'+i),root);selected=f;break}catch(e){last=e;console.log('Rejected layered candidate:',e.message)}}
  if(!report)throw last||Error('No verified layered candidate');
  assert.equal(report.format,'critters-unified-candidate');assert.deepEqual(report.categories,['terrain','decoration']);assert.equal(report.layers.length,1);
  assert.equal(report.layers[0].groundBefore,selected.before);assert.equal(report.layers[0].groundAfter,selected.c.terrain);assert.equal(report.layers[0].overlay,'decoration');
  assert.equal(report.nativeCandidateBrowserVerified,true);assert.equal(report.productionReady,false);assert.deepEqual(await fs.readFile(path.join(root,'game.js')),original);assert.equal((await baseline(root)).revision,proof.revision);
  console.log('Native same-cell ground and decoration candidate verified:',JSON.stringify(report));
 }finally{if(browser)await browser.close();if(server)await new Promise(resolve=>server.close(resolve));await fs.rm(temp,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
