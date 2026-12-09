import {chromium,devices} from 'playwright';
import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
const url=process.env.CRITTERS_URL||'http://127.0.0.1:8765/';
assert.equal(new URL(url).hostname,'127.0.0.1');
const out='item-icon-evidence';await mkdir(out,{recursive:true});
const source=await readFile(new URL('../game.js',import.meta.url),'utf8');
const hook=`
window.iconQA={
 ready:()=>speciesDataReady&&moveDataReady,
 setup:()=>{clearWorldNarrator();s.introComplete=true;s.starter='Water';s.worldMinutes=720;s.money=5000;
 s.party=[critter('cr-001-starter-water-1',15)];s.party[0].hp=1;s.party[0].heldItem='Force Lattice';
 s.inventory={'Potion':2,'Revive':1,'PP Potion':1,'Grass Stone':1,'Bloom Berry':1,'Power Vitamin':1};s.modules=['Power Coil'];},
 shop:()=>{clearWorldNarrator();shop()},
 bag:()=>{close();clearWorldNarrator();indexTab='player';playerIndexSection='bag';resetFieldBagSelection();renderIndex()},
 state:()=>({money:s.money,potions:s.inventory.Potion}),
 battle:()=>{close();clearWorldNarrator();startBattle({kind:'wild',name:'QA opponent',enemies:[critter('cr-004-starter-rock-1',5)],award:0},'QA encounter');}
};`;
const instrumented=source.replace(/\}\)\(\);\s*$/,hook+'})();');assert.notEqual(instrumented,source);
const browser=await chromium.launch({headless:true});
try{
 for(const [label,profile] of [['desktop',{viewport:{width:1280,height:900}}],['iphone',devices['iPhone 13']]]){
  const context=await browser.newContext(profile),page=await context.newPage(),errors=[],failed=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.url().includes('/assets/item-icons/v1/')&&r.status()>=400)failed.push(r.url())});
  await page.route('**/game.js?*',r=>r.fulfill({contentType:'application/javascript',body:instrumented}));
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.iconQA?.ready(),{},{timeout:60000});
  await page.locator('#new').click();await page.locator('#playerName').fill('Icon QA');await page.locator('#begin').click();await page.locator('#game.show').waitFor({timeout:60000});
  await page.evaluate(()=>{window.iconQA.setup();window.iconQA.shop()});
  const check=async locator=>{
   await locator.waitFor({state:'attached'});
   await locator.evaluate(node=>{node.scrollIntoView({block:'nearest'});});
   const img=locator.locator('img');
   await img.waitFor({state:'visible',timeout:15000});
   assert.equal(await img.evaluate(i=>i.complete&&i.naturalWidth===128&&i.naturalHeight===128),true);
   return await img.getAttribute('src');
  };
  const shopPotion=page.locator('[data-buy="Potion"] .itemIcon');
  const potionPath=await check(shopPotion);
  assert.equal(potionPath,'assets/item-icons/v1/medicine/potion.png');
  await check(page.locator('[data-buy="Grass Stone"] .itemIcon'));
  await check(page.locator('[data-buy="Power Coil"] .itemIcon'));
  await check(page.locator('#buySaddle .itemIcon'));
  await page.waitForFunction(()=>Array.from(document.querySelectorAll('#modalBody .itemIcon')).every(e=>e.classList.contains('itemIconLoaded')));
  await page.screenshot({path:out+'/'+label+'-shop.png'});
  await page.locator('[data-buy="Potion"]').click();
  assert.deepEqual(await page.evaluate(()=>window.iconQA.state()),{money:4970,potions:3});
  assert.equal(await check(page.locator('[data-buy="Potion"] .itemIcon')),potionPath);
  await page.evaluate(()=>window.iconQA.bag());
  assert.equal(await check(page.locator('.fieldBagRow .itemIcon[data-item-icon-key="Potion"]')),potionPath);
  await check(page.locator('.fieldBagRow .itemIcon[data-item-icon-key="Bloom Berry"]'));
  await check(page.locator('.itemIcon[data-item-icon-kind="index-module"][data-item-icon-key="Power Coil"]'));
  assert.equal(await page.locator('[data-field-item="Potion"]').count(),1);
  await page.screenshot({path:out+'/'+label+'-bag.png'});
  await page.locator('[data-field-item="Potion"]').click();
  await page.locator('#fieldQuantityInput').waitFor();
  await page.evaluate(()=>window.iconQA.battle());
  await page.locator('#menuUse').waitFor();
  await page.locator('#menuUse').click();
  assert.equal(await check(page.locator('#watchBattlePotion .itemIcon')),potionPath);
  await check(page.locator('#watchBattleBeam .itemIcon'));
  await page.screenshot({path:out+'/'+label+'-battle-bag.png'});
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
  console.log(label+': approved sprites load in shop, bag and battle; purchases and quantity controls preserved');
  await context.close();
 }
}finally{await browser.close();}
