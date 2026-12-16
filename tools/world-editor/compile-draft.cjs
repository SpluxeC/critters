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
const {partitionDraft,compileUnified,ORDER}=require('./unified-compiler.cjs');
const {compileRegional}=require('./regional-compiler.cjs');
const adapters={regional:compileRegional,terrain:compile,decoration:compileAssets,construction:compileConstruction,forest:compileForest,gameplay:compileGameplay,entrance:compileEntrances};
const W=require('./world-audit.js');
const ROOT=path.resolve(__dirname,'../..');
async function browserSession(browser,root,candidateGame,callback,candidateNavigation=null,setup=null){
 const server=createServer(root,0,{candidateGame,candidateNavigation});await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 let context;
 try{
  context=await browser.newContext({viewport:{width:1440,height:900}});const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  if(setup)await setup(page);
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
 if(cells.some(c=>c.structuralProposal||c.terrainProposal||c.objectProposal||c.recoveryProposal))throw Error('Visual layout proposals require native collision and progression adapters before staging');
 const groups=partitionDraft(cells),categories=ORDER.filter(k=>groups[k]),mixed=categories.length>1;
 const traversalMode=!!groups.construction?.some(c=>c.map!=='region'&&['stairs','ledge','raised'].includes(topology.spec(c.asset.assetId)?.family));
 const original=await fs.readFile(path.join(root,'game.js'),'utf8');
 const {chromium}=require('playwright'),browser=await chromium.launch({headless:true});
 let compiled,navigation=null,originalNavigation=null,worldAudit=null;
 try{
  const inspected=await browserSession(browser,root,null,page=>page.evaluate(async ({cells,groups})=>{
   const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY,methods={regional:'regionalCompilePlan',terrain:'terrainCompilePlan',decoration:'assetCompilePlan',forest:'forestCompilePlan',construction:'constructionCompilePlan',gameplay:'gameplayCompilePlan',entrance:'entranceCompilePlan'},plans={};
   for(const [kind,group] of Object.entries(groups))plans[kind]=await api[methods[kind]](group);
   api.setDraft({cells});try{const r=api.validateDraft({cells});if(r.totalErrors||r.checkedWindows!==r.totalWindows||r.totalIssues>r.issues.length||r.issues.some(i=>i.code==='local-disconnection'))throw Error('Native combined draft validation failed');}finally{api.setDraft({cells:[]})}
   return {plans,audit:api.auditNativeWorld()};
  },{cells,groups}));
  const {plans,audit:beforeAudit}=inspected;
  compiled=mixed?compileUnified(original,plans):adapters[categories[0]](original,plans[categories[0]]);
  if(traversalMode){originalNavigation=await fs.readFile(path.join(root,'hoshino-navigation.js'),'utf8');navigation=compileNavigation(originalNavigation)}
  const afterAudit=await browserSession(browser,root,compiled.candidate,page=>page.evaluate(async ({groups})=>{
   const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY;
   const overlays=new Map(Object.entries(groups).filter(([k])=>k!=='terrain').flatMap(([kind,list])=>list.map(c=>[c.x+','+c.y,{kind,c}])));
   for(const [kind,cells] of Object.entries(groups)){
   if(kind==='regional'){await api.verifyCompiledRegional(cells);continue;}
   if(kind==='entrance'){api.verifyCompiledEntrances(cells);continue;}
   if(kind==='gameplay'){api.verifyCompiledGameplay(cells);continue;}
   if(kind==='forest'){await api.verifyCompiledForest(cells);continue;}
   const assetMode=kind==='decoration',constructionMode=kind==='construction';
   if(assetMode&&!constructionMode&&!await api.prepareDraft(cells))throw Error('Cannot inspect candidate decoration');
   for(const c of cells){const s=api.sample(c.x,c.y);if(s?.position.map!==c.map||s.position.x!==c.localX||s.position.y!==c.localY||!constructionMode&&!(kind==='terrain'&&overlays.has(c.x+','+c.y))&&api.collisionWindow(c.x,c.y,1,1)[0]!==false)throw Error('Candidate native coordinate/collision mismatch '+c.x+','+c.y);
    if(constructionMode){const a=api.compiledConstructionAt(c.x,c.y),info=api.constructionInfo(c.x,c.y);if(!a||a.id!==c.asset.id||a.assetId!==c.asset.assetId||a.mask!==info?.mask||api.collisionWindow(c.x,c.y,1,1)[0]!==a.blocking)throw Error('Candidate construction mismatch '+c.x+','+c.y);if(['raised','stairs','ledge'].includes(a.family)){api.verifyCompiledTraversal(c.x,c.y);continue;}const dirs=[[0,-1],[1,0],[0,1],[-1,0]];let tried=0;for(const [dx,dy] of dirs){const x=c.x-dx,y=c.y-dy;if(api.collisionWindow(x,y,1,1)[0]!==false)continue;try{api.startWalk(x,y)}catch(_){continue}try{const r=api.stepWalk(dx,dy);if(r.moved===a.blocking)throw Error('Candidate construction traversal mismatch');tried++}finally{api.stopWalk()}}if(!tried&&a.gate?.endsWith('open'))throw Error('Open gate has no tested approach')}
    else if(assetMode){const b=api.editCell(c.x,c.y),a=b?.asset;if(b?.groundSource!=='compiled-ground'||(a?.assetId||null)!==(c.asset?.assetId||null)||(a?.id||null)!==(c.asset?.id||null)||a&&(a.origin!==c.asset.origin||a.w!==(c.asset.w??25)||a.h!==(c.asset.h??17)))throw Error('Candidate decoration mismatch '+c.x+','+c.y)}
    else if(s.tile!==c.terrain||s.visual!==c.terrain)throw Error('Candidate terrain mismatch '+c.x+','+c.y);
   }
   }
   return api.auditNativeWorld();
  },{groups}),navigation?.candidate||null);
  worldAudit=W.compare(beforeAudit,afterAudit,W.expectedDoorMoves(compiled.operations,categories));
 }finally{await browser.close()}
 if((await baseline(root)).revision!==proof.revision||await fs.readFile(path.join(root,'game.js'),'utf8')!==original)throw Error('Checkout changed during compilation');
 if(navigation&&await fs.readFile(path.join(root,'hoshino-navigation.js'),'utf8')!==originalNavigation)throw Error('Navigation source changed during compilation');
 const report={format:mixed?'critters-unified-candidate':'critters-'+categories[0]+'-candidate',version:1,sourceRevision:proof.revision,sourceSha256:compiled.sourceSha256,candidateSha256:compiled.candidateSha256,operations:compiled.operations,categories,layers:compiled.layers||[],...(navigation?{navigationSourceSha256:navigation.sourceSha256,navigationCandidateSha256:navigation.candidateSha256}:{}),nativeCandidateBrowserVerified:true,worldAudit,productionReady:false};
 await fs.mkdir(destination,{recursive:false});
 try{await fs.writeFile(path.join(destination,'game.js'),compiled.candidate,{flag:'wx'});if(navigation)await fs.writeFile(path.join(destination,'hoshino-navigation.js'),navigation.candidate,{flag:'wx'});await fs.writeFile(path.join(destination,'review.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'})}
 catch(e){await fs.rm(destination,{recursive:true,force:true});throw e}
 return report;
}
if(require.main===module)(async()=>{const [input,output,...rest]=process.argv.slice(2);if(!input||!output||rest.length)throw Error('Usage: node tools/world-editor/compile-draft.cjs reviewed.json /absolute/new/output-folder');const stat=await fs.stat(input);if(stat.size> P.MAX_BYTES*2)throw Error('Review bundle too large');console.log(JSON.stringify(await stage(JSON.parse(await fs.readFile(input,'utf8')),output),null,2))})().catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={stage,browserSession};
