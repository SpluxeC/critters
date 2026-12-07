// Standalone review catalog. No code here imports or changes game state.
export const REVIEWERS = ['Kyle', 'Cody'];
export const STORAGE_KEY = 'critters-map-asset-review-v1';
export const CATEGORIES = ['Terrain & paths','Trees & plants','Buildings','Outdoor props','Home furniture','Laboratory','Critter Center','Critter Shop','Gym','Animated scenery','Other map art'];
const allowedPath = p => typeof p === 'string' && /^(?:assets|assets2)\/[\w./ -]+\.(?:png|svg)$/i.test(p) &&
  !p.split('/').includes('..') && !/^assets\/(?:critters\/|battle-scenes\/|npc-|(?:male|female)\.png)/i.test(p) &&
  !/^assets\/region-map/i.test(p);
const basename = p => p.split('/').at(-1).replace(/\.(png|svg)$/i, '');
const title = p => {
 const name=basename(p), match=name.match(/^(.*?)-(\d+)-(\d{3})$/);
 return (match?match[1].replace(/[-_]+/g,' ')+' · set '+match[2]+', tile '+match[3]:name.replace(/[-_]+/g,' ')).replace(/^./,x=>x.toUpperCase());
};
export const OPTION_IDS=['A','B','C','D'];
export function sourceLocation(card){
 const folder=card.paths[0]?.split('/').slice(1,-1).join(' / ');
 return card.category+(folder?' · '+folder.replace(/[-_]/g,' '):' · general map art');
}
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
const validVersion=x=>typeof x==='string'&&x.length>0&&x.length<=2048;
// The selected alternatives are defined by the ordered source frames and fixed generator version.
// Browser-specific PNG compression or SVG renderer differences must not split equivalent ballots.
export async function optionRevision(sourceRevision,variantVersion,digest=bytes=>crypto.subtle.digest('SHA-256',bytes)){
 if(!validRevision(sourceRevision)||!validVersion(variantVersion))throw Error('Missing option revision metadata');
 const bytes=new TextEncoder().encode(JSON.stringify(['map-review-options-v3',sourceRevision,variantVersion]));
 return Array.from(new Uint8Array(await digest(bytes)),b=>b.toString(16).padStart(2,'0')).join('');
}
const safeId=id=>typeof id==='string'&&(allowedPath(id)||/^animation:[\w.-]+$/.test(id));
const validSelection=x=>Array.isArray(x)&&x.length<=4&&x.every(n=>Number.isInteger(n)&&n>=0&&n<4)&&new Set(x).size===x.length;
const validOptions=x=>x&&validSelection(x.selected)&&validRevision(x.revision)&&validRevision(x.sourceRevision)&&validVersion(x.variantVersion);
const safeRecord=x=>x&&typeof x.updatedAt==='string'&&x.updatedAt.length<=40&&Number.isFinite(Date.parse(x.updatedAt))&&(validOptions(x)||['keep','reject'].includes(x.decision));
const cleanRecord=x=>validOptions(x)?{selected:[...x.selected].sort((a,b)=>a-b),updatedAt:x.updatedAt,revision:x.revision,sourceRevision:x.sourceRevision,variantVersion:x.variantVersion}:{decision:x.decision,updatedAt:x.updatedAt,...(validRevision(x.revision)?{revision:x.revision}:{})};
const sameRevision=(a,b)=>!!validOptions(a)===!!validOptions(b)&&(a?.revision||null)===(b?.revision||null)&&(!validOptions(a)||(a.variantVersion===b.variantVersion&&a.sourceRevision===b.sourceRevision));
const sameSelection=(a,b)=>a?.selected?.length===b?.selected?.length&&a.selected.every((n,i)=>n===b.selected[i]);
const recordText=r=>validOptions(r)?(r.selected.map(i=>OPTION_IDS[i]).join('+')||'None'):r?.decision||'';
const sameDecision=(a,b)=>validOptions(a)&&validOptions(b)?sameSelection(a,b):a?.decision===b?.decision;
export function newState() {
 return {version:3,reviewer:'Kyle',votes:{Kyle:{},Cody:{}},archived:{Kyle:{},Cody:{}},skipped:{Kyle:[],Cody:[]},history:{Kyle:[],Cody:[]}};
}
function allRecords(state,r,id) {
 return [...(state.archived[r][id]||[]),...(state.votes[r][id]?[state.votes[r][id]]:[])];
}
function byRecord(state,r,id,record) { return allRecords(state,r,id).find(v=>sameRevision(v,record)); }
function putRecord(state,r,id,record) {
 const records=allRecords(state,r,id).filter(v=>!sameRevision(v,record));records.push(record);
 // New multidimensional ballots remain foremost; binary votes stay in the historical archive.
 records.sort((a,b)=>Number(!!validOptions(a))-Number(!!validOptions(b))||Number(!!a.revision)-Number(!!b.revision)||Date.parse(a.updatedAt)-Date.parse(b.updatedAt));
 state.votes[r][id]=records.pop();
 if(records.length)state.archived[r][id]=records;else delete state.archived[r][id];
}
function removeRecord(state,r,id,record) {
 const records=allRecords(state,r,id).filter(v=>!sameRevision(v,record));
 delete state.votes[r][id];delete state.archived[r][id];records.forEach(v=>putRecord(state,r,id,v));
}
export function readState(input,cards) {
 const output=newState(),ids=new Set(cards.map(c=>c.id));
 if(!input||![1,2,3].includes(input.version))return output;
 if(REVIEWERS.includes(input.reviewer))output.reviewer=input.reviewer;
 for(const r of REVIEWERS){
  for(const [id,records] of Object.entries(input.archived?.[r]||{})){
   if(safeId(id)&&Array.isArray(records))for(const v of records)if(safeRecord(v))putRecord(output,r,id,cleanRecord(v));
  }
  for(const [id,v] of Object.entries(input.votes?.[r]||{}))if((ids.has(id)||safeId(id))&&safeRecord(v))putRecord(output,r,id,cleanRecord(v));
  output.skipped[r]=[...new Set((Array.isArray(input.skipped?.[r])?input.skipped[r]:[]).filter(id=>ids.has(id)))];
  // Do not undo historic binary reviews using the four-choice interface.
  output.history[r]=(Array.isArray(input.history?.[r])?input.history[r]:[]).filter(h=>h&&ids.has(h.id)&&((h.kind==='skip')||(h.kind==='vote'&&validOptions(h.ballot)&&(h.previous===null||validOptions(h.previous))))&&Number.isInteger(h.previousSkipIndex)&&h.previousSkipIndex>=-1)
   .slice(-500).map(h=>({kind:h.kind,id:h.id,previous:h.kind==='vote'&&h.previous?cleanRecord(h.previous):null,previousSkipIndex:h.previousSkipIndex,...(h.kind==='vote'?{ballot:cleanRecord(h.ballot)}:{})}));
 }
 return output;
}
export function currentVote(state,r,card){
 return validRevision(card.revision)&&validRevision(card.sourceRevision)&&validVersion(card.variantVersion)?allRecords(state,r,card.id).find(v=>validOptions(v)&&v.revision===card.revision&&v.sourceRevision===card.sourceRevision&&v.variantVersion===card.variantVersion)||null:null;
}
export function voteStatus(state,r,card){
 const current=currentVote(state,r,card);if(current)return {kind:'current',record:current};
 const records=allRecords(state,r,card.id);if(!records.length)return {kind:'none',record:null};
 const record=records.at(-1);return {kind:!validOptions(record)?'legacy':card.revision?'changed':'unverified',record};
}
export function vote(state,r,card,selected,now=new Date().toISOString()){
 if(!REVIEWERS.includes(r)||!validSelection(selected)||!validRevision(card.revision)||!validRevision(card.sourceRevision)||!validVersion(card.variantVersion))return false;
 const id=card.id,previous=currentVote(state,r,card),ballot=cleanRecord({selected,updatedAt:now,revision:card.revision,sourceRevision:card.sourceRevision,variantVersion:card.variantVersion});
 state.history[r].push({kind:'vote',id,ballot,previous,previousSkipIndex:state.skipped[r].indexOf(id)});
 state.history[r]=state.history[r].slice(-500);putRecord(state,r,id,ballot);
 state.skipped[r]=state.skipped[r].filter(p=>p!==id);return true;
}
export function skip(state,r,id){
 state.history[r].push({kind:'skip',id,previous:null,previousSkipIndex:state.skipped[r].indexOf(id)});
 state.history[r]=state.history[r].slice(-500);state.skipped[r]=[...state.skipped[r].filter(p=>p!==id),id];
}
export function undo(state,r){
 const last=state.history[r].pop();if(!last)return null;
 if(last.kind==='vote'){removeRecord(state,r,last.id,last.ballot);if(last.previous)putRecord(state,r,last.id,last.previous);}
 const deferred=state.skipped[r].filter(id=>id!==last.id);
 if(last.previousSkipIndex>=0)deferred.splice(last.previousSkipIndex,0,last.id);
 state.skipped[r]=deferred;return last.id;
}
export function optionConsensus(state,card){
 const k=currentVote(state,'Kyle',card),d=currentVote(state,'Cody',card);
 return OPTION_IDS.map((id,i)=>({id,kyle:k?k.selected.includes(i):null,cody:d?d.selected.includes(i):null,agreement:k&&d?k.selected.includes(i)===d.selected.includes(i)?'agree':'disagree':'pending'}));
}
export function queueFor(cards,state,r,category='All',filter='pending'){
 const other=REVIEWERS.find(x=>x!==r);
 const result=cards.filter(c=>{
  if(category!=='All'&&c.category!==category)return false;
  const own=voteStatus(state,r,c),peer=currentVote(state,other,c),curr=own.kind==='current';
  return filter==='all'||(filter==='pending'&&!curr)||(filter==='changed'&&['legacy','changed','unverified'].includes(own.kind))||
    (filter==='disagree'&&curr&&peer&&!sameSelection(own.record,peer))||(filter==='selected'&&curr&&own.record.selected.length>0)||(filter==='none'&&curr&&own.record.selected.length===0);
 });
 const skipped=new Map(state.skipped[r].map((id,i)=>[id,i]));
 return filter==='pending'?result.sort((a,b)=>(skipped.get(a.id)??-1)-(skipped.get(b.id)??-1)):result;
}
export function summary(cards,state,r){
 let selected=0,none=0,agree=0,disagree=0,needsReview=0;
 const other=REVIEWERS.find(x=>x!==r);
 for(const card of cards){
  const own=voteStatus(state,r,card),theirs=currentVote(state,other,card);
  if(['legacy','changed','unverified'].includes(own.kind))needsReview++;
  if(own.kind==='current'){
   if(own.record.selected.length)selected++;else none++;
   if(theirs){if(sameSelection(own.record,theirs))agree++;else disagree++;}
  }
 }
 return {total:cards.length,selected,none,pending:cards.length-selected-none,agree,disagree,needsReview};
}
export function exportReview(cards,state,now=new Date().toISOString(),scheme=null){
 return {format:'critters-map-asset-review',version:3,exportedAt:now,reviewers:REVIEWERS,scheme,votes:state.votes,archived:state.archived,
  assets:cards.map(c=>({id:c.id,title:c.title,category:c.category,paths:c.paths,optionLabels:c.optionLabels||null,optionDescriptions:c.optionDescriptions||null,revision:c.revision||null,sourceRevision:c.sourceRevision||null,variantVersion:c.variantVersion||null,decisions:Object.fromEntries(REVIEWERS.map(r=>[r,currentVote(state,r,c)])),options:optionConsensus(state,c)}))};
}
export function mergeReview(state,payload,cards){
 if(!payload||payload.format!=='critters-map-asset-review'||![1,2,3].includes(payload.version)||!payload.votes||typeof payload.votes!=='object')throw Error('Not a supported map-review JSON file.');
 const incoming=readState(payload,cards),ids=new Set(cards.map(c=>c.id));
 const result={added:0,updated:0,unchanged:0,conflict:0,unknown:0};
 for(const r of REVIEWERS){
  const imported=new Set();
  for(const id of new Set([...Object.keys(incoming.votes[r]),...Object.keys(incoming.archived[r])])){
   if(!ids.has(id))result.unknown++;
   for(const record of allRecords(incoming,r,id)){
    const local=byRecord(state,r,id,record);
    if(!local){putRecord(state,r,id,record);result.added++;imported.add(id);}
    else if(Date.parse(record.updatedAt)>Date.parse(local.updatedAt)){putRecord(state,r,id,record);result.updated++;imported.add(id);}
    else if(Date.parse(record.updatedAt)===Date.parse(local.updatedAt)&&!sameDecision(record,local))result.conflict++;
    else result.unchanged++;
   }
  }
  result.unknown+=Object.keys(payload.votes[r]||{}).filter(id=>!ids.has(id)&&!safeId(id)).length;
  state.history[r]=state.history[r].filter(h=>!imported.has(h.id));
 }
 return result;
}
export function exportCsv(cards,state){
 const quote=x=>'"'+String(x??'').replace(/"/g,'""')+'"';
 const rows=[['path','category','asset_name','card_id','source_revision','variant_version','option_revision','kyle_selected','kyle_reviewed_at','cody_selected','cody_reviewed_at','exact_agreement',...OPTION_IDS.flatMap(letter=>['kyle_'+letter,'cody_'+letter,letter+'_agreement']),'kyle_previous_vote','kyle_previous_revision','cody_previous_vote','cody_previous_revision']];
 for(const c of cards){
  const k=currentVote(state,'Kyle',c),d=currentVote(state,'Cody',c),ks=voteStatus(state,'Kyle',c),ds=voteStatus(state,'Cody',c);
  const status=optionConsensus(state,c).flatMap(o=>[o.kyle===null?'':o.kyle?'yes':'no',o.cody===null?'':o.cody?'yes':'no',o.agreement]);
  for(const path of c.paths)rows.push([path,c.category,c.title,c.id,c.sourceRevision,c.variantVersion,c.revision,k?recordText(k):'',k?.updatedAt,d?recordText(d):'',d?.updatedAt,k&&d?(sameSelection(k,d)?'agree':'disagree'):'pending',...status,ks.kind==='current'?'':recordText(ks.record),ks.kind==='current'?'':ks.record?.revision||ks.kind,ds.kind==='current'?'':recordText(ds.record),ds.kind==='current'?'':ds.record?.revision||ds.kind]);
 }
 return rows.map(r=>r.map(quote).join(',')).join('\r\n')+'\r\n';
}
