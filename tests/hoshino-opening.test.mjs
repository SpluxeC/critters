import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import '../hoshino-terrain.js';
import '../hoshino-settlements.js';
import '../hoshino-navigation.js';
import '../hoshino-population.js';
import '../hoshino-opening-design.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const source=read('game.js');
const blueprint=JSON.parse(read('data/hoshino-world-design-09.critters.json'));
const home=blueprint.region.places.find(p=>p.type==='start');
const village=blueprint.region.places.find(p=>p.name==='Village');
const ctx=vm.createContext({window:{CRITTERS_HOSHINO_OPENING_DESIGN:globalThis.CRITTERS_HOSHINO_OPENING_DESIGN},TOWN_ROOMS:{harborTownCenter:{parent:'harborTown',kind:'center'}},SECRET_AREAS:{},console:{warn(){}}});
const a=source.indexOf('function backUpHoshinoSave('),b=source.indexOf('async function enterHoshino(',a);
assert.ok(a>=0&&b>a);
vm.runInContext(source.slice(a,b),ctx);
const starterCap={badges:0,starterReceived:false,rivalBattleCompleted:false,vegetationCutter:false,waterCritter:false,saddle:false};
const cap={...starterCap,starterReceived:true,rivalBattleCompleted:true,introComplete:true};
function fixture(){
 const terrain=globalThis.CRITTERS_HOSHINO_TERRAIN.create(blueprint);
 const settlements=globalThis.CRITTERS_HOSHINO_SETTLEMENTS.create(blueprint,terrain);
 const nav=globalThis.CRITTERS_HOSHINO_NAVIGATION.create(blueprint,terrain,settlements,{map:home.id,x:8,y:6});
 globalThis.CRITTERS_HOSHINO_POPULATION.create(blueprint,nav,terrain);
 return {nav,terrain,settlements};
}
function equal(a,b){assert.deepEqual(JSON.parse(JSON.stringify(a)),b)}
function walkTo(nav,target,cap){
 const p=nav.position(),q=[{x:p.x,y:p.y,path:[]}],seen=new Set([p.x+','+p.y]);
 for(let i=0;i<q.length;i++){
  const n=q[i];
  if(n.x===target.x&&n.y===target.y){
   for(const [dx,dy] of n.path)assert.equal(nav.step(dx,dy,cap),true);
   return true;
  }
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const x=n.x+dx,y=n.y+dy,k=x+','+y;
   if(seen.has(k)||!nav.valid({map:p.map,x,y},cap))continue;
   seen.add(k);q.push({x,y,path:[...n.path,[dx,dy]]});
  }
 }
 return false;
}
test('11.13 fresh adventure reaches authored home door, village and research laboratory',()=>{
 const {nav}=fixture();
 const state={area:'home',starter:null};
 const position=ctx.hoshinoArrival(blueprint,nav,starterCap,state,true);
 equal(position,{map:home.id,x:8,y:6});assert.ok(nav.restore(position,starterCap));
 const links=nav.buildingLinks(),homeLink=links.find(l=>l.b.map===home.id),lab=links.find(l=>l.a.map===village.id&&l.name==='Research laboratory');
 assert.ok(homeLink&&lab);
 assert.ok(walkTo(nav,homeLink.b,starterCap),'home exit reachable');
 assert.ok(nav.transition(homeLink.exitId,starterCap));equal(nav.position(),homeLink.a);
 assert.ok(walkTo(nav,lab.a,starterCap),'lab exterior reachable');
 assert.ok(nav.transition(lab.id,starterCap));equal(nav.position(),lab.b);
 const researcher=nav.detail().npcs.find(n=>n.name==='Researcher');
 assert.equal(nav.tile(researcher.x,researcher.y+1),'counter');
 assert.ok(walkTo(nav,{x:researcher.x,y:researcher.y+2},starterCap),'researcher counter interaction reachable');
 assert.match(source,/n\.name==='Researcher'&&nav\.mapName\(\)==='Research laboratory'\)\s*&&n\.x===x\+v\[0\]/);
 assert.ok(walkTo(nav,lab.b,starterCap));assert.ok(nav.transition(lab.exitId,starterCap));
 const rival=nav.detail().npcs.find(n=>n.quest==='Introductory rival battle');
 assert.ok(walkTo(nav,{x:rival.x,y:rival.y+1},{...starterCap,starterReceived:true}),'authored rival reachable');
});
test('11.13 both village departures require starter and completed rival battle, not a victory',()=>{
 const {nav}=fixture(),portals=nav.links().filter(l=>l.detailId===village.id);
 assert.equal(portals.length,2);
 for(const l of portals){
  assert.ok(nav.restore({map:village.id,...l.local},starterCap));
  assert.equal(nav.transition(l.id,starterCap),false);
  assert.equal(nav.transition(l.id,{...starterCap,starterReceived:true}),false);
  assert.equal(nav.transition(l.id,{...starterCap,rivalBattleCompleted:true}),false);
  const state={starter:'Water',defeated:{},money:250};ctx.completeHoshinoOpening(state);
  assert.equal(state.hoshinoRivalCompleted,true);assert.equal(state.introComplete,true);
  assert.equal(state.defeated.rival,undefined);assert.equal(state.money,250);
  assert.ok(nav.transition(l.id,cap));equal(nav.position(),{map:'region',...l.regional});
 }
});
test('11.13 legacy progress and one-time chest migrate without fabricated rival victory',()=>{
 const state={introComplete:true,starter:'Water',badges:2,defeated:{},money:1290,party:[{id:'partner'}],storage:[{id:'stored'}],inventory:{'Bloom Berry':17},story:{flags:{eclipseIntroduced:true}},discoveries:{'starting-home-bloom-berry-chest':true}};
 const before=structuredClone(state);ctx.prepareHoshinoOpening(state);
 assert.equal(state.hoshinoRivalCompleted,true);
 assert.equal(state.discoveries['hoshino-711d6e81edfc5e0e93c9'],true);
 for(const k of ['party','storage','inventory','money','badges','defeated','story'])equal(state[k],before[k]);
 const {nav}=fixture(),migrated=ctx.hoshinoArrival(blueprint,nav,{...cap,badges:2},{...state,area:'harborTownCenter'},false);
 assert.ok(nav.valid(migrated,{...cap,badges:2}));
 assert.equal(nav.mapDetail(migrated.map).npcs.some(n=>n.type==='healer'),true);
 const same={...state,hoshinoWorldVersion:1,hoshinoPosition:migrated};
 equal(ctx.hoshinoArrival(blueprint,nav,{...cap,badges:2},same,false),JSON.parse(JSON.stringify(migrated)));
 const fresh={hoshinoWorldVersion:1,hoshinoRivalCompleted:false,introComplete:false,starter:'Water'};
 ctx.prepareHoshinoOpening(fresh);assert.equal(fresh.hoshinoRivalCompleted,false);
});
test('11.13 pre-migration backup is retained and storage errors fail closed',()=>{
 const raw=JSON.stringify({area:'town',money:567});
 const store=new Map([['critters-v1',raw]]);
 const storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
 assert.equal(ctx.backUpHoshinoSave(storage),true);
 assert.equal(store.get('critters-v1-before-hoshino-migration'),raw);
 store.set('critters-v1',JSON.stringify({hoshinoWorldVersion:1,money:123}));
 assert.equal(ctx.backUpHoshinoSave(storage),true);
 assert.equal(store.get('critters-v1-before-hoshino-migration'),raw);
 assert.equal(ctx.backUpHoshinoSave({getItem:k=>k==='critters-v1'?raw:null,setItem(){throw Error('quota')}}),false);
 assert.doesNotMatch(source,/Return to original town|function leaveHoshino\(/);
});
