/* Phase 11.31.3 — sparse, transactional, in-memory map draft. No game/source writes. */
(function(root){
'use strict';
const key=(x,y)=>x+','+y,copy=v=>v==null?v:JSON.parse(JSON.stringify(v));
const GROUND=Object.freeze(['grass','yard','path','road','plaza','stone','concrete','asphalt','asphalt-marked','sidewalk','brick','cobblestone','gravel','dirt','sandstone-paving','grass-pavers']);
const MATERIALS=Object.freeze([...GROUND,'forest','sand','desert','snow','swamp','rice','rock','mountain','volcanic','water','floor','wood','wall','cavefloor','cavewall','beach','bridge','door']);
const LIMIT=250000, STROKE_LIMIT=25000, HISTORY=100, CHUNK=32;
const topology=typeof module==='object'&&module.exports?require('./construction.js'):root.CrittersConstruction;
const forest=typeof module==='object'&&module.exports?require('./forest.js'):root.CrittersForest;
function create({baseCell,assets,width,height,nativeStructure=()=>null,gameplayCheck=()=>false,gameplayFootprint=()=>null,objectCheck=()=>false}){
 const catalog=new Map(assets.map(a=>[a.id,a])),overrides=new Map(),chunks=new Map(),undo=[],redo=[];
 let serial=0,revision=0;
 // Keep the most recent transaction even if it is large; cap retained edit records.
 const HISTORY_CELLS=500000;function remember(stack,item){stack.push(item);let count=0,keep=0;for(let i=stack.length-1;i>=0;i--){count+=stack[i].edits.length;if(keep&&count>HISTORY_CELLS||keep>=HISTORY)break;keep++;}if(stack.length>keep)stack.splice(0,stack.length-keep);}
 const inBounds=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<width&&y<height;
 const baseline=(x,y)=>inBounds(x,y)?baseCell(x,y):null;
 function current(x,y){const b=baseline(x,y);if(!b)return null;const d=overrides.get(key(x,y));return {...copy(b),terrain:d?.terrain??b.terrain,asset:d&&Object.hasOwn(d,'asset')?copy(d.asset):copy(b.asset),stack:copy(d?.stack||[]),gameplay:copy(d?.gameplay||null),structuralProposal:!!d?.structuralProposal,terrainProposal:!!d?.terrainProposal,objectProposal:copy(d?.objectProposal||null),recoveryProposal:!!d?.recoveryProposal}}
 function original(x,y){return baseline(x,y)}
 function normalized(b,v){
  const d={x:b.x,y:b.y,map:b.map,localX:b.localX,localY:b.localY};
  if(v.terrain!==b.terrain){d.terrain=v.terrain;if(v.terrainProposal)d.terrainProposal=true;}
  if(v.stack?.length)d.stack=copy(v.stack);if(v.objectProposal)d.objectProposal=copy(v.objectProposal);
  if(v.gameplay&&Object.keys(v.gameplay).length)d.gameplay=copy(v.gameplay);
  if(JSON.stringify(v.asset??null)!==JSON.stringify(b.asset??null)){d.asset=copy(v.asset??null);if(v.structuralProposal)d.structuralProposal=true;}
  if(v.recoveryProposal&&(Object.hasOwn(d,'terrain')||Object.hasOwn(d,'asset')||Object.hasOwn(d,'objectProposal')))d.recoveryProposal=true;
  return !!d.stack?.length||Object.hasOwn(d,'terrain')||Object.hasOwn(d,'asset')||Object.hasOwn(d,'gameplay')||Object.hasOwn(d,'objectProposal')?d:null;
 }
 function checkReservations(records){if(!records.some(c=>c.gameplay?.entity?.kind==='building'||c.objectProposal?.action==='building-add'))return;const edits=new Map(records.map(c=>[key(c.x,c.y),c])),used=new Set();for(const c of records){const p=c.objectProposal;let area;if(p?.action==='building-add'){area=[];for(let y=c.y-1;y<=c.y+p.h;y++)for(let x=c.x-1;x<=c.x+p.w;x++)area.push({x,y});}else if(c.gameplay?.entity?.kind==='building')area=gameplayFootprint(c,c.gameplay.entity);else continue;if(!area?.length)throw Error('Building footprint unavailable');for(const p of area){const k=key(p.x,p.y);if(used.has(k))throw Error('Building footprints overlap');used.add(k)}}}
 const flower=a=>!!a&&!a.boundary&&['decor:flower-cluster','decor:wildflower-grass','forest:understory:flower-cluster','forest:understory:wildflower-grass'].includes(a.assetId);
 const flowerTarget=(b,a)=>!!a?.placeable&&(a.terrain.includes(b.terrain)||a.forest&&['grass','yard','path','road','plaza','stone','sand','snow'].includes(b.terrain));
 const looseCover=a=>!!a&&!a.boundary&&(/^(decor:|forest:understory:)/.test(a.assetId))&&['flower-cluster','wildflower-grass','fern-cluster','leafy-shrub','snow-shrub','moss-rock','snow-boulder','fallen-log','cattails','lily-cluster','shore-debris','rope-coil','mineral-outcrop'].includes(a.assetId.split(':').at(-1));
 const fieldTarget=(b,a)=>!!b?.fieldSceneryEligible&&b.sceneryInspected&&(!b.asset||looseCover(b.asset))&&(!a||flowerTarget(b,definition(a.assetId))&&(!a.boundary||definition(a.assetId)?.forestSolid));
 function forestPath(b){return !!b?.sceneryInspected&&!b.asset&&(b.forestPathEligible||b.editable&&b.routePaintEligible)&&['path','road','plaza','stone'].includes(b.terrain)}
 function structuralAllowed(b,a){
  if(!b)return false;const def=a&&definition(a.assetId),spec=a&&topology.spec(a.assetId);if(b.terrainPreview&&(!a||def?.placeable&&!def.building))return true;
  const decor=!!def&&a?.assetId?.startsWith('decor:'),structural=a&&(decor||def?.forest||['fence','cliff','ledge','stairs'].includes(spec?.family));
  if(fieldTarget(b,a))return true;
  if((b.editable||b.flowerForestEligible)&&b.sceneryInspected&&flower(b.asset)&&(!a||flowerTarget(b,def)&&(!a.boundary||def.forestSolid)))return true;
  if(forestPath(b)&&(!a||def?.forest&&def.placeable&&(!a.boundary||def.forestSolid)))return true;
  if(b.structuralSource)return !a||!!structural&&(b.asset?.boundary?!!a.boundary&&!!def?.forestSolid:b.asset?.assetId?.startsWith('decor:')?decor:!!spec&&spec.family===topology.spec(b.asset?.assetId)?.family);
  return !!b.editable&&!b.asset&&!b.routePaintEligible&&(!a||!!structural&&(decor||def?.placeable&&def.terrain.includes(b.terrain)&&(!def.forest||b.forestEligible||b.map!=='region'&&b.sceneryInspected)));
 }
 function recoveryAllowed(b,v){
  if(!b||v.gameplay||!b.terrainPreview||!MATERIALS.includes(v.terrain??b.terrain))return false;
  if(v.objectProposal&&!objectCheck(b,v.objectProposal,{recovery:true}))return false;
  const a=v.asset,d=a&&definition(a.assetId);
  return !a||!!d&&(a.assetId.startsWith('decor:')||d.forest||!!topology.spec(a.assetId))&&(!a.boundary||!!d.forestSolid);
 }
 function transaction(label,fn){
  const changes=new Map();
  const get=(x,y)=>{const k=key(x,y);return changes.has(k)?changes.get(k).value:current(x,y)};
  const put=(x,y,value)=>{const b=baseline(x,y);const recovered=value.recoveryProposal&&recoveryAllowed(b,value),proposal=value.structuralProposal&&(recovered||structuralAllowed(b,value.asset)),ground=value.terrainProposal&&b?.terrainPreview&&MATERIALS.includes(value.terrain),obj=value.objectProposal&&objectCheck(b,value.objectProposal,{recovery:!!recovered});if(value.recoveryProposal&&!recovered)throw Error('Invalid recovered visual edit');if(value.terrainProposal&&!ground||value.objectProposal&&!obj)throw Error('Invalid visual proposal');if(!b||(!recovered&&!ground&&!obj&&!proposal&&!current(x,y)?.objectProposal&&!b.editable&&!b.forestEditable&&!b.gameplayEligible&&!b.encounterEligible&&!b.terrainPreview&&!(b.terrainEditable??b.editable)))throw Error('Protected or uninspected tile');if(value.structuralProposal&&!proposal)throw Error('Unsupported structural proposal');if(!recovered&&!proposal&&!b.editable&&JSON.stringify(value.asset??null)!==JSON.stringify(b.asset??null)&&!(b.forestEditable&&value.asset?.boundary&&definition(value.asset.assetId)?.forestSolid))throw Error('Protected asset');if(!recovered&&!ground&&!(b.terrainEditable??b.editable)&&value.terrain!==b.terrain)throw Error('Protected terrain');if(value.gameplay&&!gameplayCheck({...b,terrain:value.terrain},value.gameplay,value.asset))throw Error('Unsafe gameplay edit');const k=key(x,y);changes.set(k,{base:b,value:copy(value)})};
  const result=fn(get,put);
  const read=(x,y)=>{const c=get(x,y);return topology.spec(c?.asset?.assetId)||(c?.structuralProposal?null:nativeStructure(x,y))};
  for(const {value} of changes.values()){
   const a=topology.spec(value.asset?.assetId);if(!a||value.structuralProposal||value.recoveryProposal||value.terrainProposal&&!value.structuralProposal&&JSON.stringify(baseline(value.x,value.y)?.asset)===JSON.stringify(value.asset))continue;
   for(let i=0;i<4;i++){const [dx,dy]=topology.CARD[i],b=read(value.x+dx,value.y+dy);if((b?.native&&a.family!=='fence'&&a.family===b.family)||topology.conflicts(a,b,i))throw Error('Incompatible modular connection; no changes applied')}
  }
  const bridgeRead=(x,y)=>topology.spec(get(x,y)?.asset?.assetId),touched=[];for(const {base,value} of changes.values())if(topology.bridgeSpec(base.asset?.assetId)||topology.bridgeSpec(value.asset?.assetId)||topology.bridgeSpec(current(value.x,value.y)?.asset?.assetId))touched.push(value,...topology.CARD.map(([dx,dy])=>({x:value.x+dx,y:value.y+dy})));topology.validateBridgeGroups(touched,bridgeRead);
  const edits=[];
  for(const [k,{base,value}] of changes){const before=overrides.get(k)||null,after=normalized(base,value);if(JSON.stringify(before)!==JSON.stringify(after))edits.push({k,before:copy(before),after:copy(after)})}
  const building=c=>c?.gameplay?.entity?.kind==='building'||c?.objectProposal?.action==='building-add';if(edits.some(e=>building(e.before)||building(e.after))){const proposed=new Map(overrides);for(const e of edits){if(e.after)proposed.set(e.k,e.after);else proposed.delete(e.k)}checkReservations([...proposed.values()]);}
  const size=overrides.size+edits.reduce((n,e)=>n+Number(!!e.after)-Number(!!e.before),0);
  if(size>LIMIT)throw Error('Draft exceeds '+LIMIT+' changed cells');
  if(edits.length){apply(edits,'after');remember(undo,{label,edits});redo.length=0}
  return {...result,changed:edits.length};
 }
 function apply(edits,side){for(const e of edits){const old=overrides.get(e.k),v=e[side],p=v||old;if(!p)continue;const ck=key(Math.floor(p.x/CHUNK),Math.floor(p.y/CHUNK));let chunk=chunks.get(ck);if(v){const record=copy(v);overrides.set(e.k,record);if(!chunk)chunks.set(ck,chunk=new Map());chunk.set(e.k,record)}else{overrides.delete(e.k);chunk?.delete(e.k);if(chunk&&!chunk.size)chunks.delete(ck)}}revision++}
 function visibleCells(x,y,w,h){const out=[];for(let cy=Math.floor(y/CHUNK);cy<=Math.floor((y+h)/CHUNK);cy++)for(let cx=Math.floor(x/CHUNK);cx<=Math.floor((x+w)/CHUNK);cx++)for(const c of chunks.get(key(cx,cy))?.values()||[])if(c.x>=x&&c.y>=y&&c.x<x+w&&c.y<y+h)out.push(copy(c));return out}
 const points=cells=>{if(!Array.isArray(cells)||cells.length>STROKE_LIMIT)throw Error('Brush exceeds '+STROKE_LIMIT+' cells');return [...new Map(cells.filter(p=>inBounds(p.x,p.y)).map(p=>[key(p.x,p.y),p])).values()]};
 const definition=id=>catalog.get(id);
 function placement(c,a,{allowProposals=false,boundary=false,overwriteFlowers=true}={}){
  if(!c||!a?.placeable||a.building)return null;if(c.terrainPreview)return 'proposal';
  if(c.asset){if(c.asset.origin==='draft'&&!a.forest||!overwriteFlowers||!(flower(c.asset)||c.fieldSceneryEligible&&looseCover(c.asset))||boundary&&!a.forestSolid)return null;const b=baseline(c.x,c.y);if(!flowerTarget(c,a))return null;if(fieldTarget(b,{assetId:a.id,boundary}))return 'proposal';if((b?.editable||b?.flowerForestEligible)&&b.sceneryInspected&&flower(b.asset))return 'proposal';return placement({...c,asset:null},a,{allowProposals,boundary});}
  const b=baseline(c.x,c.y),spec=topology.spec(a.id);
  if(overwriteFlowers&&(b?.editable||b?.flowerForestEligible)&&b.sceneryInspected&&flower(b.asset)&&flowerTarget(c,a)&&(!boundary||a.forestSolid))return 'proposal';
  if(fieldTarget(b,{assetId:a.id,boundary})&&b.asset)return 'proposal';
  if(a.reviewOnly)return fieldTarget(b,{assetId:a.id,boundary})||allowProposals&&b?.editable&&b.sceneryInspected&&!b.asset&&a.terrain.includes(b.terrain)?'proposal':null;
  if(c.editable&&!c.routePaintEligible&&a.terrain.includes(c.terrain)&&(!a.forest||c.forestEligible)){
   if(!spec||!['fence'].includes(spec.family)||['grass','yard'].includes(b.terrain))return c.terrainProposal?'proposal':'native';
  }
  if(c.editable&&c.routePaintEligible&&a.id.startsWith('decor:')&&a.terrain.includes(c.terrain))return c.terrainProposal?'proposal':'native';
  // Route planting is an explicit visual edit even when other proposal tools are disabled.
  if(a.forest&&forestPath(b)&&GROUND.includes(c.terrain)&&(!boundary||a.forestSolid))return 'proposal';
  if(fieldTarget(b,{assetId:a.id,boundary}))return 'proposal';
  if(!allowProposals||!a.forest&&spec?.family!=='fence')return null;
  if(b.structuralSource&&b.asset?.boundary&&a.forestSolid&&boundary&&c.structuralProposal)return 'proposal';
  if(b.map!=='region'&&b.editable&&b.sceneryInspected&&!b.asset&&!b.routePaintEligible&&a.terrain.includes(b.terrain)&&a.terrain.includes(c.terrain))return 'proposal';
  return null;
 }
 function paint(cells,assetId,{allowProposals=false,stack=false}={}){
  const a=definition(assetId);if(!a?.placeable)throw Error('This source has no safe placement adapter yet');
  return transaction('Paint asset',(get,put)=>{let placed=0,skipped=0;for(const {x,y} of points(cells)){
   const c=get(x,y),boundary=!!(a.forestSolid&&c?.structuralSource&&c.structuralProposal&&baseline(x,y)?.asset?.boundary),mode=placement(c,a,{allowProposals,boundary});if(!mode){skipped++;continue}
   if(stack&&c.asset){if(c.stack.length>=32){skipped++;continue}put(x,y,{...c,stack:[...c.stack,{id:'draft:'+ ++serial,assetId,origin:'draft'}]});}else put(x,y,{...c,asset:{id:'draft:'+ ++serial,assetId,origin:'draft',...(boundary?{boundary:true}:{})},structuralProposal:mode==='proposal'});placed++;
  }return {placed,skipped}})
 }
 function seawall(cells,orientation='auto',mode='wall'){
 return transaction('Concrete seawall '+mode,(get,put)=>{const targets=points(cells);if(targets.length!==cells.length)throw Error('Seawall crosses the world boundary');let map=null;const planned=[];
 for(const p of targets){const c=get(p.x,p.y),base=baseline(p.x,p.y),old=topology.seawallSpec(c?.asset?.assetId);if(!c||!base||map!==null&&map!==c.map)throw Error('Seawall must remain inside one map');map=c.map;
 if(mode==='remove'){if(old)planned.push({p,c,asset:null,structural:!!base.asset});continue}
 if((!old&&(!base.seawallEditable||!base.sceneryInspected||c.asset))||c.stack?.length||c.objectProposal||c.gameplay||!topology.WALL_LAND.includes(c.terrain))throw Error('Seawall requires inspected clear land on the shoreline');
 const id=topology.seawallPlan((dx,dy)=>get(p.x+dx,p.y+dy)?.terrain,orientation,mode);
 if(c.asset?.assetId!==id)planned.push({p,c,asset:{id:c.asset?.id||'draft:'+ ++serial,assetId:id,origin:c.asset?.origin||'draft'},structural:true});}
 for(const {p,c,asset,structural} of planned)put(p.x,p.y,{...c,asset,structuralProposal:structural});return {placed:planned.length};});}
 function bridge(a,b,width,axis='auto',action='place'){
 return transaction('Modular bridge '+action,(get,put)=>{const read=(x,y)=>topology.spec(get(x,y)?.asset?.assetId),old=read(a.x,a.y)?.family==='bridge'?topology.bridgeGroup(a.x,a.y,read):null;
 if(action==='remove'){if(!old)throw Error('Select any tile of a modular bridge');for(const p of old.cells){const c=get(p.x,p.y),base=baseline(p.x,p.y);put(p.x,p.y,{...c,asset:null,structuralProposal:!!base.asset});}return {removed:old.cells.length};}
 if(action==='extend'){if(!old)throw Error('Start extension on an existing bridge');if(old.cells.some(p=>baseline(p.x,p.y)?.asset))throw Error('Published bridges must be removed and rebuilt; only draft bridges can be extended');width=old.width;axis=old.axis;const ew=axis==='ew',lo=Math.min(ew?old.a.x:old.a.y,ew?b.x:b.y),hi=Math.max(ew?old.b.x:old.b.y,ew?b.x:b.y);a=ew?{x:lo,y:old.a.y}:{x:old.a.x,y:lo};b=ew?{x:hi,y:old.a.y}:{x:old.a.x,y:hi};}
 else if(old)throw Error('Use Extend or Remove on an existing bridge');
 const cells=topology.bridgeCells(a,b,width,axis),oldKeys=new Set(old?.cells.map(p=>key(p.x,p.y))||[]);let map=null;for(const p of cells){const c=get(p.x,p.y),base=baseline(p.x,p.y),existing=oldKeys.has(key(p.x,p.y));if(!c||!base||!existing&&(!base.bridgeEditable||!base.sceneryInspected||c.asset||c.stack?.length||c.objectProposal||c.gameplay||c.terrain!==base.terrain)||map!==null&&map!==c.map)throw Error('Bridge footprint overlaps protected, occupied, uninspected or differently owned tiles');map=c.map;}
 for(const p of cells){const c=get(p.x,p.y);if(c.asset?.assetId===p.assetId)continue;put(p.x,p.y,{...c,asset:{id:c.asset?.id||'draft:'+ ++serial,assetId:p.assetId,origin:'draft'},structuralProposal:true});}return {placed:cells.length,width};});}
 function construct(cells,assetId,{allowProposals=false}={}){
 if(topology.bridgeSpec(assetId))throw Error('Use the Modular bridge tool to place the complete bridge');if(topology.seawallSpec(assetId))throw Error('Use the Concrete seawall tool');
  const a=definition(assetId),spec=topology.spec(assetId);if(!a?.placeable||!spec)throw Error('Choose a modular construction asset');
  if(!Array.isArray(cells)||cells.some(p=>!inBounds(p.x,p.y)))throw Error('Construction outside world');
  return transaction('Construct '+spec.family,(get,put)=>{
   let placed=0,joined=0;
   for(const {x,y} of points(cells)){
    const c=get(x,y),existing=topology.spec(c?.asset?.assetId)||(c?.structuralProposal?null:nativeStructure(x,y));
    if(existing&&spec.gate&&c?.editable&&c.asset&&existing.family==='fence'&&existing.style===spec.style){put(x,y,{...c,asset:{...c.asset,assetId}});placed++;continue}
    if(existing&&(!existing.native||spec.family==='fence')&&existing.family===spec.family&&existing.style===spec.style&&existing.level===spec.level&&existing.direction===spec.direction&&!spec.gate){joined++;continue}
    const mode=placement(c,a,{allowProposals});if(!mode)throw Error('Construction outside editable map');
    put(x,y,{...c,asset:{id:'draft:'+ ++serial,assetId,origin:'draft'},structuralProposal:mode==='proposal'});placed++;
   }return {placed,joined}
  })
 }
 function forestPaint(cells,options,{allowProposals=false,skipObstacles=false}={}){
  const config=forest.normalize(options,catalog),pts=points(cells),keys=new Set(pts.map(p=>forest.key(p.x,p.y)));
  if(config.mode==='boundary'&&(pts.length!==new Set(cells.map(p=>forest.key(p.x,p.y))).size||!forest.connected(pts)))throw Error('Boundary stroke must be connected and inside world');
  return transaction('Forest '+config.mode,(get,put)=>{let placed=0,skipped=0,joined=0;
   for(const p of pts){const c=get(p.x,p.y);
    if(config.mode==='boundary'&&c?.asset?.boundary){joined++;continue}
    const id=forest.choose(p,config,forest.edgeAt(p,keys)),a=definition(id);
    if(!id){skipped++;continue}
    const boundary=config.mode==='boundary'||!!(a.forestSolid&&c?.structuralSource&&c.structuralProposal&&baseline(p.x,p.y)?.asset?.boundary),mode=placement(c,a,{allowProposals,boundary,overwriteFlowers:true});
    if(!mode){if(config.mode==='boundary'&&!skipObstacles)throw Error('Boundary obstructed: choose empty compatible ground; no cells changed');skipped++;continue}
    put(p.x,p.y,{...c,asset:{id:'draft:'+ ++serial,assetId:id,origin:'draft',boundary},structuralProposal:mode==='proposal'});placed++;
   }return {placed,skipped,joined}
  })
 }
 function replantForest(cells,options){
  const config=forest.normalize({...options,mode:'boundary'},catalog),pts=points(cells),keys=new Set(pts.map(p=>forest.key(p.x,p.y)));
  return transaction('Replant forest canopy',(get,put)=>{let replanted=0,skipped=0;
   for(const p of pts){const c=get(p.x,p.y);if(!c?.asset?.boundary||!definition(c.asset.assetId)?.forest||(!c.editable&&!c.forestEditable)){skipped++;continue}
    const id=forest.choose(p,config,forest.edgeAt(p,keys));if(id===c.asset.assetId){skipped++;continue}
    put(p.x,p.y,{...c,asset:{...c.asset,assetId:id,boundary:true}});replanted++;
   }return {replanted,skipped}
  })
 }
 function thinForest(cells,options){
  const config=forest.normalize({...options,mode:'boundary'},catalog),pts=points(cells);
  return transaction('Thin forest',(get,put)=>{let thinned=0,skipped=0;
   const understory=config.pool.filter(a=>a.solid&&!a.tree);
   for(const p of pts){const c=get(p.x,p.y),a=definition(c?.asset?.assetId);
    if(!a?.forest||!a.forestKind||a.forestKind!=='tree'||forest.random(p.x,p.y,config.seed,71)>=config.density/100){skipped++;continue}
    if(c.asset.boundary){
     if(!c.editable&&!c.forestEditable){skipped++;continue}
     const pick=forest.choose(p,{...config,density:0,pool:understory});
     put(p.x,p.y,{...c,asset:{...c.asset,assetId:pick,boundary:true}});thinned++;
    }else if(c.editable){put(p.x,p.y,{...c,asset:null});thinned++}else skipped++;
   }return {thinned,skipped}
  })
 }
 function gameplay(cells,operation){
  if(!operation||!['collision','encounter','entity'].includes(operation.kind))throw Error('Unknown gameplay edit');
  const pts=points(cells);
  if(operation.kind==='entity'&&pts.length!==1)throw Error('Choose exactly one destination');
  return transaction('Gameplay '+operation.kind,(get,put)=>{let changed=0,skipped=0;
   if(operation.kind==='entity'){
    for(const d of overrides.values())if(d.gameplay?.entity?.id===operation.value?.id&&d.gameplay.entity.kind===operation.value.kind){const old=get(d.x,d.y),g={...old.gameplay};delete g.entity;put(d.x,d.y,{...old,gameplay:Object.keys(g).length?g:null})}
   }
   for(const p of pts){const c=get(p.x,p.y);if(!c||(!c.terrainPreview&&(operation.kind==='encounter'?!c.encounterEligible&&!c.gameplayEligible:!c.gameplayEligible))){if(operation.kind==='entity')throw Error('Destination is protected');skipped++;continue}
    const g={...c.gameplay};if(operation.kind==='entity'&&operation.value&&g.entity&&g.entity.id!==operation.value.id)throw Error('Destination already has a gameplay object');if(operation.value===null||operation.kind==='encounter'&&operation.value==='none'&&!baseline(p.x,p.y)?.nativeEncounter)delete g[operation.kind];else g[operation.kind]=copy(operation.value);
    const next=Object.keys(g).length?g:null;
    if(next&&!gameplayCheck(c,next,c.asset)){if(operation.kind==='entity')throw Error('Invalid linked destination');skipped++;continue}
    if(JSON.stringify(c.gameplay)!==JSON.stringify(next)){put(p.x,p.y,{...c,gameplay:next});changed++}
   }return {edited:changed,skipped}
  })
 }
 function terrainMode(c,kind,{underAssets=false}={}){
  if(!c||!MATERIALS.includes(kind)||topology.bridgeSpec(c.asset?.assetId)||topology.seawallSpec(c.asset?.assetId))return null;
  if(kind==='bridge'&&c.terrain!=='bridge'&&(!c.bridgeEditable||c.asset&&!/^build:fence:/.test(c.asset.assetId)||c.stack?.length||c.objectProposal||c.gameplay?.entity))return null;
  if(c.terrainPreview)return 'proposal';
  const b=baseline(c.x,c.y),a=c.asset&&definition(c.asset.assetId);
  const waterChange=kind==='water'||c.terrain==='water'||b.terrain==='water',onlyErase=c.gameplay?.encounter==='none'&&Object.keys(c.gameplay).length===1;
  if(waterChange&&(c.waterEditable===false||c.asset?.boundary||c.gameplay&&!onlyErase||c.nativeEncounter&&!onlyErase||c.objectProposal||topology.spec(c.asset?.assetId)))return null;
  const safe=(!c.gameplay||c.gameplay.entity?.kind==='npc'||c.gameplay.encounter&&['grass','yard'].includes(kind))&&!c.asset?.boundary&&(c.terrainEditable??c.editable)&&GROUND.includes(b.terrain)&&GROUND.includes(kind)&&(!a?.placeable||a.terrain.includes(kind));
  return safe?'native':underAssets&&c.terrainPreview&&(!c.gameplay||waterChange&&onlyErase)?'proposal':null;
 }
 function terrain(cells,kind,{underAssets=false}={}){
  if(!MATERIALS.includes(kind))throw Error('Only compatible ground materials can be edited in this phase');
  return transaction('Paint terrain',(get,put)=>{let painted=0,skipped=0;for(const {x,y} of points(cells)){
   const c=get(x,y),mode=terrainMode(c,kind,{underAssets});
   if(!mode){skipped++;continue}
   if(c.terrain!==kind){put(x,y,{...c,terrain:kind,terrainProposal:mode==='proposal'});painted++}
  }return {painted,skipped}})
 }
 function objectEdit(x,y,proposal){return transaction('Object layout proposal',(get,put)=>{const c=get(x,y);if(!c||!objectCheck(baseline(x,y),proposal,{recovery:!!c.recoveryProposal})||c.objectProposal&&c.objectProposal.id!==proposal.id)throw Error('Invalid object proposal or another object already edited at this anchor');put(x,y,{...c,objectProposal:copy(proposal)});return {edited:1}})}
 function clearObjectEdit(x,y,id){return transaction('Remove draft object',(get,put)=>{const c=get(x,y);if(c?.objectProposal?.id!==id)throw Error('No matching draft object');put(x,y,{...c,objectProposal:null});return {edited:1}})}
 function selectRect(x1,y1,x2,y2,{includeBoundary=false,includeStructural=false}={}){const minX=Math.min(x1,x2),maxX=Math.max(x1,x2),minY=Math.min(y1,y2),maxY=Math.max(y1,y2);if((maxX-minX+1)*(maxY-minY+1)>STROKE_LIMIT)throw Error('Selection exceeds '+STROKE_LIMIT+' tiles');const out=[];for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){const c=current(x,y);if(c?.asset&&definition(c.asset.assetId)&&(includeStructural&&(c.structuralSource||c.structuralProposal)||(definition(c.asset.assetId)?.placeable&&(c.asset.boundary?includeBoundary&&(c.editable||c.forestEditable):c.editable))))out.push({x,y,id:c.asset.id})}return out}
 function getSelection(selection,get){if(selection.some(p=>!inBounds(p.x,p.y)))throw Error('Selection outside world');return points(selection).map(p=>{const c=get(p.x,p.y);if(!c?.editable||!c.asset||c.asset.id!==p.id||!definition(c.asset.assetId)?.placeable||c.asset.boundary&&c.asset.origin!=='draft')throw Error('Selection changed or contains protected asset');return c})}
 function replacement(c,assetId){
  const a=definition(assetId),old=definition(c?.asset?.assetId);
  if(!c?.asset||!old?.placeable||!a?.placeable||c.gameplay)return false;
  if(c.asset.boundary)return !!(c.editable||c.forestEditable)&&!!old.forest&&!!a.forestSolid;
  // Only like-for-like nonblocking decoration replacements. Modular/linked assets
  // have different collision and identity rules and must use their own adapter.
  return !!c.editable&&c.asset.assetId.startsWith('decor:')&&assetId.startsWith('decor:')&&a.terrain.includes(c.terrain);
 }
 function replace(selection,assetId){
  if(!Array.isArray(selection)||!selection.length||selection.some(p=>!inBounds(p.x,p.y)))throw Error('Select existing assets first');
  return transaction('Replace selected assets',(get,put)=>{
   const group=points(selection).map(p=>{const c=get(p.x,p.y);if(c?.asset?.id!==p.id||!replacement(c,assetId))throw Error('Replacement incompatible or protected; no assets changed');return c});
   const selected=[];let replaced=0;
   for(const c of group){let a=c.asset;if(a.assetId!==assetId){
    a=a.boundary?{...a,assetId}:{id:'draft:'+ ++serial,assetId,origin:'draft'};
    put(c.x,c.y,{...c,asset:a});replaced++;
   }selected.push({x:c.x,y:c.y,id:a.id})}
   return {replaced,selection:selected};
  });
 }
 // Eraser accepts mixed ordinary and review-only scenery in one undoable stroke.
 function eraseMode(c,{allowProposals=false}={}){
  if(c?.encounterEligible&&!c.asset&&(c.gameplay?.encounter&&c.gameplay.encounter!=='none'||c.nativeEncounter&&c.gameplay?.encounter!=='none'))return 'encounter';
  if(!c?.asset)return null;if(c.terrainPreview)return 'proposal';
  const b=baseline(c.x,c.y),a=definition(c.asset.assetId);
  if(!a)return null;
  const decoration=!c.asset.boundary&&(c.asset.assetId.startsWith('decor:')||a.forestKind==='understory');
  if((c.structuralProposal||c.structuralSource||b?.flowerForestEligible||b?.fieldSceneryEligible||decoration&&!a.placeable)&&(allowProposals||decoration||c.structuralProposal)&&structuralAllowed(b,null))return 'proposal';
  if(c.recoveryProposal&&recoveryAllowed(b,{...c,asset:null}))return 'proposal';
  if(c.editable&&a.placeable&&(!c.asset.boundary||c.asset.origin==='draft'))return 'native';
  return null;
 }
 function eraseBrush(cells,options={}){
  return transaction('Erase scenery',(get,put)=>{let deleted=0,proposals=0,skipped=0;
   for(const {x,y} of points(cells)){const c=get(x,y);if(c?.stack?.length){put(x,y,{...c,stack:c.stack.slice(0,-1)});deleted++;continue}if(!c?.asset&&c?.encounterEligible&&(c.gameplay?.encounter&&c.gameplay.encounter!=='none'||c.nativeEncounter&&c.gameplay?.encounter!=='none')){const g={...c.gameplay};if(baseline(x,y)?.nativeEncounter)g.encounter='none';else delete g.encounter;const next=Object.keys(g).length?g:null;if(!next||gameplayCheck(c,next,c.asset)){put(x,y,{...c,gameplay:next});deleted++;continue}}const mode=eraseMode(c,options);
    if(!mode||mode==='encounter'){skipped++;continue}
    put(x,y,{...c,asset:null,structuralProposal:mode==='proposal'});deleted++;if(mode==='proposal')proposals++;
   }return {deleted,proposals,skipped};
  });
 }
 function erase(selection){return transaction('Delete assets',(get,put)=>{const group=getSelection(selection,get);for(const c of group)put(c.x,c.y,{...c,asset:null});return {deleted:group.length}})}
 function structuralEdit(selection,operation,dx=0,dy=0){
  if(!['delete','move','replace'].includes(operation)||!selection?.length||selection.some(p=>!inBounds(p.x,p.y)))throw Error('Select captured structural assets first');
  if(operation==='move'&&(!Number.isInteger(dx)||!Number.isInteger(dy)||!dx&&!dy))throw Error('Choose a different tile destination');
  return transaction('Structural layout proposal',(get,put)=>{
   const group=points(selection).map(p=>{const c=get(p.x,p.y);if(!c?.asset||c.asset.id!==p.id||!c.structuralSource&&!c.structuralProposal)throw Error('Select only native structural assets for this proposal');return c});
   const selected=[];
   if(operation==='replace'){
    for(const c of group){const a={...c.asset,assetId:dx};if(!(c.recoveryProposal?recoveryAllowed(baseline(c.x,c.y),{...c,asset:a}):structuralAllowed(baseline(c.x,c.y),a)))throw Error('Choose a compatible structural replacement');put(c.x,c.y,{...c,asset:a,structuralProposal:true});selected.push({x:c.x,y:c.y,id:a.id})}
    return {selection:selected,changedAssets:group.length};
   }
   if(operation==='move'){
    const sources=new Set(group.map(c=>key(c.x,c.y)));
    for(const c of group){const t=get(c.x+dx,c.y+dy),a={...c.asset,id:'draft:'+ ++serial,origin:'draft'};if(!t||t.asset&&!sources.has(key(t.x,t.y))||t.gameplay||!structuralAllowed(baseline(t.x,t.y),a))throw Error('Structural move requires inspected empty compatible destination tiles');selected.push({x:t.x,y:t.y,id:a.id,a,t})}
   }
   for(const c of group)put(c.x,c.y,{...c,asset:null,structuralProposal:true});
   for(const q of selected)put(q.x,q.y,{...q.t,asset:q.a,structuralProposal:true});
   return {selection:selected.map(({x,y,id})=>({x,y,id})),changedAssets:group.length};
  });
 }
 function move(selection,dx,dy){
  if(!Number.isInteger(dx)||!Number.isInteger(dy))throw Error('Move must snap to tiles');if(!dx&&!dy)return {changed:0,selection:copy(selection)};
  return transaction('Move assets',(get,put)=>{const group=getSelection(selection,get),source=new Set(group.map(c=>key(c.x,c.y)));
   for(const c of group){const t=get(c.x+dx,c.y+dy),a=definition(c.asset.assetId);if(!t?.editable||t.routePaintEligible&&!a.id.startsWith('decor:')||t.gameplay||!a.terrain.includes(t.terrain)||a.forest&&!t.forestEligible||t.asset&&!source.has(key(t.x,t.y)))throw Error('Move blocked; no assets changed')}
   for(const c of group)put(c.x,c.y,{...c,asset:null});
   const result=[];for(const c of group){const x=c.x+dx,y=c.y+dy,t=get(x,y);put(x,y,{...t,asset:c.asset});result.push({x,y,id:c.asset.id})}return {selection:result,moved:group.length}
  })
 }
 function clipboard(selection){const group=getSelection(selection,current);if(!group.length)return [];const x=Math.min(...group.map(c=>c.x)),y=Math.min(...group.map(c=>c.y));return group.map(c=>({dx:c.x-x,dy:c.y-y,assetId:c.asset.assetId,w:c.asset.w,h:c.asset.h}))}
 function paste(clip,x,y){if(!Array.isArray(clip)||clip.length>STROKE_LIMIT)throw Error('Invalid clipboard');
  return transaction('Paste assets',(get,put)=>{const occupied=new Set(),targets=clip.map(p=>{const a=definition(p.assetId),tx=x+p.dx,ty=y+p.dy,t=get(tx,ty),k=key(tx,ty);if(!a?.placeable||!t?.editable||t.routePaintEligible&&!a.id.startsWith('decor:')||t.asset||t.gameplay||!a.terrain.includes(t.terrain)||a.forest&&!t.forestEligible||occupied.has(k))throw Error('Paste blocked; no assets changed');occupied.add(k);return {t,a,p}});
   const selection=[];for(const {t,a,p} of targets){const asset={id:'draft:'+ ++serial,assetId:a.id,origin:'draft',...(p.w&&p.h?{w:p.w,h:p.h}:{})};put(t.x,t.y,{...t,asset});selection.push({x:t.x,y:t.y,id:asset.id})}return {pasted:selection.length,selection}
  })
 }
 // Bulk exterior operations deliberately copy scenery and terrain, not linked gameplay identities.
 function areaBounds(a,b){
  if(!a||!b||![a.x,a.y,b.x,b.y].every(Number.isInteger))throw Error('Choose a rectangular tile area');
  const x=Math.max(0,Math.min(a.x,b.x)),y=Math.max(0,Math.min(a.y,b.y)),xx=Math.min(width-1,Math.max(a.x,b.x)),yy=Math.min(height-1,Math.max(a.y,b.y));
  const w=xx-x+1,h=yy-y+1;if(w<1||h<1||w*h>STROKE_LIMIT)throw Error('Area must contain 1–'+STROKE_LIMIT+' world tiles');
  return {x,y,w,h};
 }
 function areaPoints(area){
  const {x,y,w,h}=area||{};if(![x,y,w,h].every(Number.isInteger)||w<1||h<1||w*h>STROKE_LIMIT||!inBounds(x,y)||!inBounds(x+w-1,y+h-1))throw Error('Invalid or oversized area');
  const out=[];for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++)out.push({x:x+dx,y:y+dy});return out;
 }
 function floodArea(area,seed){
  areaPoints(area);const {x,y,w,h}=area,inside=(p)=>p.x>=x&&p.y>=y&&p.x<x+w&&p.y<y+h;
  if(!seed||!inside(seed))throw Error('Click a seed tile inside the selected rectangle');
  const start=current(seed.x,seed.y);if(!start)throw Error('No terrain at seed');
  const out=[],queue=[seed],seen=new Set([key(seed.x,seed.y)]);
  for(let i=0;i<queue.length;i++){const p=queue[i],c=current(p.x,p.y);if(!c||c.map!==start.map||c.terrain!==start.terrain)continue;out.push(p);for(const [dx,dy] of topology.CARD){const q={x:p.x+dx,y:p.y+dy},k=key(q.x,q.y);if(inside(q)&&!seen.has(k)){seen.add(k);queue.push(q)}}}
  return out;
 }
 function eraseArea(cells,{allowProposals=false}={}){
  return transaction('Clear area scenery',(get,put)=>{let deleted=0,skipped=0;for(const p of points(cells)){const c=get(p.x,p.y);if(!c||c.entranceTarget||c.objectProposal||c.gameplay?.entity){skipped++;continue}
   const mode=eraseMode(c,{allowProposals});if(c.asset&&mode&&mode!=='encounter'){deleted+=1+c.stack.length;put(p.x,p.y,{...c,asset:null,stack:[],structuralProposal:mode==='proposal'});}else if(c.stack.length){deleted+=c.stack.length;put(p.x,p.y,{...c,stack:[]});}else skipped++;
  }return {deleted,skipped}});
 }
 function copyArea(area,{terrain:ground=true,scenery=true}={}){
  const cells=[];for(const p of areaPoints(area)){const c=current(p.x,p.y);if(!c||c.entranceTarget||c.objectProposal||c.gameplay?.entity)continue;
   const v={dx:p.x-area.x,dy:p.y-area.y};if(ground&&MATERIALS.includes(c.terrain))v.terrain=c.terrain;
   if(scenery&&c.sceneryInspected){const list=[c.asset,...c.stack].filter(Boolean);if(list.every(a=>{const def=definition(a.assetId);return def?.placeable&&!def.building})){
    const shape=a=>({assetId:a.assetId,...(a.boundary?{boundary:true}:{}),...(a.w&&a.h?{w:a.w,h:a.h}:{})});
    v.scenery=list.map(shape);
   }}
   if(Object.hasOwn(v,'terrain')||Object.hasOwn(v,'scenery'))cells.push(v);
  }return {format:'critters-exterior-stamp',version:1,w:area.w,h:area.h,cells};
 }
 function validateAreaClip(clip){
  if(clip?.format!=='critters-exterior-stamp'||clip.version!==1||!Number.isInteger(clip.w)||!Number.isInteger(clip.h)||clip.w<1||clip.h<1||clip.w*clip.h>STROKE_LIMIT||!Array.isArray(clip.cells)||clip.cells.length>clip.w*clip.h)throw Error('Invalid area clipboard');
  const seen=new Set();for(const c of clip.cells){if(!c||!Number.isInteger(c.dx)||!Number.isInteger(c.dy)||c.dx<0||c.dy<0||c.dx>=clip.w||c.dy>=clip.h||seen.has(key(c.dx,c.dy))||Object.hasOwn(c,'terrain')&&!MATERIALS.includes(c.terrain)||Object.hasOwn(c,'scenery')&&(!Array.isArray(c.scenery)||c.scenery.length>33||c.scenery.some((a,i)=>{const d=definition(a?.assetId);return !d?.placeable||d.building||a.boundary&&(!d.forestSolid||i>0)||((a.w!==undefined||a.h!==undefined)&&(!Number.isFinite(a.w)||!Number.isFinite(a.h)||a.w<=0||a.h<=0||a.w>512||a.h>512))})))throw Error('Invalid or unavailable stamp artwork');seen.add(key(c.dx,c.dy))}
  return clip;
 }
 function transformArea(clip,operation){
  const t=validateAreaClip(clip);if(!['rotate','flipX','flipY'].includes(operation))throw Error('Unknown stamp transform');
  const rotate=operation==='rotate',dirMap=rotate?{N:'E',E:'S',S:'W',W:'N'}:operation==='flipX'?{N:'N',E:'W',S:'S',W:'E'}:{N:'S',E:'E',S:'N',W:'W'};
  const transform=a=>{let assetId=a.assetId;const spec=topology.spec(assetId);
   if(spec?.direction)assetId=assetId.replace(':'+spec.direction+':',':'+dirMap[spec.direction]+':');
   if(rotate&&spec?.gate)assetId=assetId.replace(/:(horizontal|vertical):/,(_,v)=>':'+(v==='horizontal'?'vertical':'horizontal')+':');
   return {...a,assetId};
  };
  return validateAreaClip({...t,w:rotate?t.h:t.w,h:rotate?t.w:t.h,cells:t.cells.map(c=>({...c,dx:rotate?t.h-1-c.dy:operation==='flipX'?t.w-1-c.dx:c.dx,dy:rotate?c.dx:operation==='flipY'?t.h-1-c.dy:c.dy,...(c.scenery?{scenery:c.scenery.map(transform)}:{})}))});
 }
 function pasteArea(clip,x,y,{replace=false,allowProposals=false}={}){
  const t=validateAreaClip(clip);if(!Number.isInteger(x)||!Number.isInteger(y))throw Error('Choose a tile destination');
  return transaction('Stamp exterior area',(get,put)=>{let pasted=0,skipped=0,scenery=0;
   for(const p of t.cells){const tx=x+p.dx,ty=y+p.dy,c=get(tx,ty);if(!c||c.entranceTarget||c.objectProposal||c.gameplay?.entity){skipped++;continue}
    let next={...c},changed=false,art=Object.hasOwn(p,'scenery')&&c.sceneryInspected&&(replace||!c.asset&&!c.stack.length);
    if(Object.hasOwn(p,'terrain')&&p.terrain!==c.terrain){const mode=terrainMode(c,p.terrain,{underAssets:true});if(!mode||mode==='proposal'&&!allowProposals){skipped++;continue}next.terrain=p.terrain;next.terrainProposal=mode==='proposal';changed=true;}
    if(art){
     const old=!!c.asset||!!c.stack.length,empty={...next,asset:null,stack:[]};
     if(old){const mode=eraseMode(c,{allowProposals});if(c.asset&&(!mode||mode==='encounter'||mode==='proposal'&&!allowProposals)){skipped++;continue}empty.structuralProposal=mode==='proposal';}
     if(p.scenery.length){
      const [first,...rest]=p.scenery,a=definition(first.assetId),mode=placement(empty,a,{allowProposals,boundary:!!first.boundary,overwriteFlowers:false});
      if(!mode||mode==='proposal'&&!allowProposals||rest.length&&!allowProposals){skipped++;continue}
      const make=v=>({assetId:v.assetId,id:'draft:'+ ++serial,origin:'draft',...(v.boundary?{boundary:true}:{}),...(v.w!==undefined&&v.h!==undefined?{w:v.w,h:v.h}:{})});
      next={...empty,asset:make(first),stack:rest.map(make),structuralProposal:mode==='proposal'};scenery+=p.scenery.length;changed=true;
     }else if(old&&replace){next=empty;changed=true}
    }else if(p.scenery?.length){skipped++;continue}
    if(changed){put(tx,ty,next);pasted++}
   }return {pasted,scenery,skipped};
  });
 }
 function history(from,to,side){const item=from.pop();if(!item)return false;apply(item.edits,side);remember(to,item);return true}
 function restore(cells){
  if(!Array.isArray(cells)||cells.length>LIMIT)throw Error('Invalid imported draft');
  const next=new Map(),ids=new Set(),entities=new Set();let maxSerial=serial;
  for(const d of cells){
   const b=baseline(d.x,d.y),k=key(d.x,d.y);if(!b||b.map!==d.map||b.localX!==d.localX||b.localY!==d.localY||next.has(k))throw Error('Stale or duplicate draft coordinate');
   const a=Object.hasOwn(d,'asset')?d.asset:b.asset,kind=d.terrain??b.terrain,def=a&&definition(a.assetId),recovered=d.recoveryProposal===true&&recoveryAllowed(b,{...d,asset:a,terrain:kind});if(d.recoveryProposal&&!recovered)throw Error('Unrecoverable visual edit at '+k);
   if(d.terrainProposal===true&&(!Object.hasOwn(d,'terrain')||!b.terrainPreview||!MATERIALS.includes(kind)))throw Error('Invalid terrain proposal');
   if(Object.hasOwn(d,'terrain')&&!d.terrainProposal&&(!(b.terrainEditable??b.editable)||!GROUND.includes(kind)))throw Error('Protected terrain');
   if(d.objectProposal&&!objectCheck(b,d.objectProposal,{recovery:!!recovered}))throw Error('Invalid object proposal at '+k);
   if(Object.hasOwn(d,'asset')){
    const proposal=d.structuralProposal===true&&(recovered||structuralAllowed(b,a));if(d.structuralProposal&&!proposal)throw Error('Invalid structural proposal');if(!proposal&&!b.editable&&!(b.forestEditable&&a?.boundary&&def?.forestSolid))throw Error('Protected asset');
    if(a&&!proposal&&(!def?.placeable||def.reviewOnly||b.routePaintEligible&&!a.assetId.startsWith('decor:')||a.boundary&&!def.forestSolid||!b.forestEditable&&(!def.terrain.includes(d.terrainProposal?b.terrain:kind)||def.forest&&!b.forestEligible)))throw Error('Incompatible imported asset');
    if(a){if(ids.has(a.id))throw Error('Duplicate asset');ids.add(a.id);const match=/^draft:(\d+)$/.exec(a.id);if(a.origin==='draft'&&!match)throw Error('Invalid draft identity');if(match){const n=Number(match[1]);if(!Number.isSafeInteger(n))throw Error('Invalid asset serial');maxSerial=Math.max(maxSerial,n)}}
   }
   if(d.stack){if(!Array.isArray(d.stack)||d.stack.length>32)throw Error('Invalid stack');for(const a of d.stack){const n=/^draft:(\d+)$/.exec(a.id);if(!n||!Number.isSafeInteger(+n[1])||ids.has(a.id)||!definition(a.assetId)?.placeable||definition(a.assetId)?.building)throw Error('Invalid stacked asset');ids.add(a.id);maxSerial=Math.max(maxSerial,+n[1]);}}if(d.gameplay&&!gameplayCheck({...b,terrain:kind},d.gameplay,a))throw Error('Invalid gameplay record');
   if(d.gameplay?.entity){if(entities.has(d.gameplay.entity.id))throw Error('Duplicate entity relocation');entities.add(d.gameplay.entity.id)}
   next.set(k,copy(d));
  }
  const read=(x,y)=>{const d=next.get(key(x,y)),b=baseline(x,y);return topology.spec((d&&Object.hasOwn(d,'asset')?d.asset:b?.asset)?.assetId)||(d?.structuralProposal?null:nativeStructure(x,y))};
  for(const d of next.values()){const a=topology.spec(d.asset?.assetId);if(a&&!d.structuralProposal&&!d.recoveryProposal)for(let i=0;i<4;i++){const [dx,dy]=topology.CARD[i],b=read(d.x+dx,d.y+dy);if((b?.native&&a.family!=='fence'&&a.family===b.family)||topology.conflicts(a,b,i))throw Error('Incompatible imported construction')}}
  // A moved native identity must have its original coordinate explicitly cleared or replaced.
  const removedNative=new Set();for(const q of next.values()){const b=baseline(q.x,q.y);if(b?.asset&&Object.hasOwn(q,'asset')&&q.asset?.id!==b.asset.id)removedNative.add(b.asset.id)}
  for(const d of next.values()){const a=d.asset;if(a?.origin!=='native')continue;const b=baseline(d.x,d.y);if(b?.asset?.id!==a.id&&!removedNative.has(a.id)){const source=next.values();const match=/^native(?:-depth)?:([^:]+):(\d+),(\d+):(.+)$/.exec(a.id);const cleared=d.recoveryProposal&&match&&a.assetId==='decor:'+match[4]&&[...source].some(q=>q.map===match[1]&&q.localX===Number(match[2])&&q.localY===Number(match[3])&&Object.hasOwn(q,'asset')&&q.asset?.id!==a.id);if(!cleared)throw Error('Native asset original location is missing at '+key(d.x,d.y))}}
  topology.validateBridgeGroups([...next.values()].flatMap(c=>[c,...topology.CARD.map(([dx,dy])=>({x:c.x+dx,y:c.y+dy}))]),(x,y)=>{const q=next.get(key(x,y));return topology.spec((q&&Object.hasOwn(q,'asset')?q.asset:baseline(x,y)?.asset)?.assetId)});checkReservations([...next.values()]);
  const edits=[];for(const k of new Set([...overrides.keys(),...next.keys()])){const before=overrides.get(k)||null,after=next.get(k)||null;if(JSON.stringify(before)!==JSON.stringify(after))edits.push({k,before:copy(before),after:copy(after)})}
  if(edits.length){apply(edits,'after');remember(undo,{label:'Restore draft',edits});redo.length=0}serial=maxSerial;return {changed:edits.length};
 }
 let sortedRevision=-1,sorted=[];function snapshot(){if(sortedRevision!==revision){sorted=[...overrides.values()].sort((a,b)=>a.y-b.y||a.x-b.x);sortedRevision=revision;}return {revision,cells:sorted.map(copy)}}
 function entityEdit(id){for(const c of overrides.values())if(c.gameplay?.entity?.id===id)return copy(c);return null;}
 return Object.freeze({current,original,placement,paint,bridge,seawall,construct,forestPaint,replantForest,thinForest,gameplay,terrain,terrainMode,selectRect,objectEdit,clearObjectEdit,replace,structuralEdit,erase,eraseMode,eraseBrush,move,clipboard,paste,areaBounds,areaPoints,floodArea,eraseArea,copyArea,transformArea,validateAreaClip,pasteArea,restore,snapshot,entityEdit,visibleCells,undo:()=>history(undo,redo,'before'),redo:()=>history(redo,undo,'after'),status:()=>({cells:overrides.size,undo:undo.length,redo:redo.length,revision}),clear:()=>{if(!overrides.size)return false;const edits=[...overrides].map(([k,before])=>({k,before:copy(before),after:null}));apply(edits,'after');remember(undo,{label:'Clear draft',edits});redo.length=0;return true}})
}
const api={create,GROUND,MATERIALS,LIMIT,STROKE_LIMIT};if(typeof module==='object'&&module.exports)module.exports=api;else root.CrittersDraft=api;
})(typeof globalThis!=='undefined'?globalThis:this);
