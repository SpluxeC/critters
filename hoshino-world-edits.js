/* Permanent world edit layers. Shared by the game, editor and batch compiler. */
(function(root){
'use strict';
const MANIFEST='data/world-edits/manifest.json',FORMAT='critters-world-edits',VERSION=1,MAX=250000;
const own=(o,k)=>Object.hasOwn(o,k),key=(map,x,y)=>map+':'+x+','+y;
const clone=v=>JSON.parse(JSON.stringify(v));
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const same=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
const digestPattern=/^[a-f0-9]{64}$/;
const batchId=/^batch-[a-z0-9-]{1,64}$/;
function validateManifest(m){
 if(!m||m.format!==FORMAT||m.version!==VERSION||!Array.isArray(m.batches)||m.batches.length>10000)throw Error('Invalid world edits manifest');
 const ids=new Set();
 for(const b of m.batches){
  if(!b||!batchId.test(b.id)||ids.has(b.id)||b.path!=='data/world-edits/batches/'+b.id+'.json'||!digestPattern.test(b.sha256)||!Number.isSafeInteger(b.bytes)||b.bytes<=0)throw Error('Invalid world edit batch descriptor');ids.add(b.id);
 }
 return clone(m);
}
function validateAsset(a){
 if(a===null)return;
 if(!a||typeof a.id!=='string'||!a.id||a.id.length>500||!/^decor:[a-z0-9-]+$/.test(a.assetId)||a.origin!=='native'||a.boundary||!Number.isFinite(a.w)||!Number.isFinite(a.h)||a.w<=0||a.h<=0||a.w>128||a.h>128||Object.keys(a).some(k=>!['id','assetId','origin','w','h'].includes(k)))throw Error('Invalid compiled decoration');
}
const MATERIALS=['grass','yard','path','road','plaza','stone','forest','sand','desert','snow','swamp','rice','rock','mountain','volcanic','water','floor','wood','wall','cavefloor','cavewall','beach','bridge','door'];
const forestSpec=id=>{const m=/^forest:tree:([a-z-]+)(:small)?$/.exec(id||'');if(m)return {tree:true,theme:m[1],small:!!m[2],solid:true};const n=/^forest:understory:(leafy-shrub|snow-shrub|fern-cluster|wildflower-grass|flower-cluster|moss-rock|cattails)$/.exec(id||'');return n?{naturalId:n[1],solid:['leafy-shrub','snow-shrub'].includes(n[1])}:null};
function validateSceneryAsset(a){
 if(a===null||!forestSpec(a.assetId))return validateAsset(a);
 if(typeof a.id!=='string'||!a.id||a.id.length>500||a.origin!=='native'||typeof a.boundary!=='boolean'||a.boundary&&!forestSpec(a.assetId).solid||Object.keys(a).some(k=>!['id','assetId','origin','boundary'].includes(k)))throw Error('Invalid compiled forest asset');
}
function validateTerrainRecord(r){
 if(!r||typeof r.map!=='string'||!r.map||!['x','y','localX','localY'].every(k=>Number.isInteger(r[k])&&r[k]>=0)||r.map==='region'&&(r.x!==r.localX||r.y!==r.localY)||!MATERIALS.includes(r.before)||!MATERIALS.includes(r.after)||r.before===r.after)throw Error('Invalid terrain edit');
}

const EXTRA=['construction','habitats','objects','gates','blocks','layered','linked'];
const CARD=[[0,-1],[1,0],[0,1],[-1,0]];
function spec(id){
 if(id==='build:pond')return {family:'pond',axis:null,blocking:true};
 let m=/^build:fence:(brown|white)(?::gate:(horizontal|vertical):(open|closed))?$/.exec(id||'');
 if(m)return {family:'fence',style:m[1],gate:m[2]?m[2]+'-'+m[3]:null,axis:m[2]||null,blocking:m[3]!=='open'};
 m=/^build:raised:([1-3])$/.exec(id||'');
 if(m)return {family:'raised',level:Number(m[1]),axis:null,blocking:false};
 m=/^build:(cliff|ledge|stairs):(N|E|S|W):([1-3])$/.exec(id||'');
 if(m)return {family:m[1],direction:m[2],level:Number(m[3]),axis:m[1]==='cliff'?null:('NS'.includes(m[2])?'horizontal':'vertical'),blocking:m[1]==='cliff',directional:m[1]==='ledge'};
 return null;
}
function compatible(a,b,i){
 if(!a||!b||a.family!==b.family)return false;
 const axis=i%2?'horizontal':'vertical';
 if(a.axis&&a.axis!==axis||b.axis&&b.axis!==axis)return false;
 if(a.family==='fence')return a.style===b.style;
 return a.level===b.level&&(a.family==='cliff'||a.direction===b.direction);
}
function maskAt(x,y,a,read){return CARD.reduce((m,[dx,dy],i)=>m|(compatible(a,read(x+dx,y+dy),i)?1<<i:0),0)}
function conflicts(a,b,i){if(!a||!b||a.family!==b.family)return false;if(a.family==='fence')return a.style!==b.style||!compatible(a,b,i);if(a.family==='cliff'||a.family==='raised')return a.level!==b.level;return !compatible(a,b,i)&&((i%2?'horizontal':'vertical')===a.axis||(i%2?'horizontal':'vertical')===b.axis)}

const TOPO={CARD,spec,compatible,maskAt,conflicts};
const habitatLand=['grass','yard','snow','sand','beach','swamp','rice','desert'];
const extraCoord=r=>({x:r.x,y:r.y,map:r.map,localX:r.localX,localY:r.localY});
function checkCoord(r){
 if(!r||typeof r.map!=='string'||!r.map||r.map.startsWith('interior:')||!['x','y','localX','localY'].every(k=>Number.isInteger(r[k])&&r[k]>=0)||r.map==='region'&&(r.x!==r.localX||r.y!==r.localY))throw Error('Invalid native layer coordinate');
}
function validProfile(p){return p===null||!!(p&&['land','water'].includes(p.kind)&&p.config&&Number.isFinite(p.config.rate)&&p.config.rate>0&&p.config.rate<=100&&Array.isArray(p.config.entries)&&p.config.entries.length)}
function readHabitat(v,ctx){
 const kind=ctx.habitatRule(v.t,v.m,v.p.x,v.p.y),config=v.p.map==='region'?v.t.encounterConfig:v.m?.encounterConfig?.[v.k];
 if(!kind)return null;
 const p={kind,config};if(!validProfile(p))throw Error('Native habitat configuration unavailable');return clone(p);
}
function sourceHabitat(id,blueprint){
 if(id==='none')return null;
 if(typeof id!=='string'||!/^.+:\d+,\d+$/.test(id))throw Error('Invalid native habitat source');
 const i=id.lastIndexOf(':'),map=id.slice(0,i),k=id.slice(i+1),m=map==='region'?blueprint.region:blueprint.details[map],p={kind:m?.encounters?.[k],config:m?.encounterConfig?.[k]};
 if(!validProfile(p))throw Error('Native habitat source changed');return clone(p);
}
function validObjectAdd(o){
 return !!o&&Object.keys(o).sort().join(',')==='action,id,kind,name,text'&&o.action==='add'&&/^editor-object:[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(o.id)&&['npc','sign'].includes(o.kind)&&typeof o.name==='string'&&o.name.trim()===o.name&&o.name.length>0&&o.name.length<=80&&typeof o.text==='string'&&o.text.trim()===o.text&&o.text.length>0&&o.text.length<=500&&!/[<>]/.test(o.name+o.text);
}
function authoredObject(o,x,y){
 if(!validObjectAdd(o))throw Error('Invalid new object definition');
 const common={id:o.id,name:o.name,x,y,notes:'Editor-authored optional object',requirement:''};
 return o.kind==='npc'?{...common,type:'resident',routine:'stationary',facing:'S',patrol:[],dialogue:o.text,team:'',quest:'',sight:0}:{...common,type:'sign',item:'',quantity:1,repeatable:true,interaction:o.text,destination:''};
}
const requirementAtoms=['First Critter received','Starter received and rival battle completed',...Array.from({length:8},(_,i)=>'Badge '+(i+1)),'Vegetation cutter learned','Water Critter + saddle','Paragon registered','homestead owned','ruinsOpened','archiveOpened','eclipseIntroduced','eclipseOperationsComplete','dragonStoryComplete','primordialStoryComplete','beastStoryComplete','storyResolved','Tutorial complete; Badge 1; regionalHistoryRevealed (both ancient tablets)',...Array.from({length:4},(_,i)=>'Paragon trial '+(i+1)+' completed'),...['guard','research','commander'].map(n=>'eclipse-hq-'+n+' defeated')];
function validRequirement(v){return typeof v==='string'&&v.length<=300&&!!v&&(requirementAtoms.includes(v)||v.replaceAll('Water Critter + saddle','Water Critter and saddle').split(' + ').every(q=>requirementAtoms.includes(q==='Water Critter and saddle'?'Water Critter + saddle':q)))}
function gateListFor(map,ctx){return map==='region'?ctx.blueprint.region.gates:ctx.blueprint.details[map]?.gates}
function gatePoint(raw,ctx){const p=raw.position,scale=ctx.terrain.cellSize||25;return p.map==='region'?{x:Math.floor(p.x/scale),y:Math.floor(p.y/scale)}:{x:p.x,y:p.y}}
function gateRecord(c,ctx){
 const raw=ctx.surface.sample(c.x,c.y),p=c.objectProposal,list=gateListFor(c.map,ctx);
 if(!raw||!list||!p||raw.position.map!==c.map||raw.position.x!==c.localX||raw.position.y!==c.localY)throw Error('Gate source projection changed');
 const add=p.action==='gate-add',old=add?null:list.find(g=>'gate:'+c.map+':'+g.id===p.id),src=gatePoint(raw,ctx);
 if(add?p.id!=='gate-draft:'+c.x+','+c.y:!old||old.x!==src.x||old.y!==src.y||old.oneWay||/admission$/i.test(old.name))throw Error('Protected or stale checkpoint');
 const dest=p.action==='gate-delete'?null:ctx.surface.sample(p.x,p.y);
 if(dest&&dest.position.map!==c.map||p.action!=='gate-delete'&&!dest)throw Error('Checkpoint destination projection changed');
 const q=dest&&gatePoint(dest,ctx),after=q&&{...(old||{id:'editor-gate:'+c.x+','+c.y,type:'story',notes:'Editor checkpoint',oneWay:false,direction:''}),...q,name:p.name.trim(),requirement:p.requirement};
 return inspectExtra('gates',{...extraCoord(c),terrain:ctx.visualKind(raw),proposal:clone(p),before:old?clone(old):null,after:after||null},ctx);
}
function checkGate(r,ctx){
 const raw=ctx.surface.sample(r.x,r.y),p=raw?.position,list=gateListFor(r.map,ctx),proposal=r.proposal;
 if(!p||!list||p.map!==r.map||p.x!==r.localX||p.y!==r.localY||ctx.visualKind(raw)!==r.terrain)throw Error('Checkpoint baseline changed');
 const src=gatePoint(raw,ctx),old=r.before&&list.find(g=>g.id===r.before.id);
 if(r.before&&(!same(old,r.before)||old.x!==src.x||old.y!==src.y||old.oneWay||/admission$/i.test(old.name)))throw Error('Protected or stale checkpoint');
 if(!r.after)return {raw,p};
 const dest=ctx.surface.sample(proposal.x,proposal.y),q=dest?.position,t=dest?.tile,m=ctx.blueprint.details[r.map];
 if(!q||q.map!==r.map||!same(gatePoint(dest,ctx),{x:r.after.x,y:r.after.y})||list.some(g=>g.id!==old?.id&&(g.id===r.after.id||g.x===r.after.x&&g.y===r.after.y)))throw Error('Checkpoint destination conflict');
 if(old&&old.x===r.after.x&&old.y===r.after.y)return {raw,p};
 const k=q.x+','+q.y;
 if(!['grass','yard','path','road','stone','plaza'].includes(ctx.visualKind(dest))||t.bridge||t.waterRoute||t.naturalBorder||t.restriction||t.elevationKind||t.level||t.ledgeDirection||t.connectorIds?.length||t.worldEditBlocked||ctx.surface.localOverride(q.map,q.x,q.y)||m?.editorWorldBlocks?.[k]||m?.editorConstruction?.[k]||m?.restrictions?.[k]||m?.elevation?.[k]||m?.residentialYards?.fences?.[k]||m?.hinodeLandscape?.solids?.[k]||m?.hinodeSpatial?.privateCells?.[k]||[...(m?.npcs||[]),...(m?.interactive||[])].some(o=>o.x===q.x&&o.y===q.y)||(m?.places||[]).some(o=>q.x>=o.x&&q.x<o.x+o.w&&q.y>=o.y&&q.y<o.y+o.h)||ctx.nav.endpoints(q.map).some(e=>Math.abs(e.x-q.x)+Math.abs(e.y-q.y)<=1))throw Error('Protected checkpoint destination');
 if(r.map==='region'&&[...(ctx.blueprint.region.places||[]),...(ctx.blueprint.region.npcs||[]),...(ctx.blueprint.region.interactive||[])].some(o=>o.x===r.after.x&&o.y===r.after.y))throw Error('Checkpoint conflicts with regional marker');
 return {raw,p};
}
function validateExtra(kind,r){
 checkCoord(r);
 if(!MATERIALS.includes(r.terrain))throw Error('Invalid native layer material');
 if(kind==='gates'){
  const p=r.proposal,b=r.before,a=r.after;
  if(!p||!['gate-add','gate-update','gate-delete'].includes(p.action)||typeof p.id!=='string'||(p.action==='gate-add'?(b!==null||p.id!=='gate-draft:'+r.x+','+r.y):!b||p.id!=='gate:'+r.map+':'+b.id)||(p.action==='gate-delete'?a!==null:!a||!validRequirement(p.requirement)||typeof p.name!=='string'||!p.name.trim()||p.name.length>100||/[<>]/.test(p.name)||!Number.isInteger(p.x)||!Number.isInteger(p.y)||a.name!==p.name.trim()||a.requirement!==p.requirement||a.id!==(b?.id||'editor-gate:'+r.x+','+r.y)||a.oneWay||/admission$/i.test(a.name)||!Number.isInteger(a.x)||!Number.isInteger(a.y)))throw Error('Invalid checkpoint operation');
  if(b&&(b.oneWay||/admission$/i.test(b.name)))throw Error('Protected checkpoint');
  if(a&&b&&!same({...b,x:a.x,y:a.y,name:a.name,requirement:a.requirement},a))throw Error('Checkpoint metadata changed');
  if(a&&!b&&!same(a,{id:'editor-gate:'+r.x+','+r.y,type:'story',notes:'Editor checkpoint',oneWay:false,direction:'',x:a.x,y:a.y,name:a.name,requirement:a.requirement}))throw Error('Unexpected checkpoint metadata');
 }else if(kind==='linked'){
  const s=r.source;
  if(r.map==='region'||!['entrance','building'].includes(r.kind)||!s||![s.id,s.exitId,s.buildingId].every(v=>typeof v==='string'&&v)||s.id===s.exitId||![s.x,s.y].every(Number.isInteger)||s.x<1||s.y<1)throw Error('Invalid linked object identity');
  if(r.kind==='entrance'&&(typeof s.map!=='string'||s.map!=='interior:'+s.buildingId||s.y!==r.localY||Math.abs(s.x-r.localX)!==1||!['grass','yard','path','road','plaza','stone','wall','floor'].includes(r.terrain)))throw Error('Entrance must move one tile sideways on its own front facade');
  if(r.kind==='building'&&(![s.w,s.h,s.doorX,s.doorY].every(Number.isInteger)||s.w<2||s.h<2||s.w>20||s.h>20||s.doorY!==s.y+s.h-1||s.doorX<s.x||s.doorX>=s.x+s.w||r.localX<2||r.localY<2||overlaps({x:s.x,y:s.y,w:s.w,h:s.h},{x:r.localX,y:r.localY,w:s.w,h:s.h})))throw Error('Invalid detached building move');
 }else if(kind==='blocks'){
  if(r.map==='region'||!['block','unblock'].includes(r.action)||!['grass','yard','path','road','stone','plaza'].includes(r.terrain))throw Error('Invalid local collision block');
 }else if(kind==='layered'){
  const h=r.habitat,a=r.scenery,p=h||a;
  if(!r.ground||!p||!!h===!!a||!same(extraCoord(r),extraCoord(r.ground))||!same(extraCoord(r),extraCoord(p))||r.terrain!==r.ground.before||p.terrain!==r.ground.after)throw Error('Invalid layered operation');
  validateTerrainRecord(r.ground);
  if(h)validateExtra('habitats',h);
  else{
   if(!['grass','yard','path','road','plaza','stone','sand','snow','beach'].includes(r.ground.before)||!['grass','yard'].includes(r.ground.after)||!own(a,'before')||!own(a,'after')||typeof a.depth!=='boolean'||same(a.before,a.after))throw Error('Invalid layered decoration');
   validateAsset(a.before);validateAsset(a.after);
   if(a.after&&!/^published:batch-[a-z0-9-]+:draft:[1-9][0-9]*$/.test(a.after.id))throw Error('Layered scenery moves need a dedicated identity adapter');
  }
 }else if(kind==='habitats'){
  if(!validProfile(r.before)||!validProfile(r.after)||same(r.before,r.after)||typeof r.source!=='string'||r.source==='none'&&r.after!==null||r.source!=='none'&&(!r.after||!/^.+:\d+,\d+$/.test(r.source))||r.terrain==='water'&&r.after&&r.after.kind!=='water'||r.terrain!=='water'&&(!habitatLand.includes(r.terrain)||r.after&&r.after.kind!=='land'))throw Error('Invalid habitat record');
 }else if(kind==='construction'){
  const before=r.beforeAssetId??null,a=spec(r.assetId);
  if(!['grass','yard'].includes(r.terrain)||r.map==='region'&&(r.terrain!=='grass'||a?.family==='ledge'&&a.level!==1)||before!==null&&!spec(before)||r.assetId===null&&(!before||r.id!==null)||r.assetId!==null&&(!a||a.family==='pond'&&r.map!=='region'||typeof r.id!=='string'||!/^published:batch-[a-z0-9-]+:draft:[1-9][0-9]*$/.test(r.id))||r.assetId===before)throw Error('Invalid construction operation; use native water for local ponds');
 }else if(kind==='objects'){
  const s=r.source;
  if(r.action==='add'){
   if(r.map==='region'||!validObjectAdd(r.object)||!s||s.id!==r.object.id||s.kind!==r.object.kind||s.x!==r.localX||s.y!==r.localY)throw Error('Invalid new native object');
   return;
  }
  if(r.map==='region'||!s||!['npc','sign','prop'].includes(s.kind??'npc')||typeof s.id!=='string'||!s.id||!Number.isInteger(s.x)||!Number.isInteger(s.y)||s.x<0||s.y<0||(r.action==='delete'?(s.x!==r.localX||s.y!==r.localY):s.x===r.localX&&s.y===r.localY)||r.action!==undefined&&!['move','delete'].includes(r.action))throw Error('Invalid native object operation');
 }else throw Error('Unknown extra native layer');
}
function readConstruction(c,ctx){
 const p=ctx.surface.sample(c.x,c.y)?.position;if(!p||p.map!==c.map||p.x!==c.localX||p.y!==c.localY)return null;
 const k=p.x+','+p.y,m=ctx.blueprint.details[p.map],a=p.map==='region'?ctx.blueprint.editorRegionalConstruction?.[k]:m?.editorConstruction?.[k];
 const fence=m?.residentialYards?.fences?.[k],e=m?.elevation?.[k],ground=m?.terrain[p.y*m.w+p.x];
 if(a)return a.assetId;
 if(!['grass','yard'].includes(ground))return null;
 if(fence&&['brown','white'].includes(fence.style)&&!e)return 'build:fence:'+fence.style;
 if(e&&Number.isInteger(e.level)&&e.level>=1&&e.level<=3&&!fence){
  if(e.kind==='high')return 'build:raised:'+e.level;
  if(['cliff','stairs'].includes(e.kind)&&['N','E','S','W'].includes(e.direction))return 'build:'+e.kind+':'+e.direction+':'+e.level;
 }
 return null;
}
function objectSource(r,ctx){
 const s=r.source,m=ctx.blueprint.details[r.map],prop=s.kind==='sign'||s.kind==='prop',list=prop?'interactive':'npcs',n=m?.[list]?.find(o=>o.id===s.id);
 if(!n||n.x!==s.x||n.y!==s.y||n.requirement||n.quest||n.destination||n.item||n.legendarySpeciesId||m.hinodeSpatial?.privateCells?.[s.x+','+s.y]||ctx.nav.endpoints(r.map).some(e=>Math.abs(e.x-s.x)+Math.abs(e.y-s.y)<=2))throw Error('Protected or changed native object');
 if(prop){if(!['sign','other','resource'].includes(n.type)||s.kind==='sign'&&n.type!=='sign'||n.repeatable!==true)throw Error('Protected interactive object')}
 else if(n.type!=='resident'||n.team||n.sight||(n.patrol||[]).length||n.routine&&n.routine!=='stationary')throw Error('Protected native resident');
 return {m,n,list};
}
function checkExtraTarget(kind,r,ctx){
 if(kind==='gates')return checkGate(r,ctx);
 if(kind==='blocks'){const v=physicalTarget(r,ctx);if(!v.m||v.material!==r.terrain||ctx.nav.endpoints(r.map).some(e=>Math.abs(e.x-v.p.x)+Math.abs(e.y-v.p.y)<=2))throw Error('Protected collision target');if(r.action==='unblock'){if(!v.m.editorCollisionBlocks?.[v.k]||!v.m.editorWorldBlocks?.[v.k]||v.habitat||v.nativeForest)throw Error('Only an earlier editor collision block can be removed')}else{assertSceneryTarget({...r,before:null,after:null},ctx);if(v.m.editorWorldBlocks?.[v.k])throw Error('Collision already blocked')}return v;}
 if(kind==='layered'){
  const v=physicalTarget(r,ctx,{terrain:true}),g=r.ground,h=r.habitat;
  if(v.material!==g.before||v.nativeForest||v.m?.editorCollisionBlocks?.[v.k]||!LAND.concat('water').includes(g.before)||!LAND.concat('water').includes(g.after)||v.t.overlay&&g.after==='water')throw Error('Incompatible or stale layered terrain');
  if(h){if(!same(readHabitat(v,ctx),h.before)||!same(sourceHabitat(h.source,ctx.blueprint),h.after))throw Error('Incompatible or stale layered habitat');}
  else{assertTerrainTarget(g,ctx);assertSceneryTarget({...r.scenery,terrain:g.before},ctx);}
  return v;
 }
 if(kind==='objects'&&r.action==='delete'){
  const {m,n}=objectSource(r,ctx),raw=ctx.surface.sample(r.x,r.y),p=raw?.position,k=r.localX+','+r.localY;
  if(!p||p.map!==r.map||p.x!==n.x||p.y!==n.y||ctx.visualKind(raw)!==r.terrain||ctx.surface.localOverride(p.map,p.x,p.y))throw Error('Object deletion baseline changed');
  return {raw,p,m,k,t:raw.tile,material:r.terrain};
 }
 if(kind==='construction'&&r.beforeAssetId){
  const raw=ctx.surface.sample(r.x,r.y),p=raw?.position,m=ctx.blueprint.details[r.map],k=r.localX+','+r.localY;
  if(r.map==='region'){const a=ctx.blueprint.editorRegionalConstruction?.[k];if(!p||p.map!=='region'||p.x!==r.x||p.y!==r.y||a?.assetId!==r.beforeAssetId||a.terrain!==r.terrain)throw Error('Regional construction baseline changed');return {raw,p,m:null,k,t:raw.tile,material:r.terrain}}
  if(!p||p.map!==r.map||p.x!==r.localX||p.y!==r.localY||readConstruction(r,ctx)!==r.beforeAssetId||(m?.editorConstruction?.[k]?.terrain??ctx.visualKind(raw))!==r.terrain||ctx.surface.localOverride(p.map,p.x,p.y)||m.hinodeSpatial?.privateCells?.[k]||(!m.editorConstruction?.[k]&&((!m.residentialYards?.fences?.[k]&&!m.elevation?.[k])||m.restrictions?.[k]||m.hinodeLandscape?.solids?.[k]||m.hinodeLandscape?.placements?.[k]||m.hinodeLandscape?.materials?.[k]||m.encounters?.[k]||(m.places||[]).some(b=>p.x>=b.x&&p.x<b.x+b.w&&p.y>=b.y&&p.y<b.y+b.h)))||ctx.nav.endpoints(p.map).some(e=>Math.abs(e.x-p.x)+Math.abs(e.y-p.y)<=2)||[...(m.npcs||[]),...(m.gates||[]),...(m.interactive||[])].some(o=>o.x===p.x&&o.y===p.y))throw Error('Published construction baseline changed or protected');
  return {raw,p,m,k,t:raw.tile,material:r.terrain};
 }
 const v=physicalTarget(r,ctx),{m,p,t,k}=v;
 if(v.material!==r.terrain||v.nativeForest||t.editorConstruction||m?.editorConstruction?.[k]||t.worldEditBlocked||m?.editorWorldBlocks?.[k]||t.overlay||m?.hinodeLandscape?.placements?.[k]||m?.hinodeLandscape?.materials?.[k])throw Error('Native target material or obstruction changed');
 if(ctx.nav.endpoints(p.map).some(e=>Math.abs(e.x-p.x)+Math.abs(e.y-p.y)<=2))throw Error('Native endpoint safety buffer');
 if(kind==='habitats'){
  if(!same(readHabitat(v,ctx),r.before)||!same(sourceHabitat(r.source,ctx.blueprint),r.after))throw Error('Habitat source or target baseline changed');
  const wet={badges:8,waterCritter:true,saddle:true,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true,storyFlags:{storyResolved:true},puzzles:{},defeated:{}};
  if(!ctx.nav.valid(p,wet)||r.terrain==='water'&&ctx.nav.valid(p,{...wet,waterCritter:false,saddle:false}))throw Error('Habitat is not on eligible native ground or mount-gated water');
 }else{
  assertSceneryTarget({...r,before:null,after:null},ctx);
  if(kind==='construction'&&r.map==='region')return v;
  if(!m||p.x<2||p.y<2||p.x>=m.w-2||p.y>=m.h-2||(m.places||[]).some(b=>p.x>=b.x-1&&p.x<b.x+b.w+1&&p.y>=b.y-1&&p.y<b.y+b.h+1))throw Error('Protected local structural approach');
  if(kind==='construction'){
   if(r.assetId.startsWith('build:fence:')&&!m.residentialYards)throw Error('Native fence layer unavailable');
   if([...(m.interactive||[]),...(m.npcs||[]),...(m.gates||[])].some(o=>Math.abs(o.x-p.x)+Math.abs(o.y-p.y)<=1))throw Error('Construction would obstruct an actor or object');
  }else{
   if(r.action==='add'){if(Object.values(ctx.blueprint.details).some(m=>[...(m.npcs||[]),...(m.interactive||[])].some(o=>o.id===r.source.id)))throw Error('New object identity already exists');}
   else objectSource(r,ctx);
  }
 }
 return v;
}
function inspectExtra(kind,record,ctx){
 validateExtra(kind,record);checkExtraTarget(kind,record,ctx);return clone(record);
}
function layeredRecord(c,ctx){const v=physicalTarget(c,ctx,{terrain:true}),source=c.gameplay.encounter,q=extraCoord(c);return inspectExtra('layered',{...q,terrain:v.material,ground:{...q,before:v.material,after:c.terrain},habitat:{...q,terrain:c.terrain,before:readHabitat(v,ctx),after:sourceHabitat(source,ctx.blueprint),source}},ctx)}
function habitatRecord(c,ctx){
 const v=physicalTarget(c,ctx),source=c.gameplay.encounter;
 return inspectExtra('habitats',{...extraCoord(c),terrain:v.material,before:readHabitat(v,ctx),after:sourceHabitat(source,ctx.blueprint),source},ctx);
}
function chartConnectivity(m,map,nav,cap,topology){
 const w=m.w,h=m.h;if(w*h>20000)throw Error('Chart exceeds traversal verification budget');
 const nodes=new Set(),edges=new Map(),reverse=new Map(),k=(x,y)=>y*w+x;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(nav.valid({map,x,y},cap)){const id=k(x,y);nodes.add(id);edges.set(id,[]);reverse.set(id,[])}
 for(const id of nodes){const x=id%w,y=Math.floor(id/w);
  for(const [dx,dy] of topology.CARD){
   let nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=w||ny>=h)continue;
   const a=m.editorConstruction?.[nx+','+ny];
   if(a?.family==='ledge'){
    if(topology.CARD[['N','E','S','W'].indexOf(a.direction)]?.join(',')!==[dx,dy].join(',')||(m.elevation?.[x+','+y]?.level||0)!==a.level)continue;
    nx+=dx;ny+=dy;if(nx<0||ny<0||nx>=w||ny>=h||(m.elevation?.[nx+','+ny]?.level||0)!==a.level-1)continue;
   }else if(!nav.localElevationStep(map,x,y,nx,ny))continue;
   const n=k(nx,ny);if(!nodes.has(n))continue;edges.get(id).push(n);reverse.get(n).push(id);
  }
 }
 const seen=new Set(),order=[];
 for(const root of nodes){if(seen.has(root))continue;seen.add(root);const stack=[[root,0]];while(stack.length){const top=stack[stack.length-1],out=edges.get(top[0]);if(top[1]<out.length){const next=out[top[1]++];if(!seen.has(next)){seen.add(next);stack.push([next,0])}}else{order.push(top[0]);stack.pop()}}}
 const labels=new Map();let serial=0;
 for(const root of order.reverse()){if(labels.has(root))continue;serial++;const queue=[root];labels.set(root,serial);for(let i=0;i<queue.length;i++)for(const n of reverse.get(queue[i]))if(!labels.has(n)){labels.set(n,serial);queue.push(n)}}
 return {labels,edges};
}
function compareChartConnectivity(before,after){
 const forward=new Map(),reverse=new Map();
 for(const [id,b] of after.labels){const a=before.labels.get(id);if(!a)throw Error('Traversal opens a previously blocked tile');if(forward.has(a)&&forward.get(a)!==b)throw Error('Traversal disconnects previously connected settlement ground');if(reverse.has(b)&&reverse.get(b)!==a)throw Error('Traversal merges previously separated settlement ground');forward.set(a,b);reverse.set(b,a)}
 for(const [id,targets] of after.edges)for(const n of targets){const a=before.labels.get(id),b=before.labels.get(n);if(a!==b&&!before.edges.get(id)?.includes(n))throw Error('Traversal creates a new directed crossing between native components')}
 return true;
}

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

function regionalConstruction(all,ctx,caps){
 if(!all.length)return;
 const {surface,nav,blueprint,terrain}=ctx,records=Object.fromEntries(Object.entries(blueprint.editorRegionalConstruction||{}).map(([k,a])=>[k,{...a}])),originals=new Map(),changed=new Set();
 const key=(x,y)=>x+','+y,read=(x,y)=>records[key(x,y)],ground=(x,y)=>read(x,y)?.baseTile||originals.get(key(x,y))||surface.sample(x,y)?.tile;
 // Check new footprints before changing the surface, using the existing bounded detour certificate.
 const fresh=all.filter(a=>!a.r.beforeAssetId);
 if(fresh.length)regionalForestGuard(blueprint,terrain,surface,nav,fresh.map(({r})=>({x:r.x,y:r.y,boundary:true})),caps);
 for(const {r,v} of all){
  const k=v.k,base=records[k]?.baseTile||v.t;
  originals.set(k,base);changed.add(k);delete records[k];
  if(r.assetId){const a=spec(r.assetId);records[k]={...a,assetId:r.assetId,id:r.id,x:r.x,y:r.y,terrain:r.terrain,baseTile:clone(base),blocking:a.blocking||a.family==='ledge'};}
 }
 const neighbours=new Set(changed);
 for(const k of changed){const [x,y]=k.split(',').map(Number);for(const [dx,dy] of CARD)neighbours.add(key(x+dx,y+dy))}
 // Recheck the entire persistent component when a support tile is removed.
 for(const a of Object.values(records)){
  for(let i=0;i<4;i++){const [dx,dy]=CARD[i],n=read(a.x+dx,a.y+dy),t=ground(a.x+dx,a.y+dy);if(conflicts(a,n,i)||!n&&(t?.elevationKind||t?.ledgeDirection||t?.naturalBorder==='cliff'))throw Error('Incompatible regional construction topology')}
  a.mask=maskAt(a.x,a.y,a,read);
  if(a.gate&&a.mask!==(a.axis==='horizontal'?10:5))throw Error('Regional gate requires both fence ends');
  if(['stairs','ledge'].includes(a.family)){
   const [dx,dy]=CARD[['N','E','S','W'].indexOf(a.direction)],up=a.family==='stairs'?[a.x+dx,a.y+dy]:[a.x-dx,a.y-dy],down=a.family==='stairs'?[a.x-dx,a.y-dy]:[a.x+dx,a.y+dy],u=read(...up),d=read(...down),ut=ground(...up),dt=ground(...down);
   const safe=t=>t?.terrain==='grass'&&!t.overlay&&!t.path&&!t.naturalBorder&&!t.restriction&&!t.elevationKind&&!t.level&&!t.ledgeDirection&&!t.connectorIds?.length&&!t.encounter&&!t.encounterConfig&&!t.landGrass;
   if(!safe(ut)||!safe(dt)||surface.sample(...up)?.position.map!=='region'||surface.sample(...down)?.position.map!=='region')throw Error('Regional traversal requires clear approaches');
   if(a.family==='stairs'&&(u?.family!=='raised'||u.level!==a.level||d&&d.family!=='raised'||(d?.level||0)!==a.level-1))throw Error('Regional stairs require explicit upper and lower surfaces');
   if(a.family==='ledge'&&(u||d||[ut,dt].some(t=>t.cellX!==a.baseTile.cellX||t.cellY!==a.baseTile.cellY)))throw Error('Regional low drop must stay in one coarse cell');
  }
 }
 const visited=new Set();
 for(const [k,a] of Object.entries(records)){if(a.family!=='raised'||visited.has(k))continue;let stair=false;const q=[a];visited.add(k);
  for(let i=0;i<q.length;i++)for(const [dx,dy] of CARD){const x=q[i].x+dx,y=q[i].y+dy,b=read(x,y),k=key(x,y);if(b?.family==='stairs'&&b.level===a.level){const d=CARD[['N','E','S','W'].indexOf(b.direction)];if(b.x+d[0]===q[i].x&&b.y+d[1]===q[i].y)stair=true}if(b?.family==='raised'&&b.level===a.level&&!visited.has(k)){visited.add(k);q.push(b)}}
  if(!stair)throw Error('Regional raised platform needs a connected staircase');
 }
 for(const k of neighbours){const [x,y]=k.split(',').map(Number),a=records[k];if(!a){if(originals.has(k))surface.setWorldEditTile(x,y,originals.get(k));continue}
  let t={...a.baseTile,editorConstruction:a,worldEditBlocked:a.blocking};
  if(a.family==='pond')t={...t,naturalBorder:'pond',landGrass:false};
  if(a.family==='cliff')t={...t,elevationKind:'cliff',level:a.level,direction:a.direction,landGrass:false};
  if(['raised','stairs'].includes(a.family))t={...t,elevationKind:a.family==='raised'?'high':'stairs',level:a.level,direction:a.direction,authoredElevation:null,landGrass:false};
  if(a.family==='ledge')t={...t,ledgeDirection:a.direction,landGrass:false};
  surface.setWorldEditTile(x,y,t);
 }
 blueprint.editorRegionalConstruction=records;
 for(const {r} of all)for(const cap of caps){const a=read(r.x,r.y);if(nav.valid({map:'region',x:r.x,y:r.y},cap)!==!a?.blocking)throw Error('Regional construction collision postcondition failed')}
}
function localConstruction(all,ctx,caps){
 const groups=new Map();
 for(const {r,v} of all){
  let group=groups.get(r.map);if(!group){const m=v.m;group={m,records:Object.fromEntries(Object.entries(m.editorConstruction||{}).map(([k,a])=>[k,{...a}])),fences:Object.fromEntries(Object.entries(m.residentialYards?.fences||{}).map(([k,f])=>[k,{...f}])),elevation:{...m.elevation},changed:new Set()};groups.set(r.map,group)}
  group.changed.add(v.k);
  const previous=group.records[v.k];
  if(previous){delete group.records[v.k];if(previous.family==='fence')delete group.fences[v.k];else delete group.elevation[v.k];}
  else if(r.beforeAssetId){if(spec(r.beforeAssetId)?.family==='fence')delete group.fences[v.k];else delete group.elevation[v.k];}
  if(r.assetId!==null){
   const a=spec(r.assetId);group.records[v.k]={...a,id:r.id,assetId:r.assetId,terrain:r.terrain,x:v.p.x,y:v.p.y,blocking:a.blocking||a.family==='ledge'};
   if(a.family==='fence'){if(!group.m.residentialYards)throw Error('Native fence layer unavailable');if(a.blocking)group.fences[v.k]={x:v.p.x,y:v.p.y,style:a.style,mask:0,property:'editor:'+r.id}}
   else if(['cliff','stairs','raised'].includes(a.family))group.elevation[v.k]={kind:a.family==='raised'?'high':a.family,level:a.level,direction:a.direction||'N'};
  }
 }
 for(const [map,u] of groups){
  const {m,records,fences,elevation,changed}=u,read=(x,y)=>records[x+','+y]||(fences[x+','+y]?{family:'fence',style:fences[x+','+y].style}:null),level=(x,y)=>elevation[x+','+y]?.level||0;
  for(const a of Object.values(records)){
   for(let i=0;i<4;i++){const [dx,dy]=CARD[i],other=read(a.x+dx,a.y+dy);if(conflicts(a,other,i))throw Error('Incompatible fence join or native construction topology')}
   a.mask=maskAt(a.x,a.y,a,read);
   if(a.gate&&a.mask!==(a.axis==='horizontal'?10:5))throw Error('Fence gate requires both fence ends');
   if(['stairs','ledge'].includes(a.family)){
    const [dx,dy]=CARD[['N','E','S','W'].indexOf(a.direction)],up=a.family==='stairs'?[a.x+dx,a.y+dy]:[a.x-dx,a.y-dy],down=a.family==='stairs'?[a.x-dx,a.y-dy]:[a.x+dx,a.y+dy];
    const safe=([x,y])=>{const k=x+','+y,p={map,x,y};return x>=2&&y>=2&&x<m.w-2&&y<m.h-2&&!m.hinodeSpatial?.privateCells?.[k]&&!m.restrictions?.[k]&&!m.encounters?.[k]&&!m.hinodeLandscape?.placements?.[k]&&!ctx.nav.endpoints(map).some(e=>Math.abs(e.x-x)+Math.abs(e.y-y)<=1)&&!(m.places||[]).some(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h)&&(!records[k]||records[k].family==='raised')&&(records[k]||caps.every(c=>ctx.nav.valid(p,c)))};
    if(!safe(up)||!safe(down)||read(...up)?.family!=='raised'||level(...up)!==a.level||level(...down)!==a.level-1)throw Error('Traversal requires explicit raised ground and safe landing');
   }
  }
  const seen=new Set();
  for(const [k,a] of Object.entries(records)){if(a.family!=='raised'||seen.has(k))continue;let stair=false;const q=[a];seen.add(k);
   for(let i=0;i<q.length;i++)for(const [dx,dy] of CARD){const x=q[i].x+dx,y=q[i].y+dy,b=read(x,y),k=x+','+y;if(b?.family==='stairs'&&b.level===a.level){const d=CARD[['N','E','S','W'].indexOf(b.direction)];if(b.x+d[0]===q[i].x&&b.y+d[1]===q[i].y)stair=true}if(b?.family==='raised'&&b.level===a.level&&!seen.has(k)){seen.add(k);q.push(b)}}
   if(!stair)throw Error('Raised ground requires a connected staircase');
  }
  const neighbours=new Set(changed);for(const k of changed){const [x,y]=k.split(',').map(Number);for(const [dx,dy] of CARD)neighbours.add((x+dx)+','+(y+dy))}
  for(const k of neighbours){const f=fences[k];if(f)f.mask=maskAt(f.x,f.y,{family:'fence',style:f.style},read)}
  if(m.residentialYards)m.residentialYards={...m.residentialYards,fences};m.elevation=elevation;m.editorConstruction=records;
 }
}
function applyExtra(batch,ctx,currentScenery){
 const all=EXTRA.filter(k=>!['gates','layered','linked'].includes(k)).flatMap(kind=>(batch[kind]||[]).map(r=>{
  if(currentScenery.get(key(r.map,r.localX,r.localY))?.after)throw Error('Native target contains published scenery');
  return {kind,r,v:checkExtraTarget(kind,r,ctx)};
 }));
 const topology={CARD},initial={badges:0,storyFlags:{},puzzles:{},defeated:{}},mid={...initial,badges:1,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true},caps=[initial,mid,{...mid,badges:8,waterCritter:true,saddle:true,homesteadOwned:true,paragonRegistered:true,storyFlags:{storyResolved:true}}];
 const maps=new Map(),moved=new Set(all.filter(a=>a.kind==='objects'&&!['sign','prop'].includes(a.r.source.kind)).map(a=>a.r.source.id));
 for(const a of all)if(a.kind!=='habitats'&&a.r.map!=='region')maps.set(a.r.map,a.v.m);
 const baseline=new Map();
 if(maps.size){
  ctx.nav.setActorProvider(map=>(ctx.blueprint.details[map]?.npcs||[]).filter(n=>!moved.has(n.id)));
  try{for(const [map,m] of maps)baseline.set(map,caps.map(c=>chartConnectivity(m,map,ctx.nav,c,topology)));}
  finally{ctx.nav.setActorProvider(null)}
 }
 const construction=all.filter(a=>a.kind==='construction');
 localConstruction(construction.filter(a=>a.r.map!=='region'),ctx,caps);
 regionalConstruction(construction.filter(a=>a.r.map==='region'),ctx,caps);
 const cap={badges:0,storyFlags:{},puzzles:{},defeated:{}};
 for(const {kind,r,v} of all){
  if(kind==='habitats'){
   const a=r.after;
   if(v.p.map==='region')ctx.surface.setWorldEditTile(v.p.x,v.p.y,{...v.t,landGrass:a?.kind==='land',encounter:a?.kind||null,encounterConfig:a?clone(a.config):null});
   else{v.m.encounters??={};v.m.encounterConfig??={};if(a){v.m.encounters[v.k]=a.kind;v.m.encounterConfig[v.k]=clone(a.config)}else{delete v.m.encounters[v.k];delete v.m.encounterConfig[v.k]}}
   const raw=ctx.surface.sample(r.x,r.y);if(ctx.habitatRule(raw.tile,v.m,v.p.x,v.p.y)!==(a?.kind||null))throw Error('Native habitat postcondition failed');
  }else if(kind==='blocks'){(v.m.editorWorldBlocks??=Object.create(null))[v.k]=r.action==='block';(v.m.editorCollisionBlocks??=Object.create(null))[v.k]=r.action==='block';
  }else if(kind==='objects'){
   const list=['sign','prop'].includes(r.source.kind)?'interactive':'npcs';v.m[list]=r.action==='add'?[...(v.m[list]||[]),authoredObject(r.object,v.p.x,v.p.y)]:r.action==='delete'?v.m[list].filter(n=>n.id!==r.source.id):v.m[list].map(n=>n.id===r.source.id?{...n,x:v.p.x,y:v.p.y}:n);
  }
 }
 for(const [map,m] of maps)caps.forEach((c,i)=>{
  const before=baseline.get(map)[i],after=chartConnectivity(m,map,ctx.nav,c,topology),opened=new Set(all.filter(a=>a.r.map===map&&(a.kind==='construction'&&a.r.beforeAssetId||a.kind==='blocks'&&a.r.action==='unblock')).map(a=>a.r.localY*m.w+a.r.localX));
  for(const id of after.labels.keys())if(!before.labels.has(id)&&opened.has(id)){after.labels.delete(id);after.edges.delete(id)}
  for(const [id,edges] of after.edges)after.edges.set(id,edges.filter(n=>after.labels.has(n)));
  compareChartConnectivity(before,after);
 });
 for(const {kind,r,v} of all)if(kind!=='habitats'){
  const a=kind==='construction'?spec(r.assetId):null,walkable=kind==='blocks'?r.action==='unblock':kind==='construction'?(!a||!a.blocking&&a.family!=='ledge'):['sign','prop'].includes(r.source.kind);
  if(kind==='objects'&&r.action==='delete')continue;
  if(ctx.nav.valid(v.p,cap)!==walkable)throw Error('Native collision postcondition failed');
  if(kind==='objects'&&!CARD.some(([dx,dy])=>ctx.nav.valid({map:v.p.map,x:v.p.x+dx,y:v.p.y+dy},cap)))throw Error('Object destination has no accessible approach');
 }
}

function remapEntranceGraph(graph,aliases){
 const labels=new Map(),edges=new Map(),id=n=>aliases.get(n)??n;
 for(const [n,l] of graph.labels){const k=id(n);if(labels.has(k))throw Error('Entrance graph alias collides');labels.set(k,l)}
 for(const [n,out] of graph.edges)edges.set(id(n),out.map(id));
 return {labels,edges};
}
async function applyNativeEntrances(blueprint,terrain,settlements,surface,layout,ops,createNav,town,chartGraph,compareGraph,remapGraph){
 const initial={badges:0,storyFlags:{},puzzles:{},defeated:{}},caps=[initial,{...initial,starterReceived:true,rivalBattleCompleted:true,introComplete:true,badges:1,vegetationCutter:true},{...initial,badges:8,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true,waterCritter:true,saddle:true,homesteadOwned:true,paragonRegistered:true,storyFlags:{storyResolved:true}}];
 const create=()=>createNav(blueprint,terrain,settlements,{map:'region',x:0,y:0},{surface}),before=create(),charts=new Set(layout.charts().map(c=>c.id)),groups=new Map(),seen=new Set(),topology={CARD:[[0,-1],[1,0],[0,1],[-1,0]]};
 const key=(x,y)=>x+','+y,same=(a,b)=>a?.map===b?.map&&a?.x===b?.x&&a?.y===b?.y;
 const protectedAt=(m,map,x,y,ignore)=>{const k=key(x,y);return !!(surface.localOverride(map,x,y)||m.restrictions?.[k]||m.elevation?.[k]||m.encounters?.[k]||m.encounterConfig?.[k]||m.residentialYards?.fences?.[k]||m.hinodeLandscape?.solids?.[k]||m.hinodeLandscape?.placements?.[k]||m.hinodeLandscape?.materials?.[k]||m.hinodeSpatial?.privateCells?.[k]||[...(m.interactive||[]),...(m.gates||[]),...(m.npcs||[]),...(m.npcs||[]).flatMap(n=>n.patrol||[])].some(n=>n.id!==ignore&&n.x===x&&n.y===y))};
 for(const o of ops){
  const m=blueprint.details[o.map],s=o.source,b=m?.places?.find(b=>b.id===s.buildingId),l=before.buildingLinks().find(l=>l.id===s.id),d=m?.interactive?.find(d=>d.id===s.id&&d.type==='door'),target={map:o.map,x:o.x,y:o.y},old={map:o.map,x:s.x,y:s.y},p={map:o.map,x:o.x,y:o.y+1},oldApproach={map:o.map,x:s.x,y:s.y+1};
  if(!charts.has(o.map)||!m?.approvedLayout||!b?.interior||!['home','shop','center','public'].includes(b.type)||b.name==='Player home'||b.name==='Personal Home'||!l||l.kind!=='building'||l.rear||l.requirement||!same(l.a,old)||l.b.map!==s.map||l.exitId!==s.exitId||l.b.map!=='interior:'+b.id||!d||d.requirement||d.x!==s.x||d.y!==s.y||s.y!==b.y+b.h-1||o.y!==s.y||o.x<b.x+1||o.x>=b.x+b.w-1||Math.abs(o.x-s.x)!==1||!m.facadeCollision?.[b.id]||m.terrain[s.y*m.w+s.x]!=='door'||m.terrain[o.y*m.w+o.x]!==o.terrain||seen.has(s.id)||m.editorEntrances)throw Error('Protected or changed native entrance');
  if(before.buildingLinks().some(q=>q.id!==l.id&&(q.a.map===o.map&&q.a.x>=b.x&&q.a.x<b.x+b.w&&q.a.y>=b.y&&q.a.y<=b.y+b.h||q.b.map===l.b.map))||before.endpoints(o.map).some(e=>e.id!==l.id&&(same({map:o.map,...e},target)||same({map:o.map,...e},p)))||protectedAt(m,o.map,s.x,s.y,d.id)||protectedAt(m,o.map,o.x,o.y)||protectedAt(m,o.map,p.x,p.y)||protectedAt(m,o.map,oldApproach.x,oldApproach.y))throw Error('Entrance or approach overlaps protected native data');
  if(!caps.every(c=>before.valid(old,c)&&before.valid(oldApproach,c)&&before.valid(p,c)&&!before.valid(target,c)&&before.localElevationStep(o.map,oldApproach.x,oldApproach.y,old.x,old.y)))throw Error('Entrance requires a solid facade socket and two safe approaches');
  if(!before.endpoints(l.b.map).some(e=>e.id===s.exitId&&e.x===l.b.x&&e.y===l.b.y))throw Error('Missing reciprocal native doorway');
  // Existing save coordinates are preserved by the unchanged map IDs; old
  // threshold saves still require separate migration review before release.
  let u=groups.get(o.map);if(!u){u={m,map:o.map,changes:[],original:{terrain:m.terrain,interactive:m.interactive,facadeCollision:m.facadeCollision},graphs:caps.map(c=>chartGraph(m,o.map,before,c,topology))};groups.set(o.map,u)}
  u.changes.push({o,b,l,d,target,old,p,oldApproach});seen.add(s.id);
 }
 try{
  for(const u of groups.values()){
   const m=u.m;m.terrain=m.terrain.slice();m.interactive=m.interactive.map(d=>({...d}));m.editorEntrances=Object.create(null);
   for(const q of u.changes){const {o,d,old,target}=q,n=m.interactive.find(v=>v.id===d.id);
    m.terrain[old.y*m.w+old.x]=o.terrain;m.terrain[target.y*m.w+target.x]='door';n.x=target.x;n.y=target.y;
    m.editorEntrances[key(target.x,target.y)]=Object.freeze({...o,returnPoint:{...q.l.b}});
   }
   // Recompute collision from the actual remapped facade artwork; reject
   // missing art and changes to unrelated building masks.
   await town.prepareCollision({details:{[u.map]:m}});
   const changed=new Set(u.changes.map(q=>q.b.id));
   for(const [id,mask] of Object.entries(u.original.facadeCollision))if(!changed.has(id)&&JSON.stringify(mask)!==JSON.stringify(m.facadeCollision?.[id]))throw Error('Unrelated facade collision changed');
   for(const q of u.changes)if(!m.facadeCollision?.[q.b.id])throw Error('Updated facade collision artwork unavailable');
  }
  const after=create();
  for(const u of groups.values()){
   const aliases=new Map(u.changes.map(q=>[q.target.y*u.m.w+q.target.x,q.old.y*u.m.w+q.old.x]));
   for(let i=0;i<caps.length;i++){
    const cap=caps[i],g=chartGraph(u.m,u.map,after,cap,topology),remapped=remapGraph(g,aliases),original=u.graphs[i];
    if(remapped.labels.size!==original.labels.size||[...original.labels.keys()].some(n=>!remapped.labels.has(n)))throw Error('Facade relocation changed unrelated walkable cells');
    compareGraph(original,remapped);
    for(const q of u.changes){
     const l=after.buildingLinks().find(l=>l.id===q.l.id);
     if(!l||!same(l.a,q.target)||!same(l.b,q.l.b)||l.exitId!==q.l.exitId||l.requirement!==q.l.requirement||after.valid(q.old,cap)||!after.valid(q.target,cap))throw Error('Native facade/reciprocal link mismatch');
     const session=create();if(!session.restore(q.p,cap)||!session.step(0,-1,cap)||!same(session.position(),q.target)||!session.transition(l.id,cap)||!same(session.position(),l.b)||!session.transition(l.exitId,cap)||!same(session.position(),q.target)||!session.step(0,1,cap)||!same(session.position(),q.p))throw Error('Native entrance and return traversal failed');
    }
   }
  }
 }catch(e){for(const u of groups.values()){Object.assign(u.m,u.original);delete u.m.editorEntrances}throw e}
}

function compareBuildingGraph(before,after,excluded,compare){
 const shared=new Set([...before.labels.keys()].filter(n=>after.labels.has(n)&&!excluded.has(n)));
 for(const n of before.labels.keys())if(!excluded.has(n)&&!after.labels.has(n))throw Error('Unrelated walkable cell lost');
 for(const n of after.labels.keys())if(!excluded.has(n)&&!before.labels.has(n))throw Error('Unrelated walkable cell opened');
 const restrict=g=>({labels:new Map([...g.labels].filter(([n])=>shared.has(n))),edges:new Map([...g.edges].filter(([n])=>shared.has(n)).map(([n,v])=>[n,v.filter(k=>shared.has(k))]))});
 compare(restrict(before),restrict(after));
 const retained=new Set([...shared].map(n=>after.labels.get(n)));for(const l of after.labels.values())if(!retained.has(l))throw Error('Building move creates isolated walkable ground');
}
async function applyNativeBuildings(bp,terrain,settlements,surface,layout,ops,createNav,town,benchmark,settlementDecor,footprint,overlaps,eligible,graph,compare,compareFootprint){
 const create=()=>createNav(bp,terrain,settlements,{map:'region',x:0,y:0},{surface}),before=create(),links=before.buildingLinks(),charts=new Set(layout.charts().map(c=>c.id)),initial={badges:0,storyFlags:{},puzzles:{},defeated:{}},caps=[initial,{...initial,badges:1,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true},{...initial,badges:8,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true,waterCritter:true,saddle:true,homesteadOwned:true}],topology={CARD:[[0,-1],[1,0],[0,1],[-1,0]]},groups=new Map(),same=(a,b)=>a?.map===b?.map&&a?.x===b?.x&&a?.y===b?.y;
 for(const o of ops){
  const m=bp.details[o.map],s=o.source,b=m?.places?.find(q=>q.id===s.buildingId),l=links.find(q=>q.id===s.id),door=m?.interactive?.find(q=>q.id===s.id&&q.type==='door'),dest={x:o.x,y:o.y,w:s.w,h:s.h};
  if(!charts.has(o.map)||!eligible(m,b,l,links)||!door||door.requirement||b.x!==s.x||b.y!==s.y||b.w!==s.w||b.h!==s.h||door.x!==s.doorX||door.y!==s.doorY||l.exitId!==s.exitId||l.a.map!==o.map||!same(l.a,{map:o.map,x:door.x,y:door.y})||overlaps(b,dest)||m.editorBuildings)throw Error('Protected or stale linked building');
  const src=footprint(b.x,b.y,b.w,b.h),dst=footprint(o.x,o.y,b.w,b.h),dx=o.x-b.x,dy=o.y-b.y,newDoor={map:o.map,x:door.x+dx,y:door.y+dy};
  const isLot=(x,y)=>(m.residentialYards?.lots||[]).some(q=>[...(q.cells||[]),...(q.fence||[])].some(p=>typeof p==='string'?p===x+','+y:p.x===x&&p.y===y));
  const safe=(p,source)=>{const {x,y}=p,k=x+','+y,t=m.terrain[y*m.w+x],w=surface.project({map:o.map,x,y}),raw=w&&surface.sample(w.x,w.y);
   if(x<2||y<2||x>=m.w-2||y>=m.h-2||raw?.position.map!==o.map||raw.position.x!==x||raw.position.y!==y||raw.tile!==t||!(source?['grass','yard','wall','floor','door','path','road','stone','plaza']:['grass','yard']).includes(t)||surface.localOverride(o.map,x,y)||m.restrictions?.[k]||m.elevation?.[k]||m.encounters?.[k]||m.encounterConfig?.[k]||m.residentialYards?.fences?.[k]||m.hinodeLandscape?.placements?.[k]||m.hinodeLandscape?.materials?.[k]||m.hinodeLandscape?.solids?.[k]||isLot(x,y)||(m.places||[]).some(q=>q.id!==b.id&&overlaps(q,{x,y,w:1,h:1}))||[...(m.interactive||[]),...(m.gates||[]),...(m.npcs||[]),...(m.npcs||[]).flatMap(n=>n.patrol||[])].some(q=>q.id!==door.id&&q.x===x&&q.y===y)||before.endpoints(o.map).some(q=>q.id!==l.id&&q.x===x&&q.y===y))throw Error('Protected building footprint '+k);
   if(!source){if(!caps.every(c=>before.valid({map:o.map,x,y},c)))throw Error('Destination is not empty walkable ground');const scope=benchmark.scope({map:o.map,x,y},t),expanded=settlementDecor.scope({map:o.map,x,y},m);if(scope!=='village'&&!expanded)throw Error('Unverified building ground scope');const art=scope==='village'?(!m.hinodeLandscape||m.hinodeLandscape.legacyKeep[k]?benchmark.localPlacement(m,x,y):null):settlementDecor.placement(o.map,m,x,y);if(art)throw Error('Building would overwrite native scenery')}
  };
  for(const p of src)safe(p,true);for(const p of footprint(dest.x,dest.y,dest.w,dest.h,1))safe(p,false);
  for(const cap of caps)if(!before.valid({map:o.map,x:door.x,y:door.y+1},cap))throw Error('Original doorway approach is blocked');
  let u=groups.get(o.map);if(!u){u={map:o.map,m,original:{places:m.places,terrain:m.terrain,interactive:m.interactive,facadeCollision:m.facadeCollision},graphs:caps.map(c=>graph(m,o.map,before,c,topology)),changes:[],excluded:new Set()};groups.set(o.map,u)}
  for(const p of [...src,...dst])u.excluded.add(p.y*m.w+p.x);
  u.changes.push({o,b,l,door,src,dst,newDoor,dx,dy});
 }
 try{
  for(const u of groups.values()){
   const m=u.m;m.places=m.places.map(b=>({...b}));m.interactive=m.interactive.map(d=>({...d}));m.terrain=m.terrain.slice();m.editorBuildings=Object.create(null);
   for(const q of u.changes){const b=m.places.find(b=>b.id===q.b.id),d=m.interactive.find(d=>d.id===q.door.id);
    for(let i=0;i<q.src.length;i++){const a=q.src[i],z=q.dst[i],ai=a.y*m.w+a.x,zi=z.y*m.w+z.x;m.terrain[ai]=u.original.terrain[zi];m.terrain[zi]=u.original.terrain[ai]}
    b.x=q.o.x;b.y=q.o.y;d.x=q.newDoor.x;d.y=q.newDoor.y;m.editorBuildings[b.id]={...q.o,w:b.w,h:b.h,door:{...q.newDoor},returnPoint:{...q.l.b}};
   }
   await town.prepareCollision({details:{[u.map]:m}});
   for(const [id,mask] of Object.entries(u.original.facadeCollision)){const q=u.changes.find(v=>v.b.id===id),expected=q?Object.fromEntries(Object.entries(mask).map(([k,v])=>{const [x,y]=k.split(',').map(Number);return [(x+q.dx)+','+(y+q.dy),v]})):mask;if(JSON.stringify(expected)!==JSON.stringify(m.facadeCollision?.[id]))throw Error('Native facade collision did not translate exactly')}
  }
  const after=create();
  for(const u of groups.values())for(let i=0;i<caps.length;i++){
   const cap=caps[i];compareFootprint(u.graphs[i],graph(u.m,u.map,after,cap,topology),u.excluded,compare);
   for(const q of u.changes){const l=after.buildingLinks().find(l=>l.id===q.l.id),p={...q.newDoor,y:q.newDoor.y+1};
    if(!l||!same(l.a,q.newDoor)||!same(l.b,q.l.b)||l.exitId!==q.l.exitId||l.requirement!==q.l.requirement)throw Error('Building link identity changed');
    const session=create();if(!session.restore(p,cap)||!session.step(0,-1,cap)||!same(session.position(),l.a)||!session.transition(l.id,cap)||!same(session.position(),l.b)||!session.transition(l.exitId,cap)||!same(session.position(),l.a)||!session.step(0,1,cap)||!same(session.position(),p))throw Error('Moved building reciprocal traversal failed');
   }
  }
 }catch(e){for(const u of groups.values()){Object.assign(u.m,u.original);delete u.m.editorBuildings}throw e}
}

function footprint(x,y,w,h,margin=0){
 if(![x,y,w,h,margin].every(Number.isInteger)||w<1||h<1||w>20||h>20||margin<0||margin>3)throw Error('Invalid building footprint');
 const cells=[];for(let yy=y-margin;yy<y+h+margin;yy++)for(let xx=x-margin;xx<x+w+margin;xx++)cells.push({x:xx,y:yy});return cells;
}
function overlaps(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
function detachedBuilding(m,b,link,allLinks){
 return !!(m?.approvedLayout&&b?.interior&&['home','shop','center','public'].includes(b.type)&&!['Player home','Personal Home'].includes(b.name)&&b.w>=2&&b.h>=2&&b.w<=20&&b.h<=20&&m.facadeCollision?.[b.id]&&link?.kind==='building'&&!link.rear&&!link.requirement&&link.b.map==='interior:'+b.id&&link.a.y===b.y+b.h-1&&link.a.x>=b.x&&link.a.x<b.x+b.w&&!allLinks.some(l=>l.id!==link.id&&(l.b.map===link.b.map||l.a.map===link.a.map&&l.a.x>=b.x&&l.a.x<b.x+b.w&&l.a.y>=b.y&&l.a.y<=b.y+b.h))&&!(m.residentialYards?.lots||[]).some(l=>l.name===b.name||l.id===b.id)&&!m.hinodeSpatial);
}

function linkedReservations(batches){
 // Until the full ordered facade/physical transaction adapter is available,
 // reserve the whole chart across history, including nonlinked earlier edits.
 const claimed=new Map(),other=new Set();
 for(const batch of batches){
  for(const kind of ['scenery','terrain',...EXTRA.filter(k=>k!=='linked')])for(const r of batch[kind]||[])other.add(r.map);
  for(const r of batch.linked||[]){const prior=claimed.get(r.map);if(prior&&(prior.batch!==batch.id||prior.kind!==r.kind||prior.ids.has(r.source.buildingId)))throw Error('Linked chart reservation conflict');if(!prior)claimed.set(r.map,{batch:batch.id,kind:r.kind,ids:new Set([r.source.buildingId])});else prior.ids.add(r.source.buildingId)}
 }
 for(const map of claimed.keys())if(other.has(map))throw Error('Linked object chart overlaps other physical operations');
}
async function applyLinked(layers,{blueprint,terrain,settlements,surface,layout,createNav,town,benchmark,settlementDecor}){
 linkedReservations(layers.history);
 for(const batch of layers.history){
  const groups={entrance:[],building:[]};
  for(const r of batch.linked||[]){validateExtra('linked',r);const p=surface.locate(r.x,r.y);if(!p||p.map!==r.map||p.x!==r.localX||p.y!==r.localY)throw Error('Linked destination projection changed');const m=blueprint.details[r.map];if(!m||m.terrain[p.y*m.w+p.x]!==r.terrain)throw Error('Linked destination material changed');groups[r.kind].push({map:r.map,x:r.localX,y:r.localY,...(r.kind==='entrance'?{terrain:r.terrain}:{}),source:r.source})}
  if(groups.entrance.length)await applyNativeEntrances(blueprint,terrain,settlements,surface,layout,groups.entrance,createNav,town,chartConnectivity,compareChartConnectivity,remapEntranceGraph);
  if(groups.building.length)await applyNativeBuildings(blueprint,terrain,settlements,surface,layout,groups.building,createNav,town,benchmark,settlementDecor,footprint,overlaps,detachedBuilding,chartConnectivity,compareChartConnectivity,compareBuildingGraph);
 }
}
function validateBatch(b,id){
 if(!b||b.format!=='critters-world-edit-batch'||b.version!==VERSION||b.id!==id||!digestPattern.test(b.draftSha256)||!Array.isArray(b.scenery)||!Array.isArray(b.terrain??[])||EXTRA.some(k=>!Array.isArray(b[k]??[]))||b.scenery.length+(b.terrain?.length||0)+EXTRA.reduce((n,k)=>n+(b[k]?.length||0),0)===0||b.scenery.length+(b.terrain?.length||0)+EXTRA.reduce((n,k)=>n+(b[k]?.length||0),0)>MAX*2)throw Error('Invalid compiled world batch '+id);
 const seen=new Set(),ids=new Set();
 for(const r of b.scenery){
  if(!r||typeof r.map!=='string'||!r.map||!['x','y','localX','localY'].every(k=>Number.isInteger(r[k])&&r[k]>=0)||typeof r.terrain!=='string'||!own(r,'before')||!own(r,'after')||typeof r.depth!=='boolean')throw Error('Invalid compiled scenery coordinate');
  if(r.map==='region'&&(r.x!==r.localX||r.y!==r.localY))throw Error('Invalid regional projection');
  const k=key(r.map,r.localX,r.localY);if(seen.has(k))throw Error('Duplicate scenery cell');seen.add(k);
  validateSceneryAsset(r.before);validateSceneryAsset(r.after);
  if(r.after){if(ids.has(r.after.id))throw Error('Duplicate destination scenery identity');ids.add(r.after.id)}
 }
 const terrainSeen=new Set();for(const r of b.terrain||[]){validateTerrainRecord(r);const k=key(r.map,r.localX,r.localY);if(terrainSeen.has(k))throw Error('Duplicate terrain cell');terrainSeen.add(k)}
 const occupied=new Set([...seen,...terrainSeen]),moved=new Set(),gateAreas=new Set();
 for(const kind of EXTRA)for(const r of b[kind]||[]){
  validateExtra(kind,r);const k=key(r.map,r.localX,r.localY);
  if(occupied.has(k))throw Error('Overlapping native layers require combined adapter');occupied.add(k);
  if(kind==='objects'){const src=key(r.map,r.source.x,r.source.y);if(!['add','delete'].includes(r.action)&&occupied.has(src)||moved.has(r.source.id))throw Error('Conflicting resident source');occupied.add(src);moved.add(r.source.id)}
 }
 // Reject checkpoint target overlaps even when the checkpoint draft anchor differs.
 for(const r of b.gates||[])for(const g of [r.before,r.after].filter(Boolean)){
  const k=key(r.map,g.x,g.y);if(gateAreas.has(k)&&!(r.before&&r.after&&r.before.x===r.after.x&&r.before.y===r.after.y&&g===r.after))throw Error('Conflicting checkpoint coverage');gateAreas.add(k);
 }
 for(const k of occupied){const i=k.lastIndexOf(':'),map=k.slice(0,i),[x,y]=k.slice(i+1).split(',').map(Number),gk=key(map,map==='region'?Math.floor(x/25):x,map==='region'?Math.floor(y/25):y);if(gateAreas.has(gk)&&!(b.gates||[]).some(r=>key(r.map,r.localX,r.localY)===k))throw Error('Native layer intersects checkpoint coverage')}
 return b;
}
function buildLayers(manifest,batches){
 const m=validateManifest(manifest),scenery=new Map(),ground=new Map(),extraLayers=Object.fromEntries(EXTRA.map(k=>[k,new Map()]));
 if(batches.length!==m.batches.length)throw Error('Incomplete world edit batch list');
 for(let i=0;i<batches.length;i++){
  const b=validateBatch(batches[i],m.batches[i].id);
  // Compare against the preceding batch, retaining explicit null tombstones.
  for(const r of [...b.scenery,...(b.layered||[]).filter(r=>r.scenery).map(r=>r.scenery)]){const k=key(r.map,r.localX,r.localY),old=scenery.get(k);if(old&&!same(old.after,r.before))throw Error('World scenery baseline conflict at '+k)}
  for(const r of [...b.scenery,...(b.layered||[]).filter(r=>r.scenery).map(r=>r.scenery)])scenery.set(key(r.map,r.localX,r.localY),clone(r));
  for(const r of [...(b.terrain||[]),...(b.layered||[]).map(r=>r.ground)]){const k=key(r.map,r.localX,r.localY),old=ground.get(k);if(old&&old.after!==r.before)throw Error('World terrain baseline conflict at '+k);ground.set(k,clone(r))}
  for(const kind of EXTRA)for(const r of [...(b[kind]||[]),...(kind==='habitats'?(b.layered||[]).filter(r=>r.habitat).map(r=>r.habitat):[])]){const k=kind==='objects'?r.source.id:kind==='gates'?(r.before||r.after).id:key(r.map,r.localX,r.localY),old=extraLayers[kind].get(k);if(old&&(kind==='blocks'&&old.action===r.action||kind==='gates'&&!same(old.after,r.before)||kind==='construction'&&old.assetId!==(r.beforeAssetId??null)||kind==='habitats'&&!same(old.after,r.before)||kind==='objects'&&(r.action==='add'||old.action==='delete'||old.map!==r.map||old.localX!==r.source.x||old.localY!==r.source.y)))throw Error('Native layer history conflict at '+k);extraLayers[kind].set(k,clone(r))}
 }
 linkedReservations(batches);
 const identities=new Set();
 for(const r of scenery.values())if(r.after){if(identities.has(r.after.id))throw Error('Duplicate published scenery identity');identities.add(r.after.id)}
 return Object.freeze({sceneryAt:(map,x,y)=>scenery.get(key(map,x,y))||null,scenery:[...scenery.values()],terrainAt:(map,x,y)=>ground.get(key(map,x,y))||null,terrain:[...ground.values()],...Object.fromEntries(EXTRA.map(k=>[k,[...extraLayers[k].values()]])),history:batches.map(clone),batches:m.batches.map(b=>b.id)});
}
async function load({fetcher=fetch,hash=async bytes=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(n=>n.toString(16).padStart(2,'0')).join('')}={}){
 const read=async p=>{if(root.CRITTERS_PINNED_WORLD_EDITS){if(!own(root.CRITTERS_PINNED_WORLD_EDITS,p))throw Error('World layer not pinned: '+p);return new TextEncoder().encode(root.CRITTERS_PINNED_WORLD_EDITS[p])}const response=await fetcher(p,{cache:'no-store'});if(!response.ok)throw Error('World edits unavailable: '+p);return new Uint8Array(await response.arrayBuffer())};
 const parse=bytes=>JSON.parse(new TextDecoder().decode(bytes));
 const manifest=validateManifest(parse(await read(MANIFEST))),batches=[];
 for(const desc of manifest.batches){const bytes=await read(desc.path);if(bytes.byteLength!==desc.bytes||await hash(bytes)!==desc.sha256)throw Error('World edit digest mismatch: '+desc.id);batches.push(parse(bytes))}
 return buildLayers(manifest,batches);
}
// Phase 11.32.3 only changes visual scenery on native walkable, unprotected tiles.
// Structural and water changes require their own collision/traversal adapters.
function assertSceneryTarget(r,{surface,nav,blueprint,visualKind,habitatRule}){
 const raw=surface.sample(r.x,r.y),p=raw?.position,t=raw?.tile,m=p?.map==='region'?null:blueprint.details[p?.map],k=r.localX+','+r.localY;
 const cap={badges:0,storyFlags:{},puzzles:{},defeated:{}};
 if(!p||p.map!==r.map||p.x!==r.localX||p.y!==r.localY||visualKind(raw)!==r.terrain||!['grass','yard','path','road','plaza','stone','sand','snow','beach'].includes(r.terrain)||!nav.valid(p,cap)||t.editorConstruction||m?.editorConstruction?.[k]||habitatRule(t,m,p.x,p.y)||surface.localOverride(p.map,p.x,p.y)||t.overlay&&t.overlay!=='path'||t.bridge||t.waterRoute||t.naturalBorder||t.restriction||t.cutter||t.elevationKind||t.level||t.ledgeDirection||t.connectorIds?.length||m?.restrictions?.[k]||m?.elevation?.[k]||m?.residentialYards?.fences?.[k]||m?.hinodeLandscape?.solids?.[k]||m?.hinodeSpatial?.privateCells?.[k]||nav.endpoints(p.map).some(e=>e.x===p.x&&e.y===p.y&&e.kind!=='settlement')||(m?.places||[]).some(o=>p.x>=o.x&&p.x<o.x+o.w&&p.y>=o.y&&p.y<o.y+o.h)||[...(m?.interactive||[]),...(m?.npcs||[]),...(m?.gates||[]),...(m?.npcs||[]).flatMap(o=>o.patrol||[])].some(o=>o.x===p.x&&o.y===p.y))throw Error('Published scenery conflicts with protected world tile '+r.map+':'+k);
 return true;
}
// Physical changes retain native route requirements, elevation and seam rules.
// The renderer consumes the same material and collision records as navigation.
const LAND=['grass','yard','path','road','plaza','stone','sand','desert','snow','swamp','rice','beach','floor','wood','cavefloor'];
const BLOCKED=['forest','rock','mountain','volcanic','wall','cavewall'];
function physicalTarget(r,ctx,{forest=false,terrain=false}={}){
 const {surface,nav,blueprint,visualKind,habitatRule}=ctx,raw=surface.sample(r.x,r.y),p=raw?.position,t=raw?.tile,m=p?.map==='region'?null:blueprint.details[p?.map],k=r.localX+','+r.localY;
 if(!p||p.map!==r.map||p.x!==r.localX||p.y!==r.localY)throw Error('World coordinate mismatch');
 const material=visualKind(raw),nativeForest=!!(t.naturalBorder==='forest'||typeof t==='string'&&t==='forest'||t.worldEditForest||m?.editorWorldForests?.[k]);
 const endpoints=nav.endpoints(p.map);
 if(surface.localOverride(p.map,p.x,p.y)||t.editorConstruction||m?.editorConstruction?.[k]||t.bridge||t.waterRoute||t.connectorIds?.length||t.ledgeDirection||t.elevationKind||t.level||t.cutter||t.restriction||t.naturalBorder&&!(forest&&t.naturalBorder==='forest')&&!(terrain&&t.naturalBorder==='pond')||t.waterfall||t.waterfallDirection||m?.restrictions?.[k]||m?.elevation?.[k]||m?.hinodeLandscape?.solids?.[k]||m?.hinodeSpatial?.privateCells?.[k]||m?.residentialYards?.fences?.[k]||endpoints.some(e=>Math.abs(e.x-p.x)+Math.abs(e.y-p.y)<=1)||(m?.places||[]).some(o=>p.x>=o.x&&p.x<o.x+(o.w||1)&&p.y>=o.y&&p.y<o.y+(o.h||1))||[...(m?.interactive||[]),...(m?.npcs||[]),...(m?.gates||[]),...(m?.npcs||[]).flatMap(o=>o.patrol||[])].some(o=>o.x===p.x&&o.y===p.y))throw Error('Protected physical tile');
 if(p.map==='region'&&t.overlay&&t.overlay!=='path')throw Error('Protected regional overlay');
 if(p.map==='region'&&(blueprint.region?.gates||[]).some(g=>g.x===t.cellX&&g.y===t.cellY))throw Error('Protected regional checkpoint');
 const habitat=habitatRule(t,m,p.x,p.y);
 return {raw,p,t,m,k,material,nativeForest,habitat};
}
function assertForestTarget(r,ctx){
 const v=physicalTarget(r,ctx,{forest:true}),b=r.before,a=r.after;
 if(v.material!==r.terrain||!forestSpec(b?.assetId)&&!forestSpec(a?.assetId))throw Error('Forest baseline changed');
 if(v.habitat||v.m?.editorCollisionBlocks?.[v.k])throw Error('Remove encounter habitat or editor collision block before forest changes');
 if(v.nativeForest&&!b?.boundary)throw Error('Unidentified native obstacle');
 if(!v.nativeForest&&!LAND.includes(v.material))throw Error('Forest requires compatible ground');
 if(v.p.map==='region'&&v.t.overlay==='path'&&a?.boundary)throw Error('Blocking forest cannot close authored route overlay before traversal review');
 return v;
}
function assertTerrainTarget(r,ctx){
 const v=physicalTarget(r,ctx,{terrain:true});
 if(v.material!==r.before||v.nativeForest||v.m?.editorCollisionBlocks?.[v.k])throw Error('Terrain baseline changed or contains a forest boundary or editor collision block');
 if(!MATERIALS.includes(r.after)||['bridge','door'].includes(r.after)||['bridge','door'].includes(r.before))throw Error('Bridge and doorway materials require their linked construction adapter');
 if(v.p.map==='region'&&v.t.overlay==='path'&&(r.after==='water'||BLOCKED.includes(r.after)))throw Error('Cannot block authored route overlay');
 if(v.habitat&&(v.habitat==='water'?r.after!=='water':!['grass','yard','snow','sand','beach','swamp','rice','desert','cavefloor'].includes(r.after)))throw Error('Incompatible habitat: erase encounters first');
 return v;
}
function applyPhysical(layers,ctx){
 const {surface,nav,blueprint,terrain}=ctx;
 const currentScenery=new Map();
 const wet={badges:8,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true,waterCritter:true,saddle:true,storyFlags:{storyResolved:true},puzzles:{},defeated:{}},dry={...wet,waterCritter:false,saddle:false};
 const setMaterial=(v,material,blocked,forest=false)=>{
  if(v.p.map==='region'){
   const t={...v.t,terrain:material,worldEditMaterial:material,worldEditBlocked:!!blocked,worldEditForest:!!forest,naturalBorder:null};
   surface.setWorldEditTile(v.p.x,v.p.y,t);
  }else{
   v.m.terrain[v.p.y*v.m.w+v.p.x]=material;
   (v.m.editorWorldMaterials??=Object.create(null))[v.k]=material;
   (v.m.editorWorldBlocks??=Object.create(null))[v.k]=!!blocked;
   (v.m.editorWorldForests??=Object.create(null))[v.k]=!!forest;
  }
 };
 for(const batch of layers.history){
  // Atomic compatible terrain/habitat pairs are validated against the same baseline.
  const pairs=(batch.layered||[]).map(r=>({r,v:checkExtraTarget('layered',r,ctx)}));
  for(const {r,v} of pairs){const k=key(r.map,r.localX,r.localY),prior=currentScenery.get(k);if(r.scenery){if(prior&&!same(prior.after,r.scenery.before))throw Error('Layered scenery baseline changed');setMaterial(v,r.ground.after,false);assertSceneryTarget(r.scenery,ctx);currentScenery.set(k,r.scenery);continue}if(prior?.after)throw Error('Layered habitat contains published scenery');const a=r.habitat.after;setMaterial(v,r.ground.after,false);if(v.m){v.m.encounters??={};v.m.encounterConfig??={};if(a){v.m.encounters[v.k]=a.kind;v.m.encounterConfig[v.k]=clone(a.config)}else{delete v.m.encounters[v.k];delete v.m.encounterConfig[v.k]}}else{const raw=surface.sample(r.x,r.y);surface.setWorldEditTile(r.x,r.y,{...raw.tile,landGrass:a?.kind==='land',encounter:a?.kind||null,encounterConfig:a?clone(a.config):null})}if(ctx.habitatRule(surface.sample(r.x,r.y).tile,v.m,v.p.x,v.p.y)!==(a?.kind||null)||!nav.valid(v.p,wet)||r.ground.after==='water'&&nav.valid(v.p,dry))throw Error('Layered habitat postcondition failed');}
  const occupied=new Set(batch.scenery.map(r=>key(r.map,r.localX,r.localY)));
  for(const r of batch.terrain||[]){
   if(occupied.has(key(r.map,r.localX,r.localY)))throw Error('Layered operation requires combined adapter');
   const prior=currentScenery.get(key(r.map,r.localX,r.localY));if(prior?.after)throw Error('Terrain change beneath published scenery requires combined adapter');
   const v=assertTerrainTarget(r,ctx);setMaterial(v,r.after,BLOCKED.includes(r.after));
   if((r.after==='water'&&(nav.valid(v.p,dry)||!nav.valid(v.p,wet)))||(BLOCKED.includes(r.after)&&nav.valid(v.p,wet)))throw Error('Terrain collision postcondition failed');
  }
  for(const r of batch.scenery){
   currentScenery.set(key(r.map,r.localX,r.localY),r);
   if(!forestSpec(r.before?.assetId)&&!forestSpec(r.after?.assetId)){assertSceneryTarget(r,ctx);continue}
   const v=assertForestTarget(r,ctx),blocked=!!r.after?.boundary;
   // Removing a native forest exposes its original biome, not an arbitrary route.
   const material=v.nativeForest?(LAND.includes(v.material)?v.material:typeof v.t==='object'&&LAND.includes(v.t.terrain)?v.t.terrain:'grass'):v.material;
   setMaterial(v,material,blocked,blocked);
   if(blocked&&nav.valid(v.p,wet))throw Error('Forest boundary collision postcondition failed');
  }
  applyExtra(batch,ctx,currentScenery);
  // Check every gate against the actual live baseline; native route/zone rules remain intact.
  for(const r of batch.gates||[]){checkGate(r,ctx);const list=gateListFor(r.map,ctx),i=r.before?list.findIndex(g=>g.id===r.before.id):-1;if(i>=0)list.splice(i,1);if(r.after)list.push(clone(r.after));if(r.map==='region')terrain.refreshGates();}
 }
 return true;
}
// Fishing adapters query the same fine-grid water and habitat data as swimming.
// Rod inventory, casting UI and encounter activation are owned by gameplay.
function aquaticTarget(raw,detail,habitatRule){
 if(!raw?.tile||!raw.position)return null;
 const t=raw.tile,p=raw.position,k=p.x+','+p.y;
 if((typeof t==='string'?t:t.terrain)!=='water'||t.overlay||t.bridge||t.naturalBorder||t.restriction||detail?.restrictions?.[k]||habitatRule(t,detail,p.x,p.y)!=='water')return null;
 const config=typeof t==='object'?t.encounterConfig:detail?.encounterConfig?.[k];
 return config&&Number.isFinite(config.rate)&&config.rate>0&&Array.isArray(config.entries)&&config.entries.length?{position:{...p},config:clone(config)}:null;
}
const api={MANIFEST,FORMAT,VERSION,MAX,MATERIALS,forestSpec,key,same,validateManifest,validateBatch,buildLayers,load,assertSceneryTarget,assertForestTarget,assertTerrainTarget,applyPhysical,aquaticTarget,EXTRA,validateExtra,inspectExtra,habitatRecord,readConstruction,validObjectAdd,authoredObject,validRequirement,gateRecord,layeredRecord,applyLinked,linkedReservations};
if(typeof module==='object'&&module.exports)module.exports=api;else root.CRITTERS_WORLD_EDITS=api;
})(typeof window==='undefined'?globalThis:window);
