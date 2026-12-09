// Original high-resolution human player artwork. Phase 11.25.2.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const W=32,H=48,C=12,R=4,dir=['down','left','right','up'];
const styles=[
['male-a','Classic Adventurer','#267980','#58a8a1','#b96943','#946032','#e5b06c'],
['male-b','Modern Explorer','#d9dbc9','#f7efda','#397d84','#4c5268','#919bb0'],
['male-c','Hoshino Traveler','#287d80','#77b5a6','#c36b44','#946032','#e5b06c'],
['female-a','Classic Adventurer','#c46d58','#edab8b','#277a80','#946032','#e5b06c'],
['female-b','Modern Explorer','#d9dbc9','#f7efda','#397d84','#4c5268','#919bb0'],
['female-c','Hoshino Traveler','#287d80','#77b5a6','#c36b44','#946032','#e5b06c']];
const ink='#30303c',skin='#efbc91',skinLight='#f9d5aa',skinShade='#c88b68',hair='#393340',hairMid='#514656',hairLight='#756073',cream='#f4e2b7',pants='#424e66',pantsLight='#66768d',shoe='#624836';
function frame(st,d,c){
 const [id,,coat,light,accent,pack,packLight]=st,female=id.startsWith('female'),kind=id.at(-1),back=d==='up',side=d==='left'||d==='right',water=c===9||c===10,run=c>=5&&c<=8,walk=c>=1&&c<=4,phase=walk?c-1:run?c-5:0,stride=walk||run?[1,0,-1,0][phase]:0,bob=run&&stride?1:0,dy=water?(c===10?-1:0):-bob;
 const p=Array.from({length:H},()=>Array(W).fill(null));
 const put=(x,y,col)=>{assert(x>=0&&x<W&&y>=0&&y<H,'pixel '+x+','+y);p[y][x]=col};
 const rect=(x,y,w,h,col)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)put(i,j,col)};
 const poly=(pts,col)=>{const lo=Math.min(...pts.map(q=>q[1])),hi=Math.max(...pts.map(q=>q[1]));for(let y=lo;y<=hi;y++)for(let x=0;x<W;x++){let inside=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [a,b]=pts[i],[u,v]=pts[j];if((b>y+.5)!==(v>y+.5)&&x+.5<(u-a)*(y+.5-b)/(v-b)+a)inside=!inside}if(inside)put(x,y,col)}};
 const shape=(pts,col)=>poly(pts,col);
 const shift=(pts,dx=0,oy=dy)=>pts.map(([x,y])=>[x+dx,y+oy]);
 const sh=(pts,col,dx=0,oy=dy)=>shape(shift(pts,dx,oy),col);
 const r=(x,y,w,h,col)=>rect(x,y+dy,w,h,col);
 // Each leg is articulated independently, preserving the ground line at row 44.
 function leg(x,raised,lean=0){
  const y=raised?(run?31:33):35,footY=raised?(run?40:42):44;
  shape([[x,y],[x+7,y],[x+7+lean,footY-4],[x+9+lean,footY-3],[x+9+lean,footY],[x-1+lean,footY],[x-1+lean,footY-3]],ink);
  shape([[x+1,y+1],[x+6,y+1],[x+6+lean,footY-4],[x+lean,footY-4]],pants);
  rect(x+1+lean,footY-7,2,3,pantsLight);
  rect(x+lean,footY-3,8,2,kind==='b'?cream:shoe);
  rect(x+1+lean,footY-3,3,1,kind==='b'?'#5e9a98':'#aa8055');
  rect(x+lean,footY-1,8,1,ink);
 }
 if(!water){
  if(side){if(stride===0){leg(13,false);leg(11,false);}else{leg(stride>0?18:7,true,stride>0?1:-1);leg(stride>0?6:17,false,stride>0?-1:1);}}
  else{leg(7,stride<0);leg(18,stride>0);}
 }else{
  sh([[7,34],[25,34],[27,38],[24,42],[8,42],[5,38]],ink);
  sh([[9,35],[23,35],[25,38],[23,40],[9,40],[7,38]],pants);
  r(10,38,11,1,pantsLight);
 }
 // Backpack: curved flap, contrasting edging, side pocket, clasp and seams.
 if(side){
  sh([[22,23],[27,23],[30,26],[30,35],[27,38],[22,37],[21,32]],ink);
  sh([[23,24],[27,24],[29,27],[29,34],[26,36],[23,35]],pack);
  r(24,25,4,2,packLight);r(25,28,3,5,packLight);r(25,33,3,1,ink);r(27,30,1,2,cream);
 }
 // Tailored torso; shoulders, waist and hems use native single-pixel contours.
 sh([[10,22],[22,22],[26,26],[25,33],[23,37],[9,37],[7,33],[6,26]],ink);
 sh([[11,23],[21,23],[24,26],[24,32],[22,35],[10,35],[8,32],[8,26]],coat);
 sh([[10,24],[14,23],[14,34],[10,34],[9,30]],light);
 if(!back&&!side){
  sh([[13,23],[19,23],[21,25],[18,35],[14,35],[11,25]],accent);
  r(14,24,4,2,cream);r(15,26,1,8,ink);r(16,27,1,6,light);
  r(9,25,2,9,pack);r(21,25,2,9,pack);r(9,28,2,1,packLight);r(21,28,2,1,packLight);
  r(10,32,3,2,light);r(19,32,3,2,light);
 }else if(back){
  sh([[9,23],[23,23],[25,26],[25,34],[22,37],[10,37],[7,34],[7,26]],ink);
  sh([[10,24],[22,24],[24,26],[24,33],[21,35],[11,35],[8,33],[8,26]],pack);
  sh([[10,24],[22,24],[24,27],[22,29],[10,29],[8,27]],packLight);
  r(11,29,10,1,ink);r(15,28,2,4,cream);r(14,31,4,2,ink);r(15,31,2,1,packLight);
  r(10,34,11,1,packLight);r(9,30,1,3,packLight);r(22,30,1,3,packLight);
 }else{r(12,24,3,2,cream);r(16,25,2,9,pack);r(16,28,2,1,packLight);r(10,33,4,1,light);}
 if(kind==='c'&&!back){
  if(side){r(9,34,8,2,accent);r(9,35,6,1,cream);}
  else{r(10,34,12,2,accent);r(11,34,9,1,cream);}
 }
 if(kind==='c'&&female){
  sh([[10,34],[22,34],[25,39],[7,39]],ink);sh([[11,35],[21,35],[23,38],[9,38]],coat);r(11,37,10,1,cream);
 }
 // Arms have bent silhouettes, separate hands and a visible wrist device.
 function arm(x,y,watch,reach=false){
  const pts=reach?[[x,y],[x+5,y],[x+5,y+3],[x+1,y+5],[x-2,y+4],[x-2,y+1]]:[[x,y],[x+5,y],[x+6,y+7],[x+4,y+10],[x+1,y+10],[x-1,y+7]];
  sh(pts,ink,0,0);
  if(reach){rect(x+1,y+1,3,2,coat);rect(x-1,y+2,3,2,skin);if(watch)rect(x+1,y+2,1,2,'#68c6bf');}
  else{rect(x+1,y+1,3,5,coat);rect(x+1,y+1,1,4,light);rect(x+1,y+7,3,2,skin);if(watch){rect(x,y+6,5,2,ink);rect(x+1,y+6,3,1,'#68c6bf');}}
 }
 if(side){arm(12+(stride>0?2:stride<0?-2:0),25+dy+(stride<0?1:0),d==='left',false);if(c===11)arm(5,25,true,true);}
 else{arm(3,25+dy+(stride>0?1:0),!back,c===11);arm(24,25+dy+(stride<0?1:0),back,false);}
 // Head is independently drawn on the full 32px grid with cheek, jaw and hair clusters.
 const top=5+dy;
 const head=[[10,0],[22,0],[26,3],[28,8],[28,14],[24,18],[21,19],[11,19],[7,17],[4,13],[4,7],[7,3]];
 shape(shift(head,0,top),ink);
 shape(shift([[10,1],[21,1],[25,4],[27,8],[26,14],[23,17],[10,17],[6,13],[5,8],[8,4]],0,top),hair);
 shape(shift([[11,2],[20,2],[24,4],[20,5],[13,4],[8,7],[7,5]],0,top),hairMid);
 rect(11,top+3,6,1,hairLight);rect(9,top+4,3,1,hairLight);
 if(!back){
  if(side){
   shape(shift([[7,8],[15,8],[18,11],[17,15],[14,18],[9,17],[6,14],[4,12],[6,10]],0,top),skinShade);
   shape(shift([[7,8],[14,8],[16,11],[15,15],[12,17],[8,16],[5,12],[7,11]],0,top),skin);
   rect(8,top+10,2,4,ink);rect(8,top+10,1,1,skinLight);rect(6,top+14,3,1,skinShade);rect(16,top+12,2,3,skinShade);rect(16,top+12,1,2,skinLight);
  }else{
   shape(shift([[8,8],[12,7],[15,8],[20,7],[24,9],[25,13],[22,17],[19,19],[13,19],[9,17],[7,13]],0,top),skinShade);
   shape(shift([[9,9],[13,8],[17,9],[21,8],[24,10],[23,15],[20,17],[12,17],[9,15]],0,top),skin);
   rect(10,top+10,2,4,ink);rect(20,top+10,2,4,ink);rect(10,top+10,1,1,skinLight);rect(20,top+10,1,1,skinLight);
   rect(9,top+14,3,1,skinShade);rect(21,top+14,3,1,skinShade);rect(15,top+15,2,1,skinLight);rect(15,top+17,3,1,skinShade);
   shape(shift([[7,7],[13,5],[16,7],[12,10],[9,11]],0,top),hair);shape(shift([[20,6],[25,7],[26,12],[23,10]],0,top),hair);
  }
 }else{rect(9,top+7,2,7,hairMid);rect(20,top+6,2,8,hairMid);rect(12,top+14,8,1,hairMid);}
 // Original headwear and silhouettes preserve six approved designs.
 if(kind==='a'||(kind==='b'&&!female)){
  const cap=kind==='a'?cream:'#545c73',capLight=kind==='a'?'#fff0cf':'#818ba0',brim=kind==='a'?'#287d80':'#e9dcc1';
  shape(shift([[10,-1],[22,-1],[26,1],[28,5],[28,8],[4,8],[4,5],[7,1]],0,top),ink);
  shape(shift([[10,0],[22,0],[25,2],[26,6],[6,6],[6,4],[8,2]],0,top),cap);
  rect(10,top+1,11,1,capLight);rect(8,top+3,3,2,capLight);rect(15,top+1,1,5,capLight);
  if(side){shape(shift([[3,6],[22,6],[20,10],[2,10],[1,8]],0,top),ink);rect(2,top+7,18,2,brim);rect(4,top+7,11,1,capLight);}
  else{shape(shift([[4,6],[28,6],[29,9],[3,9]],0,top),ink);rect(5,top+7,22,1,brim);if(!back){rect(14,top+3,4,2,brim);rect(15,top+2,2,4,brim);}}
 }else if(kind==='c'){
  if(!female){shape(shift([[6,4],[9,0],[13,2],[15,-1],[19,2],[24,0],[26,5]],0,top),hair);rect(12,top+1,2,2,hairLight);}
  shape(shift([[4,7],[28,7],[28,11],[4,11]],0,top),ink);rect(5,top+8,22,2,cream);
  if(!back){rect(side?7:14,top+8,3,2,accent);rect(side?8:15,top+7,1,4,accent);}
  if(back||side){shape(shift([[23,10],[29,11],[30,17],[27,19],[25,15],[23,18]],0,top),ink);rect(25,top+12,3,4,accent);rect(26,top+12,1,2,cream);}
 }
 if(female&&kind==='a'){
  const x=back||side?25:3;shape(shift([[x,11],[x+4,11],[x+5,15],[x+4,20],[x+1,22],[x-1,19]],0,top),ink);
  rect(x+1,top+13,2,2,hairLight);rect(x,top+16,2,2,hairMid);rect(x+1,top+19,3,1,accent);rect(x+2,top+20,1,1,cream);
 }
 if(female&&kind==='b'){
  shape(shift([[23,-1],[28,-1],[30,2],[30,9],[27,13],[25,16],[23,13],[24,8]],0,top),ink);
  shape(shift([[24,1],[27,1],[29,3],[29,8],[26,12],[25,13],[25,7]],0,top),hairMid);
  rect(25,top+1,3,2,cream);rect(27,top+4,1,4,hairLight);if(!back){rect(7,top+5,4,1,cream);rect(8,top+6,3,1,'#68c6bf');}
 }
 if(female&&kind==='c'){
  if(!side){shape(shift([[4,12],[8,13],[10,18],[7,20],[3,18]],0,top),hair);shape(shift([[24,12],[28,12],[29,18],[25,20],[22,18]],0,top),hair);rect(5,top+15,1,3,hairMid);rect(26,top+15,1,3,hairMid);}
  else{shape(shift([[23,12],[28,12],[29,18],[25,20],[21,17]],0,top),hair);rect(26,top+15,1,3,hairMid);}
 }
 if(water)for(let y=42;y<H;y++)p[y].fill(null);
 return d==='right'?p.map(row=>row.slice().reverse()):p;
}
function crc32(b){let c=0xffffffff;for(const v of b){c^=v;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^0xffffffff)>>>0}
function chunk(type,data){const t=Buffer.from(type),n=Buffer.alloc(4),crc=Buffer.alloc(4);n.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(Buffer.concat([t,data])));return Buffer.concat([n,t,data,crc])}
function png(pixels,w,h){const head=Buffer.alloc(13);head.writeUInt32BE(w);head.writeUInt32BE(h,4);head[8]=8;head[9]=6;const raw=Buffer.alloc(h*(w*4+1));for(let y=0;y<h;y++)for(let x=0;x<w;x++){const col=pixels[y][x];if(col){const n=parseInt(col.slice(1),16),i=y*(w*4+1)+1+x*4;raw[i]=n>>16;raw[i+1]=n>>8;raw[i+2]=n;raw[i+3]=255}}return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])}

const out=path.resolve(__dirname,'../assets/player-styles-hd');
const manifest={version:2,frameWidth:W,frameHeight:H,columns:C,rows:R,directions:dir,footAnchor:{x:16,y:44},waterAnchor:{x:16,y:42},worldScale:1,animations:{idle:[0],walk:[1,2,3,4],run:[5,6,7,8],water:[9,10],interact:[11]},styles:[]};
function makeSheets(){
 const result=[];
 for(const style of styles){
  const sheet=Array.from({length:H*R},()=>Array(W*C).fill(null));
  for(let r=0;r<R;r++)for(let c=0;c<C;c++){
   const p=frame(style,dir[r],c);assert(p.flat().some(Boolean));
   const ys=p.map((row,y)=>row.some(Boolean)?y:-1).filter(y=>y>=0);
   if(c!==9&&c!==10)assert.equal(ys.at(-1),43);
   if(c===0)assert(ys.at(-1)-ys[0]+1>=38&&ys.at(-1)-ys[0]+1<=40);
   for(let y=0;y<H;y++)for(let x=0;x<W;x++)sheet[r*H+y][c*W+x]=p[y][x];
  }
  result.push({id:style[0],sheet});
 }
 return result;
}
if(require.main===module){
 fs.mkdirSync(out,{recursive:true});
 for(const item of makeSheets())fs.writeFileSync(path.join(out,item.id+'.png'),png(item.sheet,W*C,H*R));
 manifest.styles=styles.map(s=>({id:s[0],gender:s[0].split('-')[0],name:s[1],file:s[0]+'.png'}));
 fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
 console.log('Generated six 384x192 original HD player sheets.');
}
module.exports={frame,styles,dir,makeSheets,manifest};
