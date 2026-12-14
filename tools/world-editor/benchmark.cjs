'use strict';
// Called by browser-smoke after all draft changes have been undone.
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
module.exports=async function benchmark(page){
 const output=process.env.CRITTERS_EDITOR_QA_DIR||path.join(require('node:os').tmpdir(),'critters-editor-qa');
 await fs.mkdir(output,{recursive:true});
 const audit=await page.evaluate(async()=>{const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY;return api.auditSeams()});
 await fs.writeFile(path.join(output,'seams.json'),JSON.stringify(audit,null,2)+'\n');
 assert.equal(audit.issues.length,0,JSON.stringify(audit.issues.slice(0,10)));
 assert.ok(audit.chartCount>0&&audit.laneCount>0);
 assert.ok(audit.stages.every(s=>s.registered===audit.laneCount&&s.unregistered>0&&s.attempts>0));
 const south=audit.hinodeSouth.find(s=>s.stage==='Post-tutorial');assert.ok(south,'Expected a walkable Hinode south exit after tutorial');
 const captures=[],metrics=[];
 const render=async(name,action,mode)=>{
  const before=Number(await page.locator('#map').getAttribute('data-frames')),start=Date.now();
  await action();
  await page.waitForFunction(({before,mode})=>{const c=document.getElementById('map');return Number(c.dataset.frames)>before&&c.dataset.renderMode===mode&&document.getElementById('status').textContent.startsWith('Local draft')},{before,mode},{timeout:60000});
  metrics.push({name,renderWaitMs:Date.now()-start,viewport:page.viewportSize()});
  await page.screenshot({path:path.join(output,name+'.png')});captures.push(name+'.png');
 };
 await page.selectOption('#editTool','pan');
 for(const size of [{width:1440,height:900},{width:1280,height:720}]){
  await page.setViewportSize(size);
  const suffix=size.width+'x'+size.height;
  await render('world-'+suffix,()=>page.click('#fit'),'overview');
  await render('hinode-'+suffix,()=>page.selectOption('#locations','0d5f6b6d-ae76-4f69-9a67-6d8bf2424a31'),'native');
  await render('route1-seam-'+suffix,()=>page.evaluate(p=>{cam.z=24;cam.x=p.x-document.getElementById('map').width/cam.z/2;cam.y=p.y-document.getElementById('map').height/cam.z/2;limit();schedule()},south.outside),'native');
  await render('route1-collision-'+suffix,()=>page.evaluate(()=>{document.getElementById('collision').checked=true;schedule()}),'native');
  await page.uncheck('#collision');
  const before=await page.evaluate(()=>({...cam})),rect=await page.locator('#map').boundingBox();
  assert.ok(rect&&rect.width>100&&rect.height>100,'Usable map canvas');
  await page.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2);
  await page.mouse.down({button:'middle'});await page.mouse.move(rect.x+rect.width/2+80,rect.y+rect.height/2+40,{steps:5});await page.mouse.up({button:'middle'});
  const after=await page.evaluate(()=>({...cam}));assert.ok(Math.abs(before.x-after.x)>0||Math.abs(before.y-after.y)>0,'Middle mouse panning');
  await page.mouse.wheel(0,-120);await page.waitForFunction(z=>cam.z>z,after.z);
  assert.equal(await page.locator('#map').getAttribute('data-draft-cells'),'0');
  assert.equal(await page.evaluate(()=>localStorage.getItem('critters-v1')),null);
 }
 await fs.writeFile(path.join(output,'benchmark.json'),JSON.stringify({captures,metrics,hinodeSouth:south,visualApproval:false,physicalPcApproval:false},null,2)+'\n');
 console.log('Phase 11.31.8 benchmark:',JSON.stringify({captures,metrics,seams:audit.stages,hinodeSouth:south}));
 await page.setViewportSize({width:1440,height:900});
};
