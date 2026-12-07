import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),game=read('game.js'),editor=read('map-editor.js'),codec=read('world-map-data.js');
const c=vm.createContext({window:{}});vm.runInContext(read('data/map-editor-assets.js'),c);
const defs=c.window.CRITTERS_EDITOR_ANIMATIONS.filter(a=>a.outdoorGate);
const slice=(s,a,b)=>{const x=s.indexOf(a),y=s.indexOf(b,x);assert.ok(x>=0&&y>x);return s.slice(x,y);};
test('three outdoor gate presets use four registered source frames and safe interaction defaults',()=>{
 assert.equal(defs.length,3);
 const ctx=vm.createContext({animations:new Map(defs.map(a=>[a.id,a])),isInt:(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b});
 vm.runInContext(slice(codec,'function normalizeAnimRule(','function animFields('),ctx);
 for(const a of defs){assert.equal(a.kind,'door');assert.equal(a.defaultType,'sign');assert.equal(a.frames.length,4);assert.equal(a.w,1);assert.equal(a.h,1);for(const p of a.frames){assert.ok(c.window.CRITTERS_EDITOR_ASSETS.includes(p));assert.ok(readFileSync(new URL('../'+p,import.meta.url)).length>100);}
 const rule=ctx.normalizeAnimRule(null,a.id,'sign');assert.equal(rule.trigger,'interaction');assert.equal(rule.passable,true);assert.equal(rule.autoClose,true);assert.equal(rule.playback,'hold');
 assert.equal(ctx.normalizeAnimRule({trigger:'continuous',autoClose:false},a.id,'sign').trigger,'interaction');
 assert.equal(ctx.normalizeAnimRule({autoClose:false},a.id,'sign').autoClose,false);
 assert.equal(ctx.normalizeAnimRule(null,a.id,'decoration'),null);}
 assert.match(editor,/if\(a\?\.outdoorGate\)placementAnimationRule=normalizeAnimRule/);
});
test('passage art and collision use the same open frame, and missing art fails closed',()=>{
 const a=defs[0],r={passable:true,ms:120},o={type:'sign',id:'gate',x:5,y:6,w:1,h:1},st={opened:true,closing:false,start:100};
 let ready=true,reduce=false;
 const ctx=vm.createContext({editorRule:()=>r,editorAnimationFor:()=>a,editorTriggerStates:new Map([['town:gate',st]]),editorTriggerKey:(area,o)=>area+':'+o.id,reducedWorldMotion:()=>reduce,uploadedArt:()=>ready?{}:null});
 vm.runInContext(slice(game,'function editorTriggerDistance(','function tickEditorTriggers('),ctx);
 for(const [now,frame,open] of [[100,0,false],[220,1,false],[340,2,false],[459,2,false],[460,3,true],[580,3,true]]){assert.equal(ctx.editorPassageFrame(a,r,st,now),frame);assert.equal(ctx.editorDoorOpen(o,'town',now),open);}
 ready=false;assert.equal(ctx.editorDoorOpen(o,'town',580),false);ready=true;
 reduce=true;assert.equal(ctx.editorDoorOpen(o,'town',100),true);reduce=false;
 st.opened=false;st.closing=true;st.start=800;
 assert.equal(ctx.editorPassageFrame(a,r,st,800),3);assert.equal(ctx.editorDoorOpen(o,'town',800),false);assert.equal(ctx.editorPassageFrame(a,r,st,1160),0);
});
test('gate closure guards logical occupancy and interpolated departure',()=>{
 const o={x:5,y:6,w:1,h:1},s={x:5,y:6},npcs=[],visual={ready:true,fromX:5,fromY:6,start:100,duration:130};
 const ctx=vm.createContext({s,npcs,visual});vm.runInContext(slice(game,'function editorTriggerDistance(','function tickEditorTriggers('),ctx);
 assert.equal(ctx.editorPassageOccupied(o,300),true);s.x=6;
 assert.equal(ctx.editorPassageOccupied(o,200),true);assert.equal(ctx.editorPassageOccupied(o,230),false);
 npcs.push({x:5,y:6,indoors:false});assert.equal(ctx.editorPassageOccupied(o,300),true);npcs[0].indoors=true;assert.equal(ctx.editorPassageOccupied(o,300),false);
 assert.match(game,/dist>0&&!editorPassageOccupied\(o,now\)/);
 assert.match(game,/if\(editorPassageOccupied\(o,now\)\)return notifyWorld/);
});
