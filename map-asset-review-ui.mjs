import {REVIEWERS,CATEGORIES,OPTION_IDS,STORAGE_KEY,createCards,sourceLocation,readState,newState,vote,skip,undo,queueFor,summary,exportReview,mergeReview,exportCsv,contentRevision,optionRevision,optionConsensus,currentVote,voteStatus} from './map-asset-review-model.mjs?v=3';
import * as variants from './map-asset-review-variants.mjs?v=4';
const $=id=>document.getElementById(id), variantVersion=String(variants.VARIANT_VERSION);
const cards=createCards(window.CRITTERS_EDITOR_ASSETS||[],window.CRITTERS_EDITOR_ANIMATIONS||[]);
for(const c of cards){
 c.hasOriginalArtwork=variants.hasOriginalDesign(c);
 c.optionLabels=variants.variantLabels?.(c)||variants.VARIANT_LABELS;
 c.optionDescriptions=variants.variantDescriptions?.(c)||['Current game art','Generated design study','Generated design study','Generated design study'];
}
let state,newQueue=[],cardId=null,frame=0,timer=null,requestToken=0,frameToken=0,imageReady=false,verificationReady=false,frameUrls=[],frameTypes=[],draft=new Set();
try{state=readState(JSON.parse(localStorage.getItem(STORAGE_KEY)),cards);}catch{state=newState();}
const category=$('category'),filter=$('filter'),selector=$('reviewer');
selector.value=state.reviewer;
for(const name of CATEGORIES){const n=cards.filter(c=>c.category===name).length;if(n)category.add(new Option(name+' ('+n+')',name));}
const originalCount=cards.filter(c=>c.hasOriginalArtwork).length;if(originalCount)category.add(new Option('New original artwork ('+originalCount+')','New original artwork'));
const catalogText=cards.length.toLocaleString()+' review cards · '+cards.reduce((n,c)=>n+c.paths.length,0).toLocaleString()+' map image files.';
$('catalogSummary').textContent=catalogText;
const optionElements=OPTION_IDS.map((letter,i)=>{
 const section=document.createElement('div');section.className='option';section.id='option-'+i;
 const pick=document.createElement('button');pick.type='button';pick.className='option-pick';pick.id='pick-'+i;pick.setAttribute('aria-pressed','false');pick.disabled=true;
 const label=document.createElement('span');label.className='option-label';
 const optionId=document.createElement('span');optionId.className='option-id';optionId.textContent=letter;
 const name=document.createElement('span');name.id='optionName-'+i;
 const marker=document.createElement('span');marker.className='selected-marker';marker.id='optionMarker-'+i;
 label.append(optionId,name,marker);
 const art=document.createElement('span');art.className='art';const img=document.createElement('img');img.id='optionImg-'+i;img.alt='';img.draggable=false;img.hidden=true;art.append(img);
 pick.append(label,art);
 const foot=document.createElement('div');foot.className='option-foot';
 const notes=document.createElement('span');notes.className='option-status';notes.id='optionStatus-'+i;
 const type=document.createElement('span');type.className='option-type';type.id='optionType-'+i;
 const saved=document.createElement('span');saved.id='optionVotes-'+i;notes.append(type,document.createElement('br'),saved);
 const link=document.createElement('a');link.id='optionDownload-'+i;link.textContent='Download';link.target='_blank';link.rel='noopener';link.setAttribute('aria-label','Download option '+letter);link.setAttribute('aria-disabled','true');
 foot.append(notes,link);section.append(pick,foot);$('optionGrid').append(section);
 return {section,pick,name,marker,img,type,saved,link};
});
function notice(text,warn=false){$('notice').textContent=text;$('notice').classList.toggle('warn',warn);}
function persist(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state));return true;}catch{notice('Storage is unavailable or full. Export your review now to save a copy.',true);return false;}}
const current=()=>newQueue.find(c=>c.id===cardId);
function stopFrames(){if(timer!==null){clearInterval(timer);timer=null;}$('playFrames').textContent='Play';}
const sessionTag=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
function assetUrl(path){return path+'?review='+sessionTag;}
async function fetchCard(c,preview=false){
 const source=await Promise.all(c.paths.map(async path=>{
  const response=await fetch(assetUrl(path),{cache:'no-store',signal:AbortSignal.timeout?.(20000)});
  if(!response.ok)throw Error('Asset unavailable: '+path);return response.blob();
 }));
 const sourceRevision=await contentRevision(await Promise.all(source.map(x=>x.arrayBuffer())));
 const version=String(variants.variantRevisionKey?.(c)||variantVersion),revision=await optionRevision(sourceRevision,version);
 if(!preview)return {revision,sourceRevision,variantVersion:version};
 const generated=await variants.createVariantFrames(source,c);
 if(!Array.isArray(generated)||generated.length!==4||generated.some(frames=>!Array.isArray(frames)||frames.length!==source.length||frames.some(x=>!(x instanceof Blob)||x.size===0)))throw Error('Incomplete option generation');
 // The first option is exactly the current game bytes, even if a generator accidentally returns a transformed A.
 generated[0]=source;
 return {revision,sourceRevision,variantVersion:version,urls:generated.map(frames=>frames.map(x=>URL.createObjectURL(x))),types:generated.map(frames=>frames.map(x=>x.type))};
}
function setRevision(c,result){c.revision=result.revision;c.sourceRevision=result.sourceRevision;c.variantVersion=result.variantVersion;}
function clearRevision(c){delete c.revision;delete c.sourceRevision;delete c.variantVersion;}
async function auditVotes(){
 const reviewed=cards.filter(c=>REVIEWERS.some(r=>[state.votes[r][c.id],...(state.archived[r][c.id]||[])].some(v=>Array.isArray(v?.selected))));
 for(let i=0;i<reviewed.length;i+=8){
  notice('Verifying reviewed assets: '+Math.min(i+8,reviewed.length)+' / '+reviewed.length+'…');
  await Promise.all(reviewed.slice(i,i+8).map(async c=>{try{setRevision(c,await fetchCard(c));}catch{clearRevision(c);}}));
 }
}
function freeUrls(urls){for(const frames of urls)for(const url of frames)URL.revokeObjectURL(url);}
function releaseFrames(){
 frameToken++;freeUrls(frameUrls);frameUrls=[];frameTypes=[];
 for(const el of optionElements){el.img.hidden=true;el.img.removeAttribute('src');el.link.removeAttribute('href');el.link.setAttribute('aria-disabled','true');}
}
function safeName(path){return path.split('/').at(-1).replace(/\.[^.]+$/,'').replace(/[^a-zA-Z0-9_-]/g,'-');}
function extension(type,path){return type==='image/svg+xml'?'svg':type==='image/webp'?'webp':type==='image/jpeg'?'jpg':type==='image/png'?'png':path.split('.').at(-1);}
function showFrame(){
 const c=current();if(!c)return;const path=c.paths[frame],token=++frameToken,request=requestToken;
 $('assetPath').textContent=path;$('frameNum').textContent=(frame+1)+'/'+c.paths.length;
 if(!frameUrls.length){buttons();return;}
 imageReady=false;buttons();$('imageError').hidden=true;
 Promise.all(optionElements.map((el,i)=>new Promise((resolve,reject)=>{
  const url=frameUrls[i]?.[frame];if(!url){reject(Error('Missing option frame'));return;}
  const img=new Image();img.onload=()=>resolve({url,width:img.naturalWidth,height:img.naturalHeight});img.onerror=reject;img.src=url;
 }))).then(images=>{
  if(token!==frameToken||request!==requestToken)return;
  images.forEach((image,i)=>{
   const el=optionElements[i];
   el.img.src=image.url;el.img.alt=OPTION_IDS[i]+': '+c.optionLabels[i]+' — '+c.title+' · '+image.width+' × '+image.height;el.img.hidden=false;
   el.link.href=image.url;el.link.download=safeName(path)+'-option-'+OPTION_IDS[i]+'.'+extension(frameTypes[i][frame],i===0?path:'generated.png');el.link.setAttribute('aria-disabled','false');
  });
  imageReady=true;buttons();
 }).catch(()=>{
  if(token!==frameToken||request!==requestToken)return;
  $('imageError').hidden=false;imageReady=false;stopFrames();buttons();
 });
}
async function loadPreview(c){
 const token=++requestToken;
 $('loadingOptions').hidden=false;
 try{
  const result=await fetchCard(c,true);
  if(token!==requestToken){freeUrls(result.urls);return;}
  setRevision(c,result);frameUrls=result.urls;frameTypes=result.types;$('loadingOptions').hidden=true;
  draft=new Set(currentVote(state,state.reviewer,c)?.selected||[]);
  badges(c);refreshPicks();stats();showFrame();
 }catch(err){
  if(token!==requestToken)return;
  clearRevision(c);imageReady=false;$('loadingOptions').hidden=true;$('imageError').hidden=false;stats();badges(c);buttons();notice('Could not generate the full set: '+(err?.message||'unavailable'),true);
 }
}
function changeFrame(step){const c=current();if(!c||!frameUrls.length)return;frame=(frame+step+c.paths.length)%c.paths.length;showFrame();}
function buttons(){
 const has=verificationReady&&!!current(),canPick=has&&imageReady;
 $('save').disabled=!canPick;$('clear').disabled=!canPick||draft.size===0;$('skip').disabled=!has;
 $('nextCard').disabled=!has||newQueue.length<2;$('undo').disabled=!verificationReady||!state.history[state.reviewer].length;
 for(const id of ['exportJson','exportCsv','importJson'])$(id).disabled=!verificationReady;
 for(const el of optionElements){el.pick.disabled=!canPick;el.pick.classList.toggle('is-loading',!canPick);}
 for(const id of ['prevFrame','nextFrame','playFrames'])$(id).disabled=!has||!frameUrls.length;
}
function refreshPicks(){
 optionElements.forEach((el,i)=>{const selected=draft.has(i);el.section.classList.toggle('is-selected',selected);el.pick.setAttribute('aria-pressed',String(selected));el.marker.textContent=selected?'Selected':'';});
 $('save').replaceChildren(document.createTextNode('Save '+draft.size+' & next'));
 const caption=document.createElement('small');caption.textContent=draft.size===0?'None selected · no option liked':draft.size+' of 4 selected';$('save').append(caption);buttons();
}
function stats(){
 const s=summary(cards,state,state.reviewer);
 $('reviewed').textContent=(s.selected+s.none).toLocaleString();$('remaining').textContent=s.pending.toLocaleString();
 $('selectedCount').textContent=s.selected.toLocaleString()+' with picks';$('noneCount').textContent=s.none.toLocaleString()+' none';
 $('progress').max=Math.max(1,s.total);$('progress').value=s.selected+s.none;
 $('compareSummary').textContent='· '+s.agree+' agree / '+s.disagree+' disagree · '+s.needsReview+' need re-review';
}
function updateBadge(el,reviewer,status){
 const record=status.record;el.className='badge'+(status.kind==='current'?' current':'');
 const choice=Array.isArray(record?.selected)?record.selected.map(i=>OPTION_IDS[i]).join(', ')||'None':record?.decision;
 el.textContent=reviewer+': '+(status.kind==='current'?choice:status.kind==='none'?'Not reviewed':status.kind==='legacy'?'Old binary vote (history only)':status.kind==='changed'?'Changed since review':'Vote not verified');
 if(record&&status.kind!=='current')el.title='Previous choice: '+choice;else el.removeAttribute('title');
}
function optionVoteText(value){return value===null?'—':value?'Yes':'No';}
function badges(c){
 const peer=REVIEWERS.find(r=>r!==state.reviewer);
 updateBadge($('ownVote'),state.reviewer,voteStatus(state,state.reviewer,c));updateBadge($('otherVote'),peer,voteStatus(state,peer,c));
 for(const [i,option] of optionConsensus(state,c).entries()){
  optionElements[i].saved.textContent='Kyle: '+optionVoteText(option.kyle)+' · Cody: '+optionVoteText(option.cody);
  optionElements[i].saved.title=option.agreement==='pending'?'Both reviewers have not yet reviewed the same options':option.agreement==='agree'?'Both reviewers agree':'Reviewers disagree';
 }
}
function setLabels(c){
 for(const [i,el] of optionElements.entries()){
  const label=c.optionLabels[i]||('Design '+OPTION_IDS[i]),description=c.optionDescriptions[i]||'';
  el.name.textContent=label;el.pick.setAttribute('aria-label','Select option '+OPTION_IDS[i]+': '+label);
  const historical=/prior|earlier|previous|histor|archive/i.test(label+' '+description);
  el.type.textContent=i===0?'Current game art':historical?'Previous map art':i===2&&c.hasOriginalArtwork?'New original artwork':'Generated design study';el.type.title=description;
 }
}
function render(preferredId=null){
 if(!verificationReady)return;
 stopFrames();releaseFrames();requestToken++;draft=new Set();newQueue=queueFor(category.value==='New original artwork'?cards.filter(c=>c.hasOriginalArtwork):cards,state,state.reviewer,category.value==='New original artwork'?'All':category.value,filter.value);
 cardId=newQueue.some(c=>c.id===preferredId)?preferredId:newQueue[0]?.id||null;
 const c=current();$('card').hidden=!c;$('empty').hidden=!!c;
 stats();imageReady=false;refreshPicks();
 if(!c){$('emptyTitle').textContent=cards.length?'You’re caught up.':'No map assets found';$('emptyText').textContent=cards.length?'No assets match this filter. Change category or browse all assets.':'The map editor asset manifest did not load.';return;}
 $('cardTitle').textContent=c.title;$('categoryChip').textContent=c.category;$('location').textContent=sourceLocation(c);
 $('cardCounter').textContent=(newQueue.indexOf(c)+1)+' / '+newQueue.length.toLocaleString();
 setLabels(c);badges(c);$('frameControls').hidden=c.paths.length===1;$('imageError').hidden=true;
 frame=0;showFrame();loadPreview(c);
}
function nextId(){const n=newQueue.findIndex(c=>c.id===cardId);return newQueue[(n+1)%newQueue.length]?.id||null;}
function toggle(i){if(!verificationReady||!imageReady||!current())return;if(draft.has(i))draft.delete(i);else draft.add(i);refreshPicks();}
function saveDecision(){
 if(!verificationReady||!current()||!imageReady)return;const prior=current(),next=nextId();
 if(!vote(state,state.reviewer,prior,[...draft]))return;
 const selected=[...draft].sort().map(i=>OPTION_IDS[i]).join(', ')||'None';notice('Saved '+selected+' for '+prior.title);
 persist();render(next===prior.id?null:next);
}
// Real touch release on mobile; suppress only its matching synthesized click.
function actionButton(id,action){
 const button=$(id);let touchStart=null,lastTouch=-Infinity;
 button.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!button.disabled)touchStart={id:e.pointerId,x:e.clientX,y:e.clientY};});
 button.addEventListener('pointercancel',()=>{touchStart=null;});
 button.addEventListener('pointerup',e=>{
  if(e.pointerType!=='touch'||!touchStart||touchStart.id!==e.pointerId)return;
  const movement=Math.hypot(e.clientX-touchStart.x,e.clientY-touchStart.y);touchStart=null;
  if(movement>15||button.disabled)return;
  lastTouch=performance.now();e.preventDefault();action();
 });
 button.addEventListener('click',e=>{const fromPointer=e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents||e.detail>0;if(fromPointer&&performance.now()-lastTouch<600){e.preventDefault();return;}if(!button.disabled)action();});
}
for(let i=0;i<4;i++)actionButton('pick-'+i,()=>toggle(i));
actionButton('save',saveDecision);actionButton('clear',()=>{draft.clear();refreshPicks();});
actionButton('skip',()=>{const c=current();if(!c)return;const next=nextId();skip(state,state.reviewer,c.id);notice('Deferred: '+c.title);persist();render(next===c.id?null:next);});
actionButton('undo',()=>{
 const id=undo(state,state.reviewer);if(!id)return;const c=cards.find(x=>x.id===id);if(!c){persist();render();return;}
 if(category.value!=='All'&&category.value!==c.category&&!(category.value==='New original artwork'&&c.hasOriginalArtwork))category.value='All';if(!queueFor(cards,state,state.reviewer,category.value==='New original artwork'?'All':category.value,filter.value).some(x=>x.id===id))filter.value='all';
 notice('Undid last choice for '+c.title);persist();render(id);
});
actionButton('nextCard',()=>{render(nextId());notice('Moved to next asset — no decision saved.');});
actionButton('showAll',()=>{category.value='All';filter.value='all';render();});
selector.onchange=()=>{state.reviewer=selector.value;notice('Reviewing as '+state.reviewer);persist();render();};
category.onchange=()=>render();filter.onchange=()=>render(cardId);
actionButton('prevFrame',()=>{stopFrames();changeFrame(-1);});actionButton('nextFrame',()=>{stopFrames();changeFrame(1);});
actionButton('playFrames',()=>{if(timer!==null){stopFrames();return;}const c=current();if(!c||c.paths.length<2||!frameUrls.length)return;timer=setInterval(()=>changeFrame(1),Math.max(c.ms,160));$('playFrames').textContent='Pause';});
function download(data,mime,name){
 const blob=new Blob([data],{type:mime}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
$('exportJson').onclick=()=>{download(JSON.stringify(exportReview(cards,state,new Date().toISOString(),{version:variantVersion,ids:OPTION_IDS,labels:variants.VARIANT_LABELS})),'application/json','critters-map-review-'+state.reviewer.toLowerCase()+'.json');notice('JSON export prepared.');};
$('exportCsv').onclick=()=>{download(exportCsv(cards,state),'text/csv;charset=utf-8','critters-map-review.csv');notice('CSV export prepared.');};
$('importJson').onclick=()=>$('importFile').click();
$('importFile').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;
 try{
  if(f.size>15000000)throw Error('Review file is larger than 15 MB.');
  const r=mergeReview(state,JSON.parse(await f.text()),cards);persist();verificationReady=false;buttons();await auditVotes();verificationReady=true;render(cardId);
  notice('Merged '+r.added+' new and '+r.updated+' newer decisions; '+r.unchanged+' unchanged. '+(r.unknown?'Found '+r.unknown+' unavailable asset records. ':'')+(r.conflict?r.conflict+' tied conflicts kept locally.':''),r.conflict>0);
 }catch(err){notice('Import failed: '+err.message,true);}
 e.target.value='';
};
document.addEventListener('keydown',e=>{if(e.target.closest('input,button,select,summary,a')||e.ctrlKey||e.metaKey||e.altKey)return;if(/^[1-4]$/.test(e.key)){e.preventDefault();toggle(Number(e.key)-1);}});
notice('Checking previously reviewed asset revisions…');buttons();await auditVotes();verificationReady=true;notice('');render();
