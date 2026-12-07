export function floorPng(name,kind,variant){
 const w=32,h=32,pixels=new Uint8Array(w*h);
 const palettes={ceramic:[["d9ded1","b5bfb4","f0f2e5","c8d0c5"],["d9d8c4","b8b5a4","f2ecda","c9c8b9"],["c8d6d3","9fb5b1","e2ebe3","b5c9c3"],["d6cbd0","b6a7af","e9dce1","c6b9c1"]],wood:[["b88d61","8b694b","d3aa7a","a87c56"],["a78058","74563e","c9a174","95734e"],["c49e70","987750","dfbc8b","b78c61"],["967554","6f563d","b99a71","a5865d"]],stone:[["a6aba1","777e76","c6cabc","959d91"],["999b94","70746f","bfc0b3","878d83"],["a7a897","7d8173","c5c6b1","929783"]],brick:[["a4a493","73796c","c4c4af","919886"]],moss:[["909783","656f60","b0b6a1","7e8d6e"]],grass:[["82a567","73945b","9db879","668854"]],flower:[["82a567","73945b","f5e9cf","668854","e0b75b"]],dirt:[["bca47d","a88e66","d2bd94","977e5d"]]};
 const colors=palettes[kind][variant%palettes[kind].length].map(v=>[0,2,4].map(i=>parseInt(v.slice(i,i+2),16)));
 const mod=(a,n)=>((a%n)+n)%n;
 const put=(x,y,c)=>pixels[mod(y,h)*w+mod(x,w)]=c;
 const rect=(x,y,a,b,c)=>{for(let j=y;j<y+b;j++)for(let i=x;i<x+a;i++)put(i,j,c);};
 let seed=variant+31;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 if(["ceramic","wood","stone","brick","moss"].includes(kind)){
  const bw=kind==="wood"?32:kind==="ceramic"?16:16,bh=kind==="wood"?8:kind==="brick"?8:16;
  for(let y=0;y<h;y+=bh){const offset=kind==="ceramic"?0:(y/bh%2)*bw/2;
   for(let x=offset;x<w+offset;x+=bw){
    rect(x,y,bw,bh,0);rect(x,y,bw,1,1);rect(x,y,1,bh,1);rect(x+1,y+1,bw-1,1,2);
    if(kind!=="ceramic"){rect(x+3,y+3,3+Math.floor(rand()*4),1,3);rect(x+2,y+bh-3,2,1,3);}
    if(kind==="moss"){rect(x+2,y+2,4,2,3);rect(x+4,y+4,2,2,3);}
   }
  }
 }else{
  for(let i=0;i<22;i++){const x=Math.floor(rand()*32),y=Math.floor(rand()*32);rect(x,y,1+Math.floor(rand()*3),1,i%2?1:3);}
  if(kind==="flower")for(const [x,y] of [[4,8],[20,24],[30,15]]){put(x,y,4);put(x-1,y,2);put(x+1,y,2);put(x,y-1,2);put(x,y+1,2);put(x,y+2,3);}
 }
 const be=n=>[(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255];function crc(a){let c=0xffffffff;for(const v of a){c^=v;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
 function chunk(type,data){const a=[...type].map(c=>c.charCodeAt(0)).concat(Array.from(data));return [...be(data.length),...a,...be(crc(a))];}
 const raw=[];for(let y=0;y<h;y++)raw.push(0,...pixels.slice(y*w,(y+1)*w));let a=1,b=0;for(const v of raw){a=(a+v)%65521;b=(b+a)%65521;}const l=raw.length,zz=[120,1,1,l&255,l>>>8,(~l)&255,((~l)>>>8)&255,...raw,...be((b<<16)|a)];
 const bytes=[137,80,78,71,13,10,26,10,...chunk("IHDR",[...be(w),...be(h),8,3,0,0,0]),...chunk("PLTE",colors.flat()),...chunk("IDAT",zz),...chunk("IEND",[])];
 const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";let out="";for(let i=0;i<bytes.length;i+=3){const n=(bytes[i]<<16)|((bytes[i+1]||0)<<8)|(bytes[i+2]||0);out+=alphabet[(n>>>18)&63]+alphabet[(n>>>12)&63]+(i+1<bytes.length?alphabet[(n>>>6)&63]:"=")+(i+2<bytes.length?alphabet[n&63]:"=");}return out;
}
export const floorSources=[["assets2/critter-center/critter-center-floor-tile-075.png","ceramic",0,115,116],["assets2/critter-center/critter-center-floor-tile-076.png","ceramic",1,108,116],["assets2/critter-center/critter-center-floor-tile-077.png","ceramic",2,108,116],["assets2/critter-center/critter-center-floor-tile-078.png","ceramic",3,105,116],["assets2/critter-center/critter-center-floor-tile-079.png","wood",0,99,116],["assets2/critter-center/critter-center-floor-tile-080.png","wood",1,104,116],["assets2/critter-center/critter-center-floor-tile-081.png","wood",2,111,116],["assets2/critter-center/critter-center-floor-tile-082.png","wood",3,109,108],["assets2/critter-shop/critter-shop-floor-tile-062.png","wood",4,119,96],["assets2/critter-shop/critter-shop-floor-tile-063.png","ceramic",4,108,99],["assets2/critter-shop/critter-shop-floor-tile-064.png","stone",0,106,99],["assets2/critter-shop/critter-shop-floor-tile-069.png","wood",5,119,86],["assets2/critter-shop/critter-shop-floor-tile-070.png","ceramic",5,108,86],["assets2/critter-shop/critter-shop-floor-tile-071.png","stone",1,106,86],["assets2/grass-gym/gym-floor-brick-01.png","brick",0,80,83],["assets2/grass-gym/gym-floor-dirt-01.png","dirt",0,88,91],["assets2/grass-gym/gym-floor-flower-01.png","flower",0,85,92],["assets2/grass-gym/gym-floor-grass-01.png","grass",0,92,92],["assets2/grass-gym/gym-floor-moss-stone-01.png","moss",0,85,88],["assets2/grass-gym/gym-floor-stone-01.png","stone",2,83,85],["assets2/grass-gym/gym-floor-wood-01.png","wood",6,83,86]];
