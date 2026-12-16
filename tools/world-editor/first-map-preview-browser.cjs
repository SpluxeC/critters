'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),server=require('./hosted-static-server.cjs')();
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:1280,height:900}}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(()=>{if(window===top)localStorage.setItem('critters-v1','preview-save-sentinel')});
  await page.goto('http://127.0.0.1:'+server.address().port+'/critters/preview/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.getElementById('status').textContent.includes('18,637 cells compiled'),{},{timeout:120000});
  const game=page.frameLocator('#gameFrame');await game.locator('#new').click();await game.locator('#playerName').fill('Map QA');await game.locator('#begin').click();
  await game.locator('#game.show').waitFor({timeout:180000});
  await page.waitForFunction(()=>window.__crittersPreviewLastReport?.operations===18707,{},{timeout:180000});
  const report=await page.evaluate(()=>window.__crittersPreviewLastReport);
  console.log('Native first-map preview report:',JSON.stringify(report));
  assert.equal(report.cells,18637);assert.equal(report.asset,17774);assert.equal(report.terrain,273);assert.equal(report.encounter,657);assert.equal(report.npc,3);
  assert.equal(await page.evaluate(()=>localStorage.getItem('critters-v1')),'preview-save-sentinel');
  assert.deepEqual(errors,[]);await page.screenshot({path:'first-map-preview.png'});
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
