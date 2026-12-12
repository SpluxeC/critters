/* Animate only selected regions of the original title art. Coordinates are
   source-image pixels, not viewport pixels; the logo and starters never move. */
(() => {
  'use strict';
  const title=document.getElementById('title');
  const stage=title?.querySelector('.title-stage');
  const img=stage?.querySelector('.title-art img');
  const canvas=stage?.querySelector('.title-motion');
  if(!img||!canvas)return;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  // [x,y,width,height,kind,maximum movement,phase]
  // Feathered regions leave the lettering, figures, fences and architecture intact.
  const regions={
    portrait:[
      [0,0,510,165,'tree',5,0],[0,352,192,175,'tree',5,1.7],
      [0,522,184,168,'tree',4,2.2],[720,714,132,155,'tree',3,1.1],
      [552,8,300,153,'cloud',12,0.8],[550,345,302,142,'cloud',11,2.1],
      [205,352,335,132,'cloud',8,3.6],
      [12,1255,186,73,'grass',3,0.6],[205,1250,300,110,'grass',4,1.4],
      [170,1412,355,130,'grass',5,2.5],[0,1420,156,155,'grass',5,0.1],
      [254,1570,340,132,'grass',4,3.3],[704,1480,148,185,'grass',5,1.9],
      [300,1738,215,108,'grass',4,4.0],[561,1695,291,151,'grass',5,0.4]
    ],
    landscape:[
      [0,0,620,109,'tree',5,0],[0,131,125,176,'tree',4,1.8],
      [0,296,230,78,'tree',4,2.1],[1517,322,155,165,'tree',4,1.2],
      [865,0,620,141,'cloud',14,0.8],[1350,42,322,109,'cloud',12,2.1],
      [955,143,320,77,'cloud',8,3.6],
      [22,694,240,91,'grass',4,0.1],[315,690,355,95,'grass',4,1.3],
      [710,690,390,110,'grass',4,2.5],[1080,557,400,65,'grass',3,3.4],
      [330,800,450,141,'grass',5,0.8],[810,825,460,116,'grass',4,1.9],
      [1390,810,282,131,'grass',5,3.3]
    ]
  };
  let patches=[],source='',layout=null,frame=0,last=-Infinity,epoch=null;
  const makeSurface=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
  function makePatch(spec){
    const [x,y,w,h,kind,amount,phase]=spec;
    const surface=makeSurface(w,h),mask=makeSurface(w,h),m=mask.getContext('2d'),p=surface.getContext('2d');
    if(!m||!p)return null;
    const feather=Math.min(kind==='cloud'?28:22,w/4,h/4);
    // At a physical image edge, no adjacent static patch exists, so no fade is needed there.
    const fadeX=m.createLinearGradient(0,0,w,0);
    fadeX.addColorStop(0,x===0?'#fff':'#fff0');fadeX.addColorStop(feather/w,'#fff');
    fadeX.addColorStop(1-feather/w,'#fff');fadeX.addColorStop(1,x+w>=img.naturalWidth?'#fff':'#fff0');
    m.fillStyle=fadeX;m.fillRect(0,0,w,h);
    m.globalCompositeOperation='destination-in';
    const fadeY=m.createLinearGradient(0,0,0,h);
    fadeY.addColorStop(0,y===0?'#fff':'#fff0');fadeY.addColorStop(feather/h,'#fff');
    fadeY.addColorStop(1-feather/h,'#fff');fadeY.addColorStop(1,y+h>=img.naturalHeight?'#fff':'#fff0');
    m.fillStyle=fadeY;m.fillRect(0,0,w,h);
    return {x,y,w,h,kind,amount,phase,surface,mask,p};
  }
  function resize(){
    if(!img.complete||!img.naturalWidth)return false;
    const box=stage.getBoundingClientRect();
    if(!box.width||!box.height)return false;
    const landscape=img.naturalWidth>img.naturalHeight,src=img.currentSrc;
    if(src!==source){
      source=src;
      patches=regions[landscape?'landscape':'portrait'].map(makePatch).filter(Boolean);
    }
    // Match CSS object-fit:cover and the responsive object-position exactly.
    const scale=Math.max(box.width/img.naturalWidth,box.height/img.naturalHeight);
    const x=(box.width-img.naturalWidth*scale)*.5;
    const y=(box.height-img.naturalHeight*scale)*(landscape?.35:.28);
    const dpr=Math.min(devicePixelRatio||1,1.5);
    const cw=Math.max(1,Math.round(box.width*dpr)),ch=Math.max(1,Math.round(box.height*dpr));
    if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
    layout={x,y,scale,dx:cw/box.width,dy:ch/box.height};
    return true;
  }
  function paintPatch(patch,t){
    const {x,y,w,h,kind,amount,phase,surface,mask,p}=patch;
    const period=kind==='cloud'?32:kind==='tree'?5.8:4.2;
    const wave=Math.sin(t*2*Math.PI/period+phase);
    const gust=kind==='cloud'?wave:wave*.72+Math.sin(t*1.57+phase*1.2)*.28;
    p.globalCompositeOperation='source-over';p.clearRect(0,0,w,h);p.imageSmoothingEnabled=false;
    const step=kind==='cloud'?h:6;
    for(let row=0;row<h;row+=step){
      const height=Math.min(step,h-row);
      const bend=kind==='cloud'?1:Math.pow(1-(row+height*.5)/h,1.2);
      const offset=Math.round(amount*gust*bend);
      const sx=Math.max(0,Math.min(img.naturalWidth-w,x-offset));
      p.drawImage(img,sx,y+row,w,height,0,row,w,height);
    }
    p.globalCompositeOperation='destination-in';p.drawImage(mask,0,0);
    p.globalCompositeOperation='source-over';
    ctx.drawImage(surface,x,y);
  }
  function active(){return title.classList.contains('show')&&!document.hidden&&!reduced.matches;}
  function draw(now){
    frame=0;
    if(!active())return;
    if(!layout&&!resize())return;
    if(epoch===null)epoch=now;
    if(now-last>=1000/24){
      last=now;
      const {x,y,scale,dx,dy}=layout;
      ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.setTransform(scale*dx,0,0,scale*dy,x*dx,y*dy);
      ctx.imageSmoothingEnabled=true;
      for(const patch of patches)paintPatch(patch,(now-epoch)/1000);
    }
    frame=requestAnimationFrame(draw);
  }
  function refresh(){
    if(!active()){
      if(frame)cancelAnimationFrame(frame);frame=0;epoch=null;last=-Infinity;
      ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
      return;
    }
    if(resize()&&!frame)frame=requestAnimationFrame(draw);
  }
  new MutationObserver(refresh).observe(title,{attributes:true,attributeFilter:['class']});
  if(typeof ResizeObserver==='function')new ResizeObserver(refresh).observe(stage);
  else window.addEventListener('resize',refresh);
  img.addEventListener('load',refresh);
  document.addEventListener('visibilitychange',refresh);
  if(reduced.addEventListener)reduced.addEventListener('change',refresh);else reduced.addListener(refresh);
  refresh();
})();
