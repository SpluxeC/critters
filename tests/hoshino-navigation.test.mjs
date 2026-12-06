import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import '../hoshino-terrain.js';
import '../hoshino-settlements.js';
import '../hoshino-navigation.js';
import '../hoshino-population.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const blueprint=JSON.parse(read('data/hoshino-world-design-09.critters.json'));
const full={badges:8,starterReceived:true,rivalBattleCompleted:true,vegetationCutter:true,waterCritter:true,saddle:true,introComplete:true,storyFlags:{regionalHistoryRevealed:true,eclipseIntroduced:true,eclipseOperationsComplete:true,dragonStoryComplete:true,primordialStoryComplete:true,beastStoryComplete:true,storyResolved:true},puzzles:{archiveOpened:true,ruinsOpened:true},paragonRegistered:true,paragonCleared:['paragon-1','paragon-2','paragon-3','paragon-4'],defeated:{'eclipse-hq-guard':true,'eclipse-hq-research':true,'eclipse-hq-commander':true},homesteadOwned:true};
const fixture=()=>{
 const terrain=globalThis.CRITTERS_HOSHINO_TERRAIN.create(blueprint);
 const settlements=globalThis.CRITTERS_HOSHINO_SETTLEMENTS.create(blueprint,terrain);
 const portal=settlements.portals()[0],initial={map:portal.placeId,...portal.local};
 const nav=globalThis.CRITTERS_HOSHINO_NAVIGATION.create(blueprint,terrain,settlements,initial);
 return {terrain,settlements,nav,initial};
};
const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
const center=(x,y)=>({x:x*25+12,y:y*25+12});
function cross(terrain,x,y,nx,ny,cap){
 const dx=nx-x,dy=ny-y,a=center(x,y);
 return terrain.canStep(a.x+12*dx,a.y+12*dy,a.x+13*dx,a.y+13*dy,cap);
}
test('Hoshino initializes authored terrain, settlement portals, caves and building links',()=>{
 const {terrain,settlements,nav,initial}=fixture();
 assert.equal(terrain.width,5000);assert.equal(terrain.height,5000);
 assert.equal(settlements.portals().length,30);
 assert.equal(terrain.caves().length,7);
 assert.ok(nav.buildingLinks().length>20);
 assert.ok(nav.valid(initial,full));
});
test('Hoshino all settlement and cave endpoints round trip with full progression',()=>{
 const {nav}=fixture();
 for(const l of nav.links()){
  const a={map:l.detailId,...l.local},b={map:'region',...l.regional};
  assert.ok(nav.restore(a,full),'local '+l.id);
  assert.ok(nav.transition(l.id,full),'exit '+l.id);
  assert.deepEqual(nav.position(),b);
  assert.ok(nav.transition(l.id,full),'return '+l.id);
  assert.deepEqual(nav.position(),a);
 }
});
test('Hoshino building entrance and return endpoints round trip',()=>{
 const {nav}=fixture();
 for(const l of nav.buildingLinks()){
  assert.ok(nav.restore(l.a,full),'exterior '+l.name);
  assert.ok(nav.transition(l.id,full),'enter '+l.name);
  assert.deepEqual(nav.position(),l.b);
  assert.ok(nav.transition(l.exitId,full),'leave '+l.name);
  assert.deepEqual(nav.position(),l.a);
 }
});
test('Hoshino water requires both mount and saddle; Route 65 is Badge 8 gated',()=>{
 const {terrain}=fixture(),a=blueprint.region.routes.find(r=>r.name==='Route 63').points[0],t=terrain.tile(center(a.x,a.y).x,center(a.x,a.y).y);
 assert.equal(terrain.passable(t,{...full,saddle:false}),false);
 assert.equal(terrain.passable(t,{...full,waterCritter:false}),false);
 assert.equal(terrain.passable(t,full),true);
 const p=blueprint.region.places.find(p=>p.name==='Island sanctuary cave');
 assert.equal(terrain.caveEntrance(p.id,{...full,badges:7}),null);
 assert.ok(terrain.caveEntrance(p.id,full));
});
test('Hoshino Route 59 rocky approach, Route 61 summit and Route 64 cave stairs are traversable',()=>{
 const {terrain}=fixture();
 for(const name of ['Route 59','Route 61','Route 64']){
  const p=blueprint.region.routes.find(r=>r.name===name).points;
  for(let i=1;i<p.length;i++){
   let {x,y}=p[i-1],{x:ex,y:ey}=p[i];
   while(x!==ex||y!==ey){
    const nx=x+Math.sign(ex-x),ny=y+Math.sign(ey-y);
    assert.ok(cross(terrain,x,y,nx,ny,full),name+' '+x+','+y+' to '+nx+','+ny);
    x=nx;y=ny;
   }
  }
 }
 assert.ok(cross(terrain,10,47,11,47,full),'Route 59 to summit');
 assert.ok(cross(terrain,151,31,151,32,full),'Route 64 to island cave');
});
test('Hoshino all three legendary markers can be reached from the starting route',()=>{
 const {terrain,settlements}=fixture(),p=settlements.portals()[0].regional;
 const start=[Math.floor(p.x/25),Math.floor(p.y/25)],q=[start],seen=new Set([start.join(',')]);
 const caveLinks=terrain.caves().flatMap(c=>c.ends.length===2?[[c.ends[0],c.ends[1]],[c.ends[1],c.ends[0]]]:[]);
 const add=(x,y)=>{const k=x+','+y;if(!seen.has(k)){seen.add(k);q.push([x,y]);}};
 for(let i=0;i<q.length;i++){
  const [x,y]=q[i];
  for(const [dx,dy] of dirs){
   const nx=x+dx,ny=y+dy;
   if(!seen.has(nx+','+ny)&&cross(terrain,x,y,nx,ny,full))add(nx,ny);
  }
  for(const [a,b] of caveLinks)if(a.x===x&&a.y===y){
   const dest=center(b.x,b.y);if(terrain.passable(terrain.tile(dest.x,dest.y),full))add(b.x,b.y);
  }
 }
 for(const n of blueprint.region.npcs.filter(n=>n.type.startsWith('legendary')))assert.ok(seen.has(n.x+','+n.y),n.name+' is disconnected');
});
test('Hoshino legendary actors are dynamically hidden after capture and never occupy portals',()=>{
 const {terrain,nav}=fixture();
 const b=structuredClone(blueprint),legends=b.region.npcs.filter(n=>n.type.startsWith('legendary'));
 const ids={legendaryDrakoryn:'cr-209-drakoryn',legendaryEonolith:'cr-101-eonolith',legendaryFeralune:'cr-153-feralune'};
 for(const n of legends)n.legendarySpeciesId=ids[n.type];
 const captured=new Set(),pop=globalThis.CRITTERS_HOSHINO_POPULATION.create(b,nav,terrain,n=>!captured.has(n.id));
 for(const n of legends){
  assert.ok(nav.restore({map:'region',...center(n.x,n.y)},full));
  const a=pop.actors().find(a=>a.id===n.id);
  assert.ok(a,n.name);assert.ok(!nav.endpoints().some(p=>p.x===a.x&&p.y===a.y),n.name+' blocks portal');
  assert.equal(nav.valid({map:'region',x:a.x,y:a.y},full),false);
  captured.add(n.id);
  assert.equal(pop.actors().some(a=>a.id===n.id),false);
  assert.ok(nav.valid({map:'region',x:a.x,y:a.y},full));
 }
 const game=read('game.js');
 for(const id of Object.values(ids))assert.match(game,new RegExp("speciesId:'"+id+"'.*level:70"));
});

test('Hoshino headquarters entrance requires all story chapters and allows return',()=>{
 const {nav}=fixture(),l=nav.buildingLinks().find(l=>l.name==='Veil Directorate survey facility');
 assert.ok(l);assert.ok(nav.restore(l.a,full));
 for(const flag of ['eclipseOperationsComplete','dragonStoryComplete','primordialStoryComplete','beastStoryComplete']){
  const cap={...full,storyFlags:{...full.storyFlags,[flag]:false}};
  assert.equal(nav.transition(l.id,cap),false,flag);
 }
 assert.equal(nav.transition(l.id,{...full,badges:5}),false);
 assert.ok(nav.transition(l.id,full));assert.ok(nav.transition(l.exitId,{...full,storyFlags:{}}));
});
test('Hoshino production setup configures eight Gym rosters, history puzzles and three legendary species',()=>{
 const game=read('game.js'),ctx=vm.createContext({});
 const load=(a,b)=>{const i=game.indexOf(a),j=game.indexOf(b,i);assert.ok(i>=0&&j>i,a);vm.runInContext(game.slice(i,j),ctx);};
 load('const GYM_CHALLENGES=','function gymChallenge(');
 load('const ECLIPSE_OPERATIONS=','function eclipseOperationAvailable(');
 load('const ECLIPSE_HQ_OPPONENTS=','function eclipseHQPrerequisites(');
 load('const DRAGON_LEGEND=','function dragonAlreadyCaptured(');
 load('const PRIMORDIAL_LEGEND=','function primordialAlreadyCaptured(');
 load('const BEAST_LEGEND=','function beastAlreadyCaptured(');
 // The definitions are used at initialization; these callbacks are invoked later during actual encounters.
 for(const name of ['dragon','primordial','beast']){
  ctx[name+'EncounterAvailable']=()=>true;ctx[name+'EncounterDialogue']=()=>{};
 }
 load('function hoshinoLegendForActor(','function hoshinoStoryNpc(');
 load('function configureHoshinoGyms(','function currentHoshinoGym(');
 const b=structuredClone(blueprint);
 ctx.configureHoshinoGyms(b);ctx.configureHoshinoStory(b);
 const gyms=b.region.places.filter(p=>p.type==='gym');
 assert.equal(gyms.length,8);
 for(const p of gyms){const m=b.details[p.id];assert.equal(m.hoshinoGym.number,p.gymOrder);assert.ok(m.interactive.some(o=>o.gymAction==='seal'));}
 const maps=Object.values(b.details).flatMap(m=>[m,...m.places.filter(p=>p.interior).map(p=>p.interior)]);
 for(const kind of ['rune','archive-rune'])assert.equal(maps.flatMap(m=>m.interactive).filter(o=>o.storyRuneKind===kind).length,3);
 assert.equal(b.region.npcs.filter(n=>n.legendarySpeciesId).length,3);
});
