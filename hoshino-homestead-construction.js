/* 11.33.1: Badge-based construction model. The map remains owner-editable. */
(function(root){
'use strict';
const BASE='assets/hoshino-homestead/v1/',MAP='hoshino-rp8-09f93a9d632b52b88cc4',HOME='hoshino-rp8-1ce3c022ad7355928240';
const milestones=Object.freeze([
 {name:'Foundation',sign:'Construction is underway. The foundation is being laid.'},
 {name:'Framing',sign:'The timber frame is going up.'},
 {name:'Walls and roofing',sign:'The walls and roof are being completed.'},
 {name:'Finishing work',sign:'The crew is finishing the porch, trim and grounds.'},
 {name:'Complete',sign:'Construction complete. Speak with your family and the property caretaker to purchase the home for 10,000.'}
].map((v,i)=>Object.freeze({...v,badge:i,art:'assets/hoshino-homestead/v3/farmhouse/stage-'+i+'.png',firstHDArt:'assets/hoshino-homestead/v2/farmhouse/stage-'+i+'.png',legacyArt:BASE+'farmhouse/stage-'+i+'.png'})));
const workers=Object.freeze([
 {role:'foreman',name:'Construction foreman',min:0,max:3,offset:[-3,10],facing:'N',art:'npc-job-gate-attendant',dialogue:['We are laying the foundation.','The frame is coming along nicely.','The roof and walls are taking shape.','Just a few finishing touches left.']},
 {role:'mason',name:'Mason',min:0,max:0,offset:[-2,5],facing:'E',art:'npc-job-stone-carver',dialogue:['These stones need to sit level.']},
 {role:'carpenter',name:'Carpenter',min:1,max:3,offset:[13,5],facing:'W',art:'npc-job-boatwright',dialogue:['','I am fitting the timber beams.','Time to finish the wall framing.','I am working on the porch trim.']},
 {role:'roofer',name:'Roofer',min:2,max:2,offset:[13,2],facing:'W',art:'npc-job-workshop-specialist',dialogue:['','','These roof tiles will keep the rain out.']},
 {role:'laborer',name:'Construction laborer',min:0,max:3,offset:[1,11],facing:'E',art:'npc-job-quarry-worker',route:[[2,11],[3,11]],dialogue:['I am moving the stone and lumber.','More beams for the frame.','I am bringing the roofing supplies.','I am clearing the remaining supplies.']},
 {role:'landscaper',name:'Landscaper',min:3,max:3,offset:[13,10],facing:'W',art:'npc-job-rice-farmer',dialogue:['','','','The grounds will be ready soon.']}
].map(Object.freeze));
function stage(state){if(state?.homestead?.owned)return 4;const n=Number(state?.badges);return Math.min(4,Math.max(0,Number.isFinite(n)?Math.floor(n):0));}
const isHome=b=>b?.id===HOME||b?.name==='Personal Home'&&b?.sourceMap===MAP;
const visible=(n,value)=>!n?.constructionVisibility||value>=n.constructionVisibility.min&&value<=n.constructionVisibility.max;
const dialogue=(n,value)=>n?.constructionDialogue?.[value]||n?.dialogue||'We are working on the property.';
const milestone=value=>milestones[Math.min(4,Math.max(0,Math.floor(Number(value)||0)))];
const sprite=value=>milestone(value).art,firstHDSprite=value=>milestone(value).firstHDArt,legacySprite=value=>milestone(value).legacyArt;
const propNames=['lumber-stack','timber-logs','stone-blocks','stone-pile','supply-sack','timber-beams','supply-crate','workbench','toolbox','paint-buckets','wheelbarrow','shovels','tool-crate','paving-stones','mortar-sack','scaffold-tall','scaffold-low','sawhorse','ladder','canvas-screen','temporary-posts','roof-tile-stack','rope-fence','temporary-fence','warning-barrier','construction-sign','site-sign'];
const props=Object.freeze(propNames.map(id=>Object.freeze({id,art:BASE+'construction/'+id+'.png'})));
function configure(blueprint){
 const m=blueprint?.details?.[MAP],b=m?.places?.find(v=>v.id===HOME);if(!b)return {added:[],skipped:[]};
 const added=[],skipped=[],used=new Set([...(m.npcs||[]),...(m.interactive||[]),...(m.gates||[])].map(p=>p.x+','+p.y));
 const legal=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<m.w&&y<m.h&&['grass','yard','path','road','stone','plaza'].includes(m.terrain[y*m.w+x])&&!m.restrictions?.[x+','+y]&&!m.elevation?.[x+','+y]&&!m.editorWorldBlocks?.[x+','+y]&&!m.residentialYards?.fences?.[x+','+y]&&!m.hinodeLandscape?.solids?.[x+','+y]&&!used.has(x+','+y)&&!(m.places||[]).some(p=>x>=p.x&&x<p.x+p.w&&y>=p.y&&y<p.y+p.h);
 for(const n of m.npcs||[])if(n.name==='Property caretaker')n.constructionVisibility={min:4,max:4};
 for(const w of workers){
  const id='homestead-construction-'+w.role;if(m.npcs.some(n=>n.id===id))continue;
  const x=b.x+w.offset[0],y=b.y+w.offset[1];
  if(!legal(x,y)){skipped.push(id);continue;}
  const patrol=(w.route||[]).map(([dx,dy])=>({x:b.x+dx,y:b.y+dy})).filter(p=>legal(p.x,p.y));
  m.npcs.push({id,type:'resident',name:w.name,x,y,facing:w.facing,routine:patrol.length?'loop':'stationary',patrol,editorArt:w.art,constructionVisibility:{min:w.min,max:w.max},constructionDialogue:[...w.dialogue],dialogue:w.dialogue[w.min],requirement:'',quest:'',sight:0});
  used.add(x+','+y);added.push(id);
 }
 return {added,skipped};
}
// Native art registry: stable IDs are distinct from the older decoration atlas.
const berries=Object.freeze(['amber','bloom','dusk','frost']),growth=Object.freeze(['seedling','growing','blossom','unripe','ripe','harvested']);
const farmNames=["compost-bin","harvest-basket","harvest-crates","plot-sign","potting-bench","rain-barrel","soil-compost","soil-dry","soil-fallow","soil-watered","tool-rack","trellis","watering-can","watering-trough"].concat(berries.flatMap(b=>['shrub','tree'].flatMap(k=>growth.map(g=>b+'-'+k+'-'+g))));
const assets=Object.freeze([...props.map(p=>({id:'homestead-construction-'+p.id,art:p.art,category:'Homestead construction',placeable:true,construction:true,depth:true,w:30,h:42})),...farmNames.map(n=>({id:'homestead-farm-'+n,art:BASE+'farm/'+n+'.png',category:'Homestead farm',placeable:true,depth:!n.startsWith('soil-'),w:30,h:n.startsWith('soil-')?24:n.includes('-tree-')?48:36})),...milestones.map((m,i)=>({id:'homestead-farmhouse-stage-'+i,art:m.art,category:'Homestead farmhouse',placeable:false,editorScenery:true,depth:true,w:128,h:112})),{id:'homestead-worker-tools',art:BASE+'workers/hand-tools.png',category:'Homestead workers',placeable:false,editorScenery:true,depth:true,w:30,h:36}].map(Object.freeze));
const byId=new Map(assets.map(a=>[a.id,a]));
const asset=id=>byId.get(id)||null;
const api={BASE,MAP,HOME,milestones,workers,props,stage,isHome,visible,dialogue,sprite,firstHDSprite,legacySprite,configure,assets,asset,berries,growth};
if(typeof module==='object'&&module.exports)module.exports=api;else root.CRITTERS_HOMESTEAD_CONSTRUCTION=Object.freeze(api);
})(typeof window==='undefined'?globalThis:window);
