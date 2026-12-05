// Phase 10.6: authored height transitions; matches planner v1.8.4.
import {CollisionWorld} from './collision.mjs';
export const DIRS={N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]};
const opposite={N:'S',E:'W',S:'N',W:'E'};
export function heightOf(e){return e?.level??(e?.kind==='high'?1:0)}
export function heightTransition(a,b,d){
 const delta=heightOf(b)-heightOf(a),special=[a,b].filter(e=>['stairs','ledge'].includes(e?.kind));
 if(!delta)return {ok:true,action:'level',delta};
 const ledges=special.filter(e=>e.kind==='ledge');
 if(ledges.length){const ok=delta<0&&ledges.every(e=>e.direction===d);return {ok,action:ok?'ledge-drop':'ledge-direction',delta}}
 const ok=Math.abs(delta)===1&&special.some(e=>e.kind==='stairs'&&(e.level===undefined||e.direction===d||opposite[e.direction]===d));
 return {ok,action:ok?'stairs':Math.abs(delta)>1?'height-gap':'height-boundary',delta};
}
export class ElevationCollision extends CollisionWorld{
 elevation(id,x,y){const a=this.world.worldToAuthored(id,x,y);return a?this.world.sourceCell(id,a.x,a.y).elevation:undefined}
 inspect(id,x,y,state={}){const r=super.inspect(id,x,y,state);return {...r,height:heightOf(this.elevation(id,x,y))}}
 step(id,from,dx,dy,state={}){const r=super.step(id,from,dx,dy,state);if(!r.ok)return r;const d=dx===1?'E':dx===-1?'W':dy===1?'S':'N',t=heightTransition(this.elevation(id,from.x,from.y),this.elevation(id,r.position.x,r.position.y),d);if(!t.ok)return {...r,ok:false,mode:'blocked',reason:t.action,position:{...from},height:heightOf(this.elevation(id,from.x,from.y)),transition:t};return {...r,transition:t}}
 move(id,from,dx,dy,count=1,state={}){if(!Number.isInteger(count)||count<1||count>256)return {ok:false,reason:'invalid-step-count',position:from,moved:0,transitions:[]};let position=from,moved=0,r,transitions=[];for(let i=0;i<count;i++){r=this.step(id,position,dx,dy,state);position=r.position;if(!r.ok)break;moved++;if(r.transition?.delta)transitions.push({...r.transition,position:{...position}})}return {...r,position,moved,transitions}}
}
// Draw visual relief in the authored footprint; never change coordinates or terrain.
export function drawElevation(ctx,world,id,x,y,zoom,width,height){
 const d=world.dimensions(id);if(!d)return;const s=d.scale,cell=(ax,ay)=>ax<0||ay<0||ax>=d.w/s||ay>=d.h/s?null:world.sourceCell(id,ax,ay),size=s*zoom;
 const a0=Math.max(0,Math.floor(x/s)),b0=Math.max(0,Math.floor(y/s)),a1=Math.min(d.w/s,Math.ceil((x+width/zoom)/s)),b1=Math.min(d.h/s,Math.ceil((y+height/zoom)/s));
 ctx.save();ctx.imageSmoothingEnabled=false;
 for(let ay=b0;ay<b1;ay++)for(let ax=a0;ax<a1;ax++){const c=cell(ax,ay),e=c.elevation,l=heightOf(e),left=(ax*s-x)*zoom,top=(ay*s-y)*zoom;if(l){ctx.fillStyle='rgba(250,244,208,'+Math.min(.14,l*.018)+')';ctx.fillRect(left,top,size,size)}
  if(!e)continue;
  for(const [dir,[dx,dy]] of Object.entries(DIRS)){const n=cell(ax+dx,ay+dy);if(!n)continue;const gap=l-heightOf(n.elevation);if(gap<=0)continue;if(heightTransition(e,n.elevation,dir).ok&&e.kind!=='cliff'&&n.elevation?.kind!=='cliff')continue;const t=Math.min(size*.26,Math.max(1,zoom*gap*.35));ctx.fillStyle=dir==='N'||dir==='W'?'rgba(255,242,195,.38)':'rgba(38,30,29,.58)';if(dir==='N')ctx.fillRect(left,top,size,t);if(dir==='S')ctx.fillRect(left,top+size-t,size,t);if(dir==='W')ctx.fillRect(left,top,t,size);if(dir==='E')ctx.fillRect(left+size-t,top,t,size)}
  if(e.kind==='cliff'){ctx.fillStyle='rgba(63,53,47,.34)';ctx.fillRect(left,top,size,size);const t=Math.max(1,size*.07);ctx.fillStyle='rgba(222,202,163,.65)';ctx.fillRect(left,top,size,t);ctx.fillStyle='rgba(34,27,25,.65)';ctx.fillRect(left,top+size-t,size,t)}
  if((e.kind==='stairs'||e.kind==='ledge')&&size>=4){const cx=left+size/2,cy=top+size/2,[dx,dy]=DIRS[e.direction]||DIRS.N,len=size*.34;ctx.save();ctx.translate(cx,cy);ctx.rotate(Math.atan2(dy,dx)+Math.PI/2);ctx.strokeStyle=e.kind==='stairs'?'#f7df9b':'#f5a775';ctx.lineWidth=Math.max(1,Math.min(3,size*.055));if(e.kind==='stairs'){for(let i=-2;i<=2;i++){const yy=i*len/3;ctx.beginPath();ctx.moveTo(-len*.72,yy);ctx.lineTo(len*.72,yy);ctx.stroke()}}ctx.beginPath();ctx.moveTo(-len*.55,-len*.35);ctx.lineTo(0,-len);ctx.lineTo(len*.55,-len*.35);ctx.stroke();ctx.restore()}
 }
 ctx.restore();
}
