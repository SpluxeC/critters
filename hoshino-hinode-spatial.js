/* 11.29.3 — Hinode spatial composition: public streets, woodland and private garden. */
(function(root){
'use strict';
const MAP='0d5f6b6d-ae76-4f69-9a67-6d8bf2424a31',GARDEN='hoshino-287ca59d800d55ff8190';
const key=(x,y)=>x+','+y,xy=k=>k.split(',').map(Number),D=[[0,-1],[1,0],[0,1],[-1,0]];
const rect=(x0,y0,x1,y1)=>Array.from({length:(x1-x0+1)*(y1-y0+1)},(_,i)=>[x0+i%(x1-x0+1),y0+Math.floor(i/(x1-x0+1))]);
// Align the kitchen garden with the full rear facade; bend the public lane east.
// Three-sided enclosure: the rear wall closes the south edge, not a fence.
const ring=rect(24,19,31,25).filter(([x,y])=>x===24||x===31||y===19);
const rear=[27,24],rearKey=key(...rear),privateCells=rect(25,20,30,24);
const roofPassage=rect(25,23,30,24);
const playerRear=rect(7,4,15,4),playerRail=[...rect(6,3,16,3),[16,4]];
const lane=rect(32,18,34,22),gardenReclaim=rect(29,19,31,22);
const groups=[
 {name:'Southwest orchard',rows:[[22,7,16],[23,6,17],[24,6,18],[25,7,17],[26,6,16],[27,7,17],[28,7,16],[29,8,12]]},
 {name:'Laboratory woodland buffer',rows:[[4,23,26],[5,23,26],[6,24,26],[7,24,26],[8,24,25],[9,24,26],[10,24,25],[11,25,26],[12,25,26]]},
 {name:'Southern wooded edge',rows:[[29,27,31],[29,34,40],[30,27,40]]},
 {name:'West neighborhood buffer',rows:[[11,4,6],[12,5,6],[14,4,5],[15,4,5],[16,4,5]]},
 {name:'North residential edge',rows:[[4,7,9],[4,13,16],[5,17,19],[6,18,19]]},
 {name:'Eastern park edge',rows:[[19,41,42],[20,41,43],[21,43,43],[22,43,43]]}
];
function flood(nav,allowed,start){
 const seen=new Set([start]),q=[start];for(let i=0;i<q.length;i++){const [x,y]=xy(q[i]);for(const [dx,dy] of D){const nx=x+dx,ny=y+dy,k=key(nx,ny);if(!seen.has(k)&&allowed.has(k)&&nav.localElevationStep(MAP,x,y,nx,ny)){seen.add(k);q.push(k);}}}return seen;
}
function validSet(nav,m,cap){const set=new Set();for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++)if(nav.valid({map:MAP,x,y},cap))set.add(key(x,y));return set;}
function apply(blueprint,createNav,surface,caps){
 const m=blueprint.details[MAP],garden=m?.places.find(p=>p.id===GARDEN);
 if(!m?.hinodeLandscape||!garden?.interior||m.hinodeSpatial)return m?.hinodeSpatial||null;
 if(garden.x!==24||garden.y!==23||garden.w!==8||garden.h!==5)return null;
 const landscape=m.hinodeLandscape, yards=m.residentialYards,interior=garden.interior,lot=yards.lots.find(q=>q.id===GARDEN);
 const player=m.places.find(q=>q.name==='Player home'),playerLot=yards.lots.find(q=>q.id===player?.id);
 if(!playerLot||player.x!==7||player.y!==5||player.w!==9||player.h!==5)return null;
 if(!lot||interior.terrain[7]!=='wall'||interior.terrain[interior.w+7]!=='floor')return null;
 const oldNav=createNav(),before=caps.map(cap=>validSet(oldNav,m,cap));
 const baseline=before.map(prior=>{const ends=[...new Set([...oldNav.endpoints(MAP),...surface.seamLanes().filter(q=>q.placeId===MAP).map(q=>q.local)].map(q=>key(q.x,q.y)).filter(k=>prior.has(k)))],components=[];for(const start of ends)if(!components.some(c=>c.reach.has(start)))components.push({start,reach:flood(oldNav,prior,start)});return components.map(c=>({...c,ends:ends.filter(k=>c.reach.has(k))}));});
 const reserved=new Set([...m.interactive,...m.gates,...m.npcs,...m.npcs.flatMap(n=>n.patrol||[])].map(o=>key(o.x,o.y)));
 for(const n of m.npcs)if(n.sceneDecoration)reserved.add(key(n.sceneDecoration.x,n.sceneDecoration.y));
 const inLot=(x,y)=>m.places.some(b=>b.type!=='gate'&&x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h);
 const unreserved=(x,y)=>{const k=key(x,y);return !reserved.has(k)&&!m.restrictions[k]&&!m.elevation[k]&&!m.encounters[k]&&!m.encounterConfig[k]&&!surface.localOverride(MAP,x,y);};
 const canEdit=(x,y)=>unreserved(x,y)&&!inLot(x,y);
 const attach=(x,y)=>x>=garden.x&&x<garden.x+garden.w&&y>=garden.y&&y<=garden.y+2&&unreserved(x,y)&&['grass','yard','path'].includes(m.terrain[y*m.w+x]);
 const existingMask=m.facadeCollision?.[GARDEN];
 // A decoded ground mask remains authoritative. Only the known two-row
 // rear passage is supplied if the art mask was unavailable.
 if(existingMask&&roofPassage.some(([x,y])=>!existingMask[key(x,y)]))return null;
 const eligible=(x,y)=>canEdit(x,y)&&['grass','yard'].includes(m.terrain[y*m.w+x]);
 const reclaim=new Set(gardenReclaim.map(q=>key(...q)));
 if([...ring,...privateCells].some(([x,y])=>!attach(x,y)&&!eligible(x,y)&&!(reclaim.has(key(x,y))&&canEdit(x,y)&&m.terrain[y*m.w+x]==='path')))return null;
 if([...playerRail,...playerRear,...lane].some(([x,y])=>!canEdit(x,y)||!['grass','yard','forest','path'].includes(m.terrain[y*m.w+x])||landscape.solids[key(x,y)]||yards.fences[key(x,y)]))return null;
 const snapshot={facadeCollision:m.facadeCollision,terrain:m.terrain.slice(),fences:{...yards.fences},lotFence:lot.fence.slice(),lotCells:lot.cells.slice(),playerFence:playerLot.fence.slice(),playerCells:playerLot.cells.slice(),placements:{...landscape.placements},solids:{...landscape.solids},materials:{...landscape.materials},interiorTerrain:interior.terrain.slice(),interiorInteractive:interior.interactive.slice(),blossoms:m.interiorBlossomTrees?.slice()};
 const restore=()=>{if(snapshot.facadeCollision===undefined)delete m.facadeCollision;else m.facadeCollision=snapshot.facadeCollision;m.terrain.splice(0,m.terrain.length,...snapshot.terrain);yards.fences=snapshot.fences;lot.fence=snapshot.lotFence;lot.cells=snapshot.lotCells;playerLot.fence=snapshot.playerFence;playerLot.cells=snapshot.playerCells;landscape.placements=snapshot.placements;landscape.solids=snapshot.solids;landscape.materials=snapshot.materials;interior.terrain.splice(0,interior.terrain.length,...snapshot.interiorTerrain);interior.interactive=snapshot.interiorInteractive;if(snapshot.blossoms)m.interiorBlossomTrees=snapshot.blossoms;else delete m.interiorBlossomTrees;delete m.hinodeSpatial;};
 try{
  if(!existingMask)m.facadeCollision={...m.facadeCollision,[GARDEN]:Object.fromEntries(roofPassage.map(q=>[key(...q),true]))};
  const privateSet=new Set(privateCells.map(p=>key(...p))),fenceSet=new Set(ring.map(p=>key(...p)).filter(k=>k!==rearKey)),oldFences=new Set(lot.fence);
  for(const k of oldFences)delete yards.fences[k];
  for(const [x,y] of gardenReclaim)m.terrain[y*m.w+x]='yard';
  for(const [x,y] of lane){const k=key(x,y);m.terrain[y*m.w+x]='path';delete landscape.materials[k];delete landscape.placements[k];}
  // Move the white fence and its planting behind the house. Keep the west
  // end open for walking around the building, even without the facade mask.
  for(const k of playerLot.fence)delete yards.fences[k];
  for(const k of ['6,7','6,8','6,9','5,8','5,9','6,8','6,9']){delete landscape.placements[k];delete landscape.solids[k];delete landscape.materials[k];}
  const playerFence=new Set(playerRail.map(q=>key(...q)));
  for(const [x,y] of playerRail){const k=key(x,y);m.terrain[y*m.w+x]='yard';const mask=D.reduce((n,[dx,dy],i)=>n|(playerFence.has(key(x+dx,y+dy))?1<<i:0),0);yards.fences[k]={x,y,property:player.id,style:playerLot.style,mask};}
  playerLot.fence=[...playerFence];playerLot.cells=playerRear.map(([x,y])=>({x,y}));
  for(const [x,y] of playerRear){m.terrain[y*m.w+x]='yard';if([8,10,12,14].includes(x))landscape.placements[key(x,y)]={owner:player.id,x,y,id:'flower-cluster',layer:'ground'};}
  for(const k of [...fenceSet,...privateSet]){delete landscape.placements[k];delete landscape.solids[k];delete landscape.materials[k];}
  for(const k of fenceSet){const [x,y]=xy(k),mask=D.reduce((n,[dx,dy],i)=>n|(fenceSet.has(key(x+dx,y+dy))?1<<i:0),0);yards.fences[k]={x,y,property:GARDEN,style:'brown',mask};}
  lot.fence=[...fenceSet];lot.cells=privateCells.map(([x,y])=>({x,y}));
  // Keep two accessible crop rows and a clear route from the rear door.
  for(const [x,y,id] of [[25,20,'crop-seedling'],[26,20,'crop-ripe'],[25,21,'crop-ripe'],[26,21,'crop-seedling'],[29,20,'crop-ripe'],[30,20,'crop-seedling'],[29,21,'crop-seedling'],[30,21,'crop-ripe']]){const k=key(x,y);landscape.placements[k]={owner:GARDEN,x,y,id,layer:'ground'};landscape.materials[k]='path';}
  for(const [x,y] of rect(27,20,28,24))landscape.materials[key(x,y)]='stone';
  const backId='hinode-garden-rear-exterior',insideId='hinode-garden-rear-interior';
  interior.terrain[7]='door';
  interior.interactive.push({id:insideId,type:'door',name:'Rear garden door',x:7,y:0,destination:'Private kitchen garden',requirement:'',interaction:'Enter the private garden.'});
  m.hinodeSpatial={privateCells:Object.fromEntries([...privateSet].map(k=>[k,true])),woods:{},rearLinks:[{id:backId,exitId:insideId,kind:'building',name:'Garden cottage rear door',buildingType:'home',rear:true,a:{map:MAP,x:rear[0],y:rear[1]},b:{map:'interior:'+GARDEN,x:7,y:0},requirement:''}],groups:[]};
  const report=m.hinodeSpatial,exclude=new Set([...privateSet,...fenceSet,...playerRear.map(q=>key(...q)),...lane.map(q=>key(...q)),...Object.keys(yards.fences),...Object.keys(landscape.placements),...Object.keys(landscape.materials)]);
  function connected(nav){
   for(let i=0;i<caps.length;i++){
    const now=validSet(nav,m,caps[i]),prior=before[i],publicNow=new Set([...now].filter(k=>!privateSet.has(k)));
    for(const {start,reach:a,ends} of baseline[i]){
     if(ends.some(k=>!publicNow.has(k)))return false;
     // Compare the old connected public area with every remaining public tile.
     // The deliberate private enclosure is excluded from public reachability.
     const z=flood(nav,publicNow,start);
     for(const k of a)if(publicNow.has(k)&&!z.has(k))return false;
    }
   }return true;
  }
  // Compare against frozen pre-change reachability, not the mutable source map.
  let nav=createNav();if(!connected(nav)){restore();return null;}
  for(const group of groups){
   const changed=[],candidates=[];
   for(const [y,x0,x1] of group.rows)for(let x=x0;x<=x1;x++){const k=key(x,y);if(!exclude.has(k)&&eligible(x,y)&&!reserved.has(k))candidates.push(k);}
   const plant=ks=>{for(const k of ks){const [x,y]=xy(k);report.woods[k]=m.terrain[y*m.w+x];m.terrain[y*m.w+x]='forest';}};
   const unplant=ks=>{for(const k of ks){const [x,y]=xy(k);m.terrain[y*m.w+x]=report.woods[k];delete report.woods[k];}};
   const tryPlant=ks=>{if(!ks.length)return;plant(ks);if(connected(nav))changed.push(...ks);else{unplant(ks);if(ks.length>1){const mid=Math.ceil(ks.length/2);tryPlant(ks.slice(0,mid));tryPlant(ks.slice(mid));}}};
   // Expand existing tree edges first. A rejected large group is split into
   // progressively smaller patches instead of abandoning the entire grove.
   const edgeScore=k=>{const [x,y]=xy(k);return D.reduce((n,[dx,dy])=>n+(m.terrain[(y+dy)*m.w+x+dx]==='forest'?1:0),0);};
   candidates.sort((a,b)=>edgeScore(b)-edgeScore(a));
   tryPlant(candidates);
   if(changed.length)report.groups.push({name:group.name,cells:changed});
  }
  // Scattered blossom canopy in the orchard; the rest uses green woodland art.
  m.interiorBlossomTrees=[...new Set([...(m.interiorBlossomTrees||[]),...Object.keys(report.woods).filter(k=>{const [x,y]=xy(k);return y>=22&&y<=29&&x<=18&&(x*3+y*5)%11===0;})])];
  return report;
 }catch(e){restore();throw e;}
}
const api=Object.freeze({MAP,GARDEN,apply,groups,ring,privateCells,rear});
root.CRITTERS_HINODE_SPATIAL=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
