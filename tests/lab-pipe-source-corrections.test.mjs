import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {pipePng,pipeSources,pipePorts} from '../visual-direction/generators/lab-pipes.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const ledger=read('visual-direction/phase-11.20-lab-pipe-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
function decode(b){
 assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 const w=b.readUInt32BE(16),h=b.readUInt32BE(20),data=[];
 assert.deepEqual([b[24],b[25]],[8,3]);let pal,alpha;
 for(let i=8;i<b.length;){const n=b.readUInt32BE(i),type=b.toString('ascii',i+4,i+8),body=b.subarray(i+8,i+8+n);if(type==='IDAT')data.push(body);if(type==='PLTE')pal=body;if(type==='tRNS')alpha=body;i+=12+n;}
 assert.equal(pal.length,42);assert.deepEqual([...alpha],[0]);
 const raw=inflateSync(Buffer.concat(data));assert.equal(raw.length,(w+1)*h);
 return Array.from({length:h},(_,y)=>{assert.equal(raw[y*(w+1)],0);return [...raw.subarray(y*(w+1)+1,(y+1)*(w+1))];});
}
test('all 17 reviewed laboratory pipe modules retain distinct reproducible source artwork',()=>{
 const inventory=read('visual-direction/full-asset-inventory.csv').toString().split('\n').map(l=>l.split(',')[0]).filter(p=>/^assets2\/laboratory\/lab-pipe-\d+\.png$/.test(p));
 assert.equal(ledger.length,17);assert.deepEqual(ledger.map(l=>l[0]).sort(),inventory.sort());assert.equal(new Set(ledger.map(l=>l[1])).size,17);
 assert.deepEqual(ledger.map(([p,,id,ow,oh,w,h])=>[p,+id,+ow,+oh,+w,+h]),pipeSources);
 for(const [p,sha,id,ow,oh,w,h] of ledger){const b=read(p);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p);assert.deepEqual(b,Buffer.from(pipePng(+id,+w,+h),'base64'),p);const rows=decode(b);assert.equal(rows[0].length,+w);assert.equal(rows.length,+h);}
});
test('every exposed pipe connection uses the exact same 12 pixel profile and all other edge pixels are transparent',()=>{
 const profile=[1,2,3,4,5,4,3,3,6,2,2,1];
 for(const [p,,id,ow,oh,w,h,encoded] of ledger){const rows=decode(read(p));const ports=pipePorts(+id,+w,+h);
 assert.equal(ports.map(x=>x.join(':')).join(';'),encoded,p);
 const edges=[['left',rows.map(r=>r[0])],['right',rows.map(r=>r.at(-1))],['top',rows[0]],['bottom',rows.at(-1)]];
 for(const [side,edge] of edges){const expected=Array(edge.length).fill(0);for(const [s,axis] of ports)if(s===side){assert.ok(axis>=6&&axis+6<=edge.length,p);expected.splice(axis-6,12,...profile);}assert.deepEqual(edge,expected,p+' '+side);}
 if([235,237].includes(+id))assert.ok(rows.some(r=>r.includes(11)&&r.includes(12)),p);
 }
});
