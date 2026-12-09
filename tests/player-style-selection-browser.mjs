import {chromium,devices} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const url=process.env.CRITTERS_URL||'http://127.0.0.1:8765/';
const browser=await chromium.launch({headless:true});
await mkdir('hoshino-acceptance/player-styles',{recursive:true});
try{
 for(const device of ['iPhone 13','Pixel 5']){
  const context=await browser.newContext(devices[device]),page=await context.newPage();
  await page.goto(url);await page.locator('#new').click();
  const ids=()=>page.locator('#playerStyles button').evaluateAll(bs=>bs.map(b=>b.dataset.style));
  const selected=()=>page.locator('#playerStyles [aria-pressed="true"]').getAttribute('data-style');
  for(const gender of ['male','female']){
   await page.locator('#selection [data-gender="'+gender+'"]').click();
   assert.deepEqual(await ids(),['a','b','c'].map(k=>gender+'-'+k));
   for(const key of ['a','b','c']){
    const id=gender+'-'+key;await page.locator('[data-style="'+id+'"]').click();assert.equal(await selected(),id);
    await page.waitForFunction(id=>document.querySelector('[data-style="'+id+'"] canvas')?.dataset.renderedStyle===id,id);
   }
   await page.screenshot({path:'hoshino-acceptance/player-styles/'+device.replaceAll(' ','-')+'-'+gender+'.png'});
  }
  await page.locator('[data-gender="male"]').click();assert.equal(await selected(),'male-c');
  await page.locator('[data-gender="female"]').click();assert.equal(await selected(),'female-c');
  await page.locator('#begin').click();await page.waitForFunction(()=>document.querySelector('#error').textContent.includes('name'));
  await page.locator('#selectionBack').click();await page.locator('#new').click();assert.equal(await selected(),'male-a');
  await page.locator('[data-gender="female"]').click();await page.locator('[data-style="female-b"]').click();
  await page.locator('#playerName').fill('Style QA');await page.locator('#begin').click();await page.locator('#game.show').waitFor({timeout:90000});
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('critters-v1')||'null')?.playerStyle==='female-b',null,{timeout:90000});
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('critters-v1')));assert.equal(saved.gender,'female');assert.equal(saved.playerStyle,'female-b');
  // Reload through the production Continue flow for every saved appearance.
  for(const gender of ['male','female'])for(const key of ['a','b','c']){
   const id=gender+'-'+key;
   await page.goto('about:blank');
   await page.goto(url);
   await page.evaluate(({gender,id,saved})=>localStorage.setItem('critters-v1',JSON.stringify({...saved,gender,playerStyle:id})),{gender,id,saved});
   await page.reload();await page.locator('#continue').click();await page.locator('#game.show').waitFor({timeout:90000});
   const restored=await page.evaluate(()=>JSON.parse(localStorage.getItem('critters-v1')||'null'));
   assert.equal(restored.playerStyle,id,device+' Continue style');assert.equal(restored.gender,gender);
   await page.screenshot({path:'hoshino-acceptance/player-styles/'+device.replaceAll(' ','-')+'-'+id+'-continued.png'});
  }
  await context.close();
  console.log(device+': all six choices, previews, reset, and appearance reload passed');
 }
}finally{await browser.close();}
