'use strict';
const woodland=require('../hoshino-route-decoration.js'),api=require('../hoshino-biome-decoration.js');
const assert=(v,m)=>{if(!v)throw Error(m)};
const bp={region:{places:[],npcs:[],interactive:[],gates:[]}},q={map:'region',x:100,y:100};
const id=theme=>Object.keys(api.profiles).find(k=>api.profiles[k].theme===theme);
const tile=(theme,terrain,extra={})=>({terrain,routeIds:[id(theme)],cellX:4,cellY:4,level:0,landGrass:false,...extra});
const n=Array(4).fill({terrain:'grass',level:0});
assert(api.profile(q,tile('coast','beach'),woodland)==='coast','coast');
assert(api.profile(q,tile('farm','rice'),woodland)==='farm','rice');
assert(api.profile(q,tile('alpine','snow'),woodland)==='alpine','snow');
assert(api.profile(q,tile('water','water'),woodland)==='water','open water');
assert(!api.profile({...q,map:'local'},tile('coast','beach'),woodland),'local exclusion');
assert(!api.profile(q,{...tile('coast','beach'),routeIds:['16a6c7b2-c941-4f0b-ae7e-35c06296a60d',id('coast')]},woodland),'benchmark exclusion');
assert(!api.profile(q,{...tile('coast','grass'),routeIds:[Object.keys(woodland.routes)[0]]},woodland),'woodland exclusion');
assert(!api.ground(q,tile('water','water'),bp,woodland,n)&&!api.blocked(q,tile('water','water',{naturalBorder:'reef'}),bp,woodland,n),'no swimmer/reef decoration');
assert(!api.ground(q,tile('farm','rice'),bp,woodland,n),'rice terrain unchanged');
for(const [k,v] of Object.entries({overlay:'path',path:true,bridge:true,waterRoute:true,restriction:'land',cutter:true,elevationKind:'stairs',ledgeDirection:'N',connectorIds:['x'],landGrass:true,encounter:'water'})){
 const t=tile('wetland','swamp',{naturalBorder:'pond',[k]:v});assert(!api.safe(t,bp,woodland,false),'guard '+k);assert(!api.blocked(q,t,bp,woodland,n),'blocked '+k);
}
assert(!api.blocked(q,tile('wetland','swamp',{naturalBorder:'pond'}),{region:{gates:[{x:4,y:4}]}},woodland,n),'marker guard');
assert(!api.blocked(q,tile('alpine','snow'),bp,woodland,n),'no rock/shrub on walkable snow');
assert(!api.blocked(q,tile('alpine','mountain',{alpineTrail:true}),bp,woodland,n),'no rocks on alpine trail');
let wind=0;for(let y=0;y<25;y++)for(let x=0;x<25;x++){const p={...q,x,y};if(api.ground(p,tile('wind','grass',{routeDesign:'windClearing'}),bp,woodland,n))wind++;}assert(wind>0,'wind clearing corners');
assert(api.prop({type:'hidden',sourceMap:'region'},tile('coast','beach'),woodland)===null,'hidden stays hidden');
assert(api.prop({type:'container',sourceMap:'region'},tile('coast','beach'),woodland,3)==='chest-open','state');
let shore=0,pond=0,rock=0;for(let y=0;y<40;y++)for(let x=0;x<40;x++){
 const p={...q,x,y},a=tile('coast','beach'),b=tile('wetland','swamp',{naturalBorder:'pond'}),c=tile('thermal','volcanic',{naturalBorder:'cliff'});
 const ns=[{terrain:'grass',level:0,overlay:'path'},...n.slice(1)];const v=api.ground(p,a,bp,woodland,ns);
 assert(v===api.ground(p,a,bp,woodland,ns),'stable');
 if(v)shore++;if(api.blocked(p,b,bp,woodland,n))pond++;if(api.blocked(p,c,bp,woodland,n))rock++;
}
assert(shore>0&&shore<160&&pond>0&&rock>0,'nonzero sparse coverage');
console.log('Biome route decoration guards passed');
