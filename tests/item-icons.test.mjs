import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import '../item-icons.js';
const icons=globalThis.CRITTERS_ITEM_ICONS;
const manifest={schema_version:1,by_runtime_key:{'inventory:Potion':'medicine/potion.png','index-module:Power Coil':'travel-technology/power-coil.png','beam-battery:0':'travel-technology/standard-battery.png','watch-design:classic':'home-cosmetics/standard-watch.png','homestead-cosmetic:style-7':'home-cosmetics/walnut-furniture.png'},by_name:{'Bicycle':'travel-technology/bicycle.png','Potion':'medicine/wrong.png','Unsafe':'../unsafe.png'}};
test('approved artwork resolves stable runtime IDs before display names',()=>{
 assert.equal(icons.resolve(manifest,'inventory','Potion'),icons.base+'medicine/potion.png');
 assert.equal(icons.resolve(manifest,'index-module','Power Coil'),icons.base+'travel-technology/power-coil.png');
 assert.equal(icons.resolve(manifest,'beam-battery',0),icons.base+'travel-technology/standard-battery.png');
 assert.equal(icons.resolve(manifest,'watch-design','classic'),icons.base+'home-cosmetics/standard-watch.png');
 assert.equal(icons.resolve(manifest,'homestead-cosmetic','style-7'),icons.base+'home-cosmetics/walnut-furniture.png');
 assert.equal(icons.resolve(manifest,'inventory','Bicycle'),icons.base+'travel-technology/bicycle.png');
 assert.equal(icons.resolve(manifest,'inventory','Unsafe'),null);
 assert.equal(icons.resolve(manifest,'inventory','Missing'),null);
 assert.equal(icons.resolve(null,'inventory','Potion'),null);
 assert.equal(icons.resolve(manifest,'unknown','Bicycle'),null);
});
test('deferred artwork never fetches missing assets and preserves labels',async()=>{
 let requests=0;
 const instance=icons.create({fetch:async()=>{requests++;throw Error('unexpected')}});
 assert.equal(await instance.load(),false);
 assert.equal(instance.html('Potion'),'');
 assert.equal(instance.html('Power Coil','index-module','✧ '),'✧ ');
 assert.equal(requests,0);
});
test('optional pack loading is deduplicated and fails closed',async()=>{
 let requests=0;
 const good=icons.create({enabled:true,fetch:async url=>{requests++;assert.equal(url,icons.base+'manifest.json');return {ok:true,json:async()=>manifest}}});
 assert.deepEqual(await Promise.all([good.load(),good.load()]),[true,true]);
 assert.equal(requests,1);
 assert.equal(good.resolve('inventory','Potion'),icons.base+'medicine/potion.png');
 assert.match(good.html('<item>'),/&lt;item&gt;/);
 const bad=icons.create({enabled:true,fetch:async()=>({ok:false})});
 assert.equal(await bad.load(),false);
 assert.equal(bad.resolve('inventory','Potion'),null);
});
test('production wiring keeps an explicit pack activation switch',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const game=readFileSync(new URL('../game.js',import.meta.url),'utf8');
 assert.match(html,/item-icons\.js[^"]*" data-pack-ready="true"/);
 assert.match(game,/function itemIconHTML\(/);
 for(const needle of ["itemIconHTML(name,modules.some","itemIconHTML(name)+escapeHtml(name)","itemIconHTML(m,'index-module'","itemIconHTML(p.heldItem)","itemIconHTML(d.id,'watch-design'","itemIconHTML(i.id,'homestead-cosmetic'"])assert.ok(game.includes(needle),needle);
});

const actual=JSON.parse(readFileSync(new URL('../assets/item-icons/v1/manifest.json',import.meta.url),'utf8'));
test('all 172 approved PNGs retain their exact SHA-256, dimensions and alpha channel',()=>{
 assert.equal(actual.icons.length,172);
 assert.equal(Object.keys(actual.by_name).length,171);
 assert.equal(Object.keys(actual.by_runtime_key).length,69);
 assert.equal(new Set(actual.icons.map(i=>i.asset)).size,172);
 for(const i of actual.icons){
  const png=readFileSync(new URL('../assets/item-icons/v1/'+i.asset,import.meta.url));
  assert.equal(createHash('sha256').update(png).digest('hex'),i.sha256,i.asset);
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a',i.asset);
  assert.equal(png.readUInt32BE(16),128,i.asset);
  assert.equal(png.readUInt32BE(20),128,i.asset);
  assert.equal(png[25],6,i.asset+' RGBA');
  if(i.canonical)assert.equal(actual.by_name[i.name],i.asset,i.name);
  if(i.runtime)assert.equal(actual.by_runtime_key[i.runtime.kind+':'+i.runtime.key],i.asset,i.name);
 }
 const source=readFileSync(new URL('../assets/item-icons/v1/'+actual.source,import.meta.url));
 assert.equal(createHash('sha256').update(source).digest('hex'),actual.source_sha256);
});
test('every current shop item and bag mapping resolves to approved artwork',()=>{
 const game=readFileSync(new URL('../game.js',import.meta.url),'utf8');
 const names=['Potion','PP Potion','Revive','Bloom Berry','Nature Stone','Saddle','Burn Salve','Thaw Drops','Nerve Tonic','Antidote','Wake Drops','Clarity Tonic','Full Cleanse','Vitality Vitamin','Power Vitamin','Guard Vitamin','Focus Vitamin','Spirit Vitamin','Swift Vitamin','HP Tonic','Attack Tonic','Defense Tonic','Sp. Atk Tonic','Sp. Def Tonic','Speed Tonic','Force Lattice','Ward Lattice','Tempo Clasp','Renewal Loop','Mend Pellet','Clearseed','Pulse Cell',...JSON.parse(game.match(/const EVOLUTION_STONE_TYPES=(\[[^\]]+\])/)[1].replaceAll("'",'"')).map(t=>t+' Stone')];
 const paths=new Set(actual.icons.map(i=>icons.base+i.asset));
 for(const name of names)assert.ok(paths.has(icons.resolve(actual,'inventory',name)),name);
 for(const [id,path] of Object.entries(actual.by_runtime_key)){
  const n=id.indexOf(':');
  assert.equal(icons.resolve(actual,id.slice(0,n),id.slice(n+1)),icons.base+path,id);
 }
 for(const [name,path] of Object.entries(actual.by_name))assert.equal(icons.resolve(actual,'inventory',name),icons.base+path,name);
});
