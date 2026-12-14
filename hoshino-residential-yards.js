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
   for(const s of shapes(h)){if(s.ks.some(k=>solid.has(k)||adj(k).some(n=>solid.has(n))||!graphs[2].has(k)))continue;if(safe(graphs,solid,s.ks)){chosen=s;break;}}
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
const api=Object.freeze({apply,build,placement,caps});if(typeof module==='object'&&module.exports)module.exports=api;root.CRITTERS_RESIDENTIAL_YARDS=api;
})(typeof globalThis!=='undefined'?globalThis:this);
