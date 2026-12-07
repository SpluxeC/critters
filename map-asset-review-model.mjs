// Standalone review catalog. No code here imports or changes game state.
export const REVIEWERS = ['Kyle', 'Cody'];
export const STORAGE_KEY = 'critters-map-asset-review-v1';
export const CATEGORIES = ['Terrain & paths','Trees & plants','Buildings','Outdoor props','Home furniture','Laboratory','Critter Center','Critter Shop','Gym','Animated scenery','Other map art'];
const allowedPath = p => typeof p === 'string' && /^(?:assets|assets2)\/[\w./ -]+\.(?:png|svg)$/i.test(p) &&
  !p.split('/').includes('..') && !/^assets\/(?:critters\/|battle-scenes\/|npc-|(?:male|female)\.png)/i.test(p) &&
  !/^assets\/region-map/i.test(p);
const basename = p => p.split('/').at(-1).replace(/\.(png|svg)$/i, '');
const title = p => basename(p).replace(/[-_]+/g, ' ').replace(/^./, x=>x.toUpperCase());
export function categoryFor(path) {
  if (path.includes('/interactive-animated/')) return 'Animated scenery';
  if (path.includes('/residential-furniture/')) return 'Home furniture';
  if (path.includes('/laboratory/')) return 'Laboratory';
  if (path.includes('/critter-center/')) return 'Critter Center';
  if (path.includes('/critter-shop/')) return 'Critter Shop';
  if (path.includes('/grass-gym/')) return 'Gym';
  const name = basename(path).replace(/^outdoor-/, '');
  if (path.includes('/editor-terrain/') || /^(?:grass(?:-(?!tuft|flower|white))?|tall-grass|dirt|worn-dirt|brick|paving|paddy|rice|cliff|ledge|stairs|sand|shore|riverbank|shallow-water|water(?:-(?:\d|foam))|floor|ceramic|checker|cobblestone|tatami|planks|wood-floor|stone-path|stone-stairs|ruin-floor|ruin-paving|terrain|flagstone)/.test(name)) return 'Terrain & paths';
  if (path.includes('/trees/') || /^(?:tree|bamboo|flower|hedge|shrub|grass-tuft|leafy-plant|lily|mushroom|plant|potted-flower|bush|foliage|wheat|fallen-log|grass-flower|grass-white|grass-pebbles)/.test(name)) return 'Trees & plants';
  if (/^(?:house|lab-|village-|barn|shop|building|roof|facade|window|wall|wood-panel|wall-)/.test(name)) return 'Buildings';
  if (path.includes('/outdoor-scenery/') || /^(?:barrel|bench|barrier|fence|crate|fountain|gate|hay|lantern|rock|stones|sign|sack|rope|well|wagon|water|open-shelter|windmill|street|pond|rubble|ruin|stone|pitchfork|pebbles|drying)/.test(name)) return 'Outdoor props';
  return 'Other map art';
}
export function createCards(paths, animations = []) {
  const inventory = new Set([...paths, ...animations.flatMap(a=>Array.isArray(a.frames)?a.frames:[])].filter(allowedPath));
  const grouped = new Set(), cards = [];
  // Multi-frame animations receive one decision together, not separate inconsistent votes for frames.
  for (const anim of animations) {
    const frames = [...new Set((anim.frames || []).filter(p=>inventory.has(p)))];
    if(frames.length < 2 || frames.some(p=>grouped.has(p))) continue;
    frames.forEach(p=>grouped.add(p));
    cards.push({id:'animation:'+anim.id, title:anim.label||title(frames[0]), category:'Animated scenery', paths:frames, ms:Math.max(100,Math.min(2000,Number(anim.ms)||240)), kind:anim.kind||'loop'});
  }
  for (const path of inventory) if(!grouped.has(path)) cards.push({id:path,title:title(path),category:categoryFor(path),paths:[path]});
  cards.sort((a,b)=>CATEGORIES.indexOf(a.category)-CATEGORIES.indexOf(b.category)||a.title.localeCompare(b.title,undefined,{numeric:true})||a.id.localeCompare(b.id));
  return cards;
}
// Revisions describe the exact ordered bytes displayed, independent of any path or commit.
export async function contentRevision(frames, digest = bytes => crypto.subtle.digest('SHA-256',bytes)) {
  const hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
  const frameHashes=await Promise.all(frames.map(async bytes=>hex(await digest(bytes))));
  return hex(await digest(new TextEncoder().encode(frameHashes.join('\n'))));
}
const validRevision=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
const safeId=id=>typeof id==='string'&&(allowedPath(id)||/^animation:[\w.-]+$/.test(id));
const safeRecord=x=>x&&['keep','reject'].includes(x.decision)&&typeof x.updatedAt==='string'&&x.updatedAt.length<=40&&Number.isFinite(Date.parse(x.updatedAt));
const cleanRecord=x=>({decision:x.decision,updatedAt:x.updatedAt,...(validRevision(x.revision)?{revision:x.revision}:{})});
const sameRevision=(a,b)=>(a?.revision||null)===(b?.revision||null);
export function newState() {
  return {version:2, reviewer:'Kyle', votes:{Kyle:{},Cody:{}}, archived:{Kyle:{},Cody:{}}, skipped:{Kyle:[],Cody:[]}, history:{Kyle:[],Cody:[]}};
}
function allRecords(state,r,id) {
  return [...(state.archived[r][id]||[]),...(state.votes[r][id]?[state.votes[r][id]]:[])];
}
function byRevision(state,r,id,revision) {
  return allRecords(state,r,id).find(v=>sameRevision(v,{revision}));
}
function putRecord(state,r,id,record) {
  const records=allRecords(state,r,id).filter(v=>!sameRevision(v,record));
  records.push(record);
  // Current real revision votes never disappear behind a later legacy import.
  records.sort((a,b)=>Number(!!a.revision)-Number(!!b.revision)||Date.parse(a.updatedAt)-Date.parse(b.updatedAt));
  state.votes[r][id]=records.pop();
  if(records.length)state.archived[r][id]=records;else delete state.archived[r][id];
}
function removeRevision(state,r,id,revision) {
  const records=allRecords(state,r,id).filter(v=>!sameRevision(v,{revision}));
  delete state.votes[r][id];delete state.archived[r][id];
  records.forEach(v=>putRecord(state,r,id,v));
}
export function readState(input,cards) {
  const output=newState(),ids=new Set(cards.map(c=>c.id));
  if(!input||![1,2].includes(input.version))return output;
  if(REVIEWERS.includes(input.reviewer))output.reviewer=input.reviewer;
  for(const r of REVIEWERS) {
    for(const [id,records] of Object.entries(input.archived?.[r]||{})){
      if(safeId(id)&&Array.isArray(records)) for(const v of records) if(safeRecord(v))putRecord(output,r,id,cleanRecord(v));
    }
    for(const [id,v] of Object.entries(input.votes?.[r]||{}))if((ids.has(id)||safeId(id))&&safeRecord(v))putRecord(output,r,id,cleanRecord(v));
    output.skipped[r]=[...new Set((Array.isArray(input.skipped?.[r])?input.skipped[r]:[]).filter(id=>ids.has(id)))];
    output.history[r]=(Array.isArray(input.history?.[r])?input.history[r]:[]).filter(h=>h&&ids.has(h.id)&&['vote','skip'].includes(h.kind)&&(h.previous===null||safeRecord(h.previous))&&Number.isInteger(h.previousSkipIndex)&&h.previousSkipIndex>=-1)
      .slice(-500).map(h=>({kind:h.kind,id:h.id,previous:h.previous?cleanRecord(h.previous):null,previousSkipIndex:h.previousSkipIndex,...(validRevision(h.revision)?{revision:h.revision}:{})}));
  }
  return output;
}
export function currentVote(state,r,card) {
  return validRevision(card.revision)?byRevision(state,r,card.id,card.revision):null;
}
export function voteStatus(state,r,card){
  const current=currentVote(state,r,card);
  if(current)return {kind:'current',record:current};
  const records=allRecords(state,r,card.id);
  if(!records.length)return {kind:'none',record:null};
  const record=records.at(-1);
  return {kind:!record.revision?'legacy':card.revision?'changed':'unverified',record};
}
export function vote(state,r,card,decision,now=new Date().toISOString()) {
  if(!REVIEWERS.includes(r)||!['keep','reject'].includes(decision)||!validRevision(card.revision))return false;
  const id=card.id,revision=card.revision,previous=currentVote(state,r,card)||null;
  state.history[r].push({kind:'vote',id,revision,previous,previousSkipIndex:state.skipped[r].indexOf(id)});
  state.history[r]=state.history[r].slice(-500);
  putRecord(state,r,id,{decision,updatedAt:now,revision});
  state.skipped[r]=state.skipped[r].filter(p=>p!==id);
  return true;
}
export function skip(state,r,id) {
  state.history[r].push({kind:'skip',id,previous:null,previousSkipIndex:state.skipped[r].indexOf(id)});
  state.history[r]=state.history[r].slice(-500);
  state.skipped[r]=[...state.skipped[r].filter(p=>p!==id),id];
}
export function undo(state,r) {
  const last=state.history[r].pop();if(!last)return null;
  if(last.kind==='vote'){
    removeRevision(state,r,last.id,last.revision);
    if(last.previous)putRecord(state,r,last.id,last.previous);
  }
  const deferred=state.skipped[r].filter(id=>id!==last.id);
  if(last.previousSkipIndex>=0)deferred.splice(last.previousSkipIndex,0,last.id);
  state.skipped[r]=deferred;return last.id;
}
export function queueFor(cards,state,r,category='All',filter='pending') {
  const other=REVIEWERS.find(x=>x!==r);
  const result=cards.filter(c=>{
    if(category!=='All'&&c.category!==category)return false;
    const own=voteStatus(state,r,c),peer=currentVote(state,other,c);
    return filter==='all'||(filter==='pending'&&own.kind!=='current')||
      (filter==='changed'&&['legacy','changed','unverified'].includes(own.kind))||
      (filter==='disagree'&&own.kind==='current'&&peer&&own.record.decision!==peer.decision)||
      (['keep','reject'].includes(filter)&&own.kind==='current'&&own.record.decision===filter);
  });
  const skipped=new Map(state.skipped[r].map((id,i)=>[id,i]));
  return filter==='pending'?result.sort((a,b)=>(skipped.get(a.id)??-1)-(skipped.get(b.id)??-1)):result;
}
export function summary(cards,state,r){
  let keep=0,reject=0,agree=0,disagree=0,needsReview=0;
  const other=REVIEWERS.find(x=>x!==r);
  for(const card of cards){
    const own=voteStatus(state,r,card),theirs=currentVote(state,other,card);
    if(['legacy','changed','unverified'].includes(own.kind))needsReview++;
    if(own.kind==='current'){
      if(own.record.decision==='keep')keep++;else reject++;
      if(theirs){if(theirs.decision===own.record.decision)agree++;else disagree++;}
    }
  }
  return {total:cards.length,keep,reject,pending:cards.length-keep-reject,agree,disagree,needsReview};
}
export function exportReview(cards,state,now=new Date().toISOString()){
  return {format:'critters-map-asset-review',version:2,exportedAt:now,reviewers:REVIEWERS,votes:state.votes,archived:state.archived,
    assets:cards.map(c=>({id:c.id,category:c.category,paths:c.paths,revision:c.revision||null,decisions:Object.fromEntries(REVIEWERS.map(r=>[r,currentVote(state,r,c)]))}))};
}
export function mergeReview(state,payload,cards){
  if(!payload||payload.format!=='critters-map-asset-review'||![1,2].includes(payload.version)||!payload.votes||typeof payload.votes!=='object')throw Error('Not a supported map-review JSON file.');
  const incoming=readState(payload,cards),ids=new Set(cards.map(c=>c.id));
  const result={added:0,updated:0,unchanged:0,conflict:0,unknown:0};
  for(const r of REVIEWERS){
    const imported=new Set();
    for(const id of new Set([...Object.keys(incoming.votes[r]),...Object.keys(incoming.archived[r])])){
      if(!ids.has(id))result.unknown++;
      for(const record of allRecords(incoming,r,id)){
        const local=byRevision(state,r,id,record.revision);
        if(!local){putRecord(state,r,id,record);result.added++;imported.add(id);}
        else if(Date.parse(record.updatedAt)>Date.parse(local.updatedAt)){putRecord(state,r,id,record);result.updated++;imported.add(id);}
        else if(Date.parse(record.updatedAt)===Date.parse(local.updatedAt)&&record.decision!==local.decision)result.conflict++;
        else result.unchanged++;
      }
    }
    // Ignore malformed unavailable IDs, preserve valid removed asset histories.
    result.unknown+=Object.keys(payload.votes[r]||{}).filter(id=>!ids.has(id)&&!safeId(id)).length;
    state.history[r]=state.history[r].filter(h=>!imported.has(h.id));
  }
  return result;
}
export function exportCsv(cards,state){
  const quote=x=>'"'+String(x??'').replace(/"/g,'""')+'"';
  const rows=[['path','category','card_id','kyle_decision','kyle_reviewed_at','cody_decision','cody_reviewed_at','agreement','asset_revision','kyle_previous_vote','kyle_previous_revision','cody_previous_vote','cody_previous_revision']];
  for(const c of cards){
    const k=currentVote(state,'Kyle',c),d=currentVote(state,'Cody',c),ks=voteStatus(state,'Kyle',c),ds=voteStatus(state,'Cody',c);
    for(const path of c.paths)rows.push([path,c.category,c.id,k?.decision,k?.updatedAt,d?.decision,d?.updatedAt,k&&d?(k.decision===d.decision?'agree':'disagree'):'pending',c.revision,ks.kind==='current'?'':ks.record?.decision,ks.kind==='current'?'':ks.record?.revision||ks.kind,ds.kind==='current'?'':ds.record?.decision,ds.kind==='current'?'':ds.record?.revision||ds.kind]);
  }
  return rows.map(r=>r.map(quote).join(',')).join('\r\n')+'\r\n';
}
export function swipeDecision(dx,dy,width) {
  const threshold=Math.max(54,Math.min(110,width*.23));
  return Math.abs(dx)>=threshold&&Math.abs(dx)>Math.abs(dy)*1.25?(dx>0?'keep':'reject'):null;
}
