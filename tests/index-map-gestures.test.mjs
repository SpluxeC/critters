import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const game=readFileSync(new URL('../game.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const source=game.slice(game.indexOf('function atlasZoomAnchor('),game.indexOf('function hoshinoFastTravelTarget('));
function fixture(){
 const handlers={},label={},locate={},board={style:{},querySelector:()=>null,get offsetWidth(){return parseFloat(this.style.width)||200},get offsetHeight(){return parseFloat(this.style.height)||200}};
 let left=0,top=0;
 const scroll={clientWidth:200,clientHeight:200,clientLeft:0,clientTop:0,get scrollLeft(){return left},set scrollLeft(n){left=Math.max(0,Math.min(n,board.offsetWidth-200))},get scrollTop(){return top},set scrollTop(n){top=Math.max(0,Math.min(n,board.offsetHeight-200))},getBoundingClientRect:()=>({left:0,top:0}),addEventListener:(type,fn)=>(handlers[type]||=[]).push(fn),setPointerCapture(){},hasPointerCapture:()=>false};
 const elements={regionMapScroll:scroll,regionMapBoard:board,regionAtlasCanvas:{},atlasScale:label,atlasLocate:locate};
 const ctx=vm.createContext({$:id=>elements[id],atlasBounds:()=>({w:200,h:200}),atlasPlayerPoint:()=>({x:50,y:50}),atlasDraw(){},hoshinoActive:()=>true,atlasZoom:0,mapTravelSelection:null});
 vm.runInContext(source+'atlasMount(null)',ctx);
 const event=(type,id,x,y,extra={})=>{const e={type,pointerId:id,pointerType:'touch',clientX:x,clientY:y,button:0,cancelable:true,detail:1,preventDefault(){this.prevented=true},stopImmediatePropagation(){this.stopped=true},target:{closest:()=>null},...extra};for(const fn of handlers[type]){fn(e);if(e.stopped)break;}return e};
 return {ctx,board,scroll,label,locate,event};
}
test('pinch zoom preserves midpoint, clamps to map limits and returns to fit',()=>{
 const f=fixture();assert.equal(f.ctx.atlasZoom,0);
 f.event('pointerdown',1,75,100);f.event('pointerdown',2,125,100);
 f.event('pointermove',1,50,100);f.event('pointermove',2,150,100);
 assert.ok(Math.abs(f.board.offsetWidth-400)<.01);
 assert.ok(Math.abs(f.scroll.scrollLeft-100)<.01);assert.ok(Math.abs(f.scroll.scrollTop-100)<.01);
 f.event('pointermove',1,99,100);f.event('pointermove',2,101,100);
 assert.equal(f.board.offsetWidth,200);assert.equal(f.ctx.atlasZoom,0);
 f.event('pointerup',1,99,100);f.event('pointerup',2,101,100);
 assert.ok(f.event('click',1,100,100).stopped);
});
test('drag suppresses marker clicks but fresh taps and keyboard clicks work',()=>{
 const f=fixture();f.event('wheel',1,100,100,{deltaY:-Math.log(3)/.0025,deltaMode:0});assert.ok(Math.abs(f.board.offsetWidth-600)<.001);
 const x=f.scroll.scrollLeft,y=f.scroll.scrollTop;
 f.event('pointerdown',1,100,100);f.event('pointermove',1,70,65);f.event('pointerup',1,70,65);
 assert.equal(f.scroll.scrollLeft,x+30);assert.equal(f.scroll.scrollTop,y+35);assert.ok(f.event('click',1,70,65).stopped);
 assert.ok(!f.event('click',1,70,65,{detail:0}).stopped);
 f.event('pointerdown',2,100,100);f.event('pointerup',2,100,100);assert.ok(!f.event('click',2,100,100).stopped);
});
test('desktop wheel zoom is anchored and keyboard reset fits map',()=>{
 const f=fixture();const e=f.event('wheel',1,100,100,{deltaY:-400,deltaMode:0});
 assert.ok(e.prevented);assert.ok(f.board.offsetWidth>400);
 f.event('keydown',1,0,0,{target:f.scroll,key:'Home'});assert.equal(f.board.offsetWidth,200);
});
test('no overview or zoom buttons; map owns gestures and remains keyboard accessible',()=>{
 assert.doesNotMatch(game,/id="atlas(?:Overview|ZoomIn|ZoomOut)"/);
 assert.doesNotMatch(game,/id="atlasLocate"/);
 assert.match(game,/id="regionMapScroll" tabindex="0"/);
 assert.match(html,/#shade #regionMapScroll\{touch-action:none/);
});
