'use strict';
const el=id=>document.getElementById(id),canvas=el('map'),ctx=canvas.getContext('2d');
const colors={"concrete":"#b5b6ab","asphalt":"#777b77","asphalt-marked":"#777b77","sidewalk":"#c6c0ad","brick":"#b48066","cobblestone":"#96978b","gravel":"#aea28b","dirt":"#a9835c","sandstone-paving":"#d2b88d","grass-pavers":"#8ca16d",grass:'#83a66c',forest:'#426845',water:'#4b8ba7',beach:'#d1bc83',mountain:'#827c76',rock:'#77766b',volcanic:'#8a6055',desert:'#c8aa72',snow:'#dde6e8',rice:'#a5b365',swamp:'#667d69',path:'#c6ad81',road:'#b6aa92',plaza:'#c5c3ae',bridge:'#a68b61',yard:'#92ac71',wood:'#b28a65',stone:'#a7a39a',wall:'#4b5553',door:'#d1a071',floor:'#9b998b',sand:'#d7c18c',cavefloor:'#847c6f',cavewall:'#4e4b4b'};
const cam={x:0,y:0,z:1};let editingControls,advancedControls,chestControls;let api,meta,overview,proof,drag,queued=false,animation=!matchMedia('(prefers-reduced-motion: reduce)').matches,night=false,entries=[],page=0,selected=null,previews=[],visibleEntries=[],lastView=0,lastPreview=0,renderError=null;
const baseFrame=document.createElement('canvas');let baseKey='',baseAt=-Infinity,terrainCache=null,minimapKey='',selectedPaint=null,searchTimer=null;const searchIndex=new Map();
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n)),PAGE=24;
function resize(){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;const oldW=canvas.width,oldH=canvas.height,newW=Math.max(1,Math.min(4096,Math.round(r.width))),newH=Math.max(1,Math.min(2160,Math.round(r.height)));if(oldW===newW&&oldH===newH)return;const x=cam.x+oldW/(2*cam.z),y=cam.y+oldH/(2*cam.z),wasFit=meta&&cam.z<=Math.min(oldW/meta.width,oldH/meta.height)*1.001;canvas.width=newW;canvas.height=newH;if(meta){if(wasFit){fit();return}cam.z=clamp(cam.z,minZoom(),64);cam.x=x-newW/(2*cam.z);cam.y=y-newH/(2*cam.z);limit();schedule()}}
function minZoom(){return Math.min(canvas.width/meta.width,canvas.height/meta.height)}
function limit(){cam.x=clamp(cam.x,Math.min(0,(meta.width-canvas.width/cam.z)/2),Math.max(0,meta.width-canvas.width/cam.z));cam.y=clamp(cam.y,Math.min(0,(meta.height-canvas.height/cam.z)/2),Math.max(0,meta.height-canvas.height/cam.z))}
function fit(){if(!meta)return;cam.z=minZoom();cam.x=(meta.width-canvas.width/cam.z)/2;cam.y=(meta.height-canvas.height/cam.z)/2;schedule()}
function schedule(){if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;try{draw()}catch(e){renderError=e.message;el('status').textContent='Render error: '+e.message}})}}
function nativeMode(){return cam.z>=12&&canvas.width*canvas.height/(cam.z*cam.z)<=18000}
function draw(){
 if(!api)return;
 const native=nativeMode();ctx.fillStyle='#142c34';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.imageSmoothingEnabled=false;
 const x=Math.max(0,Math.floor(cam.x)),y=Math.max(0,Math.floor(cam.y)),w=Math.min(meta.width-x,Math.ceil(canvas.width/cam.z)+2),h=Math.min(meta.height-y,Math.ceil(canvas.height/cam.z)+2);
 if(native){
  const layers={scenery:el('showScenery').checked,buildings:el('showBuildings').checked,props:el('showProps').checked,actors:el('showActors').checked},now=performance.now(),key=JSON.stringify([cam.x,cam.y,cam.z,canvas.width,canvas.height,animation,night,layers,api.renderRevision?.()]);
  if(baseKey!==key||now-baseAt>=(animation?240:1200)){if(baseFrame.width!==canvas.width)baseFrame.width=canvas.width;if(baseFrame.height!==canvas.height)baseFrame.height=canvas.height;api.renderViewport(baseFrame,cam,{still:!animation,night,layers});baseKey=key;baseAt=performance.now();}ctx.drawImage(baseFrame,0,0);renderError=null;el('mode').textContent='Native game artwork';canvas.dataset.renderMode='native';
 }else if(cam.z<.7){
  ctx.drawImage(overview,-cam.x*cam.z,-cam.y*cam.z,meta.width*cam.z,meta.height*cam.z);
  el('mode').textContent='Regional overview';canvas.dataset.renderMode='overview';
 }else{
  if(w>0&&h>0){let step=1;while(Math.ceil(w/step)*Math.ceil(h/step)>45000)step++;const k=[x,y,w,h,step,api.renderRevision?.()].join(',');if(terrainCache?.key!==k)terrainCache={key:k,tiles:api.sampleWindow(x,y,w,h,step)};const tiles=terrainCache.tiles;let i=0;
   for(let yy=y;yy<y+h;yy+=step)for(let xx=x;xx<x+w;xx+=step){ctx.fillStyle=colors[tiles[i++]]||'#4b5952';ctx.fillRect(Math.floor((xx-cam.x)*cam.z),Math.floor((yy-cam.y)*cam.z),Math.ceil(step*cam.z),Math.ceil(step*cam.z))}
  }el('mode').textContent='Terrain overview';canvas.dataset.renderMode='terrain';
 }
 if(!native&&el('chartBounds').checked){ctx.strokeStyle='#ecdf9c';ctx.lineWidth=1;for(const c of meta.charts)ctx.strokeRect((c.x-cam.x)*cam.z,(c.y-cam.y)*cam.z,c.w*cam.z,c.h*cam.z)}
 if(native&&el('collision').checked&&w>0&&h>0&&w*h<=18000){const cells=api.collisionWindow(x,y,w,h);let i=0;ctx.fillStyle='#df4b4b55';for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)if(cells[i++])ctx.fillRect((xx-cam.x)*cam.z,(yy-cam.y)*cam.z,cam.z,cam.z);if(api.collisionEdgesWindow){ctx.strokeStyle='#ff9d45';ctx.lineWidth=Math.max(2,cam.z*.13);ctx.beginPath();for(const [xx,yy,dx,dy] of api.collisionEdgesWindow(x,y,w,h)){const px=(xx+dx-cam.x)*cam.z,py=(yy+dy-cam.y)*cam.z;ctx.moveTo(px,py);ctx.lineTo(px+(dy?cam.z:0),py+(dx?cam.z:0));}ctx.stroke();}}
 if(cam.z>=8&&el('grid').checked){ctx.strokeStyle='#e9efdc44';ctx.lineWidth=1;ctx.beginPath();for(let xx=x;xx<=x+w;xx++){const px=Math.round((xx-cam.x)*cam.z)+.5;ctx.moveTo(px,0);ctx.lineTo(px,canvas.height)}for(let yy=y;yy<=y+h;yy++){const py=Math.round((yy-cam.y)*cam.z)+.5;ctx.moveTo(0,py);ctx.lineTo(canvas.width,py)}ctx.stroke()}
 editingControls?.draw();advancedControls?.draw();chestControls?.draw();
 canvas.dataset.frames=String(Number(canvas.dataset.frames||0)+1);el('status').textContent=(proof?.hosted?'Browser draft':'Local draft')+' · Build 16.7 · '+cam.z.toFixed(1)+' px/tile'+(native?' · editing ready':' · overview');lastView=performance.now();drawMinimap();refreshViewStatus();
}
function drawMinimap(){const m=el('minimap'),k=[cam.x,cam.y,cam.z,canvas.width,canvas.height,m.width,m.height].join(',');if(k===minimapKey)return;minimapKey=k;const g=m.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(overview,0,0,m.width,m.height);g.strokeStyle='#fff5b0';g.lineWidth=2;g.strokeRect(cam.x/meta.width*m.width,cam.y/meta.height*m.height,Math.max(3,canvas.width/cam.z/meta.width*m.width),Math.max(3,canvas.height/cam.z/meta.height*m.height))}
function zoom(factor,x=canvas.width/2,y=canvas.height/2){if(!meta)return;const wx=cam.x+x/cam.z,wy=cam.y+y/cam.z;cam.z=clamp(cam.z*factor,minZoom(),64);cam.x=wx-x/cam.z;cam.y=wy-y/cam.z;limit();schedule()}
function point(e){const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height}}
canvas.addEventListener('wheel',e=>{if(!meta)return;e.preventDefault();const p=point(e);zoom(Math.exp(-e.deltaY*.0015),p.x,p.y)},{passive:false});
canvas.addEventListener('pointerdown',e=>{if(!meta||![0,1].includes(e.button))return;e.preventDefault();canvas.focus();canvas.setPointerCapture(e.pointerId);const p=point(e);drag={x:p.x,y:p.y,cx:cam.x,cy:cam.y,moved:false,id:e.pointerId,button:e.button}});
canvas.addEventListener('pointermove',e=>{if(!meta)return;const p=point(e);el('coordinates').textContent=Math.floor(cam.x+p.x/cam.z)+', '+Math.floor(cam.y+p.y/cam.z);},{capture:true});
canvas.addEventListener('pointermove',e=>{if(!meta)return;const p=point(e);if(!drag||e.pointerId!==drag.id)return;const dx=p.x-drag.x,dy=p.y-drag.y;drag.moved ||= Math.hypot(dx,dy)>3;cam.x=drag.cx-dx/cam.z;cam.y=drag.cy-dy/cam.z;limit();schedule()});
canvas.addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.id)return;if(!drag.moved&&drag.button===0){const p=point(e),x=Math.floor(cam.x+p.x/cam.z),y=Math.floor(cam.y+p.y/cam.z);const s=api.sample(x,y);el('tileSummary').textContent='Tile '+x+', '+y+' · '+(typeof s?.tile==='string'?s.tile:s?.tile?.overlay||s?.tile?.terrain||'outside map');el('tile').textContent=JSON.stringify({world:{x,y},sample:s},null,2)}drag=null});
canvas.addEventListener('pointercancel',()=>drag=null);
canvas.addEventListener('contextmenu',e=>e.preventDefault());
function centerWorld(x,y,z=cam.z){if(!meta)return;cam.z=clamp(z,minZoom(),64);cam.x=x-canvas.width/cam.z/2;cam.y=y-canvas.height/cam.z/2;limit();schedule()}
function minimapJump(e){if(!meta)return;const r=el('minimap').getBoundingClientRect();centerWorld(clamp((e.clientX-r.left)/r.width,0,1)*meta.width,clamp((e.clientY-r.top)/r.height,0,1)*meta.height)}
el('minimap').addEventListener('pointerdown',e=>{if(e.button!==0)return;el('minimap').setPointerCapture(e.pointerId);minimapJump(e)});
el('minimap').addEventListener('pointermove',e=>{if(el('minimap').hasPointerCapture(e.pointerId))minimapJump(e)});
el('minimap').addEventListener('wheel',e=>{if(!meta)return;e.preventDefault();minimapJump(e);zoom(Math.exp(-e.deltaY*.0015));},{passive:false});
el('fit').onclick=fit;
 const workspace=el('workspace'),layoutKey='critters-editor-desktop-layout-v1',bookmarkKey='critters-editor-view-bookmarks-v1';
 const defaults={left:250,right:300,library:true,inspector:true,compact:false};let layout={...defaults},focused=false,bookmarks=[];
 try{const p=JSON.parse(localStorage.getItem(layoutKey)||'{}');for(const k of ['left','right'])if(Number.isFinite(p[k]))layout[k]=clamp(p[k],180,520);for(const k of ['library','inspector','compact'])if(typeof p[k]==='boolean')layout[k]=p[k]}catch(e){}
 try{const b=JSON.parse(localStorage.getItem(bookmarkKey)||'[]');if(Array.isArray(b))bookmarks=b.filter(v=>v&&typeof v.name==='string'&&v.name.length<=80&&[v.x,v.y,v.z].every(Number.isFinite)&&v.z>0).slice(0,80)}catch(e){}
 function saveLayout(){try{localStorage.setItem(layoutKey,JSON.stringify(layout))}catch(e){}}
 function applyLayout(persist=false){
  const max=Math.max(180,Math.floor((workspace.clientWidth-260)/2)),both=layout.library&&layout.inspector;
  workspace.style.setProperty('--library-width',clamp(layout.left,180,both?Math.min(520,max):520)+'px');workspace.style.setProperty('--inspector-width',clamp(layout.right,180,both?Math.min(520,max):520)+'px');
  workspace.classList.toggle('focus',focused);workspace.classList.toggle('hide-library',!layout.library);workspace.classList.toggle('hide-inspector',!layout.inspector);workspace.classList.toggle('compact-tools',layout.compact);
  for(const [id,on] of [['toggleLibrary',!focused&&layout.library],['toggleInspector',!focused&&layout.inspector],['compactTools',layout.compact],['focusMap',focused]])el(id).setAttribute('aria-pressed',String(on));
  el('focusMap').textContent=focused?'Show panels':'Focus map';el('librarySplit').setAttribute('aria-valuenow',String(Math.round(layout.left)));el('inspectorSplit').setAttribute('aria-valuenow',String(Math.round(layout.right)));
  if(persist)saveLayout();schedule();
 }
 function togglePanel(side){if(focused){focused=false;layout[side]=true}else layout[side]=!layout[side];applyLayout(true)}
 function showPanel(side){focused=false;layout[side]=true;applyLayout(true)}
 el('focusMap').onclick=()=>{focused=!focused;applyLayout()};
 el('toggleLibrary').onclick=()=>togglePanel('library');el('toggleInspector').onclick=()=>togglePanel('inspector');
 el('compactTools').onclick=()=>{layout.compact=!layout.compact;applyLayout(true)};
 el('resetLayout').onclick=()=>{layout={...defaults};focused=false;applyLayout(true)};
 for(const [id,side,sign] of [['librarySplit','left',1],['inspectorSplit','right',-1]]){
  const handle=el(id);let resizeDrag=null;
  handle.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();const pane=side==='left'?workspace.querySelector('.library'):el('inspector');resizeDrag={x:e.clientX,width:pane.getBoundingClientRect().width,id:e.pointerId};handle.setPointerCapture(e.pointerId);workspace.classList.add('resizing')});
  handle.addEventListener('pointermove',e=>{if(!resizeDrag||e.pointerId!==resizeDrag.id)return;layout[side]=clamp(resizeDrag.width+(e.clientX-resizeDrag.x)*sign,180,520);applyLayout()});
  const end=()=>{if(!resizeDrag)return;resizeDrag=null;workspace.classList.remove('resizing');saveLayout()};handle.addEventListener('pointerup',end);handle.addEventListener('pointercancel',end);handle.addEventListener('lostpointercapture',end);
  handle.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();layout[side]=e.key==='Home'?180:e.key==='End'?520:clamp(layout[side]+(e.key==='ArrowRight'?1:-1)*sign*16,180,520);applyLayout(true)});
 }
 window.addEventListener('resize',()=>applyLayout());
 applyLayout();
 function refreshBookmarks(){const list=el('viewBookmarks'),old=list.value;list.replaceChildren(new Option('Choose saved view',''));bookmarks.forEach((b,i)=>list.append(new Option(b.name,String(i))));list.value=old;el('viewBookmarkGo').disabled=el('viewBookmarkDelete').disabled=!meta||list.value==='';}
 function storeBookmarks(){try{localStorage.setItem(bookmarkKey,JSON.stringify(bookmarks))}catch(e){el('navStatus').textContent='Browser storage unavailable; views are session-only.'}}
 function refreshViewStatus(){if(!meta)return;const x=cam.x+canvas.width/(2*cam.z),y=cam.y+canvas.height/(2*cam.z);el('viewCenter').textContent=Math.round(x)+', '+Math.round(y);const slide=el('viewZoom');if(document.activeElement!==slide)slide.value=String(Math.round(1000*Math.log(cam.z/minZoom())/Math.log(64/minZoom())));el('viewZoomValue').textContent=cam.z.toFixed(1)+' px/tile';}
 el('viewZoom').oninput=()=>{if(!meta)return;const target=minZoom()*Math.pow(64/minZoom(),Number(el('viewZoom').value)/1000);zoom(target/cam.z)};
 el('viewGo').onclick=()=>{if(!meta)return;const sx=el('viewX').value.trim(),sy=el('viewY').value.trim(),x=Number(sx),y=Number(sy);if(!sx||!sy||!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=meta.width||y>=meta.height){el('navStatus').textContent='Enter world tile coordinates within the map.';return}centerWorld(x+.5,y+.5,Math.max(20,cam.z,Math.sqrt(canvas.width*canvas.height/18000)+1));el('navStatus').textContent='Centered on tile '+x+', '+y;};
 for(const id of ['viewX','viewY'])el(id).addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();el('viewGo').click()}});
 el('viewUseCenter').onclick=()=>{if(!meta)return;el('viewX').value=Math.floor(clamp(cam.x+canvas.width/(2*cam.z),0,meta.width-1));el('viewY').value=Math.floor(clamp(cam.y+canvas.height/(2*cam.z),0,meta.height-1));};
 el('viewBookmarkSave').onclick=()=>{if(!meta)return;const name=el('viewBookmarkName').value.trim();if(!name){el('navStatus').textContent='Name this view first.';return}let i=bookmarks.findIndex(b=>b.name===name);if(i>=0&&!confirm('Replace saved view '+name+'?'))return;if(i<0&&bookmarks.length>=80){el('navStatus').textContent='Saved view limit reached (80).';return}const b={name,x:cam.x+canvas.width/(2*cam.z),y:cam.y+canvas.height/(2*cam.z),z:cam.z};if(i<0){i=bookmarks.length;bookmarks.push(b)}else bookmarks[i]=b;storeBookmarks();refreshBookmarks();el('viewBookmarks').value=String(i);refreshBookmarks();el('navStatus').textContent='View saved: '+name;};
 el('viewBookmarks').onchange=refreshBookmarks;
 el('viewBookmarkGo').onclick=()=>{const v=el('viewBookmarks').value,b=v===''?null:bookmarks[Number(v)];if(b&&meta){centerWorld(clamp(b.x,0,meta.width),clamp(b.y,0,meta.height),b.z);el('navStatus').textContent='Opened '+b.name}};
 el('viewBookmarkDelete').onclick=()=>{const v=el('viewBookmarks').value,b=v===''?null:bookmarks[Number(v)];if(!b||!confirm('Delete saved view '+b.name+'?'))return;bookmarks.splice(Number(v),1);el('viewBookmarks').value='';storeBookmarks();refreshBookmarks();};
 el('locationSearch').oninput=()=>filterLocations();
 function filterLocations(){if(!meta)return;const q=el('locationSearch').value.trim().toLowerCase(),list=el('locations'),old=list.value;list.replaceChildren(new Option('Entire world',''));for(const c of meta.charts)if((c.name+' '+c.id).toLowerCase().includes(q))list.append(new Option(c.name,c.id));if([...list.options].some(o=>o.value===old))list.value=old;else list.value='';}
 el('locationSearch').addEventListener('keydown',e=>{if(e.key==='Enter'&&el('locations').options.length===2){e.preventDefault();el('locations').selectedIndex=1;el('locations').onchange()}});
 refreshBookmarks();
 el('zoomEdit').onclick=()=>{if(!meta)return;const target=Math.min(64,Math.max(20,Math.sqrt(canvas.width*canvas.height/18000)+1));if(cam.z<target)zoom(target/cam.z)};
 for(const b of document.querySelectorAll('[data-panel]'))b.onclick=()=>{showPanel('inspector');const p=el(b.dataset.panel);if(p?.tagName==='DETAILS')p.open=true;p?.scrollIntoView({block:'start',behavior:'auto'})};
 el('openDrafts').onclick=()=>{showPanel('inspector');el('draftPanel').scrollIntoView({block:'start'})};
 el('importOpen').onclick=()=>el('draftImport').click();el('zoomIn').onclick=()=>zoom(1.5);el('zoomOut').onclick=()=>zoom(1/1.5);
el('locations').onchange=()=>{const c=meta.charts.find(c=>c.id===el('locations').value);if(!c)return fit();cam.z=Math.max(16,Math.min(40,canvas.width/(c.w+8),canvas.height/(c.h+8)));cam.x=c.x+c.w/2-canvas.width/cam.z/2;cam.y=c.y+c.h/2-canvas.height/cam.z/2;limit();schedule()};
for(const id of ['grid','chartBounds','collision','showScenery','showBuildings','showProps','showActors'])el(id).onchange=schedule;
function motionLabel(){el('animation').textContent=animation?'Motion on':'Motion paused';el('animation').setAttribute('aria-pressed',String(animation))}
motionLabel();el('animation').onclick=()=>{animation=!animation;motionLabel();paintAssets();schedule()};el('lighting').onclick=()=>{night=!night;el('lighting').textContent=night?'Night':'Day';el('lighting').setAttribute('aria-pressed',String(night));schedule()};
el('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch(e){el('status').textContent='Fullscreen unavailable'}};
document.addEventListener('fullscreenchange',()=>{el('fullscreen').setAttribute('aria-pressed',String(!!document.fullscreenElement));el('fullscreen').textContent=document.fullscreenElement?'Exit full screen':'Full screen'});
 document.addEventListener('keydown',e=>{if(!meta||e.defaultPrevented||/INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName)||e.target.isContentEditable||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('.interior-workspace:not([hidden])'))return;
 if(e.shiftKey&&['Digit1','Digit2','Digit3'].includes(e.code)){e.preventDefault();if(e.code==='Digit1')togglePanel('library');else if(e.code==='Digit2')togglePanel('inspector');else el('focusMap').click();return}
 if(e.key==='Home'){e.preventDefault();fit()}else if(e.key==='+'||e.key==='='){e.preventDefault();zoom(1.5)}else if(e.key==='-'){e.preventDefault();zoom(1/1.5)}else if(e.key==='/'&&!e.shiftKey){e.preventDefault();showPanel('library');el('assetSearch').focus()}else if(e.key==='['||e.key===']'){e.preventDefault();const b=el('brushSize');b.value=String(clamp((Number(b.value)||1)+(e.key===']'?1:-1),1,32));b.dispatchEvent(new Event('input'));schedule()}});
 el('shortcutHelp').onclick=()=>{const d=el('shortcutDialog');if(!d.open)d.showModal()};
 el('shortcutClose').onclick=()=>el('shortcutDialog').close();
 el('shortcutDialog').addEventListener('keydown',e=>e.stopPropagation());
el('export').onclick=()=>{if(!proof)return;const blob=new Blob([JSON.stringify(proof.patch,null,2)+'\n'],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='hoshino-empty-editor-patch.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
const paletteKey='critters-editor-asset-favorites-v1';
let favorites=new Set(),recent=[];
try{const saved=JSON.parse(localStorage.getItem(paletteKey)||'[]');if(Array.isArray(saved))favorites=new Set(saved.filter(v=>typeof v==='string'))}catch(e){}
const terrainEditable=e=>e.id.startsWith('terrain:')&&CrittersDraft.MATERIALS.includes(e.id.slice(8));
const editable=e=>!!e.placeable||terrainEditable(e);
const statusLabel=e=>e.inventory?'Unreviewed reference':e.reviewOnly?'Placeable · review required':e.building?'Placeable building':e.placeable?'Placeable':terrainEditable(e)?'Terrain brush':'Reference artwork';
function favoriteLabel(){el('assetFavorite').disabled=!selected;el('assetFavorite').textContent=selected&&favorites.has(selected.id)?'★ Remove favorite':'☆ Favorite selected';}
function selectCategory(category){el('assetCategory').value=category;el('assetSearch').value='';el('assetScope').value='all';el('animatedOnly').checked=false;el('editableOnly').checked=false;filter()}
function filter(reset=true){if(searchTimer!==null){clearTimeout(searchTimer);searchTimer=null;}
 if(reset)page=0;const q=el('assetSearch').value.trim().toLowerCase(),category=el('assetCategory').value,legacy=el('legacy').checked,animatedOnly=el('animatedOnly').checked,editableOnly=el('editableOnly').checked;
 const scope=el('assetScope').value,tokens=q.split(/\s+/).filter(Boolean);
 visibleEntries=entries.filter(e=>(legacy||!e.inventory)&&(category==='All'||category===e.category||category==='@homestead'&&e.category.startsWith('Homestead')||category==='@inventory'&&e.inventory)&&(!animatedOnly||e.animated)&&(!editableOnly||editable(e))&&(scope==='all'||scope==='favorites'&&favorites.has(e.id)||scope==='recent'&&recent.includes(e.id))&&tokens.every(t=>searchIndex.get(e.id).includes(t)));
 if(scope==='recent')visibleEntries.sort((a,b)=>recent.indexOf(a.id)-recent.indexOf(b.id));
 el('assetCount').title=entries.length+' catalog entries · '+entries.filter(editable).length+' editable';
 page=Math.max(0,Math.min(page,Math.ceil(visibleEntries.length/PAGE)-1));el('assetCount').textContent=visibleEntries.length+' matches · '+visibleEntries.filter(editable).length+' editable';
 el('assetPage').textContent=(visibleEntries.length?page+1:0)+' / '+Math.ceil(visibleEntries.length/PAGE);el('prevAssets').disabled=page===0;el('nextAssets').disabled=(page+1)*PAGE>=visibleEntries.length;
 const grid=el('assetGrid');grid.replaceChildren();previews=[];
 for(const e of visibleEntries.slice(page*PAGE,(page+1)*PAGE)){
  const b=document.createElement('button');b.className='asset-card';b.type='button';b.title=e.label+' · '+statusLabel(e);b.setAttribute('aria-selected',String(selected?.id===e.id));b.dataset.assetId=e.id;const c=document.createElement('canvas');c.width=78;c.height=66;c.setAttribute('aria-hidden','true');const label=document.createElement('span');label.textContent=(favorites.has(e.id)?'★ ':'')+e.label+(e.animated?' ▷':'')+(e.reviewOnly?' · review':editable(e)?'':' · ref');b.append(c,label);b.onclick=()=>{selected=e;recent=[e.id,...recent.filter(id=>id!==e.id)].slice(0,48);favoriteLabel();el('activeAsset').textContent='Artwork: '+e.label;el('assetLabel').textContent=e.label+' · '+statusLabel(e);for(const card of grid.children)card.setAttribute('aria-selected',String(card===b));el('assetInfo').textContent=JSON.stringify({id:e.id,source:e.art,status:e.status,category:e.category,animated:!!e.animated,placeable:editable(e),reviewOnly:!!e.reviewOnly,visualSize:e.visualSize||null,construction:!!e.construction,direction:e.direction,level:e.level,footprint:e.footprint||null,anchor:e.anchor||'Native renderer; placement metadata pending'},null,2);paintAssets();if(editingControls){const next=e.id.startsWith('build:seawall:')?'seawallBuild':e.building?'buildingAdd':e.construction?(e.elevationFamily==='ledge'||e.fenceStyle?'line':'paint'):e.placeable?'paint':terrainEditable(e)?'terrain':null;if(next){el('editTool').value=next;el('editTool').dispatchEvent(new Event('change'));if(e.building){el('buildingName').value='New '+e.role;el('buildingWidth').value=e.footprint.w;el('buildingHeight').value=e.footprint.h;}el('editMessage').textContent=e.building?'Click a clear upper-left tile in a settlement to place the building.':e.elevationFamily==='ledge'?'Drag a line across clear ground; arrow shows the jump direction.':e.placeable?'Click or drag to place the selected asset.':'Paint the selected terrain.';}else {el('editTool').value='select';el('editTool').dispatchEvent(new Event('change'));el('editMessage').textContent='Reference artwork only — select a placeable asset.';}schedule()}};grid.append(b);previews.push({id:e.id,c,animated:e.animated,ready:false});
 }
 paintAssets();
}
function quickAsset(id,tool){if(!api)return;const a=entries.find(e=>e.id===id);if(!a)return;el('assetCategory').value=a.category;el('assetScope').value='all';el('assetSearch').value=id;el('animatedOnly').checked=false;el('editableOnly').checked=!id.startsWith('terrain:');filter();[...el('assetGrid').children].find(b=>b.dataset.assetId===id)?.click();el('editTool').value=tool;el('editTool').dispatchEvent(new Event('change'));el('structuralMode').checked=true;el('editMessage').textContent=tool==='terrain'?'Paint terrain with automatic material variation and connected edges. Native travel and swimming remain unchanged until reviewed.':tool==='line'?'Drag across empty tiles to draw a connected fence. Connected rectangle draws an enclosure.':'Click or drag across empty grass, yard or inspected route tiles to plant trees. Route planting needs native review.';schedule()}
 el('quickBridge').onclick=()=>{quickAsset('terrain:bridge','terrain');el('editMessage').textContent='Paint a bridge over land or water. Use outer deck tiles for fence rails and leave a clear lane.';};
 el('quickGround').onclick=()=>{el('assetScope').value='all';el('assetCategory').value='Terrain';el('assetSearch').value='';el('animatedOnly').checked=false;el('editableOnly').checked=true;filter();};
 el('quickWater').onclick=()=>quickAsset('terrain:water','terrain');el('quickDrain').onclick=()=>quickAsset('terrain:grass','terrain');el('quickShore').onclick=()=>quickAsset('terrain:sand','terrain');
 el('quickBuildings').onclick=()=>{el('assetScope').value='all';el('assetCategory').value='Buildings';el('assetSearch').value='';el('editableOnly').checked=true;el('animatedOnly').checked=false;filter();el('editMessage').textContent='Choose a building, set its name and dimensions, then click the map.';};
 el('quickDecorations').onclick=()=>{el('assetScope').value='all';el('assetCategory').value='Decorations';el('assetSearch').value='';el('editableOnly').checked=true;el('animatedOnly').checked=false;filter();};
 el('quickLedge').onclick=()=>{quickAsset('build:ledge:S:1','line');el('assetSearch').value='';filter();el('editMessage').textContent='South ↓ jump ledge selected. Drag horizontally or Rotate.';};
 el('rotateLedge').onclick=()=>{const d=['N','E','S','W'],a=selected?.elevationFamily==='ledge'?selected:null,dir=d[(d.indexOf(a?.direction||'E')+1)%4];quickAsset('build:ledge:'+dir+':'+(a?.level||1),'line');el('assetSearch').value='';filter();el('editMessage').textContent='Jump direction: '+({N:'North ↑',E:'East →',S:'South ↓',W:'West ←'})[dir];};
 el('quickTree').onclick=()=>quickAsset('forest:tree:woodland','paint');el('quickBrown').onclick=()=>quickAsset('build:fence:brown','line');el('quickWhite').onclick=()=>quickAsset('build:fence:white','line');
function paintAssets(){if(!api||el('workspace').classList.contains('focus')||el('workspace').classList.contains('hide-library'))return;const now=performance.now();for(const p of previews)if(!p.ready||p.animated&&(animation||p.lastAnimation!==animation)){p.ready=api.paintPreview(p.id,p.c,now,!animation);p.lastAnimation=animation;}if(selected&&(!selectedPaint||selectedPaint.id!==selected.id||!selectedPaint.ready||selectedPaint.animation!==animation||selected.animated&&animation)){selectedPaint={id:selected.id,animation,ready:api.paintPreview(selected.id,el('selectedPreview'),now,!animation)};}}
el('assetSearch').oninput=()=>{if(searchTimer!==null)clearTimeout(searchTimer);searchTimer=setTimeout(()=>filter(),100)};el('assetCategory').onchange=()=>{if(el('assetCategory').value==='@inventory'||el('assetCategory').value.startsWith('Inventory ·'))el('legacy').checked=true;filter()};el('legacy').onchange=()=>{if(!el('legacy').checked&&(el('assetCategory').value==='@inventory'||el('assetCategory').value.startsWith('Inventory ·')))el('assetCategory').value='All';filter()};
el('quickHomestead').onclick=()=>selectCategory('@homestead');
el('quickInventory').onclick=()=>{el('legacy').checked=true;selectCategory('@inventory')};
el('assetScope').onchange=()=>{el('assetSearch').value='';el('assetCategory').value='All';el('legacy').checked=true;el('animatedOnly').checked=el('editableOnly').checked=false;filter()};
el('assetFavorite').onclick=()=>{if(!selected)return;if(favorites.has(selected.id))favorites.delete(selected.id);else favorites.add(selected.id);try{localStorage.setItem(paletteKey,JSON.stringify([...favorites]))}catch(e){}favoriteLabel();filter(false)};
el('assetReset').onclick=()=>{el('legacy').checked=false;selectCategory('All')};favoriteLabel();el('animatedOnly').onchange=()=>filter();el('editableOnly').onchange=()=>filter();el('prevAssets').onclick=()=>{page--;filter(false)};el('nextAssets').onclick=()=>{page++;filter(false)};
function animate(now){requestAnimationFrame(animate);if(!api||document.hidden)return;if(now-lastPreview>150){lastPreview=now;paintAssets()}if(nativeMode()&&!renderError&&now-lastView>(animation?250:1200))schedule()}
new ResizeObserver(resize).observe(canvas);
async function start(){
 try{
  if(window.hostedEditorReady)await window.hostedEditorReady;
  const frame=el('runtime');if(!frame.contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY)await new Promise((resolve,reject)=>{let attempts=0;const timer=setInterval(()=>{if(frame.contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY){clearInterval(timer);resolve()}else if(++attempts>=600){clearInterval(timer);reject(Error('Native loader did not initialize'))}},100)});
  api=await frame.contentWindow.CRITTERS_HOSHINO_EDITOR_READONLY;meta=api.metadata();
  if(meta.draftCapacity!==250000||CrittersDraft.LIMIT!==250000||CrittersPersistence.MAX!==250000||meta.editorBuild!=='release-review-13')throw Error('Mixed or outdated editor build. Reopen the Build 13 link; expected 250,000 draft cells.');
  const o=api.overview();overview=document.createElement('canvas');overview.width=o.w;overview.height=o.h;const g=overview.getContext('2d');o.tiles.forEach((t,i)=>{g.fillStyle=colors[t]||'#4b5952';g.fillRect(i%o.w,Math.floor(i/o.w),1,1)});
  filterLocations();refreshBookmarks();
  entries=api.assetEntries();for(const e of entries)searchIndex.set(e.id,[e.label,e.id,e.art,e.category,e.role||'',statusLabel(e)].join(' ').toLowerCase());for(const category of [...new Set(entries.map(e=>e.category))].sort()){const option=document.createElement('option');option.value=category;option.textContent=category;el('assetCategory').append(option)}
  const registry=api.assetRegistry();el('stats').textContent=JSON.stringify({world:[meta.width,meta.height],logicalTilePixels:meta.tilePixels,charts:meta.charts.length,maps:meta.maps.length,connectors:meta.connectors,seams:meta.seams,legacyAssetPaths:registry.legacyPaths.length,legacyAnimationDefinitions:registry.legacyAnimations.length,nativeSources:entries.filter(e=>!e.inventory).length,inventorySources:entries.filter(e=>e.inventory).length,editableSources:entries.filter(editable).length},null,2);
  for(const id of ['fit','locations','zoomIn','zoomOut','zoomEdit','assetSearch','assetCategory','importOpen','locationSearch','viewZoom','viewGo','viewUseCenter','viewBookmarkSave'])el(id).disabled=false;resize();fit();filter();requestAnimationFrame(animate);
  if(window.readEditorBaseline)proof=await window.readEditorBaseline();else{const response=await fetch('/__editor/baseline');if(!response.ok)throw Error('Source baseline unavailable');proof=await response.json();}el('proof').textContent=JSON.stringify({byteExact:proof.byteExact,files:proof.manifest},null,2);el('export').disabled=!proof.byteExact;chestControls=window.createChestEditor({api,proof,canvas,ctx,cam,point,schedule,nativeMode});advancedControls=window.createAdvancedEditor({api,proof,canvas,ctx,cam,point,schedule,nativeMode});editingControls=window.createDraftControls({api,meta,canvas,ctx,cam,proof,getAsset:()=>selected,point,schedule,nativeMode});const interiorControls=window.createInteriorEditor({api,proof,canvas,cam,point,schedule,nativeMode});window.createProjectEditor({proof,canvas,schedule,adapters:{exterior:editingControls.projectExterior,interiors:interiorControls.projectInteriors,progressive:editingControls.projectProgressive,advanced:advancedControls.projectAdvanced,chests:chestControls.projectChests,templates:interiorControls.projectTemplates}});
 }catch(e){el('status').textContent='Error: '+e.message;el('proof').textContent=e.stack||String(e)}
}
start();
