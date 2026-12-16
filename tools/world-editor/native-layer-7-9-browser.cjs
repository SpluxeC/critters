'use strict';
// End-to-end native evidence -> CLI staging -> native reload, with no checkout writes.
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {chromium}=require('playwright'),{createServer,baseline}=require('./server.cjs'),{stage}=require('./batch-compiler.cjs'),P=require('./persistence.js');
const root=path.resolve(__dirname,'../..');
(async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'critters-native-layers-qa-')),proof=await baseline(root),original=await fs.readFile(path.join(root,'data/world-edits/manifest.json'));
 let browser,server;
 try{
  server=createServer(root,0);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  browser=await chromium.launch({headless:true});
  const url='http://127.0.0.1:'+server.address().port+'/',page=await browser.newPage({viewport:{width:1440,height:900}});
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!document.getElementById('export').disabled,{},{timeout:120000});
  const fixture=await page.evaluate(async()=>{
   const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY,canvas=document.createElement('canvas');canvas.width=canvas.height=640;
   const profiles=api.encounterProfiles(),land=profiles.find(p=>p.kind==='land'),water=profiles.find(p=>p.kind==='water');
   if(!land||!water)throw Error('Missing native habitat sources');
   const chosen={},used=[],coord=b=>({x:b.x,y:b.y,map:b.map,localX:b.localX,localY:b.localY});
   const add=(kind,n)=>({action:'add',kind,id:'editor-object:00000000-0000-4000-8000-00000000000'+n,name:kind==='npc'?'QA Gardener':'QA Trail sign',text:'Native layer fixture.'});
   async function tryCell(kind,c){const ev=await api.sceneryEvidence([c]);if(!ev.baselines[0]?.extra?.record)return false;chosen[kind]=c;used.push(c);return true}
   for(const chart of api.metadata().charts){
    for(let y=chart.y;y<chart.y+chart.h;y+=28)for(let x=chart.x;x<chart.x+chart.w;x+=28){
     api.renderViewport(canvas,{x,y,z:20},{still:true,layers:{}});
     for(let yy=y;yy<Math.min(y+28,chart.y+chart.h);yy++)for(let xx=x;xx<Math.min(x+28,chart.x+chart.w);xx++){
      const b=api.editCell(xx,yy);if(!b||b.map!==chart.id||b.asset||used.some(p=>Math.abs(p.x-xx)+Math.abs(p.y-yy)<4))continue;
      if(!chosen.water&&b.terrain==='water'&&b.encounterEligible&&await tryCell('water',{...coord(b),gameplay:{encounter:water.id}}))continue;
      if(!chosen.land&&b.encounterEligible&&['grass','yard'].includes(b.terrain)&&await tryCell('land',{...coord(b),gameplay:{encounter:land.id}}))continue;
      if(!b.gameplayEligible||b.groundSource!=='settlement-ground'||api.collisionWindow(xx-1,yy-1,3,3).some(Boolean))continue;
      if(!chosen.fence&&['grass','yard'].includes(b.terrain)&&await tryCell('fence',{...coord(b),asset:{id:'draft:1',assetId:'build:fence:brown',origin:'draft'}}))continue;
      if(!chosen.npc&&await tryCell('npc',{...coord(b),objectProposal:add('npc',1)}))continue;
      if(!chosen.sign&&await tryCell('sign',{...coord(b),objectProposal:add('sign',2)}))continue;
      if(!chosen.gate&&await tryCell('gate',{...coord(b),objectProposal:{action:'gate-add',id:'gate-draft:'+xx+','+yy,name:'QA checkpoint',requirement:'Badge 2',x:xx,y:yy}}))continue;
      if(!chosen.block&&await tryCell('block',{...coord(b),gameplay:{collision:'block'}}))continue;
      if(!chosen.layered&&b.waterEditable&&b.encounterEligible&&['grass','yard'].includes(b.terrain)&&await tryCell('layered',{...coord(b),terrain:'water',terrainProposal:true,gameplay:{encounter:water.id}}))continue;
     }
     if(Object.keys(chosen).length===8)break;
    }
    if(Object.keys(chosen).length===8)break;
   }
   if(Object.keys(chosen).length!==8)throw Error('Missing safe native fixture: '+Object.keys(chosen).join(','));
   const cells=Object.values(chosen);api.setDraft({cells});
   try{const n=chosen.npc;api.renderViewport(canvas,{x:n.x-6,y:n.y-6,z:20},{still:true,layers:{}});if(!api.objectsAt(n.x,n.y).some(o=>o.added&&o.id===n.objectProposal.id))throw Error('New resident preview missing')}
   finally{api.setDraft({cells:[]})}
   const evidence=await api.sceneryEvidence(cells);return {chosen,cells,evidence};
  });
  const draft=P.pack({cells:fixture.cells},proof),draftFile=path.join(temp,'draft.json'),evidenceFile=path.join(temp,'evidence.json'),output=path.join(temp,'candidate');
  await fs.writeFile(draftFile,JSON.stringify(draft));await fs.writeFile(evidenceFile,JSON.stringify({format:'critters-native-scenery-evidence',version:1,draft,...fixture.evidence}));
  const report=stage({root,output,draftFile,evidenceFile,batchId:'batch-native-qa'});
  assert.equal(report.readyForCandidate,true,JSON.stringify(report.operations.filter(o=>o.status!=='compiled')));assert.equal(report.counts.compiled,9);
  const manifest=JSON.parse(await fs.readFile(path.join(output,'data/world-edits/manifest.json'),'utf8')),desc=manifest.batches.at(-1);
  const candidate=await browser.newPage({viewport:{width:1440,height:900}});
  for(const name of ['data/world-edits/manifest.json',desc.path])await candidate.route('**/'+name,route=>route.fulfill({path:path.join(output,name),contentType:'application/json'}));
  await candidate.goto(url,{waitUntil:'domcontentloaded'});await candidate.waitForFunction(()=>!document.getElementById('export').disabled,{},{timeout:120000});
  const native=await candidate.evaluate(async c=>{
   const win=document.getElementById('runtime').contentWindow,api=await win.CRITTERS_HOSHINO_EDITOR_READONLY,canvas=document.createElement('canvas');canvas.width=canvas.height=640;
   api.renderViewport(canvas,{x:c.fence.x-6,y:c.fence.y-6,z:20},{still:true,layers:{}});
   const fence=api.compiledConstructionAt(c.fence.x,c.fence.y),blocked=api.collisionWindow(c.fence.x,c.fence.y,1,1)[0],capture=api.editCell(c.fence.x,c.fence.y);
   const npc=api.entities(c.npc.map).actors.find(n=>n.id===c.npc.objectProposal.id),sign=api.entities(c.sign.map).props.find(n=>n.id===c.sign.objectProposal.id);
   const land=api.inspectCell(c.land.x,c.land.y),waterDetail=api.detail(c.water.map),waterConfig=waterDetail.encounterConfig[c.water.localX+','+c.water.localY];
   const gate=api.gateList().find(g=>g.name==='QA checkpoint'),layered=api.detail(c.layered.map),k=c.layered.localX+','+c.layered.localY;
   return {gate:gate&&{name:gate.name,requirement:gate.requirement,x:gate.x,y:gate.y},gateBlocked:api.collisionWindow(c.gate.x,c.gate.y,1,1)[0],block:api.collisionWindow(c.block.x,c.block.y,1,1)[0],layeredTerrain:layered.terrain[c.layered.localY*layered.w+c.layered.localX],layeredHabitat:layered.encounters[k],fence:fence?.assetId,blocked,capture:capture?.asset?.assetId,npc:npc&&{x:npc.x,y:npc.y,dialogue:npc.dialogue},sign:sign&&{x:sign.x,y:sign.y,text:sign.interaction},land:land.encounterGrass,water:waterDetail.encounters[c.water.localX+','+c.water.localY],waterEntries:waterConfig?.entries?.length};
  },fixture.chosen);
  assert.equal(native.fence,'build:fence:brown');assert.equal(native.capture,native.fence);assert.equal(native.blocked,true);
  assert.deepEqual(native.npc,{x:fixture.chosen.npc.localX,y:fixture.chosen.npc.localY,dialogue:fixture.chosen.npc.objectProposal.text});
  assert.deepEqual(native.sign,{x:fixture.chosen.sign.localX,y:fixture.chosen.sign.localY,text:fixture.chosen.sign.objectProposal.text});
  assert.deepEqual(native.gate,{name:'QA checkpoint',requirement:'Badge 2',x:fixture.chosen.gate.x,y:fixture.chosen.gate.y});assert.equal(native.gateBlocked,true);assert.equal(native.block,true);assert.equal(native.layeredTerrain,'water');assert.equal(native.layeredHabitat,'water');
  assert.equal(native.land,true);assert.equal(native.water,'water');assert.ok(native.waterEntries>0);
  assert.deepEqual(await fs.readFile(path.join(root,'data/world-edits/manifest.json')),original);
  console.log('Native persistent layers verified:',JSON.stringify(native));
 }finally{if(browser)await browser.close();if(server)await new Promise(resolve=>server.close(resolve));await fs.rm(temp,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
