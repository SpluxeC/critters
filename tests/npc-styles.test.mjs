import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
const api=createRequire(import.meta.url)('../npc-styles.js');
test('native NPC art matches player foot anchor and visible height',()=>{
 for(const kind of ['resident','mother','researcher','labassistant','healer','shopkeeper','rival','leader','gymtrainer','farmer','guard','sailor'])for(let seed=0;seed<16;seed++){
  const p=api.profile({kind,seed});
  for(const d of ['down','left','right','up'])for(let phase=0;phase<4;phase++){
   const pixels=api.pixels(p,d,phase);assert.equal(pixels.length,24);assert(pixels.every(row=>row.length===16));
   const ys=pixels.map((r,y)=>r.some(Boolean)?y:-1).filter(y=>y>=0);assert.equal(ys.at(-1),21);assert(ys.at(-1)-ys[0]+1>=18&&ys.at(-1)-ys[0]+1<=20);
  }
 }
 assert.equal(api.ANCHOR,22);assert.equal(api.SCALE,2);
});
test('NPC appearances are stable and role-specific; trainers carry packs, residents do not',()=>{
 const n={id:'same',kind:'resident'};assert.deepEqual(api.profile(n,'town'),api.profile({...n,x:99},'town'));
 assert.equal(api.profile({kind:'trainer'}).pack,true);assert.equal(api.profile(n).pack,false);
 assert.equal(api.profile({name:'Researcher'}).glasses,true);assert.equal(api.profile({kind:'shopkeeper'}).apron,true);
 assert.notDeepEqual(api.pixels(api.profile(n),'down',1),api.pixels(api.profile(n),'down',3));
});
test('dedicated and custom art scales within NPC bounds without distortion',()=>{
 for(const [w,h] of [[16,24],[32,32],[18,29],[22,14]]){const f=api.fit(w,h);assert(f.w<=32&&f.h<=40);assert.equal(f.w/w,f.h/h);}
});
test('production NPC routes use native renderer and retain legendary path',()=>{
 const g=readFileSync(new URL('../game.js',import.meta.url),'utf8'),h=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert(h.indexOf('src="npc-styles.js?')<h.indexOf('src="game.js?'));assert.match(g,/CRITTERS_NPC_STYLES_HD\.draw\(ctx,p,x,y/);assert.match(g,/CRITTERS_NPC_STYLES_HD\.draw\(ctx,n,x,y/);assert.match(g,/if\(p\.legendarySpeciesId\)/);
});
