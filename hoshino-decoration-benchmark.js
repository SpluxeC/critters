/* Phase 11.28.4: source-art-only Hinode and Route 1 benchmark. */
(function benchmarkModule(root,sprites){
 'use strict';
 const VILLAGE='0d5f6b6d-ae76-4f69-9a67-6d8bf2424a31',ROUTE='16a6c7b2-c941-4f0b-ae7e-35c06296a60d';
 const CARD=[[0,-1],[1,0],[0,1],[-1,0]],key=(x,y)=>x+','+y;
 const gardens=[
 [5,5,'flower-cluster'],[6,6,'wildflower-grass'],[17,6,'flower-cluster'],[18,9,'wildflower-grass'],
 [6,11,'flower-cluster'],[5,16,'wildflower-grass'],[16,17,'flower-cluster'],
 [8,23,'flower-cluster'],[10,24,'wildflower-grass'],[12,25,'flower-cluster'],[8,27,'fern-cluster'],[13,27,'wildflower-grass'],
 [33,28,'flower-cluster'],[35,28,'wildflower-grass'],[40,27,'flower-cluster'],[41,28,'fern-cluster'],
 [27,12,'flower-cluster'],[40,12,'wildflower-grass']
 ];
 const solids=[[5,7,'mailbox'],[17,8,'flower-planter'],[16,15,'wood-bench'],[13,26,'woodpile']];
 const fences=[[14,29],[15,29],[16,29],[17,29],[18,29],[18,28],[18,27]];
 const index=new Map([...gardens.map(([x,y,id])=>[key(x,y),{id,layer:'ground'}]),...solids.map(([x,y,id])=>[key(x,y),{id,layer:'depth'}]),...fences.map(([x,y])=>[key(x,y),{id:'white-fence',layer:'depth'}])]);
 const standalone=new Map(),homesteadAsset=id=>root.CRITTERS_HOMESTEAD_CONSTRUCTION?.asset(id)||null;
 function standaloneImage(id){const a=homesteadAsset(id);if(!(a?.placeable||a?.editorScenery)||typeof root.Image!=='function')return null;if(!standalone.has(id)){const im=new root.Image();im.src=a.art;standalone.set(id,im);}return standalone.get(id);}
 const images={},motion=root.CRITTERS_DECOR_MOTION,motionFrame=motion?.frameController(),motionCache=new Map();
 function beginMotionFrame(ox,oy,now,still,dark){motionFrame?.begin(ox,oy,now,still,dark);}
 function preload(){if(typeof root.Image!=='function')return;for(const v of [1,2,3,4])if(!images[v]){const im=new root.Image();images[v]=im;im.src='assets/hoshino-decoration/v'+v+'/atlas.png?v=11.28.5';}}
 async function loadArt(ids){preload();try{await Promise.all([...new Set(ids.filter(id=>!homesteadAsset(id)).map(id=>sprites[id]?.v))].map(v=>{const im=images[v];if(!im)throw Error("Missing decoration atlas");return im.decode();}).concat([...new Set(ids.filter(id=>homesteadAsset(id)))].map(id=>{const im=standaloneImage(id);if(!im)throw Error('Not placeable: '+id);return im.decode();})));return ids.every(ready);}catch{return false;}}
 function ready(id){if(homesteadAsset(id)){const im=standaloneImage(id);return !!(im?.complete&&im.naturalWidth>0&&im.naturalHeight>0);}const a=sprites[id],im=a&&images[a.v];return !!(im?.complete&&im.naturalWidth===160&&im.naturalHeight===160);}
 function draw(ctx,id,sx,sy,size=32,limitW=30,limitH=42){
  if(!ready(id))return false;
  const native=homesteadAsset(id);if(native){const im=standaloneImage(id),scale=Math.min(native.w/im.naturalWidth,native.h/im.naturalHeight),dw=Math.max(1,Math.round(im.naturalWidth*scale)),dh=Math.max(1,Math.round(im.naturalHeight*scale)),k=size/32;ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(im,sx+(32-dw)/2*k,sy+(31-dh)*k,dw*k,dh*k);ctx.restore();return true;}
  const a=sprites[id],[x,y,w,h]=a.rect,scale=Math.min(limitW/w,limitH/h),dw=Math.max(1,Math.round(w*scale)),dh=Math.max(1,Math.round(h*scale)),k=size/32;
  const phase=motionFrame?.take(id,sx,sy,size)||0,frame=phase?motion.sourceFrame(root,motionCache,id,images[a.v],a.rect,phase):null;
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(frame||images[a.v],frame?0:x,frame?0:y,w,h,sx+Math.floor((32-dw)/2)*k,sy+(31-dh)*k,dw*k,dh*k);ctx.restore();return true;
 }
 function scope(q,t){return q?.map===VILLAGE?'village':q?.map==='region'&&typeof t==='object'&&t?.routeIds?.includes(ROUTE)&&t.routeIds.every(id=>id===ROUTE)?'route1':null;}
 function protectedCell(m,x,y){
  if(!m||x<3||y<3||x>=m.w-3||y>=m.h-3)return true;
  const k=key(x,y);
  if(m.elevation?.[k]||m.encounters?.[k]||m.encounterConfig?.[k]||m.restrictions?.[k])return true;
  if((m.places||[]).some(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h))return true;
  const reserved=[...(m.interactive||[]),...(m.gates||[]),...(m.npcs||[]).filter(n=>!root.CRITTERS_NPC_DECOR_SCENES?.exception(n,x,y)),...(m.npcs||[]).flatMap(n=>n.patrol||[])];
  return reserved.some(o=>Math.abs(o.x-x)+Math.abs(o.y-y)<=2);
 }
 function villagePlan(m){
  const out=new Map();
  for(const [k,p] of index){const [x,y]=k.split(',').map(Number);if(protectedCell(m,x,y))continue;
   const tile=m.terrain[y*m.w+x];
   if(p.layer==='ground'&&!['yard','grass'].includes(tile)||p.layer==='depth'&&tile!=='forest')continue;
   out.set(k,Object.freeze({...p,x,y}));
  }
  return out;
 }
 const cache=new WeakMap();
 function localPlacement(m,x,y){if(!m)return null;if(!cache.has(m))cache.set(m,villagePlan(m));return cache.get(m).get(key(x,y))||null;}
 function fenceMask(m,x,y,allowed=()=>true){if(localPlacement(m,x,y)?.id!=='white-fence'||!allowed(x,y))return 0;return CARD.reduce((mask,[dx,dy],i)=>mask|(localPlacement(m,x+dx,y+dy)?.id==='white-fence'&&allowed(x+dx,y+dy)?1<<i:0),0);}
 function routeGround(t,nearPath,nearForest,h){
  if(!t||t.terrain!=='grass'||t.overlay||t.path||t.bridge||t.waterRoute||t.naturalBorder||t.restriction||t.cutter||t.elevationKind||t.level||t.ledgeDirection||t.encounter||t.encounterConfig||t.landGrass||t.connectorIds?.length)return null;
  if(!nearPath&&!nearForest)return null;
  if(h%19!==0&&h%23!==1)return null;
  return ['wildflower-grass','fern-cluster','flower-cluster'][(h>>>8)%3];
 }
 function routeBlocked(t,h){return t?.naturalBorder==='forest'&&h%5===0?['fallen-log','moss-rock','leafy-shrub'][(h>>>8)%3]:'leafy-shrub';}
 function prop(o,frame){if(o?.sourceMap!==VILLAGE)return null;if(o.id==='hoshino-1d618a67f4985463b8b7'&&o.type==='sign')return 'neutral-signboard';if(o.id==='hoshino-711d6e81edfc5e0e93c9'&&o.type==='container')return frame>=2?'chest-open':'chest-closed';return null;}
 const api=Object.freeze({VILLAGE,ROUTE,scope,protectedCell,villagePlan,localPlacement,fenceMask,routeGround,routeBlocked,prop,draw,ready,preload,loadArt,beginMotionFrame});
 if(typeof module==='object'&&module.exports)module.exports=api;
 root.CRITTERS_DECOR_BENCHMARK=api;preload();
})(typeof globalThis!=='undefined'?globalThis:this,{"trail-sign":{"v":1,"rect":[8,4,24,32]},"noticeboard":{"v":1,"rect":[42,1,36,35]},"wood-bench":{"v":1,"rect":[82,11,36,25]},"flower-planter":{"v":1,"rect":[124,14,32,22]},"chest-closed":{"v":1,"rect":[6,52,28,24]},"chest-open":{"v":1,"rect":[46,45,28,31]},"mailbox":{"v":1,"rect":[91,45,18,31]},"flower-cluster":{"v":1,"rect":[5,98,30,18]},"leafy-shrub":{"v":1,"rect":[45,93,29,23]},"vegetable-bed":{"v":1,"rect":[83,91,34,25]},"woodpile":{"v":1,"rect":[123,95,34,21]},"moss-rock":{"v":1,"rect":[5,134,29,22]},"fallen-log":{"v":1,"rect":[43,136,34,20]},"fern-cluster":{"v":1,"rect":[85,134,29,22]},"wildflower-grass":{"v":1,"rect":[125,134,30,22]},"shrine":{"v":4,"rect":[4,2,32,35]},"torii":{"v":4,"rect":[42,2,36,35]},"fountain":{"v":4,"rect":[82,2,35,35]},"village-well":{"v":4,"rect":[124,2,31,35]},"bicycle-rack":{"v":4,"rect":[2,58,36,19]},"stone-flower-planter":{"v":4,"rect":[42,53,36,24]},"basalt-planter":{"v":4,"rect":[82,48,36,29]},"glass-sculpture":{"v":4,"rect":[124,42,32,35]},"crop-seedling":{"v":4,"rect":[2,103,36,14]},"crop-ripe":{"v":4,"rect":[42,99,36,18]},"crop-harvested":{"v":4,"rect":[82,103,35,14]},"trail-sign-left":{"v":4,"rect":[125,82,30,35]},"neutral-signboard":{"v":4,"rect":[2,129,35,28]},"water-barrel":{"v":2,"rect":[4,8,31,29]},"produce-basket":{"v":2,"rect":[46,11,28,26]},"stacked-crates":{"v":2,"rect":[82,6,35,31]},"handcart":{"v":2,"rect":[122,11,35,26]},"market-stall":{"v":2,"rect":[1,45,38,32]},"ceramic-jars":{"v":2,"rect":[44,51,31,26]},"grain-sacks":{"v":2,"rect":[85,53,30,24]},"hay-bales":{"v":2,"rect":[123,52,33,25]},"rope-coil":{"v":2,"rect":[6,100,27,17]},"mooring-post":{"v":2,"rect":[50,97,20,20]},"fishing-net":{"v":2,"rect":[83,94,34,23]},"rowboat":{"v":2,"rect":[122,91,35,26]},"anchor":{"v":2,"rect":[5,127,29,30]},"cattails":{"v":2,"rect":[45,128,30,29]},"lily-cluster":{"v":2,"rect":[83,134,34,23]},"shore-debris":{"v":2,"rect":[122,131,35,26]},"snow-shrub":{"v":3,"rect":[3,3,34,34]},"snow-boulder":{"v":3,"rect":[42,6,35,31]},"snow-bench":{"v":3,"rect":[82,10,36,27]},"snow-woodpile":{"v":3,"rect":[122,5,35,32]},"ore-cart":{"v":3,"rect":[3,44,33,33]},"mineral-outcrop":{"v":3,"rect":[42,48,35,29]},"stonecutting-bench":{"v":3,"rect":[82,48,36,29]},"stone-blocks":{"v":3,"rect":[123,51,34,26]},"brick-kiln":{"v":3,"rect":[2,83,35,34]},"pottery-display":{"v":3,"rect":[42,86,35,31]},"wind-vane":{"v":3,"rect":[85,83,30,34]},"windmill":{"v":3,"rect":[124,81,31,36]},"stone-lantern":{"v":3,"rect":[4,122,31,35]},"memorial-stone":{"v":3,"rect":[43,126,33,31]},"training-equipment":{"v":3,"rect":[83,124,34,33]},"civic-banner":{"v":3,"rect":[123,122,33,35]}});
