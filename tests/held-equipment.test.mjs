import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const game=readFileSync(new URL('../game.js',import.meta.url),'utf8');
function piece(a,b){const start=game.indexOf(a),end=game.indexOf(b,start);assert.ok(start>=0&&end>start);return game.slice(start,end);}
function setup(){
 const p={name:'Test',hp:100,maxHp:100,level:50,moves:['a','b'],movePP:{a:0,b:0},status:'',heldItem:''};
 const s={party:[p,{isEgg:true},{hp:20,maxHp:20,heldItem:'Nature Stone'}],inventory:{'Force Lattice':2,'Nature Stone':1,'Mend Pellet':1}};
 const v={toxicCounter:4,confusion:2},log=[];
 const registry={a:{pp:8,name:'A'},b:{pp:20,name:'B'}};
 const c=vm.createContext({isEgg:p=>!!p?.isEgg,majorStatus:p=>p.status||'',cureMajorStatus:p=>{p.status='';delete p.statusTurns;},volatileState:()=>v,validMove:id=>registry[id],speciesFor:p=>p.spec});
 vm.runInContext(piece("const NATURE_STONE=","function emeraldTrait(")+piece("function heldSpeedFactor(","function combatSpeed(")+piece("function heldDamageFactor(","function battleDamageModel(")+piece("function prepareTrainerEquipment(","function beginBattleAfterFade("),c);
 return {c,p,s,v,log};
}
test('Equipment inventory transfer preserves count and prevents stacking',()=>{
 const {c,p,s}=setup();
 assert.equal(c.equipHeldItem(s,0,'Force Lattice'),true);assert.equal(s.inventory['Force Lattice'],1);assert.equal(p.heldItem,'Force Lattice');
 assert.equal(c.equipHeldItem(s,0,'Mend Pellet'),false);assert.equal(c.equipHeldItem(s,1,'Force Lattice'),false);assert.equal(c.equipHeldItem(s,2,'Force Lattice'),false);
 assert.equal(c.takeHeldItem(s,0),true);assert.equal(s.inventory['Force Lattice'],2);assert.equal(p.heldItem,'');assert.equal(c.takeHeldItem(s,0),false);
 assert.equal(c.takeHeldItem(s,2),true);assert.equal(s.inventory['Nature Stone'],2);assert.equal(c.equipHeldItem(s,0,'Nature Stone'),true);
 assert.equal(c.equippableHeldItem('Potion'),false);assert.equal(c.heldEquipment('__proto__'),null);
});
test('Reusable equipment applies independent modifiers without consuming items',()=>{
 const {c,p,log}=setup();p.heldItem='Force Lattice';assert.equal(c.heldDamageFactor(p,{}),1.12);
 assert.ok(Math.abs(c.heldDamageFactor(p,{heldItem:'Ward Lattice'})-.9856)<1e-10);
 p.heldItem='Tempo Clasp';assert.equal(c.heldSpeedFactor(p),1.15);assert.equal(c.heldSpeedFactor({}),1);
 p.heldItem='Renewal Loop';p.hp=95;assert.equal(c.tickHeldEquipment(p,'ally',0,log),true);assert.equal(p.hp,100);assert.equal(p.heldItem,'Renewal Loop');assert.equal(c.tickHeldEquipment(p,'ally',0,log),false);
});
test('Mend Pellet triggers at half HP and cannot revive or duplicate',()=>{
 const {c,p,log}=setup();p.heldItem='Mend Pellet';p.hp=51;assert.equal(c.tickHeldEquipment(p,'ally',0,log),false);
 p.hp=50;assert.equal(c.tickHeldEquipment(p,'ally',0,log),true);assert.equal(p.hp,75);assert.equal(p.heldItem,'');assert.equal(c.tickHeldEquipment(p,'ally',0,log),false);
 p.heldItem='Mend Pellet';p.hp=0;assert.equal(c.tickHeldEquipment(p,'ally',0,log),false);assert.equal(p.heldItem,'Mend Pellet');
});
test('Clearseed cures major status only; Pulse Cell restores exactly one depleted move',()=>{
 const {c,p,v,log}=setup();p.heldItem='Clearseed';assert.equal(c.tickHeldEquipment(p,'ally',0,log),false);p.status='toxic';
 assert.equal(c.tickHeldEquipment(p,'ally',0,log),true);assert.equal(p.status,'');assert.equal(v.toxicCounter,undefined);assert.equal(v.confusion,2);assert.equal(p.heldItem,'');
 p.heldItem='Pulse Cell';assert.equal(c.tickHeldEquipment(p,'ally',0,log),true);assert.equal(p.movePP.a,8);assert.equal(p.movePP.b,0);assert.equal(p.heldItem,'');
 p.heldItem='Pulse Cell';assert.equal(c.tickHeldEquipment(p,'ally',0,log),true);assert.equal(p.movePP.b,10);assert.equal(p.heldItem,'');
 p.heldItem='Pulse Cell';assert.equal(c.tickHeldEquipment(p,'ally',0,log),false);
});
test('Boss gear respects tier, existing items and two-item assignment budget',()=>{
 const {c}=setup();const enemies=[{level:40,spec:{role:'defender'}},{level:60,spec:{role:'support'}},{level:80},{level:20}];
 c.prepareTrainerEquipment({kind:'wild',champion:true,enemies});assert.equal(enemies[0].heldItem,undefined);
 c.prepareTrainerEquipment({kind:'trainer',enemies});assert.equal(enemies[0].heldItem,undefined);
 c.prepareTrainerEquipment({kind:'trainer',paragon:true,enemies});assert.equal(enemies[0].heldItem,'Ward Lattice');assert.equal(enemies[1].heldItem,'Clearseed');assert.equal(enemies[2].heldItem,undefined);
 const legacy={level:80,heldItem:'Nature Stone'};c.prepareTrainerEquipment({kind:'trainer',champion:true,enemies:[legacy]});assert.equal(legacy.heldItem,'Nature Stone');
});
