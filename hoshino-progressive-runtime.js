/* 11.34.7: reversible, badge-selected exterior overlays. Authored links and save IDs stay intact. */
(function(root){
'use strict';
const FILE='hoshino-progressive-areas.json',LIMIT=25000,own=(o,k)=>Object.hasOwn(o||{},k),copy=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
const key=(map,x,y)=>map+':'+x+','+y,lk=(x,y)=>x+','+y,CARD=[[0,-1],[1,0],[0,1],[-1,0]];
const materials=new Set(['grass','yard','path','road','plaza','stone','forest','sand','desert','snow','swamp','rice','rock','mountain','volcanic','water','floor','wood','wall','cavefloor','cavewall','beach','bridge','door']);
const openLand=new Set(['grass','yard','path','road','plaza','stone','sand','beach','desert','snow','rice','swamp','wood','floor']);
const groundDecor=new Set(['flower-cluster','wildflower-grass','fern-cluster','leafy-shrub','cattails','lily-cluster','shore-debris','rope-coil','snow-shrub','moss-rock','crop-seedling','crop-ripe','crop-harvested','vegetable-bed','fishing-net','produce-basket','chest-open']);
const stageFor=state=>root.CRITTERS_HOMESTEAD_CONSTRUCTION.stage(state);
async function verifyBase(base){
 if(!Array.isArray(base)||!base.length||base.length>100)throw Error('Missing progressive source baseline');
 const seen=new Set();
 for(const f of base){
  if(!f||!['data/hoshino-world-design-09.critters.json','data/hoshino-world-connectors.json','data/world-edits/manifest.json'].includes(f.path)||seen.has(f.path)||!Number.isSafeInteger(f.bytes)||f.bytes<=0||!/^[a-f0-9]{64}$/.test(f.sha256))throw Error('Invalid progressive baseline entry');
  seen.add(f.path);
  const pinned=root.CRITTERS_PINNED_WORLD_EDITS?.[f.path],bytes=typeof pinned==='string'?new TextEncoder().encode(pinned):new Uint8Array(await fetch(f.path,{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Missing progressive baseline '+f.path);return r.arrayBuffer()}));
  const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(n=>n.toString(16).padStart(2,'0')).join('');
  if(bytes.byteLength!==f.bytes||digest!==f.sha256)throw Error('Progressive baseline changed: '+f.path);
 }
 if(!seen.has('data/hoshino-world-design-09.critters.json')||!seen.has('data/hoshino-world-connectors.json'))throw Error('Incomplete progressive baseline');
}
function create(raw,{blueprint,surface,nav,worldEdits,W,visualKind}){
 if(raw?.format!=='critters-progressive-area-draft'||raw.version!==1||raw.id!=='homestead'||!Array.isArray(raw.boundary)||!raw.boundary.length||raw.boundary.length>LIMIT||!Array.isArray(raw.stages)||raw.stages.length!==5)throw Error('Expected all five homestead stages');
 const boundary=new Map(),worldKeys=new Set(),stages=new Map(),original=new Map(),overrides=new Map(),extras=new Map(),decorIds=new Set(),treePaths=new Set();
 const mapFor=p=>p.map==='region'?null:blueprint.details[p.map];
 const coord=c=>({map:c.map,x:c.localX,y:c.localY});
 const locate=c=>{const p=surface.locate(c.x,c.y);if(!p||p.map!==c.map||p.x!==c.localX||p.y!==c.localY)throw Error('Progressive coordinate ownership changed');return p};
 const structureAt=p=>p.map==='region'?surface.regionalTile(p.x,p.y)?.worldEditConstruction:mapFor(p)?.editorWorldConstruction?.[lk(p.x,p.y)]||mapFor(p)?.residentialYards?.fences?.[lk(p.x,p.y)];
 const cellKey=p=>key(p.map,p.x,p.y),inMap=p=>{const q=surface.project(p);return q&&surface.locate(q.x,q.y)?.map===p.map};
 const endpointCache=new Map(),protectedCache=new Map();
 function protectedAt(p){
  if(!endpointCache.has(p.map))endpointCache.set(p.map,new Set(nav.endpoints(p.map).flatMap(e=>[[0,0],...CARD].map(([dx,dy])=>lk(e.x+dx,e.y+dy)))));
  if(endpointCache.get(p.map).has(lk(p.x,p.y)))return true;
  if(p.map==='region'){const t=surface.regionalTile(p.x,p.y);return !t||!!(t.connectorIds?.length||t.bridge||t.cutter||t.restriction&&t.restriction!=='boundary'||t.gate||t.gates?.length);}
  const m=mapFor(p),k=lk(p.x,p.y);if(!m||['interior','cave'].includes(m.kind)||surface.localOverride(p.map,p.x,p.y))return true;
  if(!protectedCache.has(p.map)){const set=new Set();for(const b of m.places||[])for(let y=b.y;y<b.y+b.h;y++)for(let x=b.x;x<b.x+b.w;x++)set.add(lk(x,y));for(const o of [...(m.gates||[]),...(m.interactive||[]),...(m.npcs||[]).filter(n=>!n.constructionVisibility)])set.add(lk(o.x,o.y));protectedCache.set(p.map,set)}
  return protectedCache.get(p.map).has(k)||!!m.hinodeSpatial?.privateCells?.[k]||!!m.restrictions?.[k]&&!['boundary','land'].includes(m.restrictions[k]);
 }
 for(const c of raw.boundary){if(!c||![c.x,c.y,c.localX,c.localY].every(Number.isInteger)||worldKeys.has(lk(c.x,c.y)))throw Error('Duplicate or invalid boundary tile');const p=locate(c),k=cellKey(p);if(boundary.has(k)||p.map!=='region'&&!mapFor(p))throw Error('Invalid area ownership');worldKeys.add(lk(c.x,c.y));boundary.set(k,{...p});}
 function asset(a,stack=false){
  if(a===null)return null;
  if(!a||typeof a.id!=='string'||!a.id||a.id.length>500||!['native','draft'].includes(a.origin)||typeof a.assetId!=='string'||a.assetId.length>200)throw Error('Invalid progressive scenery');
  const f=W.forestSpec(a.assetId),b=W.constructionSpec(a.assetId),d=a.assetId.startsWith('decor:')?a.assetId.slice(6):null;
  if(b&&stack)throw Error('Modular structures must occupy the primary scenery layer');
  if(f?.tree){const path=root.CRITTERS_TOWN_ART.asset(f.theme,'tree');if(!path||!own(root.CRITTERS_TOWN_ART.themes,f.theme))throw Error('Unknown progressive tree');treePaths.add(path)}
  else if(f)decorIds.add(f.naturalId);else if(d)decorIds.add(d);else if(!b)throw Error('Unsupported progressive artwork '+a.assetId);
  if(a.boundary&&!f?.solid)throw Error('Only solid woodland can be a boundary');
  for(const k of ['w','h'])if(own(a,k)&&(!Number.isFinite(a[k])||a[k]<=0||a[k]>512))throw Error('Invalid progressive artwork size');
  return {id:a.id,assetId:a.assetId,origin:'native',...(a.boundary?{boundary:true}:{}),...(a.w?{w:a.w}:{}),...(a.h?{h:a.h}:{})};
 }
 const profile=id=>{if(id==='none')return null;const i=id.lastIndexOf(':'),map=id.slice(0,i),k=id.slice(i+1),m=map==='region'?blueprint.region:blueprint.details[map],kind=m?.encounters?.[k],config=m?.encounterConfig?.[k];if(!['land','water'].includes(kind)||!config?.entries?.length)throw Error('Unknown progressive habitat '+id);return {kind,config:copy(config)}};
 for(const st of raw.stages){
  if(!Number.isInteger(st?.badge)||st.badge<0||st.badge>4||stages.has(st.badge)||!Array.isArray(st.cells)||st.cells.length>boundary.size)throw Error('Invalid progressive stage');
  const records=new Map();
  for(const c of st.cells){
   const p=locate(c),k=cellKey(p);
   if(!boundary.has(k)||records.has(k)||c.objectProposal||c.gameplay?.entity||protectedAt(p))throw Error('Protected, duplicate or out-of-bound stage edit at '+k);
   const v={...p};if(own(c,'terrain')){if(!materials.has(c.terrain)||['door','wall','cavewall','cavefloor','bridge'].includes(c.terrain))throw Error('Unsupported progressive terrain at '+k);v.terrain=c.terrain}
   if(own(c,'asset'))v.asset=asset(c.asset);
   if(own(c,'stack')){if(!Array.isArray(c.stack)||c.stack.length>32)throw Error('Invalid progressive stack');v.stack=c.stack.map(a=>asset(a,true));if(v.stack.some(a=>!a))throw Error('Invalid progressive stack entry');}
   if(c.gameplay){if(Object.keys(c.gameplay).some(k=>!['collision','encounter'].includes(k))||own(c.gameplay,'collision')&&!['block','open'].includes(c.gameplay.collision))throw Error('Invalid progressive tile rule');if(own(c.gameplay,'collision'))v.collision=c.gameplay.collision;if(own(c.gameplay,'encounter')){if(typeof c.gameplay.encounter!=='string')throw Error('Invalid encounter');v.habitat=profile(c.gameplay.encounter)}}
   records.set(k,v);
  }stages.set(st.badge,records);
 }
 // Snapshot only edited cells and construction neighbors, never whole maps.
 const fields=['editorWorldMaterials','editorWorldBlocks','editorWorldForests','editorWorldConstruction','editorCollision','elevation','restrictions','encounters','encounterConfig'];
 const slot=(obj,k)=>({present:own(obj,k),value:copy(obj?.[k])});
 function capture(p){const k=cellKey(p);if(original.has(k)||!inMap(p))return;const m=mapFor(p),l=lk(p.x,p.y),q=surface.project(p);
  if(!m){original.set(k,{p,tile:copy(surface.regionalTile(p.x,p.y))});return}
  const slots=Object.fromEntries(fields.map(f=>[f,slot(m[f],l)]));original.set(k,{p,tile:m.terrain[p.y*m.w+p.x],slots,yard:slot(m.residentialYards?.fences,l),landscape:slot(m.hinodeLandscape?.placements,l),solid:slot(m.hinodeLandscape?.solids,l)});
 }
 for(const records of stages.values())for(const p of records.values()){capture(p);for(const [dx,dy] of CARD)capture({map:p.map,x:p.x+dx,y:p.y+dy})}
 const put=(obj,k,s)=>{if(!obj)return;if(s.present)obj[k]=copy(s.value);else delete obj[k]};
 function restoreBase(){
  for(const {p,tile,slots,yard,landscape,solid} of original.values()){
   const m=mapFor(p),l=lk(p.x,p.y);if(!m){surface.setWorldEditTile(p.x,p.y,tile);continue}
   m.terrain[p.y*m.w+p.x]=tile;for(const f of fields){if(slots[f].present)m[f]??={};put(m[f],l,slots[f])}
   put(m.residentialYards?.fences,l,yard);put(m.hinodeLandscape?.placements,l,landscape);put(m.hinodeLandscape?.solids,l,solid);
  }overrides.clear();extras.clear();
 }
 const solidAsset=a=>{if(!a)return false;const b=W.constructionSpec(a.assetId),f=W.forestSpec(a.assetId),id=a.assetId.slice(6),h=root.CRITTERS_HOMESTEAD_CONSTRUCTION.asset(id);return b?!!b.blocking:f?!!(a.boundary||f.solid):h?!!(h.depth&&!id.includes('-seedling')&&!id.includes('-shrub-')):!groundDecor.has(id)};
 function applyCell(v){
  const {map,x,y}=v,k=cellKey(v),l=lk(x,y),m=mapFor(v),originalTile=original.get(k).tile,q=surface.project(v),raw=surface.sample(q.x,q.y),prior=worldEdits?.sceneryAt(map,x,y),before=structureAt(v);
  let t=m?null:{...raw.tile},material=v.terrain??visualKind(raw),block;
  const setGround=value=>{material=value;if(m){m.terrain[y*m.w+x]=value;(m.editorWorldMaterials??={})[l]=value}else{t.terrain=value;t.worldEditMaterial=value;if(t.overlay==='path'||t.path){t.overlay=['path','road'].includes(value)?'path':null;t.path=['path','road'].includes(value)}t.landGrass=false;}};
  const setBlock=(value,forest=false)=>{if(m){(m.editorWorldBlocks??={})[l]=value;(m.editorWorldForests??={})[l]=forest}else{t.worldEditBlocked=value;t.worldEditForest=forest}};
  if(own(v,'terrain'))setGround(v.terrain);
  if(own(v,'asset')){
   const a=v.asset,f=W.forestSpec(a?.assetId),b=W.constructionSpec(a?.assetId);
   const oldForest=material==='forest'||(m?m.editorWorldForests?.[l]||originalTile==='forest':t.naturalBorder==='forest'||t.worldEditForest);
   if(oldForest&&!own(v,'terrain'))setGround(openLand.has(material)?material:'grass');
   if(m){delete m.editorWorldConstruction?.[l];delete m.residentialYards?.fences?.[l];delete m.hinodeLandscape?.placements?.[l];delete m.hinodeLandscape?.solids?.[l];if(before)delete m.elevation?.[l];if(oldForest&&['boundary','land'].includes(m.restrictions?.[l]))delete m.restrictions[l];}
   else{t.worldEditConstruction=null;if(before){t.ledgeDirection=null;t.elevationKind=null;t.level=0;t.direction=null;}if(oldForest)t.naturalBorder=null;}
   block=solidAsset(a);setBlock(block,!!(f&&a.boundary));
   if(b){const rec={...b,asset:a,mask:0,baseMaterial:material};if(m)(m.editorWorldConstruction??={})[l]=rec;else t.worldEditConstruction=rec;
    if(b.family==='pond')setGround('water');
    if(['cliff','raised','stairs'].includes(b.family)){const kind=b.family==='raised'?'high':b.family;if(m)(m.elevation??={})[l]={kind,level:b.level,direction:b.direction||'N'};else{t.elevationKind=kind;t.level=b.level;t.direction=b.direction||null;t.authoredElevation=null;t.landGrass=false;}}
    if(!m&&b.family==='ledge'){t.ledgeDirection=b.direction;t.level=b.level;}
   }
   overrides.set(k,{after:b?null:a,stack:b?[]:v.stack||[],depth:!!(a&&solidAsset(a))});if(b&&v.stack?.length)extras.set(k,v.stack);
  }else if(v.stack?.length){if(prior&&!before)overrides.set(k,{...prior,stack:[...(prior.stack||[]),...v.stack]});else extras.set(k,v.stack);}
  if(v.stack?.some(solidAsset))setBlock(true);
  if(own(v,'habitat')){
   const h=v.habitat;if(h&&((material==='water')!==(h.kind==='water')||h.kind==='land'&&!['grass','yard','snow','sand','beach','swamp','rice','desert'].includes(material)))throw Error('Habitat does not match progressive terrain '+k);
   if(m){m.encounters??={};m.encounterConfig??={};if(h){m.encounters[l]=h.kind;m.encounterConfig[l]=copy(h.config)}else{delete m.encounters[l];delete m.encounterConfig[l]}}
   else{t.encounter=h?.kind||null;t.encounterConfig=copy(h?.config)||null;t.landGrass=h?.kind==='land';}
  }else if(own(v,'terrain')&&!['grass','yard','snow','sand','beach','swamp','rice','desert','water'].includes(material)){
   if(m){delete m.encounters?.[l];delete m.encounterConfig?.[l]}else{t.encounter=null;t.encounterConfig=null;t.landGrass=false;}
  }
  if(v.collision){if(m)(m.editorCollision??={})[l]=v.collision;else t.editorCollision=v.collision;}
  if(t)surface.setWorldEditTile(x,y,t);
 }
 function joins(){for(const {p} of original.values()){
  const a=structureAt(p);if(!a||a.family&&a.family!=='fence')continue;const style=a.style;if(!style)continue;
  let mask=0;for(let i=0;i<4;i++){const [dx,dy]=CARD[i],n=structureAt({map:p.map,x:p.x+dx,y:p.y+dy}),axis=i%2?'horizontal':'vertical';if(n&&n.style===style&&(!n.family||n.family==='fence')&&(!a.axis||a.axis===axis)&&(!n.axis||n.axis===axis))mask|=1<<i;}
  const m=mapFor(p),l=lk(p.x,p.y),rec={...a,mask};if(m){if(m.editorWorldConstruction?.[l])m.editorWorldConstruction[l]=rec;else if(m.residentialYards?.fences?.[l])m.residentialYards.fences[l]=rec;}else surface.setWorldEditTile(p.x,p.y,{...surface.regionalTile(p.x,p.y),worldEditConstruction:rec});
 }}
 let active=null;
 function activate(n){if(n!==null&&!stages.has(n))throw Error('Unknown construction stage');if(n===active)return false;const prev=active;restoreBase();try{if(n!==null){for(const v of stages.get(n).values())applyCell(v);joins()}active=n;return true}catch(e){restoreBase();if(prev!==null){for(const v of stages.get(prev).values())applyCell(v);joins()}active=prev;throw e}}
 const layers=Object.freeze({...worldEdits,sceneryAt:(map,x,y)=>overrides.get(key(map,x,y))||worldEdits?.sceneryAt(map,x,y)||null});
 function recover(nav,p,cap){
  if(!p||!boundary.has(cellKey(p))||nav.valid(p,cap))return null;
  // Do not teleport across a gate, seam or a row of newly blocked tiles.
  for(const [dx,dy] of CARD){const q={map:p.map,x:p.x+dx,y:p.y+dy};if(!inMap(q)||protectedAt(q)||!nav.valid(q,cap)||p.map!=='region'&&!nav.localElevationStep(p.map,p.x,p.y,q.x,q.y))continue;if(nav.restore(q,cap))return q}
  return null;
 }
 return {layers,activate,active:()=>active,stageFor,recover,contains:p=>!!p&&boundary.has(cellKey(p)),extraAt:(map,x,y)=>extras.get(key(map,x,y))||null,decorIds,treePaths,counts:[0,1,2,3,4].map(n=>stages.get(n).size),boundarySize:boundary.size};
}
async function load(ctx){
 const r=await fetch(FILE+'?v=11.34.7',{cache:'no-store'});if(r.status===404)return null;if(!r.ok)throw Error('Progressive layout unavailable ('+r.status+')');
 const raw=await r.json();await verifyBase(raw.base);const plan=create(raw,ctx);
 if(plan.decorIds.size&&!await root.CRITTERS_DECOR_BENCHMARK.loadArt([...plan.decorIds]))throw Error('Progressive scenery artwork unavailable');
 if(!await root.HoshinoFences.load())throw Error('Progressive fence artwork unavailable');
 return plan;
}
root.CRITTERS_PROGRESSIVE_RUNTIME=Object.freeze({FILE,create,load,stageFor});
})(typeof window==='undefined'?globalThis:window);
