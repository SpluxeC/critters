import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {wallPng,wallSources} from '../visual-direction/generators/interior-walls.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const ledger=read('visual-direction/phase-11.20-interior-wall-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
function decode(b){
 assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 const w=b.readUInt32BE(16),h=b.readUInt32BE(20),data=[];
 assert.equal(b[24],8);assert.equal(b[25],3);
 let colors;
 for(let i=8;i<b.length;){const n=b.readUInt32BE(i),type=b.toString('ascii',i+4,i+8),body=b.subarray(i+8,i+8+n);if(type==='IDAT')data.push(body);if(type==='PLTE')colors=body;i+=12+n;}
 assert.equal(colors.length,48);
 const raw=inflateSync(Buffer.concat(data));assert.equal(raw.length,(w+1)*h);
 const rows=Array.from({length:h},(_,y)=>{assert.equal(raw[y*(w+1)],0);return raw.subarray(y*(w+1)+1,(y+1)*(w+1));});
 return {w,h,rows,colors};
}
test('all thirteen wall corrections preserve canvas sizes, match reproducible art and recorded blobs',()=>{
 assert.equal(ledger.length,13);assert.equal(new Set(ledger.map(l=>l[1])).size,13);
 assert.deepEqual(ledger.map(([p,,w,h])=>[p,+w,+h]),wallSources);
 for(const [p,sha,w,h] of ledger){const b=read(p);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p);assert.deepEqual(b,Buffer.from(wallPng(p,+w,+h),'base64'),p);const d=decode(b);assert.deepEqual([d.w,d.h],[+w,+h],p);}
});
test('wall trim reaches both edges with stable bottom anchor and windows clear of trim',()=>{
 for(const [p] of ledger){const {w,h,rows}=decode(read(p));for(let y=h-16;y<h;y++){assert.equal(rows[y].length,w);assert.ok(rows[y].every(v=>v===rows[y][0]),p+' trim row '+y);}
 if(/wall-[34]\.png$/.test(p)){assert.equal(rows[36][w/2],5);assert.equal(rows[30][w/2-8],9);assert.equal(rows[40][w/2-8],10);}
 if(p.includes('hazard'))for(let y=h-32;y<h-20;y++)assert.ok(rows[y].every((v,x)=>v===rows[y][x%16]),p);
 }
});
