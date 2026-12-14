import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const game=read('game.js'),editor=read('map-editor.js');
const slice=(s,a,b)=>{const x=s.indexOf(a),y=s.indexOf(b,x);assert.ok(x>=0&&y>x);return s.slice(x,y);};
test('world-space water ripples continue across tile boundaries and remain clipped to water cells',()=>{
 const c=vm.createContext({});vm.runInContext(slice(game,'function hoshinoWaterRipples(','function drawHoshinoElevation('),c);
 const json=v=>JSON.stringify(v);
 assert.notEqual(json(c.hoshinoWaterRipples(0,0,0)),json(c.hoshinoWaterRipples(0,0,180)));
 assert.equal(json(c.hoshinoWaterRipples(0,0,0)),json(c.hoshinoWaterRipples(0,0,24*180)));
 assert.equal(json(c.hoshinoWaterRipples(-1,0,0,true)),json(c.hoshinoWaterRipples(-1,0,720,true)));
 for(let x=-3;x<=3;x++)for(let y=-3;y<=3;y++)for(let n=0;n<24;n++){
  const marks=c.hoshinoWaterRipples(x,y,n*180);
  for(const [a,b,w,h] of marks)assert.ok(a>=0&&b>=0&&w>0&&a+w<=32&&b+h<=32&&h===1);
  const cells=[...marks.map(([a,b,w])=>[x*32+a,y*32+b,w]),...c.hoshinoWaterRipples(x+1,y,n*180).map(([a,b,w])=>[(x+1)*32+a,y*32+b,w])];
  for(const [px,py,w] of cells)for(let j=0;j<w;j++){const row=(py-4)/12;const k=((px+j-((row%2+2)%2)*12-n)%24+24)%24;assert.ok(Number.isInteger(row)&&k<7);}
 }
 assert.match(game,/if\(hoshinoVisualKind\(hoshinoProjectedVisualTile\(hoshinoRuntime,sample\)\)==='water'\)\{\s*drawHoshinoWaterRipples\(/);
});
test('native lantern flicker alters only the light and respects reduced motion',()=>{
 const calls=[],ctx={fillRect:(...v)=>calls.push([ctx.fillStyle,...v])};
 const c=vm.createContext({ctx});vm.runInContext(slice(game,'function hoshinoPixelBox(','function drawHoshinoElevation('),c);
 const frames=[];for(let i=0;i<4;i++){calls.length=0;c.drawHoshinoProp('Stone lantern',0,0,i);frames.push(calls.slice());}
 for(const f of frames)assert.deepEqual(f.slice(0,-2),frames[0].slice(0,-2));
 assert.notDeepEqual(frames[0],frames[2]);assert.equal(c.hoshinoLanternFrame(1,2,0,true),0);assert.equal(c.hoshinoLanternFrame(1,2,1200,true),0);
 assert.notEqual(c.hoshinoLanternFrame(0,0,0),c.hoshinoLanternFrame(0,0,200));assert.notEqual(c.hoshinoLanternFrame(0,0,0),c.hoshinoLanternFrame(4,0,0));
});
test('editor categories follow actual motifs without changing legacy asset paths',()=>{
 const c=vm.createContext({});vm.runInContext(slice(editor,'const outdoorMotifOverrides=','const artItems='),c);
 for(const [file,motif] of [['outdoor-banner-2-137.png','lantern'],['outdoor-trough-1-140.png','well'],['outdoor-trough-3-233.png','planter'],['outdoor-trough-3-235.png','planter'],['outdoor-fence-gate-2-034.png','fence-gate'],['outdoor-banner-2-136.png','banner']])assert.equal(c.outdoorMotif('assets/outdoor-scenery/'+file),motif);
 assert.equal(c.outdoorCategory('assets/outdoor-scenery/outdoor-stone-wall-gate-2-042.png'),'Outdoor: stone wall gate');
 assert.match(editor,/category==='outdoor scenery'\?p\.art\.includes/);
});
