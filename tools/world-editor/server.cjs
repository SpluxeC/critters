'use strict';
// Read-only PC development server. Never writes repository files or player saves.
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const {execFile}=require('node:child_process');
const {promisify}=require('node:util');
const exec=promisify(execFile);
const ROOT = path.resolve(__dirname, '../..');
const PORT = 4179;
const BASE = '/__editor/';
const SOURCES = ['data/hoshino-world-design-09.critters.json','data/hoshino-world-connectors.json'];
const BOOT = 'let catalogLoadPromise=loadCritterMoveData();\nrequestAnimationFrame(loop);';
const digest = b => crypto.createHash('sha256').update(b).digest('hex');

// Local-only renderer adaptation: keep every native ground/scenery/depth pass,
// replace only the camera and player-dependent presentation. Fail on source drift.
function instrumentRenderer(source) {
  const edits = [
    ["drawHoshinoTallGrass(x,y,sx,sy,false,cold,dry,grassEffect,sway);","if(hoshinoTallGrassTile(t,local,q.x,q.y)&&!actorTiles.has(cellKey)&&!occupiedLots.has(cellKey))editorView?.captureHabitatGround?.(x,y);\n    drawHoshinoTallGrass(x,y,sx,sy,false,cold,dry,grassEffect,sway);"],
    ["if(permanentFence){if(permanentFence.family==='fence'){const sx=x*S-ox,sy=y*S-oy;depth.push({y:y+1,draw:()=>window.HoshinoFences.draw(ctx,sx,sy,S,permanentFence.style,permanentFence.mask,permanentFence.gate)});}else if(permanentFence.family==='ledge')drawHoshinoLedge(x*S-ox,y*S-oy,permanentFence.direction,h,x,y,kind,[0,1,2,3].map(i=>!!(permanentFence.mask&1<<i)));continue;}","if(permanentFence){if(editorView?.captureStructure?.(x,y,permanentFence.asset.assetId))continue;if(permanentFence.family==='fence'){const sx=x*S-ox,sy=y*S-oy;depth.push({y:y+1,draw:()=>window.HoshinoFences.draw(ctx,sx,sy,S,permanentFence.style,permanentFence.mask,permanentFence.gate)});}else if(permanentFence.family==='ledge')drawHoshinoLedge(x*S-ox,y*S-oy,permanentFence.direction,h,x,y,kind,[0,1,2,3].map(i=>!!(permanentFence.mask&1<<i)));continue;}"],
    ["  if(publishedScenery){\n   const a=publishedScenery.after;","  if(publishedScenery){\n   if(editorView?.capturePublishedScenery?.(x,y,publishedScenery))continue;\n   const a=publishedScenery.after;"],
    ["if(t.naturalBorder==='pond'){","if(t.naturalBorder==='pond'){\n   if(editorView?.drainedWaterAt?.(x,y))continue;"],
    ["if(t.naturalBorder==='reef'){","if(t.naturalBorder==='reef'){\n   if(editorView?.drainedWaterAt?.(x,y))continue;"],
    ["if(kind==='grass')continue;","if(kind==='grass'){if(benchmarkFree)editorView?.captureFieldEmpty?.(x,y);continue;}"],
    ["if(kind!=='forest'||nav.valid(q,cap))continue;","if(kind!=='forest'||nav.valid(q,cap)){if(benchmarkFree)editorView?.captureFieldEmpty?.(x,y);continue;}"],
    ["if(benchmark?.ready(biomeBlocked))depth.push({y:y+1,draw:()=>benchmark.draw(ctx,biomeBlocked,sx,sy,S,27,25)});","if(benchmark?.ready(biomeBlocked)&&!editorView?.captureDepth?.(x,y,biomeBlocked,27,25))depth.push({y:y+1,draw:()=>benchmark.draw(ctx,biomeBlocked,sx,sy,S,27,25)});"],
    ["else if(['rock','mountain','volcanic'].includes(kind)&&(kind==='rock'&&local?.kind==='interior'||h%17===0)&&!nav.valid(q,cap))depth.push({y:y+1,draw:()=>{if(!benchmarkScope||!benchmark.draw(ctx,'moss-rock',x*S-ox,y*S-oy,S,28,24))drawHoshinoRock(x*S-ox,y*S-oy,h,kind,inside);}});","else if(['rock','mountain','volcanic'].includes(kind)&&(kind==='rock'&&local?.kind==='interior'||h%17===0)&&!nav.valid(q,cap)){if(!editorView?.captureDepth?.(x,y,benchmarkScope?'moss-rock':window.CRITTERS_NATURAL_ART.rockId(kind,h,inside),28,24))depth.push({y:y+1,draw:()=>{if(!benchmarkScope||!benchmark.draw(ctx,'moss-rock',x*S-ox,y*S-oy,S,28,24))drawHoshinoRock(x*S-ox,y*S-oy,h,kind,inside);}});}"],
    ["if(drawHoshinoApprovedGround(theme,kind,q.x,q.y,x*S-ox,y*S-oy,neighbor))continue;","if(['orchard-blossom','woodland-flowers','lakeside-flowers'].includes(hoshinoApprovedGroundMark(theme,kind,q.x,q.y))&&editorView?.captureGround?.(x,y,'flower-cluster',25,15,'procedural-flower'))continue;\n   if(drawHoshinoApprovedGround(theme,kind,q.x,q.y,x*S-ox,y*S-oy,neighbor))continue;"],
    ["if(theme&&drawHoshinoSettlementDetail(theme,kind,x*S-ox,y*S-oy,h))continue;","if(theme&&kind==='yard'&&h%3===0&&editorView?.captureGround?.(x,y,'flower-cluster',23,14,'procedural-flower'))continue;\n  if(theme&&drawHoshinoSettlementDetail(theme,kind,x*S-ox,y*S-oy,h))continue;"],
    ["if(art.drawDetail(ctx,x*S-ox,y*S-oy,plan,art.windFrame(x,y,ambientNow,ambientStill),uploadedArt))continue;","if(plan&&['flower','leaf','reed','shell','pebble'].includes(plan.type)&&editorView?.captureGround?.(x,y,window.CRITTERS_NATURAL_ART.detailId(plan.type),12,9,'procedural-detail'))continue;\n   if(art.drawDetail(ctx,x*S-ox,y*S-oy,plan,art.windFrame(x,y,ambientNow,ambientStill),uploadedArt))continue;"],
    ["const view=hoshinoRenderView(hoshinoRuntime,p,ox,oy,vw,vh);","const view=hoshinoRenderView(hoshinoRuntime,p,ox,oy,vw,vh);if(editorView?.previewObjects)editorView.previewObjects(view);if(editorView?.previewActors)view.actors=editorView.previewActors(view.actors);"],
    ["if(hoshinoVisualKind(hoshinoProjectedVisualTile(hoshinoRuntime,sample))==='water'){","if((hoshinoRuntime.editorTerrain?.(x,y)??hoshinoVisualKind(hoshinoProjectedVisualTile(hoshinoRuntime,sample)))==='water'){"],
    ["if(hoshinoTallGrassTile(t,local,q.x,q.y)&&!endpoints.some(e=>e.x===x&&e.y===y)","if((editorView?.encounterAt?.(x,y)??hoshinoTallGrassTile(t,local,q.x,q.y))&&!endpoints.some(e=>e.x===x&&e.y===y)"],
    ["if(plan.entranceClearance){art.drawUnderstory(ctx,x*S-ox,y*S-oy,plan,t.terrain,uploadedArt);continue;}","if(editorView?.captureForest?.(x,y,plan,t.terrain,endpoints))continue;\n    if(plan.entranceClearance){art.drawUnderstory(ctx,x*S-ox,y*S-oy,plan,t.terrain,uploadedArt);continue;}"],
    ["if(plan.entranceClearance){art.drawUnderstory(ctx,x*S-ox,y*S-oy,plan,biome,uploadedArt);continue;}","if(editorView?.captureForest?.(x,y,plan,biome,endpoints))continue;\n   if(plan.entranceClearance){art.drawUnderstory(ctx,x*S-ox,y*S-oy,plan,biome,uploadedArt);continue;}"],
    ["if(yardFence){const sx=x*S-ox,sy=y*S-oy;depth.push({y:y+1,draw:()=>window.HoshinoFences.draw(ctx,sx,sy,S,yardFence.style,yardFence.mask)});continue;}","if(yardFence){if(editorView?.captureStructure?.(x,y,'build:fence:'+yardFence.style))continue;const sx=x*S-ox,sy=y*S-oy,mask=editorView?.nativeFenceMask?.(x,y,yardFence.style,yardFence.mask)??yardFence.mask;depth.push({y:y+1,draw:()=>window.HoshinoFences.draw(ctx,sx,sy,S,yardFence.style,mask)});continue;}"],
    ["drawHoshinoLedge(x*S-ox,y*S-oy,t.ledgeDirection,h,x,y,kind,joins);continue;","if(editorView?.captureStructure?.(x,y,t.worldEditConstruction?.asset.assetId||'build:ledge:'+t.ledgeDirection+':'+Math.max(1,Math.min(3,t.level||1))))continue;drawHoshinoLedge(x*S-ox,y*S-oy,t.ledgeDirection,h,x,y,kind,joins);continue;"],
    ["drawHoshinoNaturalCliff(x*S-ox,y*S-oy,neighbors,kind,h,x,y);","if(editorView?.captureStructure?.(x,y,'build:cliff:N:'+Math.max(1,Math.min(3,t.level||1))))continue;drawHoshinoNaturalCliff(x*S-ox,y*S-oy,neighbors,kind,h,x,y);"],
    ["drawHoshinoNaturalCliff(x*S-ox,y*S-oy,neighbors,local.settlementTheme==='alpine'?'snow':local.settlementTheme==='thermal'?'volcanic':'rock',h,x,y);continue;","if(editorView?.captureStructure?.(x,y,'build:cliff:N:1'))continue;drawHoshinoNaturalCliff(x*S-ox,y*S-oy,neighbors,local.settlementTheme==='alpine'?'snow':local.settlementTheme==='thermal'?'volcanic':'rock',h,x,y);continue;"],
    ["depth.push({y:y+1,draw:()=>benchmark.draw(ctx,landscape.id,sx,sy,S,...limits)});continue;","if(editorView?.captureDepth?.(x,y,landscape.id,...limits))continue;depth.push({y:y+1,draw:()=>benchmark.draw(ctx,landscape.id,sx,sy,S,...limits)});continue;"],
    ["depth.push({y:y+1,draw:()=>benchmark.draw(ctx,decor.id,sx,sy,S,30,38)});continue;","if(editorView?.captureDepth?.(x,y,decor.id,30,38))continue;depth.push({y:y+1,draw:()=>benchmark.draw(ctx,decor.id,sx,sy,S,30,38)});continue;"],
    ["depth.push({y:y+1,draw:()=>benchmark.draw(ctx,decor.id,sx,sy,S,30,40)});continue;","if(editorView?.captureDepth?.(x,y,decor.id,30,40))continue;depth.push({y:y+1,draw:()=>benchmark.draw(ctx,decor.id,sx,sy,S,30,40)});continue;"],
    ["if(entranceBuffer.has(x+','+y))continue;","if(['path','road','plaza','stone'].includes(kind)&&!propTiles.has(cellKey)&&!actorTiles.has(cellKey)&&!occupiedLots.has(cellKey))editorView?.captureRoutePath?.(x,y);\n  if(entranceBuffer.has(x+','+y))continue;"],
    ["if(typeof t==='object'&&t.overlay&&!blueprint.worldEdits?.sceneryAt(q.map,q.x,q.y))continue;","if(typeof t==='object'&&t.overlay&&!blueprint.worldEdits?.sceneryAt(q.map,q.x,q.y)){if(['path','road','plaza','stone'].includes(t.overlay)&&!propTiles.has(x+','+y)&&!occupiedLots.has(x+','+y)&&!actorTiles.has(x+','+y))editorView?.captureRoutePath?.(x,y);continue;}"],
    ["const sample=view.sample(x,y),t=sample?.tile;if(!t)continue;const kind=typeof t==='string'?t:t.overlay||t.terrain;","const sample=view.sample(x,y),t=sample?.tile;if(!t)continue;const kind=typeof t==='string'?t:t.overlay||t.terrain;\n  editorView?.captureTerrain?.(x,y);"],
    ["if(landscape?.layer==='ground')benchmark.draw(ctx,landscape.id,x*S-ox,y*S-oy,S,30,24);\n    else if(id)benchmark.draw(ctx,id,x*S-ox,y*S-oy,S,25,17);","if(landscape?.layer==='ground'){if(editorView?.captureGround?.(x,y,landscape.id,30,24)!==true)benchmark.draw(ctx,landscape.id,x*S-ox,y*S-oy,S,30,24);}\n    else if(editorView?.captureGround?.(x,y,id||null,25,17,q.map==='region'?'regional-benchmark':'settlement-ground')!==true&&id)benchmark.draw(ctx,id,x*S-ox,y*S-oy,S,25,17);"],
    ["else if(!routeScope&&!biomeScope&&['grass','yard','rice','swamp'].includes(kind)&&h%23===0)drawHoshinoGroundTuft(x*S-ox,y*S-oy,h,h%3===0,kind);","else if(!routeScope&&!biomeScope&&['grass','yard','rice','swamp'].includes(kind)&&h%23===0){const tuftId=kind==='swamp'?'cattails':kind==='rice'?null:h%3===0?'flower-cluster':h%2?'wildflower-grass':'fern-cluster';if(!tuftId||editorView?.captureGround?.(x,y,tuftId,19,10,'procedural-tuft')!==true)drawHoshinoGroundTuft(x*S-ox,y*S-oy,h,h%3===0,kind);}\n  else if(editorView?.captureGround&&benchmarkGroundFree&&!actorTiles.has(cellKey))editorView.captureGround(x,y,null,25,17,q.map==='region'?'regional-empty':null);"],
    ["const tile=sample?hoshinoProjectedVisualTile(r,sample):hoshinoOutdoorTile(r,p,a,b);","const tile=r.editorTerrain?.(a,b)??(sample?hoshinoProjectedVisualTile(r,sample):hoshinoOutdoorTile(r,p,a,b));"],
    ["depth.sort((a,b)=>a.y-b.y);for(const item of depth)item.draw();","editorView?.drawDraft?.(ox,oy,vw,vh,depth);depth.sort((a,b)=>a.y-b.y);for(const item of depth)item.draw();"],
    ["for(let y=Math.floor(oy/S)-1;y<Math.ceil((oy+vh)/S)+4;y++)for(let x=Math.floor(ox/S)-1;x<Math.ceil((ox+vw)/S)+1;x++){","if(editorView?.layers?.scenery!==false)for(let y=Math.floor(oy/S)-1;y<Math.ceil((oy+vh)/S)+4;y++)for(let x=Math.floor(ox/S)-1;x<Math.ceil((ox+vw)/S)+1;x++){"],
    ["for(const b of places){\n  if(!(b.interior||b.type==='gym'||b.name==='Player home'))continue;","if(editorView?.layers?.buildings!==false)for(const b of places){\n  if(!(b.interior||b.type==='gym'||b.name==='Player home'))continue;"],
    ["for(const o of view.furniture){\n  if(o.type!=='furniture')continue;","if(editorView?.layers?.props!==false)for(const o of view.furniture){\n  if(o.type!=='furniture')continue;"],
    ["for(const o of props){\n  if(o.type==='furniture'||o.type==='hidden')continue;","if(editorView?.layers?.props!==false)for(const o of props){\n  if(o.type==='furniture'||o.type==='hidden')continue;"],
    ["for(const n of actors)depth.push({y:n.y+1,draw:()=>drawActor(n)});","if(editorView?.layers?.actors!==false)for(const n of actors)depth.push({y:n.y+1,draw:()=>drawActor(n)});"],
    ['function drawHoshino(){','function drawHoshino(editorView=null){'],
    ['const v=hoshinoVisualPosition(hoshinoRuntime,p);','const v=editorView?{map:p.map,x:p.x,y:p.y,distance:0,moving:false}:hoshinoVisualPosition(hoshinoRuntime,p);'],
    ['const camera=worldCamera.centered(C.width,C.height,v.x,v.y),{zoom,vw,vh,ox,oy}=camera;','const camera=editorView||worldCamera.centered(C.width,C.height,v.x,v.y),{zoom,vw,vh,ox,oy}=camera;'],
    ['const ambientNow=performance.now(),ambientStill=reducedWorldMotion(),ambientArt=window.CRITTERS_ENVIRONMENT_ART,ambientDark=skyDarkness()>.25;','const ambientNow=editorView?.now??performance.now(),ambientStill=editorView?.still??reducedWorldMotion(),ambientArt=window.CRITTERS_ENVIRONMENT_ART,ambientDark=skyDarkness()>.25;'],
    ["const grassContact=hoshinoGrassMotion(hoshinoRuntime,v,ambientNow,ambientStill,s.movementMode);","const grassContact=editorView?()=>null:hoshinoGrassMotion(hoshinoRuntime,v,ambientNow,ambientStill,s.movementMode);"],
    ["const gait=window.CRITTERS_PLAYER_STYLES.stridePhase(v.distance,s.movementMode),playerMoving=v.moving||playerGaitContinues(hoshinoRuntime.motion,ambientNow);","if(!editorView){const gait=window.CRITTERS_PLAYER_STYLES.stridePhase(v.distance,s.movementMode),playerMoving=v.moving||playerGaitContinues(hoshinoRuntime.motion,ambientNow);"],
    ["drawPlayerTravel(x,y-lift,gait,playerMoving,!!v.hop,lift);}});","drawPlayerTravel(x,y-lift,gait,playerMoving,!!v.hop,lift);}});}"],
    ['drawHoshinoLight(inside,vw,vh);\n if(!inside)drawWeather(vw,vh,ambientNow);','drawHoshinoLight(inside,vw,vh);\n if(editorView)return;\n if(!inside)drawWeather(vw,vh,ambientNow);']
  ];
  for(const [before,after] of edits){
    if(source.split(before).length!==2)throw Error('Native renderer anchor changed: '+before.slice(0,90));
    source=source.replace(before,()=>after);
  }
  // Candidate-only ground record uses the same native draw and capture hooks.
  const {MARK,DRAW_LINE}=require('./asset-compiler.cjs');
  if(source.includes(MARK)){
    if(source.split(DRAW_LINE).length!==2)throw Error('Compiled decoration renderer anchor changed');
    source=source.replace(DRAW_LINE,()=> "    if(compiledGround){const a=compiledGround.after;if(editorView?.captureGround?.(x,y,a?a.assetId.slice(6):null,a?.w||25,a?.h||17,'compiled-ground',a?.id,a?.origin)!==true&&a)benchmark.draw(ctx,a.assetId.slice(6),x*S-ox,y*S-oy,S,a.w,a.h);continue;}");
  }
  const forest=require('./forest-compiler.cjs');
  if(source.includes(forest.MARK))for(const a of [forest.DRAW_NEW,forest.DRAW_NATURAL,forest.DRAW_LOCAL]){
    if(source.split(a).length!==2)throw Error('Compiled forest renderer anchor changed');
    source=source.replace(a,()=>a.replace('))continue;', ')){editorView?.captureCompiledForest?.(x,y,compiledWoodland);continue;}'));
  }
  const groundBefore="if(id)benchmark?.draw(ctx,id,x*S-ox,y*S-oy,S,25,17);", groundAfter="if(editorView?.captureGround?.(x,y,id||null,25,17)!==true&&id)benchmark?.draw(ctx,id,x*S-ox,y*S-oy,S,25,17);";
  if(source.split(groundBefore).length!==3)throw Error('Ground capture anchors changed');
  const parts=source.split(groundBefore);
  source=parts[0]+groundAfter.replace('25,17)',"25,17,'regional-biome')")+parts[1]+groundAfter.replace('25,17)',"25,17,'regional-route')")+parts[2];
  const regional=require('./regional-compiler.cjs');
  if(source.includes(regional.MARK)){
   if(source.split(regional.DRAW_LINE).length!==2)throw Error('Compiled regional renderer anchor changed');
   const routePaintAnchor="if(routePaint?.source==='regional-path'){const a=routePaint.afterAsset;";
   if(source.includes(routePaintAnchor))source=source.replace(routePaintAnchor,()=>routePaintAnchor+"editorView?.captureCompiledRegional?.(x,y,routePaint);");
   source=source.replace(regional.DRAW_LINE,()=>regional.DRAW_LINE.replace('const a=regionalEdit.afterAsset;', 'editorView?.captureCompiledRegional?.(x,y,regionalEdit);const a=regionalEdit.afterAsset;'));
  }
  return source;
}
function instrumentGame(source, bridge) {
  if (source.split(BOOT).length !== 2) throw Error('Production bootstrap changed; audit the editor bridge before loading.');
  const auditGraph=require('./traversal-compiler.cjs').chartConnectivity;
  return instrumentRenderer(source).replace(BOOT, () => 'const editorAuditGraph='+auditGraph.toString()+';\n'+bridge + '\nreturn;');
}
function instrumentIndex(source) {
  const re = /<script src="game\.js\?[^"]+" defer><\/script>/g;
  if ([...source.matchAll(re)].length !== 1 || !source.includes('<head>')) throw Error('Production entry changed; audit the editor bridge.');
  return source.replace('<head>', '<head><base href="/">').replace(re, '<script src="/tools/world-editor/construction.js" defer></script><script src="/tools/world-editor/forest.js" defer></script><script src="/tools/world-editor/building.js" defer></script><script src="/tools/world-editor/validation.js" defer></script><script src="/tools/world-editor/world-audit.js" defer></script><script src="/__editor/game.js" defer></script>');
}
async function sourceBundle(root = ROOT) {
  const published=JSON.parse(await fs.readFile(path.join(root,'data/world-edits/manifest.json'),'utf8'));
  const sources=published.batches.length||published.firstMap||published.interiorBatches?.length||published.advancedBatches?.length?[...SOURCES,'data/world-edits/manifest.json']:SOURCES;
  const buffers = await Promise.all(sources.map(p => fs.readFile(path.join(root,p))));
  const manifest = sources.map((p,i) => ({path:p,bytes:buffers[i].length,sha256:digest(buffers[i])}));
  const patch = {format:'critters-hoshino-editor-patch',version:1,base:manifest,operations:[]};
  return {buffers,manifest,patch};
}
function applyNoop(bundle, patch) {
  if (!patch || patch.format !== 'critters-hoshino-editor-patch' || patch.version !== 1 ||
      !Array.isArray(patch.operations) || patch.operations.length ||
      JSON.stringify(patch.base) !== JSON.stringify(bundle.manifest)) throw Error('Only a matching empty patch is supported in 11.31.1.');
  return bundle.buffers.map((b,i) => {
    if (digest(b) !== bundle.manifest[i].sha256) throw Error('Source revision mismatch.');
    return Buffer.from(b);
  });
}
// Conservative source fingerprint: exact checkout commit, tracked working-tree
// changes (including staged changes) and nonignored untracked input contents.
// Never treat a different checkout or a failed fingerprint as compatible.
async function sourceRevision(root=ROOT){
 const git=async args=>(await exec('git',['-C',root,...args],{encoding:'buffer',maxBuffer:64*1024*1024})).stdout;
 const head=(await git(['rev-parse','HEAD'])).toString().trim();
 const diff=await git(['diff','--binary','HEAD','--']);
 const names=(await git(['ls-files','--others','--exclude-standard','-z'])).toString().split('\0').filter(Boolean).sort();
 const h=crypto.createHash('sha256');h.update(head);h.update(diff);
 for(const name of names){
  if(name.split('/').includes('node_modules'))continue; // dependency installation is not an authored world edit
  if(path.isAbsolute(name)||name.split('/').some(p=>!p||p==='..'||p==='.git')||name.includes('\\')||name.includes('\0'))throw Error('Invalid Git fingerprint path');
  const file=await fs.realpath(path.join(root,name)),realRoot=await fs.realpath(root);
  if(!file.startsWith(realRoot+path.sep)||!(await fs.stat(file)).isFile())throw Error('Unsafe Git fingerprint path');
  const b=await fs.readFile(file);h.update(name+'\0'+digest(b)+'\0');
 }
 return h.digest('hex');
}
async function baseline(root = ROOT) {
  const bundle = await sourceBundle(root);
  const imported = JSON.parse(JSON.stringify(bundle.patch));
  const result = applyNoop(bundle, imported);
  if (!result.every((b,i) => b.equals(bundle.buffers[i]))) throw Error('No-op export changed source bytes.');
  const world = JSON.parse(result[0]), connectors = JSON.parse(result[1]);
  return {manifest:bundle.manifest,revision:await sourceRevision(root),patch:imported,byteExact:true,region:{w:world.region.w,h:world.region.h,scale:world.tileScale},details:Object.keys(world.details).length,connectors:connectors.plans.length};
}
const TYPES = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.jpg':'image/jpeg','.jpeg':'image/jpeg','.ogg':'audio/ogg','.mp3':'audio/mpeg','.wav':'audio/wav','.woff2':'font/woff2'};
async function safeFile(root, pathname) {
  const relative = decodeURIComponent(pathname).replace(/^\/+/, '');
  if (!relative || relative.split('/').some(p=>!p||p==='..'||p.startsWith('.')) || relative.includes('\\') || relative.includes('\0')) throw Error('Invalid path');
  const file = await fs.realpath(path.join(root,relative)), realRoot=await fs.realpath(root);
  if (!file.startsWith(realRoot+path.sep) || !(await fs.stat(file)).isFile()) throw Error('Not a file');
  return file;
}
function createServer(root = ROOT, port = PORT, {candidateGame=null,candidateNavigation=null}={}) {
  return http.createServer(async (req,res)=>{
    const send=(code,body,type='text/plain; charset=utf-8')=>{res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'SAMEORIGIN'});res.end(body)};
    try {
      if(req.headers.host !== '127.0.0.1:'+req.socket.localPort) return send(403,'Use the loopback address.');
      if(req.method!=='GET') return send(405,'Read-only server.');
      const u=new URL(req.url,'http://127.0.0.1:'+port);
      if(u.pathname===BASE+'baseline')return send(200,JSON.stringify(await baseline(root)),TYPES['.json']);
      if(u.pathname===BASE+'runtime')return send(200,instrumentIndex(await fs.readFile(path.join(root,'index.html'),'utf8')),TYPES['.html']);
      if(u.pathname===BASE+'game.js')return send(200,instrumentGame(candidateGame??await fs.readFile(path.join(root,'game.js'),'utf8'),await fs.readFile(path.join(root,'tools/world-editor/runtime-bridge.js'),'utf8')),TYPES['.js']);
      if(candidateNavigation&&u.pathname==='/hoshino-navigation.js')return send(200,candidateNavigation,TYPES['.js']);
      const name=u.pathname==='/'?'/tools/world-editor/index.html':u.pathname;
      let file;try{file=await safeFile(root,name)}catch{return send(404,'Not found')}
      return send(200,await fs.readFile(file),TYPES[path.extname(file)]||'application/octet-stream');
    }catch(e){console.error(e);send(500,'Editor initialization failed: '+e.message)}
  });
}
if(require.main===module)createServer().listen(PORT,'127.0.0.1',()=>console.log('Critters read-only editor: http://127.0.0.1:'+PORT+'/'));
module.exports={instrumentGame,instrumentIndex,sourceBundle,applyNoop,baseline,sourceRevision,safeFile,createServer};
