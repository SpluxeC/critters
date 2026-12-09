// Review-only layouts sourced from Hoshino's authoritative authored blueprint.
// Proposals retain terrain geometry, entrances, building footprints and NPC/quest anchors.
import {HISTORICAL_DESIGNS} from './map-asset-review-history.mjs?v=ae78d9e';
import {ORIGINAL_DESIGNS} from './map-review-originals.mjs';
import './hoshino-navigation.js';
export const PLAN_VERSION='hoshino-overworld-review-v1';
export const STORAGE_KEY='critters-overworld-review-v1';
export const REVIEWERS=['Kyle','Cody'];
export const STYLES=[
 {id:'classic',name:'Classic',description:'Clean routes and plaza edges, tidy landscaping, bright roofs.'},
 {id:'garden',name:'Garden',description:'Lush landscaping and newly created original pixel artwork where available.'},
 {id:'heritage',name:'Heritage',description:'Stone paths, lanterns, and the detailed earlier building art where available.'}
];
export const CATEGORIES=['Towns & villages','Woods & ruins','Caves','Grass & land routes','Water & coast routes','Mountain & tunnel routes'];
const P=n=>'assets/'+n+'.png', tree=n=>P('outdoor-scenery/outdoor-tree-'+n),door=n=>'assets2/interactive-animated/building-doors/'+n+'-closed.png';
const seed=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const rnd=(x,y,s)=>{let n=Math.imul(x+17,374761393)^Math.imul(y+11,668265263)^s;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296};
const isInt=n=>Number.isInteger(n);
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const key=(x,y)=>x+','+y;
export function lineCells(a,b){
 let x=Math.round(a.x),y=Math.round(a.y),tx=Math.round(b.x),ty=Math.round(b.y);const pts=[],dx=Math.abs(tx-x),dy=-Math.abs(ty-y),sx=x<tx?1:-1,sy=y<ty?1:-1;
 let e=dx+dy;while(true){pts.push({x,y});if(x===tx&&y===ty)break;const e2=2*e;if(e2>=dy){e+=dy;x+=sx}if(e2<=dx){e+=dx;y+=sy}}
 return pts;
}
function routePoints(r){return r.points.flatMap((p,i)=>i?lineCells(r.points[i-1],p):[p]);}
function categoryForRoute(r,region){
 const pts=routePoints(r),counts={};for(const p of pts){const t=region.terrain[p.y*region.w+p.x];counts[t]=(counts[t]||0)+1}
 const majority=Object.entries(counts).sort((a,b)=>b[1]-a[1])[0]?.[0];
 if(r.type==='water'||r.type==='bridge'||majority==='water'||majority==='beach')return CATEGORIES[4];
 if(r.type==='tunnel'||['mountain','rock','volcanic','snow'].includes(majority))return CATEGORIES[5];
 if(majority==='forest'||majority==='swamp')return CATEGORIES[1];
 return CATEGORIES[3];
}
export function catalogFromBlueprint(b){
 if(!b?.region||!b?.details||!Array.isArray(b.region.places)||!Array.isArray(b.region.routes))throw Error('Hoshino blueprint unavailable');
 const items=[];
 for(const p of b.region.places){
  const d=b.details[p.id];if(!d)continue;
  let category;
  if(p.type==='cave')category=CATEGORIES[2];
  else if(p.type==='secret')category=CATEGORIES[1];
  else if(['village','town','city','landmark'].includes(p.type)&&d.kind!=='interior')category=CATEGORIES[0];
  else continue;
  const caveRoutes=[...new Set((d.interactive||[]).flatMap(x=>[...String(x.destination||'').matchAll(/Route (\d+)/gi)].map(m=>m[1])))];
  const name=p.type==='cave'&&p.name==='Cave entrance'?(caveRoutes.length?'Route '+caveRoutes.join(' / ')+' Cave':'Cave at '+p.x+', '+p.y):globalThis.CRITTERS_HOSHINO_NAVIGATION.placeName(p);
  items.push({id:p.id,name,category,kind:'detail',place:p,detail:d});
 }
 for(const r of b.region.routes){
  if(!Array.isArray(r.points)||!r.points.length)continue;
  items.push({id:r.id,name:r.name||r.type,category:categoryForRoute(r,b.region),kind:'route',route:r,region:b.region});
 }
 return items.sort((a,b)=>CATEGORIES.indexOf(a.category)-CATEGORIES.indexOf(b.category)||a.name.localeCompare(b.name,undefined,{numeric:true}));
}
function buildRouteGrid(a){
 const r=a.route,region=a.region,pts=routePoints(r);
 const minX=clamp(Math.min(...pts.map(p=>p.x))-1,0,region.w-1),minY=clamp(Math.min(...pts.map(p=>p.y))-1,0,region.h-1);
 const maxX=clamp(Math.max(...pts.map(p=>p.x))+1,0,region.w-1),maxY=clamp(Math.max(...pts.map(p=>p.y))+1,0,region.h-1);
 const spanX=maxX-minX+1,spanY=maxY-minY+1,s=clamp(Math.floor(52/Math.max(spanX,spanY)),2,5);
 const w=spanX*s,h=spanY*s,terrain=[],encounters={},protectedCells=new Set(),path=[];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const rx=minX+Math.floor(x/s),ry=minY+Math.floor(y/s),t=region.terrain[ry*region.w+rx]||'grass';
  terrain.push(t);
  if(region.encounters?.[key(rx,ry)]==='land'&&['grass','forest','rice','swamp'].includes(t))encounters[key(x,y)]='land';
 }
 const fine=pts.map(p=>({x:(p.x-minX)*s+Math.floor(s/2),y:(p.y-minY)*s+Math.floor(s/2)}));
 for(let i=0;i<fine.length;i++)for(const p of (i?lineCells(fine[i-1],fine[i]):[fine[i]])){
  path.push(p);
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   const x=p.x+dx,y=p.y+dy;if(x<0||y<0||x>=w||y>=h)continue;
   const t=terrain[y*w+x];terrain[y*w+x]=t==='water'?(r.type==='water'?'water':'bridge'):r.type==='tunnel'?'cavefloor':'road';
   protectedCells.add(key(x,y));delete encounters[key(x,y)];
  }
 }
 // Route endpoint anchors are retained and visually marked. Do not move any regional location.
 const endpoints=[fine[0],fine.at(-1)].filter(Boolean).map((p,i)=>({...p,name:i?'Route end':'Route start',type:'gate'}));
 return {w,h,terrain,encounters,places:[],interactive:endpoints,npcs:[],gates:[],restrictions:{},protectedCells,coordinates:{type:'regional-corridor-study',regionOrigin:{x:minX,y:minY},previewCellsPerRegionCell:s,sourceRouteId:r.id,points:r.points,requirement:r.requirement||'',from:r.from||'',to:r.to||''}};
}
function buildDetailGrid(a){
 const d=a.detail;return {w:d.w,h:d.h,terrain:d.terrain.slice(),encounters:d.encounters||{},places:d.places||[],interactive:d.interactive||[],npcs:d.npcs||[],gates:d.gates||[],restrictions:d.restrictions||{},protectedCells:new Set(),coordinates:{type:'authored-area-tiles',areaId:a.id,place:{x:a.place.x,y:a.place.y},sourceDimensions:[d.w,d.h]}};
}
const THEMES=[
 {grass:'grass-plain',yard:'grass-01',water:'water-01',bridge:'planks-01',road:'dirt-path',plaza:'stone-path-full',forest:'grass-lush',cavefloor:'ruin-floor-01',cavewall:'cliff-high-01',house:['house-terracotta','house-slate','house-sage-porch'],tree:['1-026','2-052','3-018'],flower:'flowerbed-blue',lantern:'lantern-post',rock:'rock-small',bench:'wooden-bench',space:3},
 {grass:'grass-01',yard:'grass-lush',water:'water-03',bridge:'planks-02',road:'paving-02',plaza:'paving-01',forest:'grass-lush',cavefloor:'ruin-floor-02',cavewall:'cliff-high-02',house:['house-sage-porch','house-terracotta','house-sage-porch'],tree:['2-054','2-057','2-054'],flower:'flowerbed-pink',lantern:'lantern-post',rock:'rock-moss',bench:'wooden-bench',space:2},
 {grass:'grass-plain',yard:'grass-plain',water:'water-06',bridge:'planks-03',road:'stone-path-full',plaza:'brick-path',forest:'grass-01',cavefloor:'stone-b',cavewall:'cliff-high-01',house:['house-slate','house-terracotta','house-slate'],tree:['3-018','3-030','1-028'],flower:'flowerbed-sunflower',lantern:'lantern-stone',rock:'rocks-cluster',bench:'wooden-bench',space:3}
];
function terrainAsset(t,theme){
 const n=theme[t]||({water:'water-01',beach:'sand-full',sand:'sand-full',desert:'sand-full',rock:'stone-a',mountain:'cliff-high-01',snow:'stone-a',swamp:'grass-lush',rice:'paddy-01',volcanic:'ruin-floor-02',wall:'cliff-high-01',floor:'wood-floor-01',door:'stone-path-full',bridge:'planks-01'})[t]||theme.grass;
 return P(n);
}
function houseArt(p,theme,i,style){
 if(p.type==='home')return P(style===1?'house-terracotta':theme.house[i%theme.house.length]);
 if(p.type==='lab')return P(['lab-blue','lab-green','lab-purple'][style]);
 if(p.type==='center')return door('critter-center');
 if(p.type==='shop')return P(['shop-blue','shop-blue','shop-red'][style]);
 if(p.type==='gym')return /grass/i.test(p.name)?door('grass-gym'):P(['lab-blue','lab-green','lab-red'][style]);
 if(p.type==='landmark')return P(/garden/i.test(p.name)?'fountain-stone':'open-shelter');
 if(/ruin/i.test(p.name))return P('ruin-arch');
 return P(['barn-cream','barn-blue','barn-blue'][style]);
}
export function buildLayout(area,styleIndex){
 if(!STYLES[styleIndex])throw Error('Invalid layout style');
 const d=area.kind==='route'?buildRouteGrid(area):buildDetailGrid(area);
 const theme=THEMES[styleIndex],s=seed(area.id+'|'+styleIndex),w=d.w,h=d.h,placements=[],labels=[],occupied=new Set(),locked=new Set(d.protectedCells);
 const inBounds=(x,y)=>x>=0&&y>=0&&x<w&&y<h;
 const terrainAt=(x,y)=>inBounds(x,y)?d.terrain[y*w+x]:'void';
 const mark=(set,x,y,ww,hh)=>{for(let yy=Math.floor(y);yy<Math.ceil(y+hh);yy++)for(let xx=Math.floor(x);xx<Math.ceil(x+ww);xx++)if(inBounds(xx,yy))set.add(key(xx,yy));};
 const reserve=(x,y,ww,hh)=>mark(locked,x,y,ww,hh);
 for(const p of d.places){reserve(p.x-1,p.y-1,p.w+2,p.h+3);}
 for(const p of [...d.interactive,...d.npcs,...d.gates])reserve(p.x-1,p.y-1,3,3);
 const obj=(asset,x,y,ww=1,hh=1,kind='decor',extra={})=>{
  const earlier=styleIndex===2&&kind==='building'&&HISTORICAL_DESIGNS[asset];
  placements.push({asset,x,y,w:ww,h:hh,kind,...(earlier?{reviewArt:earlier.path,reviewArtSource:earlier.sha}:{}),...extra});mark(occupied,x,y,ww,hh);
 };
 const free=(x,y,ww,hh,allowed=null)=>{for(let yy=Math.floor(y);yy<Math.ceil(y+hh);yy++)for(let xx=Math.floor(x);xx<Math.ceil(x+ww);xx++)if(!inBounds(xx,yy)||locked.has(key(xx,yy))||occupied.has(key(xx,yy))||d.encounters[key(xx,yy)]==='land'||(allowed&&!allowed.includes(terrainAt(xx,yy))))return false;return true;};
 // Complete authored settlement, including every building/landmark and named gate.
 let index=0;
 for(const p of d.places){
  labels.push({x:p.x+p.w/2,y:p.y+p.h,name:p.name,type:p.type,id:p.id});
  if(p.type==='gate')continue;
  const extra={ref:p.id,name:p.name,role:p.type,authoredFootprint:true};
   if(p.type==='landmark'||/ruin/i.test(p.name)){
    const comp=[],centerX=p.x+Math.floor(p.w/2),centerY=p.y+Math.floor(p.h/2);
    const add=(n,x,y,ww=1,hh=1)=>comp.push({asset:P(n),x,y,w:ww,h:hh,kind:'landmark-component'});
    if(/ruin/i.test(p.name)){
     const ruinStyle=['ruin-paving','ruin-floor-01','ruin-floor-02'][styleIndex];
     extra.landmarkGround=P(ruinStyle);
     add('ruin-arch',centerX-1,p.y+1,2,2);
     for(const x of [p.x+1,p.x+p.w-2])for(const y of [p.y+1,p.y+p.h-2])add(styleIndex===1?'ruin-column-broken':'ruin-column-base',x,y);
     add('ruin-inscription',centerX,centerY,1,1);
     add(styleIndex===2?'ruin-circle':'rubble-01',centerX-1,p.y+p.h-2,2,1);
    }else if(/garden/i.test(p.name)){extra.landmarkGround=P(theme.yard);add('fountain-stone',centerX-1,centerY-1,2,2);for(const x of [p.x+1,p.x+p.w-2])for(const y of [p.y+1,p.y+p.h-2])add(theme.flower,x,y);}
    else{extra.landmarkGround=P(theme.plaza);add('open-shelter',p.x+1,p.y+1,Math.max(2,p.w-2),Math.min(2,p.h-1));add('crate',p.x+1,p.y+p.h-1);add('barrel',p.x+p.w-2,p.y+p.h-1);}
    extra.components=comp;
   }
   obj(houseArt(p,theme,index++,styleIndex),p.x,p.y,p.w,p.h,'building',extra);
 }
 for(const p of d.interactive)if(p.type==='door'||p.type==='gate')labels.push({x:p.x+.5,y:p.y+.5,name:p.destination||p.name,type:'entrance',id:p.id||''});
 for(const p of d.gates)labels.push({x:p.x+.5,y:p.y+.5,name:p.name,type:'gate',id:p.id||''});
 for(const p of d.npcs)labels.push({x:p.x+.5,y:p.y+.5,name:p.name,type:'npc',id:p.id||''});
 // Designed front gardens and street furniture: each style uses an intentional
 // pattern around homes, with enough separation to preserve original thresholds.
 if(area.category===CATEGORIES[0]){
  for(const p of d.places.filter(v=>v.type==='home'||v.type==='public'||v.type==='lab')){
   const gardenY=p.y+p.h+3;
   for(let dx=0;dx<p.w;dx+=styleIndex===1?2:3){
    const x=p.x+dx, yy=gardenY;
    if(free(x,yy,1,1,['grass','yard'])&&!d.encounters[key(x,yy)]){
     obj(P(styleIndex===2?theme.lantern:theme.flower),x,yy,1,1,'front-garden');
    }
   }
  }
 }
 // Complete designed outdoor courts, not just isolated props: each style has
 // a different arranged planting/civic feature in currently open grass/yard.
 if(area.category===CATEGORIES[0]){
  const candidates=[];for(let y=3;y<h-6;y++)for(let x=3;x<w-7;x++)if(free(x,y,5,4,['grass','yard'])){
   const adjacentRoad=[terrainAt(x-1,y+1),terrainAt(x+5,y+1),terrainAt(x+2,y-1),terrainAt(x+2,y+4)].some(t=>['road','plaza'].includes(t));
   candidates.push({x,y,score:(adjacentRoad?3:0)+rnd(x,y,s+862)});
  }
  candidates.sort((a,b)=>b.score-a.score);const courts=[];
  for(const c of candidates){
   if(courts.length>=(w>=60?3:2))break;
   if(!free(c.x,c.y,5,4,['grass','yard'])||courts.some(p=>Math.hypot(c.x-p.x,c.y-p.y)<11))continue;
   const{x,y}=c,components=[],add=(asset,dx,dy,ww,hh)=>components.push({asset,x:x+dx,y:y+dy,w:ww,h:hh,kind:'courtyard-component'});
   if(styleIndex===0){
    add(P('fountain-stone'),1,1,2,2);add(P('wooden-bench'),0,0,2,1);add(P(theme.flower),3,1,2,2);add(P('lantern-post'),4,3,1,1);
   }else if(styleIndex===1){
    add(tree('2-054'),0,0,2,2);add(tree('2-057'),3,0,2,2);add(P('flowerbed-pink'),0,2,2,2);add(P('flowerbed-blue'),3,2,2,2);add(P('lantern-post'),2,2,1,1);
   }else{
    add(P('stone-circle'),1,1,2,2);add(P('lantern-stone'),0,0,1,1);add(P('lantern-stone'),4,0,1,1);add(P('wooden-bench'),1,3,2,1);add(P('rock-moss'),4,3,1,1);
   }
   obj(P(theme.plaza),x,y,5,4,'courtyard',{landmarkGround:P(styleIndex===1?'grass-lush':theme.plaza),components});courts.push({x,y});
  }
 }
 // Preserve encounter areas as visible tall grass; no invented battles or caves grass.
 for(const [k,t] of Object.entries(d.encounters)){
  if(t!=='land')continue;const[x,y]=k.split(',').map(Number);
  if(!inBounds(x,y)||locked.has(k)||!['grass','forest','yard','rice','swamp'].includes(terrainAt(x,y)))continue;
  // On regional corridor studies, render coherent patches instead of covering all terrain.
  if(area.kind==='route'&&(x+y+styleIndex)%5===0)continue;
  obj(P(['tall-grass-01','tall-grass-02','tall-grass-03'][styleIndex]),x,y,1,1,'encounter');
 }
 // Each town proposal has deliberately composed, different civic focal details.
 if(area.category===CATEGORIES[0]){
  const candidates=[];for(let y=1;y<h-2;y++)for(let x=1;x<w-2;x++)if(terrainAt(x,y)==='plaza'&&free(x,y,2,2,['plaza']))candidates.push({x,y});
  candidates.sort((a,b)=>((a.x-w/2)**2+(a.y-h/2)**2)-((b.x-w/2)**2+(b.y-h/2)**2));
  if(candidates.length){
   const p=candidates[Math.min(styleIndex*3,candidates.length-1)];
   obj(P(['fountain-stone','flowerbed-pink','stone-circle'][styleIndex]),p.x,p.y,2,2,'plaza-focal');
  }
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const t=terrainAt(x,y),u=rnd(x,y,s),aroundRoad=[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>['road','plaza','door','bridge'].includes(terrainAt(x+a,y+b)));
  if(t==='forest'){
   if((x+styleIndex)%theme.space===0&&((y+(styleIndex===1?x%2:0))%theme.space===0)&&free(x,y-1,2,2,['forest'])&&!aroundRoad)obj(tree(theme.tree[Math.floor(u*theme.tree.length)]),x,y-1,2,2,'tree');
   else if(u<.06&&free(x,y,1,1))obj(P(styleIndex===1?'mushrooms-red':'tree-stump'),x,y,1,1,'woodland-prop');
  }else if(t==='cavewall'||t==='mountain'||t==='rock'){
   if(u<(styleIndex===1?.15:.10)&&free(x,y,1,1))obj(P(t==='cavewall'?(styleIndex===1?'stalactite-02':'stalactite-01'):theme.rock),x,y,1,1,'rock-detail');
  }else if(t==='cavefloor'){
   // Cave borders only; authored walkable route and entrances remain clear.
   if(u<.15&&[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>terrainAt(x+dx,y+dy)==='cavewall')&&free(x,y,1,1))obj(P(styleIndex===0?'stalagmite-01':styleIndex===1?'stalagmite-02':'rubble-01'),x,y,1,1,'cave-detail');
  }else if(['grass','yard','swamp','snow','rice'].includes(t)&&!d.encounters[key(x,y)]){
   if(!free(x,y,1,1))continue;
   if(aroundRoad&&u<.12&&area.category===CATEGORIES[0]){
    obj(P(styleIndex===2?theme.lantern:theme.flower),x,y,1,1,'street-detail');
   }else if(u<(area.kind==='route'?.055:.029)+(styleIndex===1?.028:0)&&!aroundRoad&&free(x,y-1,2,2,['grass','yard','swamp','snow'])&&['grass','yard','swamp','snow'].includes(t)){
    obj(tree(theme.tree[Math.floor(rnd(x,y,s+1)*3)]),x,y-1,2,2,'tree');
   }else if(u<.10+(styleIndex===1?.06:0)){
    obj(P(styleIndex===0?'grass-tuft-01':styleIndex===1?'grass-flower-patch':'grass-pebbles'),x,y,1,1,'ground-detail');
   }
  }else if(t==='plaza'&&area.category===CATEGORIES[0]&&u<.035&&free(x,y,2,1)&&!aroundRoad){
   obj(P(theme.bench),x,y,2,1,'plaza-detail');
  }else if(['desert','sand','beach','volcanic'].includes(t)&&u<.06&&free(x,y,1,1)){
   obj(P(styleIndex===0?'pebbles':styleIndex===1?'rock-small':'rocks-cluster'),x,y,1,1,'terrain-detail');
  }else if(t==='water'&&area.category!==CATEGORIES[2]&&u<.035&&free(x,y,1,1)){
   obj(P(styleIndex===1?'lily-flowers':'lily-pads'),x,y,1,1,'water-detail');
  }
 }
 // Apply genuinely new candidate artwork to the Garden plan only; retain source IDs,
 // authored footprints, and immutable replacement provenance for review/export.
 if(styleIndex===1){
  function applyOriginal(o){const a=ORIGINAL_DESIGNS[o.asset];if(a){o.reviewArt=a.path;o.reviewArtSource=a.sha;}for(const c of o.components||[])applyOriginal(c);}
  for(const o of placements)applyOriginal(o);
 }
 const tiles=d.terrain.map(t=>terrainAsset(t,theme));
 const descriptions=area.category===CATEGORIES[2]?['Warm stone, dark rock walls and natural rubble.','Moss-toned floor, deeper cave shadows and new crystal artwork.','Cool limestone floor, strong wall edges and weathered rock.']:
  area.category===CATEGORIES[1]?['Open woodland paths and scattered forest-edge trees.','Dense groves, new original trees and flowering patches.','Evergreen silhouettes, stone trails and weathered ruins.']:
  area.kind==='route'?['Clear travel corridor with simple natural terrain.','Organic terrain accents, clustered greenery and an alternate surface.','Stone-lined trail or boardwalk, sparse weathered scenery.']:STYLES.map(x=>x.description);
 return {format:'critters-overworld-design-proposal',version:PLAN_VERSION,areaId:area.id,areaName:area.name,areaKind:area.kind,category:area.category,style:{...STYLES[styleIndex],description:descriptions[styleIndex]},styleIndex,w,h,terrain:d.terrain,tiles,placements,labels,coordinates:d.coordinates,protectedCells:[...locked].sort(),protectedAnchors:{buildings:d.places.map(p=>({id:p.id,name:p.name,type:p.type,x:p.x,y:p.y,w:p.w,h:p.h})),entrances:d.interactive.map(p=>({id:p.id,name:p.name,type:p.type,x:p.x,y:p.y,destination:p.destination||''})),gates:d.gates.map(p=>({id:p.id,name:p.name,type:p.type,x:p.x,y:p.y,requirement:p.requirement||'',oneWay:!!p.oneWay,direction:p.direction||''})),npcs:d.npcs.map(p=>({id:p.id,name:p.name,x:p.x,y:p.y}))},warning:'Design proposal only. Authored geometry, entrances and progression anchors are retained; validate collision, tile connections, sprite scale and all gameplay before implementation.'};
}
export function emptyState(){return {format:'critters-overworld-review',version:1,reviewer:'Kyle',votes:{Kyle:Object.create(null),Cody:Object.create(null)}};}
const validVote=v=>v&&typeof v.revision==='string'&&/^[a-f0-9]{64}$/.test(v.revision)&&Number.isInteger(v.style)&&v.style>=0&&v.style<3&&typeof v.updatedAt==='string'&&Number.isFinite(Date.parse(v.updatedAt));
export function readState(raw){
 const out=emptyState();if(!raw||raw.format!==out.format||raw.version!==1)return out;
 if(REVIEWERS.includes(raw.reviewer))out.reviewer=raw.reviewer;
 for(const reviewer of REVIEWERS)for(const [id,records] of Object.entries(raw.votes?.[reviewer]||{})){
  if(!/^[\w.-]{1,100}$/.test(id)||!Array.isArray(records))continue;
  out.votes[reviewer][id]=records.filter(validVote).map(v=>({style:v.style,revision:v.revision,updatedAt:v.updatedAt}));
 }return out;
}
export function currentVote(state,reviewer,id,revision){return (state.votes[reviewer][id]||[]).find(x=>x.revision===revision)||null;}
export function saveVote(state,reviewer,id,style,revision,updatedAt=new Date().toISOString()){
 const v={style,revision,updatedAt};if(!REVIEWERS.includes(reviewer)||!validVote(v))return false;
 state.votes[reviewer][id]=[...(state.votes[reviewer][id]||[]).filter(x=>x.revision!==revision),v];return true;
}
export function mergeReviews(state,raw){
 const incoming=readState(raw);let merged=0;
 for(const r of REVIEWERS)for(const [id,records] of Object.entries(incoming.votes[r]))for(const v of records){
  const existing=currentVote(state,r,id,v.revision);if(!existing||Date.parse(v.updatedAt)>Date.parse(existing.updatedAt)){saveVote(state,r,id,v.style,v.revision,v.updatedAt);merged++;}
 }return merged;
}
