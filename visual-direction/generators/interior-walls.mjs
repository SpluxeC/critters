export function wallPng(name,w,h){
 const num=Number(name.match(/-(\d+)\.png$/)?.[1]||0),lab=/narrow|wide|hazard/.test(name),haz=name.includes("hazard"),short=name.includes("short"),windowed=/wall-[34]\.png$/.test(name);
 const tones=[["e2d8b8","cec09f","b5a180"],["d6dfcc","bdcbb5","9fae98"],["e0d4bb","c8bba0","b3a28a"],["d4d9d0","bfc8c0","a0afa9"],["e4d9c7","cbbba4","b2a18a"],["e2d8b8","cec09f","b5a180"],["d6dfcc","bdcbb5","9fae98"],["d9c8b5","c4ae97","ab947e"]];
 const base=lab?["cbd7d2","a9bbb7","8fa39e"]:tones[(num+7)%8],pal=[...base,"5d5143","806849","a58a62","d2b489","f1e4cb","537a80","89b5b9","bed9cf","48565a","e1b64e","3c4545","9a784f","a5b2a9"].map(v=>[0,2,4].map(i=>parseInt(v.slice(i,i+2),16)));
 const pixels=new Uint8Array(w*h);function rect(x,y,a,b,c){for(let j=Math.max(0,y);j<Math.min(h,y+b);j++)for(let i=Math.max(0,x);i<Math.min(w,x+a);i++)pixels[j*w+i]=c;}
 rect(0,0,w,h,0);rect(0,0,w,2,3);rect(0,2,w,2,7);rect(0,4,w,2,1);
 for(let y=12;y<h-18;y+=16){rect(0,y,w,1,1);for(let x=(y/16|0)%2?8:0;x<w;x+=16){rect(x,y+3,2,1,2);}}
 if(windowed){const x=(w-40)/2,y=18;rect(x-2,y-2,44,44,3);rect(x,y,40,40,5);rect(x+4,y+4,32,30,8);rect(x+6,y+6,28,12,9);rect(x+6,y+20,28,12,10);rect(x+18,y+4,4,30,5);rect(x+4,y+17,32,3,5);rect(x-4,y+40,48,4,6);}
 if(haz){rect(0,h-32,w,12,13);for(let y=0;y<12;y++)for(let x=0;x<w;x++)if(((x+y)%16)<8)rect(x,h-32+y,1,1,12);}
 const z=h-16;rect(0,z,w,2,3);rect(0,z+2,w,2,lab?15:6);rect(0,z+4,w,8,lab?11:4);rect(0,z+12,w,2,lab?15:5);rect(0,z+14,w,2,3);
 if(short)rect(0,z-2,w,2,num===1?7:2);
 const be=n=>[(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255];function crc(a){let c=0xffffffff;for(const v of a){c^=v;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
 function chunk(type,data){const a=[...type].map(c=>c.charCodeAt(0)).concat(Array.from(data));return [...be(data.length),...a,...be(crc(a))];}
 const raw=[];for(let y=0;y<h;y++)raw.push(0,...pixels.slice(y*w,(y+1)*w));let a=1,b=0;for(const v of raw){a=(a+v)%65521;b=(b+a)%65521;}const l=raw.length,zz=[120,1,1,l&255,l>>>8,(~l)&255,((~l)>>>8)&255,...raw,...be((b<<16)|a)];
 const bytes=[137,80,78,71,13,10,26,10,...chunk("IHDR",[...be(w),...be(h),8,3,0,0,0]),...chunk("PLTE",pal.flat()),...chunk("IDAT",zz),...chunk("IEND",[])];
 const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";let out="";for(let i=0;i<bytes.length;i+=3){const n=(bytes[i]<<16)|((bytes[i+1]||0)<<8)|(bytes[i+2]||0);out+=alphabet[(n>>>18)&63]+alphabet[(n>>>12)&63]+(i+1<bytes.length?alphabet[(n>>>6)&63]:"=")+(i+2<bytes.length?alphabet[n&63]:"=");}return out;
}
export const wallSources=[["assets/wall-1.png",96,128],["assets/wall-2.png",96,128],["assets/wall-3.png",96,128],["assets/wall-4.png",96,128],["assets/wall-5.png",96,128],["assets/wall-6.png",128,96],["assets/wall-7.png",128,96],["assets/wall-8.png",128,96],["assets/wall-narrow.png",64,96],["assets/wall-short-1.png",96,64],["assets/wall-short-2.png",96,64],["assets/wall-wide.png",96,96],["assets/hazard-wall.png",96,96]];
