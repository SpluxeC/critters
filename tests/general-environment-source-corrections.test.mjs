import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {environmentalPng,environmentalSources,environmentBases} from '../visual-direction/generators/general-environment.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const ledger=read('visual-direction/phase-11.20-general-environment-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
const previous=["terrain-corrections","facade-corrections","prop-corrections","environment-corrections","scenery-corrections","outdoor-variants","interior-wall-corrections","general-terrain-corrections","general-scenery-corrections","general-equipment-corrections"];
function decode(b){
 assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 const w=b.readUInt32BE(16),h=b.readUInt32BE(20);assert.deepEqual([b[24],b[25]],[8,3]);const data=[];let pal,alpha;
 for(let i=8;i<b.length;){const n=b.readUInt32BE(i),type=b.toString('ascii',i+4,i+8),body=b.subarray(i+8,i+8+n);if(type==='IDAT')data.push(body);if(type==='PLTE')pal=body;if(type==='tRNS')alpha=body;i+=12+n;}
 const raw=inflateSync(Buffer.concat(data));assert.equal(raw.length,(w+1)*h);const rows=Array.from({length:h},(_,y)=>{assert.equal(raw[y*(w+1)],0);return [...raw.subarray(y*(w+1)+1,(y+1)*(w+1))];});
 assert.ok(rows.every(r=>r.every(v=>v<pal.length/3)));return {w,h,pal,alpha,rows};
}
test('65 distinct environmental sources retain reviewed paths and dimensions',()=>{
 const inventory=new Set(read('visual-direction/full-asset-inventory.csv').toString().split('\n').map(l=>l.split(',')[0]));
 const prior=new Set(previous.flatMap(n=>read('visual-direction/phase-11.20-'+n+'.csv').toString().trim().split('\n').slice(1).map(l=>l.split(',')[0])));
 assert.equal(ledger.length,65);assert.equal(new Set(ledger.map(l=>l[0])).size,65);assert.equal(new Set(ledger.map(l=>l[1])).size,65);assert.deepEqual(ledger.map(([p,,n,w,h])=>[p,n,+w,+h]),environmentalSources);
 for(const [p,sha,n,w,h] of ledger){assert.ok(inventory.has(p)&&!prior.has(p),p);const b=read(p);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p);assert.deepEqual(b,Buffer.from(environmentalPng(n,+w,+h),'base64'),p);const d=decode(b);assert.equal(d.w,+w,p);assert.equal(d.h,+h,p);}
});
test('opaque terrain, transparent props and four consistent pipe connections',()=>{
 const opaque=/^(hedge-|shallow-water|water-foam|tatami-|stone-[ab]$|floor-4$|wood-(horizontal|vertical)$|ruin-(circle|square|inscription|paving)$)/;
 const profile=[1,28,29,30,31,31,30,30,29,29,29,29,29,29,29,29,28,28,28,28,28,28,28,1];
 let count={opaque:0,prop:0,pipe:0};
 for(const [p,,n] of ledger){const d=decode(read(p)),{w,h,rows}=d;assert.deepEqual([...d.alpha],[0],p);assert.ok(rows.some(r=>r.some(Boolean)),p);
 if(opaque.test(n)){count.opaque++;assert.ok(rows.every(r=>r.every(Boolean)),p);}
 else if(n.startsWith('pipe-')){count.pipe++;const left=!n.endsWith('d'),up=n.endsWith('b')||n.endsWith('d'),cx=left?w-18:18,cy=up?h-18:18;const hor=rows.map(r=>r[left?0:w-1]),vert=rows[up?0:h-1];assert.deepEqual(hor.slice(cy-12,cy+12),profile,p);assert.deepEqual(vert.slice(cx-12,cx+12),profile,p);assert.equal(hor.filter(Boolean).length,24,p);assert.equal(vert.filter(Boolean).length,24,p);assert.ok(rows[up?h-1:0].every(v=>!v),p);assert.ok(rows.every(r=>!r[left?w-1:0]),p);}
 else{count.prop++;assert.ok(rows.some(r=>r.includes(0)),p);}
 }
 assert.deepEqual(count,{opaque:23,prop:38,pipe:4});
});
