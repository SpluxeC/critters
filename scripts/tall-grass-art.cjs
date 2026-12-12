/* Original Hoshino tall grass: indexed-pixel art atlas authoring.
 * 32px tiles, 12 columns (idle, 3 pressure levels x 3 foot zones, 2 wind poses),
 * six rows (three variations, back/foreground). No background fill.
 * Exported pixel grids are the source for the published PNGs.
 */
const palettes={
 green:['#31563D','#416B40','#517F43','#65974B','#7FAB59','#A3C46E','#BED58B'],
 cold:['#385C58','#48756A','#578579','#6E9B8B','#88B1A0','#B2CFC0','#D4E5D9'],
 dry:['#645B35','#807344','#988B4C','#AC9E58','#C2B46B','#DAC689','#E8D6A1']
};
const W=32,H=32,COLS=12,ROWS=6;
function tile(variant,front,frame,biome='green'){
 const p=palettes[biome],a=Array.from({length:H},()=>Array(W).fill(null));
 const set=(x,y,c)=>{if(x>=0&&x<W&&y>=0&&y<H)a[y][x]=p[c];};
 function poly(points,color){
  const minY=Math.max(0,Math.floor(Math.min(...points.map(q=>q[1])))),maxY=Math.min(H-1,Math.ceil(Math.max(...points.map(q=>q[1]))));
  for(let y=minY;y<=maxY;y++)for(let x=0;x<W;x++){
   let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const [u,v]=points[i],[s,t]=points[j];if((v>y+.5)!==(t>y+.5)&&x+.5<(s-u)*(y+.5-v)/(t-v)+u)inside=!inside;}
   if(inside)set(x,y,color);
  }
 }
 // Art-directed overlapping rosettes; varying heights, arched blades and
 // staggered rooting across the whole tile, rather than upright bars.
 const layouts=[
  [[5,15,11],[17,13,12],[27,17,13],[10,22,15],[23,23,13],[4,30,12],[16,31,16],[28,29,12]],
  [[4,16,12],[13,14,11],[25,16,14],[6,23,14],[20,22,15],[3,30,11],[15,29,13],[27,31,16]],
  [[7,15,13],[19,14,12],[29,17,10],[11,23,14],[24,23,15],[4,29,13],[16,31,15],[29,30,13]]
 ];
 const groups=front?layouts[variant].slice(5):layouts[variant].slice(0,5);
 const foot=frame>=1&&frame<=9?[5,16,27][Math.floor((frame-1)/3)]:16;
 const pressure=frame>=1&&frame<=9?((frame-1)%3+1)/3:0;
 const wind=frame===10?-1:frame===11?1:0;
 for(let i=0;i<groups.length;i++){
  const [root,base,height]=groups[i];
  const rays=[[-7,.72,3,2],[-3,.92,3,3],[0,1,3,4],[4,.86,4,3],[8,.65,3,2]];
  // Uneven roots form a low scalloped mass, never a solid tile rectangle.
  poly([[root-6,base-2],[root-4,base-5],[root+2,base-5],[root+6,base-3],[root+5,base],[root-4,base+1]],0);
  for(let j=0;j<rays.length;j++){
   const [lean,mult,width,tone]=rays[j],rx=root+Math.round(lean*.17),h=Math.max(5,Math.round(height*mult*(1-pressure*.36)));
   const away=rx<foot?-1:1,shift=Math.round(pressure*away*(5+(j%2)));
   const tx=rx+lean+shift+wind*2,ty=base-h,mx=rx+Math.round((lean+shift+wind)*.40),my=base-Math.round(h*.56);
   const w=width, tip=[tx,ty];
   poly([[rx-w/2-1,base],[rx-w/2-1,base-3],[mx-w/2-1,my],[tx,ty-1],[mx+w/2+1,my],[rx+w/2+1,base-2],[rx+w/2,base]],0);
   poly([[rx-w/2,base-1],[mx-w/2,my],[...tip],[mx+w/2,my+1],[rx+w/2,base-1]],tone);
   poly([[rx-1,base-2],[mx-1,my+1],[...tip],[mx+1,my+2],[rx,base-3]],Math.min(5,tone+1));
   if(j%2===0)set(tx,ty,5);
  }
  set(root-2,base-1,1);set(root+2,base-2,2);
 }
 return a;
}
function atlas(biome){const a=Array.from({length:ROWS*H},()=>Array(COLS*W).fill(null));for(let row=0;row<ROWS;row++)for(let f=0;f<COLS;f++){const q=tile(row%3,row>=3,f,biome);for(let y=0;y<H;y++)for(let x=0;x<W;x++)a[row*H+y][f*W+x]=q[y][x];}return a;}
const api={tile,atlas,palettes,W,H,COLS,ROWS};if(typeof module==='object')module.exports=api;
