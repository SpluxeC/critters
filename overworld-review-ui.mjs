import {PLAN_VERSION, STORAGE_KEY, REVIEWERS, STYLES, CATEGORIES, catalogFromBlueprint, buildLayout, emptyState, readState, currentVote, saveVote, mergeReviews} from './overworld-review-model.mjs?v=2';
const $=id=>document.getElementById(id),encoder=new TextEncoder();
const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
let state,areas=[],queue=[],active=null,layouts=[],assetHashes={},revision='',draft=null,token=0,zoom=1,ready=false;const artCache=new Map(),session=Date.now().toString(36);
try{state=readState(JSON.parse(localStorage.getItem(STORAGE_KEY)));if(!localStorage.getItem(STORAGE_KEY)){const old=JSON.parse(localStorage.getItem('critters-map-asset-review-v1')||'null');if(REVIEWERS.includes(old?.reviewer))state.reviewer=old.reviewer;}}catch{state=emptyState();}
$('reviewer').value=state.reviewer;
function persist(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state));return true}catch{notice('Unable to save on this device; export your review JSON before closing.',true);return false}}
function notice(text,warn=false){$('notice').textContent=text;$('notice').classList.toggle('warn',warn)}
function buttonState(){const a=!!active&&ready;$('saveChoice').disabled=!a||draft===null;$('clearChoice').disabled=!a||draft===null;$('previous').disabled=queue.length<2;$('next').disabled=queue.length<2;$('importVotes').disabled=!areas.length;$('exportVotes').disabled=!areas.length;for(const el of document.querySelectorAll('[data-style-button]'))el.disabled=!a}
async function decode(blob){
 if(typeof createImageBitmap==='function')try{return await createImageBitmap(blob)}catch{}
 const url=URL.createObjectURL(blob);try{const img=new Image();img.src=url;await img.decode();return img}finally{URL.revokeObjectURL(url)}
}
async function loadAsset(path){
 if(!artCache.has(path)){
  const promise=(async()=>{const r=await fetch(path+'?overworld-review='+session,{cache:'no-store'});if(!r.ok)throw Error('Missing art '+path);const blob=await r.blob(),hash=await digest(await blob.arrayBuffer()),image=await decode(blob);return {image,hash}})();
  artCache.set(path,promise);promise.catch(()=>{if(artCache.get(path)===promise)artCache.delete(path)});
 }return artCache.get(path)
}
function filterAreas(preferred){
 queue=areas.filter(a=>$('category').value==='All'||a.category===$('category').value);
 $('area').replaceChildren();
 for(const a of queue){const option=new Option(a.name,a.id);$('area').add(option)}
 if(queue.some(a=>a.id===preferred))$('area').value=preferred;
 renderArea();
}
const sceneScale=16;
function drawPlan(canvas,plan,assets,showLabels=false){
 const t=sceneScale;canvas.width=plan.w*t;canvas.height=plan.h*t;const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
 // Tile map preview uses exact source textures, rendered on a shared grid.
 for(let y=0;y<plan.h;y++)for(let x=0;x<plan.w;x++){
  const i=y*plan.w+x,img=assets.get(plan.tiles[i]);
  const groundColors={grass:'#789e67',yard:'#789e67',forest:'#68915c',road:'#b7a583',plaza:'#a6a08b',water:'#438bb5',bridge:'#bb9565',rock:'#807e72',mountain:'#6d7067',cavewall:'#514d4a',cavefloor:'#8e8573',wall:'#6a6259',floor:'#ab8963',snow:'#dce9e6',volcanic:'#66524c',rice:'#96a365',swamp:'#657e60',sand:'#d5c59a',desert:'#d5c59a',beach:'#d5c59a'};
  ctx.fillStyle=groundColors[plan.terrain[i]]||'#789e67';ctx.fillRect(x*t,y*t,t,t);ctx.drawImage(img,x*t,y*t,t,t);
  // Subtle biome tint on the terrain only to keep snow/volcanic regions recognizable.
  const biome=plan.terrain[i];
  if(biome==='cavefloor'){
   const tint=['rgba(140,104,69,.14)','rgba(91,133,104,.17)','rgba(114,130,159,.18)'][plan.styleIndex];
   ctx.fillStyle=tint;ctx.fillRect(x*t,y*t,t,t);
   const isCaveWall=(a,b)=>a<0||b<0||a>=plan.w||b>=plan.h||plan.terrain[b*plan.w+a]==='cavewall';
   ctx.fillStyle='rgba(25,27,30,.33)';
   if(isCaveWall(x,y-1))ctx.fillRect(x*t,y*t,t,3);
   if(isCaveWall(x-1,y))ctx.fillRect(x*t,y*t,2,t);
   if(isCaveWall(x+1,y))ctx.fillRect(x*t+t-2,y*t,2,t);
   if(isCaveWall(x,y+1))ctx.fillRect(x*t,y*t+t-2,t,2);
  }
  if(biome==='snow'||biome==='volcanic'||biome==='swamp'||biome==='cavewall'){
   ctx.fillStyle=({snow:'rgba(196,225,241,.50)',volcanic:'rgba(84,35,38,.34)',swamp:'rgba(37,82,66,.30)',cavewall:'rgba(19,23,33,.63)'})[biome];ctx.fillRect(x*t,y*t,t,t)
  }
 }
 const ground=plan.placements.filter(p=>['encounter','ground-detail','water-detail'].includes(p.kind)),other=plan.placements.filter(p=>!ground.includes(p)).sort((a,b)=>(a.y+a.h)-(b.y+b.h)||a.x-b.x);
 function drawObj(p){
  const im=assets.get(p.reviewArt||p.asset);
  if(p.components){
    const base=assets.get(p.landmarkGround);
    for(let y=p.y;y<p.y+p.h;y++)for(let x=p.x;x<p.x+p.w;x++)ctx.drawImage(base,x*t,y*t,t,t);
    for(const comp of p.components)drawObj(comp);
    return;
   }
  if(p.kind==='building'){
   // Building art covers the authored footprint. The central entrance stays at the original lower edge.
   ctx.drawImage(im,p.x*t,p.y*t,p.w*t,p.h*t);return
  }
  const iw=im.width,ih=im.height,scale=Math.min(p.w*t/iw,p.h*t/ih),w=iw*scale,h=ih*scale;
  ctx.drawImage(im,Math.round(p.x*t+(p.w*t-w)/2),Math.round((p.y+p.h)*t-h),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));
 }
 for(const p of [...ground,...other])drawObj(p);
 if(showLabels){
  ctx.font='bold 10px system-ui, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  for(const p of plan.labels){const x=Math.round(p.x*t),y=clamp(Math.round(p.y*t),9,canvas.height-9);
   const label=String(p.name||'').slice(0,45),width=Math.min(canvas.width-4,Math.ceil(ctx.measureText(label).width)+8),left=clamp(x-width/2,2,canvas.width-width-2);
   ctx.fillStyle=p.type==='npc'?'#262e54e8':p.type==='entrance'||p.type==='gate'?'#4b3022ed':'#14231de8';ctx.fillRect(left,y-7,width,14);ctx.fillStyle='#fff';ctx.fillText(label,left+width/2,y,width-4);
  }
 }
}
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
let images=new Map();
function choiceBadges(){
 $('ballots').replaceChildren();if(!active)return;
 for(const r of REVIEWERS){
  const v=currentVote(state,r,active.id,revision),old=state.votes[r][active.id]?.length;
  const span=document.createElement('span');span.className='pill'+(v?' ok':old?' warn':'');span.textContent=r+': '+(v?STYLES[v.style].name:old?'Needs re-review':'Not reviewed');$('ballots').append(span)
 }
}
function refreshChoices(){
 for(const el of document.querySelectorAll('.design')){
  const i=Number(el.dataset.style),chosen=draft===i;el.dataset.selected=String(chosen);
  const button=el.querySelector('.choose');button.textContent=chosen?'Selected':'Choose '+STYLES[i].name;button.setAttribute('aria-pressed',String(chosen));
  el.querySelector('.badge').textContent=chosen?'Selected':'';
 }
 document.querySelector('.controls').classList.toggle('has-choice',draft!==null);
 $('saveChoice').textContent=draft===null?'Save selected design':'Save '+STYLES[draft].name;
 buttonState();
}
function refreshSavedCount(){
 const count=areas.filter(a=>state.votes[state.reviewer][a.id]?.length).length;
 const index=queue.findIndex(a=>a.id===active?.id);
 $('progress').textContent=(index>=0?index+1:'—')+'/'+queue.length+' · '+count+' of '+areas.length+' saved';
}
function choose(i){if(!ready)return;draft=draft===i?null:i;refreshChoices();}
function downloadBlob(blob,name){
 const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)
}
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function planFor(i){return {...layouts[i],reviewRevision:revision,assetHashes,acceptedBy:REVIEWERS.filter(r=>currentVote(state,r,active.id,revision)?.style===i),sourceBlueprint:'data/hoshino-world-design-09.critters.json'};}
function downloadPlan(i){if(!ready)return;downloadBlob(new Blob([JSON.stringify(planFor(i))],{type:'application/json'}),'critters-'+slug(active.name)+'-'+STYLES[i].id+'-layout.json');notice('Layout proposal ready to share with the game developer.')}
function downloadImage(i){if(!ready)return;document.querySelector('#scene-'+i).toBlob(blob=>{if(blob)downloadBlob(blob,'critters-'+slug(active.name)+'-'+STYLES[i].id+'.png')},'image/png')}
function zoomScene(i){
 const src=$('scene-'+i),dest=$('zoomCanvas');dest.width=src.width;dest.height=src.height;dest.getContext('2d').drawImage(src,0,0);$('zoomTitle').textContent=active.name+' · '+STYLES[i].name;
 zoom=Math.min(1,Math.max(.2,(window.innerWidth-42)/src.width));applyZoom();$('zoomDialog').showModal();
}
function applyZoom(){$('zoomCanvas').style.width=Math.round($('zoomCanvas').width*zoom)+'px'}
$('zoomClose').onclick=()=>$('zoomDialog').close();$('zoomIn').onclick=()=>{zoom=Math.min(4,zoom*1.5);applyZoom()};$('zoomOut').onclick=()=>{zoom=Math.max(.1,zoom/1.5);applyZoom()};
function makeCard(i,plan){
 const article=document.createElement('article');article.className='design';article.dataset.style=i;article.dataset.selected='false';
 const top=document.createElement('div');top.className='design-title';
 const names=document.createElement('div'),h=document.createElement('h3'),d=document.createElement('small'),b=document.createElement('span');h.textContent=String.fromCharCode(65+i)+' · '+STYLES[i].name;d.textContent=plan.style.description;b.className='badge';names.append(h,d);top.append(names,b);
 const preview=document.createElement('button');preview.className='preview';preview.type='button';preview.setAttribute('aria-label','Open full '+STYLES[i].name+' scene');preview.dataset.styleButton='';const c=document.createElement('canvas');c.id='scene-'+i;c.setAttribute('role','img');c.setAttribute('aria-label',active.name+' '+STYLES[i].name+' complete layout');preview.append(c);preview.onclick=()=>zoomScene(i);
 const desc=document.createElement('p');desc.className='info';desc.textContent=plan.placements.filter(p=>p.kind==='building').length+' structures · '+plan.placements.filter(p=>p.kind!=='building').length+' scenery placements · '+plan.w+' × '+plan.h+' cells';
 const footer=document.createElement('div');footer.className='design-footer';const pick=document.createElement('button');pick.className='choose';pick.id='choose-'+i;pick.dataset.styleButton='';pick.onclick=()=>choose(i);pick.setAttribute('aria-pressed','false');
 const png=document.createElement('button');png.textContent='Image';png.id='image-'+i;png.dataset.styleButton='';png.onclick=()=>downloadImage(i);
 const json=document.createElement('button');json.textContent='Layout plan';json.id='layout-'+i;json.dataset.styleButton='';json.onclick=()=>downloadPlan(i);footer.append(pick,png,json);
 article.append(top,preview,desc,footer);$('designs').append(article);return c
}
async function renderArea(){
 const request=++token;active=queue.find(a=>a.id===$('area').value)||null;ready=false;draft=null;document.querySelector('.controls').classList.remove('has-choice');revision='';layouts=[];images=new Map();assetHashes={};
 $('designs').replaceChildren();$('loading').hidden=false;$('loading').textContent='Assembling all three complete layouts…';buttonState();refreshSavedCount();notice('');
 if(!active){$('loading').textContent='No matching areas.';return}
 const area=active;
 $('areaName').textContent=area.name;$('areaMeta').textContent=area.category+' · '+(area.kind==='detail'?'Full authored area':'Complete regional route corridor study');
 $('anchorNote').textContent=area.kind==='detail'?'Building footprints, entrances, encounter cells and NPC anchors stay in their authored positions.':'Entire route centerline and surrounding terrain are shown at regional planning scale. This is a corridor design, not a replacement for exact runtime tiles.';
 choiceBadges();
 try{
  const plans=STYLES.map((_,i)=>buildLayout(area,i)),paths=[...new Set(plans.flatMap(p=>[...p.tiles,...p.placements.flatMap(x=>[x.asset,...(x.reviewArt?[x.reviewArt]:[]),...(x.landmarkGround?[x.landmarkGround]:[]),...(x.components||[]).flatMap(c=>[c.asset,...(c.reviewArt?[c.reviewArt]:[])])])]))].sort();
  const loaded=new Map();for(let i=0;i<paths.length;i+=12){await Promise.all(paths.slice(i,i+12).map(async p=>loaded.set(p,await loadAsset(p))));if(request!==token)return;}
  const hashes=Object.fromEntries(paths.map(p=>[p,loaded.get(p).hash]));
  const hash=await digest(encoder.encode(JSON.stringify({version:PLAN_VERSION,plans,hashes})));
  if(request!==token)return;layouts=plans;assetHashes=hashes;revision=hash;images=new Map([...loaded].map(([p,v])=>[p,v.image]));
  for(let i=0;i<3;i++){const c=makeCard(i,plans[i]);drawPlan(c,plans[i],images,$('showLabels').checked);}
  ready=true;draft=currentVote(state,state.reviewer,area.id,revision)?.style??null;$('loading').hidden=true;choiceBadges();refreshChoices();refreshSavedCount();
 }catch(err){if(request!==token)return;$('loading').textContent='Could not assemble full designs: '+err.message;notice('No choice was saved. Try another area or refresh.',true);buttonState();}
}
$('reviewer').onchange=()=>{state.reviewer=$('reviewer').value;persist();draft=ready?currentVote(state,state.reviewer,active.id,revision)?.style??null:null;refreshChoices();choiceBadges();refreshSavedCount()};
$('category').onchange=()=>filterAreas(active?.id);$('area').onchange=renderArea;
function advance(n){if(queue.length<2)return;const i=queue.findIndex(a=>a.id===active?.id);$('area').value=queue[(i+n+queue.length)%queue.length].id;renderArea();}
$('previous').onclick=()=>advance(-1);$('next').onclick=()=>advance(1);
$('clearChoice').onclick=()=>{draft=null;refreshChoices()};
$('saveChoice').onclick=()=>{if(!ready||draft===null)return;saveVote(state,state.reviewer,active.id,draft,revision);persist();choiceBadges();refreshSavedCount();notice('Saved '+STYLES[draft].name+' for '+active.name+' as '+state.reviewer+'. No change to the live game.')};
$('showLabels').onchange=()=>{if(ready)layouts.forEach((l,i)=>drawPlan($('scene-'+i),l,images,$('showLabels').checked))};
$('exportVotes').onclick=()=>downloadBlob(new Blob([JSON.stringify(state)],{type:'application/json'}),'critters-overworld-review-'+state.reviewer.toLowerCase()+'.json');
$('importVotes').onclick=()=>$('importFile').click();$('importFile').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;
 try{if(f.size>5000000)throw Error('Review file exceeds 5 MB');const raw=JSON.parse(await f.text());if(raw?.format!=='critters-overworld-review')throw Error('Not an Overworld review JSON file');
  const n=mergeReviews(state,raw);persist();choiceBadges();refreshSavedCount();if(ready){draft=currentVote(state,state.reviewer,active.id,revision)?.style??null;refreshChoices()};notice('Merged '+n+' new or updated area choices.');
 }catch(err){notice('Import failed: '+err.message,true)}e.target.value='';
};
try{
 const response=await fetch('data/hoshino-world-design-09.critters.json?overworld='+session,{cache:'no-store'});if(!response.ok)throw Error('Blueprint unavailable');
 areas=catalogFromBlueprint(await response.json());
 for(const c of CATEGORIES){const n=areas.filter(a=>a.category===c).length;if(n)$('category').add(new Option(c+' ('+n+')',c))}
 // Starting Village is the natural first review, not alphabetical first city.
 filterAreas(areas.find(a=>a.name==='Starting Village')?.id);
}catch(err){$('loading').textContent='Unable to open current Hoshino blueprint: '+err.message}
