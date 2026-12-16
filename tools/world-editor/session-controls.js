/* Local draft recovery and isolated walkthrough controls. */
(function(root){
'use strict';
root.createEditorSession=function({api,model,meta,canvas,cam,proof,point,schedule,sync,update,resetSelection}){
 const el=id=>document.getElementById(id),P=root.CrittersPersistence,store=P.createLargeStore(root.indexedDB,localStorage);
 let importing=false,walk=null,armed=false,saveFailed=false,started=false,saving=false,pending=null,saveQueue=Promise.resolve();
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
 function save(){
  pending=packed();el('saveStatus').textContent='Saving draft to IndexedDB…';
  if(saving)return saveQueue;
  saving=true;
  saveQueue=(async()=>{
   try{while(pending){const p=pending;pending=null;const v=await store.read();if(!started&&v.current?.draft?.cells?.length&&(v.current.draft.sourceRevision!==p.sourceRevision||v.current.draft.cells.length!==p.cells.length||!v.current.draft.cells.every((c,i)=>JSON.stringify(c)===JSON.stringify(p.cells[i])))){await store.checkpoint(v.current.draft,'Before new session')}
    const r=await store.save(p);started=true;saveFailed=false;el('saveStatus').textContent='Autosaved '+r.at;await refresh();
   }
   }catch(e){saveFailed=true;el('saveStatus').textContent='Autosave failed: '+e.message+' · Export a backup'}
   finally{saving=false}
  })();return saveQueue;
 }
 function download(p,name){const url=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)+'\n'],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 async function checkRevision(){const now=root.readEditorBaseline?await root.readEditorBaseline():await fetch('/__editor/baseline',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Cannot verify current source revision');return r.json()});if(now.revision!==proof.revision)throw Error('Source changed while editor was open; export a backup and restart');}
 async function restore(p,{merge=false}={}){
  if(importing||walk||armed)return;importing=true;el('saveStatus').textContent='Checking native occupancy and revision…';
  const old=model.snapshot();let applied=false;
  try{await saveQueue;await checkRevision();const {cells:incoming,migrated}=proof.hosted?P.prepareHostedImport(p,proof,meta.width,meta.height):{cells:P.validate(p,proof,meta.width,meta.height),migrated:false};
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
 el('saveCheckpoint').onclick=async()=>{try{if(importing||walk||armed)return;await saveQueue;const r=await store.checkpoint(packed(),el('revisionName').value.trim()||'Checkpoint');started=true;saveFailed=false;el('saveStatus').textContent='Saved checkpoint '+r.at;await refresh()}catch(e){el('saveStatus').textContent=e.message}};
 el('recoverDraft').onclick=async()=>{try{await saveQueue;const v=await store.read();if(v.current&&(!model.status().cells||confirm('Replace current draft with autosave?')))restore(v.current.draft)}catch(e){el('saveStatus').textContent=e.message}};
 el('restoreRevision').onclick=async()=>{try{const value=el('revisionList').value;if(value==='')return;const selected=revisionChoices[Number(value)];if(!selected)throw Error('Selected checkpoint is no longer available');await saveQueue;if(!model.status().cells||confirm('Replace current draft with saved revision?'))await restore(selected.draft)}catch(e){el('saveStatus').textContent=e.message}};
 el('draftImport').onchange=async()=>{const file=el('draftImport').files[0];el('draftImport').value='';if(!file)return;try{if(file.size>P.MAX_BYTES)throw Error('Draft file too large');const raw=JSON.parse(await file.text());const p=['critters-hoshino-reviewed-local-draft','critters-hoshino-reviewed-online-draft'].includes(raw.format)?raw.draft:raw;const merge=!!el('mergeDraft')?.checked;if(model.status().cells&&!merge&&!confirm('Replace the current draft?'))return;await restore(p,{merge})}catch(e){el('saveStatus').textContent=e.message;update('Import failed: '+e.message)}};
 el('draftExport').onclick=()=>{try{download(packed(),'hoshino-editor-draft.json');update('Draft exported. Keep the JSON file as a backup.')}catch(e){update(e.message)}};
 el('backupAutosave').onclick=async()=>{try{await saveQueue;const v=await store.read();if(v.current)download(v.current.draft,'hoshino-saved-draft-backup.json')}catch(e){el('backupStatus').textContent=e.message}};
 el('sceneryEvidenceExport').onclick=async()=>{try{if(importing||walk||armed)return;importing=true;await saveQueue;await checkRevision();const draft=packed();el('reviewStatus').textContent='Inspecting native scenery, terrain, habitats, construction, objects and gameplay rules…';const evidence=await api.sceneryEvidence(draft.cells);download({format:'critters-native-scenery-evidence',version:1,draft,...evidence},'hoshino-native-scenery-evidence.json');el('reviewStatus').textContent='Exported '+evidence.baselines.length+' native world-edit baselines · not published'}catch(e){el('reviewStatus').textContent=e.message}finally{importing=false}};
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
   await saveQueue;await checkRevision();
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
 function stop(){api.stopWalk();walk=null;armed=false;el('walkStop').disabled=true;el('walkStart').disabled=false;el('walkStatus').textContent='Walk test stopped · draft unchanged';schedule()}
 el('walkStart').onclick=()=>{if(importing)return;armed=true;el('walkStart').disabled=true;el('walkStop').disabled=false;el('walkStatus').textContent='Click a walkable tile to start';canvas.focus()};
 el('walkStop').onclick=stop;
 function advance(dx,dy){const r=api.stepWalk(dx,dy);if(!r)return;walk=r.position;el('walkStatus').textContent=r.moved?'Walk test · '+walk.x+', '+walk.y+(r.encounter?' · draft habitat':''):'Blocked by native or draft collision';center(walk)}
 function pointer(e){if(!importing&&!armed&&!walk)return false;e.preventDefault();e.stopImmediatePropagation();if(armed&&e.button===0){try{const p=point(e);walk=api.startWalk(Math.floor(cam.x+p.x/cam.z),Math.floor(cam.y+p.y/cam.z));armed=false;el('walkStatus').textContent='Walk test active · arrows / WASD';center(walk);canvas.focus()}catch(err){el('walkStatus').textContent=err.message}}return true}
 function keyboard(e){if(!importing&&!armed&&!walk)return false;if(e.key==='Escape'&&(walk||armed)){e.preventDefault();stop();return true}if(walk){const d=({ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]})[e.key];if(d){e.preventDefault();advance(...d)}}return true}
 function draw(ctx){if(!walk)return;const x=(walk.x+.5-cam.x)*cam.z,y=(walk.y+.5-cam.y)*cam.z;ctx.save();ctx.fillStyle='#ffdd86';ctx.strokeStyle='#34291d';ctx.beginPath();ctx.arc(x,y,Math.max(5,cam.z*.32),0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore()}
 refresh().then(v=>{if(!saving)el('saveStatus').textContent=v.current?'Saved draft available · Recover autosave':'IndexedDB autosave ready'}).catch(e=>{el('saveStatus').textContent=e.message;saveFailed=true});
 el('walkStart').disabled=false;
 return {save,pointer,keyboard,draw,busy:()=>!!(importing||armed||walk),unsaved:()=>!!saving||saveFailed&&model.status().cells>0};
};
})(window);
