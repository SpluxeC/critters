/* Phase 11.28.6 — artwork-only woodland/meadow route margins. */
(function(root,routes){
 'use strict';
 const reservedCache=new WeakMap();
 const key=(x,y)=>x+','+y;
 function hash(x,y){let h=Math.imul(x+811,374761393)^Math.imul(y-137,668265263);h=Math.imul(h^(h>>>13),1274126177);return (h^(h>>>16))>>>0;}
 function scope(q,t){
  if(q?.map!=='region'||!t||!['grass','forest'].includes(t.terrain)||!t.routeIds?.length||t.routeIds.some(id=>!routes[id]))return false;
  if(t.settlementBoundaryTheme)return false;
  return true;
 }
 function markerCells(blueprint){
  if(!blueprint?.region)return null;
  if(!reservedCache.has(blueprint)){
   const r=blueprint.region, markers=[...(r.places||[]),...(r.gates||[]),...(r.interactive||[]),...(r.npcs||[]),...(r.npcs||[]).flatMap(n=>n.patrol||[])];
   reservedCache.set(blueprint,new Set(markers.map(p=>key(p.x,p.y))));
  }
  return reservedCache.get(blueprint);
 }
 function safe(t,bp,cutterUnlocked=false){
  const reserved=markerCells(bp);
  return !!t&&!!reserved&&!reserved.has(key(t.cellX,t.cellY))&&!t.overlay&&!t.path&&!t.bridge&&!t.waterRoute&&!t.restriction&&(!t.cutter||cutterUnlocked&&!!t.routeDesign)&&(!t.elevationKind&&!t.level||t.elevationKind==='high'&&t.level>0)&&!t.ledgeDirection&&!t.connectorIds?.length&&!t.landGrass&&t.encounter!=='water'&&!(t.encounter==='land'&&t.landGrass!==false);
 }
 // Jittered six-tile clusters. Same chart coordinates always give the same
 // selection, including across camera movement and chunk seams.
 function ground(q,t,bp,nearPath,nearForest,cutterUnlocked=false){
  if(!scope(q,t)||!safe(t,bp,cutterUnlocked)||t.naturalBorder||(!nearPath&&!nearForest))return null;
  const gx=Math.floor(q.x/6),gy=Math.floor(q.y/6),h=hash(gx,gy);
  if(h%3===0)return null;
  const ax=gx*6+1+(h>>>4)%3,ay=gy*6+1+(h>>>10)%3,dx=q.x-ax,dy=q.y-ay;
  if(!(dx===0&&dy===0||dy===0&&dx===((h>>>16)&1?1:-1)||dx===0&&dy===1&&(h>>>20)%3===0))return null;
  const palette=t.terrain==='forest'||nearForest?['fern-cluster','wildflower-grass','fern-cluster','flower-cluster']:['wildflower-grass','flower-cluster','wildflower-grass','flower-cluster'];
  return palette[(hash(q.x,q.y)>>>8)%palette.length];
 }
 function understory(q,t,bp,edge,cutterUnlocked=false){
  if(!scope(q,t)||!safe(t,bp,cutterUnlocked)||t.naturalBorder!=='forest'||!edge)return null;
  const h=hash(q.x,q.y);
  if(h%7===0)return 'fallen-log';
  if(h%5===0)return 'moss-rock';
  return h%3===0?'fern-cluster':'leafy-shrub';
 }
 function prop(o,t,frame=0){
  if(o?.sourceMap!=='region'||!scope({map:'region'},t))return null;
  if(o.type==='sign')return 'neutral-signboard';
  if(o.type==='container')return frame>=2?'chest-open':'chest-closed';
  return null;
 }
 const api=Object.freeze({routes:Object.freeze(routes),scope,safe,ground,understory,prop});
 if(typeof module==='object'&&module.exports)module.exports=api;
 root.CRITTERS_ROUTE_DECOR=api;
})(typeof globalThis!=='undefined'?globalThis:this,{
  "aacae1f5-7a7f-4c8c-9aae-a2c9e5eb4695": "Route 2",
  "55cd9eab-a534-4f2e-a278-ac9c1d1c65c2": "Route 3",
  "27660086-2c11-4406-b45b-e6bf990cbe0b": "Route 5",
  "6dea3824-4a47-4554-8b11-68ae28819e01": "Route 6",
  "de58c704-b8b9-4bb1-8099-d11cdb6f2850": "Route 7",
  "6de61094-6bb7-46bf-832f-a5373de36538": "Route 9",
  "4f1a3f26-fa77-4502-8b20-db42fbb39054": "Route 10",
  "4cc8f9cf-8b48-411a-9166-28980d3cb3a6": "Route 11",
  "4d6ad88f-ca95-4ce6-ba54-c619ebf40578": "Route 13",
  "8f4a7991-4155-42e1-b84c-151e47395458": "Route 18",
  "74a48c16-a395-4615-a830-a41eb63075da": "Route 22",
  "402d92c2-cc24-4928-aa42-ee4f09a415b5": "Route 25",
  "276a3856-ca9d-48f2-be20-536c2f5a0cd3": "Route 26",
  "ae9c4512-74ed-47a4-8009-c81a83067d9e": "Route 39",
  "0d798646-897e-48c4-b662-6e00fb68613f": "Route 40",
  "60661848-53c3-43f8-a99a-85c4130c6657": "Route 57"
});
