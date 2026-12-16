'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{normalizeHabitatPlan,applyNativeHabitat,compileHabitat}=require('./habitat-compiler.cjs');
const config={name:'Lake',rate:10,entries:[{species:'Example',weight:1,min:2,max:3}]};
function fixture(){
 const m={w:8,h:8,terrain:Array(64).fill('grass'),encounters:{'5,5':'water'},encounterConfig:{'5,5':config},restrictions:{},elevation:{},places:[],npcs:[],gates:[],interactive:[]};m.terrain[45]='water';
 const blueprint={details:{town:m},region:{encounters:{'0,0':'water'},encounterConfig:{'0,0':config},places:[],gates:[],npcs:[],interactive:[]}};
 const raw=(x,y)=>({x,y,cellX:Math.floor(x/25),cellY:Math.floor(y/25),terrain:'grass',routeIds:[],level:0,encounter:null,landGrass:false});
 const terrain={passable:(t,cap)=>!!t&&!t.restriction&&(t.terrain!=='water'||!!(cap.waterCritter&&cap.saddle))};
 const surface={project:p=>p.map==='town'?{x:p.x+100,y:p.y}:{x:p.x,y:p.y},sample(x,y){return x>=100?{position:{map:'town',x:x-100,y},tile:m.terrain[y*8+x-100]}:{position:{map:'region',x,y},tile:raw(x,y)}},regionalTile:raw,regionalPassable:(x,y,cap)=>terrain.passable(raw(x,y),cap),localOverride:()=>null};
 const createNav=()=>({endpoints:()=>[],valid(p,cap){return p.map==='region'?surface.regionalPassable(p.x,p.y,cap):terrain.passable({terrain:m.terrain[p.y*8+p.x]},cap)}});
 const rule=(t,m,x,y)=>typeof t==='object'?t.encounter:m?.encounters?.[x+','+y]||null;
 return {m,blueprint,terrain,surface,apply:ops=>applyNativeHabitat(blueprint,terrain,{},surface,{charts:()=>[{id:'town'}]},normalizeHabitatPlan(ops),createNav,(_,r)=>r.tile,rule)};
}
test('native candidate changes fine regional water and local habitat with mount-gated collision',()=>{
 const f=fixture();f.apply([{map:'region',x:10,y:10,before:'grass',after:'water',encounter:'region:0,0'},{map:'town',x:2,y:2,before:'grass',after:'water',encounter:'town:5,5'},{map:'town',x:5,y:5,before:'water',after:'grass',encounter:'none'}]);
 assert.equal(f.surface.sample(10,10).tile.terrain,'water');assert.equal(f.surface.sample(10,10).tile.encounter,'water');assert.equal(f.surface.regionalPassable(10,10,{}),false);assert.equal(f.surface.regionalPassable(10,10,{waterCritter:true,saddle:true}),true);assert.equal(f.surface.sample(11,10).tile.terrain,'grass');assert.equal(f.m.terrain[18],'water');assert.deepEqual(f.m.encounterConfig['2,2'],config);assert.equal(f.m.terrain[45],'grass');assert.equal(f.m.encounters['5,5'],undefined);
});
test('candidate rejects duplicate, protected or incompatible habitat changes before mutation',()=>{
 const f=fixture(),o={map:'town',x:2,y:2,before:'grass',after:'water',encounter:'none'};assert.throws(()=>normalizeHabitatPlan([o,o]));f.m.restrictions['2,2']='boundary';assert.throws(()=>f.apply([o]));assert.equal(f.m.terrain[18],'grass');delete f.m.restrictions['2,2'];assert.throws(()=>f.apply([{...o,after:'grass',encounter:'town:5,5'}]));assert.equal(f.m.terrain[18],'grass');
});
test('candidate loader is staged separately, cannot claim production readiness',()=>{
 const source='async function load(){return {blueprint,terrain,settlements,overlay,layout,surface};\n}\n'.replace('return {','  return {');
 const p=compileHabitat(source,[{map:'region',x:10,y:10,before:'grass',after:'water',encounter:'none'}]);assert.ok(p.candidate.includes('CRITTERS_EDITOR_HABITAT_CANDIDATE'));assert.equal(p.productionReady,false);assert.throws(()=>compileHabitat(p.candidate,p.operations));
});
