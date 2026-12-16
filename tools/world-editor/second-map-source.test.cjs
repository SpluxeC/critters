'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{original}=require('./second-map-source.cjs'),B=require('./batch-compiler.cjs'),path=require('node:path');
test('second map roundtrips exact uploaded draft and all requested operations',()=>{
 const d=JSON.parse(original()),cells=d.cells;
 assert.equal(cells.length,42968);assert.equal(new Set(cells.map(c=>c.x+','+c.y)).size,42968);assert.equal(B.partition(d).length,43419);
 assert.equal(cells.filter(c=>Object.hasOwn(c,'asset')).length,23395);assert.equal(cells.filter(c=>c.asset===null).length,17134);
 assert.equal(cells.filter(c=>c.asset?.boundary).length,6114);assert.equal(cells.filter(c=>c.terrain).length,2147);
 assert.equal(cells.filter(c=>c.gameplay?.encounter==='none').length,17519);assert.equal(cells.filter(c=>c.gameplay?.encounter==='region:24,94').length,350);
 assert.equal(cells.filter(c=>c.objectProposal).length,8);
 const root=path.resolve(__dirname,'../..');B.verifyBase(d,root,B.loadPublished(root));
});
