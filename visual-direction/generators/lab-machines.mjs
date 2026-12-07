export function labMachinePng(kind,id,w,h){
 const pal=["000000","374b50","62797d","98adab","c7d7cf","edf0e3","355e70","528c9e","88c1ca","b8ddd4","597d60","92b67c","b45e56","d7b86a","b5a394","796b80","e1d9ba","426474"].map(v=>[0,2,4].map(i=>parseInt(v.slice(i,i+2),16)));
 const p=new Uint8Array(w*h),m=Math.floor(w/2);const r=(x,y,a,b,c)=>{for(let j=Math.max(1,y);j<Math.min(h-1,y+b);j++)for(let i=Math.max(1,x);i<Math.min(w-1,x+a);i++)p[j*w+i]=c;};
 const box=(x,y,a,b)=>{r(x,y,a,b,1);r(x+1,y+1,a-2,b-2,2);r(x+2,y+2,a-4,2,4);r(x+2,y+4,a-4,b-6,3);};
 const screen=(x,y,a,b)=>{r(x,y,a,b,1);r(x+1,y+1,a-2,b-2,6);r(x+2,y+2,a-4,1,8);let py=y+Math.floor(b/2);for(let xx=x+2;xx<x+a-2;xx++){const yy=y+Math.floor(b/2)+[0,0,-2,3,-3,1,0][(xx-x+id)%7];r(xx,Math.min(yy,py),1,Math.abs(yy-py)+1,9);py=yy;}};
 const scope=(x,y,a,b,dir)=>{r(x,y+b-4,a,4,1);r(x+2,y+b-5,a-4,2,4);const cx=x+Math.floor(a/2),dx=dir===0?0:dir*3;r(cx-5,y+7,10,2,4);r(cx-6,y+10,3,b-16,2);r(cx+3,y+9,3,b-15,1);r(cx-4,y+2,8,9,2);r(cx-2+dx,y,5,3,1);r(cx-1+dx,y+3,3,6,5);r(cx-5,y+16,10,3,1);r(cx-3,y+17,6,1,8);r(cx+3,y+11,4,4,3);};
 const feet=()=>{r(4,60,4,2,1);r(w-8,60,4,2,1);};
 if(kind==="medical-bed"){
  const horizontal=id===162,reverse=[165,166].includes(id),monitor=[161,162,166].includes(id);
  const x=monitor&&!horizontal?12:3,y=horizontal?20:5,bw=horizontal?w-16:w-x-3,bh=horizontal?28:52;
  r(x,y,bw,bh,1);r(x+2,y+2,bw-4,bh-4,3);r(x+3,y+3,bw-6,bh-6,5);
  if(horizontal){r(x+4,y+5,9,bh-10,4);r(x+15,y+4,bw-19,bh-8,7);r(x+16,y+5,bw-21,2,8);r(x+2,y+bh-4,bw-4,2,2);}
  else{const py=reverse?y+bh-14:y+5;r(x+4,py,bw-8,9,4);const by=reverse?y+4:y+17,bb=bh-21;r(x+3,by,bw-6,bb,7);r(x+4,by+1,bw-8,2,8);r(x+4,by+bb-3,bw-8,2,17);r(x,y+14,2,bh-28,4);r(x+bw-2,y+14,2,bh-28,2);}
  if(monitor){const mx=horizontal?w-15:2,my=horizontal?5:12;screen(mx,my,12,12);r(mx+5,my+12,2,18,2);r(mx+2,my+29,8,3,1);}
  r(x+2,y+bh,4,3,1);r(x+bw-6,y+bh,4,3,1);
 }else if(kind==="microscope"){scope(4,10,w-8,48,id===16?-1:id===18?1:0);}
 else if(kind==="medical-monitor"){screen(3,7,w-6,24);r(m-2,31,4,25,2);r(4,56,w-8,4,1);r(5,56,w-10,1,4);feet();}
 else if(kind==="microscope-table"){box(3,30,w-6,30);r(2,29,w-4,4,4);r(3,30,w-6,1,5);scope(5,6,Math.min(18,w-10),23,id===158?1:-1);if(id!==160){r(w-13,22,8,6,1);r(w-12,23,6,4,16);r(w-11,24,4,1,3);}else{r(w-12,23,7,5,4);}r(m-2,44,4,2,1);feet();}
 else{
  box(3,20,w-6,40);r(2,19,w-4,4,4);r(3,20,w-6,1,5);
  if(kind==="centrifuge"){const opened=id!==186;box(4,12,w-8,19);r(6,14,w-12,10,6);r(8,16,w-16,6,8);r(m-3,17,6,4,1);if(opened){const y=id===185?4:6;box(5,y,w-10,10);r(7,y+3,w-14,4,3);r(m-3,14,6,2,4);}else{r(5,9,w-10,8,3);r(6,10,w-12,2,4);}
   screen(6,36,Math.floor((w-14)/2),9);screen(m+1,36,w-m-7,9);
  }else if(kind==="scanner"){r(5,9,w-10,11,1);r(7,10,w-14,8,8);r(9,12,w-18,4,9);r(m-3,13,6,2,5);screen(6,34,w-12,12);}
  else if(kind==="analysis"){screen(7,5,Math.floor(w*.48),16);box(Math.floor(w*.62),7,Math.floor(w*.29),14);r(Math.floor(w*.65),11,6,5,8);for(let x=8;x<w-8;x+=8)r(x,36,5,5,x%3?8:13);}
  else{box(5,id===85?3:6,w-10,id===85?22:18);screen(7,id===85?6:9,w-14,12);for(let x=6;x<w-6;x+=5)r(x,34,3,3,(x+id)%3?8:13);r(m-3,45,6,2,1);}
  r(5,55,w-10,2,2);feet();
 }
 const be=n=>[(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255];function crc(a){let c=0xffffffff;for(const v of a){c^=v;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
 function chunk(type,data){const a=[...type].map(c=>c.charCodeAt(0)).concat(Array.from(data));return [...be(data.length),...a,...be(crc(a))];}
 const raw=[];for(let y=0;y<h;y++)raw.push(0,...p.slice(y*w,(y+1)*w));let a=1,b=0;for(const v of raw){a=(a+v)%65521;b=(b+a)%65521;}const l=raw.length,zz=[120,1,1,l&255,l>>>8,(~l)&255,((~l)>>>8)&255,...raw,...be((b<<16)|a)];
 const bytes=[137,80,78,71,13,10,26,10,...chunk("IHDR",[...be(w),...be(h),8,3,0,0,0]),...chunk("PLTE",pal.flat()),...chunk("tRNS",[0]),...chunk("IDAT",zz),...chunk("IEND",[])];
 const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";let out="";for(let i=0;i<bytes.length;i+=3){const n=(bytes[i]<<16)|((bytes[i+1]||0)<<8)|(bytes[i+2]||0);out+=alphabet[(n>>>18)&63]+alphabet[(n>>>12)&63]+(i+1<bytes.length?alphabet[(n>>>6)&63]:"=")+(i+2<bytes.length?alphabet[n&63]:"=");}return out;
}
export const labMachineSources=[["assets2/laboratory/lab-analysis-machine-188.png","analysis",188,146,115,80,64],["assets2/laboratory/lab-calibration-machine-085.png","calibration",85,76,121,40,64],["assets2/laboratory/lab-calibration-machine-086.png","calibration",86,78,125,40,64],["assets2/laboratory/lab-centrifuge-185.png","centrifuge",185,71,122,36,64],["assets2/laboratory/lab-centrifuge-186.png","centrifuge",186,72,116,40,64],["assets2/laboratory/lab-centrifuge-187.png","centrifuge",187,57,125,28,64],["assets2/laboratory/lab-medical-bed-161.png","medical-bed",161,97,155,40,64],["assets2/laboratory/lab-medical-bed-162.png","medical-bed",162,137,113,76,64],["assets2/laboratory/lab-medical-bed-163.png","medical-bed",163,66,132,32,64],["assets2/laboratory/lab-medical-bed-165.png","medical-bed",165,74,130,36,64],["assets2/laboratory/lab-medical-bed-166.png","medical-bed",166,95,136,44,64],["assets2/laboratory/lab-medical-monitor-164.png","medical-monitor",164,44,81,36,64],["assets2/laboratory/lab-microscope-016.png","microscope",16,52,69,48,64],["assets2/laboratory/lab-microscope-017.png","microscope",17,50,70,44,64],["assets2/laboratory/lab-microscope-018.png","microscope",18,50,70,44,64],["assets2/laboratory/lab-microscope-table-157.png","microscope-table",157,82,138,40,64],["assets2/laboratory/lab-microscope-table-158.png","microscope-table",158,83,119,44,64],["assets2/laboratory/lab-microscope-table-159.png","microscope-table",159,71,135,32,64],["assets2/laboratory/lab-microscope-table-160.png","microscope-table",160,78,108,48,64],["assets2/laboratory/lab-scanner-platform-084.png","scanner",84,85,127,44,64]];
