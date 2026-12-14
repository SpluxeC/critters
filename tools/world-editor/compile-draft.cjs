'use strict';
// Usage: node tools/world-editor/compile-draft.cjs reviewed.json /absolute/new/output-folder
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {createServer,baseline}=require('./server.cjs'),P=require('./persistence.js'),{compile}=require('./terrain-compiler.cjs');
const {compileAssets}=require('./asset-compiler.cjs');
const {compileConstruction}=require('./construction-compiler.cjs'),topology=require('./construction.js');
const {compileNavigation}=require('./traversal-compiler.cjs');
const {compileForest}=require('./forest-compiler.cjs');
const {compileGameplay}=require('./gameplay-compiler.cjs');
const {compileEntrances}=require('./entrance-compiler.cjs');
const ROOT=path.resolve(__dirname,'../..');
async function browserSession(browser,root,candidateGame,callback,candidateNavigation=null){
 const server=createServer(root,0,{candidateGame,candidateNavigation});await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 let context;
 try{
  context=await browser.newContext({viewport:{width:1440,height:900}});const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!document.getElementById('export').disabled,{},{timeout:120000});
  const result=await callback(page);
  assert.deepEqual(errors,[]);assert.equal(await page.evaluate(()=>localStorage.getItem('critters-v1')),null);
  return result;
 }finally{try{if(context)await context.close()}finally{await new Promise(resolve=>server.close(resolve))}}
}
async function stage(bundle,output,root=ROOT){
 if(bundle?.format!=='critters-hoshino-reviewed-local-draft'||bundle.version!==1||bundle.productionReady!==false||bundle.review?.errors!==0||bundle.review.checkedWindows!==bundle.review.totalWindows)throw Error('Use a complete reviewed local draft');
 const realRoot=await fs.realpath(root),parent=await fs.realpath(path.dirname(path.resolve(output))),destination=path.join(parent,path.basename(path.resolve(output)));
 if(destination===realRoot||destination.startsWith(realRoot+path.sep))throw Error('Output must be outside the game checkout');
 try{await fs.lstat(destination);throw Error('Output folder already exists')}catch(e){if(e.code!=='ENOENT')throw e}
 const proof=await baseline(root),cells=P.validate(bundle.draft,proof,proof.region.w*proof.region.scale,proof.region.h*proof.region.scale);
 const gameplayMode=cells.length>0&&cells.every(c=>c.gameplay&&!Object.hasOwn(c,'asset')&&!Object.hasOwn(c,'terrain'));
 const entranceMode=gameplayMode&&cells.every(c=>c.gameplay?.entity?.kind==='entrance');
 const assetMode=cells.length>0&&cells.every(c=>Object.hasOwn(c,'asset')&&!Object.hasOwn(c,'terrain')&&!Object.hasOwn(c,'gameplay'));
 const forestMode=assetMode&&cells.every(c=>c.asset?.assetId?.startsWith('forest:'));
 const constructionMode=assetMode&&cells.every(c=>c.asset&&topology.spec(c.asset.assetId));
 const traversalMode=constructionMode&&cells.some(c=>['stairs','ledge','raised'].includes(topology.spec(c.asset.assetId)?.family));
 const terrainMode=cells.length>0&&cells.every(c=>Object.hasOwn(c,'terrain')&&!Object.hasOwn(c,'asset')&&!Object.hasOwn(c,'gameplay'));
 if(!assetMode&&!terrainMode&&!gameplayMode)throw Error('Use separate terrain, decoration, construction, forest or gameplay reviewed drafts');
 const original=await fs.readFile(path.join(root,'game.js'),'utf8');
 const {chromium}=require('playwright'),browser=await chromium.launch({headless:true});
 let compiled,navigation=null,originalNavigation=null;
 try{
  const operations=await browserSession(browser,root,null,page=>page.evaluate(async ({cells,assetMode,constructionMode,forestMode,gameplayMode,entranceMode})=>{
   const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY;
   const plan=await (entranceMode?api.entranceCompilePlan(cells):gameplayMode?api.gameplayCompilePlan(cells):forestMode?api.forestCompilePlan(cells):constructionMode?api.constructionCompilePlan(cells):assetMode?api.assetCompilePlan(cells):api.terrainCompilePlan(cells));
   api.setDraft({cells});try{const r=api.validateDraft({cells});if(r.totalErrors||r.checkedWindows!==r.totalWindows||(constructionMode||forestMode||gameplayMode)&&r.totalIssues>r.issues.length||(constructionMode||forestMode||gameplayMode)&&r.issues.some(i=>i.code==='local-disconnection'))throw Error('Native draft validation failed');return plan}finally{api.setDraft({cells:[]})}
  },{cells,assetMode,constructionMode,forestMode,gameplayMode,entranceMode}));
  compiled=(entranceMode?compileEntrances:gameplayMode?compileGameplay:forestMode?compileForest:constructionMode?compileConstruction:assetMode?compileAssets:compile)(original,operations);
  if(traversalMode){originalNavigation=await fs.readFile(path.join(root,'hoshino-navigation.js'),'utf8');navigation=compileNavigation(originalNavigation)}
  await browserSession(browser,root,compiled.candidate,page=>page.evaluate(async ({cells,assetMode,constructionMode,forestMode,gameplayMode,entranceMode})=>{
   const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY;
   if(entranceMode){api.verifyCompiledEntrances(cells);return;}
   if(gameplayMode){api.verifyCompiledGameplay(cells);return;}
   if(forestMode){await api.verifyCompiledForest(cells);return;}
   if(assetMode&&!constructionMode&&!await api.prepareDraft(cells))throw Error('Cannot inspect candidate decoration');
   for(const c of cells){const s=api.sample(c.x,c.y);if(s?.position.map!==c.map||s.position.x!==c.localX||s.position.y!==c.localY||!constructionMode&&api.collisionWindow(c.x,c.y,1,1)[0]!==false)throw Error('Candidate native coordinate/collision mismatch '+c.x+','+c.y);
    if(constructionMode){const a=api.compiledConstructionAt(c.x,c.y),info=api.constructionInfo(c.x,c.y);if(!a||a.id!==c.asset.id||a.assetId!==c.asset.assetId||a.mask!==info?.mask||api.collisionWindow(c.x,c.y,1,1)[0]!==a.blocking)throw Error('Candidate construction mismatch '+c.x+','+c.y);if(['raised','stairs','ledge'].includes(a.family)){api.verifyCompiledTraversal(c.x,c.y);continue;}const dirs=[[0,-1],[1,0],[0,1],[-1,0]];let tried=0;for(const [dx,dy] of dirs){const x=c.x-dx,y=c.y-dy;if(api.collisionWindow(x,y,1,1)[0]!==false)continue;try{api.startWalk(x,y)}catch(_){continue}try{const r=api.stepWalk(dx,dy);if(r.moved===a.blocking)throw Error('Candidate construction traversal mismatch');tried++}finally{api.stopWalk()}}if(!tried&&a.gate?.endsWith('open'))throw Error('Open gate has no tested approach')}
    else if(assetMode){const b=api.editCell(c.x,c.y),a=b?.asset;if(b?.groundSource!=='compiled-ground'||(a?.assetId||null)!==(c.asset?.assetId||null)||(a?.id||null)!==(c.asset?.id||null)||a&&(a.origin!==c.asset.origin||a.w!==(c.asset.w??25)||a.h!==(c.asset.h??17)))throw Error('Candidate decoration mismatch '+c.x+','+c.y)}
    else if(s.tile!==c.terrain||s.visual!==c.terrain)throw Error('Candidate terrain mismatch '+c.x+','+c.y);
   }
  },{cells,assetMode,constructionMode,forestMode,gameplayMode,entranceMode}),navigation?.candidate||null);
 }finally{await browser.close()}
 if((await baseline(root)).revision!==proof.revision||await fs.readFile(path.join(root,'game.js'),'utf8')!==original)throw Error('Checkout changed during compilation');
 if(navigation&&await fs.readFile(path.join(root,'hoshino-navigation.js'),'utf8')!==originalNavigation)throw Error('Navigation source changed during compilation');
 const report={format:entranceMode?'critters-entrance-candidate':gameplayMode?'critters-gameplay-candidate':forestMode?'critters-forest-candidate':constructionMode?'critters-construction-candidate':assetMode?'critters-decoration-candidate':'critters-terrain-candidate',version:1,sourceRevision:proof.revision,sourceSha256:compiled.sourceSha256,candidateSha256:compiled.candidateSha256,operations:compiled.operations,...(navigation?{navigationSourceSha256:navigation.sourceSha256,navigationCandidateSha256:navigation.candidateSha256}:{}),nativeCandidateBrowserVerified:true,productionReady:false};
 await fs.mkdir(destination,{recursive:false});
 try{await fs.writeFile(path.join(destination,'game.js'),compiled.candidate,{flag:'wx'});if(navigation)await fs.writeFile(path.join(destination,'hoshino-navigation.js'),navigation.candidate,{flag:'wx'});await fs.writeFile(path.join(destination,'review.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'})}
 catch(e){await fs.rm(destination,{recursive:true,force:true});throw e}
 return report;
}
if(require.main===module)(async()=>{const [input,output,...rest]=process.argv.slice(2);if(!input||!output||rest.length)throw Error('Usage: node tools/world-editor/compile-draft.cjs reviewed.json /absolute/new/output-folder');const stat=await fs.stat(input);if(stat.size> P.MAX_BYTES*2)throw Error('Review bundle too large');console.log(JSON.stringify(await stage(JSON.parse(await fs.readFile(input,'utf8')),output),null,2))})().catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={stage};
