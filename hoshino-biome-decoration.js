/* Phase 11.28.7: static original atlas scenery for specialist routes. */
(function(root,profiles){
 'use strict';
 function hash(x,y){let h=Math.imul(x+1931,374761393)^Math.imul(y-461,668265263);h=Math.imul(h^(h>>>13),1274126177);return (h^(h>>>16))>>>0;}
 function profile(q,t,woodland){
  if(q?.map!=='region'||!t||t.settlementBoundaryTheme||!t.routeIds?.length||t.routeIds.includes('16a6c7b2-c941-4f0b-ae7e-35c06296a60d')||woodland?.scope(q,t))return null;
  const options=t.routeIds.map(id=>profiles[id]).filter(Boolean);
  if(!options.length)return null;
  const themes=new Set(options.map(p=>p.theme));
  if(t.terrain==='water')return themes.has('wetland')?'wetland':'water';
  if(t.terrain==='beach')return 'coast';
  if(t.terrain==='swamp')return 'wetland';
  if(t.terrain==='snow')return 'alpine';
  if(t.terrain==='rice')return 'farm';
  if(t.terrain==='volcanic')return 'thermal';
  if(t.terrain==='desert')return 'arid';
  if(t.terrain==='mountain')return themes.has('alpine')?'alpine':themes.has('thermal')?'thermal':'quarry';
  if(t.terrain==='rock')return themes.has('arid')?'arid':themes.has('alpine')?'alpine':themes.has('thermal')?'thermal':'quarry';
  if(['grass','forest'].includes(t.terrain))return themes.has('wetland')?'wetland':themes.has('farm')?'farm':themes.has('wind')?'wind':themes.has('coast')?'coast':themes.has('arid')?'arid':themes.has('alpine')?'alpine':null;
  return null;
 }
 // The existing woodland guard also excludes authored marker/patrol cells,
 // locked cutter, stairs, ledges, habitat, connectors and restrictions.
 function safe(t,bp,woodland,cutter){return !!woodland?.safe(t,bp,cutter);}
 function vicinity(t,neighbors){
  const path=neighbors.some(n=>n?.overlay==='path');
  const border=neighbors.some(n=>['forest','cliff','pond'].includes(n?.naturalBorder));
  const shore=neighbors.some(n=>n?.naturalBorder==='pond'||n?.terrain==='water'&&!n?.overlay);
  const edge=neighbors.some(n=>n&&!n.naturalBorder&&!n.overlay&&n.terrain!=='water');
  const flat=neighbors.every(n=>!n||n.level===t.level&&!['cliff','stairs'].includes(n.elevationKind)&&!n.ledgeDirection);
  return {path,border,shore,edge,flat};
 }
 function ground(q,t,bp,woodland,neighbors,cutter=false){
  const theme=profile(q,t,woodland);
  if(!theme||!safe(t,bp,woodland,cutter)||t.naturalBorder||!['grass','forest','beach','swamp','snow'].includes(t.terrain))return null;
  const v=vicinity(t,neighbors);
  const lx=q.x%25,ly=q.y%25,windCorner=theme==='wind'&&/^wind/.test(t.routeDesign||'')&&(lx<7||lx>17)&&(ly<7||ly>17);
  if(!v.flat||(!v.path&&!v.border&&!v.shore&&!windCorner)||neighbors.some(n=>n?.bridge))return null;
  const gx=Math.floor(q.x/5),gy=Math.floor(q.y/5),h=hash(gx,gy);
  if(h%4===0)return null;
  const ax=gx*5+1+(h>>>5)%3,ay=gy*5+1+(h>>>11)%3;
  if(q.x!==ax||q.y!==ay&&!(q.y===ay+1&&h%3===0))return null;
  const n=hash(q.x,q.y);
  if(theme==='coast')return t.terrain==='beach'?'shore-debris':n%3===0?'flower-cluster':'wildflower-grass';
  if(theme==='wetland')return t.terrain==='swamp'?(v.shore?'shore-debris':'fern-cluster'):'fern-cluster';
  if(theme==='farm'||theme==='wind')return t.terrain==='grass'?(n%3===0?'flower-cluster':'wildflower-grass'):null;
  if((theme==='arid'||theme==='alpine')&&t.terrain==='grass')return 'wildflower-grass';
  // Snow shrubs and all rocks are solid-looking; never place on travel floor.
  return null;
 }
 function blocked(q,t,bp,woodland,neighbors,cutter=false){
  const theme=profile(q,t,woodland);
  if(!theme||!safe(t,bp,woodland,cutter))return null;
  const v=vicinity(t,neighbors),h=hash(q.x,q.y);
  if(!v.edge&&!v.path||!v.flat||neighbors.some(n=>n?.bridge))return null;
  if(t.naturalBorder==='pond'&&theme==='wetland')return h%7===0?'lily-cluster':h%5===0?'cattails':null;
  if(t.naturalBorder==='forest'){
   if(theme==='alpine')return t.terrain==='grass'||t.terrain==='forest'?(h%3===0?'moss-rock':'leafy-shrub'):(h%3===0?'snow-boulder':'snow-shrub');
   if(theme==='wetland')return h%4===0?'cattails':'leafy-shrub';
   if(theme==='farm'||theme==='wind')return h%19===0?'hay-bales':'leafy-shrub';
   if(theme==='coast'||theme==='arid')return h%5===0?'fallen-log':'leafy-shrub';
   return null;
  }
  if(t.naturalBorder==='cliff'||!t.naturalBorder&&['rock','mountain','volcanic'].includes(t.terrain)&&!t.alpineTrail&&t.routeIds.every(id=>profiles[id]?.type==='path'||profiles[id]?.type==='bridge')){
   if(h%13!==0)return null;
   if(theme==='alpine')return 'snow-boulder';
   if(theme==='thermal')return 'mineral-outcrop';
   if(theme==='quarry')return h%3===0?'stone-blocks':'mineral-outcrop';
   if(theme==='arid'&&(/^(ancient|summit|desert)/i.test(t.routeDesign||'')||t.routeIds.some(id=>profiles[id]?.theme==='arid')))return 'stone-blocks';
   if(theme==='farm')return h%3===0?'grain-sacks':'hay-bales';
   if(theme==='wind')return 'hay-bales';
   if(theme==='coast'&&t.terrain==='beach')return 'shore-debris';
  }
  return null;
 }
 function prop(o,t,woodland,frame=0){
  if(o?.sourceMap!=='region'||!profile({map:'region'},t,woodland))return null;
  if(o.type==='sign')return 'neutral-signboard';
  if(o.type==='container')return frame>=2?'chest-open':'chest-closed';
  return null;
 }
 const api=Object.freeze({profiles:Object.freeze(profiles),profile,safe,ground,blocked,prop});
 if(typeof module==='object'&&module.exports)module.exports=api;
 root.CRITTERS_BIOME_DECOR=api;
})(typeof globalThis!=='undefined'?globalThis:this,{
  "1c66db0f-d2b6-4d2e-a0bc-e1a20f7a9180": {
    "name": "Route 8",
    "theme": "water",
    "type": "water"
  },
  "b527e6dc-0d1a-486c-be15-2f214eb86efa": {
    "name": "Route 12",
    "theme": "coast",
    "type": "bridge"
  },
  "abb1a78a-c77e-4a1d-b097-a7fa25cd2d8f": {
    "name": "Route 14",
    "theme": "coast",
    "type": "bridge"
  },
  "5623a7f4-b51c-481d-a7c8-5c5c2f066207": {
    "name": "Route 15",
    "theme": "coast",
    "type": "path"
  },
  "29876dfb-8132-4ff2-beab-2dca75218cbb": {
    "name": "Route 16",
    "theme": "coast",
    "type": "bridge"
  },
  "65fcfb26-4f47-44fe-9f45-ab880f8bff64": {
    "name": "Route 17",
    "theme": "coast",
    "type": "bridge"
  },
  "8f4a7991-4155-42e1-b84c-151e47395458": {
    "name": "Route 18",
    "theme": "coast",
    "type": "path"
  },
  "fdfc1bd4-292a-48f0-aeb4-eac71f4c3720": {
    "name": "Route 19",
    "theme": "coast",
    "type": "path"
  },
  "5b6c268a-5d58-4d42-8ce5-748e58e2a3c2": {
    "name": "Route 20",
    "theme": "water",
    "type": "water"
  },
  "f91a1b57-0fd5-418d-83f1-c7028e8077ba": {
    "name": "Route 21",
    "theme": "coast",
    "type": "path"
  },
  "a171193c-e07f-4bcf-8f9b-73b746b47e36": {
    "name": "Route 23",
    "theme": "wetland",
    "type": "path"
  },
  "848edcc5-fc39-4a30-8d2d-ab4b07862558": {
    "name": "Route 24",
    "theme": "wetland",
    "type": "path"
  },
  "276a3856-ca9d-48f2-be20-536c2f5a0cd3": {
    "name": "Route 26",
    "theme": "quarry",
    "type": "path"
  },
  "040996a1-b26c-4853-b00a-68f691bb48e7": {
    "name": "Route 27",
    "theme": "quarry",
    "type": "path"
  },
  "3ed8999d-2eb5-429c-a322-b0fe0996b90e": {
    "name": "Route 28",
    "theme": "quarry",
    "type": "path"
  },
  "7a9b2467-771a-4f88-8d2b-86fb6e18d040": {
    "name": "Route 29",
    "theme": "quarry",
    "type": "path"
  },
  "983e728e-3908-4ec5-8740-b0067c1bbd6e": {
    "name": "Route 31",
    "theme": "quarry",
    "type": "path"
  },
  "07745cd7-4a6e-41b3-a3ad-166ac6c31a93": {
    "name": "Route 33",
    "theme": "thermal",
    "type": "path"
  },
  "227a8ee5-7bc0-443a-8051-48e4f54e1fb1": {
    "name": "Route 34",
    "theme": "thermal",
    "type": "path"
  },
  "725374b6-a991-4fab-91f3-798aca4b0e09": {
    "name": "Route 35",
    "theme": "thermal",
    "type": "path"
  },
  "3679b05b-b164-4bb8-9e29-51c706afebb8": {
    "name": "Route 37",
    "theme": "quarry",
    "type": "path"
  },
  "f20f6562-4387-4cb9-9de8-af40c1815a3f": {
    "name": "Route 38",
    "theme": "water",
    "type": "water"
  },
  "51e85002-e176-4ae3-bfde-f42a2daa912d": {
    "name": "Route 42",
    "theme": "alpine",
    "type": "wilderness"
  },
  "ba804eec-29dd-406c-8503-6309a2e128f7": {
    "name": "Route 43",
    "theme": "alpine",
    "type": "path"
  },
  "a058c7a2-bb82-4d04-8e95-afc734cb3bd8": {
    "name": "Route 44",
    "theme": "alpine",
    "type": "path"
  },
  "5fab7e72-6e21-496a-99ba-a8b1ac84cda1": {
    "name": "Route 45",
    "theme": "alpine",
    "type": "path"
  },
  "09553a9d-8940-4b23-b228-b291f7a6c7ff": {
    "name": "Route 46",
    "theme": "farm",
    "type": "path"
  },
  "348c8513-d66b-47ec-9149-9fad5001adca": {
    "name": "Route 47",
    "theme": "water",
    "type": "water"
  },
  "748abcb1-94d0-4e97-8770-e36fd11c465d": {
    "name": "Route 48",
    "theme": "water",
    "type": "water"
  },
  "96b5cd86-a4a9-4fb0-8ebf-3cf3583e629a": {
    "name": "Route 49",
    "theme": "farm",
    "type": "path"
  },
  "83cc02ef-d30c-46d6-93f1-109cf32b8f7a": {
    "name": "Route 50",
    "theme": "farm",
    "type": "path"
  },
  "d21e854b-c4e4-4912-a431-90e4fa5817e1": {
    "name": "Route 51",
    "theme": "water",
    "type": "water"
  },
  "8f05b7a8-3895-4813-9e88-ab31a1b30a43": {
    "name": "Route 52",
    "theme": "wind",
    "type": "wilderness"
  },
  "bfa32ac9-301f-4a82-8c93-eda0b7d534be": {
    "name": "Route 54",
    "theme": "arid",
    "type": "wilderness"
  },
  "ff881865-adf2-44bc-9f61-f494b3ca2a2d": {
    "name": "Route 55",
    "theme": "arid",
    "type": "path"
  },
  "fd487ba7-4c0b-4bfb-9aa5-7116204f794b": {
    "name": "Ascension Pass",
    "theme": "arid",
    "type": "path"
  },
  "01063a5d-90c6-43f8-8901-3b56afd78b37": {
    "name": "Route 58",
    "theme": "water",
    "type": "water"
  },
  "6e3071fa-04c9-4549-a9c8-37316cbaaf45": {
    "name": "Route 59",
    "theme": "quarry",
    "type": "wilderness"
  },
  "bab56a57-6e89-4026-b6c9-9b6593178dd1": {
    "name": "Route 60",
    "theme": "wetland",
    "type": "wilderness"
  },
  "a4391f55-14de-4b8c-b6a1-d29dfdd9dae5": {
    "name": "Route 61",
    "theme": "quarry",
    "type": "path"
  },
  "92739170-5628-413c-ae38-0c356761de2b": {
    "name": "Route 62",
    "theme": "arid",
    "type": "wilderness"
  },
  "713e643b-1b75-4ab3-95a2-8e346b578b29": {
    "name": "Route 63",
    "theme": "water",
    "type": "water"
  },
  "caeadabe-bfdb-4626-99f5-4b4ae73d0efd": {
    "name": "Route 64",
    "theme": "coast",
    "type": "wilderness"
  },
  "hoshino-rp8-14f4d159a5365fd9b5a4": {
    "name": "Route 60 channel bridge",
    "theme": "wetland",
    "type": "bridge"
  }
});
