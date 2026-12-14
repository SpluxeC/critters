import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),root={};
const context=vm.createContext(root);root.window=root;
for(const p of ['hoshino-settlement-design.js','hoshino-opening-design.js','hoshino-terrain.js','hoshino-settlements.js','hoshino-world-layout.js','hoshino-world-surface.js','hoshino-navigation.js','hoshino-settlement-composition.js','npc-scenes.js','npc-decoration-scenes.js','hoshino-decoration-benchmark.js','hoshino-settlement-decoration.js','hoshino-fences.js','hoshino-residential-yards.js','hoshino-hinode-spatial.js','hoshino-environment-art.js'])vm.runInContext(read(p),context);
const art=root.CRITTERS_ENVIRONMENT_ART,game=read('game.js');
test('clearance uses canopy overlap, not trunk distance, and never affects rear doors or non-overlapping trees',()=>{
 const p=Object.freeze({tree:true,width:80,height:100,dx:0,seed:42}),e={kind:'building',x:12,y:20};
 for(const [x,y] of [[12,22],[11,22],[13,22],[12,23]]){
  const q=art.entranceCanopyClearance(x,y,p,[e]);assert.equal(q.tree,false);assert.ok(q.shrub&&q.understory&&q.entranceClearance);
 }
 for(const [x,y] of [[12,19],[12,20],[12,24],[15,22]])assert.equal(art.entranceCanopyClearance(x,y,p,[e]),p);
 assert.equal(art.entranceCanopyClearance(12,22,p,[{...e,rear:true}]),p);
 assert.equal(art.entranceCanopyClearance(12,22,p,[{...e,kind:'settlement'}]),p);
 for(const kind of ['cave','facility'])assert.ok(art.entranceCanopyClearance(12,22,p,[{...e,kind}]).entranceClearance);
 const shrub={...p,tree:false};assert.equal(art.entranceCanopyClearance(12,22,shrub,[e]),shrub);assert.equal(p.tree,true);
});
test('runtime applies the clearance in both regional and settlement forest drawing branches',()=>{
 assert.equal((game.match(/art\.entranceCanopyClearance\(x,y,/g)||[]).length,2);
 assert.equal((game.match(/if\(plan\.entranceClearance\)\{art\.drawUnderstory/g)||[]).length,2);
});
test('all projected exterior entrance candidates retain collision, including Hinode Garden cottage',()=>{
 const b=JSON.parse(read('data/hoshino-world-design-09.critters.json'));
 root.CRITTERS_HOSHINO_SETTLEMENT_DESIGN.apply(b);root.CRITTERS_HOSHINO_OPENING_DESIGN.applyApproved(b);
 vm.runInContext(game.slice(game.indexOf('function alignHoshinoBuildingThresholds'),game.indexOf('async function loadHoshino')),context);root.alignHoshinoBuildingThresholds(b);
 const t=root.CRITTERS_HOSHINO_TERRAIN.create(b),s=root.CRITTERS_HOSHINO_SETTLEMENTS.create(b,t),l=root.CRITTERS_HOSHINO_WORLD_LAYOUT.create(b,t,s),surface=root.CRITTERS_HOSHINO_WORLD_SURFACE.create(t,l,JSON.parse(read('data/hoshino-world-connectors.json')));
 root.CRITTERS_HOSHINO_SETTLEMENT_DESIGN.refineBoundaries(b,l.connections(),surface);root.CRITTERS_NPC_SCENES.apply(b,surface);root.CRITTERS_NPC_DECOR_SCENES.apply(b,surface,root.CRITTERS_DECOR_BENCHMARK,root.CRITTERS_SETTLEMENT_DECOR);
 const create=()=>root.CRITTERS_HOSHINO_NAVIGATION.create(b,t,s,{map:'region',x:0,y:0},{surface}),nav=create(),api=root.CRITTERS_RESIDENTIAL_YARDS,composition=root.CRITTERS_SETTLEMENT_COMPOSITION,opts={surface,connectors:l.connections(),legacyCells:(map,m)=>[...(map==='0d5f6b6d-ae76-4f69-9a67-6d8bf2424a31'?root.CRITTERS_DECOR_BENCHMARK.villagePlan(m):root.CRITTERS_SETTLEMENT_DECOR.plan(map,m)).keys()]};
 api.apply(b,nav,composition,opts);api.landscape(b,nav,composition,opts,()=>true);assert.ok(root.CRITTERS_HINODE_SPATIAL.apply(b,create,surface,api.caps));
 const after=create(),cap=api.caps[2],key=(x,y)=>x+','+y,dirs=[[0,-1],[1,0],[0,1],[-1,0]];
 const endpoints=[];
 for(const map of ['region',...Object.keys(b.details)])for(const e of after.endpoints(map)){
  if(e.rear||!['building','cave','facility'].includes(e.kind))continue;
  const p=surface.project({map,x:e.x,y:e.y});if(p)endpoints.push({...e,...p,map});
 }
 assert.ok(Object.values(b.details).filter(m=>m.approvedLayout).length>=14);assert.ok(endpoints.length>=126);
 const kindOf=(q,tile)=>{let kind=typeof tile==='string'?tile:tile?.overlay||tile?.terrain;const m=after.mapDetail(q.map);if(m?.approvedLayout&&!['bridge','forest','rock','mountain','volcanic','wall','cavewall','water'].includes(kind)&&['land','water','boundary'].includes(m.restrictions?.[key(q.x,q.y)])){kind=m.restrictions[key(q.x,q.y)]==='water'?'water':['alpine','quarry','memorial','thermal','championship'].includes(m.settlementTheme)?'rock':'forest';}return kind;};
 const seen=new Set(),gardenHits=new Set();
 for(const e of endpoints)for(let y=e.y+1;y<=e.y+4;y++)for(let x=e.x-3;x<=e.x+3;x++){
  const a=surface.sample(x,y),q=a?.position,tile=a?.tile;if(!tile||!q||after.valid(q,cap)||typeof tile==='object'&&tile.overlay)continue;
  const m=after.mapDetail(q.map),k=key(q.x,q.y),natural=tile.naturalBorder==='forest';if(!natural&&kindOf(q,tile)!=='forest')continue;
  if(m?.residentialYards?.fences?.[k]||m?.hinodeLandscape?.placements?.[k]?.layer==='depth'||(m?.places||[]).some(p=>(p.interior||p.type==='gym'||p.name==='Player home')&&q.x>=p.x&&q.x<p.x+p.w&&q.y>=p.y&&q.y<p.y+p.h))continue;
  if(!natural&&endpoints.some(v=>Math.abs(v.x-x)+Math.abs(v.y-y)<=1))continue;
  if((m?.npcs||[]).some(n=>n.x===q.x&&n.y===q.y)||(m?.interactive||[]).some(n=>n.x===q.x&&n.y===q.y&&n.type!=='door'))continue;
  const neighbors=dirs.map(([dx,dy])=>{const n=surface.sample(x+dx,y+dy);return !!n?.tile&&(natural?n.tile.naturalBorder==='forest':kindOf(n.position,n.tile)==='forest');});
  const p=art.forestPlan(x,y,neighbors,m?.settlementTheme,typeof tile==='object'?tile.terrain:'grass'),next=art.entranceCanopyClearance(x,y,p,[e]);
  if(!next.entranceClearance)continue;
  assert.ok(!next.tree&&next.shrub&&next.understory);assert.equal(after.valid(q,cap),false);assert.equal(surface.sample(x,y).tile instanceof Object?JSON.stringify(surface.sample(x,y).tile):surface.sample(x,y).tile,tile instanceof Object?JSON.stringify(tile):tile);
  seen.add(key(x,y));if(e.map===root.CRITTERS_HINODE_SPATIAL.MAP&&e.name==='Garden cottage')gardenHits.add(k);
 }
 assert.ok(seen.size>=23);for(const k of ['28,29','27,30','29,30'])assert.ok(gardenHits.has(k),k);
});
