'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {instrumentGame,instrumentIndex,sourceBundle,applyNoop,baseline,safeFile,createServer}=require('./server.cjs');
const root=path.resolve(__dirname,'../..');
test('production entry instrumentation is explicit and fails closed',async()=>{
 const game=await fs.readFile(path.join(root,'game.js'),'utf8'),index=await fs.readFile(path.join(root,'index.html'),'utf8'),bridge=await fs.readFile(path.join(__dirname,'runtime-bridge.js'),'utf8');
 const result=instrumentGame(game,bridge);assert.ok(result.includes('CRITTERS_HOSHINO_EDITOR_READONLY'));assert.ok(!result.includes('let catalogLoadPromise=loadCritterMoveData();\nrequestAnimationFrame(loop);'));assert.doesNotThrow(()=>new (require('node:vm').Script)(result));
 assert.match(instrumentIndex(index),/\/__editor\/game\.js/);assert.throws(()=>instrumentGame('changed','bridge'));assert.throws(()=>instrumentIndex('<html>changed</html>'));
});
test('real source no-op patch preserves exact bytes and rejects changed or stale edits',async()=>{
 const b=await sourceBundle(root),p=JSON.parse(JSON.stringify(b.patch));assert.ok(applyNoop(b,p).every((v,i)=>v.equals(b.buffers[i])));assert.throws(()=>applyNoop(b,{...p,operations:[{}]}));assert.throws(()=>applyNoop(b,{...p,base:[]}));const result=await baseline(root);assert.equal(result.byteExact,true);assert.equal(result.region.scale,25);assert.ok(result.connectors>0);
});
test('local file resolver rejects hidden and escaping files',async()=>{
 assert.equal(await safeFile(root,'/index.html'),path.join(await fs.realpath(root),'index.html'));await assert.rejects(safeFile(root,'/.git/config'));await assert.rejects(safeFile(root,'/../index.html'));await assert.rejects(safeFile(root,'/%2e%2e/index.html'));
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'critters-editor-'));try{await fs.symlink(path.join(root,'index.html'),path.join(dir,'outside'));await assert.rejects(safeFile(dir,'/outside'))}finally{await fs.rm(dir,{recursive:true,force:true})}
});
test('server denies foreign hosts and write methods',async()=>{
 const server=createServer(root,0);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));try{const url='http://127.0.0.1:'+server.address().port;const http=require('node:http');const request=(method,host)=>new Promise((resolve,reject)=>{const r=http.request(url,{method,headers:{host}},res=>{res.resume();resolve(res.statusCode)});r.on('error',reject);r.end()});assert.equal(await request('GET','evil.example'),403);const host='127.0.0.1:'+server.address().port;assert.equal(await request('POST',host),405);assert.equal(await request('GET',host),200);assert.equal(await request('GET','127.0.0.1:0'),403)}finally{await new Promise(resolve=>server.close(resolve))}
});
