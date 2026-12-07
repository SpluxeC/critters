// Run through the real standalone HTML on emulated touch devices.
import {chromium,devices} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import {resolve,extname,sep} from 'node:path';
let revisedPath=null;
const root=fileURLToPath(new URL('../',import.meta.url));
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.png':'image/png','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{
 try{
  const relative=decodeURIComponent(new URL(req.url,'http://localhost').pathname.slice(1)),path=resolve(root,relative);
  if(!path.startsWith(root.endsWith(sep)?root:root+sep)){res.writeHead(404).end();return;}
  let body=await readFile(path);
  if(relative===revisedPath)body=Buffer.concat([body,Buffer.from([0,1,2])]);res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream'}).end(body);
 }catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/map-asset-review.html';
const browser=await chromium.launch({headless:true});
let debugPage;
const sessions=new WeakMap();
const errors=[],saveKey='critters-map-asset-review-v1';
await mkdir('map-asset-review-qa',{recursive:true});
const readSaved=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),saveKey);
const loaded=async page=>page.waitForFunction(()=>document.querySelector('#keep')?.disabled===false);
const asset=page=>page.locator('#assetPath').textContent();
const ctx=async profile=>{
 const c=await browser.newContext({...devices[profile],acceptDownloads:true});
 const p=await c.newPage();p.on('pageerror',err=>errors.push(err.message));p.on('response',r=>{if(r.status()>=400&&/\.(mjs|js|png|svg)$/.test(r.url()))errors.push('HTTP '+r.status()+' '+r.url())});
 await p.goto(url);await loaded(p);return {c,p};
};
async function touchSession(page){if(!sessions.has(page))sessions.set(page,await page.context().newCDPSession(page));return sessions.get(page);}
async function tap(page,selector){
 const el=page.locator(selector);await el.scrollIntoViewIfNeeded();const box=await el.boundingBox();const touch=await touchSession(page);
 await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:Math.round(box.x+box.width/2),y:Math.round(box.y+box.height/2),id:1}]});
 await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
}
async function swipe(page,dir){
 const art=await page.locator('#art').boundingBox(),x=art.x+art.width*(dir==='right'?.26:.74),y=art.y+art.height*.5;
 const from=Math.round(x),to=Math.round(art.x+art.width*(dir==='right'?.83:.17));
 const touch=await touchSession(page);
 await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:from,y:Math.round(y),id:1}]});
 for(let i=1;i<=5;i++)await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:Math.round(from+(to-from)*i/5),y:Math.round(y+2*i/5),id:1}]});
 await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
}
try {
 const {c:k,p:kp}=await ctx('iPhone 13');debugPage=kp;
 await kp.evaluate(()=>{window.reviewEvents=[];for(const kind of ['pointerdown','pointerup','pointercancel','click','touchstart','touchend'])document.addEventListener(kind,e=>window.reviewEvents.push({kind,target:e.target.id,pointerType:e.pointerType,clientX:e.clientX,clientY:e.clientY}),true);});
 assert.equal(await kp.locator('#reviewer').inputValue(),'Kyle');
 assert.equal(await kp.locator('#reviewed').textContent(),'0');
 assert.ok(Number((await kp.locator('#remaining').textContent()).replace(/\D/g,''))>1000);
 const first=await asset(kp);
 const rect=await kp.locator('#keep').boundingBox();assert.ok(rect.y+rect.height<=kp.viewportSize().height,'decision buttons should fit portrait phone');
 await kp.screenshot({path:'map-asset-review-qa/iphone13-fresh.png'});
 await swipe(kp,'right');await kp.waitForFunction(()=>document.querySelector('#reviewed').textContent==='1');await loaded(kp);
 let saved=await readSaved(kp);assert.equal(saved.votes.Kyle[first].decision,'keep');
 const second=await asset(kp);await swipe(kp,'left');await kp.waitForFunction(()=>document.querySelector('#reviewed').textContent==='2');await loaded(kp);
 saved=await readSaved(kp);assert.equal(saved.votes.Kyle[second].decision,'reject');
 await tap(kp,'#undo');await kp.waitForFunction(path=>document.querySelector('#assetPath').textContent===path&&document.querySelector('#reviewed').textContent==='1',second);await loaded(kp);assert.equal(await asset(kp),second);
 assert.equal((await readSaved(kp)).votes.Kyle[second],undefined);
 await tap(kp,'#skip');await kp.waitForFunction(path=>document.querySelector('#assetPath').textContent!==path,second);await loaded(kp);assert.notEqual(await asset(kp),second);
 await kp.reload();await loaded(kp);assert.equal(await kp.locator('#reviewed').textContent(),'1');
 assert.match((await readSaved(kp)).votes.Kyle[first].revision,/^[a-f0-9]{64}$/);
 assert.equal((await readSaved(kp)).votes.Kyle[first].decision,'keep');
 assert.equal(await kp.locator('#reviewer').inputValue(),'Kyle');
 await kp.locator('#reviewer').selectOption('Cody');await loaded(kp);
 assert.equal(await kp.locator('#reviewed').textContent(),'0');
 // Independent device, not merely a different selector in the same browser.
 const {c:d,p:dp}=await ctx('Pixel 5');await dp.locator('#reviewer').selectOption('Cody');await loaded(dp);assert.equal(await asset(dp),first);
 await dp.locator('#reject').tap();await dp.waitForFunction(()=>document.querySelector('#reviewed').textContent==='1');await loaded(dp);assert.equal((await readSaved(dp)).votes.Cody[first].decision,'reject');
 await dp.locator('details summary').tap();
 const [download]=await Promise.all([dp.waitForEvent('download'),dp.locator('#exportJson').tap()]);
 const file=await download.path();const content=JSON.parse(await readFile(file,'utf8'));assert.equal(content.votes.Cody[first].decision,'reject');
 await kp.locator('#reviewer').selectOption('Kyle');await loaded(kp);await kp.locator('details summary').tap();
 await kp.locator('#importFile').setInputFiles(file);
 await kp.waitForFunction(()=>document.querySelector('#notice').textContent.includes('Merged 1 new'));
 await kp.locator('#filter').selectOption('disagree');await loaded(kp);assert.equal(await asset(kp),first);
 assert.match(await kp.locator('#ownVote').textContent(),/Kyle: Keep/);assert.match(await kp.locator('#otherVote').textContent(),/Cody: Reject/);
 await kp.screenshot({path:'map-asset-review-qa/iphone13-disagreement.png'});
 const [csv]=await Promise.all([kp.waitForEvent('download'),kp.locator('#exportCsv').click()]);
 const csvBody=await readFile(await csv.path(),'utf8');assert.match(csvBody,/"keep".*"reject".*"disagree"/);
 await kp.locator('#filter').selectOption('all');await kp.locator('#category').selectOption('Animated scenery');await loaded(kp);
 assert.ok(await kp.locator('#frameControls').isVisible());const oldFrame=await asset(kp);await tap(kp,'#nextFrame');await kp.waitForFunction(path=>document.querySelector('#assetPath').textContent!==path,oldFrame);await loaded(kp);assert.notEqual(await asset(kp),oldFrame);
 await kp.screenshot({path:'map-asset-review-qa/iphone13-animation.png'});
 revisedPath=first;await kp.reload();await loaded(kp);
 assert.equal(await kp.locator('#reviewed').textContent(),'0');
 await kp.locator('#filter').selectOption('changed');await loaded(kp);
 assert.equal(await asset(kp),first);assert.match(await kp.locator('#ownVote').textContent(),/Changed since review/);
 assert.match(await kp.locator('#otherVote').textContent(),/Changed since review/);
 await kp.locator('#keep').tap();await kp.waitForFunction(()=>document.querySelector('#reviewed').textContent==='1');
 let after=await readSaved(kp);assert.equal(after.archived.Kyle[first].length,1);assert.notEqual(after.archived.Kyle[first][0].revision,after.votes.Kyle[first].revision);
 // A first-generation path-only vote is retained, visibly unverified, and never counts as current.
 await dp.evaluate(([key,path])=>localStorage.setItem(key,JSON.stringify({version:1,reviewer:'Cody',votes:{Cody:{[path]:{decision:'reject',updatedAt:'2026-12-07T01:00:00.000Z'}}}})),[saveKey,first]);
 await dp.reload();await loaded(dp);assert.equal(await dp.locator('#reviewed').textContent(),'0');
 await dp.locator('#filter').selectOption('changed');await loaded(dp);assert.match(await dp.locator('#ownVote').textContent(),/Old vote/);
 await k.close();await d.close();assert.deepEqual(errors,[]);
 console.log('Map Asset Review mobile browser checks passed on iPhone 13 and Pixel 5.');
} catch(err){if(debugPage){try{await debugPage.screenshot({path:'map-asset-review-qa/iphone13-failure.png'});console.log('Review UI state:',await debugPage.locator('main').innerText());console.log('Saved votes:',JSON.stringify(await readSaved(debugPage)));console.log('UI input events:',JSON.stringify(await debugPage.evaluate(()=>window.reviewEvents)));}catch{}}throw err;} finally {await browser.close();server.close();}
