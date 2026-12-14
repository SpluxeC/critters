'use strict';
// Conservative certificate: removing a connected patch must retain all of
// its formerly adjacent walkable neighbors in one native pedestrian network.
function regionalForestGuard(blueprint,terrain,surface,nav,plants,caps){
 const key=(x,y)=>x+','+y,dirs=[[0,-1],[1,0],[0,1],[-1,0]],blocked=new Map(plants.filter(o=>o.boundary).map(o=>[key(o.x,o.y),o]));
 const markers=new Set([...(blueprint.region.places||[]),...(blueprint.region.gates||[]),...(blueprint.region.interactive||[]),...(blueprint.region.npcs||[]),...(blueprint.region.npcs||[]).flatMap(n=>n.patrol||[])].map(o=>key(o.x,o.y)));
 const endpoints=nav.endpoints('region'),cache=new Map();
 const read=(x,y)=>{const k=key(x,y);if(!cache.has(k)){if(cache.size>=200000)throw Error('Regional forest proof exceeds sample budget; split the draft');cache.set(k,surface.sample(x,y))}return cache.get(k)};
 const safe=t=>t&&t.terrain==='grass'&&!t.overlay&&!t.path&&!t.bridge&&!t.waterRoute&&!t.naturalBorder&&!t.restriction&&!t.cutter&&!t.elevationKind&&!t.level&&!t.ledgeDirection&&!t.encounter&&!t.encounterConfig&&!t.landGrass&&!t.connectorIds?.length&&!t.settlementBoundaryTheme&&!t.editorConstruction&&!t.editorGroundMaterial&&!markers.has(key(t.cellX,t.cellY));
 for(const o of plants){
  const p={map:'region',x:o.x,y:o.y},r=read(o.x,o.y);
  if(r?.position.map!=='region'||!safe(r.tile)||!caps.every(c=>nav.valid(p,c))||endpoints.some(e=>Math.abs(e.x-o.x)<=3&&Math.abs(e.y-o.y)<=4))throw Error('Protected regional forest target '+key(o.x,o.y));
  for(let dy=-3;dy<=3;dy++)for(let dx=-2;dx<=2;dx++){const n=read(o.x+dx,o.y+dy);if(n?.position.map!=='region'||!n.tile||n.tile.connectorIds?.length||n.tile.ledgeDirection||n.tile.settlementBoundaryTheme)throw Error('Regional forest touches protected chart or connector buffer')}
 }
 const seen=new Set();
 for(const [id,origin] of blocked){
  if(seen.has(id))continue;seen.add(id);const group=[origin];
  for(let i=0;i<group.length;i++)for(const [dx,dy] of dirs){const k=key(group[i].x+dx,group[i].y+dy);if(blocked.has(k)&&!seen.has(k)){seen.add(k);group.push(blocked.get(k))}}
  const minX=Math.min(...group.map(o=>o.x))-12,maxX=Math.max(...group.map(o=>o.x))+12,minY=Math.min(...group.map(o=>o.y))-12,maxY=Math.max(...group.map(o=>o.y))+12;
  if((maxX-minX+1)*(maxY-minY+1)>20000)throw Error('Regional boundary patch exceeds detour proof budget; split the draft');
  for(const cap of caps){
   const passCache=new Map(),pass=(x,y)=>{const k=key(x,y);if(!passCache.has(k)){const r=read(x,y);passCache.set(k,r?.position.map==='region'&&!r.tile?.ledgeDirection&&nav.valid(r.position,cap))}return passCache.get(k)};
   const step=(x,y,nx,ny)=>pass(x,y)&&pass(nx,ny)&&terrain.elevationStep(read(x,y).tile,read(nx,ny).tile,nx-x,ny-y)&&terrain.elevationStep(read(nx,ny).tile,read(x,y).tile,x-nx,y-ny);
   const neighbors=new Map();
   for(const o of group)for(const [dx,dy] of dirs){const x=o.x+dx,y=o.y+dy,k=key(x,y);if(!blocked.has(k)&&step(o.x,o.y,x,y))neighbors.set(k,{x,y})}
   if(!neighbors.size)throw Error('Regional forest removes an isolated accessible area');
   const start=neighbors.values().next().value,queue=[start],visited=new Set([key(start.x,start.y)]);
   let remaining=neighbors.size-1;
   for(let i=0;i<queue.length&&remaining;i++)for(const [dx,dy] of dirs){const x=queue[i].x+dx,y=queue[i].y+dy,k=key(x,y);if(x<minX||x>maxX||y<minY||y>maxY||blocked.has(k)||visited.has(k)||!step(queue[i].x,queue[i].y,x,y))continue;visited.add(k);queue.push({x,y});if(neighbors.has(k))remaining--}
   if(remaining)throw Error('Regional forest disconnects existing route access or exceeds bounded detour proof');
  }
 }
 return blocked;
}
// Do not change generated terrain, gates or coarse route definitions.
// Navigation calls the public surface methods; preserve all original results
// except explicitly approved solid cells. Seam guards forbid touching crossing lanes.
function installRegionalForest(surface,blocked){
 const original={sample:surface.sample,regionalTile:surface.regionalTile,regionalPassable:surface.regionalPassable};
 const hit=(x,y)=>blocked.has(x+','+y),decorate=t=>t?{...t,naturalBorder:'forest',landGrass:false}:t;
 surface.regionalTile=(x,y)=>{const t=original.regionalTile.call(surface,x,y);return hit(x,y)?decorate(t):t};
 surface.regionalPassable=(x,y,cap)=>!hit(x,y)&&original.regionalPassable.call(surface,x,y,cap);
 surface.sample=(x,y)=>{const r=original.sample.call(surface,x,y);return hit(x,y)&&r?.position.map==='region'?{...r,tile:decorate(r.tile)}:r};
 return ()=>Object.assign(surface,original);
}
module.exports={regionalForestGuard,installRegionalForest};
