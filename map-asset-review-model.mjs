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
export function newState() {
  return {version:1, reviewer:'Kyle', votes:{Kyle:{},Cody:{}}, skipped:{Kyle:[],Cody:[]}, history:{Kyle:[],Cody:[]}};
}
const safeRecord = x => x && ['keep','reject'].includes(x.decision) && typeof x.updatedAt==='string' &&
  x.updatedAt.length<=40 && Number.isFinite(Date.parse(x.updatedAt));
export function readState(input, cards) {
  const output = newState(), ids = new Set(cards.map(x=>x.id));
  if (!input || input.version!==1) return output;
  if (REVIEWERS.includes(input.reviewer)) output.reviewer=input.reviewer;
  for (const reviewer of REVIEWERS) {
    for (const [id,record] of Object.entries(input.votes?.[reviewer]||{})) if(ids.has(id)&&safeRecord(record)) output.votes[reviewer][id]={decision:record.decision,updatedAt:record.updatedAt};
    output.skipped[reviewer]=[...new Set((Array.isArray(input.skipped?.[reviewer])?input.skipped[reviewer]:[]).filter(id=>ids.has(id)))];
    output.history[reviewer]=(Array.isArray(input.history?.[reviewer])?input.history[reviewer]:[]).filter(r=>r&&ids.has(r.id)&&['vote','skip'].includes(r.kind)&&(r.previous===null||safeRecord(r.previous))&&Number.isInteger(r.previousSkipIndex)&&r.previousSkipIndex>=-1).slice(-500);
  }
  return output;
}
export function vote(state, reviewer, cardId, decision, now=new Date().toISOString()) {
  if(!REVIEWERS.includes(reviewer)||!['keep','reject'].includes(decision)) return false;
  const previous=state.votes[reviewer][cardId]||null;
  state.history[reviewer].push({kind:'vote',id:cardId,previous,previousSkipIndex:state.skipped[reviewer].indexOf(cardId)});
  state.history[reviewer]=state.history[reviewer].slice(-500);
  state.votes[reviewer][cardId]={decision,updatedAt:now};
  state.skipped[reviewer]=state.skipped[reviewer].filter(id=>id!==cardId);
  return true;
}
export function skip(state, reviewer, cardId) {
  const previous=state.votes[reviewer][cardId]||null;
  state.history[reviewer].push({kind:'skip',id:cardId,previous,previousSkipIndex:state.skipped[reviewer].indexOf(cardId)});
  state.history[reviewer]=state.history[reviewer].slice(-500);
  state.skipped[reviewer]=[...state.skipped[reviewer].filter(id=>id!==cardId),cardId];
}
export function undo(state, reviewer) {
  const last=state.history[reviewer].pop();
  if(!last)return null;
  if(last.kind==='vote') {
    if(last.previous)state.votes[reviewer][last.id]=last.previous;
    else delete state.votes[reviewer][last.id];
  }
  const deferred=state.skipped[reviewer].filter(id=>id!==last.id);
  if(last.previousSkipIndex>=0)deferred.splice(last.previousSkipIndex,0,last.id);
  state.skipped[reviewer]=deferred;
  return last.id;
}
export function queueFor(cards,state,reviewer,category='All',filter='pending') {
  const own=state.votes[reviewer],other=state.votes[REVIEWERS.find(r=>r!==reviewer)];
  const result=cards.filter(c=>(category==='All'||c.category===category) && (
    filter==='all' || filter==='pending'&&!own[c.id] || filter==='disagree'&&own[c.id]&&other[c.id]&&own[c.id].decision!==other[c.id].decision ||
    ['keep','reject'].includes(filter)&&own[c.id]?.decision===filter));
  // Deferred cards remain reviewable at the end of the queue.
  const skipped=new Map(state.skipped[reviewer].map((id,i)=>[id,i]));
  return filter==='pending' ? result.sort((a,b)=>(skipped.get(a.id)??-1)-(skipped.get(b.id)??-1)) : result;
}
export function summary(cards,state,reviewer) {
  let keep=0,reject=0,agree=0,disagree=0;
  const other=REVIEWERS.find(r=>r!==reviewer);
  for(const card of cards){
    const own=state.votes[reviewer][card.id]?.decision, theirs=state.votes[other][card.id]?.decision;
    if(own==='keep')keep++;else if(own==='reject')reject++;
    if(own&&theirs){if(own===theirs)agree++;else disagree++;}
  }
  return {total:cards.length,keep,reject,pending:cards.length-keep-reject,agree,disagree};
}
export function exportReview(cards,state,now=new Date().toISOString()) {
  return {format:'critters-map-asset-review',version:1,exportedAt:now,reviewers:REVIEWERS,
    votes:state.votes,
    assets:cards.map(c=>({id:c.id,category:c.category,paths:c.paths,decisions:Object.fromEntries(REVIEWERS.map(r=>[r,state.votes[r][c.id]||null]))}))};
}
export function mergeReview(state,payload,cards) {
  if(!payload || payload.format!=='critters-map-asset-review'||payload.version!==1||!payload.votes||typeof payload.votes!=='object') throw Error('Not a supported map-review JSON file.');
  const incoming=readState({version:1,votes:payload.votes},cards), ids=new Set(cards.map(c=>c.id));
  const result={added:0,updated:0,unchanged:0,conflict:0,unknown:0};
  for(const r of REVIEWERS){
    // Undo history must not be able to undo imported decisions on cards it previously modified.
    const imported=new Set();
    for(const id of Object.keys(payload.votes[r]||{}))if(!ids.has(id))result.unknown++;
    for(const [id,record] of Object.entries(incoming.votes[r])){
      const local=state.votes[r][id];
      if(!local){state.votes[r][id]=record;result.added++;imported.add(id);}
      else if(Date.parse(record.updatedAt)>Date.parse(local.updatedAt)){state.votes[r][id]=record;result.updated++;imported.add(id);}
      else if(Date.parse(record.updatedAt)===Date.parse(local.updatedAt)&&record.decision!==local.decision)result.conflict++;
      else result.unchanged++;
    }
    state.history[r]=state.history[r].filter(h=>!imported.has(h.id));
  }
  return result;
}
export function exportCsv(cards,state) {
  const quote=x=>'"'+String(x??'').replace(/"/g,'""')+'"';
  const rows=[['path','category','card_id','kyle_decision','kyle_reviewed_at','cody_decision','cody_reviewed_at','agreement']];
  for(const c of cards){
    const k=state.votes.Kyle[c.id],d=state.votes.Cody[c.id];
    for(const path of c.paths)rows.push([path,c.category,c.id,k?.decision,k?.updatedAt,d?.decision,d?.updatedAt,k&&d?(k.decision===d.decision?'agree':'disagree'):'pending']);
  }
  return rows.map(r=>r.map(quote).join(',')).join('\r\n')+'\r\n';
}
export function swipeDecision(dx,dy,width) {
  const threshold=Math.max(54,Math.min(110,width*.23));
  return Math.abs(dx)>=threshold&&Math.abs(dx)>Math.abs(dy)*1.25?(dx>0?'keep':'reject'):null;
}
