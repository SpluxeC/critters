import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const game=readFileSync(new URL('../game.js',import.meta.url),'utf8');
function slice(a,b){const start=game.indexOf(a),end=game.indexOf(b,start);assert.ok(start>=0&&end>start);return game.slice(start,end);}
test('Every regional biome has valid grass and path colors',()=>{
 const c=vm.createContext({T:{grass:0,path:1},isSnowDistrict:a=>a.startsWith('snow'),isVolcanicDistrict:a=>a.startsWith('volcanic')});
 const start=game.indexOf('const REGIONAL_EXPANSION=Object.freeze('),end=game.indexOf('\n});',start)+4;
 assert.ok(start>=0&&end>start);
 vm.runInContext(game.slice(start,end)+'\n'+slice('function expansionGroundColor(','function outdoorChunk('),c);
 const areas=vm.runInContext('Object.keys(REGIONAL_EXPANSION)',c);
 assert.ok(areas.includes('gardenApproach')&&areas.includes('highlandWood'));
 for(const area of areas)for(const tile of [0,1])assert.match(c.expansionGroundColor(area,tile),/^#[0-9a-f]{6}$/i,area);
 assert.equal(c.expansionGroundColor('unknown',0),null);
 vm.runInContext("REGIONAL_EXPANSION.gardenApproach.biome='future-biome'",c);
 assert.equal(c.expansionGroundColor('gardenApproach',0),null);
});
test('An exception cannot permanently stop the world frame pump',()=>{
 let frames=0,draws=0,moves=0,regionalTicks=0,regional=false;const errors=[];
 const noop=()=>{};
 const c=vm.createContext({mapEditor:null,modal:false,narratorBlocking:()=>false,doorTransition:null,worldTransitionBusy:false,showPendingMoveChoice:()=>false,hoshinoRuntime:{groundLayer:{}},tickAmbient:noop,screen:'game',document:{hidden:false},hoshinoActive:()=>regional,tickHoshinoPopulation:()=>regionalTicks++,tickStoryScenes:noop,finishDoorAnimation:noop,tickNpcRoutines:noop,tickEditorTriggers:noop,snowSlideTick:()=>false,stickActive:false,held:{up:true},last:0,movementStepInterval:()=>0,move:()=>moves++,battle:null,renderWorldFrame:()=>{draws++;if(draws===1)throw Error('temporary render problem')},atmospherePreviousFrame:0,lastWorldRender:0,canvasSizeDirty:false,requestAnimationFrame:()=>frames++,console:{error:(...args)=>errors.push(args)}});
 vm.runInContext(slice("let lastWorldFrameError=","// --- Temporary map editor bridge"),c);
 c.loop(1000);assert.equal(frames,1);assert.equal(errors.length,1);assert.equal(c.canvasSizeDirty,true);assert.equal(c.hoshinoRuntime.groundLayer,null);
 c.last=0;c.loop(2000);assert.equal(frames,2);assert.equal(draws,2);assert.equal(moves,2);
 regional=true;c.last=0;c.loop(2500);assert.equal(frames,3);assert.equal(regionalTicks,1);assert.equal(draws,3);assert.equal(moves,3);
 c.mapEditor={active:true,tick:()=>{throw Error('editor error')}};c.loop(3000);assert.equal(frames,4);assert.equal(errors.length,2);
});
