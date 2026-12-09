import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const c=vm.createContext({});
for(const file of ['hoshino-boundary-standards.js','hoshino-terrain.js'])vm.runInContext(readFileSync(new URL('../'+file,import.meta.url),'utf8'),c);
const blueprint=JSON.parse(readFileSync(new URL('../data/hoshino-world-design-09.critters.json',import.meta.url),'utf8'));
const terrain=c.CRITTERS_HOSHINO_TERRAIN.create(blueprint);
test('forest corridor candidates retain their central tile and route-facing exits',()=>{
 let checked=0;
 for(let y=0;y<blueprint.region.h;y++)for(let x=0;x<blueprint.region.w;x++){
  const cell=terrain.cell(x,y);
  if(!['grass','forest'].includes(cell.terrain)||!cell.routeIds.length||cell.restriction||cell.cutter||cell.bridge||cell.waterRoute||['stairs','cliff'].includes(cell.elevationKind))continue;
  const chunk=terrain.chunk(x,y);
  if(chunk.borders.filter(v=>v===1).length<350)continue;
  assert.equal(chunk.borders[312],0);
  const endpoints=[];
  for(const [dx,dy,lx,ly] of [[-1,0,0,12],[1,0,24,12],[0,-1,12,0],[0,1,12,24]])if(terrain.cell(x+dx,y+dy)?.routeIds.length){assert.equal(chunk.borders[ly*25+lx],0);endpoints.push({x:lx,y:ly});}
  assert.equal(c.CRITTERS_BOUNDARY_STANDARDS.reviewMask({width:25,height:25,blocked:chunk.borders,connections:endpoints.map(p=>[{x:12,y:12},p])}).length,0);
  for(let i=0;i<625;i++)if(chunk.overlays[i])assert.equal(chunk.borders[i],0);
  checked++;
 }
 assert(checked>0,'expected at least one dense forest corridor');
});
test('forest boundary tiles are solid and do not contain encounter grass',()=>{
 let checked=0;
 for(let y=0;y<blueprint.region.h;y++)for(let x=0;x<blueprint.region.w;x++){
  const cell=terrain.cell(x,y);if(!cell.routeIds.length||!['grass','forest'].includes(cell.terrain))continue;
  const ch=terrain.chunk(x,y);
  for(let i=0;i<625;i++)if(ch.borders[i]===1){assert.equal(ch.landGrass[i],0);assert.equal(terrain.passable(terrain.tile(x*25+i%25,y*25+Math.floor(i/25)),{badges:8,waterCritter:true,saddle:true}),false);checked++;}
 }
 assert(checked>0);
});
