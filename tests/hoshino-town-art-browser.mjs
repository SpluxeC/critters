// Native mobile browser capture of the actual town renderer. Advanced test
// saves position the player at real authored doors; this is not a playthrough.
import { chromium, devices } from 'playwright';
import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
const url=process.env.CRITTERS_URL||'http://127.0.0.1:8765/';
const out='town-art-evidence';await mkdir(out,{recursive:true});
const source=await readFile(new URL('../game.js',import.meta.url),'utf8');
const hook=`\nwindow.townArtQA={ready:()=>hoshinoActive()&&speciesDataReady&&moveDataReady&&!worldTransitionBusy,position:()=>hoshinoRuntime.nav.position(),towns:()=>hoshinoRuntime.blueprint.region.places.filter(p=>hoshinoRuntime.nav.mapDetail(p.id)?.approvedLayout).map(p=>({id:p.id,name:p.name,theme:hoshinoRuntime.nav.mapDetail(p.id).settlementTheme})),links:()=>hoshinoRuntime.nav.buildingLinks()};\n`;
const instrumented=source.replace(/\}\)\(\);\s*$/,()=>hook+'})();');assert.notEqual(source,instrumented);
const portable=process.env.CRITTERS_CHROMIUM_PATH;
const launch=()=>chromium.launch(portable?{headless:true,executablePath:portable,args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage','--disable-gpu','--single-process']}:{headless:true});const report=[];
try{
 for(const [label,device] of [['iphone13','iPhone 13'],['pixel5','Pixel 5']]){
  const browser=await launch(),context=await browser.newContext(devices[device]);const page=await context.newPage();const errors=[];
  try{
   // Record ACTUAL canvas drawImage calls using theme assets, not network loads.
   // This harness instruments only the test browser, never the shipped game.
   await page.addInitScript(()=>{const draws=new Set(),frames=[],native=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(im,...args){if(im instanceof HTMLImageElement&&im.src.includes('/assets/hoshino-town-art/v1/')){draws.add(new URL(im.src).pathname);if(im.src.endsWith('/doors.png')&&args.length===8&&args[0]>0&&frames.length<1000)frames.push(args[0]/15);}return native.call(this,im,...args);};window.townDraws=draws;window.townDoorDraws=frames;});
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(m.type()==='error'&&/Critters world frame failed|Hoshino navigation initialization failed/.test(m.text()))errors.push(m.text());});
   page.on('response',r=>{if(r.status()>=400&&r.url().includes('/assets/hoshino-town-art/'))errors.push('HTTP '+r.status()+' '+r.url());});
   await page.route('**/game.js?*',r=>r.fulfill({contentType:'application/javascript',body:instrumented}));
   await page.goto(url,{waitUntil:'domcontentloaded'});await page.locator('#new').tap();await page.locator('#playerName').fill('Town QA');await page.locator('#begin').tap();
   await page.waitForFunction(()=>window.townArtQA?.ready(),null,{timeout:30000});
   const fresh=await page.evaluate(()=>JSON.parse(localStorage.getItem('critters-v1')));assert.ok(fresh);
   const advanced={...fresh,badges:8,cut:true,starter:'Water',introComplete:true,hoshinoRivalCompleted:true,rivalPassed:true,inventory:{...fresh.inventory,Saddle:1},party:[{speciesId:'cr-001-starter-water-1',type:'Water',name:'Drizzlet',level:5,hp:30,maxHp:30}],homestead:{...fresh.homestead,owned:true}};
   const restore=async save=>{await page.reload({waitUntil:'domcontentloaded'});await page.evaluate(v=>localStorage.setItem('critters-v1',JSON.stringify(v)),save);await page.locator('#continue').tap();await page.waitForFunction(()=>window.townArtQA?.ready(),null,{timeout:30000});};
   await restore(advanced);
   const towns=await page.evaluate(()=>window.townArtQA.towns()),links=await page.evaluate(()=>window.townArtQA.links());assert.equal(towns.length,14);
   for(const town of towns){
    const entries=links.filter(l=>l.a.map===town.id);const link=entries.find(l=>l.buildingType==='gym')||entries.find(l=>['center','lab','public'].includes(l.buildingType))||entries[0];assert.ok(link,town.name);
    await restore({...advanced,hoshinoPosition:link.a});assert.deepEqual(await page.evaluate(()=>window.townArtQA.position()),link.a);
    await page.waitForFunction(theme=>{const d=[...window.townDraws].filter(s=>s.includes('/'+theme+'/'));return d.some(s=>s.endsWith('/doors.png'))&&d.some(s=>!s.endsWith('/doors.png')&&!s.endsWith('/tree.png'));},town.theme,{timeout:30000});
    const images=await page.evaluate(()=>[...window.townDraws]);const shot=`${label}-${town.theme}.png`;await page.screenshot({path:out+'/'+shot});
    report.push({device,label,town:town.name,theme:town.theme,position:link.a,building:link.name,images,screenshot:shot});
   }
   // Walkthrough representative plain cottage using real key input, watching
   // actual themed sprite source frames rather than only timer variables.
   const wood=towns.find(t=>t.theme==='woodland'),cottage=links.find(l=>l.a.map===wood.id&&l.buildingType==='home');assert.ok(cottage);
   await restore({...advanced,face:'down',hoshinoPosition:cottage.a});
   await page.waitForFunction(()=>[...window.townDraws].some(s=>s.includes('/woodland/doors.png')),null,{timeout:30000});
   await page.evaluate(()=>window.townDoorDraws.length=0);await page.keyboard.press('KeyE');
   await page.waitForFunction(dest=>window.townArtQA.position().map===dest,cottage.b.map,{timeout:8000});
   const opening=await page.evaluate(()=>[...new Set(window.townDoorDraws)]);assert.deepEqual(opening,[1,2,3],device+' opening frames');
   await page.waitForFunction(()=>window.townArtQA.ready(),null,{timeout:8000});
   await page.evaluate(()=>window.townDoorDraws.length=0);await page.keyboard.press('KeyE');
   await page.waitForFunction(dest=>window.townArtQA.position().map===dest,cottage.a.map,{timeout:8000});
   await page.waitForTimeout(500);const closing=await page.evaluate(()=>[...new Set(window.townDoorDraws)]);assert.deepEqual(closing,[3,2,1],device+' closing frames');
   console.log(device+' all fourteen towns loaded and real cottage door opened/closed through all frames');
   assert.deepEqual(errors,[]);
  }finally{await context.close();await browser.close();}
 }
 assert.equal(report.length,28);
}finally{await writeFile(out+'/report.json',JSON.stringify(report,null,2)+'\n');}
