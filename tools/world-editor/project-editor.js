/* 11.34.11 unified editor project snapshots. Not a live-world publication format. */
(function(root){
'use strict';
const FORMAT='critters-editor-project',VERSION=1,MAX_BYTES=256*1024*1024,MAX_CHECKPOINTS=4;
const keys=['exterior','interiors','progressive','advanced','chests','templates'];
const labels={exterior:'Exterior draft',interiors:'Interior draft',progressive:'Homestead stages',advanced:'NPCs and collision',chests:'Treasure chests',templates:'Interior templates'};
const filenames={exterior:'hoshino-editor-draft.json',interiors:'hoshino-interior-draft.json',progressive:'hoshino-progressive-areas.json',advanced:'hoshino-collision-npc-draft.json',chests:'hoshino-treasure-chests.json',templates:'hoshino-interior-templates.json'};
const copy=v=>JSON.parse(JSON.stringify(v));
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const same=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
function validate(p,proof){
 if(p?.format!==FORMAT||p.version!==VERSION||!Array.isArray(p.base)||!same(p.base,proof.manifest)||typeof p.sourceRevision!=='string'||!p.sourceRevision||!p.sections||Array.isArray(p.sections)||!same(Object.keys(p.sections).sort(),keys.slice().sort()))throw Error('Invalid project version, sections or world baseline. No edits applied.');
 for(const k of keys){
  const v=p.sections[k];if(k==='templates'){if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Invalid room templates');continue}
  if(k==='progressive'&&v===null)continue;
  const expected={exterior:['critters-hoshino-editor-draft',2,'cells'],interiors:['critters-interior-draft',1,'rooms'],progressive:['critters-progressive-area-draft',1,'stages'],advanced:['critters-advanced-world-draft',1,'operations'],chests:['critters-treasure-chests',1,'chests']}[k];
  if(v?.format!==expected[0]||v.version!==expected[1]||!same(v.base,proof.manifest)||!Array.isArray(v[expected[2]]))throw Error('Invalid '+labels[k]+' section');
  if(k==='progressive'&&(v.stages.length!==5||!Array.isArray(v.boundary)||!v.boundary.length))throw Error('Project requires all five homestead stages');
 }
 return p;
}
function counts(p){const s=p.sections;return {exterior:s.exterior.cells.length,interiors:s.interiors.rooms.length,progressive:s.progressive?s.progressive.boundary.length+' tiles / '+s.progressive.stages.reduce((n,x)=>n+x.cells.length,0)+' edits':'Not defined',advanced:s.advanced.operations.length,chests:s.chests.chests.length,templates:Object.keys(s.templates).length};}
function jsonBlob(v){const b=new Blob([JSON.stringify(v)+'\n'],{type:'application/json'});if(b.size>MAX_BYTES)throw Error('Project exceeds the 256 MiB backup limit; use individual exports');return b}
function download(v,name){const b=jsonBlob(v),url=URL.createObjectURL(b),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}
function store(){
 const db=new Promise((resolve,reject)=>{if(!root.indexedDB)return reject(Error('IndexedDB unavailable'));const r=root.indexedDB.open('critters-editor-projects-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('projects');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error||Error('Cannot open project backups'));r.onblocked=()=>reject(Error('Project backup database blocked'))});db.catch(()=>{});
 async function read(){const d=await db;return new Promise((resolve,reject)=>{const t=d.transaction('projects','readonly'),r=t.objectStore('projects').get('checkpoints');r.onsuccess=()=>resolve(r.result||[]);r.onerror=()=>reject(r.error)})}
 async function write(v){const d=await db;return new Promise((resolve,reject)=>{const t=d.transaction('projects','readwrite');t.objectStore('projects').put(v,'checkpoints');t.oncomplete=resolve;t.onerror=t.onabort=()=>reject(t.error||Error('Project checkpoint write failed'))})}
 async function add(project,label){const list=await read(),entry={id:root.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),at:new Date().toISOString(),label:String(label||'Project checkpoint').slice(0,80),project};const next=[entry,...list].slice(0,MAX_CHECKPOINTS);await write(next);return entry}
 return {read,write,add};
}
root.createProjectEditor=function({proof,adapters,canvas,schedule}){
 const el=id=>document.getElementById(id),db=store();let busy=false,incoming=null,checkpoints=[];
 const panel=document.createElement('section');panel.id='projectPanel';panel.className='panel';panel.innerHTML='<h3>Project backups</h3><p class="help">One JSON file contains the active exterior, interiors, all homestead stages, NPC/collision edits, treasure chests and room templates. Recover any earlier exterior autosave before backing up. Does not include adventure saves or publish changes.</p><div class="paging"><button id="projectExport">Export complete project</button><button id="projectImport">Open project backup</button></div><input id="projectFile" type="file" accept=".json,application/json" hidden><p id="projectSummary" class="help"></p><div class="paging"><button id="projectRestore" disabled>Restore opened project</button><button id="projectDiscard" disabled>Discard preview</button></div><label>Extract individual draft <select id="projectPart"></select></label><button id="projectExtract">Export selected section</button><h3>Local recovery checkpoints</h3><label>Name <input id="projectName" maxlength="80" placeholder="Checkpoint name"></label><button id="projectCheckpoint">Save complete checkpoint</button><select id="projectHistory" aria-label="Complete project checkpoints"><option value="">Choose checkpoint</option></select><div class="paging"><button id="projectRecover" disabled>Preview checkpoint</button><button id="projectDownload" disabled>Download checkpoint</button><button id="projectDelete" disabled>Delete checkpoint</button></div><small id="projectStatus" role="status"></small>';
 el('inspector').append(panel);
 for(const k of keys)el('projectPart').append(new Option(labels[k],k));
 const status=m=>el('projectStatus').textContent=m;
 function readiness(){if(document.body.dataset.walkTest||document.body.dataset.progressiveStage!==undefined||keys.some(k=>adapters[k].busy?.()))throw Error('Finish current edits, autosave, import, interior or playtest before managing the project');}
 function capture(){const sections=Object.fromEntries(keys.map(k=>[k,adapters[k].read()]));return validate(copy({format:FORMAT,version:VERSION,base:proof.manifest,sourceRevision:proof.revision,createdAt:new Date().toISOString(),sections}),proof)}
 function summary(p){const c=counts(p);return keys.map(k=>labels[k]+': '+c[k]).join(' · ');}
 function show(){el('projectSummary').textContent=incoming?'Opened backup (not applied): '+summary(incoming)+(incoming.sourceRevision!==proof.revision?' · earlier code revision; native checks required':''):'No backup opened. Exports use the active workspace.';el('projectRestore').disabled=busy||!incoming;el('projectDiscard').disabled=busy||!incoming;}
 function lock(on){busy=on;if(on)document.body.dataset.projectBusy='true';else delete document.body.dataset.projectBusy;for(const e of [el('workspace'),document.querySelector('header')])if(e)e.inert=on;show();}
 async function refresh(){checkpoints=await db.read();const list=el('projectHistory'),v=list.value;list.replaceChildren(new Option('Choose checkpoint',''),...checkpoints.map(c=>new Option(c.label+' · '+c.at,c.id)));if(checkpoints.some(c=>c.id===v))list.value=v;historyButtons();}
 function historyButtons(){const yes=!!checkpoints.find(c=>c.id===el('projectHistory').value);for(const id of ['projectRecover','projectDownload','projectDelete'])el(id).disabled=!yes;}
 async function run(fn,{locked=false}={}){if(busy)return;busy=true;try{await adapters.progressive.ready();readiness();if(locked)lock(true);await fn();}catch(e){status(e.message)}finally{if(locked)lock(false);else{busy=false;show()}schedule()}}
 async function restore(p){
  validate(p,proof);jsonBlob(p);const before=capture();
  // Preparation of interiors is deliberately after exterior application, since
  // newly drafted buildings introduce interior IDs. No storage writes yet.
  const prepared={};
  for(const k of keys.filter(k=>k!=='interiors')){status('Checking '+labels[k]+'…');prepared[k]=await adapters[k].prepare(p.sections[k])}
  const checkpoint=await db.add(before,'Before project restore');
  status('Recovery checkpoint saved. Applying project in dependency order…');
  const applied=[];
  try{
   for(const k of keys){if(k==='interiors')prepared[k]=await adapters[k].prepare(p.sections[k]);if(adapters[k].check)await adapters[k].check(prepared[k]);applied.push(k);await adapters[k].apply(prepared[k]);}
  }catch(e){
   const failures=[];for(const k of keys.filter(k=>applied.includes(k)))try{await adapters[k].apply(await adapters[k].prepare(before.sections[k]))}catch(err){failures.push(labels[k]+': '+err.message)}
   try{await refresh()}catch(err){}
   throw Error('Restore rejected: '+e.message+(failures.length?' · Rollback incomplete: '+failures.join('; ')+' · Recovery checkpoint '+checkpoint.at+' retained.':' · Previous draft contents restored; recovery checkpoint retained.'));
  }
  // Multiple pre-existing stores cannot share a single transaction. Keep the
  // complete incoming snapshot as the recoverable source of truth on failure.
  const failures=[];for(const k of keys)try{if(!await adapters[k].persist())failures.push(labels[k])}catch(e){failures.push(labels[k])}
  if(failures.length){let saved=false;try{await db.add(p,'Restored project — autosave retry');saved=true}catch(e){}status('Project restored in memory. Autosave failed: '+failures.join(', ')+'. '+(saved?'Complete recovery checkpoint saved. ':'')+'Export complete project before closing.');}
  else status('Complete project restored and autosaved · '+summary(capture()));
  incoming=null;show();try{await refresh()}catch(e){}
 }
 el('projectExport').onclick=()=>run(()=>{const p=capture();download(p,'hoshino-editor-project.json');status('Complete project exported · '+summary(p))});
 el('projectImport').onclick=()=>el('projectFile').click();
 el('projectFile').onchange=()=>{const f=el('projectFile').files[0];el('projectFile').value='';if(!f)return;run(async()=>{if(f.size>MAX_BYTES)throw Error('Project exceeds 256 MiB');const p=validate(JSON.parse(await f.text()),proof);incoming=p;show();status('Backup opened. Review counts, then choose Restore opened project. Workspace unchanged.')})};
 el('projectRestore').onclick=()=>run(async()=>{if(!incoming)return;if(!confirm('Replace all active project sections? A complete local checkpoint will be saved first.'))return;await restore(incoming)},{locked:true});
 el('projectDiscard').onclick=()=>{incoming=null;show();status('Backup preview discarded')};
 el('projectExtract').onclick=()=>run(()=>{const k=el('projectPart').value,p=incoming||capture(),v=p.sections[k];if(v===null)throw Error('No progressive area defined');download(k==='templates'?{format:'critters-interior-templates',version:1,templates:v}:v,filenames[k]);status('Exported '+labels[k]+' from '+(incoming?'opened backup':'active project'))});
 el('projectCheckpoint').onclick=()=>run(async()=>{const p=capture();jsonBlob(p);await db.add(p,el('projectName').value.trim()||'Project checkpoint');await refresh();status('Complete project checkpoint saved')},{locked:true});
 el('projectHistory').onchange=historyButtons;
 el('projectRecover').onclick=()=>run(()=>{const c=checkpoints.find(c=>c.id===el('projectHistory').value);if(!c)return;incoming=validate(c.project,proof);show();status('Checkpoint opened for review. Workspace unchanged.')});
 el('projectDownload').onclick=()=>run(()=>{const c=checkpoints.find(c=>c.id===el('projectHistory').value);if(c)download(c.project,'hoshino-project-checkpoint.json')});
 el('projectDelete').onclick=()=>run(async()=>{const id=el('projectHistory').value;if(!id||!confirm('Delete this local project checkpoint?'))return;await db.write((await db.read()).filter(c=>c.id!==id));await refresh();status('Checkpoint deleted')},{locked:true});
 show();refresh().catch(e=>status('Local project checkpoints unavailable: '+e.message+' · file exports still available'));
 return {capture};
};
})(window);
