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
  const leg=(x,raised,near)=>{const y=raised?17:18;stamp(x,y,near?['.oo.','onn.','onfo','offo','oooo']:['.oo.','onn.','onno','offo','oooo'],pal);};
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
 // Arms swing separately from legs. The watch remains on the left wrist.
 const arm=(x,y,watch)=>{stamp(x,y,['.oo','ocO','ocO','osO','.o.'],{...pal,O:ink});if(watch)put(x+1,y+2,'#68c6bf')};
 if(side){if(c===11)stamp(1,13,['.ooo.','oscco','.ooo.'],pal);else arm(6+(pose>0?1:pose<0?-1:0),13-bob+(pose<0?1:0),d==='left');}
 else{
  arm(1,13-bob+(pose>0?1:0),!back);arm(12,13-bob+(pose<0?1:0),back);
  if(c===11){stamp(0,12,['.oo.','osoo','oLco','.oo.'],pal);}
 }
 // Head silhouettes. Face and hair are hand-pixelled; caps and headbands have their own outline.
 const head=back?['...oooooo...','..ohllllho..','.ohllhhhhho.','ohhhhhhhhhho','ohhhhhhhhhho','ohhhhhhhhhho','.ohhhhhhhho.','..ohhhhhho..','...oooooo...']:
 side?['...oooooo...','..ohllllho..','.ohllhhhhho.','.osshhhhhho.','.osssshhhho.','ososs shhhho'.replace(' ',''),'.osssshhhho.','..ossshhho..','...oooooo...']:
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
  else {put(2,top+6,ink);put(3,top+7,hair);put(12,top+7,hair);put(13,top+6,ink);}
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
const out=path.resolve(__dirname,'../assets/player-styles');fs.mkdirSync(out,{recursive:true});
const manifest={version:1,frameWidth:W,frameHeight:H,columns:C,rows:R,directions:dir,footAnchor:{x:8,y:22},worldScale:2,animations:{idle:[0],walk:[1,2,3,4],run:[5,6,7,8],water:[9,10],interact:[11]},styles:[]};
for(const style of styles){const sheet=Array.from({length:H*R},()=>Array(W*C).fill(null));for(let r=0;r<R;r++)for(let c=0;c<C;c++){const p=frame(style,dir[r],c);assert(p.flat().some(Boolean));for(let y=0;y<H;y++)for(let x=0;x<W;x++)sheet[r*H+y][c*W+x]=p[y][x]}fs.writeFileSync(path.join(out,style[0]+'.png'),png(sheet,W*C,H*R));manifest.styles.push({id:style[0],gender:style[0].split('-')[0],name:style[1],file:style[0]+'.png'})}
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');console.log('Generated six 192x96 RGBA sheets, 288 frames.');
