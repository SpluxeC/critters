/* Temporary developer map editor. All edits are portable, versioned map patches,
   separate from the adventure save. Remove the UI without discarding the exported data. */
window.createCrittersMapEditor=function(api){
 'use strict';
 const STORE='critters-map-editor-v1',assets=Array.isArray(window.CRITTERS_EDITOR_ASSETS)?window.CRITTERS_EDITOR_ASSETS:[],allowed=new Set(assets);
 const animationDefs=Array.isArray(window.CRITTERS_EDITOR_ANIMATIONS)?window.CRITTERS_EDITOR_ANIMATIONS:[],animations=new Map(animationDefs.map(a=>[a.id,a]));
 const animatedItems=animationDefs.map(a=>({kind:'art',art:a.frames[0],label:a.label,category:'Animated Assets',animation:a.id}));
 const tileArt=['grass-plain','dirt-path','outdoor-tree-1-026','house-terracotta','wall-1','wooden-chest-closed','paddy-01','outdoor-flowers-grass-1-045','wood-floor-01','counter-straight','tatami-01','tall-grass-01','rock-small','water-01','hedge-horizontal','gate-lattice','stone-path-full',"assets/editor-terrain/stairs-north.svg","assets/editor-terrain/stairs-east.svg","assets/editor-terrain/stairs-south.svg","assets/editor-terrain/stairs-west.svg","assets/editor-terrain/cliff-north.svg","assets/editor-terrain/cliff-east.svg","assets/editor-terrain/cliff-south.svg","assets/editor-terrain/cliff-west.svg","assets/editor-terrain/ledge-north.svg","assets/editor-terrain/ledge-east.svg","assets/editor-terrain/ledge-south.svg","assets/editor-terrain/ledge-west.svg","assets/editor-terrain/void.svg","assets/outdoor-scenery/outdoor-fence-1-082.png","grass-plain"];
 const title=p=>p.split('/').pop().replace(/\.[^.]+$/,'').replace(/-/g,' ');
 const tileItems=Object.entries(api.tileTypes).map(([name,value])=>({kind:'tile',value,label:name==='void'?'Empty space / erase land':name.replace(/([a-z])([A-Z])/g,'$1 $2'),art:api.artPath(tileArt[value]),category:value===api.tileTypes.raisedGrass||value>=17&&value<=28?'Elevation tiles':'Tiles'}));
 const wildItems=tileItems.filter(p=>[api.tileTypes.tall,api.tileTypes.rice,api.tileTypes.flower,api.tileTypes.stone,api.tileTypes.grass,api.tileTypes.water].includes(p.value)).map(p=>({...p,wild:true,label:'Wild encounter: '+p.label,category:'Wild Encounter Assets'}));
 const artItems=assets.filter(path=>!path.startsWith('assets/editor-terrain/')).map(path=>({kind:'art',art:path,label:title(path),category:path.startsWith('assets2/')?path.split('/')[1]:path.includes('/outdoor-scenery/')?'outdoor scenery':path.includes('/residential-furniture/')?'furniture':/\/npc-/.test(path)?'NPC sprites':'terrain and buildings'}));
 const blank=()=>({version:1,areas:{}});
 const encounterCache=new Map();
 function normalizeEncounter(raw){if(raw==='off'||raw?.off)return 'off';if(typeof raw==='string'){try{raw=JSON.parse(raw)}catch{return null}}if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;if(raw.off===true)return 'off';if(raw.pool&&!(typeof raw.pool==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(raw.pool)))return null;if(raw.rate!==undefined&&(!Number.isFinite(raw.rate)||raw.rate<.001||raw.rate>.35))return null;if((raw.min!==undefined||raw.max!==undefined)&&!(Number.isInteger(raw.min)&&Number.isInteger(raw.max)&&raw.min>=1&&raw.max<=100&&raw.min<=raw.max))return null;const rule={};if(typeof raw.pool==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(raw.pool))rule.pool=raw.pool;if(Number.isFinite(raw.rate)&&raw.rate>=.001&&raw.rate<=.35)rule.rate=raw.rate;if(Number.isInteger(raw.min)&&Number.isInteger(raw.max)&&raw.min>=1&&raw.max<=100&&raw.min<=raw.max){rule.min=raw.min;rule.max=raw.max}if(Array.isArray(raw.times)){const times=[...new Set(raw.times.filter(t=>['dawn','day','dusk','night'].includes(t)))].sort();if(raw.times.length&&!times.length)return null;if(times.length)rule.times=times}if(Array.isArray(raw.species)){const ids=[...new Set(raw.species.filter(t=>typeof t==='string'&&/^[a-zA-Z0-9_.:-]{1,100}$/.test(t)))].slice(0,24).sort();if(raw.species.length&&!ids.length)return null;if(ids.length)rule.species=ids}return JSON.stringify(rule)}
 function encounterAt(id,x,y){const raw=data.areas[id]?.encounters?.[x+','+y];if(!raw)return null;if(raw==='off')return {off:true};if(!encounterCache.has(raw)){if(encounterCache.size>=512)encounterCache.clear();try{encounterCache.set(raw,JSON.parse(raw))}catch{return null}}return encounterCache.get(raw)}
 function writeEncounter(id,x,y,rule){const p=areaPatch(id,true),k=x+','+y;if(rule)(p.encounters||(p.encounters={}))[k]=rule;else if(p.encounters){delete p.encounters[k];if(!Object.keys(p.encounters).length)delete p.encounters}}
 const LAYOUT_EXTRA=64,LAYOUT_STEP=32;
 function normalizeLayout(raw){
  if(raw==null)return undefined;
  if(!api.layoutBase)throw Error('World dimensions require the updated game renderer.');
  const base=api.layoutBase(),out={};
  for(const key of ['cols','rows']){
   const v=raw[key];if(!Array.isArray(v)||v.length!==base[key].length||v.some((n,i)=>!Number.isInteger(n)||n<base[key][i]||n>base[key][i]+LAYOUT_EXTRA))throw Error('Invalid world dimensions.');
   out[key]=v.slice();
  }
  return ['cols','rows'].every(k=>out[k].every((n,i)=>n===base[k][i]))?undefined:out;
 }
 function layoutFor(raw){return raw||api.layoutBase?.()}
 function layoutFitsPlayer(raw){const p=api.layoutPlayer?.();if(!p||!api.sizeForLayout)return true;const b=api.sizeForLayout(p.area,raw);return p.x>=0&&p.y>=0&&p.x<b.w&&p.y<b.h}
 function geometryChanged(a,b){return JSON.stringify(a||null)!==JSON.stringify(b||null)}
 function clearGeometrySelections(){playtestPoint=null;syncPlaytest();routeStart=null;routeEnd=null;routeResult=null;cancelElevation();cancelLinear();cancelScenery();cancelStroke();cancelRegionDrag();cancelTransfer();clipboard=null;region=null;regionCache=null;moveFrom=null;hoverPoint=null;}
 const clone=x=>JSON.parse(JSON.stringify(x));
 const isInt=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi;
 const WORLD='@world',areaNames=new Set(api.areas().map(a=>a.id).filter(id=>id!==WORLD));
 function normalizeAnimRule(raw,animation,type){
  const a=animations.get(animation);if(!a||type==='npc'||type==='chest'||!raw||typeof raw!=='object'||!['continuous','ambient','contact','proximity','interaction','conditional','event'].includes(raw.trigger))return null;
  let trigger=raw.trigger;if(trigger==='contact'&&type!=='decoration')return null;if(trigger==='interaction'&&type!=='sign')return null;
  const playback=['once','loop','reverse','hold'].includes(raw.playback)?raw.playback:'once',speed=Number(raw.speed),radius=Number(raw.radius);
  const passable=!!raw.passable&&trigger==='interaction'&&a.kind==='door'&&type==='sign';
  const condition=trigger==='conditional'?(['night','day','dawn','dusk'].includes(raw.condition)?raw.condition:'night'):trigger==='event'?(['intro','badge','champion'].includes(raw.condition)?raw.condition:'badge'):'';
  return {trigger,playback:passable?'hold':trigger==='continuous'||trigger==='ambient'?'loop':playback,speed:Number.isFinite(speed)?Math.max(.25,Math.min(4,speed)):1,radius:isInt(radius,1,8)?radius:2,condition,persistent:!passable&&trigger==='event'&&!!raw.persistent,passable,autoClose:passable&&raw.autoClose!==false};
 }
 function animFields(raw,animation,type){const rule=normalizeAnimRule(raw,animation,type);return rule?{animRule:rule}:{}}
 function sanitize(raw){
  if(!raw||raw.version!==1||!raw.areas||typeof raw.areas!=='object'||Array.isArray(raw.areas))throw Error('Unsupported map patch file.');
  const out=blank(),layout=normalizeLayout(raw.layout);if(layout)out.layout=layout;
  for(const [area,src] of Object.entries(raw.areas)){
   if(!areaNames.has(area)||!src||typeof src!=='object')continue;
   const {w,h}=api.sizeForLayout?api.sizeForLayout(area,out.layout):api.size(area),a={tiles:{},native:{},added:[]};
   for(const [key,t] of Object.entries(src.tiles||{})){
    if(!/^\d+,\d+$/.test(key))continue;const [x,y]=key.split(',').map(Number);
    if(isInt(x,0,w-1)&&isInt(y,0,h-1)&&isInt(t,0,Math.max(...Object.values(api.tileTypes))))a.tiles[key]=t;
   }
   for(const [key,p] of Object.entries(src.native||{})){
    if(!/^(npc|interior|object|route|yard|public|building):[a-zA-Z0-9_ ,.:/-]+$/.test(key)||key.length>220||!p||typeof p!=='object')continue;
    const change={};if(p.deleted===true)change.deleted=true;
    if(isInt(p.x,0,w-1)&&isInt(p.y,0,h-1)){change.x=p.x;change.y=p.y}
    if(allowed.has(p.art))change.art=p.art;
    if(Object.keys(change).length)a.native[key]=change;
   }
   for(const p of Array.isArray(src.added)?src.added.slice(0,10000):[]){
    if(!p||typeof p.id!=='string'||!/^editor-[a-zA-Z0-9-]+$/.test(p.id)||!allowed.has(p.art)||!['decoration','solid','sign','chest','npc'].includes(p.type))continue;
    if(!isInt(p.x,0,w-1)||!isInt(p.y,0,h-1)||!isInt(p.w,1,16)||!isInt(p.h,1,16)||p.x+p.w>w||p.y+p.h>h||a.added.some(o=>o.id===p.id))continue;
    a.added.push({id:p.id,type:p.type,art:p.art,x:p.x,y:p.y,w:p.w,h:p.h,text:String(p.text||'').slice(0,400),reward:p.type==='chest'?'Potion':null,...(animations.get(p.animation)?.frames[0]===p.art?{animation:p.animation,...animFields(p.animRule,p.animation,p.type)}:{})});
   }
   for(const [k,v] of Object.entries(src.encounters||{})){if(!/^\d+,\d+$/.test(k))continue;const [x,y]=k.split(',').map(Number),rule=normalizeEncounter(v);if(rule&&isInt(x,0,w-1)&&isInt(y,0,h-1))(a.encounters||(a.encounters={}))[k]=rule}
   if(Object.keys(a.tiles).length||Object.keys(a.native).length||a.added.length||Object.keys(a.encounters||{}).length)out.areas[area]=a;
  }return out;
 }
 let data=blank(),loadError='';
 try{const stored=localStorage.getItem(STORE);if(stored)data=sanitize(JSON.parse(stored))}catch(e){loadError='Stored edits could not be loaded: '+e.message}
 const LAYERS=[['terrain','Terrain'],['elevation','Elevation'],['buildings','Buildings'],['scenery','Scenery / furniture'],['animated','Animated placed assets'],['interactables','Interactables'],['npcs','NPCs'],['encounters','Wild encounters'],['collision','Collision overlay']];
 const layerState=Object.fromEntries(LAYERS.map(([id])=>[id,{visible:!['encounters','collision'].includes(id),locked:false}]));
 const PREF=STORE+'-layers',JOURNAL=STORE+'-history',CHECKPOINT=STORE+'-checkpoint',HISTORY_BUDGET=600000;
 const BOOKMARK_STORE=STORE+'-bookmarks',BOOKMARK_LIMIT=100,NAV_LIMIT=30;
 const PREFAB_STORE=STORE+'-prefabs',PREFAB_LIMIT=100,PREFAB_BYTES=1500000,PREFAB_CELLS=16000,PREFAB_OBJECTS=2000;
 let saveState='Local edits ready',journalWarning='',active=false,area='',camera={x:0,y:0,z:32},tool='pan',selected=null,moveFrom=null,undo=[],redo=[],root,canvas,ctx,filter='',category='All',page=0,placeType='decoration',drag=null,pointers=new Map(),lastDraw=0,dirty=true,session=null,previewImages=[],lastPreview=-Infinity,desktopMedia=null,desktopMode=false,desktopCleanup=null,inputCleanup=null,hoverPoint=null,spacePan=false,previewArt=null,previewArtPath='',contextCell=null,stroke=null,variantItems=[],region=null,regionDrag=null,regionCache=null,clipboard=null,transfer=null,transferPreview=null,revision=0,bookmarks=[],navBack=[],navForward=[],overviewCache=null,overviewLast=-Infinity,overviewDrag=null,overviewSignature='',navFilter='',prefabs=[],prefabSelected=null,sceneryPlan=null,sceneryImages=new Map(),linearStroke=null,linearHover=null,elevationPlan=null,areaPlan=null,animationTarget=null,placementAnimationRule=null;
 const apiEditor={get active(){return active},get layout(){return data.layout},layerVisible:id=>layerState[id]?.visible!==false,get data(){return data},get nativeData(){return data.areas},enter,exit,tick,resumePlaytest,encounterAt,areaPatch,patchList,nativeChange,added,applyTilePatch,hasEdits};
 function areaPatch(id,create=false){return data.areas[id]||(create?(data.areas[id]={tiles:{},native:{},added:[]}):{tiles:{},native:{},added:[]})}
 function hasEdits(id){const p=data.areas[id];return !!p&&(Object.keys(p.tiles).length||Object.keys(p.native).length||p.added.length||Object.keys(p.encounters||{}).length)}
 function nativeChange(id,ref){return areaPatch(id).native[ref]||null}
 function added(id){return areaPatch(id).added}
 function patchList(id,items,refOf){const changes=data.areas[id]?.native;if(!changes||!Object.keys(changes).length)return items;return items.flatMap((o,i)=>{const ref=refOf(o,i),p=changes[ref];if(p?.deleted)return [];return [{...o,...(p?.x!==undefined?{x:p.x,y:p.y}:{}),...(p?.art?{art:p.art,name:p.art,editorArt:p.art}:{}),editorRef:ref}]})}
 function applyTilePatch(id,tiles){for(const [k,v] of Object.entries(areaPatch(id).tiles)){const [x,y]=k.split(',').map(Number);if(tiles[y]&&x<tiles[y].length)tiles[y][x]=v}}
 function el(id){return root?.querySelector('#'+id)}
 function status(text){if(root)el('meStatus').textContent=text}
 function refresh(){api.refresh();cancelElevation();cancelLinear();cancelScenery();revision++;regionCache=null;transferPreview=null;overviewCache=null;overviewSignature='';dirty=true}
 function checksum(v){let h=2166136261;for(let i=0;i<v.length;i++)h=Math.imul(h^v.charCodeAt(i),16777619);return (h>>>0).toString(36)+':'+v.length}
 function loadEditorPreferences(){
  try{const prefs=JSON.parse(localStorage.getItem(PREF)||'null');for(const [id] of LAYERS){if(typeof prefs?.[id]?.visible==='boolean')layerState[id].visible=prefs[id].visible;if(typeof prefs?.[id]?.locked==='boolean'&&id!=='collision')layerState[id].locked=prefs[id].locked}}catch{}
  try{const j=JSON.parse(localStorage.getItem(JOURNAL)||'null');if(j?.version===1&&j.signature===checksum(JSON.stringify(data))){const valid=e=>e&&typeof e.snapshot==='string'&&e.snapshot.length<=HISTORY_BUDGET&&typeof e.label==='string';undo=(Array.isArray(j.undo)?j.undo:[]).filter(valid).slice(-60);redo=(Array.isArray(j.redo)?j.redo:[]).filter(valid).slice(-60)}}catch{}
 }
 function savePreferences(){try{localStorage.setItem(PREF,JSON.stringify(layerState))}catch{}}
 function persist(){
  const serialized=JSON.stringify(data);journalWarning='';
  try{localStorage.setItem(STORE,serialized)}catch(e){
   try{localStorage.removeItem(JOURNAL);localStorage.setItem(STORE,serialized)}catch{saveState='Unsaved — export JSON';syncHistory();status('Local storage is unavailable. Export JSON to preserve these edits.');return false}
  }
  saveState='Saved locally';
  try{
   let u=[],r=[],budget=HISTORY_BUDGET;
   for(let i=undo.length-1;i>=0;i--){const n=undo[i].snapshot.length+undo[i].label.length+100;if(n>budget)break;budget-=n;u.unshift(undo[i])}
   for(let i=redo.length-1;i>=0;i--){const n=redo[i].snapshot.length+redo[i].label.length+100;if(n>budget)break;budget-=n;r.unshift(redo[i])}
   localStorage.setItem(JOURNAL,JSON.stringify({version:1,signature:checksum(serialized),undo:u,redo:r}));
   if(u.length<undo.length||r.length<redo.length)journalWarning='Older history is session-only.';
  }catch{journalWarning='History is session-only (storage limit).';try{localStorage.removeItem(JOURNAL)}catch{}}
  syncHistory();return true;
 }
 function change(action,msg){
  const previous=JSON.stringify(data),oldLayout=data.layout;try{action();if(geometryChanged(oldLayout,data.layout)&&!layoutFitsPlayer(data.layout))throw Error('Move the player onto original land before shrinking or restoring world dimensions.')}catch(e){data=JSON.parse(previous);throw e}if(previous===JSON.stringify(data))return;
  if(geometryChanged(oldLayout,data.layout)){clearGeometrySelections();markStripBookmarks(changedLayoutAreas(oldLayout,data.layout))}
  undo.push({snapshot:previous,label:msg||'Edit',at:Date.now()});if(undo.length>60)undo.shift();redo=[];refresh();const ok=persist();sync();if(ok)status(msg||'Edit saved locally.');
 }
 function history(from,to){
  cancelStroke();cancelTransfer();if(!from.length)return;
  const entry=from[from.length-1];let restored;try{restored=sanitize(JSON.parse(entry.snapshot))}catch(e){status('Invalid history entry.');return}
  if(geometryChanged(data.layout,restored.layout)){if(!layoutFitsPlayer(restored.layout))return status('Move the player onto original land before undoing world dimensions.');clearGeometrySelections();markStripBookmarks(changedLayoutAreas(data.layout,restored.layout))}
  to.push({snapshot:JSON.stringify(data),label:entry.label,at:entry.at});from.pop();data=restored;moveFrom=null;refresh();if(canvas)clampCamera();const ok=persist();sync();if(ok)status('History restored: '+entry.label);
 }
 loadEditorPreferences();loadBookmarks();loadPrefabs();
 function tileLayer(t){
  const T=api.tileTypes;if(t===T.raisedGrass||t>=17&&t<=28)return 'elevation';
  if([T.roof,T.wall,T.door].includes(t))return 'buildings';
  if([T.tree,T.rock,T.hedge,T.gate,T.desk,T.mat,T.fence].includes(t))return 'scenery';return 'terrain';
 }
 function objectLayer(o){
  if(o.layer)return o.layer;const ref=o.ref||'';
  if(o.type==='npc'||ref.startsWith('npc:'))return 'npcs';
  if(['sign','chest'].includes(o.type)||/^(object|route):/.test(ref))return 'interactables';
  if(ref.startsWith('building:'))return 'buildings';if(o.animation)return 'animated';return 'scenery';
 }
 function editableLayer(id){return layerState[id]?.visible!==false&&!layerState[id]?.locked}
 function editableTile(old,next){return editableLayer('terrain')&&editableLayer(tileLayer(old))&&editableLayer(tileLayer(next))}
 function editableObject(o){return editableLayer(objectLayer(o))&&(!o.animation||editableLayer('animated'))}
 function visibleObject(o){return layerState[objectLayer(o)]?.visible!==false&&(!o.animation||layerState.animated.visible)}
 function anyLocked(){return LAYERS.some(([id])=>layerState[id].locked)}
 function syncHistory(){
  if(!el('meHistoryList'))return;
  el('meSaveState').textContent=saveState+(journalWarning?' · '+journalWarning:'');
  el('meHistoryCount').textContent=undo.length+' undo / '+redo.length+' redo';
  const list=el('meHistoryList');list.replaceChildren();
  for(const e of undo.slice(-8).reverse()){const li=document.createElement('li');li.textContent=e.label;list.append(li)}
  if(!undo.length){const li=document.createElement('li');li.textContent='No edits in history';list.append(li)}
 }
 function setupLayers(){
  const panel=document.createElement('section');panel.className='meLayerPanel';panel.innerHTML='<details open><summary>Layers</summary><div id="meLayerRows"></div><button id="meShowAll" type="button">Show all</button> <button id="meUnlockAll" type="button">Unlock all</button></details><details><summary>Editing history</summary><small id="meHistoryCount"></small><ol id="meHistoryList"></ol><small id="meSaveState" role="status"></small><div><button id="meCheckpoint" type="button">Save checkpoint</button> <button id="meRestoreCheckpoint" type="button">Restore checkpoint</button></div></details>';el('meSidebar').append(panel);
  const style=document.createElement('style');style.textContent='#crittersMapEditor .meLayerPanel{display:grid;gap:8px;border-top:1px solid #628775;padding-top:8px}#crittersMapEditor .meLayerPanel details{padding:5px;background:#1a322a;border-radius:5px}#crittersMapEditor .meLayerPanel summary{cursor:pointer;font-weight:700;margin-bottom:5px}#crittersMapEditor .meLayerRow{display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:4px;padding:3px 0;font-size:11px}#crittersMapEditor .meLayerRow button{font-size:10px;min-height:26px;padding:3px 5px}#crittersMapEditor #meHistoryList{padding-left:18px;font-size:11px;overflow-wrap:anywhere}#crittersMapEditor #meSaveState{display:block;margin:5px 0}';root.append(style);
  const redraw=()=>{cancelElevation();cancelLinear();cancelScenery();cancelStroke();cancelRegionDrag();cancelTransfer();moveFrom=null;regionCache=null;savePreferences();dirty=true;renderRows();syncHistory();syncRegion();syncResize();syncScenery();syncLinear();syncElevation();syncAreaGenerator();syncEncounters();syncAnimationPanel()};
  function renderRows(){
   const rows=el('meLayerRows');rows.replaceChildren();
   for(const [id,label] of LAYERS){
    const row=document.createElement('div');row.className='meLayerRow';const name=document.createElement('span');name.textContent=label;row.append(name);
    const show=document.createElement('button');show.type='button';show.textContent=layerState[id].visible?'Hide':'Show';show.setAttribute('aria-label',show.textContent+' '+label);show.setAttribute('aria-pressed',String(layerState[id].visible));show.onclick=()=>{layerState[id].visible=!layerState[id].visible;redraw()};row.append(show);
    if(id!=='collision'){const lock=document.createElement('button');lock.type='button';lock.textContent=layerState[id].locked?'Locked':'Unlocked';lock.setAttribute('aria-label',lock.textContent+' '+label);lock.setAttribute('aria-pressed',String(layerState[id].locked));lock.classList.toggle('active',layerState[id].locked);lock.onclick=()=>{layerState[id].locked=!layerState[id].locked;redraw()};row.append(lock)}
    rows.append(row);
   }
  }
  el('meShowAll').onclick=()=>{for(const [id] of LAYERS)if(id!=='collision')layerState[id].visible=true;redraw()};
  el('meUnlockAll').onclick=()=>{for(const [id] of LAYERS)layerState[id].locked=false;redraw()};
  el('meCheckpoint').onclick=()=>{try{localStorage.setItem(CHECKPOINT,JSON.stringify(data));status('Checkpoint saved locally.')}catch{status('Not enough storage for checkpoint. Use Export JSON instead.')}};
  el('meRestoreCheckpoint').onclick=()=>{if(anyLocked())return status('Unlock layers before restoring a whole-world checkpoint.');try{const raw=localStorage.getItem(CHECKPOINT);if(!raw)return status('No checkpoint saved.');const next=sanitize(JSON.parse(raw));if(confirm('Restore the saved checkpoint? This replaces current edits and can be undone.'))change(()=>{data=next},'Checkpoint restored.')}catch(e){status('Checkpoint unavailable: '+e.message)}};
  renderRows();syncHistory();
 }
 function selectTool(t){if(t!=='anim'&&animationTarget){animationTarget=null;loadAnimationControls(placementAnimationRule)}cancelElevation();cancelLinear();cancelScenery();cancelStroke();cancelRegionDrag();if(t!=='region')cancelTransfer();tool=t;moveFrom=null;sync();dirty=true;updateCursor();status(t==='anim'?'Click an existing placed animated object to edit its trigger.':t==='linear'?'Drag to draw connected terrain. Red cells block the entire stroke.':t==='region'?'Drag a rectangle to select a region. Use the Region panel for bulk edits.':t==='move'?'Tap an object or tile, then its destination.':t==='swap'?'Select an asset or tile, then tap what you want to replace.':t==='delete'?'Tap an object or tile to delete.':t==='pick'?'Tap a tile or object to sample its appearance.':t==='place'?'Click or drag to paint. Middle mouse or Space+drag pans.':'Drag to pan. Pinch or scroll to zoom.')}
 function choose(item){cancelElevation();cancelLinear();cancelScenery();if(item.kind==='prefab'){activatePrefab(item.prefab);return}cancelStroke();if(transfer?.prefabId)cancelTransfer();prefabSelected=null;selected=item;moveFrom=null;animationTarget=null;placementAnimationRule=null;loadAnimationControls(null);const a=animations.get(item.animation);if(a&&tool!=='swap'){placeType=a.defaultType;el('meType').value=placeType;el('meW').value=String(a.w);el('meH').value=String(a.h);}if(item.kind==='art'&&/\/npc-[^/]+\.png$/.test(item.art)){placeType='npc';el('meType').value=placeType}if(item.wild){tool='place';el('mePaintMode').value='normal';if(!layerState.encounters.visible)root?.querySelector('[aria-label="Show Wild encounters"]')?.click();if(el('meEncounterPanel'))el('meEncounterPanel').open=true}else if(tool!=='swap'&&tool!=='region')tool='place';sync();renderLibrary();closeBrowser();dirty=true;status('Selected: '+item.label+(tool==='region'?' — available for bulk edits.':' — click or drag to paint.'))}
 function clearSelection(){animationTarget=null;placementAnimationRule=null;cancelElevation();cancelLinear();cancelScenery();cancelStroke();cancelRegionDrag();cancelTransfer();region=null;regionCache=null;selected=null;moveFrom=null;tool='pan';sync();renderLibrary();dirty=true;status('Selection cleared.')}
 function sync(){
  if(!root)return;
  root.querySelectorAll('[data-me-tool]').forEach(b=>{b.classList.toggle('active',b.dataset.meTool===tool);b.setAttribute('aria-pressed',String(b.dataset.meTool===tool))});
  el('meSelected').textContent=selected?'Selected: '+selected.label:'No asset selected';
  el('meUndo').disabled=!undo.length;el('meRedo').disabled=!redo.length;
  el('meZoomText').textContent=(camera.z<1?camera.z.toFixed(2):Math.round(camera.z))+' px/tile';
  updateCursor();syncBrush();syncHistory();syncRegion();syncResize();syncNavigation();syncPrefabs();syncScenery();syncLinear();syncElevation();syncAreaGenerator();syncEncounters();syncAnimationPanel();syncRoutePanel();
  el('meAreaName').textContent=(area===WORLD?'Entire overworld':area)+' · '+api.size(area).w+' × '+api.size(area).h;
 }
 function renderLibrary(){
  const prefabItems=allPrefabs().map(p=>({kind:'prefab',prefab:p,label:p.name,category:'Prefabs',art:''}));
  const source=category==='Wild Encounter Assets'?wildItems:category==='Prefabs'?prefabItems:category==='Tiles'?tileItems:category==='Elevation tiles'?tileItems.filter(p=>p.category==='Elevation tiles'):category==='Animated Assets'?animatedItems:category==='All'?[...tileItems,...wildItems,...animatedItems,...prefabItems,...artItems]:artItems.filter(p=>p.category===category);
  const entries=source.filter(p=>(p.label+' '+(p.art||'')+' '+(p.prefab?.group||'')).toLowerCase().includes(filter.toLowerCase()));
  const pages=Math.max(1,Math.ceil(entries.length/60));page=Math.max(0,Math.min(pages-1,page));
  const grid=el('meLibrary');grid.replaceChildren();previewImages=[];
  for(const item of entries.slice(page*60,page*60+60)){
   const b=document.createElement('button');b.type='button';b.className='meAsset';b.title=item.art||item.label;
   if(item.kind==='prefab'){if(prefabSelected===item.prefab.id)b.classList.add('active');b.append(prefabThumbnail(item.prefab));const label=document.createElement('span');label.textContent=item.label+' · '+item.prefab.w+' × '+item.prefab.h;b.append(label);b.onclick=()=>choose(item);grid.append(b);continue}
   if(selected&&selected.kind===item.kind&&(item.kind==='tile'?selected.value===item.value&&!!selected.wild===!!item.wild:selected.art===item.art&&selected.animation===item.animation))b.classList.add('active');
   const img=document.createElement('img');img.loading='lazy';img.alt=item.label;img.src=item.art||'';
   if(item.kind==='tile'){img.style.background=api.tileColor(item.value);img.onerror=()=>{img.style.visibility='hidden';b.style.background=api.tileColor(item.value)}}
   else img.onerror=()=>{img.alt='Preview unavailable';img.removeAttribute('src')};
   const a=animations.get(item.animation)||(item.kind==='tile'&&[2,6,11,13].includes(item.value)?{kind:item.value===13?'water':'sway',frames:[item.art]}:null);if(a){const preview=document.createElement('div');preview.className='meAnimatedPreview meAnim-'+a.kind;preview.append(img);if(a.frames.length>1){for(const path of a.frames){const frame=new Image();frame.src=path}previewImages.push({img,a,index:0})}b.append(preview)}else b.append(img);
   const label=document.createElement('span');label.textContent=item.label+(item.kind==='tile'?' (tile)':a?' · animated':'');b.append(label);b.onclick=()=>choose(item);grid.append(b);
  }
  el('mePage').textContent=(page+1)+' / '+pages+' · '+entries.length;el('mePrev').disabled=page===0;el('meNext').disabled=page>=pages-1;
 }
 function openBrowser(){el('meBrowser').hidden=false;renderLibrary();el('meLibrary').scrollTop=0;dirty=true}
 function closeBrowser(force=false){if(el('meBrowser')&&(!desktopMode||force))el('meBrowser').hidden=true;dirty=true;canvas?.focus({preventScroll:true})}
 /* Desktop workspace is editor-only. Reuse the same live controls and patch store. */
 function setupDesktop(){
  const style=document.createElement('style');
  style.textContent=`
#crittersMapEditor .meDesktopOnly{display:none}
#crittersMapEditor.meDesktop{--meAssets:272px;--meProps:240px;background:#172822}
#crittersMapEditor.meDesktop .meDesktopOnly{display:flex}
#crittersMapEditor.meDesktop .meHeader{flex-wrap:nowrap;min-height:47px;padding:7px 10px}
#crittersMapEditor.meDesktop .meToolbar{flex:0 0 auto;align-items:center;gap:8px;padding:6px 10px;background:#203a30;border-bottom:1px solid #628775}
#crittersMapEditor.meDesktop .meToolbar .meTools{display:flex;gap:5px}
#crittersMapEditor.meDesktop .meToolbar .meTools button{min-width:58px}
#crittersMapEditor.meDesktop .meBody{flex-direction:row}
#crittersMapEditor.meDesktop .meBrowser{position:relative;inset:auto;z-index:auto;flex:0 0 var(--meAssets);width:var(--meAssets);min-width:0;padding:10px;border-right:1px solid #628775}
#crittersMapEditor.meDesktop .meBrowserHead{font-size:12px;gap:6px}
#crittersMapEditor.meDesktop .meBrowser .meFilters{display:grid;grid-template-columns:minmax(0,1fr)}
#crittersMapEditor.meDesktop .meBrowser .meFilters select{max-width:none;width:100%}
#crittersMapEditor.meDesktop .meBrowser .meFilters input{font-size:13px}
#crittersMapEditor.meDesktop .meBrowser .meLibrary{min-height:0!important;flex:1 1 0!important;grid-template-columns:repeat(auto-fill,minmax(var(--meThumb,100px),1fr));gap:6px}
#crittersMapEditor.meDesktop .meBrowser .meAsset{min-height:100px}
#crittersMapEditor.meDesktop .meSidebar{width:var(--meProps);min-width:0;height:auto;max-height:none;display:flex;flex:0 0 var(--meProps);padding:10px;overflow-y:auto!important}
#crittersMapEditor.meDesktop .meSidebar.meCollapsed{display:none}
#crittersMapEditor.meDesktop .meView{min-width:0}
#crittersMapEditor.meDesktop .meSplitter{display:block;flex:0 0 6px;background:#36564a;cursor:col-resize;touch-action:none;outline-offset:-2px}
#crittersMapEditor.meDesktop .meSplitter:hover,#crittersMapEditor.meDesktop .meSplitter:focus-visible{background:#a4c797}
#crittersMapEditor.meDesktop .meBrowser[hidden]+.meSplitter,#crittersMapEditor.meDesktop .meSplitter.meHidden{display:none}
#crittersMapEditor.meDesktop .meThumbControl{display:flex;align-items:center;gap:6px;font-size:11px;flex-shrink:0}
#crittersMapEditor.meDesktop .meThumbControl input{flex:1;min-width:0;width:100%;padding:0;min-height:24px}
#crittersMapEditor.meDesktop #meBrowseSide{display:none}
#crittersMapEditor.meDesktop .mePropertyHeading{font-weight:700;padding:4px 0}
#crittersMapEditor.meDesktop .meCoords{font-variant-numeric:tabular-nums}
#crittersMapEditor.meDesktop footer{flex-wrap:nowrap}
`;
  root.append(style);
  const body=root.querySelector('.meBody'),browser=el('meBrowser'),sidebar=el('meSidebar'),tools=root.querySelector('.meTools');
  const toolbar=document.createElement('div');toolbar.className='meToolbar meDesktopOnly';toolbar.setAttribute('aria-label','Editor tools');
  root.querySelector('.meHeader').after(toolbar);
  const heading=document.createElement('strong');heading.className='mePropertyHeading meDesktopOnly';heading.textContent='Placement properties';sidebar.prepend(heading);
  const fullscreen=document.createElement('button');fullscreen.type='button';fullscreen.id='meFullscreen';fullscreen.textContent='Fullscreen';root.querySelector('.meHeader').insertBefore(fullscreen,el('meExit'));fullscreen.className='meDesktopOnly';
  const thumb=document.createElement('label');thumb.className='meThumbControl meDesktopOnly';thumb.innerHTML='Thumbnail size <input type="range" min="80" max="150" value="100" aria-label="Asset thumbnail size">';
  browser.querySelector('.meFilters').after(thumb);thumb.firstElementChild.oninput=e=>root.style.setProperty('--meThumb',e.target.value+'px');
  const makeSplitter=(side)=>{
   const bar=document.createElement('div');bar.className='meSplitter meDesktopOnly';bar.tabIndex=0;bar.setAttribute('role','separator');bar.setAttribute('aria-orientation','vertical');bar.setAttribute('aria-label','Resize '+side+' panel');
   const panel=side==='assets'?browser:sidebar,other=side==='assets'?sidebar:browser,prop=side==='assets'?'--meAssets':'--meProps';
   const setWidth=n=>{const max=Math.max(180,Math.min(460,body.clientWidth-(other.getBoundingClientRect().width||0)-300));const v=Math.round(Math.max(180,Math.min(max,n)));root.style.setProperty(prop,v+'px');bar.setAttribute('aria-valuenow',String(v));dirty=true};
   bar.setAttribute('aria-valuemin','180');bar.setAttribute('aria-valuemax','460');bar.setAttribute('aria-valuenow',side==='assets'?'272':'240');
   let start=null;
   bar.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();start={x:e.clientX,w:panel.getBoundingClientRect().width};bar.setPointerCapture(e.pointerId)};
   bar.onpointermove=e=>{if(start)setWidth(start.w+(e.clientX-start.x)*(side==='assets'?1:-1))};
   bar.onpointerup=bar.onpointercancel=bar.onlostpointercapture=()=>{start=null};
   bar.onkeydown=e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();e.stopPropagation();setWidth(panel.getBoundingClientRect().width+(e.key==='ArrowRight'?16:-16)*(side==='assets'?1:-1))};
   return bar;
  };
  const left=makeSplitter('assets'),right=makeSplitter('properties');
  const updateRight=()=>right.classList.toggle('meHidden',sidebar.classList.contains('meCollapsed'));
  el('meLibraryToggle').onclick=()=>{sidebar.classList.toggle('meCollapsed');updateRight();dirty=true};
  const fullscreenChanged=()=>{fullscreen.textContent=document.fullscreenElement===root?'Exit fullscreen':'Fullscreen';dirty=true};
  fullscreen.disabled=typeof root.requestFullscreen!=='function';
  fullscreen.onclick=async()=>{try{if(document.fullscreenElement===root)await document.exitFullscreen();else await root.requestFullscreen()}catch(e){status('Fullscreen unavailable. The editor still fills the browser window.')}};
  document.addEventListener('fullscreenchange',fullscreenChanged);
  desktopMedia=window.matchMedia('(min-width: 900px) and (any-pointer: fine)');
  const layout=()=>{
   desktopMode=desktopMedia.matches;
   root.classList.toggle('meDesktop',desktopMode);
   if(desktopMode){body.prepend(browser,left);body.insertBefore(right,sidebar);toolbar.append(tools);browser.hidden=false;el('meBrowserClose').textContent='Hide';el('meBrowse').textContent='Assets';el('meLibraryToggle').textContent='Properties';updateRight()}
   else{root.insertBefore(browser,root.querySelector('footer'));left.remove();right.remove();sidebar.insertBefore(tools,el('meSelected').parentElement);browser.hidden=true;el('meBrowserClose').textContent='Back to map';el('meBrowse').textContent='Browse assets';el('meLibraryToggle').textContent='Tools'}
   dirty=true;
  };
  el('meBrowserClose').onclick=()=>closeBrowser(true);
  el('meBrowse').onclick=()=>{if(desktopMode&&!browser.hidden)closeBrowser(true);else openBrowser()};
  desktopMedia.addEventListener('change',layout);layout();
  desktopCleanup=()=>{desktopMedia?.removeEventListener('change',layout);document.removeEventListener('fullscreenchange',fullscreenChanged);if(document.fullscreenElement===root)document.exitFullscreen().catch(()=>{});desktopMode=false;desktopMedia=null;desktopCleanup=null};
 }
 function buildUI(){
  root=document.createElement('section');root.id='crittersMapEditor';root.setAttribute('aria-label','Temporary map editor');root.innerHTML='<header class="meHeader"><strong>MAP EDITOR <small>DEV</small></strong><select id="meArea" aria-label="Map area"></select><button id="meUndo">Undo</button><button id="meRedo">Redo</button><button id="meExport">Export JSON</button><button id="meImport">Import</button><input id="meFile" type="file" accept=".json,application/json" hidden><button id="meExit" class="meExit">Exit editor</button></header><div class="meBody"><div class="meView"><canvas id="meCanvas" tabindex="0" aria-label="Editable map"></canvas><div class="meMapControls"><button id="meMinus" aria-label="Zoom out">−</button><span id="meZoomText"></span><button id="mePlus" aria-label="Zoom in">+</button><button id="meFit">Fit</button><label><input id="meGrid" type="checkbox" checked> Grid</label><button id="meLibraryToggle">Tools</button><button id="meBrowse">Browse assets</button></div><div class="meCoords" id="meCoords"></div></div><aside class="meSidebar" id="meSidebar"><div class="meTools"><button data-me-tool="pan">Pan</button><button data-me-tool="place">Place</button><button data-me-tool="delete">Delete</button><button data-me-tool="move">Move</button><button data-me-tool="swap">Swap</button><button data-me-tool="pick">Pick</button><button data-me-tool="region">Region</button><button data-me-tool="linear">Draw</button></div><div class="meSelected"><span id="meSelected"></span><button id="meClear">Clear</button></div><div class="meOptions"><label>Brush shape <select id="meShape"><option value="square">Square / single tile</option><option value="circle">Circle</option><option value="line">Line</option><option value="rect">Rectangle fill</option><option value="bucket">Bucket fill</option></select></label><label>Brush size <select id="meBrush"><option value="1">1 × 1</option><option value="3">3 × 3</option><option value="5">5 × 5</option><option value="7">7 × 7</option><option value="9">9 × 9</option><option value="11">11 × 11</option><option value="13">13 × 13</option><option value="15">15 × 15</option><option value="17">17 × 17</option><option value="19">19 × 19</option><option value="21">21 × 21</option><option value="23">23 × 23</option><option value="25">25 × 25</option><option value="27">27 × 27</option><option value="29">29 × 29</option><option value="31">31 × 31</option></select></label><label>Paint mode <select id="mePaintMode"><option value="normal">Paint / place</option><option value="replace">Replace matching terrain</option><option value="erase">Erase terrain</option></select></label><label id="meSpacingLabel">Asset spacing <input id="meSpacing" type="number" min="1" max="32" value="1" aria-label="Minimum spacing in tiles"></label><div id="meVariantControls"><label><input id="meRandom" type="checkbox"> Random asset palette</label><button id="meVariantAdd" type="button">Add selected asset</button><button id="meVariantClear" type="button">Clear palette</button><small id="meVariantCount"></small></div><label>Place as <select id="meType"><option value="decoration">Scenery (walkable)</option><option value="solid">Solid object</option><option value="sign">Interactable / sign</option><option value="chest">Supply chest (Potion)</option><option value="npc">NPC (dialogue)</option></select></label><label>Size <input id="meW" type="number" value="1" min="1" max="16" aria-label="Width in tiles"> × <input id="meH" type="number" value="1" min="1" max="16" aria-label="Height in tiles"></label><label>Dialogue <input id="meText" maxlength="400" placeholder="Optional interaction text"></label></div><button id="meBrowseSide" class="meBrowsePrimary">Browse asset library</button></aside></div><section id="meBrowser" class="meBrowser" hidden aria-label="Asset library"><div class="meBrowserHead"><strong>MASTER ASSET LIBRARY</strong><button id="meBrowserClose">Back to map</button></div><div class="meFilters"><input id="meSearch" placeholder="Search all assets" aria-label="Search asset library"><select id="meCategory" aria-label="Asset category"></select></div><div class="mePager"><button id="mePrev">‹</button><span id="mePage"></span><button id="meNext">›</button></div><div class="meLibrary" id="meLibrary"></div></section><footer><span id="meAreaName"></span><span id="meStatus" role="status"></span><button id="meReset">Reset area</button></footer>';
  document.body.append(root);canvas=el('meCanvas');ctx=canvas.getContext('2d');
  for(const a of api.areas()){const opt=document.createElement('option');opt.value=a.id;opt.textContent=a.label;el('meArea').append(opt)}
  for(const c of ['All','Animated Assets','Tiles','Elevation tiles','Wild Encounter Assets','Prefabs',...new Set(artItems.map(o=>o.category))]){const opt=document.createElement('option');opt.value=c;opt.textContent=c;el('meCategory').append(opt)}
  el('meArea').onchange=()=>jumpArea(el('meArea').value);
  root.querySelectorAll('[data-me-tool]').forEach(b=>b.onclick=()=>selectTool(b.dataset.meTool));
  el('meUndo').onclick=()=>history(undo,redo);el('meRedo').onclick=()=>history(redo,undo);
  el('meClear').onclick=clearSelection;el('meExit').onclick=exit;
  el('meExport').onclick=()=>{const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='critters-map-edits.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status('Exported all map edits. Keep this file to integrate the changes permanently.')};
  el('meImport').onclick=()=>el('meFile').click();
  el('meFile').onchange=async()=>{const file=el('meFile').files[0];if(!file)return;try{if(file.size>8*1024*1024)throw Error('File exceeds 8 MB.');const incoming=sanitize(JSON.parse(await file.text()));if(!active)return;if(anyLocked())return status('Unlock layers before importing a whole-world patch.');if(!confirm('Replace your current local map edits with this file?'))return;change(()=>{data=incoming},'Map edits imported.')}catch(e){status('Import failed: '+e.message)}finally{if(active)el('meFile').value=''}};
  el('meReset').onclick=()=>{if(anyLocked())return status('Unlock layers before resetting an area.');if(area===WORLD)return status('Choose a specific area to reset.');if(api.canReset&&!api.canReset(area))return status('Leave this new land area in gameplay before resetting it.');if(confirm('Reset all edits for '+area+'? Other areas will be kept.'))change(()=>{delete data.areas[area]},'Area reset to original map.')};
  el('meType').onchange=()=>{cancelStroke();placeType=el('meType').value;syncBrush();syncAnimationPanel();dirty=true};
  for(const id of ['meShape','meBrush','mePaintMode','meSpacing','meRandom'])el(id).onchange=()=>{cancelStroke();syncBrush();dirty=true};
  el('meVariantAdd').onclick=()=>{if(selected?.kind!=='art')return status('Select an art asset first.');if(!variantItems.some(v=>v.art===selected.art&&v.animation===selected.animation))variantItems.push({...selected});syncBrush();status('Random palette: '+variantItems.length+' asset(s).')};
  el('meVariantClear').onclick=()=>{variantItems=[];syncBrush();dirty=true};
  el('meSearch').oninput=()=>{filter=el('meSearch').value;page=0;renderLibrary()};
  el('meCategory').onchange=()=>{category=el('meCategory').value;page=0;renderLibrary()};
  el('mePrev').onclick=()=>{page--;renderLibrary()};el('meNext').onclick=()=>{page++;renderLibrary()};
  el('mePlus').onclick=()=>zoomAt(1.3,canvas.width/2,canvas.height/2);el('meMinus').onclick=()=>zoomAt(1/1.3,canvas.width/2,canvas.height/2);
  el('meFit').onclick=()=>fit(true);el('meGrid').onchange=()=>{dirty=true};
  el('meLibraryToggle').onclick=()=>{el('meSidebar').classList.toggle('meCollapsed');dirty=true};el('meBrowse').onclick=openBrowser;el('meBrowseSide').onclick=openBrowser;el('meBrowserClose').onclick=()=>closeBrowser(true);
  canvas.addEventListener('pointerdown',onDown);canvas.addEventListener('pointermove',onMove);canvas.addEventListener('pointerup',onUp);
  canvas.addEventListener('pointercancel',()=>{cancelLinear();cancelStroke();cancelRegionDrag();pointers.clear();drag=null});canvas.addEventListener('lostpointercapture',e=>{pointers.delete(e.pointerId);if(!pointers.size){cancelLinear();cancelStroke();cancelRegionDrag();drag=null}});
  canvas.addEventListener('wheel',e=>{e.preventDefault();if(stroke||regionDrag||linearStroke)return;const p=screenPoint(e);zoomAt(e.deltaY<0?1.15:1/1.15,p.x,p.y)},{passive:false});
  root.addEventListener('keydown',onEditorKey);
  setupDesktop();setupDesktopInput();setupLayers();setupRegion();setupResize();setupNavigation();setupPrefabs();setupScenery();setupLinear();setupElevation();setupAreaGenerator();setupEncounters();setupAnimationPanel();setupMapAudit();setupMapRoute();setupWorldConnections();setupPlaytest();
 }
 function resize(){const r=canvas.getBoundingClientRect(),w=Math.max(1,Math.round(r.width)),h=Math.max(1,Math.round(r.height));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;dirty=true;clampCamera()}}
 function clampCamera(){const {w,h}=api.size(area),vw=canvas.width/camera.z,vh=canvas.height/camera.z;
  const clamp=(v,n,view)=>view>=n?(n-view)/2:Math.max(-2,Math.min(n-view+2,v));
  camera.x=clamp(camera.x,w,vw);camera.y=clamp(camera.y,h,vh);
 }
 function fit(all){resize();const {w,h}=api.size(area);camera.z=all?Math.max(.25,Math.min(96,Math.min(canvas.width/w,canvas.height/h))):32;camera.x=(w-canvas.width/camera.z)/2;camera.y=(h-canvas.height/camera.z)/2;clampCamera();dirty=true;sync()}
 function zoomAt(factor,x,y){const wx=camera.x+x/camera.z,wy=camera.y+y/camera.z;camera.z=Math.max(.05,Math.min(96,camera.z*factor));camera.x=wx-x/camera.z;camera.y=wy-y/camera.z;clampCamera();dirty=true;sync()}
 function screenPoint(e){const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
 function cell(p){return {x:Math.floor(camera.x+p.x/camera.z),y:Math.floor(camera.y+p.y/camera.z)}}
 function onDown(e){
  const mouse=e.pointerType==='mouse'&&desktopMode,middle=mouse&&e.button===1;
  if(e.button!==undefined&&e.button!==0&&!middle)return;
  dismissContext();e.preventDefault();canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
  const p=screenPoint(e);pointers.set(e.pointerId,p);
  if(pointers.size===1){drag={start:p,last:p,moved:false,panOnly:middle||(mouse&&spacePan)};if(!drag.panOnly&&tool==='linear'){startLinear(cell(p));if(!linearStroke)drag.moved=true;}else if(!drag.panOnly&&tool==='region'){if(transfer){drag.transfer=true}else beginRegion(cell(p));}else if(mouse&&!drag.panOnly&&tool==='place'&&brushReady()){startStroke(cell(p));if(!stroke)drag.moved=true;}}
  else if(drag){cancelLinear();cancelStroke();cancelRegionDrag();drag.moved=true;}
  if(mouse)hoverPoint=p;dirty=true;updateCursor();
 }
 function onMove(e){const p=screenPoint(e);if(desktopMode&&e.pointerType==='mouse'){hoverPoint=p;dirty=true}if(!pointers.has(e.pointerId)){const c=cell(p);el('meCoords').textContent=c.x+', '+c.y;return}
  const before=pointers.get(e.pointerId);if(pointers.size===2){const other=[...pointers.entries()].find(([id])=>id!==e.pointerId)[1];const d0=Math.hypot(before.x-other.x,before.y-other.y),d1=Math.hypot(p.x-other.x,p.y-other.y);if(d0>4)zoomAt(d1/d0,(p.x+other.x)/2,(p.y+other.y)/2);if(drag)drag.moved=true}
  else if(pointers.size===1&&drag){if(linearStroke){extendLinear(cell(p));dirty=true}else if(drag.transfer){dirty=true}else if(regionDrag){regionDrag.end=clampRegionPoint(cell(p));dirty=true}else if(stroke){extendStroke(cell(p));dirty=true}else{if(Math.hypot(p.x-drag.start.x,p.y-drag.start.y)>5)drag.moved=true;if(drag.moved){camera.x-=(p.x-before.x)/camera.z;camera.y-=(p.y-before.y)/camera.z;clampCamera();dirty=true;updateCursor()}}}
  pointers.set(e.pointerId,p);const c=cell(p);el('meCoords').textContent=c.x+', '+c.y;
 }
 function onUp(e){if(!pointers.has(e.pointerId))return;const single=pointers.size===1,was=drag;pointers.delete(e.pointerId);if(single){drag=null;if(linearStroke){extendLinear(cell(screenPoint(e)));finishLinear()}else if(was?.transfer&&transfer&&!was.moved){applyTransferAt(cell(screenPoint(e)),true)}else if(regionDrag){regionDrag.end=clampRegionPoint(cell(screenPoint(e)));finishRegion()}else if(stroke){extendStroke(cell(screenPoint(e)));finishStroke()}else if(was&&!was.moved&&!was.panOnly)tap(cell(screenPoint(e)))}else if(was)was.moved=true;dirty=true;updateCursor()}
 function updateCursor(){if(!canvas)return;canvas.style.cursor=desktopMode?(!stroke&&!regionDrag&&!linearStroke&&(drag?.moved||drag?.panOnly)?'grabbing':spacePan||tool==='pan'?'grab':'crosshair'):''}
 function dismissContext(){const m=el('meContext');if(m)m.hidden=true;contextCell=null}
 function onEditorKey(e){
  if(e.defaultPrevented||e.isComposing)return;
  const typing=e.target?.closest?.('input,textarea,select,[contenteditable="true"]'),key=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey;
  if(typing)return;
  const handled=()=>{e.preventDefault();e.stopPropagation()};
  if(key==='escape'){handled();if(areaPlan){cancelAreaPlan();syncAreaGenerator();status('Area preview discarded.')}else if(elevationPlan){cancelElevation();syncElevation();status('Elevation preview discarded.')}else if(linearStroke){cancelLinear();pointers.clear();drag=null;syncLinear();status('Drawing cancelled.')}else if(sceneryPlan){cancelScenery();syncScenery();status('Scenery preview discarded.')}else if(transfer){cancelTransfer();pointers.clear();drag=null;syncTransfer();syncPrefabs();renderLibrary();status('Region transfer cancelled.')}else if(regionDrag){cancelRegionDrag();pointers.clear();drag=null;status('Region selection cancelled.')}else if(region){region=null;regionCache=null;syncRegion();syncScenery();syncElevation();syncAreaGenerator();syncEncounters();dirty=true;status('Region cleared.')}else if(stroke){cancelStroke();pointers.clear();drag=null;status('Stroke cancelled.')}else if(contextCell)dismissContext();else if(!desktopMode&&!el('meBrowser').hidden)closeBrowser(true);else clearSelection();return}
  if(regionDrag||linearStroke)return;
  if(stroke){if(!mod||key!=='z')return;cancelStroke();pointers.clear();drag=null;}
  if(mod&&key==='z'){handled();e.shiftKey?history(redo,undo):history(undo,redo);return}
  if(!desktopMode){if(['arrowleft','arrowright','arrowup','arrowdown'].includes(key)){handled();const d={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]}[key];camera.x+=d[0]*4;camera.y+=d[1]*4;clampCamera();dirty=true}return}
  if(e.altKey)return;
  if(mod){
   if(key==='a'&&tool==='region'){handled();cancelTransfer();selectWholeSection()}
   else if(key==='c'&&region&&tool==='region'){handled();copyRegion(false)}
   else if(key==='x'&&region&&tool==='region'){handled();copyRegion(true)}
   else if(key==='v'&&clipboard){handled();beginTransfer(clipboard.mode==='cut'?'cut':'copy')}
   else if(key==='d'&&region&&tool==='region'){handled();clipboard=null;copyRegion(false);if(clipboard)beginTransfer('copy')}
   else if(key==='y'){handled();history(redo,undo)}
   else if(key==='s'){handled();if(persist())status('Map edits saved locally. Export JSON for a portable backup.')}
   else if(key==='f'){handled();openBrowser();el('meSearch').focus();el('meSearch').select()}
   return;
  }
  if(key===' '&&e.target===canvas){handled();spacePan=true;dirty=true;updateCursor();return}
  const dirs={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1],a:[-1,0],d:[1,0],w:[0,-1],s:[0,1]};
  if(dirs[key]){handled();const step=(e.shiftKey?320:96)/camera.z;camera.x+=dirs[key][0]*step;camera.y+=dirs[key][1]*step;clampCamera();dirty=true;return}
  if(e.repeat)return;
  if((key==='delete'||key==='backspace')&&tool==='region'&&region){handled();deleteRegion(true);return}
  if(transfer&&key==='r'){handled();turnTransfer(1);return}
  const tools={p:'pan',b:'place',e:'delete',m:'move',t:'swap',i:'pick',q:'region',l:'linear'};
  if(tools[key]){handled();selectTool(tools[key]);canvas.focus({preventScroll:true})}
  else if(key==='['||key===']'){handled();const b=el('meBrush');b.selectedIndex=Math.max(0,Math.min(b.options.length-1,b.selectedIndex+(key===']'?1:-1)));dirty=true}
  else if(key==='g'){handled();el('meGrid').checked=!el('meGrid').checked;dirty=true}
  else if(key==='o'){handled();jumpWorldOverview()}
  else if(key==='w'&&e.altKey){handled();const panel=el('meEncounterPanel');if(panel){panel.open=true;el('meEncounterPool').focus()}}
  else if(key==='v'){handled();const panel=el('meAnimPanel');if(panel){panel.open=true;el('meAnimTrigger').focus()}}
  else if(key==='n'){handled();const panel=el('meAreaGenerator');if(panel){panel.open=true;el('meAreaTemplate').focus()}}
  else if(key==='h'){handled();const panel=el('meElevationPanel');if(panel){panel.open=true;el('meElevationMode').focus()}}
  else if(key==='j'){handled();const panel=el('meSceneryPanel');if(panel){panel.open=true;el('meSceneryDensity').focus()}}
  else if(key==='u'){handled();category='Prefabs';el('meCategory').value=category;page=0;openBrowser()}
  else if(key==='k'){handled();const panel=el('meNavPanel');if(panel){panel.open=true;el('meBookmarkName').focus()}}
  else if(key==='f'){handled();fit(true)}
  else if(key==='+'||key==='='){handled();zoomAt(1.3,canvas.width/2,canvas.height/2)}
  else if(key==='-'){handled();zoomAt(1/1.3,canvas.width/2,canvas.height/2)}
  else if(key==='/'){handled();openBrowser();el('meSearch').focus()}
 }
 function setupDesktopInput(){
  const style=document.createElement('style');style.textContent=`
#crittersMapEditor .meContext[hidden]{display:none!important}
#crittersMapEditor .meContext{position:absolute;z-index:20;min-width:150px;padding:5px;display:grid;gap:4px;background:#1a332b;border:1px solid #8aa894;border-radius:6px;box-shadow:0 6px 18px #0006}
#crittersMapEditor .meContext button{text-align:left}
#crittersMapEditor .meShortcutHelp[hidden]{display:none!important}
#crittersMapEditor .meShortcutHelp{position:absolute;right:10px;top:48px;z-index:25;max-width:min(380px,95%);max-height:80%;overflow:auto;background:#203a30;border:1px solid #8aa894;border-radius:8px;padding:12px;line-height:1.6;box-shadow:0 6px 18px #0008}
#crittersMapEditor .meShortcutHelp strong{display:block;margin-bottom:6px}
`;root.append(style);
  const view=root.querySelector('.meView'),menu=document.createElement('div');menu.id='meContext';menu.className='meContext';menu.hidden=true;menu.setAttribute('aria-label','Map cell actions');view.append(menu);
  const commands=[['Pick asset here','pick'],['Start move here','move'],['Delete here','delete']];
  for(const [label,mode] of commands){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{const c=contextCell;dismissContext();if(!c)return;selectTool(mode);tap(c);canvas.focus({preventScroll:true})};menu.append(b)}
  const helpButton=document.createElement('button');helpButton.type='button';helpButton.className='meDesktopOnly';helpButton.textContent='Shortcuts';root.querySelector('.meToolbar').append(helpButton);
  const help=document.createElement('div');help.className='meShortcutHelp';help.hidden=true;help.innerHTML='<strong>Desktop shortcuts</strong>WASD / arrows: pan (Shift: faster)<br>Middle mouse / Space + drag: pan<br>Scroll: zoom at cursor<br>Right-click: cell actions<br>P: pan · B: place · E: erase<br>M: move · T: swap · I: eyedropper<br>O: whole-world overview · K: bookmark name · U: prefabs · J: scenery generator · L: connected drawing · H: elevation editor · N: area generator<br>Q: region select · Ctrl+A: select section<br>Ctrl+C / X / V: copy / cut / paste region<br>Ctrl+D: duplicate · Delete: remove region · R: rotate pending region<br>G: grid · F: fit map · + / −: zoom<br>[ / ]: brush size · drag: paint · Esc: cancel stroke<br>/ or Ctrl+F: search assets<br>Ctrl+Z: undo · Ctrl+Y / Shift+Ctrl+Z: redo<br>Ctrl+S: save local edits · Esc: cancel';root.append(help);
  helpButton.onclick=()=>{help.hidden=!help.hidden;helpButton.setAttribute('aria-expanded',String(!help.hidden))};
  root.querySelectorAll('[data-me-tool]').forEach(b=>{const shortcuts={pan:'P',place:'B',delete:'E',move:'M',swap:'T',pick:'I',region:'Q',linear:'L'};b.title=b.textContent+' ('+shortcuts[b.dataset.meTool]+')'});
  const clearTransient=()=>{cancelLinear();cancelStroke();cancelRegionDrag();spacePan=false;hoverPoint=null;pointers.clear();drag=null;dismissContext();dirty=true;updateCursor()};
  const release=e=>{if(e.code==='Space'||e.key===' '){spacePan=false;dirty=true;updateCursor()}};
  const outside=e=>{if(!menu.contains(e.target))dismissContext();if(!help.contains(e.target)&&e.target!==helpButton)help.hidden=true};
  const onContext=e=>{
   if(!desktopMode)return;e.preventDefault();const p=screenPoint(e),c=cell(p);
   if(area===WORLD?!api.resolve(c.x,c.y):!within(c.x,c.y,1,1))return;
   contextCell=c;menu.hidden=false;menu.style.left=Math.max(0,Math.min(p.x,view.clientWidth-menu.offsetWidth))+'px';menu.style.top=Math.max(0,Math.min(p.y,view.clientHeight-menu.offsetHeight))+'px';menu.firstElementChild.focus({preventScroll:true});
  };
  canvas.addEventListener('contextmenu',onContext);canvas.addEventListener('auxclick',e=>{if(desktopMode&&e.button===1)e.preventDefault()});
  canvas.addEventListener('pointerleave',()=>{hoverPoint=null;dirty=true});
  canvas.addEventListener('pointercancel',()=>{hoverPoint=null;dirty=true;updateCursor()});
  canvas.addEventListener('lostpointercapture',()=>updateCursor());
  root.addEventListener('pointerdown',outside,true);
  window.addEventListener('keyup',release);window.addEventListener('blur',clearTransient);document.addEventListener('visibilitychange',clearTransient);
  root.querySelector('.meOptions').addEventListener('input',()=>{dirty=true});
  inputCleanup=()=>{window.removeEventListener('keyup',release);window.removeEventListener('blur',clearTransient);document.removeEventListener('visibilitychange',clearTransient);spacePan=false;hoverPoint=null;previewArt=null;previewArtPath='';contextCell=null;inputCleanup=null};
 }
 function getTarget(x,y,snapshot){const hits=snapshot.entities.filter(o=>visibleObject(o)&&x>=o.x&&x<o.x+o.w&&y>=o.y&&y<o.y+o.h);return hits.sort((a,b)=>(b.priority||0)-(a.priority||0)||a.w*a.h-b.w*b.h)[0]||{kind:'tile',x,y,w:1,h:1,value:snapshot.tiles[y][x],label:tileItems.find(t=>t.value===snapshot.tiles[y][x])?.label||'tile'}}
 const setTile=(x,y,v)=>{areaPatch(area,true).tiles[x+','+y]=v};
 function setNative(o,p){const a=areaPatch(area,true);a.native[o.ref]={...(a.native[o.ref]||{}),...p}}
 function setAdded(o,p){const a=areaPatch(area,true);const i=a.added.findIndex(x=>x.id===o.id);if(i>=0)a.added[i]={...a.added[i],...p}}
 function within(x,y,w,h){const b=api.size(area);return x>=0&&y>=0&&x+w<=b.w&&y+h<=b.h}
 function safe(x,y,w,h,solid){return within(x,y,w,h)&&(!solid||!api.protected(area,x,y,w,h))}
 function placementSize(){return {w:placeType==='npc'?1:Math.max(1,Math.min(16,Math.floor(+el('meW').value||1))),h:placeType==='npc'?1:Math.max(1,Math.min(16,Math.floor(+el('meH').value||1)))}}
 // Strokes are staged in world coordinates and committed atomically using the
 // existing patch history. No expensive world rebuild or save on each mouse move.
 const STROKE_LIMIT=16000,ASSET_LIMIT=10000;
 function syncBrush(){
  if(!el('meShape'))return;
  const art=selected?.kind==='art'&&el('mePaintMode').value==='normal';
  el('meSpacing').disabled=!art;
  el('meRandom').disabled=!art||placeType!=='decoration';
  el('meVariantAdd').disabled=selected?.kind!=='art'||placeType!=='decoration';
  el('meVariantCount').textContent=variantItems.length+' variant(s)';
  el('meShape').querySelector('option[value="bucket"]').disabled=art;
  if(art&&el('meShape').value==='bucket')el('meShape').value='square';
 }
 function brushReady(){return el('mePaintMode').value==='erase'||!!selected}
 function brushShape(){return el('meShape').value}
 function brushRadius(){return Math.floor((Number(el('meBrush').value)||1)/2)}
 function brushOffsets(r,circle){
  const out=[];for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++)if(!circle||dx*dx+dy*dy<=(r+.35)**2)out.push([dx,dy]);return out;
 }
 function rasterLine(a,b,visit){
  let x=a.x,y=a.y,dx=Math.abs(b.x-x),dy=-Math.abs(b.y-y),sx=x<b.x?1:-1,sy=y<b.y?1:-1,err=dx+dy;
  for(let i=0;i<STROKE_LIMIT;i++){visit(x,y);if(x===b.x&&y===b.y)return;const e=2*err;if(e>=dy){err+=dy;x+=sx}if(e<=dx){err+=dx;y+=sy}}
 }
 function strokeTarget(view,x,y){const q=view===WORLD?api.resolve(x,y):{area:view,x,y};if(!q)return null;const b=api.size(q.area);return q.x>=0&&q.y>=0&&q.x<b.w&&q.y<b.h?q:null}
 function strokeSnapshot(st,id){if(!st.snapshots.has(id))st.snapshots.set(id,api.snapshot(id));return st.snapshots.get(id)}
 function makeStroke(c){
  const mode=el('mePaintMode').value,art=mode==='normal'&&selected?.kind==='art',shape=brushShape(),radius=brushRadius(),size=placementSize();
  if(!art&&mode!=='erase'&&selected?.kind!=='tile'){status('Choose a terrain tile for this paint mode.');return null}
  const first=strokeTarget(area,c.x,c.y);if(!first){status('Outside the construction boundary.');return null}
  const st={view:area,mode,art,shape,radius,size,selected:selected?{...selected}:null,type:placeType,text:el('meText').value.trim(),spacing:Math.max(1,Math.min(32,Math.floor(+el('meSpacing').value||1))),palette:art&&placeType==='decoration'&&el('meRandom').checked?[...variantItems]:[],start:c,last:c,points:new Map(),snapshots:new Map(),occupied:new Map(),existing:new Map(),assetCounts:new Map(),attempted:new Set(),skipped:0,truncated:false,seed:Math.floor(Math.random()*0x7fffffff)};
  if(art&&selected?.animation)st.animRule=normalizeAnimRule(placementAnimationRule,selected.animation,st.type);
  if(selected?.wild&&mode!=='erase'){if(layerState.encounters.locked)throw Error('Unlock wild encounters first.');st.encounter=encounterSettings();}
  if(mode==='replace'||shape==='bucket')st.source=strokeSnapshot(st,first.area).tiles[first.y]?.[first.x];
  return st;
 }
 function variantAt(st,x,y){
  const pool=st.palette.length?st.palette:[st.selected],h=(Math.imul(x+1,73856093)^Math.imul(y+1,19349663)^st.seed)>>>0;
  return pool[h%pool.length];
 }
 function stageCell(st,x,y){
  const key=x+','+y;if(st.attempted.has(key))return;
  if(st.attempted.size>=STROKE_LIMIT){st.truncated=true;return}st.attempted.add(key);
  const q=strokeTarget(st.view,x,y);if(!q){st.skipped++;return}
  if(st.art){
   const {w,h}=st.size,b=api.size(q.area);
   if(q.x+w>b.w||q.y+h>b.h||api.protected(q.area,q.x,q.y,w,h)||!editableObject({type:st.type,animation:variantAt(st,x,y)?.animation})){st.skipped++;return}
   const snap=strokeSnapshot(st,q.area);
   if(!st.occupied.has(q.area))st.occupied.set(q.area,new Set());
   const occupied=st.occupied.get(q.area),gap=st.spacing-1;
   // Do not stack new art on an existing entity or another placement in this stroke.
   if(!st.existing.has(q.area)){const cells=new Set();for(const o of snap.entities)for(let yy=o.y;yy<o.y+o.h;yy++)for(let xx=o.x;xx<o.x+o.w;xx++)cells.add(xx+','+yy);st.existing.set(q.area,cells)}
   const existing=st.existing.get(q.area);for(let yy=q.y;yy<q.y+h;yy++)for(let xx=q.x;xx<q.x+w;xx++)if(existing.has(xx+','+yy)){st.skipped++;return}
   for(let yy=q.y-gap;yy<q.y+h+gap;yy++)for(let xx=q.x-gap;xx<q.x+w+gap;xx++)if(occupied.has(xx+','+yy)){st.skipped++;return}
   for(let yy=q.y;yy<q.y+h;yy++)for(let xx=q.x;xx<q.x+w;xx++)if(snap.tiles[yy]?.[xx]===api.tileTypes.void&&!editableTile(api.tileTypes.void,api.tileTypes.grass)){st.skipped++;return}
   const count=st.assetCounts.get(q.area)||0;
   if(areaPatch(q.area).added.length+count>=ASSET_LIMIT){st.truncated=true;return}
   st.assetCounts.set(q.area,count+1);
   for(let yy=q.y;yy<q.y+h;yy++)for(let xx=q.x;xx<q.x+w;xx++)occupied.add(xx+','+yy);
   st.points.set(key,{x,y,q,w,h,item:variantAt(st,x,y)});
  }else{
   if(api.protected(q.area,q.x,q.y,1,1)){st.skipped++;return}
   if(st.mode==='replace'&&strokeSnapshot(st,q.area).tiles[q.y]?.[q.x]!==st.source){st.skipped++;return}
   const value=st.mode==='erase'?api.floorTile(q.area):st.selected.value;
   if(!editableTile(strokeSnapshot(st,q.area).tiles[q.y]?.[q.x],value)){st.skipped++;return}
   if(st.encounter){if(!st.existing.has(q.area)){const occupied=new Set();for(const o of strokeSnapshot(st,q.area).entities)if(o.solid!==false)for(let yy=o.y;yy<o.y+o.h;yy++)for(let xx=o.x;xx<o.x+o.w;xx++)occupied.add(xx+','+yy);st.existing.set(q.area,occupied)}if(!encounterEligible(q.area,value,st.encounter)||!encounterGround(strokeSnapshot(st,q.area).tiles[q.y]?.[q.x])||st.existing.get(q.area).has(q.x+','+q.y)){st.skipped++;return}}
   st.points.set(key,{x,y,q,w:1,h:1,value});
  }
 }
 function stampStroke(st,x,y){
  for(const [dx,dy] of (st.offsets||(st.offsets=brushOffsets(st.radius,st.shape==='circle')))){if(st.truncated)break;stageCell(st,x+dx,y+dy)}
 }
 function bucketStroke(st){
  // Flood-fill is four-connected and confined to the seed's map section;
  // protected cells are hard barriers and never crossed.
  const first=strokeTarget(st.view,st.start.x,st.start.y),snap=strokeSnapshot(st,first.area),o=st.view===WORLD?api.origin(first.area):{x:0,y:0};
  const queue=[[first.x,first.y]],seen=new Set([first.x+','+first.y]);
  for(let i=0;i<queue.length;i++){
   if(st.points.size>=STROKE_LIMIT){st.truncated=true;break}
   const [x,y]=queue[i];if(snap.tiles[y]?.[x]!==st.source||api.protected(first.area,x,y,1,1)||!editableTile(st.source,st.mode==='erase'?api.floorTile(first.area):st.selected.value))continue;
   stageCell(st,x+o.x,y+o.y);
   for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]){const xx=x+dx,yy=y+dy,k=xx+','+yy;if(xx>=0&&yy>=0&&xx<snap.w&&yy<snap.h&&!seen.has(k)){seen.add(k);queue.push([xx,yy])}}
  }
 }
 function extendStroke(c){
  const st=stroke;if(!st||st.shape==='bucket'||(st.truncated&&!['line','rect'].includes(st.shape)))return;
  if(st.last.x===c.x&&st.last.y===c.y&&st.points.size)return;
  if(st.shape==='rect'||st.shape==='line'){
   st.points.clear();st.attempted.clear();st.occupied.clear();st.assetCounts.clear();st.skipped=0;st.truncated=false;
   if(st.shape==='rect'){
    const x0=Math.min(st.start.x,c.x),x1=Math.max(st.start.x,c.x),y0=Math.min(st.start.y,c.y),y1=Math.max(st.start.y,c.y);
    let visited=0;outer:for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){if(++visited>STROKE_LIMIT){st.truncated=true;break outer}stageCell(st,x,y)}
   }else rasterLine(st.start,c,(x,y)=>stampStroke(st,x,y));
  }else rasterLine(st.last,c,(x,y)=>stampStroke(st,x,y));
  st.last=c;dirty=true;
 }
 function startStroke(c){
  try{stroke=makeStroke(c);if(!stroke)return;
   if(stroke.shape==='bucket')bucketStroke(stroke);else extendStroke(c);dirty=true;
  }catch(e){cancelStroke();status('Brush preview failed: '+e.message)}
 }
 function cancelStroke(){if(stroke){stroke=null;if(drag)drag.moved=true;dirty=true}}
 function finishStroke(){
  const st=stroke;stroke=null;dirty=true;if(!st)return;
  if(!st.points.size)return status('No eligible cells to paint.');
  try{change(()=>{
   let serial=0;const base=Date.now().toString(36)+'-'+st.seed.toString(36);
   for(const p of st.points.values()){
    const {q}=p,patch=areaPatch(q.area,true);
    if(!st.art){patch.tiles[q.x+','+q.y]=p.value;if(st.encounter)writeEncounter(q.area,q.x,q.y,st.encounter);continue}
    const snap=strokeSnapshot(st,q.area);
    for(let y=q.y;y<q.y+p.h;y++)for(let x=q.x;x<q.x+p.w;x++)if(snap.tiles[y]?.[x]===api.tileTypes.void&&(patch.tiles[x+','+y]===undefined||patch.tiles[x+','+y]===api.tileTypes.void))patch.tiles[x+','+y]=api.tileTypes.grass;
    patch.added.push({id:'editor-'+base+'-'+(++serial),type:st.type,art:p.item.art,x:q.x,y:q.y,w:p.w,h:p.h,text:st.text,reward:st.type==='chest'?'Potion':null,...(p.item.animation&&st.type!=='npc'?{animation:p.item.animation,...animFields(st.animRule,p.item.animation,st.type)}:{})});
   }
  },st.points.size+(st.art?' asset(s) placed.':' terrain cell(s) painted.')+(st.skipped?' '+st.skipped+' blocked/mismatched.':'')+(st.truncated?' Stroke limit reached.':'')+' One undo restores the stroke.')}catch(e){status('Brush failed: '+e.message)}
 }
 function place(x,y){
  if(!brushReady())return status('Choose a tile or asset in the library first.');
  if(selected?.kind==='tile'||el('mePaintMode').value!=='normal'){startStroke({x,y});finishStroke();return}
  const {w,h}=placementSize();
  if(!editableObject({type:placeType,animation:selected.animation}))return status('Target layer is hidden or locked.');
  if(!safe(x,y,w,h,placeType!=='decoration'))return status('Outside the area or overlaps a protected cell.');
  const id='editor-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10),text=el('meText').value.trim();
  const snap=api.snapshot(area);for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)if(snap.tiles[yy]?.[xx]===api.tileTypes.void&&!editableTile(api.tileTypes.void,api.tileTypes.grass))return status('Terrain is locked or hidden.');change(()=>{for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)if(snap.tiles[yy]?.[xx]===api.tileTypes.void)setTile(xx,yy,api.tileTypes.grass);areaPatch(area,true).added.push({id,type:placeType,art:selected.art,x,y,w,h,text,reward:placeType==='chest'?'Potion':null,...(selected.animation&&placeType!=='npc'?{animation:selected.animation,...animFields(placementAnimationRule,selected.animation,placeType)}:{})})},'Asset placed. Tap again to place another.');
 }
 function tap({x,y}){
  if(tool==='playtest')return pickPlaytestPoint(x,y);
  if(tool==='route')return selectRoutePoint(x,y);
  if(area!==WORLD)return tapLocal({x,y});
  const target=api.resolve(x,y);if(!target)return status('Outside the editor construction boundary.');
  area=target.area;try{return tapLocal({x:target.x,y:target.y})}finally{area=WORLD;sync()}
 }
 function tapLocal({x,y}){
  if(tool==='pan'||!within(x,y,1,1))return;
  try{
   const snapshot=api.snapshot(area),o=getTarget(x,y,snapshot);
   if(tool==='anim'){if(o.kind!=='added'||!o.animation)return status('Choose a placed animated asset, not an authored story object.');if(!editableObject(o))return status('Target layer is hidden or locked.');animationTarget={area,id:o.id};loadAnimationControls(o.animRule);if(el('meAnimPanel'))el('meAnimPanel').open=true;syncAnimationPanel();dirty=true;return status('Editing animation: '+o.label);}
   if(tool==='place')return place(x,y);
   if(tool==='pick'){
    if(o.kind==='tile'){if(!editableLayer(tileLayer(o.value))&&!layerState[tileLayer(o.value)].visible)return status('This tile layer is hidden.');const t=tileItems.find(t=>t.value===o.value);if(t)choose(t)}
    else if(o.art&&allowed.has(o.art))choose(animatedItems.find(a=>a.animation===o.animation)||{kind:'art',art:o.art,label:title(o.art)});
    else status('This object uses generated art. Select an asset from the library to replace it.');return;
   }
   if(tool==='delete'){
    if(o.kind==='tile'?!editableTile(o.value,api.floorTile(area)):!editableObject(o))return status('Target layer is hidden or locked.');
    if(o.locked)return status('Structural building: its entrance and footprint are protected.');
    if(o.kind==='tile'){if(api.protected(area,x,y,1,1))return status('That cell is protected.');return change(()=>setTile(x,y,api.floorTile(area)),'Tile cleared.')}
    if(o.kind==='added')return change(()=>{const a=areaPatch(area,true);a.added=a.added.filter(p=>p.id!==o.id)},'Placed asset removed.');
    return change(()=>setNative(o,{deleted:true}),'Object removed. Undo restores it.');
   }
   if(tool==='swap'){
    if(!selected)return status('Select the replacement tile or asset first.');
    if(o.kind==='tile'&&selected.kind==='tile'){if(!editableTile(o.value,selected.value))return status('Target layer is hidden or locked.');if(!safe(x,y,1,1,true))return status('That cell is protected.');return change(()=>setTile(x,y,selected.value),'Tile replaced.')}
    if(selected.kind!=='art'||o.kind==='tile')return status('Choose an art asset to replace an object, or a tile to replace terrain.');
    if(!editableObject(o)||(selected.animation&&!editableLayer('animated')))return status('Target layer is hidden or locked.');
    if(o.kind==='added')return change(()=>setAdded(o,{art:selected.art,animation:selected.animation||null,animRule:normalizeAnimRule(placementAnimationRule,selected.animation,o.type)}),'Asset appearance replaced.');
    if(selected.animation)return status('Animated presets are placeable objects. Delete the old object and place an animated copy if appropriate; native quest objects retain their authored behavior.');
    return change(()=>setNative(o,{art:selected.art}),'Appearance replaced; existing interaction retained.');
   }
   if(tool==='move'){
    if(!moveFrom){if(o.kind==='tile'?!editableTile(o.value,o.value):!editableObject(o))return status('Target layer is hidden or locked.');if(o.kind==='tile'&&o.value===api.tileTypes.void)return status('Choose a real tile to move.');if(o.locked)return status('Structural building: only its appearance can be replaced.');if(o.kind==='tile'&&api.protected(area,x,y,1,1))return status('That cell is protected.');moveFrom={...o,area};dirty=true;return status('Selected '+o.label+'. Tap its destination.')}
    const from=moveFrom;moveFrom=null;
    if(from.area!==area){dirty=true;return status('Move within the same map section; place a new copy to transfer between sections.');}
    if(from.kind==='tile'?!editableTile(from.value,o.kind==='tile'?o.value:api.floorTile(area))||!editableTile(snapshot.tiles[y][x],from.value):!editableObject(from))return status('Target layer is hidden or locked.');
    if(!safe(x,y,from.w,from.h,from.kind==='tile'?true:from.solid!==false)){dirty=true;return status('Destination is outside the area or protected.')}
    if(from.kind==='tile')return change(()=>{setTile(from.x,from.y,o.kind==='tile'?o.value:api.floorTile(area));setTile(x,y,from.value)},'Tile moved; destination terrain exchanged.');
    if(from.kind==='added')return change(()=>setAdded(from,{x,y}),'Asset moved.');
    return change(()=>setNative(from,{x,y,...(from.ref.startsWith('public:natural:')&&from.art?{art:from.art}:{})}),'Object moved with its existing behavior.');
   }
  }catch(e){status('Edit failed: '+e.message);console.warn('Map editor',e)}
 }
 // Selection is expressed in the current view's tile coordinates. Each selected
 // cell and fully contained entity is resolved to its own authored map section.
 const REGION_LIMIT=16000;
 function clampRegionPoint(c){const b=api.size(area);return {x:Math.max(0,Math.min(b.w-1,c.x)),y:Math.max(0,Math.min(b.h-1,c.y))}}
 function regionBounds(a,b,view=area){return {view,x0:Math.min(a.x,b.x),y0:Math.min(a.y,b.y),x1:Math.max(a.x,b.x),y1:Math.max(a.y,b.y)}}
 function regionSize(r){return {w:r.x1-r.x0+1,h:r.y1-r.y0+1}}
 function beginRegion(c){cancelElevation();cancelScenery();syncScenery();regionDrag={start:clampRegionPoint(c),end:clampRegionPoint(c)};dirty=true}
 function cancelRegionDrag(){if(regionDrag){regionDrag=null;if(drag)drag.moved=true;dirty=true}}
 function setRegion(r){
  const {w,h}=regionSize(r);if(w*h>REGION_LIMIT){status('Selection exceeds '+REGION_LIMIT.toLocaleString()+' cells. Select a smaller region.');dirty=true;return false}
  cancelElevation();cancelScenery();region=r;regionCache=null;dirty=true;syncRegion();syncScenery();syncElevation();syncAreaGenerator();syncEncounters();status('Selected '+w+' × '+h+' tiles. Choose a bulk operation in the Region panel.');return true;
 }
 function finishRegion(){if(!regionDrag)return;const r=regionBounds(regionDrag.start,regionDrag.end);regionDrag=null;setRegion(r)}
 function selectWholeSection(){
  let id=area,o={x:0,y:0};if(area===WORLD){const c=hoverPoint?cell(hoverPoint):cell({x:canvas.width/2,y:canvas.height/2}),q=api.resolve(c.x,c.y);if(!q)return status('Point at a map section first.');id=q.area;o=api.origin(id)}
  const b=api.size(id);setRegion(regionBounds(o,{x:o.x+b.w-1,y:o.y+b.h-1}));
 }
 function collectRegion(r){
  const {w,h}=regionSize(r);if(w*h>REGION_LIMIT)throw Error('Region too large.');
  const sections=new Map(),tiles=[],objects=[];let blockedTiles=0,blockedObjects=0,partial=0,outside=0;
  for(let y=r.y0;y<=r.y1;y++)for(let x=r.x0;x<=r.x1;x++){
   const q=strokeTarget(r.view,x,y);if(!q){outside++;continue}
   if(!sections.has(q.area))sections.set(q.area,{snap:api.snapshot(q.area),origin:r.view===WORLD?api.origin(q.area):{x:0,y:0}});
   const value=sections.get(q.area).snap.tiles[q.y]?.[q.x];
   if(value===undefined||!editableTile(value,value)||api.protected(q.area,q.x,q.y,1,1)){blockedTiles++;continue}
   tiles.push({area:q.area,x:q.x,y:q.y,viewX:x,viewY:y,value});
  }
  for(const [id,{snap,origin:o}] of sections)for(const entity of snap.entities){
   const x=entity.x+o.x,y=entity.y+o.y,ew=entity.w||1,eh=entity.h||1;
   if(x>r.x1||y>r.y1||x+ew-1<r.x0||y+eh-1<r.y0)continue;
   if(!visibleObject(entity)||!editableObject(entity)||entity.locked||api.protected(id,entity.x,entity.y,ew,eh)){blockedObjects++;continue}
   if(x<r.x0||y<r.y0||x+ew-1>r.x1||y+eh-1>r.y1){partial++;continue}
   objects.push({...entity,area:id,viewX:x,viewY:y});
  }
  return {tiles,objects,blockedTiles,blockedObjects,partial,outside,sections:sections.size};
 }
 function regionContents(){if(!region||region.view!==area)return null;if(!regionCache)regionCache=collectRegion(region);return regionCache}
 function scopeAllows(kind){const value=el('meRegionScope')?.value||'both';return value==='both'||value===kind}
 function syncRegion(){
  if(!el('meRegionInfo'))return;
  syncTransfer();
  const panel=el('meRegionPanel'),info=el('meRegionInfo'),r=regionContents();panel.open=panel.open||tool==='region';
  if(!r){info.textContent='Drag with the Region tool to select a rectangle.';for(const id of ['meRegionFill','meRegionReplace','meRegionSwap','meRegionDialogue','meRegionSolid','meRegionZoom','meRegionClear'])el(id).disabled=true;return}
  const {w,h}=regionSize(region);info.textContent=w+' × '+h+' · '+r.sections+' section(s) · '+r.tiles.length+' editable tiles · '+r.objects.length+' editable objects. Skipped: '+r.blockedTiles+' cells, '+r.blockedObjects+' protected/hidden/locked objects, '+r.partial+' partial objects'+(r.outside?', '+r.outside+' outside':'')+'.';
  const source=el('meRegionTileSource'),prior=source.value;source.replaceChildren();
  for(const value of [...new Set(r.tiles.map(t=>t.value))].sort((a,b)=>a-b)){const option=document.createElement('option');option.value=String(value);option.textContent=tileItems.find(t=>t.value===value)?.label||String(value);source.append(option)}
  if([...source.options].some(o=>o.value===prior))source.value=prior;
  const art=el('meRegionArtSource'),prev=art.value;art.replaceChildren();
  for(const path of [...new Set(r.objects.map(o=>o.art).filter(Boolean))].sort()){const option=document.createElement('option');option.value=path;option.textContent=title(path);art.append(option)}
  if([...art.options].some(o=>o.value===prev))art.value=prev;
  const tileReady=scopeAllows('tiles')&&selected?.kind==='tile'&&r.tiles.length>0;
  el('meRegionFill').disabled=!tileReady;el('meRegionReplace').disabled=!tileReady||!source.options.length;
  el('meRegionSwap').disabled=!scopeAllows('objects')||selected?.kind!=='art'||!art.options.length;
  el('meRegionDialogue').disabled=!scopeAllows('objects')||!r.objects.some(o=>o.kind==='added'&&['npc','sign','chest'].includes(o.type));
  el('meRegionSolid').disabled=!scopeAllows('objects')||!r.objects.some(o=>o.kind==='added'&&['decoration','solid'].includes(o.type));
  el('meRegionZoom').disabled=false;el('meRegionClear').disabled=false;
 }
 function runRegionEdit(mode,opts={}){
  if(!region||region.view!==area)return status('Select a region first.');
  // Re-read live snapshots before applying any change. Selection is not an authorization cache.
  regionCache=null;const r=regionContents(),ops=[];let skipped=0;
  if(mode==='fill'||mode==='replace'){
   if(!scopeAllows('tiles')||selected?.kind!=='tile')return status('Choose a terrain tile from the library.');
   for(const t of r.tiles){if(mode==='replace'&&t.value!==opts.source)continue;if(t.value===selected.value)continue;if(!editableTile(t.value,selected.value)){skipped++;continue}ops.push(()=>{areaPatch(t.area,true).tiles[t.x+','+t.y]=selected.value})}
  }else{
   if(!scopeAllows('objects'))return status('Enable object selection.');
   for(const o of r.objects){
    const patch=areaPatch(o.area),added=o.kind==='added'?patch.added.find(p=>p.id===o.id):null;
    if(mode==='swap'){
     if(selected?.kind!=='art'||o.art!==opts.source)continue;
     if(!allowed.has(selected.art)||selected.animation&&(!added||!editableLayer('animated')||added.type==='npc')){skipped++;continue}
     if(added){const next={...added,art:selected.art};delete next.animation;delete next.animRule;if(selected.animation){next.animation=selected.animation;Object.assign(next,animFields(placementAnimationRule,selected.animation,next.type))}
      if(!editableObject(next)){skipped++;continue}if(next.art===added.art&&next.animation===added.animation)continue;
      ops.push(()=>{const a=areaPatch(o.area,true);a.added[a.added.findIndex(p=>p.id===o.id)]=next});
     }else{if(o.art===selected.art)continue;ops.push(()=>{const a=areaPatch(o.area,true);a.native[o.ref]={...a.native[o.ref],art:selected.art}})}
    }else if(mode==='dialogue'){
     if(!added||!['npc','sign','chest'].includes(added.type))continue;const value=String(opts.text??'').slice(0,400);if(added.text===value)continue;
     ops.push(()=>{added.text=value});
    }else if(mode==='solid'){
     if(!added||!['decoration','solid'].includes(added.type)||added.type===opts.type)continue;
     if(!['decoration','solid'].includes(opts.type)||!editableObject({...added,type:opts.type})){skipped++;continue}
     ops.push(()=>{added.type=opts.type});
    }
   }
  }
  if(!ops.length){syncRegion();return status('No eligible changes in this region.'+(skipped?' '+skipped+' incompatible.':''))}
  if(opts.confirm&&!opts.confirm(ops.length))return;
  change(()=>{for(const op of ops)op()},'Region '+mode+': '+ops.length+' change(s).'+(skipped?' '+skipped+' incompatible skipped.':'')+' One undo restores the edit.');
 }
 function zoomRegion(){
  if(!region)return;const {w,h}=regionSize(region);resize();camera.z=Math.max(.25,Math.min(96,Math.min(canvas.width/(w+4),canvas.height/(h+4))));camera.x=(region.x0+region.x1+1)/2-canvas.width/camera.z/2;camera.y=(region.y0+region.y1+1)/2-canvas.height/camera.z/2;clampCamera();dirty=true;sync();
 }
 function setupRegion(){
  const panel=document.createElement('details');panel.id='meRegionPanel';panel.className='meRegionPanel';panel.innerHTML='<summary>Region selection & bulk editing</summary><small id="meRegionInfo"></small><div class="meRegionActions"><button id="meRegionAll">Select section</button><button id="meRegionZoom">Zoom to region</button><button id="meRegionClear">Clear region</button></div><label>Selection scope <select id="meRegionScope"><option value="both">Terrain + objects</option><option value="tiles">Tiles only</option><option value="objects">Objects only</option></select></label><small>Choose a replacement from the asset library.</small><button id="meRegionFill">Fill with selected tile</button><label>Replace tile type <select id="meRegionTileSource"></select></label><button id="meRegionReplace">Replace matching tiles</button><label>Replace asset <select id="meRegionArtSource"></select></label><button id="meRegionSwap">Swap matching assets</button><label>Placed object dialogue <textarea id="meRegionText" maxlength="400" rows="2"></textarea></label><button id="meRegionDialogue">Apply dialogue to placed NPCs / signs / chests</button><label>Placed scenery collision <select id="meRegionSolidType"><option value="decoration">Walkable</option><option value="solid">Solid</option></select></label><button id="meRegionSolid">Apply scenery collision</button>';
  el('meSidebar').insertBefore(panel,el('meSidebar').querySelector('.meLayerPanel'));
  const css=document.createElement('style');css.textContent='#crittersMapEditor .meRegionPanel{display:flex;flex-direction:column;gap:6px;padding:7px;background:#1a322a;border:1px solid #628775;border-radius:5px}#crittersMapEditor .meRegionPanel:not([open])>*:not(summary){display:none!important}#crittersMapEditor .meRegionPanel summary{font-weight:700;cursor:pointer}#crittersMapEditor .meRegionPanel label{display:grid;gap:3px;min-width:0;font-size:11px}#crittersMapEditor .meRegionPanel select,#crittersMapEditor .meRegionPanel textarea{width:100%;min-width:0}#crittersMapEditor .meRegionPanel textarea{background:#29443a;color:#edf3eb;border:1px solid #668577;border-radius:5px;resize:vertical}#crittersMapEditor .meRegionActions{display:flex;flex-wrap:wrap;gap:4px}#crittersMapEditor .meRegionPanel button{white-space:normal;text-align:left;font-size:11px}#crittersMapEditor.meDesktop .meToolbar{flex-wrap:wrap}';root.append(css);
  el('meRegionAll').onclick=()=>{selectTool('region');selectWholeSection()};el('meRegionZoom').onclick=zoomRegion;
  el('meRegionClear').onclick=()=>{cancelElevation();cancelScenery();cancelTransfer();region=null;regionCache=null;syncRegion();syncScenery();syncElevation();syncAreaGenerator();syncEncounters();dirty=true};
  el('meRegionScope').onchange=()=>{cancelTransfer();syncRegion();dirty=true};
  const approval=n=>confirm('Apply '+n+' change(s) to the selected region? This is one undoable action.');
  const run=(mode,options={})=>{try{runRegionEdit(mode,{...options,confirm:approval})}catch(e){status('Region edit failed: '+e.message)}};
  el('meRegionFill').onclick=()=>run('fill');el('meRegionReplace').onclick=()=>run('replace',{source:Number(el('meRegionTileSource').value)});
  el('meRegionSwap').onclick=()=>run('swap',{source:el('meRegionArtSource').value});
  el('meRegionDialogue').onclick=()=>run('dialogue',{text:el('meRegionText').value});
  el('meRegionSolid').onclick=()=>run('solid',{type:el('meRegionSolidType').value});setupTransfer(panel);syncRegion();
 }
 // Phase 7: a clipboard is a frozen selection, while cut/move is a staged
 // transaction. All validation occurs before any source or destination mutation.
 function cancelTransfer(){transfer=null;transferPreview=null;prefabSelected=null;dirty=true}
 function entityKey(id,o){return id+':'+(o.kind==='added'?o.id:o.ref)}
 function cellKey(id,x,y){return id+':'+x+','+y}
 function nativeScenery(o){return o.kind==='native'&&/^(yard|public):/.test(o.ref||'')&&objectLayer(o)==='scenery'&&!o.locked}
 function captureRegion(mode){
  if(!region||region.view!==area)throw Error('Select a region first.');
  const r=region,contents=collectRegion(r),{w,h}=regionSize(r),tiles=[],objects=[];
  let skipped=contents.blockedTiles+contents.blockedObjects+contents.partial+contents.outside;
  if(scopeAllows('objects'))for(const o of contents.objects){
   const placed=o.kind==='added'?areaPatch(o.area).added.find(p=>p.id===o.id):null;
   if(placed){objects.push({...o,source:clone(placed),rx:o.viewX-r.x0,ry:o.viewY-r.y0});continue}
   // Native scenery can be relocated in its authored section, or copied as a
   // new generic scenery asset. Unique authored actors, buildings and story
   // objects remain untouched until connection migration is implemented.
   if(!nativeScenery(o)||mode==='copy'&&(!allowed.has(o.art)||o.w>16||o.h>16)){skipped++;continue}
   objects.push({...o,source:null,rx:o.viewX-r.x0,ry:o.viewY-r.y0});
  }
  const moving=new Set(objects.map(o=>entityKey(o.area,o))),protectedFootprints=new Set(),snapshots=new Map();
  if(scopeAllows('tiles'))for(const t of contents.tiles){
   if(!snapshots.has(t.area)){
    const snap=api.snapshot(t.area);snapshots.set(t.area,snap);
    for(const o of snap.entities){
     if(moving.has(entityKey(t.area,o)))continue;
     // Never clear or transpose the underlying footprint of an excluded object.
     for(let y=o.y;y<o.y+(o.h||1);y++)for(let x=o.x;x<o.x+(o.w||1);x++)protectedFootprints.add(cellKey(t.area,x,y));
    }
   }
   if(tileLayer(t.value)==='buildings'||protectedFootprints.has(cellKey(t.area,t.x,t.y))){skipped++;continue}
   if(mode!=='copy'&&!editableTile(t.value,api.floorTile(t.area))){skipped++;continue}
   const rule=areaPatch(t.area).encounters?.[t.x+','+t.y];if(rule&&layerState.encounters.locked){skipped++;continue}
   tiles.push({...t,rx:t.viewX-r.x0,ry:t.viewY-r.y0,...(rule?{encounter:rule}:{})});
  }
  if(!tiles.length&&!objects.length)throw Error('No transferable content; unlock the relevant layers or select a different region.');
  return {mode,view:r.view,rect:{...r},w,h,tiles,objects,skipped,revision,turn:0,mirror:false,flipY:false};
 }
 function transformedSize(p){return p.turn%2?{w:p.h,h:p.w}:{w:p.w,h:p.h}}
 // Transform every corner of an object's footprint; all items retain their
 // relative layout, including non-square sprites and directional terrain.
 function transformPoint(p,x,y){
  if(p.mirror)x=p.w-1-x;if(p.flipY)y=p.h-1-y;
  switch(p.turn%4){case 1:return {x:p.h-1-y,y:x};case 2:return {x:p.w-1-x,y:p.h-1-y};case 3:return {x:y,y:p.w-1-x};default:return {x,y}}
 }
 function transformFootprint(p,x,y,w,h){
  const corners=[transformPoint(p,x,y),transformPoint(p,x+w-1,y),transformPoint(p,x,y+h-1),transformPoint(p,x+w-1,y+h-1)];
  const xs=corners.map(q=>q.x),ys=corners.map(q=>q.y),left=Math.min(...xs),top=Math.min(...ys);
  return {x:left,y:top,w:Math.max(...xs)-left+1,h:Math.max(...ys)-top+1};
 }
 function transformTerrain(p,t){
  if(t<17||t>28)return t;
  const base=17+Math.floor((t-17)/4)*4;let d=t-base;
  if(p.mirror)d=[0,3,2,1][d];if(p.flipY)d=[2,1,0,3][d];
  return base+(d+p.turn)%4;
 }
 function copyRegion(cut){
  try{cancelTransfer();clipboard=captureRegion(cut?'cut':'copy');syncTransfer();status((cut?'Cut staged: source stays until paste. ':'Copied to editor clipboard. ')+clipboard.tiles.length+' tiles, '+clipboard.objects.length+' objects; '+clipboard.skipped+' skipped.')}
  catch(e){status(e.message)}
 }
 function beginTransfer(mode){
  cancelElevation();cancelLinear();cancelScenery();cancelTransfer();try{
   if(mode==='copy'||mode==='cut'){if(!clipboard)throw Error('Copy or cut a region first.');if(clipboard.mode==='cut'&&clipboard.revision!==revision)throw Error('The cut source changed. Cut the region again.');transfer={...clipboard,mode:clipboard.mode==='cut'?'cut':'copy'}}
   else transfer={...captureRegion('move'),mode:'move'};
   tool='region';moveFrom=null;transferPreview=null;dirty=true;sync();status('Click a destination to '+(transfer.mode==='copy'?'paste':'move')+'. R rotates; Esc cancels. Source is unchanged until confirmation.');
  }catch(e){status(e.message)}
 }
 function turnTransfer(delta){if(!transfer)return;transfer.turn=(transfer.turn+delta+4)%4;transferPreview=null;dirty=true;syncTransfer()}
 function mirrorTransfer(vertical){if(!transfer)return;if(vertical)transfer.flipY=!transfer.flipY;else transfer.mirror=!transfer.mirror;transferPreview=null;dirty=true;syncTransfer()}
 function startTransform(turn,mirror,flipY=false){
  beginTransfer('move');if(!transfer)return;
  transfer.turn=turn;transfer.mirror=mirror;transfer.flipY=flipY;transferPreview=null;syncTransfer();dirty=true;status('Transformed region staged. Click destination (original top-left to transform in place).');
 }
 function validateTransfer(p,anchor,view=area){
  const moving=p.mode!=='copy',tiles=[],objects=[],problems=[],snaps=new Map(),removed=new Set(),sourceCells=new Set(),counts=new Map(),destTerrain=new Map(),destOccupied=new Map();
  const fail=msg=>{if(problems.length<5&&!problems.includes(msg))problems.push(msg)};
  if(moving&&p.revision!==revision){fail('Source changed; select and move again.');return {valid:false,problems,tiles,objects}}
  const size=transformedSize(p),bounds=api.size(view);
  if(anchor.x<0||anchor.y<0||anchor.x+size.w>bounds.w||anchor.y+size.h>bounds.h)fail('Region footprint is outside the map.');
  const snapshot=id=>{if(!snaps.has(id))snaps.set(id,api.snapshot(id));return snaps.get(id)};
  if(moving){
   for(const t of p.tiles){if(!editableTile(t.value,api.floorTile(t.area))||api.protected(t.area,t.x,t.y,1,1))fail('Source terrain is now protected or locked.');sourceCells.add(cellKey(t.area,t.x,t.y))}
   for(const o of p.objects){if(!editableObject(o)||api.protected(o.area,o.x,o.y,o.w,o.h))fail('Source object is now protected or locked.');removed.add(entityKey(o.area,o))}
  }
  function occupied(id,x,y){
   if(!destOccupied.has(id)){const set=new Set();for(const o of snapshot(id).entities)if(!removed.has(entityKey(id,o)))for(let yy=o.y;yy<o.y+(o.h||1);yy++)for(let xx=o.x;xx<o.x+(o.w||1);xx++)set.add(xx+','+yy);destOccupied.set(id,set)}
   return destOccupied.get(id).has(x+','+y)
  }
  for(const t of p.tiles){
   const pos=transformPoint(p,t.rx,t.ry),x=anchor.x+pos.x,y=anchor.y+pos.y,q=strokeTarget(view,x,y),value=transformTerrain(p,t.value);
   if(!q){fail('A tile falls outside a construction section.');continue}
   const old=snapshot(q.area).tiles[q.y]?.[q.x];
   if(p.prefabId&&!prefabAllowsArea(p,q.area)){fail('This prefab is intended for '+p.context+' maps.');continue}
   if(!editableTile(old,value)||api.protected(q.area,q.x,q.y,1,1)||tileLayer(old)==='buildings'){fail('Destination contains protected or locked terrain.');continue}
   if(occupied(q.area,q.x,q.y)&&(old!==value||sourceCells.has(cellKey(q.area,q.x,q.y)))){fail('Destination terrain would overwrite an existing object.');continue}
   if(layerState.encounters.locked&&(t.encounter||areaPatch(q.area).encounters?.[q.x+','+q.y])){fail('Destination wild encounters are locked.');continue}
   if(t.encounter&&t.encounter!=='off'&&!encounterEligible(q.area,value,t.encounter)){fail('Encounter zone needs walkable terrain and a valid regional pool.');continue}
   const k=cellKey(q.area,q.x,q.y);destTerrain.set(k,value);tiles.push({q,x,y,value,encounter:t.encounter});
  }
  for(const o of p.objects){
   // Keep all existing sprite artwork upright. Rotation applies to layout
   // and directional tiles; artwork requiring rotation is a later asset task.
   // Non-square sprites retain their original dimensions to avoid distortion.
   const pos=transformFootprint(p,o.rx,o.ry,o.w,o.h),x=anchor.x+pos.x,y=anchor.y+pos.y,q=strokeTarget(view,x,y);
   const w=o.w,h=o.h;
   if(p.turn%2&&w!==h){fail('Quarter-turn includes a non-square object; use 180° or select square objects.');continue}
   if(!q||q.x+w>api.size(q.area).w||q.y+h>api.size(q.area).h){fail('Object would cross a section boundary.');continue}
   if(p.prefabId&&!prefabAllowsArea(p,q.area)){fail('This prefab is intended for '+p.context+' maps.');continue}
   if(!editableObject(o)||api.protected(q.area,q.x,q.y,w,h)){fail('Destination object layer is protected or locked.');continue}
   if(moving&&o.kind==='native'&&q.area!==o.area){fail('Authored scenery must stay in its original section.');continue}
   const snap=snapshot(q.area);let blocked=false;
   for(let yy=q.y;yy<q.y+h;yy++)for(let xx=q.x;xx<q.x+w;xx++){
    if(occupied(q.area,xx,yy)){blocked=true;continue}
    const k=cellKey(q.area,xx,yy),value=destTerrain.has(k)?destTerrain.get(k):sourceCells.has(k)?api.floorTile(q.area):snap.tiles[yy]?.[xx];
    if(tileLayer(value)==='buildings'||value===api.tileTypes.void){blocked=true}
    if((o.source?.type==='npc'||o.source?.type==='sign'||o.source?.type==='chest')&&api.solidTile?.(value))blocked=true;
   }
   if(blocked){fail('An object overlaps existing content, empty land or invalid terrain.');continue}
   if(o.kind==='added'&&moving&&q.area!==o.area&&areaPatch(q.area).added.some(a=>a.id===o.id)){fail('Destination already has this object ID.');continue}
   if(o.kind==='added'||!moving){const delta=moving&&q.area===o.area?0:1;counts.set(q.area,(counts.get(q.area)||0)+delta)}
   objects.push({o,q,x,y,w,h});
  }
  for(const [id,n] of counts){const leaving=moving?p.objects.filter(o=>o.kind==='added'&&o.area===id&&objects.some(d=>d.o===o&&d.q.area!==id)).length:0;if(areaPatch(id).added.length+n-leaving>ASSET_LIMIT)fail('Destination exceeds the placed-asset limit.')}
  return {valid:!problems.length,problems,tiles,objects};
 }
 function removeRegionSource(p){
  for(const t of p.tiles){areaPatch(t.area,true).tiles[t.x+','+t.y]=api.floorTile(t.area);if(t.encounter)writeEncounter(t.area,t.x,t.y,null)}
  for(const o of p.objects){const a=areaPatch(o.area,true);if(o.kind==='added')a.added=a.added.filter(v=>v.id!==o.id);else a.native[o.ref]={...a.native[o.ref],deleted:true}}
 }
 function applyTransferAt(anchor,ask=false){
  if(!transfer)return false;
  try{
   const p=transfer,plan=validateTransfer(p,anchor);
   if(!plan.valid){status('Cannot place region: '+plan.problems.join(' '));return false}
   const moving=p.mode!=='copy',action=p.prefabId?'Place prefab':moving?'Move':'Paste';
   if(ask&&(!p.prefabId||el('mePrefabConfirm')?.checked!==false)&&!confirm(action+' '+plan.tiles.length+' tiles and '+plan.objects.length+' objects? Destination terrain may be replaced. '+p.skipped+' source items excluded. One undo restores the change.'))return false;
   const view=area,sz=transformedSize(p),base='editor-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);let serial=0;
   change(()=>{
    if(moving)removeRegionSource(p);
    for(const d of plan.tiles){areaPatch(d.q.area,true).tiles[d.q.x+','+d.q.y]=d.value;if(d.encounter||areaPatch(d.q.area).encounters?.[d.q.x+','+d.q.y])writeEncounter(d.q.area,d.q.x,d.q.y,d.encounter)}
    for(const d of plan.objects){
     const {o,q,w,h}=d,a=areaPatch(q.area,true);
     if(moving&&o.kind==='native'){const change={...a.native[o.ref],x:q.x,y:q.y};delete change.deleted;if(o.ref.startsWith('public:natural:')&&allowed.has(o.art))change.art=o.art;a.native[o.ref]=change;continue}
     const source=o.source||{type:o.solid?'solid':'decoration',art:o.art,text:'',reward:null};
     a.added.push({...source,id:moving?source.id:base+'-'+(++serial),x:q.x,y:q.y,w,h});
    }
   },action+' region: '+plan.tiles.length+' tiles, '+plan.objects.length+' objects. One undo restores the edit.');
   if(moving&&clipboard?.mode==='cut')clipboard=null;
   const repeat=p.prefabId&&el('mePrefabRepeat')?.checked!==false;
   if(repeat){transfer={...p,revision};transferPreview=null;prefabSelected=p.prefabId}else cancelTransfer();region=regionBounds(anchor,{x:anchor.x+sz.w-1,y:anchor.y+sz.h-1},view);regionCache=null;sync();dirty=true;return true;
  }catch(e){status('Region transfer failed: '+e.message);return false}
 }
 function deleteRegion(ask=false){
  try{
   const p=captureRegion('move');
   if(ask&&!confirm('Delete '+p.tiles.length+' tiles and '+p.objects.length+' objects? '+p.skipped+' protected/excluded items will remain. One undo restores the deletion.'))return;
   cancelTransfer();change(()=>removeRegionSource(p),'Deleted region: '+p.tiles.length+' tiles, '+p.objects.length+' objects. One undo restores it.');
  }catch(e){status('Delete failed: '+e.message)}
 }
 function syncTransfer(){
  if(!el('meTransferInfo'))return;
  el('meTransferInfo').textContent=transfer?'Placing '+transfer.mode+' · '+transformedSize(transfer).w+' × '+transformedSize(transfer).h+' · '+transfer.turn*90+'°'+(transfer.mirror?' · horizontal mirror':'')+(transfer.flipY?' · vertical mirror':''):clipboard?'Clipboard: '+clipboard.mode+' · '+clipboard.w+' × '+clipboard.h:'Select a region to move or copy.';
  for(const id of ['meRegionMove','meRegionCopy','meRegionCut','meRegionDelete','meRegionRotate','meRegionMirror','meRegionFlipY'])el(id).disabled=!region;
  el('meRegionPaste').disabled=!clipboard;el('meTransferRotate').disabled=!transfer;el('meTransferMirror').disabled=!transfer;el('meTransferFlipY').disabled=!transfer;el('meTransferCancel').disabled=!transfer;
 }
 function setupTransfer(panel){
  const section=document.createElement('div');section.className='meTransferPanel';section.innerHTML='<strong>Move & transform</strong><small id="meTransferInfo"></small><div class="meRegionActions"><button id="meRegionMove">Move</button><button id="meRegionCopy">Copy</button><button id="meRegionCut">Cut</button><button id="meRegionPaste">Paste</button><button id="meRegionDelete">Delete region</button></div><div class="meRegionActions"><button id="meRegionRotate">Rotate 90°</button><button id="meRegionMirror">Mirror horizontal</button><button id="meRegionFlipY">Mirror vertical</button></div><small>While placing:</small><div class="meRegionActions"><button id="meTransferRotate">Rotate +90°</button><button id="meTransferMirror">Mirror H</button><button id="meTransferFlipY">Mirror V</button><button id="meTransferCancel">Cancel</button></div><small>Authored buildings, story objects and native NPCs are protected. Sprite artwork stays upright.</small>';
  panel.querySelector('.meRegionActions').after(section);
  const style=document.createElement('style');style.textContent='#crittersMapEditor .meTransferPanel{display:grid;gap:5px;padding:7px;border:1px solid #628775;border-radius:5px}#crittersMapEditor .meTransferPanel small{overflow-wrap:anywhere}';root.append(style);
  el('meRegionMove').onclick=()=>beginTransfer('move');el('meRegionCopy').onclick=()=>copyRegion(false);el('meRegionCut').onclick=()=>copyRegion(true);el('meRegionPaste').onclick=()=>beginTransfer('copy');el('meRegionDelete').onclick=()=>deleteRegion(true);
  el('meRegionRotate').onclick=()=>startTransform(1,false);el('meRegionMirror').onclick=()=>startTransform(0,true);el('meRegionFlipY').onclick=()=>startTransform(0,false,true);
  el('meTransferRotate').onclick=()=>turnTransfer(1);el('meTransferMirror').onclick=()=>mirrorTransfer(false);el('meTransferFlipY').onclick=()=>mirrorTransfer(true);el('meTransferCancel').onclick=()=>{cancelTransfer();syncTransfer()};syncTransfer();
 }
 function drawTransferOverlay(){
  if(!transfer||!hoverPoint||spacePan)return;
  const p=transfer,c=cell(hoverPoint),key=[area,c.x,c.y,p.turn,p.mirror,p.flipY,revision].join(':');
  if(!transferPreview||transferPreview.key!==key){try{transferPreview={key,plan:validateTransfer(p,c)}}catch(e){transferPreview={key,plan:{valid:false,problems:[e.message],tiles:[],objects:[]}}}}
  const plan=transferPreview.plan,z=camera.z,sz=transformedSize(p),x=(c.x-camera.x)*z,y=(c.y-camera.y)*z;
  ctx.save();ctx.globalAlpha=.4;
  for(const t of plan.tiles){ctx.fillStyle=api.tileColor(t.value)||'#81c496';ctx.fillRect((t.x-camera.x)*z,(t.y-camera.y)*z,z,z)}
  for(const o of plan.objects){ctx.fillStyle='#e9db8f';ctx.fillRect((o.x-camera.x)*z,(o.y-camera.y)*z,o.w*z,o.h*z)}
  ctx.globalAlpha=1;ctx.strokeStyle=plan.valid?'#9affc9':'#ff9991';ctx.lineWidth=2;ctx.setLineDash([5,3]);ctx.strokeRect(x,y,sz.w*z,sz.h*z);ctx.setLineDash([]);ctx.font='bold 12px system-ui';ctx.fillStyle=ctx.strokeStyle;ctx.fillText(plan.valid?(p.prefabId?'Click to stamp '+p.prefabName:'Click to place region'):(plan.problems[0]||'Invalid destination'),Math.max(4,x),Math.max(14,y-5));ctx.restore();
 }
 // The authored world is a rectangular grid of shared column/row bands.
 // New space is appended to a band, preserving local authored coordinates.
 // Insert/remove may rearrange only the extension, not story-critical land.
 function resizeBandInfo(id,axis,layout=layoutFor(data.layout)){
  const band=api.layoutBand?.(id,axis);if(!band||!layout)throw Error('Choose an overworld map section.');
  const key=axis==='x'?'cols':'rows',base=api.layoutBase()[key][band.index],length=layout[key][band.index];
  return {...band,key,base,length};
 }
 function shiftCoordinate(v,index,delta){
  if(delta>0)return v>=index?v+delta:v;
  if(v>=index&&v<index-delta)return null;
  return v>=index-delta?v+delta:v;
 }
 function planResize({id,axis,mode,index,count,fill,all=false}){
  if(!api.layoutBase||!api.sizeForLayout)throw Error('World resizing is unavailable.');
  if(anyLocked()||!editableLayer('terrain'))throw Error('Unlock all layers and show terrain before resizing world geometry.');
  if(!['x','y'].includes(axis)||!['expand','insert','remove'].includes(mode)||!isInt(count,1,LAYOUT_STEP))throw Error('Choose a valid operation and 1–'+LAYOUT_STEP+' tiles.');
  const old=layoutFor(data.layout),band=resizeBandInfo(id,axis,old),delta=mode==='remove'?-count:count,dim=axis==='x'?'w':'h';
  if(mode==='expand')index=band.length;
  if(!isInt(index,band.base,band.length)||mode==='remove'&&index+count>band.length)throw Error('Only new terrain strips beyond the original '+band.base+' tiles may be inserted or removed.');
  if(band.length+delta<band.base||band.length+delta>band.base+LAYOUT_EXTRA)throw Error('A band may grow up to '+LAYOUT_EXTRA+' tiles beyond its original size.');
  const layout=clone(old);layout[band.key][band.index]+=delta;
  const next=clone(data);const normalized=normalizeLayout(layout);if(normalized)next.layout=normalized;else delete next.layout;
  const player=api.layoutPlayer?.(),affected=new Set(band.areas),fillValues=[api.tileTypes.grass,api.tileTypes.path,api.tileTypes.stone,api.tileTypes.water,api.tileTypes.tall,api.tileTypes.rice,api.tileTypes.void];
  if(delta>0&&!fillValues.includes(fill))throw Error('Choose a valid fill terrain.');
  if(player&&affected.has(player.area)&&(axis==='x'?player.x:player.y)>=index)throw Error('This would shift or remove the player location. Exit the editor and move the player onto unchanged land first.');
  let shiftedTiles=0,removedTiles=0,shiftedObjects=0,filled=0,portalCells=0;
  for(const name of band.areas){
   const previous=next.areas[name],patch=previous||{tiles:{},native:{},added:[]},newTiles={};
   const newSize=api.sizeForLayout(name,layout);
   for(const [k,t] of Object.entries(patch.tiles)){
    const [x,y]=k.split(',').map(Number),v=axis==='x'?x:y,n=shiftCoordinate(v,index,delta);
    if(n===null){removedTiles++;continue}
    if(n!==v)shiftedTiles++;
    newTiles[(axis==='x'?n:x)+','+(axis==='y'?n:y)]=t;
   }
   for(const o of patch.added){
    const start=axis==='x'?o.x:o.y,end=start+(axis==='x'?o.w:o.h);
    if(delta>0&&start<index&&end>index)throw Error('Insertion cuts through a placed asset in '+name+'. Move it first.');
    if(delta<0&&start<index+count&&end>index)throw Error('Removal intersects a placed asset in '+name+'. Move or delete it first.');
    const n=shiftCoordinate(start,index,delta);if(n!==start){if(axis==='x')o.x=n;else o.y=n;shiftedObjects++}
    if(o.x+o.w>newSize.w||o.y+o.h>newSize.h)throw Error('A placed asset would leave '+name+'.');
   }
   // Generated scenery overrides have coordinate-derived references; do not
   // rewrite them blindly. Story/native reference migration is a later phase.
   for(const [ref,p] of Object.entries(patch.native)){
    const match=ref.match(/^public:natural:(\d+),(\d+)$/),v=axis==='x'?p.x:p.y,origin=match?Number(match[axis==='x'?1:2]):undefined;
    if(v!==undefined&&v>=index||origin!==undefined&&origin>=index)throw Error('A native object override in '+name+' would shift. Move/reset that override before resizing.');
   }
   if(delta>0&&(all||name===id)&&fill!==api.tileTypes.void){
    const x0=axis==='x'?index:0,x1=axis==='x'?index+count:newSize.w,y0=axis==='y'?index:0,y1=axis==='y'?index+count:newSize.h;
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
     if(api.layoutPortal?.(name,x,y,layout)){portalCells++;continue}
     newTiles[x+','+y]=fill;filled++;
    }
   }
   if(patch.encounters){const rules={};for(const [k,v] of Object.entries(patch.encounters)){const [x,y]=k.split(',').map(Number),n=shiftCoordinate(axis==='x'?x:y,index,delta);if(n!==null)rules[(axis==='x'?n:x)+','+(axis==='y'?n:y)]=v}patch.encounters=rules}
   patch.tiles=newTiles;
   if(Object.keys(patch.tiles).length||Object.keys(patch.native).length||patch.added.length||Object.keys(patch.encounters||{}).length)next.areas[name]=patch;else delete next.areas[name];
  }
  if(!layoutFitsPlayer(next.layout))throw Error('Resize would put the player outside the map.');
  return {next,id,axis,mode,index,count,band,newLength:band.length+delta,shiftedTiles,removedTiles,shiftedObjects,filled,portalCells};
 }
 function applyResize(options,ask=false){
  try{
   const plan=planResize(options),dim=plan.axis==='x'?'width':'height';
   const msg=plan.mode+' '+plan.count+' '+(plan.axis==='x'?'column(s)':'row(s)')+'; shared band '+dim+' '+plan.band.length+' → '+plan.newLength+'. '+plan.band.areas.length+' map sections affected. '+plan.shiftedTiles+' terrain edits and '+plan.shiftedObjects+' assets shifted; '+plan.removedTiles+' terrain edits removed; '+plan.filled+' new tiles filled. Original land and authored portals are preserved.';
   if(ask&&!confirm(msg+' Apply as one undoable edit?'))return false;
   let anchor=null,oldOrigin=null;if(canvas&&area===WORLD){anchor=api.resolve(Math.floor(camera.x+canvas.width/(2*camera.z)),Math.floor(camera.y+canvas.height/(2*camera.z)));if(anchor)oldOrigin=api.origin(anchor.area)}
   clearGeometrySelections();change(()=>{data=plan.next},'World resize: '+msg);
   markStripBookmarks(plan.band.areas);
   if(anchor&&oldOrigin){const now=api.origin(anchor.area);camera.x+=now.x-oldOrigin.x;camera.y+=now.y-oldOrigin.y}
   if(canvas)clampCamera();dirty=true;sync();return true;
  }catch(e){status('Resize failed: '+e.message);return false}
 }
 function resizeOptions(){
  return {id:el('meResizeArea').value,axis:el('meResizeAxis').value,mode:el('meResizeMode').value,index:Number(el('meResizeIndex').value),count:Number(el('meResizeCount').value),fill:Number(el('meResizeFill').value),all:el('meResizeAll').checked};
 }
 function syncResize(resetIndex=false){
  if(!el('meResizeInfo'))return;
  try{
   const opt=resizeOptions(),band=resizeBandInfo(opt.id,opt.axis),index=el('meResizeIndex'),count=el('meResizeCount'),remove=opt.mode==='remove';
   index.min=String(band.base);index.max=String(Math.max(band.base,band.length-(remove?Math.max(1,opt.count||1):0)));index.disabled=opt.mode==='expand';
   if(resetIndex||Number(index.value)<Number(index.min)||Number(index.value)>Number(index.max))index.value=String(opt.mode==='expand'?band.length:band.base);
   const max=Math.min(LAYOUT_STEP,remove?band.length-band.base:band.base+LAYOUT_EXTRA-band.length);count.max=String(Math.max(1,max));if(Number(count.value)>max&&max>0)count.value=String(max);
   el('meResizeFill').disabled=remove;el('meResizeAll').disabled=remove;
   el('meResizeInfo').textContent='Original '+(opt.axis==='x'?'width':'height')+': '+band.base+' · Current: '+band.length+' · Extra: '+(band.length-band.base)+' / '+LAYOUT_EXTRA+' tiles. '+band.areas.length+' aligned sections share this band.';
   el('meResizeApply').disabled=max<1||anyLocked()||!editableLayer('terrain');
  }catch(e){el('meResizeInfo').textContent=e.message;el('meResizeApply').disabled=true}
 }
 function setupResize(){
  if(!api.layoutBase||!api.layoutBand)return;
  const panel=document.createElement('details');panel.className='meRegionPanel';panel.innerHTML='<summary>Map expansion & terrain insertion</summary><small id="meResizeInfo"></small><label>Map section <select id="meResizeArea"></select></label><label>Direction / axis <select id="meResizeAxis"><option value="x">East / columns</option><option value="y">South / rows</option></select></label><label>Operation <select id="meResizeMode"><option value="expand">Expand outer edge</option><option value="insert">Insert into added strip</option><option value="remove">Remove from added strip</option></select></label><label>Insert / remove before local tile (0-based) <input id="meResizeIndex" type="number" min="0" value="0"></label><label>Number of tiles <input id="meResizeCount" type="number" min="1" max="32" value="8"></label><label>New terrain <select id="meResizeFill"></select></label><label><input id="meResizeAll" type="checkbox"> Fill all affected sections</label><button id="meResizeApply">Apply world resize</button><button id="meResizeUse">Use selected region / map center</button><small>Other sections in the same column or row expand together. Unfilled new space is empty. Original authored land, entrances and story coordinates cannot be shifted yet.</small>';
  el('meSidebar').insertBefore(panel,el('meSidebar').querySelector('.meLayerPanel'));
  const list=el('meResizeArea');for(const item of api.areas())if(api.layoutBand(item.id,'x')){const opt=document.createElement('option');opt.value=item.id;opt.textContent=item.label;list.append(opt)}
  if(session&&api.layoutBand(session.area,'x'))list.value=session.area;
  const fills=[['grass','Grass'],['path','Dirt path'],['stone','Stone path'],['water','Water'],['tall','Tall grass'],['rice','Rice field'],['void','Empty space']];
  for(const [key,label] of fills){if(api.tileTypes[key]===undefined)continue;const opt=document.createElement('option');opt.value=String(api.tileTypes[key]);opt.textContent=label;el('meResizeFill').append(opt)}
  for(const id of ['meResizeArea','meResizeAxis','meResizeMode'])el(id).onchange=()=>syncResize(true);
  el('meResizeCount').onchange=()=>syncResize();el('meResizeIndex').onchange=()=>syncResize();
  el('meResizeUse').onclick=()=>{const c=region&&region.view===area?{x:region.x0,y:region.y0}:cell({x:canvas.width/2,y:canvas.height/2}),q=area===WORLD?api.resolve(c.x,c.y):{area};if(q&&api.layoutBand(q.area,'x')){list.value=q.area;syncResize(true)}else status('Choose an overworld map section.')};
  el('meResizeApply').onclick=()=>applyResize(resizeOptions(),true);syncResize(true);
 }
 // Navigation preferences are local to the editor, not adventure or map
 // patch data. Area-local anchors keep bookmarks stable when other bands grow.
 function validBookmark(b){
  return !!b&&typeof b.id==='string'&&/^bm-[a-z0-9-]+$/.test(b.id)&&typeof b.name==='string'&&b.name.trim()&&b.name.length<=64&&areaNames.has(b.area)&&Number.isFinite(b.x)&&Number.isFinite(b.y)&&b.x>=0&&b.y>=0&&b.x<10000&&b.y<10000&&Number.isFinite(b.z)&&b.z>=.05&&b.z<=96;
 }
 function loadBookmarks(){
  try{const raw=JSON.parse(localStorage.getItem(BOOKMARK_STORE)||'[]');if(Array.isArray(raw)){const ids=new Set();bookmarks=raw.filter(b=>validBookmark(b)&&!ids.has(b.id)&&ids.add(b.id)).slice(0,BOOKMARK_LIMIT)}}catch{}
 }
 function changedLayoutAreas(before,after){if(!api.sizeForLayout)return [];return [...areaNames].filter(id=>{const a=api.sizeForLayout(id,before),b=api.sizeForLayout(id,after);return a.w!==b.w||a.h!==b.h})}
 function markStripBookmarks(affected){let changed=false;for(const b of bookmarks){if(affected&&!affected.includes(b.area))continue;const base=api.sizeForLayout?.(b.area,api.layoutBase?.())||api.size(b.area);if((b.x>=base.w||b.y>=base.h)&&!b.stripReview){b.stripReview=true;changed=true}}if(changed)saveBookmarks()}
 function saveBookmarks(){overviewSignature='';try{localStorage.setItem(BOOKMARK_STORE,JSON.stringify(bookmarks));return true}catch{status('Bookmarks could not be saved in browser storage; retained for this session.');return false}}
 function localAnchor(view,x,y,z){
  if(view===WORLD){const q=api.resolve(Math.floor(x),Math.floor(y));if(!q)return null;const o=api.origin(q.area);return {area:q.area,x:x-o.x,y:y-o.y,z,world:true}}
  if(!areaNames.has(view))return null;const b=api.size(view);return {area:view,x:Math.max(0,Math.min(b.w-.01,x)),y:Math.max(0,Math.min(b.h-.01,y)),z,world:false}
 }
 function currentAnchor(){return localAnchor(area,camera.x+canvas.width/(camera.z*2),camera.y+canvas.height/(camera.z*2),camera.z)}
 function bookmarkState(b){
  if(!areaNames.has(b.area))return 'missing';
  const size=api.size(b.area);if(b.x>=size.w||b.y>=size.h)return 'outside';
  const base=api.sizeForLayout?.(b.area,api.layoutBase?.())||size;
  if((b.x>=base.w||b.y>=base.h)&&(b.w!==size.w||b.h!==size.h||b.stripReview))return 'review';
  return 'ready';
 }
 function addBookmark(name,anchor=currentAnchor()){
  name=String(name||'').trim().slice(0,64);
  if(!anchor||!name)throw Error('Enter a bookmark name and center the map on a valid tile.');
  if(bookmarks.length>=BOOKMARK_LIMIT)throw Error('Bookmark limit reached; delete an old bookmark first.');
  const size=api.size(anchor.area),b={id:'bm-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9),name,...anchor,w:size.w,h:size.h};
  bookmarks.push(b);const ok=saveBookmarks();syncNavigation();if(ok)status('Bookmark saved: '+b.name);return b;
 }
 function navState(){
  const a=currentAnchor();
  return a?{...a,view:area}:{view:area,cx:camera.x+canvas.width/(2*camera.z),cy:camera.y+canvas.height/(2*camera.z),z:camera.z}
 }
 function pushNavigation(list,state){if(!state)return;const last=list[list.length-1];if(last&&JSON.stringify(last)===JSON.stringify(state))return;list.push(state);if(list.length>NAV_LIMIT)list.shift()}
 function anchorPosition(a,view){
  const b=api.size(a.area);if(a.x<0||a.y<0||a.x>=b.w||a.y>=b.h)return null;
  const o=view===WORLD?api.origin(a.area):{x:0,y:0};return {x:a.x+o.x,y:a.y+o.y};
 }
 function navigate(view,x,y,z,record=true){
  if(view!==WORLD&&!areaNames.has(view))return false;
  if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(z))return false;
  if(stroke||regionDrag||linearStroke){status('Finish or cancel the current edit before navigating.');return false}
  if(record){pushNavigation(navBack,navState());navForward=[]}
  if(view!==area){animationTarget=null;loadAnimationControls(placementAnimationRule);cancelElevation();cancelLinear();cancelScenery();cancelStroke();cancelRegionDrag();if(!transfer?.prefabId)cancelTransfer();else transferPreview=null;region=null;regionCache=null;moveFrom=null;hoverPoint=null;dismissContext();area=view;el('meArea').value=area}
  camera.z=Math.max(.05,Math.min(96,z));camera.x=x-canvas.width/(2*camera.z);camera.y=y-canvas.height/(2*camera.z);clampCamera();
  if(api.layoutBand?.(view,'x')&&el('meResizeArea'))el('meResizeArea').value=view;
  dirty=true;sync();if(!overviewDrag)canvas.focus({preventScroll:true});return true;
 }
 function jumpArea(id,world=false){
  if(id===WORLD)return jumpWorldOverview();
  if(!areaNames.has(id))return;
  const b=api.size(id),isOutdoor=!!api.layoutBand?.(id,'x'),view=world&&isOutdoor?WORLD:id,o=view===WORLD?api.origin(id):{x:0,y:0};
  const zoom=Math.max(.25,Math.min(32,Math.min(canvas.width/(b.w+4),canvas.height/(b.h+4))));
  navigate(view,o.x+b.w/2,o.y+b.h/2,zoom);status('Viewing '+areaLabel(id)+'.');
 }
 function jumpWorldOverview(){const b=api.size(WORLD);navigate(WORLD,b.w/2,b.h/2,Math.min(canvas.width/b.w,canvas.height/b.h));status('Whole-world overview. Click the minimap to jump to a location.')}
 function jumpBookmark(b){
  const state=bookmarkState(b);if(state==='outside'||state==='missing')return status('Bookmark is outside the current map. Expand the area or delete this bookmark.');
  if(state==='review'&&!confirm('This bookmark is on an extension that changed size. Its saved local coordinate may have shifted. Jump to that coordinate anyway?'))return;
  const view=b.world&&api.layoutBand?.(b.area,'x')?WORLD:b.area,pos=anchorPosition(b,view);
  if(pos&&navigate(view,pos.x,pos.y,b.z))status('Bookmark: '+b.name);
 }
 function goNavigation(from,to){
  while(from.length){const a=from.pop(),view=a.view===WORLD?WORLD:a.view;
   if(view!==WORLD&&!areaNames.has(view))continue;
   const pos=a.area?anchorPosition(a,view):{x:a.cx,y:a.cy};if(!pos)continue;
   pushNavigation(to,navState());navigate(view,pos.x,pos.y,a.z,false);return;
  }syncNavigation();
 }
 function areaLabel(id){return api.areas().find(a=>a.id===id)?.label||id}
 function syncNavigation(){
  if(!el('meNavPanel'))return;
  el('meNavBack').disabled=!navBack.length;el('meNavForward').disabled=!navForward.length;
  const list=el('meNavAreas'),entries=api.areas().filter(a=>a.id!==WORLD),search=navFilter.toLowerCase();
  const matches=entries.filter(a=>(a.label+' '+a.id).toLowerCase().includes(search));
  const sig=JSON.stringify(matches);if(list.dataset.sig!==sig){
   const old=list.value;list.replaceChildren();for(const a of matches){const opt=document.createElement('option');opt.value=a.id;opt.textContent=a.label;list.append(opt)}list.dataset.sig=sig;
   if(matches.some(a=>a.id===old))list.value=old;else if(matches.some(a=>a.id===area))list.value=area;
  }
  el('meNavOpen').disabled=!matches.length;el('meNavLocate').disabled=!matches.length||!api.layoutBand?.(list.value,'x');
  const bm=el('meBookmarkList'),bs=JSON.stringify(bookmarks.map(b=>[b.id,b.name,bookmarkState(b)]));
  if(bm.dataset.sig!==bs){bm.dataset.sig=bs;bm.replaceChildren();
   if(!bookmarks.length){const empty=document.createElement('small');empty.textContent='No saved locations yet.';bm.append(empty)}
   for(const b of bookmarks){
    const row=document.createElement('div');row.className='meBookmarkRow';const button=document.createElement('button');button.textContent=b.name;button.title=areaLabel(b.area)+' · '+Math.floor(b.x)+', '+Math.floor(b.y);const state=bookmarkState(b);button.disabled=state==='outside'||state==='missing';if(state==='review')button.textContent+=' (review)';if(button.disabled)button.textContent+=' (outside)';button.onclick=()=>jumpBookmark(b);
    const rename=document.createElement('button');rename.textContent='Rename';rename.onclick=()=>{const name=prompt('Bookmark name',b.name);if(name===null||!name.trim())return;b.name=name.trim().slice(0,64);saveBookmarks();syncNavigation()};
    const del=document.createElement('button');del.textContent='Delete';del.onclick=()=>{bookmarks=bookmarks.filter(v=>v.id!==b.id);saveBookmarks();syncNavigation()};row.append(button,rename,del);bm.append(row);
   }
  }
  const a=currentAnchor();el('meNavPosition').textContent=a?areaLabel(a.area)+' · '+Math.floor(a.x)+', '+Math.floor(a.y):'Outside map';
 }
 function setupNavigation(){
  const panel=document.createElement('details');panel.id='meNavPanel';panel.className='meRegionPanel meNavPanel';panel.open=desktopMode;panel.innerHTML='<summary>World overview & bookmarks</summary><canvas id="meOverview" tabindex="0" aria-label="World overview; use area list for keyboard navigation"></canvas><small id="meNavPosition"></small><div class="meRegionActions"><button id="meNavWorld">Whole world</button><button id="meNavBack" title="Previous view">Back</button><button id="meNavForward" title="Next view">Forward</button></div><label>Find map or interior <input id="meNavSearch" placeholder="Search areas" aria-label="Search areas"></label><select id="meNavAreas" size="5" aria-label="Matching map areas"></select><div class="meRegionActions"><button id="meNavOpen">Open area</button><button id="meNavLocate">Locate in world</button></div><label>Bookmark current view <input id="meBookmarkName" placeholder="Location name" maxlength="64"></label><button id="meBookmarkAdd">Save bookmark</button><div id="meBookmarkList"></div>';
  const sidebar=el('meSidebar');sidebar.prepend(panel);
  const style=document.createElement('style');style.textContent='#crittersMapEditor .meNavPanel{flex-shrink:0}#crittersMapEditor #meOverview{display:block;width:100%;height:132px;border:1px solid #759580;border-radius:4px;background:#14241e;cursor:crosshair;touch-action:none}#crittersMapEditor #meNavAreas{min-height:90px;font-size:11px}#crittersMapEditor #meNavSearch,#crittersMapEditor #meBookmarkName{width:100%;min-width:0;box-sizing:border-box}#crittersMapEditor #meBookmarkList{display:grid;gap:4px;max-height:210px;overflow:auto}#crittersMapEditor .meBookmarkRow{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:3px}#crittersMapEditor .meBookmarkRow button{overflow-wrap:anywhere;min-width:0;padding:4px;font-size:10px}';root.append(style);
  el('meNavWorld').onclick=jumpWorldOverview;el('meNavBack').onclick=()=>goNavigation(navBack,navForward);el('meNavForward').onclick=()=>goNavigation(navForward,navBack);
  el('meNavSearch').oninput=()=>{navFilter=el('meNavSearch').value;syncNavigation()};
  el('meNavAreas').onchange=syncNavigation;el('meNavAreas').ondblclick=()=>jumpArea(el('meNavAreas').value);
  el('meNavOpen').onclick=()=>jumpArea(el('meNavAreas').value);el('meNavLocate').onclick=()=>jumpArea(el('meNavAreas').value,true);
  const add=()=>{try{addBookmark(el('meBookmarkName').value);el('meBookmarkName').value=''}catch(e){status(e.message)}};
  el('meBookmarkAdd').onclick=add;el('meBookmarkName').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();add()}};
  const mini=el('meOverview');
  const point=e=>{const r=mini.getBoundingClientRect(),b=api.size(WORLD),scale=Math.min(mini.width/b.w,mini.height/b.h),ox=(mini.width-b.w*scale)/2,oy=(mini.height-b.h*scale)/2;
   return {x:Math.max(0,Math.min(b.w-.01,((e.clientX-r.left)*mini.width/r.width-ox)/scale)),y:Math.max(0,Math.min(b.h-.01,((e.clientY-r.top)*mini.height/r.height-oy)/scale))}};
  mini.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();mini.setPointerCapture(e.pointerId);overviewDrag={id:e.pointerId};const p=point(e);navigate(WORLD,p.x,p.y,area===WORLD?Math.max(camera.z,8):16);};
  mini.onpointermove=e=>{if(overviewDrag?.id!==e.pointerId)return;const p=point(e);navigate(WORLD,p.x,p.y,camera.z,false)};
  mini.onpointerup=mini.onpointercancel=mini.onlostpointercapture=()=>{overviewDrag=null};
  mini.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();jumpWorldOverview()}};
  panel.ontoggle=()=>{overviewSignature='';dirty=true};syncNavigation();
 }
 function tickOverview(now){
  const mini=el('meOverview');if(!mini||!el('meNavPanel').open||!mini.clientWidth||now-overviewLast<100)return;overviewLast=now;
  try{
   const b=api.size(WORLD),w=Math.max(1,Math.round(mini.clientWidth)),h=Math.max(1,Math.round(mini.clientHeight));
   if(mini.width!==w||mini.height!==h){mini.width=w;mini.height=h;overviewSignature=''}
   if(!overviewCache){const areas=api.overviewAreas?.()||[];overviewCache={areas,thumbs:new Map(),pending:areas.filter(a=>a.developed).map(a=>a.id)};overviewSignature=''}
   const cache=overviewCache;
   // One thumbnail per tick avoids building every chunk in the first frame.
   if(cache.pending.length){const id=cache.pending.shift();try{cache.thumbs.set(id,api.overviewThumbnail?.(id)||null)}catch{cache.thumbs.set(id,null)}overviewSignature=''}
   const sig=[w,h,area,camera.x,camera.y,camera.z,canvas.width,canvas.height,bookmarks.map(v=>v.id).join(','),revision].join(':');
   if(sig===overviewSignature)return;overviewSignature=sig;
   const c=mini.getContext('2d'),scale=Math.min(w/b.w,h/b.h),ox=(w-b.w*scale)/2,oy=(h-b.h*scale)/2;
   c.imageSmoothingEnabled=false;c.fillStyle='#14241e';c.fillRect(0,0,w,h);
   for(const a of cache.areas){const x=ox+a.x*scale,y=oy+a.y*scale,aw=a.w*scale,ah=a.h*scale;
    const thumb=cache.thumbs.get(a.id);c.fillStyle=a.developed?'#587754':'#263c33';c.fillRect(x,y,aw,ah);if(thumb)c.drawImage(thumb,x,y,aw,ah);
    c.strokeStyle=a.developed?'#adc4a055':'#78958166';c.lineWidth=.7;c.strokeRect(x,y,aw,ah);
    if(aw>=45&&ah>=13){c.font='8px system-ui';c.fillStyle='#172822cc';c.fillRect(x,y,aw,11);c.fillStyle='#eef3e8';c.save();c.beginPath();c.rect(x,y,aw,11);c.clip();c.fillText(a.label,x+2,y+8);c.restore()}
   }
   for(const m of bookmarks){if(!api.layoutBand?.(m.area,'x')||bookmarkState(m)==='outside')continue;const o=api.origin(m.area);c.fillStyle=bookmarkState(m)==='review'?'#f4b76a':'#f6df87';c.beginPath();c.arc(ox+(o.x+m.x)*scale,oy+(o.y+m.y)*scale,2.6,0,Math.PI*2);c.fill()}
   const anchor=area===WORLD?{x:0,y:0}:api.layoutBand?.(area,'x')?api.origin(area):null;
   if(anchor){const x=ox+(anchor.x+camera.x)*scale,y=oy+(anchor.y+camera.y)*scale,vw=canvas.width/camera.z*scale,vh=canvas.height/camera.z*scale;c.save();c.beginPath();c.rect(ox,oy,b.w*scale,b.h*scale);c.clip();c.fillStyle='#ffffff14';c.fillRect(x,y,vw,vh);c.strokeStyle='#ffffff';c.lineWidth=1.5;c.strokeRect(x,y,vw,vh);c.restore()}
   const a=currentAnchor();el('meNavPosition').textContent=a?areaLabel(a.area)+' · '+Math.floor(a.x)+', '+Math.floor(a.y):'Outside map';
  }catch(e){console.warn('Editor overview',e)}
 }
 // Prefabs store relative tile and object coordinates, never live native
 // references, story IDs or adventure state. Placement reuses the validated
 // copy transaction, generating a fresh ID for every instance.
 function normalizePrefab(raw){
  if(!raw||typeof raw!=='object'||!isInt(raw.w,1,PREFAB_CELLS)||!isInt(raw.h,1,PREFAB_CELLS)||raw.w*raw.h>PREFAB_CELLS)throw Error('Invalid prefab dimensions.');
  const name=String(raw.name||'').trim().slice(0,64),group=String(raw.group||'Custom').trim().slice(0,40)||'Custom';
  if(!name||!Array.isArray(raw.tiles)||!Array.isArray(raw.objects)||raw.tiles.length>PREFAB_CELLS||raw.objects.length>PREFAB_OBJECTS)throw Error('Invalid prefab contents.');
  const context=['outdoor','interior','any'].includes(raw.context)?raw.context:'any',tiles=[],objects=[],seen=new Set(),types=new Set(Object.values(api.tileTypes));
  for(const t of raw.tiles){
   if(!t||!isInt(t.rx,0,raw.w-1)||!isInt(t.ry,0,raw.h-1)||!types.has(t.value)||tileLayer(t.value)==='buildings')throw Error('Invalid or protected prefab tile.');
   const k=t.rx+','+t.ry;if(seen.has(k))throw Error('Duplicate prefab tile.');seen.add(k);const encounter=normalizeEncounter(t.encounter);tiles.push({rx:t.rx,ry:t.ry,value:t.value,...(encounter?{encounter}:{})});
  }
  for(const o of raw.objects){
   if(!o||!isInt(o.rx,0,raw.w-1)||!isInt(o.ry,0,raw.h-1)||!isInt(o.w,1,16)||!isInt(o.h,1,16)||o.rx+o.w>raw.w||o.ry+o.h>raw.h||!allowed.has(o.art)||!['decoration','solid','sign','chest','npc'].includes(o.type))throw Error('Invalid prefab asset or missing artwork.');
   if(o.type==='npc'&&(o.w!==1||o.h!==1))throw Error('NPC prefab footprints must be one tile.');
   if(o.animation&&(o.type==='npc'||animations.get(o.animation)?.frames[0]!==o.art))throw Error('Invalid prefab animation.');
   objects.push({rx:o.rx,ry:o.ry,w:o.w,h:o.h,art:o.art,type:o.type,text:String(o.text||'').slice(0,400),reward:o.type==='chest'?'Potion':null,...(o.animation?{animation:o.animation,...animFields(o.animRule,o.animation,o.type)}:{})});
  }
  if(!tiles.length&&!objects.length)throw Error('Empty prefab.');
  return {id:typeof raw.id==='string'&&/^pf-[a-zA-Z0-9-]+$/.test(raw.id)&&raw.id.length<=100?raw.id:'pf-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10),name,group,context,w:raw.w,h:raw.h,tiles,objects};
 }
 function starterPrefabs(){
  const T=api.tileTypes,defs=[],out='assets/outdoor-scenery/',inside='assets/residential-furniture/';
  const obj=(art,rx,ry,w=1,h=1,type='decoration')=>({art,rx,ry,w,h,type});
  const make=(id,name,group,context,w,h,tile,objects)=>{
   try{const tiles=[];for(let ry=0;ry<h;ry++)for(let rx=0;rx<w;rx++){const value=tile(rx,ry);if(value!==undefined)tiles.push({rx,ry,value})}
    defs.push({...normalizePrefab({id:'pf-starter-'+id,name,group,context,w,h,tiles,objects}),starter:true});
   }catch{} // Do not expose a preset if its actual uploaded artwork is absent.
  };
  make('forest','Forest clearing','Nature','outdoor',8,7,(x,y)=>x===3||x===4?T.path:T.grass,[
   obj(out+'outdoor-tree-1-026.png',0,0,2,2,'solid'),obj(out+'outdoor-tree-1-026.png',6,0,2,2,'solid'),obj(out+'outdoor-tree-1-026.png',0,5,2,2,'solid'),obj(out+'outdoor-tree-1-026.png',6,5,2,2,'solid'),obj(out+'outdoor-rock-3-073.png',1,3),obj(out+'outdoor-flowers-grass-1-045.png',6,3)]);
  make('rice','Rice field & irrigation','Farming','outdoor',9,7,(x,y)=>x===4?T.path:y===0||y===6||x===0||x===8?T.grass:y===3?T.water:T.rice,[]);
  make('plaza','Fountain courtyard','Town','outdoor',8,7,(x,y)=>x===0||x===7||y===0||y===6?T.grass:T.stone,[
   obj(out+'outdoor-fountain-1-141.png',3,2,2,2,'solid'),obj(out+'outdoor-bench-2-148.png',1,4,2,1,'solid'),obj(out+'outdoor-bench-2-148.png',5,4,2,1,'solid'),obj(out+'outdoor-flowers-grass-1-045.png',1,1),obj(out+'outdoor-flowers-grass-1-045.png',6,1)]);
  make('house','Decorative house & yard','Town','outdoor',8,8,(x,y)=>y>=5&&x>=3&&x<=4?T.path:T.grass,[
   obj('assets/house-terracotta.png',2,1,4,4,'solid'),obj(out+'outdoor-flowers-grass-1-045.png',1,5),obj(out+'outdoor-flowers-grass-1-045.png',6,5),obj(out+'outdoor-bench-2-148.png',1,6,2,1,'solid')]);
  make('room','Furnished room arrangement','Interior','interior',7,6,()=>T.wood,[
   obj(inside+'bed-south.png',1,1,1,2,'solid'),obj(inside+'table-horizontal-a.png',3,2,2,1,'solid'),obj(inside+'chair-front.png',3,3,1,1,'solid'),obj(inside+'armchair-front.png',5,1,1,1,'solid')]);
  make('stairs','Terraced trail','Elevation','outdoor',7,5,(x,y)=>y===2?(x===3?T.stairsNorth:T.cliffNorth):x===3?T.path:T.grass,[]);
  return defs;
 }
 let starterCache;
 function allPrefabs(){if(!starterCache)starterCache=starterPrefabs();return [...starterCache,...prefabs]}
 function prefabAllowsArea(p,id){const outdoor=!!api.layoutBand?.(id,'x')||!!api.isOutdoor?.(id);return p.context==='any'||(p.context==='outdoor'?outdoor:!outdoor)}
 function loadPrefabs(){
  try{const raw=localStorage.getItem(PREFAB_STORE);if(!raw||raw.length>PREFAB_BYTES)return;const values=JSON.parse(raw);if(!Array.isArray(values))return;const ids=new Set();for(const value of values.slice(0,PREFAB_LIMIT)){try{const p=normalizePrefab(value);if(!p.id.startsWith('pf-starter-')&&!ids.has(p.id)){ids.add(p.id);prefabs.push(p)}}catch{}}}catch{}
 }
 function replacePrefabs(next){
  if(next.length>PREFAB_LIMIT)throw Error('Prefab library limit reached (100 custom prefabs).');
  const encoded=JSON.stringify(next);if(encoded.length>PREFAB_BYTES)throw Error('Prefab library exceeds its local storage budget. Export and remove some prefabs first.');
  // Only publish the change after storage succeeds; never silently lose an old library.
  try{localStorage.setItem(PREFAB_STORE,encoded)}catch{throw Error('Not enough browser storage to save prefab library. Export your existing prefabs first.')}
  prefabs=next;syncPrefabs();if(root)renderLibrary();return true;
 }
 function capturePrefab(name,group='Custom'){
  const p=captureRegion('copy'),context=region.view===WORLD||api.layoutBand?.(region.view,'x')||api.isOutdoor?.(region.view)?'outdoor':'interior';
  const objects=p.objects.map(o=>{const src=o.source||{art:o.art,type:o.solid?'solid':'decoration',text:''};return {...src,rx:o.rx,ry:o.ry,w:o.w,h:o.h}});
  const prefab=normalizePrefab({name,group,context,w:p.w,h:p.h,tiles:p.tiles.map(t=>({rx:t.rx,ry:t.ry,value:t.value,...(t.encounter?{encounter:t.encounter}:{})})),objects});
  return {prefab,skipped:p.skipped};
 }
 function saveRegionPrefab(name,group,ask=false){
  if(!String(name||'').trim())throw Error('Enter a prefab name.');
  const {prefab,skipped}=capturePrefab(name,group);
  if(ask&&skipped&&!confirm('Save '+prefab.name+'? '+skipped+' protected, hidden, locked or partial items are excluded.'))return null;
  replacePrefabs([...prefabs,prefab]);prefabSelected=prefab.id;syncPrefabs();if(root)renderLibrary();status('Saved prefab: '+prefab.name+' ('+prefab.tiles.length+' tiles, '+prefab.objects.length+' objects).');return prefab;
 }
 function prefabTransfer(p){
  return {mode:'copy',prefabId:p.id,prefabName:p.name,context:p.context,w:p.w,h:p.h,turn:0,mirror:false,flipY:false,revision,skipped:0,tiles:clone(p.tiles),objects:p.objects.map(o=>({kind:'added',rx:o.rx,ry:o.ry,w:o.w,h:o.h,art:o.art,type:o.type,animation:o.animation,solid:o.type!=='decoration',source:{type:o.type,art:o.art,text:o.text,reward:o.reward,...(o.animation?{animation:o.animation,...animFields(o.animRule,o.animation,o.type)}:{})}}))};
 }
 function activatePrefab(p){
  if(!p)return;animationTarget=null;placementAnimationRule=null;loadAnimationControls(null);cancelElevation();cancelLinear();cancelScenery();
  cancelStroke();cancelRegionDrag();cancelTransfer();region=null;regionCache=null;moveFrom=null;selected=null;
  transfer=prefabTransfer(p);prefabSelected=p.id;tool='region';dirty=true;sync();renderLibrary();closeBrowser();status('Stamp '+p.name+': click a valid destination. R rotates; Esc cancels.');
 }
 function prefabThumbnail(p){
  const cv=document.createElement('canvas');cv.width=120;cv.height=85;cv.className='mePrefabThumb';cv.setAttribute('aria-label',p.name+' layout');const c=cv.getContext('2d');if(!c)return cv;
  const scale=Math.min(116/p.w,81/p.h),ox=(120-p.w*scale)/2,oy=(85-p.h*scale)/2;
  c.fillStyle='#23342f';c.fillRect(0,0,120,85);c.imageSmoothingEnabled=false;
  for(const t of p.tiles){c.fillStyle=api.tileColor(t.value)||'#78996a';c.fillRect(ox+t.rx*scale,oy+t.ry*scale,scale+.25,scale+.25)}
  for(const o of p.objects){const x=ox+o.rx*scale,y=oy+o.ry*scale,w=o.w*scale,h=o.h*scale;c.fillStyle=o.type==='npc'?'#ffe4a0':'#c0a17a';c.fillRect(x,y,w,h)}
  // The preview uses a bounded number of actual sprite images, over the
  // terrain color thumbnail. Failed artwork retains its footprint marker.
  for(const o of p.objects.slice(0,24)){const img=new Image();img.onload=()=>{const x=ox+o.rx*scale,y=oy+o.ry*scale,w=o.w*scale,h=o.h*scale;const f=Math.min(w/img.naturalWidth,h/img.naturalHeight);c.drawImage(img,x+(w-img.naturalWidth*f)/2,y+h-img.naturalHeight*f,img.naturalWidth*f,img.naturalHeight*f)};img.src=o.art}
  return cv;
 }
 function syncPrefabs(){
  if(!el('mePrefabPanel'))return;
  el('mePrefabSave').disabled=!region||region.view!==area;
  const select=el('mePrefabList'),all=allPrefabs(),sig=JSON.stringify(all.map(p=>[p.id,p.name,p.group,p.w,p.h]));
  if(select.dataset.sig!==sig){const prior=select.value;select.replaceChildren();for(const p of all){const o=document.createElement('option');o.value=p.id;o.textContent=p.name+' · '+p.group+(p.starter?' (starter)':'');select.append(o)}select.dataset.sig=sig;if(all.some(p=>p.id===prior))select.value=prior}
  if(prefabSelected&&all.some(p=>p.id===prefabSelected))select.value=prefabSelected;
  const p=all.find(v=>v.id===select.value);el('mePrefabStamp').disabled=!p;el('mePrefabRename').disabled=!p||!!p.starter;el('mePrefabDelete').disabled=!p||!!p.starter;
  el('mePrefabInfo').textContent=p?p.w+' × '+p.h+' · '+p.tiles.length+' terrain tiles · '+p.objects.length+' assets · '+p.context:'No prefab selected.';
  el('mePrefabCount').textContent=prefabs.length+' / '+PREFAB_LIMIT+' custom prefabs · '+all.filter(p=>p.starter).length+' starters';
 }
 function importPrefabLibrary(raw){
  if(!raw||raw.version!==1||raw.kind!=='critters-prefabs'||!Array.isArray(raw.prefabs)||raw.prefabs.length>PREFAB_LIMIT)throw Error('Unsupported prefab library.');
  const used=new Set(prefabs.map(p=>p.id)),incoming=[];
  for(const value of raw.prefabs){let p=normalizePrefab(value);if(p.id.startsWith('pf-starter-')||used.has(p.id))p={...p,id:'pf-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10)};used.add(p.id);incoming.push(p)}
  replacePrefabs([...prefabs,...incoming]);return incoming.length;
 }
 function setupPrefabs(){
  const panel=document.createElement('details');panel.id='mePrefabPanel';panel.className='meRegionPanel';panel.innerHTML='<summary>Prefab library</summary><small id="mePrefabCount"></small><label>Save selected region as <input id="mePrefabName" maxlength="64" placeholder="Prefab name"></label><label>Category / tag <input id="mePrefabGroup" maxlength="40" value="Custom"></label><button id="mePrefabSave">Save region as prefab</button><select id="mePrefabList" size="5" aria-label="Prefab library"></select><small id="mePrefabInfo"></small><div class="meRegionActions"><button id="mePrefabStamp">Stamp prefab</button><button id="mePrefabRename">Rename</button><button id="mePrefabDelete">Delete</button></div><label><input id="mePrefabRepeat" type="checkbox" checked> Keep prefab selected after placement</label><label><input id="mePrefabConfirm" type="checkbox" checked> Confirm each placement</label><div class="meRegionActions"><button id="mePrefabExport">Export custom prefabs</button><button id="mePrefabImport">Import prefabs</button></div><input id="mePrefabFile" type="file" accept=".json,application/json" hidden><small>Prefabs do not copy authored buildings, quest NPCs or story links. Starter houses are decorative, not enterable.</small>';
  el('meSidebar').insertBefore(panel,el('meSidebar').querySelector('.meLayerPanel'));
  const css=document.createElement('style');css.textContent='#crittersMapEditor .mePrefabThumb{width:100%;height:75px;object-fit:contain;image-rendering:pixelated}#crittersMapEditor #mePrefabList{min-height:90px;font-size:11px}#crittersMapEditor #mePrefabPanel label input:not([type=checkbox]){width:100%;box-sizing:border-box;min-width:0}';root.append(css);
  const get=()=>allPrefabs().find(p=>p.id===el('mePrefabList').value);
  el('mePrefabList').onchange=()=>{if(prefabSelected!==el('mePrefabList').value){if(transfer?.prefabId)cancelTransfer();prefabSelected=null;dirty=true}syncPrefabs()};
  el('mePrefabList').ondblclick=()=>activatePrefab(get());
  el('mePrefabStamp').onclick=()=>activatePrefab(get());
  el('mePrefabSave').onclick=()=>{try{const p=saveRegionPrefab(el('mePrefabName').value,el('mePrefabGroup').value,true);if(p){el('mePrefabName').value='';category='Prefabs';el('meCategory').value=category;page=0;renderLibrary()}}catch(e){status('Prefab save failed: '+e.message)}};
  el('mePrefabRename').onclick=()=>{const p=get();if(!p||p.starter)return;const name=prompt('Prefab name',p.name);if(name===null||!name.trim())return;try{replacePrefabs(prefabs.map(o=>o.id===p.id?{...o,name:name.trim().slice(0,64)}:o));status('Prefab renamed.')}catch(e){status(e.message)}};
  el('mePrefabDelete').onclick=()=>{const p=get();if(!p||p.starter||!confirm('Delete '+p.name+' from the library? Existing placed copies remain.'))return;try{replacePrefabs(prefabs.filter(o=>o.id!==p.id));if(transfer?.prefabId===p.id)cancelTransfer();sync();status('Prefab removed from library.')}catch(e){status(e.message)}};
  el('mePrefabExport').onclick=()=>{const blob=new Blob([JSON.stringify({kind:'critters-prefabs',version:1,prefabs},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='critters-prefabs.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status('Exported custom prefab library.')};
  el('mePrefabImport').onclick=()=>el('mePrefabFile').click();
  el('mePrefabFile').onchange=async()=>{const file=el('mePrefabFile').files[0];if(!file)return;try{if(file.size>4*1024*1024)throw Error('Prefab file exceeds 4 MB.');const raw=JSON.parse(await file.text());if(!active)return;if(!confirm('Import custom prefabs into the existing library? Existing prefabs will be kept.'))return;status('Imported '+importPrefabLibrary(raw)+' prefab(s).')}catch(e){status('Prefab import failed: '+e.message)}finally{if(active)el('mePrefabFile').value=''}};
  syncPrefabs();
 }
 // Phase 11: deterministic, non-destructive scenery plans. Placement is
 // restricted to eligible outdoor ground and never changes a terrain tile.
 const SCENERY_GROUPS=[['trees','Trees',/^outdoor-tree-/i],['bamboo','Bamboo',/^outdoor-bamboo-/i],['shrubs','Bushes / shrubs',/^outdoor-shrub-/i],['rocks','Rocks',/^outdoor-rock-/i],['flowers','Flowers / ground cover',/^outdoor-flowers-grass-/i]];
 const SCENERY_LIMIT=2000;
 function sceneryRandom(seed){
  let state=seed>>>0;return ()=>{state=(state+0x6D2B79F5)>>>0;let t=state;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296};
 }
 function sceneryPool(options){
  const byArt=new Map(animationDefs.filter(a=>a.kind==='sway'&&allowed.has(a.frames?.[0])).map(a=>[a.frames[0],a]));
  const pools=[];
  for(const [id,label,re] of SCENERY_GROUPS){
   if(!options.groups.includes(id))continue;
   const woody=id==='trees'||id==='bamboo',solid=options.solid&&id!=='flowers';
   const items=assets.filter(path=>path.startsWith('assets/outdoor-scenery/')&&re.test(path.split('/').pop())).map(art=>{
    const a=byArt.get(art),type=solid?'solid':'decoration',animation=options.animated&&a?.id;
    return {art,group:id,w:a?.w||(woody?2:1),h:a?.h||(woody?3:1),type,...(animation?{animation}:{})};
   }).filter(o=>editableObject(o));
   if(items.length)pools.push({id,items});
  }
  return pools;
 }
 function sceneryOptions(){
  return {density:Number(el('meSceneryDensity').value),spacing:Number(el('meScenerySpacing').value),pathBuffer:Number(el('meSceneryBuffer').value),seed:Number(el('meScenerySeed').value),animated:el('meSceneryAnimated').checked,solid:el('meScenerySolid').checked,flowersOnTall:el('meSceneryTall').checked,groups:SCENERY_GROUPS.filter(([id])=>el('meScenery-'+id).checked).map(([id])=>id)};
 }
 function planScenery(r,opt){
  if(!r||!isInt(r.x0,0,100000)||!isInt(r.y0,0,100000)||r.x1<r.x0||r.y1<r.y0||regionSize(r).w*regionSize(r).h>REGION_LIMIT)throw Error('Select a valid outdoor region first.');
  if(!isInt(opt.density,1,100)||!isInt(opt.spacing,0,8)||!isInt(opt.pathBuffer,0,5)||!isInt(opt.seed,0,4294967295)||!Array.isArray(opt.groups))throw Error('Invalid scenery settings.');
  if(!editableLayer('terrain')||!editableLayer('scenery'))throw Error('Show and unlock terrain and scenery before generating scenery.');
  const pools=sceneryPool(opt);if(!pools.length)throw Error('Choose at least one available, unlocked scenery category.');
  const random=sceneryRandom(opt.seed),T=api.tileTypes,sections=new Map(),candidates=[],placed=[],counts={},used=new Set();
  const coords=(x,y)=>x+','+y,ground=t=>t===T.grass||t===T.flower,paths=new Set([T.path,T.stone,T.wood,T.door,T.roof,T.wall,T.gate,17,18,19,20,21,22,23,24,25,26,27,28]);
  let eligible=0,outside=0,blocked=0,covered=0,limited=false;
  function section(q){
   if(sections.has(q.area))return sections.get(q.area);
   const b=api.size(q.area),snap=api.snapshot(q.area),occupied=new Set(),architecture=new Set(),protect=new Map();
   for(const o of snap.entities)for(let yy=o.y;yy<o.y+(o.h||1);yy++)for(let xx=o.x;xx<o.x+(o.w||1);xx++){const k=coords(xx,yy);occupied.add(k);if(objectLayer(o)==='buildings'||(o.kind==='added'&&o.type==='solid'&&/house|building|barn|center|shop|gym/i.test(o.art||'')))architecture.add(k)}
   const sec={b,snap,occupied,architecture,protect,count:areaPatch(q.area).added.length};sections.set(q.area,sec);return sec;
  }
  function protectedCell(sec,id,x,y){
   const k=coords(x,y);if(!sec.protect.has(k))sec.protect.set(k,api.protected(id,x,y,1,1));return sec.protect.get(k);
  }
  for(let y=r.y0;y<=r.y1;y++)for(let x=r.x0;x<=r.x1;x++){
   const q=strokeTarget(r.view,x,y);if(!q||!(api.layoutBand?.(q.area,'x')||api.isOutdoor?.(q.area))){outside++;continue}
   const sec=section(q),t=sec.snap.tiles[q.y]?.[q.x];
   if((!ground(t)&&!(opt.flowersOnTall&&t===T.tall))||!editableTile(t,t)||sec.occupied.has(coords(q.x,q.y))||protectedCell(sec,q.area,q.x,q.y)){blocked++;continue}
   eligible++;candidates.push({x,y,q});
  }
  // Randomized anchor order is reproducible. Category selection is balanced
  // rather than dominated by whichever category has the most sprite variants.
  for(let i=candidates.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[candidates[i],candidates[j]]=[candidates[j],candidates[i]]}
  const target=Math.ceil(eligible*opt.density/100);
  function fits(p,item){
   const {q,x,y}=p,{w,h}=item,sec=section(q),b=sec.b;
   if(x+w-1>r.x1||y+h-1>r.y1||q.x+w>b.w||q.y+h>b.h||sec.count>=ASSET_LIMIT)return false;
   if(api.protected(q.area,q.x,q.y,w,h))return false;
   const gap=opt.spacing;
   for(let yy=y-gap;yy<y+h+gap;yy++)for(let xx=x-gap;xx<x+w+gap;xx++)if(used.has(coords(xx,yy)))return false;
   // Footprint must be suitable ground, never paths, water, empty land,
   // elevation, existing art or a locked cell. Tall grass gets walkable
   // flowers only, if explicitly enabled.
   for(let yy=q.y;yy<q.y+h;yy++)for(let xx=q.x;xx<q.x+w;xx++){
    const t=sec.snap.tiles[yy]?.[xx];
    if(!ground(t)&&!(opt.flowersOnTall&&item.group==='flowers'&&t===T.tall))return false;
    if(!editableTile(t,t)||sec.occupied.has(coords(xx,yy))||protectedCell(sec,q.area,xx,yy))return false;
   }
   // Preserve the existing path and architecture margins, even outside the
   // selected rectangle. Check neighbors across outdoor section boundaries.
   const o=api.origin(q.area),wx=o.x+q.x,wy=o.y+q.y;
   for(let yy=-opt.pathBuffer;yy<h+opt.pathBuffer;yy++)for(let xx=-opt.pathBuffer;xx<w+opt.pathBuffer;xx++){
    if(xx>=0&&xx<w&&yy>=0&&yy<h)continue;
    const px=q.x+xx,py=q.y+yy;let other=q.area,localX=px,localY=py;
    if(px<0||py<0||px>=b.w||py>=b.h){const a=api.resolve(wx+xx,wy+yy);if(!a)continue;other=a.area;localX=a.x;localY=a.y}
    const neighbor=section({area:other}),t=neighbor.snap.tiles[localY]?.[localX];
    if(paths.has(t)||neighbor.architecture.has(coords(localX,localY))||protectedCell(neighbor,other,localX,localY))return false;
   }
   return true;
  }
  for(const p of candidates){
   if(covered>=target)break;if(placed.length>=SCENERY_LIMIT){limited=true;break}
   const start=Math.floor(random()*pools.length);
   for(let i=0;i<pools.length;i++){
    const pool=pools[(start+i)%pools.length],item=pool.items[Math.floor(random()*pool.items.length)];
    if(!fits(p,item))continue;
    const sec=section(p.q);sec.count++;
    for(let y=p.y;y<p.y+item.h;y++)for(let x=p.x;x<p.x+item.w;x++)used.add(coords(x,y));
    placed.push({...p,...item});covered+=item.w*item.h;counts[item.group]=(counts[item.group]||0)+1;break;
   }
  }
  return {revision,region:{...r},options:clone(opt),placed,eligible,covered,target,counts,blocked,outside,limited};
 }
 function cancelScenery(){if(sceneryPlan){sceneryPlan=null;dirty=true}}
 function generateScenery(opt=sceneryOptions()){
  cancelElevation();cancelLinear();if(!region||region.view!==area)throw Error('Select an outdoor region using Q first.');
  cancelTransfer();cancelScenery();sceneryPlan=planScenery(region,opt);dirty=true;syncScenery();return sceneryPlan;
 }
 function commitScenery(ask=false){
  const p=sceneryPlan;if(!p)return false;
  if(p.revision!==revision||!region||JSON.stringify(p.region)!==JSON.stringify(region)||region.view!==area){cancelScenery();syncScenery();status('Map or selection changed. Generate a fresh preview.');return false}
  // Recompute against current layer flags and snapshots before writing.
  const fresh=planScenery(region,p.options);
  if(JSON.stringify(fresh.placed)!==JSON.stringify(p.placed)){sceneryPlan=fresh;dirty=true;syncScenery();status('Conditions changed. Review the refreshed preview before applying.');return false}
  if(!fresh.placed.length){status('No valid scenery locations. Try less spacing or another region.');return false}
  if(ask&&!confirm('Place '+fresh.placed.length+' scenery assets? Existing terrain and objects are kept. One undo restores this operation.'))return false;
  const base='editor-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);let i=0;
  change(()=>{for(const item of fresh.placed){const {q,w,h,art,type,animation}=item;areaPatch(q.area,true).added.push({id:base+'-'+(++i),x:q.x,y:q.y,w,h,art,type,text:'',reward:null,...(animation?{animation}:{})})}},'Generated '+fresh.placed.length+' scenery assets. One undo restores the layout.');
  cancelScenery();syncScenery();return true;
 }
 function syncScenery(){
  if(!el('meSceneryPanel'))return;
  const p=sceneryPlan,r=region&&region.view===area;el('meSceneryDensityText').textContent=el('meSceneryDensity').value+'%';
  el('meSceneryGenerate').disabled=!r||!editableLayer('terrain')||!editableLayer('scenery');el('meSceneryApply').disabled=!p?.placed.length||!editableLayer('terrain')||!editableLayer('scenery');el('meSceneryDiscard').disabled=!p;
  el('meSceneryInfo').textContent=p?p.placed.length+' assets · '+p.covered+' / '+p.eligible+' eligible ground cells covered ('+(p.eligible?Math.round(p.covered/p.eligible*100):0)+'%). '+SCENERY_GROUPS.filter(([id])=>p.counts[id]).map(([id,label])=>label+': '+p.counts[id]).join(' · ')+(p.limited?' · Preview limit reached.':'')+(p.outside?' · '+p.outside+' cells outside outdoor land.':''):r?'Selection: '+regionSize(region).w+' × '+regionSize(region).h+'. Generate a preview to see the layout.':'Use Q and drag to select an outdoor region.';
 }
 function setupScenery(){
  const panel=document.createElement('details');panel.id='meSceneryPanel';panel.className='meRegionPanel';
  panel.innerHTML='<summary>Automatic scenery placement</summary><small id="meSceneryInfo"></small><label>Target ground coverage <span id="meSceneryDensityText"></span><input type="range" id="meSceneryDensity" min="1" max="100" value="25"></label><label>Gap between new assets (tiles) <input id="meScenerySpacing" type="number" min="0" max="8" value="1"></label><label>Path / building clearance (tiles) <input id="meSceneryBuffer" type="number" min="0" max="5" value="1"></label><label>Layout seed <input id="meScenerySeed" type="number" min="0" max="4294967295" value="1"></label><div id="meSceneryGroups"></div><label><input type="checkbox" id="meSceneryAnimated" checked> Use swaying scenery where available</label><label><input type="checkbox" id="meScenerySolid" checked> Solid trees, bamboo, shrubs and rocks</label><label><input type="checkbox" id="meSceneryTall"> Allow walkable flowers on tall grass</label><div class="meRegionActions"><button id="meSceneryGenerate">Generate preview</button><button id="meSceneryShuffle">Randomize seed</button><button id="meSceneryApply">Apply scenery</button><button id="meSceneryDiscard">Discard preview</button></div><small>Only suitable outdoor ground is used. Existing terrain, objects, paths and protected cells are not replaced. Coverage may be lower than requested because of spacing and obstacles.</small>';
  el('meSidebar').insertBefore(panel,el('meSidebar').querySelector('.meLayerPanel'));
  const groups=el('meSceneryGroups');for(const [id,name] of SCENERY_GROUPS){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.id='meScenery-'+id;input.checked=id!=='bamboo';label.append(input,document.createTextNode(' '+name));groups.append(label)}
  const style=document.createElement('style');style.textContent='#crittersMapEditor #meSceneryPanel input:not([type=checkbox]){width:100%;min-width:0;box-sizing:border-box}#crittersMapEditor #meSceneryGroups{display:grid;grid-template-columns:1fr 1fr;gap:3px}#crittersMapEditor #meSceneryGroups label{display:flex;align-items:center;gap:4px}';root.append(style);
  const generate=()=>{try{const p=generateScenery();status(p.placed.length?'Scenery preview ready. Apply to save, or randomize for a different layout.':'No eligible placements. Adjust settings or select a different region.')}catch(e){cancelScenery();syncScenery();status('Scenery preview failed: '+e.message)}};
  for(const input of panel.querySelectorAll('input'))input.addEventListener('input',()=>{cancelScenery();syncScenery()});
  el('meSceneryGenerate').onclick=generate;el('meSceneryShuffle').onclick=()=>{el('meScenerySeed').value=String(Math.floor(Math.random()*4294967296));generate()};
  el('meSceneryApply').onclick=()=>{try{commitScenery(true)}catch(e){status('Scenery placement failed: '+e.message)}};
  el('meSceneryDiscard').onclick=()=>{cancelScenery();syncScenery();status('Scenery preview discarded.')};syncScenery();
 }
 function drawSceneryOverlay(){
  if(!sceneryPlan||sceneryPlan.region.view!==area)return;
  const z=camera.z,colors={trees:'#446c36',bamboo:'#81b657',shrubs:'#69a658',rocks:'#aaa49b',flowers:'#dca1c4'};
  ctx.save();ctx.globalAlpha=.75;ctx.imageSmoothingEnabled=false;
  for(const o of sceneryPlan.placed){const x=(o.x-camera.x)*z,y=(o.y-camera.y)*z,w=o.w*z,h=o.h*z;if(x+w<0||y+h<0||x>canvas.width||y>canvas.height)continue;
   if(z>=8&&!sceneryImages.has(o.art)&&sceneryImages.size<160){const img=new Image();img.onload=()=>{dirty=true};img.src=o.art;sceneryImages.set(o.art,img)}
   const img=sceneryImages.get(o.art);if(z>=8&&img?.complete&&img.naturalWidth){const f=Math.min(w/img.naturalWidth,h/img.naturalHeight);ctx.drawImage(img,x+(w-img.naturalWidth*f)/2,y+h-img.naturalHeight*f,img.naturalWidth*f,img.naturalHeight*f)}
   else{ctx.fillStyle=colors[o.group]||'#87be89';ctx.fillRect(x,y,w,h)}
   if(z>=6){ctx.strokeStyle=o.type==='solid'?'#f8d994':'#c5ffcf';ctx.lineWidth=1;ctx.strokeRect(x+.5,y+.5,Math.max(0,w-1),Math.max(0,h-1))}
  }ctx.restore();
 }
  // Connected drawing operates on the same tile data as gameplay. A stroke
 // is staged, four-connected (including diagonal gestures), and all-or-nothing.
 const LINEAR_TYPES=[['path','Dirt path / trail',false],['stone','Stone road / sidewalk',false],['water','River / irrigation channel',true],['fence','Wooden fence',true],['hedge','Hedge',true],['wall','Stone wall',true]];
 const LINEAR_LIMIT=16000;
 function linearOptions(){
  return {kind:el('meLinearKind').value,width:Number(el('meLinearWidth').value),shape:el('meLinearShape').value,empty:el('meLinearEmpty').checked};
 }
 function linearConfig(opt){
  const d=LINEAR_TYPES.find(a=>a[0]===opt.kind);
  if(!d||!Number.isInteger(api.tileTypes[d[0]])||!isInt(opt.width,1,15)||!['free','straight','rect'].includes(opt.shape))throw Error('Invalid connected drawing settings.');
  return {value:api.tileTypes[d[0]],label:d[1],solid:d[2],width:opt.width,shape:opt.shape,empty:!!opt.empty,kind:d[0]};
 }
 // Orthogonal rasterization: diagonal input produces a stair-step line,
 // never a chain of corner-touching tiles. Tie-breaking is deterministic.
 function connectedLine(a,b,visit){
  let x=a.x,y=a.y,dx=Math.abs(b.x-x),dy=Math.abs(b.y-y),sx=x<b.x?1:-1,sy=y<b.y?1:-1,ix=0,iy=0;
  visit(x,y);for(let n=0;n<LINEAR_LIMIT&&(ix<dx||iy<dy);n++){
   if(ix<dx&&(iy>=dy||(2*ix+1)*dy<=(2*iy+1)*dx)){x+=sx;ix++}else{y+=sy;iy++}visit(x,y);
  }
  return ix===dx&&iy===dy;
 }
 function newLinear(view,c,opt){
  const cfg=linearConfig(opt);return {view,start:{...c},last:{...c},cfg,revision,points:new Map(),sections:new Map(),blocked:0,unchanged:0,limit:false};
 }
 function linearSection(st,id){
  if(!st.sections.has(id)){
   const snap=api.snapshot(id),occupied=new Set();
   for(const o of snap.entities)for(let y=o.y;y<o.y+(o.h||1);y++)for(let x=o.x;x<o.x+(o.w||1);x++)occupied.add(x+','+y);
   st.sections.set(id,{snap,occupied});
  }return st.sections.get(id);
 }
 function linearCell(st,x,y){
  const k=x+','+y;if(st.points.has(k))return;
  if(st.points.size>=LINEAR_LIMIT){st.limit=true;return}
  const q=strokeTarget(st.view,x,y),T=api.tileTypes;let reason='',old;
  if(!q)reason='Outside map';
  else{
   const sec=linearSection(st,q.area);old=sec.snap.tiles[q.y]?.[q.x];
   const outdoor=!!(api.layoutBand?.(q.area,'x')||api.isOutdoor?.(q.area));
   const natural=old===T.grass||old===T.flower||old===T.tall||old===T.rice||(!outdoor&&old===T.wood);
   const same=old===st.cfg.value,roads=[T.path,T.stone].includes(old)&&[T.path,T.stone].includes(st.cfg.value);
   if(old===undefined)reason='Outside map';
   else if(!editableTile(old,st.cfg.value))reason='Hidden or locked layer';
   else if(!same&&api.protected(q.area,q.x,q.y,1,1))reason='Protected location';
   else if(!same&&sec.occupied.has(q.x+','+q.y))reason='Existing object';
   else if(!same&&!natural&&!roads&&!(st.cfg.empty&&outdoor&&old===T.void))reason='Incompatible terrain';
   else if((st.cfg.kind==='water'||st.cfg.kind==='fence')&&!outdoor)reason='Outdoor tool only';
   // Authored walls may be touched to join, but are never converted.
  }
  if(reason)st.blocked++;else if(old===st.cfg.value)st.unchanged++;
  st.points.set(k,{x,y,q,old,reason,value:st.cfg.value});
 }
 function linearStamp(st,x,y){
  const lo=-Math.floor((st.cfg.width-1)/2),hi=lo+st.cfg.width-1;
  for(let dy=lo;dy<=hi&&!st.limit;dy++)for(let dx=lo;dx<=hi&&!st.limit;dx++)linearCell(st,x+dx,y+dy);
 }
 function drawLinearSegment(st,a,b){if(!connectedLine(a,b,(x,y)=>{if(!st.limit)linearStamp(st,x,y)}))st.limit=true}
 function extendLinearTo(st,c){
  if(st.cfg.shape!=='free'){st.points.clear();st.blocked=0;st.unchanged=0;st.limit=false}
  if(st.cfg.shape==='rect'){
   const a=st.start,b={x:c.x,y:a.y},d={x:a.x,y:c.y};
   drawLinearSegment(st,a,b);drawLinearSegment(st,b,c);drawLinearSegment(st,c,d);drawLinearSegment(st,d,a);
  }else drawLinearSegment(st,st.cfg.shape==='free'?st.last:st.start,c);
  st.last={...c};return st;
 }
 function startLinear(c){
  try{cancelElevation();cancelLinear();linearStroke=newLinear(area,c,linearOptions());extendLinearTo(linearStroke,c);syncLinear();dirty=true}catch(e){cancelLinear();status(e.message)}
 }
 function extendLinear(c){if(!linearStroke||linearStroke.last.x===c.x&&linearStroke.last.y===c.y)return;extendLinearTo(linearStroke,c);syncLinear();dirty=true}
 function cancelLinear(){linearHover=null;if(linearStroke){linearStroke=null;if(drag)drag.moved=true;dirty=true}}
 function commitLinear(st){
  if(!st||st.view!==area||st.revision!==revision){status('Drawing expired. Draw again.');return false}
  if(st.blocked||st.limit){const reason=[...st.points.values()].find(p=>p.reason)?.reason;status(st.limit?'Drawing too large. Use shorter strokes.':'Drawing not applied: '+st.blocked+' blocked tile(s). '+(reason||'Choose a clear route')+'.');return false}
  // Revalidate from fresh snapshots and current locks immediately before edit.
  const check={...st,points:new Map(),sections:new Map(),blocked:0,unchanged:0,limit:false};
  for(const p of st.points.values())linearCell(check,p.x,p.y);
  if(check.blocked||check.limit){status('Drawing conditions changed. No terrain was modified.');return false}
  const changes=[...check.points.values()].filter(p=>p.old!==p.value);
  if(!changes.length){status('Already connected; no changes needed.');return false}
  change(()=>{for(const p of changes)areaPatch(p.q.area,true).tiles[p.q.x+','+p.q.y]=p.value},st.cfg.label+': '+changes.length+' tile(s). One undo restores the drawing.');
  return true;
 }
 function finishLinear(){const st=linearStroke;linearStroke=null;dirty=true;try{commitLinear(st)}catch(e){status('Drawing failed: '+e.message)}syncLinear()}
 function syncLinear(){
  if(!el('meLinearPanel'))return;const p=linearStroke;el('meLinearPanel').open=el('meLinearPanel').open||tool==='linear';
  el('meLinearInfo').textContent=p?p.points.size+' tiles · '+p.blocked+' blocked · '+p.unchanged+' already matching'+(p.limit?' · limit reached':''):'Choose a material and drag on the map. Red cells prevent committing the entire drawing.';
  el('meLinearActivate').disabled=tool==='linear';
 }
 function setupLinear(){
  const panel=document.createElement('details');panel.id='meLinearPanel';panel.className='meRegionPanel';
  panel.innerHTML='<summary>Connected path & barrier drawing</summary><label>Material <select id="meLinearKind"></select></label><label>Stroke shape <select id="meLinearShape"><option value="free">Freehand connected line</option><option value="straight">Straight line</option><option value="rect">Rectangle outline</option></select></label><label>Width in tiles <input id="meLinearWidth" type="number" min="1" max="15" value="1"></label><label><input id="meLinearEmpty" type="checkbox"> Allow drawing onto empty construction land</label><button id="meLinearActivate">Activate drawing tool (L)</button><small id="meLinearInfo"></small><small>Draw with the left mouse button. Existing objects, protected locations and incompatible terrain are preserved. Middle mouse / Space drag pans. Esc cancels.</small>';
  el('meSidebar').insertBefore(panel,el('meSidebar').querySelector('.meLayerPanel'));
  for(const [kind,label] of LINEAR_TYPES){if(!Number.isInteger(api.tileTypes[kind]))continue;const o=document.createElement('option');o.value=kind;o.textContent=label;el('meLinearKind').append(o)}
  el('meLinearActivate').onclick=()=>{selectTool('linear');canvas.focus({preventScroll:true})};
  for(const id of ['meLinearKind','meLinearShape','meLinearWidth','meLinearEmpty'])el(id).onchange=()=>{cancelLinear();if(tool!=='linear')selectTool('linear');syncLinear();dirty=true};
  syncLinear();
 }
 function drawLinearOverlay(){
  if(tool!=='linear')return;let p=linearStroke;
  if(!p&&desktopMode&&hoverPoint&&!spacePan&&!drag?.panOnly){try{const c=cell(hoverPoint),opt=linearOptions(),key=JSON.stringify([area,c,opt,revision]);if(linearHover?.key!==key){const plan=newLinear(area,c,opt);extendLinearTo(plan,c);linearHover={key,plan}}p=linearHover.plan}catch{return}}
  if(!p)return;const z=camera.z;ctx.save();ctx.globalAlpha=.60;
  for(const t of p.points.values()){const x=(t.x-camera.x)*z,y=(t.y-camera.y)*z;if(x+z<0||y+z<0||x>canvas.width||y>canvas.height)continue;
   ctx.fillStyle=t.reason?'#f16a64':api.tileColor(t.value)||'#8cd5a0';ctx.fillRect(x,y,z,z);
   if(z>=6){ctx.strokeStyle=t.reason?'#ffb1a8':'#b2ffcf';ctx.lineWidth=1;ctx.strokeRect(x+.5,y+.5,Math.max(0,z-1),Math.max(0,z-1))}
  }ctx.restore();
 }
 // Elevation editing: a one-tier rectangular plateau with a complete
 // perimeter, a two-way stair and an optional one-way descent.
 const ELEVATION_SIDES=['north','east','south','west'],ELEVATION_VECTORS=[[0,-1],[1,0],[0,1],[-1,0]],ELEVATION_LIMIT=16000;
 function isElevation(t){return t===api.tileTypes.raisedGrass||t>=17&&t<=28}
 function elevationOptions(){return {mode:el('meElevationMode').value,stairs:el('meElevationStair').value,stairWidth:Number(el('meElevationWidth').value),ledge:el('meElevationLedge').value,offset:Number(el('meElevationOffset').value),fill:Number(el('meElevationFill').value)}}
 function elevationEdge(r,side,offset,width){
  const i=ELEVATION_SIDES.indexOf(side);if(i<0)throw Error('Choose a valid side.');
  const len=i%2?r.y1-r.y0+1:r.x1-r.x0+1;
  if(width>len-2)throw Error('Opening is too wide for this edge.');
  const start=1+Math.round((len-2-width)*offset/100),out=[];
  for(let j=0;j<width;j++){const k=start+j;out.push({x:i===1?r.x1:i===3?r.x0:r.x0+k,y:i===0?r.y0:i===2?r.y1:r.y0+k,side:i})}return out;
 }
 function planElevation(r,opt){
  const T=api.tileTypes;if(!Number.isInteger(T.raisedGrass))throw Error('Raised terrain requires the updated game renderer.');
  if(!r||r.view!==area||!['raise','lower'].includes(opt.mode))throw Error('Select an outdoor region first.');
  const {w,h}=regionSize(r);if(w<3||h<3||w*h>ELEVATION_LIMIT)throw Error('Choose a rectangle at least 3 × 3 tiles and no more than '+ELEVATION_LIMIT+' cells.');
  if(!editableLayer('terrain')||!editableLayer('elevation'))throw Error('Show and unlock terrain and elevation layers.');
  const first=strokeTarget(r.view,r.x0,r.y0),last=strokeTarget(r.view,r.x1,r.y1);
  if(!first||!last||first.area!==last.area||!(api.layoutBand?.(first.area,'x')||api.isOutdoor?.(first.area)))throw Error('Select a rectangle within one outdoor map section.');
  const id=first.area,snap=api.snapshot(id),local={x0:first.x,y0:first.y,x1:last.x,y1:last.y},origin={x:r.x0-first.x,y:r.y0-first.y},changes=[],issues=[],occupied=new Set(),seen=new Set();
  const key=(x,y)=>x+','+y,inside=(x,y)=>x>=local.x0&&x<=local.x1&&y>=local.y0&&y<=local.y1;
  const issue=(x,y,reason)=>{const k=key(x,y)+':'+reason;if(!seen.has(k)){seen.add(k);issues.push({x:x+origin.x,y:y+origin.y,reason})}};
  // Only unmodified procedural ground details may disappear as a natural
  // result of changing the grass. All placed or authored props are preserved.
  const native=areaPatch(id).native;
  for(const o of snap.entities){if(o.ref?.startsWith('public:natural:')&&!native[o.ref]&&o.solid===false)continue;for(let yy=o.y;yy<o.y+(o.h||1);yy++)for(let xx=o.x;xx<o.x+(o.w||1);xx++)occupied.add(key(xx,yy))}
  const player=api.layoutPlayer?.();
  const protectedAt=(x,y)=>api.protected(id,x,y,1,1)||(player?.area===id&&player.x===x&&player.y===y);
  const flat=t=>t===T.grass||t===T.flower;
  const walkable=t=>t!==undefined&&!api.solidTile?.(t)&&!isElevation(t)&&t!==T.door&&t!==T.void;
  const add=(x,y,value)=>{
   const old=snap.tiles[y]?.[x];let reason='';
   if(old===undefined)reason='Outside map';else if(!editableTile(old,value))reason='Hidden or locked layer';
   else if(protectedAt(x,y))reason='Protected location';else if(occupied.has(key(x,y)))reason='Existing object';
   if(reason)issue(x,y,reason);
   changes.push({x:x+origin.x,y:y+origin.y,q:{area:id,x,y},old,value,reason});
  };
  // Leave a ground margin around the entire plateau, and avoid combining
  // separate elevation features or accidentally flattening half a plateau.
  if(local.x0<1||local.y0<1||local.x1>=snap.w-1||local.y1>=snap.h-1)throw Error('Leave at least one ground tile around the selected elevation.');
  let high=0;
  for(let y=local.y0;y<=local.y1;y++)for(let x=local.x0;x<=local.x1;x++){
   const t=snap.tiles[y]?.[x];if(t===T.raisedGrass)high++;
   if(isElevation(t))for(const [dx,dy] of ELEVATION_VECTORS){if(!inside(x+dx,y+dy)&&isElevation(snap.tiles[y+dy]?.[x+dx]))issue(x,y,'Selection splits an elevation feature')}
   if(opt.mode==='raise'&&!flat(t)&&!isElevation(t))issue(x,y,'Only grass, flowers or complete elevation may be raised');
  }
  if(opt.mode==='lower'){
   if(!high)throw Error('Select a complete raised plateau to lower.');
   if(![T.grass,T.flower].includes(opt.fill))throw Error('Choose a valid lower ground material.');
   for(let y=local.y0;y<=local.y1;y++)for(let x=local.x0;x<=local.x1;x++)if(isElevation(snap.tiles[y]?.[x]))add(x,y,opt.fill);
  }else{
   if(!ELEVATION_SIDES.includes(opt.stairs)||!isInt(opt.stairWidth,1,3)||!isInt(opt.offset,0,100)||!['none',...ELEVATION_SIDES].includes(opt.ledge))throw Error('Invalid opening settings.');
   const stairs=elevationEdge(local,opt.stairs,opt.offset,opt.stairWidth),ledge=opt.ledge==='none'?[]:elevationEdge(local,opt.ledge,50,1),openings=new Map();
   for(const p of [...stairs,...ledge]){
    const k=key(p.x,p.y),isStair=stairs.includes(p);if(openings.has(k))throw Error('Staircase and ledge overlap. Choose separate positions or sides.');
    const [dx,dy]=ELEVATION_VECTORS[p.side],lx=p.x+dx,ly=p.y+dy;
    if(!walkable(snap.tiles[ly]?.[lx])||occupied.has(key(lx,ly))||protectedAt(lx,ly))issue(lx,ly,'Opening requires a clear lower-ground landing');
    openings.set(k,isStair?17+(p.side+2)%4:25+p.side);
   }
   for(let y=local.y0;y<=local.y1;y++)for(let x=local.x0;x<=local.x1;x++){
    const edge=y===local.y0?0:y===local.y1?2:x===local.x1?1:x===local.x0?3:-1;
    add(x,y,openings.get(key(x,y))??(edge<0?T.raisedGrass:21+edge));
   }
   // Adjacent pre-existing elevations may form misleading connections.
   for(let y=local.y0-1;y<=local.y1+1;y++)for(let x=local.x0-1;x<=local.x1+1;x++)if(!inside(x,y)&&isElevation(snap.tiles[y]?.[x]))issue(x,y,'Adjacent elevation: leave a ground separation');
  }
  return {region:{...r},options:{...opt},revision,changes,issues,area:id,high};
 }
 function cancelElevation(){cancelAreaPlan();if(elevationPlan){elevationPlan=null;dirty=true}}
 function generateElevation(opt=elevationOptions()){
  if(!region||region.view!==area)throw Error('Select an outdoor region using Q first.');
  cancelScenery();cancelTransfer();cancelLinear();cancelElevation();elevationPlan=planElevation(region,opt);dirty=true;syncElevation();return elevationPlan;
 }
 function commitElevation(ask=false){
  const p=elevationPlan;if(!p||p.revision!==revision||!region||JSON.stringify(p.region)!==JSON.stringify(region)){cancelElevation();syncElevation();status('Selection or world changed. Generate a new elevation preview.');return false}
  const fresh=planElevation(region,p.options);if(fresh.issues.length||JSON.stringify(fresh.changes)!==JSON.stringify(p.changes)){elevationPlan=fresh;syncElevation();dirty=true;status('Elevation blocked or changed. Review the preview.');return false}
  const changes=fresh.changes.filter(t=>t.old!==t.value);if(!changes.length){status('No elevation changes needed.');return false}
  if(ask&&!confirm((p.options.mode==='raise'?'Create / reshape raised plateau':'Flatten selected elevation')+'? '+changes.length+' terrain tiles will change. One undo restores the original terrain.'))return false;
  change(()=>{for(const t of changes)areaPatch(t.q.area,true).tiles[t.q.x+','+t.q.y]=t.value},(p.options.mode==='raise'?'Raised plateau':'Flattened elevation')+': '+changes.length+' tiles. One undo restores the edit.');
  cancelElevation();syncElevation();return true;
 }
 function syncElevation(){
  if(!el('meElevationPanel'))return;const p=elevationPlan,r=region&&region.view===area,lower=el('meElevationMode').value==='lower';
  for(const id of ['meElevationStair','meElevationWidth','meElevationOffset','meElevationLedge'])el(id).disabled=lower;
  el('meElevationFill').disabled=!lower;el('meElevationGenerate').disabled=!r||!editableLayer('terrain')||!editableLayer('elevation');
  el('meElevationApply').disabled=!p||!!p.issues.length;el('meElevationDiscard').disabled=!p;
  el('meElevationInfo').textContent=p?p.changes.length+' terrain tiles · '+p.issues.length+' issues'+(p.issues.length?' · '+p.issues[0].reason:' · Ready to apply'):r?'Selection: '+regionSize(region).w+' × '+regionSize(region).h+'. Generate preview.':'Select a rectangle using Q, then choose the elevation settings.';
 }
 function setupElevation(){
  if(!Number.isInteger(api.tileTypes.raisedGrass))return;
  const panel=document.createElement('details');panel.id='meElevationPanel';panel.className='meRegionPanel';
  panel.innerHTML='<summary>Terrain elevation</summary><small id="meElevationInfo"></small><label>Operation <select id="meElevationMode"><option value="raise">Raise / reshape plateau</option><option value="lower">Lower complete plateau</option></select></label><label>Staircase side <select id="meElevationStair"></select></label><label>Staircase width <input id="meElevationWidth" type="number" min="1" max="3" value="1"></label><label>Stair position along side (%) <input id="meElevationOffset" type="range" min="0" max="100" value="50"></label><label>One-way jump-down ledge <select id="meElevationLedge"><option value="none">None</option></select></label><label>Lower ground <select id="meElevationFill"></select></label><div class="meRegionActions"><button id="meElevationGenerate">Generate elevation preview</button><button id="meElevationApply">Apply elevation</button><button id="meElevationDiscard">Discard</button></div><small>One raised tier, complete cliff boundary, stairs and optional descent. Select grass/flowers within one outdoor section, leaving a one-tile margin. Existing objects and protected locations are preserved.</small>';
  el('meSidebar').insertBefore(panel,el('meSidebar').querySelector('.meLayerPanel'));
  for(const id of ['meElevationStair','meElevationLedge'])for(const side of ELEVATION_SIDES){const o=document.createElement('option');o.value=side;o.textContent=side[0].toUpperCase()+side.slice(1);el(id).append(o)}
  el('meElevationStair').value='south';
  for(const [key,label] of [['grass','Grass'],['flower','Flowers']]){const o=document.createElement('option');o.value=String(api.tileTypes[key]);o.textContent=label;el('meElevationFill').append(o)}
  for(const input of panel.querySelectorAll('input,select'))input.addEventListener('input',()=>{cancelElevation();syncElevation()});
  el('meElevationGenerate').onclick=()=>{try{const p=generateElevation();status(p.issues.length?'Elevation preview blocked: '+p.issues[0].reason:'Elevation preview ready. Apply to commit.')}catch(e){cancelElevation();syncElevation();status(e.message)}};
  el('meElevationApply').onclick=()=>{try{commitElevation(true)}catch(e){status('Elevation failed: '+e.message)}};
  el('meElevationDiscard').onclick=()=>{cancelElevation();syncElevation();status('Elevation preview discarded.')};syncElevation();
 }
 function drawElevationPreview(){
  const p=elevationPlan;if(!p||p.region.view!==area)return;const z=camera.z,T=api.tileTypes;
  ctx.save();ctx.globalAlpha=.68;
  for(const t of p.changes){const x=(t.x-camera.x)*z,y=(t.y-camera.y)*z;if(x+z<0||y+z<0||x>canvas.width||y>canvas.height)continue;
   ctx.fillStyle=t.reason?'#e96d65':t.value===T.raisedGrass?'#a3d187':t.value>=17&&t.value<=20?'#e1d5a2':t.value>=25&&t.value<=28?'#daa565':api.tileColor(t.value)||'#789d65';ctx.fillRect(x,y,z,z);
   if(z>=10&&t.value>=17&&t.value<=28){const i=(t.value-17)%4,[dx,dy]=ELEVATION_VECTORS[i];ctx.strokeStyle='#ffffff';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x+z*.5-dx*z*.25,y+z*.5-dy*z*.25);ctx.lineTo(x+z*.5+dx*z*.25,y+z*.5+dy*z*.25);ctx.stroke()}
  }
  ctx.globalAlpha=.9;ctx.strokeStyle='#ff9e96';ctx.lineWidth=2;for(const t of p.issues){const x=(t.x-camera.x)*z,y=(t.y-camera.y)*z;ctx.strokeRect(x+.5,y+.5,Math.max(0,z-1),Math.max(0,z-1))}
  ctx.restore();
 }
 // Area templates are ordinary portable terrain and object patches.
 const AREA_TEMPLATES=[['town','Town & public square'],['neighborhood','Residential neighborhood'],['forest','Forest route'],['farm','Farming village']];
 function cancelAreaPlan(){if(areaPlan){areaPlan=null;dirty=true}}
 function areaGeneratorOptions(){return {template:el('meAreaTemplate').value,seed:Number(el('meAreaSeed').value),width:Number(el('meAreaRoadWidth').value),density:Number(el('meAreaDensity').value),houses:Number(el('meAreaHouses').value),animated:el('meAreaAnimated').checked,empty:el('meAreaEmpty').checked,fields:el('meAreaFields').checked}}
 function planAreaTemplate(r,opt){
  const T=api.tileTypes;
  if(!r||r.view!==area||!AREA_TEMPLATES.some(a=>a[0]===opt.template)||!isInt(opt.seed,0,4294967295)||!isInt(opt.width,1,3)||!isInt(opt.density,0,100)||!isInt(opt.houses,0,24))throw Error('Select a region and valid template settings.');
  const {w,h}=regionSize(r);
  if(w<12||h<12||w*h>REGION_LIMIT)throw Error('Select at least 12 × 12 tiles, up to '+REGION_LIMIT+' cells.');
  if(!editableLayer('terrain')||!editableLayer('scenery'))throw Error('Show and unlock terrain and scenery.');
  const first=strokeTarget(r.view,r.x0,r.y0),last=strokeTarget(r.view,r.x1,r.y1);
  if(!first||!last||first.area!==last.area||!(api.layoutBand?.(first.area,'x')||api.isOutdoor?.(first.area)))throw Error('Choose one outdoor map section.');
  const id=first.area,snap=api.snapshot(id),random=sceneryRandom(opt.seed),key=(x,y)=>x+','+y;
  const original=(x,y)=>snap.tiles[first.y+y]?.[first.x+x],inside=(x,y)=>x>=0&&y>=0&&x<w&&y<h;
  const player=api.layoutPlayer?.(),native=areaPatch(id).native,occupied=new Set(),protectedCells=new Set(),proposed=new Map(),roads=new Set(),objects=[],issues=[],issueKeys=new Set(),assetSlots=Math.max(0,ASSET_LIMIT-areaPatch(id).added.length);
  const issue=(x,y,reason)=>{const k=key(x,y)+reason;if(!issueKeys.has(k)){issueKeys.add(k);issues.push({x:r.x0+x,y:r.y0+y,reason})}};
  for(const o of snap.entities){
   if(o.ref?.startsWith('public:natural:')&&!native[o.ref]&&o.solid===false)continue;
   for(let y=o.y-first.y;y<o.y-first.y+(o.h||1);y++)for(let x=o.x-first.x;x<o.x-first.x+(o.w||1);x++)if(inside(x,y))occupied.add(key(x,y));
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(api.protected(id,first.x+x,first.y+y,1,1)||(player?.area===id&&player.x===first.x+x&&player.y===first.y+y))protectedCells.add(key(x,y));
  const roadTile=t=>t===T.path||t===T.stone;
  const ground=t=>t===T.grass||t===T.flower||opt.empty&&t===T.void;
  const value=(x,y)=>proposed.get(key(x,y))??original(x,y);
  function canChange(x,y,t){return inside(x,y)&&!occupied.has(key(x,y))&&!protectedCells.has(key(x,y))&&editableTile(original(x,y),t)&&ground(original(x,y))}
  function paint(x,y,t){if(canChange(x,y,t)){proposed.set(key(x,y),t);return true}return false}
  const material=opt.template==='town'||opt.template==='neighborhood'?T.stone:T.path;
  function road(x,y,required=true){
   if(!inside(x,y))return false;const k=key(x,y),old=original(x,y);
   if(roads.has(k))return true;
   if(roadTile(old)&&!occupied.has(k)&&editableTile(old,old)){roads.add(k);return true}
   if(!canChange(x,y,material)){if(required)issue(x,y,'Main road intersects protected, occupied or incompatible terrain');return false}
   proposed.set(k,material);roads.add(k);return true;
  }
  const lo=-Math.floor((opt.width-1)/2),hi=lo+opt.width-1,cx=Math.floor(w/2),cy=Math.floor(h/2);
  function route(a,b){connectedLine(a,b,(x,y)=>{for(let dy=lo;dy<=hi;dy++)for(let dx=lo;dx<=hi;dx++)if(inside(x+dx,y+dy))road(x+dx,y+dy)})}
  if(opt.template==='forest'){
   const bend=Math.max(2,Math.min(w-3,cx+(random()<.5?-1:1)*Math.max(2,Math.floor(w/5))));
   route({x:cx,y:0},{x:cx,y:cy});route({x:cx,y:cy},{x:bend,y:cy});route({x:bend,y:cy},{x:bend,y:h-1});
  }else{
   route({x:cx,y:0},{x:cx,y:h-1});route({x:0,y:cy},{x:opt.template==='farm'?cx:w-1,y:cy});
  }
  if(opt.empty)for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(original(x,y)===T.void&&!roads.has(key(x,y)))paint(x,y,T.grass);
  function clearFootprint(x,y,ww,hh,buffer=0){
   if(x<1||y<1||x+ww>=w||y+hh>=h)return false;
   for(let yy=y-buffer;yy<y+hh+buffer;yy++)for(let xx=x-buffer;xx<x+ww+buffer;xx++){
    if(!inside(xx,yy))return false;const k=key(xx,yy);
    if(occupied.has(k)||protectedCells.has(k)||roads.has(k)||roadTile(original(xx,yy)))return false;
    if(xx>=x&&xx<x+ww&&yy>=y&&yy<y+hh&&(!ground(original(xx,yy))||!editableTile(original(xx,yy),T.grass)||![T.grass,T.flower].includes(value(xx,yy))))return false;
   }
   return true;
  }
  function addObject(item,x,y,buffer=0){
   if(objects.length>=Math.min(assetSlots,SCENERY_LIMIT)||!allowed.has(item.art)||!editableObject(item)||!clearFootprint(x,y,item.w,item.h,buffer)||api.protected(id,first.x+x,first.y+y,item.w,item.h))return false;
   for(let yy=y;yy<y+item.h;yy++)for(let xx=x;xx<x+item.w;xx++)occupied.add(key(xx,yy));
   objects.push({...item,x:r.x0+x,y:r.y0+y,q:{area:id,x:first.x+x,y:first.y+y}});return true;
  }
  const houseArt=['assets/house-terracotta.png','assets/house-sage-porch.png','assets/house-slate.png'].filter(p=>allowed.has(p)),out='assets/outdoor-scenery/';
  let houses=0,fields=0,plaza=0;
  if(opt.template!=='forest'&&opt.houses&&houseArt.length&&editableLayer('buildings')){
   const rows=[cy+lo-5];if(h>=21&&opt.template==='neighborhood')rows.push(h-7);
   for(const hy of rows)for(let hx=1;hx+4<w-1&&houses<opt.houses;hx+=6){
    if(hy<1||!clearFootprint(hx,hy,4,4))continue;
    const front=hx+1,from=hy+4,mainY=cy+lo,approach=[];
    if(hy<cy){for(let y=from;y<=mainY;y++)approach.push([front,y])}
    else {const y=from,side=front<cx?cx+lo:cx+hi,dx=side>=front?1:-1;for(let x=front;x!==side;x+=dx)approach.push([x,y]);approach.push([side,y])}
    if(!approach.length||!approach.some(([x,y])=>roads.has(key(x,y)))||!approach.every(([x,y])=>inside(x,y)&&(roads.has(key(x,y))||canChange(x,y,material))))continue;
    const art=houseArt[Math.floor(random()*houseArt.length)];
    if(addObject({art,w:4,h:4,type:'solid',group:'houses'},hx,hy)){houses++;for(const [x,y] of approach)road(x,y,false)}
   }
  }
  if(opt.template==='town'){
   const pw=5,ph=4;
   for(const [px,py] of [[cx+hi+2,cy+hi+2],[cx+hi+2,cy-ph-2],[cx-pw-2,cy+hi+2]]){
    if(!inside(px,py)||!inside(px+pw-1,py+ph-1))continue;
    const cells=[];for(let y=py;y<py+ph;y++)for(let x=px;x<px+pw;x++)cells.push([x,y]);
    if(!cells.every(([x,y])=>canChange(x,y,T.stone)&&!roads.has(key(x,y))))continue;
    const yy=py,edge=px>cx?cx+hi:cx+lo,near=px>cx?px:px+pw-1,step=edge>=near?1:-1,approach=[];
    for(let x=near;x!==edge;x+=step)approach.push([x,yy]);approach.push([edge,yy]);
    if(!approach.every(([x,y])=>inside(x,y)&&(roads.has(key(x,y))||canChange(x,y,T.stone))))continue;
    if(!addObject({art:out+'outdoor-fountain-1-141.png',w:2,h:2,type:'solid',group:'plaza'},px+1,py+1))continue;
    for(const [x,y] of cells)proposed.set(key(x,y),T.stone);
    for(const [x,y] of approach)road(x,y,false);plaza=1;break;
   }
  }
  if(opt.template==='farm'&&opt.fields){
   for(let fy=1;fy+4<h-1;fy+=6)for(let fx=1;fx+4<w-1;fx+=6){
    const cells=[];for(let y=fy;y<fy+4;y++)for(let x=fx;x<fx+4;x++)cells.push([x,y]);
    if(!cells.every(([x,y])=>canChange(x,y,y===fy+1?T.water:T.rice)&&!roads.has(key(x,y))&&[T.grass,T.flower].includes(value(x,y))))continue;
    for(const [x,y] of cells)proposed.set(key(x,y),y===fy+1?T.water:T.rice);fields++;
   }
  }
  if(opt.template==='forest'&&opt.fields){
   for(let y=2;y<h-2;y+=5)for(let x=2;x<w-2;x+=5){
    if(random()>.65)continue;for(let yy=y;yy<Math.min(y+2,h-1);yy++)for(let xx=x;xx<Math.min(x+3,w-1);xx++)if(!roads.has(key(xx,yy))&&canChange(xx,yy,T.tall))proposed.set(key(xx,yy),T.tall);
   }
  }
  const groups=opt.template==='forest'?['trees','bamboo','shrubs','rocks','flowers']:['trees','shrubs','flowers'],pools=sceneryPool({groups,solid:true,animated:opt.animated});
  const candidates=[];for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)if([T.grass,T.flower].includes(value(x,y))&&!occupied.has(key(x,y))&&!roads.has(key(x,y)))candidates.push({x,y});
  for(let i=candidates.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[candidates[i],candidates[j]]=[candidates[j],candidates[i]]}
  let scenery=0,coverage=0,target=Math.ceil(candidates.length*opt.density/100);
  for(const {x,y} of candidates){
   if(coverage>=target||objects.length>=Math.min(assetSlots,SCENERY_LIMIT)||!pools.length)break;
   const pool=pools[Math.floor(random()*pools.length)],item=pool.items[Math.floor(random()*pool.items.length)];
   if(addObject(item,x,y,1)){scenery++;coverage+=item.w*item.h}
  }
  const queue=[],seen=new Set();if(roads.size){const start=roads.values().next().value;queue.push(start);seen.add(start)}
  for(let i=0;i<queue.length;i++){const [x,y]=queue[i].split(',').map(Number);for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]){const k=key(x+dx,y+dy);if(roads.has(k)&&!seen.has(k)){seen.add(k);queue.push(k)}}}
  if(!roads.size||seen.size!==roads.size)issue(cx,cy,'Generated roads are not connected');
  const changes=[];for(const [k,t] of proposed){const [x,y]=k.split(',').map(Number);if(t!==original(x,y))changes.push({x:r.x0+x,y:r.y0+y,q:{area:id,x:first.x+x,y:first.y+y},value:t})}
  return {region:{...r},options:{...opt},revision,changes,objects,issues,houses,fields,plaza,scenery,roads:roads.size};
 }
 function generateAreaTemplate(opt=areaGeneratorOptions()){
  if(!region||region.view!==area)throw Error('Select an outdoor region using Q first.');
  cancelStroke();cancelRegionDrag();cancelTransfer();cancelLinear();cancelScenery();cancelElevation();
  areaPlan=planAreaTemplate(region,opt);dirty=true;syncAreaGenerator();return areaPlan;
 }
 function commitAreaTemplate(ask=false){
  const p=areaPlan;if(!p||p.revision!==revision||!region||JSON.stringify(p.region)!==JSON.stringify(region)){cancelAreaPlan();syncAreaGenerator();status('World or selection changed. Generate a fresh area preview.');return false}
  const fresh=planAreaTemplate(region,p.options);
  if(fresh.issues.length||JSON.stringify(fresh.changes)!==JSON.stringify(p.changes)||JSON.stringify(fresh.objects)!==JSON.stringify(p.objects)){areaPlan=fresh;dirty=true;syncAreaGenerator();status('Area blocked or changed. Review the preview.');return false}
  if(!fresh.changes.length&&!fresh.objects.length){status('No area changes needed.');return false}
  if(ask&&!confirm('Apply '+fresh.changes.length+' terrain edits and '+fresh.objects.length+' new assets? Houses are decorative. One undo restores the area.'))return false;
  const base='editor-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);let i=0;
  change(()=>{for(const t of fresh.changes)areaPatch(t.q.area,true).tiles[t.q.x+','+t.q.y]=t.value;for(const o of fresh.objects)areaPatch(o.q.area,true).added.push({id:base+'-'+(++i),x:o.q.x,y:o.q.y,w:o.w,h:o.h,art:o.art,type:o.type,text:'',reward:null,...(o.animation?{animation:o.animation}:{})})},'Generated '+AREA_TEMPLATES.find(a=>a[0]===p.options.template)[1]+': '+fresh.changes.length+' tiles, '+fresh.objects.length+' assets. One undo restores the area.');
  cancelAreaPlan();syncAreaGenerator();return true;
 }
 function syncAreaGenerator(){
  if(!el('meAreaGenerator'))return;const p=areaPlan,r=region&&region.view===area,kind=el('meAreaTemplate').value;
  el('meAreaDensityLabel').textContent=el('meAreaDensity').value+'%';el('meAreaHouses').disabled=kind==='forest';el('meAreaFields').disabled=!['farm','forest'].includes(kind);
  el('meAreaGenerate').disabled=!r||!editableLayer('terrain')||!editableLayer('scenery');el('meAreaApply').disabled=!p||!!p.issues.length||(!p.changes.length&&!p.objects.length);el('meAreaDiscard').disabled=!p;
  el('meAreaGenInfo').textContent=p?p.changes.length+' terrain edits · '+p.roads+' road cells · '+p.houses+' houses · '+p.fields+' paddy blocks · '+p.plaza+' plazas · '+p.scenery+' scenery assets'+(p.issues.length?' · BLOCKED: '+p.issues[0].reason:' · Ready to apply'):r?'Selected '+regionSize(region).w+' × '+regionSize(region).h+' tiles. Generate a preview.':'Use Q to select an outdoor region.';
 }
 function setupAreaGenerator(){
  const panel=document.createElement('details');panel.id='meAreaGenerator';panel.className='meRegionPanel';
  panel.innerHTML='<summary>Automatic area generation</summary><small id="meAreaGenInfo"></small><label>Area template <select id="meAreaTemplate"></select></label><label>Road width (tiles) <input id="meAreaRoadWidth" type="number" min="1" max="3" value="2"></label><label>Maximum houses <input id="meAreaHouses" type="number" min="0" max="24" value="6"></label><label>Scenery coverage <span id="meAreaDensityLabel"></span><input id="meAreaDensity" type="range" min="0" max="100" value="20"></label><label>Layout seed <input id="meAreaSeed" type="number" min="0" max="4294967295" value="1"></label><label><input id="meAreaAnimated" type="checkbox" checked> Use animated scenery</label><label><input id="meAreaEmpty" type="checkbox" checked> Fill empty construction ground</label><label><input id="meAreaFields" type="checkbox" checked> Add rice paddies / tall grass patches</label><div class="meRegionActions"><button id="meAreaGenerate">Generate preview</button><button id="meAreaShuffle">Randomize seed</button><button id="meAreaApply">Apply area</button><button id="meAreaDiscard">Discard</button></div><small>One outdoor section, minimum 12 × 12. Existing terrain and objects are preserved except eligible grass/flowers/optional empty land. Houses are decorative. Edit generated tiles and assets with regular tools.</small>';
  el('meSidebar').insertBefore(panel,el('meSidebar').querySelector('.meLayerPanel'));
  for(const [id,name] of AREA_TEMPLATES){const o=document.createElement('option');o.value=id;o.textContent=name;el('meAreaTemplate').append(o)}
  for(const input of panel.querySelectorAll('input,select'))input.addEventListener('input',()=>{cancelAreaPlan();syncAreaGenerator()});
  const generate=()=>{try{const p=generateAreaTemplate();status(p.issues.length?'Area preview blocked: '+p.issues[0].reason:'Area preview ready. Apply to save.')}catch(e){cancelAreaPlan();syncAreaGenerator();status(e.message)}};
  el('meAreaGenerate').onclick=generate;el('meAreaShuffle').onclick=()=>{el('meAreaSeed').value=String(Math.floor(Math.random()*4294967296));generate()};el('meAreaApply').onclick=()=>{try{commitAreaTemplate(true)}catch(e){status(e.message)}};el('meAreaDiscard').onclick=()=>{cancelAreaPlan();syncAreaGenerator();status('Area preview discarded.')};syncAreaGenerator();
 }
 function drawAreaPreview(){
  const p=areaPlan;if(!p||p.region.view!==area)return;const z=camera.z;
  ctx.save();ctx.globalAlpha=.72;ctx.imageSmoothingEnabled=false;
  for(const t of p.changes){const x=(t.x-camera.x)*z,y=(t.y-camera.y)*z;if(x+z<0||y+z<0||x>canvas.width||y>canvas.height)continue;ctx.fillStyle=api.tileColor(t.value)||'#83a66c';ctx.fillRect(x,y,z,z)}
  for(const o of p.objects){const x=(o.x-camera.x)*z,y=(o.y-camera.y)*z,w=o.w*z,h=o.h*z;if(x+w<0||y+h<0||x>canvas.width||y>canvas.height)continue;
   if(z>=8&&!sceneryImages.has(o.art)&&sceneryImages.size<160){const img=new Image();img.onload=()=>{dirty=true};img.src=o.art;sceneryImages.set(o.art,img)}
   const img=sceneryImages.get(o.art);if(z>=8&&img?.complete&&img.naturalWidth){const f=Math.min(w/img.naturalWidth,h/img.naturalHeight);ctx.drawImage(img,x+(w-img.naturalWidth*f)/2,y+h-img.naturalHeight*f,img.naturalWidth*f,img.naturalHeight*f)}
   else{ctx.fillStyle=o.group==='houses'?'#b28565':o.group==='plaza'?'#91afb7':'#487e45';ctx.fillRect(x,y,w,h)}
   if(z>=6){ctx.strokeStyle='#c2f1c6';ctx.lineWidth=1;ctx.strokeRect(x+.5,y+.5,Math.max(0,w-1),Math.max(0,h-1))}
  }ctx.globalAlpha=1;ctx.strokeStyle='#ff8c83';ctx.lineWidth=2;for(const o of p.issues){const x=(o.x-camera.x)*z,y=(o.y-camera.y)*z;ctx.strokeRect(x+.5,y+.5,Math.max(0,z-1),Math.max(0,z-1))}ctx.restore();
 }
 // Zone rules are independent of terrain art and use the same patch/undo
 // mechanism as terrain. Empty rules inherit the region's existing pool.
 function encounterGround(t){const T=api.tileTypes;return [T.grass,T.tall,T.rice,T.flower,T.path,T.stone,T.wood,T.mat,T.raisedGrass,T.water].includes(t)}
 function encounterEligible(id,t,raw){
  if(!encounterGround(t))return false;const water=t===api.tileTypes.water;if(water&&!api.encounterWaterAllowed?.(id))return false;if(raw==='off')return true;
  const rule=JSON.parse(raw),pool=rule.pool||(water?api.encounterWaterPool?.(id):api.encounterDefaultPool?.(id));
  return !!pool&&(api.encounterPoolValid?api.encounterPoolValid(pool):(api.encounterPools?.()||[]).some(p=>p.id===pool));
 }
 function encounterSettings(){
  const pool=el('meEncounterPool').value,rate=el('meEncounterRate').value.trim(),min=el('meEncounterMin').value.trim(),max=el('meEncounterMax').value.trim(),times=['dawn','day','dusk','night'].filter(v=>el('meEncounter-'+v).checked),species=[...el('meEncounterSpecies').selectedOptions].map(o=>o.value);
  if(rate&&(!Number.isFinite(+rate)||+rate<.1||+rate>35))throw Error('Encounter rate must be 0.1–35%, or blank to inherit.');
  if((min||max)&&(!isInt(+min,1,100)||!isInt(+max,1,100)||+min>+max))throw Error('Enter a valid minimum and maximum level (1–100), or leave both blank.');
  if(!times.length)throw Error('Choose at least one active time of day.');
  if(species.length>24)throw Error('Select no more than 24 species.');
  return normalizeEncounter({pool,rate:rate?+rate/100:undefined,min:min?+min:undefined,max:max?+max:undefined,times:times.length===4?undefined:times,species});
 }
 function applyEncounterRegion(mode,raw,ask=false){
  if(!region||region.view!==area)throw Error('Select a region with Q first.');
  if(layerState.encounters.locked)throw Error('Unlock wild encounters first.');
  const points=[],snaps=new Map();let skipped=0;
  for(let y=region.y0;y<=region.y1;y++)for(let x=region.x0;x<=region.x1;x++){
   const q=strokeTarget(area,x,y);if(!q){skipped++;continue}
   const k=q.x+','+q.y,old=areaPatch(q.area).encounters?.[k];
   if(mode==='reset'){if(old)points.push(q);continue}
   if(!snaps.has(q.area)){const snap=api.snapshot(q.area),occupied=new Set();for(const o of snap.entities)if(o.solid!==false)for(let yy=o.y;yy<o.y+o.h;yy++)for(let xx=o.x;xx<o.x+o.w;xx++)occupied.add(xx+','+yy);snaps.set(q.area,{snap,occupied})}
   const {snap,occupied}=snaps.get(q.area),t=snap.tiles[q.y]?.[q.x];
   if(api.protected(q.area,q.x,q.y,1,1)||occupied.has(k)||!encounterEligible(q.area,t,raw)){skipped++;continue}
   if(old!==raw)points.push(q);
  }
  if(!points.length){status('No eligible encounter changes. '+skipped+' skipped. Choose a valid pool and walkable ground.');return false}
  if(ask&&!confirm('Change '+points.length+' encounter cells? '+skipped+' skipped. Terrain appearance stays unchanged.'))return false;
  change(()=>{for(const q of points)writeEncounter(q.area,q.x,q.y,mode==='reset'?null:raw)},'Wild encounters: '+points.length+' cells updated; '+skipped+' skipped. One undo restores the zones.');
  return true;
 }
 function syncEncounterSpecies(){
  const select=el('meEncounterSpecies'),pool=el('meEncounterPool').value;
  const p=(api.encounterPools?.()||[]).find(p=>p.id===pool),old=new Set([...select.selectedOptions].map(o=>o.value));select.replaceChildren();
  for(const sp of p?.species||[]){const o=document.createElement('option');o.value=sp.id;o.textContent=sp.name+(sp.water?' · Water':'');o.selected=old.has(sp.id);select.append(o)}
  select.disabled=!p;el('meEncounterPoolInfo').textContent=p?p.species.length+' regional species · '+Math.round(p.rate*1000)/10+'% base rate · levels '+p.levels.join('–'):'Inherit destination region. Water uses a suitable aquatic population automatically. Select an explicit pool for other new land.';
 }
 function syncEncounters(){if(!el('meEncounterPanel'))return;const n=region&&region.view===area?regionSize(region):null;el('meEncounterRegionInfo').textContent=n?'Selected '+n.w+' × '+n.h+' tiles.':'Use Q to select an area, or choose a Wild Encounter Asset in the master library.';for(const id of ['meEncounterPaint','meEncounterDisable','meEncounterReset'])el(id).disabled=!n||layerState.encounters.locked}
 function setupEncounters(){
  if(!api.encounterPools)return;
  const panel=document.createElement('details');panel.id='meEncounterPanel';panel.className='meRegionPanel';panel.innerHTML='<summary>Wild encounter zones</summary><small id="meEncounterRegionInfo"></small><label>Regional population / biome <select id="meEncounterPool"><option value="">Inherit destination region</option></select></label><small id="meEncounterPoolInfo"></small><label>Limit to selected species (optional; none = whole pool)<select id="meEncounterSpecies" multiple size="5"></select></label><label>Base chance per step (%) <input id="meEncounterRate" type="number" min="0.1" max="35" step="0.1" placeholder="Regional default"></label><label>Minimum level <input id="meEncounterMin" type="number" min="1" max="100" placeholder="Regional default"></label><label>Maximum level <input id="meEncounterMax" type="number" min="1" max="100" placeholder="Regional default"></label><div id="meEncounterTimes"></div><div class="meRegionActions"><button id="meEncounterPaint">Enable in selection</button><button id="meEncounterDisable">Disable in selection</button><button id="meEncounterReset">Restore regional rules</button><button id="meEncounterOverlay">Toggle overlay</button></div><small>Gold: original encounters. Green: custom zones. Purple: disabled. Red: invalid terrain/pool. Wild asset brush uses these settings. Water zones require a Saddle and a Water-type party member in gameplay. Water encounters only select Water-type species; lava cannot be swum. Regional encounter cooldown and rarity rules remain active.</small>';
  el('meSidebar').insertBefore(panel,el('meSidebar').querySelector('.meLayerPanel'));
  for(const p of api.encounterPools()){const o=document.createElement('option');o.value=p.id;o.textContent=api.areas().find(a=>a.id===p.id)?.label||p.id;el('meEncounterPool').append(o)}
  for(const time of ['dawn','day','dusk','night']){const label=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.id='meEncounter-'+time;c.checked=true;label.append(c,document.createTextNode(' '+time));el('meEncounterTimes').append(label)}
  el('meEncounterPool').onchange=syncEncounterSpecies;
  const run=mode=>{try{applyEncounterRegion(mode,mode==='enable'?encounterSettings():mode==='disable'?'off':null,true)}catch(e){status(e.message)}};
  el('meEncounterPaint').onclick=()=>run('enable');el('meEncounterDisable').onclick=()=>run('disable');el('meEncounterReset').onclick=()=>run('reset');
  el('meEncounterOverlay').onclick=()=>{root?.querySelector('[aria-label="'+(layerState.encounters.visible?'Hide':'Show')+' Wild encounters"]')?.click();status('Encounter overlay '+(layerState.encounters.visible?'shown':'hidden')+'.')};
  syncEncounterSpecies();syncEncounters();
 }
 // Animation configuration is separate from runtime event state. Only
 // editor-placed objects are changed; native quest objects retain their logic.
 function currentAnimationTarget(){
  if(!animationTarget)return null;return areaPatch(animationTarget.area).added.find(o=>o.id===animationTarget.id)||null;
 }
 function animationContext(){const o=currentAnimationTarget();return o?{o,animation:o.animation,type:o.type}:selected?.animation?{o:null,animation:selected.animation,type:placeType}:null}
 function loadAnimationControls(r){
  if(!el('meAnimPanel'))return;el('meAnimTrigger').value=r?.trigger||'preset';el('meAnimPlayback').value=r?.playback||'once';el('meAnimSpeed').value=String(r?.speed||1);el('meAnimRadius').value=String(r?.radius||2);el('meAnimTime').value=r?.trigger==='conditional'?r.condition:'night';el('meAnimEvent').value=r?.trigger==='event'?r.condition:'badge';el('meAnimPersist').checked=!!r?.persistent;el('meAnimPassable').checked=!!r?.passable;el('meAnimAutoClose').checked=r?.autoClose!==false;
 }
 function animationControls(){const trigger=el('meAnimTrigger').value;return trigger==='preset'?null:{trigger,playback:el('meAnimPlayback').value,speed:Number(el('meAnimSpeed').value),radius:Number(el('meAnimRadius').value),condition:trigger==='event'?el('meAnimEvent').value:el('meAnimTime').value,persistent:el('meAnimPersist').checked,passable:el('meAnimPassable').checked,autoClose:el('meAnimAutoClose').checked}}
 function saveAnimationRule(raw){
  const c=animationContext();if(!c)throw Error('Select an animated asset or pick a placed animated object.');
  if(c.type==='chest')throw Error('Chests always use their one-time persistent opening animation.');
  if(!editableLayer('animated')||!editableObject({type:c.type,animation:c.animation}))throw Error('Unlock and show the target layers.');
  const rule=normalizeAnimRule(raw,c.animation,c.type);
  if(raw&&!rule)throw Error('Contact requires a walkable decoration; interaction requires a Sign / interactable.');
  if(c.o){const target={...animationTarget};change(()=>{const p=areaPatch(target.area,true).added.find(o=>o.id===target.id);if(!p)throw Error('Object no longer exists.');if(rule)p.animRule=rule;else delete p.animRule},'Animation settings updated. One undo restores the previous behavior.')}
  else{placementAnimationRule=rule;status('Animation settings saved for subsequent placements.')}
  syncAnimationPanel();return rule;
 }
 function syncAnimationPanel(){
  if(!el('meAnimPanel'))return;const c=animationContext(),a=animations.get(c?.animation),trigger=el('meAnimTrigger').value,chest=c?.type==='chest',locked=!editableLayer('animated')||c&&!editableObject({type:c.type,animation:c.animation}),passable=trigger==='interaction'&&a?.kind==='door'&&c?.type==='sign';
  el('meAnimInfo').textContent=c?(c.o?'Placed object: ':'Next placements: ')+(a?.label||c.animation)+(chest?' · Chest stays open after loot.':''):'Select an Animated Asset from the library, or pick an existing placed object.';
  for(const id of ['meAnimTrigger','meAnimPlayback','meAnimSpeed','meAnimRadius','meAnimTime','meAnimEvent','meAnimPersist','meAnimPassable','meAnimAutoClose','meAnimSave'])el(id).disabled=!c||chest||locked;
  if(c&&!chest&&!locked){el('meAnimPlayback').disabled=['preset','continuous','ambient'].includes(trigger)||passable&&el('meAnimPassable').checked;el('meAnimSpeed').disabled=trigger==='preset';el('meAnimRadius').disabled=trigger!=='proximity';el('meAnimTime').disabled=trigger!=='conditional';el('meAnimEvent').disabled=trigger!=='event';el('meAnimPersist').disabled=trigger!=='event';el('meAnimPassable').disabled=!passable;el('meAnimAutoClose').disabled=!passable||!el('meAnimPassable').checked}
  el('meAnimPick').textContent=tool==='anim'?'Click an animated object on map':'Pick placed animation';
 }
 function setupAnimationPanel(){
  const panel=document.createElement('details');panel.id='meAnimPanel';panel.className='meRegionPanel';panel.innerHTML='<summary>Triggered asset animations</summary><small id="meAnimInfo"></small><button id="meAnimPick">Pick placed animation</button><label>Trigger <select id="meAnimTrigger"><option value="preset">Original preset behavior</option><option value="continuous">Continuous</option><option value="ambient">Ambient (randomized phase)</option><option value="contact">Contact / step onto tile</option><option value="proximity">Proximity</option><option value="interaction">Interaction</option><option value="conditional">Time of day</option><option value="event">Story milestone</option></select></label><label>Playback <select id="meAnimPlayback"><option value="once">Once, reset</option><option value="loop">Loop while active</option><option value="reverse">Play forward then reverse</option><option value="hold">Hold final frame</option></select></label><label>Playback speed <input id="meAnimSpeed" type="number" min="0.25" max="4" step="0.25" value="1"></label><label>Proximity radius (tiles) <input id="meAnimRadius" type="number" min="1" max="8" value="2"></label><label>Active time <select id="meAnimTime"><option>night</option><option>day</option><option>dawn</option><option>dusk</option></select></label><label>Story event <select id="meAnimEvent"><option value="intro">Tutorial completed</option><option value="badge">First Gym badge</option><option value="champion">Champion defeated</option></select></label><label><input type="checkbox" id="meAnimPersist"> Remember triggered event in player save</label><label><input type="checkbox" id="meAnimPassable"> Door becomes walkable when fully open</label><label><input type="checkbox" id="meAnimAutoClose" checked> Close door automatically when clear</label><button id="meAnimSave">Apply animation settings</button><small>Contact requires a walkable decoration; interaction requires an interactable (Sign). Chest rewards remain one-time. Collision changes only apply to opted-in doors, not native entrances. Use a doorway-sized footprint, not a whole building.</small>';
  el('meSidebar').insertBefore(panel,el('meSidebar').querySelector('.meLayerPanel'));
  el('meAnimPick').onclick=()=>{animationTarget=null;selectTool('anim');loadAnimationControls(null);syncAnimationPanel()};
  el('meAnimSave').onclick=()=>{try{saveAnimationRule(animationControls())}catch(e){status(e.message)}};
  for(const input of panel.querySelectorAll('input,select'))input.addEventListener('input',syncAnimationPanel);
  syncAnimationPanel();
 }

 // Phase 17: non-destructive map diagnostics for authored edits.
 function auditMap(ids){
  const findings=[],T=api.tileTypes,pools=new Map((api.encounterPools?.()||[]).map(p=>[p.id,p]));
  const add=(id,x,y,level,message)=>findings.push({area:id,x,y,level,message});
  for(const id of ids){
   const p=areaPatch(id),snap=api.snapshot(id),solid=new Map(),b=api.size(id);
   for(const o of snap.entities){if(o.solid===false)continue;for(let y=Math.max(0,o.y);y<Math.min(b.h,o.y+(o.h||1));y++)for(let x=Math.max(0,o.x);x<Math.min(b.w,o.x+(o.w||1));x++){const k=x+','+y;solid.set(k,(solid.get(k)||0)+1)}}
   for(const o of p.added){
    let empty=false,overlap=false;
    for(let y=o.y;y<o.y+o.h;y++)for(let x=o.x;x<o.x+o.w;x++){if(snap.tiles[y]?.[x]===T.void)empty=true;if(o.type!=='decoration'&&(solid.get(x+','+y)||0)>1)overlap=true}
    if(empty)add(id,o.x,o.y,'Warning','Placed '+o.type+' extends over empty terrain.');
    if(overlap)add(id,o.x,o.y,'Warning','Solid footprints overlap; inspect collision.');
    if(o.type!=='decoration'&&api.protected(id,o.x,o.y,o.w,o.h))add(id,o.x,o.y,'Warning','Placed object overlaps a protected location.');
   }
   for(const [key,raw] of Object.entries(p.encounters||{})){
    if(raw==='off')continue;const [x,y]=key.split(',').map(Number),t=snap.tiles[y]?.[x];
    if(!encounterEligible(id,t,raw)){add(id,x,y,'Error','Encounter zone has invalid terrain or population.');continue}
    if(solid.has(key))add(id,x,y,'Warning','Encounter zone is covered by a solid object.');
    const rule=JSON.parse(raw),water=t===T.water,pool=pools.get(rule.pool||(water?api.encounterWaterPool?.(id):api.encounterDefaultPool?.(id)));
    if(pool&&!pool.species.some(sp=>(!water||sp.water)&&(!rule.species?.length||rule.species.includes(sp.id))))add(id,x,y,'Error','Encounter population has no eligible species.');
   }
   for(const [key,edit] of Object.entries(p.native))if(edit.deleted||edit.x!==undefined){
    const x=edit.x??null,y=edit.y??null;add(id,x,y,'Review',(edit.deleted?'Removed ':'Moved ')+key+'; verify original gameplay function.');
   }
   for(const [key,t] of Object.entries(p.tiles)){const [x,y]=key.split(',').map(Number);if(t===T.void&&solid.has(key))add(id,x,y,'Warning','Empty terrain beneath solid scenery.')}
  }
  return findings;
 }
 function setupMapAudit(){
  const panel=document.createElement('details');panel.className='meRegionPanel';panel.id='meAuditPanel';
  panel.innerHTML='<summary>Map diagnostics</summary><small>Review edited terrain, encounter zones, collision overlaps and native object changes. This does not modify your map.</small><div class="meRegionActions"><button id="meAuditArea">Scan current area</button><button id="meAuditWorld">Scan all edited areas</button><button id="meAuditExport" disabled>Export report</button></div><small id="meAuditStatus" role="status">No scan yet.</small><div id="meAuditResults" style="max-height:300px;overflow:auto"></div>';
  el('meSidebar').insertBefore(panel,el('meSidebar').querySelector('.meLayerPanel'));
  let report=null;
  const scan=all=>{try{
   const ids=all||area===WORLD?Object.keys(data.areas):[area],findings=auditMap(ids);
   report={version:1,revision,areas:ids,findings};const results=el('meAuditResults');results.replaceChildren();
   const errors=findings.filter(f=>f.level==='Error').length;el('meAuditStatus').textContent=ids.length+' areas checked · '+errors+' errors · '+(findings.length-errors)+' warnings/reviews. '+(findings.length>300?'First 300 shown; export for all.':'');
   for(const f of findings.slice(0,300)){const button=document.createElement('button');button.type='button';button.style.cssText='display:block;width:100%;text-align:left;margin:3px 0;white-space:normal';button.textContent=f.level+' · '+areaLabel(f.area)+(f.x===null?'':' ('+f.x+', '+f.y+')')+' — '+f.message;button.onclick=()=>{if(report.revision!==revision){el('meAuditStatus').textContent='Map changed; rescan before using results.';return}if(f.x===null)jumpArea(f.area);else navigate(f.area,f.x+.5,f.y+.5,32);status(f.message)};results.append(button)}
   el('meAuditExport').disabled=false;
  }catch(e){report=null;el('meAuditResults').replaceChildren();el('meAuditExport').disabled=true;el('meAuditStatus').textContent='Scan failed: '+e.message}};
  el('meAuditArea').onclick=()=>scan(false);el('meAuditWorld').onclick=()=>scan(true);
  el('meAuditExport').onclick=()=>{if(!report||report.revision!==revision){el('meAuditStatus').textContent='Map changed; rescan before exporting.';return}const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='critters-map-diagnostics.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
 }

 // Phase 18: shortest directed route, in movement steps (ledge hops cost one).
 function shortestMapRoute(graph,start,end){
  const {w,h,walkable,edges}=graph,n=w*h;
  const valid=p=>Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.y>=0&&p.x<w&&p.y<h;
  if(!valid(start)||!valid(end))return {path:null,reason:'Endpoint is outside the area.'};
  const a=start.y*w+start.x,b=end.y*w+end.x;
  if(!walkable[a]||!walkable[b])return {path:null,reason:'Start or destination is blocked.'};
  const prev=new Int32Array(n);prev.fill(-1);prev[a]=a;
  const queue=new Int32Array(n);let head=0,tail=1;queue[0]=a;
  const dx=[0,1,0,-1],dy=[-1,0,1,0];
  while(head<tail){
   const i=queue[head++];if(i===b)break;
   const x=i%w,y=Math.floor(i/w),mask=edges[i];
   for(let d=0;d<4;d++)for(let hop=0;hop<2;hop++){
    if(!(mask&(1<<(d+4*hop))))continue;
    const nx=x+dx[d]*(hop+1),ny=y+dy[d]*(hop+1);if(nx<0||ny<0||nx>=w||ny>=h)continue;
    const j=ny*w+nx;if(!walkable[j]||prev[j]!==-1)continue;prev[j]=i;queue[tail++]=j;
   }
  }
  if(prev[b]===-1)return {path:null,reason:'No route under the selected traversal rules.',visited:tail};
  const path=[];for(let i=b;;i=prev[i]){path.push({x:i%w,y:Math.floor(i/w)});if(i===a)break}
  return {path:path.reverse(),visited:tail};
 }

 // Phase 19: directional world graph built from actual authored transitions.
 function worldRouteGraph(getGraph,connections,T,ignoreGates=false){
  const groups=new Map(),outgoing=new Map(),terminals=new Map(),cache=new Map(),loaded=new Set(),dx=[0,1,0,-1],dy=[-1,0,1,0],dirs=['up','right','down','left'];
  const key=p=>p.area+':'+p.x+','+p.y;
  const graph=id=>{if(!cache.has(id))cache.set(id,getGraph(id));return cache.get(id)};
  const index=(g,p)=>p.x>=0&&p.y>=0&&p.x<g.w&&p.y<g.h?p.y*g.w+p.x:-1;
  const tile=(g,p)=>g.terrain[index(g,p)],walk=(g,p)=>index(g,p)>=0&&!!g.walkable[index(g,p)];
  const stair=(t,d)=>t<17||t>20||d===t-17||d===(t-17+2)%4;
  const elevation=(a,b,d)=>stair(a,d)&&stair(b,d)&&((a===T.raisedGrass)===(b===T.raisedGrass)||a===T.raisedGrass&&b>=17&&b<=20&&d===(b-17+2)%4||b===T.raisedGrass&&a>=17&&a<=20&&d===a-17);
  for(const c of connections){
   if(!groups.has(c.from.area))groups.set(c.from.area,[]);groups.get(c.from.area).push(c);
   if(c.kind==='door'||c.kind==='step'){const k=key(c.from);if(!terminals.has(k))terminals.set(k,[]);terminals.get(k).push(c)}
  }
  function candidates(c){
   const g=graph(c.from.area),h=graph(c.to.area);if(!walk(h,c.to)||index(g,c.from)<0)return [];
   if(c.kind==='border'||c.kind==='land'){
    const d=dirs.indexOf(c.direction),a=tile(g,c.from),b=tile(h,c.to);
    if(d<0||!walk(g,c.from)||a===T.raisedGrass||!stair(a,d)||c.kind==='land'&&!elevation(a,b,d))return [];
    return [c.from];
   }
   if(tile(g,c.from)===T.void)return [];
   const points=[];
   for(let d=0;d<4;d++){
    const p={area:c.from.area,x:c.from.x-dx[d],y:c.from.y-dy[d]};
    if(!walk(g,p)||c.kind==='step'&&(dirs[d]!==c.direction||!elevation(tile(g,p),tile(g,c.from),d)))continue;
    points.push(p);
   }
   return points;
  }
  function load(area){
   if(loaded.has(area))return;loaded.add(area);
   for(const c of groups.get(area)||[]){if(c.gate&&!ignoreGates)continue;for(const p of candidates(c)){const k=key(p);if(!outgoing.has(k))outgoing.set(k,[]);outgoing.get(k).push(c.to)}}
  }
  function neighbors(p){
   load(p.area);const g=graph(p.area),i=index(g,p),result=[...(outgoing.get(key(p))||[])];if(i<0)return result;
   for(let d=0;d<4;d++)for(let hop=0;hop<2;hop++){
    if(!(g.edges[i]&(1<<(d+hop*4))))continue;
    const q={area:p.area,x:p.x+dx[d]*(hop+1),y:p.y+dy[d]*(hop+1)};
    if(walk(g,q)&&!(terminals.get(key(q))||[]).some(c=>c.kind==='door'||c.direction===dirs[d]))result.push(q);
   }
   return result;
  }
  return {graph,walk,neighbors,candidates,key};
 }
 function shortestWorldRoute(model,start,end){
  if(!model.walk(model.graph(start.area),start)||!model.walk(model.graph(end.area),end))return {path:null,reason:'Start or destination is blocked.'};
  const a=model.key(start),b=model.key(end),queue=[start],prev=new Map([[a,-1]]);let head=0,found=-1;
  while(head<queue.length){
   const i=head++,p=queue[i];if(model.key(p)===b){found=i;break}
   for(const q of model.neighbors(p)){const k=model.key(q);if(prev.has(k))continue;prev.set(k,i);queue.push(q)}
  }
  if(found<0)return {path:null,reason:'No connected route under the selected rules.',visited:queue.length};
  const path=[];for(let i=found;i>=0;i=prev.get(model.key(queue[i])))path.push(queue[i]);
  return {path:path.reverse(),visited:queue.length};
 }
 function checkWorldConnections(model,connections){
  const groups=new Map();
  for(const c of connections){
   const k=c.from.area+'|'+c.to.area+'|'+c.kind+'|'+(c.direction||'');
   if(!groups.has(k))groups.set(k,{from:c.from,to:c.to,label:c.label,kind:c.kind,gate:c.gate,total:0,usable:0});
   const g=groups.get(k);g.total++;if(model.candidates(c).length){if(!g.usable){g.from=c.from;g.to=c.to}g.usable++}
  }
  return [...groups.values()].map(g=>({...g,status:!g.usable?'Blocked':g.gate?'Story gated':'Open'}));
 }
 function setupWorldConnections(){
  if(!api.worldConnections||!api.traversal)return;
  const panel=document.createElement('details');panel.id='meConnectivityPanel';panel.className='meRegionPanel';
  panel.innerHTML='<summary>World connectivity</summary><small>Inspect directed crossings, authored doors, secret entrances and return points. Uses current adventure gates and static geometry.</small><div class="meRegionActions"><button id="meConnectivityArea">Scan current area</button><button id="meConnectivityAll">Scan world</button><button id="meConnectivityExport" disabled>Export</button></div><small id="meConnectivityStatus" role="status">No scan yet.</small><div id="meConnectivityResults" style="max-height:320px;overflow:auto"></div>';
  el('meSidebar').insertBefore(panel,el('meSidebar').querySelector('.meLayerPanel'));
  let report=null;
  const scan=all=>{try{
   const connections=api.worldConnections().filter(c=>all||area===WORLD||c.from.area===area||c.to.area===area);
   const swim=!!el('meRouteSwim')?.checked,model=worldRouteGraph(id=>api.traversal(id,swim),connections,api.tileTypes),results=checkWorldConnections(model,connections);
   report={version:1,revision,swim,connections:results};
   const list=el('meConnectivityResults');list.replaceChildren();const count=v=>results.filter(r=>r.status===v).length;
   el('meConnectivityStatus').textContent=results.length+' directed links · '+count('Open')+' open · '+count('Story gated')+' story gated · '+count('Blocked')+' blocked.';
   for(const r of results.sort((a,b)=>Number(b.status==='Blocked')-Number(a.status==='Blocked')||Number(b.status==='Story gated')-Number(a.status==='Story gated'))){
    const button=document.createElement('button');button.type='button';button.style.cssText='display:block;width:100%;text-align:left;white-space:normal;margin:3px 0';
    button.textContent=r.status+' · '+areaLabel(r.from.area)+' → '+areaLabel(r.to.area)+' · '+r.usable+'/'+r.total+' crossing tiles'+(r.gate?' · '+r.gate:'');
    button.onclick=()=>{if(report.revision!==revision||report.swim!==!!el('meRouteSwim')?.checked){el('meConnectivityStatus').textContent='Map or traversal mode changed; rescan.';return}navigate(r.from.area,r.from.x+.5,r.from.y+.5,32);status(r.status+' — '+r.label)};list.append(button);
   }
   el('meConnectivityExport').disabled=false;
  }catch(e){report=null;el('meConnectivityResults').replaceChildren();el('meConnectivityExport').disabled=true;el('meConnectivityStatus').textContent='Scan failed: '+e.message}};
  el('meConnectivityArea').onclick=()=>scan(false);el('meConnectivityAll').onclick=()=>scan(true);
  el('meConnectivityExport').onclick=()=>{if(!report||report.revision!==revision||report.swim!==!!el('meRouteSwim')?.checked){el('meConnectivityStatus').textContent='Map or traversal mode changed; rescan.';return}const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='critters-world-connectivity.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
 }

 let routeStart=null,routeEnd=null,routeResult=null,routePick='start';
 function syncRoutePanel(){
  if(!el('meRoutePanel'))return;
  const label=p=>p?areaLabel(p.area)+' ('+p.x+', '+p.y+')':'Not selected';
  el('meRoutePoints').textContent='Start: '+label(routeStart)+' · Destination: '+label(routeEnd);
  el('meRouteRun').disabled=!routeStart||!routeEnd;
  el('meRouteReverse').disabled=!routeStart||!routeEnd;
  if(routeResult&&routeResult.revision!==revision){routeResult=null;el('meRouteStatus').textContent='Map changed. Run the route check again.';dirty=true}
 }
 function selectRoutePoint(x,y){
  const q=strokeTarget(area,x,y);if(!q)return status('Choose a tile inside a map section.');
  if(routePick==='start')routeStart=q;else routeEnd=q;
  routeResult=null;el('meRouteStatus').textContent='Endpoints updated. Run the route check.';
  selectTool('pan');syncRoutePanel();dirty=true;
 }
 function runMapRoute(){
  if(!routeStart||!routeEnd)return;
  try{
   const swim=el('meRouteSwim').checked,world=!!api.worldConnections,result=world?shortestWorldRoute(worldRouteGraph(id=>api.traversal(id,swim),api.worldConnections(),api.tileTypes,el('meRouteGates').checked),routeStart,routeEnd):shortestMapRoute(api.traversal(routeStart.area,swim),routeStart,routeEnd);
   routeResult={...result,area:routeStart.area,revision};
   el('meRouteStatus').textContent=result.path?'Route found: '+(result.path.length-1)+' steps / transitions · '+new Set(result.path.map(p=>p.area||routeStart.area)).size+' area(s). '+(swim?'Swimming permitted.':'Land traversal only.'):(result.reason+' '+(result.visited!==undefined?result.visited+' tiles reached.':''));
   dirty=true;
  }catch(e){routeResult=null;el('meRouteStatus').textContent='Route check failed: '+e.message;dirty=true}
 }
 function setupMapRoute(){
  if(!api.traversal)return;
  const panel=document.createElement('details');panel.className='meRegionPanel';panel.id='meRoutePanel';
  panel.innerHTML='<summary>Traversal route checker</summary><small>Pick two tiles in any map sections, then test a route without moving the player or changing the map.</small><div class="meRegionActions"><button id="meRouteStart">Pick start</button><button id="meRouteEnd">Pick destination</button></div><small id="meRoutePoints"></small><label><input id="meRouteSwim" type="checkbox"> Assume Saddle + Water-type party member</label><label><input id="meRouteGates" type="checkbox"> Ignore explicit story gates (planning preview)</label><div class="meRegionActions"><button id="meRouteRun">Check route</button><button id="meRouteReverse">Reverse endpoints</button><button id="meRouteClear">Clear</button></div><small id="meRouteStatus" role="status">Choose endpoints.</small><small>Supports authored crossings and room transitions. NPCs, puzzle state, interactive placed doors and ice sliding may affect actual travel. Ignoring explicit gates does not change puzzle terrain.</small>';
  el('meSidebar').insertBefore(panel,el('meSidebar').querySelector('.meLayerPanel'));
  for(const [id,which] of [['meRouteStart','start'],['meRouteEnd','end']])el(id).onclick=()=>{routePick=which;selectTool('route');status('Click the '+which+' tile on the map.')};
  el('meRouteRun').onclick=runMapRoute;el('meRouteReverse').onclick=()=>{[routeStart,routeEnd]=[routeEnd,routeStart];runMapRoute();syncRoutePanel();dirty=true};
  el('meRouteSwim').onchange=el('meRouteGates').onchange=()=>{routeResult=null;el('meRouteStatus').textContent='Traversal mode changed. Run the route check.';dirty=true};
  el('meRouteClear').onclick=()=>{routeStart=null;routeEnd=null;routeResult=null;if(tool==='route')selectTool('pan');el('meRouteStatus').textContent='Choose endpoints.';syncRoutePanel();dirty=true};
  syncRoutePanel();
 }
 function drawRouteOverlay(){
  if(!el('meRoutePanel'))return;const z=camera.z;
  const point=p=>{if(!p||(area!==WORLD&&area!==p.area)||(area===WORLD&&!api.isOutdoor(p.area)))return null;const o=area===WORLD?api.origin(p.area):{x:0,y:0};return [(p.x+o.x+.5-camera.x)*z,(p.y+o.y+.5-camera.y)*z]};
  ctx.save();const path=routeResult?.revision===revision?routeResult.path:null;
  if(path?.length){const points=path.map(p=>point({...p,area:p.area||routeResult.area}));if(points.some(Boolean)){ctx.beginPath();for(let i=0;i<points.length;i++){if(!points[i])continue;const [x,y]=points[i];if(i===0||!points[i-1]||(path[i].area||routeResult.area)!==(path[i-1].area||routeResult.area))ctx.moveTo(x,y);else ctx.lineTo(x,y)}ctx.lineWidth=Math.max(2,Math.min(6,z*.18));ctx.strokeStyle='#152c26';ctx.stroke();ctx.lineWidth=Math.max(1,Math.min(4,z*.12));ctx.strokeStyle='#a5ffb7';ctx.stroke()}}
  for(const [p,color,label] of [[routeStart,'#83eac0','S'],[routeEnd,'#ffd788','D']]){const xy=point(p);if(!xy)continue;const [x,y]=xy,r=Math.max(4,Math.min(12,z*.35));ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#173129';ctx.lineWidth=2;ctx.stroke();if(z>=12){ctx.fillStyle='#173129';ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,x,y)}}
  ctx.restore();
 }

 // Phase 20: retain the live editor DOM and camera while the game runs a
 // disposable copy of the adventure. No map edit is made by selecting a spawn.
 let playtestPoint=null,playtestSuspended=false;
 function syncPlaytest(){
  if(!el('mePlaytestPanel'))return;
  el('mePlaytestPoint').textContent=playtestPoint?'Spawn: '+areaLabel(playtestPoint.area)+' ('+playtestPoint.x+', '+playtestPoint.y+')':'Pick a spawn tile on the map.';
  el('mePlaytestStart').disabled=!playtestPoint;
 }
 function pickPlaytestPoint(x,y){
  const p=strokeTarget(area,x,y);if(!p)return status('Choose a spawn within a map section.');
  playtestPoint=p;selectTool('pan');syncPlaytest();dirty=true;status('Spawn selected. Start playtest when ready.');
 }
 function startPlaytest(){
  if(!active||!playtestPoint||playtestSuspended||!api.playtest)return;
  if(!persist())return status('Export your map edits before playtesting; local storage is unavailable.');
  cancelStroke();cancelRegionDrag();cancelTransfer();dismissContext();pointers.clear();drag=null;spacePan=false;
  const result=api.playtest(playtestPoint,{swim:el('mePlaytestSwim').checked,heal:el('mePlaytestHeal').checked});
  if(!result?.ok){dirty=true;status(result?.reason||'Unable to start playtest.');return}
  playtestSuspended=true;active=false;root.remove();
 }
 function resumePlaytest(){
  if(!playtestSuspended||!root)return false;
  playtestSuspended=false;active=true;document.body.append(root);pointers.clear();drag=null;spacePan=false;hoverPoint=null;
  overviewCache=null;overviewSignature='';regionCache=null;routeResult=null;dirty=true;resize();sync();canvas.focus({preventScroll:true});
  status('Playtest ended. Adventure changes discarded; map edits retained.');return true;
 }
 function setupPlaytest(){
  if(!api.playtest)return;
  const panel=document.createElement('details');panel.id='mePlaytestPanel';panel.className='meRegionPanel';
  panel.innerHTML='<summary>Integrated playtest</summary><small>Test the actual game from a chosen tile. Your current adventure is copied into memory; captures, battles, inventory, story progress and travel during testing will be discarded.</small><button id="mePlaytestPick" type="button">Pick spawn tile</button><small id="mePlaytestPoint"></small><label><input id="mePlaytestHeal" type="checkbox" checked> Heal existing party for this test</label><label><input id="mePlaytestSwim" type="checkbox"> Loan a Saddle and Water-type Critter if needed</label><small>Story gates initially use your adventure progression. During a test, use Tools or F8 to adjust time, weather, badges, supplies, levels and encounters. Return to editor or F9 discards the test.</small><button id="mePlaytestStart" type="button">Start playtest</button>';
  el('meSidebar').insertBefore(panel,el('meSidebar').querySelector('.meLayerPanel'));
  el('mePlaytestPick').onclick=()=>{selectTool('playtest');status('Click an unoccupied spawn tile.')};
  el('mePlaytestStart').onclick=startPlaytest;
  const quick=document.createElement('button');quick.type='button';quick.textContent='Playtest';quick.onclick=()=>{panel.open=true;panel.scrollIntoView({block:'nearest'});selectTool('playtest');status('Click a spawn tile, then Start playtest.')};root.querySelector('.meHeader').insertBefore(quick,el('meExit'));
  syncPlaytest();
 }
 function drawPlaytestPoint(){
  const p=playtestPoint;if(!p||area!==WORLD&&area!==p.area||area===WORLD&&!api.isOutdoor(p.area))return;
  const o=area===WORLD?api.origin(p.area):{x:0,y:0},z=camera.z,x=(o.x+p.x+.5-camera.x)*z,y=(o.y+p.y+.5-camera.y)*z,r=Math.max(5,Math.min(14,z*.4));
  ctx.save();ctx.fillStyle='#eac975';ctx.strokeStyle='#1c3029';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#1c3029';ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('P',x,y);ctx.restore();
 }
 function drawRegionOverlay(){
  drawSceneryOverlay();drawTransferOverlay();drawElevationPreview();drawAreaPreview();
  const r=regionDrag?regionBounds(regionDrag.start,regionDrag.end):region;if(!r||r.view!==area)return;
  const z=camera.z,{w,h}=regionSize(r),px=(r.x0-camera.x)*z,py=(r.y0-camera.y)*z,oversize=w*h>REGION_LIMIT;
  ctx.save();ctx.fillStyle=oversize?'#fa6d6833':'#65bfff28';ctx.fillRect(px,py,w*z,h*z);ctx.strokeStyle=oversize?'#ff9a91':'#9bdcff';ctx.lineWidth=2;ctx.setLineDash([6,4]);ctx.strokeRect(px+.5,py+.5,w*z,h*z);ctx.setLineDash([]);
  if(!regionDrag&&z>=8){const contents=regionContents();if(contents&&scopeAllows('objects')){ctx.strokeStyle='#e1d68a';ctx.lineWidth=1.5;for(const o of contents.objects){const x=(o.viewX-camera.x)*z,y=(o.viewY-camera.y)*z;if(x+o.w*z<0||y+o.h*z<0||x>canvas.width||y>canvas.height)continue;ctx.strokeRect(x+1,y+1,Math.max(0,o.w*z-2),Math.max(0,o.h*z-2))}}}
  ctx.font='bold 12px system-ui';const label=w+' × '+h+(oversize?' · too large':'');const lx=Math.max(3,Math.min(canvas.width-ctx.measureText(label).width-12,px)),ly=Math.max(5,Math.min(canvas.height-24,py-23));ctx.fillStyle='#172822ed';ctx.fillRect(lx,ly,ctx.measureText(label).width+10,20);ctx.fillStyle='#ffffff';ctx.fillText(label,lx+5,ly+14);ctx.restore();
 }
 function drawPlacementPreview(){
  if(tool==='region'||tool==='linear'||!desktopMode||!hoverPoint||stroke||drag?.moved||spacePan||contextCell||tool==='pan')return;
  const c=cell(hoverPoint),z=camera.z,target=area===WORLD?api.resolve(c.x,c.y):{area,x:c.x,y:c.y};
  const pixel=(x,y)=>[(x-camera.x)*z,(y-camera.y)*z];
  const paint=(x,y,w,h,valid,art=null)=>{const [px,py]=pixel(x,y);ctx.save();ctx.globalAlpha=.55;
   if(art&&valid){
    if(previewArtPath!==art){previewArtPath=art;previewArt=new Image();previewArt.onload=()=>{dirty=true};previewArt.src=art}
    if(previewArt?.complete&&previewArt.naturalWidth){ctx.imageSmoothingEnabled=false;ctx.drawImage(previewArt,px,py,w*z,h*z)}
   }
   ctx.fillStyle=valid?'#75e6a4':'#fa6d68';ctx.globalAlpha=.22;ctx.fillRect(px,py,w*z,h*z);ctx.globalAlpha=.95;ctx.strokeStyle=valid?'#a7ffd0':'#ff9a91';ctx.lineWidth=1.5;ctx.strokeRect(px+.5,py+.5,Math.max(0,w*z-1),Math.max(0,h*z-1));ctx.restore()};
  const valid=(x,y,w,h,solid)=>{if(!target)return false;const b=api.size(target.area);return x>=0&&y>=0&&x+w<=b.w&&y+h<=b.h&&(!solid||!api.protected(target.area,x,y,w,h))};
  const hoverSnapshots=new Map(),hoverTile=q=>{if(!hoverSnapshots.has(q.area))hoverSnapshots.set(q.area,api.snapshot(q.area));return hoverSnapshots.get(q.area).tiles[q.y]?.[q.x]};
  if(tool==='place'&&(selected?.kind==='tile'||el('mePaintMode').value==='erase')){
   const r=['rect','bucket'].includes(brushShape())?0:brushRadius();
   for(const [dx,dy] of brushOffsets(r,brushShape()==='circle')){const q=strokeTarget(area,c.x+dx,c.y+dy);paint(c.x+dx,c.y+dy,1,1,!!q&&!api.protected(q.area,q.x,q.y,1,1)&&editableTile(hoverTile(q),el('mePaintMode').value==='erase'?api.floorTile(q.area):selected?.value),el('mePaintMode').value==='erase'?null:selected?.art)}
  }else if(tool==='place'&&selected?.kind==='art'){
   const {w,h}=placementSize(),r=brushShape()==='rect'?0:brushRadius();
   for(const [dx,dy] of brushOffsets(r,brushShape()==='circle')){const q=strokeTarget(area,c.x+dx,c.y+dy),b=q&&api.size(q.area);paint(c.x+dx,c.y+dy,w,h,!!q&&q.x+w<=b.w&&q.y+h<=b.h&&!api.protected(q.area,q.x,q.y,w,h)&&editableObject({type:placeType,animation:selected.animation}),r===0?selected.art:null)}
  }else if(tool==='move'&&moveFrom){
   paint(c.x,c.y,moveFrom.w,moveFrom.h,target?.area===moveFrom.area&&valid(target.x,target.y,moveFrom.w,moveFrom.h,moveFrom.kind==='tile'||moveFrom.solid!==false),moveFrom.art);
  }else{
   // Neutral cursor for target-selection tools; their actual validation happens on click.
   const [px,py]=pixel(c.x,c.y);ctx.strokeStyle='#fce16d';ctx.lineWidth=1.5;ctx.strokeRect(px+.5,py+.5,Math.max(0,z-1),Math.max(0,z-1));
  }
 }
 function drawOverlay(){
  ctx.save();const z=camera.z;
  if(el('meGrid').checked&&z>=10){ctx.strokeStyle='#ffffff30';ctx.lineWidth=1;ctx.beginPath();
   for(let x=(Math.ceil(camera.x)-camera.x)*z;x<canvas.width;x+=z){ctx.moveTo(x,0);ctx.lineTo(x,canvas.height)}
   for(let y=(Math.ceil(camera.y)-camera.y)*z;y<canvas.height;y+=z){ctx.moveTo(0,y);ctx.lineTo(canvas.width,y)}ctx.stroke()}
  if(moveFrom){const o=area===WORLD?api.origin(moveFrom.area):{x:0,y:0};ctx.strokeStyle='#fce16d';ctx.lineWidth=3;ctx.strokeRect((o.x+moveFrom.x-camera.x)*z,(o.y+moveFrom.y-camera.y)*z,moveFrom.w*z,moveFrom.h*z)}
  if(stroke){const z=camera.z;ctx.save();ctx.globalAlpha=.48;for(const p of stroke.points.values()){const px=(p.x-camera.x)*z,py=(p.y-camera.y)*z;if(px+p.w*z<0||py+p.h*z<0||px>canvas.width||py>canvas.height)continue;ctx.fillStyle=stroke.art?'#79e9b1':api.tileColor(p.value)||'#79e9b1';ctx.fillRect(px,py,p.w*z,p.h*z);if(z>=8){ctx.strokeStyle='#a7ffd0';ctx.lineWidth=1;ctx.strokeRect(px+.5,py+.5,Math.max(0,p.w*z-1),Math.max(0,p.h*z-1))}}ctx.restore()}else drawPlacementPreview();drawRegionOverlay();drawLinearOverlay();drawRouteOverlay();drawPlaytestPoint();ctx.restore();
 }
 function tick(now){if(!active||!root)return;if(!el('meBrowser').hidden){if(now-lastPreview>=70){lastPreview=now;for(const p of previewImages){const a=p.a,step=Math.floor(now/a.ms),i=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?0:a.kind==='door'||a.kind==='open'?[0,0,1,2,3,3,2,1][step%8]:step%a.frames.length;if(i!==p.index){p.index=i;p.img.src=a.frames[i]}}}if(!desktopMode)return}resize();if(!dirty&&now-lastDraw<(camera.z>=8?48:140))return;lastDraw=now;dirty=false;
  try{api.render(area,canvas,camera);drawOverlay()}catch(e){status('Preview unavailable: '+e.message);console.warn('Map preview',e);dirty=false}
  tickOverview(now);
 }
 function enter(){
  if(active||playtestSuspended||!api.canEnter())return false;
  session=api.begin();if(!session)return false;navBack=[];navForward=[];overviewCache=null;overviewSignature='';overviewLast=-Infinity;overviewDrag=null;navFilter='';active=true;area=api.isOutdoor(session.area)?WORLD:session.area;camera={x:0,y:0,z:32};tool='pan';selected=null;moveFrom=null;category='All';page=0;filter='';placeType='decoration';variantItems=[];cancelStroke();cancelRegionDrag();cancelTransfer();clipboard=null;region=null;regionCache=null;pointers.clear();drag=null;
  try{buildUI();el('meArea').value=area;resize();const o=area===WORLD?api.origin(session.area):{x:0,y:0};camera.x=o.x+session.x+.5-canvas.width/camera.z/2;camera.y=o.y+session.y+.5-canvas.height/camera.z/2;clampCamera();renderLibrary();sync();canvas.focus({preventScroll:true});status(loadError||(desktopMode?'Edits save locally. Middle mouse or Space+drag to pan; right-click for actions. Shortcuts in toolbar.':'Edits save locally. Drag to pan, pinch/scroll to zoom.'));dirty=true;return true}catch(e){exit();console.error(e);return false}
 }
 function exit(){if(!active)return;playtestPoint=null;routeStart=null;routeEnd=null;routeResult=null;animationTarget=null;placementAnimationRule=null;cancelElevation();cancelLinear();cancelScenery();sceneryImages.clear();cancelStroke();cancelRegionDrag();cancelTransfer();clipboard=null;region=null;regionCache=null;persist();active=false;overviewCache=null;overviewDrag=null;inputCleanup?.();desktopCleanup?.();root?.remove();root=null;canvas=null;ctx=null;previewImages=[];pointers.clear();drag=null;moveFrom=null;api.end(session);session=null}
 return apiEditor;
};
