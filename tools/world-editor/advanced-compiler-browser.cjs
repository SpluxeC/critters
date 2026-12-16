'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{chromium}=require('playwright'),{browserSession}=require('./compile-draft.cjs'),{baseline}=require('./server.cjs'),C=require('./advanced-compiler.cjs');
const root=path.resolve(__dirname,'../..');
(async()=>{const temp=await fs.mkdtemp(path.join(os.tmpdir(),'critters-advanced-qa-'));let browser;try{
 browser=await chromium.launch({headless:true});const proof=await baseline(root);
 const ops=await browserSession(browser,root,null,page=>page.evaluate(async()=>{
  const api=await document.getElementById('runtime').contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY,map='0d5f6b6d-ae76-4f69-9a67-6d8bf2424a31',m=api.detail(map),actor=api.entities(map).actors.find(a=>a.type==='resident');let tile=null;
  outer:for(let y=2;y<m.h-2;y++)for(let x=2;x<m.w-2;x++){const p=api.project({map,x,y}),v=p&&api.advancedCollision(p.x,p.y);if(v&&api.collisionWindow(p.x,p.y,1,1)[0]&&m.terrain[y*m.w+x]!=='water'){tile=v;break outer;}}
  if(!tile||!actor)throw Error('No native collision/NPC fixture');
  return [{type:'collision',map:tile.map,x:tile.x,y:tile.y,mode:'open'},{type:'npc',map,id:actor.id,facing:'E',routine:'stationary',patrol:[]}];
 }));
 await browser.close();browser=null;const input=path.join(temp,'draft.json');await fs.writeFile(input,JSON.stringify({format:'critters-advanced-world-draft',version:1,base:proof.manifest,operations:ops}));
 const result=await C.prepare(input,'advanced-browser-qa');assert.equal(result.report.operations,2);assert.equal(result.report.nativeBrowserVerified,true);console.log('Advanced native browser candidate verified',JSON.stringify(result.report));
 }finally{if(browser)await browser.close();await fs.rm(temp,{recursive:true,force:true});}})().catch(e=>{console.error(e);process.exitCode=1});
