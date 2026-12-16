'use strict';
// Verify the complete editor envelope, including review-only changes. This is
// an intake gate, not a publisher. No input is filtered or rewritten.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const COORD=['x','y','map','localX','localY'];
const ACTION=['asset','terrain','gameplay','objectProposal'];
const FLAGS=['structuralProposal','terrainProposal','recoveryProposal'];
const own=(o,k)=>Object.hasOwn(o,k);
function auditDraft(draft){
 if(!draft||draft.format!=='critters-hoshino-editor-draft'||draft.version!==2||typeof draft.sourceRevision!=='string'||!Array.isArray(draft.base)||!Array.isArray(draft.cells)||!draft.cells.length||draft.cells.length>250000)throw Error('Invalid editor draft envelope');
 const seen=new Set(),localSeen=new Set(),assetIds=new Set(),objectIds=new Set(),destinations=new Set(),nativeMoves=[];
 const summary={cells:draft.cells.length,actions:0,placements:0,erasures:0,blockingForest:0,terrain:0,encounterRemovals:0,objectMoves:0,maps:{},assets:{},flags:{},terrainMaterials:{},otherGameplay:0,otherObjectActions:0,issues:[]};
 const fail=(c,msg)=>{throw Error((c?c.map+':'+c.localX+','+c.localY+' (world '+c.x+','+c.y+'): ':'')+msg)};
 const bump=(o,k)=>o[k]=(o[k]||0)+1;
 for(const c of draft.cells){
  if(!c||typeof c!=='object'||typeof c.map!=='string'||!c.map||COORD.filter(k=>k!=='map').some(k=>!Number.isInteger(c[k])||c[k]<0))fail(c,'Invalid coordinate');
  if(c.map==='region'&&(c.x!==c.localX||c.y!==c.localY))fail(c,'Regional projection mismatch');
  const w=c.x+','+c.y,l=c.map+':'+c.localX+','+c.localY;
  if(seen.has(w)||localSeen.has(l))fail(c,'Duplicate cell');seen.add(w);localSeen.add(l);
  const unsupported=Object.keys(c).filter(k=>![...COORD,...ACTION,...FLAGS].includes(k));
  if(unsupported.length)fail(c,'Unrecognized fields: '+unsupported.join(', '));
  const actions=ACTION.filter(k=>own(c,k));if(!actions.length)fail(c,'No action');summary.actions+=actions.length;bump(summary.maps,c.map);
  for(const k of FLAGS)if(own(c,k)){if(c[k]!==true)fail(c,'Invalid '+k);bump(summary.flags,k)}
  if(c.structuralProposal&&!own(c,'asset')||c.terrainProposal&&!own(c,'terrain'))fail(c,'Proposal without matching action');
  if(own(c,'asset')){
   const a=c.asset;
   if(a===null)summary.erasures++;
   else {
    if(!a||typeof a.id!=='string'||!a.id||typeof a.assetId!=='string'||!['draft','native'].includes(a.origin)||a.origin==='draft'&&!/^draft:[1-9]\d*$/.test(a.id)||assetIds.has(a.id)||Object.keys(a).some(k=>!['id','assetId','origin','boundary','w','h'].includes(k)))fail(c,'Invalid or duplicate asset identity');
    if(!/^(forest:tree:[a-z-]+(?::small)?|forest:understory:[a-z-]+|build:[A-Za-z0-9:-]+|decor:[a-z-]+)$/.test(a.assetId))fail(c,'Unrecognized asset family');
    if(own(a,'boundary')&&typeof a.boundary!=='boolean')fail(c,'Invalid boundary flag');
    if(a.boundary&&!/^forest:(tree:|understory:(leafy-shrub|snow-shrub)$)/.test(a.assetId))fail(c,'Non-solid boundary art');
    if(a.origin==='native')nativeMoves.push({cell:c,id:a.id});
    assetIds.add(a.id);summary.placements++;if(a.boundary)summary.blockingForest++;bump(summary.assets,a.assetId);
   }
  }
  if(own(c,'terrain')){if(typeof c.terrain!=='string'||!c.terrain)fail(c,'Invalid terrain');summary.terrain++;bump(summary.terrainMaterials,c.terrain)}
  if(own(c,'gameplay')){if(!c.gameplay||typeof c.gameplay!=='object'||Array.isArray(c.gameplay))fail(c,'Invalid gameplay');if(Object.keys(c.gameplay).length===1&&c.gameplay.encounter==='none')summary.encounterRemovals++;else summary.otherGameplay++}
  if(own(c,'objectProposal')){const o=c.objectProposal;if(!o||typeof o.id!=='string'||objectIds.has(o.id))fail(c,'Invalid or duplicate object identity');objectIds.add(o.id);if(o.action==='move'&&Number.isInteger(o.x)&&Number.isInteger(o.y)&&o.x>=0&&o.y>=0){const k=o.x+','+o.y;if(destinations.has(k))fail(c,'Duplicate object destination');destinations.add(k);summary.objectMoves++}else summary.otherObjectActions++}
 }
 const byLocal=new Map(draft.cells.map(c=>[c.map+':'+c.localX+','+c.localY,c]));
 for(const {cell:c,id} of nativeMoves){
  const m=/^native(?:-depth)?:([^:]+):(\d+),(\d+):(.+)$/.exec(id);
  if(!m){summary.issues.push({type:'native-identity-needs-review',id,world:[c.x,c.y]});continue}
  const source=byLocal.get(m[1]+':'+m[2]+','+m[3]);
  if(!source||!own(source,'asset')||source.asset?.id===id){if(draft.base.some(b=>b.path==='data/world-edits/manifest.json'))summary.issues.push({type:'published-native-move-needs-baseline',id,world:[c.x,c.y]});else fail(c,'Moved native scenery has no matching source removal')}
 }
 return summary;
}
function verifyBase(draft,root){
 const expected=['data/hoshino-world-design-09.critters.json','data/hoshino-world-connectors.json'];
 const layerPath='data/world-edits/manifest.json';
 const layers=JSON.parse(fs.readFileSync(path.join(root,layerPath),'utf8'));if(layers.batches.length)expected.push(layerPath);
 if(draft.base.length!==expected.length)throw Error('Incomplete baseline proof');
 return expected.map(name=>{const entry=draft.base.find(p=>p.path===name);if(!entry)throw Error('Missing baseline '+name);const b=fs.readFileSync(path.join(root,name));if(b.length!==entry.bytes||hash(b)!==entry.sha256)throw Error('Baseline mismatch: '+name+'; reconcile before compilation');return {path:name,bytes:b.length,sha256:hash(b)}});
}
function inspectFile(file,root,{expectedSha256,verify=true}={}){
 const bytes=fs.readFileSync(file),sha256=hash(bytes);
 if(expectedSha256&&sha256!==expectedSha256)throw Error('Draft byte digest differs; no substitutions permitted');
 const draft=JSON.parse(bytes.toString('utf8')),summary=auditDraft(draft),base=verify?verifyBase(draft,root):null;
 return {format:'critters-map-batch-intake',version:1,sha256,bytes:bytes.length,sourceRevision:draft.sourceRevision,baseVerified:!!base,base,summary,publicationStatus:'NOT_COMPILED'};
}
module.exports={auditDraft,verifyBase,inspectFile};
if(require.main===module){const [file,expectedSha256]=process.argv.slice(2);if(!file)throw Error('Usage: node tools/world-editor/batch-preflight.cjs path/to/draft.json [expected SHA256]');console.log(JSON.stringify(inspectFile(file,path.resolve(__dirname,'../..'),{expectedSha256}),null,2))}
