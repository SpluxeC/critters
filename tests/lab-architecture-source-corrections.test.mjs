import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {labArchPng,labArchSources} from '../visual-direction/generators/lab-architecture.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const ledger=read('visual-direction/phase-11.20-lab-architecture-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
function decode(b){
 assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 const w=b.readUInt32BE(16),h=b.readUInt32BE(20),data=[];
 assert.deepEqual([b[24],b[25]],[8,3]);let pal,alpha;
 for(let i=8;i<b.length;){const n=b.readUInt32BE(i),type=b.toString('ascii',i+4,i+8),body=b.subarray(i+8,i+8+n);if(type==='IDAT')data.push(body);if(type==='PLTE')pal=body;if(type==='tRNS')alpha=body;i+=12+n;}
 assert.equal(pal.length,48);assert.deepEqual([...alpha],[0]);
 const raw=inflateSync(Buffer.concat(data));assert.equal(raw.length,(w+1)*h);
 return Array.from({length:h},(_,y)=>{assert.equal(raw[y*(w+1)],0);return raw.subarray(y*(w+1)+1,(y+1)*(w+1));});
}
test('six lab architectural sources retain identifiers and reproducible pixel artwork',()=>{
 const inventory=read('visual-direction/full-asset-inventory.csv').toString().split('\n').map(l=>l.split(',')[0]).filter(p=>/^assets2\/laboratory\/lab-(security-door|wall-monitor)-\d+\.png$/.test(p));
 assert.equal(ledger.length,6);assert.deepEqual(ledger.map(l=>l[0]).sort(),inventory.sort());assert.equal(new Set(ledger.map(l=>l[1])).size,6);
 assert.deepEqual(ledger.map(([p,,k,id,ow,oh,w,h])=>[p,k,+id,+ow,+oh,+w,+h]),labArchSources);
 for(const [p,sha,k,id,ow,oh,w,h] of ledger){const b=read(p);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p);assert.deepEqual(b,Buffer.from(labArchPng(k,+id,+w,+h),'base64'),p);const rows=decode(b);assert.equal(rows[0].length,+w);assert.equal(rows.length,+h);}
});
test('security doors and wall monitors have transparent outside margins and fixed frames',()=>{
 for(const [p,,k,id,ow,oh,w,h] of ledger){const rows=decode(read(p));assert.ok(rows[0].every(v=>v===0),p);assert.ok(rows.at(-1).every(v=>v===0),p);assert.ok(rows.every(r=>r[0]===0&&r.at(-1)===0),p);
 assert.ok(rows.some(r=>r.includes(8)),p);if(k==='door'){assert.ok(rows[+h-4].some(v=>v===4),p);assert.equal(rows[20][Math.floor(+w/2)],1,p);}else{assert.ok(rows[3].some(v=>v===1),p);}
 }
});
