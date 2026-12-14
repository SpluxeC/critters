'use strict';
// Offline, conservative recovery; never access a real browser save.
const validPosition=p=>!!p&&typeof p.map==='string'&&p.map.length>0&&Number.isSafeInteger(p.x)&&Number.isSafeInteger(p.y)&&p.x>=0&&p.y>=0;
const same=(a,b)=>a?.map===b?.map&&a?.x===b?.x&&a?.y===b?.y;
function parseSave(raw){
 if(typeof raw!=='string'||Buffer.byteLength(raw)>10*1024*1024)throw Error('Save exceeds offline recovery size limit');
 const s=JSON.parse(raw);
 if(!s||Array.isArray(s)||s.hoshinoWorldVersion!==1||!validPosition(s.hoshinoPosition))throw Error('Use a current Hoshino save with an explicit position; legacy saves require separate review');
 return s;
}
function chooseSavePosition(original,reachable,accepted){
 if(!validPosition(original)||!Array.isArray(reachable)||!Array.isArray(accepted)||reachable.length>81||reachable.length!==accepted.length||!same(reachable[0],original)||reachable.some(p=>!validPosition(p)||p.map!==original.map||Math.abs(p.x-original.x)+Math.abs(p.y-original.y)>4)||accepted.some(v=>typeof v!=='boolean'))throw Error('Invalid native save recovery evidence');
 const seen=new Set();for(const p of reachable){const k=p.x+','+p.y;if(seen.has(k))throw Error('Duplicate recovery coordinate');seen.add(k)}
 const i=accepted.findIndex(Boolean);if(i<0)throw Error('No safe nearby saved position; leave the original save and map unchanged');
 return {...original,...reachable[i]};
}
function recoverSave(raw,reachable,accepted){
 const s=parseSave(raw),from={...s.hoshinoPosition},to=chooseSavePosition(from,reachable,accepted);
 if(same(from,to))return {raw,from,to,changed:false};
 return {raw:JSON.stringify({...s,hoshinoPosition:to},null,2)+'\n',from,to,changed:true};
}
module.exports={validPosition,parseSave,chooseSavePosition,recoverSave};
