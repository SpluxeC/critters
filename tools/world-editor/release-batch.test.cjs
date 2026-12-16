'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto'),W=require('../../hoshino-world-edits.js'),B=require('./batch-compiler.cjs'),R=require('./release-batch.cjs');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function fixture(fn){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'critters-release-test-')),root=path.join(dir,'repo'),out=path.join(dir,'stage');
 function put(rel,value){const p=path.join(root,rel);fs.mkdirSync(path.dirname(p),{recursive:true});const b=Buffer.from(JSON.stringify(value)+'\n');fs.writeFileSync(p,b);return {path:rel,bytes:b.length,sha256:sha(b)}}
 try{
  const world=put('data/hoshino-world-design-09.critters.json',{region:{w:8,h:8},tileScale:25}),connections=put('data/hoshino-world-connectors.json',{});put(W.MANIFEST,{format:W.FORMAT,version:1,batches:[]});put('assets/hoshino-decoration/catalog.json',{entries:[{id:'flower-cluster'}]});
  const c={x:10,y:10,map:'region',localX:10,localY:10},draft={format:'critters-hoshino-editor-draft',version:2,sourceRevision:'fixture',base:[world,connections],cells:[{...c,asset:{id:'draft:1',assetId:'decor:flower-cluster',origin:'draft'}}]},ev={format:'critters-native-scenery-evidence',version:1,draft,baselines:[{...c,terrain:'grass',asset:null,inspected:true,safe:true}],assets:[{id:'decor:flower-cluster',placeable:true}]};
  const draftFile=path.join(dir,'draft.json'),evidenceFile=path.join(dir,'evidence.json');fs.writeFileSync(draftFile,JSON.stringify(draft));fs.writeFileSync(evidenceFile,JSON.stringify(ev));
  const report=B.stage({root,output:out,draftFile,evidenceFile,batchId:'batch-a'});assert.equal(report.readyForCandidate,true);
  fn({root,out,report,put});
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
test('candidate is independently rebuilt from exact original draft, evidence and manifest',()=>fixture(({root,out})=>{const c=R.checkStage(root,out);assert.equal(c.counts.compiled,1);assert.equal(c.batch.scenery[0].after.id,'published:batch-a:draft:1')}));
test('tampered ledger, evidence or candidate bytes fail closed',()=>fixture(({root,out})=>{
 const p=path.join(out,'report.json'),before=fs.readFileSync(p);const r=JSON.parse(before);r.counts.compiled=2;fs.writeFileSync(p,JSON.stringify(r));assert.throws(()=>R.checkStage(root,out));fs.writeFileSync(p,before);
 const b=path.join(out,'data/world-edits/batches/batch-a.json'),bytes=fs.readFileSync(b);fs.appendFileSync(b,' ');assert.throws(()=>R.checkStage(root,out));fs.writeFileSync(b,bytes);
 fs.rmSync(path.join(out,'original-evidence.json'));assert.throws(()=>R.checkStage(root,out));
}));
test('active manifest drift cannot be released; rollback removes only last descriptor',()=>fixture(({root,out})=>{
 const c=R.checkStage(root,out);fs.mkdirSync(path.join(root,'data/world-edits/batches'),{recursive:true});fs.copyFileSync(path.join(out,c.descriptor.path),path.join(root,c.descriptor.path));fs.copyFileSync(path.join(out,W.MANIFEST),path.join(root,W.MANIFEST));
 assert.throws(()=>R.checkStage(root,out));assert.throws(()=>R.checkRollback(root,'batch-other'));const rollback=R.checkRollback(root,'batch-a');assert.deepEqual(JSON.parse(rollback.manifestBytes).batches,[]);assert.ok(fs.existsSync(path.join(root,rollback.archivedBatch)));
}));
