'use strict';
const crypto=require('node:crypto'),{ANCHOR}=require('./terrain-compiler.cjs');
const MARK='/* CRITTERS_EDITOR_REGIONAL_CANDIDATE */',DRAW="  const yardFence=!inside&&window.CRITTERS_RESIDENTIAL_YARDS.placement(local,q.x,q.y);",VIS="const q=sample.position;if(!q||q.map==='region')return sample.tile;";
const PATH_ANCHOR="if(typeof t==='object'&&t.overlay&&!blueprint.worldEdits?.sceneryAt(q.map,q.x,q.y))continue;";
const DRAW_LINE="  if(regionalEdit){const a=regionalEdit.afterAsset;if(a)benchmark.draw(ctx,a.assetId.slice(6),x*S-ox,y*S-oy,S,a.w,a.h);continue;}";
const IDS=['flower-cluster','wildflower-grass','fern-cluster','leafy-shrub','cattails','lily-cluster','shore-debris','rope-coil','snow-shrub','moss-rock'];
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
function normalizeRegionalPlan(plan){
 if(!Array.isArray(plan)||!plan.length||plan.length>10000)throw Error('Expected 1–10000 regional edits');
 const seen=new Set(),old=new Map(),next=new Map();
 const asset=(a,base,o)=>{
  if(a===null)return null;
  if(!a||Object.keys(a).sort().join(',')!=='assetId,h,id,origin,w'||!a.assetId?.startsWith('decor:')||!IDS.includes(a.assetId.slice(6))||a.w!==25||a.h!==17||!['draft','native'].includes(a.origin)||typeof a.id!=='string'||base&&(a.origin!=='native'||a.id!=='native:region:'+o.x+','+o.y+':'+a.assetId.slice(6))||a.origin==='draft'&&!/^draft:[1-9][0-9]*$/.test(a.id))throw Error('Unsupported regional decoration identity');
  return {id:a.id,assetId:a.assetId,origin:a.origin,w:a.w,h:a.h};
 };
 const result=plan.map(o=>{
  if(!o||Object.keys(o).sort().join(',')!=='afterAsset,afterGround,beforeAsset,beforeGround,map,source,x,y'||o.map!=='region'||!Number.isInteger(o.x)||!Number.isInteger(o.y)||o.x<2||o.y<2||!['grass','path'].includes(o.beforeGround)||!['grass','yard','path','road','plaza','stone'].includes(o.afterGround)||!['regional-route','regional-biome','regional-benchmark','regional-empty','regional-path'].includes(o.source)||(o.source==='regional-path')!==(o.beforeGround==='path'))throw Error('Unsupported regional tile');
  const k=o.x+','+o.y;if(seen.has(k))throw Error('Duplicate regional cell');seen.add(k);
  const b=asset(o.beforeAsset,true,o),a=asset(o.afterAsset,false,o);
  if(b&&a&&a.origin==='draft'&&b.assetId===a.assetId||b&&o.afterGround!==o.beforeGround||a&&o.source!=='regional-path'&&!['grass','yard'].includes(o.afterGround)||o.source==='regional-path'&&b)throw Error('Redundant regional replacement or incompatible ground');
  if(o.beforeGround===o.afterGround&&JSON.stringify(b)===JSON.stringify(a))throw Error('No regional edit');
  if(b){if(old.has(b.id))throw Error('Duplicate regional source identity');old.set(b.id,b)}
  if(a){if(next.has(a.id))throw Error('Duplicate regional destination identity');next.set(a.id,a)}
  return {...o,beforeAsset:b,afterAsset:a};
 });
 for(const a of next.values())if(a.origin==='native'){const b=old.get(a.id);if(!b||b.assetId!==a.assetId)throw Error('Regional native move requires matching origin')}
 return result.sort((a,b)=>a.y-b.y||a.x-b.x);
}
async function applyRegionalEdits(blueprint,terrain,settlements,surface,layout,ops,createNav,benchmark){
 const nav=createNav(blueprint,terrain,settlements,{map:'region',x:0,y:0},{surface}),caps=[{badges:0,storyFlags:{},puzzles:{},defeated:{}},{badges:1,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true},{badges:8,starterReceived:true,rivalBattleCompleted:true,introComplete:true,vegetationCutter:true,waterCritter:true,saddle:true,homesteadOwned:true}],records=Object.create(null),art=new Set();
 const sample=surface.sample.bind(surface),key=(x,y)=>x+','+y,markers=[...(blueprint.region.places||[]),...(blueprint.region.gates||[]),...(blueprint.region.interactive||[]),...(blueprint.region.npcs||[]),...(blueprint.region.npcs||[]).flatMap(n=>n.patrol||[])];
 const safe=(t,o)=>t&&!t.bridge&&!t.waterRoute&&!t.naturalBorder&&!t.restriction&&!t.cutter&&!t.elevationKind&&!t.level&&!t.ledgeDirection&&!t.landGrass&&!t.connectorIds?.length&&!t.settlementBoundaryTheme&&(o.source==='regional-path'?t.overlay==='path'&&t.path&&t.terrain!=='water':t.terrain==='grass'&&!t.overlay&&!t.path&&!t.encounter&&!t.encounterConfig);
 for(const o of ops){
  const p={map:'region',x:o.x,y:o.y},r=sample(o.x,o.y),t=r?.tile,k=key(o.x,o.y);
  if(r?.position.map!=='region'||!safe(t,o)||(t.overlay||t.terrain)!==o.beforeGround||records[k]||!caps.every(c=>nav.valid(p,c))||markers.some(m=>m.x===t.cellX&&m.y===t.cellY)||nav.endpoints('region').some(e=>Math.abs(e.x-o.x)<=3&&Math.abs(e.y-o.y)<=3))throw Error('Protected regional target '+k);
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
   const n=sample(o.x+dx,o.y+dy);if(n?.position.map!=='region'||!n.tile||n.tile.connectorIds?.length||n.tile.ledgeDirection||n.tile.settlementBoundaryTheme)throw Error('Regional edit touches protected connector or traversal buffer '+k);
  }
  if(o.afterAsset)art.add(o.afterAsset.assetId.slice(6));
  records[k]=Object.freeze({...o});
 }
 if(art.size&&!await benchmark.loadArt([...art]))throw Error('Regional decoration atlas unavailable');
 // Keep regionalTile, regionalPassable, crossing and route metadata unchanged.
 const original=surface.sample;
 surface.sample=(x,y)=>{const r=sample(x,y),o=records[key(x,y)];return o&&r?.position.map==='region'?{...r,tile:{...r.tile,editorGroundMaterial:o.afterGround}}:r};
 blueprint.editorRegionalEdits=records;
 for(const o of ops){const p={map:'region',x:o.x,y:o.y};if(!caps.every(c=>nav.valid(p,c))||surface.sample(o.x,o.y)?.tile.editorGroundMaterial!==o.afterGround){surface.sample=original;delete blueprint.editorRegionalEdits;throw Error('Regional postcondition failed')}}
}
function compileRegional(source,plan){
 if(typeof source!=='string'||/\/\* CRITTERS_EDITOR_[A-Z_]+_CANDIDATE \*\//.test(source)||[ANCHOR,DRAW,VIS,PATH_ANCHOR].some(a=>source.split(a).length!==2))throw Error('Regional native source anchors changed or candidate already present');
 const operations=normalizeRegionalPlan(plan);
 const injection='  '+MARK+'\n  await ('+applyRegionalEdits.toString()+')(blueprint,terrain,settlements,surface,layout,'+JSON.stringify(operations)+',window.CRITTERS_HOSHINO_NAVIGATION.create,window.CRITTERS_DECOR_BENCHMARK);\n';
 const visual="if(sample.position?.map==='region'&&sample.tile?.editorGroundMaterial)return sample.tile.editorGroundMaterial;\n ";
 const draw="  const regionalEdit=!inside&&q.map==='region'&&blueprint.editorRegionalEdits?.[k];\n"+DRAW_LINE+"\n";
 const pathDraw="if(typeof t==='object'&&t.overlay==='path'&&q.map==='region'){const routePaint=blueprint.editorRegionalEdits?.[k];if(routePaint?.source==='regional-path'){const a=routePaint.afterAsset;if(a)benchmark?.draw(ctx,a.assetId.slice(6),x*S-ox,y*S-oy,S,a.w,a.h);continue;}}\n  ";
 const candidate=source.replace(ANCHOR,()=>injection+ANCHOR).replace(VIS,()=>visual+VIS).replace(DRAW,()=>draw+DRAW).replace(PATH_ANCHOR,()=>pathDraw+PATH_ANCHOR);
 new(require('node:vm').Script)(candidate);
 return {candidate,operations,sourceSha256:hash(source),candidateSha256:hash(candidate)};
}
module.exports={MARK,DRAW,VIS,PATH_ANCHOR,DRAW_LINE,normalizeRegionalPlan,applyRegionalEdits,compileRegional};
