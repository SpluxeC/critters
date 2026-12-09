import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const c=vm.createContext({});vm.runInContext(readFileSync(new URL('../actor-visuals.js',import.meta.url),'utf8'),c);
const art=c.CRITTERS_ACTOR_VISUALS;
test('NPC movement interpolates continuously between tiles',()=>{const n={x:5,y:3,fromX:4,fromY:3,walking:true,walkStart:100,walkDuration:220,walkDistance:2};for(let i=0;i<=220;i++){const p=art.npcMotion(n,100+i);assert(Math.abs(p.x-(4+i/220))<1e-9);assert.equal(p.y,3);assert.equal(p.moving,i<220);}assert.equal(art.npcMotion(n,210).distance,2.5);});
test('shared walking gait advances through all frames and stops at idle',()=>{assert.deepEqual([0,.5,1,1.5,2].map(d=>art.gaitPhase(d,true,'walk')),[0,1,2,3,0]);assert.equal(art.gaitPhase(1.5,false),0);assert.equal(art.gaitPhase(1.5,true,'run'),0);});
