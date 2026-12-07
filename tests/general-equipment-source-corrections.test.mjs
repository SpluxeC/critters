import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {equipmentSceneryPng,equipmentScenerySources,grassBase} from '../visual-direction/generators/general-equipment.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const ledger=read('visual-direction/phase-11.20-general-equipment-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
const previous=['terrain-corrections','facade-corrections','prop-corrections','environment-corrections','scenery-corrections','outdoor-variants','interior-wall-corrections','general-terrain-corrections','general-scenery-corrections'];
function decode(b){
 assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 const w=b.readUInt32BE(16),h=b.readUInt32BE(20);assert.deepEqual([b[24],b[25]],[8,3]);const data=[];let pal,alpha;
 for(let i=8;i<b.length;){const n=b.readUInt32BE(i),type=b.toString('ascii',i+4,i+8),body=b.subarray(i+8,i+8+n);if(type==='IDAT')data.push(body);if(type==='PLTE')pal=body;if(type==='tRNS')alpha=body;i+=12+n;}
 const raw=inflateSync(Buffer.concat(data));assert.equal(raw.length,(w+1)*h);const rows=Array.from({length:h},(_,y)=>{assert.equal(raw[y*(w+1)],0);return [...raw.subarray(y*(w+1)+1,(y+1)*(w+1))];});
 assert.ok(rows.every(r=>r.every(v=>v<pal.length/3)));return {w,h,pal,alpha,rows};
}
test('64 distinct general equipment and vegetation sources are original deterministic replacements at existing dimensions',()=>{
 const inventory=new Set(read('visual-direction/full-asset-inventory.csv').toString().split('\n').map(l=>l.split(',')[0]));
 const prior=new Set(previous.flatMap(n=>read('visual-direction/phase-11.20-'+n+'.csv').toString().trim().split('\n').slice(1).map(l=>l.split(',')[0])));
 assert.equal(ledger.length,64);assert.equal(new Set(ledger.map(l=>l[0])).size,64);assert.equal(new Set(ledger.map(l=>l[1])).size,64);assert.deepEqual(ledger.map(([p,,n,ow,oh,w,h])=>[p,n,+ow,+oh,+w,+h]),equipmentScenerySources);
 for(const [p,sha,n,ow,oh,w,h] of ledger){assert.ok(inventory.has(p)&&!prior.has(p),p);assert.equal(w,ow,p);assert.equal(h,oh,p);const b=read(p);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p);assert.deepEqual(b,Buffer.from(equipmentSceneryPng(n,+w,+h),'base64'),p);const d=decode(b);assert.equal(d.w,+w,p);assert.equal(d.h,+h,p);}
});
test('10 grass variants match the original corrected grass perimeter and 54 props have transparent edges',()=>{
 const grass=decode(read('assets/grass-plain.png'));assert.deepEqual([...grass.pal],grassBase.palette);assert.equal(grass.rows.flat().map(v=>v.toString(16)).join(''),grassBase.indices);
 let groundCount=0,props=0;
 for(const [p,,n] of ledger){const d=decode(read(p));assert.equal(d.pal.length,96+grassBase.palette.length,p);assert.deepEqual([...d.alpha],[0],p);
 const ground=/^(flowers-|grass-)/.test(n)&&n!=='grass-tuft-large';assert.ok(d.rows.some(r=>r.some(Boolean)),p);
 if(ground){groundCount++;assert.equal(d.w,32,p);assert.equal(d.h,32,p);assert.deepEqual([...d.pal.subarray(96)],grassBase.palette,p);assert.ok(d.rows.every(r=>r.every(v=>v!==0)),p);for(let y=0;y<32;y++)for(let x=0;x<32;x++)if(x===0||x===31||y===0||y===31)assert.equal(d.rows[y][x],32+grass.rows[y][x],p);}
 else{props++;assert.ok(d.rows[0].every(v=>v===0)&&d.rows.at(-1).every(v=>v===0),p);assert.ok(d.rows.every(r=>r[0]===0&&r.at(-1)===0),p);}
 }assert.equal(groundCount,10);assert.equal(props,54);
});
