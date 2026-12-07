import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {catalogFromBlueprint,buildLayout,STYLES,CATEGORIES,emptyState,readState,saveVote,currentVote,mergeReviews,lineCells} from '../overworld-review-model.mjs';
const b=JSON.parse(readFileSync(new URL('../data/hoshino-world-design-09.critters.json',import.meta.url)));
const areas=catalogFromBlueprint(b);
test('catalog covers every authored exterior town, cave, forest detail and all regional routes',()=>{
 const routes=areas.filter(a=>a.kind==='route');assert.equal(routes.length,b.region.routes.length);assert.equal(new Set(areas.map(a=>a.id)).size,areas.length);
 for(const p of b.region.places){const d=b.details[p.id];if(d&&((['village','town','city','landmark'].includes(p.type)&&d.kind!=='interior')||['cave','secret'].includes(p.type)))assert(areas.some(a=>a.id===p.id),p.name)}
 for(const c of CATEGORIES)assert(areas.some(a=>a.category===c),c);
});
test('every area has three complete different plans referencing existing map art, never Critter/player art',()=>{
 for(const a of areas){const plans=STYLES.map((_,i)=>buildLayout(a,i));assert.equal(new Set(plans.map(p=>JSON.stringify([p.tiles,p.placements]))).size,3,a.name);
  for(const p of plans){assert.equal(p.tiles.length,p.w*p.h);assert.equal(p.terrain.length,p.w*p.h);assert(p.w>0&&p.h>0);assert.deepEqual(p.terrain,plans[0].terrain);
   for(const path of new Set([...p.tiles,...p.placements.map(o=>o.asset)])){assert(/^assets2?\//.test(path));assert(!path.includes('/critters/')&&!path.includes('/battle-scenes/')&&!/npc-|male\.png|female\.png/.test(path));assert(existsSync(new URL('../'+path,import.meta.url)),path)}
   for(const o of p.placements){if(o.reviewArt){assert(/^review-alternatives\/(ae78d9e|original-dec7)\//.test(o.reviewArt));assert(existsSync(new URL('../'+o.reviewArt,import.meta.url)));}if(o.landmarkGround)assert(existsSync(new URL('../'+o.landmarkGround,import.meta.url)));for(const c of o.components||[]){assert(existsSync(new URL('../'+c.asset,import.meta.url)));if(c.reviewArt)assert(existsSync(new URL('../'+c.reviewArt,import.meta.url)));}assert(o.x>=0&&o.y>=0&&o.x+o.w<=p.w&&o.y+o.h<=p.h,a.name+' '+JSON.stringify(o));}
  }}
});
test('authored structures remain complete at their exact footprints, doors and NPC positions are anchored',()=>{
 for(const a of areas.filter(a=>a.kind==='detail')){
  for(let i=0;i<3;i++){const p=buildLayout(a,i);assert.deepEqual(p.terrain,a.detail.terrain);
   const buildings=p.placements.filter(o=>o.kind==='building');
   assert.equal(buildings.length,a.detail.places.filter(x=>x.type!=='gate').length,a.name);
   for(const place of a.detail.places){if(place.type==='gate')continue;const o=buildings.find(x=>x.ref===place.id);assert(o);assert.deepEqual([o.x,o.y,o.w,o.h],[place.x,place.y,place.w,place.h]);}
   const locked=new Set(p.protectedCells);
   for(const o of [...a.detail.interactive,...a.detail.npcs,...a.detail.gates]){assert(locked.has(o.x+','+o.y));}
   for(const o of p.placements.filter(x=>x.kind!=='building'))for(let y=o.y;y<o.y+o.h;y++)for(let x=o.x;x<o.x+o.w;x++)assert(!locked.has(x+','+y),a.name+' '+o.kind+' '+x+','+y);
  }
 }
});
test('all route corridor study endpoints and source geometry remain reproducible; protected pathway clear',()=>{
 for(const a of areas.filter(a=>a.kind==='route')){const p=buildLayout(a,0);assert.deepEqual(p.coordinates.points,a.route.points);assert.equal(p.coordinates.sourceRouteId,a.id);
  const locked=new Set(p.protectedCells);for(const o of p.placements)for(let y=o.y;y<o.y+o.h;y++)for(let x=o.x;x<o.x+o.w;x++)assert(!locked.has(x+','+y),a.name+' '+o.kind);
 }
 assert.deepEqual(lineCells({x:0,y:0},{x:2,y:2}),[{x:0,y:0},{x:1,y:1},{x:2,y:2}]);
});
test('independent choices, changed revisions, merge and save roundtrip',()=>{
 const s=emptyState(),id=areas[0].id,r='a'.repeat(64),r2='b'.repeat(64);
 assert(saveVote(s,'Kyle',id,0,r));assert(saveVote(s,'Cody',id,2,r));assert(saveVote(s,'Kyle',id,1,r2));
 assert.equal(currentVote(s,'Kyle',id,r).style,0);assert.equal(currentVote(s,'Kyle',id,r2).style,1);assert.equal(currentVote(s,'Cody',id,r).style,2);assert.equal(currentVote(s,'Cody',id,r2),null);
 const copy=readState(JSON.parse(JSON.stringify(s)));assert.equal(currentVote(copy,'Kyle',id,r).style,0);
 const dest=emptyState();assert.equal(mergeReviews(dest,copy),3);assert.equal(mergeReviews(dest,copy),0);assert.equal(currentVote(dest,'Cody',id,r).style,2);
});
