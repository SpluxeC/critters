import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const game=readFileSync(new URL('../game.js',import.meta.url),'utf8');
test('Index sections put Map before Critters and Tools',()=>{
 const source=game.match(/const INDEX_SECTIONS=.*?;/)[0];
 const sections=vm.runInNewContext(source+'JSON.stringify(INDEX_SECTIONS)');
 assert.deepEqual(JSON.parse(sections),[['map','Map'],['clock','Party'],['tools','Tools']]);
 assert.match(game,/let indexMainSection='map'/);
});
test('every fresh field watch opening selects map and resets previous map selection',()=>{
 const source=game.slice(game.indexOf("function index(section='map'){"),game.indexOf('function indexSlotContent('));
 const ctx=vm.createContext({screen:'game',modal:false,battle:null,trainerApproachLocked:()=>false,narratorBlocking:()=>false,routeEvolutionNotices:()=>{},hoshinoActive:()=>true,resetFieldBagSelection:()=>{},renderIndex:()=>{},indexTab:'player',indexMainSection:'tools',mapTravelSelection:'old',atlasZoom:4,indexPageMemory:new Map()});
 vm.runInContext(source+'index()',ctx);
 assert.equal(ctx.indexTab,'clock');assert.equal(ctx.indexMainSection,'map');assert.equal(ctx.mapTravelSelection,null);assert.equal(ctx.atlasZoom,0);
 ctx.indexMainSection='clock';vm.runInContext('index()',ctx);assert.equal(ctx.indexMainSection,'map');
 ctx.battle={};ctx.indexMainSection='tools';vm.runInContext('index()',ctx);assert.equal(ctx.indexMainSection,'tools');
});
test('battle Index still uses only the battle party or item screen',()=>{
 assert.match(game,/battle\.indexOpen=true;indexTab=tab==='items'\?'items':'clock'/);
 assert.match(game,/let content=battleViewing\?\(indexTab==='items'\?indexItems\(\):indexClock\(\)\)/);
 assert.match(game,/if\(!battleViewing&&indexTab==='clock'&&indexMainSection==='map'\)atlasMount/);
});
