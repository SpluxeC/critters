import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {floorPng,floorSources} from '../visual-direction/generators/facility-floors.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const ledger=read('visual-direction/phase-11.20-facility-floor-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
function decode(b){
 assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 assert.deepEqual([b.readUInt32BE(16),b.readUInt32BE(20),b[24],b[25]],[32,32,8,3]);
 const data=[];let palette;
 for(let i=8;i<b.length;){const n=b.readUInt32BE(i),type=b.toString('ascii',i+4,i+8),body=b.subarray(i+8,i+8+n);if(type==='IDAT')data.push(body);if(type==='PLTE')palette=body;assert.notEqual(type,'tRNS');i+=12+n;}
 assert.ok(palette.length<=15);const raw=inflateSync(Buffer.concat(data));assert.equal(raw.length,1056);
 return Array.from({length:32},(_,y)=>{assert.equal(raw[y*33],0);return raw.subarray(y*33+1,y*33+33);});
}
test('all facility floor sources use original native-size opaque indexed art',()=>{
 const inventory=read('visual-direction/full-asset-inventory.csv').toString().split('\n').map(l=>l.split(',')[0]).filter(p=>/^assets2\/(critter-center|critter-shop|grass-gym)\/[^/]*floor[^/]*\.png$/.test(p));
 assert.equal(ledger.length,21);assert.deepEqual(ledger.map(l=>l[0]).sort(),inventory.sort());assert.equal(new Set(ledger.map(l=>l[1])).size,19);
 assert.deepEqual(ledger.map(([p,,k,v,w,h])=>[p,k,+v,+w,+h]),floorSources);
 for(const [p,sha,k,v] of ledger){const b=read(p);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p);assert.deepEqual(b,Buffer.from(floorPng(p,k,+v),'base64'));decode(b);}
});
test('modular floor courses cross tile boundaries without a four-edge outline',()=>{
 for(const [p,,k] of ledger){const rows=decode(read(p));
  if(['ceramic','wood','stone','brick','moss'].includes(k)){
   const step=k==='wood'||k==='brick'?8:16;
   for(let y=0;y<32;y++)assert.equal(rows[y].every(v=>v===1),y%step===0,p+' mortar row '+y);
   assert.ok(rows[31].some(v=>v!==1),p);assert.ok(rows.some(row=>row[31]!==1),p);
  }else{assert.ok(rows.flatMap(r=>Array.from(r)).filter(v=>v===0).length>800,p);}
 }
});
