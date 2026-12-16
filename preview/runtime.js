/* Owner-approved first map. Shared native installer for live and isolated playtest.
 * Immutable packed data is identical to the owner-approved playtest.
 */
(function(root){
'use strict';
const TOWN='0d5f6b6d-ae76-4f69-9a67-6d8bf2424a31',CARD=[[0,-1],[1,0],[0,1],[-1,0]],KEY=(m,x,y)=>m+':'+x+','+y,own=(o,k)=>Object.hasOwn(o,k);
const originalSha256='4fdf82e62e86eb2396c032d0d30d6323020daf39a0897ebfa9e725ce9b1d7e12';
const packedSha256='99536027d0d8045537c09ab3deb1e8e71ae8b99dd6af06e536298e6916a7c7ee';
const metadataSha256='ea363178671c150dab9c02a6c6a1fd9a6966f653b24432d285a93f465eb76f6f';
const expected={cells:18637,operations:18707,asset:17774,terrain:273,npc:3,encounter:657};
const allowed=['','build:fence:white','build:ledge:E:1','build:ledge:S:1','decor:fern-cluster','decor:village-well','decor:wood-bench','forest:tree:garden-market','forest:tree:lakeside','forest:tree:orchard','forest:tree:woodland','forest:tree:woodland:small','forest:understory:fern-cluster','forest:understory:leafy-shrub','forest:understory:wildflower-grass'];
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function decode(bytes,meta){
 if(!meta||meta.originalSha256!==originalSha256||meta.packedSha256!==packedSha256||!eq(meta.assetTypes,allowed)||Object.keys(expected).some(k=>meta.counts?.[k]!==expected[k]))throw Error('Unexpected first-map metadata');
 const cells=[],counts={cells:0,operations:0,asset:0,terrain:0,npc:0,encounter:0},seenExtras=new Set();let off=0,index=0;
 while(off<bytes.length){
  let delta=0,shift=0,b;
  do{if(off>=bytes.length||shift>28)throw Error('Malformed map coordinate stream');b=bytes[off++];delta+=(b&127)*2**shift;shift+=7;}while(b&128);
  if(!delta||off+2>bytes.length)throw Error('Duplicate or truncated map coordinate');
  index+=delta;const x=index%5000,y=Math.floor(index/5000),a=bytes[off++],o=bytes[off++],code=a&31,local=!!(a&128),map=local?TOWN:'region',extra=meta.extras[index]||{};
  if(y>=5000||code>allowed.length||(o&196)||(o&3)>2)throw Error('Invalid packed operation');
  if(meta.extras[index])seenExtras.add(String(index));
  const c={x,y,map,localX:local?x-589:x,localY:local?y-2220:y,oldBoundary:!!(a&64),oldConstruction:!!(o&16),...extra};
  if(c.localX<0||c.localY<0)throw Error('Invalid local projection');
  if(code){counts.asset++;if(code===1)c.asset=null;else{
   const assetId=allowed[code-1],f=assetId.startsWith('forest:');
   if(extra.asset&&extra.asset.assetId!==assetId)throw Error('Asset metadata differs from packed stream');
   c.asset=extra.asset||{id:'preview:'+map+':'+c.localX+','+c.localY,assetId,origin:'draft',...(f?{boundary:!!(a&32)}:{})};
  }}
  if(o&3){counts.terrain++;c.terrain=['','grass','path'][o&3];}
  if(o&8){counts.encounter++;c.encounter='none';}
  if(o&32){counts.npc++;if(!c.npc||!local)throw Error('Missing NPC move metadata');}else if(c.npc)throw Error('Unexpected NPC metadata');
  if(!code&&!(o&43))throw Error('Empty map operation');
  cells.push(c);
 }
 counts.cells=cells.length;counts.operations=counts.asset+counts.terrain+counts.npc+counts.encounter;
 if(Object.keys(expected).some(k=>counts[k]!==expected[k])||seenExtras.size!==Object.keys(meta.extras).length)throw Error('First-map operation coverage mismatch');
 return {cells,counts,base:meta.base,originalSha256};
}
const clone=a=>a==null?a:JSON.parse(JSON.stringify(a));
function apply(candidate,ctx,W){
 const {surface,nav,blueprint,visualKind}=ctx;
 const scenery=new Map(),ground=new Map(),encounters=new Map(),construction=new Map(),objects=new Map(),fenceCells=[];
 const actual={cells:0,operations:0,asset:0,terrain:0,npc:0,encounter:0},warnings=[];
 const coords=c=>({x:c.x,y:c.y,map:c.map,localX:c.localX,localY:c.localY});
 const key=c=>KEY(c.map,c.localX,c.localY);
 const dryGround=k=>!['forest','rock','mountain','wall','cavewall','water','volcanic'].includes(k)&&k;
 // Check coordinate ownership and every moved native actor before mutating the world.
 const prepared=candidate.cells.map(c=>{
  const raw=surface.sample(c.x,c.y),p=raw?.position,m=c.map==='region'?null:blueprint.details[c.map],k=c.localX+','+c.localY;
  if(!p||p.map!==c.map||p.x!==c.localX||p.y!==c.localY||c.map!=='region'&&!m)throw Error('Preview coordinate mismatch '+c.x+','+c.y);
  let move=null;
  if(c.npc){
   const n=m.npcs.find(n=>n.id===c.npc.id),q=surface.sample(c.npc.x,c.npc.y)?.position;
   if(!n||q?.map!==c.map)throw Error('Preview NPC identity or destination changed: '+c.npc.id);
   move={n,q,before:clone(n)};
  }
  return {c,raw,m,k,move,material:visualKind(raw)};
 });
 for(const {c,raw,m,k,move,material} of prepared){
  const id=key(c),t=m?null:{...raw.tile},coord=coords(c);let finalMaterial=c.terrain||material;
  if(own(c,'terrain')){
   actual.terrain++;
   if(m){m.terrain[c.localY*m.w+c.localX]=c.terrain;(m.editorWorldMaterials??={})[k]=c.terrain;}
   else{t.terrain=c.terrain;t.worldEditMaterial=c.terrain;if(t.overlay==='path'&&!t.bridge)t.overlay=c.terrain==='path'?'path':null;}
   ground.set(id,{...coord,before:material,after:c.terrain});
  }
  if(own(c,'asset')){
   actual.asset++;
   const requested=c.asset,a=requested?{...requested,origin:'native',id:requested.origin==='draft'?'published:batch-first-map-preview:'+requested.id:requested.id}:null,f=W.forestSpec(a?.assetId),build=W.constructionSpec(a?.assetId);
   // Erase the exact authored scenery obstruction when removing or replacing
   // it; retain unrelated restrictions, building footprints and gate rules.
   if(c.oldBoundary||f){
    if(!c.terrain&&c.oldBoundary)finalMaterial=dryGround(m?material:raw.tile.terrain)||'grass';
    if(m){
     if(c.oldBoundary||f?.solid&&a.boundary){m.terrain[c.localY*m.w+c.localX]=finalMaterial;(m.editorWorldMaterials??={})[k]=finalMaterial;}
     if(c.oldBoundary||a?.boundary){(m.editorWorldBlocks??={})[k]=!!a?.boundary;(m.editorWorldForests??={})[k]=!!a?.boundary;}
     if(c.oldBoundary&&['boundary','land'].includes(m.restrictions?.[k])&&raw.tile==='forest')delete m.restrictions[k];
    }else{
     if(c.oldBoundary){t.naturalBorder=t.naturalBorder==='forest'?null:t.naturalBorder;t.terrain=finalMaterial;t.worldEditMaterial=finalMaterial;}
     if(c.oldBoundary||a?.boundary){t.worldEditBlocked=!!a?.boundary;t.worldEditForest=!!a?.boundary;}
     if(a?.boundary)t.landGrass=false;
    }
   }
   if(c.beforeAsset?.assetId?.startsWith('decor:')&&m){
    if(m.hinodeLandscape?.placements?.[k])delete m.hinodeLandscape.placements[k];
    if(m.hinodeLandscape?.solids?.[k])delete m.hinodeLandscape.solids[k];
   }
   if(c.oldConstruction){
    if(m){delete m.editorWorldConstruction?.[k];if(m.residentialYards?.fences?.[k]){delete m.residentialYards.fences[k];for(const lot of m.residentialYards.lots||[])if(lot.fence)lot.fence=lot.fence.filter(v=>v!==k);}delete m.elevation?.[k];(m.editorWorldBlocks??={})[k]=false;}
    else{t.ledgeDirection=null;t.worldEditConstruction=null;t.worldEditBlocked=false;}
   }
   if(build){
    const aBuild={...build,asset:a,mask:0,baseMaterial:finalMaterial};
    if(m){(m.editorWorldConstruction??={})[k]=aBuild;(m.editorWorldBlocks??={})[k]=!!build.blocking;}
    else{t.worldEditConstruction=aBuild;t.worldEditBlocked=!!build.blocking;if(build.family==='ledge')t.ledgeDirection=build.direction;}
    construction.set(id,{...coord,after:a,before:null});
    if(build.family==='fence')fenceCells.push({map:c.map,x:c.localX,y:c.localY});
   }else{
    if(c.oldConstruction)construction.set(id,{...coord,before:{assetId:'build:ledge'},after:null});
    if(a?.assetId.startsWith('decor:')){
     a.w??=25;a.h??=17;
     if(m&&['decor:village-well','decor:wood-bench'].includes(a.assetId))(m.editorWorldBlocks??={})[k]=true;
    }
    // Null tombstones stop the native procedural forest/decor renderer.
    scenery.set(id,{...coord,terrain:finalMaterial,before:c.beforeAsset||null,after:a,depth:!!(f||a?.h>24)});
   }
  }else if(c.retained){
   // Ground painting never silently erases authored benches, planters or crops.
   const a=clone(c.retained);scenery.set(id,{...coord,terrain:finalMaterial,before:a,after:a,depth:a.id.startsWith('native-depth:')});
  }
  if(c.encounter==='none'){
   actual.encounter++;
   if(m){delete m.encounters?.[k];delete m.encounterConfig?.[k];}
   else{t.encounter=null;t.encounterConfig=null;t.landGrass=false;}
   encounters.set(id,{...coord,source:'none',after:null});
  }
  if(move){
   actual.npc++;const {n,q,before}=move,dx=q.x-n.x,dy=q.y-n.y;
   n.x=q.x;n.y=q.y;
   if(Array.isArray(n.patrol))n.patrol=n.patrol.map(p=>({...p,x:p.x+dx,y:p.y+dy}));
   objects.set(n.id,{...coord,sourceId:n.id,kind:'npc',before,after:clone(n)});
  }
  if(t)surface.setWorldEditTile(c.x,c.y,t);
  actual.cells++;
 }
 // Reconnect white fence segments and surviving native fence neighbors.
 const fence=(map,x,y)=>{
  const m=blueprint.details[map],k=x+','+y;
  if(!m)return null;
  return m.editorWorldConstruction?.[k]||m.residentialYards?.fences?.[k];
 };
 const touched=new Map();
 for(const p of fenceCells)for(const [dx,dy] of [[0,0],...CARD])touched.set(KEY(p.map,p.x+dx,p.y+dy),{map:p.map,x:p.x+dx,y:p.y+dy});
 for(const p of touched.values()){
  const f=fence(p.map,p.x,p.y);if(!f||f.family&&f.family!=='fence')continue;
  f.mask=CARD.reduce((mask,[dx,dy],i)=>{const n=fence(p.map,p.x+dx,p.y+dy);return n&&(!n.family||n.family==='fence')&&n.style===f.style?mask|1<<i:mask;},0);
 }
 actual.operations=actual.asset+actual.terrain+actual.encounter+actual.npc;
 if(Object.keys(expected).some(k=>actual[k]!==expected[k]))throw Error('Incomplete native preview installation');
 // Report collisions as playtest findings, not a second approval barrier.
 const cap={badges:8,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true,waterCritter:true,saddle:true,homesteadOwned:true,paragonRegistered:true,storyFlags:{storyResolved:true},puzzles:{},defeated:{}};
 for(const o of objects.values())if(!CARD.some(([dx,dy])=>nav.valid({map:o.map,x:o.after.x+dx,y:o.after.y+dy},cap)))warnings.push('NPC approach: '+o.sourceId);
 for(const c of candidate.cells){if(c.asset?.boundary&&nav.valid({map:c.map,x:c.localX,y:c.localY},cap))warnings.push('Forest collision: '+c.x+','+c.y);if(c.encounter==='none'&&ctx.habitatRule(surface.sample(c.x,c.y).tile,c.map==='region'?null:blueprint.details[c.map],c.localX,c.localY))warnings.push('Encounter removal: '+c.x+','+c.y);}
 const report={...actual,warnings,productionReady:false};
 if(typeof root.CRITTERS_FIRST_MAP_REPORT==='function')root.CRITTERS_FIRST_MAP_REPORT(report);
 return Object.freeze({sceneryAt:(m,x,y)=>scenery.get(KEY(m,x,y))||null,scenery:[...scenery.values()],terrainAt:(m,x,y)=>ground.get(KEY(m,x,y))||null,terrain:[...ground.values()],encounterAt:(m,x,y)=>encounters.get(KEY(m,x,y))||null,encounters:[...encounters.values()],constructionAt:(m,x,y)=>construction.get(KEY(m,x,y))||null,construction:[...construction.values()],objectById:id=>objects.get(id)||null,objects:[...objects.values()],rules:[],entrances:[],history:[],batches:['batch-first-map-preview'],ruleAt:()=>null,report});
}
async function loadRelease(descriptor,read,hash){
 if(descriptor.originalSha256!==originalSha256||descriptor.packed.sha256!==packedSha256||descriptor.metadata.sha256!==metadataSha256)throw Error('First map release identity mismatch');
 const unpack=async path=>{
  const b=await read(path),compressed=Uint8Array.from(atob(new TextDecoder().decode(b)),c=>c.charCodeAt(0));
  return new Uint8Array(await new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
 };
 const [bytes,meta]=await Promise.all([unpack(descriptor.packed.path),unpack(descriptor.metadata.path)]);
 if(await hash(bytes)!==packedSha256||await hash(meta)!==metadataSha256)throw Error('First map release digest mismatch');
 const candidate=decode(bytes,JSON.parse(new TextDecoder().decode(meta)));
 for(const b of candidate.base){const raw=await read(b.path);if(raw.byteLength!==b.bytes||await hash(raw)!==b.sha256)throw Error('First map original baseline changed: '+b.path);}
 return candidate;
}
function instrumentGame(source){
 // The live startup now installs the identical owner-approved layer. The
 // isolated preview still injects its original candidate and storage shim.
 if(source.includes('CRITTERS_FIRST_MAP_PREVIEW.apply(firstMap,'))return source;
 const replace=(a,b)=>{if(source.split(a).length!==2)throw Error('Native game preview integration anchor changed');source=source.replace(a,()=>b);};
 replace('const worldEdits=await window.CRITTERS_WORLD_EDITS.load();',`let worldEdits=await window.CRITTERS_WORLD_EDITS.load();
  const ownerPreview=window.CRITTERS_FIRST_MAP_PREVIEW_DATA;
  if(ownerPreview){
   if(worldEdits.batches.length)throw Error('First map preview requires its original empty publication baseline');
   const previewNav=window.CRITTERS_HOSHINO_NAVIGATION.create(blueprint,terrain,settlements,{map:'region',x:0,y:0},{surface});
   const previewKind=raw=>hoshinoVisualKind(hoshinoProjectedVisualTile({nav:previewNav,surface},raw));
   worldEdits=window.CRITTERS_FIRST_MAP_PREVIEW.apply(ownerPreview,{surface,nav:previewNav,blueprint,terrain,visualKind:previewKind,habitatRule:hoshinoHabitatRule},window.CRITTERS_WORLD_EDITS);
  }`);
 replace('window.CRITTERS_WORLD_EDITS.applyPhysical(worldEdits,{surface,nav:editNav,blueprint,terrain,visualKind,habitatRule:hoshinoHabitatRule});','if(!ownerPreview)window.CRITTERS_WORLD_EDITS.applyPhysical(worldEdits,{surface,nav:editNav,blueprint,terrain,visualKind,habitatRule:hoshinoHabitatRule});');
 replace('await window.CRITTERS_WORLD_EDITS.applyEntrances(worldEdits,{blueprint,terrain,settlements,surface,layout,createNav:window.CRITTERS_HOSHINO_NAVIGATION.create,town:window.CRITTERS_TOWN_ART});','if(!ownerPreview)await window.CRITTERS_WORLD_EDITS.applyEntrances(worldEdits,{blueprint,terrain,settlements,surface,layout,createNav:window.CRITTERS_HOSHINO_NAVIGATION.create,town:window.CRITTERS_TOWN_ART});');
 return source;
}
const api={decode,apply,instrumentGame,loadRelease,expected,packedSha256,metadataSha256};
if(typeof module==='object'&&module.exports)module.exports=api;else root.CRITTERS_FIRST_MAP_PREVIEW=api;
})(typeof window==='undefined'?globalThis:window);
