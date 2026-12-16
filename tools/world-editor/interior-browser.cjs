'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),server=require('./hosted-static-server.cjs')();
(async()=>{let browser;await new Promise(r=>server.listen(0,'127.0.0.1',r));try{
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port+'/critters/editor/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!document.getElementById('openInteriors').disabled,{},{timeout:120000});
 await page.selectOption('#locations','0d5f6b6d-ae76-4f69-9a67-6d8bf2424a31');await page.click('button[data-tool="select"]');
 const pos=await page.evaluate(()=>{const room=api.interiorRooms().find(r=>r.exterior.map==='0d5f6b6d-ae76-4f69-9a67-6d8bf2424a31'),p=api.project(room.exterior),c=document.getElementById('map'),r=c.getBoundingClientRect();return {x:(p.x+.5-cam.x)*cam.z*r.width/c.width,y:(p.y+.5-cam.y)*cam.z*r.height/c.height};});
 await page.locator('#map').dblclick({position:pos});await page.locator('#interiorCanvas[data-rendered="true"]').waitFor({state:'visible',timeout:30000});
 assert.ok(await page.locator('#interiorTitle').textContent());
 const old=Number(await page.locator('#roomWidth').inputValue());await page.fill('#roomWidth',String(old+2));await page.click('#roomResize');assert.equal(Number(await page.locator('#roomWidth').inputValue()),old+2);await page.locator('#interiorCanvas[data-rendered="true"]').waitFor({state:'visible',timeout:30000});
 await page.click('#interiorUndo');assert.equal(Number(await page.locator('#roomWidth').inputValue()),old);
 await page.click('#interiorBack');assert.equal(await page.locator('#interiorCanvas').isVisible(),false);assert.equal(await page.locator('#map').isVisible(),true);
 await page.locator('#advancedPanel summary').click();await page.selectOption('#advancedTool','open');assert.equal(await page.locator('#collision').isChecked(),true);await page.selectOption('#advancedTool','off');await page.click('#openInteriors');await page.locator('#interiorCanvas[data-rendered="true"]').waitFor({state:'visible',timeout:30000});assert.deepEqual(errors,[]);await page.screenshot({path:'interior-editor.png'});
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e);process.exitCode=1;});
