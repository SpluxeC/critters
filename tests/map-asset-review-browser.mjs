// Exercise the actual standalone page through touch and independent phone profiles.
import {chromium,devices} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {HISTORICAL_DESIGNS} from '../map-asset-review-history.mjs';
import {resolve,extname,sep} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
let revisedPath=null;
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.png':'image/png','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{
 try{
  const relative=decodeURIComponent(new URL(req.url,'http://localhost').pathname.slice(1)),path=resolve(root,relative);
  if(!path.startsWith(root.endsWith(sep)?root:root+sep)){res.writeHead(404).end();return;}
  let body=await readFile(path);if(relative===revisedPath)body=Buffer.concat([body,Buffer.from([0,1,2])]);
  res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream'}).end(body);
 }catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/map-asset-review.html';
const browser=await chromium.launch({headless:true});
let debugPage;
const errors=[],saveKey='critters-map-asset-review-v1',sessions=new WeakMap();
await mkdir('map-asset-review-qa',{recursive:true});
const saved=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),saveKey);
const loaded=page=>page.waitForFunction(()=>document.querySelector('#save')?.disabled===false);
const asset=page=>page.locator('#assetPath').textContent();
const reviewed=async(page,n)=>page.waitForFunction(n=>document.querySelector('#reviewed').textContent===String(n),n);
const pressed=(page,i)=>page.locator('#pick-'+i).getAttribute('aria-pressed');
const ctx=async profile=>{
 const c=await browser.newContext({...devices[profile],acceptDownloads:true});
 const p=await c.newPage();p.on('pageerror',err=>errors.push(err.message));p.on('response',r=>{if(r.status()>=400&&/\.(mjs|js|png|svg)(\?|$)/.test(r.url()))errors.push('HTTP '+r.status()+' '+r.url())});
 await p.goto(url);await loaded(p);return {c,p};
};
async function touchSession(page){if(!sessions.has(page))sessions.set(page,await page.context().newCDPSession(page));return sessions.get(page);}
async function tap(page,selector){
 const el=page.locator(selector);await el.scrollIntoViewIfNeeded();const box=await el.boundingBox();const touch=await touchSession(page);
 await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:Math.round(box.x+box.width/2),y:Math.round(box.y+box.height/2),id:1}]});
 await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
}
try{
 const {c:k,p:kp}=await ctx('iPhone 13');debugPage=kp;
 assert.equal(await kp.locator('#reviewer').inputValue(),'Kyle');await reviewed(kp,0);
 assert.ok(Number((await kp.locator('#remaining').textContent()).replace(/\D/g,''))>1000);
 const first=await asset(kp);assert.match(await kp.locator('#cardTitle').textContent(),/Brick Path/i);assert.match(await kp.locator('#location').textContent(),/Terrain & paths/);
 assert.equal(await kp.locator('#optionGrid .option').count(),4);
 const rect=await kp.locator('#save').boundingBox();assert.ok(rect.y+rect.height<=kp.viewportSize().height,'save should fit portrait phone; y='+rect.y+' h='+rect.height);
 for(let i=0;i<4;i++){assert.ok(await kp.locator('#optionImg-'+i).isVisible());assert.match(await kp.locator('#optionImg-'+i).getAttribute('src'),/^blob:/);
 const fit=await kp.locator('#optionImg-'+i).evaluate(img=>{const p=img.parentElement.getBoundingClientRect(),r=img.getBoundingClientRect();return r.top>=p.top&&r.bottom<=p.bottom+.5&&r.left>=p.left&&r.right<=p.right+.5&&getComputedStyle(img).objectFit==='contain';});assert.ok(fit,'preview must fit entirely inside the image panel');}
 await kp.screenshot({path:'map-asset-review-qa/iphone13-fresh.png'});
 // A uses untouched bytes; B-D are distinct generated studies for the first source.
 assert.match(await kp.locator('#optionType-0').textContent(),/Current game art/);
 assert.match(await kp.locator('#optionType-1').textContent(),/Generated design study/);
 const [original]=await Promise.all([kp.waitForEvent('download'),kp.locator('#optionDownload-0').tap()]);
 assert.deepEqual(await readFile(await original.path()),await readFile(resolve(root,first)));
 await tap(kp,'#pick-0');assert.equal(await pressed(kp,0),'true');
 await tap(kp,'#pick-2');assert.equal(await pressed(kp,2),'true');
 await tap(kp,'#pick-1');assert.equal(await pressed(kp,1),'true');await tap(kp,'#pick-1');assert.equal(await pressed(kp,1),'false');
 assert.match(await kp.locator('#save').textContent(),/Save 2/);
 // Candidate download is the exact displayed generated blob.
 const [candidate]=await Promise.all([kp.waitForEvent('download'),kp.locator('#optionDownload-2').tap()]);
 const downloaded=await readFile(await candidate.path());assert.ok(downloaded.length>0);assert.match(candidate.suggestedFilename(),/-option-C\.(png|svg)$/);
 await kp.screenshot({path:'map-asset-review-qa/iphone13-multi-pick.png'});
 await tap(kp,'#save');await reviewed(kp,1);await loaded(kp);
 assert.deepEqual((await saved(kp)).votes.Kyle[first].selected,[0,2]);
 const second=await asset(kp);assert.notEqual(first,second);
 for(let i=0;i<4;i++)await tap(kp,'#pick-'+i);
 assert.match(await kp.locator('#save').textContent(),/Save 4/);
 await tap(kp,'#save');await reviewed(kp,2);await loaded(kp);
 assert.deepEqual((await saved(kp)).votes.Kyle[second].selected,[0,1,2,3]);
 await tap(kp,'#undo');await reviewed(kp,1);await loaded(kp);assert.equal(await asset(kp),second);
 // Zero is a deliberate review, unlike Skip.
 await tap(kp,'#save');await reviewed(kp,2);await loaded(kp);
 assert.deepEqual((await saved(kp)).votes.Kyle[second].selected,[]);assert.match(await kp.locator('#noneCount').textContent(),/1 none/);
 await tap(kp,'#undo');await reviewed(kp,1);await loaded(kp);assert.equal(await asset(kp),second);assert.equal((await saved(kp)).votes.Kyle[second],undefined);
 await tap(kp,'#skip');await loaded(kp);assert.notEqual(await asset(kp),second);
 await kp.reload();await loaded(kp);await reviewed(kp,1);
 const ballot=(await saved(kp)).votes.Kyle[first];assert.deepEqual(ballot.selected,[0,2]);assert.match(ballot.sourceRevision,/^[a-f0-9]{64}$/);assert.match(ballot.revision,/^[a-f0-9]{64}$/);
 await kp.locator('#reviewer').selectOption('Cody');await loaded(kp);await reviewed(kp,0);
 // Cody's independent Pixel session, not same-browser profile.
 const {c:d,p:dp}=await ctx('Pixel 5');await dp.locator('#reviewer').selectOption('Cody');await loaded(dp);assert.equal(await asset(dp),first);
 await dp.locator('#pick-0').tap();await dp.locator('#pick-1').tap();await dp.locator('#save').tap();await reviewed(dp,1);await loaded(dp);
 assert.deepEqual((await saved(dp)).votes.Cody[first].selected,[0,1]);
 assert.equal(await asset(dp),second);
 for(let i=0;i<4;i++)await dp.locator('#pick-'+i).tap();
 await dp.locator('#save').tap();await reviewed(dp,2);await loaded(dp);
 assert.deepEqual((await saved(dp)).votes.Cody[second].selected,[0,1,2,3]);
 await dp.locator('details summary').tap();const [download]=await Promise.all([dp.waitForEvent('download'),dp.locator('#exportJson').tap()]);
 const file=await download.path(),content=JSON.parse(await readFile(file,'utf8'));assert.equal(content.version,3);assert.deepEqual(content.votes.Cody[first].selected,[0,1]);assert.deepEqual(content.votes.Cody[second].selected,[0,1,2,3]);
 await kp.locator('#reviewer').selectOption('Kyle');await loaded(kp);await kp.locator('details summary').tap();
 await kp.locator('#importFile').setInputFiles(file);await kp.waitForFunction(()=>document.querySelector('#notice').textContent.includes('Merged 2 new'));
 assert.deepEqual((await saved(kp)).votes.Cody[second].selected,[0,1,2,3]);
 await kp.locator('#filter').selectOption('disagree');await loaded(kp);assert.equal(await asset(kp),first);
 assert.match(await kp.locator('#ownVote').textContent(),/Kyle: A, C/);assert.match(await kp.locator('#otherVote').textContent(),/Cody: A, B/);
 assert.match(await kp.locator('#optionVotes-0').textContent(),/Kyle: Yes · Cody: Yes/);
 assert.match(await kp.locator('#optionVotes-1').textContent(),/Kyle: No · Cody: Yes/);
 assert.match(await kp.locator('#optionVotes-2').textContent(),/Kyle: Yes · Cody: No/);
 assert.match(await kp.locator('#optionVotes-3').textContent(),/Kyle: No · Cody: No/);
 assert.equal(await pressed(kp,0),'true');assert.equal(await pressed(kp,2),'true');
 await kp.screenshot({path:'map-asset-review-qa/iphone13-disagreement.png'});
 const [csv]=await Promise.all([kp.waitForEvent('download'),kp.locator('#exportCsv').click()]);
 assert.match(await readFile(await csv.path(),'utf8'),/"A\+C".*"A\+B".*"disagree"/);
 await kp.locator('#filter').selectOption('all');await kp.locator('#category').selectOption('Animated scenery');await loaded(kp);
 assert.ok(await kp.locator('#frameControls').isVisible());const oldFrame=await asset(kp);
 const previousSrc=await kp.locator('#optionImg-1').getAttribute('src');
 await tap(kp,'#nextFrame');await kp.waitForFunction(path=>document.querySelector('#assetPath').textContent!==path,oldFrame);await loaded(kp);
 assert.notEqual(await kp.locator('#optionImg-1').getAttribute('src'),previousSrc);
 await kp.screenshot({path:'map-asset-review-qa/iphone13-animation.png'});
 // A history-backed card must show the repository's earlier design at matching native size.
 await kp.locator('#category').selectOption('Buildings');await loaded(kp);
 const oldDesign=await asset(kp);assert.equal(oldDesign,'assets/barn-blue.png');
 assert.match(await kp.locator('#optionName-1').textContent(),/Earlier game design/);
 assert.match(await kp.locator('#optionType-1').textContent(),/Previous map art/);
 for(let i=0;i<4;i++){const fit=await kp.locator('#optionImg-'+i).evaluate(img=>{const p=img.parentElement.getBoundingClientRect(),r=img.getBoundingClientRect();return r.top>=p.top&&r.bottom<=p.bottom+.5&&r.left>=p.left&&r.right<=p.right+.5;});assert.ok(fit,'historical/large art must fit entirely inside the panel');}
 const [historyDownload]=await Promise.all([kp.waitForEvent('download'),kp.locator('#optionDownload-1').tap()]);
 const historic=await readFile(await historyDownload.path());
 const gitSha=createHash('sha1').update('blob '+historic.length+'\0').update(historic).digest('hex');
 assert.equal(gitSha,HISTORICAL_DESIGNS[oldDesign].sha);
 await kp.screenshot({path:'map-asset-review-qa/iphone13-historical.png'});
 await kp.locator('#category').selectOption('New original artwork');await loaded(kp);
 assert.match(await kp.locator('#optionName-2').textContent(),/New original artwork/);
 assert.match(await kp.locator('#optionType-2').textContent(),/New original artwork/);
 await kp.screenshot({path:'map-asset-review-qa/iphone13-original-art.png'});
 // Byte revision update requeues both ballots and never silently treats unequal options as consensus.
 revisedPath=first;await kp.reload();await loaded(kp);await reviewed(kp,0);
 await kp.locator('#filter').selectOption('changed');await loaded(kp);assert.equal(await asset(kp),first);
 assert.match(await kp.locator('#ownVote').textContent(),/Changed since review/);assert.match(await kp.locator('#otherVote').textContent(),/Changed since review/);
 await kp.locator('#pick-3').tap();await kp.locator('#save').tap();await reviewed(kp,1);
 const after=await saved(kp);assert.equal(after.archived.Kyle[first].length,1);assert.notEqual(after.archived.Kyle[first][0].revision,after.votes.Kyle[first].revision);
 // Version-2 path+content binary vote remains history and cannot masquerade as a 4-way ballot.
 await dp.evaluate(([key,path])=>localStorage.setItem(key,JSON.stringify({version:2,reviewer:'Cody',votes:{Cody:{[path]:{decision:'reject',revision:'a'.repeat(64),updatedAt:'2026-12-07T01:00:00.000Z'}}}})),[saveKey,first]);
 await dp.reload();await loaded(dp);await reviewed(dp,0);await dp.locator('#filter').selectOption('changed');await loaded(dp);
 assert.match(await dp.locator('#ownVote').textContent(),/Old binary vote/);
 await dp.locator('#pick-1').tap();await dp.locator('#save').tap();await reviewed(dp,1);
 assert.equal((await saved(dp)).archived.Cody[first][0].decision,'reject');
 await k.close();await d.close();assert.deepEqual(errors,[]);
 console.log('Four-option mobile review QA passed on iPhone 13 and Pixel 5.');
}catch(err){if(debugPage){try{await debugPage.screenshot({path:'map-asset-review-qa/iphone13-failure.png'});console.log('Review UI state:',await debugPage.locator('main').innerText());console.log('Saved:',JSON.stringify(await saved(debugPage)));}catch{}}throw err;}finally{await browser.close();server.close();}
