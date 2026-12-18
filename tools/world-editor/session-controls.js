/* Local draft recovery and isolated walkthrough controls. */
(function(root){
'use strict';
root.createEditorSession=function({api,model,meta,canvas,cam,proof,point,schedule,sync,update,resetSelection}){
 const el=id=>document.getElementById(id),P=root.CrittersPersistence,store=P.createLargeStore(root.indexedDB,localStorage);
 let importing=false,walk=null,armed=false,saveFailed=false,started=false,saving=false,pending=false,saveTimer=null,saveQueue=Promise.resolve();
 const packed=()=>P.pack(model.snapshot(),proof);
 let revisionChoices=[];
 const revisionIdentity=r=>JSON.stringify([r.at,r.label,r.draft.sourceRevision,r.draft.cells.length]);
 async function refresh(){
  const v=await store.read(),list=el('revisionList'),selected=list.value===''?null:revisionChoices[Number(list.value)];
  revisionChoices=v.revisions.slice();list.replaceChildren(new Option('Choose revision',''));
  revisionChoices.forEach((r,i)=>list.append(new Option(r.label+' · '+r.at,String(i))));
  if(selected){const exact=revisionChoices.indexOf(selected),matches=revisionChoices.map((r,i)=>revisionIdentity(r)===revisionIdentity(selected)?i:-1).filter(i=>i>=0);if(exact>=0)list.value=String(exact);else if(matches.length===1)list.value=String(matches[0]);}
  el('recoverDraft').disabled=!v.current;el('backupAutosave').disabled=!v.current;el('restoreRevision').disabled=!v.revisions.length;el('backupStatus').textContent=v.current&&v.current.draft.sourceRevision!==proof.revision?'Saved draft is from an earlier revision. Download a backup, then try Recover autosave to check compatibility.':'';return v;
 }
 // Coalesce rapid edits before allocating a full snapshot. Explicit backup,
 // restore and checkpoint actions flush the pending revision immediately.
 function save(){pending=true;el('saveStatus').textContent='Autosave pending…';if(saveTimer!==null)clearTimeout(saveTimer);saveTimer=setTimeout(()=>{saveTimer=null;flushSave()},350);return saveQueue;}
 async function flushSave(){
  if(saveTimer!==null){clearTimeout(saveTimer);saveTimer=null;}
  if(saving){await saveQueue;if(pending)return flushSave();return;}
  if(!pending)return;
  saving=true;saveQueue=(async()=>{try{while(pending){pending=false;const p=packed();const v=await store.read();if(!started&&v.current?.draft?.cells?.length&&(v.current.draft.sourceRevision!==p.sourceRevision||v.current.draft.cells.length!==p.cells.length||!v.current.draft.cells.every((c,i)=>JSON.stringify(c)===JSON.stringify(p.cells[i]))))await store.checkpoint(v.current.draft,'Before new session');const r=await store.save(p);started=true;saveFailed=false;el('saveStatus').textContent='Autosaved '+r.at;}await refresh();}catch(e){saveFailed=true;el('saveStatus').textContent='Autosave failed: '+e.message+' · Export a backup'}finally{saving=false;}})();await saveQueue;if(pending)return flushSave();
 }
 function download(p,name){const url=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)+'\n'],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 async function checkRevision(){const now=root.readEditorBaseline?await root.readEditorBaseline():await fetch('/__editor/baseline',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Cannot verify current source revision');return r.json()});if(now.revision!==proof.revision)throw Error('Source changed while editor was open; export a backup and restart');}
 async function restore(p,{merge=false}={}){
  if(importing||walk||armed)return;importing=true;el('saveStatus').textContent='Checking native occupancy and revision…';
  const old=model.snapshot();let applied=false;
  try{await flushSave();await checkRevision();const {cells:incoming,migrated}=proof.hosted?P.prepareHostedImport(p,proof,meta.width,meta.height):{cells:P.validate(p,proof,meta.width,meta.height),migrated:false};
   const cells=merge?P.mergeCells(old.cells,incoming):incoming;
   // Choosing a file already authorizes import into an empty workspace. Avoid a
   // second native confirmation dialog (some embedded browsers suppress it).
   el('saveStatus').textContent='Checking '+cells.length+' edited cells…';if(!await api.prepareDraft(cells))throw Error('Could not recapture all native cells');
   let recovered=false,normalError='';
   // Try the normal atomic path first, including the independent runtime checks.
   try{model.restore(cells);applied=true;api.setDraft(model.snapshot());}
   catch(err){
    normalError=err.message;if(applied){if(model.status().revision!==old.revision)model.undo();api.setDraft(old);applied=false;}
    if(!proof.hosted||cells.some(c=>Object.hasOwn(c,'gameplay')))throw err;
    const visual=P.visualRecovery(cells);
    model.restore(visual);applied=true;api.setDraft(model.snapshot());recovered=true;
   }
   // Back up original envelopes only after all import checks succeeded; never
   // overwrite autosave with a rejected file.
   if(old.cells.length)await store.checkpoint(P.pack(old,proof),merge?'Before merge':'Before restore');
   if(migrated||recovered)await store.checkpoint(p,'Original draft before recovery');
   let note='';if(migrated||recovered){const r=api.validateDraft(model.snapshot());note=' · '+r.totalIssues+' review issues (use Review panel)';}
   resetSelection();sync((recovered?'Visual draft recovered':merge?'Drafts merged':migrated?'Earlier draft imported':'Draft restored')+'; '+cells.length+' cells'+note+(recovered?' · Native collision unchanged. Original check: '+normalError:''));
   if((migrated||recovered)&&cells.length)center(cells[0]);}
  catch(e){if(applied&&model.status().revision!==old.revision){model.undo();api.setDraft(old)}el('saveStatus').textContent='Restore rejected: '+e.message;update('Import failed: '+e.message+' · Original file unchanged.')}
  finally{importing=false}
 }
 el('saveCheckpoint').onclick=async()=>{try{if(importing||walk||armed)return;await flushSave();const r=await store.checkpoint(packed(),el('revisionName').value.trim()||'Checkpoint');started=true;saveFailed=false;el('saveStatus').textContent='Saved checkpoint '+r.at;await refresh()}catch(e){el('saveStatus').textContent=e.message}};
 el('recoverDraft').onclick=async()=>{try{await flushSave();const v=await store.read();if(v.current&&(!model.status().cells||confirm('Replace current draft with autosave?')))restore(v.current.draft)}catch(e){el('saveStatus').textContent=e.message}};
 el('restoreRevision').onclick=async()=>{try{const value=el('revisionList').value;if(value==='')return;const selected=revisionChoices[Number(value)];if(!selected)throw Error('Selected checkpoint is no longer available');await flushSave();if(!model.status().cells||confirm('Replace current draft with saved revision?'))await restore(selected.draft)}catch(e){el('saveStatus').textContent=e.message}};
 el('draftImport').onchange=async()=>{const file=el('draftImport').files[0];el('draftImport').value='';if(!file)return;try{if(file.size>P.MAX_BYTES)throw Error('Draft file too large');const raw=JSON.parse(await file.text());const p=['critters-hoshino-reviewed-local-draft','critters-hoshino-reviewed-online-draft'].includes(raw.format)?raw.draft:raw;const merge=!!el('mergeDraft')?.checked;if(model.status().cells&&!merge&&!confirm('Replace the current draft?'))return;await restore(p,{merge})}catch(e){el('saveStatus').textContent=e.message;update('Import failed: '+e.message)}};
 el('draftExport').onclick=()=>{try{download(packed(),'hoshino-editor-draft.json');update('Draft exported. Keep the JSON file as a backup.')}catch(e){update(e.message)}};
 el('backupAutosave').onclick=async()=>{try{await flushSave();const v=await store.read();if(v.current)download(v.current.draft,'hoshino-saved-draft-backup.json')}catch(e){el('backupStatus').textContent=e.message}};
 el('sceneryEvidenceExport').onclick=async()=>{try{if(importing||walk||armed)return;importing=true;await flushSave();await checkRevision();const draft=packed();el('reviewStatus').textContent='Inspecting native scenery, terrain, habitats, construction, objects and gameplay rules…';const evidence=await api.sceneryEvidence(draft.cells);download({format:'critters-native-scenery-evidence',version:1,draft,...evidence},'hoshino-native-scenery-evidence.json');el('reviewStatus').textContent='Exported '+evidence.baselines.length+' native world-edit baselines · not published'}catch(e){el('reviewStatus').textContent=e.message}finally{importing=false}};
 // Inspection-only input: keep the original envelope, never restore, migrate,
 // autosave, or change the active workspace. Matching world bytes are mandatory.
 el('evidenceDraftFile').onchange=async()=>{
  const input=el('evidenceDraftFile'),file=input.files[0];input.value='';
  if(!file||importing||walk||armed)return;importing=true;
  const status=el('reviewStatus');
  try{
   if(file.size>P.MAX_BYTES)throw Error('Draft file too large');
   status.textContent='Checking original draft and native baseline…';
   const raw=JSON.parse(await file.text()),original=['critters-hoshino-reviewed-local-draft','critters-hoshino-reviewed-online-draft'].includes(raw.format)?raw.draft:raw;
   await flushSave();await checkRevision();
   // Unlike workspace import, the exact original source revision is retained.
   // validate still checks the original envelope against the current world proof.
   if(typeof original?.sourceRevision!=='string'||!original.sourceRevision)throw Error('Missing original draft revision');
   const cells=P.validate(original,{...proof,revision:original.sourceRevision},meta.width,meta.height);
   if(!cells.length)throw Error('The selected draft is empty');
   status.textContent='Inspecting '+cells.length+' original draft cells without importing…';
   const evidence=await api.sceneryEvidence(cells);
   if(!Array.isArray(evidence.baselines)||!Array.isArray(evidence.assets))throw Error('Incomplete native evidence response');
   await checkRevision();
   download({format:'critters-native-scenery-evidence',version:1,draft:original,...evidence,inspectedSourceRevision:proof.revision},'hoshino-native-scenery-evidence.json');
   status.textContent='Exported '+evidence.baselines.length+' native world-edit baselines from original file · workspace unchanged · not published';
  }catch(e){status.textContent='File evidence rejected: '+e.message+' · Original file and workspace unchanged'}
  finally{importing=false}
 };
 el('habitatExport').onclick=async()=>{try{if(importing||walk||armed)return;await checkRevision();const plan=api.habitatCompilePlan(model.snapshot().cells);download({...plan,sourceRevision:proof.revision,base:proof.manifest},'hoshino-native-habitat-plan.json');el('reviewStatus').textContent='Exported '+plan.operations.length+' habitat operations for isolated native candidate compilation. Not published.'}catch(e){el('reviewStatus').textContent=e.message}};
 el('reviewExport').onclick=async()=>{try{if(importing||walk||armed)return;await checkRevision();const p=packed(),r=api.validateDraft(model.snapshot());if((r.totalErrors??r.issues.filter(i=>i.severity==='error').length)>0||r.checkedWindows!==r.totalWindows)throw Error('Resolve validation errors and unchecked windows before review export');download(proof.hosted?{...P.review(p,r),format:'critters-hoshino-reviewed-online-draft'}:P.review(p,r),proof.hosted?'hoshino-reviewed-online-draft.json':'hoshino-reviewed-local-draft.json');el('reviewStatus').textContent='Exported review bundle · '+r.totalIssues+' issues · not a production patch'}catch(e){el('reviewStatus').textContent=e.message}};
 function center(p){cam.z=Math.max(20,cam.z);cam.x=Math.max(0,Math.min(meta.width-canvas.width/cam.z,p.x+.5-canvas.width/cam.z/2));cam.y=Math.max(0,Math.min(meta.height-canvas.height/cam.z,p.y+.5-canvas.height/cam.z/2));schedule()}
 let log=[],stats={steps:0,blocked:0,transitions:0,habitats:0},settings=null,roomCamera=null,room=null,report=null,lastAudit=[],spawn=null,previousCamera=null;
 const optionIds=['walkBadges','walkStarter','walkRival','walkCutter','walkWater','walkOwned','walkParagon','walkStory'];
 function options(){return {badges:Number(el('walkBadges').value),starter:el('walkStarter').checked,rival:el('walkRival').checked,cutter:el('walkCutter').checked,water:el('walkWater').checked,owned:el('walkOwned').checked,paragon:el('walkParagon').checked,story:el('walkStory').checked}}
 function controls(active){for(const id of optionIds)el(id).disabled=active;for(const id of ['walkPreset','walkRestart','walkInteract','walkAudit'])el(id).disabled=id==='walkPreset'?active:!walk;el('walkStop').disabled=!active;el('walkStart').disabled=active||document.body.dataset.progressiveStage!==undefined;el('walkReport').disabled=!report&&!walk;}
 function note(kind,message,position=walk){log.push({kind,message,position:position?{...position}:null,at:new Date().toISOString()});if(log.length>1000)log.shift();const list=el('walkLog');list.replaceChildren(...log.slice(-12).reverse().map(v=>{const li=document.createElement('li');li.textContent=v.kind+': '+v.message;return li}));el('walkCounters').textContent=stats.steps+' steps · '+stats.blocked+' blocked · '+stats.transitions+' door transitions · '+stats.habitats+' habitat contacts';}
 function snapshotReport(){return {format:'critters-editor-playtest-report',version:1,sourceRevision:proof.revision,settings,spawn,stats:{...stats},events:log.slice(),npcAudit:lastAudit.slice(),limitations:['Simulation, not an acceptance test','No battles, rewards, actual encounters, cave traversal or save writes','Draft elevation and complex linked relocation may require native compiler']}}
 function lock(on){if(on)document.body.dataset.walkTest='true';else delete document.body.dataset.walkTest;for(const q of ['.library','#advancedPanel','#progressivePanel','#bulkPanel','#gatePanel','#gameplayPanel','#draftPanel','#selectionPanel','#chestPanel']){const e=document.querySelector(q);if(e)e.inert=on}for(const id of ['openInteriors','openDrafts','editTool','editClear','editUndo','editRedo','editCopy','editDelete']){const e=el(id);if(e)e.inert=on;}if(on&&el('advancedTool'))el('advancedTool').value='off';if(on)el('chestCancel')?.click();}
 function stop(){if(walk)report=snapshotReport();api.stopWalk();walk=null;armed=false;room=null;roomCamera=null;lock(false);controls(false);if(previousCamera){Object.assign(cam,previousCamera);previousCamera=null}el('walkStatus').textContent='Walk test stopped · draft and adventure save unchanged';schedule()}
 el('walkStart').onclick=()=>{if(importing||document.body.dataset.progressiveStage!==undefined)return;armed=true;settings=options();log=[];lastAudit=[];stats={steps:0,blocked:0,transitions:0,habitats:0};report=null;spawn=null;previousCamera={...cam};lock(true);controls(true);el('walkStatus').textContent='Click a walkable outdoor tile to start';el('walkPanel').scrollIntoView({block:'nearest'});canvas.focus()};
 el('walkStop').onclick=stop;
 el('walkPreset').onchange=()=>{const v=el('walkPreset').value;if(v==='custom')return;const n=Number(v);el('walkBadges').value=n;el('walkStarter').checked=v!=='0';el('walkRival').checked=v!=='0';el('walkCutter').checked=n>=1;el('walkWater').checked=n>=3;el('walkOwned').checked=n>=4;el('walkParagon').checked=n>=8;el('walkStory').checked=n>=8;};
 for(const id of optionIds)el(id).onchange=()=>{el('walkPreset').value='custom'};
 function viewPosition(){if(!walk)return;if(walk.inside){if(!room||room.id!==walk.map){room=api.walkRoom();roomCamera={x:0,y:0,z:Math.max(12,Math.min(64,Math.max(20,Math.sqrt(canvas.width*canvas.height/18000)+1)))};}const z=roomCamera.z;roomCamera.x=Math.max(0,Math.min(Math.max(0,room.w-canvas.width/z),walk.x+.5-canvas.width/(2*z)));roomCamera.y=Math.max(0,Math.min(Math.max(0,room.h-canvas.height/z),walk.y+.5-canvas.height/(2*z)));schedule()}else{room=null;roomCamera=null;center(walk)}}
 function result(r,kind='move'){if(!r)return;walk=r.position;if(!r.moved){stats.blocked++;note('Blocked',r.reason||'Collision');el('walkStatus').textContent=r.reason||'Movement blocked';}else{if(r.transition){stats.transitions++;note('Entrance',r.transition+' · '+walk.map);}else{stats.steps++;note(r.jump?'Ledge':'Walk',walk.x+', '+walk.y);}if(r.encounter){stats.habitats++;note('Habitat',r.encounter);}el('walkStatus').textContent=(walk.inside?walk.name:'Outdoor')+' · '+walk.x+', '+walk.y+(r.encounter?' · habitat: '+r.encounter:'');}viewPosition();controls(true)}
 function advance(dx,dy){try{result(api.stepWalk(dx,dy))}catch(e){note('Error',e.message);el('walkStatus').textContent=e.message}}
 function interact(){try{const e=api.walkEntrance();if(!e||e.reason){stats.blocked++;note('Entrance blocked',e?.reason||'No entrance');el('walkStatus').textContent=e?.reason||'No entrance';return}const r=e.exit?null:root.CrittersPlaytestInterior?.(e.roomId)||api.interiorSnapshot(e.roomId);result(api.walkEnter(r),'entrance');}catch(e){note('Error',e.message);el('walkStatus').textContent=e.message}}
 el('walkInteract').onclick=interact;
 el('walkRestart').onclick=()=>{if(!spawn)return;try{api.stopWalk();walk=api.startWalk(spawn.x,spawn.y,settings);note('Restart','Returned to starting tile');viewPosition();controls(true)}catch(e){el('walkStatus').textContent=e.message;stop()}};
 el('walkAudit').onclick=()=>{if(!walk)return;try{if(walk.inside)throw Error('NPC patrol audit currently covers outdoor maps only');lastAudit=api.walkNpcAudit();const issues=lastAudit.flatMap(n=>n.issues.map(i=>n.name+': '+i.x+', '+i.y+' · '+i.reason));note('NPC audit',lastAudit.length+' patrols; '+issues.length+' potential issues');for(const msg of issues.slice(0,30))note('NPC issue',msg);el('walkStatus').textContent=lastAudit.length+' patrols checked · '+issues.length+' potential issues';}catch(e){el('walkStatus').textContent=e.message}};
 el('walkReport').onclick=()=>{const r=walk?snapshotReport():report;if(r)download(r,'hoshino-editor-playtest-report.json')};
 function pointer(e){if(!importing&&!armed&&!walk)return false;e.preventDefault();e.stopImmediatePropagation();if(armed&&e.button===0){try{const p=point(e);walk=api.startWalk(Math.floor(cam.x+p.x/cam.z),Math.floor(cam.y+p.y/cam.z),settings);spawn={x:walk.x,y:walk.y};armed=false;note('Start','Simulation started at '+walk.x+', '+walk.y);el('walkStatus').textContent='Walk test active · arrows / WASD · E or Enter to use entrance';viewPosition();controls(true);canvas.focus()}catch(err){el('walkStatus').textContent=err.message}}return true}
 function keyboard(e){if(!importing&&!armed&&!walk)return false;if(e.key==='Escape'&&(walk||armed)){e.preventDefault();stop();return true}if(/INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target?.tagName))return true;if(walk){const d=({ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]})[e.key.length===1?e.key.toLowerCase():e.key];if(d){e.preventDefault();advance(...d)}else if(['e','E','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)interact()}}return true}
 function draw(ctx){if(!walk)return;const camera=walk.inside?roomCamera:cam;if(walk.inside&&room){api.renderInterior(canvas,room.id,room,camera,{still:el('animation').getAttribute('aria-pressed')==='false',night:el('lighting').getAttribute('aria-pressed')==='true'});root.CrittersChestEditor?.drawInterior(ctx,room,camera);}const x=(walk.x+.5-camera.x)*camera.z,y=(walk.y+.5-camera.y)*camera.z;ctx.save();ctx.fillStyle='#ffdd86';ctx.strokeStyle='#34291d';ctx.beginPath();ctx.arc(x,y,Math.max(5,camera.z*.32),0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore()}
 refresh().then(v=>{if(!saving)el('saveStatus').textContent=v.current?'Saved draft available · Recover autosave':'IndexedDB autosave ready'}).catch(e=>{el('saveStatus').textContent=e.message;saveFailed=true});
 controls(false);
 const projectExterior={
  read:packed,
  async prepare(p){if(importing||armed||walk)throw Error('End the current import or walk test first');await flushSave();await checkRevision();if(!p?.sourceRevision||typeof p.sourceRevision!=='string')throw Error('Missing exterior source revision');const cells=P.validate(p,{...proof,revision:p.sourceRevision},meta.width,meta.height);if(cells.length&&!await api.prepareDraft(cells))throw Error('Could not inspect exterior draft cells');return cells;},
  apply(cells){const old=model.snapshot();try{model.restore(cells);api.setDraft(model.snapshot());resetSelection();update('Project exterior restored in memory');}catch(e){if(model.snapshot().revision!==old.revision){model.undo();api.setDraft(old);}throw e;}},
  async persist(){save();await flushSave();return !saveFailed;},
  busy:()=>!!(importing||armed||walk||saving)
 };
 return {projectExterior,save,pointer,keyboard,draw,busy:()=>!!(importing||armed||walk),unsaved:()=>!!pending||!!saving||saveFailed&&model.status().cells>0};
};
})(window);
