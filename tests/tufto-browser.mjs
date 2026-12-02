import { chromium, devices } from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const url=process.env.CRITTERS_URL||'http://127.0.0.1:8765/';
const source=await readFile(new URL('../game.js',import.meta.url),'utf8');
// Test-only harness, intercepted only on our local test origin; never part of deployed app.
const hook=`
window.tuftoQA={
 ready:()=>speciesDataReady&&moveDataReady,
 setup:(level,badges,items)=>{s.party=[critter('cr-127-aerobun',level)];s.badges=badges;s.inventory={...s.inventory,...items};s.party[0].nature='jolly';s.party[0].hp=Math.floor(s.party[0].maxHp/2);s.party[0].individualValues.speed=31;s.party[0].effortValues.speed=10;save();return JSON.parse(JSON.stringify(s.party[0]))},
 rules:()=>speciesRegistry.get('cr-127-aerobun').evolutionBranches,
 state:()=>JSON.parse(JSON.stringify({p:s.party[0],inventory:s.inventory,collection:s.collection})),
 evolve:(id)=>tryEvolveChain(s.party[0],2,true,id),
 bag:(name)=>useFieldBagItem(name,0),
 readyRule:(id)=>evolutionReady(s.party[0],true,id),
 auto:()=>tryEvolveChain(s.party[0]),
 toParty:()=>{indexTab='clock';indexMainSection='clock';indexSelection=0;renderIndex()},
 art:(id)=>{const p=critter(id,20);return [critterSpritePath(p),speciesFor(p).art.rearSpritePath]},
};
`;
const instrumented=source.replace(/\}\)\(\);\s*$/,hook+'})();');
assert.notEqual(instrumented,source);
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
try{
 for(const [name,profile] of [['portrait',devices['iPhone 13']],['landscape',{...devices['iPhone 13'],viewport:{width:844,height:390},screen:{width:844,height:390}}]]){
  const ctx=await browser.newContext(profile),page=await ctx.newPage(); const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/game.js?*',r=>r.fulfill({contentType:'application/javascript',body:instrumented}));
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.tuftoQA?.ready());
  await page.locator('#new').tap();await page.locator('#playerName').fill('Tufto QA');await page.locator('#begin').tap();await page.locator('#game.show').waitFor();
  const rules=await page.evaluate(()=>window.tuftoQA.rules());
  for(const rule of rules){
   const before=await page.evaluate(({rule})=>window.tuftoQA.setup(rule.minLevel,8,rule.stone?{[rule.stone]:1}:{}),{rule});
   assert.equal((await page.evaluate(()=>window.tuftoQA.auto())).length,0);
   const eligible=await page.evaluate(id=>window.tuftoQA.readyRule(id),rule.speciesId);assert.equal(eligible,true);
   const result=rule.stone?await page.evaluate(stone=>window.tuftoQA.bag(stone),rule.stone):await page.evaluate(id=>window.tuftoQA.evolve(id),rule.speciesId);
   assert.ok(rule.stone?result:result.length===1);
   const after=await page.evaluate(()=>window.tuftoQA.state());
   assert.equal(after.p.speciesId,rule.speciesId);assert.equal(after.p.nature,before.nature);
   assert.equal(after.p.individualValues.speed,31);assert.equal(after.p.effortValues.speed,10);assert.equal(after.p.level,before.level);
   assert.ok(Math.abs(after.p.hp/after.p.maxHp-before.hp/before.maxHp)<0.03);
   if(rule.stone)assert.equal(after.inventory[rule.stone],0);
   assert.ok(after.p.moves.length>0);
   const paths=await page.evaluate(id=>window.tuftoQA.art(id),rule.speciesId);
   for(const path of paths){const r=await page.request.get(new URL(path,url).href);assert.equal(r.status(),200);assert.equal((await r.body()).readUInt32BE(16),96)}
  }
  const fire=rules.find(r=>r.stone==='Fire Stone');
  await page.evaluate(()=>{window.tuftoQA.setup(18,0,{'Fire Stone':1});window.tuftoQA.toParty()});
  await page.locator('[data-evolve-target]').first().waitFor({state:'visible'});
  assert.equal(await page.locator('[data-evolve-target]').count(),15);
  assert.equal(await page.locator('[data-evolve-target="'+fire.speciesId+'"]').isEnabled(),true);
  await page.locator('[data-evolve-target="'+fire.speciesId+'"]').tap();
  assert.equal((await page.evaluate(()=>window.tuftoQA.state())).p.speciesId,fire.speciesId);
  // Real saved-game reload; no identity/nature loss.
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.tuftoQA?.ready());
  await page.locator('#continue').tap();await page.locator('#game.show').waitFor();
  assert.equal((await page.evaluate(()=>window.tuftoQA.state())).p.speciesId,fire.speciesId);
  assert.deepEqual(errors,[]);
  console.log(name+': all 15 branches, 30 assets, party choice, reload and metadata pass');
  await ctx.close();
 }
}finally{await browser.close()}
