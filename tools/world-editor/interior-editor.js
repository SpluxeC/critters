(function(root){
'use strict';
root.createInteriorEditor=function({api,proof,canvas,cam,point,schedule,nativeMode}){
 const M=root.CrittersInterior,el=id=>document.getElementById(id),rooms=api.interiorRooms(),key='critters-editor-interiors-v1',base=proof.manifest;
 let active=null,model=null,selection=null,records={},camera={x:0,y:0,z:32},drag=null,timer=0,serial=0,hover=null,storageBlocked=false,pendingRecovery=null,clipboard=null,templates=Object.create(null);
 const panel=document.createElement('section');panel.className='interior-workspace';panel.hidden=true;panel.setAttribute('aria-label','Building interior editor');
 panel.innerHTML='<div class="interior-bar"><button id="interiorBack" type="button">← Back to exterior</button><strong id="interiorTitle">Building interior</strong><select id="interiorRoom" aria-label="Choose building interior"></select><button id="interiorFit">Fit room</button><button id="interiorMinus" aria-label="Zoom out">−</button><button id="interiorPlus" aria-label="Zoom in">+</button></div><div class="interior-tools"><label>Tool <select id="interiorTool"><option value="select">Select</option><option value="move">Move selected</option><option value="terrain">Paint floor / wall</option><option value="place">Place furniture</option><option value="chest">Place / configure treasure chest</option><option value="erase">Erase furniture</option><option value="collisionOpen">Erase collision</option><option value="collisionBlock">Paint collision</option><option value="collisionNative">Restore native collision</option><option value="waypoint">Add NPC waypoint</option><option value="pasteLayout">Paste layout at cursor</option><option value="pan">Pan</option></select></label><label>Material <select id="interiorMaterial"></select></label><label>Find furniture <input id="interiorFurnitureSearch" type="search" placeholder="Search furniture" size="12"></label><label>Furniture <select id="interiorFurniture"></select></label><small id="interiorFurnitureCount"></small><label>Brush <input id="interiorBrush" type="number" min="1" max="32" value="1" size="3" aria-label="Interior brush size"></label><button id="interiorUndo">Undo</button><button id="interiorRedo">Redo</button><label><input type="checkbox" id="interiorGrid" checked> Grid</label><button id="interiorExport" class="primary">Export interior draft</button><button id="interiorImport">Import interior draft</button><input id="interiorFile" class="interior-file" type="file" accept=".json,application/json"></div><div class="interior-tools"><label>Width <input id="roomWidth" type="number" min="4" max="140" size="4"></label><label>Height <input id="roomHeight" type="number" min="4" max="140" size="4"></label><label>New floor <select id="roomFill"><option>floor</option><option>wood</option><option>stone</option></select></label><label>Anchor <select id="roomAnchor"><option value="top-left">Top left</option><option value="bottom-left">Bottom left (keep entrance side)</option><option value="top-right">Top right</option><option value="bottom-right">Bottom right</option></select></label><button id="roomResize">Resize room</button><label><input type="checkbox" id="roomCollision"> Show collision</label><span id="interiorNpcName">Select NPC</span><select id="interiorFace" aria-label="NPC facing"><option value="N">Up</option><option value="E">Right</option><option value="S">Down</option><option value="W">Left</option></select><button id="interiorRotate">Rotate ↻</button><select id="interiorRoutine" aria-label="NPC movement"><option value="stationary">Stationary</option><option value="loop">Loop</option></select><button id="interiorApplyNpc">Apply NPC</button><button id="interiorPath">Edit path</button><button id="interiorPathUndo">Remove last point</button><button id="interiorPathClear">Clear path / stationary</button></div><div class="interior-tools"><button id="interiorCopyLayout">Copy room layout</button><button id="interiorPasteLayout" disabled>Paste at origin</button><button id="interiorPasteAt" disabled>Paste at cursor</button><label>Template <input id="interiorTemplateName" maxlength="80" placeholder="Layout name"></label><button id="interiorSaveTemplate">Save template</button><select id="interiorTemplates" aria-label="Saved interior templates"><option value="">Choose template</option></select><button id="interiorLoadTemplate">Load</button><button id="interiorDeleteTemplate">Delete template</button></div><canvas id="interiorCanvas" class="interior-canvas" tabindex="0" aria-label="Editable native building interior"></canvas><p class="interior-status" id="interiorStatus" role="status">Select or edit a room.</p>';
 canvas.parentElement.append(panel);
 const c=el('interiorCanvas'),g=c.getContext('2d'),status=msg=>el('interiorStatus').textContent=msg;
 for(const r of rooms)el('interiorRoom').append(new Option(r.name+' · '+r.exterior.map.slice(0,8),r.id));
 for(const v of M.MATERIALS)el('interiorMaterial').append(new Option(v,v));
 function filterFurniture(){const list=el('interiorFurniture'),selected=list.value,terms=el('interiorFurnitureSearch').value.trim().toLowerCase().split(/\s+/).filter(Boolean),items=[...new Set(M.FURNITURE)].filter(v=>terms.every(q=>v.toLowerCase().includes(q))).sort((a,b)=>a.localeCompare(b));list.replaceChildren(...items.map(v=>new Option(v,v)));if(items.includes(selected))list.value=selected;list.disabled=!items.length;el('interiorFurnitureCount').textContent=items.length+' supported furnishings';}
 el('interiorFurnitureSearch').oninput=filterFurniture;filterFurniture();
 const templateKey='critters-editor-interior-templates-v1';
 const brushSize=()=>Math.max(1,Math.min(32,Math.trunc(Number(el('interiorBrush').value)||1)));
 const brushTools=['terrain','place','erase','collisionOpen','collisionBlock','collisionNative'];
 const isBrush=()=>brushTools.includes(el('interiorTool').value);
 const nextKey=()=> 'new:'+Date.now().toString(36)+'-'+(++serial).toString(36)+'-'+Math.random().toString(36).slice(2,8);
 try{const raw=JSON.parse(localStorage.getItem(templateKey)||'{}');for(const [name,t] of Object.entries(raw))try{templates[name]=M.validateLayout(t)}catch(e){}}catch(e){}
 function refreshTemplates(){const list=el('interiorTemplates'),selected=list.value;list.replaceChildren(new Option('Choose template',''));for(const name of Object.keys(templates).sort())list.append(new Option(name,name));list.value=selected;el('interiorPasteLayout').disabled=el('interiorPasteAt').disabled=!clipboard;}
 function saveTemplates(){localStorage.setItem(templateKey,JSON.stringify(templates));}
 function pasteAt(p){
  if(!clipboard)throw Error('Copy a layout or load a template first');
  const r=model.room(),plan=M.pasteLayout(r,clipboard,p,nextKey);
  if(!plan.ops.length){status('Nothing to paste; '+plan.skipped+' tiles skipped');return}
  if(!confirm('Paste '+clipboard.w+'×'+clipboard.h+' layout? Independent furniture, terrain and collision in the destination will be replaced. Doors, NPCs and protected fixtures stay.'))return;
  model.editMany(plan.ops);selection=null;el('interiorTool').value='select';update('Layout pasted · '+plan.skipped+' protected, unsupported or out-of-room tiles skipped');
 }
 refreshTemplates();
 function bundle(){return {format:'critters-interior-draft',version:1,base,rooms:Object.entries(records).filter(([,r])=>r.ops.length).map(([id,r])=>({id,before:r.before,operations:r.ops,after:M.apply(r.before,r.ops)}))};}
 function verify(raw){
  if(raw?.format!=='critters-interior-draft'||raw.version!==1||!Array.isArray(raw.rooms)||raw.rooms.length>api.interiorRooms().length)throw Error('Interior draft belongs to a different published world');const withoutLayer=a=>Array.isArray(a)?a.filter(v=>v.path!=='data/world-edits/manifest.json'):null;if(!M.same(raw.base,base)&&(!Array.isArray(raw.base)||raw.base.length!==base.length||!M.same(withoutLayer(raw.base),withoutLayer(base))||!raw.rooms.every(r=>/^interior:editor-new-/.test(r.id))))throw Error('Interior draft belongs to a different published world');
  const next={};for(const r of raw.rooms){const b=api.interiorSnapshot(r.id);if(next[r.id]||!b||!M.same(b,r.before)||!Array.isArray(r.operations)||r.operations.length>250000||!M.same(M.apply(b,r.operations),r.after))throw Error('Interior draft baseline or edits differ: '+r.id);next[r.id]={before:b,ops:r.operations};}return next;
 }
 try{const raw=localStorage.getItem(key);if(raw){pendingRecovery=JSON.parse(raw);records=verify(pendingRecovery);pendingRecovery=null;}}catch(e){storageBlocked=true;}
 root.CrittersRecoverInteriorAutosave=()=>{if(!pendingRecovery||active||Object.keys(records).length)return;try{records=verify(pendingRecovery);pendingRecovery=null;storageBlocked=false;}catch(e){/* Preserve unresolved autosave until its exterior is recovered. */}};
 function persist(){if(active)records[active.id]={before:active,ops:model.ops()};if(storageBlocked)return false;try{localStorage.setItem(key,JSON.stringify(bundle()));return true;}catch(e){return false;}}
 const npc=()=>model?.room().objects.find(o=>o.key===selection&&o.kind==='npc');
 function npcControls(){const n=npc();el('interiorNpcName').textContent=n?n.data.name+' · '+(n.data.patrol||[]).length+' points':'Select NPC';for(const id of ['interiorFace','interiorRotate','interiorRoutine','interiorApplyNpc','interiorPath','interiorPathUndo','interiorPathClear'])el(id).disabled=!n;if(n){el('interiorFace').value=['N','E','S','W'].includes(n.data.facing)?n.data.facing:'S';el('interiorRoutine').value=n.data.routine==='stationary'||!n.data.patrol?.length?'stationary':'loop';}}
 function changeNPC(facing,routine,patrol){const n=npc();if(!n)throw Error('Select an NPC first');model.edit({type:'behavior',key:n.key,facing,routine,patrol});npcControls();update('NPC behavior recorded');}
 function guarded(fn){try{fn()}catch(e){status(e.message)}}
 function dimensions(){const r=model.room();el('roomWidth').value=r.w;el('roomHeight').value=r.h;el('interiorTitle').textContent=r.name+' · '+r.w+'×'+r.h;}
 function update(msg){npcControls();const saved=persist();el('interiorUndo').disabled=!model?.canUndo();el('interiorRedo').disabled=!model?.canRedo();if(msg)status(msg+' · '+bundle().rooms.reduce((n,r)=>n+r.operations.length,0)+' interior edits'+(saved?' · autosaved':' · export draft before closing'));draw();}
 function resize(){const r=c.getBoundingClientRect();c.width=Math.max(1,Math.min(4096,Math.round(r.width)));c.height=Math.max(1,Math.min(2160,Math.round(r.height)));}
 function fit(){if(!active)return;resize();const r=model.room();camera.z=Math.max(12,Math.min(64,c.width/(r.w+2),c.height/(r.h+2)));camera.x=(r.w-c.width/camera.z)/2;camera.y=(r.h-c.height/camera.z)/2;draw();}
 function zoom(factor,px=c.width/2,py=c.height/2){const x=camera.x+px/camera.z,y=camera.y+py/camera.z;camera.z=Math.max(12,Math.min(64,camera.z*factor));camera.x=x-px/camera.z;camera.y=y-py/camera.z;draw();}
 function draw(){if(!active||panel.hidden)return;try{const r=model.room();api.renderInterior(c,active.id,r,camera,{still:el('animation').getAttribute('aria-pressed')==='false',night:el('lighting').getAttribute('aria-pressed')==='true'});c.dataset.rendered='true';root.CrittersChestEditor?.drawInterior(g,r,camera);g.save();const z=camera.z,rect=(x,y)=>[(x-camera.x)*z,(y-camera.y)*z,z,z];if(el('interiorGrid').checked){g.strokeStyle='#e9efdc44';g.lineWidth=1;for(let y=0;y<r.h;y++)for(let x=0;x<r.w;x++)g.strokeRect(...rect(x,y));}if(el('roomCollision').checked){g.fillStyle='#ed535566';for(let y=0;y<r.h;y++)for(let x=0;x<r.w;x++)if(M.collisionAt(r,x,y)==='block')g.fillRect(...rect(x,y));}const o=r.objects.find(o=>o.key===selection);if(o?.kind==='npc'&&o.data.patrol?.length){g.strokeStyle='#61e9f5';g.lineWidth=2;g.beginPath();for(const [i,p] of [o.data,...o.data.patrol,o.data].entries()){const x=(p.x+.5-camera.x)*z,y=(p.y+.5-camera.y)*z;i?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();for(const [i,p] of o.data.patrol.entries()){g.fillStyle='#61e9f5';g.fillText(String(i+1),(p.x+.25-camera.x)*z,(p.y+.65-camera.y)*z);}}if(o){g.strokeStyle='#a5e7ff';g.lineWidth=2;g.strokeRect(...rect(o.data.x,o.data.y));}if(hover){g.strokeStyle='#f0dba0';g.lineWidth=1;const t=el('interiorTool').value;if(t==='pasteLayout'&&clipboard){g.strokeRect((hover.x-camera.x)*z,(hover.y-camera.y)*z,clipboard.w*z,clipboard.h*z);}else if(isBrush()){for(const p of M.brushTiles(r,hover,brushSize()))g.strokeRect(...rect(p.x,p.y));}else g.strokeRect(...rect(hover.x,hover.y));}g.restore();}catch(e){delete c.dataset.rendered;status('Interior render error: '+e.message);}}
 function loop(){if(!active)return;draw();timer=setTimeout(loop,180);}
 function open(id){root.CrittersRecoverInteriorAutosave?.();const b=api.interiorSnapshot(id);if(!b)return;persist();if(![...el('interiorRoom').options].some(o=>o.value===id))el('interiorRoom').append(new Option(b.name+' · new draft',id));active=b;model=M.create(b,records[id]?.ops||[]);selection=null;hover=null;panel.hidden=false;el('interiorRoom').value=id;el('interiorTitle').textContent=b.name+' · '+b.w+'×'+b.h;el('interiorTool').value='select';for(const e of document.querySelectorAll('header,.library,#inspector'))e.inert=true;canvas.inert=true;dimensions();npcControls();fit();update('Interior open. Select an object, then choose Move selected');c.focus();if(!timer)loop();}
 function close(){if(!active)return;persist();active=null;model=null;selection=null;panel.hidden=true;clearTimeout(timer);timer=0;for(const e of document.querySelectorAll('header,.library,#inspector'))e.inert=false;canvas.inert=false;canvas.focus();schedule();}
 function loc(e){const r=c.getBoundingClientRect();return {px:(e.clientX-r.left)*c.width/r.width,py:(e.clientY-r.top)*c.height/r.height};}
 function tile(p){return {x:Math.floor(camera.x+p.px/camera.z),y:Math.floor(camera.y+p.py/camera.z)};}
 function paintBrush(p,stroke){
  const r=model.room(),tool=el('interiorTool').value,ops=[];if(tool==='place'&&!el('interiorFurniture').value)throw Error('Choose a supported furnishing');
  for(const q of M.brushTiles(r,p,brushSize())){
   const k=q.x+','+q.y;if(stroke?.seen.has(k))continue;stroke?.seen.add(k);
   if(M.protectedAt(r,q.x,q.y))continue;
   if(tool==='terrain'){const material=el('interiorMaterial').value;if(r.terrain[q.y*r.w+q.x]!==material)ops.push({type:'terrain',...q,material});}
   else if(tool.startsWith('collision')){const mode={collisionOpen:'open',collisionBlock:'block',collisionNative:'native'}[tool];if((r.collision?.[k]||'native')!==mode)ops.push({type:'collision',...q,mode});}
   else if(tool==='place'){if(!r.objects.some(o=>o.data.x===q.x&&o.data.y===q.y))ops.push({type:'place',key:nextKey(),name:el('interiorFurniture').value,...q});}
   else if(tool==='erase'){for(const o of r.objects)if(o.data.x===q.x&&o.data.y===q.y&&M.removable(o))ops.push({type:'delete',key:o.key});}
  }
  if(!ops.length)return;
  model.editMany(ops,{extend:!!stroke?.changed});selection=null;
  if(stroke){stroke.changed=true;draw();}else update('Interior brush applied');
 }
 function paintLine(a,b,stroke){
  let x=a.x,y=a.y,dx=Math.abs(b.x-x),dy=-Math.abs(b.y-y),sx=x<b.x?1:-1,sy=y<b.y?1:-1,err=dx+dy;
  for(;;){paintBrush({x,y},stroke);if(x===b.x&&y===b.y)break;const twice=2*err;if(twice>=dy){err+=dy;x+=sx}if(twice<=dx){err+=dx;y+=sy}}
 }
 function edit(p){const tool=el('interiorTool').value,r=model.room(),o=M.at(r,p.x,p.y);try{
  if(tool==='select'){selection=o?.key||null;npcControls();return update(o?o.data.name+' · '+o.kind:'Tile '+p.x+', '+p.y+' · '+(r.terrain[p.y*r.w+p.x]||'outside room'));}
  if(tool==='chest'){root.CrittersChestEditor?.interiorClick(p,r);return;}
  if(tool==='pasteLayout'){pasteAt(p);return;}
  if(isBrush()){paintBrush(p);return;}
  if(tool==='waypoint'){const n=npc();if(!n)throw Error('Select NPC first');changeNPC(n.data.facing||'S','loop',[...(n.data.patrol||[]),p]);return;}
  if(tool==='move'){if(!selection)throw Error('Select an object first');model.edit({type:'move',key:selection,...p});}
  update('Interior change recorded');
 }catch(e){status(e.message);}}
 canvas.addEventListener('dblclick',e=>{if(document.body.dataset.walkTest||document.body.dataset.progressiveStage!==undefined||active||el('editTool').value!=='select'||!nativeMode())return;const p=point(e),b=api.interiorAt(Math.floor(cam.x+p.x/cam.z),Math.floor(cam.y+p.y/cam.z));if(b){e.preventDefault();e.stopImmediatePropagation();open(b.id);}},true);
 el('openInteriors').disabled=!rooms.length;el('openInteriors').onclick=()=>{const b=api.interiorAt(Math.floor(cam.x+canvas.width/cam.z/2),Math.floor(cam.y+canvas.height/cam.z/2));open(b?.id||api.interiorRooms()[0]?.id);};
 el('interiorBrush').onchange=()=>{el('interiorBrush').value=brushSize();draw();};
 el('interiorCopyLayout').onclick=()=>guarded(()=>{clipboard=M.copyLayout(model.room());refreshTemplates();status('Copied '+clipboard.w+'×'+clipboard.h+' room layout; doors, NPCs and story fixtures excluded');});
 el('interiorPasteLayout').onclick=()=>guarded(()=>pasteAt({x:0,y:0}));
 el('interiorPasteAt').onclick=()=>{el('interiorTool').value='pasteLayout';status('Click the top-left destination tile for the copied layout');draw();};
 el('interiorSaveTemplate').onclick=()=>guarded(()=>{const name=el('interiorTemplateName').value.trim();if(!name)throw Error('Enter a template name');if(Object.hasOwn(templates,name)&&!confirm('Replace template '+name+'?'))return;const previous=templates[name];templates[name]=M.copyLayout(model.room());try{saveTemplates()}catch(e){if(previous)templates[name]=previous;else delete templates[name];throw e}refreshTemplates();el('interiorTemplates').value=name;status('Saved room template '+name);});
 el('interiorLoadTemplate').onclick=()=>guarded(()=>{const name=el('interiorTemplates').value;if(!Object.hasOwn(templates,name))throw Error('Choose a saved template');clipboard=M.validateLayout(templates[name]);refreshTemplates();status('Loaded '+name+' into layout clipboard');});
 el('interiorDeleteTemplate').onclick=()=>guarded(()=>{const name=el('interiorTemplates').value;if(!Object.hasOwn(templates,name)||!confirm('Delete template '+name+'?'))return;const previous=templates[name];delete templates[name];try{saveTemplates()}catch(e){templates[name]=previous;throw e}refreshTemplates();status('Deleted template '+name);});
 el('interiorBack').onclick=close;el('interiorRoom').onchange=()=>open(el('interiorRoom').value);el('interiorFit').onclick=fit;el('interiorPlus').onclick=()=>zoom(1.3);el('interiorMinus').onclick=()=>zoom(1/1.3);el('interiorGrid').onchange=draw;
 el('roomResize').onclick=()=>guarded(()=>{model.edit({type:'resize',w:Number(el('roomWidth').value),h:Number(el('roomHeight').value),fill:el('roomFill').value,anchor:el('roomAnchor').value});dimensions();fit();update('Room resized; door identity retained');});
 el('roomCollision').onchange=draw;el('interiorTool').addEventListener('change',()=>{if(el('interiorTool').value.startsWith('collision')){el('roomCollision').checked=true;draw();}});
 el('interiorApplyNpc').onclick=()=>guarded(()=>{const n=npc();changeNPC(el('interiorFace').value,el('interiorRoutine').value,el('interiorRoutine').value==='stationary'?[]:n.data.patrol||[]);});
 el('interiorRotate').onclick=()=>guarded(()=>{const n=npc(),dirs=['N','E','S','W'];changeNPC(dirs[(dirs.indexOf(n.data.facing)+1)%4],n.data.patrol?.length&&n.data.routine!=='stationary'?'loop':'stationary',n.data.routine==='stationary'?[]:n.data.patrol||[]);});
 el('interiorPath').onclick=()=>{el('interiorTool').value='waypoint';status('Click room tiles to append ordered movement points');};
 el('interiorPathUndo').onclick=()=>guarded(()=>{const n=npc(),p=(n.data.patrol||[]).slice(0,-1);changeNPC(n.data.facing||'S',p.length?'loop':'stationary',p);});
 el('interiorPathClear').onclick=()=>guarded(()=>changeNPC(npc().data.facing||'S','stationary',[]));
 el('interiorUndo').onclick=()=>{model.undo();selection=null;dimensions();npcControls();update('Last interior edit undone');};el('interiorRedo').onclick=()=>{model.redo();selection=null;dimensions();npcControls();update('Interior edit restored');};
 el('interiorExport').onclick=()=>{persist();const url=URL.createObjectURL(new Blob([JSON.stringify(bundle(),null,2)+'\n'],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='hoshino-interior-draft.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 el('interiorImport').onclick=()=>el('interiorFile').click();el('interiorFile').onchange=async()=>{const f=el('interiorFile').files[0];el('interiorFile').value='';if(!f)return;try{if(f.size>64*1024*1024)throw Error('Interior draft too large');const next=verify(JSON.parse(await f.text()));if(bundle().rooms.length&&!confirm('Replace current interior draft?'))return;const id=active.id;records=next;pendingRecovery=null;storageBlocked=false;active=null;open(id);update('Interior draft imported');}catch(e){status(e.message);}};
 c.addEventListener('wheel',e=>{e.preventDefault();const p=loc(e);zoom(Math.exp(-e.deltaY*.0015),p.px,p.py);},{passive:false});
 c.addEventListener('pointerdown',e=>{if(![0,1].includes(e.button))return;e.preventDefault();c.focus();c.setPointerCapture(e.pointerId);const p=loc(e);drag={id:e.pointerId,p,x:camera.x,y:camera.y,pan:e.button===1||el('interiorTool').value==='pan',last:null,brush:isBrush(),seen:new Set(),changed:false};if(!drag.pan&&drag.brush){const q=tile(p);guarded(()=>paintBrush(q,drag));drag.last=q;}});
 c.addEventListener('pointermove',e=>{const p=loc(e);hover=tile(p);if(drag?.id===e.pointerId){if(drag.pan){camera.x=drag.x-(p.px-drag.p.px)/camera.z;camera.y=drag.y-(p.py-drag.p.py)/camera.z;}else if(drag.brush&&drag.last&&(hover.x!==drag.last.x||hover.y!==drag.last.y)){guarded(()=>paintLine(drag.last,hover,drag));drag.last=hover;}}draw();});
 c.addEventListener('pointerup',e=>{if(drag?.id!==e.pointerId)return;const old=drag;drag=null;if(!old.pan&&!old.brush)edit(tile(loc(e)));else if(old.changed)update('Interior brush stroke recorded');});c.addEventListener('pointercancel',()=>{const old=drag;drag=null;if(old?.changed)update('Interior brush stroke recorded');});c.addEventListener('pointerleave',()=>{hover=null;draw();});
 window.addEventListener('keydown',e=>{if(!active||e.target.matches?.('input,select,textarea,button'))return;e.stopImmediatePropagation();if(e.key==='Escape'){e.preventDefault();close();}else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?model.redo():model.undo();dimensions();npcControls();update('Interior history updated');}else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='c'){e.preventDefault();el('interiorCopyLayout').click();}else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='v'){e.preventDefault();if(clipboard)el('interiorPasteAt').click();}else if(e.key.toLowerCase()==='v')el('interiorTool').value='select';else if(e.key.toLowerCase()==='m')el('interiorTool').value='move';else if(e.key==='Delete'&&selection){e.preventDefault();try{model.edit({type:'delete',key:selection});selection=null;update('Furniture removed');}catch(err){status(err.message);}}},true);
 new ResizeObserver(()=>{if(active){resize();draw();}}).observe(c);
 root.CrittersOpenChestRoom=open;
 root.CrittersPlaytestInterior=id=>{const b=api.interiorSnapshot(id);if(!b)return null;return active?.id===id?model.room():M.apply(b,records[id]?.ops||[])};
 const projectInteriors={
  busy:()=>!!active,
  read:()=>{if(pendingRecovery)throw Error('Recover the exterior required by the saved interiors, or explicitly import an interior draft, before exporting the project');return bundle();},
  prepare:verify,
  apply(next){if(active)throw Error('Close the interior editor before restoring a project');records=next;pendingRecovery=null;selection=null;},
  persist(){try{localStorage.setItem(key,JSON.stringify(bundle()));storageBlocked=false;return true}catch(e){return false;}}
 };
 const projectTemplates={
  read:()=>JSON.parse(JSON.stringify(templates)),
  prepare(raw){if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length>500)throw Error('Invalid room templates');const next=Object.create(null);for(const [name,t] of Object.entries(raw)){if(!name.trim()||name.length>80)throw Error('Invalid template name');next[name]=M.validateLayout(t);}return next;},
  apply(next){templates=next;clipboard=null;refreshTemplates();},
  persist(){try{saveTemplates();return true}catch(e){return false;}}
 };
 return {open,close,projectInteriors,projectTemplates};
};
})(window);
