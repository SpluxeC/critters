import { chromium, devices } from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const url=process.env.CRITTERS_URL||'http://127.0.0.1:8765/';
assert.equal(new URL(url).hostname,'127.0.0.1');
const map=JSON.parse(await readFile(new URL('../data/approved-fulgaris-mapping.json',import.meta.url)));
const source=await readFile(new URL('../game.js',import.meta.url),'utf8');
const hook=`
window.fulgarisQA={
 ready:()=>speciesDataReady&&moveDataReady,
 loadIndex:id=>{indexTab='encyclopedia';encyclopediaSection='critters';critterBookSelected=id;renderIndex();},
 closeIndex:()=>close(),
 setupBattle:(a,b)=>{clearWorldNarrator();s.party=[critter(a,40)];s.introComplete=true;s.starter='Water';save();startBattle({kind:'wild',name:'QA encounter',enemies:[critter(b,40)],award:0},'QA encounter');},
 finishBattle:()=>{battle=null;worldTransitionBusy=false;close();},
 setupEvolution:(id,level)=>{s.party=[critter(id,level)];s.party[0].nature='jolly';s.party[0].individualValues.speed=31;s.party[0].effortValues.speed=10;save();return JSON.parse(JSON.stringify(s.party[0]));},
 auto:(stone)=>{if(stone)s.inventory[stone]=1;return tryEvolveChain(s.party[0],2,!!stone)},
 state:()=>JSON.parse(JSON.stringify(s.party[0])),
 paths:id=>{const sp=speciesRegistry.get(id);return [sp.art.spritePath,sp.art.rearSpritePath]},
 speed:id=>{const p=critter(id,100);p.nature="hardy";p.individualValues.speed=0;p.effortValues.speed=0;return [statProfile(p).speed,combatStat(p,"speed")]},
};
`;
const instrumented=source.replace(/\}\)\(\);\s*$/,hook+'})();');assert.notEqual(instrumented,source);
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox","--disable-setuid-sandbox","--disable-dev-shm-usage","--disable-gpu","--single-process"]});
try{
 const ctx=await browser.newContext(devices['iPhone 13']),page=await ctx.newPage();const errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.route('**/game.js?*',r=>r.fulfill({contentType:'application/javascript',body:instrumented}));
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.fulgarisQA?.ready());
 await page.locator('#new').tap();await page.locator('#playerName').fill('Fulgaris QA');await page.locator('#begin').tap();await page.locator('#game.show').waitFor();
 if(!process.env.QA_EVOLUTION_ONLY){
 for(const id of map.readyIds){
  const paths=await page.evaluate(id=>window.fulgarisQA.paths(id),id);
  await page.evaluate(id=>window.fulgarisQA.loadIndex(id),id);
  const img=page.locator('.speciesIdentity img.speciesPortrait');
  await img.waitFor({state:'visible'});await page.waitForFunction(path=>[...document.querySelectorAll('.speciesIdentity img.speciesPortrait')].some(img=>img.getAttribute('src')===path&&img.complete&&img.naturalWidth===96),paths[0]);
  await page.evaluate(()=>window.fulgarisQA.closeIndex());
  for(const path of paths){const res=await page.request.get(new URL(path,url).href);assert.equal(res.status(),200);assert.equal((await res.body()).readUInt32BE(16),96)}
 }
 const speed=await page.evaluate(()=>window.fulgarisQA.speed("cr-186-voltrit"));assert.deepEqual(speed,[167,339]);console.log("Fulgaris native stat calculation: 167 base Speed, 339 at Lv100 without IV/EV bonuses");
 console.log('All 3 rendered actual Index front art and 6 served PNGs');
 // One pairing per battle enables both production battle sprite render paths.
 for(let i=0;i<map.readyIds.length;i++){
  // Re-enter save to avoid resetting combat transitions with test-only machinery.
  const a=map.readyIds[i],b=map.readyIds[(i+1)%map.readyIds.length];
  const [front]=await page.evaluate(id=>window.fulgarisQA.paths(id),b),[,rear]=await page.evaluate(id=>window.fulgarisQA.paths(id),a);
  await page.evaluate(({a,b})=>window.fulgarisQA.setupBattle(a,b),{a,b});
  for(const p of [front,rear])await page.waitForFunction(path=>[...document.querySelectorAll('img.combatSprite')].some(img=>img.getAttribute('src')===path&&img.complete&&img.naturalWidth===96),p);
  if(i===1&&process.env.QA_SCREENSHOT){await page.waitForTimeout(1200);await page.screenshot({path:process.env.QA_SCREENSHOT});}
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.fulgarisQA?.ready());await page.locator('#continue').tap();await page.locator('#game.show').waitFor();
 }
 console.log('All 3 front and rear assets rendered in actual battle; save/reload across all 3');
 }
 for(const f of map.families.filter(f=>f.levels.length&&!f.condition)){
  const before=await page.evaluate(({id,level})=>window.fulgarisQA.setupEvolution(id,level),{id:f.ids[0],level:f.levels[1]});
  const evolved=await page.evaluate(stone=>window.fulgarisQA.auto(stone),f.stone||null);assert.equal(evolved.length,2,f.names[0]);
  let after=await page.evaluate(()=>window.fulgarisQA.state());
  assert.equal(after.speciesId,f.ids[2]);assert.equal(after.level,before.level);assert.equal(after.nature,before.nature);
  assert.equal(after.individualValues.speed,31);assert.equal(after.effortValues.speed,10);
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.fulgarisQA?.ready());await page.locator('#continue').tap();await page.locator('#game.show').waitFor();
  after=await page.evaluate(()=>window.fulgarisQA.state());assert.equal(after.speciesId,f.ids[2]);assert.equal(after.nature,'jolly');
 }
 assert.deepEqual(errors,[]);console.log('All plain level-evolution chains and saved genetics reload passed');
 await ctx.close();
}finally{await browser.close()}
