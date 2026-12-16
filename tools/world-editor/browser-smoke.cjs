'use strict';
// Optional real-browser integration check: npm install --no-save playwright
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('./server.cjs');
(async()=>{
 const hosted=process.env.CRITTERS_HOSTED_EDITOR==='1',sentinel=JSON.stringify({test:'existing player save'});const server=hosted?require('./hosted-static-server.cjs')():createServer(undefined,0);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:1440,height:900}}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  if(hosted)await context.addInitScript(value=>{if(window===top)localStorage.setItem('critters-v1',value)},sentinel);
  await page.goto('http://127.0.0.1:'+server.address().port+(hosted?'/critters/editor/':'/'),{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!document.getElementById('export').disabled,{},{timeout:120000});
  assert.equal(await page.locator('#developerTools').getAttribute('open'),null);assert.equal(await page.locator('header #draftExport').count(),1);
  const result=await page.evaluate(async()=>{
   const win=document.getElementById('runtime').contentWindow,api=await win.CRITTERS_HOSHINO_EDITOR_READONLY,m=api.metadata(),reg=api.assetRegistry();
   const charts=m.charts.map(c=>{const p={map:c.id,x:Math.floor(c.w/2),y:Math.floor(c.h/2)},q=api.project(p),r=api.locate(q.x,q.y);return {id:c.id,roundtrip:JSON.stringify(p)===JSON.stringify(r),tile:!!api.sample(q.x,q.y),detail:!!api.detail(c.id),entities:!!api.entities(c.id)}});
   const o=api.overview(),first=m.charts[0],q=api.sample(first.x,first.y);if(q)q.position.x=-999;const isolated=api.sample(first.x,first.y)?.position.x!==-999;
   return {width:m.width,height:m.height,cellSize:m.cellSize,charts,overview:o.tiles.length,isolated,assetCount:reg.legacyPaths.length,animations:reg.legacyAnimations.length,save:localStorage.getItem('critters-v1'),runtimeSave:win.localStorage.getItem('critters-v1'),oversized:(()=>{try{api.sampleWindow(0,0,1000,1000);return false}catch{return true}})()};
  });
  assert.equal(result.width,5000);assert.equal(result.height,5000);assert.equal(result.cellSize,25);assert.equal(result.overview,40000);assert.ok(result.charts.length>0);assert.ok(result.charts.every(c=>c.roundtrip&&c.tile&&c.detail&&c.entities),JSON.stringify(result.charts));assert.equal(result.isolated,true);assert.ok(result.assetCount>1000&&result.animations>0);assert.equal(result.save,hosted?sentinel:null);assert.equal(result.runtimeSave,null);assert.equal(result.oversized,true);
  await page.click('button[data-tool="select"]');assert.equal(await page.locator('#editTool').inputValue(),'select');assert.equal(await page.locator('button[data-tool="select"]').getAttribute('aria-pressed'),'true');await page.keyboard.press('h');assert.equal(await page.locator('#editTool').inputValue(),'pan');
  await page.selectOption('#locations',{index:1});
  await page.waitForFunction(()=>document.getElementById('map').dataset.renderMode==='native',{},{timeout:60000});
  await page.waitForFunction(()=>Number(document.getElementById('map').dataset.frames)>3,{},{timeout:60000});
  await page.locator('#map').click({position:{x:300,y:250}});assert.match(await page.locator('#tile').textContent(),/"world"/);
  await page.check('#grid');await page.check('#collision');await page.click('#animation');await page.click('#lighting');
  const before=Number(await page.locator('#map').getAttribute('data-frames'));await page.uncheck('#showBuildings');await page.uncheck('#showScenery');await page.uncheck('#showProps');await page.uncheck('#showActors');await page.waitForFunction(n=>Number(document.getElementById('map').dataset.frames)>n,before);assert.equal(await page.locator('#map').getAttribute('data-render-mode'),'native');for(const id of ['showBuildings','showScenery','showProps','showActors'])await page.check('#'+id);
  await page.selectOption('#assetCategory','Fences');await page.fill('#assetSearch','brown');
  assert.equal(await page.locator('.asset-card').count(),20);
  await page.locator('.asset-card').first().click();assert.match(await page.locator('#assetInfo').textContent(),/fence:brown:/);
  await page.selectOption('#assetCategory','Doors');await page.fill('#assetSearch','orchard home');
  assert.equal(await page.locator('.asset-card').count(),1);
  await page.locator('.asset-card').first().click();
  const assetProof=await page.evaluate(async()=>{
   const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY,assets=api.assetEntries(),c=document.createElement('canvas');c.width=c.height=96;
   const ids=['terrain:grass','fence:brown:3','fence:white:10','door:orchard:home','decor:flower-cluster','waterfront:waterfall','grass:green','player:male-a','interactive:chest'];const result={};
   for(const id of ids){let ok=false;for(let i=0;i<40&&!ok;i++){ok=api.paintPreview(id,c,0,true);if(!ok)await new Promise(r=>setTimeout(r,50));}result[id]=ok&&c.getContext('2d').getImageData(0,0,96,96).data.some((v,i)=>i%4===3&&v>0)}
   const door0=api.paintPreview('door:orchard:home',c,0,false)&&c.toDataURL();const door1=api.paintPreview('door:orchard:home',c,360,false)&&c.toDataURL();
   return {result,doorAnimation:door0!==door1,nativeCount:assets.filter(a=>a.category!=='Legacy inventory').length,npcCount:assets.filter(a=>a.category==='NPCs').length,uniqueIds:new Set(assets.map(a=>a.id)).size===assets.length};
  });
  assert.ok(Object.values(assetProof.result).every(Boolean),JSON.stringify(assetProof));assert.equal(assetProof.doorAnimation,true);assert.equal(assetProof.uniqueIds,true);assert.ok(assetProof.nativeCount>300);assert.ok(assetProof.npcCount>60);
  // Exercise editing through the actual desktop UI on the current native map.
  const framesBeforeHinode=Number(await page.locator('#map').getAttribute('data-frames'));await page.selectOption('#locations','0d5f6b6d-ae76-4f69-9a67-6d8bf2424a31');
  await page.waitForFunction(n=>document.getElementById('map').dataset.renderMode==='native'&&Number(document.getElementById('map').dataset.frames)>n,framesBeforeHinode);
  await page.selectOption('#assetCategory','Decorations');await page.fill('#assetSearch','flower-cluster');
  await page.locator('[data-asset-id="decor:flower-cluster"]').click();
  const positions=await page.evaluate(async()=>{
   const a=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY,c=document.getElementById('map'),r=c.getBoundingClientRect();
   const empty=[],existing=[];
   for(let y=Math.ceil(cam.y)+2;y<Math.floor(cam.y+c.height/cam.z)-2;y++)for(let x=Math.ceil(cam.x)+2;x<Math.floor(cam.x+c.width/cam.z)-2;x++){
    const b=a.editCell(x,y);if(!b?.editable)continue;const p={x:(x+.5-cam.x)*cam.z*r.width/c.width,y:(y+.5-cam.y)*cam.z*r.height/c.height,world:{x,y}};
    (b.asset?existing:empty).push(p);
   }return {empty,existing};
  });
  assert.ok(positions.empty.length>=3,JSON.stringify(positions));
  const [first,second]=positions.empty;
  const planting=await page.evaluate(async()=>{const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY,c=document.getElementById('map'),r=c.getBoundingClientRect();let safe=null;for(let y=Math.ceil(cam.y)+2;y<Math.floor(cam.y+c.height/cam.z)-2;y++)for(let x=Math.ceil(cam.x)+2;x<Math.floor(cam.x+c.width/cam.z)-2;x++){const b=api.editCell(x,y);if(!b?.editable||b.asset||b.map==='region'||!b.sceneryInspected||!['grass','yard'].includes(b.terrain))continue;const p={x:(x+.5-cam.x)*cam.z*r.width/c.width,y:(y+.5-cam.y)*cam.z*r.height/c.height,world:{x,y}};if(!b.forestEligible)return p;safe??=p}return safe});
  assert.ok(planting,'Expected empty town ground for tree placement');await page.click('#quickTree');assert.equal(await page.locator('#editTool').inputValue(),'paint');await page.locator('#map').click({position:{x:planting.x,y:planting.y}});assert.equal(await page.evaluate(p=>editingControls.model.current(p.x,p.y).asset?.assetId,planting.world),'forest:tree:woodland');await page.click('#editUndo');assert.equal(await page.locator('#map').getAttribute('data-draft-cells'),'0');
  await page.click('#quickBorder');assert.equal(await page.locator('#forestMode').inputValue(),'boundary');assert.equal(await page.locator('#editTool').inputValue(),'forest');await page.locator('#map').click({position:{x:planting.x,y:planting.y}});assert.equal(await page.evaluate(p=>editingControls.model.current(p.x,p.y).asset?.boundary,planting.world),true);await page.click('#editUndo');
  const pathPlanting=await page.evaluate(async()=>{const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY,c=document.getElementById('map'),r=c.getBoundingClientRect();let safe=null;for(let y=Math.ceil(cam.y)+2;y<Math.floor(cam.y+c.height/cam.z)-2;y++)for(let x=Math.ceil(cam.x)+2;x<Math.floor(cam.x+c.width/cam.z)-2;x++){const b=api.editCell(x,y);if(!b?.forestPathEligible||b.asset||!['path','road','stone','plaza'].includes(b.terrain))continue;const p={x:(x+.5-cam.x)*cam.z*r.width/c.width,y:(y+.5-cam.y)*cam.z*r.height/c.height,world:{x,y},terrain:b.terrain};if(!b.editable)return p;safe??=p}return safe});
  assert.ok(pathPlanting,'Expected empty town path for route vegetation brush');await page.fill('#brushSize','1');await page.click('#quickTree');await page.uncheck('#structuralMode');await page.locator('#map').hover({position:{x:pathPlanting.x,y:pathPlanting.y}});await page.waitForFunction(()=>document.getElementById('map').dataset.brushAvailability==='allowed');
  await page.locator('#map').click({position:{x:pathPlanting.x,y:pathPlanting.y}});assert.equal(await page.evaluate(p=>editingControls.model.current(p.x,p.y).asset?.assetId,pathPlanting.world),'forest:tree:woodland');assert.equal(await page.evaluate(p=>editingControls.model.current(p.x,p.y).terrain,pathPlanting.world),pathPlanting.terrain);await page.click('#editUndo');
  await page.click('#quickBorder');await page.locator('#map').hover({position:{x:pathPlanting.x,y:pathPlanting.y}});await page.waitForFunction(()=>document.getElementById('map').dataset.brushAvailability==='allowed');await page.locator('#map').click({position:{x:pathPlanting.x,y:pathPlanting.y}});assert.equal(await page.evaluate(p=>editingControls.model.current(p.x,p.y).asset?.boundary,pathPlanting.world),true);await page.click('#editUndo');
  const gatePoint=await page.evaluate(async()=>{const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY,c=document.getElementById('map'),r=c.getBoundingClientRect(),gates=api.gateList();for(let y=Math.ceil(cam.y)+2;y<Math.floor(cam.y+c.height/cam.z)-2;y++)for(let x=Math.ceil(cam.x)+2;x<Math.floor(cam.x+c.width/cam.z)-2;x++){const b=api.editCell(x,y);if(!b?.editable||b.map==='region'||b.asset||!b.forestPathEligible||gates.some(g=>g.x===x&&g.y===y))continue;const p={id:'gate-draft:'+x+','+y,action:'gate-add',name:'QA checkpoint',requirement:'Badge 2',x,y};if(api.objectCheck(b,p))return {id:p.id,x:(x+.5-cam.x)*cam.z*r.width/c.width,y:(y+.5-cam.y)*cam.z*r.height/c.height,world:{x,y}}}return null});
  assert.ok(gatePoint,'Expected an eligible local checkpoint placement');await page.click('#gateAdd');await page.fill('#gateName','QA checkpoint');await page.fill('#gateRequirement','Badge 2');await page.locator('#map').click({position:{x:gatePoint.x,y:gatePoint.y}});assert.equal(await page.locator('#gateList').inputValue(),gatePoint.id);assert.equal(await page.evaluate(()=>editingControls.model.snapshot().cells[0].objectProposal.requirement),'Badge 2');await page.fill('#gateRequirement','Badge 3');await page.click('#gateApply');assert.equal(await page.evaluate(()=>editingControls.model.snapshot().cells[0].objectProposal.requirement),'Badge 3');await page.click('#gateDelete');assert.equal(await page.locator('#map').getAttribute('data-draft-cells'),'0');await page.uncheck('#showGates');
  await page.click('#quickBrown');assert.equal(await page.locator('#editTool').inputValue(),'line');assert.equal(await page.locator('[data-asset-id="build:fence:brown"]').getAttribute('aria-selected'),'true');
  await page.click('#quickWhite');assert.equal(await page.locator('[data-asset-id="build:fence:white"]').getAttribute('aria-selected'),'true');
  await page.selectOption('#assetCategory','Decorations');await page.fill('#assetSearch','flower-cluster');await page.locator('[data-asset-id="decor:flower-cluster"]').click();

  const structure=await page.evaluate(async()=>{const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY,c=document.getElementById('map'),r=c.getBoundingClientRect();for(let y=Math.ceil(cam.y)+2;y<Math.floor(cam.y+c.height/cam.z)-2;y++)for(let x=Math.ceil(cam.x)+2;x<Math.floor(cam.x+c.width/cam.z)-2;x++){const b=api.editCell(x,y);if(b?.structuralSource&&b.asset.assetId.startsWith('build:fence:'))return {x:(x+.5-cam.x)*cam.z*r.width/c.width,y:(y+.5-cam.y)*cam.z*r.height/c.height,world:{x,y}}}return null});
  assert.ok(structure,'Expected native fence in Hinode viewport');
  await page.check('#structuralMode');await page.selectOption('#editTool','select');await page.locator('#map').click({position:{x:structure.x,y:structure.y}});
  assert.equal(await page.locator('#map').getAttribute('data-selection-count'),'1');await page.click('#editDelete');
  const proposal=await page.evaluate(p=>({cell:editingControls.model.current(p.x,p.y),snapshot:editingControls.model.snapshot()}),structure.world);
  assert.equal(proposal.cell.asset,null);assert.equal(proposal.snapshot.cells[0].structuralProposal,true);
  await page.click('#validateDraft');assert.match(await page.locator('#validationIssues').textContent(),/Structural layout proposal/);
  await page.click('#editUndo');assert.equal(await page.locator('#map').getAttribute('data-draft-cells'),'0');await page.uncheck('#structuralMode');
  await page.selectOption('#assetCategory','Terrain');await page.fill('#assetSearch','snow');await page.locator('[data-asset-id="terrain:snow"]').click();await page.selectOption('#editTool','terrain');await page.locator('#map').click({position:{x:structure.x,y:structure.y}});
  const ground=await page.evaluate(p=>({cell:editingControls.model.current(p.x,p.y),snapshot:editingControls.model.snapshot()}),structure.world);assert.ok(ground.cell.asset.assetId.startsWith('build:fence:'));assert.equal(ground.cell.terrain,'snow');assert.equal(ground.snapshot.cells[0].terrainProposal,true);await page.click('#editUndo');
  if(hosted){
   const input=await page.evaluate(p=>{const b=editingControls.model.original(p.x,p.y);return CrittersPersistence.pack({cells:[{x:b.x,y:b.y,map:b.map,localX:b.localX,localY:b.localY,terrain:'snow',asset:null}]},proof)},structure.world);
   await page.locator('#draftImport').setInputFiles({name:'visual-recovery-fixture.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(input))});
   await page.waitForFunction(()=>document.getElementById('editMessage').textContent.includes('Visual draft recovered'),{},{timeout:120000});
   const restored=await page.evaluate(async p=>({cell:editingControls.model.current(p.x,p.y),draft:editingControls.model.snapshot().cells,backup:(await CrittersPersistence.createLargeStore(indexedDB,localStorage).read()).revisions}),structure.world);
   assert.equal(restored.cell.terrain,'snow');assert.equal(restored.cell.asset,null);assert.equal(restored.draft.length,1);assert.equal(restored.draft[0].recoveryProposal,true);assert.ok(restored.backup.some(r=>JSON.stringify(r.draft)===JSON.stringify(input)));
   await page.click('#validateDraft');assert.match(await page.locator('#validationIssues').textContent(),/Recovered visual edit/);
   await page.click('#editUndo');assert.equal(await page.locator('#map').getAttribute('data-draft-cells'),'0');
   // Recovery centers the viewport; restore the original chart camera for the remaining mouse fixtures.
   await page.selectOption('#locations',{index:0});await page.selectOption('#locations',{index:1});await page.waitForFunction(()=>document.getElementById('map').dataset.renderMode==='native');
  }
  const objectTarget=await page.evaluate(async()=>{const a=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY,c=document.getElementById('map'),r=c.getBoundingClientRect();for(let y=Math.ceil(cam.y)+2;y<Math.floor(cam.y+c.height/cam.z)-2;y++)for(let x=Math.ceil(cam.x)+2;x<Math.floor(cam.x+c.width/cam.z)-2;x++){const o=a.objectsAt(x,y).find(o=>(o.kind==='building'||o.kind==='prop')&&a.editCell(o.x,o.y));if(o)return {id:o.id,x:(x+.5-cam.x)*cam.z*r.width/c.width,y:(y+.5-cam.y)*cam.z*r.height/c.height}}return null});assert.ok(objectTarget,'Expected an existing native scene object');
  await page.selectOption('#editTool','select');await page.locator('#map').click({position:{x:objectTarget.x,y:objectTarget.y}});await page.selectOption('#objectStack',objectTarget.id);await page.click('#editDelete');assert.equal(await page.evaluate(()=>editingControls.model.snapshot().cells[0].objectProposal.action),'delete');await page.click('#editUndo');assert.equal(await page.locator('#map').getAttribute('data-draft-cells'),'0');
  await page.selectOption('#assetCategory','Decorations');await page.fill('#assetSearch','flower-cluster');await page.locator('[data-asset-id="decor:flower-cluster"]').click();

  const existing=positions.existing[0];assert.ok(existing,'Expected existing decoration');
  await page.selectOption('#editTool','select');await page.locator('#map').click({position:{x:existing.x,y:existing.y}});
  const old=await page.evaluate(p=>editingControls.model.current(p.x,p.y).asset,existing.world);
  const replacement=old.assetId==='decor:flower-cluster'?'decor:fern-cluster':'decor:flower-cluster';
  await page.fill('#assetSearch',replacement.slice(6));await page.locator('[data-asset-id="'+replacement+'"]').click();
  await page.click('#editReplace');assert.equal(await page.evaluate(p=>editingControls.model.current(p.x,p.y).asset.assetId,existing.world),replacement);
  await page.click('#editUndo');assert.equal(await page.evaluate(p=>editingControls.model.current(p.x,p.y).asset.id,existing.world),old.id);
  await page.fill('#assetSearch','flower-cluster');await page.locator('[data-asset-id="decor:flower-cluster"]').click();
  await page.selectOption('#editTool','paint');await page.locator('#map').click({position:{x:first.x,y:first.y}});
  await page.waitForFunction(()=>document.getElementById('map').dataset.draftCells==='1');
  await page.locator('#map').click({position:{x:first.x,y:first.y}});
  assert.match(await page.locator('#editMessage').textContent(),/0 placed; 1 occupied/);
  await page.selectOption('#editTool','select');await page.locator('#map').click({position:{x:first.x,y:first.y}});
  assert.equal(await page.locator('#map').getAttribute('data-selection-count'),'1');
  await page.click('#editCopy');await page.selectOption('#editTool','paste');await page.locator('#map').click({position:{x:second.x,y:second.y}});
  assert.equal(await page.locator('#map').getAttribute('data-draft-cells'),'2');
  await page.click('#editDelete');assert.equal(await page.locator('#map').getAttribute('data-draft-cells'),'1');
  await page.click('#editUndo');assert.equal(await page.locator('#map').getAttribute('data-draft-cells'),'2');
  const [draftDownload]=await Promise.all([page.waitForEvent('download'),page.click('#draftExport')]);assert.equal(draftDownload.suggestedFilename(),'hoshino-editor-draft.json');
  await page.click('#editRedo');await page.click('#editUndo');await page.click('#editUndo');await page.click('#editUndo');assert.equal(await page.locator('#map').getAttribute('data-draft-cells'),'0');
  await page.selectOption('#assetCategory','Terrain');await page.fill('#assetSearch','road');await page.locator('[data-asset-id="terrain:road"]').click();await page.selectOption('#editTool','terrain');
  const terrainTarget=await page.evaluate(async()=>{const a=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY,c=document.getElementById('map'),r=c.getBoundingClientRect();for(let y=Math.ceil(cam.y)+2;y<Math.floor(cam.y+c.height/cam.z)-2;y++)for(let x=Math.ceil(cam.x)+2;x<Math.floor(cam.x+c.width/cam.z)-2;x++){const b=a.editCell(x,y);if(b?.terrainEditable&&b.terrain!=='road')return {x:(x+.5-cam.x)*cam.z*r.width/c.width,y:(y+.5-cam.y)*cam.z*r.height/c.height}}return null});assert.ok(terrainTarget);await page.locator('#map').click({position:terrainTarget});assert.equal(await page.locator('#map').getAttribute('data-draft-cells'),'1');await page.click('#editUndo');assert.equal(await page.locator('#map').getAttribute('data-draft-cells'),'0');
  // Native construction: choose an inspected, empty three-cell horizontal run.
  const buildRun=await page.evaluate(async()=>{
   const a=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY,c=document.getElementById('map'),r=c.getBoundingClientRect();
   for(let y=Math.ceil(cam.y)+2;y<Math.floor(cam.y+c.height/cam.z)-2;y++)for(let x=Math.ceil(cam.x)+2;x<Math.floor(cam.x+c.width/cam.z)-4;x++){
    const cells=[0,1,2].map(i=>a.editCell(x+i,y));
    if(cells.some(v=>!v?.editable||v.asset||v.routePaintEligible||!['grass','yard'].includes(v.terrain)||v.map!==cells[0]?.map))continue;
    if(cells.some(v=>[[0,0],[0,-1],[1,0],[0,1],[-1,0]].some(([dx,dy])=>a.nativeStructure(v.x+dx,v.y+dy))))continue;
    return cells.map(v=>({x:r.left+(v.x+.5-cam.x)*cam.z*r.width/c.width,y:r.top+(v.y+.5-cam.y)*cam.z*r.height/c.height,wx:v.x,wy:v.y}));
   }return null;
  });
  assert.ok(buildRun,'Expected a safe three-tile construction run');
  await page.selectOption('#assetCategory','Construction');await page.fill('#assetSearch','brown auto-connect');await page.locator('[data-asset-id="build:fence:brown"]').click();await page.selectOption('#editTool','line');
  const absolute=pts=>page.evaluate(pts=>{const c=document.getElementById('map'),r=c.getBoundingClientRect();return pts.map(p=>({x:r.left+(p.wx+.5-cam.x)*cam.z*r.width/c.width,y:r.top+(p.wy+.5-cam.y)*cam.z*r.height/c.height}))},pts);const run=await absolute(buildRun);await page.mouse.move(run[0].x,run[0].y);await page.mouse.down();await page.mouse.move(run[2].x,run[2].y,{steps:5});await page.mouse.up();
  await page.waitForFunction(()=>document.getElementById('map').dataset.draftCells==='3').catch(async e=>{throw Error('Fence line fixture failed: '+await page.locator('#editMessage').textContent()+'; '+e.message)});
  const readBuild=()=>page.evaluate(async pts=>{const a=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY;return pts.map(p=>a.constructionInfo(p.wx,p.wy))},buildRun);
  assert.deepEqual((await readBuild()).map(v=>v.mask),[2,10,8]);
  await page.fill('#assetSearch','brown horizontal-closed');await page.locator('[data-asset-id="build:fence:brown:gate:horizontal:closed"]').click();const [gatePos]=await absolute([buildRun[1]]);await page.mouse.click(gatePos.x,gatePos.y);assert.equal((await readBuild())[1].gate,'horizontal-closed');
  await page.click('#editUndo');assert.equal((await readBuild())[1].gate,null);await page.click('#editUndo');assert.equal(await page.locator('#map').getAttribute('data-draft-cells'),'0');
  console.log('Native modular construction: line masks, gate conversion and undo passed');
  // Forest brush on native inspected woodland-compatible ground.
  const forestTarget=await page.evaluate(async()=>{
   const a=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY,c=document.getElementById('map'),r=c.getBoundingClientRect();
   for(let y=Math.ceil(cam.y)+2;y<Math.floor(cam.y+c.height/cam.z)-2;y++)for(let x=Math.ceil(cam.x)+2;x<Math.floor(cam.x+c.width/cam.z)-2;x++){
    const b=a.editCell(x,y);if(b?.editable&&b.forestEligible&&!b.asset)return {x:r.left+(x+.5-cam.x)*cam.z*r.width/c.width,y:r.top+(y+.5-cam.y)*cam.z*r.height/c.height,wx:x,wy:y};
   }return null;
  });
  assert.ok(forestTarget,'Expected eligible empty woodland cell');
  await page.selectOption('#forestPreset','woodland');await page.selectOption('#forestMode','boundary');await page.fill('#brushSize','1');await page.fill('#forestDensity','0');
  await page.selectOption('#editTool','forest');const forestPos=await page.evaluate(p=>{const c=document.getElementById('map'),r=c.getBoundingClientRect();return {x:(p.wx+.5-cam.x)*cam.z*r.width/c.width,y:(p.wy+.5-cam.y)*cam.z*r.height/c.height}},forestTarget);await page.locator('#map').click({position:forestPos});
  await page.waitForFunction(()=>document.getElementById('map').dataset.draftCells==='1').catch(async e=>{throw Error('Forest fixture failed: '+await page.locator('#editMessage').textContent()+'; '+e.message)});
  const forestProof=await page.evaluate(async p=>{const a=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY;return {forest:a.forestInfo(p.wx,p.wy),blocked:a.collisionWindow(p.wx,p.wy,1,1)[0]}},forestTarget);
  assert.equal(forestProof.forest.kind,'understory');assert.equal(forestProof.forest.boundary,true);assert.equal(forestProof.blocked,true);
  await page.click('#editUndo');assert.equal(await page.locator('#map').getAttribute('data-draft-cells'),'0');
  await page.click('#forestSave');await page.fill('#forestDensity','90');await page.click('#forestLoad');assert.equal(await page.locator('#forestDensity').inputValue(),'0');
  console.log('Native forest brush: protected blocking understory, undo and local preset passed');
  // Gameplay draft: collision brush, native overlay, bounded validation, undo.
  const gameplayTarget=await page.evaluate(async()=>{
   const a=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY,c=document.getElementById('map'),r=c.getBoundingClientRect();
   for(let y=Math.ceil(cam.y)+2;y<Math.floor(cam.y+c.height/cam.z)-2;y++)for(let x=Math.ceil(cam.x)+2;x<Math.floor(cam.x+c.width/cam.z)-2;x++){
    const b=a.editCell(x,y);if(b?.gameplayEligible&&!b.asset)return {x:r.left+(x+.5-cam.x)*cam.z*r.width/c.width,y:r.top+(y+.5-cam.y)*cam.z*r.height/c.height,wx:x,wy:y};
   }return null;
  });
  assert.ok(gameplayTarget);
  await page.selectOption('#editTool','collisionEdit');await page.mouse.click(gameplayTarget.x,gameplayTarget.y);
  await page.waitForFunction(()=>document.getElementById('map').dataset.draftCells==='1');
  assert.equal(await page.evaluate(async p=>{const a=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY;return a.collisionWindow(p.wx,p.wy,1,1)[0]},gameplayTarget),true);
  await page.click('#validateDraft');await page.waitForFunction(()=>document.getElementById('validationSummary').textContent.includes('sampled tiles'),{},{timeout:120000});
  assert.match(await page.locator('#validationSummary').textContent(),/1\/1 windows/);
  await page.click('#editUndo');assert.equal(await page.locator('#map').getAttribute('data-draft-cells'),'0');
  console.log('Gameplay collision draft, native validation and undo passed');
  // Persistent draft: save, checkpoint, undo, restore, import and walk test.
  await page.selectOption('#editTool','collisionEdit');await page.mouse.click(gameplayTarget.x,gameplayTarget.y);
  await page.waitForFunction(()=>document.getElementById('map').dataset.draftCells==='1');
  await page.fill('#revisionName','QA checkpoint');await page.click('#saveCheckpoint');
  const [backup]=await Promise.all([page.waitForEvent('download'),page.click('#backupAutosave')]);assert.equal(backup.suggestedFilename(),'hoshino-saved-draft-backup.json');
  const [savedDraft]=await Promise.all([page.waitForEvent('download'),page.click('#draftExport')]);
  const file=await savedDraft.path();assert.ok(file);
  const data=JSON.parse(require('node:fs').readFileSync(file,'utf8'));assert.equal(data.version,2);assert.ok(data.sourceRevision);
  await page.click('#editUndo');assert.equal(await page.locator('#map').getAttribute('data-draft-cells'),'0');
  await page.waitForFunction(()=>[...document.getElementById('revisionList').options].some(o=>o.text.includes('QA checkpoint')));const checkpoint=await page.locator('#revisionList option').filter({hasText:'QA checkpoint'}).first().getAttribute('value');await page.selectOption('#revisionList',checkpoint);await page.click('#restoreRevision');
  await page.waitForFunction(()=>document.getElementById('map').dataset.draftCells==='1').catch(async e=>{throw Error('Saved checkpoint restore failed: '+await page.locator('#editMessage').textContent()+'; '+await page.locator('#saveStatus').textContent()+'; '+e.message)});
  assert.deepEqual(await page.evaluate(()=>editingControls.model.snapshot().cells),data.cells);
  await page.click('#editUndo');await page.waitForFunction(()=>document.getElementById('map').dataset.draftCells==='0');await page.locator('#draftImport').setInputFiles(file);
  await page.waitForFunction(()=>document.getElementById('map').dataset.draftCells==='1').catch(async e=>{throw Error('Checkpoint import failed: '+await page.locator('#editMessage').textContent()+'; '+await page.locator('#saveStatus').textContent()+'; '+e.message)});
  if(hosted){
   // Simulate a valid prior editor revision with the exact same world manifest.
   const previous={...data,sourceRevision:'hosted-'+'a'.repeat(64)};
   await page.click('#editUndo');assert.equal(await page.locator('#map').getAttribute('data-draft-cells'),'0');
   await page.locator('#draftImport').setInputFiles({name:'previous-draft.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(previous))});
   await page.waitForFunction(()=>document.getElementById('editMessage').textContent.includes('Earlier draft imported'),{},{timeout:120000});
   assert.equal(await page.locator('#map').getAttribute('data-draft-cells'),'1');
   await page.waitForFunction(async expected=>{const v=await CrittersPersistence.createLargeStore(indexedDB,localStorage).read();return v.current?.draft.sourceRevision===expected},data.sourceRevision);const recovery=await page.evaluate(async()=>await CrittersPersistence.createLargeStore(indexedDB,localStorage).read());
   assert.equal(recovery.current.draft.sourceRevision,data.sourceRevision);assert.ok(recovery.revisions.some(r=>r.draft.sourceRevision===previous.sourceRevision));
   assert.deepEqual(recovery.current.draft.cells,data.cells);
   // Direct file evidence preserves the prior envelope and does not restore or
   // replace the active draft, even when it contains a gameplay record.
   const beforeEvidence=await page.evaluate(()=>editingControls.model.snapshot());
   const [directEvidence]=await Promise.all([
    page.waitForEvent('download',{timeout:120000}),
    page.locator('#evidenceDraftFile').setInputFiles({name:'original-prior-draft.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(previous))})
   ]);
   assert.equal(directEvidence.suggestedFilename(),'hoshino-native-scenery-evidence.json');
   const direct=JSON.parse(require('node:fs').readFileSync(await directEvidence.path(),'utf8'));
   assert.deepEqual(direct.draft,previous);
   assert.equal(direct.inspectedSourceRevision,data.sourceRevision);
   assert.equal(direct.baselines.length,previous.cells.length);
   assert.deepEqual(await page.evaluate(()=>editingControls.model.snapshot()),beforeEvidence);
   // Changed world bytes must still fail with the currently loaded draft intact.
   const changed={...previous,base:previous.base.map((x,i)=>i?x:{...x,sha256:'0'.repeat(64)})};
   await page.locator('#evidenceDraftFile').setInputFiles({name:'bad-evidence-base.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(changed))});
   await page.waitForFunction(()=>document.getElementById('reviewStatus').textContent.includes('File evidence rejected:'),{},{timeout:120000});
   assert.deepEqual(await page.evaluate(()=>editingControls.model.snapshot()),beforeEvidence);
   page.once('dialog',d=>d.accept());
   await page.locator('#draftImport').setInputFiles({name:'changed-world.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(changed))});
   await page.waitForFunction(()=>document.getElementById('editMessage').textContent.includes('Underlying world data changed'),{},{timeout:120000});
   assert.equal(await page.locator('#map').getAttribute('data-draft-cells'),'1');
  }
  const savedCell=data.cells[0];assert.equal(savedCell.gameplay?.collision,'block');const walkTarget={wx:savedCell.x,wy:savedCell.y};
  assert.equal(await page.evaluate(async p=>{const a=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY;return a.collisionWindow(p.wx,p.wy,1,1)[0]},walkTarget),true);
  const walkProof=await page.evaluate(async p=>{
   const a=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY;
   for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    try{a.startWalk(p.wx-dx,p.wy-dy);const r=a.stepWalk(dx,dy);a.stopWalk();return {moved:r.moved,position:r.position}}catch(_){}
   }return null;
  },walkTarget);assert.ok(walkProof);assert.equal(walkProof.moved,false);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!document.getElementById('editTool').disabled,{},{timeout:120000});
  await page.click('#recoverDraft');await page.waitForFunction(()=>document.getElementById('map').dataset.draftCells==='1',{},{timeout:120000});
  await page.click('#editUndo');assert.equal(await page.locator('#map').getAttribute('data-draft-cells'),'0');
  console.log('Persistent draft: revision fingerprint, checkpoint, import, reload recovery and native collision walkthrough passed');

  await page.selectOption('#editTool','pan');assert.equal(await page.evaluate(()=>localStorage.getItem('critters-v1')),hosted?sentinel:null);
  console.log('Native draft UI: paint, occupied skip, selection, copy/paste, delete, history, export passed');
  await page.click('#fit');await page.waitForFunction(()=>document.getElementById('map').dataset.renderMode==='overview');
  await page.locator('#minimap').click({position:{x:120,y:100}});assert.equal(await page.locator('#map').getAttribute('data-render-mode'),'overview');
  console.log('Asset previews:',JSON.stringify(assetProof));
  await page.locator('#developerTools > summary').click();const [download]=await Promise.all([page.waitForEvent('download'),page.click('#export')]);assert.equal(download.suggestedFilename(),'hoshino-empty-editor-patch.json');
  if(hosted){assert.equal(await page.evaluate(()=>document.getElementById('runtime').contentWindow.CRITTERS_EDITOR_STORAGE_ISOLATED),true);assert.match(data.sourceRevision,/^hosted-/);assert.equal(await page.evaluate(()=>localStorage.getItem('critters-v1')),sentinel)}else await require('./benchmark.cjs')(page);
  assert.deepEqual(errors,[]);console.log(JSON.stringify(result,null,2));
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
})().catch(e=>{console.error(e);process.exitCode=1});
