'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {chromium}=require('playwright'),{createServer,baseline}=require('./server.cjs'),{stage}=require('./compile-draft.cjs'),P=require('./persistence.js');
const root=path.resolve(__dirname,'../..');
(async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'critters-gameplay-qa-')),original=await fs.readFile(path.join(root,'game.js')),proof=await baseline(root);
 let browser,server;
 try{
  server=createServer(root,0);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:900}});await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!document.getElementById('export').disabled,{},{timeout:120000});
  const fixture=await page.evaluate(async()=>{
   const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY,target=document.createElement('canvas');target.width=target.height=640;
   const entities=api.gameplayEntities().filter(e=>e.eligible&&e.kind==='npc'),profiles=api.encounterProfiles().filter(p=>p.kind==='land'&&p.map!=='region'),chosen={},used=new Set();
   const make=(b,gameplay)=>({x:b.x,y:b.y,map:b.map,localX:b.localX,localY:b.localY,gameplay});
   for(const chart of api.metadata().charts){
    const e=entities.find(e=>e.map===chart.id),p=profiles.find(p=>p.map===chart.id);
    for(let y=chart.y;y<chart.y+chart.h;y+=28)for(let x=chart.x;x<chart.x+chart.w;x+=28){
     api.renderViewport(target,{x,y,z:20},{still:true,layers:{}});
     for(let yy=y;yy<Math.min(y+28,chart.y+chart.h);yy++)for(let xx=x;xx<Math.min(x+28,chart.x+chart.w);xx++){
      const b=api.editCell(xx,yy),key=xx+','+yy;
      if(!b?.gameplayEligible||b.groundSource!=='settlement-ground'||used.has(key)||api.collisionWindow(xx-1,yy-1,3,3).some(Boolean))continue;
      const proposals=[['block',{collision:'block'}],...(e?[['npc',{entity:{id:e.id,kind:'npc'}}]]:[]),...(p?[['encounter',{encounter:p.id}]]:[])];
      for(const [kind,g] of proposals){
       if(chosen[kind])continue;
       const c=make(b,g);try{await api.gameplayCompilePlan([c])}catch(_){continue}
       api.setDraft({cells:[c]});let r;try{r=api.validateDraft({cells:[c]})}finally{api.setDraft({cells:[]})}
       if(r.totalErrors||r.checkedWindows!==r.totalWindows||r.issues.some(i=>i.code==='local-disconnection'))continue;
       chosen[kind]=c;used.add(key);break;
      }
     }
     if(chosen.block&&chosen.npc&&(!profiles.length||chosen.encounter))break;
    }
    if(chosen.block&&chosen.npc&&(!profiles.length||chosen.encounter))break;
   }
   if(!chosen.block||!chosen.npc||profiles.length&&!chosen.encounter)throw Error('No safe native gameplay fixture for '+JSON.stringify({block:!!chosen.block,npc:!!chosen.npc,encounter:!!chosen.encounter,profiles:profiles.length}));
   const cells=Object.values(chosen);api.setDraft({cells});let r;try{r=api.validateDraft({cells})}finally{api.setDraft({cells:[]})}
   if(r.totalErrors||r.checkedWindows!==r.totalWindows||r.issues.some(i=>i.code==='local-disconnection'))throw Error('Combined fixture is not a safe draft');
   return {cells,r,profiles:profiles.length};
  });
  const bundle=P.review(P.pack({cells:fixture.cells},proof),fixture.r);await browser.close();browser=null;await new Promise(resolve=>server.close(resolve));server=null;
  const report=await stage(bundle,path.join(temp,'candidate'),root);assert.equal(report.format,'critters-gameplay-candidate');assert.equal(report.operations.length,fixture.profiles?3:2);assert.equal(report.nativeCandidateBrowserVerified,true);assert.equal(report.productionReady,false);
  assert.deepEqual(await fs.readFile(path.join(root,'game.js')),original);assert.equal((await baseline(root)).revision,proof.revision);
  console.log('Native gameplay candidate verified:',JSON.stringify(report));
 }finally{if(browser)await browser.close();if(server)await new Promise(resolve=>server.close(resolve));await fs.rm(temp,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
