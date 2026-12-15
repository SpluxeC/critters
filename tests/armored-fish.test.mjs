import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const json=p=>JSON.parse(read(p));
const id='cr-191-polarip';
test('Carcazahn fills stable Index #191 in both catalogs and has two distinct transparent battle sprites',()=>{
 const a=json('data/critters.json').species,b=json('data/critters-rebalanced.json').species;
 assert.equal(a.length,211);
 assert.deepEqual(a.map(x=>x.speciesId),b.map(x=>x.speciesId));
 const sp=a[190];
 assert.equal(sp.name,'Carcazahn');
 assert.equal(sp.speciesId,id);
 assert.equal(sp.legacySpeciesId,'cr-099-polarip');
 assert.deepEqual(sp,b[190]);
 assert.deepEqual(sp.types,['Water','Steel']);
 assert.equal(Object.values(sp.baseStats).reduce((a,b)=>a+b),600);
 assert.equal(sp.art.status,'ready');
 const pngs=[sp.art.spritePath,sp.art.rearSpritePath].map(read);
 for (const png of pngs) {
  assert.equal(png.readUInt32BE(16),96);
  assert.equal(png.readUInt32BE(20),96);
  assert.equal(png[25],6);
 }
 assert.notDeepEqual(...pngs);
});
test('only Route 58 water after Badge 8 can roll one catchable level-70 Carcazahn',()=>{
 const src=read('game.js').toString();
 const section=src.slice(src.indexOf('// Small supplemental pools'),src.indexOf('function chooseHoshinoEntry('));
 const add=vm.runInNewContext(section+'\naddCarcazahnEncounter');
 const reg=new Map(json('data/critters.json').species.filter(x=>x.speciesId===id).map(x=>[x.speciesId,x]));
 const base={aquatic:true,name:'Route 58 — water habitat',rate:.08,entries:[{speciesId:'cr-001-starter-water-1',min:17,max:23,weight:100}]};
 assert.equal(add(base,reg,{badges:7}),base);
 assert.equal(add({...base,aquatic:false},reg,{badges:8}).entries.length,1);
 assert.equal(add({...base,name:'Route 20 — water habitat'},reg,{badges:8}).entries.length,1);
 assert.equal(add(base,reg,{badges:8,collection:{caught:{[id]:{}}}}),base);
 const out=add(base,reg,{badges:8});
 assert.deepEqual(out.entries[0],base.entries[0]);
 assert.equal(out.rate,base.rate);
 assert.equal(base.entries.length,1);
 assert.deepEqual(JSON.parse(JSON.stringify(out.entries.at(-1))),{speciesId:id,min:70,max:70,weight:12,rarity:'legendary',method:'Swimming · Badge 8'});
 assert.equal(add(base,reg).entries.at(-1).speciesId,id,'Index still lists permanent encounter info');
});
