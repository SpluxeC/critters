'use strict';
const api=require('../hoshino-decoration-benchmark.js');
(function tests(api){
 const assert=(v,m)=>{if(!v)throw Error(m)};
 const m={w:46,h:34,terrain:Array(46*34).fill('yard'),places:[],interactive:[],npcs:[],gates:[],elevation:{},encounters:{},encounterConfig:{},restrictions:{}};
 for(const [x,y] of [[5,7],[17,8],[16,15],[13,26],[14,29],[15,29],[16,29],[17,29],[18,29],[18,28],[18,27]])m.terrain[y*46+x]='forest';
 const before=JSON.stringify(m),plan=api.villagePlan(m);assert(plan.size===29,'placement count '+plan.size);assert(JSON.stringify(m)===before,'map mutation');
 assert(api.fenceMask(m,18,29)===9,'corner');assert(api.fenceMask(m,15,29)===10,'horizontal');assert(api.fenceMask(m,18,28)===5,'vertical');
 m.interactive.push({x:5,y:5});assert(!api.villagePlan(m).has('5,5'),'interaction protection');m.interactive=[];
 m.encounters['8,23']='wild';assert(!api.villagePlan(m).has('8,23'),'encounter protection');
 m.restrictions['14,29']='land';assert(!api.villagePlan(m).has('14,29'),'restriction protection');
 assert(api.scope({map:api.VILLAGE},'yard')==='village','village');assert(api.scope({map:'region'},{routeIds:[api.ROUTE]})==='route1','route');assert(!api.scope({map:'region'},{routeIds:[api.ROUTE,'other']}),'route overlap');
 const t={terrain:'grass'};assert(api.routeGround(t,true,false,19),'ground');for(const field of ['path','overlay','landGrass','encounter','restriction','cutter','elevationKind','ledgeDirection','bridge'])assert(!api.routeGround({...t,[field]:true},true,true,19),'protected '+field);
 assert(!api.routeGround(t,false,false,19),'no isolated scatter');
 const o={sourceMap:api.VILLAGE,id:'hoshino-711d6e81edfc5e0e93c9',type:'container'};
 assert(api.prop(o,0)==='chest-closed'&&api.prop(o,3)==='chest-open','chest states');assert(!api.prop({...o,sourceMap:'other'},3),'scope chest');
 return true;
})(api);
console.log('Benchmark placement guards passed');
