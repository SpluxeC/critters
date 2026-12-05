// Phase 10.20: separate, versioned Hoshino preview checkpoints. No legacy save reads/writes.
import {createRuntime} from './mobile.mjs';
import {BATTERIES} from './services.mjs';
export const CHECKPOINT_KEY='critters-hoshino-preview-v1';
const copy=v=>JSON.parse(JSON.stringify(v));
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const check=(yes,message)=>{if(!yes)throw Error(message)};
const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const strings=(v,max=2000)=>Array.isArray(v)&&v.length<=max&&v.every(s=>typeof s==='string'&&s.length<=1024);
const dict=v=>object(v)&&Object.keys(v).length<=2000&&!Object.keys(v).some(k=>['__proto__','constructor','prototype'].includes(k));
const counts=v=>dict(v)&&Object.values(v).every(n=>integer(n,0,100000000));
const members=(list,max)=>Array.isArray(list)&&list.length<=max&&list.every(p=>dict(p)&&typeof p.name==='string'&&p.name.length<=200&&integer(p.hp,0,100000)&&integer(p.maxHp,1,100000)&&p.hp<=p.maxHp&&(p.level===undefined||integer(p.level,1,100))&&(p.movePP===undefined||counts(p.movePP))&&(p.maxPP===undefined||counts(p.maxPP)));
const flags=v=>dict(v)&&Object.values(v).every(x=>typeof x==='boolean');
const actorKeys=n=>new Set([...n.maps].flatMap(([map,list])=>list.map(a=>JSON.stringify([map,a.n.id]))));
export function captureCheckpoint(r,{map,position,arrival=null,state}){
 const {world,npcs:n,services:v,wild}=r;
 check(!n.encounter&&!wild.pending,'Finish the pending battle or dialogue before saving');check(position&&world.worldToAuthored(map,position.x,position.y),'No valid player position');
 return copy({format:'critters-hoshino-preview-checkpoint',version:1,source:world.pack.source.sha256,location:{map,position:{x:position.x,y:position.y},arrival},progression:state,story:{starter:n.starter,flags:n.storyFlags,wins:[...n.storyWins],captured:[...n.captured],sequences:n.sequences,optional:[...n.optionalWins],championship:n.championship,property:n.property,trainers:[...n.won],gyms:[...n.gyms].map(([map,g])=>({map,done:g.done,earned:g.earned,seq:g.seq,values:g.values,lights:g.lights}))},economy:{money:v.money,inventory:v.inventory,modules:v.modules,beam:v.beam,party:v.party,storage:v.storage||[],native:v.native||null,claimed:[...v.claimed]},wildSteps:wild.steps});
}
export function restoreCheckpoint(pack,raw){
 check(typeof raw==='string'&&raw.length<=4000000,'Invalid checkpoint size');const q=JSON.parse(raw);check(q?.format==='critters-hoshino-preview-checkpoint'&&q.version===1&&q.source===pack.source.sha256,'Checkpoint version or blueprint mismatch');
 const {progression:s,story:t,economy:e,location:l}=q;check(object(s)&&integer(s.badges,0,8)&&integer(s.paragonTrials,0,4)&&flags(s.flags)&&['firstCritter','tutorialComplete','vegetationCutter','hasWaterCritter','hasSaddle'].every(k=>typeof s[k]==='boolean'),'Invalid progression');
 check(!s.tutorialComplete||s.firstCritter,'Tutorial requires first Critter');check(!s.vegetationCutter||s.badges>=1,'Cutter requires first badge');
 check(object(t)&&[null,'Water','Rock','Electric'].includes(t.starter)&&flags(t.flags)&&strings(t.wins)&&strings(t.captured,3)&&dict(t.sequences)&&Object.values(t.sequences).every(v=>strings(v,4))&&strings(t.optional)&&strings(t.trainers)&&Array.isArray(t.gyms)&&t.gyms.length===8,'Invalid story state');
 check(object(t.championship)&&typeof t.championship.registered==='boolean'&&typeof t.championship.champion==='boolean'&&typeof t.championship.ceremony==='boolean'&&integer(t.championship.losses,0,1000000)&&strings(t.championship.cleared,4)&&t.championship.cleared.every((v,i)=>v==='paragon-'+(i+1))&&strings(t.championship.outfits,10)&&(!t.championship.champion||t.championship.cleared.length===4)&&(!t.championship.ceremony||t.championship.champion)&&(!t.championship.cleared.length||t.championship.registered),'Invalid championship');
 check(object(t.property)&&typeof t.property.offered==='boolean'&&typeof t.property.owned==='boolean'&&integer(t.property.stage,0,4)&&(!t.property.owned||t.property.offered&&s.badges>=4),'Invalid property');
 check(object(e)&&integer(e.money,0,100000000)&&counts(e.inventory)&&strings(e.modules)&&object(e.beam)&&integer(e.beam.tier,0,3)&&integer(e.beam.charge,0,BATTERIES[e.beam.tier][1])&&members(e.party,8)&&members(e.storage,10000)&&strings(e.claimed)&&(!e.native||dict(e.native)),'Invalid inventory or party');check(integer(q.wildSteps,0,10000000),'Invalid encounter counter');
 const r=createRuntime(pack),{npcs:n,services:v,world,collision}=r;
 check(object(l)&&object(l.position)&&world.worldToAuthored(l.map,l.position.x,l.position.y)&&(l.arrival===null||typeof l.arrival==='string'),'Invalid location');
 const known=actorKeys(n),targets=new Set([...n.storyTargets.values()].map(t=>t.id)),objects=new Set([...v.objects].flatMap(([map,list])=>list.map(o=>JSON.stringify([map,o.id]))));check(t.trainers.every(k=>known.has(k))&&t.wins.every(k=>targets.has(k))&&e.claimed.every(k=>objects.has(k))&&t.captured.every(k=>['cr-209-drakoryn','cr-153-feralune','cr-101-eonolith'].includes(k)),'Unknown saved identity');
 const maps=new Set();for(const g of t.gyms){const target=n.gyms.get(g.map);check(target&&!maps.has(g.map)&&typeof g.done==='boolean'&&typeof g.earned==='boolean'&&strings(g.seq,8)&&strings(g.lights,8)&&Array.isArray(g.values)&&g.values.length===target.values.length&&g.values.every(v=>integer(v,0,2))&&(!g.earned||g.done&&target.number<=s.badges),'Invalid Gym checkpoint');maps.add(g.map);Object.assign(target,{done:g.done,earned:g.earned,seq:g.seq,values:g.values,lights:g.lights})}
 Object.assign(n,{starter:t.starter,storyFlags:t.flags,storyWins:new Set(t.wins),captured:new Set(t.captured),sequences:t.sequences,optionalWins:new Set(t.optional),championship:t.championship,property:t.property,won:new Set(t.trainers)});Object.assign(v,{money:e.money,inventory:e.inventory,modules:e.modules,beam:e.beam,party:e.party,storage:e.storage,native:e.native,claimed:new Set(e.claimed)});r.wild.steps=q.wildSteps;
 const room=collision.rooms.has(l.map),gym=n.gyms.has(l.map);if(room)check(collision.interiorLinks.some(k=>k.id===l.arrival&&k.to.map===l.map),'Missing building return context');if(gym)check(n.gymLinks.some(k=>k.id===l.arrival&&k.map===l.map),'Missing Gym return context');
 const effective={...s,flags:n.flags(s)};check(collision.inspect(l.map,l.position.x,l.position.y,n.state(l.map,effective)).ok,'Saved position is inaccessible');return {runtime:r,location:l,state:s};
}
export function saveCheckpoint(storage,r,context){const raw=JSON.stringify(captureCheckpoint(r,context));restoreCheckpoint(r.world.pack,raw);storage.setItem(CHECKPOINT_KEY,raw);return raw.length}
export function loadCheckpoint(storage,pack){const raw=storage.getItem(CHECKPOINT_KEY);check(raw!==null,'No Hoshino checkpoint found');return restoreCheckpoint(pack,raw)}
