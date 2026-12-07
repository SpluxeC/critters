import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {ORIGINAL_DESIGNS} from '../map-review-originals.mjs';
import {hasOriginalDesign,variantLabels,variantRevisionKey} from '../map-asset-review-variants.mjs';
import {catalogFromBlueprint,buildLayout} from '../overworld-review-model.mjs';
test('new artwork matches its immutable manifest, native canvas size, and review label',()=>{
  for(const [path,r] of Object.entries(ORIGINAL_DESIGNS)){
    const src=readFileSync(new URL('../'+path,import.meta.url)),out=readFileSync(new URL('../'+r.path,import.meta.url));
    assert.notDeepEqual(src,out);
    assert.equal(out.readUInt32BE(16),src.readUInt32BE(16));assert.equal(out.readUInt32BE(20),src.readUInt32BE(20));
    assert.equal(createHash('sha1').update('blob '+out.length+'\0').update(out).digest('hex'),r.sha);
    assert.deepEqual([out.readUInt32BE(16),out.readUInt32BE(20)],r.size);
    const card={paths:[path]};assert(hasOriginalDesign(card));assert.equal(variantLabels(card)[2],'New original artwork');assert(variantRevisionKey(card).includes(r.sha));
  }
  assert(Object.keys(ORIGINAL_DESIGNS).length>=12);
});
test('original designs appear in fully built Garden maps with exact protected anchors',()=>{
 const b=JSON.parse(readFileSync(new URL('../data/hoshino-world-design-09.critters.json',import.meta.url))),areas=catalogFromBlueprint(b);
 const used=new Set(),categories=new Set();
 for(const a of areas){const p=buildLayout(a,1),old=buildLayout(a,0);assert.deepEqual(p.protectedAnchors,old.protectedAnchors);
  for(const o of p.placements.flatMap(x=>[x,...(x.components||[])]))if(o.reviewArt?.includes('original-dec7')){used.add(o.asset);categories.add(a.category);assert.equal(o.reviewArt,ORIGINAL_DESIGNS[o.asset].path);}
 }
 assert.equal(used.size,Object.keys(ORIGINAL_DESIGNS).length);assert(categories.has('Towns & villages'));assert(categories.has('Caves'));assert(categories.has('Woods & ruins'));
});
