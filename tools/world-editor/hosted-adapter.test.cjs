'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),server=require('./server.cjs');
test('hosted adapter matches loopback instrumentation on current native source',()=>{
 const context={};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'hosted-adapter.js'),'utf8'),context);
 const a=context.CrittersHostedAdapter,root=path.resolve(__dirname,'../..'),game=fs.readFileSync(path.join(root,'game.js'),'utf8'),bridge=fs.readFileSync(path.join(__dirname,'runtime-bridge.js'),'utf8'),index=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const instrumented=a.instrumentGame(game,bridge);
 assert.match(instrumented,/editorView\?\.captureHabitatGround\?\.\(x,y\);\s*drawHoshinoTallGrass\(x,y,sx,sy,false/);
 assert.equal(instrumented,server.instrumentGame(game,bridge));assert.equal(a.instrumentIndex(index),server.instrumentIndex(index));assert.throws(()=>a.instrumentGame('changed',bridge));assert.throws(()=>a.instrumentGame('/* CRITTERS_EDITOR_ASSET_CANDIDATE */'+game,bridge));
});
