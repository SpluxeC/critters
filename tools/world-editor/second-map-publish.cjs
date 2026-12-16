'use strict';
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{stage}=require('./second-map-stage.cjs'),{original,originalSha}=require('./second-map-source.cjs'),{browserSession}=require('./compile-draft.cjs'),W=require('../../hoshino-world-edits.js'),S=require('../../hoshino-second-map.js');
const root=path.resolve(__dirname,'../..'),sha=b=>crypto.createHash('sha256').update(b).digest('hex'),manifestPath=path.join(root,W.MANIFEST),relative='data/world-edits/second-map/release.txt';
(async()=>{
 const out=path.resolve(process.argv[2]);if(!out)throw Error('Specify staging path');
 const raw=original(),draft=JSON.parse(raw),old=fs.readFileSync(manifestPath),m=W.validateManifest(JSON.parse(old));
 if(m.secondMap)throw Error('Second map already active');
 const report=await stage(out);process.exitCode=0; // owner authorized manual playtest of all operations
 const evidence=JSON.parse(fs.readFileSync(path.join(out,'original-evidence.json'))),by=new Map(evidence.baselines.map(b=>[b.x+','+b.y,b]));
 assert.equal(by.size,draft.cells.length);assert.equal(sha(raw),originalSha);
 const cells=draft.cells.map(c=>{const b=by.get(c.x+','+c.y);assert.ok(b);return {...c,...(Object.hasOwn(c,'asset')?{beforeAsset:b.asset??null}:{})};});
 const release=S.validate({format:'critters-second-map-release',version:1,originalSha256:originalSha,cells});
 const packed=Buffer.from(z.deflateSync(Buffer.from(JSON.stringify(release)),{level:9}).toString('base64'));
 const desc={id:'batch-second-map',path:relative,originalSha256:originalSha,bytes:packed.length,sha256:sha(packed)};
 const candidate=Buffer.from(JSON.stringify(W.validateManifest({...m,secondMap:desc}),null,2)+'\n');
 const {chromium}=require('playwright'),browser=await chromium.launch({headless:true});let result;
 try{
  result=await browserSession(browser,root,null,page=>page.evaluate(async()=>{const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY;return api.secondMapReleaseReport();}),null,async page=>{
   await page.route('**/'+W.MANIFEST,route=>route.fulfill({status:200,contentType:'application/json',body:candidate}));
   await page.route('**/'+relative,route=>route.fulfill({status:200,contentType:'text/plain',body:packed}));
  });
 }finally{await browser.close();}
 assert.ok(result,'Second map did not initialize');for(const k of Object.keys(S.expected))assert.equal(result[k],S.expected[k]);assert.equal(result.buildingChecks.length,2);assert.ok(result.buildingChecks.every(b=>b.collisionCells>0));
 fs.writeFileSync(path.join(out,'playtest-report.json'),JSON.stringify({native:result,strictCompiler:report.counts,ownerAuthorized:true},null,2)+'\n');
 assert.ok(old.equals(fs.readFileSync(manifestPath)),'Manifest changed during test');
 const dest=path.join(root,relative);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,packed,{flag:'wx'});fs.writeFileSync(manifestPath,candidate);
 console.log('SECOND_MAP_NATIVE_PLAYTEST_READY '+JSON.stringify({descriptor:desc,counts:S.expected,buildingChecks:result.buildingChecks,warnings:result.warnings.length}));
})().catch(e=>{console.error(e);process.exitCode=1});
