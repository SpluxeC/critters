import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),root={};
for(const p of ['hoshino-settlement-design.js','hoshino-opening-design.js'])vm.runInNewContext(read(p),{window:root});
const b=JSON.parse(read('data/hoshino-world-design-09.critters.json'));
root.CRITTERS_HOSHINO_SETTLEMENT_DESIGN.apply(b);root.CRITTERS_HOSHINO_OPENING_DESIGN.applyApproved(b);
const source=read('game.js'),begin=source.indexOf('const HOSHINO_OPENING_FACADES='),end=source.indexOf('function drawHoshinoTree(',begin);
let calls=[];const ctx={fillStyle:'',fillRect:(...a)=>calls.push([ctx.fillStyle,...a])};
const art=new Function('ctx','hoshinoRuntime','const HOSHINO_GYM_STYLES={};function hoshinoPixelBox(x,y,w,h,c){if(w>0&&h>0){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}} '+source.slice(begin,end)+'\nreturn {HOSHINO_APPROVED_ART,hoshinoApprovedGroundMark,hoshinoApprovedFacade,drawHoshinoFacade,drawHoshinoApprovedGround,hoshinoApprovedSceneryAsset};')(ctx,{nav:{mapDetail:id=>b.details[id]}});
const settlements=b.region.places.filter(p=>b.details[p.id]?.approvedLayout);
const finite=()=>calls.every(a=>typeof a[0]==='string'&&a.slice(1).every(Number.isFinite));
test('all 14 selected layouts have an original art profile and ground motifs',()=>{
 assert.equal(settlements.length,14);assert.equal(Object.keys(art.HOSHINO_APPROVED_ART).length,14);let total=0;
 for(const p of settlements){const m=b.details[p.id],theme=m.settlementTheme;assert.ok(art.HOSHINO_APPROVED_ART[theme]);let n=0;
 for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){const k=x+','+y,kind=m.terrain[y*m.w+x];if(m.restrictions[k]||m.elevation[k]||m.places.some(q=>x>=q.x&&x<q.x+q.w&&y>=q.y&&y<q.y+q.h))continue;
 if(art.hoshinoApprovedGroundMark(theme,kind,x,y)){calls=[];art.drawHoshinoApprovedGround(theme,kind,x,y,0,0,(dx,dy)=>m.terrain[(y+dy)*m.w+x+dx]);assert.ok(finite());n++;}}
 assert.ok(n>0,p.name);total+=n;}
 assert.equal(total,1770);
});
test('109 authored exterior lots paint four taller door frames at unchanged native thresholds',()=>{
 let count=0;for(const p of settlements){const m=b.details[p.id];for(const q of m.places.filter(q=>q.interior||q.type==='gym'||q.name==='Player home')){
 const ds=m.interactive.filter(o=>o.type==='door'&&o.x>=q.x&&o.x<q.x+q.w&&o.y>=q.y&&o.y<=q.y+q.h),d=ds.find(o=>o.destination?.toLowerCase().startsWith(q.name.toLowerCase()))||(ds.length===1?ds[0]:null);assert.ok(d,q.name);
 for(let frame=0;frame<4;frame++){calls=[];const x=(d.x-q.x)*32,y=(d.y-q.y)*32;art.drawHoshinoFacade({...q,sourceMap:p.id},0,0,q.w*32,q.h*32,{x,y,frame});assert.ok(calls.length>0&&finite(),q.name);assert.ok(calls.some(a=>a[0]==='#2c3030'&&a[1]===x+3&&a[2]===y-18&&a[3]===26&&a[4]===48),q.name);count++;}
 }}assert.equal(count,436);
});
test('scenery references existing base library and no new gameplay object or route gate',()=>{
 const manifest=read('data/map-editor-assets.js'),assets=new Set();
 for(const theme of Object.keys(art.HOSHINO_APPROVED_ART))for(const kind of ['forest','rock','grass','road','water','wood']){const a=art.hoshinoApprovedSceneryAsset(theme,kind,0);if(a){assert.ok(['forest','rock'].includes(kind));assert.ok(manifest.includes('"'+a+'"'));assets.add(a);}assert.equal(art.hoshinoApprovedSceneryAsset(theme,kind,1),null);}
 assert.equal(assets.size,5);assert.ok(source.includes('drawHoshinoApprovedArchitecture(b,approved'));assert.ok(source.includes('drawHoshinoApprovedGround(theme,kind,q.x,q.y'));assert.match(read('index.html'),/src="game\.js\?v=[^"]+"/);
});

test('settlement restricted terrain uses natural visual material without mutating collision metadata',()=>{
 const first=source.indexOf('function hoshinoSettlementRestrictionKind('),last=source.indexOf('function hoshinoOutdoorTile(',first);
 assert.ok(first>=0&&last>first);
 const fn=new Function('hoshinoVisualKind',source.slice(first,last)+';return hoshinoSettlementRestrictionKind;')(t=>typeof t==='string'?t:t?.overlay||t?.terrain||null);
 let count=0;
 for(const p of settlements){
  const m=b.details[p.id],before=JSON.stringify(m);
  for(const [k,r] of Object.entries(m.restrictions)){
   const [x,y]=k.split(',').map(Number),kind=m.terrain[y*m.w+x];
   if(!['land','water','boundary'].includes(r))continue;
   assert.ok(['forest','rock','mountain','volcanic','wall','cavewall','water'].includes(fn(m,kind,x,y)),p.name+' '+k);
   assert.equal(fn(m,'bridge',x,y),'bridge');
   assert.equal(fn({...m,approvedLayout:null},kind,x,y),kind);
   count++;
  }
  assert.equal(JSON.stringify(m),before);
 }
 assert.ok(count>1000);
 assert.equal(fn({approvedLayout:{},restrictions:{}},'stone',2,2),'stone');
 assert.ok(source.includes("drawHoshinoElevation(art,naturalRestriction||"));
});
