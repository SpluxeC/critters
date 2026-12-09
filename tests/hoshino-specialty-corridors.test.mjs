import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const c=vm.createContext({});
for(const file of ['hoshino-boundary-standards.js','hoshino-terrain.js'])vm.runInContext(readFileSync(new URL('../'+file,import.meta.url),'utf8'),c);
const b=JSON.parse(readFileSync(new URL('../data/hoshino-world-design-09.critters.json',import.meta.url),'utf8'));
const t=c.CRITTERS_HOSHINO_TERRAIN.create(b);
test('specialty corridors retain central access, paths and solid biome boundaries',()=>{
 let guided=0;
 for(let y=0;y<b.region.h;y++)for(let x=0;x<b.region.w;x++){
  const cell=t.cell(x,y);
  if(!cell.routeIds.length||!['swamp','rice','desert','volcanic'].includes(cell.terrain))continue;
  const ch=t.chunk(x,y);if(!ch.specialtyGuided)continue;guided++;
  assert.equal(ch.borders[312],0);
  assert(!cell.restriction&&!cell.cutter&&!cell.bridge&&!cell.waterRoute);
  assert(!['stairs','cliff'].includes(cell.elevationKind));
  for(let i=0;i<625;i++){
   if(ch.overlays[i])assert.equal(ch.borders[i],0);
   if(ch.borders[i]){assert.equal(ch.landGrass[i],0);assert.equal(t.passable(t.tile(x*25+i%25,y*25+Math.floor(i/25)),{badges:8,waterCritter:true,saddle:true}),false);}
  }
  for(const [dx,dy,lx,ly] of [[-1,0,0,12],[1,0,24,12],[0,-1,12,0],[0,1,12,24]])if(t.cell(x+dx,y+dy)?.routeIds.length)assert.equal(ch.borders[ly*25+lx],0);
 }
 assert(guided>0);
});
