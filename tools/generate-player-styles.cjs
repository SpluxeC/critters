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
 // Feet share the ground line at row 22; running shifts the lifted leg, not the anchor.
 if(!water){rect(4,18,4,4,outline);rect(8,18,4,4,outline);rect(5,18,3,2,pants);rect(8,18,3,2,pants);
 rect(4,20-(stride<0?1:0),4,2,kind==='b'?cream:shoe);rect(8,20-(stride>0?1:0),4,2,kind==='b'?cream:shoe);
 if(side){rect(4+(stride<0?1:0),21,4,1,outline);rect(8-(stride>0?1:0),21,4,1,outline)}}
 // backpack in profile is on the trailing side; rear panel is always explicit.
 if(side){rect(10,12-bob,5,7,outline);rect(11,13-bob,3,5,pack);rect(11,13-bob,3,1,packLight)}
 rect(4,12-bob,8,7,outline);rect(5,13-bob,6,5,coat);rect(5,13-bob,2,4,light);
 rect(2,13-bob+(stride>0?1:0),3,5,outline);rect(3,14-bob+(stride>0?1:0),2,2,coat);put(3,16-bob+(stride>0?1:0),skin);
 if(!side){rect(11,13-bob+(stride<0?1:0),3,5,outline);rect(11,14-bob+(stride<0?1:0),2,2,coat);put(12,16-bob+(stride<0?1:0),skin)}
 if(back){rect(4,12-bob,8,7,outline);rect(5,13-bob,6,5,pack);rect(5,13-bob,6,2,packLight);rect(7,15-bob,2,2,cream)}
 else if(!side){rect(7,13-bob,2,5,accent);rect(4,13-bob,1,4,pack);rect(11,13-bob,1,4,pack)}
 if(c===11){put(2,12,skin);put(3,12,skin)}
 // Broad compact head; hairstyle, headwear and palette differentiate all six.
 rect(4,top,8,1,outline);rect(2,top+1,12,7,outline);rect(3,top+2,10,5,hair);rect(4,top+1,7,2,hairLight);
 if(back){rect(3,top+5,10,3,hair);rect(5,top+8,6,1,outline)}
 else if(side){rect(3,top+4,7,4,skin);rect(3,top+7,6,2,skin);put(4,top+5,outline);put(3,top+8,shade);rect(9,top+3,3,5,hair)}
 else{rect(4,top+4,8,5,skin);rect(5,top+3,2,2,hair);put(8,top+4,hair);put(5,top+6,outline);put(10,top+6,outline);rect(5,top+9,6,1,outline)}
 if(kind==='a'||(kind==='b'&&!female)){
 const cap=kind==='a'?cream:'#525970',brim=kind==='a'?'#287d80':cream;
 rect(4,top,8,3,cap);rect(3,top+1,10,3,cap);rect(side?1:3,top+3,side?9:10,1,brim);if(!back&&!side)put(8,top+1,brim);
 }else if(kind==='c'){rect(3,top+3,10,2,cream);put(7,top+3,accent);if(back||side){rect(11,top+5,3,3,accent);put(14,top+7,outline)}}
 if(female&&kind==='a'){rect(back||side?11:2,top+6,3,6,outline);rect(back||side?12:3,top+7,1,4,hairLight);put(back||side?12:3,top+10,accent)}
 if(female&&kind==='b'){rect(10,top,4,5,outline);rect(11,top+1,3,5,hairLight);put(11,top,cream);if(!back){put(5,top+2,cream);put(6,top+3,cream)}}
 if(female&&kind==='c'){rect(2,top+6,2,3,hair);rect(12,top+6,2,3,hair)}
 // water rider is seated with feet tucked and a one-pixel bob between frames.
 if(water){rect(4,18-bob,8,2,outline);rect(5,18-bob,6,1,pants);if(c===10){for(let y=2;y<20;y++)p[y-1]=p[y].slice();p[19]=Array(W).fill(null)}}
 return d==='right'?p.map(row=>row.slice().reverse()):p;
}
function crc32(b){let c=0xffffffff;for(const v of b){c^=v;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^0xffffffff)>>>0}
function chunk(type,data){const t=Buffer.from(type),n=Buffer.alloc(4),crc=Buffer.alloc(4);n.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(Buffer.concat([t,data])));return Buffer.concat([n,t,data,crc])}
function png(pixels,w,h){const head=Buffer.alloc(13);head.writeUInt32BE(w);head.writeUInt32BE(h,4);head[8]=8;head[9]=6;const raw=Buffer.alloc(h*(w*4+1));for(let y=0;y<h;y++)for(let x=0;x<w;x++){const col=pixels[y][x];if(col){const n=parseInt(col.slice(1),16),i=y*(w*4+1)+1+x*4;raw[i]=n>>16;raw[i+1]=n>>8;raw[i+2]=n;raw[i+3]=255}}return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])}
const out=path.resolve(__dirname,'../assets/player-styles');fs.mkdirSync(out,{recursive:true});
const manifest={version:1,frameWidth:W,frameHeight:H,columns:C,rows:R,directions:dir,footAnchor:{x:8,y:22},worldScale:2,animations:{idle:[0],walk:[1,2,3,4],run:[5,6,7,8],water:[9,10],interact:[11]},styles:[]};
for(const style of styles){const sheet=Array.from({length:H*R},()=>Array(W*C).fill(null));for(let r=0;r<R;r++)for(let c=0;c<C;c++){const p=frame(style,dir[r],c);assert(p.flat().some(Boolean));for(let y=0;y<H;y++)for(let x=0;x<W;x++)sheet[r*H+y][c*W+x]=p[y][x]}fs.writeFileSync(path.join(out,style[0]+'.png'),png(sheet,W*C,H*R));manifest.styles.push({id:style[0],gender:style[0].split('-')[0],name:style[1],file:style[0]+'.png'})}
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');console.log('Generated six 192x96 RGBA sheets, 288 frames.');
