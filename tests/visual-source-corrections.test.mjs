import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const rows=read('visual-direction/phase-11.20-terrain-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
function decode(b,w=32,hgt=32){
 assert.deepEqual([...b.subarray(0,8)],[137,80,78,71,13,10,26,10]);
 let chunks=new Map(),pos=8;
 while(pos<b.length){let n=b.readUInt32BE(pos),tag=b.toString('ascii',pos+4,pos+8);assert.ok(pos+12+n<=b.length);const data=b.subarray(pos+8,pos+8+n);let c=0xffffffff;for(const x of b.subarray(pos+4,pos+8+n)){c^=x;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}assert.equal((c^0xffffffff)>>>0,b.readUInt32BE(pos+8+n));chunks.set(tag,data);pos+=12+n;}
 const h=chunks.get('IHDR');assert.equal(h.readUInt32BE(0),w);assert.equal(h.readUInt32BE(4),hgt);assert.equal(h[8],8);assert.equal(h[9],3);
 const raw=inflateSync(chunks.get('IDAT'));assert.equal(raw.length,hgt*(w+1));const colors=chunks.get('PLTE').length/3;
 for(let y=0;y<hgt;y++){assert.equal(raw[y*(w+1)],0);for(let x=1;x<=w;x++)assert.ok(raw[y*(w+1)+x]<colors);}
 return {raw,colors,alpha:chunks.get('tRNS')};
}
test('reviewed native pixel PNGs decode, retain tracked blob hashes, and use limited palettes',()=>{
 assert.equal(rows.length,55);assert.equal(new Set(rows.map(r=>r[0])).size,55);
 for(const [path,sha] of rows){const b=read(path),actual=createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');assert.equal(actual,sha,path);const d=decode(b);assert.ok(d.colors<=8,path);const transparent=/tall-grass|outdoor-grass-[123]-00[23]/.test(path);assert.equal(!!d.alpha,transparent,path);if(transparent){assert.equal(d.alpha[0],0);assert.ok(d.raw.includes(0));}}
});
test('directional elevation sources use fixed native geometry rather than rotating a placeholder',()=>{
 for(const kind of ['stairs','cliff','ledge'])for(const dir of ['north','east','south','west']){
  const svg=read('assets/editor-terrain/'+kind+'-'+dir+'.svg').toString();assert.match(svg,/viewBox="0 0 32 32"/);assert.match(svg,/shape-rendering="crispEdges"/);assert.doesNotMatch(svg,/rotate\(/);assert.ok(svg.includes('<title>'+kind+' '+dir+'</title>'));
 }
});
test('legacy NPC atlas retains 28 columns, four directions and native pixel art',()=>{
 const svg=read('assets/npc-characters.svg').toString();assert.match(svg,/viewBox="0 0 896 128"/);
 const cells=[...svg.matchAll(/translate\((\d+) (\d+)\)/g)].map(m=>m.slice(1).join(','));assert.equal(cells.length,112);assert.equal(new Set(cells).size,112);
 for(let r=0;r<4;r++)for(let i=0;i<28;i++)assert.ok(cells.includes(i*32+','+r*32));
});
test('water animation has seven distinct same-palette frames with no opaque grass backing',()=>{
 const d=Array.from({length:7},(_,i)=>decode(read('assets/water-0'+(i+1)+'.png')));
 assert.equal(new Set(d.map(x=>x.raw.toString('hex'))).size,7);assert.ok(d.every(x=>x.colors===4&&!x.alpha));
});

test('all 24 corrected facade frames decode and keep the architecture and threshold fixed',()=>{
 const entries=read('visual-direction/phase-11.20-facade-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
 assert.equal(entries.length,24);assert.equal(new Set(entries.map(r=>r[0])).size,24);
 const frames=['closed','ajar','half-open','open'];
 for(const family of ['family-home','neighbor-house','research-laboratory','critter-center','critter-shop','grass-gym']){
  const data=frames.map(frame=>{
   const path='assets2/interactive-animated/building-doors/'+family+'-'+frame+'.png',row=entries.find(r=>r[0]===path);
   assert.ok(row,path);const b=read(path);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),row[1],path);
   const d=decode(b,96,80);assert.equal(d.alpha[0],0);assert.ok(d.colors<=18);return d.raw;
  });
  assert.equal(new Set(data.map(r=>r.toString('hex'))).size,4);
  for(let y=0;y<80;y++)for(let x=0;x<96;x++){
   if(x>=41&&x<55&&y>=59&&y<78)continue;
   const i=y*97+x+1;assert.ok(data.every(r=>r[i]===data[0][i]),family+' frame drift at '+x+','+y);
  }
  assert.equal(data[3][69*97+48+1],10,family+' open doorway');
 }
});

test('all 44 corrected prop and laboratory frames decode with stable bases and four distinct states',()=>{
 const entries=read('visual-direction/phase-11.20-prop-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
 assert.equal(entries.length,44);assert.equal(new Set(entries.map(r=>r[0])).size,44);
 const families=new Map();
 for(const [path,sha,w,h] of entries){
  const b=read(path);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,path);
  const d=decode(b,+w,+h);assert.equal(d.alpha[0],0);assert.ok(d.colors<=16,path);
  const f=path.replace(/-(closed|opening-[12]|open|idle|flag-up|lid-open|open-flag-up|blink-[123]|screen-[123]|pulse-[123]|bubbles-[123]|lights-[123]|status-(?:amber|cyan-2|cyan|green))\.png$/,'');
  // Match compound mailbox state before the shorter suffix.
  const family=path.includes('/mailbox-')?path.split('/mailbox-')[0]+'/mailbox':f;
  if(!families.has(family))families.set(family,[]);families.get(family).push({raw:d.raw,w:+w,h:+h});
 }
 assert.equal(families.size,11);
 for(const [name,frames] of families){
  assert.equal(frames.length,4,name);assert.equal(new Set(frames.map(f=>f.raw.toString('hex'))).size,4,name);
  const {w,h}=frames[0],offset=(h-4)*(w+1);
  for(const f of frames){assert.equal(f.w,w);assert.equal(f.h,h);assert.deepEqual(f.raw.subarray(offset),frames[0].raw.subarray(offset),name+' base drift');}
 }
});

test('all 24 environment animation sources decode with fixed support geometry',()=>{
 const entries=read('visual-direction/phase-11.20-environment-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
 assert.equal(entries.length,24);assert.equal(new Set(entries.map(r=>r[0])).size,24);
 const groups=new Map();
 for(const [path,sha,w,h] of entries){
  const b=read(path);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,path);
  const d=decode(b,+w,+h);assert.equal(d.alpha[0],0);assert.ok(d.colors<=16,path);
  const family=path.split('/').pop().match(/^(paper-lantern|stone-lantern|small-waterfall|water-channel|village-well|wind-chime)-/)[1];
  if(!groups.has(family))groups.set(family,[]);groups.get(family).push({raw:d.raw,w:+w,h:+h});
 }
 assert.equal(groups.size,6);
 for(const [name,frames] of groups){
  assert.equal(frames.length,4,name);
  assert.ok(new Set(frames.map(f=>f.raw.toString('hex'))).size>=(name==='stone-lantern'?3:4),name);
  const {w,h}=frames[0],stride=w+1;
  for(const f of frames){assert.equal(f.w,w);assert.equal(f.h,h);}
  const stable=(x,y)=>name==='wind-chime'?y<15:name==='water-channel'?x<15||x>=34:name==='small-waterfall'?x<15||x>=33?y<39||y>=45:false:name==='village-well'?y<35||y>36:y>=34||y<10;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(stable(x,y)){
   const i=y*stride+x+1;assert.ok(frames.every(f=>f.raw[i]===frames[0].raw[i]),name+' fixed support drift at '+x+','+y);
  }
  if(name==='water-channel')for(const f of frames)for(let x=0;x<w;x++)if(x<15||x>=34)assert.equal(f.raw[x+1],f.raw[(h-8)*stride+x+1],name+' periodic bank');
 }
});

test('146 corrected scenery and furniture source assets retain their recorded native pixel geometry',()=>{
 const entries=read('visual-direction/phase-11.20-scenery-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
 assert.equal(entries.length,146);assert.equal(new Set(entries.map(r=>r[0])).size,146);
 for(const [path,sha,w,h] of entries){
  const b=read(path);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,path);
  const d=decode(b,+w,+h);assert.equal(d.alpha[0],0);assert.ok(d.colors<=16,path);
  let minX=+w,maxX=-1,minY=+h,maxY=-1;
  for(let y=0;y<+h;y++)for(let x=0;x<+w;x++)if(d.raw[y*(+w+1)+x+1]){
   minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
  }
  assert.ok(maxX>minX&&maxY>minY,path+' nonempty silhouette');
  const bottomClearance=/round-tea-table|low-table-seats/.test(path)?7:6;
  if(/\/wall-/.test(path))assert.ok(minY<=8&&maxY<=43,path+' wall mounting anchor');
  else assert.ok(maxY>=+h-bottomClearance&&maxY<+h-1,path+' bottom anchor');
 }
 const beds=['east','north','south','west'].map(d=>decode(read('assets/residential-furniture/bed-'+d+'.png'),48,48).raw.toString('hex'));
 assert.equal(new Set(beds).size,4,'four directional bed silhouettes');
});

test('all 39 explicitly named outdoor scenery assets in game.js have tracked replacements',()=>{
 const source=read('game.js').toString(),ledger=read('visual-direction/phase-11.20-scenery-corrections.csv').toString();
 const refs=[...new Set(source.match(/outdoor-[a-z0-9-]+-\d{3}/g)||[])];
 assert.equal(refs.length,39);
 for(const name of refs)assert.ok(ledger.includes('assets/outdoor-scenery/'+name+'.png,'),name);
});

test('all 107 reviewed residential furniture files have tracked source replacements',()=>{
 const inventory=read('visual-direction/full-asset-inventory.csv').toString().trim().split('\n').filter(l=>l.startsWith('assets/residential-furniture/')).map(l=>l.split(',')[0]);
 const corrected=read('visual-direction/phase-11.20-scenery-corrections.csv').toString().trim().split('\n').filter(l=>l.startsWith('assets/residential-furniture/')).map(l=>l.split(',')[0]);
 assert.equal(inventory.length,107);assert.equal(corrected.length,107);
 assert.deepEqual([...new Set(corrected)].sort(),[...new Set(inventory)].sort());
 for(const family of ['chair','futon','sofa','vanity']){
  const paths=corrected.filter(p=>p.split('/').pop().startsWith(family+'-'));
  const hashes=paths.map(p=>createHash('sha256').update(read(p)).digest('hex'));
  assert.equal(new Set(hashes).size,paths.length,family+' directional and palette variants are distinct');
 }
});

test('all 55 reviewed tree and bamboo source assets have tracked replacements',()=>{
 const source=read('visual-direction/full-asset-inventory.csv').toString().trim().split('\n');
 const expected=source.filter(l=>/^assets\/outdoor-scenery\/outdoor-(tree|bamboo)-/.test(l)).map(l=>l.split(',')[0]);
 const current=read('visual-direction/phase-11.20-outdoor-variants.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
 const earlier=read('visual-direction/phase-11.20-scenery-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(',')[0]);
 const done=new Set([...current.map(r=>r[0]),...earlier]);assert.equal(expected.length,55);assert.ok(current.length>=51);
 for(const path of expected)assert.ok(done.has(path),path);
 const foliageKinds=new Set();
 for(const [path,sha,w,h,kind] of current.filter(r=>/^assets\/outdoor-scenery\/outdoor-(tree|bamboo)-/.test(r[0]))){
  const b=read(path);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,path);
  const d=decode(b,+w,+h);assert.equal(+w,48);assert.equal(+h,64);assert.equal(d.alpha[0],0);assert.ok(d.colors<=16,path);
  const occupied=[];for(let y=0;y<64;y++)for(let x=0;x<48;x++)if(d.raw[y*49+x+1])occupied.push([x,y]);
  assert.ok(occupied.length>150,path+' visible canopy');assert.equal(Math.max(...occupied.map(p=>p[1])),61,path+' stable ground anchor');
  assert.ok(occupied.some(([x,y])=>y===61&&x>=16&&x<=32),path+' grounded trunk or stalk');
  foliageKinds.add(kind);
 }
 assert.deepEqual([...foliageKinds].sort(),['autumn','bamboo','broad','cherry','evergreen','fruit','gold','willow']);
});

test('all reviewed rock foliage shrub stump and log assets have tracked source replacements',()=>{
 const expected=read('visual-direction/full-asset-inventory.csv').toString().split('\n').filter(l=>/^assets\/outdoor-scenery\/outdoor-(rock|shrub|flowers-grass|foliage|stump|log)-/.test(l)).map(l=>l.split(',')[0]);
 const current=read('visual-direction/phase-11.20-outdoor-variants.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
 const earlier=read('visual-direction/phase-11.20-scenery-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(',')[0]);
 const done=new Set([...current.map(r=>r[0]),...earlier]);for(const path of expected)assert.ok(done.has(path),path);
 const group=current.filter(r=>/^assets\/outdoor-scenery\/outdoor-(rock|shrub|flowers-grass|foliage|stump|log)-/.test(r[0]));
 assert.equal(group.length,140);assert.equal(new Set(group.map(r=>r[0])).size,140);
 for(const [path,sha,w,h] of group){
  const b=read(path);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,path);
  const d=decode(b,+w,+h);assert.equal(+w,48);assert.equal(+h,48);assert.equal(d.alpha[0],0);assert.ok(d.colors<=16,path);
  let count=0,maxY=-1;for(let y=0;y<48;y++)for(let x=0;x<48;x++)if(d.raw[y*49+x+1]){count++;maxY=y;}
  assert.ok(count>=30,path+' visible silhouette');assert.ok(maxY>=42&&maxY<=47,path+' ground anchor');
  assert.ok(d.raw.includes(0),path+' transparent canvas');
 }
});

test('all reviewed outdoor baskets and ceramic jars have distinct tracked source replacements',()=>{
 const expected=read('visual-direction/full-asset-inventory.csv').toString().split('\n').filter(l=>/^assets\/outdoor-scenery\/outdoor-(basket|jar)-/.test(l)).map(l=>l.split(',')[0]);
 const current=read('visual-direction/phase-11.20-outdoor-variants.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
 const earlier=read('visual-direction/phase-11.20-scenery-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(',')[0]);
 const done=new Set([...current.map(r=>r[0]),...earlier]);for(const path of expected)assert.ok(done.has(path),path);
 const group=current.filter(r=>/^assets\/outdoor-scenery\/outdoor-(basket|jar)-/.test(r[0]));assert.equal(group.length,10);assert.equal(new Set(group.map(r=>r[1])).size,10);
 for(const [path,sha,w,h] of group){const b=read(path);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,path);const d=decode(b,+w,+h);assert.equal(+w,48);assert.equal(+h,48);assert.equal(d.alpha[0],0);assert.ok(d.colors<=16);let count=0,maxY=-1;for(let y=0;y<48;y++)for(let x=0;x<48;x++)if(d.raw[y*49+x+1]){count++;maxY=y;}assert.ok(count>100,path);assert.equal(maxY,45,path);}
});

test('corrected outdoor barrel variants retain transparent grounded silhouettes and distinct source blobs',()=>{
 const group=read('visual-direction/phase-11.20-outdoor-variants.csv').toString().trim().split('\n').slice(1).map(l=>l.split(',')).filter(r=>/^assets\/outdoor-scenery\/outdoor-barrel-/.test(r[0]));
 assert.equal(group.length,15);assert.equal(new Set(group.map(r=>r[1])).size,group.length);
 for(const [path,sha,w,h] of group){const b=read(path);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,path);const d=decode(b,+w,+h);assert.equal(+w,48);assert.equal(+h,48);assert.equal(d.alpha[0],0);assert.ok(d.colors<=16);let count=0,maxY=-1;for(let y=0;y<48;y++)for(let x=0;x<48;x++)if(d.raw[y*49+x+1]){count++;maxY=y;}assert.ok(count>200,path);assert.equal(maxY,45,path);}
});

test('all eight outstanding reviewed sack variants have distinct grounded source replacements',()=>{
 const group=read('visual-direction/phase-11.20-outdoor-variants.csv').toString().trim().split('\n').slice(1).map(l=>l.split(',')).filter(r=>/^assets\/outdoor-scenery\/outdoor-sack-/.test(r[0]));
 assert.equal(group.length,8);assert.equal(new Set(group.map(r=>r[1])).size,8);
 for(const [path,sha,w,h] of group){const b=read(path);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,path);const d=decode(b,+w,+h);assert.equal(+w,48);assert.equal(+h,48);assert.equal(d.alpha[0],0);assert.ok(d.colors<=16);let count=0,maxY=-1;for(let y=0;y<48;y++)for(let x=0;x<48;x++)if(d.raw[y*49+x+1]){count++;maxY=y;}assert.ok(count>150,path);assert.equal(maxY,45,path);}
});

test('all reviewed outdoor barrel crate and sack sources have tracked replacements',()=>{
 const inventory=read('visual-direction/full-asset-inventory.csv').toString().split('\n').filter(l=>/^assets\/outdoor-scenery\/outdoor-(barrel|crate|sack)-/.test(l)).map(l=>l.split(',')[0]);
 const current=read('visual-direction/phase-11.20-outdoor-variants.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
 const earlier=read('visual-direction/phase-11.20-scenery-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(',')[0]);
 const done=new Set([...current.map(r=>r[0]),...earlier]);for(const path of inventory)assert.ok(done.has(path),path);
 const group=current.filter(r=>/^assets\/outdoor-scenery\/outdoor-crate-/.test(r[0]));
 assert.equal(group.length,11);assert.equal(new Set(group.map(r=>r[1])).size,11);
 for(const [path,sha,w,h] of group){const b=read(path);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,path);const d=decode(b,+w,+h);assert.equal(+w,48);assert.equal(+h,48);assert.equal(d.alpha[0],0);assert.ok(d.colors<=16);let count=0,maxY=-1;for(let y=0;y<48;y++)for(let x=0;x<48;x++)if(d.raw[y*49+x+1]){count++;maxY=y;}assert.ok(count>250,path);assert.equal(maxY,45,path);}
});

test('all reviewed outdoor bench cart woodpile and hay sources have tracked replacements',()=>{
 const inventory=read('visual-direction/full-asset-inventory.csv').toString().split('\n').filter(l=>/^assets\/outdoor-scenery\/outdoor-(bench|cart|woodpile|hay)-/.test(l)).map(l=>l.split(',')[0]);
 const current=read('visual-direction/phase-11.20-outdoor-variants.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
 const earlier=read('visual-direction/phase-11.20-scenery-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(',')[0]);
 const done=new Set([...current.map(r=>r[0]),...earlier]);for(const path of inventory)assert.ok(done.has(path),path);
 for(const [family,count] of [['bench',12],['cart',10],['woodpile',9],['hay',5]]){
 const group=current.filter(r=>r[0].startsWith('assets/outdoor-scenery/outdoor-'+family+'-'));assert.equal(group.length,count);assert.equal(new Set(group.map(r=>r[1])).size,count);
 for(const [path,sha,w,h] of group){const b=read(path);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,path);const d=decode(b,+w,+h);assert.equal(+w,48);assert.equal(+h,48);assert.equal(d.alpha[0],0);assert.ok(d.colors<=16);let occupied=0,maxY=-1;for(let y=0;y<48;y++)for(let x=0;x<48;x++)if(d.raw[y*49+x+1]){occupied++;maxY=y;}assert.ok(occupied>120,path);assert.equal(maxY,45,path);}
 }
});

test('all reviewed regular and stone outdoor lantern source paths have tracked replacements',()=>{
 const inventory=read('visual-direction/full-asset-inventory.csv').toString().split('\n').filter(l=>/^assets\/outdoor-scenery\/outdoor-(lantern|stone-lantern)-/.test(l)).map(l=>l.split(',')[0]);
 const current=read('visual-direction/phase-11.20-outdoor-variants.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
 const earlier=read('visual-direction/phase-11.20-scenery-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(',')[0]);
 const done=new Set([...current.map(r=>r[0]),...earlier]);for(const path of inventory)assert.ok(done.has(path),path);
 const group=current.filter(r=>/^assets\/outdoor-scenery\/outdoor-(lantern|stone-lantern)-/.test(r[0]));assert.equal(group.length,38);assert.equal(new Set(group.map(r=>r[1])).size,38);
 for(const [path,sha,w,h] of group){const b=read(path);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,path);const d=decode(b,+w,+h);assert.equal(+w,48);assert.equal(+h,48);assert.equal(d.alpha[0],0);assert.ok(d.colors<=16);let occupied=0,maxY=-1;for(let y=0;y<48;y++)for(let x=0;x<48;x++)if(d.raw[y*49+x+1]){occupied++;maxY=y;}assert.ok(occupied>100,path);assert.equal(maxY,45,path);}
});

test('all reviewed banner sign signpost and noticeboard source paths have tracked replacements',()=>{
 const inventory=read('visual-direction/full-asset-inventory.csv').toString().split('\n').filter(l=>/^assets\/outdoor-scenery\/outdoor-(banner|sign|signpost|noticeboard)-/.test(l)).map(l=>l.split(',')[0]);
 const current=read('visual-direction/phase-11.20-outdoor-variants.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
 const earlier=read('visual-direction/phase-11.20-scenery-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(',')[0]);
 const done=new Set([...current.map(r=>r[0]),...earlier]);for(const path of inventory)assert.ok(done.has(path),path);
 for(const [family,count] of [['banner',3],['sign',3],['signpost',11],['noticeboard',8]]){
 const group=current.filter(r=>r[0].startsWith('assets/outdoor-scenery/outdoor-'+family+'-'));assert.equal(group.length,count);assert.equal(new Set(group.map(r=>r[1])).size,count);
 for(const [path,sha,w,h] of group){const b=read(path);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,path);const d=decode(b,+w,+h);assert.equal(+w,48);assert.equal(+h,48);assert.equal(d.alpha[0],0);assert.ok(d.colors<=16);let occupied=0,maxY=-1;for(let y=0;y<48;y++)for(let x=0;x<48;x++)if(d.raw[y*49+x+1]){occupied++;maxY=y;}assert.ok(occupied>100,path);assert.equal(maxY,45,path);}
 }
});

test('all reviewed garden and market prop source paths have tracked replacements',()=>{
 const inventory=read('visual-direction/full-asset-inventory.csv').toString().split('\n').filter(l=>/^assets\/outdoor-scenery\/outdoor-(planter|trellis|garden-bed|market-stall|clothesline)-/.test(l)).map(l=>l.split(',')[0]);
 const current=read('visual-direction/phase-11.20-outdoor-variants.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
 const earlier=read('visual-direction/phase-11.20-scenery-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(',')[0]);
 const done=new Set([...current.map(r=>r[0]),...earlier]);for(const path of inventory)assert.ok(done.has(path),path);
 for(const [family,count] of [['planter',10],['trellis',2],['garden-bed',8],['market-stall',7],['clothesline',4]]){
 const group=current.filter(r=>r[0].startsWith('assets/outdoor-scenery/outdoor-'+family+'-'));assert.equal(group.length,count);assert.equal(new Set(group.map(r=>r[1])).size,count);
 for(const [path,sha,w,h] of group){const b=read(path);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,path);const d=decode(b,+w,+h);assert.equal(+w,48);assert.equal(+h,48);assert.equal(d.alpha[0],0);assert.ok(d.colors<=16);let occupied=0,maxY=-1;for(let y=0;y<48;y++)for(let x=0;x<48;x++)if(d.raw[y*49+x+1]){occupied++;maxY=y;}assert.ok(occupied>120,path);assert.equal(maxY,45,path);}
 }
});

test('all reviewed water feature shrine and torii source paths have tracked replacements',()=>{
 const inventory=read('visual-direction/full-asset-inventory.csv').toString().split('\n').filter(l=>/^assets\/outdoor-scenery\/outdoor-(well|trough|fountain|pond|shrine|torii)-/.test(l)).map(l=>l.split(',')[0]);
 const current=read('visual-direction/phase-11.20-outdoor-variants.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
 const earlier=read('visual-direction/phase-11.20-scenery-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(',')[0]);
 const done=new Set([...current.map(r=>r[0]),...earlier]);for(const path of inventory)assert.ok(done.has(path),path);
 for(const [family,count] of [['well',11],['trough',11],['fountain',2],['pond',6],['shrine',2],['torii',3]]){
 const group=current.filter(r=>r[0].startsWith('assets/outdoor-scenery/outdoor-'+family+'-'));assert.equal(group.length,count);assert.equal(new Set(group.map(r=>r[1])).size,count);
 for(const [path,sha,w,h] of group){const b=read(path);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,path);const d=decode(b,+w,+h);assert.equal(+w,48);assert.equal(+h,48);assert.equal(d.alpha[0],0);assert.ok(d.colors<=16);let occupied=0,maxY=-1;for(let y=0;y<48;y++)for(let x=0;x<48;x++)if(d.raw[y*49+x+1]){occupied++;maxY=y;}assert.ok(occupied>120,path);assert.equal(maxY,45,path);}
 }
});

test('all reviewed fence wall and gate modules have tracked source replacements',()=>{
 const inventory=read('visual-direction/full-asset-inventory.csv').toString().split('\n').filter(l=>/^assets\/outdoor-scenery\/outdoor-(fence|wall|gate|fence-gate|stone-wall-gate)-/.test(l)).map(l=>l.split(',')[0]);
 const current=read('visual-direction/phase-11.20-outdoor-variants.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
 const earlier=read('visual-direction/phase-11.20-scenery-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(',')[0]);
 const done=new Set([...current.map(r=>r[0]),...earlier]);for(const path of inventory)assert.ok(done.has(path),path);
 for(const [family,count] of [['fence',15],['wall',9],['gate',10],['fence-gate',9],['stone-wall-gate',10]]){
 const group=current.filter(r=>r[0].startsWith('assets/outdoor-scenery/outdoor-'+family+'-')&&new RegExp('outdoor-'+family+'-\\d-').test(r[0]));assert.equal(group.length,count);assert.equal(new Set(group.map(r=>r[1])).size,count);
 for(const [path,sha,w,h] of group){const b=read(path);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,path);const d=decode(b,+w,+h);assert.equal(+w,48);assert.equal(+h,48);assert.equal(d.alpha[0],0);assert.ok(d.colors<=16);let occupied=0;for(let y=0;y<48;y++)for(let x=0;x<48;x++)if(d.raw[y*49+x+1])occupied++;assert.ok(occupied>100,path);}
 }
});

test('all outdoor decking sources have tracked replacements and periodic interior material',()=>{
 const inventory=read('visual-direction/full-asset-inventory.csv').toString().split('\n').filter(l=>/^assets\/outdoor-scenery\/outdoor-(deck|deck-segment)-/.test(l)).map(l=>l.split(',')[0]);
 const current=read('visual-direction/phase-11.20-outdoor-variants.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
 const earlier=read('visual-direction/phase-11.20-scenery-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(',')[0]);
 const done=new Set([...current.map(r=>r[0]),...earlier]);for(const path of inventory)assert.ok(done.has(path),path);
 const group=current.filter(r=>/^assets\/outdoor-scenery\/outdoor-(deck|deck-segment)-/.test(r[0]));assert.equal(group.length,11);assert.equal(new Set(group.map(r=>r[1])).size,11);
 for(const [path,sha,w,h] of group){const b=read(path);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,path);const d=decode(b,+w,+h);assert.equal(+w,48);assert.equal(+h,48);assert.equal(d.alpha[0],0);assert.ok(d.colors<=16);
 const at=(x,y)=>d.raw[y*49+x+1];if(!path.includes('deck-segment')){for(let y=0;y<48;y++)for(let x=0;x<48;x++){assert.ok(at(x,y),path+' opaque interior');const vertical=['1-011','2-008','3-008'].some(id=>path.endsWith('outdoor-deck-'+id+'.png'));assert.equal(at(x,y),at((x+(vertical?16:24))%48,y),path+' horizontal periodicity');assert.equal(at(x,y),at(x,(y+(vertical?24:16))%48),path+' vertical periodicity');}}else{let occupied=0;for(let y=0;y<48;y++)for(let x=0;x<48;x++)if(at(x,y))occupied++;assert.ok(occupied>1000&&occupied<2304,path+' strip mask');}
 }
});

test('all reviewed bridge sources have tracked replacements with edge-reaching deck approaches',()=>{
 const inventory=read('visual-direction/full-asset-inventory.csv').toString().split('\n').filter(l=>/^assets\/outdoor-scenery\/outdoor-bridge-/.test(l)).map(l=>l.split(',')[0]);
 const current=read('visual-direction/phase-11.20-outdoor-variants.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
 const earlier=read('visual-direction/phase-11.20-scenery-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(',')[0]);
 const done=new Set([...current.map(r=>r[0]),...earlier]);for(const path of inventory)assert.ok(done.has(path),path);
 const group=current.filter(r=>/^assets\/outdoor-scenery\/outdoor-bridge-/.test(r[0]));assert.equal(group.length,26);assert.equal(new Set(group.map(r=>r[1])).size,26);
 for(const [path,sha,w,h] of group){const b=read(path);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,path);const d=decode(b,+w,+h);assert.equal(+w,48);assert.equal(+h,48);assert.equal(d.alpha[0],0);assert.ok(d.colors<=16);const at=(x,y)=>d.raw[y*49+x+1];assert.ok([at(0,24)&&at(47,24),at(24,0)&&at(24,47)].some(Boolean),path+' connected approaches');}
});

test('all reviewed grass path transition and junction sources have tracked replacements',()=>{
 const inventory=read('visual-direction/full-asset-inventory.csv').toString().split('\n').filter(l=>/^assets\/outdoor-scenery\/outdoor-(grass|path|path-edge|path-segment)-/.test(l)).map(l=>l.split(',')[0]);
 const current=read('visual-direction/phase-11.20-outdoor-variants.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
 const earlier=read('visual-direction/phase-11.20-scenery-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(',')[0]);
 const native=read('visual-direction/phase-11.20-terrain-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(',')[0]);const done=new Set([...current.map(r=>r[0]),...earlier,...native]);for(const path of inventory)assert.ok(done.has(path),path);
 for(const [family,count] of [['grass',0],['path',3],['path-edge',2],['path-segment',12]]){
 const group=current.filter(r=>new RegExp('outdoor-'+family+'-\\d-').test(r[0]));assert.equal(group.length,count);assert.equal(new Set(group.map(r=>r[1])).size,count);
 for(const [path,sha,w,h] of group){const b=read(path);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,path);const d=decode(b,+w,+h);assert.equal(+w,48);assert.equal(+h,48);assert.equal(d.alpha[0],0);assert.ok(d.colors<=16);
 const at=(x,y)=>d.raw[y*49+x+1];if(family!=='path-segment'){for(let y=0;y<48;y++)for(let x=0;x<48;x++)assert.ok(at(x,y),path+' opaque material');}else{assert.ok((at(0,24)&&at(47,24))||(at(24,0)&&at(24,47)),path+' connected strip');}}
 }
});

test('all 594 unique outdoor inventory paths are covered by the source correction ledgers',()=>{
 const inventory=new Set(read('visual-direction/full-asset-inventory.csv').toString().split('\n').map(l=>l.split(',')[0]).filter(p=>p.startsWith('assets/outdoor-scenery/')));
 const current=read('visual-direction/phase-11.20-outdoor-variants.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
 const earlier=read('visual-direction/phase-11.20-scenery-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(',')[0]);
 const native=read('visual-direction/phase-11.20-terrain-corrections.csv').toString().trim().split('\n').slice(1).map(l=>l.split(',')[0]);const done=new Set([...current.map(r=>r[0]),...earlier,...native]);assert.equal(inventory.size,594);for(const path of inventory)assert.ok(done.has(path),path);
 for(const [family,count] of [['cliff',16],['stairs',4],['water-edge',8]]){
 const group=current.filter(r=>new RegExp('outdoor-'+family+'-\\d-').test(r[0]));assert.equal(group.length,count);assert.equal(new Set(group.map(r=>r[1])).size,count);
 for(const [path,sha,w,h] of group){const b=read(path);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,path);const d=decode(b,+w,+h);assert.equal(+w,48);assert.equal(+h,48);assert.equal(d.alpha[0],0);assert.ok(d.colors<=16);if(family==='water-edge'){for(let y=0;y<48;y++)for(let x=0;x<48;x++)assert.ok(d.raw[y*49+x+1],path+' opaque bank');}}
 }
});

test('interactive outdoor gate art preserves posts and clears the open passage',()=>{
 const entries=read('visual-direction/phase-11.20-gate-animations.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
 assert.equal(entries.length,12);assert.equal(new Set(entries.map(r=>r[1])).size,12);
 for(const kind of ['timber','bamboo','iron']){
 const frames=['closed','ajar','half-open','open'].map(f=>{
  const path='assets2/interactive-animated/outdoor-gates/'+kind+'-'+f+'.png',row=entries.find(r=>r[0]===path);assert.ok(row,path);
  const b=read(path);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),row[1],path);
  const d=decode(b,48,48);assert.equal(d.alpha[0],0);assert.ok(d.colors<=16);return d.raw;
 });
 const at=(f,x,y)=>f[y*49+x+1];for(const f of frames)for(let y=0;y<48;y++)for(let x=0;x<48;x++)if(x<9||x>=39)assert.equal(at(f,x,y),at(frames[0],x,y),kind+' fixed post');
 for(let y=0;y<48;y++)for(let x=13;x<35;x++)assert.equal(at(frames[3],x,y),0,kind+' open passage');
 assert.ok(at(frames[0],23,28)&&at(frames[0],24,28),kind+' closed threshold');
 }
});

test('water-feature loops preserve all nonwater source pixels and original footprint',()=>{
 const entries=read('visual-direction/phase-11.20-water-feature-animations.csv').toString().trim().split('\n').slice(1).map(l=>l.split(','));
 const bases=[...new Set(entries.map(r=>r[2]))];assert.equal(bases.length,28);assert.equal(entries.length,84);
 const eligible=read('visual-direction/phase-11.20-outdoor-variants.csv').toString().trim().split('\n').filter(l=>/outdoor-(well|trough|fountain|pond)-/.test(l)&&!l.endsWith('trough-path-planter')).map(l=>l.split(',')[0]);assert.deepEqual([...bases].sort(),eligible.sort());
 assert.equal(new Set(entries.map(r=>r[1])).size,84);
 const assets=read('data/map-editor-assets.js').toString(),defs=JSON.parse(assets.match(/window.CRITTERS_EDITOR_ANIMATIONS=(.*);/)[1]).filter(a=>a.waterFeature),allowed=JSON.parse(assets.match(/window.CRITTERS_EDITOR_ASSETS=(.*);/)[1]);assert.equal(defs.length,bases.length);
 const game=read('game.js').toString();assert.match(game,/return reduce\?0:Math\.floor\(\(now\+offset\)\/a\.ms\)%a\.frames\.length/);
 for(const src of bases){
  const base=decode(read(src),48,48),group=entries.filter(r=>r[2]===src).sort((a,b)=>+a[3]-+b[3]),frames=[base.raw];
  assert.equal(group.length,3);const def=defs.find(a=>a.frames[0]===src);assert.ok(def,src);assert.equal(def.kind,'loop');assert.equal(def.defaultType,'solid');assert.equal(def.w,1);assert.equal(def.h,1);assert.deepEqual(def.frames,[src,...group.map(r=>r[0])]);
  for(const [path,sha,basePath,phase,w,h] of group){assert.ok(allowed.includes(path));const b=read(path);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,path);const d=decode(b,+w,+h);assert.equal(+w,48);assert.equal(+h,48);assert.equal(d.alpha[0],0);assert.equal(d.colors,base.colors);let changed=0;
   for(let y=0;y<48;y++)for(let x=0;x<48;x++){const i=y*49+x+1,old=base.raw[i],v=d.raw[i];if(old!==v){assert.ok([10,11,12].includes(old)&&[10,11,12].includes(v),path+' nonwater pixel '+x+','+y);changed++;}}
   assert.ok(changed>0,path);frames.push(d.raw);
  }
  assert.equal(new Set(frames.map(f=>f.toString('hex'))).size,4,src);
 }
});
