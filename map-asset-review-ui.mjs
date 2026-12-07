import {REVIEWERS,CATEGORIES,STORAGE_KEY,createCards,readState,newState,vote,skip,undo,queueFor,summary,exportReview,mergeReview,exportCsv,swipeDecision,contentRevision,voteStatus} from './map-asset-review-model.mjs?v=2';
const $=id=>document.getElementById(id);
const cards=createCards(window.CRITTERS_EDITOR_ASSETS||[],window.CRITTERS_EDITOR_ANIMATIONS||[]);
let state,newQueue=[],cardId=null,frame=0,timer=null,requestToken=0,drag=null,imageReady=false,frameUrls=[],verificationReady=false;
try {state=readState(JSON.parse(localStorage.getItem(STORAGE_KEY)),cards);} catch {state=newState();}
const category=$('category'),filter=$('filter'),selector=$('reviewer');
selector.value=state.reviewer;
for(const name of CATEGORIES){
  const n=cards.filter(c=>c.category===name).length;
  if(n)category.add(new Option(name+' ('+n+')',name));
}
$('catalogSummary').textContent=cards.length.toLocaleString()+' review cards · '+cards.reduce((n,c)=>n+c.paths.length,0).toLocaleString()+' map image files.';
function notice(text,warn=false){$('notice').textContent=text;$('notice').classList.toggle('warn',warn);}
function persist(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state));return true;}catch{notice('Storage is unavailable or full. Export your review now to save a copy.',true);return false;}}
const current=()=>newQueue.find(c=>c.id===cardId);
function stopFrames(){if(timer!==null){clearInterval(timer);timer=null;} $('playFrames').textContent='Play';}
const sessionTag=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
function assetUrl(path){return path+'?review='+sessionTag;}
async function fetchCard(c,preview=false){
  const frames=await Promise.all(c.paths.map(async path=>{
    const response=await fetch(assetUrl(path),{cache:'no-store'});
    if(!response.ok)throw Error('Asset unavailable: '+path);
    return response.blob();
  }));
  const revision=await contentRevision(await Promise.all(frames.map(x=>x.arrayBuffer())));
  return {revision,urls:preview?frames.map(x=>URL.createObjectURL(x)):[]};
}
async function auditVotes(){
  const reviewed=cards.filter(c=>REVIEWERS.some(r=>state.votes[r][c.id]?.revision||state.archived[r][c.id]?.some(v=>v.revision)));
  for(let i=0;i<reviewed.length;i+=8){
    await Promise.all(reviewed.slice(i,i+8).map(async c=>{
      try{c.revision=(await fetchCard(c)).revision;}catch{delete c.revision;}
    }));
  }
}
function releaseFrames(){frameUrls.forEach(URL.revokeObjectURL);frameUrls=[];}
function displayFrame(){
  const c=current();if(!c)return;
  const path=c.paths[frame],token=++requestToken;
  imageReady=false;$('assetImg').hidden=true;$('imageError').hidden=true;
  $('assetPath').textContent=path;
  $('nativeLink').href=assetUrl(path);$('staticLink').href=assetUrl(path);
  $('frameNum').textContent=(frame+1)+'/'+c.paths.length;
  if(!frameUrls[frame]){buttons();return;}
  const img=new Image();img.onload=()=>{if(token!==requestToken)return;const displayed=$('assetImg');displayed.src=img.src;displayed.alt=c.title+' — '+img.naturalWidth+' × '+img.naturalHeight;displayed.hidden=false;imageReady=true;buttons();};
  img.onerror=()=>{if(token!==requestToken)return;$('imageError').hidden=false;imageReady=false;stopFrames();buttons();};
  img.src=frameUrls[frame];buttons();
}
async function loadPreview(c){
  const token=++requestToken;
  try{
    const result=await fetchCard(c,true);
    if(token!==requestToken){result.urls.forEach(URL.revokeObjectURL);return;}
    c.revision=result.revision;frameUrls=result.urls;
    badges(c);stats();displayFrame();
  }catch{
    if(token!==requestToken)return;
    delete c.revision;imageReady=false;$('imageError').hidden=false;stats();badges(c);buttons();
  }
}
function changeFrame(step){const c=current();if(!c||!frameUrls.length)return;frame=(frame+step+c.paths.length)%c.paths.length;displayFrame();}
function buttons(){
  const has=verificationReady&&!!current();
  $('keep').disabled=!has||!imageReady;$('reject').disabled=!has||!imageReady;$('skip').disabled=!has;
  $('nextCard').disabled=newQueue.length<2;
  $('undo').disabled=!state.history[state.reviewer].length;
}
function stats(){
  const s=summary(cards,state,state.reviewer);
  $('reviewed').textContent=(s.keep+s.reject).toLocaleString();
  $('remaining').textContent=s.pending.toLocaleString();
  $('kept').textContent=s.keep.toLocaleString()+' kept';$('rejected').textContent=s.reject.toLocaleString()+' rejected';
  $('progress').max=Math.max(1,s.total);$('progress').value=s.keep+s.reject;
  $('compareSummary').textContent='· '+s.agree+' agree / '+s.disagree+' disagree · '+s.needsReview+' need re-review';
}
function updateBadge(el,reviewer,status){
  const record=status.record;el.className='badge'+(status.kind==='current'?' '+record.decision:'');
  const decision=record?.decision==='keep'?'Keep':'Reject';
  el.textContent=reviewer+': '+(status.kind==='current'?decision:status.kind==='none'?'Not reviewed':status.kind==='legacy'?'Old vote (unverified)':status.kind==='changed'?'Changed since review':'Vote not verified');
  if(record&&status.kind!=='current')el.title='Previous vote: '+decision;else el.removeAttribute('title');
}
function badges(c){
 const peer=REVIEWERS.find(r=>r!==state.reviewer);
 updateBadge($('ownVote'),state.reviewer,voteStatus(state,state.reviewer,c));updateBadge($('otherVote'),peer,voteStatus(state,peer,c));
}
function render(preferredId=null){
  if(!verificationReady)return;
  stopFrames();releaseFrames();requestToken++;resetDrag();$('card').style.transition='none';newQueue=queueFor(cards,state,state.reviewer,category.value,filter.value);
  cardId=newQueue.some(c=>c.id===preferredId)?preferredId:newQueue[0]?.id||null;
  const c=current();$('card').hidden=!c;$('empty').hidden=!!c;
  stats();imageReady=false;buttons();
  if(!c){requestToken++;$('emptyTitle').textContent=cards.length?'You’re caught up.':'No map assets found';$('emptyText').textContent=cards.length?'No assets match this filter. Change category or browse all assets.':'The map editor asset manifest did not load.';return;}
  $('cardTitle').textContent=c.title;$('categoryChip').textContent=c.category;
  $('cardCounter').textContent=(newQueue.indexOf(c)+1)+' / '+newQueue.length.toLocaleString();
  badges(c);
  $('frameControls').hidden=c.paths.length===1;$('staticLink').hidden=c.paths.length>1;
  frame=0;displayFrame();loadPreview(c);requestAnimationFrame(()=>$('card').style.transition='');

}
function nextId(){const n=newQueue.findIndex(c=>c.id===cardId);return newQueue[(n+1)%newQueue.length]?.id||null;}
function makeDecision(decision){
  if(!verificationReady||!current()||!imageReady)return;
  const prior=current(), next=nextId();if(!vote(state,state.reviewer,prior,decision))return;
  notice((decision==='keep'?'Kept: ':'Rejected: ')+prior.title);
  persist();render(next===prior.id?null:next);
}
// Prefer the real touch release for mobile action buttons; suppress only the
// matching synthesized click so a gesture never casts two votes.
function actionButton(id,action) {
  const button=$(id);let touchStart=null,lastTouch=-Infinity;
  button.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch'&&!button.disabled)touchStart={id:e.pointerId,x:e.clientX,y:e.clientY};
  });
  button.addEventListener('pointercancel',()=>{touchStart=null;});
  button.addEventListener('pointerup',e=>{
    if(e.pointerType!=='touch'||!touchStart||touchStart.id!==e.pointerId)return;
    const movement=Math.hypot(e.clientX-touchStart.x,e.clientY-touchStart.y);touchStart=null;
    if(movement>15||button.disabled)return;
    lastTouch=performance.now();e.preventDefault();action();
  });
  button.addEventListener('click',e=>{
    const fromPointer=e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents||e.detail>0;
    if(fromPointer&&performance.now()-lastTouch<600){e.preventDefault();return;}
    if(!button.disabled)action();
  });
}
actionButton('keep',()=>makeDecision('keep'));
actionButton('reject',()=>makeDecision('reject'));
actionButton('skip',()=>{const c=current();if(!c)return;const next=nextId();skip(state,state.reviewer,c.id);notice('Deferred: '+c.title);persist();render(next===c.id?null:next);});
actionButton('undo',()=>{
  const id=undo(state,state.reviewer);if(!id)return;
  const c=cards.find(x=>x.id===id);if(!c){persist();render();return;}
  if(category.value!=='All'&&category.value!==c.category)category.value='All';
  if(!queueFor(cards,state,state.reviewer,category.value,filter.value).some(x=>x.id===id))filter.value='all';
  notice('Undid last choice for '+c.title);persist();render(id);
});
actionButton('nextCard',()=>{render(nextId());notice('Moved to next asset — no decision saved.');});
actionButton('showAll',()=>{category.value='All';filter.value='all';render();});
selector.onchange=()=>{state.reviewer=selector.value;notice('Reviewing as '+state.reviewer);persist();render();};
category.onchange=()=>render();filter.onchange=()=>render(cardId);
actionButton('prevFrame',()=>{stopFrames();changeFrame(-1);});
actionButton('nextFrame',()=>{stopFrames();changeFrame(1);});
actionButton('playFrames',()=>{if(timer!==null){stopFrames();return;}const c=current();if(!c||c.paths.length<2||!frameUrls.length)return;timer=setInterval(()=>changeFrame(1),Math.max(c.ms,160));$('playFrames').textContent='Pause';});
function download(data,mime,name){
  const blob=new Blob([data],{type:mime});const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
$('exportJson').onclick=()=>{download(JSON.stringify(exportReview(cards,state),null,2),'application/json','critters-map-review-'+state.reviewer.toLowerCase()+'.json');notice('JSON export prepared.');};
$('exportCsv').onclick=()=>{download(exportCsv(cards,state),'text/csv;charset=utf-8','critters-map-review.csv');notice('CSV export prepared.');};
$('importJson').onclick=()=>$('importFile').click();
$('importFile').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  try{
    if(f.size>5000000)throw Error('Review file is larger than 5 MB.');
    const r=mergeReview(state,JSON.parse(await f.text()),cards);persist();verificationReady=false;buttons();await auditVotes();verificationReady=true;render(cardId);
    notice('Merged '+r.added+' new and '+r.updated+' newer decisions; '+r.unchanged+' unchanged. '+(r.unknown?'Found '+r.unknown+' unavailable asset records. ':'')+(r.conflict?r.conflict+' tied conflicts kept locally.':''),r.conflict>0);
  }catch(err){notice('Import failed: '+err.message,true);}
  e.target.value='';
};
function resetDrag(){drag=null;$('card').classList.remove('dragging');$('card').style.transform='';$('stamp').style.display='none';}
$('card').addEventListener('pointerdown',e=>{
  if(!current()||!imageReady||e.button!==0||e.target.closest('button,a,select,input'))return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  $('card').setPointerCapture(e.pointerId);$('card').classList.add('dragging');
});
$('card').addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.abs(dx)<14||Math.abs(dx)<Math.abs(dy))return;
  $('card').style.transform='translateX('+dx+'px) rotate('+Math.max(-14,Math.min(14,dx/12))+'deg)';
  const stamp=$('stamp'),kind=dx>0?'keep':'reject';stamp.style.display='block';stamp.dataset.kind=kind;stamp.textContent=kind.toUpperCase();
  stamp.style.opacity=Math.min(1,Math.abs(dx)/70);
});
$('card').addEventListener('pointerup',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const result=swipeDecision(e.clientX-drag.x,e.clientY-drag.y,$('card').offsetWidth);
  resetDrag();if(result)makeDecision(result);
});
$('card').addEventListener('pointercancel',resetDrag);
$('card').addEventListener('lostpointercapture',resetDrag);
document.addEventListener('keydown',e=>{
  if(e.target.closest('input,button,select,summary,a')||e.ctrlKey||e.metaKey||e.altKey||!current())return;
  if(e.key==='ArrowLeft'){e.preventDefault();makeDecision('reject');}
  else if(e.key==='ArrowRight'){e.preventDefault();makeDecision('keep');}
});
notice('Checking previously reviewed asset revisions…');
buttons();
await auditVotes();verificationReady=true;notice('');render();
