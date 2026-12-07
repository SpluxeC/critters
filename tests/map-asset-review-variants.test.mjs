import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {designPixels,VARIANT_VERSION,VARIANT_LABELS,variantLabels,variantRevisionKey,hasHistoricalDesign} from '../map-asset-review-variants.mjs';
import {HISTORICAL_DESIGNS} from '../map-asset-review-history.mjs';
const native=(w,h)=>{const src=new Uint8ClampedArray(w*h*4);for(let y=3;y<h-2;y++)for(let x=4;x<w-4;x++){
  if(y<6&&x<7)continue;const i=(y*w+x)*4;src.set([60+x*3,80+y*3,120,255],i);
}return src};
test('three distinct deterministic treatments preserve dimensions and original bytes',()=>{
  const w=24,h=24,src=native(w,h),original=src.slice();
  const candidates=[1,2,3].map(k=>designPixels(src,w,h,k,'Outdoor props','decorative-crate'));
  assert.equal(new Set(candidates.map(p=>Buffer.from(p).toString('base64'))).size,3);
  assert.deepEqual(src,original);
  candidates.forEach((p,i)=>{assert.equal(p.length,src.length);assert.notDeepEqual(p,src);assert.deepEqual(p,designPixels(src,w,h,i+1,'Outdoor props','decorative-crate'));});
});
test('tile and animation alpha remains identical; none of the treatments modifies source',()=>{
 const src=native(24,20);
 for(const category of ['Terrain & paths','Animated scenery','Laboratory'])for(let k=1;k<4;k++){
   const out=designPixels(src,24,20,k,category,'pipe-corner');
   assert.deepEqual(out.filter((v,i)=>i%4===3),src.filter((v,i)=>i%4===3));
 }
});
test('standalone shape treatments retain exact lower anchor and canvas',()=>{
 const w=24,h=24,src=native(w,h);
 const a=designPixels(src,w,h,2,'Outdoor props','decorative-crate'),b=designPixels(src,w,h,3,'Outdoor props','decorative-crate');
 assert.notDeepEqual(a.filter((v,i)=>i%4===3),b.filter((v,i)=>i%4===3));
 const row=(h-3)*w*4;
 for(const out of [a,b])assert.deepEqual(out.slice(row,row+w*4).filter((v,i)=>i%4===3),src.slice(row,row+w*4).filter((v,i)=>i%4===3));
});
test('historical designs are exact pinned original repository blobs, not altered live assets',()=>{
 const entries=Object.entries(HISTORICAL_DESIGNS);
 assert(entries.length>700);
 for(const [path,record] of entries){
   assert(record.path.startsWith('review-alternatives/ae78d9e/'));
   assert.equal(record.path,'review-alternatives/ae78d9e/'+path);
   assert(!path.includes('/critters/')&&!path.includes('/battle-scenes/'));
   const bytes=readFileSync(new URL('../'+record.path,import.meta.url));
   const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
   assert.equal(hash,record.sha,path);
 }
 const c={paths:[entries[0][0]]};
 assert(hasHistoricalDesign(c));assert.equal(variantLabels(c)[1],'Earlier game design');
 assert(variantRevisionKey(c).includes(entries[0][1].sha));
 const d={paths:['test.png']};assert(!hasHistoricalDesign(d));assert.deepEqual(variantLabels(d),VARIANT_LABELS);assert.equal(variantRevisionKey(d),VARIANT_VERSION);
});
