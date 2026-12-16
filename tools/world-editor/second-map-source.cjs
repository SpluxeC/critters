'use strict';
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..'),dir=path.join(root,'data/world-edits/intake/second-map'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const originalSha='6e2e7540060d272d6dd09ce978374853d8358c315cc08785a32f6744c8fe29d7';
function original(){
 const packed=fs.readFileSync(path.join(dir,'packed.txt'));assert.equal(sha(packed),'49d3183d5fb1e4165e1a7876fe24bd2c2c51fd86f13bf90ca7b3a42781aa683b');
 const m=JSON.parse(fs.readFileSync(path.join(dir,'metadata.json'))),b=z.brotliDecompressSync(Buffer.from(packed.toString(),'base64')),s=[],p=Array(6).fill(0);let i=0;
 for(const n of [43863,42968,23395,7079,2147,17869]){assert.equal(b.readUInt32LE(i),n);i+=4;s.push(b.subarray(i,i+n));i+=n;}assert.equal(i,b.length);
 const get=j=>{if(p[j]>=s[j].length)throw Error('Truncated draft stream');return s[j][p[j]++]};
 const v=j=>{let n=0,k=0;for(;;){const a=get(j);n+=(a&127)*2**k;if(a<128)return n;k+=7;if(k>28)throw Error('Invalid draft varint')}};
 const cells=[],offsets=[[589,2220],[0,0],[483,2816]];let index=0,id=0;
 for(let row=0;row<42968;row++){
  const delta=v(0);assert.ok(delta>0);index+=delta;const sh=get(1),mi=sh>>4,map=m.maps[mi],x=index%5000,y=Math.floor(index/5000),[ox,oy]=offsets[mi],c={x,y,map,localX:x-ox,localY:y-oy};
  for(const k of m.shapes[sh&15]){
   if(k==='asset'){const a=get(2);if(!a){c.asset=null;continue;}const d=v(3);id+=d%2?-(d+1)/2:d/2;const assetId=m.types[a-1],o={id:'draft:'+id,assetId,origin:'draft'};if(assetId.startsWith('forest:'))o.boundary=true;else if(assetId.startsWith('decor:'))Object.assign(o,m.extras[row]);c.asset=o;}
   else if(k==='terrain')c[k]=m.terrains[get(4)];
   else if(k==='gameplay')c[k]={encounter:get(5)?'region:24,94':'none'};
   else if(k==='objectProposal')c[k]=m.extras[row];
   else c[k]=true;
  }
  cells.push(c);
 }
 assert.ok(p.every((v,i)=>v===s[i].length),'Unused bytes in draft stream');
 const raw=Buffer.from(JSON.stringify({format:m.format,version:m.version,base:m.base,sourceRevision:m.sourceRevision,cells},null,2)+'\n');
 assert.equal(raw.length,7890875);assert.equal(sha(raw),originalSha,'Original draft digest differs');
 return raw;
}
module.exports={original,originalSha};
if(require.main===module){const out=process.argv[2];if(!out)throw Error('Specify original draft output');fs.writeFileSync(out,original(),{flag:'wx'});console.log('Exact original second draft reconstructed: 42,968 cells / '+originalSha);}
