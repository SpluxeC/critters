import {chromium,devices} from 'playwright';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const root=fileURLToPath(new URL('../',import.meta.url)),mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.png':'image/png','.svg':'image/svg+xml','.json':'application/json'};
const server=createServer(async(req,res)=>{try{
 const p=resolve(root,decodeURIComponent(new URL(req.url,'http://localhost').pathname.slice(1)));
 if(!p.startsWith(root.endsWith(sep)?root:root+sep))throw Error();
 const b=await readFile(p);res.writeHead(200,{'Content-Type':mime[extname(p)]||'application/octet-stream'}).end(b);
}catch{res.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true});const errors=[];let page;
await mkdir('overworld-review-qa',{recursive:true});
async function session(profile){const ctx=await browser.newContext({...devices[profile],acceptDownloads:true});const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400&&/\.(mjs|js|png|svg|json)(\?|$)/.test(r.url()))errors.push(r.status()+' '+r.url())});return {ctx,p};}
async function ready(p){await p.waitForFunction(()=>document.querySelector('#choose-0')&&!document.querySelector('#choose-0').disabled&&document.querySelector('#loading').hidden);assert.equal(await p.locator('.design').count(),3);}
async function verifyCanvases(p){const data=await p.locator('.preview canvas').evaluateAll(cs=>cs.map(c=>({w:c.width,h:c.height,url:c.toDataURL(),alpha:c.getContext('2d').getImageData(Math.floor(c.width/2),Math.floor(c.height/2),1,1).data[3]})));
 assert(data.every(c=>c.w>200&&c.h>200&&c.alpha>0));assert.equal(new Set(data.map(c=>c.url)).size,3);
}
try{
 const a=await session('iPhone 13');page=a.p;
 await page.goto(url+'/map-asset-review.html');await page.waitForFunction(()=>document.querySelector('#save')&&!document.querySelector('#save').disabled);
 await page.locator('nav a[href="map-overworld-review.html"]').tap();await page.waitForURL('**/map-overworld-review.html');await ready(page);await verifyCanvases(page);
 assert.equal(await page.locator('#areaName').textContent(),'Starting Village');assert.match(await page.locator('#areaMeta').textContent(),/Full authored area/);
 assert.equal(await page.locator('#area option').count(),89);
 await page.screenshot({path:'overworld-review-qa/iphone-town.png',fullPage:true});
 await page.locator('#choose-1').tap();assert.equal(await page.locator('#choose-1').getAttribute('aria-pressed'),'true');
 await page.locator('#saveChoice').tap();assert.match(await page.locator('#ballots').textContent(),/Kyle: Garden/);
 const [planDownload]=await Promise.all([page.waitForEvent('download'),page.locator('#layout-1').tap()]);
 const plan=JSON.parse(await readFile(await planDownload.path(),'utf8'));assert.equal(plan.areaName,'Starting Village');assert.equal(plan.style.id,'garden');assert.equal(plan.placements.filter(x=>x.kind==='building').length,5);assert.deepEqual(plan.acceptedBy,['Kyle']);assert(plan.protectedCells.length>0);assert(plan.placements.flatMap(x=>[x,...(x.components||[])]).some(x=>x.reviewArt?.includes('original-dec7')));assert.match(plan.reviewRevision,/^[a-f0-9]{64}$/);
 await page.locator('.preview').first().tap();assert(await page.locator('#zoomDialog').isVisible());await page.locator('#zoomIn').tap();await page.locator('#zoomClose').tap();
 await page.locator('#showLabels').check();await page.screenshot({path:'overworld-review-qa/iphone-town-labels.png',fullPage:true});
 await page.reload();await ready(page);assert.match(await page.locator('#ballots').textContent(),/Kyle: Garden/);assert.equal(await page.locator('#choose-1').getAttribute('aria-pressed'),'true');
 const b=await session('Pixel 5');const peer=b.p;await peer.goto(url+'/map-overworld-review.html');await ready(peer);
 await peer.locator('#reviewer').selectOption('Cody');await peer.locator('#choose-2').tap();await peer.locator('#saveChoice').tap();assert.match(await peer.locator('#ballots').textContent(),/Cody: Heritage/);
 await peer.locator('details summary').tap();const [review]=await Promise.all([peer.waitForEvent('download'),peer.locator('#exportVotes').tap()]);
 await page.locator('details summary').tap();await page.locator('#importFile').setInputFiles(await review.path());await page.waitForFunction(()=>document.querySelector('#ballots').textContent.includes('Cody: Heritage'));
 await page.locator('#category').selectOption('Woods & ruins');await ready(page);assert.match(await page.locator('#areaName').textContent(),/Forgotten Ruins/);await verifyCanvases(page);await page.screenshot({path:'overworld-review-qa/iphone-woods.png',fullPage:true});
 await page.locator('#category').selectOption('Caves');await ready(page);assert.match(await page.locator('#areaName').textContent(),/Cave/i);await verifyCanvases(page);await page.screenshot({path:'overworld-review-qa/iphone-cave.png',fullPage:true});
 await page.locator('#category').selectOption('Grass & land routes');await ready(page);await verifyCanvases(page);assert.match(await page.locator('#areaMeta').textContent(),/regional route corridor/);await page.screenshot({path:'overworld-review-qa/iphone-route.png',fullPage:true});
 await page.locator('nav a[href="map-asset-review.html"]').tap();await page.waitForURL('**/map-asset-review.html');await page.waitForFunction(()=>document.querySelector('#save')&&!document.querySelector('#save').disabled);assert.equal(await page.locator('#optionGrid .option').count(),4);
 await a.ctx.close();await b.ctx.close();assert.deepEqual(errors,[]);console.log('Overworld review tabs, full previews, zoom, layout export and independent mobile profiles passed.');
}catch(err){if(page){try{await page.screenshot({path:'overworld-review-qa/failure.png',fullPage:true});console.log(await page.locator('main').innerText());}catch{}}throw err}finally{await browser.close();server.close()}
