// Original Critters overworld art, phase 11.24.2. Run: node tools/generate-player-styles.cjs
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const W=16,H=24,C=12,R=4,dir=['down','left','right','up'];
const styles=[
['male-a','Classic Adventurer','#257982','#55a4a1','#b66b42','#946032','#e5b06c'],
['male-b','Modern Explorer','#e4dfca','#f8f1df','#377a80','#4c5268','#919bb0'],
['male-c','Hoshino Traveler','#287d80','#6db0a0','#c36b44','#946032','#e5b06c'],
['female-a','Classic Adventurer','#c56b52','#e69a78','#277a80','#946032','#e5b06c'],
['female-b','Modern Explorer','#e4dfca','#f8f1df','#377a80','#4c5268','#919bb0'],
['female-c','Hoshino Traveler','#287d80','#6db0a0','#c36b44','#946032','#e5b06c']];
const outline='#242638',skin='#efbc91',shade='#c88b68',cream='#f4e2b7',hair='#373346',hairLight='#575065',pants='#414c64',shoe='#624836';
function frame(style,d,c){
 const [id,,coat,light,accent,pack,packLight]=style, female=id.startsWith('female'), kind=id.at(-1),p=Array.from({length:H},()=>Array(W).fill(null));
 const put=(x,y,color)=>{assert(x>=0&&x<W&&y>=0&&y<H);p[y][x]=color;};
 const rect=(x,y,w,h,color)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)put(i,j,color)};
 const side=d==='left'||d==='right',back=d==='up',walk=c>=1&&c<=4,run=c>=5&&c<=8,water=c===9||c===10,step=walk?c-1:run?c-5:0, stride=(walk||run)?[1,0,-1,0][step]:0,bob=run&&stride!==0?1:0,top=3-bob;
 // Each pose uses the same canvas and foot anchor. The two legs are painted separately.
 const ink=outline,foot=kind==='b'?'#d6e4d5':shoe;
 const stamp=(x,y,rows,pal)=>rows.forEach((row,j)=>[...row].forEach((ch,i)=>{if(ch!=='.')put(x+i,y+j,pal[ch])}));
 const pal={o:ink,h:hair,l:hairLight,s:skin,d:shade,c:coat,L:light,a:accent,p:pack,P:packLight,k:kind==='b'?'#525970':cream,K:cream,b:kind==='b'?cream:'#287d80',n:pants,f:foot};
 const pose=(walk||run)?stride:0;
 if(!water){
  const leg=(x,raised,near)=>{const y=raised?16:17;stamp(x,y,near?['.oo.','onn.','onfo','offo','oooo']:['.oo.','onn.','onno','offo','oooo'],pal);};
  if(side){if(pose===0){leg(6,false,true);put(10,21,ink);put(11,21,ink);}
   else {leg(pose>0?9:4,true,false);leg(pose>0?4:8,false,true);}}
  else{leg(3,pose<0,true);leg(9,pose>0,true);}
 }
 // Backpack appears in all four views: full flap in back, profile bag, and front straps.
 if(side)stamp(10,12-bob,['.ooo.','oPPpo','oPppo','opppo','opppo','.ooo.'],pal);
 // Tapered shoulder and waist silhouette rather than a rectangular torso.
 stamp(3,12-bob,['..oooooo..','.ocLLLLco.','occcccccco','.occcccco.','..occcco..','..onnnno..'],pal);
 if(back){
  stamp(4,12-bob,['.oooooo.','oPPPPPpo','oPppPppo','opKKpppo','oppppppo','.oooooo.'],pal);
 }else if(!side){
  stamp(4,12-bob,['.pKKKKp.','.pLaaLp.','.pLaacp.','.cLaacc.','.cLaacc.','..anno..'],pal);
  if(kind==='c'){
   put(5,15-bob,cream);put(10,15-bob,cream);put(5,16-bob,accent);put(10,16-bob,accent);
   if(female)stamp(3,17-bob,['.occcccco.','ocKccccKco','.oooooooo.'],pal);
  }
 }else{
  put(6,13-bob,cream);put(7,14-bob,pack);put(7,15-bob,pack);
  if(kind==='c'){put(5,16-bob,accent);put(5,17-bob,cream);}
 }
 if(female&&kind==='c'&&(back||side)){stamp(side?4:3,17-bob,side?['.occcco.','.oKccKo.','..oooo..']:['.occcccco.','ocKccccKco','.oooooooo.'],pal);}
 // Arms swing separately from legs. The watch remains on the left wrist.
 const arm=(x,y,watch)=>{stamp(x,y,['.oo','ocO','ocO','osO','.o.'],{...pal,O:ink});if(watch)put(x+1,y+2,'#68c6bf')};
 if(side){if(c===11)stamp(1,13,['.ooo.','oscco','.ooo.'],pal);else arm(6+(pose>0?1:pose<0?-1:0),13-bob+(pose<0?1:0),d==='left');}
 else{
  arm(1,13-bob+(pose>0?1:0),!back);arm(12,13-bob+(pose<0?1:0),back);
  if(c===11){stamp(0,12,['.oo.','osoo','oLco','.oo.'],pal);}
 }
 // Head silhouettes. Face and hair are hand-pixelled; caps and headbands have their own outline.
 const head=back?['...oooooo...','..ohllllho..','.ohllhhhhho.','ohhhhhhhhhho','ohhhhhhhhhho','ohhhhhhhhhho','.ohhhhhhhho.','..ohhhhhho..','...oooooo...']:
 side?['...oooooo...','..ohllllho..','.ohllhhhhho.','.osshhhhhho.','.osssshhhho.','osossossshho','.osssshhhho.','..ossshhho..','...oooooo...']:
 ['...oooooo...','..ohllllho..','.ohllhhhhho.','ohhssshhhhho','ohssssssshho','ohosssosssho','.osssssssso.','..odssssso..','...oooooo...'];
 stamp(2,top,head,pal);
 // Eye positions reinforce the facing direction; one-pixel warm cheek shading.
 if(!back){if(side){put(4,top+5,ink);put(4,top+6,shade);}else{put(5,top+5,ink);put(10,top+5,ink);put(5,top+6,shade);put(10,top+6,shade);}}
 if(kind==='a'||(kind==='b'&&!female)){
  stamp(2,top-1,['...oooooo...','..okkkkkko..','.okKkkkkkko.','.okkkkkkkko.'],pal);
  if(back){stamp(3,top+3,['obbbbbbbbo','.ooKKooo..'],pal);}
  else if(side){stamp(0,top+3,['.obbbbbbbbo...','.ooooooo......'],pal);}
  else {stamp(2,top+3,['obbbbbbbbbbo','.oooooooooo.'],pal);put(7,top+1,kind==='a'?'#287d80':cream);}
 }else if(kind==='c'){
  // Spiky male hair and the female bob use distinct silhouettes.
  if(!female){put(6,top-1,ink);put(7,top-1,hair);put(10,top-1,ink);put(3,top+1,ink);}
  else if(!side){stamp(1,top+5,['.oo.','ohho','.ohh','..oo'],pal);stamp(11,top+5,['.oo.','ohho','hho.','oo..'],pal);}else{stamp(10,top+5,['.ooo.','ohhho','ohho.','.oo..'],pal);}
  stamp(2,top+3,['.oKKKKKKKKo.','.oKKKKKKKKo.'],pal);
  if(!back)put(side?5:7,top+3,accent);
  if(back||side)stamp(11,top+5,['.oo.','oaao','.oao','..o.'],pal);
  else if(!female)stamp(1,top+5,['.oo.','oaao','.o..'],pal);
 }
 if(female&&kind==='a'){
  const bx=back||side?12:2;stamp(bx,top+6,['.o.','oho','olo','oho','.ao','.o.'],pal);
 }
 if(female&&kind==='b'){
  stamp(11,top-1,['.oo.','oKKo','ohlo','ohho','.oho','.oho','..o.'],pal);
  if(!back){put(5,top+2,cream);put(6,top+3,'#68c6bf');}
 }
 if(water){
  stamp(4,18,['.oooooo.','onnnnnno','.oooooo.'],pal);
  if(c===10){for(let y=1;y<21;y++)p[y-1]=p[y].slice();p[20]=Array(W).fill(null);}
 }
 return d==='right'?p.map(row=>row.slice().reverse()):p;
}
function crc32(b){let c=0xffffffff;for(const v of b){c^=v;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^0xffffffff)>>>0}
function chunk(type,data){const t=Buffer.from(type),n=Buffer.alloc(4),crc=Buffer.alloc(4);n.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(Buffer.concat([t,data])));return Buffer.concat([n,t,data,crc])}
function png(pixels,w,h){const head=Buffer.alloc(13);head.writeUInt32BE(w);head.writeUInt32BE(h,4);head[8]=8;head[9]=6;const raw=Buffer.alloc(h*(w*4+1));for(let y=0;y<h;y++)for(let x=0;x<w;x++){const col=pixels[y][x];if(col){const n=parseInt(col.slice(1),16),i=y*(w*4+1)+1+x*4;raw[i]=n>>16;raw[i+1]=n>>8;raw[i+2]=n;raw[i+3]=255}}return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])}
const out=path.resolve(__dirname,'../assets/player-styles');
const checking=process.argv.includes('--check');
if(!checking)fs.mkdirSync(out,{recursive:true});
const manifest={version:1,frameWidth:W,frameHeight:H,columns:C,rows:R,directions:dir,footAnchor:{x:8,y:22},worldScale:2,animations:{idle:[0],walk:[1,2,3,4],run:[5,6,7,8],water:[9,10],interact:[11]},styles:[]};
function validateFrame(p,style,d,c){
 assert.equal(p.length,H);
 assert(p.every(row=>row.length===W&&row.every(v=>v===null||/^#[0-9a-f]{6}$/i.test(v))));
 const occupied=p.map((row,y)=>row.some(Boolean)?y:-1).filter(y=>y>=0);
 assert(occupied.length>0,style+': empty '+d+':'+c);
 if(c!==9&&c!==10)assert.equal(occupied.at(-1),21,style+': incorrect standing foot baseline '+d+':'+c);
 if(c===0)assert(occupied.at(-1)-occupied[0]+1<=20,style+': standing sprite too tall');
}
function decodePng(buf){
 assert.deepEqual([...buf.subarray(0,8)],[137,80,78,71,13,10,26,10]);
 let off=8,w,h,parts=[],ended=false;
 while(off<buf.length){
  assert(off+12<=buf.length);const n=buf.readUInt32BE(off),end=off+12+n;
  assert(end<=buf.length);const type=buf.toString('ascii',off+4,off+8),data=buf.subarray(off+8,end-4);
  assert.equal(buf.readUInt32BE(end-4),crc32(buf.subarray(off+4,end-4)));
  if(type==='IHDR'){w=data.readUInt32BE(0);h=data.readUInt32BE(4);assert.deepEqual([...data.subarray(8)],[8,6,0,0,0]);}
  if(type==='IDAT')parts.push(data);
  if(type==='IEND'){ended=true;assert.equal(end,buf.length);}
  off=end;
 }
 assert(ended);assert.equal(w,W*C);assert.equal(h,H*R);
 const raw=zlib.inflateSync(Buffer.concat(parts));assert.equal(raw.length,h*(w*4+1));
 for(let y=0;y<h;y++)assert.equal(raw[y*(w*4+1)],0);
 return raw;
}
for(const style of styles){
 const sheet=Array.from({length:H*R},()=>Array(W*C).fill(null));
 for(let r=0;r<R;r++){
  const poses=Array.from({length:C},(_,c)=>frame(style,dir[r],c));
  for(const [a,b] of [[1,3],[5,7],[9,10],[0,11]])assert.notDeepEqual(poses[a],poses[b],style[0]+': repeated '+dir[r]+' pose '+a+'/'+b);
  for(let c=0;c<C;c++){
   const p=poses[c];validateFrame(p,style[0],dir[r],c);
   for(let y=0;y<H;y++)for(let x=0;x<W;x++)sheet[r*H+y][c*W+x]=p[y][x];
  }
 }
 const name=style[0]+'.png',target=path.join(out,name),expected=png(sheet,W*C,H*R);
 if(checking)assert.deepEqual(decodePng(fs.readFileSync(target)),decodePng(expected),name+': pixels differ from generator');
 else fs.writeFileSync(target,expected);
 manifest.styles.push({id:style[0],gender:style[0].split('-')[0],name:style[1],file:name});
}
const manifestText=JSON.stringify(manifest,null,2)+'\n',manifestPath=path.join(out,'manifest.json');
if(checking)assert.equal(fs.readFileSync(manifestPath,'utf8'),manifestText);
else fs.writeFileSync(manifestPath,manifestText);
console.log((checking?'Verified':'Generated')+' six 192x96 RGBA sheets, 288 frames.');
