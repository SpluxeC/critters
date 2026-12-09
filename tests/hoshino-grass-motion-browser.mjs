import { chromium, devices } from 'playwright';
import { writeFile,mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
// Native test only: inject observation into the served game response in isolated contexts.
// The starting save is a fixture; pressing the movement key exercises the actual controls.
const hook=`
window.grassQA={
 ready:()=>hoshinoActive()&&speciesDataReady&&moveDataReady&&!worldTransitionBusy,
 pos:()=>hoshinoRuntime.nav.position(),
 restore:()=>{s.badges=8;s.cut=true;s.inventory={...s.inventory,Saddle:1};const p={map:'region',x:3412,y:3212};if(!hoshinoRuntime.nav.restore(p,hoshinoCapabilities()))return false;s.hoshinoPosition=hoshinoRuntime.nav.position();return save()},
 observe:()=>{
  const {nav,population}=hoshinoRuntime,p=nav.position(),cap=hoshinoCapabilities();
  if(!hoshinoTallGrassTile(nav.tile(p.x,p.y),nav.detail(),p.x,p.y))throw Error('fixture not grass');
  const dir=[[0,-1,'ArrowUp'],[1,0,'ArrowRight'],[0,1,'ArrowDown'],[-1,0,'ArrowLeft']].find(([dx,dy])=>nav.actorStep(p.map,p.x,p.y,p.x+dx,p.y+dy,cap)&&hoshinoTallGrassTile(nav.tile(p.x+dx,p.y+dy),nav.detail(),p.x+dx,p.y+dy)&&!population.props().some(o=>o.x===p.x+dx&&o.y===p.y+dy));
  if(!dir)throw Error('no adjacent grass cell in fixture');
  playtestSession={encounters:'off',freezeTime:true};hoshinoRuntime.trainerCooldown=Infinity;
  const observed=window.grassQA.observed={from:p,expected:{map:p.map,x:p.x+dir[0],y:p.y+dir[1]},peak:0,tiles:[],frames:0,recovered:false,images:{idle:document.querySelector('#world').toDataURL()}};
  const oldGrass=drawHoshinoTallGrass,oldDraw=drawHoshino;
  let framePeak=0;
  drawHoshinoTallGrass=function(x,y,sx,sy,fg,cold,dry,effect){if(effect?.strength>0){framePeak=Math.max(framePeak,effect.strength);const k=x+','+y;if(!observed.tiles.includes(k))observed.tiles.push(k);}return oldGrass.apply(this,arguments)};
  drawHoshino=function(){framePeak=0;oldDraw.apply(this,arguments);observed.frames++;observed.peak=Math.max(observed.peak,framePeak);if(framePeak>=.8&&!observed.images.contact)observed.images.contact=document.querySelector('#world').toDataURL();if(framePeak>.1&&framePeak<.55&&observed.images.contact&&!observed.images.recovering)observed.images.recovering=document.querySelector('#world').toDataURL();if(observed.peak>0&&framePeak===0&&!observed.recovered){observed.recovered=true;observed.images.restored=document.querySelector('#world').toDataURL();}};
  return dir[2];
 },
 result:()=>window.grassQA.observed
};
`;
const options={headless:true};
if(process.env.CRITTERS_PACKAGED_CHROMIUM==='1'){
 const {default:binary}=await import('@sparticuz/chromium');
 options.executablePath=await binary.executablePath();options.args=binary.args;
}
const browser=await chromium.launch(options);
const out=process.env.CRITTERS_GRASS_EVIDENCE||'hoshino-acceptance/grass-motion';await mkdir(out,{recursive:true});
const url=process.env.CRITTERS_URL||'http://127.0.0.1:8765/';
assert.equal(new URL(url).hostname,'127.0.0.1');
const report=[];
try{for(const name of ['iPhone 13','Pixel 5']){
 const context=await browser.newContext(devices[name]);const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e?.message));page.on('console',m=>{if(m.type()==='error'&&m.text().includes('Critters world frame failed'))errors.push(m.text())});
 await page.route(/\/game\.js(?:\?|$)/,async route=>{const response=await route.fetch();const src=await response.text();const instrumented=src.replace(/\}\)\(\);\s*$/,()=>hook+'})();');assert.notEqual(src,instrumented);await route.fulfill({response,contentType:'application/javascript',body:instrumented})});
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.locator('#new').tap();await page.locator('#playerName').fill('Grass QA');await page.locator('#begin').tap();await page.locator('#game.show').waitFor({timeout:90000});
 const seed=await page.evaluate(()=>JSON.parse(localStorage.getItem('critters-v1')));assert.ok(seed);
 await page.evaluate(seed=>localStorage.setItem('critters-v1',JSON.stringify({...seed,hoshinoWorldVersion:undefined,hoshinoPosition:undefined,hoshinoRivalCompleted:undefined,area:'village',x:17,y:16,face:'up',introComplete:true,starter:'Water',rivalPassed:true,defeated:{...seed.defeated,rival:true},party:[{speciesId:'cr-001-starter-water-1',type:'Water',name:'Drizzlet',level:5,hp:30,maxHp:30}]})),seed);
 await page.reload({waitUntil:'domcontentloaded'});await page.locator('#continue').tap();await page.waitForFunction(()=>window.grassQA?.ready(),null,{timeout:60000});assert.ok(await page.evaluate(()=>window.grassQA.restore()));
 await page.reload({waitUntil:'domcontentloaded'});await page.locator('#continue').tap();await page.waitForFunction(()=>window.grassQA?.ready(),null,{timeout:60000});await page.waitForTimeout(1000);
 const key=await page.evaluate(()=>window.grassQA.observe());await page.keyboard.press(key);await page.waitForFunction(()=>window.grassQA.result()?.recovered,null,{timeout:15000});
 const result=await page.evaluate(()=>({...window.grassQA.result(),actual:window.grassQA.pos()}));assert.deepEqual(result.actual,result.expected);assert.ok(result.peak>.8);assert.ok(result.tiles.length>=2);assert.ok(result.images.contact&&result.images.restored);assert.deepEqual(errors,[]);
 for(const [phase,data] of Object.entries(result.images)){await writeFile(out+'/'+name.replace(' ','-')+'-'+phase+'.png',Buffer.from(data.split(',')[1],'base64'))};delete result.images;report.push({device:name,...result,errors});console.log(report.at(-1));await context.close();
}}finally{await browser.close();await writeFile(out+'/report.json',JSON.stringify(report,null,2))}
