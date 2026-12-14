'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),A=require('./apply-candidate.cjs'),S=require('./save-recovery.cjs');
const revision='a'.repeat(64),proof={revision},oldGame='const game=1;\n',newGame='const game=2;\n',oldNav='const nav=1;\n',newNav='const nav=2;\n';
async function fixture(fn){
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'critters-apply-test-'));try{
  const root=await fs.realpath(await fs.mkdir(path.join(dir,'checkout'),{recursive:true})),backup=path.join(dir,'backup');
  await fs.mkdir(path.join(backup,'candidate'),{recursive:true});
  for(const [name,before,after] of [['game.js',oldGame,newGame],['hoshino-navigation.js',oldNav,newNav]]){await fs.writeFile(path.join(root,name),before);await fs.writeFile(path.join(backup,'candidate',name),after)}
  const report={sourceRevision:revision,sourceSha256:A.digest(oldGame),candidateSha256:A.digest(newGame),navigationSourceSha256:A.digest(oldNav),navigationCandidateSha256:A.digest(newNav),nativeCandidateBrowserVerified:true,productionReady:false};
  const j=await A.createJournal(root,backup,report,proof),verify=async()=>proof;
  await fn({root,backup,j,verify,read:name=>fs.readFile(path.join(root,name),'utf8'),write:(name,v)=>fs.writeFile(path.join(root,name),v)});
 }finally{await fs.rm(dir,{recursive:true,force:true})}
}
test('local two-file apply verifies bytes, preserves backups and supports exact rollback',async()=>fixture(async f=>{
 const a=await A.install(f.root,f.backup,f.j,f.verify);assert.equal(a.applied,true);assert.equal(a.productionReady,false);assert.equal(await f.read('game.js'),newGame);assert.equal(await f.read('hoshino-navigation.js'),newNav);assert.equal(await fs.readFile(path.join(f.backup,'original','game.js'),'utf8'),oldGame);
 assert.equal((await A.rollback(f.root,f.backup)).restored,true);assert.equal(await f.read('game.js'),oldGame);assert.equal(await f.read('hoshino-navigation.js'),oldNav);assert.equal((await A.rollback(f.root,f.backup)).restored,true);
}));
test('stale source revision and changed checkout bytes reject before any writes',async()=>fixture(async f=>{
 await assert.rejects(A.install(f.root,f.backup,f.j,async()=>({revision:'b'.repeat(64)})),/Checkout changed/);assert.equal(await f.read('game.js'),oldGame);
 await f.write('hoshino-navigation.js','const unrelated=1;');await assert.rejects(A.install(f.root,f.backup,f.j,f.verify),/unrelated changes/);assert.equal(await f.read('game.js'),oldGame);
}));
test('partial transaction can recover from journal; foreign changes prevent all rollback writes',async()=>fixture(async f=>{
 await f.write('game.js',newGame);await A.rollback(f.root,f.backup);assert.equal(await f.read('game.js'),oldGame);
 await A.install(f.root,f.backup,f.j,f.verify);await f.write('hoshino-navigation.js','const unrelated=1;');await assert.rejects(A.rollback(f.root,f.backup),/unrelated changes/);assert.equal(await f.read('game.js'),newGame);
}));
test('tampered backups, foreign journal, unexpected targets and checkout-local backup reject',async()=>fixture(async f=>{
 await assert.rejects(A.externalPath(f.root,path.join(f.root,'backup')),/outside/);
 assert.throws(()=>A.validateJournal({...f.j,root:'other'},f.root));assert.throws(()=>A.validateJournal({...f.j,files:[{...f.j.files[0],name:'index.html'}]},f.root));
 await fs.writeFile(path.join(f.backup,'candidate','game.js'),'modified');await assert.rejects(A.install(f.root,f.backup,f.j,f.verify),/bytes changed/);assert.equal(await f.read('game.js'),oldGame);
}));
test('exclusive local lock prevents concurrent apply or rollback',async()=>fixture(async f=>{
 const lock=path.join(f.root,'.critters-editor-apply.lock');await fs.mkdir(lock);try{await assert.rejects(A.install(f.root,f.backup,f.j,f.verify),/locked/);await assert.rejects(A.rollback(f.root,f.backup),/locked/);assert.equal(await f.read('game.js'),oldGame)}finally{await fs.rmdir(lock)}
}));
const p={map:'v',x:10,y:10},points=[p,{map:'v',x:10,y:9},{map:'v',x:11,y:10}],raw=JSON.stringify({hoshinoWorldVersion:1,hoshinoPosition:p,party:[{speciesId:'stable-id',hp:7}],badges:4,storyFlags:{a:true}});
test('offline save keeps exact bytes when safe, changes only position when necessary',()=>{
 const no=S.recoverSave(raw,points,[true,true,true]);assert.equal(no.raw,raw);assert.equal(no.changed,false);
 const yes=S.recoverSave(raw,points,[false,false,true]),before=JSON.parse(raw),after=JSON.parse(yes.raw);assert.equal(yes.changed,true);assert.deepEqual(after,{...before,hoshinoPosition:points[2]});assert.deepEqual(JSON.parse(raw),before);
});
test('offline save recovery rejects legacy saves, cross-map, distant, duplicate and unavailable destinations',()=>{
 assert.throws(()=>S.parseSave('{"hoshinoWorldVersion":0}'));assert.throws(()=>S.recoverSave(raw,points,[false,false,false]));
 for(const q of [[p,{...p,map:'other'}],[p,{...p,x:15}],[p,p]])assert.throws(()=>S.recoverSave(raw,q,[false,true]));
});
