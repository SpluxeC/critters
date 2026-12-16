'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{inflateSync}=require('node:zlib'),{createHash}=require('node:crypto');
const root=path.resolve(__dirname,'../..'),api=require('../../preview/runtime.js'),W=require('../../hoshino-world-edits.js');
const read=n=>inflateSync(Buffer.from(fs.readFileSync(path.join(root,'preview',n),'utf8'),'base64'));
const sha=b=>createHash('sha256').update(b).digest('hex');
test('first map preview exactly decodes approved operation stream and metadata',()=>{
 const bytes=read('packed.txt'),meta=read('metadata.txt');assert.equal(sha(bytes),api.packedSha256);assert.equal(sha(meta),api.metadataSha256);
 const candidate=api.decode(bytes,JSON.parse(meta));assert.deepEqual(candidate.counts,api.expected);assert.equal(new Set(candidate.cells.map(c=>c.x+','+c.y)).size,18637);
 assert.equal(candidate.cells.filter(c=>c.asset?.boundary).length,10416);
 assert.equal(candidate.cells.filter(c=>c.asset===null).length,7169);
 assert.equal(candidate.cells.filter(c=>c.asset?.assetId.startsWith('build:')).length,13);
 assert.equal(candidate.cells.filter(c=>c.oldConstruction&&c.asset===null).length,12);
 assert.equal(candidate.cells.filter(c=>c.encounter==='none').length,657);
 assert.equal(candidate.cells.filter(c=>c.npc).length,3);
 for(const b of candidate.base){const raw=fs.readFileSync(path.join(root,b.path));assert.equal(raw.length,b.bytes);assert.equal(sha(raw),b.sha256);}
 const patched=api.instrumentGame(fs.readFileSync(path.join(root,'game.js'),'utf8'));new Function(patched);assert.ok(patched.includes('CRITTERS_FIRST_MAP_PREVIEW.apply'));
});
test('all approved operations are installed in an isolated fixture with native layer interfaces',()=>{
 const candidate=api.decode(read('packed.txt'),JSON.parse(read('metadata.txt'))),mapId=candidate.cells.find(c=>c.map!=='region').map;
 const m={w:64,h:64,terrain:Array(4096).fill('grass'),restrictions:{},elevation:{},encounters:{},encounterConfig:{},npcs:candidate.cells.filter(c=>c.npc).map(c=>({id:c.npc.id,x:c.localX,y:c.localY,patrol:[]}))},tiles=new Map(),key=(x,y)=>x+','+y;
 const locate=(x,y)=>x>=589&&x<589+64&&y>=2220&&y<2220+64?{map:mapId,x:x-589,y:y-2220}:{map:'region',x,y};
 const owners=new Map(candidate.cells.map(c=>[key(c.x,c.y),{map:c.map,x:c.localX,y:c.localY}]));
 for(const c of candidate.cells)if(c.npc)owners.set(key(c.npc.x,c.npc.y),{map:mapId,x:c.npc.x-589,y:c.npc.y-2220});
 const surface={sample(x,y){const p=owners.get(key(x,y))||locate(x,y);return {position:p,tile:p.map==='region'?tiles.get(key(x,y))||{terrain:'grass',landGrass:true,encounter:'land'}:m.terrain[p.y*m.w+p.x]};},setWorldEditTile(x,y,t){tiles.set(key(x,y),t)}};
 const nav={valid(p){return p.map==='region'?!tiles.get(key(p.x,p.y))?.worldEditBlocked:!m.editorWorldBlocks?.[key(p.x,p.y)];}};
 const result=api.apply(candidate,{surface,nav,blueprint:{details:{[mapId]:m}},visualKind:r=>typeof r.tile==='string'?r.tile:r.tile.terrain,habitatRule:t=>t.encounter},W);
 assert.equal(result.report.operations,18707);assert.equal(result.report.warnings.length,0);assert.equal(result.encounters.length,657);assert.equal(result.objects.length,3);assert.equal(result.terrain.length,273);assert.ok(result.scenery.length>17000);
 for(const c of candidate.cells)if(c.encounter==='none')assert.equal(surface.sample(c.x,c.y).tile.encounter,null);
});
