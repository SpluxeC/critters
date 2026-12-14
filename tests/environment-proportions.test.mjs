import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const g=readFileSync(new URL('../game.js',import.meta.url),'utf8');
test('native environment artwork reads at the compact actor scale without shifting its ground anchor',()=>{
 let calls=[];const p=(x,y,w,h,c)=>calls.push({x,y,w,h,c});
 const sign=g.slice(g.indexOf('function drawHoshinoSign('),g.indexOf('function hoshinoChestFrame('));
 const cave=g.slice(g.indexOf('function drawHoshinoCaveMouthFallback('),g.indexOf('// Neighbor-aware native elevation art'));
 const prop=g.slice(g.indexOf('function hoshinoPropKind('),g.indexOf('// Visible world-space ripple fragments'));
 const a=new Function('hoshinoPixelBox',sign+cave+prop+';return {drawHoshinoProp,drawHoshinoCaveMouth:drawHoshinoCaveMouthFallback}')(p);
 const bounds=()=>({top:Math.min(...calls.map(v=>v.y)),bottom:Math.max(...calls.map(v=>v.y+v.h))});
 for(const name of ['Bed','Bookshelf','Cabinet','Table','Bench','Sign board','Planter']){
 calls=[];assert(a.drawHoshinoProp(name,0,0));const b=bounds();assert(b.bottom<=32);assert(calls.every(v=>[v.x,v.y,v.w,v.h].every(Number.isFinite)));
 if(['Bed','Bookshelf','Cabinet'].includes(name))assert(b.bottom-b.top>=44);
 else assert(b.bottom-b.top<=40);
 }
 calls=[];a.drawHoshinoCaveMouth(0,0);assert.deepEqual(bounds(),{top:-24,bottom:32});
 assert(calls.some(v=>v.c==='#363b3c'&&v.h===40));
});
