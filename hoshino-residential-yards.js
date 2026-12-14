/* 11.29.2 — property-local cardinal fence footprints. */
(function(root){
'use strict';
const D=[[0,-1],[1,0],[0,1],[-1,0]],key=(x,y)=>x+','+y,point=k=>k.split(',').map(Number),adj=k=>{const [x,y]=point(k);return D.map(([dx,dy])=>key(x+dx,y+dy));};
const full={badges:8,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true,waterCritter:true,saddle:true,homesteadOwned:true},caps=[{}, {...full,waterCritter:false,saddle:false},full];
function graph(nav,map,m,cap){
 const g=new Map();for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++)if(nav.valid({map,x,y},cap))g.set(key(x,y),[]);
 for(const [k,v] of g){const [x,y]=point(k);for(const [dx,dy] of D){const n=key(x+dx,y+dy);if(g.has(n)&&nav.localElevationStep(map,x,y,x+dx,y+dy))v.push(n);}}return g;
}
function safe(graphs,old,added){
 const remove=new Set([...old,...added]);
 for(const g of graphs){
  for(const k of remove)if(g.has(k)&&!g.get(k).some(n=>!remove.has(n)))return false;
  const boundary=new Set();for(const k of added)if(g.has(k))for(const n of adj(k))if(g.has(n)&&!remove.has(n))boundary.add(n);
  function flood(start,blocked){const seen=new Set([start]),q=[start];for(let i=0;i<q.length;i++)for(const n of g.get(q[i])||[])if(!blocked.has(n)&&!seen.has(n)){seen.add(n);q.push(n);}return seen;}
  for(const start of boundary){const before=flood(start,old),after=flood(start,remove);for(const end of boundary)if(before.has(end)&&!after.has(end))return false;}
 }return true;
}
function shapes(h){
 const eligible=new Map(h.cells.filter(q=>q.fenceEligible).map(q=>[key(q.x,q.y),q])),out=new Map();
 const add=(ks,corner)=>{if(ks.some(k=>!eligible.has(k)))return;const signature=[...ks].sort().join(';');if(out.has(signature))return;const cells=ks.map(k=>eligible.get(k)),front=cells.filter(c=>c.side==='south').length,side=cells.filter(c=>c.side==='west'||c.side==='east').length;
 const pref=h.layout==='front'?front*4:h.layout==='side'?side*3:h.layout==='corner'?(corner?12:0):corner?3:0;
 out.set(signature,{ks,score:pref+(corner?2:0)+Math.min(ks.length,h.layout==='partial'?4:5)*2-cells.reduce((n,c)=>n+Math.abs(c.distance-2),0)});};
 for(const q of eligible.values())for(let i=0;i<4;i++){const [dx,dy]=D[i];for(let len=3;len<=5;len++)add(Array.from({length:len},(_,j)=>key(q.x+dx*j,q.y+dy*j)),false);
 for(const turn of [-1,1]){const [ex,ey]=D[(i+turn+4)%4];for(let a=1;a<=2;a++)for(let b=1;b<=2;b++)add([key(q.x,q.y),...Array.from({length:a},(_,j)=>key(q.x+dx*(j+1),q.y+dy*(j+1))),...Array.from({length:b},(_,j)=>key(q.x+ex*(j+1),q.y+ey*(j+1)))],true);}}
 return [...out.values()].sort((a,b)=>b.score-a.score||a.ks.join(';').localeCompare(b.ks.join(';')));
}
function build(map,m,nav,composition,options){
 const plan=composition.compile(map,m,options);if(!plan)return null;
 const graphs=caps.map(c=>graph(nav,map,m,c)),solid=new Set(),records={},lots=[],deferred=[];
 for(const h of plan.homes){
  let chosen=null;
  if(h.fence!=='none'){
   const authored=map===HINODE?hinodeFence(h):null;
   for(const s of [...(authored?[{ks:authored}]:[]),...shapes(h)]){if(s.ks.some(k=>!h.cells.some(c=>key(c.x,c.y)===k&&c.fenceEligible)))continue;if(s.ks.some(k=>solid.has(k)||adj(k).some(n=>solid.has(n))||!graphs[2].has(k)))continue;if(safe(graphs,solid,s.ks)){chosen=s;break;}}
   if(!chosen)deferred.push({id:h.id,name:h.name,reason:'no safe connected 3–5 tile fence'});
  }
  if(chosen){const group=new Set(chosen.ks);for(const k of group){const [x,y]=point(k),mask=D.reduce((n,[dx,dy],i)=>n|(group.has(key(x+dx,y+dy))?1<<i:0),0);solid.add(k);records[k]={x,y,property:h.id,style:h.fence,mask};}}
  const near=h.cells.filter(c=>!solid.has(key(c.x,c.y))&&['grass','yard','sand','snow'].includes(c.terrain)&&(!chosen||adj(key(c.x,c.y)).some(k=>chosen.ks.includes(k))||c.distance<=2));
  const cells=h.layout==='compact'?[]:near.slice(0,h.layout==='utility'?5:8).map(({x,y})=>({x,y}));
  lots.push({id:h.id,name:h.name,layout:h.layout,style:h.fence,fence:chosen?chosen.ks:[],cells});
 }return {map,lots,fences:records,deferred};
}
function apply(blueprint,nav,composition,{surface,connectors,legacyCells=()=>[]}){
 const report=[];for(const map of Object.keys(composition.plans)){const m=blueprint.details[map];if(!m)continue;const plan=build(map,m,nav,composition,{surface,connectors,reservedCells:legacyCells(map,m)});if(plan){m.residentialYards=plan;report.push(plan);}}return report;
}
function placement(m,x,y){return m?.residentialYards?.fences?.[key(x,y)]||null;}

// 11.29.3: authored Hinode property and park art, scoped to the approved map.
const HINODE='0d5f6b6d-ae76-4f69-9a67-6d8bf2424a31';
// A front-side enclosure at the player house and a kitchen-garden enclosure.
// Both remain open at the approach, never enclose the entrance.
function hinodeFence(h){
 if(h.name==='Player home')return ['4,6','4,7','4,8','4,9','4,10','5,10','6,10','7,10','8,10','9,10'];
 if(h.name==='Garden cottage')return ['23,20','23,21','24,20','25,20','26,20','27,20']; 
 return null;
}
const HINODE_ART=[
 // The white-fenced west garden is a planted bed; the mailbox belongs at the entry.
 ['hoshino-0648d223e338579386ab',[[13,10,'mailbox'],[14,10,'flower-cluster'],[15,10,'flower-cluster'],[16,9,'flower-cluster'],[16,8,'flower-cluster'],[16,7,'flower-cluster'],[6,7,'flower-cluster'],[6,8,'flower-cluster'],[6,9,'flower-cluster'],[5,8,'flower-cluster'],[5,9,'flower-cluster']]],
 // Unfenced cottage sitting terrace, planted edges instead of another fence.
 ['hoshino-f16708718edc5afd965c',[[7,17,'wood-bench'],[9,17,'flower-cluster'],[13,17,'flower-cluster'],[14,17,'flower-cluster'],[15,16,'leafy-shrub'],[15,14,'flower-cluster'],[15,15,'flower-cluster']]],
 // A kitchen garden behind the cottage: parallel planted rows and open east aisle.
 ['hoshino-287ca59d800d55ff8190',[[24,21,'crop-seedling'],[25,21,'crop-seedling'],[26,21,'crop-ripe'],[27,21,'crop-ripe'],[25,22,'vegetable-bed'],[26,22,'vegetable-bed'],[27,22,'vegetable-bed'],[30,28,'water-barrel'],[31,28,'woodpile']]],
 // Woodland cottage: low native planting along the side and a separate service pad.
 ['hoshino-36b236d5476e5226a33d',[[34,24,'fern-cluster'],[34,25,'fern-cluster'],[34,23,'fern-cluster'],[41,26,'fern-cluster'],[42,26,'woodpile'],[41,27,'leafy-shrub'],[37,27,'flower-cluster'],[36,27,'flower-cluster']]],
 // Public green: well centered in the paved court, seating off the through-route,
 // and a planted north/south perimeter. The middle row remains a pedestrian aisle.
 [HINODE+':green:0',[[37,16,'village-well'],[35,15,'wood-bench'],[39,18,'wood-bench'],[35,14,'leafy-shrub'],[39,14,'leafy-shrub'],[36,14,'flower-cluster'],[37,14,'flower-cluster'],[38,14,'flower-cluster'],[35,19,'leafy-shrub'],[40,19,'leafy-shrub'],[36,19,'flower-cluster'],[37,19,'flower-cluster'],[38,19,'flower-cluster'],[40,17,'flower-cluster'],[40,18,'flower-cluster']]],
 // Two paved civic frontage pads flank, but never cover, the lab entrance.
 ['hoshino-e56523f09f6152ae8496',[[31,12,'noticeboard'],[32,12,'flower-planter'],[36,12,'flower-planter'],[37,12,'flower-cluster'],[38,12,'flower-cluster'],[30,12,'flower-cluster'],[29,12,'flower-cluster']]]
];
const groundArt=new Set(['flower-cluster','fern-cluster','crop-seedling','crop-ripe']);
const rect=(x0,y0,x1,y1)=>Array.from({length:(x1-x0+1)*(y1-y0+1)},(_,i)=>[x0+i%(x1-x0+1),y0+Math.floor(i/(x1-x0+1))]);
// Larger contiguous changes to existing seamless materials, not individual
// decoration scatter. These are presentation-only and respect reserved cells.
const HINODE_MATERIALS=[
 ['hoshino-0648d223e338579386ab','path',rect(5,8,6,9)],
 ['hoshino-0648d223e338579386ab','stone',rect(13,10,15,10)],
 ['hoshino-f16708718edc5afd965c','stone',rect(6,17,8,17)],
 ['hoshino-287ca59d800d55ff8190','path',rect(24,21,28,22)],
 ['hoshino-287ca59d800d55ff8190','stone',rect(30,28,31,29)],
 ['hoshino-36b236d5476e5226a33d','stone',[[41,26],[42,26],[41,27]]],
 [HINODE+':green:0','path',[[32,17],[32,18],[33,16],[33,17],[33,18],[34,16],[34,17],[34,18]]],
 [HINODE+':green:0','plaza',rect(35,15,39,18)],
 ['hoshino-e56523f09f6152ae8496','plaza',rect(28,12,32,13)],
 ['hoshino-e56523f09f6152ae8496','plaza',[[36,12],[37,12],[38,12],[39,12],[36,13],[37,13],[38,13]]]
];
const landscapeIds=()=>[...new Set(HINODE_ART.flatMap(([,items])=>items.map(q=>q[2])))];
function landscape(blueprint,nav,composition,{surface,connectors},artReady){
 const m=blueprint.details[HINODE];if(!m?.residentialYards||!landscapeIds().every(artReady))return null;
 if(m.hinodeLandscape)return m.hinodeLandscape;
 const fences=m.residentialYards.fences;
 const legacyKeep=Object.fromEntries((m.npcs||[]).filter(n=>n.sceneDecoration).map(n=>[key(n.sceneDecoration.x,n.sceneDecoration.y),true]));
 // Superseded decorative records no longer reserve empty ground in an active composition.
 const plan=composition.compile(HINODE,m,{surface,connectors,reservedCells:[...Object.keys(legacyKeep),...Object.keys(fences)]});if(!plan)return null;
 const zones=new Map([...plan.homes,...plan.parks,...plan.frontages].map(z=>[z.id,z]));
 const graphs=caps.map(c=>graph(nav,HINODE,m,c)),solid=new Set(),placements={},deferred=[],materials={};
 for(const [owner,items] of HINODE_ART){const zone=zones.get(owner),eligible=new Set(zone?.cells.filter(c=>['grass','yard'].includes(c.terrain)).map(c=>key(c.x,c.y)));
  for(const [x,y,id] of items){const k=key(x,y),layer=groundArt.has(id)?'ground':'depth';
   let reason=!eligible.has(k)||placements[k]||!graphs[2].has(k)?'reserved or changed candidate':null;
   // Do not remove an existing fence recovery option.
   if(!reason&&layer==='depth'&&(adj(k).some(n=>fences[n])||!safe(graphs,solid,[k])))reason='navigation or fence recovery';
   if(reason){deferred.push({owner,x,y,id,reason});continue;}
   if(layer==='depth')solid.add(k);
   placements[k]={owner,x,y,id,layer};
  }
 }
 for(const [owner,material,cells] of HINODE_MATERIALS){const eligible=new Set(zones.get(owner)?.cells.filter(c=>['grass','yard'].includes(c.terrain)).map(c=>key(c.x,c.y)));
  for(const [x,y] of cells){const k=key(x,y);if(eligible.has(k)&&graphs[2].has(k)&&!fences[k])materials[k]=material;}
 }
 // Keep legacy NPC scene anchors only. Other decorative props are superseded
 // by the authored compositions; the original atlas fallback remains if inactive.
 m.hinodeLandscape={map:HINODE,placements,materials,legacyKeep,solids:Object.fromEntries([...solid].map(k=>[k,true])),deferred};
 return m.hinodeLandscape;
}
function landscapeMaterial(m,x,y){return m?.hinodeLandscape?.materials?.[key(x,y)]||null;}
function landscapePlacement(m,x,y){return m?.hinodeLandscape?.placements?.[key(x,y)]||null;}
const api=Object.freeze({apply,build,placement,caps,landscape,landscapeIds,landscapePlacement,landscapeMaterial});if(typeof module==='object'&&module.exports)module.exports=api;root.CRITTERS_RESIDENTIAL_YARDS=api;
})(typeof globalThis!=='undefined'?globalThis:this);
