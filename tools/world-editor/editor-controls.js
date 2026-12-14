/* Desktop editing gestures, separate from viewer navigation. */
(function(root){
'use strict';
root.createDraftControls=function({api,meta,canvas,ctx,cam,proof,getAsset,point,schedule,nativeMode}){
 const el=id=>document.getElementById(id),model=CrittersDraft.create({baseCell:api.editCell,assets:api.assetEntries(),width:meta.width,height:meta.height,nativeStructure:api.nativeStructure,gameplayCheck:api.gameplayCheck,gameplayFootprint:api.gameplayFootprint});
 const forestAssets=api.assetEntries().filter(a=>a.forest),forestWeights=new Map();
 const preset={woodland:{'forest:tree:woodland':55,'forest:tree:woodland:small':25,'forest:tree:lakeside':10,'forest:understory:leafy-shrub':55,'forest:understory:fern-cluster':18,'forest:understory:wildflower-grass':10},blossom:{'forest:tree:orchard':55,'forest:tree:garden-market':25,'forest:tree:woodland:small':15,'forest:understory:leafy-shrub':55,'forest:understory:flower-cluster':20},alpine:{'forest:tree:alpine':65,'forest:tree:alpine:small':25,'forest:understory:snow-shrub':70}};
 for(const a of forestAssets){const row=document.createElement('label'),input=document.createElement('input');row.className='forestWeight';input.type='number';input.min='0';input.max='100';input.value='0';input.dataset.assetId=a.id;input.addEventListener('input',()=>{el('forestPreset').value='custom';schedule()});row.append(document.createTextNode(a.label+' '),input);el('forestWeights').append(row);forestWeights.set(a.id,input)}
 function forestOptions(){return {mode:el('forestMode').value,density:Number(el('forestDensity').value),seed:Number(el('forestSeed').value),weights:[...forestWeights].map(([id,input])=>({id,weight:Number(input.value)}))}}
 function loadPreset(name){if(!preset[name])return;for(const [id,input] of forestWeights)input.value=String(preset[name][id]||0);schedule()}
 el('forestPreset').onchange=()=>loadPreset(el('forestPreset').value);loadPreset('woodland');
 el('forestSave').onclick=()=>{try{localStorage.setItem('critters-editor-forest-preset-v1',JSON.stringify(forestOptions()));update('Forest preset saved on this PC')}catch(e){update(e.message)}};
 el('forestLoad').onclick=()=>{try{const saved=JSON.parse(localStorage.getItem('critters-editor-forest-preset-v1'));if(!saved)throw Error('No saved forest preset');CrittersForest.normalize(saved,new Map(forestAssets.map(a=>[a.id,a])));el('forestMode').value=saved.mode;el('forestDensity').value=saved.density;el('forestSeed').value=saved.seed;el('forestPreset').value='custom';for(const [id,input] of forestWeights)input.value=String(saved.weights.find(w=>w.id===id)?.weight||0);update('Saved forest preset loaded')}catch(e){update(e.message)}};
 const gameplayEntities=api.gameplayEntities(),profiles=api.encounterProfiles();
 for(const e of gameplayEntities){const o=document.createElement('option');o.value=e.id;o.textContent=e.kind+' · '+e.name+(e.kind==='building'?' · '+e.w+'×'+e.h+' (upper-left anchor)':'')+' ('+e.map.slice(0,8)+')'+(e.eligible?'':' · protected');o.disabled=!e.eligible;el('gameplayEntity').append(o)}
 for(const e of profiles){const o=document.createElement('option');o.value=e.id;o.textContent=e.name+' ('+e.map.slice(0,8)+')';el('encounterProfile').append(o)}
 let lastValidation=null;
 el('showGameplay').onchange=schedule;
 el('validateDraft').onclick=()=>{try{
  const r=api.validateDraft(model.snapshot());lastValidation=r;el('validationSummary').textContent=r.totalIssues+' issues · '+r.checkedTiles+' sampled tiles · '+r.checkedWindows+'/'+r.totalWindows+' windows';
  const box=el('validationIssues');box.replaceChildren();const note=document.createElement('p');note.className='help';note.textContent=r.scope;box.append(note);
  for(const i of r.issues){const b=document.createElement('button');b.className='issue';b.textContent=i.severity.toUpperCase()+' · '+i.message;const q=i.point?.map&&!Object.hasOwn(i.point,'localX')?api.project(i.point):i.point;
   b.disabled=!q||!Number.isInteger(q.x)||!Number.isInteger(q.y);b.onclick=()=>{cam.z=Math.max(16,cam.z);cam.x=Math.max(0,Math.min(meta.width-canvas.width/cam.z,q.x-canvas.width/cam.z/2));cam.y=Math.max(0,Math.min(meta.height-canvas.height/cam.z,q.y-canvas.height/cam.z/2));schedule()};box.append(b)}
  schedule();
 }catch(e){el('validationSummary').textContent=e.message}};
 let session=null,selection=[],clip=[],gesture=null,hover=null,space=false;
 const tool=()=>el('editTool').value,canEdit=()=>nativeMode()&&el('showScenery').checked;
 const cell=p=>({x:Math.floor(cam.x+p.x/cam.z),y:Math.floor(cam.y+p.y/cam.z)});
 const key=p=>p.x+','+p.y,brush=()=>Math.max(1,Math.min(32,Math.trunc(Number(el('brushSize').value)||1)));
 function update(message){const st=model.status();el('editCount').textContent=selection.length+' selected · '+st.cells+' changed cells';el('editUndo').disabled=!st.undo;el('editRedo').disabled=!st.redo;el('editCopy').disabled=el('editDelete').disabled=el('selectSame').disabled=!selection.length;el('editClear').disabled=!st.cells;el('draftExport').disabled=!st.cells;canvas.dataset.draftCells=String(st.cells);canvas.dataset.selectionCount=String(selection.length);if(message)el('editMessage').textContent=message;schedule()}
 function sync(message){api.setDraft(model.snapshot());session?.save();lastValidation=null;el('validationSummary').textContent='Draft changed · revalidate';el('validationIssues').replaceChildren();update(message)}
 function execute(fn){if(session?.busy())return;try{fn()}catch(e){update(e.message)}}
 function resetSelection(){selection=[]}
 function selectAt(p,add=false){const c=model.current(p.x,p.y);const pick=model.selectRect(p.x,p.y,p.x,p.y);if(add){for(const v of pick){const i=selection.findIndex(o=>o.id===v.id);if(i>=0)selection.splice(i,1);else selection.push(v)}}else selection=pick;el('tile').textContent=JSON.stringify({world:p,sample:api.sample(p.x,p.y),editable:c?.editable||false,construction:api.constructionInfo(p.x,p.y),draft:c},null,2);update(pick.length?'Asset selected.':'No editable asset here; protected or empty cell.')}
 function addBrush(g,p){const n=brush(),offset=Math.floor((n-1)/2),woodland=['forest','thinForest','replantForest'].includes(g.tool||tool());for(let y=p.y-offset;y<p.y-offset+n;y++)for(let x=p.x-offset;x<p.x-offset+n;x++){if(g.cells.size>=CrittersDraft.LIMIT)break;if(woodland&&n>2&&Math.hypot(x-p.x+(n%2?0:.5),y-p.y+(n%2?0:.5))>n/2+.25)continue;g.cells.set(x+','+y,{x,y})}}
 function line(g,to){const a=g.last;if(g.tool==='forest'&&el('forestMode').value==='boundary'){for(const p of CrittersConstruction.line(a,to))addBrush(g,p);g.last=to;return}const dx=to.x-a.x,dy=to.y-a.y,n=Math.max(Math.abs(dx),Math.abs(dy),1);for(let i=1;i<=Math.min(n,10000);i++)addBrush(g,{x:Math.round(a.x+dx*i/n),y:Math.round(a.y+dy*i/n)});g.last=to}
 function constructionCells(g,p,a){
  if(!a)throw Error('Select a Construction asset');
  if(a.gate)return [p];
  if(g.tool==='outline'){if(a.axis)throw Error('Directional ledges and stairs require straight lines');return CrittersConstruction.rectangle(g.start,p)}
  return CrittersConstruction.line(g.start,p,a.axis);
 }
 function commit(g,p){const chosen=getAsset();
  if(g.tool==='select')return selectAt(p,g.add);
  if(g.tool==='box'){const list=model.selectRect(g.start.x,g.start.y,p.x,p.y);selection=g.add?[...new Map([...selection,...list].map(v=>[v.id,v])).values()]:list;return update(selection.length+' editable assets selected')}
  if(g.tool==='move'){const r=model.move(selection,p.x-g.start.x,p.y-g.start.y);selection=r.selection||selection;return sync((r.moved||0)+' assets moved')}
  if(g.tool==='paste'){const r=model.paste(clip,p.x,p.y);selection=r.selection;return sync(r.pasted+' assets pasted')}
  if(g.tool==='entityEdit'){const e=gameplayEntities.find(e=>e.id===el('gameplayEntity').value);if(e&&!e.eligible)throw Error('Select an eligible gameplay object');const r=model.gameplay([p],{kind:'entity',value:e?{id:e.id,kind:e.kind}:null});return sync(r.edited+' proposed relocation')}
  if(g.tool==='line'||g.tool==='outline'){const a=CrittersConstruction.spec(chosen?.id),r=model.construct(constructionCells(g,p,a),chosen?.id);resetSelection();return sync(r.placed+' constructed; '+r.joined+' existing connections')}
  line(g,p);const cells=[...g.cells.values()];let r;
  if(g.tool==='collisionEdit'||g.tool==='encounterEdit'){const kind=g.tool==='collisionEdit'?'collision':'encounter',value=kind==='collision'?(el('collisionAction').value==='block'?'block':null):(el('encounterProfile').value||null);r=model.gameplay(cells,{kind,value});return sync(r.edited+' gameplay cells edited; '+r.skipped+' protected or incompatible skipped')}
  if(g.tool==='forest'){r=model.forestPaint(cells,forestOptions());resetSelection();return sync(r.placed+' woodland assets placed; '+r.joined+' boundary cells retained; '+r.skipped+' skipped')}
  if(g.tool==='replantForest'){r=model.replantForest(cells,forestOptions());resetSelection();return sync(r.replanted+' boundary canopy cells replanted; '+r.skipped+' retained')}
  if(g.tool==='thinForest'){r=model.thinForest(cells,forestOptions());resetSelection();return sync(r.thinned+' trees thinned; '+r.skipped+' retained; boundary coverage preserved')}
  if(g.tool==='paint'){if(!chosen?.placeable)throw Error('Choose a supported decoration from the asset library');if(chosen.construction){const result=model.construct(cells,chosen.id);resetSelection();return sync(result.placed+' constructed; '+result.joined+' existing connections')}r=model.paint(cells,chosen.id);resetSelection();return sync(r.placed+' placed; '+r.skipped+' occupied or protected skipped')}
  if(g.tool==='terrain'){if(!chosen?.id.startsWith('terrain:'))throw Error('Choose a compatible ground material from Terrain');r=model.terrain(cells,chosen.id.slice(8));return sync(r.painted+' tiles changed; '+r.skipped+' protected or incompatible skipped')}
  if(g.tool==='erase'){const list=cells.flatMap(c=>model.selectRect(c.x,c.y,c.x,c.y));r=model.erase(list);resetSelection();return sync(r.deleted+' assets removed; terrain preserved')}
 }
 function stop(e){e.preventDefault();e.stopImmediatePropagation()}
 canvas.addEventListener('pointerdown',e=>{if(session?.pointer(e))return;if(e.button!==0||space||tool()==='pan')return;stop(e);if(!canEdit())return update('Zoom to native artwork and show scenery before editing.');canvas.focus();canvas.setPointerCapture(e.pointerId);const p=cell(point(e));gesture={tool:tool(),start:p,last:p,add:e.shiftKey,id:e.pointerId,cells:new Map()};if(['paint','terrain','erase','forest','thinForest','replantForest','collisionEdit','encounterEdit'].includes(tool()))addBrush(gesture,p);schedule()},{capture:true});
 canvas.addEventListener('pointermove',e=>{hover=cell(point(e));if(!gesture||gesture.id!==e.pointerId){if(tool()!=='pan')schedule();return}stop(e);if(['paint','terrain','erase','forest','thinForest','replantForest','collisionEdit','encounterEdit'].includes(gesture.tool))line(gesture,hover);gesture.last=hover;schedule()},{capture:true});
 canvas.addEventListener('pointerup',e=>{if(!gesture||gesture.id!==e.pointerId)return;stop(e);const g=gesture;gesture=null;execute(()=>commit(g,cell(point(e))));schedule()},{capture:true});
 canvas.addEventListener('pointercancel',e=>{if(gesture){stop(e);gesture=null;schedule()}},{capture:true});
 canvas.addEventListener('pointerleave',()=>{hover=null;schedule()});
 function history(dir){if(session?.busy())return;if(model[dir]()){resetSelection();sync(dir==='undo'?'Last operation undone':'Operation restored')}}
 function remove(){execute(()=>{const r=model.erase(selection);resetSelection();sync(r.deleted+' assets deleted')})}
 function copy(){execute(()=>{clip=model.clipboard(selection);update(clip.length+' copied. Select Paste or Ctrl+V, then click a destination.')})}
 el('editUndo').onclick=()=>history('undo');el('editRedo').onclick=()=>history('redo');el('editDelete').onclick=remove;el('editCopy').onclick=copy;
 el('editClear').onclick=()=>{if(session?.busy())return;if(confirm('Clear all draft edits? This can be undone.')){model.clear();resetSelection();sync('Draft cleared')}};
 el('editTool').onchange=()=>{gesture=null;update(tool()==='pan'?'Drag to navigate.':'Empty-only placement; protected cells cannot be edited.')};
 el('selectSame').onclick=()=>execute(()=>{const first=selection[0],id=model.current(first.x,first.y)?.asset?.assetId;if(!id)return;const x=Math.max(0,Math.floor(cam.x)),y=Math.max(0,Math.floor(cam.y)),xx=Math.min(meta.width-1,Math.ceil(cam.x+canvas.width/cam.z)),yy=Math.min(meta.height-1,Math.ceil(cam.y+canvas.height/cam.z));selection=model.selectRect(x,y,xx,yy).filter(p=>model.current(p.x,p.y).asset.assetId===id);update(selection.length+' matching assets selected in view')});
 el('draftExport').onclick=()=>{const snap=model.snapshot(),patch={format:'critters-hoshino-editor-draft',version:1,base:proof.manifest,cells:snap.cells};const url=URL.createObjectURL(new Blob([JSON.stringify(patch,null,2)+'\n'],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='hoshino-editor-draft.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
 document.addEventListener('keydown',e=>{if(session?.keyboard(e))return;if(/INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName))return;if(e.code==='Space'&&e.target===canvas){e.preventDefault();space=true;return}if(e.key==='Escape'){gesture=null;resetSelection();update('Selection cleared');return}if(e.key==='Delete'){e.preventDefault();remove();return}if(e.ctrlKey||e.metaKey){const k=e.key.toLowerCase();if(k==='z'){e.preventDefault();history(e.shiftKey?'redo':'undo')}else if(k==='y'){e.preventDefault();history('redo')}else if(k==='c'){e.preventDefault();copy()}else if(k==='v'){e.preventDefault();if(clip.length){el('editTool').value='paste';update('Click to paste at destination')}}}});
 document.addEventListener('keyup',e=>{if(e.code==='Space')space=false});window.addEventListener('blur',()=>{space=false;gesture=null;schedule()});
 function draw(){if(!nativeMode())return;ctx.save();ctx.lineWidth=2;const rect=(p,color,fill=false)=>{const x=(p.x-cam.x)*cam.z,y=(p.y-cam.y)*cam.z;ctx.strokeStyle=color;if(fill){ctx.fillStyle=color;ctx.fillRect(x,y,cam.z,cam.z)}else ctx.strokeRect(x+.5,y+.5,cam.z-1,cam.z-1)};
  if(el('showGameplay').checked){for(const c of model.snapshot().cells){if(!c.gameplay)continue;const g=c.gameplay;if(g.entity?.kind==='building'){const a=gameplayEntities.find(e=>e.id===g.entity.id);if(a){ctx.strokeStyle='#63cce7';ctx.strokeRect((c.x-cam.x)*cam.z,(c.y-cam.y)*cam.z,a.w*cam.z,a.h*cam.z);for(const p of api.gameplayFootprint(c,g.entity)||[])rect(p,'#63cce733',true)}}rect(c,g.collision?'#ed5c5c66':g.encounter?'#f5ce6666':'#63cce766',true);if(g.entity){ctx.fillStyle='#e9f8ff';ctx.font=Math.max(10,cam.z*.55)+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(g.entity.kind==='npc'?'N':g.entity.kind==='warp'?'W':g.entity.kind==='building'?'B':'D',(c.x+.5-cam.x)*cam.z,(c.y+.5-cam.y)*cam.z)}}}
  for(const p of selection){rect(p,'#9deaff');const a=CrittersConstruction.spec(model.current(p.x,p.y)?.asset?.assetId);if(a?.directional){ctx.fillStyle='#fff5b0';ctx.font=Math.max(12,cam.z*.65)+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(({N:'↑',E:'→',S:'↓',W:'←'})[a.direction],(p.x+.5-cam.x)*cam.z,(p.y+.5-cam.y)*cam.z)}}
  if(gesture?.tool==='box'){const a=gesture.start,b=gesture.last;ctx.strokeStyle='#9deaff';ctx.setLineDash([5,3]);ctx.strokeRect((Math.min(a.x,b.x)-cam.x)*cam.z,(Math.min(a.y,b.y)-cam.y)*cam.z,(Math.abs(a.x-b.x)+1)*cam.z,(Math.abs(a.y-b.y)+1)*cam.z)}
  else if(gesture?.tool==='move'){for(const p of selection)rect({x:p.x+gesture.last.x-gesture.start.x,y:p.y+gesture.last.y-gesture.start.y},'#f0d68c')}
  else if(['line','outline'].includes(tool())&&hover){try{const a=CrittersConstruction.spec(getAsset()?.id),g=gesture||{tool:tool(),start:hover};for(const p of constructionCells(g,hover,a)){const c=model.current(p.x,p.y),b=CrittersConstruction.spec(c?.asset?.assetId)||api.nativeStructure(p.x,p.y);const ok=c?.editable&&!c.asset||b&&b.family===a.family&&b.style===a.style;rect(p,ok?'#78d69c88':'#e76f6f77',true)}}catch(_){rect(hover,'#e76f6f77',true)}}
  else if(['paint','terrain','erase','forest','thinForest','replantForest','collisionEdit','encounterEdit'].includes(tool())&&hover){let cells=gesture?.cells;if(!cells){const g={cells:new Map()};addBrush(g,hover);cells=g.cells}for(const p of cells.values()){const c=model.current(p.x,p.y),a=getAsset(),ok=['collisionEdit','encounterEdit'].includes(tool())?!!c?.gameplayEligible&&!c.entranceTarget&&!c.asset:tool()==='forest'?(c?.editable&&c.forestEligible&&!c.asset||el('forestMode').value==='boundary'&&c?.asset?.boundary):tool()==='replantForest'?!!c?.asset?.boundary&&(c.editable||c.forestEditable):tool()==='thinForest'?!!c?.asset?.assetId.startsWith('forest:tree:')&&(c.editable||c.forestEditable):tool()==='terrain'?!!c?.terrainEditable&&!!a?.id.startsWith('terrain:')&&CrittersDraft.GROUND.includes(a.id.slice(8)):c?.editable&&(tool()==='paint'?!c.asset&&a?.placeable&&a.terrain.includes(c.terrain):!!c.asset);rect(p,ok?'#78d69c88':'#e76f6f77',true)}}
  session?.draw(ctx);ctx.restore();
 }
 window.addEventListener('beforeunload',e=>{if(session?.unsaved()){e.preventDefault();e.returnValue='';}});
 session=root.createEditorSession({api,model,meta,canvas,cam,proof,point,schedule,sync,update,resetSelection});
 el('editTool').disabled=false;update();return {draw,model};
};
})(window);
