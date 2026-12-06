/* Derived connector geometry preview. Not a production traversal authority.
 * Keeps the authored blueprint immutable. Runtime must still enforce gates, collision,
 * actors, props, local elevation datum and the pier exception before enabling paths. */
(function(root){
'use strict';
function create(blueprint,terrain,layout){
 const dirs=[[1,0],[-1,0],[0,1],[0,-1]],key=(x,y)=>x+','+y,dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
 const routes=new Map(blueprint.region.routes.map(r=>[r.id,r]));
 const occupied=new Map(),plans=[];
 for(const c of layout.connections()){
  const route=routes.get(c.routeId),start=c.exterior,original=c.regional,req=[...new Set([...c.requirements,route.requirement].filter(Boolean))];
  const sig=c.routeId+'|'+req.slice().sort().join('|');
  const zoneLimit=Math.max(terrain.tile(start.x,start.y)?.zone||0,terrain.tile(original.x,original.y)?.zone||0);
  function search(margin){
   const loX=Math.max(0,Math.min(start.x,original.x)-margin),hiX=Math.min(terrain.width-1,Math.max(start.x,original.x)+margin),loY=Math.max(0,Math.min(start.y,original.y)-margin),hiY=Math.min(terrain.height-1,Math.max(start.y,original.y)+margin);
   const cache=new Map();
   function sample(x,y){
    const k=key(x,y);if(cache.has(k))return cache.get(k);
    let result=null;
    if(x>=loX&&x<=hiX&&y>=loY&&y<=hiY&&layout.locate(x,y)?.map==='region'&&(!occupied.has(k)||occupied.get(k)===sig)){
     const t=terrain.tile(x,y);
     if(t&&!['boundary','land','water'].includes(t.restriction)&&t.elevationKind!=='cliff'&&(t.zone||0)<=zoneLimit&&(t.terrain!=='water'||route.type==='bridge')&&(!['rock','mountain','volcanic'].includes(t.terrain)||route.type==='path'||t.path||t.elevationKind==='stairs'||t.terrain==='rock'&&route.type==='wilderness'))result=t;
    }
    cache.set(k,result);return result;
   }
   const isTarget=(x,y,t)=>c.regionalOwner==='region'?x===original.x&&y===original.y:t.routeIds.includes(c.routeId)&&t.path&&dist({x,y},original)<=50;
   if(!sample(start.x,start.y))return null;
   const queue=[start],seen=new Map([[key(start.x,start.y),null]]);let end=null;
   for(let i=0;i<queue.length;i++){
    const p=queue[i],a=sample(p.x,p.y);
    if(isTarget(p.x,p.y,a)){end=p;break;}
    for(const [dx,dy] of dirs){
     const x=p.x+dx,y=p.y+dy,k=key(x,y);if(seen.has(k))continue;
     const n=sample(x,y);if(!n||!terrain.elevationStep(a,n,dx,dy))continue;
     seen.set(k,p);queue.push({x,y});
    }
   }
   if(!end)return null;
   const tiles=[];for(let p=end;p;p=seen.get(key(p.x,p.y)))tiles.push(p);return tiles.reverse();
  }
  const tiles=search(50)||search(125);
  if(!tiles){plans.push({id:c.id,placeId:c.placeId,routeId:c.routeId,requirements:req,status:'blocked',reason:'No four-direction path within search bounds without changing authored restrictions, progression zone or elevation'});continue;}
  for(const p of tiles)occupied.set(key(p.x,p.y),sig);
  const connectionTarget=tiles[tiles.length-1];
  const regionalOverlay=route.type==='path'?'path':route.type==='bridge'?'bridge':null;
  plans.push({id:c.id,placeId:c.placeId,routeId:c.routeId,requirements:req,status:'candidate',routeType:route.type,local:c.inside,regional:original,connectionTarget,tiles,regionalOverlay,requiresPier:c.waterGap,retargeted:dist(connectionTarget,original)!==0});
 }
 return {plans:()=>JSON.parse(JSON.stringify(plans))};
}
root.CRITTERS_HOSHINO_CONNECTORS={create};
})(typeof window==='undefined'?globalThis:window);
