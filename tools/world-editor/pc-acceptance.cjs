'use strict';
// Real desktop Chromium smoke against the packaged launcher; no player saves.
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),{spawn}=require('node:child_process'),{chromium}=require('playwright');
const url='http://127.0.0.1:4179/';
(async()=>{
 const out=process.env.CRITTERS_EDITOR_QA_DIR||path.join(os.tmpdir(),'critters-editor-pc-qa');
 await fs.mkdir(out,{recursive:true});
 const child=spawn(process.execPath,[path.join(__dirname,'launch.cjs'),'--no-open'],{stdio:['ignore','pipe','pipe']});
 let log='',browser;
 child.stdout.on('data',b=>{log+=b;process.stdout.write(b)});child.stderr.on('data',b=>{log+=b;process.stderr.write(b)});
 try{
  await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>done(Error('Launcher startup timed out: '+log)),120000);
   function done(e){clearTimeout(timer);child.stdout.off('data',ready);child.off('exit',ended);child.off('error',done);e?reject(e):resolve()}
   function ready(){if(log.includes('Critters World Editor ready: '+url))done()}
   function ended(code){done(Error('Launcher exited '+code+': '+log))}
   child.stdout.on('data',ready);child.once('exit',ended);child.once('error',done);ready();
  });
  assert.equal((await fetch(url,{method:'POST'})).status,405);
  browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:1440,height:900}}),page=await context.newPage(),errors=[],measurements=[];
  page.on('pageerror',e=>errors.push(e.message));
  const start=Date.now();await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!document.getElementById('export').disabled,{},{timeout:120000});
  const startupMs=Date.now()-start;
  for(const size of [{width:1920,height:1080},{width:1440,height:900},{width:1280,height:720}]){
   await page.setViewportSize(size);
   const render=async(name,action,mode)=>{
    const before=Number(await page.locator('#map').getAttribute('data-frames')),t=Date.now();
    await action();await page.waitForFunction(({before,mode})=>{const c=document.getElementById('map');return Number(c.dataset.frames)>before&&c.dataset.renderMode===mode},{before,mode},{timeout:60000});
    const rect=await page.locator('#map').boundingBox();assert.ok(rect&&rect.width>=300&&rect.height>=180,'Map canvas too small');
    assert.ok(rect.x>=0&&rect.y>=0&&rect.x+rect.width<=size.width+1&&rect.y+rect.height<=size.height+1,'Map clipped');
    measurements.push({name,viewport:size,renderWaitMs:Date.now()-t,canvas:{width:rect.width,height:rect.height}});
    await page.screenshot({path:path.join(out,name+'-'+size.width+'x'+size.height+'.png')});
   };
   await render('overview',()=>page.click('#fit'),'overview');
   await render('native',()=>page.selectOption('#locations',{index:1}),'native');
   const normal=await page.locator('#map').boundingBox();await page.click('#focusMap');await page.waitForFunction(w=>document.getElementById('map').width>w,normal.width);assert.equal(await page.locator('#focusMap').getAttribute('aria-pressed'),'true');await page.click('#focusMap');await page.waitForFunction(w=>Math.abs(document.getElementById('map').width-w)<2,normal.width);
   const before=await page.evaluate(()=>({...cam})),r=await page.locator('#map').boundingBox();
   await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.down({button:'middle'});await page.mouse.move(r.x+r.width/2+64,r.y+r.height/2+32,{steps:4});await page.mouse.up({button:'middle'});
   const after=await page.evaluate(()=>({...cam}));assert.ok(before.x!==after.x||before.y!==after.y,'Pan failed');
   await page.mouse.wheel(0,-120);await page.waitForFunction(z=>cam.z>z,after.z,{timeout:15000});
   assert.equal(await page.locator('#map').getAttribute('data-draft-cells'),'0');
  }
  assert.equal(await page.evaluate(()=>localStorage.getItem('critters-v1')),null);
  assert.deepEqual(errors,[]);
  const result={platform:process.platform,node:process.version,startupMs,measurements,visualApproval:false,physicalPcApproval:false};
  await fs.writeFile(path.join(out,'pc-acceptance.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
 }finally{if(browser)await browser.close();if(child.exitCode===null)child.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});
