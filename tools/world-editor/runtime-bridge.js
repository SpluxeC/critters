// Injected ONLY into the local development server's copy of game.js, inside its closure.
// Do not load this file as an independent script or publish it as an editor entrypoint.
window.CRITTERS_HOSHINO_EDITOR_READONLY = (async()=>{
 const native=await loadHoshino();
 const {blueprint,terrain,settlements,surface,layout}=native;
 const nav=window.CRITTERS_HOSHINO_NAVIGATION.create(blueprint,terrain,settlements,{map:'region',x:0,y:0},{surface});
 let constructionPreview=null,advancedBadgePreview=null,renderRevision=0;
 const population=window.CRITTERS_HOSHINO_POPULATION.create(blueprint,nav,terrain,()=>false,()=>constructionPreview??(advancedBadgePreview===null?4:Math.min(4,advancedBadgePreview)),()=>constructionPreview??advancedBadgePreview??8);
 const clone=v=>v==null?v:JSON.parse(JSON.stringify(v));
 const chartList=layout.charts();
 const chartIds=new Set(chartList.map(c=>c.id));
 const maps=Object.entries(blueprint.details).flatMap(([id,m])=>[{id,name:blueprint.region.places.find(p=>p.id===id)?.name||id,kind:chartIds.has(id)?'outdoor-chart':m.kind||'detail',w:m.w,h:m.h},...(m.places||[]).filter(p=>p.interior).map(p=>({id:'interior:'+p.id,name:p.name,kind:'interior',w:p.interior.w,h:p.interior.h}))]);
 const context={nav,surface};
 const initialCap={badges:0,storyFlags:{},puzzles:{},defeated:{}};
 const chartMaps=['region',...chartList.map(c=>c.id)];
 const links=[...nav.buildingLinks().map(l=>({...l})),...nav.links().filter(l=>l.kind==='cave').map(l=>({id:l.id,exitId:l.id,kind:'cave',a:{map:'region',...l.regional},b:{map:l.detailId,...l.local},requirement:'Native cave progression'}))];
 const gateRequirements=['First Critter received','Starter received and rival battle completed',...Array.from({length:8},(_,i)=>'Badge '+(i+1)),'Vegetation cutter learned','Water Critter + saddle','Paragon registered','homestead owned','ruinsOpened','archiveOpened','eclipseIntroduced','eclipseOperationsComplete','dragonStoryComplete','primordialStoryComplete','beastStoryComplete','storyResolved','Tutorial complete; Badge 1; regionalHistoryRevealed (both ancient tablets)',...Array.from({length:4},(_,i)=>'Paragon trial '+(i+1)+' completed'),'eclipse-hq-guard defeated','eclipse-hq-research defeated','eclipse-hq-commander defeated'];
 const knownGateRequirement=v=>typeof v==='string'&&v.length<=300&&!!v&&(gateRequirements.includes(v)||v.split(' + ').every(q=>gateRequirements.includes(q)));
 const gateSources=[];
 for(const map of chartMaps){
  const source=map==='region'?blueprint.region:nav.mapDetail(map);
  for(const g of source?.gates||[]){
   if(map==='region'&&/admission$/i.test(g.name))continue;
   let q=map==='region'?{x:g.x*terrain.cellSize+Math.floor(terrain.cellSize/2),y:g.y*terrain.cellSize+Math.floor(terrain.cellSize/2)}:surface.project({map,x:g.x,y:g.y});
   if(map==='region'&&surface.locate(q.x,q.y)?.map!=='region'){
    q=null;for(let dy=0;dy<terrain.cellSize&&!q;dy++)for(let dx=0;dx<terrain.cellSize&&!q;dx++){const x=g.x*terrain.cellSize+dx,y=g.y*terrain.cellSize+dy;if(surface.locate(x,y)?.map==='region')q={x,y};}
   }
   if(!q||surface.locate(q.x,q.y)?.map!==map)continue;
   gateSources.push({id:'gate:'+map+':'+g.id,name:g.name,requirement:g.requirement||'',map,x:q.x,y:q.y,anchorX:q.x,anchorY:q.y,span:map==='region'?terrain.cellSize:1,oneWay:!!g.oneWay});
  }
 }
 const gameplayEntities=[];
 for(const map of chartMaps){
  for(const n of population.actors(map)){
   const eligible=map!=='region'&&n.type==='resident'&&!n.requirement&&!n.quest&&!n.team&&!(n.patrol||[]).length&&!n.sight;
   gameplayEntities.push({id:n.id,kind:'npc',name:n.name,map,x:n.x,y:n.y,eligible,reason:eligible?'Ambient stationary resident':'Linked, moving or progression actor'});
  }
 }
 for(const l of links)for(const side of ['a','b']){
  const p=l[side];if(!surface.project(p))continue;
  const kind=l.kind==='building'?'entrance':'warp',eligible=!l.requirement&&!l.rear&&side==='a'&&['building','facility'].includes(l.kind);
  gameplayEntities.push({id:l.id+':'+side,kind,name:l.name||l.kind,map:p.map,x:p.x,y:p.y,eligible,reason:eligible?'Proposed exterior threshold; facade verification required':'Protected reciprocal/progression endpoint',linkId:l.id,side,requirement:l.requirement||''});
 }
 const buildingTools=window.CrittersBuilding;
 for(const map of chartMaps.filter(m=>m!=='region')){const m=nav.mapDetail(map);for(const b of m?.places||[]){const l=links.find(l=>l.a.map===map&&l.b.map==='interior:'+b.id);if(!b.interior)continue;const eligible=buildingTools.detachedBuilding(m,b,l,links);
  gameplayEntities.push({id:'building:'+b.id,kind:'building',name:b.name,map,x:b.x,y:b.y,w:b.w,h:b.h,doorX:l?.a.x,doorY:l?.a.y,doorId:l?.id,exitId:l?.exitId,buildingId:b.id,eligible,reason:eligible?'Detached building relocation (click new upper-left tile)':'Protected linked property'});}}
 const entityById=new Map(gameplayEntities.map(e=>[e.id,e]));
 function gameplayFootprint(c,e){const a=entityById.get(e?.id);if(!a?.eligible||a.kind!=='building'||a.map!==c.map)return null;return buildingTools.footprint(c.x,c.y,a.w,a.h,1);}
 function buildingTarget(b,e){
  const a=entityById.get(e.id);if(!b||!a?.eligible||a.kind!=='building'||a.map!==b.map||buildingTools.overlaps({x:a.x,y:a.y,w:a.w,h:a.h},{x:b.localX,y:b.localY,w:a.w,h:a.h}))return false;
  const cells=gameplayFootprint(b,e);return cells.every(p=>{const t=captured.get(cellKey(p.x,p.y));return t?.map===b.map&&t.editable&&t.sceneryInspected&&!t.asset&&t.groundSource==='settlement-ground'&&['grass','yard'].includes(t.terrain)});
 }

 const encounterProfiles=[];
 for(const map of chartMaps.filter(m=>m!=='region')){
  const m=nav.mapDetail(map),seen=new Set();
  for(const [k,p] of Object.entries(m?.encounterConfig||{})){
   if(!['land','water'].includes(m.encounters?.[k])||!p?.entries?.length)continue;
   const sig=JSON.stringify(p);if(seen.has(sig))continue;seen.add(sig);
   encounterProfiles.push({id:map+':'+k,map,kind:m.encounters[k],name:p.name||'Native habitat',config:clone(p)});
  }
 }
 for(const [k,p] of Object.entries(blueprint.region.encounterConfig||{})){const kind=blueprint.region.encounters?.[k];if(!['land','water'].includes(kind)||!p?.entries?.length)continue;if(encounterProfiles.some(e=>e.map==='region'&&e.kind===kind&&JSON.stringify(e.config)===JSON.stringify(p)))continue;encounterProfiles.push({id:'region:'+k,map:'region',kind,name:p.name||'Regional habitat',config:clone(p)})}
 const profileById=new Map(encounterProfiles.map(p=>[p.id,p]));
 function entranceTarget(p){
  if(!p||!chartIds.has(p.map))return null;
  const m=nav.mapDetail(p.map),k=p.x+','+p.y;
  if(!m?.approvedLayout||nav.valid(p,initialCap)||surface.localOverride(p.map,p.x,p.y)||m.restrictions?.[k]||m.elevation?.[k]||m.encounters?.[k]||m.encounterConfig?.[k]||m.residentialYards?.fences?.[k]||m.hinodeLandscape?.solids?.[k]||m.hinodeLandscape?.placements?.[k]||m.hinodeLandscape?.materials?.[k]||m.hinodeSpatial?.privateCells?.[k]||[...(m.interactive||[]),...(m.gates||[]),...(m.npcs||[]),...(m.npcs||[]).flatMap(n=>n.patrol||[])].some(n=>n.x===p.x&&n.y===p.y))return null;
  const link=links.find(l=>l.kind==='building'&&!l.rear&&!l.requirement&&l.a.map===p.map&&l.a.y===p.y&&Math.abs(l.a.x-p.x)===1);
  const b=link&&m.places.find(b=>b.interior&&link.b.map==='interior:'+b.id&&['home','shop','center','public'].includes(b.type)&&!['Player home','Personal Home'].includes(b.name)&&p.x>=b.x+1&&p.x<b.x+b.w-1&&p.y===b.y+b.h-1);
  if(!b||!m.facadeCollision?.[b.id]||!nav.valid({map:p.map,x:p.x,y:p.y+1},initialCap)||!nav.valid({map:p.map,x:link.a.x,y:p.y+1},initialCap))return null;
  const t=m.terrain[p.y*m.w+p.x];if(!['grass','yard','path','road','plaza','stone','wall','floor'].includes(t))return null;
  return {id:link.id+':a',source:{id:link.id,exitId:link.exitId,buildingId:b.id,map:link.b.map,x:link.a.x,y:link.a.y},terrain:t};
 }
 function gameplayCheck(b,g,asset){
  // Draft layers may overlap; publication still checks traversal and native adapters.
  if(b?.terrainPreview&&g&&!g.entity&&Object.keys(g).length&&Object.keys(g).every(k=>['collision','encounter'].includes(k)))return (g.collision===undefined||g.collision==='block')&&(g.encounter===undefined||g.encounter==='none'||profileById.has(g.encounter));
  if(g?.entity?.kind==='building')return !asset&&Object.keys(g).length===1&&buildingTarget(b,g.entity);
  if(g?.entity?.kind==='entrance')return !asset&&Object.keys(g).length===1&&b?.entranceTarget?.id===g.entity.id;
  if(g&&Object.keys(g).length===1&&g.encounter!==undefined&&b?.encounterEligible&&!asset){const p=profileById.get(g.encounter);return g.encounter==='none'||!!p&&(p.kind==='water'?b.terrain==='water':['grass','yard','snow','sand','beach','swamp','rice','desert'].includes(b.terrain))}
  if(!b?.gameplayEligible||b.entranceTarget||asset||!g||Object.keys(g).some(k=>!['collision','encounter','entity'].includes(k)))return false;
  if(g.collision!==undefined&&g.collision!=='block')return false;
  if(g.encounter!==undefined){const p=profileById.get(g.encounter);if(!p||p.map!==b.map||!['grass','yard'].includes(b.terrain)||g.collision||g.entity)return false}
  if(g.entity){const e=entityById.get(g.entity.id);if(!e?.eligible||e.kind!==g.entity.kind||e.map!==b.map||g.collision||g.encounter)return false;
   if(e.kind!=='npc'&&(Math.abs(e.x-b.localX)+Math.abs(e.y-b.localY)!==1))return false;
  }
  return true;
 }
 function draftBlocked(x,y){const c=draft.get(cellKey(x,y));return !!(c?.gameplay?.collision==='block'||c?.gameplay?.entity?.kind==='npc'||c?.asset?.boundary||draftStructure(x,y)?.blocking||entriesById.get(c?.asset?.assetId)?.solid||newBuildings().some(c=>buildingTools.blocked(c.objectProposal,x,y)))}
 const sceneObjects=new Map(),sceneOccupied=new Set();
 function nativeSceneOccupied(x,y){return sceneOccupied.has(cellKey(x,y))}
 function objectId(kind,o){return kind+':'+o.sourceMap+':'+(o.id||[o.name,o.localX,o.localY].join(':'))}
 function gateTarget(x,y,map){
  const q=surface.locate(x,y),raw=surface.sample(x,y),t=raw?.tile;if(q?.map!==map||!t||nativeSceneOccupied(x,y)||nativeStructure(x,y))return false;
  const k=hoshinoVisualKind(hoshinoProjectedVisualTile(context,raw)),m=nav.mapDetail(map),lk=q.x+','+q.y;
  if(m?.hinodeLandscape?.solids?.[lk]||m?.hinodeSpatial?.privateCells?.[lk]||m?.residentialYards?.fences?.[lk]||(map!=='region'&&(m?.places||[]).some(o=>q.x>=o.x&&q.x<o.x+o.w&&q.y>=o.y&&q.y<o.y+o.h))||[...(m?.interactive||[]),...(m?.npcs||[]),...population.props(map),...population.actors(map)].some(o=>o.x===q.x&&o.y===q.y))return false;
  return ['grass','yard','path','road','stone','plaza'].includes(k)&&!t.bridge&&!t.waterRoute&&!t.naturalBorder&&!t.ledgeDirection&&!t.elevationKind&&!t.level&&!nav.endpoints(map).some(e=>e.x===q.x&&e.y===q.y&&e.kind!=='settlement');
 }
 function gateCheck(b,p){
  if(!b||!p||!['gate-add','gate-update','gate-delete'].includes(p.action))return false;
  const old=gateSources.find(g=>g.id===p.id),add=p.action==='gate-add';
  if(add?p.id!=='gate-draft:'+b.x+','+b.y:!old||old.oneWay||old.anchorX!==b.x||old.anchorY!==b.y||old.map!==b.map)return false;
  if(p.action==='gate-delete')return Object.keys(p).sort().join(',')==='action,id';
  if(Object.keys(p).sort().join(',')!=='action,id,name,requirement,x,y'||typeof p.name!=='string'||!p.name.trim()||p.name.length>100||!knownGateRequirement(p.requirement)||!Number.isInteger(p.x)||!Number.isInteger(p.y))return false;
  return (!add&&p.x===old.x&&p.y===old.y)||gateTarget(p.x,p.y,b.map);
 }
 function gateList(records=draft){
  const edits=new Map([...records.values()].filter(c=>c.objectProposal?.action.startsWith('gate-')).map(c=>[c.objectProposal.id,c]));
  const out=gateSources.flatMap(g=>{const p=edits.get(g.id)?.objectProposal;return p?.action==='gate-delete'?[]:[p?{...g,name:p.name,requirement:p.requirement,x:p.x,y:p.y,edited:true}:g]});
  for(const c of edits.values()){const p=c.objectProposal;if(p.action==='gate-add')out.push({id:p.id,map:c.map,name:p.name,requirement:p.requirement,x:p.x,y:p.y,anchorX:c.x,anchorY:c.y,span:c.map==='region'?terrain.cellSize:1,edited:true,added:true})}
  return clone(out);
 }
 function newBuildingCheck(b,p){if(!b||b.map==='region'||!chartIds.has(b.map)||!buildingTools.validNew(p,b.x,b.y)||!entriesById.get(p.assetId)?.building)return false;
  return buildingTools.footprint(b.x,b.y,p.w,p.h,1).every(q=>surface.locate(q.x,q.y)?.map===b.map);
 }
 let newBuildingCache=[];
 function newBuildings(records=draft){return records===draft?(draft.size?newBuildingCache:[]):[...records.values()].filter(c=>c.objectProposal?.action==='building-add');}
 function newBuildingRoom(c){return buildingTools.plan(c.objectProposal,c.map,c.localX,c.localY);}
 function objectCheck(b,p,{recovery=false}={}){if(p?.action==='building-add')return newBuildingCheck(b,p);if(p?.action?.startsWith('gate-'))return gateCheck(b,p);
  const o=sceneObjects.get(p?.id);if(!b||!o||!recovery&&(o.x!==b.x||o.y!==b.y)||o.map!==b.map||!['delete','move'].includes(p.action))return false;
  if(p.action==='delete')return Object.keys(p).sort().join(',')==='action,id';
  if(Object.keys(p).sort().join(',')!=='action,id,x,y'||!Number.isInteger(p.x)||!Number.isInteger(p.y))return false;
  const q=surface.locate(p.x,p.y),end=surface.locate(p.x+(o.w||1)-1,p.y+(o.h||1)-1);
  return q?.map===o.map&&end?.map===o.map;
 }
 function previewObjects(view){
  const groups=[['building','places'],['door','endpoints'],['prop','props'],['furniture','furniture'],['npc','actors']];
  for(const [kind,list] of groups)for(const o of view[list]||[]){
   if(kind==='building'&&!(o.interior||o.type==='gym'||o.name==='Player home')||kind==='prop'&&['hidden','furniture'].includes(o.type))continue;
   const id=objectId(kind,o);if(!sceneObjects.has(id)){const record={id,kind,name:o.name||o.kind||kind,map:o.sourceMap,x:o.x,y:o.y,localX:o.localX,localY:o.localY,w:kind==='building'?o.w:1,h:kind==='building'?o.h:1};sceneObjects.set(id,record);for(let yy=record.y;yy<record.y+record.h;yy++)for(let xx=record.x;xx<record.x+record.w;xx++)sceneOccupied.add(cellKey(xx,yy))}
  }
  const edits=draft.size?objectEdits:new Map();
  const direct=(kind,o)=>edits.get(objectId(kind,o));
  const buildings=(view.places||[]).map(o=>({o,p:direct('building',o)})).filter(v=>v.p);
  for(const [kind,list] of groups)view[list]=(view[list]||[]).flatMap(o=>{
   let p=direct(kind,o);
   if(!p&&kind==='door'){const b=buildings.find(({o:b})=>o.sourceMap===b.sourceMap&&o.x>=b.x&&o.x<b.x+b.w&&o.y>=b.y&&o.y<=b.y+b.h&&(o.name===b.name||o.name===b.name+' rear door'));if(b)p=b.p.action==='delete'?b.p:{action:'move',x:o.x+b.p.x-b.o.x,y:o.y+b.p.y-b.o.y}}
   if(!p)return [o];if(p.action==='delete')return [];
   const dx=p.x-o.x,dy=p.y-o.y,q={...o,x:p.x,y:p.y,localX:o.localX+dx,localY:o.localY+dy};
   if(kind==='npc')q.source={...o.source,x:q.localX,y:q.localY,home:{x:q.localX,y:q.localY},patrol:[]};
   return [q];
  });
  if(advancedBadgePreview!==null&&constructionPreview===null)view.actors=(view.actors||[]).filter(o=>{const a=advancedDraft.get(o.sourceMap+':npc:'+o.id);return a?.minBadge===undefined||advancedBadgePreview>=a.minBadge&&advancedBadgePreview<=a.maxBadge;});
  for(const o of view.actors||[]){const a=advancedDraft.get(o.sourceMap+':npc:'+o.id);if(a){o.face=({N:'up',E:'right',S:'down',W:'left'})[a.facing];o.source={...o.source,face:o.face,facing:a.facing,routine:a.routine,patrol:a.patrol};}}
  return view;
 }
 function objectsAt(x,y){
  const edits=draft.size?objectEdits:new Map();
  const added=newBuildings().filter(c=>x>=c.x&&y>=c.y&&x<c.x+c.objectProposal.w&&y<c.y+c.objectProposal.h).map(c=>({id:c.objectProposal.id,kind:'building',name:c.objectProposal.name,map:c.map,x:c.x,y:c.y,localX:c.localX,localY:c.localY,w:c.objectProposal.w,h:c.objectProposal.h,previewX:c.x,previewY:c.y,added:true}));
  return clone([...added,...[...sceneObjects.values()].flatMap(o=>{const p=edits.get(o.id);if(p?.action==='delete')return [];const xx=p?.x??o.x,yy=p?.y??o.y;return x>=xx&&x<xx+o.w&&y>=yy&&y<yy+o.h?[{...o,previewX:xx,previewY:yy}]:[]})]);
 }
 function previewActors(actors){
  const moved=draft.size?npcMoves:new Map();
  return actors.map(a=>{const c=moved.get(a.id);return c?{...a,x:c.x,y:c.y,localX:c.localX,localY:c.localY,source:{...a.source,x:c.localX,y:c.localY,home:{x:c.localX,y:c.localY}}}:a});
 }
 function validateDraft(snapshot,{maxWindows=24}={}){
  const V=window.CrittersValidation,proposed=clone(links),issues=[];
  for(const c of snapshot.cells)if(c.stack?.length||c.structuralProposal||c.terrainProposal||c.objectProposal||c.recoveryProposal)issues.push({severity:'error',code:'structural-proposal',message:(c.objectProposal?.action.startsWith('gate-')?'Progression gate proposal':c.recoveryProposal?'Recovered visual edit':c.structuralProposal?'Structural layout proposal':c.terrainProposal?'Ground appearance proposal':'Object layout proposal')+': native collision and progression adapter required before publication',point:c});
  for(const l of links){for(const side of ['a','b']){const p=l[side],id=side==='a'?l.id:l.exitId;if(!nav.endpoints(p.map).some(e=>e.id===id&&e.x===p.x&&e.y===p.y))issues.push({severity:'error',code:'missing-reciprocal',message:'Native reciprocal endpoint missing for '+l.id,point:p})}}
  for(const c of snapshot.cells){const e=entityById.get(c.gameplay?.entity?.id);if(e?.linkId){const l=proposed.find(l=>l.id===e.linkId);if(l)l[e.side]={map:c.map,x:c.localX,y:c.localY}}}
  issues.push(...V.issuesForLinks(proposed,p=>{const m=nav.mapDetail(p.map);return Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.y>=0&&(p.map==='region'?p.x<terrain.width&&p.y<terrain.height:!!m&&p.x<m.w&&p.y<m.h)}));
  const regions=V.windows(snapshot.cells,terrain.width,terrain.height),checked=regions.slice(0,maxWindows);
  const anchors=[...chartMaps.flatMap(map=>nav.endpoints(map).map(e=>{const q=surface.project({map,x:e.x,y:e.y});return q?{...q,name:e.name||e.kind}:null}).filter(Boolean)),...surface.seamLanes().flatMap(l=>{const q=surface.project({map:l.placeId,...l.local});return [q&&{...q,name:'Route connector'}, {...l.exterior,name:'Route connector'}].filter(Boolean)})];
  const stages=[{name:'Initial',cap:initialCap},{name:'Post-tutorial',cap:{...initialCap,starterReceived:true,rivalBattleCompleted:true,introComplete:true,badges:1,vegetationCutter:true}},{name:'Late-game sample',cap:{badges:8,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true,waterCritter:true,saddle:true,homesteadOwned:true,paragonRegistered:true,paragonCleared:['paragon-1','paragon-2','paragon-3','paragon-4'],storyFlags:Object.fromEntries(['eclipseIntroduced','eclipseOperationsComplete','dragonStoryComplete','primordialStoryComplete','beastStoryComplete','storyResolved','regionalHistoryRevealed'].map(k=>[k,true])),puzzles:{ruinsOpened:true,archiveOpened:true},defeated:{'eclipse-hq-guard':true,'eclipse-hq-research':true,'eclipse-hq-commander':true}}}];
  let tiles=0;for(const stage of stages){const cap=stage.cap,cache=new Map(),read=(x,y)=>{const k=x+','+y;if(!cache.has(k)){const r=surface.sample(x,y);cache.set(k,r?{...r,pass:nav.valid(r.position,cap)}:null)}return cache.get(k)};
  const basePass=(x,y)=>!!read(x,y)?.pass,draftPass=(x,y)=>basePass(x,y)&&!draftBlocked(x,y);
  const step=(x,y,nx,ny,mode)=>{const a=read(x,y),b=read(nx,ny);if(!a||!b)return false;if(a.position.map!==b.position.map)return !!surface.crossing(a.position,b.position,cap);
   if(a.position.map==='region')return terrain.elevationStep(a.tile,b.tile,nx-x,ny-y)&&!a.tile?.ledgeDirection&&!b.tile?.ledgeDirection;
   return nav.localElevationStep(a.position.map,a.position.x,a.position.y,b.position.x,b.position.y)
  };
  for(const w of checked){const r=V.compareWindow({...w,basePass,draftPass,canStep:step,anchors});tiles+=r.checked;issues.push(...r.issues.map(i=>({...i,message:stage.name+': '+i.message})))} }
  const moves=new Set();for(const c of snapshot.cells){const g=c.gameplay;if(g&&!gameplayCheck({...captured.get(cellKey(c.x,c.y)),terrain:c.terrain??captured.get(cellKey(c.x,c.y))?.terrain},g,Object.hasOwn(c,'asset')?c.asset:captured.get(cellKey(c.x,c.y))?.asset))issues.push({severity:'error',code:'unsafe-gameplay',message:'Protected or invalid gameplay record',point:c});
   if(g?.entity){if(moves.has(g.entity.id))issues.push({severity:'error',code:'duplicate-move',message:'Entity has multiple destinations',point:c});moves.add(g.entity.id);
    if(g.entity.kind!=='npc')issues.push({severity:'warning',code:'facade-review',message:'Proposed door threshold requires facade and reciprocal transition verification',point:c})}
   const a=topology.spec(c.asset?.assetId);if(a?.family==='ledge'||a?.family==='stairs'||a?.family==='raised')issues.push({severity:'warning',code:'elevation-review',message:'Directional elevation requires live traversal verification',point:c});
  }
  if(regions.length>checked.length)issues.push({severity:'warning',code:'budget',message:'Only '+checked.length+' of '+regions.length+' local validation windows checked'});
  return clone({issues:issues.slice(0,300),totalIssues:issues.length,totalErrors:issues.filter(i=>i.severity==='error').length,checkedTiles:tiles,checkedWindows:checked.length,totalWindows:regions.length,linkCount:links.length,scope:'Three progression snapshots, bounded two-way connectivity; not full-world or one-way traversal proof'});
 }
 
 // Read-only benchmark: exercise native step on both sides of every outdoor chart edge.
 function auditSeams(){
  const stages=[{name:'Initial',cap:initialCap},{name:'Post-tutorial',cap:{...initialCap,starterReceived:true,rivalBattleCompleted:true,introComplete:true,badges:1,vegetationCutter:true}},{name:'Late-game sample',cap:{...initialCap,badges:8,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true,waterCritter:true,saddle:true,homesteadOwned:true,paragonRegistered:true,paragonCleared:['paragon-1','paragon-2','paragon-3','paragon-4'],storyFlags:Object.fromEntries(['eclipseIntroduced','eclipseOperationsComplete','dragonStoryComplete','primordialStoryComplete','beastStoryComplete','storyResolved','regionalHistoryRevealed'].map(k=>[k,true])),puzzles:{ruinsOpened:true,archiveOpened:true},defeated:{'eclipse-hq-guard':true,'eclipse-hq-research':true,'eclipse-hq-commander':true}}}];
  const connections=new Map(layout.connections().map(c=>[c.id,c])),lanes=surface.seamLanes(),key=(a,b)=>a.x+','+a.y+'>'+b.x+','+b.y;
  const registered=new Map(),issues=[],reports=[];
  for(const l of lanes){
   const a=surface.project({map:l.placeId,...l.local}),b=l.exterior,c=connections.get(l.id);
   if(!a||!c||Math.abs(a.x-b.x)+Math.abs(a.y-b.y)!==1||surface.locate(a.x,a.y)?.map!==l.placeId||surface.locate(b.x,b.y)?.map!=='region'){
    issues.push({code:'invalid-lane',lane:l});continue;
   }
   const k=key(a,b);if(registered.has(k))issues.push({code:'duplicate-lane',lane:l});registered.set(k,l);
  }
  const edges=[];
  for(const c of chartList){
   const add=(x,y,dx,dy)=>{const a={x,y},b={x:x+dx,y:y+dy};if(surface.locate(b.x,b.y)?.map==='region')edges.push({a,b,chart:c.id,lane:registered.get(key(a,b))||null})};
   for(let x=c.x;x<c.x+c.w;x++){add(x,c.y,0,-1);add(x,c.y+c.h-1,0,1)}
   for(let y=c.y;y<c.y+c.h;y++){add(c.x,y,-1,0);add(c.x+c.w-1,y,1,0)}
  }
  for(const k of registered.keys())if(!edges.some(e=>key(e.a,e.b)===k))issues.push({code:'lane-not-on-perimeter',edge:k});
  const hinode='0d5f6b6d-ae76-4f69-9a67-6d8bf2424a31',south=[];
  for(const stage of stages){
   const counts={stage:stage.name,edges:edges.length,registered:0,open:0,closed:0,unregistered:0,attempts:0};
   const session=window.CRITTERS_HOSHINO_NAVIGATION.create(blueprint,terrain,settlements,{map:'region',x:0,y:0},{surface});
   session.setActorProvider(map=>population.actors(map));
   const pass=new Map(),valid=p=>{const k=p.map+':'+p.x+','+p.y;if(!pass.has(k))pass.set(k,session.valid(p,stage.cap));return pass.get(k)};
   for(const edge of edges){
    const {a,b,lane}=edge,p=surface.locate(a.x,a.y),q=surface.locate(b.x,b.y);
    const forward=surface.crossing(p,q,stage.cap),back=surface.crossing(q,p,stage.cap);
    if(lane){counts.registered++;if(forward?.id!==back?.id||forward&&forward.id!==lane.id)issues.push({code:'asymmetric-or-wrong-link',stage:stage.name,edge})}
    else {counts.unregistered++;if(forward||back)issues.push({code:'unauthored-crossing',stage:stage.name,edge})}
    const privateCell=!!nav.mapDetail(p.map)?.hinodeSpatial?.privateCells?.[p.x+','+p.y];
    const expected=!!(lane&&forward&&back&&!privateCell&&valid(p)&&valid(q));
    if(lane){counts[expected?'open':'closed']++}
    // Reuse a detached session; restore each origin independently of prior steps.
    for(const [from,to,wa,wb] of [[p,q,a,b],[q,p,b,a]]){
     if(!valid(from))continue;
     if(!session.restore(from,stage.cap)){issues.push({code:'native-restore-mismatch',stage:stage.name,from});continue;}
     const moved=session.step(wb.x-wa.x,wb.y-wa.y,stage.cap),end=session.position();
     counts.attempts++;
     if(moved!==expected||end.map!==(expected?to:from).map||end.x!==(expected?to:from).x||end.y!==(expected?to:from).y)issues.push({code:'native-step-mismatch',stage:stage.name,edge,from,moved,expected});
    }
    if(lane&&edge.chart===hinode&&connections.get(lane.id)?.outward.dy===1&&expected)south.push({stage:stage.name,routeId:connections.get(lane.id).routeId,inside:a,outside:b});
   }
   reports.push(counts);
  }
  return clone({chartCount:chartList.length,laneCount:lanes.length,stages:reports,hinodeSouth:south,issues});
 }
 function sample(x,y){
  if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=terrain.width||y>=terrain.height)return null;
  const raw=surface.sample(x,y);if(!raw)return null;
  const q=raw.position,detail=nav.mapDetail(q.map),key=q.x+','+q.y;
  return clone({position:q,tile:raw.tile,visual:hoshinoVisualKind(hoshinoProjectedVisualTile(context,raw)),restriction:detail?.restrictions?.[key]||null,elevation:detail?.elevation?.[key]||null,encounter:detail?.encounters?.[key]||detail?.encounterConfig?.[key]||null});
 }
 function sampleWindow(x,y,w,h,step=1){
  if(![x,y,w,h,step].every(Number.isInteger)||w<1||h<1||step<1||Math.ceil(w/step)*Math.ceil(h/step)>60000)throw Error('Invalid or oversized viewport sample');
  const result=[];for(let yy=y;yy<y+h;yy+=step)for(let xx=x;xx<x+w;xx+=step){const raw=surface.sample(xx,yy);result.push(effectiveDraftGround(xx,yy)??(raw?(raw.tile?.naturalBorder==='forest'||[blueprint.worldEdits?.sceneryAt(raw.position.map,raw.position.x,raw.position.y)?.after,...(blueprint.worldEdits?.sceneryAt(raw.position.map,raw.position.x,raw.position.y)?.stack||[])].some(a=>a?.assetId?.startsWith('forest:tree:'))?'forest':hoshinoVisualKind(hoshinoProjectedVisualTile(context,raw))):null))}return result;
 }
 const advancedDraft=new Map(),ADV=window.CRITTERS_ADVANCED_EDITS,advancedContext={blueprint,surface,nav};
 function advancedSet(ops){if(!Array.isArray(ops)||ops.length>250000)throw Error('Invalid advanced draft');if(ops.length)ADV.validate({format:'critters-advanced-world-batch',version:1,id:'preview',operations:ops},'preview');for(const o of ops){if(o.type==='npc')ADV.checkActor(ADV.actor(advancedContext,o.map,o.id),o);else if(!ADV.collisionTarget(advancedContext,{map:o.map,x:o.x,y:o.y}))throw Error('Protected collision tile');}advancedDraft.clear();for(const o of ops)advancedDraft.set(o.type==='collision'?o.map+':'+o.x+','+o.y:o.map+':npc:'+o.id,clone(o));renderRevision++;}
 function advancedCollision(x,y){const p=surface.locate(x,y),v=p&&ADV.collisionTarget(advancedContext,p);return v?clone({map:p.map,x:p.x,y:p.y,mode:v.mode}):null;}
 function advancedNPC(x,y,objectId=null){
  const p=surface.locate(x,y);if(!p)return null;
  const hits=objectsAt(x,y).filter(o=>o.kind==='npc'&&(!objectId||o.id===objectId));
  const hit=hits[0],map=hit?.map||p.map;
  const n=hit?population.actors(map).find(a=>'npc:'+map+':'+a.id===hit.id):!objectId?population.actors(map).find(a=>a.x===p.x&&a.y===p.y&&!objectEdits.has('npc:'+map+':'+a.id)):null;
  if(!n)return null;
  return advancedNpcRecord(map,n,hit?{x:p.x,y:p.y}:n);
 }
 function advancedNpcRecord(map,n,p=n){return clone({map,id:n.id,name:n.name||n.id,mapName:nav.mapName&&map==='region'?'Hoshino Region':blueprint.region.places.find(p=>p.id===map)?.name||map,type:n.type,ordinary:ADV.ordinary(n),dialogue:n.editorDialogue??n.dialogue??'',minBadge:n.editorBadgeVisibility?.min??0,maxBadge:n.editorBadgeVisibility?.max??8,stepMs:n.editorStepMs??null,waitMs:n.editorWaitMs??null,x:p.x,y:p.y,facing:['N','E','S','W'].includes(n.facing)?n.facing:({up:'N',right:'E',down:'S',left:'W'})[n.face]||'S',routine:n.routine==='stationary'||!n.patrol?.length?'stationary':n.routine==='pingpong'?'pingpong':'loop',patrol:n.routine==='stationary'?[]:n.patrol||[]});
 }
 function advancedRoster(){return clone(chartMaps.flatMap(map=>population.allActors(map).map(n=>advancedNpcRecord(map,n))).sort((a,b)=>a.name.localeCompare(b.name)||a.map.localeCompare(b.map)||a.id.localeCompare(b.id)));}
 function advancedSetBadgePreview(n){if(n!==null&&(!Number.isInteger(n)||n<0||n>8))throw Error('Invalid badge preview');advancedBadgePreview=n;renderRevision++;}
 let chestDraft=window.CRITTERS_TREASURE_CHESTS.create(native.chests?.records||[]);
 function chestTarget(map,x,y,ignoreId=null){
  const p={map,x,y},q=surface.project(p);if(!q)return hoshinoChestTarget(p,{nav,surface,population,terrain});
  const c=draft.get(cellKey(q.x,q.y));if(c?.asset||c?.stack?.length||c?.gameplay?.collision==='block'||c?.objectProposal||draftBlocked(q.x,q.y))return 'Occupied by a draft asset or collision';
  if(advancedDraft.get(map+':'+x+','+y)?.mode==='block')return 'Blocked by collision draft';
  if(objectsAt(q.x,q.y).some(o=>o.id!==('prop:'+map+':'+ignoreId)))return 'Occupied by a map object';
  return hoshinoChestTarget(p,{nav,surface,population,terrain});
 }
 function validateStageExport(raw){const all=Array.from({length:5},(_,badge)=>raw.stages.find(s=>s.badge===badge)||{badge,cells:[]});const plan=window.CRITTERS_PROGRESSIVE_RUNTIME.create({...raw,stages:all},{blueprint,surface,nav,worldEdits:blueprint.worldEdits,W:window.CRITTERS_WORLD_EDITS,visualKind:r=>hoshinoVisualKind(hoshinoProjectedVisualTile(context,r))});return {counts:plan.counts,boundary:plan.boundarySize};}
 function chestSet(records){const raw=window.CRITTERS_TREASURE_CHESTS.validate({format:'critters-treasure-chests',version:1,base:[],chests:records},native.chestItems);chestDraft=window.CRITTERS_TREASURE_CHESTS.create(raw.chests);}
 function advancedReport(){return clone(blueprint.worldEdits?.advancedReport||null);}
 function advancedActor(map,id){const n=population.actors(map).find(o=>o.id===id);return n?clone({facing:n.facing,routine:n.routine,patrol:n.patrol}):null;}
 function advancedValid(p,ignore){if(!p||nav.endpoints(p.map).some(e=>e.x===p.x&&e.y===p.y))return false;const a=advancedDraft.get(p.map+':'+p.x+','+p.y);return a?.mode==='block'?false:a?.mode==='open'?!!ADV.collisionTarget(advancedContext,p):nav.valid(p,ADV.FULL,ignore);}
 function collisionWindow(x,y,w,h){
  if(![x,y,w,h].every(Number.isInteger)||w<1||h<1||w*h>18000)throw Error('Invalid collision viewport');
  const result=[];const cap={badges:0,storyFlags:{},puzzles:{},defeated:{}};
  for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++){const q=surface.locate(xx,yy);const structure=draftStructure(xx,yy);const a=q&&advancedDraft.get(q.map+':'+q.x+','+q.y);result.push(q?a?.mode==='open'?false:a?.mode==='block'?true:draftBlocked(xx,yy)||!((draft.get(cellKey(xx,yy))?.terrain==='bridge'||draftStructure(xx,yy)?.family==='bridge')&&captured.get(cellKey(xx,yy))?.bridgeEditable?nav.valid(q,{...cap,waterCritter:true,saddle:true}):nav.valid(q,cap)):null)}return result;
 }
 // Tile collision cannot describe map seams or elevation transitions.
 function collisionEdgesWindow(x,y,w,h){
  const cells=collisionWindow(x,y,w,h),edges=[],cap=initialCap;
  const open=(i,j)=>cells[j*w+i]===false;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   if(!open(i,j))continue;
   const a=surface.locate(x+i,y+j);if(!a)continue;
   for(const [dx,dy] of [[1,0],[0,1]]){
    if(i+dx>=w||j+dy>=h||!open(i+dx,j+dy))continue;
    const b=surface.locate(x+i+dx,y+j+dy);if(!b)continue;
    let allowed;
    if(a.map!==b.map){
     const privateAt=p=>nav.mapDetail(p.map)?.hinodeSpatial?.privateCells?.[p.x+','+p.y];
     allowed=!privateAt(a)&&!privateAt(b)&&!!surface.crossing(a,b,cap)&&!!surface.crossing(b,a,cap);
    }else if(a.map==='region'){
     const ta=surface.regionalTile(a.x,a.y),tb=surface.regionalTile(b.x,b.y);
     allowed=terrain.elevationStep(ta,tb,dx,dy)&&terrain.elevationStep(tb,ta,-dx,-dy);
    }else allowed=nav.localElevationStep(a.map,a.x,a.y,b.x,b.y)&&nav.localElevationStep(a.map,b.x,b.y,a.x,a.y);
    if(!allowed)edges.push([x+i,y+j,dx,dy]);
   }
  }
  return edges;
 }
 function detail(id){const m=nav.mapDetail(id);return m?clone({id,w:m.w,h:m.h,terrain:m.terrain,places:m.places,interactive:m.interactive,npcs:m.npcs,gates:m.gates,restrictions:m.restrictions,elevation:m.elevation,encounters:m.encounters,encounterConfig:m.encounterConfig,residentialYards:m.residentialYards,hinodeLandscape:m.hinodeLandscape,hinodeSpatial:m.hinodeSpatial}):null}
 function entities(id){return clone({footprints:nav.footprints(id),endpoints:nav.endpoints(id),props:population.props(id),actors:population.actors(id)})}
 const registry={legacyPaths:window.CRITTERS_EDITOR_ASSETS||[],legacyAnimations:window.CRITTERS_EDITOR_ANIMATIONS||[],production:{terrain:window.CRITTERS_TERRAIN_ART?.MATERIALS||[],terrainAtlas:window.CRITTERS_TERRAIN_ART?.ATLAS,waterfrontAtlas:window.CRITTERS_WATERFRONT_ART?.ATLAS,mechanismAtlas:window.CRITTERS_INTERACTIVE_ART?.ATLAS,naturalSprites:window.CRITTERS_NATURAL_ART?.SPRITES||{},townThemes:window.CRITTERS_TOWN_ART?.themes||{}}};
 // Dedicated local rendering context. The player is never started, moved or saved.
 const renderRuntime={...native,nav,population,approach:null};
 function effectiveDraftGround(x,y){const k=cellKey(x,y),c=draft.get(k);if(!c)return undefined;const b=captured.get(k),a=Object.hasOwn(c,'asset')?c.asset:b?.asset;if(topology.bridgeSpec(a?.assetId))return 'bridge';if(Object.hasOwn(c,'asset')&&topology.bridgeSpec(b?.asset?.assetId))return b.bridgeBaseMaterial||b.terrain;if([a,...(c.stack||[])].some(v=>v?.assetId?.startsWith('forest:tree:')))return 'forest';return c.terrain??(Object.hasOwn(c,'asset')&&b?.asset?.assetId?.startsWith('forest:tree:')?b.terrain:undefined);}
 renderRuntime.editorTerrain=effectiveDraftGround;
 renderRuntime.editorSeawall=(x,y)=>{const c=draft.get(cellKey(x,y));if(c&&Object.hasOwn(c,'asset'))return topology.seawallSpec(c.asset?.assetId)||false;return undefined;};
 renderRuntime.editorBridge=(x,y)=>{const c=draft.get(cellKey(x,y));if(c&&Object.hasOwn(c,'asset'))return topology.bridgeSpec(c.asset?.assetId)||false;return undefined;};
 const previewState={area:'village',x:0,y:0,face:'down',gender:'male',party:[],inventory:{},badges:0,starter:null,defeated:{},puzzles:{},story:{flags:{}},discoveries:{},gymProgress:{earned:[],puzzles:{}},movementMode:'walk',worldMinutes:720,worldDay:1};
 function renderViewport(target,camera,options={}){
  const {x,y,z}=camera,width=target.width,height=target.height;
  if(![x,y,z,width,height].every(Number.isFinite)||z<12||z>64||width<1||height<1||width>4096||height>2160||width*height/(z*z)>18000)throw Error('Native viewport exceeds safe render bounds');
  const oldS=s,oldRuntime=hoshinoRuntime,oldOwner=hoshinoOwner;
  try{
   s=previewState;s.badges=constructionPreview??advancedBadgePreview??0;s.worldMinutes=options.night?1320:720;hoshinoRuntime=renderRuntime;hoshinoOwner=null;
   if(C.width!==width||C.height!==height){C.width=width;C.height=height;}
   resetTerrainFrame();
   drawHoshino({zoom:z/S,vw:width*S/z,vh:height*S/z,ox:x*S,oy:y*S,now:options.still?0:performance.now(),still:!!options.still,layers:options.layers||{},captureTerrain,captureGround,captureFieldEmpty,captureHabitatGround,captureDepth,capturePublishedScenery,captureRoutePath,drainedWaterAt:(x,y)=>{const b=captured.get(cellKey(x,y)),c=draft.get(cellKey(x,y));return b?.terrain==='water'&&!!c?.terrain&&c.terrain!=='water'},captureStructure,captureForest,captureCompiledForest,captureCompiledRegional,nativeFenceMask,previewObjects,previewActors,encounterAt:(x,y)=>{const e=draft.get(cellKey(x,y))?.gameplay?.encounter;return e===undefined?undefined:e!=='none'&&profileById.get(e)?.kind==='land'},drawDraft:(ox,oy,vw,vh,depth)=>drawDraft(ox,oy,vw,vh,!!options.still,!!options.night,options.layers,depth)});
   const out=target.getContext('2d');out.setTransform(1,0,0,1,0,0);out.imageSmoothingEnabled=false;out.clearRect(0,0,width,height);out.drawImage(C,0,0);
   return true;
  }finally{s=oldS;hoshinoRuntime=oldRuntime;hoshinoOwner=oldOwner;}
 }
 // Independent room coordinate space; native rendering never mutates live data.
 function interiorRooms(){return clone([...new Map(links.filter(l=>['building','facility'].includes(l.kind)&&!l.rear&&nav.mapDetail(l.b.map)).map(l=>[l.b.map,{id:l.b.map,name:l.name,exterior:l.a}])).values(),...newBuildings().map(c=>{const r=newBuildingRoom(c).room;return {id:r.id,name:r.name,exterior:r.exterior};})].sort((a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id)));}
 function interiorAt(x,y){
  const added=newBuildings().find(c=>x>=c.x&&x<c.x+c.objectProposal.w&&y>=c.y&&y<c.y+c.objectProposal.h);if(added){const r=newBuildingRoom(added).room;return {id:r.id,name:r.name,exterior:r.exterior};}
  const q=surface.locate(x,y);if(!q)return null;
  const m=nav.mapDetail(q.map),link=links.find(l=>l.kind==='building'&&!l.rear&&l.a.map===q.map&&l.a.x===q.x&&l.a.y===q.y);
  const b=(m?.places||[]).find(b=>(b.interior||b.type==='gym'||b.name==='Player home')&&q.x>=b.x&&q.x<b.x+b.w&&q.y>=b.y&&q.y<b.y+b.h);
  const target=b?links.find(l=>l.kind==='building'&&!l.rear&&l.a.map===q.map&&(l.b.map==='interior:'+b.id||l.name===b.name&&l.a.x>=b.x&&l.a.x<b.x+b.w)):link;
  return target&&nav.mapDetail(target.b.map)?{id:target.b.map,name:target.name,exterior:clone(target.a)}:null;
 }
 function interiorSnapshot(id){const c=newBuildings().find(c=>newBuildingRoom(c).room.id===id);return c?clone(newBuildingRoom(c).room):window.CRITTERS_INTERIOR_EDITS.snapshot(nav,id)}
 function secondMapReleaseReport(){return clone(blueprint.worldEdits?.secondMapReport||null)}
 function interiorReleaseReport(){return clone(blueprint.worldEdits?.interiorReport||null)}
 function renderInterior(target,id,room,camera,options={}){
  const info=interiorSnapshot(id),added=newBuildings().find(c=>newBuildingRoom(c).room.id===id),m=added?newBuildingRoom(added).building.interior:nav.mapDetail(id);if(!info||!Number.isInteger(room.w)||!Number.isInteger(room.h)||room.w<1||room.h<1||room.w*room.h>20000||room.terrain.length!==room.w*room.h||!Array.isArray(room.objects))throw Error('Invalid room preview');
  const {x,y,z}=camera,width=target.width,height=target.height;
  if(![x,y,z,width,height].every(Number.isFinite)||z<12||z>64||width<1||height<1||width>4096||height>2160||width*height/(z*z)>18000)throw Error('Interior viewport exceeds safe render bounds');
  const originalActors=population.actors(id),detail={...m,w:room.w,h:room.h,editorCollision:room.collision||{},terrain:room.terrain,interactive:room.objects.filter(o=>o.kind!=='npc').map(o=>o.data),npcs:room.objects.filter(o=>o.kind==='npc').map(o=>o.data)};
  const insideNav={...nav,position:()=>({map:id,x:0,y:0}),detail:()=>detail,mapName:()=>info.name,mapKind:()=>added?'home':nav.mapKind(),endpoints:map=>added&&map===id?[{...newBuildingRoom(added).exit,kind:'building',name:info.name}]:nav.endpoints(map),mapDetail:map=>map===id?detail:nav.mapDetail(map),tile:(x,y)=>x>=0&&y>=0&&x<room.w&&y<room.h?room.terrain[y*room.w+x]:null};
  const insideSurface={...surface,project:q=>q.map===id?null:surface.project(q)};
  const insidePopulation={...population,props:map=>map===id?detail.interactive.filter(o=>o.type!=='door'):population.props(map),actors:map=>map===id?detail.npcs.map(o=>({...originalActors.find(a=>a.id===o.id),...o,home:{x:o.x,y:o.y},face:({N:'up',E:'right',S:'down',W:'left'})[o.facing]||'down',walking:false})):population.actors(map)};
  const oldS=s,oldRuntime=hoshinoRuntime,oldOwner=hoshinoOwner;
  try{s=previewState;s.worldMinutes=options.night?1320:720;hoshinoRuntime={...native,nav:insideNav,surface:insideSurface,population:insidePopulation,approach:null};hoshinoOwner=null;
   if(C.width!==width||C.height!==height){C.width=width;C.height=height;}resetTerrainFrame();
   drawHoshino({zoom:z/S,vw:width*S/z,vh:height*S/z,ox:x*S,oy:y*S,now:options.still?0:performance.now(),still:!!options.still,layers:{}});
   const out=target.getContext('2d');out.setTransform(1,0,0,1,0,0);out.imageSmoothingEnabled=false;out.clearRect(0,0,width,height);out.drawImage(C,0,0);return true;
  }finally{s=oldS;hoshinoRuntime=oldRuntime;hoshinoOwner=oldOwner;}
 }
 // Only explicitly supported nonblocking ground-cover sprites are editable.
 const topology=window.CrittersConstruction;
 function nativeStructure(x,y){
  if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=terrain.width||y>=terrain.height)return null;
  const raw=surface.sample(x,y);if(!raw)return null;const p=raw.position,m=nav.mapDetail(p.map),t=raw.tile,k=p.x+','+p.y;
  const permanent=p.map==='region'?t.worldEditConstruction:m?.editorWorldConstruction?.[k];if(permanent)return {...topology.spec(permanent.asset.assetId),native:true,mask:permanent.mask};
  const compiled=p.map==='region'?blueprint.editorRegionalConstruction?.[k]:m?.editorConstruction?.[k];if(compiled)return {...topology.spec(compiled.assetId),native:true,mask:compiled.mask};
  const fence=window.CRITTERS_RESIDENTIAL_YARDS.placement(m,p.x,p.y);
  if(fence)return {...topology.spec('build:fence:'+fence.style),native:true,mask:fence.mask};
  const e=m?.elevation?.[k]||t,kind=e?.elevationKind||e?.kind;
  if(t?.ledgeDirection)return {...topology.spec('build:ledge:'+t.ledgeDirection+':'+Math.max(1,Math.min(3,t.level||1))),native:true};
  if(kind==='cliff'||kind==='stairs'||t?.naturalBorder==='cliff')return {...topology.spec('build:'+(kind==='stairs'?'stairs':'cliff')+':'+(e.direction||'N')+':'+Math.max(1,Math.min(3,e.level||1))),native:true};
  return null;
 }
 function draftStructure(x,y){return topology.spec(draft.get(cellKey(x,y))?.asset?.assetId)}
 function structureAt(x,y){return draftStructure(x,y)||(draft.get(cellKey(x,y))?.structuralProposal?null:nativeStructure(x,y))}
 function constructionInfo(x,y){const a=structureAt(x,y);return a?{...a,mask:topology.maskAt(x,y,a,structureAt)}:null}
 function nativeFenceMask(x,y,style,mask){const a=topology.spec('build:fence:'+style);for(const [i,[dx,dy]] of topology.CARD.entries())if(draft.get(cellKey(x+dx,y+dy))?.structuralProposal)mask&=~(1<<i);return mask|topology.maskAt(x,y,a,draftStructure)}
 const groundIds=new Set(['flower-cluster','wildflower-grass','fern-cluster','leafy-shrub','cattails','lily-cluster','shore-debris','rope-coil','snow-shrub','moss-rock']);
 const safeGround=['grass','yard','path','road','plaza','stone','concrete','asphalt','asphalt-marked','sidewalk','brick','cobblestone','gravel','dirt','sandstone-paving','grass-pavers'];
 const homesteadArt=window.CRITTERS_HOMESTEAD_CONSTRUCTION;
 function setConstructionPreview(value){if(value!==null&&(!Number.isInteger(value)||value<0||value>4))throw Error('Invalid construction stage');constructionPreview=value;renderRevision++;previewState.badges=value??0;renderRuntime.groundLayer=null;}
 function progressiveHome(){const m=blueprint.details[homesteadArt?.MAP],b=m?.places?.find(p=>homesteadArt.isHome({...p,sourceMap:homesteadArt.MAP}));if(!b)return null;const q=surface.project({map:homesteadArt.MAP,x:b.x,y:b.y});return q?clone({...q,w:b.w,h:b.h,map:homesteadArt.MAP,buildingId:b.id}):null;}
 const looseFieldIds=new Set([...groundIds,'fallen-log','snow-boulder','mineral-outcrop',...(homesteadArt?.assets||[]).filter(a=>a.placeable).map(a=>a.id)]);
 const captured=new Map(),draft=new Map(),draftChunks=new Map(),objectEdits=new Map(),npcMoves=new Map(),cellKey=(x,y)=>x+','+y;
 function editCell(x,y){return clone(captured.get(cellKey(x,y))||captureTerrain(x,y)||null)}
 function inspectCell(x,y){const raw=sample(x,y);if(!raw)return null;if(!captured.get(cellKey(x,y))?.sceneryInspected){const target=document.createElement('canvas');target.width=target.height=160;renderViewport(target,{x:Math.max(0,x-3),y:Math.max(0,y-3),z:20},{still:true,layers:{}})}const base=editCell(x,y),c=draft.get(cellKey(x,y)),asset=c&&Object.hasOwn(c,'asset')?c.asset:base?.asset,def=asset&&entriesById.get(asset.assetId),kind=c?.terrain||base?.terrain||raw.visual,objects=objectsAt(x,y),structure=constructionInfo(x,y);const gate=gateList().filter(g=>g.span===1?g.x===x&&g.y===y:Math.floor(g.x/g.span)===Math.floor(x/g.span)&&Math.floor(g.y/g.span)===Math.floor(y/g.span)&&raw.position.map==='region');return clone({terrain:kind,originalTerrain:raw.visual,asset:asset?{...asset,label:def?.label||asset.assetId,source:def?.art||null,category:def?.category||'Scenery'}:null,objects,structure,gates:gate,encounterGrass:c?.gameplay?.encounter!==undefined?profileById.get(c.gameplay.encounter)?.kind==='land':hoshinoTallGrassTile(raw.tile,nav.mapDetail(raw.position.map),raw.position.x,raw.position.y),encounterProfile:c?.gameplay?.encounter==='none'?'None':profileById.get(c?.gameplay?.encounter)?.name||null,location:nav.mapDetail(raw.position.map)?.name||raw.position.map,water:kind==='water'?{route:!!raw.tile?.waterRoute,waterfall:!!(raw.tile?.waterfall||raw.tile?.waterfallDirection),boundary:raw.tile?.naturalBorder||null}:null,sample:raw,inspected:!!base?.sceneryInspected})}
 // Terrain and asset eligibility are independent. Only the native scenery pass
 // can certify that a tile is empty; terrain inspection alone never does so.
 function captureTerrain(x,y){
  const k=cellKey(x,y);if(captured.has(k))return captured.get(k);
  const raw=surface.sample(x,y);if(!raw)return null;
  const p=raw.position,t=raw.tile,m=nav.mapDetail(p.map),lk=p.x+','+p.y,kind=hoshinoVisualKind(hoshinoProjectedVisualTile(context,raw));
  if(!kind||!window.CRITTERS_TERRAIN_ART.slot(kind))return null;
  const cap=initialCap,endpoints=nav.endpoints(p.map),objects=[...(m?.interactive||[]),...(m?.gates||[]),...(m?.npcs||[])],occupied=nativeSceneOccupied(x,y),structure=nativeStructure(x,y);
  const protectedCell= !safeGround.includes(kind)||!nav.valid(p,cap)||!!(t.overlay||t.naturalBorder||t.restriction||t.elevationKind||t.level||t.cutter||t.encounter||t.encounterConfig||t.landGrass||t.connectorIds?.length||t.ledgeDirection||surface.localOverride(p.map,p.x,p.y)||m?.restrictions?.[lk]||m?.elevation?.[lk]||m?.encounters?.[lk]||m?.encounterConfig?.[lk]||m?.residentialYards?.fences?.[lk]||m?.hinodeLandscape?.solids?.[lk]||m?.hinodeSpatial?.privateCells?.[lk])||
   endpoints.some(o=>Math.abs(o.x-p.x)+Math.abs(o.y-p.y)<=1)||
   (m?.places||[]).some(o=>p.x>=o.x&&p.x<o.x+o.w&&p.y>=o.y&&p.y<o.y+o.h)||
   [...objects,...(m?.npcs||[]).flatMap(o=>o.patrol||[])].some(o=>o.x===p.x&&o.y===p.y);
  // A route path is an overlay, not the underlying biome. Permit explicit
  // appearance edits only; do not remove authored route, encounter or access data.
  const routePaintEligible=p.map==='region'&&kind==='path'&&t.overlay==='path'&&t.path&&t.terrain!=='water'&&nav.valid(p,cap)&&!t.bridge&&!t.waterRoute&&!t.naturalBorder&&!t.restriction&&!t.cutter&&!t.elevationKind&&!t.level&&!t.ledgeDirection&&!t.landGrass&&!t.connectorIds?.length&&!t.settlementBoundaryTheme&&!endpoints.some(o=>Math.abs(o.x-p.x)<=3&&Math.abs(o.y-p.y)<=3);
  const forestEligible=!protectedCell&&['grass','yard'].includes(kind)&&!endpoints.some(o=>Math.abs(o.x-p.x)<=3&&Math.abs(o.y-p.y)<=4)&&(m?.places||[]).every(o=>p.x<o.x-2||p.x>=o.x+o.w+2||p.y<o.y-3||p.y>=o.y+o.h+4);
  const entrance=entranceTarget(p);
  const waterEditable=['water','grass','yard','sand','beach','swamp','rice','snow'].includes(kind)&&!occupied&&!structure&&!t.bridge&&!t.overlay&&!t.ledgeDirection&&!t.elevationKind&&!t.level&&!m?.elevation?.[lk]&&!m?.residentialYards?.fences?.[lk]&&!m?.hinodeLandscape?.solids?.[lk]&&!m?.hinodeSpatial?.privateCells?.[lk]&&!(m?.places||[]).some(o=>p.x>=o.x&&p.x<o.x+o.w&&p.y>=o.y&&p.y<o.y+o.h)&&!objects.some(o=>o.x===p.x&&o.y===p.y)&&!endpoints.some(o=>o.x===p.x&&o.y===p.y&&o.kind!=='settlement');
  const nativeEncounter=hoshinoHabitatRule(t,m,p.x,p.y),encounterEligible=['grass','yard','water','snow','sand','beach','swamp','rice','desert'].includes(kind)&&!occupied&&!structure&&!t.bridge&&!t.overlay&&!t.naturalBorder&&!t.ledgeDirection&&!t.elevationKind&&!t.restriction&&!t.connectorIds?.length&&!m?.restrictions?.[lk]&&!m?.elevation?.[lk]&&!m?.hinodeSpatial?.privateCells?.[lk]&&!m?.hinodeLandscape?.solids?.[lk]&&!(m?.places||[]).some(o=>p.x>=o.x&&p.x<o.x+o.w&&p.y>=o.y&&p.y<o.y+o.h)&&!objects.some(o=>o.x===p.x&&o.y===p.y)&&!endpoints.some(o=>o.x===p.x&&o.y===p.y&&o.kind!=='settlement');
  const bridgeEditable=kind==='bridge'||(!occupied&&!structure&&!t.naturalBorder&&!t.cutter&&!t.connectorIds?.length&&!t.ledgeDirection&&!t.elevationKind&&!t.level&&!t.restriction&&!surface.localOverride(p.map,p.x,p.y)&&!m?.restrictions?.[lk]&&!m?.elevation?.[lk]&&!m?.hinodeSpatial?.privateCells?.[lk]&&!endpoints.some(o=>Math.abs(o.x-p.x)+Math.abs(o.y-p.y)<=1)&&!(m?.places||[]).some(o=>p.x>=o.x&&p.x<o.x+o.w&&p.y>=o.y&&p.y<o.y+o.h)&&!objects.some(o=>o.x===p.x&&o.y===p.y)&&(waterEditable||safeGround.includes(kind)||['sand','beach','snow','desert'].includes(kind)));
  const record={terrainPreview:true,seawallEditable:bridgeEditable&&topology.WALL_LAND.includes(kind)&&!nativeEncounter&&!t.waterRoute&&!m?.editorWorldBlocks?.[lk]&&!t.worldEditBlocked&&!m?.editorCollision?.[lk]&&!m?.hinodeLandscape?.placements?.[lk],bridgeEditable:bridgeEditable&&kind!=='bridge'&&nativeEncounter!=='land'&&!t.waterRoute&&!t.waterfall&&!t.waterfallDirection&&!m?.editorWorldBlocks?.[lk]&&!t.worldEditBlocked&&!m?.editorCollision?.[lk]&&!m?.hinodeLandscape?.solids?.[lk],waterEditable,nativeEncounter,encounterEligible,routePaintEligible,forestEligible,entranceTarget:entrance,gameplayEligible:!!entrance,x,y,map:p.map,localX:p.x,localY:p.y,terrain:kind,asset:null,editable:false,terrainEditable:!protectedCell,sceneryInspected:false};
  captured.set(k,record);return record;
 }
 function captureRoutePath(x,y){
  const b=captureTerrain(x,y);if(!b||b.asset||!['path','road','plaza','stone'].includes(b.terrain)||nativeSceneOccupied(x,y)||nativeStructure(x,y))return false;
  const raw=surface.sample(x,y),p=raw?.position,t=raw?.tile;if(!p||!t)return false;
  const m=nav.mapDetail(p.map),k=p.x+','+p.y;
  // A visual forest proposal may cover empty paths near connectors and on
  // restricted routes. Never grant the ordinary native editing permissions
  // merely because a path is visually available.
  if((typeof t==='string'&&!['path','road','plaza','stone','grass','yard','sand','snow'].includes(t))||
   t.terrain==='water'||t.bridge||t.waterRoute||t.naturalBorder||t.elevationKind||t.level||t.ledgeDirection||t.landGrass||
   m?.elevation?.[k]||m?.residentialYards?.fences?.[k]||m?.hinodeLandscape?.solids?.[k]||
   window.CRITTERS_RESIDENTIAL_YARDS.landscapePlacement(m,p.x,p.y)||
   (p.map!=='region'&&(m?.places||[]).some(o=>p.x>=o.x&&p.x<o.x+o.w&&p.y>=o.y&&p.y<o.y+o.h))||
   [...(m?.interactive||[]),...(m?.gates||[]),...(m?.npcs||[])].some(o=>o.x===p.x&&o.y===p.y)||
   nav.endpoints(p.map).some(o=>o.x===p.x&&o.y===p.y&&o.kind!=='settlement'))return false;
  b.forestPathEligible=true;b.sceneryInspected=true;
  const regional=b.routePaintEligible===true,local=b.map!=='region'&&b.terrainEditable;
  if(regional||local){b.groundSource??=regional?'regional-path':'settlement-path';b.terrainEditable=true;b.editable=true;}
  return true;
 }
 function fieldSceneryAllowed(b,id){
  if(!b||!['grass','yard'].includes(b.terrain)||id&&!looseFieldIds.has(id)||nativeSceneOccupied(b.x,b.y)||nativeStructure(b.x,b.y))return false;
  const raw=surface.sample(b.x,b.y),p=raw?.position,t=raw?.tile,m=p&&nav.mapDetail(p.map),k=p&&p.x+','+p.y;
  return !!p&&!!t&&!t.naturalBorder&&!t.overlay&&!t.bridge&&!t.waterRoute&&!t.elevationKind&&!t.level&&!t.ledgeDirection&&!t.cutter&&!hoshinoTallGrassTile(t,m,p.x,p.y)&&!m?.elevation?.[k]&&!m?.hinodeLandscape?.solids?.[k]&&!m?.hinodeSpatial?.privateCells?.[k]&&!(m?.places||[]).some(o=>p.x>=o.x&&p.x<o.x+o.w&&p.y>=o.y&&p.y<o.y+o.h)&&![...(m?.interactive||[]),...(m?.gates||[]),...(m?.npcs||[])].some(o=>o.x===p.x&&o.y===p.y)&&!nav.endpoints(p.map).some(o=>o.x===p.x&&o.y===p.y&&o.kind!=='settlement');
 }
 // The native tall-grass branch exits before the usual decoration capture.
 // Certify only the actually rendered native grass cell, not draft-painted grass.
 function captureHabitatGround(x,y){
  const b=captureTerrain(x,y),raw=surface.sample(x,y),p=raw?.position;
  if(!b||!p||b.sceneryInspected||b.asset||!b.encounterEligible||b.nativeEncounter!=='land'||nativeSceneOccupied(x,y)||nativeStructure(x,y)||!hoshinoTallGrassTile(raw.tile,nav.mapDetail(p.map),p.x,p.y))return;
  b.sceneryInspected=true;b.groundSource='native-habitat';b.editable=false;b.fieldSceneryEligible=false;b.terrainEditable=false;
 }
 function captureFieldEmpty(x,y){const b=captureTerrain(x,y);if(!b||b.sceneryInspected||!fieldSceneryAllowed(b,null))return false;return captureGround(x,y,null,25,17,'field-empty');}
 function captureGround(x,y,id,w,h,groundSource=null,stableId=null,stableOrigin=null){
  const k=cellKey(x,y),b=captureTerrain(x,y);if(!b)return false;
  if(!b.sceneryInspected){
   b.sceneryInspected=true;b.groundSource=groundSource;b.fieldSceneryEligible=fieldSceneryAllowed(b,id);b.asset=id?{id:stableId||'native:'+b.map+':'+b.localX+','+b.localY+':'+id,assetId:'decor:'+id,origin:stableOrigin||'native',w,h}:null;
   b.editable=b.terrainEditable&&(!id||groundIds.has(id))&&!nativeSceneOccupied(x,y);b.structuralSource=!!id&&!b.editable&&entriesById.has('decor:'+id);b.flowerForestEligible=['flower-cluster','wildflower-grass'].includes(id)&&!nativeSceneOccupied(x,y)&&!nativeStructure(x,y)&&['grass','yard','path','road','plaza','stone','sand','snow'].includes(b.terrain);b.gameplayEligible=!!b.entranceTarget||b.map!=='region'&&b.editable&&!id;
  }
  if(!id&&!b.asset)captureRoutePath(x,y);
  return (!!b.editable||(b.structuralSource||b.flowerForestEligible||b.fieldSceneryEligible)&&draft.get(k)?.structuralProposal||draft.get(k)?.recoveryProposal)&&Object.hasOwn(draft.get(k)||{},'asset');
 }
 function capturePublishedScenery(x,y,record){
  const a=record.after,k=cellKey(x,y),f=window.CRITTERS_WORLD_EDITS.forestSpec(a?.assetId);
  if(f){
   const b=captureTerrain(x,y);if(!b)return false;
   if(!b.sceneryInspected){b.sceneryInspected=true;b.asset=clone(a);b.groundSource='published-scenery';b.publishedDepth=true;b.structuralSource=!!a.boundary||!b.terrainEditable;b.forestEditable=!!a.boundary;b.editable=!a.boundary&&b.terrainEditable;b.biome=b.terrain;}
   return Object.hasOwn(draft.get(k)||{},'asset');
  }
  const suppressed=captureGround(x,y,a?.assetId.slice(6)||null,a?.w||25,a?.h||17,'published-scenery',a?.id,'native');
  const b=captured.get(k);if(b&&b.groundSource==='published-scenery')b.publishedDepth=record.depth;
  return suppressed;
 }
 async function sceneryEvidence(cells){
  if(!Array.isArray(cells)||cells.length>250000)throw Error('Invalid evidence target');
  const extra=cells.filter(c=>['move','gate-add','gate-update'].includes(c.objectProposal?.action)).map(c=>({x:c.objectProposal.x,y:c.objectProposal.y,asset:null})).filter(p=>Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.y>=0&&p.x<terrain.width&&p.y<terrain.height&&surface.sample(p.x,p.y));
  await prepareDraft(cells);if(extra.length)await prepareDraft(extra);
  const baselines=[],needed=new Set(),W=window.CRITTERS_WORLD_EDITS,ctx={surface,nav,blueprint,terrain,town,benchmark:window.CRITTERS_DECOR_BENCHMARK,settlementDecor:window.CRITTERS_SETTLEMENT_DECOR,layers:blueprint.worldEdits,visualKind:r=>hoshinoVisualKind(hoshinoProjectedVisualTile(context,r)),habitatRule:hoshinoHabitatRule};
  for(const c of cells){
   if(!Object.hasOwn(c,'asset')&&!Object.hasOwn(c,'terrain')&&!Object.hasOwn(c.gameplay||{},'encounter')&&!c.objectProposal&&!['npc','entrance'].includes(c.gameplay?.entity?.kind)&&c.gameplay?.collision!=='block')continue;
   const b=editCell(c.x,c.y),raw=surface.sample(c.x,c.y);let safe=false,reason='',forestSafe=false,forestReason='',terrainSafe=false,terrainReason='';
   const protectedReason=!b||!raw?'Native cell not inspected':b.map!==c.map||b.localX!==c.localX||b.localY!==c.localY?'Stale coordinates':nativeSceneOccupied(c.x,c.y)||nativeStructure(c.x,c.y)?'Protected scene or construction':'';
   if(protectedReason){reason=forestReason=terrainReason=protectedReason;}
   else{
    const material=ctx.visualKind(raw),record={...c,terrain:material,before:b.asset??null,after:c.asset??null};
    if(Object.hasOwn(c,'asset')){
     if(!b.sceneryInspected)reason=forestReason='Native scenery has not been fully inspected';
     else{
      try{W.assertSceneryTarget(record,ctx);safe=true}catch(e){reason=e.message}
      if(W.forestSpec(b.asset?.assetId)||W.forestSpec(c.asset?.assetId))try{W.assertForestTarget(record,ctx);forestSafe=true}catch(e){forestReason=e.message}
     }
    }
    if(Object.hasOwn(c,'terrain'))try{W.assertTerrainTarget({...c,before:material,after:c.terrain},ctx);terrainSafe=true}catch(e){terrainReason=e.message}
   }
   let constructionRecord=null,constructionReason='',objectRecord=null,objectReason='';
   if(c.asset?.assetId?.startsWith('build:')||b?.asset?.assetId?.startsWith('build:')&&Object.hasOwn(c,'asset')){
    try{const old=raw?.position.map==='region'?raw.tile?.worldEditConstruction:blueprint.details[c.map]?.editorWorldConstruction?.[c.localX+','+c.localY];if(!b?.sceneryInspected||nativeSceneOccupied(c.x,c.y)||b.asset&&!old&&!blueprint.details[c.map]?.residentialYards?.fences?.[c.localX+','+c.localY]||old&&!W.same(b.asset,old.asset))throw Error('Uninspected or protected construction is not editable');if(c.asset&&!entriesById.get(c.asset.assetId)?.placeable)throw Error('Construction art unavailable');constructionRecord=W.constructionRecord(c,c.asset,ctx);if(!W.same(constructionRecord.before,b.asset??null))throw Error('Native construction identity changed')}catch(e){constructionReason=e.message}
   }
   let buildingRecord=null,buildingReason='';if(c.objectProposal?.action==='building-add'){try{if(!newBuildingCheck(b,c.objectProposal))throw Error('Building footprint requires inspected empty ground');buildingRecord=buildingTools.record(c,ctx);needed.add(c.objectProposal.assetId);}catch(e){buildingReason=e.message}}
   if(c.objectProposal&&c.objectProposal.action!=='building-add'&&!c.objectProposal.action.startsWith('gate-')||c.gameplay?.entity?.kind==='npc'){
    try{const proposal=c.objectProposal,entity=c.gameplay?.entity,o=proposal?sceneObjects.get(proposal.id):entityById.get(entity.id),kind=proposal?o?.kind:'npc',id=proposal?proposal.id.slice((kind+':'+c.map+':').length):entity.id,dest=proposal?(proposal.action==='move'?{x:proposal.x,y:proposal.y}:null):{x:c.x,y:c.y};if(!o||o.map!==c.map||!['npc','prop'].includes(kind))throw Error('Protected or unsupported scene object');if(dest){const target=editCell(dest.x,dest.y);if(!target?.sceneryInspected||target.asset||nativeSceneOccupied(dest.x,dest.y)||nativeStructure(dest.x,dest.y))throw Error('Object destination requires inspected empty ground')}objectRecord=W.objectRecord(c,kind,id,proposal?'proposal':'gameplay',dest,ctx)}catch(e){objectReason=e.message}
   }
   let entranceRecord=null,entranceReason='';
   if(c.gameplay?.entity?.kind==='entrance')try{const a=entranceTarget(raw?.position);if(!a||a.id!==c.gameplay.entity.id||!b||!gameplayCheck(b,c.gameplay,b.asset))throw Error('Native facade destination is protected or changed');entranceRecord=W.validateEntranceRecord({x:c.x,y:c.y,map:c.map,localX:c.localX,localY:c.localY,terrain:a.terrain,source:a.source})}catch(e){entranceReason=e.message}
   let ruleRecord=null,ruleReason='',layeredRecord=null,layeredReason='';
   if(c.objectProposal?.action.startsWith('gate-')||c.gameplay?.collision==='block')try{
    if(c.objectProposal){const p=c.objectProposal;if(!gateCheck(b,p))throw Error('Gate proposal no longer matches native source');if(p.action!=='gate-delete'){const target=editCell(p.x,p.y);if((p.action==='gate-add'||p.x!==c.x||p.y!==c.y)&&(!target?.sceneryInspected||target.asset))throw Error('Gate destination requires inspected empty ground')}ruleRecord=W.gateRecord(c,p,ctx)}
    else{if(protectedReason||!b?.sceneryInspected||b.asset)throw Error('Collision requires inspected empty ground');ruleRecord=W.blockRecord(c,ctx)}
   }catch(err){ruleReason=err.message}
   if(Object.hasOwn(c,'terrain')&&Object.hasOwn(c.gameplay||{},'encounter'))try{if(protectedReason||!b?.sceneryInspected||b.asset)throw Error('Combined habitat requires inspected empty ground');layeredRecord=W.layeredRecord(c,c.terrain,c.gameplay.encounter,ctx)}catch(err){layeredReason=err.message}
   let encounterRecord=null,encounterReason='';
   if(Object.hasOwn(c.gameplay||{},'encounter')){
    try{if(protectedReason||!b?.sceneryInspected||b.asset||!b.encounterEligible)throw Error(protectedReason||'Encounter target requires inspected, empty eligible ground');encounterRecord=W.encounterRecord(c,c.gameplay.encounter,ctx)}catch(e){encounterReason=e.message}
   }
   if(b?.asset)needed.add(b.asset.assetId);if(c.asset)needed.add(c.asset.assetId);
   baselines.push({x:c.x,y:c.y,map:c.map,localX:c.localX,localY:c.localY,terrain:raw?ctx.visualKind(raw):b?.terrain??null,asset:b?.asset??null,inspected:!!b?.sceneryInspected,safe,reason,forestSafe,forestReason,terrainSafe,terrainReason,encounterRecord,encounterReason,constructionRecord,constructionReason,objectRecord,objectReason,buildingRecord,buildingReason,entranceRecord,entranceReason,ruleRecord,ruleReason,layeredRecord,layeredReason,depth:!!(b?.publishedDepth||b?.asset?.id?.startsWith('native-depth:'))});
  }
  return clone({baselines,assets:[...needed].map(id=>entriesById.get(id)).filter(Boolean).map(a=>({id:a.id,placeable:!!a.placeable,...(a.building?{building:true}:{}),art:a.art,terrain:a.terrain||[]}))});
 }
 function captureDepth(x,y,id,w,h){const k=cellKey(x,y),b=captureTerrain(x,y);if(!b||!entriesById.has('decor:'+id))return false;if(!b.sceneryInspected){b.sceneryInspected=true;b.editable=false;b.structuralSource=true;b.asset={id:'native-depth:'+b.map+':'+b.localX+','+b.localY+':'+id,assetId:'decor:'+id,origin:'native',w,h}}return !!draft.get(k)?.structuralProposal}
 function captureStructure(x,y,assetId){
  const k=cellKey(x,y),raw=surface.sample(x,y);if(!raw||!topology.spec(assetId)||!entriesById.get(assetId)?.placeable)return false;
  const p=raw.position;
  const existing=captured.get(k);if(!existing?.structuralSource){
   const ground=hoshinoVisualKind(hoshinoProjectedVisualTile(context,raw));
   const permanent=p.map==='region'?raw.tile.worldEditConstruction:blueprint.details[p.map]?.editorWorldConstruction?.[p.x+','+p.y];
   captured.set(k,{bridgeBaseMaterial:permanent?.baseMaterial,x,y,map:p.map,localX:p.x,localY:p.y,terrain:ground,terrainPreview:true,editable:false,terrainEditable:false,sceneryInspected:true,structuralSource:true,asset:clone((p.map==='region'?raw.tile.worldEditConstruction:blueprint.details[p.map]?.editorWorldConstruction?.[p.x+','+p.y])?.asset||{id:'native-structure:'+p.map+':'+p.x+','+p.y,assetId,origin:'native'})});
  }
  return !!draft.get(k)?.structuralProposal;
 }
 function captureForest(x,y,plan,biome,endpoints){
  const k=cellKey(x,y),raw=surface.sample(x,y);if(!raw)return false;const p=raw.position;
  if(!captured.has(k)||!captured.get(k).sceneryInspected){
   const id=plan.tree?'forest:tree:'+plan.theme:'forest:understory:'+(biome==='snow'?'snow-shrub':'leafy-shrub');
   captured.set(k,{x,y,map:p.map,localX:p.x,localY:p.y,terrain:'forest',terrainPreview:true,editable:false,terrainEditable:false,structuralSource:!plan.entranceClearance,forestEditable:!!plan.tree&&!plan.entranceClearance&&!!town.asset(plan.theme,'tree'),forestEligible:false,sceneryInspected:true,asset:{id:'native-forest:'+p.map+':'+p.x+','+p.y,assetId:id,origin:'native',boundary:true},forestPlan:clone(plan),biome});
  }
  if(captured.get(k)?.structuralSource&&draft.get(k)?.structuralProposal)return true;
  const replacement=draft.get(k)?.asset;if(!captured.get(k)?.forestEditable||!replacement)return false;const source=entriesById.get(replacement.assetId);return !!source&&!!uploadedArt(source.art);
 }
 function forestInfo(x,y){const k=cellKey(x,y),b=captured.get(k),d=draft.get(k),a=d&&Object.hasOwn(d,'asset')?d.asset:b?.asset;return a&&entriesById.get(a.assetId)?.forest?{...a,kind:entriesById.get(a.assetId).forestKind,blocking:!!a.boundary}:null}
 async function prepareDraft(cells){
  if(!Array.isArray(cells)||cells.length>250000)throw Error('Invalid import');
  const blocks=new Map();
  function add(c){if(!Number.isInteger(c.x)||!Number.isInteger(c.y)||c.x<0||c.y<0||c.x>=terrain.width||c.y>=terrain.height)throw Error('Invalid import coordinate');const base=captured.get(cellKey(c.x,c.y));if(c.objectProposal||!base||!base.sceneryInspected&&(Object.hasOwn(c,'asset')||Object.hasOwn(c,'gameplay'))){const x=Math.floor(c.x/32)*32,y=Math.floor(c.y/32)*32,k=cellKey(x,y);if(!blocks.has(k))blocks.set(k,{x,y});}}
  for(const c of cells){add(c);const area=c.objectProposal?.action==='building-add'?buildingTools.footprint(c.x,c.y,c.objectProposal.w,c.objectProposal.h,1):c.gameplay?.entity?.kind==='building'?gameplayFootprint(c,c.gameplay.entity)||[]:[];for(const p of area)add({...p,asset:null});}
  // Reinspect spatial chunks incrementally; the total draft cap is independent of viewport size.
  const saved=[...draft];draft.clear();renderRevision++;renderRuntime.groundLayer=null;
  try{const target=document.createElement('canvas');target.width=target.height=32*20;
   let count=0,started=performance.now();for(const b of blocks.values()){renderViewport(target,{...b,z:20},{still:true,layers:{}});if(++count%4===0||performance.now()-started>=12){await new Promise(resolve=>setTimeout(resolve,0));started=performance.now();}}
  }finally{draft.clear();for(const [k,v] of saved)draft.set(k,v);renderRevision++;renderRuntime.groundLayer=null}
  // A valid projected ground tile can still be outside the scenery pass (e.g. a
  // blocked forest edge). Capture ground independently without claiming emptiness.
  for(const c of cells)if(!captured.has(cellKey(c.x,c.y)))captureTerrain(c.x,c.y);
  const missing=cells.find(c=>!captured.has(cellKey(c.x,c.y)));if(missing)throw Error('Could not inspect tile '+missing.x+','+missing.y);
  return true;
 }
 // A separate native navigation session, never the adventure state or save.
 let walkSession=null;
 // Re-capture real native cells and emit only late-bound, walkable chart ground changes.
 async function buildingCompilePlan(cells){
  if(!await prepareDraft(cells))throw Error('Cannot inspect complete building footprint');
  buildingTools.reservationConflict(cells,gameplayFootprint);
  return clone(cells.map(c=>{const b=editCell(c.x,c.y),e=entityById.get(c.gameplay?.entity?.id);if(!e||!buildingTarget(b,c.gameplay.entity)||c.map!==b.map||c.localX!==b.localX||c.localY!==b.localY||Object.keys(c.gameplay).length!==1||Object.hasOwn(c,'terrain')||Object.hasOwn(c,'asset'))throw Error('Protected building footprint');return {map:c.map,x:c.localX,y:c.localY,source:{buildingId:e.buildingId,id:e.doorId,exitId:e.exitId,x:e.x,y:e.y,w:e.w,h:e.h,doorX:e.doorX,doorY:e.doorY}}}));
 }
 function verifyCompiledBuildings(cells){for(const c of cells){const p=surface.locate(c.x,c.y),m=p&&nav.mapDetail(p.map),id=c.gameplay.entity.id.slice(9),a=m?.editorBuildings?.[id],b=m?.places.find(b=>b.id===id);if(!a||!b||b.x!==c.localX||b.y!==c.localY||p.map!==c.map)throw Error('Candidate building position mismatch');const l=nav.buildingLinks().find(l=>l.id===a.source.id);if(!l||l.a.x!==a.door.x||l.a.y!==a.door.y||l.exitId!==a.source.exitId)throw Error('Candidate building link mismatch');const session=window.CRITTERS_HOSHINO_NAVIGATION.create(blueprint,terrain,settlements,{...l.a,y:l.a.y+1},{surface});session.setActorProvider(map=>population.actors(map));if(!session.step(0,-1,initialCap)||!session.transition(l.id,initialCap)||!session.transition(l.exitId,initialCap)||session.position().x!==l.a.x||session.position().y!==l.a.y||session.position().map!==l.a.map)throw Error('Candidate building return failed')}return true}
 async function entranceCompilePlan(cells){
  if(cells.length&&cells.every(c=>c.gameplay?.entity?.kind==='building'))return buildingCompilePlan(cells);
  if(!Array.isArray(cells)||!cells.length||cells.length>1000||cells.some(c=>c.gameplay?.entity?.kind!=='entrance'||Object.keys(c.gameplay).length!==1||Object.hasOwn(c,'terrain')||Object.hasOwn(c,'asset')))throw Error('Use an entrance-only reviewed draft');
  if(!await prepareDraft(cells))throw Error('Cannot inspect native facade');
  const ops=[],seen=new Set();
  for(const c of cells){const p=surface.locate(c.x,c.y),b=editCell(c.x,c.y),a=entranceTarget(p);if(!a||!b||!gameplayCheck(b,c.gameplay,b.asset)||a.id!==c.gameplay.entity.id||p.map!==c.map||p.x!==c.localX||p.y!==c.localY||seen.has(a.id))throw Error('Unsupported native entrance destination');
   seen.add(a.id);ops.push({map:p.map,x:p.x,y:p.y,terrain:a.terrain,source:a.source})}
  return clone(ops);
 }
 function verifyCompiledEntrances(cells){
  if(cells.length&&cells.every(c=>c.gameplay?.entity?.kind==='building'))return verifyCompiledBuildings(cells);
  for(const c of cells){const p=surface.locate(c.x,c.y),m=p&&nav.mapDetail(p.map),a=m?.editorEntrances?.[p.x+','+p.y],l=a&&nav.buildingLinks().find(l=>l.id===a.source.id);
   if(!a||p.map!==c.map||p.x!==c.localX||p.y!==c.localY||c.gameplay.entity.id!==a.source.id+':a'||!l||l.a.x!==p.x||l.a.y!==p.y||l.a.map!==p.map||l.exitId!==a.source.exitId||l.b.map!==a.returnPoint.map||l.b.x!==a.returnPoint.x||l.b.y!==a.returnPoint.y||nav.valid({map:p.map,x:a.source.x,y:a.source.y},initialCap)||!nav.valid(p,initialCap)||m.terrain[p.y*m.w+p.x]!=='door')throw Error('Candidate entrance identity/collision mismatch');
   const session=window.CRITTERS_HOSHINO_NAVIGATION.create(blueprint,terrain,settlements,{map:p.map,x:p.x,y:p.y+1},{surface});
   session.setActorProvider(map=>population.actors(map));
   if(!session.step(0,-1,initialCap)||!session.transition(l.id,initialCap)||!session.transition(l.exitId,initialCap)||session.position().map!==p.map||session.position().x!==p.x||session.position().y!==p.y||!session.step(0,1,initialCap))throw Error('Candidate native reciprocal transition failed');
  }
  return true;
 }
 async function gameplayCompilePlan(cells){
  if(!Array.isArray(cells)||!cells.length||cells.length>10000||cells.some(c=>!c.gameplay||Object.hasOwn(c,'asset')||Object.hasOwn(c,'terrain')||c.map==='region'))throw Error('Use a gameplay-only outdoor chart draft');
  if(!await prepareDraft(cells))throw Error('Cannot inspect gameplay occupancy');
  const ops=[],seen=new Set(),ids=new Set();
  for(const c of cells){
   const b=editCell(c.x,c.y),p=surface.locate(c.x,c.y),m=nav.mapDetail(c.map),raw=surface.sample(c.x,c.y),k=c.localX+','+c.localY,g=c.gameplay;
   if(!b?.gameplayEligible||!b.sceneryInspected||b.groundSource!=='settlement-ground'||!gameplayCheck(b,g,b.asset)||Object.keys(g).length!==1||seen.has(cellKey(c.x,c.y))||p?.map!==c.map||p.x!==c.localX||p.y!==c.localY||!chartIds.has(c.map)||raw.tile!==b.terrain||m.terrain[c.localY*m.w+c.localX]!==b.terrain||c.localX<2||c.localY<2||c.localX>=m.w-2||c.localY>=m.h-2||m.hinodeLandscape?.materials?.[k]||m.hinodeLandscape?.placements?.[k]||nav.endpoints(c.map).some(e=>Math.abs(e.x-c.localX)+Math.abs(e.y-c.localY)<=2)||(m.places||[]).some(o=>c.localX>=o.x-1&&c.localX<o.x+o.w+1&&c.localY>=o.y-1&&c.localY<o.y+o.h+1))throw Error('Unsupported or protected gameplay cell '+c.x+','+c.y);
   let kind,source=null;
   if(g.collision==='block')kind='block';
   else if(g.encounter){kind='encounter';source=g.encounter.slice(c.map.length+1);if(!m.encounterConfig?.[source])throw Error('Local habitat source unavailable')}
   else if(g.entity?.kind==='npc'){
    const n=entityById.get(g.entity.id);if(!n?.eligible||ids.has(n.id))throw Error('Invalid resident identity');
    ids.add(n.id);kind='npc';source={id:n.id,x:n.x,y:n.y};
   }else throw Error('Entrance/warp relocation needs the facade and reciprocal-link compiler');
   seen.add(cellKey(c.x,c.y));ops.push({map:c.map,x:c.localX,y:c.localY,terrain:b.terrain,kind,source});
  }
  return clone(ops);
 }
 function verifyCompiledGameplay(cells){
  for(const c of cells){
   const p=surface.locate(c.x,c.y),m=p&&nav.mapDetail(p.map),k=p?.x+','+p?.y,a=m?.editorGameplay?.[k],g=c.gameplay;
   if(!a||p.map!==c.map||p.x!==c.localX||p.y!==c.localY||a.kind!==(g.collision?'block':g.encounter?'encounter':'npc'))throw Error('Candidate gameplay identity mismatch');
   if(collisionWindow(c.x,c.y,1,1)[0]!== (a.kind!=='encounter'))throw Error('Candidate gameplay collision mismatch');
   if(a.kind==='encounter'){
    const config=m.encounterConfig?.[k],raw=surface.sample(c.x,c.y);
    if(a.source!==g.encounter.slice(c.map.length+1)||!hoshinoTallGrassTile(raw.tile,m,p.x,p.y)||!config||JSON.stringify(config)!==JSON.stringify(m.encounterConfig[a.source]))throw Error('Candidate habitat or tall grass mismatch');
   }
   if(a.kind==='npc'){
    const actors=population.actors(p.map).filter(n=>n.id===g.entity.id);
    if(actors.length!==1||actors[0].x!==p.x||actors[0].y!==p.y||actors[0].home.x!==p.x||actors[0].home.y!==p.y)throw Error('Candidate native resident spawn mismatch');
   }
  }
  return true;
 }
 async function forestCompilePlan(cells){
  if(!Array.isArray(cells)||!cells.length||cells.length>10000||cells.some(c=>!c.asset||Object.hasOwn(c,'terrain')||Object.hasOwn(c,'gameplay')||!c.asset.assetId.startsWith('forest:')))throw Error('Use a forest-only draft');
  if(!await prepareDraft(cells))throw Error('Cannot inspect native woodland occupancy');
  const ops=[],seen=new Set();
  for(const c of cells){
   const b=editCell(c.x,c.y),p=surface.locate(c.x,c.y),m=nav.mapDetail(c.map),raw=surface.sample(c.x,c.y),a=entriesById.get(c.asset.assetId),k=c.localX+','+c.localY;
   if(!b||!a?.forest||c.asset.boundary&& !a.forestSolid||seen.has(cellKey(c.x,c.y))||p?.map!==c.map||p.x!==c.localX||p.y!==c.localY||!b.sceneryInspected)throw Error('Invalid forest draft cell');
   seen.add(cellKey(c.x,c.y));
   const native=b.asset?.origin==='native'&&b.asset?.boundary&&b.forestEditable;
   if(native){if(!c.asset.boundary||c.asset.origin!=='native'||c.asset.id!==b.asset.id||c.asset.assetId===b.asset.assetId||!b.forestPlan?.tree||b.forestPlan.entranceClearance||c.map==='region'&&raw.tile?.naturalBorder!=='forest'||c.map!=='region'&&raw.tile!=='forest')throw Error('Native boundary replacement must preserve the captured tree and collision');
    ops.push({map:c.map,x:c.localX,y:c.localY,mode:'replant',terrain:'forest',biome:b.biome,before:b.asset.assetId,assetId:c.asset.assetId,id:c.asset.id,boundary:true});
   }else if(c.map==='region'){
    if(!b.editable||!b.forestEligible||b.asset||!['regional-route','regional-biome','regional-benchmark','regional-empty'].includes(b.groundSource)||c.asset.origin!=='draft'||b.terrain!=='grass'||raw.tile?.terrain!=='grass')throw Error('New regional woodland requires inspected empty grass');
    ops.push({map:'region',x:p.x,y:p.y,mode:'plant',terrain:'grass',biome:'grass',before:null,assetId:c.asset.assetId,id:c.asset.id,boundary:!!c.asset.boundary});
   }else{
    if(!chartIds.has(c.map)||!b.editable||!b.forestEligible||b.asset||b.groundSource!=='settlement-ground'||c.asset.origin!=='draft'||!['grass','yard'].includes(b.terrain)||raw.tile!==b.terrain||m.terrain[c.localY*m.w+c.localX]!==b.terrain||c.localX<3||c.localY<3||c.localX>=m.w-3||c.localY>=m.h-4||m.hinodeLandscape?.materials?.[k])throw Error('New woodland requires inspected empty settlement ground');
    ops.push({map:c.map,x:c.localX,y:c.localY,mode:'plant',terrain:b.terrain,biome:b.terrain,before:null,assetId:c.asset.assetId,id:c.asset.id,boundary:!!c.asset.boundary});
   }
  }
  return clone(ops);
 }
 const compiledForestCaptures=new Map();
 function captureCompiledForest(x,y,o){compiledForestCaptures.set(cellKey(x,y),clone(o))}
 async function verifyCompiledForest(cells){
  const blocks=new Map(),target=document.createElement('canvas');target.width=target.height=320;
  for(const c of cells){const x=Math.floor(c.x/16)*16,y=Math.floor(c.y/16)*16;blocks.set(cellKey(x,y),{x,y})}
  if(blocks.size>256)throw Error('Forest verification exceeds capture budget');
  compiledForestCaptures.clear();
  for(const b of blocks.values()){renderViewport(target,{...b,z:20},{still:true,layers:{}});await new Promise(resolve=>setTimeout(resolve,0))}
  for(const c of cells){const a=compiledForestCaptures.get(cellKey(c.x,c.y)),p=surface.locate(c.x,c.y);if(!a||a.assetId!==c.asset.assetId||a.id!==c.asset.id||a.boundary!==!!c.asset.boundary||p?.map!==c.map||p.x!==c.localX||p.y!==c.localY||collisionWindow(c.x,c.y,1,1)[0]!==a.boundary)throw Error('Compiled forest renderer/collision mismatch '+c.x+','+c.y)}
  return true;
 }
 async function constructionCompilePlan(cells){
  if(!Array.isArray(cells)||!cells.length||cells.length>10000||cells.some(c=>!c.asset||Object.hasOwn(c,'terrain')||Object.hasOwn(c,'gameplay')))throw Error('Use a construction-only outdoor draft');
  if(!await prepareDraft(cells))throw Error('Cannot inspect construction occupancy');
  const ops=[],seen=new Set();
  for(const c of cells){
   const a=topology.spec(c.asset.assetId),b=editCell(c.x,c.y),p=surface.locate(c.x,c.y),m=nav.mapDetail(c.map),k=c.localX+','+c.localY,raw=surface.sample(c.x,c.y);
   if(c.map==='region'){
    if(!a||a.family==='ledge'&&a.level!==1||c.asset.origin!=='draft'||c.asset.boundary||seen.has(cellKey(c.x,c.y))||!b?.editable||b.asset||!b.groundSource?.startsWith('regional-')||!b.sceneryInspected||!b.terrainEditable||p?.map!=='region'||p.x!==c.localX||p.y!==c.localY||b.terrain!=='grass'||raw.tile?.terrain!=='grass')throw Error('Protected regional construction target');
    seen.add(cellKey(c.x,c.y));ops.push({map:'region',x:p.x,y:p.y,terrain:'grass',assetId:c.asset.assetId,id:c.asset.id});continue;
   }
   if(!a||!['fence','cliff','ledge','stairs','raised'].includes(a.family)||a.family==='fence'&&!m?.residentialYards||c.asset.origin!=='draft'||c.asset.boundary||seen.has(cellKey(c.x,c.y))||!b?.editable||b.asset||b.groundSource!=='settlement-ground'||!b.sceneryInspected||!b.terrainEditable||p?.map!==c.map||p.x!==c.localX||p.y!==c.localY||!chartIds.has(c.map)||!['grass','yard'].includes(b.terrain)||c.localX<2||c.localY<2||c.localX>=m.w-2||c.localY>=m.h-2||raw.tile!==b.terrain||m.terrain[c.localY*m.w+c.localX]!==b.terrain||m.hinodeLandscape?.placements?.[k]||m.hinodeLandscape?.materials?.[k]||nav.endpoints(c.map).some(e=>Math.abs(e.x-c.localX)+Math.abs(e.y-c.localY)<=2)||(m.places||[]).some(o=>c.localX>=o.x-1&&c.localX<o.x+o.w+1&&c.localY>=o.y-1&&c.localY<o.y+o.h+1)||[...(m.interactive||[]),...(m.gates||[]),...(m.npcs||[]),...(m.npcs||[]).flatMap(n=>n.patrol||[])].some(n=>Math.abs(n.x-c.localX)+Math.abs(n.y-c.localY)<=1))throw Error('Unsupported or protected construction cell '+c.x+','+c.y);
   seen.add(cellKey(c.x,c.y));ops.push({map:c.map,x:c.localX,y:c.localY,terrain:b.terrain,assetId:c.asset.assetId,id:c.asset.id});
  }
  const local=new Map(cells.map(c=>[cellKey(c.x,c.y),topology.spec(c.asset.assetId)])),read=(x,y)=>local.get(cellKey(x,y))||nativeStructure(x,y);
  for(const c of cells){const a=read(c.x,c.y);for(let i=0;i<4;i++){const [dx,dy]=topology.CARD[i],n=read(c.x+dx,c.y+dy);if(n&&(topology.conflicts(a,n,i)||n.native&&n.family!=='fence'))throw Error('Unsupported construction join')}
   if(a.gate&&topology.maskAt(c.x,c.y,a,read)!==(a.axis==='horizontal'?10:5))throw Error('Gate requires both fence ends');
  }
  return clone(ops);
 }
 function verifyCompiledTraversal(x,y){
  const p=surface.locate(x,y),m=p&&nav.mapDetail(p.map),a=p?.map==='region'?blueprint.editorRegionalConstruction?.[p.x+','+p.y]:m?.editorConstruction?.[p.x+','+p.y];
  if(!a||!['raised','stairs','ledge'].includes(a.family))throw Error('Missing compiled traversal');
  const cap=initialCap,session=window.CRITTERS_HOSHINO_NAVIGATION.create(blueprint,terrain,settlements,p,{surface});
  session.setActorProvider(map=>population.actors(map));
  const pos=(x,y)=>({map:p.map,x,y}),attempt=(from,dx,dy,to)=>{if(!session.restore(from,cap))throw Error('Traversal approach blocked');const moved=session.step(dx,dy,cap,q=>population.props(q.map).some(o=>o.x===q.x&&o.y===q.y));const end=session.position();if(moved!==!!to||end.map!==from.map||end.x!==(to||from).x||end.y!==(to||from).y)throw Error('Native directional traversal mismatch')};
  if(a.family==='raised'){if((p.map==='region'?surface.regionalTile(p.x,p.y)?.level:m.elevation[p.x+','+p.y]?.level)!==a.level||!session.valid(p,cap))throw Error('Raised terrain collision/level mismatch');return true}
  const [dx,dy]=topology.CARD[topology.DIRS.indexOf(a.direction)],up=a.family==='stairs'?pos(p.x+dx,p.y+dy):pos(p.x-dx,p.y-dy),down=a.family==='stairs'?pos(p.x-dx,p.y-dy):pos(p.x+dx,p.y+dy);
  if(a.family==='ledge'){attempt(up,dx,dy,down);attempt(down,-dx,-dy,null);if(session.valid(p,cap))throw Error('Ledge must not be a standing tile');for(const [sx,sy] of [[-dy,dx],[dy,-dx]]){const side=pos(p.x-sx,p.y-sy);if(session.valid(side,cap))attempt(side,sx,sy,null)}}
  else {attempt(down,dx,dy,p);attempt(p,dx,dy,up);attempt(up,-dx,-dy,p);attempt(p,-dx,-dy,down);for(const [sx,sy] of [[-dy,dx],[dy,-dx]]){const side=pos(p.x-sx,p.y-sy),b=p.map==='region'?blueprint.editorRegionalConstruction?.[side.x+','+side.y]:m.editorConstruction?.[side.x+','+side.y];if(session.valid(side,cap)&&p.map!=='region'&&!(b?.family==='stairs'&&b.direction===a.direction&&b.level===a.level))attempt(side,sx,sy,null)}}
  return true;
 }
 function compiledConstructionAt(x,y){const p=surface.locate(x,y);return clone(p&&(p.map==='region'?blueprint.editorRegionalConstruction?.[p.x+','+p.y]:nav.mapDetail(p.map)?.editorConstruction?.[p.x+','+p.y])||null)}
 async function assetCompilePlan(cells){
  if(!Array.isArray(cells)||!cells.length||cells.length>10000||cells.some(c=>!Object.hasOwn(c,'asset')||Object.hasOwn(c,'terrain')||Object.hasOwn(c,'gameplay')||c.map==='region'))throw Error('Compiler supports only decoration-only outdoor chart drafts');
  if(!await prepareDraft(cells))throw Error('Cannot inspect native decoration occupancy');
  const ops=[],seen=new Set();
  const record=a=>a?{id:a.id,assetId:a.assetId,origin:a.origin,w:a.w??25,h:a.h??17}:null;
  for(const c of cells){
   const b=editCell(c.x,c.y),p=surface.locate(c.x,c.y),m=nav.mapDetail(c.map),k=c.localX+','+c.localY,raw=surface.sample(c.x,c.y);
   if(seen.has(cellKey(c.x,c.y))||!b?.editable||b.groundSource!=='settlement-ground'||!b.sceneryInspected||!b.terrainEditable||p?.map!==c.map||p.x!==c.localX||p.y!==c.localY||!chartIds.has(c.map)||!['grass','yard'].includes(b.terrain)||c.localX<2||c.localY<2||c.localX>=m.w-2||c.localY>=m.h-2||raw.tile!==b.terrain||m.terrain[c.localY*m.w+c.localX]!==b.terrain||m.hinodeLandscape?.placements?.[k]||m.hinodeLandscape?.materials?.[k]||nav.endpoints(c.map).some(e=>Math.abs(e.x-c.localX)+Math.abs(e.y-c.localY)<=2)||(m.places||[]).some(o=>c.localX>=o.x-1&&c.localX<o.x+o.w+1&&c.localY>=o.y-1&&c.localY<o.y+o.h+1))throw Error('Unsupported or protected decoration compiler cell '+c.x+','+c.y);
   if(c.asset&&(!c.asset.assetId.startsWith('decor:')||!groundIds.has(c.asset.assetId.slice(6))||c.asset.boundary||!entriesById.get(c.asset.assetId)?.terrain.includes(b.terrain)))throw Error('Unsupported decoration asset');
   seen.add(cellKey(c.x,c.y));ops.push({map:c.map,x:c.localX,y:c.localY,terrain:b.terrain,before:record(b.asset),after:record(c.asset)});
  }
  return clone(ops);
 }
 async function regionalCompilePlan(cells){
  if(!Array.isArray(cells)||!cells.length||cells.length>10000||cells.some(c=>c.map!=='region'||c.gameplay))throw Error('Use dry regional ground and decoration edits');
  if(!await prepareDraft(cells.map(c=>({...c,asset:c.asset??null}))))throw Error('Cannot inspect regional scenery');
  const record=a=>a?{id:a.id,assetId:a.assetId,origin:a.origin,w:a.w??25,h:a.h??17}:null,ops=[];
  for(const c of cells){
   const b=editCell(c.x,c.y),p=surface.locate(c.x,c.y),t=surface.sample(c.x,c.y)?.tile;
   if(p?.map!=='region'||p.x!==c.localX||p.y!==c.localY||!b?.editable||!b.sceneryInspected||!(b.groundSource==='regional-path'&&b.routePaintEligible&&t?.overlay==='path'||['regional-route','regional-biome','regional-benchmark','regional-empty'].includes(b.groundSource)&&b.terrain==='grass'&&t?.terrain==='grass')||c.asset?.boundary||c.asset&&!groundIds.has(c.asset.assetId.slice(6))||b.asset&&!groundIds.has(b.asset.assetId.slice(6)))throw Error('Regional cell is not an inspected dry route margin '+c.x+','+c.y);
   ops.push({map:'region',x:p.x,y:p.y,source:b.groundSource,beforeGround:b.terrain,afterGround:c.terrain??b.terrain,beforeAsset:record(b.asset),afterAsset:record(Object.hasOwn(c,'asset')?c.asset:b.asset)});
  }
  return clone(ops);
 }
 const regionalCaptures=new Map();
 function captureCompiledRegional(x,y,o){regionalCaptures.set(cellKey(x,y),clone(o))}
 async function verifyCompiledRegional(cells){
  const blocks=new Map(),target=document.createElement('canvas');target.width=target.height=320;
  for(const c of cells){const x=Math.floor(c.x/16)*16,y=Math.floor(c.y/16)*16;blocks.set(cellKey(x,y),{x,y})}
  if(blocks.size>256)throw Error('Regional verification exceeds capture budget');
  regionalCaptures.clear();
  for(const b of blocks.values()){renderViewport(target,{...b,z:20},{still:true,layers:{}});await new Promise(resolve=>setTimeout(resolve,0))}
  for(const c of cells){const a=regionalCaptures.get(cellKey(c.x,c.y)),s=sample(c.x,c.y);
   if(!a||s?.position.map!=='region'||s.position.x!==c.localX||s.position.y!==c.localY||s.visual!==(c.terrain??a.beforeGround)||collisionWindow(c.x,c.y,1,1)[0]!==false||Object.hasOwn(c,'asset')&&((a.afterAsset?.id||null)!==(c.asset?.id||null)||(a.afterAsset?.assetId||null)!==(c.asset?.assetId||null)))throw Error('Candidate regional render/collision mismatch '+c.x+','+c.y)}
  return true;
 }
 async function terrainCompilePlan(cells){
  if(!Array.isArray(cells)||!cells.length||cells.length>10000||cells.some(c=>!Object.hasOwn(c,'terrain')||Object.hasOwn(c,'asset')||Object.hasOwn(c,'gameplay')||c.map==='region'))throw Error('Compiler supports only terrain-only outdoor chart drafts');
  if(!await prepareDraft(cells.map(c=>({...c,asset:null}))))throw Error('Cannot inspect native ground occupancy');
  const seen=new Set(),ops=[];
  for(const c of cells){
   const b=editCell(c.x,c.y),p=surface.locate(c.x,c.y),m=nav.mapDetail(c.map),k=c.localX+','+c.localY,raw=surface.sample(c.x,c.y);
   if(seen.has(cellKey(c.x,c.y))||!b?.editable||!b.sceneryInspected||b.asset||!b.terrainEditable||p?.map!==c.map||p.x!==c.localX||p.y!==c.localY||!chartIds.has(c.map)||!safeGround.includes(c.terrain)||!safeGround.includes(b.terrain)||c.terrain===b.terrain||
    c.localX<2||c.localY<2||c.localX>=m.w-2||c.localY>=m.h-2||raw.tile!==b.terrain||m.terrain[c.localY*m.w+c.localX]!==b.terrain||
    m.hinodeLandscape?.placements?.[k]||m.hinodeLandscape?.materials?.[k]||nav.endpoints(c.map).some(e=>Math.abs(e.x-c.localX)+Math.abs(e.y-c.localY)<=2)||
    (m.places||[]).some(o=>c.localX>=o.x-1&&c.localX<o.x+o.w+1&&c.localY>=o.y-1&&c.localY<o.y+o.h+1))throw Error('Unsupported, occupied or protected compiler cell '+c.x+','+c.y);
   seen.add(cellKey(c.x,c.y));ops.push({map:c.map,x:c.localX,y:c.localY,before:b.terrain,after:c.terrain});
  }
  return clone(ops);
 }
 // Isolated read-only walkthrough: simulation coordinates are independent of the adventure.
 const walkCard=[[0,-1],[1,0],[0,1],[-1,0]],walkKey=p=>p.map+':'+p.x+','+p.y;
 function walkCapabilities(options={}){
  const badges=Math.max(0,Math.min(8,Math.trunc(Number(options.badges)||0))),flags=Object.create(null);
  for(const k of ['ruinsOpened','archiveOpened','eclipseIntroduced','eclipseOperationsComplete','dragonStoryComplete','primordialStoryComplete','beastStoryComplete','storyResolved','regionalHistoryRevealed'])if(options.story===true||options.flags?.includes(k))flags[k]=true;
  return {...initialCap,badges,starterReceived:!!options.starter,rivalBattleCompleted:!!options.rival,introComplete:!!options.rival,vegetationCutter:!!options.cutter,waterCritter:!!options.water,saddle:!!options.water,homesteadOwned:badges>=4&&!!options.owned,paragonRegistered:!!options.paragon,storyFlags:flags,paragonCleared:options.story?{1:true,2:true,3:true,4:true}:{},defeated:options.story?{'eclipse-hq-guard':true,'eclipse-hq-research':true,'eclipse-hq-commander':true}:{}};
 }
 function walkPosition(){if(!walkSession)return null;const p=walkSession.p;if(walkSession.room)return {x:p.x,y:p.y,map:p.map,inside:true,name:walkSession.room.name};const q=surface.project(p);return q?{...q,map:p.map,localX:p.x,localY:p.y,inside:false}:null}
 function walkLinks(){
  const out=links.filter(l=>['building','facility','cave'].includes(l.kind)).flatMap(l=>{
   const v=clone(l),a=surface.project(l.a);
   if(!a)return [];
   const building=sceneObjects.values();for(const o of building){if(o.kind!=='building'||o.map!==l.a.map||l.a.x<o.localX||l.a.x>=o.localX+o.w||l.a.y<o.localY||l.a.y>o.localY+o.h)continue;const edit=objectEdits.get(o.id);if(edit?.action==='delete')return [];if(edit?.action==='move'){const q=surface.locate(a.x+edit.x-o.x,a.y+edit.y-o.y);if(q)v.a=q;}break;}
   const c=[...draft.values()].find(c=>c.gameplay?.entity?.id===l.id+':a');if(c)v.a={map:c.map,x:c.localX,y:c.localY};
   return [v];
  });
  for(const c of newBuildings()){const p=newBuildingRoom(c);out.push({id:p.door.id,exitId:p.exit.id,name:p.building.name,kind:'building',a:{map:c.map,x:p.door.x,y:p.door.y},b:{map:p.room.id,x:p.exit.x,y:p.exit.y},requirement:''});}
  return out;
 }
 function walkGate(p,cap){
  const q=surface.project(p);if(!q)return null;
  return (walkSession?.gates||gateList()).find(g=>g.map===p.map&&(g.span===1?g.x===q.x&&g.y===q.y:Math.floor(g.x/g.span)===Math.floor(q.x/g.span)&&Math.floor(g.y/g.span)===Math.floor(q.y/g.span))&&!terrain.meets(g.requirement,cap))||null;
 }
 function walkActors(map,cap){
  if(walkSession?.actors.has(map))return walkSession.actors.get(map);const count=cap.badges,stage=Math.min(4,count);const actors=population.allActors(map).flatMap(n=>{
   const d=advancedDraft.get(map+':npc:'+n.id),range=d?.minBadge!==undefined?{min:d.minBadge,max:d.maxBadge}:n.editorBadgeVisibility;
   if(n.legendarySpeciesId||range&&(count<range.min||count>range.max)||n.constructionVisibility&&(stage<n.constructionVisibility.min||stage>n.constructionVisibility.max))return [];
   const edit=objectEdits.get('npc:'+map+':'+n.id);if(edit?.action==='delete')return [];
   const moved=npcMoves.get(n.id),q=edit?.action==='move'?surface.locate(edit.x,edit.y):moved?{map,x:moved.localX,y:moved.localY}:n;
   if(!q)return [];return [{...n,...d,x:q.x,y:q.y,home:{x:q.x,y:q.y},patrol:d?.patrol??(edit||moved?[]:n.patrol||[])}];
  });if(walkSession)walkSession.actors.set(map,actors);return actors;
 }
 function walkCheck(p,cap,{ignore=null,actors=true}={}){
  const q=surface.project(p);if(!q||surface.locate(q.x,q.y)?.map!==p.map)return 'Outside the projected outdoor world';
  if(chestDraft.at(p.map,p.x,p.y))return 'Treasure chest collision';
  const g=walkGate(p,cap);if(g)return 'Gate: '+g.name+' · '+g.requirement;
  const c=draft.get(cellKey(q.x,q.y)),a=advancedDraft.get(walkKey(p)),raw=surface.sample(q.x,q.y),m=nav.mapDetail(p.map),k=p.x+','+p.y;
  if(c?.gameplay?.collision==='block'||a?.mode==='block')return 'Draft collision block';
  if(actors&&walkActors(p.map,cap).some(n=>n.id!==ignore&&n.x===p.x&&n.y===p.y))return 'NPC occupies tile';
  if(c?.stack?.some(v=>v.boundary||entriesById.get(v.assetId)?.solid||topology.spec(v.assetId)?.blocking))return 'Stacked scenery collision';
  if(a?.mode!=='open'&&(c?.asset?.boundary||entriesById.get(c?.asset?.assetId)?.solid||draftStructure(q.x,q.y)?.blocking||newBuildings().some(c=>buildingTools.blocked(c.objectProposal,q.x,q.y))))return 'Draft scenery or building collision';
  const material=effectiveDraftGround(q.x,q.y)??hoshinoVisualKind(hoshinoProjectedVisualTile(context,raw));if(material==='water'&&!(cap.waterCritter&&cap.saddle))return 'Water Critter + saddle required';
  if(a?.mode!=='open'&&['forest','rock','mountain','wall','cavewall','counter'].includes(c?.terrain))return 'Draft terrain collision';
  if(walkSession?.probe.valid(p,cap,ignore))return null;
  if(material==='bridge'&&captured.get(cellKey(q.x,q.y))?.bridgeEditable&&walkSession?.probe.valid(p,{...cap,waterCritter:true,saddle:true},ignore))return null;
  // Only explicit collision erasure / native-asset removal on non-protected tiles may bypass baseline collision.
  const protectedTile=raw?.tile?.connectorIds?.length||raw?.tile?.bridge||raw?.tile?.cutter||raw?.tile?.ledgeDirection||raw?.tile?.elevationKind||raw?.tile?.restriction&&raw.tile.restriction!=='boundary'||m?.elevation?.[k]||m?.hinodeSpatial?.privateCells?.[k]||surface.localOverride(p.map,p.x,p.y)||nav.endpoints(p.map).some(e=>e.x===p.x&&e.y===p.y);
  if(!protectedTile&&a?.mode==='open'&&ADV.collisionTarget(advancedContext,p))return null;
  if(!protectedTile&&c&&Object.hasOwn(c,'asset')&&c.asset===null&&['grass','yard','path','road','plaza','stone','sand','snow'].includes(material)&&!m?.places?.some(b=>p.x>=b.x&&p.x<b.x+b.w&&p.y>=b.y&&p.y<b.y+b.h)&&!m?.interactive?.some(o=>o.x===p.x&&o.y===p.y))return null;
  return 'Native terrain, elevation or progression collision';
 }
 function walkHabitat(p){if(walkSession?.room)return null;const q=surface.project(p),c=q&&draft.get(cellKey(q.x,q.y));if(c?.gameplay?.encounter!==undefined)return c.gameplay.encounter==='none'?null:c.gameplay.encounter;const raw=q&&surface.sample(q.x,q.y);return raw?hoshinoHabitatRule(raw.tile,nav.mapDetail(p.map),p.x,p.y):null;}
 function walkResult(moved,reason='',extra={}){return {moved,position:walkPosition(),reason,encounter:walkSession?walkHabitat(walkSession.p):null,...extra}}
 function startWalk(x,y,options={}){
  const p=surface.locate(x,y);if(!p)throw Error('Choose a projected outdoor tile');const cap=walkCapabilities(options),probe=window.CRITTERS_HOSHINO_NAVIGATION.create(blueprint,terrain,settlements,p,{surface});probe.setActorProvider(()=>[]);
  const prev=walkSession;walkSession={p,cap,probe,room:null,link:null,spawn:{...p},options:clone(options),oldBadge:prev?prev.oldBadge:advancedBadgePreview,gates:gateList(),actors:new Map()};const why=walkCheck(p,cap);if(why){walkSession=prev;throw Error('Starting tile blocked: '+why)}advancedBadgePreview=cap.badges;renderRevision++;return clone(walkPosition());
 }
 function stepWalk(dx,dy){
  if(!walkSession)return null;const w=walkSession,p=w.p;if(![dx,dy].every(Number.isInteger)||Math.abs(dx)+Math.abs(dy)!==1)return walkResult(false,'Use cardinal movement');
  if(w.room){const q={map:p.map,x:p.x+dx,y:p.y+dy},why=walkRoomCheck(w.room,q);if(why)return walkResult(false,why);w.p=q;return walkResult(true);}
  const a=surface.project(p),next=surface.locate(a.x+dx,a.y+dy);if(!next)return walkResult(false,'World boundary');
  const structure=draftStructure(a.x+dx,a.y+dy),nativeTile=surface.sample(a.x+dx,a.y+dy)?.tile;
  if(structure?.family==='ledge'||nativeTile?.ledgeDirection){const d=structure?.direction||nativeTile.ledgeDirection,dir=({N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]})[d],q=surface.locate(a.x+2*dx,a.y+2*dy);if(!dir||dir[0]!==dx||dir[1]!==dy||q?.map!==p.map||next.map!==p.map)return walkResult(false,'Ledge direction or landing invalid');const why=walkCheck(q,w.cap);if(why)return walkResult(false,'Ledge landing: '+why);if(!structure&&p.map!=='region')return walkResult(false,'Local ledge requires native compilation');if(!structure&&!terrain.ledgeHop(surface.regionalTile(p.x,p.y),nativeTile,surface.regionalTile(q.x,q.y),dx,dy,w.cap))return walkResult(false,'Native ledge elevation rejected');w.p=q;return walkResult(true,'',{jump:true});}
  const why=walkCheck(next,w.cap);if(why)return walkResult(false,why);
  if(next.map!==p.map){if(!surface.crossing(p,next,w.cap))return walkResult(false,'Protected chart seam');}
  else if(p.map==='region'){if(!terrain.elevationStep(surface.regionalTile(p.x,p.y),surface.regionalTile(next.x,next.y),dx,dy))return walkResult(false,'Native elevation step rejected');}
  else if(!nav.localElevationStep(p.map,p.x,p.y,next.x,next.y))return walkResult(false,'Native elevation or private boundary');
  if(['stairs','raised'].includes(structure?.family))return walkResult(false,'Draft elevation requires native compilation');
  w.p=next;return walkResult(true);
 }
 function walkRoomCheck(r,p){if(chestDraft.at(p.map,p.x,p.y))return 'Treasure chest collision';if(p.x<0||p.y<0||p.x>=r.w||p.y>=r.h)return 'Room boundary';if(window.CrittersInterior.collisionAt(r,p.x,p.y)==='block')return 'Interior collision';if(r.objects.some(o=>o.kind==='npc'&&o.data.x===p.x&&o.data.y===p.y))return 'Interior NPC occupies tile';return null}
 function walkEntrance(){
  const w=walkSession;if(!w)return null;if(w.room){const door=w.room.objects.find(o=>o.data.type==='door'&&o.data.id===w.link.exitId&&o.data.x===w.p.x&&o.data.y===w.p.y);if(!door)return {reason:'Stand on an interior door first'};return {exit:true,id:w.link.exitId,name:w.link.name};}
  const l=walkLinks().find(l=>l.a.map===w.p.map&&l.a.x===w.p.x&&l.a.y===w.p.y);if(!l)return {reason:'Stand on an entrance tile first'};
  if(l.kind==='cave')return {reason:'Cave traversal requires the native game'};
  if(l.requirement&&!terrain.meets(l.requirement,w.cap))return {reason:l.requirement};return {id:l.id,roomId:l.b.map,name:l.name||l.b.map};
 }
 function walkEnter(room){
  const w=walkSession,e=walkEntrance();if(!w||!e||e.reason)return walkResult(false,e?.reason||'No active walk');
  if(e.exit){const why=walkCheck(w.link.a,w.cap);if(why)return walkResult(false,'Return entrance: '+why);w.p={...w.link.a};w.room=null;w.link=null;return walkResult(true,'',{transition:'exit'});}
  const l=walkLinks().find(l=>l.id===e.id),r=room||interiorSnapshot(e.roomId);if(!r||r.id!==e.roomId)return walkResult(false,'Interior is unavailable');
  const door=r.objects.find(o=>o.data.type==='door'&&o.data.id===l.exitId);if(!door)return walkResult(false,'Interior has no return doorway');
  const p={map:r.id,x:door.data.x,y:door.data.y},why=walkRoomCheck(r,p);if(why)return walkResult(false,'Interior entrance: '+why);
  w.room=clone(r);w.link=l;w.p=p;return walkResult(true,'',{transition:'enter'});
 }
 function walkRoom(){return walkSession?.room?clone(walkSession.room):null}
 function walkNpcAudit(){
  if(!walkSession||walkSession.room)return [];const w=walkSession,map=w.p.map,result=[];
  for(const n of walkActors(map,w.cap)){if(n.routine==='stationary'||!n.patrol?.length)continue;const path=[n.home,...n.patrol,n.home],issues=[];for(let i=1;i<path.length;i++){
   const p=path[i],why=walkCheck({map,x:p.x,y:p.y},w.cap,{ignore:n.id,actors:false});if(why)issues.push({point:i,x:p.x,y:p.y,reason:why});
   else if(Math.abs(p.x-path[i-1].x)+Math.abs(p.y-path[i-1].y)>1){let q={...path[i-1]},failed=false;for(let j=0;j<512&&(q.x!==p.x||q.y!==p.y);j++){const dx=p.x-q.x,dy=p.y-q.y,steps=Math.abs(dx)>=Math.abs(dy)?[[Math.sign(dx),0],[0,Math.sign(dy)]]:[[0,Math.sign(dy)],[Math.sign(dx),0]];const next=steps.filter(([x,y])=>x||y).map(([x,y])=>({map,x:q.x+x,y:q.y+y})).find(v=>!walkCheck(v,w.cap,{ignore:n.id,actors:false})&&(map==='region'?terrain.elevationStep(surface.regionalTile(q.x,q.y),surface.regionalTile(v.x,v.y),v.x-q.x,v.y-q.y):nav.localElevationStep(map,q.x,q.y,v.x,v.y)));if(!next){failed=true;break}q=next;}if(failed||q.x!==p.x||q.y!==p.y)issues.push({point:i,x:p.x,y:p.y,reason:'Direct patrol preview stalled; check route manually'});}
  }result.push({id:n.id,name:n.name,points:n.patrol.length,issues});}return clone(result);
 }
 function stopWalk(){if(walkSession){advancedBadgePreview=walkSession.oldBadge;renderRevision++;}walkSession=null}
 function setDraft(snapshot){
  if(!snapshot||!Array.isArray(snapshot.cells)||snapshot.cells.length>250000)throw Error('Invalid draft snapshot');
  const next=new Map();
  for(const c of snapshot.cells){
   const k=cellKey(c.x,c.y),b=captured.get(k),a=c.asset,def=a&&entriesById.get(a.assetId),spec=a&&topology.spec(a.assetId),decor=!!def&&a?.assetId?.startsWith('decor:'),structural=a&&(decor||def?.forest||['fence','cliff','ledge','stairs'].includes(spec?.family));
   const recovered=c.recoveryProposal===true&&b?.terrainPreview&&!c.gameplay&&(!Object.hasOwn(c,'terrain')||!!window.CRITTERS_TERRAIN_ART.slot(c.terrain))&&(!a||!!def&&(decor||def.forest||!!spec)&&(!a.boundary||def.forestSolid))&&(!c.objectProposal||objectCheck(b,c.objectProposal,{recovery:true}));
   if(c.recoveryProposal&&!recovered)throw Error('Unrecoverable visual edit at '+k);
   const flowerForest=(b?.editable||b?.flowerForestEligible)&&b.sceneryInspected&&b.asset&&!b.asset.boundary&&['decor:flower-cluster','decor:wildflower-grass','forest:understory:flower-cluster','forest:understory:wildflower-grass'].includes(b.asset.assetId)&&(!a||def?.placeable&&(def.terrain.includes(b.terrain)||def.forest&&['grass','yard','path','road','plaza','stone','sand','snow'].includes(b.terrain))&&(!a.boundary||def.forestSolid));
   const fieldScenery=b?.fieldSceneryEligible&&b.sceneryInspected&&(!b.asset||!b.asset.boundary&&/^(decor:|forest:understory:)/.test(b.asset.assetId)&&looseFieldIds.has(b.asset.assetId.split(':').at(-1)))&&(!a||def?.placeable&&(def.terrain.includes(b.terrain)||def.forest&&['grass','yard'].includes(b.terrain))&&(!a.boundary||def.forestSolid));
   const routeForest=b?.sceneryInspected&&!b.asset&&(b.forestPathEligible||b.editable&&b.routePaintEligible)&&['path','road','plaza','stone'].includes(b.terrain)&&(!a||def?.forest&&def.placeable&&(!a.boundary||def.forestSolid));
   const proposal=c.structuralProposal===true&&b&&(b.terrainPreview&&(!a||def?.placeable&&!def.building)||recovered||flowerForest||fieldScenery||routeForest||(b.structuralSource?(!a||structural&&(b.asset?.boundary?!!a.boundary&&!!def?.forestSolid:b.asset?.assetId?.startsWith('decor:')?decor:!!spec&&spec.family===topology.spec(b.asset?.assetId)?.family)):b.editable&&!b.asset&&!b.routePaintEligible&&(!a||structural&&(decor||def?.placeable&&def.terrain.includes(b.terrain)&&(!def.forest||b.forestEligible||b.map!=='region'&&b.sceneryInspected)))));if(c.structuralProposal&&!proposal)throw Error('Invalid structural proposal');if(!b||(Object.hasOwn(c,'asset')&&!recovered&&!proposal&&!b.editable&&!(b.forestEditable&&c.asset?.boundary&&entriesById.get(c.asset.assetId)?.forestSolid))||(Object.hasOwn(c,'terrain')&&!b.terrainEditable&&!(c.terrainProposal===true&&b.terrainPreview))||b.map!==c.map||b.localX!==c.localX||b.localY!==c.localY||next.has(k))throw Error('Draft targets protected or stale coordinates');
   if(Object.hasOwn(c,'terrain')&&!(c.terrainProposal===true?window.CRITTERS_TERRAIN_ART.slot(c.terrain):safeGround.includes(c.terrain)))throw Error('Unsupported terrain');
   if(c.terrainProposal&&(!b.terrainPreview||!Object.hasOwn(c,'terrain')))throw Error('Invalid terrain proposal');
   if(c.objectProposal&&!objectCheck(b,c.objectProposal,{recovery:!!recovered}))throw Error('Invalid object proposal at '+k);
   if(c.asset&&(!proposal&&(!entriesById.get(c.asset.assetId)?.placeable||def?.reviewOnly)||!recovered&&!proposal&&b.routePaintEligible&&!c.asset.assetId.startsWith('decor:')))throw Error('Unsupported asset');
   if(c.stack&&(!Array.isArray(c.stack)||c.stack.length>32||c.stack.some(a=>!entriesById.get(a.assetId)?.placeable||entriesById.get(a.assetId)?.building)))throw Error('Invalid stacked artwork');if(c.gameplay&&!gameplayCheck({...b,terrain:c.terrain??b.terrain},c.gameplay,Object.hasOwn(c,'asset')?c.asset:b.asset))throw Error('Invalid gameplay record');
   if(c.asset?.boundary&&!entriesById.get(c.asset.assetId)?.forestSolid)throw Error('Boundary needs solid woodland art');
   next.set(k,clone(c));
  }
  buildingTools.reservationConflict([...next.values()],gameplayFootprint);
  const reserved=new Set(),anchors=new Map([...next.values()].map(c=>[cellKey(c.x,c.y),c]));for(const c of newBuildings(next))for(const p of buildingTools.footprint(c.x,c.y,c.objectProposal.w,c.objectProposal.h,1)){const k=cellKey(p.x,p.y);if(reserved.has(k)||anchors.has(k)&&anchors.get(k)!==c)throw Error('New building overlaps another draft edit');reserved.add(k);}
  const gates=gateList(next);for(const g of gates.filter(g=>g.edited)){if(gates.some(o=>o.id!==g.id&&o.map===g.map&&Math.floor(o.x/g.span)===Math.floor(g.x/g.span)&&Math.floor(o.y/g.span)===Math.floor(g.y/g.span)))throw Error('Checkpoint overlaps an existing gate');}
  topology.validateBridgeGroups([...next.values()].flatMap(c=>[c,...topology.CARD.map(([dx,dy])=>({x:c.x+dx,y:c.y+dy}))]),(x,y)=>{const q=next.get(cellKey(x,y));return q&&Object.hasOwn(q,'asset')?topology.spec(q.asset?.assetId):nativeStructure(x,y)});
  draft.clear();draftChunks.clear();objectEdits.clear();npcMoves.clear();for(const [k,v] of next){draft.set(k,v);if(v.objectProposal)objectEdits.set(v.objectProposal.id,v.objectProposal);if(v.gameplay?.entity?.kind==='npc')npcMoves.set(v.gameplay.entity.id,v);const ck=cellKey(Math.floor(v.x/32),Math.floor(v.y/32));let chunk=draftChunks.get(ck);if(!chunk)draftChunks.set(ck,chunk=[]);chunk.push(v)}
  newBuildingCache=[...next.values()].filter(c=>c.objectProposal?.action==='building-add');renderRevision++;
  renderRuntime.groundLayer=null;
 }
 function* visibleDraft(x,y,w,h){if(!draft.size)return;for(let cy=Math.floor(y/32);cy<=Math.floor((y+h)/32);cy++)for(let cx=Math.floor(x/32);cx<=Math.floor((x+w)/32);cx++)yield* draftChunks.get(cellKey(cx,cy))||[]}
 function habitatCompilePlan(cells){
  const ops=[];
  for(const c of cells){const b=captured.get(cellKey(c.x,c.y));if(!b)continue;
   const after=c.terrain??b.terrain,waterChange=after!==b.terrain&&(after==='water'||b.terrain==='water'),encounter=c.gameplay?.encounter;
   if(!waterChange&&encounter===undefined)continue;
   if(!b.encounterEligible&&!waterChange||waterChange&&!b.waterEditable||Object.hasOwn(c,'asset')||b.asset||c.objectProposal||c.gameplay&&Object.keys(c.gameplay).some(k=>k!=='encounter')||c.recoveryProposal)throw Error('Habitat candidate requires clean, inspected cells at '+c.x+','+c.y);
   if(c.terrain&&c.terrain!==b.terrain&&!waterChange)throw Error('Separate incompatible terrain edits first');
   if(encounter!==undefined&&!gameplayCheck({...b,terrain:after},c.gameplay,null))throw Error('Invalid habitat at '+c.x+','+c.y);
   ops.push({map:c.map,x:c.localX,y:c.localY,before:b.terrain,after,encounter:encounter??null});
  }
  if(!ops.length)throw Error('No water or habitat edits');
  return {format:'critters-native-habitat-plan',version:1,operations:ops};
 }
 function drawDraft(ox,oy,vw,vh,still,night,layers,depth){
  if(layers?.buildings!==false)for(const c of newBuildings()){const p=c.objectProposal,x=c.x*S-ox,y=c.y*S-oy,w=p.w*S,h=p.h*S;if(x+w<0||y+h<0||x>vw||y>vh)continue;const v=newBuildingRoom(c),door={x:x+Math.floor(p.w/2)*S,y:y+(p.h-1)*S,frame:0};depth.push({y:c.y+p.h,draw:()=>drawHoshinoFacade({...v.building,sourceMap:c.map},x,y,w,h,door)});}
  if(layers?.scenery===false)return;
  const b=window.CRITTERS_DECOR_BENCHMARK;
  b.beginMotionFrame(ox,oy,still?0:performance.now(),still,night);
  for(const c of visibleDraft(ox/S-2,oy/S-2,vw/S+4,vh/S+4)){
   for(const item of [c.asset,...(c.stack||[])]){if(!item)continue;const cell={...c,asset:item};const x=c.x*S-ox,y=c.y*S-oy;if(x<-S||y<-S||x>vw+S||y>vh+S)continue;
   const woodland=entriesById.get(cell.asset.assetId);
   if(woodland?.forest){
    const art=window.CRITTERS_ENVIRONMENT_ART,natural=window.CRITTERS_NATURAL_ART,seed=window.CrittersForest.hash(c.x,c.y,17);
    const base=captured.get(cellKey(c.x,c.y)),biome=base?.biome||'grass';
    if(woodland.forestKind==='tree'){
     const original=base?.forestPlan,plan={tree:true,theme:woodland.theme,width:Math.min(original?.width||88,woodland.small?54:80+seed%8),height:Math.min(original?.height||108,woodland.small?70:98+seed%10),dx:original?.dx??seed%7-3,seed};
     if(uploadedArt(woodland.art)){art.drawTreeShadow(ctx,uploadedArt,plan,x,y,town,biome);depth.push({y:c.y+1,draw:()=>art.drawTree(ctx,uploadedArt,plan,x,y,town)});}
    }else{
     const id=woodland.naturalId==='leafy-shrub'&&biome==='snow'?'snow-shrub':woodland.naturalId;
     depth.push({y:c.y+1,draw:()=>natural.draw(ctx,uploadedArt,id,x,y,{w:30,h:cell.asset.boundary?27:20,foot:31})});
    }
    continue;
   }
   const a=topology.spec(cell.asset.assetId);
   if(!a){const draw=()=>b.draw(ctx,cell.asset.assetId.slice(6),x,y,S,cell.asset.w||25,cell.asset.h||17);if(woodland?.solid||(woodland?.id?.startsWith('decor:homestead-')?homesteadArt.asset(woodland.id.slice(6))?.depth:c.structuralProposal&&(cell.asset.h||0)>24))depth.push({y:c.y+1,draw});else draw();continue;}
   const mask=topology.maskAt(c.x,c.y,a,structureAt),joins=topology.joinArray(mask);
   if(a.family==='bridge'||a.family==='seawall')continue;
   if(a.family==='fence'){depth.push({y:c.y+1,draw:()=>fences.draw(ctx,x,y,S,a.style,mask,a.gate)});continue;}
   const biome=c.terrain||captured.get(cellKey(c.x,c.y))?.terrain||'grass';
   if(a.family==='pond'){ctx.fillStyle='#468fb2';ctx.fillRect(x,y,S,S);drawHoshinoWaterRipples(c.x,c.y,x,y,performance.now(),still);continue;}
   if(a.family==='raised'){drawHoshinoElevation({kind:'high',level:a.level},null,false,x,y);continue;}
   drawHoshinoCliffSprites(a.family,a.direction,x,y,joins,biome);
   // Direction and elevation are semantic draft records, not live movement changes.
 
  }}
 }
 // Native asset source registry, retaining the original catalog's provenance.
 const productionEntries=[];
 const entry=(id,label,category,art,extra={})=>productionEntries.push({id,label,category,art,status:'native-source',...extra});
 const town=window.CRITTERS_TOWN_ART,terrainArt=window.CRITTERS_TERRAIN_ART,fences=window.HoshinoFences;
 for(const [theme] of Object.entries(town.themes))for(const role of ['home','shop','center','landmark','tree','doors','civic']){
  const art=town.asset(theme,role);if(art&&role!=='doors')entry('town:'+theme+':'+role,theme+' '+role,role==='tree'?'Forest':'Buildings',art,{theme,role,building:role!=='tree',placeable:role!=='tree',footprint:role==='tree'?null:{w:6,h:5}});
 }
 for(const theme of Object.keys(town.themes))for(const role of ['home','shop','center','lab','gym','civic','rear'])entry('door:'+theme+':'+role,theme+' '+role+' door','Doors','assets/hoshino-town-art/v2/exterior-doors.svg',{theme,role,door:true,animated:true});
 for(const theme of Object.keys(town.themes))for(const small of [false,true])entry('forest:tree:'+theme+(small?':small':''),theme+(small?' small tree':' tree'),'Forest brush',town.asset(theme,'tree'),{theme,small,forest:true,forestKind:'tree',forestSolid:true,placeable:true,terrain:['grass','yard'],footprint:{w:1,h:1}});
 for(const id of ['leafy-shrub','snow-shrub','fern-cluster','wildflower-grass','flower-cluster','moss-rock','cattails']){
  const a=window.CRITTERS_NATURAL_ART.source(id);if(a)entry('forest:understory:'+id,id.replace(/-/g,' '),'Forest brush',a.path,{rect:a.rect,naturalId:id,forest:true,forestKind:'understory',forestSolid:['leafy-shrub','snow-shrub'].includes(id),placeable:true,terrain:['grass','yard'],footprint:{w:1,h:1}});
 }
 for(const id of window.CRITTERS_WATERFRONT_ART.SEAWALL_IDS){const s=window.CRITTERS_WATERFRONT_ART.seawallSlot(topology.seawallSpec(id));entry(id,id.slice(14).replaceAll(':',' '),'Concrete seawalls',window.CRITTERS_WATERFRONT_ART.SEAWALL_ATLAS,{rect:[s.x,s.y,64,64],placeable:true,construction:true,terrain:topology.WALL_LAND,footprint:{w:1,h:1}});}
 for(const width of [3,5])for(const axis of ['ew','ns'])for(let lane=0;lane<width;lane++)for(const part of ['start','mid-a','mid-b','mid-c','end']){const id='build:bridge:'+width+':'+axis+':'+lane+':'+part,s=window.CRITTERS_WATERFRONT_ART.modularSlot(topology.bridgeSpec(id));entry(id,width+'-wide bridge '+axis+' '+lane+' '+part,'Bridge modules',window.CRITTERS_WATERFRONT_ART.MODULAR_ATLAS,{rect:[s.x,s.y,64,64],placeable:true,construction:true,terrain:[...safeGround,'water','sand','beach','snow','desert'],footprint:{w:1,h:1}});}
 for(const kind of new Set([...terrainArt.MATERIALS,'yard','stone','bridge','beach'])){const p=terrainArt.slot(kind);entry('terrain:'+kind,kind==='bridge'?'Bridge deck (land or water)':kind.replace(/-/g,' '),'Terrain',kind==='bridge'?window.CRITTERS_WATERFRONT_ART.ATLAS:terrainArt.atlasFor(kind),{rect:kind==='bridge'?[0,0,32,32]:[p.x,p.y,terrainArt.SIZE,terrainArt.SIZE]});}
 for(const [style,art] of Object.entries(fences.STYLES)){
  for(const [mask,name] of Object.entries(fences.MASKS))entry('fence:'+style+':'+mask,style+' '+name,'Fences',art,{fenceStyle:style,mask:Number(mask)});
  entry('fence:'+style+':0',style+' isolated post','Fences',art,{fenceStyle:style,mask:0});
  for(const gate of fences.GATES)entry('fence:'+style+':'+gate,style+' '+gate,'Fences',art,{fenceStyle:style,mask:0,gate});
 }
 for(const [style,art] of Object.entries(fences.STYLES)){
  entry('build:fence:'+style,style+' auto-connect fence','Construction',art,{fenceStyle:style,mask:10,placeable:true,terrain:[...safeGround,'bridge'],footprint:{w:1,h:1},construction:true});
  for(const gate of fences.GATES){const [axis,state]=gate.split('-');entry('build:fence:'+style+':gate:'+axis+':'+state,style+' '+gate+' gate','Construction',art,{fenceStyle:style,mask:0,gate,placeable:true,terrain:safeGround,footprint:{w:1,h:1},construction:true})}
 }
 {const p=terrainArt.slot('water');entry('build:pond','Decorative pond (regional, blocked)','Construction',terrainArt.ATLAS,{construction:true,placeable:true,terrain:['grass'],footprint:{w:1,h:1},rect:[p.x,p.y,terrainArt.SIZE,terrainArt.SIZE]});}
 for(const level of [1,2,3]){const p=terrainArt.slot('grass');entry('build:raised:'+level,'Raised ground level '+level,'Construction',terrainArt.ATLAS,{construction:true,placeable:true,terrain:['grass','yard'],footprint:{w:1,h:1},rect:[p.x,p.y,terrainArt.SIZE,terrainArt.SIZE],level});}
 for(const family of ['cliff','ledge','stairs'])for(const direction of topology.DIRS)for(const level of [1,2,3])entry('build:'+family+':'+direction+':'+level,(family==='ledge'?'One-way jump ledge '+({N:'North ↑',E:'East →',S:'South ↓',W:'West ←'})[direction]:family+' '+direction)+' level '+level,family==='ledge'?'Jump ledges':'Construction','assets/hoshino-cliff-art/v1/cliff-atlas.webp',{construction:true,placeable:true,terrain:safeGround,footprint:{w:1,h:1},elevationFamily:family,direction,level});
 entry('cliff:atlas','Cliffs, ledges and stairs atlas','Elevation','assets/hoshino-cliff-art/v1/cliff-atlas.webp',{atlas:true});
 entry('cave:atlas','Natural cave entrances','Elevation','assets/hoshino-cave-art/v1/cave-entrances.webp',{atlas:true});
 entry('waterfront:atlas','Bridge, bank and reef atlas','Water',window.CRITTERS_WATERFRONT_ART.ATLAS,{atlas:true});
 for(const [col,name] of ['Horizontal bridge','Vertical bridge','Bridge junction'].entries())entry('waterfront:bridge:'+col,name,'Water',window.CRITTERS_WATERFRONT_ART.ATLAS,{rect:[col*32,0,32,32]});
 for(const [row,name] of [[2,'Grass'],[3,'Sand'],[4,'Rock'],[5,'Snow'],[6,'Stone']])for(const [col,variant] of ['Edge A','Edge B','Corner'].entries())entry('waterfront:bank:'+row+':'+col,name+' bank '+variant,'Water',window.CRITTERS_WATERFRONT_ART.ATLAS,{rect:[col*32,row*32,32,32]});
 for(const [col,name] of ['Reef A','Reef B','Reef edge','Reef corner'].entries())entry('waterfront:reef:'+col,name,'Water',window.CRITTERS_WATERFRONT_ART.ATLAS,{rect:[col*32,224,32,32]});
 entry('waterfront:waterfall','Waterfall','Water',window.CRITTERS_WATERFRONT_ART.ATLAS,{animated:true,waterfall:true});
 entry('mechanism:atlas','Interactive mechanisms atlas','Interactive',window.CRITTERS_INTERACTIVE_ART.ATLAS,{atlas:true});
 for(const [name,row] of Object.entries(window.CRITTERS_INTERACTIVE_ART.ROWS))entry('mechanism:'+name,name+' mechanism','Interactive',window.CRITTERS_INTERACTIVE_ART.ATLAS,{rect:[0,row*32,32,32],mechanismState:true,animated:false});
 entry('interactive:chest','Chest opening preview','Interactive','assets/hoshino-decoration/v1/atlas.png',{chest:true,animated:true});
 for(const biome of ['green','cold','dry'])entry('grass:'+biome,biome+' tall encounter grass','Vegetation','assets/tall-grass-hd/'+biome+'.png',{grass:true,animated:true});
 for(const a of window.CRITTERS_PLAYER_STYLES.CATALOG)entry('player:'+a.id,a.name+' '+a.gender,'Characters',a.src,{player:true,animated:true,status:'reference-only-player'});
 for(const a of window.CRITTERS_NPC_STYLES_HD.catalog.filter(a=>a.named))entry('npc:'+a.id,a.id.replace(/^npc-/,'').replace(/-/g,' '),'NPCs','assets/npc-styles-hd/'+a.id+'.png',{npc:true,animated:true});
 const motion=window.CRITTERS_DECOR_MOTION;
 const catalog=await fetch('assets/hoshino-decoration/catalog.json').then(r=>{if(!r.ok)throw Error('Decoration catalog unavailable');return r.json()});
 const manifests=new Map();
 for(const m of new Set(catalog.entries.map(e=>e.manifest)))manifests.set(m,await fetch('assets/hoshino-decoration/'+m).then(r=>{if(!r.ok)throw Error('Decoration manifest unavailable: '+m);return r.json()}));
 for(const e of catalog.entries){
  if(e.status?.includes('excluded')||e.id==='white-fence')continue;
  const sprite=manifests.get(e.manifest)?.sprites?.[e.id];if(!sprite?.rect)continue;
  const simple=groundIds.has(e.id),solid=!simple&&!['crop-seedling','crop-ripe','crop-harvested','vegetable-bed','fishing-net','produce-basket','chest-open'].includes(e.id);entry('decor:'+e.id,e.id,'Decorations','assets/hoshino-decoration/'+e.atlas,{rect:sprite.rect,decorId:e.id,role:e.role,status:e.status,animated:!!motion.kinds[e.id],anchor:sprite.foot_anchor,reviewOnly:!simple,placeable:true,solid,terrain:simple?safeGround:['grass','yard'],footprint:{w:1,h:1}});
 }
 for(const a of homesteadArt?.assets||[]){
  const stage=a.id.match(/farmhouse-stage-(\d)$/),label=stage?'Farmhouse '+stage[1]+' · '+homesteadArt.milestones[Number(stage[1])].name:a.id.replace(/^homestead-(construction-|farm-)?/,'').replace(/-/g,' ');
  entry('decor:'+a.id,label,a.category,a.art,{status:a.editorScenery?'visual-proposal':'native-source',placeable:!!(a.placeable||a.editorScenery),reviewOnly:true,solid:!!a.depth&&!a.id.includes('-seedling')&&!a.id.includes('-shrub-'),terrain:['grass','yard','path','road','stone','wood'],footprint:{w:1,h:1},visualSize:{w:a.w,h:a.h},role:stage?'construction stage '+stage[1]:undefined});
 }
 for(const id of ['rice','cave-crystal']){const a=window.CRITTERS_NATURAL_ART.source(id);if(a)entry('natural:'+id,id.replace(/-/g,' '),'Vegetation',a.path,{rect:a.rect,status:'native-reference'});}
 const oldAnimated=new Map(registry.legacyAnimations.filter(a=>a.frames?.length).map(a=>[a.frames[0],a]));
 const animationFrames=new Set(registry.legacyAnimations.flatMap(a=>(a.frames||[]).slice(1)));
 const knownPaths=new Set(productionEntries.map(a=>a.art));
 function inventoryCategory(art){
  if(art.includes('/residential-furniture/'))return 'Inventory · residential furniture';
  if(art.includes('/outdoor-scenery/'))return 'Inventory · outdoor scenery';
  if(art.includes('/critter-center/'))return 'Inventory · center';
  if(art.includes('/critter-shop/'))return 'Inventory · shop';
  if(art.includes('/grass-gym/'))return 'Inventory · gym';
  if(art.includes('/laboratory/'))return 'Inventory · laboratory';
  if(art.includes('/interactive-animated/'))return 'Inventory · animated';
  if(art.includes('/editor-terrain/'))return 'Inventory · terrain';
  return 'Inventory · miscellaneous';
 }
 for(const art of new Set([...registry.legacyPaths,...oldAnimated.keys()])){
  if(knownPaths.has(art)||animationFrames.has(art)&&!oldAnimated.has(art))continue;
  const a=oldAnimated.get(art);
  productionEntries.push({id:'inventory:'+art,label:a?.label||art.split('/').pop().replace(/\.[^.]+$/,'').replace(/[-_]/g,' '),category:inventoryCategory(art),art,status:'unreviewed-inventory',inventory:true,animated:!!a,animation:a||null});
 }
 const previewImages=new Map(),motionCache=new Map();
 function previewImage(path){
  if(!previewImages.has(path)){
   if(previewImages.size>=160)previewImages.delete(previewImages.keys().next().value);
   const im=new Image();im.src=path;previewImages.set(path,im);
  }
  const im=previewImages.get(path);previewImages.delete(path);previewImages.set(path,im);return im.complete&&im.naturalWidth?im:null;
 }
 const entriesById=new Map(productionEntries.map(e=>[e.id,e]));
 function paintPreview(id,target,now,still=false){
  const e=entriesById.get(id);if(!e)return false;
  const c=target.getContext('2d'),w=target.width,h=target.height;c.clearRect(0,0,w,h);c.imageSmoothingEnabled=false;
  if(e.fenceStyle)return fences.draw(c,(w-48)/2,(h-48)/2,48,e.fenceStyle,e.mask,e.gate||null);
  if(e.id.startsWith('terrain:')&&e.id!=='terrain:bridge'){const kind=e.id.slice(8),im=previewImage(terrainArt.atlasFor(kind));if(!im)return false;const sw=terrainArt.SIZE/2,s=terrainArt.slot(kind);c.drawImage(im,s.x,s.y,sw,sw,4,4,w-8,h-8);return true;}
  const a=e.animation,im=previewImage(a?a.frames[editorAnimationFrame(a,now,0,true,false,null,still)]:e.art);
  if(!im)return false;
  if(e.chest)return window.CRITTERS_INTERACTIVE_ART.chest(c,previewImage,(w-32)/2,(h-32)/2,still?0:[0,0,1,2,3,3,2,1][Math.floor(now/90)%8]);
  if(e.waterfall)return window.CRITTERS_WATERFRONT_ART.drawWaterfall(c,im,(w-32)/2,(h-32)/2,0,now,still);
  let r=e.rect||[0,0,im.naturalWidth,im.naturalHeight];
  if(e.elevationFamily){const f=hoshinoCliffFrame('grass',e.elevationFamily==='cliff'?'face':e.elevationFamily);r=[f.sx,f.sy,f.sw,f.sh];}
  if(e.grass){const sway=still?0:[0,-1,0,1][Math.floor(now/180)%4],f=hoshinoGrassSpriteFrame(0,0,false,null,sway);r=[f.sx,f.sy,f.sw,f.sh];}
  if(e.npc){const f=window.CRITTERS_NPC_STYLES_HD.frameRect('down',still?0:1+Math.floor(now/120)%4);r=[f.sx,f.sy,f.sw,f.sh];}
  if(e.player){const f=window.CRITTERS_PLAYER_STYLES.frameRect('down',still?'idle':'walk',Math.floor(now/120)%4,true);r=[f.sx,f.sy,f.sw,f.sh];}
  if(e.door){const f=town.doorAtlasFrame(e.theme,e.role,still?0:[0,0,1,2,3,3,2,1][Math.floor(now/90)%8]);r=[f.x,f.y,f.w,f.h];}
  let source=im;
  if(e.decorId&&e.animated){const phase=motion.pose(e.decorId,2,3,now,still,false),frame=motion.sourceFrame(window,motionCache,e.decorId,im,r,phase);if(frame){source=frame;r=[0,0,frame.width,frame.height];}}
  const scale=Math.min((w-8)/r[2],(h-8)/r[3],3),dw=Math.max(1,Math.round(r[2]*scale)),dh=Math.max(1,Math.round(r[3]*scale));
  c.save();c.translate(w/2,h/2);if(e.elevationFamily&&e.elevationFamily!=='cliff')c.rotate(({S:0,W:Math.PI/2,N:Math.PI,E:-Math.PI/2})[e.direction]||0);if(a?.kind==='sway'&&!still)c.rotate(Math.sin(now/400)*.035);
  c.drawImage(source,...r,-dw/2,-dh/2,dw,dh);c.restore();return true;
 }
 // Offline recovery probes use only a conservative initial capability profile.
 // Never transition maps, invoke story events or touch the adventure save.
 function saveRecoveryReachable(p){
  const cap=initialCap,session=()=>{const n=window.CRITTERS_HOSHINO_NAVIGATION.create(blueprint,terrain,settlements,p,{surface});n.setActorProvider(map=>population.actors(map));return n};
  const start=session();if(!p||typeof p.map!=='string'||!Number.isInteger(p.x)||!Number.isInteger(p.y)||!start.valid(p,cap))throw Error('Saved position requires manual review or additional traversal capabilities');
  const queue=[{p:{map:p.map,x:p.x,y:p.y},d:0}],seen=new Set([p.x+','+p.y]);
  for(let i=0;i<queue.length;i++){const a=queue[i];if(a.d===4)continue;for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]){const n=session();if(!n.restore(a.p,cap)||!n.step(dx,dy,cap))continue;const q=n.position(),k=q.x+','+q.y;if(q.map!==p.map||Math.abs(q.x-a.p.x)+Math.abs(q.y-a.p.y)!==1||seen.has(k))continue;seen.add(k);queue.push({p:{map:q.map,x:q.x,y:q.y},d:a.d+1})}}
  return clone(queue.map(a=>a.p));
 }
 function saveRecoveryAccepted(points){
  if(!Array.isArray(points)||points.length>81)throw Error('Invalid recovery probe');
  return points.map(p=>{const n=window.CRITTERS_HOSHINO_NAVIGATION.create(blueprint,terrain,settlements,p,{surface});n.setActorProvider(map=>population.actors(map));return !!(n.valid(p,initialCap)&&n.restore(p,initialCap)&&n.position().map===p.map&&n.position().x===p.x&&n.position().y===p.y)})
 }
 // A bounded, deterministic set of raw native dry-grass fixture probes.
 // Actual renderer capture still certifies that each tile contains no scenery.
 function regionalAuditSeeds(mode='grass'){
  const r=blueprint.region,markers=new Set([...(r.places||[]),...(r.gates||[]),...(r.interactive||[]),...(r.npcs||[]),...(r.npcs||[]).flatMap(n=>n.patrol||[])].map(p=>p.x+','+p.y)),ends=nav.endpoints('region'),out=[],blocks=new Set();
  const safe=t=>t&&!t.bridge&&!t.waterRoute&&!t.naturalBorder&&!t.restriction&&!t.cutter&&!t.elevationKind&&!t.level&&!t.ledgeDirection&&!t.landGrass&&!t.connectorIds?.length&&!t.settlementBoundaryTheme&&(mode==='path'?t.overlay==='path'&&t.path&&t.terrain!=='water':t.terrain==='grass'&&!t.overlay&&!t.path&&!t.encounter&&!t.encounterConfig);
  let sampled=0;
  for(let cy=0;cy<r.h;cy++)for(let cx=0;cx<r.w;cx++){
   const c=terrain.cell(cx,cy);if(!c||(mode==='path'?!c.path||c.terrain==='water':c.terrain!=='grass'||c.encounter||c.encounterConfig)||c.restriction||c.cutter||c.bridge||c.waterRoute||c.level||c.elevationKind||c.zone>0||markers.has(cx+','+cy))continue;
   for(const [lx,ly] of (mode==='path'?[[12,12],[12,8],[12,16],[8,12],[16,12],[5,12],[19,12],[12,5],[12,19],[8,8],[16,8],[8,16],[16,16]]:[[8,8],[16,8],[8,16],[16,16],[12,12]])){
    const x=cx*terrain.cellSize+lx,y=cy*terrain.cellSize+ly,k=Math.floor(x/16)+','+Math.floor(y/16);
    if(blocks.has(k))continue;if(++sampled>12000)return clone(out);
    const raw=surface.sample(x,y);if(raw?.position.map!=='region'||!safe(raw.tile)||!nav.valid(raw.position,initialCap)||ends.some(e=>Math.abs(e.x-x)<=3&&Math.abs(e.y-y)<=4))continue;
    let protectedBuffer=false;for(let dy=-3;dy<=3&&!protectedBuffer;dy++)for(let dx=-2;dx<=2;dx++){const n=surface.sample(x+dx,y+dy);if(n?.position.map!=='region'||!n.tile||n.tile.connectorIds?.length||n.tile.ledgeDirection||n.tile.settlementBoundaryTheme){protectedBuffer=true;break}}
    if(protectedBuffer)continue;
    blocks.add(k);out.push({x,y});if(out.length>=96)return clone(out);
   }
  }
  return clone(out);
 }

 // Verify a staged immutable batch against the actual loaded runtime, including
 // identities captured through the native renderer and gameplay state.
 async function verifyPublishedBatch(batch){
  if(draft.size)throw Error('Clear draft before verifying a published batch');
  const W=window.CRITTERS_WORLD_EDITS,loaded=blueprint.worldEdits;
  W.validateBatch(batch,batch.id);
  if(!W.same(loaded.history.at(-1),batch))throw Error('Candidate did not load the exact requested batch');
  const caps=window.CrittersWorldAudit.capabilitySamples(),full=caps.at(-1).cap,dry={...full,waterCritter:false,saddle:false};
  const coordinate=r=>{const raw=surface.sample(r.x,r.y),p=raw?.position;if(!p||p.map!==r.map||p.x!==r.localX||p.y!==r.localY)throw Error('Published projection mismatch '+W.key(r.map,r.localX,r.localY));return {raw,p,m:p.map==='region'?null:nav.mapDetail(p.map),k:p.x+','+p.y}};
  const fail=(message,r)=>{throw Error(message+' '+W.key(r.map,r.localX,r.localY))};
  const vis=raw=>hoshinoVisualKind(hoshinoProjectedVisualTile(context,raw));
  const checks={scenery:0,terrain:0,encounters:0,construction:0,objects:0,rules:0,layered:0,entrances:0,...(batch.buildings?.length?{buildings:0}:{})};
  const inspect=[...batch.scenery,...(batch.construction||[])].map(r=>({x:r.x,y:r.y,asset:null}));
  if(inspect.length)await prepareDraft(inspect);
  for(const r of batch.scenery){
   const {p}=coordinate(r),b=editCell(r.x,r.y);
   if(!b?.sceneryInspected||b.groundSource!=='published-scenery'||!W.same(b.asset??null,r.after))fail('Rendered scenery identity/tombstone mismatch',r);
   if(W.forestSpec(r.after?.assetId)&&r.after.boundary&&nav.valid(p,full))fail('Forest collision mismatch',r);
   if(!r.after?.boundary&&W.forestSpec(r.before?.assetId)&&r.before.boundary&&!nav.valid(p,full))fail('Forest erasure did not open ground',r);
   checks.scenery++;
  }
  function checkTerrain(r,after){
   const {raw,p}=coordinate(r);if(vis(raw)!==after)fail('Native terrain differs',r);
   if(after==='water'&&(nav.valid(p,dry)||!nav.valid(p,full)))fail('Native water capability mismatch',r);
   if(['forest','rock','mountain','volcanic','wall','cavewall'].includes(after)&&nav.valid(p,full))fail('Native blocked terrain mismatch',r);
  }
  function checkHabitat(r){
   const {raw,p,m,k}=coordinate(r),cfg=p.map==='region'?raw.tile.encounterConfig:m.encounterConfig?.[k],kind=hoshinoHabitatRule(raw.tile,m,p.x,p.y);
   if(kind!==(r.after?.kind||null)||r.after&&!W.same(cfg,r.after.config))fail('Native encounter profile mismatch',r);
   if(r.after?.kind==='water'&&!W.same(W.aquaticTarget(raw,m,hoshinoHabitatRule)?.config,r.after.config))fail('Native fishing profile mismatch',r);
  }
  for(const r of batch.terrain||[]){checkTerrain(r,r.after);checks.terrain++}
  for(const r of batch.encounters||[]){checkHabitat(r);checks.encounters++}
  for(const r of batch.layered||[]){checkTerrain(r,r.afterTerrain);checkHabitat(r);checks.layered++}
  for(const r of batch.construction||[]){
   const {raw,p,m,k}=coordinate(r),a=p.map==='region'?raw.tile.worldEditConstruction:m.editorWorldConstruction?.[k];
   if(!W.same(a?.asset??null,r.after)||r.after&&!W.same(editCell(r.x,r.y)?.asset,r.after)||nav.valid(p,full)===!!W.constructionSpec(r.after?.assetId)?.blocking)fail('Native construction identity/collision mismatch',r);
   checks.construction++;
  }
  for(const r of batch.objects||[]){
   coordinate(r);const m=nav.mapDetail(r.map),list=r.kind==='npc'?m.npcs:m.interactive,a=list.find(o=>o.id===r.sourceId)||null;
   if(!W.same(a,r.after))fail('Native object record mismatch',r);
   const live=(r.kind==='npc'?population.actors(r.map):population.props(r.map)).find(o=>o.id===r.sourceId);
   if(r.after?(!live||live.x!==r.after.x||live.y!==r.after.y):!!live)fail('Native population mismatch',r);checks.objects++;
  }
  for(const r of batch.rules||[]){
   const {p,m}=coordinate(r);
   if(r.kind==='block'){if(caps.some(({cap})=>nav.valid(p,cap)))fail('Native block mismatch',r)}
   else{
    if(r.map==='region'){W.verifyRegionalGateRecord(r,{terrain,surface,blueprint},caps.map(({cap})=>cap));checks.rules++;continue}
    const actual=m.gates.find(g=>g.id===r.id)||null;if(!W.same(actual,r.after))fail('Native gate identity mismatch',r);
    if(actual)for(const {cap} of caps)if(!!nav.valid({map:r.map,x:actual.x,y:actual.y},cap)!==!!terrain.meets(actual.requirement,cap))fail('Native gate capability mismatch',r);
   }checks.rules++;
  }
  for(const r of batch.entrances||[]){coordinate(r);verifyCompiledEntrances([{...r,gameplay:{entity:{kind:'entrance',id:r.source.id+':a'}}}]);const old={map:r.map,x:r.source.x,y:r.source.y},session=window.CRITTERS_HOSHINO_NAVIGATION.create(blueprint,terrain,settlements,old,{surface});session.setActorProvider(map=>population.actors(map));if(!W.recoverEntrance(session,old,initialCap))fail('Old doorway save recovery failed',r);checks.entrances++}
  for(const r of batch.buildings||[]){coordinate(r);const session=window.CRITTERS_HOSHINO_NAVIGATION.create(blueprint,terrain,settlements,{map:'region',x:0,y:0},{surface});session.setActorProvider(map=>population.actors(map));buildingTools.verifyBuilding(r,session,caps.map(({cap})=>cap));checks.buildings++;}
  return clone({batchId:batch.id,checks,capabilityProfiles:caps.length,records:Object.values(checks).reduce((a,b)=>a+b,0)});
 }

 function auditNativeWorld({excludeEditorGates=false}={}){
  if(draft.size)throw Error('Clear draft before auditing native world');
  const createSession=()=>{const n=window.CRITTERS_HOSHINO_NAVIGATION.create(blueprint,terrain,settlements,{map:'region',x:0,y:0},{surface});n.setActorProvider(map=>population.actors(map));return n};
  // Include authored requirements, coarse routes and portal records rather than
  // serializing millions of generated regional tile samples.
  const r=blueprint.region,region=clone({w:r.w,h:r.h,routes:r.routes,places:r.places,gates:r.gates,portalLinks:r.portalLinks,cutterZones:r.cutterZones,connections:layout.connections(),seamLanes:surface.seamLanes()});
  return window.CrittersWorldAudit.capture({nav,surface,maps,createSession,graph:editorAuditGraph,graphTopology:topology,seams:auditSeams(),region,excludeEditorGates});
 }
 return Object.freeze({
  renderRevision:()=>renderRevision,chestItems:()=>clone(native.chestItems),chestRecords:()=>clone(native.chests?.records||[]),chestTarget,chestSet,validateStageExport,setConstructionPreview,progressiveHome,advancedSet,advancedCollision,advancedNPC,advancedRoster,advancedSetBadgePreview,advancedActor,advancedReport,advancedValid,auditNativeWorld,verifyPublishedBatch,regionalAuditSeeds,saveRecoveryReachable,saveRecoveryAccepted,
  metadata:()=>clone({draftCapacity:250000,editorBuild:'release-review-13',width:terrain.width,height:terrain.height,cellSize:terrain.cellSize,tilePixels:S,charts:chartList,maps,connectors:layout.connections().length,seams:surface.seamLanes().length}),
  overview:()=>{const result=[];for(let y=0;y<blueprint.region.h;y++)for(let x=0;x<blueprint.region.w;x++){const c=terrain.cell(x,y);result.push(c?.terrain||blueprint.region.terrain[y*blueprint.region.w+x])}return clone({w:blueprint.region.w,h:blueprint.region.h,tiles:result})},
  interiorAt,interiorRooms,interiorSnapshot,interiorReleaseReport,secondMapReleaseReport,renderInterior,entranceCompilePlan,verifyCompiledEntrances,gameplayCompilePlan,verifyCompiledGameplay,forestCompilePlan,verifyCompiledForest,constructionCompilePlan,compiledConstructionAt,verifyCompiledTraversal,assetCompilePlan,regionalCompilePlan,verifyCompiledRegional,terrainCompilePlan,auditSeams,editCell,inspectCell,sceneryEvidence,habitatCompilePlan,prepareDraft,startWalk,stepWalk,stopWalk,walkEntrance,walkEnter,walkRoom,walkNpcAudit,gameplayCheck,gameplayFootprint,objectCheck,newBuildingCheck,objectsAt,gateList,gateRequirements:()=>clone(gateRequirements),gameplayEntities:()=>clone(gameplayEntities),encounterProfiles:()=>clone(encounterProfiles),validateDraft,forestInfo:(x,y)=>clone(forestInfo(x,y)),nativeStructure:(x,y)=>clone(nativeStructure(x,y)),constructionInfo:(x,y)=>clone(constructionInfo(x,y)),setDraft,renderViewport,paintPreview,assetEntries:()=>clone(productionEntries),sample,sampleWindow,collisionWindow,collisionEdgesWindow,detail,entities,project:p=>clone(surface.project(p)),locate:(x,y)=>clone(surface.locate(x,y)),assetRegistry:()=>clone(registry)
 });
})();
