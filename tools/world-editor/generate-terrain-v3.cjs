// Reproducible build-time pixel artwork. Node, no dependencies.
const fs=require('node:fs'),path=require('node:path');
const materials=[["grass","#80ad65","grass"],["forest","#426d46","forest"],["path","#c6aa7b","dirt"],["road","#aaa69a","aggregate"],["plaza","#beb8a5","slabs"],["sand","#dec68d","sand"],["desert","#cba36a","sand"],["snow","#dce9e8","snow"],["swamp","#63866b","swamp"],["rice","#9bb36b","rice"],["rock","#7c8278","rock"],["mountain","#847f77","rock"],["volcanic","#815548","rock"],["water","#468fb2","water"],["floor","#b4a58d","slabs"],["wood","#b38b60","wood"],["wall","#9c9280","masonry"],["cavefloor","#827d70","aggregate"],["cavewall","#565650","rock"],["concrete","#b5b6ab","concrete"],["asphalt","#777b77","asphalt"],["asphalt-marked","#777b77","asphalt"],["sidewalk","#c6c0ad","sidewalk"],["brick","#b48066","brick"],["cobblestone","#96978b","cobble"],["gravel","#aea28b","gravel"],["dirt","#a9835c","dirt"],["sandstone-paving","#d2b88d","slabs"],["grass-pavers","#8ca16d","pavers"],["yard","#8bad70","grass"],["stone","#a7a39a","slabs"],["beach","#d7c18c","sand"]];
function produce(materials){
 const hex=s=>[parseInt(s.slice(1,3),16),parseInt(s.slice(3,5),16),parseInt(s.slice(5,7),16)],rgb=(c,d)=>c.map(v=>Math.max(0,Math.min(255,v+d)));
 const crcTable=Array.from({length:256},(_,i)=>{let n=i;for(let j=0;j<8;j++)n=(n&1?0xedb88320:0)^(n>>>1);return n>>>0});
 const crc=a=>{let n=0xffffffff;for(const x of a)n=crcTable[(n^x)&255]^(n>>>8);return (n^0xffffffff)>>>0};
 const u32=n=>[n>>>24,n>>>16&255,n>>>8&255,n&255];
 function png(w,h,pixels,palette,alpha){
  const raw=new Uint8Array((w+1)*h);for(let y=0;y<h;y++)raw.set(pixels.subarray(y*w,(y+1)*w),y*(w+1)+1);
  const z=[0x78,0x01];let bits=0,buf=0;const put=(v,n)=>{buf|=v<<bits;bits+=n;while(bits>=8){z.push(buf&255);buf>>>=8;bits-=8}};
  const rev=(v,n)=>{let r=0;while(n--)r=r*2+(v&1),v>>>=1;return r};
  const sym=n=>{let v,l;if(n<144){v=0x30+n;l=8}else if(n<256){v=0x190+n-144;l=9}else if(n<280){v=n-256;l=7}else{v=0xc0+n-280;l=8}put(rev(v,l),l)};
  const lbs=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],les=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
  const db=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],de=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
  function match(len,dist){let i=lbs.length-1;while(lbs[i]>len)i--;sym(257+i);put(len-lbs[i],les[i]);let d=db.length-1;while(db[d]>dist)d--;put(rev(d,5),5);put(dist-db[d],de[d]);}
  put(1,1);put(1,2);for(let i=0;i<raw.length;){let best=0,dist=0;for(const d of [1,w+1,2*(w+1)]){if(i<d)continue;let n=0;while(n<258&&i+n<raw.length&&raw[i+n]===raw[i+n-d])n++;if(n>best){best=n;dist=d}}if(best>=4){match(best,dist);i+=best}else sym(raw[i++])}sym(256);if(bits)z.push(buf&255);
  let a=1,b=0;for(const n of raw){a=(a+n)%65521;b=(b+a)%65521}z.push(...u32((b<<16|a)>>>0));
  const out=[137,80,78,71,13,10,26,10];function chunk(name,data){let type=Array.from(name,c=>c.charCodeAt(0));out.push(...u32(data.length),...type);for(const x of data)out.push(x);out.push(...u32(crc([...type,...data])))}
  chunk("IHDR",[...u32(w),...u32(h),8,3,0,0,0]);chunk("PLTE",palette.flat());if(alpha)chunk("tRNS",alpha);chunk("IDAT",z);chunk("IEND",[]);
  const table="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";let s="";for(let i=0;i<out.length;i+=3){const n=(out[i]<<16)|((out[i+1]||0)<<8)|(out[i+2]||0);s+=table[n>>>18]+table[n>>>12&63]+(i+1<out.length?table[n>>>6&63]:"=")+(i+2<out.length?table[n&63]:"=")}
  return {content:s,bytes:out.length,width:w,height:h};
 }
 const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const atlases=[];
 for(let g=0;g<8;g++){
  const W=2048,H=2048,p=new Uint8Array(W*H),pal=[];
  for(let j=0;j<4;j++){
   const [id,base,style]=materials[g*4+j],c=hex(base),off=pal.length;pal.push(...[0,-9,10,-19,22,-31,33].map(d=>rgb(c,d)));
   for(let v=0;v<4;v++){
    const x0=(j%2)*1024+(v%2)*512,y0=Math.floor(j/2)*1024+Math.floor(v/2)*512,R=rng(1138+g*1009+j*301+v*717),rnd=n=>Math.floor(R()*n);
    const dot=(x,y,col)=>{if(x>=0&&y>=0&&x<512&&y<512)p[(y0+y)*W+x0+x]=off+col};
    const rect=(x,y,w,h,col)=>{x=Math.floor(x);y=Math.floor(y);for(let yy=Math.max(0,y);yy<Math.min(512,y+h);yy++)p.fill(off+col,(y0+yy)*W+x0+Math.max(0,x),(y0+yy)*W+x0+Math.min(512,x+w))};
    const line=(x,y,X,Y,col,th=2)=>{let n=Math.max(Math.abs(X-x),Math.abs(Y-y),1);for(let k=0;k<=n;k+=1){const a=Math.round(x+(X-x)*k/n),b=Math.round(y+(Y-y)*k/n);rect(a,b,th,th,col)}};
    rect(0,0,512,512,0);
    // Shared boundary texture: identical low-contrast micrograin across all variants.
    for(let y=0;y<512;y+=4)for(let x=0;x<512;x+=4){let h=(Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(g*4+j,1597334677))>>>0;if(h%13===0)rect(x,y,2+(h%2),2,1);else if(h%19===0)rect(x,y,2,2,2)}
    // Slab joints on a common periodic lattice; variants change internal bond/detail.
    if(["slabs","concrete","sidewalk","masonry","wood","brick","pavers","cobble"].includes(style)){
     let cw=style==="brick"?64:style==="cobble"?32:style==="wood"?128:style==="sidewalk"?64:style==="pavers"?64:128, ch=style==="brick"?32:style==="wood"?32:style==="cobble"?32:style==="masonry"?64:128;
     if(style==="concrete"){cw=128;ch=128}
     for(let y=0;y<512;y+=ch){rect(0,y,512,3,3);rect(0,y+3,512,2,2);let shift=style==="brick"||style==="masonry"?(y/ch%2)*cw/2:0;for(let x=-shift;x<512;x+=cw){rect(x,y,3,ch,3);rect(x+3,y+5,2,ch-5,2)}}
     if(style==="pavers")for(let y=0;y<512;y+=64)for(let x=0;x<512;x+=64){rect(x+4,y+4,56,54,1);rect(x+10,y+10,44,42,2);rect(x+13,y+13,38,36,0);rect(x+18,y+18,28,26,3)}
     if(style==="cobble")for(let y=16;y<500;y+=32)for(let x=16;x<500;x+=32){rect(x-11,y-11,21,21,2);rect(x-9,y-9,19,19,0);rect(x+8,y+6,2,4,1)}
    }
    let density=style==="asphalt"?950:style==="gravel"?550:style==="forest"?350:style==="grass"?270:style==="water"?90:180;
    for(let i=0;i<density;i++){
     let x=12+rnd(480),y=12+rnd(480),n=R(),s=2+rnd(5),col=n<.47?1:n<.88?2:3;
     if(style==="grass"||style==="forest"||style==="rice"||style==="swamp"){
      let z=v===0?4:v===1?7:v===2?3:9; if(style==="rice")x=Math.max(12,Math.min(492,Math.round(x/16)*16+rnd(4)));
      if(style==="forest"&&v===0){line(x,y,x+z,y-3,1);line(x+1,y-1,x+z-1,y-4,2)}
      else if(style==="forest"&&v===1&&i%7===0){line(x,y,x+12,y+7,3);line(x+12,y+7,x+19,y+3,1)}
      else if(v===1&&i%3===0){rect(x,y,5,3,2);rect(x+2,y-2,3,7,1)}
      else if(v===2&&i%4===0){rect(x,y,8,5,1);rect(x+1,y+1,4,2,2)}
      else {line(x,y,x-2,y-z,col);line(x+2,y,x+4,y-z+2,2)}
     }else if(style==="sand"||style==="water"||style==="snow"){
      if(v===0||style==="water"){const len=style==="water"?10+rnd(24):5+rnd(12);line(x,y,x+len,y,1);line(x+2,y-2,x+len-2,y-2,2)}
      else if(v===1){rect(x,y,3,2,col);if(i%6===0)line(x,y,x+6,y-2,2)}
      else if(v===2){rect(x,y,2,2,col)}
      else{line(x,y,x+6+rnd(8),y+2,1);rect(x+3,y,4,2,2)}
     }else if(style==="rock"||style==="dirt"||style==="concrete"||style==="slabs"||style==="sidewalk"||style==="masonry"){
      if((v===1||style==="rock"&&v===0)&&i%11===0){line(x,y,x+8,y+4,3);line(x+8,y+4,x+12,y+14,1);line(x+1,y,x+7,y+3,2)}
      else if(v===2&&i%13===0){rect(x,y,10,6,1);rect(x+2,y+1,6,3,2)}
      else if(v===3&&i%5===0){rect(x,y,5,3,3);rect(x+1,y-1,3,2,2)}
      else rect(x,y,2+rnd(3),2,col)
     }else if(style==="wood"){line(x,y,x+8+rnd(20),y,1);if(v===2&&i%11===0){rect(x,y,7,4,3);rect(x+2,y+1,4,2,1)}}
     else if(style==="brick"||style==="cobble"||style==="pavers"){
      if(v===1&&i%9===0)line(x,y,x+6,y-6,1);else if(v===2&&i%9===0)rect(x,y,5,4,2);else rect(x,y,2+rnd(4),2,col)
     }else{let d=style==="asphalt"?1+rnd(2):s;rect(x,y,d,Math.max(1,d-1),col);if(style==="gravel"&&v!==2&&i%3===0)rect(x,y-1,Math.max(1,d-1),1,2)}
    }
    if(style==="asphalt"&&v===1)for(let i=0;i<6;i++){let x=32+rnd(390),y=32+rnd(390);rect(x,y,20+rnd(35),12+rnd(20),1);rect(x+2,y+2,12,6,0)}
    if(style==="dirt"&&v===1)for(let i=0;i<4;i++){let y=50+i*112;for(let x=20;x<490;x+=12)rect(x,y+(x%24===0?1:0),9,2,1)}
   }
  }
  atlases.push({path:`assets/hoshino-terrain-art/v3/surfaces-${g}.png`,...png(W,H,p,pal)});
 }
 const W=512,H=384,p=new Uint8Array(W*H),pal=[[0,0,0],[132,133,124],[158,160,148],[200,200,184],[224,223,205],[112,113,106],[143,141,127],[185,181,162],[216,210,189],[235,230,207],[119,116,104],[220,205,144],[239,227,172]];
 function write(slot,x,y,c){p[(Math.floor(slot/8)*64+y)*W+(slot%8)*64+x]=c}
 for(let family=0;family<2;family++){let o=family?6:1,band=family?7:9;for(let mask=0;mask<16;mask++)for(let y=0;y<64;y++)for(let x=0;x<64;x++){let distances=[y,63-x,63-y,x],d=999,side=-1;for(let i=0;i<4;i++)if((mask&1<<i)&&distances[i]<d){d=distances[i];side=i}if(d<band){let c=d<2?o+4:d===2?o+1:d===3?o+3:d<band-2?o+2:o; if(side===2||side===1)c=d<2?o+4:d<band-2?o+1:o;write(family*20+mask,x,y,c)}}for(let corner=0;corner<4;corner++)for(let y=0;y<band;y++)for(let x=0;x<band;x++){let d=x+y;if(d>=band)continue;let X=corner===0||corner===1?63-x:x,Y=corner===1||corner===2?63-y:y;write(family*20+16+corner,X,Y,d<2?o+4:d<4?o+3:o+1)}}
 for(let i=0;i<4;i++)for(let y=0;y<64;y++)for(let x=0;x<64;x++){let axis=i%2===0?y:x,along=i%2===0?x:y;if(axis>=30&&axis<34&&(i>=2||along>=8&&along<56))write(40+i,x,y,axis===30?12:11)}
 atlases.push({path:"assets/hoshino-terrain-art/v3/curbs-and-markings.png",...png(W,H,p,pal,[0,...Array(pal.length-1).fill(255)])});
 return atlases;
}
for(const a of produce(materials)){fs.mkdirSync(path.dirname(a.path),{recursive:true});fs.writeFileSync(a.path,Buffer.from(a.content,'base64'));console.log(a.path,a.bytes)}
