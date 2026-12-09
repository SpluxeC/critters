import {chromium,devices} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const url=process.env.CRITTERS_URL||'http://127.0.0.1:8765/';
const dir=process.env.QA_OUT||'title-screen-evidence';
await mkdir(dir,{recursive:true});
const launch=()=>chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:process.env.CHROMIUM_PATH?['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage','--disable-gpu','--single-process']:[]});
const profiles=[
 ['iphone-portrait',devices['iPhone 13'],'portrait'],
 ['pixel-portrait',devices['Pixel 5'],'portrait'],
 ['iphone-landscape',devices['iPhone 13 landscape'],'landscape'],
 ['desktop',{viewport:{width:1280,height:720},deviceScaleFactor:1},'landscape']
];
for(const [label,options,orientation] of profiles){
 const browser=await launch();
 try{
  const ctx=await browser.newContext(options),page=await ctx.newPage();const errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.goto(url,{waitUntil:'domcontentloaded'});
  assert.equal(await page.title(),'Critters');assert.equal(await page.locator('#title h1').textContent(),'Critters');
  await page.waitForFunction(orientation=>{const im=document.querySelector('.title-art img');return im?.complete&&im.naturalWidth>0&&im.currentSrc.includes('sunrise-'+orientation+'.webp')},orientation);
  assert.ok(await page.locator('#continue').isHidden(),label+' fresh save has no Continue');
  const checkLayout=async()=>{
   const a=await page.locator('#new').boundingBox(),vp=page.viewportSize();assert.ok(a&&a.width>=100&&a.height>=44&&a.x>=0&&a.y>=0&&a.x+a.width<=vp.width+1&&a.y+a.height<=vp.height+1,label+' New Adventure stays in viewport');
   const b=await page.locator('#continue').boundingBox();
   if(b){assert.ok(b.height>=44&&b.y>=a.y+a.height&&b.y+b.height<=vp.height+1&&b.x>=0&&b.x+b.width<=vp.width+1,label+' Continue touch target');}
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth||document.documentElement.scrollHeight>innerHeight);assert.equal(overflow,false,label+' viewport fits');
  };
  await checkLayout();await page.screenshot({path:dir+'/'+label+'-new.png'});
  await page.locator('#new').click();await page.locator('#selection.show').waitFor();
  await page.locator('#selectionBack').click();await page.locator('#title.show').waitFor();
  await page.locator('#new').click();await page.locator('#selection.show').waitFor();
  await page.locator('#playerName').fill('Title QA');
  await page.locator('#begin').click();await page.locator('#game.show').waitFor({timeout:90000});
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('critters-v1')||'null')?.name==='Title QA',null,{timeout:90000});
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('critters-v1')));
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('#continue').waitFor({state:'visible'});
  await page.waitForFunction(()=>document.querySelector('.title-art img').complete&&document.querySelector('.title-art img').naturalWidth>0);
  await checkLayout();await page.screenshot({path:dir+'/'+label+'-continue.png'});
  await page.locator('#continue').click();await page.locator('#game.show').waitFor({timeout:90000});
  const restored=await page.evaluate(()=>JSON.parse(localStorage.getItem('critters-v1')));
  assert.equal(restored.name,saved.name);assert.equal(restored.playerStyle,saved.playerStyle);assert.equal(restored.gender,saved.gender);
  assert.deepEqual(errors,[],label+' errors');
  console.log(label+': correct artwork, visible real controls, New Adventure, Back, save and Continue verified');
  await ctx.close();
 }finally{await browser.close();}
}
