/* Owner-authorized second map: explicit fine-grid edits and linked building relocation. */
(function(root){
'use strict';
const clone=o=>JSON.parse(JSON.stringify(o)),own=(o,k)=>Object.hasOwn(o,k),K=(m,x,y)=>m+':'+x+','+y,CARD=[[0,-1],[1,0],[0,1],[-1,0]];
const expected={cells:42968,operations:43419,asset:23395,terrain:2147,encounter:17869,objects:8};
const originalSha256='6e2e7540060d272d6dd09ce978374853d8358c315cc08785a32f6744c8fe29d7';
const cap={badges:8,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true,waterCritter:true,saddle:true,homesteadOwned:true,paragonRegistered:true,storyFlags:{storyResolved:true},puzzles:{},defeated:{}};
const dry=k=>['grass','yard','path','road','plaza','stone','sand','snow','beach','concrete','asphalt','asphalt-marked','sidewalk','brick','cobblestone','gravel','dirt','sandstone-paving','grass-pavers'].includes(k);
const footprint=b=>Array.from({length:b.w*b.h},(_,i)=>({x:b.x+i%b.w,y:b.y+Math.floor(i/b.w)}));
const overlaps=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
function validate(data){
 if(data?.format!=='critters-second-map-release'||data.version!==1||data.originalSha256!==originalSha256||!Array.isArray(data.cells)||data.cells.length!==expected.cells)throw Error('Invalid second map release');
 const seen=new Set(),counts={cells:0,operations:0,asset:0,terrain:0,encounter:0,objects:0};
 for(const c of data.cells){const k=K(c.map,c.localX,c.localY);if(seen.has(k)||![c.x,c.y,c.localX,c.localY].every(Number.isInteger))throw Error('Duplicate or invalid second map coordinate');seen.add(k);counts.cells++;
  if(own(c,'asset'))counts.asset++;if(own(c,'terrain'))counts.terrain++;if(own(c.gameplay||{},'encounter'))counts.encounter++;if(c.objectProposal)counts.objects++;
 }
 counts.operations=counts.asset+counts.terrain+counts.encounter+counts.objects;
 for(const k of Object.keys(expected))if(counts[k]!==expected[k])throw Error('Second map coverage mismatch: '+k);
 return data;
}
async function loadRelease(d,read,hash){
 const text=await read(d.path);if(text.byteLength!==d.bytes||await hash(text)!==d.sha256)throw Error('Second map release digest mismatch');
 const packed=Uint8Array.from(atob(new TextDecoder().decode(text)),c=>c.charCodeAt(0));
 const raw=new Uint8Array(await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
 return validate(JSON.parse(new TextDecoder().decode(raw)));
}
async function apply(data,ctx,W){
 const playtest=data.format==='critters-owner-map-playtest',map9=playtest&&data.update===9,map10=playtest&&data.update===10,coverage=map10?{cells:50999,asset:44968,terrain:8909,encounter:460,objects:3}:map9?{cells:13544,asset:12453,terrain:1202,encounter:0,objects:9}:{cells:14955,asset:13114,terrain:555,encounter:1473,objects:1};const layered=playtest&&data.update==='layered';if(!playtest)validate(data);else if(!layered&&data.cells.length!==coverage.cells)throw Error('Map playtest cell coverage mismatch');const batchId=layered?'batch-layered-playtest':playtest?'batch-map-update-'+(map10?10:map9?9:8):'batch-second-map';const {blueprint,surface,terrain,settlements,nav,visualKind,habitatRule,town,createNav}=ctx;
 const scenery=new Map(),ground=new Map(),encounters=new Map(),construction=new Map(),objects=new Map(),fences=[],moves=[],warnings=[],buildingChecks=[];
 const counts={cells:0,operations:0,asset:0,terrain:0,encounter:0,objects:0};
 const coord=c=>({x:c.x,y:c.y,map:c.map,localX:c.localX,localY:c.localY});
 const pkey=c=>K(c.map,c.localX,c.localY),lk=c=>c.localX+','+c.localY;
 const seen=new Set();
 const bridgeInputs=data.cells.filter(c=>W.constructionSpec(c.asset?.assetId)?.family==='bridge');if(bridgeInputs.length){const byMap=new Map(bridgeInputs.map(c=>[K(c.map,c.localX,c.localY),W.constructionSpec(c.asset.assetId)]));for(const map of new Set(bridgeInputs.map(c=>c.map)))W.validateBridgeGroups(bridgeInputs.filter(c=>c.map===map).map(c=>({x:c.localX,y:c.localY})),(x,y)=>byMap.get(K(map,x,y)));}
 const prepared=data.cells.map(c=>{if(map10){const k=pkey(c);if(seen.has(k)||![c.x,c.y,c.localX,c.localY].every(Number.isInteger))throw Error('Duplicate or invalid map 10 coordinate '+k);seen.add(k);if(c.stack?.length||c.gameplay&&Object.keys(c.gameplay).some(k=>k!=='encounter')||c.objectProposal&&c.objectProposal.action!=='move')throw Error('Unsupported map 10 operation '+k);}const raw=surface.sample(c.x,c.y),p=raw?.position,m=c.map==='region'?null:blueprint.details[c.map];if(!p||p.map!==c.map||p.x!==c.localX||p.y!==c.localY||c.map!=='region'&&!m)throw Error('Second map coordinate ownership changed '+c.x+','+c.y);return {c,raw,m,material:visualKind(raw)}});
 // Verify seawall shoreline and protected tiles before any source cells are changed.
 for(const {c,raw,m} of prepared){const prior=c.map==='region'?raw.tile?.worldEditConstruction:m?.editorWorldConstruction?.[lk(c)];if(own(c,'asset')&&(W.seawallSpec(c.asset?.assetId)||prior?.family==='seawall')){if(c.terrain||c.stack?.length||c.gameplay||c.objectProposal)throw Error('Publish seawall geometry separately from combined terrain or gameplay changes');W.constructionRecord(c,c.asset,ctx);}}
 // Resolve profiles and building links before any source cells are changed.
 const profiles=new Map();for(const {c} of prepared)if(c.gameplay?.encounter&&c.gameplay.encounter!=='none'&&!profiles.has(c.gameplay.encounter)){
  const src=c.gameplay.encounter,i=src.lastIndexOf(':'),map=src.slice(0,i),k=src.slice(i+1),m=map==='region'?blueprint.region:blueprint.details[map],profile={kind:m?.encounters?.[k],config:m?.encounterConfig?.[k]};
  if(!['land','water'].includes(profile.kind)||!profile.config?.entries?.length)throw Error('Missing encounter profile '+src);profiles.set(src,clone(profile));
 }
 for(const {c,m} of prepared)if(c.objectProposal){
  const p=c.objectProposal,q=surface.locate(p.x,p.y),prefix=p.id.slice(0,p.id.indexOf(':')),id=p.id.slice((prefix+':'+c.map+':').length);
  if(p.action!=='move'||!q||q.map!==c.map)throw Error('Unsupported second map object destination '+p.id);
  if(prefix==='building'){
   const b=m?.places.find(b=>b.id===id),link=nav.buildingLinks().find(l=>l.a.map===c.map&&l.b.map==='interior:'+id&&!l.rear),door=m?.interactive.find(o=>o.id===link?.id),mask=m?.facadeCollision?.[id];
   if(!b||!link||!door||!mask||!b.interior)throw Error('Linked building identity missing '+p.id);
   const dest={x:q.x,y:q.y,w:b.w,h:b.h},dx=q.x-b.x,dy=q.y-b.y;
   if(dest.x<0||dest.y<0||dest.x+dest.w>m.w||dest.y+dest.h>=m.h)throw Error('Building destination outside chart '+p.id);
   const linked=nav.buildingLinks().filter(l=>l.a.map===c.map&&l.b.map===link.b.map);if(linked.length!==1)throw Error('Unexpected multi-door building '+p.id);
   moves.push({c,p,q,prefix,id,m,b,link,door,mask:clone(mask),dest,dx,dy,source:clone({x:b.x,y:b.y,w:b.w,h:b.h}),tiles:footprint(b).map(v=>m.terrain[v.y*m.w+v.x]),interior:JSON.stringify(b.interior)});
  }else{
   const detail=m||blueprint.region,list=prefix==='npc'?detail.npcs:detail.interactive,o=list?.find(v=>v.id===id);
   if((!o||!['npc','prop','furniture'].includes(prefix)||o.type==='door')&&playtest&&!map10){moves.push({c,p,q,prefix,id,m,o:{id,x:c.localX,y:c.localY},before:{id,x:c.localX,y:c.localY}});continue;}if(!o||!['npc','prop','furniture'].includes(prefix)||o.type==='door')throw Error('Missing moved scene object '+p.id);
   moves.push({c,p,q,prefix,id,m,o,before:clone(o)});
  }
 }
 const bm=moves.filter(o=>o.prefix==='building');
 for(const v of bm){if(v.m.places.some(b=>b!==v.b&&!bm.some(o=>o.b===b)&&overlaps(b,v.dest))||bm.some(o=>o!==v&&o.m===v.m&&overlaps(o.dest,v.dest)))throw Error('Moved building overlaps another building '+v.id);}
 // Explicit edits remain the requested operations; erasures remove their
 // captured forest/fence identity, not unrelated gates or story flags.
 for(const {c,raw,m,material} of prepared){
  const id=pkey(c),k=lk(c),pos=coord(c),t=m?null:{...raw.tile};
  let finalMaterial=c.terrain||material;
  const setGround=value=>{if(m){m.terrain[c.localY*m.w+c.localX]=value;(m.editorWorldMaterials??={})[k]=value;}else{t.terrain=value;t.worldEditMaterial=value;if(value==='bridge'){t.bridge=true;t.worldEditBridge=true;t.overlay='bridge';t.landGrass=false;t.encounter=null;t.encounterConfig=null;}else if(t.worldEditBridge){t.bridge=false;t.worldEditBridge=false;t.overlay=null;}if(!t.bridge&&!t.connectorIds?.length&&t.overlay==='path')t.overlay=['path','road'].includes(value)?'path':null;}};
  const setBlock=(blocked,forest)=>{if(m){(m.editorWorldBlocks??={})[k]=blocked;(m.editorWorldForests??={})[k]=forest;}else{t.worldEditBlocked=blocked;t.worldEditForest=forest;}};
  if(own(c,'terrain')){counts.terrain++;setGround(c.terrain);if(c.terrain==='bridge'&&m){delete m.encounters?.[k];delete m.encounterConfig?.[k];}ground.set(id,{...pos,before:material,after:c.terrain});if(map10){
    // A terrain-only forest brush is a physical forest, even without a sprite.
    // Retain authored gates, bridges, elevation and independently placed assets.
    if(!own(c,'asset')){const prev=ctx.previous?.sceneryAt(c.map,c.localX,c.localY)?.after;if(c.terrain==='forest')setBlock(true,true);else if(!prev?.boundary&&(m?m.editorWorldForests?.[k]:t.worldEditForest||t.naturalBorder==='forest')){setBlock(false,false);if(m){if(['boundary','land'].includes(m.restrictions?.[k])&&material==='forest')delete m.restrictions[k];}else if(t.naturalBorder==='forest'){t.naturalBorder=null;if(t.restriction==='boundary')t.restriction=null;}}}
    if(!m&&!t.bridge&&!t.connectorIds?.length){t.path=['path','road','asphalt','asphalt-marked','sidewalk','brick','cobblestone','gravel','dirt','sandstone-paving','concrete','grass-pavers'].includes(c.terrain);if(t.overlay==='path'||t.path)t.overlay=t.path?'path':null;if(!['grass','yard','snow','sand','swamp','rice','desert'].includes(c.terrain))t.landGrass=false;}
   }}
  if(own(c,'asset')){
   counts.asset++;const before=c.beforeAsset??ctx.previous?.sceneryAt(c.map,c.localX,c.localY)?.after??null,a=c.asset?{...c.asset,id:'published:'+batchId+':'+c.asset.id,origin:'native'}:null,f=W.forestSpec(a?.assetId),b=W.constructionSpec(a?.assetId);
   const oldForest=!!(before?.boundary||W.forestSpec(before?.assetId)?.solid||material==='forest'||(m?m.editorWorldForests?.[k]:t.worldEditForest||t.naturalBorder==='forest'));
   const priorBridge=m?m.editorWorldConstruction?.[k]:t.worldEditConstruction;
    const oldBuild=!!(W.constructionSpec(before?.assetId)||(m?m.editorWorldConstruction?.[k]||m.residentialYards?.fences?.[k]:t.worldEditConstruction||t.ledgeDirection));
   if(oldForest||f){
    if(!c.terrain&&oldForest&&!dry(finalMaterial))finalMaterial=dry(t?.terrain)?t.terrain:'grass';
    if(oldForest||a?.boundary){setGround(finalMaterial);setBlock(!!a?.boundary||map10&&finalMaterial==='forest',!!a?.boundary||map10&&finalMaterial==='forest');}
    if(oldForest){if(m&&['boundary','land'].includes(m.restrictions?.[k])&&(raw.tile==='forest'||before?.boundary))delete m.restrictions[k];else if(!m&&t.naturalBorder==='forest')t.naturalBorder=null;}
    if(a?.boundary&&!m)t.landGrass=false;
   }
   if(m&&before?.assetId?.startsWith('decor:')){delete m.hinodeLandscape?.placements?.[k];delete m.hinodeLandscape?.solids?.[k];if(!a?.boundary&&!b&&(m.editorWorldBlocks?.[k]))setBlock(false,false);}
   if(oldBuild){if(priorBridge?.family==='bridge'){finalMaterial=priorBridge.baseMaterial||'grass';if(m){setGround(finalMaterial);}else if(priorBridge.baseTile){Object.assign(t,priorBridge.baseTile);delete t.worldEditConstruction;}else setGround(finalMaterial);}if(m){delete m.editorWorldConstruction?.[k];if(m.residentialYards?.fences?.[k]){delete m.residentialYards.fences[k];for(const lot of m.residentialYards.lots||[])if(lot.fence)lot.fence=lot.fence.filter(v=>v!==k);}if(!['fence','seawall'].includes(W.constructionSpec(before?.assetId)?.family)&&before?.assetId?.startsWith('build:'))delete m.elevation?.[k];}else{t.worldEditConstruction=null;if(before?.assetId?.startsWith('build:ledge:'))t.ledgeDirection=null;}setBlock(!!a?.boundary,!!a?.boundary);}
   if(b){const rec={...b,asset:a,mask:0,baseMaterial:finalMaterial};if(b.family==='bridge'){if(!m)rec.baseTile={...t,worldEditConstruction:null};setGround('bridge');}if(m)(m.editorWorldConstruction??={})[k]=rec;else t.worldEditConstruction=rec;setBlock(!!b.blocking,false);construction.set(id,{...pos,before,after:a});if(b.family==='fence')fences.push({map:c.map,x:c.localX,y:c.localY});}
   else if(oldBuild)construction.set(id,{...pos,before,after:null});
   if(a?.assetId.startsWith('decor:')){a.w??=25;a.h??=17;if(a.assetId==='decor:fountain'||a.assetId==='decor:market-stall')setBlock(true,false);}
   // Always leave a scenery tombstone under new construction so no older
   // published tree or decoration leaks through the new fence.
   scenery.set(id,{...pos,terrain:finalMaterial,before,after:b?null:a,depth:!!(f||a?.h>24||root.CRITTERS_HOMESTEAD_CONSTRUCTION?.asset(a?.assetId?.slice(6))?.depth)});
  }
  if(layered&&c.stack?.length){const prior=scenery.get(id)||ctx.previous?.sceneryAt(c.map,c.localX,c.localY);const stack=c.stack.map(a=>({...a,id:'published:'+batchId+':'+a.id,origin:'native',w:a.w??25,h:a.h??17}));scenery.set(id,{...pos,terrain:finalMaterial,before:prior?.before??null,after:prior?.after??null,depth:prior?.depth??false,stack:[...(prior?.stack||[]),...stack]});if(stack.some(a=>W.forestSpec(a.assetId)?.solid||W.constructionSpec(a.assetId)?.blocking))setBlock(true,false);}
  if(layered&&c.gameplay?.collision==='block')setBlock(true,false);
  if(own(c.gameplay||{},'encounter')){
   counts.encounter++;const src=c.gameplay.encounter,profile=src==='none'?null:profiles.get(src);
   if(m){m.encounters??={};m.encounterConfig??={};if(profile){m.encounters[k]=profile.kind;m.encounterConfig[k]=clone(profile.config);}else{delete m.encounters[k];delete m.encounterConfig[k];}}
   else{t.encounter=profile?.kind||null;t.encounterConfig=profile?clone(profile.config):null;t.landGrass=profile?.kind==='land';}
   encounters.set(id,{...pos,source:src,after:profile?clone(profile):null});
  }
  if(t)surface.setWorldEditTile(c.x,c.y,t);counts.cells++;
 }
 // Translate both original buildings as a group (source and destination may
 // overlap). Preserve room objects, door IDs and native sprite collision.
 for(const v of bm){
  const {m,source,b,door,dest,dx,dy}=v;
  for(const p of footprint(source)){const k=p.x+','+p.y,i=p.y*m.w+p.x;if(!bm.some(o=>o.m===m&&p.x>=o.dest.x&&p.x<o.dest.x+o.dest.w&&p.y>=o.dest.y&&p.y<o.dest.y+o.dest.h)&&['wall','door','floor','counter'].includes(m.terrain[i])){m.terrain[i]='grass';(m.editorWorldMaterials??={})[k]='grass';}}
  if(!bm.some(o=>o.m===m&&door.x>=o.dest.x&&door.x<o.dest.x+o.dest.w&&door.y>=o.dest.y&&door.y<o.dest.y+o.dest.h)&&m.terrain[door.y*m.w+door.x]==='door'){m.terrain[door.y*m.w+door.x]='path';(m.editorWorldMaterials??={})[door.x+','+door.y]='path';}
 }
 for(const v of bm){
  const {m,b,door,dest,dx,dy,tiles,mask}=v;
  b.x=dest.x;b.y=dest.y;door.x+=dx;door.y+=dy;
  for(const [i,p] of footprint(dest).entries()){const k=p.x+','+p.y,j=p.y*m.w+p.x;
   // Native facade mask owns collision; keep painted ground where it is
   // already dry, but restore the doorway and remove obsolete walls.
   if(!dry(m.terrain[j])&&!(map10&&m.terrain[j]==='wood')){m.terrain[j]=dry(tiles[i])||map10&&tiles[i]==='wood'?tiles[i]:'grass';(m.editorWorldMaterials??={})[k]=m.terrain[j];}
  }
  const dk=door.x+','+door.y;m.terrain[door.y*m.w+door.x]='door';delete m.editorWorldMaterials?.[dk];if(m.editorWorldBlocks)delete m.editorWorldBlocks[dk];
  if(map10){delete m.editorWorldForests?.[dk];delete m.residentialYards?.fences?.[dk];delete m.hinodeLandscape?.solids?.[dk];delete m.hinodeLandscape?.placements?.[dk];delete m.editorWorldConstruction?.[dk];if(m.editorCollision?.[dk]==='block')delete m.editorCollision[dk];if(['boundary','land'].includes(m.restrictions?.[dk]))delete m.restrictions[dk];const pos=surface.project({map:v.c.map,x:door.x,y:door.y}),k=K(v.c.map,door.x,door.y);if(pos)scenery.set(k,{...pos,map:v.c.map,localX:door.x,localY:door.y,terrain:'door',before:ctx.previous?.sceneryAt(v.c.map,door.x,door.y)?.after??null,after:null,depth:false});}
  m.facadeCollision[b.id]=Object.fromEntries(Object.entries(mask).map(([k,val])=>{const [x,y]=k.split(',').map(Number);return [(x+dx)+','+(y+dy),val]}));
  (m.editorBuildings??={})[b.id]={map:v.c.map,x:b.x,y:b.y,w:b.w,h:b.h,source:{buildingId:b.id,id:v.link.id,exitId:v.link.exitId,x:v.source.x,y:v.source.y,w:b.w,h:b.h,doorX:door.x-dx,doorY:door.y-dy},door:{map:v.c.map,x:door.x,y:door.y},returnPoint:clone(v.link.b)};
  if(JSON.stringify(b.interior)!==v.interior)throw Error('Interior content changed '+b.id);
 }
 for(const v of moves){counts.objects++;if(v.prefix==='building'){objects.set(v.id,{...coord(v.c),sourceId:v.id,kind:'building',before:v.source,after:{x:v.b.x,y:v.b.y,w:v.b.w,h:v.b.h}});continue;}
  const {o,q,m,before}=v;
  if(!m){(blueprint.region.editorWorldActorPositions??={})[o.id]={x:q.x,y:q.y};}
  else{const dx=q.x-o.x,dy=q.y-o.y;o.x=q.x;o.y=q.y;if(o.ambientScene){const actor=m.npcs?.find(a=>a.ambientDialogue?.anchorId===o.id||'ambient-scene:'+a.id===o.id);if(actor?.sceneDecoration)actor.sceneDecoration={...actor.sceneDecoration,x:q.x,y:q.y};}if(Array.isArray(o.patrol))o.patrol=o.patrol.map(p=>({...p,x:p.x+dx,y:p.y+dy}));}
  objects.set(o.id,{...coord(v.c),sourceId:o.id,kind:v.prefix,before,after:{...clone(o),x:q.x,y:q.y}});
 }
 // Reconnect fences, including neighbors surviving the earlier map.
 const fence=(map,x,y)=>map==='region'?surface.sample(x,y)?.tile?.worldEditConstruction:blueprint.details[map]?.editorWorldConstruction?.[x+','+y]||blueprint.details[map]?.residentialYards?.fences?.[x+','+y];
 for(const p of fences)for(const [dx,dy] of [[0,0],...CARD]){const x=p.x+dx,y=p.y+dy,f=fence(p.map,x,y);if(!f||f.family&&f.family!=='fence')continue;const mask=CARD.reduce((n,[a,b],i)=>{const v=fence(p.map,x+a,y+b);return v&&(!v.family||v.family==='fence')&&v.style===f.style?n|1<<i:n;},0);if(p.map==='region'){const t=surface.sample(x,y)?.tile;if(t?.worldEditConstruction)surface.setWorldEditTile(x,y,{...t,worldEditConstruction:{...f,mask}});}else f.mask=mask;}
 const entranceLanes=surface.reconcileEditedTownEntrance();
 const nextNav=createNav();
 for(const v of bm){
  const l=nextNav.buildingLinks().find(l=>l.id===v.link.id),expectedDoor={map:v.c.map,x:v.door.x,y:v.door.y};
  if(!l||!W.same(l.a,expectedDoor)||!W.same(l.b,v.link.b)||l.exitId!==v.link.exitId||l.requirement!==v.link.requirement)throw Error('Building entrance/return identity changed '+v.id);
  const approach={...l.a,y:l.a.y+1};
  // Preserve an actual walkable doorway approach. Do not remove gates,
  // other structures or explicit blocked assets to manufacture a pass.
  const session=createNav();
  if(!layered&&!map10&&(!session.restore(approach,cap)||!session.step(0,-1,cap)||!W.same(session.position(),l.a)||!session.transition(l.id,cap)||!W.same(session.position(),l.b)||!session.transition(l.exitId,cap)||!W.same(session.position(),l.a)||!session.step(0,1,cap)||!W.same(session.position(),approach)))throw Error('Moved building reciprocal traversal failed '+v.b.name+' '+JSON.stringify(approach));
  buildingChecks.push({id:v.id,name:v.b.name,entrance:l.a,interior:l.b,exitId:l.exitId,collisionCells:Object.keys(v.m.facadeCollision[v.id]).length});
 }
 for(const {c,m} of prepared){const raw=surface.sample(c.x,c.y),p=raw.position;if(c.asset?.boundary&&nextNav.valid(p,cap))warnings.push('Forest collision '+c.x+','+c.y);if(own(c.gameplay||{},'encounter')){const wanted=c.gameplay.encounter==='none'?null:profiles.get(c.gameplay.encounter).kind;if(habitatRule(raw.tile,m,p.x,p.y)!==wanted)warnings.push('Encounter eligibility '+c.x+','+c.y);}}
 counts.operations=counts.asset+counts.terrain+counts.encounter+counts.objects;
 for(const k of Object.keys(layered?{}:playtest?coverage:expected))if(counts[k]!==(playtest?coverage:expected)[k])throw Error('Incomplete map installation '+k);
 const report={...counts,buildingChecks,entranceLanes,warnings,playtest:true};
 const lookup=rows=>(m,x,y)=>rows.get(K(m,x,y))||null;
 return {scenery:[...scenery.values()],terrain:[...ground.values()],encounters:[...encounters.values()],construction:[...construction.values()],objects:[...objects.values()],sceneryAt:lookup(scenery),terrainAt:lookup(ground),encounterAt:lookup(encounters),constructionAt:lookup(construction),objectById:id=>objects.get(id)||null,batches:[batchId],rules:[],entrances:[],history:[],ruleAt:()=>null,report};
}
const api={validate,loadRelease,apply,expected,originalSha256};if(typeof module==='object'&&module.exports)module.exports=api;else root.CRITTERS_SECOND_MAP=api;
})(typeof window==='undefined'?globalThis:window);
