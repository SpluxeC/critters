import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
const api=createRequire(import.meta.url)('../npc-styles-hd.js');
const base=new URL('../assets/npc-styles-hd/',import.meta.url);
const manifest=JSON.parse(readFileSync(new URL('manifest.json',base),'utf8'));
const ids=["npc-resident-young-boy","npc-resident-young-girl","npc-resident-teen-boy","npc-resident-teen-girl","npc-resident-adult-man","npc-resident-adult-woman","npc-resident-elder-man","npc-resident-elder-woman","npc-resident-city-man","npc-resident-city-woman","npc-resident-country-man","npc-resident-country-woman"];
test('12 original resident atlases registered, distinct and anchored across 240 poses',()=>{
 const unique=new Set();
 for(const id of ids){
  const p=api.namedProfile(id);assert.equal(p.residentStyle,id.slice(13));
  const e=manifest.styles.find(x=>x.id===id);assert.ok(e?.named);
  const b=readFileSync(new URL(e.file,base));assert.equal(b.readUInt32BE(16),160);assert.equal(b.readUInt32BE(20),192);
  unique.add(JSON.stringify(api.sheet(e)));
  for(const d of api.directions){
   const poses=Array.from({length:5},(_,i)=>api.pixels(p,d,i));
   assert.equal(new Set(poses.map(x=>JSON.stringify(x))).size,5,id+' '+d);
   for(const f of poses){assert.equal(f.length,48);assert.ok(f.every(r=>r.length===32));assert.equal(f.map((r,y)=>r.some(Boolean)?y:-1).filter(y=>y>=0).at(-1),43);}
  }
 }
 assert.equal(unique.size,12);
 assert.equal(manifest.columns,5);assert.equal(manifest.rows,4);assert.equal(api.ANCHOR,44);
});
