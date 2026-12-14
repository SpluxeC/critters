'use strict';
const assert=require('node:assert/strict');
const {pose,pixels,frameController,sourceFrame}=require('../hoshino-decoration-motion.js');
const w=9,h=12,src=new Uint8ClampedArray(w*h*4);
for(let y=0;y<h;y++)for(let x=3;x<=5;x++)src.set([80,150,60,255],(y*w+x)*4);
assert.deepEqual(pixels(src,w,h,'plant',0),src);
for(let p=1;p<8;p++){
 const out=pixels(src,w,h,'plant',p);
 assert.deepEqual(out.subarray((h-5)*w*4),src.subarray((h-5)*w*4));
 assert.equal(out.filter((v,i)=>i%4===3&&v).length,src.filter((v,i)=>i%4===3&&v).length);
 assert.deepEqual(pixels(src,w,h,'planter',p).subarray(Math.floor(h*.49)*w*4),src.subarray(Math.floor(h*.49)*w*4));
}
assert.notDeepEqual(pixels(src,w,h,'plant',2),src);
assert.equal(pose('fountain',0,0,999,true,true),0);
assert.equal(pose('stone-lantern',0,0,999,false,false),0);
assert.equal(pose('white-fence',0,0,999,false,true),0);
const f=frameController();f.begin(0,0,170,false,false);
let n=0;for(let i=0;i<100;i++)if(f.take('fountain',0,0,32))n++;
assert.equal(n,40);
f.begin(0,0,170,false,false);const a=f.take('fountain',64,96,32);
f.begin(13.5,26.75,170,false,false);assert.equal(a,f.take('fountain',50.5,69.25,32));
const wet=new Uint8ClampedArray([30,130,160,255,120,100,80,255,0,0,0,0]),wet2=pixels(wet,3,1,'water',2);
assert.notEqual(wet2[0],wet[0]);assert.deepEqual(wet2.subarray(4),wet.subarray(4));
assert.equal(sourceFrame({},new Map(),'fountain',null,[0,0,3,1],2),null);
console.log('11.28.8 decoration motion checks passed');
