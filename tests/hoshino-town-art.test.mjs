import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync,existsSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const root={};
for(const p of ['hoshino-settlement-design.js','hoshino-opening-design.js','hoshino-town-art.js']){
 if(existsSync(new URL('../'+p,import.meta.url)))vm.runInNewContext(read(p),{window:root});
}
const art=root.CRITTERS_TOWN_ART;
const b=JSON.parse(read('data/hoshino-world-design-09.critters.json'));
root.CRITTERS_HOSHINO_SETTLEMENT_DESIGN.apply(b);root.CRITTERS_HOSHINO_OPENING_DESIGN.applyApproved(b);
const settlements=b.region.places.filter(p=>b.details[p.id]?.approvedLayout);
const png=p=>readFileSync(new URL('../'+p,import.meta.url));
function dimensions(path){const a=png(path);assert.equal(a.subarray(1,4).toString(),'PNG');return [a.readUInt32BE(16),a.readUInt32BE(20)];}
function ctx(){const calls=[];return {calls,save(){},restore(){},drawImage(...args){calls.push(args);},imageSmoothingEnabled:true};}
function load(path){if(path.endsWith('.svg')){const svg=png(path).toString();assert.match(svg,/<svg\b/);const m=svg.match(/<svg[^>]*width="(\d+)"[^>]*height="(\d+)"/);assert.ok(m,path);return {path,naturalWidth:Number(m[1]),naturalHeight:Number(m[2])};}const [width,height]=dimensions(path);return {path,naturalWidth:width,naturalHeight:height};}

test('original assets cover all 14 selected towns and every native building',()=>{
 assert.ok(art,'town art module loaded');assert.equal(settlements.length,14);assert.equal(Object.keys(art.themes).length,14);
 let count=0;const found=new Set();
 for(const p of settlements){const m=b.details[p.id],theme=m.settlementTheme;
  assert.ok(art.themes[theme],theme);
  for(const role of ['home','shop','center','landmark','tree','doors']){const path=art.asset(theme,role);assert.ok(path.startsWith('assets/hoshino-town-art/'));assert.ok(dimensions(path).every(n=>n>0),path);}
  for(const q of m.places.filter(q=>q.interior||q.type==='gym'||q.name==='Player home')){
   const path=art.facadeAsset(theme,q);assert.ok(path,`${p.name}: ${q.name}`);assert.ok(dimensions(path).every(n=>n>0));found.add(path);count++;
   const c=ctx(),x=72,y=83,w=q.w*32,h=q.h*32;assert.equal(art.drawFacade(c,load,theme,q,x,y,w,h),true);assert.equal(c.calls.length,1);
   assert.deepEqual(c.calls[0].slice(-4),[x,y,w,h]);
  }
 }
 assert.equal(count,109);assert.ok(found.size>=40,`Only ${found.size} unique facades in use`);
});

test('four native door frames use identical threshold rectangles for all 109 lots',()=>{
 assert.ok(art);let count=0;
 for(const p of settlements){const m=b.details[p.id],theme=m.settlementTheme;assert.deepEqual(dimensions(art.asset(theme,'doors')),[60,26]);
  for(const q of m.places.filter(q=>q.interior||q.type==='gym'||q.name==='Player home')){
   const ds=m.interactive.filter(o=>o.type==='door'&&o.x>=q.x&&o.x<q.x+q.w&&o.y>=q.y&&o.y<=q.y+q.h),d=ds.find(o=>o.destination?.toLowerCase().startsWith(q.name.toLowerCase()))||(ds.length===1?ds[0]:null);assert.ok(d,q.name);
   const x=d.x*32,y=d.y*32;
   for(let frame=0;frame<4;frame++){const c=ctx();assert.equal(art.drawDoor(c,load,theme,{x,y,frame},q),true);assert.equal(c.calls.length,1);const f=art.doorAtlasFrame(theme,art.doorRole(q,{x,y,frame}),frame);assert.deepEqual(c.calls[0].slice(1),[f.x,f.y,f.w,f.h,x+1,y-21,30,52]);count++;}
  }
 }
 assert.equal(count,436);
});

test('unloaded or unknown art falls back without drawing; tree uses native foot anchor',()=>{
 assert.ok(art);const c=ctx();assert.equal(art.drawFacade(c,()=>null,'orchard',{type:'home',name:'Player home'},0,0,256,160),false);assert.equal(art.drawDoor(c,()=>null,'orchard',{x:32,y:64,frame:0}),false);assert.equal(art.drawTree(c,()=>null,'orchard',32,64),false);assert.equal(art.facadeAsset('unknown',{type:'home',name:'x'}),null);assert.equal(c.calls.length,0);
 assert.equal(art.drawTree(c,load,'orchard',32,64),true);const [x,y,w,h]=c.calls[0].slice(-4);assert.ok(w<=88&&h<=108);assert.equal(x+w/2,48);assert.equal(y+h,96);
});

test('production uses new art without changing native layout or thresholds',()=>{
 const source=read('game.js'),index=read('index.html');assert.match(index,/src="hoshino-town-art\.js\?v=[^"]+"/);assert.match(source,/CRITTERS_TOWN_ART/);assert.ok(source.includes('hoshinoFacadeDoorFrame(entrance.sourceMap,entrance.localX,entrance.localY)'));
 assert.ok(source.includes('drawHoshinoApprovedArchitecture(b,approved'));assert.ok(source.includes('drawHoshinoApprovedGround(theme,kind,q.x,q.y'));
});

test('transparent roof corners use local ground material only inside approved building lots',()=>{
 assert.ok(art);const allowed=new Set(['grass','yard','snow','stone','plaza','wood','path','road','sand','desert','rock','mountain','volcanic','swamp']);
 for(const p of settlements){const m=b.details[p.id],before=JSON.stringify(m);const lots=m.places.filter(q=>q.interior||q.type==='gym'||q.name==='Player home');
  for(const lot of lots){assert.ok(allowed.has(art.groundMaterial(m,lot.x,lot.y)),p.name+' '+lot.name);}
  if(m.settlementTheme==='championship'){const center=lots.find(q=>q.type==='center');assert.equal(art.groundMaterial(m,center.x,center.y),'rock');}
  let outside=null;for(let y=0;y<m.h&&!outside;y++)for(let x=0;x<m.w&&!outside;x++)if(!lots.some(q=>x>=q.x&&x<q.x+q.w&&y>=q.y&&y<q.y+q.h))outside={x,y};
  assert.equal(art.groundMaterial(m,outside.x,outside.y),null);assert.equal(art.groundMaterial({...m,approvedLayout:null},lots[0].x,lots[0].y),null);assert.equal(JSON.stringify(m),before);
 }
});
