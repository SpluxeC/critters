import {chromium,devices} from 'playwright';
import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
const url=process.env.CRITTERS_URL||'http://127.0.0.1:8765/';
assert.equal(new URL(url).hostname,'127.0.0.1');
const out=process.env.QA_OUT||'backpack-quantity-evidence';await mkdir(out,{recursive:true});
const source=await readFile(new URL('../game.js',import.meta.url),'utf8');
const hook=`
window.bagQA={
 ready:()=>speciesDataReady&&moveDataReady,
 setup:()=>{
  clearWorldNarrator();s.introComplete=true;s.starter='Water';
  s.party=[critter('cr-001-starter-water-1',15),critter('cr-007-starter-electric-1',40)];
  s.party[0].hp=s.party[0].maxHp-1;s.party[1].hp=1;
  const p=s.party[1];const id=p.moves.find(id=>getMove(p,id).pp>10)||p.moves[0];p.movePP[id]=0;
  s.inventory={'Potion':9,'PP Potion':6,'Bloom Berry':6,'Power Vitamin':7,'Revive':2};
  save();
 },
 state:()=>JSON.parse(JSON.stringify({party:s.party,inventory:s.inventory,battle:!!battle})),
 detail:()=>({modal,blocking:narratorBlocking(),busy:worldTransitionBusy}),
 clearNotice:()=>clearWorldNarrator(),
 beginBattle:()=>{clearWorldNarrator();s.party[1].hp=1;startBattle({kind:'wild',name:'QA opponent',enemies:[critter('cr-004-starter-rock-1',5)],award:0},'QA encounter');}
};
`;
const instrumented=source.replace(/\}\)\(\);\s*$/,hook+'})();');assert.notEqual(instrumented,source);
const launch=()=>chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:process.env.CHROMIUM_PATH?['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage','--disable-gpu','--single-process']:[]});
for(const [label,profile] of [['iphone',devices['iPhone 13']],['pixel',devices['Pixel 5']]]){
 const browser=await launch();
 try{
  const ctx=await browser.newContext(profile),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/game.js?*',r=>r.fulfill({contentType:'application/javascript',body:instrumented}));
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.bagQA?.ready());
  await page.locator('#new').tap();await page.locator('#playerName').fill('Bag QA');await page.locator('#begin').tap();await page.locator('#game.show').waitFor();
  await page.evaluate(()=>window.bagQA.setup());
  const state=()=>page.evaluate(()=>window.bagQA.state());
  const bag=async()=>{
   await page.evaluate(()=>window.bagQA.clearNotice());
   await page.waitForFunction(()=>{const q=window.bagQA.detail();return !q.busy&&!q.modal&&!q.blocking});
   await page.locator('#index2').tap();await page.locator('[data-watch-tab="player"]').tap();
   await page.locator('[data-player-section="bag"]').waitFor();
  };
  const use=async(name,quantity,capture=false)=>{
   await page.locator('[data-field-item="'+name+'"]').tap();
   const input=page.locator('#fieldQuantityInput');await input.waitFor();
   assert.equal(await page.locator('[data-field-target]').count(),0);
   assert.ok(Number(await input.getAttribute('max'))>=quantity,name+' max');
   if(capture){
    const stock=(await state()).inventory[name];
    await page.locator('#fieldQuantityPlus').tap();assert.equal(await input.inputValue(),'2');
    await page.locator('#fieldQuantityMinus').tap();assert.equal(await input.inputValue(),'1');
    await page.locator('#fieldQuantityMax').tap();assert.equal(await input.inputValue(),await input.getAttribute('max'));
    assert.equal((await state()).inventory[name],stock);
   }
   await input.fill(String(quantity));await input.blur();
   if(capture)await page.screenshot({path:out+'/'+label+'-quantity.png'});
   await page.locator('#fieldQuantityNext').tap();
   if(capture)await page.screenshot({path:out+'/'+label+'-target.png'});
  };
  await bag();await use('Potion',3,true);
  await page.locator('#fieldItemCancel').tap();
  assert.equal(await page.locator('#fieldQuantityInput').inputValue(),'3');
  await page.locator('#fieldQuantityNext').tap();
  await page.locator('[data-field-target="0"]').tap();await page.locator('#shade.show').waitFor({state:'hidden'});
  let q=await state();assert.equal(q.inventory.Potion,8,'only one Potion needed');assert.equal(q.party[0].hp,q.party[0].maxHp);
  await bag();await use('PP Potion',2);
  await page.locator('[data-field-target="1"]').tap();
  const move=page.locator('[data-field-move]').first(),id=await move.getAttribute('data-field-move');assert.ok(id);
  const before=q.party[1].movePP[id];await move.tap();await page.locator('#shade.show').waitFor({state:'hidden'});
  q=await state();assert.equal(q.inventory['PP Potion'],4);assert.ok(q.party[1].movePP[id]>before);
  await bag();await use('Power Vitamin',3);
  await page.locator('[data-field-target="1"]').tap();await page.locator('#shade.show').waitFor({state:'hidden'});
  q=await state();assert.equal(q.inventory['Power Vitamin'],4);assert.equal(q.party[1].effortValues.attack,30);
  await bag();await use('Bloom Berry',3);
  await page.locator('[data-field-target="0"]').tap();
  // Play/skip the real evolution cinematic then return to the field.
  const skip=page.getByRole('button',{name:'Skip animation',exact:true});
  await skip.waitFor({timeout:15000});await skip.tap();
  await page.getByRole('button',{name:'Continue',exact:true}).last().tap();
  await page.locator('#shade.show').waitFor({state:'hidden',timeout:15000});
  q=await state();assert.equal(q.inventory['Bloom Berry'],3);assert.equal(q.party[0].level,18);assert.equal(q.party[0].speciesId,'cr-002-starter-water-2');
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('#continue').tap();await page.locator('#game.show').waitFor();
  const restored=await state();assert.deepEqual(restored.inventory,q.inventory);assert.equal(restored.party[0].level,18);assert.equal(restored.party[1].effortValues.attack,30);
  await page.evaluate(()=>window.bagQA.beginBattle());await page.locator('#menuUse').waitFor();await page.waitForFunction(()=>!window.bagQA.detail().busy);
  await page.locator('#menuUse').tap();await page.locator('#watchBattlePotion').waitFor();
  assert.equal(await page.locator('#fieldQuantityInput').count(),0);assert.deepEqual(errors,[]);
  console.log(label+': real bag quantity → target, back, capped healing, PP move, training, evolution, save/reload and single-use battle UI passed');
  await ctx.close();
 }finally{await browser.close();}
}
