import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const root={};vm.runInNewContext(read('hoshino-waterfront-art.js'),{window:root});
const a=root.CRITTERS_WATERFRONT_ART,im={naturalWidth:128,naturalHeight:256};
const offsets=[[0,-1],[1,0],[0,1],[-1,0],[-1,-1],[1,-1],[1,1],[-1,1]];
function harness(){
 let level=0;const calls=[];
 const target={save(){level++;},restore(){level--;assert(level>=0);},translate(){},rotate(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){},drawImage(img,sx,sy,sw,sh,x,y,w,h){assert.equal(img,im);assert(sx>=0&&sy>=0&&sx+sw<=128&&sy+sh<=256);assert.deepEqual([sw,sh,x,y,w,h],[32,32,-16,-16,32,32]);calls.push([sx,sy]);}};
 return {target,calls,balanced:()=>assert.equal(level,0)};
}
test('valid dedicated transparent PNG atlas and renderer loading order',()=>{
 const p=readFileSync(new URL('../'+a.ATLAS,import.meta.url));
 assert.equal(p.readUInt32BE(16),128);assert.equal(p.readUInt32BE(20),256);assert.equal(p.subarray(1,4).toString(),'PNG');assert(p.includes(Buffer.from('tRNS')));
 const html=read('index.html');assert(html.includes(a.ATLAS));assert(html.indexOf('src="hoshino-waterfront-art.js?')<html.indexOf('src="game.js?'));
});
test('five bank biomes and every 8-neighbor shoreline mask',()=>{
 assert.equal(new Set(['grass','sand','rock','snow','wood'].map(a.bankRow)).size,5);
 for(const k of [null,'water','bridge','road','path'])assert.equal(a.bankRow(k),null);
 for(let mask=0;mask<256;mask++){
  const neighbor=(x,y)=>mask&(1<<offsets.findIndex(([u,v])=>u===x&&v===y))?'grass':'water';
  const p=a.bankPlan(neighbor,-2,3),h=harness();
  assert.equal(p.edges.length,[0,1,2,3].filter(i=>mask&(1<<i)).length);
  for(const c of p.corners){const pairs=[[3,0],[0,1],[1,2],[2,3]][c.side];assert(mask&(1<<(4+c.side)));assert(pairs.every(i=>!(mask&(1<<i))));}
  assert(a.drawBank(h.target,im,0,0,-2,3,neighbor));assert.equal(h.calls.length,p.edges.length+p.corners.length);h.balanced();
 }
});
test('all 81 bridge neighbor combinations, open approaches and both directions',()=>{
 const values=['water','bridge','path'];
 for(let m=0;m<81;m++){
  const kinds=offsets.slice(0,4).map((_,i)=>values[Math.floor(m/3**i)%3]),n=(x,y)=>kinds[offsets.findIndex(([u,v])=>u===x&&v===y)];
  const p=a.bridgePlan(n),h=harness();assert.deepEqual(Array.from(p.edges),kinds.flatMap((k,i)=>k==='water'?[i]:[]));
  assert(a.drawBridge(h.target,im,0,0,n));assert.equal(h.calls.length,1+p.edges.length);h.balanced();
 }
 assert.equal(a.bridgePlan((x,y)=>x?'bridge':'water').col,0);
 assert.equal(a.bridgePlan((x,y)=>y?'bridge':'water').col,1);
 assert.equal(a.bridgePlan(()=> 'bridge').col,2);
});
test('all 256 reef masks have one body, exposed edges, and diagonal notches only',()=>{
 for(let mask=0;mask<256;mask++){
  const n=(x,y)=>Boolean(mask&(1<<offsets.findIndex(([u,v])=>u===x&&v===y))),p=a.reefPlan(n,2,-3),h=harness();
  assert.equal(p.edges.length,4-[0,1,2,3].filter(i=>mask&(1<<i)).length);
  for(const side of p.corners){const pair=[[3,0],[0,1],[1,2],[2,3]][side];assert(!(mask&(1<<(4+side))));assert(pair.every(i=>mask&(1<<i)));}
  assert(a.drawReef(h.target,im,0,0,2,-3,n));assert.equal(h.calls.length,1+p.edges.length+p.corners.length);h.balanced();
 }
});
test('four waterfall frames, four orientations, stationary reduced motion and safe fallback',()=>{
 for(let side=0;side<4;side++)for(let frame=0;frame<8;frame++)for(const still of [true,false]){
  const h=harness();assert(a.drawWaterfall(h.target,im,0,0,side,frame*120,still));assert.deepEqual(h.calls,[[96,(2+(still?0:frame%4))*32]]);h.balanced();
 }
 const h=harness();assert(!a.drawWaterfall(h.target,null,0,0,0,0));assert(!a.drawBank(h.target,{naturalWidth:32,naturalHeight:32},0,0,0,0,()=>null));assert(!a.drawBridge(h.target,null,0,0,()=>null));assert(!a.drawReef(h.target,null,0,0,0,0,()=>false));assert.equal(h.calls.length,0);
});
test('live rendering uses the atlas, cached ground retries loading and waterfalls stay authored',()=>{
 const g=read('game.js');assert.match(g,/waterfront\?\.drawBank\(target,waterfrontImage/);assert.match(g,/waterfront\?\.drawBridge\(target,waterfrontImage/);assert.match(g,/waterfront\?\.drawReef\(ctx,uploadedArt/);assert.match(g,/waterfront\.drawWaterfall\(target,uploadedArt/);assert.match(g,/!waterfrontImage&&!failedUploadedArt\.has\(waterfront\.ATLAS\)\)pending=true/);assert.match(g,/if\(t\.waterfall===true\|\|t\.waterfallDirection\)/);assert.match(g,/layer\.pending=drawHoshinoGround/);
});
