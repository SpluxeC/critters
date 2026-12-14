// Injected ONLY into the local development server's copy of game.js, inside its closure.
// Do not load this file as an independent script or publish it as an editor entrypoint.
window.CRITTERS_HOSHINO_EDITOR_READONLY = (async()=>{
 const native=await loadHoshino();
 const {blueprint,terrain,settlements,surface,layout}=native;
 const nav=window.CRITTERS_HOSHINO_NAVIGATION.create(blueprint,terrain,settlements,{map:'region',x:0,y:0},{surface});
 const population=window.CRITTERS_HOSHINO_POPULATION.create(blueprint,nav,terrain,()=>false);
 const clone=v=>v==null?v:JSON.parse(JSON.stringify(v));
 const chartList=layout.charts();
 const chartIds=new Set(chartList.map(c=>c.id));
 const maps=Object.entries(blueprint.details).flatMap(([id,m])=>[{id,name:blueprint.region.places.find(p=>p.id===id)?.name||id,kind:chartIds.has(id)?'outdoor-chart':m.kind||'detail',w:m.w,h:m.h},...(m.places||[]).filter(p=>p.interior).map(p=>({id:'interior:'+p.id,name:p.name,kind:'interior',w:p.interior.w,h:p.interior.h}))]);
 const context={nav,surface};
 function sample(x,y){
  if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=terrain.width||y>=terrain.height)return null;
  const raw=surface.sample(x,y);if(!raw)return null;
  const q=raw.position,detail=nav.mapDetail(q.map),key=q.x+','+q.y;
  return clone({position:q,tile:raw.tile,visual:hoshinoVisualKind(hoshinoProjectedVisualTile(context,raw)),restriction:detail?.restrictions?.[key]||null,elevation:detail?.elevation?.[key]||null,encounter:detail?.encounters?.[key]||detail?.encounterConfig?.[key]||null});
 }
 function sampleWindow(x,y,w,h,step=1){
  if(![x,y,w,h,step].every(Number.isInteger)||w<1||h<1||step<1||Math.ceil(w/step)*Math.ceil(h/step)>60000)throw Error('Invalid or oversized viewport sample');
  const result=[];for(let yy=y;yy<y+h;yy+=step)for(let xx=x;xx<x+w;xx+=step){const raw=surface.sample(xx,yy);result.push(raw?hoshinoVisualKind(hoshinoProjectedVisualTile(context,raw)):null)}return result;
 }
 function detail(id){const m=nav.mapDetail(id);return m?clone({id,w:m.w,h:m.h,terrain:m.terrain,places:m.places,interactive:m.interactive,npcs:m.npcs,gates:m.gates,restrictions:m.restrictions,elevation:m.elevation,encounters:m.encounters,encounterConfig:m.encounterConfig,residentialYards:m.residentialYards,hinodeLandscape:m.hinodeLandscape,hinodeSpatial:m.hinodeSpatial}):null}
 function entities(id){return clone({footprints:nav.footprints(id),endpoints:nav.endpoints(id),props:population.props(id),actors:population.actors(id)})}
 const registry={legacyPaths:window.CRITTERS_EDITOR_ASSETS||[],legacyAnimations:window.CRITTERS_EDITOR_ANIMATIONS||[],production:{terrain:window.CRITTERS_TERRAIN_ART?.MATERIALS||[],terrainAtlas:window.CRITTERS_TERRAIN_ART?.ATLAS,waterfrontAtlas:window.CRITTERS_WATERFRONT_ART?.ATLAS,mechanismAtlas:window.CRITTERS_INTERACTIVE_ART?.ATLAS,naturalSprites:window.CRITTERS_NATURAL_ART?.SPRITES||{},townThemes:window.CRITTERS_TOWN_ART?.themes||{}}};
 return Object.freeze({
  metadata:()=>clone({width:terrain.width,height:terrain.height,cellSize:terrain.cellSize,tilePixels:S,charts:chartList,maps,connectors:layout.connections().length,seams:surface.seamLanes().length}),
  overview:()=>{const result=[];for(let y=0;y<blueprint.region.h;y++)for(let x=0;x<blueprint.region.w;x++){const c=terrain.cell(x,y);result.push(c?.terrain||blueprint.region.terrain[y*blueprint.region.w+x])}return clone({w:blueprint.region.w,h:blueprint.region.h,tiles:result})},
  sample,sampleWindow,detail,entities,project:p=>clone(surface.project(p)),locate:(x,y)=>clone(surface.locate(x,y)),assetRegistry:()=>clone(registry)
 });
})();
