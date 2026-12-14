import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'), source=read('game.js'), root={};
for(const file of ['hoshino-settlement-design.js','hoshino-opening-design.js','hoshino-terrain.js','hoshino-settlements.js','hoshino-world-layout.js','hoshino-world-surface.js','hoshino-navigation.js','hoshino-population.js']) vm.runInNewContext(read(file),{window:root});
const actorRoot={};vm.runInNewContext(read('actor-visuals.js'),actorRoot);
const blueprint=JSON.parse(read('data/hoshino-world-design-09.critters.json'));
root.CRITTERS_HOSHINO_SETTLEMENT_DESIGN.apply(blueprint);
const approved=root.CRITTERS_HOSHINO_OPENING_DESIGN.applyApproved(blueprint);
const terrain=root.CRITTERS_HOSHINO_TERRAIN.create(blueprint);
const settlements=root.CRITTERS_HOSHINO_SETTLEMENTS.create(blueprint,terrain);
const layout=root.CRITTERS_HOSHINO_WORLD_LAYOUT.create(blueprint,terrain,settlements);
const surface=root.CRITTERS_HOSHINO_WORLD_SURFACE.create(terrain,layout,JSON.parse(read('data/hoshino-world-connectors.json')));
const cap={badges:8,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true,waterCritter:true,saddle:true,homesteadOwned:true};
const dirs={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
const same=(actual,expected,label)=>assert.equal(JSON.stringify(actual),JSON.stringify(expected),label);
function instantiate(){
 const nav=root.CRITTERS_HOSHINO_NAVIGATION.create(blueprint,terrain,settlements,{map:'region',x:0,y:0},{surface});
 const population=root.CRITTERS_HOSHINO_POPULATION.create(blueprint,nav,terrain);
 nav.setActorProvider(id=>population.actors(id));
 let time=0;
 const saved=[],journeys=[],messages=[];
 const state={area:'village',face:'up',hoshinoPosition:nav.position()};
 const runtime={nav,population,terrain,surface,atlas:{record:(s,to,from)=>journeys.push({to,from})}};
 const c=vm.createContext({
  s:state,hoshinoRuntime:runtime,dirs,performance:{now:()=>time},screen:'game',modal:false,worldTransitionBusy:false,
  doorTransition:null,battle:null,watchLastStep:0,actorVisuals:actorRoot.CRITTERS_ACTOR_VISUALS,narratorBlocking:()=>false,currentHoshinoGym:()=>null,canSwim:()=>true,movementStepInterval:()=>100,setWatchHUDMoving(){},recordWalkingStep(){},save:()=>saved.push(JSON.parse(JSON.stringify(state.hoshinoPosition))),
  // Isolate presentation side effects: navigation, endpoints, facing interaction, and
  // animation timing are real production functions; audio/UI and save IO are not.
  releaseMovement(){},markPlayerInteraction(){},hoshinoCapabilities:()=>cap,hoshinoActive:()=>true,
  hoshinoStoryNpc:()=>false,hoshinoStoryObject:()=>false,gymChallenge:()=>null,
  eclipseHQAvailable:()=>true,notifyWorld:message=>messages.push(message),worldInteractionHits:[],
  say:message=>messages.push(message),warmFrames(){}
 });
 const load=(start,end)=>{
  const a=source.indexOf(start),b=source.indexOf(end,a+start.length);
  assert.ok(a>=0&&b>a,start);vm.runInContext(source.slice(a,b),c);
 };
 load('function beginDoorAnimation(', 'function buildingAnimationArt(');
 load('function finishDoorAnimation(', 'let s=null,screen=');
 load('function hoshinoMotionSample(', 'function hoshinoInteraction(');
 load('function tickHoshinoPopulation(', '// Phase 11.15:');
 load('function hoshinoInteraction(', '// Phase 11.20:');
 load('function hoshinoFacadeDoorBase(', '// Original opening-town facade palettes');
 return {c,nav,state,runtime,saved,journeys,messages,clock:n=>{time=n;}};
}
function walkThrough(h,at,id,elapsed){
 for(const [face,[dx,dy]] of Object.entries(dirs)){
  const p={map:at.map,x:at.x-dx,y:at.y-dy};
  if(!h.nav.restore(p,cap)||!h.nav.localElevationStep(at.map,p.x,p.y,at.x,at.y))continue;
  h.state.face=face;h.state.hoshinoPosition=h.nav.position();
  assert.notEqual(h.c.hoshinoInteraction()?.id,id,'adjacent interaction cannot activate a building');
  h.clock(elapsed);h.c.hoshinoMove(face);
  if(h.runtime.walkEntrance?.target.id!==id)continue;
  same(h.nav.position(),at,'walking reaches actual doorway');
  h.clock(elapsed+99);h.c.tickHoshinoPopulation(elapsed+99);assert.ok(h.runtime.walkEntrance);
  h.clock(elapsed+100);h.c.tickHoshinoPopulation(elapsed+100);assert.equal(h.runtime.walkEntrance,null);
  return true;
 }
 return false;
}

test('every approved town building opens all four frames before entering its exact interior and closes after returning to its exact exterior',()=>{
 const h=instantiate(),{c,runtime,nav,state,saved,journeys}=h;
 const approvedIds=new Set(approved.map(q=>q.id));
 const links=nav.buildingLinks().filter(l=>l.kind==='building'&&approvedIds.has(l.a.map));
 assert.equal(links.length,109);let elapsed=0,adjacentEntries=0,adjacentExits=0;
 for(const link of links){
  const label=nav.mapDetail(link.a.map).settlementTheme+' '+link.name;
  h.clock(elapsed);
  assert.ok(walkThrough(h,link.a,link.id,elapsed),label+' walk into exterior threshold');adjacentEntries++;elapsed+=100;
  assert.ok(c.doorTransition,label+' starts opening');
  same(nav.position(),link.a,label+' remains exterior during opening');
  same(saved.at(-1),link.a,label+' saves exterior threshold before transition');
  for(const [t,frame] of [[0,0],[90,1],[180,2],[270,3],[359,3]]){
   h.clock(elapsed+t);c.finishDoorAnimation();
   same(nav.position(),link.a,label+' does not transition early at '+t);
   assert.equal(c.hoshinoFacadeDoorFrame(link.a.map,link.a.x,link.a.y),frame,label+' opening frame at '+t);
   assert.equal(c.hoshinoFacadeDoorFrame(link.a.map,link.a.x+1,link.a.y),0,label+' other doorway unchanged');
  }
  h.clock(elapsed+360);c.finishDoorAnimation();
  assert.equal(c.doorTransition,null,label+' transition lock clears');
  same(nav.position(),link.b,label+' exact interior');
  same(saved.at(-1),link.b,label+' saves arrival');
  same(journeys.at(-1).to,link.b,label+' records actual interior arrival');
  assert.equal(runtime.closingDoor,null,label+' not closing before exit');
  elapsed+=1000;h.clock(elapsed);
  assert.ok(walkThrough(h,link.b,link.exitId,elapsed),label+' walk into interior threshold');adjacentExits++;elapsed+=100;
  same(nav.position(),link.a,label+' exact exterior return');
  same(saved.at(-1),link.a,label+' saves exact exterior return');
  assert.equal(c.doorTransition,null,label+' no opening lock when exiting');
  for(const [t,frame] of [[0,3],[90,2],[180,1],[270,0],[360,0]]){
   h.clock(elapsed+t);
   assert.equal(c.hoshinoFacadeDoorFrame(link.a.map,link.a.x,link.a.y),frame,label+' closing frame at '+t);
   assert.equal(c.hoshinoFacadeDoorFrame(link.a.map,link.a.x+1,link.a.y),0,label+' other doorway unchanged');
  }
  elapsed+=1000;
 }
 assert.equal(adjacentEntries,109,'all entries require walking onto a doorway');
 assert.equal(adjacentExits,109,'all exits require walking onto a doorway');
 assert.equal(journeys.length,218);
 assert.deepEqual(h.messages,[]);
});
