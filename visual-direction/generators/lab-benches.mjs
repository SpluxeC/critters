export function labBenchPng(kind,id,w,h){
 const pal=["000000","394e51","62787a","99aeaa","cad6c8","e2e6d4","b6a273","d4b96c","396c80","65a9b6","a9dbd4","b65b55","d68e54","8d709d","76a05c","e2c45b","f4edda","705c4b","537a91","9cb6bc"].map(v=>[0,2,4].map(i=>parseInt(v.slice(i,i+2),16)));
 const p=new Uint8Array(w*h);const r=(x,y,a,b,c)=>{for(let j=Math.max(0,y);j<Math.min(h,y+b);j++)for(let i=Math.max(0,x);i<Math.min(w,x+a);i++)p[j*w+i]=c;};
 const mid=Math.floor(w/2),wide=w>=52,compact=w>=36&&!wide,side=kind==="computer"&&(id===147||id===149);
 const flask=(x,y,c)=>{r(x+2,y,4,2,1);r(x+3,y+2,2,4,10);r(x+2,y+5,4,2,4);r(x+1,y+7,6,2,4);r(x,y+9,8,5,1);r(x+1,y+10,6,3,c);r(x+1,y+8,1,4,10);};
 const rack=(x,y,n,c)=>{r(x,y+11,n*4+2,3,1);r(x+1,y+11,n*4,1,6);for(let j=0;j<n;j++){const a=x+2+j*4;r(a,y,3,2,1);r(a,y+2,3,9,4);r(a+1,y+5,1,5,(j%2?9:c));}r(x,y+6,n*4+2,2,3);};
 const paper=(x,y)=>{r(x,y,10,7,1);r(x+1,y+1,8,5,16);r(x+2,y+2,6,1,3);r(x+2,y+4,4,1,3);};
 const monitor=(x,y,a,b)=>{r(x,y,a,b,1);r(x+1,y+1,a-2,b-2,3);r(x+2,y+2,a-4,b-4,8);r(x+3,y+3,a-6,1,9);for(let yy=y+5;yy<y+b-3;yy+=4)r(x+4,yy,Math.max(2,a-9-(yy+id)%5),1,10);r(x+Math.floor(a/2)-1,y+b,3,4,1);r(x+Math.floor(a/2)-4,y+b+3,9,2,2);};
 // Every asset retains a common counter lip and lower contact line.
 r(2,27,w-4,33,1);r(4,29,w-8,29,3);r(4,36,w-8,19,2);
 if(wide||compact){const x=wide?Math.floor(w*.62):mid;r(5,37,x-6,17,4);r(x+1,37,w-x-6,17,3);r(x,37,1,17,1);for(let yy=39;yy<53;yy+=5){r(6,yy,x-8,1,2);r(8,yy+1,4,1,1);}r(x+4,44,4,2,1);}
 else{r(5,37,w-10,17,3);r(5,42,w-10,1,1);r(5,48,w-10,1,1);for(const yy of [39,45,51])r(mid-2,yy,4,1,1);}
 r(3,56,w-6,3,2);r(4,59,5,3,1);r(w-9,59,5,3,1);
 r(1,26,w-2,7,1);r(2,26,w-4,4,4);r(3,27,w-6,1,5);r(2,30,w-4,2,2);
 if(kind==="chemistry"&&[2,8].includes(id)){for(let x=3;x<w-3;x++)r(x,33,1,2,(Math.floor(x/3)%2===0)?15:1);}
 if(kind==="computer"){
  if(wide){monitor(7,6,24,15);paper(w-18,18);r(9,23,21,2,2);r(w-8,21,4,5,12);}
  else if(side){const x=id===147?5:w-15;monitor(x,3,10,18);r(id===147?w-9:4,19,5,7,13);r(id===147?w-9:4,19,5,2,5);}
  else{monitor(mid-9,7,18,14);r(mid-7,23,14,2,1);r(w-8,20,4,6,id===148?9:12);}
  // A separate stool is deliberately not baked into the workstation.
 }else if(kind==="chemistry"){
  const colors={1:9,2:12,3:9,4:11,5:11,6:13,7:12,8:15,9:13,10:9,11:9,12:14};
  const c=colors[id];
  if(wide){flask(7,12,c);flask(20,12,id===4?9:12);rack(mid+1,12,4,14);paper(w-15,19);}
  else if(id===11){rack(4,8,3,9);paper(mid-5,18);}
  else if(id===12){rack(mid-7,10,3,14);}
  else if([7,9].includes(id)){flask(id===7?5:9,12,c);flask(w-13,12,id===7?9:14);}
  else{flask(id===10?mid-4:4,12,c);if([3,5,8,10].includes(id))rack(w-13,id===10?5:10,2,14);else{r(w-8,21,4,5,4);r(w-8,21,4,1,1);}}
 }else{
  if(id===137||id===140){flask(5,12,id===137?9:11);rack(17,10,3,14);paper(w-16,18);if(id===140)flask(w-28,12,9);}
  else if(id===145){rack(4,8,3,14);paper(mid-5,18);}
  else if(id===139||id===142){flask(3,12,id===139?11:9);flask(w-11,12,id===139?14:8);}
  else{flask(id===144?w-11:3,12,id===141||id===143?11:9);rack(id===144?3:w-13,id===143?5:10,2,14);if(id===138)r(mid-2,20,3,5,12);}
 }
 const be=n=>[(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255];function crc(a){let c=0xffffffff;for(const v of a){c^=v;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
 function chunk(type,data){const a=[...type].map(c=>c.charCodeAt(0)).concat(Array.from(data));return [...be(data.length),...a,...be(crc(a))];}
 const raw=[];for(let y=0;y<h;y++)raw.push(0,...p.slice(y*w,(y+1)*w));let a=1,b=0;for(const v of raw){a=(a+v)%65521;b=(b+a)%65521;}const l=raw.length,zz=[120,1,1,l&255,l>>>8,(~l)&255,((~l)>>>8)&255,...raw,...be((b<<16)|a)];
 const bytes=[137,80,78,71,13,10,26,10,...chunk("IHDR",[...be(w),...be(h),8,3,0,0,0]),...chunk("PLTE",pal.flat()),...chunk("tRNS",[0]),...chunk("IDAT",zz),...chunk("IEND",[])];
 const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";let out="";for(let i=0;i<bytes.length;i+=3){const n=(bytes[i]<<16)|((bytes[i+1]||0)<<8)|(bytes[i+2]||0);out+=alphabet[(n>>>18)&63]+alphabet[(n>>>12)&63]+(i+1<bytes.length?alphabet[(n>>>6)&63]:"=")+(i+2<bytes.length?alphabet[n&63]:"=");}return out;
}
export const labBenchSources=[["assets2/laboratory/lab-chemistry-bench-001.png","chemistry",1,216,137,100,64],["assets2/laboratory/lab-chemistry-bench-002.png","chemistry",2,76,144,32,64],["assets2/laboratory/lab-chemistry-bench-003.png","chemistry",3,71,146,32,64],["assets2/laboratory/lab-chemistry-bench-004.png","chemistry",4,215,136,100,64],["assets2/laboratory/lab-chemistry-bench-005.png","chemistry",5,63,144,28,64],["assets2/laboratory/lab-chemistry-bench-006.png","chemistry",6,65,144,28,64],["assets2/laboratory/lab-chemistry-bench-007.png","chemistry",7,106,135,52,64],["assets2/laboratory/lab-chemistry-bench-008.png","chemistry",8,70,143,32,64],["assets2/laboratory/lab-chemistry-bench-009.png","chemistry",9,102,135,48,64],["assets2/laboratory/lab-chemistry-bench-010.png","chemistry",10,67,135,32,64],["assets2/laboratory/lab-chemistry-bench-011.png","chemistry",11,69,136,32,64],["assets2/laboratory/lab-chemistry-bench-012.png","chemistry",12,65,134,32,64],["assets2/laboratory/lab-research-bench-137.png","research",137,129,124,68,64],["assets2/laboratory/lab-research-bench-138.png","research",138,63,141,28,64],["assets2/laboratory/lab-research-bench-139.png","research",139,63,141,28,64],["assets2/laboratory/lab-research-bench-140.png","research",140,122,125,64,64],["assets2/laboratory/lab-research-bench-141.png","research",141,62,141,28,64],["assets2/laboratory/lab-research-bench-142.png","research",142,63,140,28,64],["assets2/laboratory/lab-research-bench-143.png","research",143,62,131,32,64],["assets2/laboratory/lab-research-bench-144.png","research",144,61,137,28,64],["assets2/laboratory/lab-research-bench-145.png","research",145,61,137,28,64],["assets2/laboratory/lab-computer-workstation-146.png","computer",146,138,120,72,64],["assets2/laboratory/lab-computer-workstation-147.png","computer",147,57,136,28,64],["assets2/laboratory/lab-computer-workstation-148.png","computer",148,74,144,32,64],["assets2/laboratory/lab-computer-workstation-149.png","computer",149,62,153,24,64],["assets2/laboratory/lab-computer-workstation-150.png","computer",150,73,143,32,64]];
