/* Phase 11.25.3: native 32x48 human NPC art, presentation only. */
(function(root){
'use strict';
const W=32,H=48,ANCHOR=44,SCALE=1;
const palette=[
 ['#497a83','#83abb0'],['#a36249','#d69b73'],['#617d50','#9bac71'],['#78618f','#ae9abe'],['#a18a48','#dcc381'],['#526987','#8ba5bd']
];
const skin=[['#f0c49b','#c88c6d'],['#cc986c','#9d684d'],['#9f7052','#754b39']];
const hair=[['#39333e','#645569'],['#694a35','#967553'],['#444950','#858b92'],['#b18a52','#ddba7c']];
function hash(v){let h=2166136261;for(const c of String(v)){h=Math.imul(h^c.charCodeAt(0),16777619);}return h>>>0;}
function profile(n={},area=''){
 const kind=String(n.kind||n.type||''),name=String(n.name||''),id=String(n.id||n.editorRef||name||'resident'),key=(kind+' '+name+' '+id).toLowerCase();
 const seed=Number.isFinite(n.seed)?n.seed>>>0:hash(id+'|'+area);
 let role='resident';
 if(/mother|\bmom\b/.test(key))role='mother';
 else if(/researcher|professor|scientist/.test(key))role='researcher';
 else if(/labassistant|lab.assistant/.test(key))role='assistant';
 else if(/nurse|healer|\bcenter\b/.test(key))role='healer';
 else if(/shopkeeper|\bshop\b|merchant|vendor/.test(key))role='shop';
 else if(/rival/.test(key))role='rival';
 else if(/leader|paragon|champion/.test(key))role='leader';
 else if(/trainer/.test(key))role='trainer';
 else if(/farmer|rice.farm/.test(key))role='farmer';
 else if(/guard|officer|eclipse|directorate/.test(key))role='guard';
 else if(/fisher|sailor|harbor.worker/.test(key))role='harbor';
 const base={role,seed,shirt:palette[seed%palette.length],skin:skin[(seed>>>5)%skin.length],hair:hair[(seed>>>9)%hair.length],long:(seed>>>3)%3===0,hat:false,pack:false,apron:false,glasses:false};
 if(role==='mother')Object.assign(base,{shirt:['#ad665d','#e0a397'],long:true,apron:true});
 if(role==='researcher')Object.assign(base,{shirt:['#d9e2d8','#f5f3de'],hair:hair[2],long:false,glasses:true});
 if(role==='assistant')Object.assign(base,{shirt:['#a1bab9','#e1ebdf'],glasses:true});
 if(role==='healer')Object.assign(base,{shirt:['#d88e92','#f6ded0'],hat:true,long:true});
 if(role==='shop')Object.assign(base,{shirt:['#93704b','#d4bb87'],apron:true});
 if(role==='rival')Object.assign(base,{shirt:['#6d587e','#b39ec7'],pack:true,long:false});
 if(role==='leader')Object.assign(base,{shirt:palette[seed%palette.length],long:(seed>>>4)%2===0});
 if(role==='trainer')Object.assign(base,{hat:true,pack:true});
 if(role==='farmer')Object.assign(base,{shirt:['#687b46','#b6b777'],hat:true,apron:true});
 if(role==='guard')Object.assign(base,{shirt:['#4b5267','#8e96a9'],hat:true});
 if(role==='harbor')Object.assign(base,{shirt:['#537a94','#afc7d5'],hat:true});
 return base;
}

// Named sheets are keyed by the existing uploaded art IDs; generic actors retain seeded variety.
const named={
 'npc-mother':{kind:'mother',seed:11},'npc-center-nurse':{kind:'healer',seed:29},
 'npc-rice-farmer':{kind:'farmer',seed:56},'npc-rival':{kind:'rival',seed:73},
 'npc-gym-leader-grass':{kind:'leader',seed:301},
 'npc-gym-leader-water':{kind:'leader',seed:318},
 'npc-gym-leader-venom':{kind:'leader',seed:335},
 'npc-gym-leader-rock':{kind:'leader',seed:352},
 'npc-gym-leader-fire':{kind:'leader',seed:369},
 'npc-gym-leader-ice':{kind:'leader',seed:386},
 'npc-gym-leader-flying':{kind:'leader',seed:403},
 'npc-gym-leader-ghost':{kind:'leader',seed:420},
 'npc-paragon-veyra':{kind:'leader',seed:511},
 'npc-paragon-kael':{kind:'leader',seed:528},
 'npc-paragon-nyra':{kind:'leader',seed:545},
 'npc-paragon-soren':{kind:'leader',seed:562},
 'npc-veil-commander':{kind:'leader',seed:611},
 'npc-veil-research-chief':{kind:'leader',seed:628},
 'npc-veil-security-captain':{kind:'leader',seed:645},
 'npc-veil-operative-male':{kind:'leader',seed:662},
 'npc-veil-operative-female':{kind:'leader',seed:679},
 'npc-job-shopkeeper':{kind:'resident',seed:801},
 'npc-job-fisherman':{kind:'resident',seed:820},
 'npc-job-village-elder':{kind:'resident',seed:839},
 'npc-job-gardener':{kind:'resident',seed:858},
 'npc-job-dock-worker':{kind:'resident',seed:877},
 'npc-job-basket-weaver':{kind:'resident',seed:896},
 'npc-job-surveyor':{kind:'resident',seed:915},
 'npc-job-quarry-worker':{kind:'resident',seed:934},
 'npc-job-stone-carver':{kind:'resident',seed:953},
 'npc-job-kiln-artisan':{kind:'resident',seed:972},
 'npc-job-glassworker':{kind:'resident',seed:991},
 'npc-job-snow-patrol':{kind:'resident',seed:1010},
 'npc-job-boatwright':{kind:'resident',seed:1029},
 'npc-job-kite-maker':{kind:'resident',seed:1048},
 'npc-job-lantern-keeper':{kind:'resident',seed:1067},
 'npc-job-archivist':{kind:'resident',seed:1086},
 'npc-job-ranger':{kind:'resident',seed:1105},
 'npc-job-miner':{kind:'resident',seed:1124},
 'npc-job-harbor-clerk':{kind:'resident',seed:1143},
 'npc-job-workshop-specialist':{kind:'resident',seed:1162},
 'npc-job-market-vendor':{kind:'resident',seed:1181},
 'npc-job-caretaker':{kind:'resident',seed:1200},
 'npc-job-tour-guide':{kind:'resident',seed:1219},
 'npc-job-gate-attendant':{kind:'resident',seed:1238},
 'npc-trainer-young':{kind:'trainer',seed:1501},
 'npc-trainer-rookie':{kind:'trainer',seed:1520},
 'npc-trainer-backpacker':{kind:'trainer',seed:1539},
 'npc-trainer-mountaineer':{kind:'trainer',seed:1558},
 'npc-trainer-aquatic':{kind:'trainer',seed:1577},
 'npc-trainer-cave':{kind:'trainer',seed:1596},
 'npc-trainer-battle':{kind:'trainer',seed:1615},
 'npc-trainer-ace':{kind:'trainer',seed:1634},
 'npc-trainer-gym-grass':{kind:'trainer',seed:1653},
 'npc-trainer-gym-water':{kind:'trainer',seed:1672},
 'npc-trainer-gym-venom':{kind:'trainer',seed:1691},
 'npc-trainer-gym-rock':{kind:'trainer',seed:1710},
 'npc-trainer-gym-fire':{kind:'trainer',seed:1729},
 'npc-trainer-gym-ice':{kind:'trainer',seed:1748},
 'npc-trainer-gym-flying':{kind:'trainer',seed:1767},
 'npc-trainer-gym-ghost':{kind:'trainer',seed:1786},
 'npc-resident-young-boy':{kind:'resident',seed:2001},
 'npc-resident-young-girl':{kind:'resident',seed:2020},
 'npc-resident-teen-boy':{kind:'resident',seed:2039},
 'npc-resident-teen-girl':{kind:'resident',seed:2058},
 'npc-resident-adult-man':{kind:'resident',seed:2077},
 'npc-resident-adult-woman':{kind:'resident',seed:2096},
 'npc-resident-elder-man':{kind:'resident',seed:2115},
 'npc-resident-elder-woman':{kind:'resident',seed:2134},
 'npc-resident-city-man':{kind:'resident',seed:2153},
 'npc-resident-city-woman':{kind:'resident',seed:2172},
 'npc-resident-country-man':{kind:'resident',seed:2191},
 'npc-resident-country-woman':{kind:'resident',seed:2210},
 'npc-researcher':{kind:'researcher',seed:113},'npc-lab-assistant':{kind:'labassistant',seed:137}
};
// Newly authored designs, based on the approved Hoshino leader lineup.
const leaderDesigns=Object.freeze({
 "grass": {
  "shirt": [
   "#355D3B",
   "#719B57"
  ],
  "hair": [
   "#74503A",
   "#A87953"
  ],
  "skin": [
   "#F0C49B",
   "#C88C6D"
  ],
  "long": true,
  "pants": "#454C35",
  "pantsLight": "#6E7751",
  "shoe": "#654A35",
  "accent": "#B4C78C"
 },
 "water": {
  "shirt": [
   "#243D60",
   "#377B9F"
  ],
  "hair": [
   "#252E46",
   "#4C6586"
  ],
  "skin": [
   "#CC986C",
   "#9D684D"
  ],
  "pants": "#263A55",
  "pantsLight": "#496481",
  "shoe": "#B5B9B0",
  "accent": "#EDF2ED"
 },
 "venom": {
  "shirt": [
   "#50365F",
   "#9166A3"
  ],
  "hair": [
   "#37283E",
   "#765387"
  ],
  "skin": [
   "#D6AA84",
   "#AB755A"
  ],
  "long": true,
  "glasses": true,
  "pants": "#343940",
  "pantsLight": "#555661",
  "shoe": "#414A43",
  "accent": "#A9BA81"
 },
 "rock": {
  "shirt": [
   "#51463C",
   "#90755C"
  ],
  "hair": [
   "#493A30",
   "#9A826B"
  ],
  "skin": [
   "#B77F52",
   "#825437"
  ],
  "pants": "#44494B",
  "pantsLight": "#697170",
  "shoe": "#534031",
  "accent": "#DCD3B8"
 },
 "fire": {
  "shirt": [
   "#A63632",
   "#D56635"
  ],
  "hair": [
   "#9B3827",
   "#ED7945"
  ],
  "skin": [
   "#DDA775",
   "#B57853"
  ],
  "pants": "#343039",
  "pantsLight": "#62515A",
  "shoe": "#403039",
  "accent": "#EDAD57"
 },
 "ice": {
  "shirt": [
   "#426578",
   "#84B5CB"
  ],
  "hair": [
   "#8999AD",
   "#E4EBF1"
  ],
  "skin": [
   "#F0C9B6",
   "#C49A93"
  ],
  "pants": "#46535E",
  "pantsLight": "#75818A",
  "shoe": "#D4E7EC",
  "accent": "#F1F4F1"
 },
 "flying": {
  "shirt": [
   "#537B9D",
   "#96BACD"
  ],
  "hair": [
   "#B18A52",
   "#E7CB81"
  ],
  "skin": [
   "#D6A66E",
   "#A9764E"
  ],
  "long": true,
  "pants": "#B9B6A0",
  "pantsLight": "#E7E8D9",
  "shoe": "#5E6876",
  "accent": "#8878A1"
 },
 "ghost": {
  "shirt": [
   "#292638",
   "#48405E"
  ],
  "hair": [
   "#282631",
   "#5A5067"
  ],
  "skin": [
   "#E7C3A9",
   "#BD9281"
  ],
  "long": true,
  "pants": "#34313E",
  "pantsLight": "#575063",
  "shoe": "#35313E",
  "accent": "#C6B58A"
 }
});
// Paragon ceremonial uniforms, authored from the approved Batch 2 lineup.
const paragonDesigns=Object.freeze({
 "veyra": {
  "shirt": [
   "#29494E",
   "#557D7F"
  ],
  "hair": [
   "#342D32",
   "#695047"
  ],
  "skin": [
   "#E5BC9A",
   "#B78165"
  ],
  "pants": "#343440",
  "pantsLight": "#55535E",
  "shoe": "#35333D",
  "accent": "#CCA367"
 },
 "kael": {
  "shirt": [
   "#792D30",
   "#A84241"
  ],
  "hair": [
   "#753332",
   "#B75643"
  ],
  "skin": [
   "#D5A078",
   "#A36A4A"
  ],
  "pants": "#38343C",
  "pantsLight": "#61515A",
  "shoe": "#37333B",
  "accent": "#D4A365"
 },
 "nyra": {
  "shirt": [
   "#503B65",
   "#8A75A1"
  ],
  "hair": [
   "#332841",
   "#635076"
  ],
  "skin": [
   "#EBC5AD",
   "#C58E7D"
  ],
  "long": true,
  "glasses": true,
  "pants": "#463D58",
  "pantsLight": "#7A6D90",
  "shoe": "#34323F",
  "accent": "#D4C4E2"
 },
 "soren": {
  "shirt": [
   "#E8DED0",
   "#F5EDE3"
  ],
  "hair": [
   "#303746",
   "#6F8294"
  ],
  "skin": [
   "#E6BA98",
   "#B98165"
  ],
  "pants": "#313D57",
  "pantsLight": "#596B83",
  "shoe": "#343440",
  "accent": "#D8AD71"
 }
});
// The Veil Directorate: original field-survey and headquarters uniforms.
const veilDesigns=Object.freeze({
 "commander": {
  "shirt": [
   "#25323B",
   "#465B66"
  ],
  "hair": [
   "#32343D",
   "#A0A5AD"
  ],
  "skin": [
   "#DDB49A",
   "#AD7863"
  ],
  "pants": "#252C35",
  "pantsLight": "#4F5863",
  "shoe": "#242A32",
  "accent": "#A6BBB8"
 },
 "research-chief": {
  "shirt": [
   "#D5DADB",
   "#F0EFDF"
  ],
  "hair": [
   "#3C3748",
   "#756A8B"
  ],
  "skin": [
   "#E6BCA1",
   "#BA8870"
  ],
  "long": true,
  "glasses": true,
  "pants": "#353A48",
  "pantsLight": "#616B7D",
  "shoe": "#2D3340",
  "accent": "#699A9D"
 },
 "security-captain": {
  "shirt": [
   "#303A46",
   "#586575"
  ],
  "hair": [
   "#393A3F",
   "#77777C"
  ],
  "skin": [
   "#B9855C",
   "#825539"
  ],
  "pants": "#29313C",
  "pantsLight": "#515F6C",
  "shoe": "#292E36",
  "accent": "#A4B8BB"
 },
 "operative-male": {
  "shirt": [
   "#35444D",
   "#647984"
  ],
  "hair": [
   "#3A302F",
   "#765C4B"
  ],
  "skin": [
   "#C79A72",
   "#99654D"
  ],
  "pants": "#343C47",
  "pantsLight": "#5B6B76",
  "shoe": "#30343A",
  "accent": "#8DB1AD"
 },
 "operative-female": {
  "shirt": [
   "#35444D",
   "#647984"
  ],
  "hair": [
   "#282F3B",
   "#586578"
  ],
  "skin": [
   "#E6BA99",
   "#B17F65"
  ],
  "long": true,
  "pants": "#343C47",
  "pantsLight": "#5B6B76",
  "shoe": "#30343A",
  "accent": "#8DB1AD"
 }
});
// Batch 4 occupational characters.
const jobDesigns=Object.freeze({"shopkeeper":{"shirt":["#956847","#D4A77B"],"hair":["#503C32","#8D654C"],"skin":["#D7A781","#A66F53"],"pants":"#414956","pantsLight":"#687584","shoe":"#514638","headgear":"apron","item":"ledger","accent":"#F1E1BF","long":false,"glasses":false,"apron":true,"pack":false},"fisherman":{"shirt":["#365B73","#779FB0"],"hair":["#453B38","#82746B"],"skin":["#BD8A62","#895B42"],"pants":"#414956","pantsLight":"#687584","shoe":"#514638","headgear":"bucket","item":"tackle","accent":"#BDD6D0","long":false,"glasses":false,"apron":false,"pack":false},"village-elder":{"shirt":["#6B5B77","#A49BAD"],"hair":["#A2A6A5","#E0DCD0"],"skin":["#E6BA99","#AD7A62"],"pants":"#414956","pantsLight":"#687584","shoe":"#514638","headgear":"bun","item":"cane","accent":"#DBC69C","long":true,"glasses":false,"apron":false,"pack":false},"gardener":{"shirt":["#557345","#96B16B"],"hair":["#65472F","#A47749"],"skin":["#D9AD82","#A67758"],"pants":"#414956","pantsLight":"#687584","shoe":"#514638","headgear":"straw","item":"watering","accent":"#D6C08A","long":false,"glasses":false,"apron":false,"pack":false},"dock-worker":{"shirt":["#315A68","#6F9BA3"],"hair":["#373D46","#6C7480"],"skin":["#AC7854","#795039"],"pants":"#414956","pantsLight":"#687584","shoe":"#514638","headgear":"cap","item":"rope","accent":"#D4BA88","long":false,"glasses":false,"apron":false,"pack":false},"basket-weaver":{"shirt":["#927650","#D2AF7C"],"hair":["#4B3739","#8E6754"],"skin":["#D3A179","#9E6C50"],"pants":"#414956","pantsLight":"#687584","shoe":"#514638","headgear":"bun","item":"basket","accent":"#E7D0A0","long":true,"glasses":false,"apron":false,"pack":false},"surveyor":{"shirt":["#557A83","#A1B9B4"],"hair":["#373B43","#747B86"],"skin":["#E5BA9B","#B78369"],"pants":"#414956","pantsLight":"#687584","shoe":"#514638","headgear":"short","item":"clipboard","accent":"#E2D7AB","long":false,"glasses":false,"apron":false,"pack":false},"quarry-worker":{"shirt":["#74604B","#AC9374"],"hair":["#48392D","#8F7660"],"skin":["#B27D58","#82533D"],"pants":"#414956","pantsLight":"#687584","shoe":"#514638","headgear":"helmet","item":"ore","accent":"#E1B65F","long":false,"glasses":false,"apron":false,"pack":false},"stone-carver":{"shirt":["#796C68","#B2A39A"],"hair":["#686065","#A79DA0"],"skin":["#D3A17C","#A27358"],"pants":"#414956","pantsLight":"#687584","shoe":"#514638","headgear":"short","item":"chisel","accent":"#D4D5D3","long":false,"glasses":false,"apron":false,"pack":false},"kiln-artisan":{"shirt":["#A34D36","#D68957"],"hair":["#633C31","#A66B48"],"skin":["#DDAA82","#A7755B"],"pants":"#414956","pantsLight":"#687584","shoe":"#514638","headgear":"headband","item":"pot","accent":"#E9C698","long":false,"glasses":false,"apron":false,"pack":false},"glassworker":{"shirt":["#426E75","#8AB8BD"],"hair":["#433641","#796375"],"skin":["#E0B397","#AE7F6A"],"pants":"#414956","pantsLight":"#687584","shoe":"#514638","headgear":"goggles","item":"glass","accent":"#A8DAD9","long":false,"glasses":false,"apron":false,"pack":false},"snow-patrol":{"shirt":["#395D7D","#8CAFC9"],"hair":["#3C4653","#738390"],"skin":["#DDB99E","#A87C68"],"pants":"#414956","pantsLight":"#687584","shoe":"#514638","headgear":"beanie","item":"radio","accent":"#E3E8E7","long":false,"glasses":false,"apron":false,"pack":false},"boatwright":{"shirt":["#526D78","#96A9AC"],"hair":["#655041","#A78562"],"skin":["#C89671","#936548"],"pants":"#414956","pantsLight":"#687584","shoe":"#514638","headgear":"headband","item":"tool","accent":"#CFA575","long":false,"glasses":false,"apron":false,"pack":false},"kite-maker":{"shirt":["#7A688F","#B5A0C5"],"hair":["#423344","#816885"],"skin":["#E8C3A1","#B38265"],"pants":"#414956","pantsLight":"#687584","shoe":"#514638","headgear":"pony","item":"kite","accent":"#E0B467","long":true,"glasses":false,"apron":false,"pack":false},"lantern-keeper":{"shirt":["#675B48","#AC9571"],"hair":["#46413C","#81766C"],"skin":["#D6A684","#A6775C"],"pants":"#414956","pantsLight":"#687584","shoe":"#514638","headgear":"short","item":"lantern","accent":"#F3C67A","long":false,"glasses":false,"apron":false,"pack":false},"archivist":{"shirt":["#4D526F","#9198B4"],"hair":["#574457","#937D9A"],"skin":["#E4BBA3","#B78875"],"pants":"#414956","pantsLight":"#687584","shoe":"#514638","headgear":"glasses","item":"book","accent":"#E1D3B2","long":false,"glasses":true,"apron":false,"pack":false},"ranger":{"shirt":["#416B58","#87A17A"],"hair":["#3D3A33","#7C745E"],"skin":["#B98964","#865D45"],"pants":"#414956","pantsLight":"#687584","shoe":"#514638","headgear":"cap","item":"pack","accent":"#D1C28A","long":false,"glasses":false,"apron":false,"pack":true},"miner":{"shirt":["#525B68","#8996A1"],"hair":["#453B33","#776856"],"skin":["#C99872","#96674D"],"pants":"#414956","pantsLight":"#687584","shoe":"#514638","headgear":"helmet","item":"pick","accent":"#E9C571","long":false,"glasses":false,"apron":false,"pack":false},"harbor-clerk":{"shirt":["#376F8A","#88ACC1"],"hair":["#44434E","#837E8B"],"skin":["#EAC1A1","#B9856A"],"pants":"#414956","pantsLight":"#687584","shoe":"#514638","headgear":"glasses","item":"ledger","accent":"#E2E7E2","long":false,"glasses":true,"apron":false,"pack":false},"workshop-specialist":{"shirt":["#5C6572","#A2AAB3"],"hair":["#493B36","#8D6A54"],"skin":["#CFA27D","#9E7058"],"pants":"#414956","pantsLight":"#687584","shoe":"#514638","headgear":"goggles","item":"tool","accent":"#D9B788","long":false,"glasses":false,"apron":false,"pack":false},"market-vendor":{"shirt":["#B16B49","#DBA275"],"hair":["#594135","#A67A58"],"skin":["#E0AB83","#AE7759"],"pants":"#414956","pantsLight":"#687584","shoe":"#514638","headgear":"apron","item":"basket","accent":"#F3D7A5","long":false,"glasses":false,"apron":true,"pack":false},"caretaker":{"shirt":["#6C7756","#A6B28C"],"hair":["#54453A","#93806B"],"skin":["#CC9E79","#9B7054"],"pants":"#414956","pantsLight":"#687584","shoe":"#514638","headgear":"short","item":"broom","accent":"#E2D0A6","long":false,"glasses":false,"apron":false,"pack":false},"tour-guide":{"shirt":["#597A99","#9AB6CE"],"hair":["#393F4E","#747D91"],"skin":["#DDB18A","#AA795C"],"pants":"#414956","pantsLight":"#687584","shoe":"#514638","headgear":"cap","item":"map","accent":"#E6D2A5","long":false,"glasses":false,"apron":false,"pack":false},"gate-attendant":{"shirt":["#4A6571","#8AA3A8"],"hair":["#3E3936","#7E7066"],"skin":["#C89571","#94644D"],"pants":"#414956","pantsLight":"#687584","shoe":"#514638","headgear":"cap","item":"radio","accent":"#E1C990","long":false,"glasses":false,"apron":false,"pack":false}});
// Batch 5: original trainer-class designs.
const trainerDesigns=Object.freeze({
 "young": {
  "shirt": [
   "#245A91",
   "#609BC8"
  ],
  "hair": [
   "#4D342C",
   "#795742"
  ],
  "skin": [
   "#E5B48C",
   "#AE795B"
  ],
  "pants": "#383F50",
  "pantsLight": "#727A87",
  "shoe": "#A63F45",
  "accent": "#F2E8DB",
  "headgear": "redcap",
  "uniform": "shorts",
  "long": false,
  "pack": true
 },
 "rookie": {
  "shirt": [
   "#387C79",
   "#85C5B2"
  ],
  "hair": [
   "#69463D",
   "#A87656"
  ],
  "skin": [
   "#E9BA93",
   "#B57B60"
  ],
  "pants": "#C5B397",
  "pantsLight": "#E7DAC0",
  "shoe": "#397D81",
  "accent": "#F1E1C1",
  "headgear": "pony",
  "uniform": "shorts",
  "long": true,
  "pack": true
 },
 "backpacker": {
  "shirt": [
   "#505C3D",
   "#8F9C66"
  ],
  "hair": [
   "#3D392E",
   "#786D4D"
  ],
  "skin": [
   "#C99C75",
   "#946344"
  ],
  "pants": "#80735B",
  "pantsLight": "#B1A082",
  "shoe": "#554737",
  "accent": "#B6A772",
  "headgear": "fieldhat",
  "uniform": "pack",
  "long": false,
  "pack": true
 },
 "mountaineer": {
  "shirt": [
   "#A96027",
   "#E4A647"
  ],
  "hair": [
   "#373946",
   "#656577"
  ],
  "skin": [
   "#D8AC88",
   "#A37155"
  ],
  "pants": "#414657",
  "pantsLight": "#707D8E",
  "shoe": "#72502F",
  "accent": "#F3D8A0",
  "headgear": "goggles",
  "uniform": "climb",
  "long": true,
  "pack": true
 },
 "aquatic": {
  "shirt": [
   "#244A70",
   "#46AFC0"
  ],
  "hair": [
   "#25384D",
   "#53748C"
  ],
  "skin": [
   "#B77C54",
   "#84553B"
  ],
  "pants": "#2D597A",
  "pantsLight": "#5895B4",
  "shoe": "#245E85",
  "accent": "#D0F0EC",
  "headgear": "goggles",
  "uniform": "swim",
  "long": false,
  "pack": false
 },
 "cave": {
  "shirt": [
   "#505763",
   "#929BA1"
  ],
  "hair": [
   "#654338",
   "#A5795B"
  ],
  "skin": [
   "#DFAC88",
   "#A66F51"
  ],
  "pants": "#56565B",
  "pantsLight": "#85838A",
  "shoe": "#594636",
  "accent": "#E7B34E",
  "headgear": "helmet",
  "uniform": "scarf",
  "long": true,
  "pack": true
 },
 "battle": {
  "shirt": [
   "#992F3C",
   "#D56562"
  ],
  "hair": [
   "#913F38",
   "#D27258"
  ],
  "skin": [
   "#E6AB82",
   "#B47754"
  ],
  "pants": "#373844",
  "pantsLight": "#6B5B65",
  "shoe": "#8D3039",
  "accent": "#E9C4A0",
  "headgear": "spikes",
  "uniform": "vest",
  "long": false,
  "pack": false
 },
 "ace": {
  "shirt": [
   "#2C385C",
   "#566E9E"
  ],
  "hair": [
   "#31344D",
   "#686F93"
  ],
  "skin": [
   "#F0C29D",
   "#BB876A"
  ],
  "pants": "#2D385A",
  "pantsLight": "#697B9F",
  "shoe": "#C7A04F",
  "accent": "#EAC66F",
  "headgear": "pony",
  "uniform": "ace",
  "long": true,
  "pack": false
 },
 "gym-grass": {
  "shirt": [
   "#56754C",
   "#94B276"
  ],
  "hair": [
   "#415B42",
   "#77935D"
  ],
  "skin": [
   "#E2B995",
   "#A87558"
  ],
  "pants": "#626C42",
  "pantsLight": "#9BA16C",
  "shoe": "#6F593B",
  "accent": "#E1C985",
  "headgear": "straw",
  "uniform": "garden",
  "long": true,
  "pack": false
 },
 "gym-water": {
  "shirt": [
   "#287C9A",
   "#78C6D4"
  ],
  "hair": [
   "#315E75",
   "#5F9CAE"
  ],
  "skin": [
   "#CE9B70",
   "#956445"
  ],
  "pants": "#2C6280",
  "pantsLight": "#66AFC3",
  "shoe": "#286D86",
  "accent": "#E2F4EF",
  "headgear": "visor",
  "uniform": "swim",
  "long": false,
  "pack": false
 },
 "gym-venom": {
  "shirt": [
   "#65467E",
   "#A580B5"
  ],
  "hair": [
   "#533B61",
   "#8F659B"
  ],
  "skin": [
   "#E8B9A5",
   "#AE7D78"
  ],
  "pants": "#3D354A",
  "pantsLight": "#725B81",
  "shoe": "#704679",
  "accent": "#C7A3D2",
  "headgear": "pony",
  "uniform": "venom",
  "long": true,
  "pack": false
 },
 "gym-rock": {
  "shirt": [
   "#836641",
   "#C6A46E"
  ],
  "hair": [
   "#47392F",
   "#7B654F"
  ],
  "skin": [
   "#BC895F",
   "#86583E"
  ],
  "pants": "#90754E",
  "pantsLight": "#C4A57C",
  "shoe": "#624C34",
  "accent": "#E8C58B",
  "headgear": "headband",
  "uniform": "rock",
  "long": false,
  "pack": false
 },
 "gym-fire": {
  "shirt": [
   "#A44834",
   "#E18B4E"
  ],
  "hair": [
   "#51322D",
   "#A34F37"
  ],
  "skin": [
   "#D8A477",
   "#A66B49"
  ],
  "pants": "#423D43",
  "pantsLight": "#75605D",
  "shoe": "#713E32",
  "accent": "#F5B65F",
  "headgear": "spikes",
  "uniform": "fire",
  "long": false,
  "pack": false
 },
 "gym-ice": {
  "shirt": [
   "#637EAE",
   "#A7C4E4"
  ],
  "hair": [
   "#8394B7",
   "#D0DAEE"
  ],
  "skin": [
   "#F0C9B2",
   "#C09083"
  ],
  "pants": "#455A78",
  "pantsLight": "#7C97B5",
  "shoe": "#7092BD",
  "accent": "#EDF1EF",
  "headgear": "beanie",
  "uniform": "ice",
  "long": true,
  "pack": false
 },
 "gym-flying": {
  "shirt": [
   "#3E6C9E",
   "#81B5D7"
  ],
  "hair": [
   "#B18A4E",
   "#E3C279"
  ],
  "skin": [
   "#E2B187",
   "#A97551"
  ],
  "pants": "#9F8C67",
  "pantsLight": "#D3BC94",
  "shoe": "#65533E",
  "accent": "#E8D9BB",
  "headgear": "goggles",
  "uniform": "flight",
  "long": false,
  "pack": false
 },
 "gym-ghost": {
  "shirt": [
   "#665073",
   "#A28AB0"
  ],
  "hair": [
   "#49394F",
   "#826B8A"
  ],
  "skin": [
   "#E4B9A7",
   "#AA7E76"
  ],
  "pants": "#423C51",
  "pantsLight": "#736681",
  "shoe": "#4C4059",
  "accent": "#C9B0D3",
  "headgear": "widehat",
  "uniform": "cloak",
  "long": true,
  "pack": false
 }
});
// Batch 6: original Hoshino everyday resident designs.
const residentDesigns=Object.freeze({
 "young-boy": {
  "shirt": [
   "#426F53",
   "#83A66B"
  ],
  "hair": [
   "#63412D",
   "#A47850"
  ],
  "skin": [
   "#E9B890",
   "#B47E61"
  ],
  "pants": "#68745B",
  "pantsLight": "#A2A98B",
  "shoe": "#554D43",
  "head": "messy",
  "clothes": "shorts",
  "accent": "#E5C987",
  "stature": 0.84,
  "long": false,
  "hat": false,
  "pack": false,
  "apron": false,
  "glasses": false
 },
 "young-girl": {
  "shirt": [
   "#8372A8",
   "#C0A9D4"
  ],
  "hair": [
   "#3D3442",
   "#78627A"
  ],
  "skin": [
   "#CB906C",
   "#976044"
  ],
  "pants": "#846D9B",
  "pantsLight": "#C6A9D2",
  "shoe": "#6A5360",
  "head": "pigtails",
  "clothes": "dress",
  "accent": "#F3E2BE",
  "stature": 0.84,
  "long": false,
  "hat": false,
  "pack": false,
  "apron": false,
  "glasses": false
 },
 "teen-boy": {
  "shirt": [
   "#354E72",
   "#6C8EAE"
  ],
  "hair": [
   "#473D34",
   "#8C7759"
  ],
  "skin": [
   "#EAC09D",
   "#BC876C"
  ],
  "pants": "#A18B62",
  "pantsLight": "#C2AB82",
  "shoe": "#4D5964",
  "head": "fringe",
  "clothes": "hoodie",
  "accent": "#C4D4DC",
  "stature": 0.94,
  "long": false,
  "hat": false,
  "pack": false,
  "apron": false,
  "glasses": false
 },
 "teen-girl": {
  "shirt": [
   "#AA5C5D",
   "#E39787"
  ],
  "hair": [
   "#6F4538",
   "#AE7954"
  ],
  "skin": [
   "#DDA482",
   "#A66F58"
  ],
  "pants": "#466C88",
  "pantsLight": "#7496B0",
  "shoe": "#F0DCC8",
  "head": "pony",
  "clothes": "denim",
  "accent": "#F4D7BA",
  "stature": 0.94,
  "long": false,
  "hat": false,
  "pack": false,
  "apron": false,
  "glasses": false
 },
 "adult-man": {
  "shirt": [
   "#5B6747",
   "#9BA77A"
  ],
  "hair": [
   "#3C3C3F",
   "#6E6760"
  ],
  "skin": [
   "#BF8968",
   "#8A593F"
  ],
  "pants": "#444957",
  "pantsLight": "#757B86",
  "shoe": "#634B39",
  "head": "part",
  "clothes": "overshirt",
  "accent": "#D9D5BC",
  "stature": 1,
  "long": false,
  "hat": false,
  "pack": false,
  "apron": false,
  "glasses": false
 },
 "adult-woman": {
  "shirt": [
   "#B5A68B",
   "#F0E6CB"
  ],
  "hair": [
   "#523A3B",
   "#8F6262"
  ],
  "skin": [
   "#E8B592",
   "#B47A62"
  ],
  "pants": "#75444F",
  "pantsLight": "#AD7380",
  "shoe": "#5D494C",
  "head": "waves",
  "clothes": "skirt",
  "accent": "#D3A5A3",
  "stature": 1,
  "long": false,
  "hat": false,
  "pack": false,
  "apron": false,
  "glasses": false
 },
 "elder-man": {
  "shirt": [
   "#785B48",
   "#B39372"
  ],
  "hair": [
   "#8C9193",
   "#D2D0C7"
  ],
  "skin": [
   "#DEB496",
   "#AA7C67"
  ],
  "pants": "#51575D",
  "pantsLight": "#858D8E",
  "shoe": "#594B42",
  "head": "bald",
  "clothes": "cardigan",
  "accent": "#E3D7B9",
  "stature": 0.96,
  "long": false,
  "hat": false,
  "pack": false,
  "apron": false,
  "glasses": true
 },
 "elder-woman": {
  "shirt": [
   "#70556F",
   "#A788A0"
  ],
  "hair": [
   "#96949E",
   "#DCD7DB"
  ],
  "skin": [
   "#C99171",
   "#97634E"
  ],
  "pants": "#544D68",
  "pantsLight": "#89839F",
  "shoe": "#514454",
  "head": "bun",
  "clothes": "longskirt",
  "accent": "#E3C9B2",
  "stature": 0.94,
  "long": false,
  "hat": false,
  "pack": false,
  "apron": false,
  "glasses": false
 },
 "city-man": {
  "shirt": [
   "#3E6487",
   "#78A4C1"
  ],
  "hair": [
   "#30363D",
   "#646D75"
  ],
  "skin": [
   "#9B6D50",
   "#744A36"
  ],
  "pants": "#363D4F",
  "pantsLight": "#6B7488",
  "shoe": "#4D505B",
  "head": "crop",
  "clothes": "cityjacket",
  "accent": "#C9DBE0",
  "stature": 1,
  "long": false,
  "hat": false,
  "pack": false,
  "apron": false,
  "glasses": false
 },
 "city-woman": {
  "shirt": [
   "#386D70",
   "#77ABA6"
  ],
  "hair": [
   "#343037",
   "#6C5D60"
  ],
  "skin": [
   "#E3AB87",
   "#AF755A"
  ],
  "pants": "#525665",
  "pantsLight": "#888A9C",
  "shoe": "#694F45",
  "head": "bob",
  "clothes": "coat",
  "accent": "#CBB58C",
  "stature": 1,
  "long": false,
  "hat": false,
  "pack": false,
  "apron": false,
  "glasses": false
 },
 "country-man": {
  "shirt": [
   "#AF9670",
   "#E1CDA3"
  ],
  "hair": [
   "#704C36",
   "#B08758"
  ],
  "skin": [
   "#C28F6A",
   "#8E5F46"
  ],
  "pants": "#785A45",
  "pantsLight": "#AC8B66",
  "shoe": "#5A4634",
  "head": "wavy",
  "clothes": "linen",
  "accent": "#6B7858",
  "stature": 1,
  "long": false,
  "hat": false,
  "pack": false,
  "apron": false,
  "glasses": false
 },
 "country-woman": {
  "shirt": [
   "#738665",
   "#ADB99A"
  ],
  "hair": [
   "#493D35",
   "#8A7159"
  ],
  "skin": [
   "#A97A5A",
   "#80523B"
  ],
  "pants": "#C7B692",
  "pantsLight": "#E9DBBE",
  "shoe": "#715C48",
  "head": "braid",
  "clothes": "country",
  "accent": "#E3C79C",
  "stature": 1,
  "long": false,
  "hat": false,
  "pack": false,
  "apron": false,
  "glasses": false
 }
});
function namedProfile(id){
 if(!named[id])return null;
 const p=profile(named[id]); 
 const leaderStyle=id.startsWith('npc-gym-leader-')?id.slice(15):null;
 if(leaderStyle&&leaderDesigns[leaderStyle])Object.assign(p,{long:false,hat:false,pack:false,apron:false,glasses:false},leaderDesigns[leaderStyle],{leaderStyle});
 const paragonStyle=id.startsWith('npc-paragon-')?id.slice(12):null;
 if(paragonStyle&&paragonDesigns[paragonStyle])Object.assign(p,{long:false,hat:false,pack:false,apron:false,glasses:false},paragonDesigns[paragonStyle],{paragonStyle});
 const veilStyle=id.startsWith('npc-veil-')?id.slice(9):null;
 if(veilStyle&&veilDesigns[veilStyle])Object.assign(p,{long:false,hat:false,pack:false,apron:false,glasses:false},veilDesigns[veilStyle],{veilStyle});
 const jobStyle=id.startsWith('npc-job-')?id.slice(8):null;
 if(jobStyle&&jobDesigns[jobStyle])Object.assign(p,{long:false,hat:false,pack:false,apron:false,glasses:false},jobDesigns[jobStyle],{jobStyle});
 const trainerStyle=id.startsWith('npc-trainer-')?id.slice(12):null;
 if(trainerStyle&&trainerDesigns[trainerStyle])Object.assign(p,{long:false,hat:false,pack:false,apron:false,glasses:false},trainerDesigns[trainerStyle],{trainerStyle});
 const residentStyle=id.startsWith('npc-resident-')?id.slice(13):null;
 if(residentStyle&&residentDesigns[residentStyle])Object.assign(p,residentDesigns[residentStyle],{residentStyle});
 return p;
}
const directions=['down','left','right','up'];
function pixels(p,d='down',phase=0){
 const a=Array.from({length:H},()=>Array(W).fill(null)),side=d==='left'||d==='right',back=d==='up',step=[0,1,0,-1,0][phase]||0,ink='#30303c',sk=p.skin[0],sd=p.skin[1],hc=p.hair[0],hl=p.hair[1],shirt=p.shirt[0],light=p.shirt[1],pants=p.pants||'#454e60',pl=p.pantsLight||'#69768b',shoe=p.shoe||'#5c493b',cream='#f0e2bf',pack='#825e40',packL='#c19a66';
 const put=(x,y,c)=>{if(x<0||x>=W||y<0||y>=H)throw Error('out of bounds '+x+','+y);a[y][x]=c;};
 const r=(x,y,w,h,c)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)put(i,j,c)};
 const poly=(pts,c)=>{for(let y=Math.min(...pts.map(q=>q[1]));y<Math.max(...pts.map(q=>q[1]));y++)for(let x=0;x<W;x++){let inside=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [u,v]=pts[i],[s,t]=pts[j];if((v>y+.5)!==(t>y+.5)&&x+.5<(s-u)*(y+.5-v)/(t-v)+u)inside=!inside;}if(inside)put(x,y,c);}};
 const leg=(x,raised)=>{const y=raised?33:35,f=raised?42:44;poly([[x,y],[x+7,y],[x+8,f-3],[x+9,f-2],[x+9,f],[x-1,f],[x-1,f-3]],ink);r(x+1,y+1,5,f-y-4,pants);r(x+1,y+1,1,3,pl);r(x,f-3,8,2,shoe);r(x+1,f-3,3,1,'#9e7d58');};
 if(side){leg(step>0?18:7,!!step);leg(step>0?6:15,false);}else{leg(7,step<0);leg(18,step>0);}
 if(p.pack&&side){poly([[21,23],[27,23],[30,26],[30,35],[27,38],[21,36]],ink);poly([[23,24],[27,24],[29,27],[29,34],[26,36],[23,35]],pack);r(24,25,4,2,packL);r(25,29,3,4,packL);r(26,33,2,1,cream);}
 poly([[10,22],[22,22],[26,26],[25,33],[23,37],[9,37],[7,33],[6,26]],ink);
 poly([[11,23],[21,23],[24,26],[24,32],[22,35],[10,35],[8,32],[8,26]],shirt);
 poly([[10,24],[14,23],[14,34],[10,34],[9,30]],light);
 if(!back&&!side){r(14,24,4,2,cream);r(15,26,1,7,ink);r(16,27,1,5,light);r(10,32,3,1,light);r(19,32,3,1,light);}
 if(p.apron&&!back){if(side){r(9,26,4,9,cream);r(9,34,4,1,packL);}else{poly([[12,24],[20,24],[22,35],[10,35]],cream);r(12,32,8,1,packL);r(14,29,4,3,'#d4c59f');}}
 if(p.pack&&back){poly([[9,23],[23,23],[25,26],[25,34],[22,37],[10,37],[7,34],[7,26]],ink);poly([[10,24],[22,24],[24,26],[24,33],[21,35],[11,35],[8,33],[8,26]],pack);poly([[10,24],[22,24],[24,27],[22,29],[10,29],[8,27]],packL);r(15,28,2,4,cream);r(11,34,10,1,packL);}
 if(p.pack&&!back&&!side){r(9,25,2,9,pack);r(21,25,2,9,pack);r(9,28,2,1,packL);r(21,28,2,1,packL);}
 if(['researcher','assistant'].includes(p.role)&&!back&&!side){r(12,25,3,6,cream);r(18,25,3,6,cream);r(19,30,3,2,'#67858b');r(16,28,1,7,'#7f9999');}
 if(p.role==='guard'&&!back){r(side?10:19,27,3,2,'#e4ba69');r(side?10:13,34,7,1,ink);}
 if(p.role==='leader'&&!back){r(side?9:10,34,side?8:12,2,cream);r(side?12:15,34,2,2,'#b78c54');}
 const arm=(x,y)=>{poly([[x,y],[x+5,y],[x+6,y+7],[x+4,y+10],[x+1,y+10],[x-1,y+7]],ink);r(x+1,y+1,3,5,shirt);r(x+1,y+1,1,4,light);r(x+1,y+7,3,2,sk);};
 if(side)arm(12+step*2,25+(step<0?1:0));else{arm(3,25+(step>0?1:0));arm(24,25+(step<0?1:0));}
 // Original single-pixel head contours and face clusters.
 const top=5,sh=(pts,c)=>poly(pts.map(([x,y])=>[x,y+top]),c);
 sh([[10,0],[22,0],[26,3],[28,8],[28,14],[24,18],[21,19],[11,19],[7,17],[4,13],[4,7],[7,3]],ink);
 sh([[10,1],[21,1],[25,4],[27,8],[26,14],[23,17],[10,17],[6,13],[5,8],[8,4]],hc);
 sh([[11,2],[20,2],[24,4],[20,5],[13,4],[8,7],[7,5]],hl);
 r(11,top+3,6,1,hl);
 if(!back){
 if(side){sh([[7,8],[15,8],[18,11],[17,15],[14,18],[9,17],[6,14],[4,12],[6,10]],sd);sh([[7,8],[14,8],[16,11],[15,15],[12,17],[8,16],[5,12],[7,11]],sk);r(8,top+10,2,4,ink);r(6,top+14,3,1,sd);r(16,top+12,2,3,sd);r(16,top+12,1,2,sk);}
 else{sh([[8,8],[12,7],[15,8],[20,7],[24,9],[25,13],[22,17],[19,19],[13,19],[9,17],[7,13]],sd);sh([[9,9],[13,8],[17,9],[21,8],[24,10],[23,15],[20,17],[12,17],[9,15]],sk);r(10,top+10,2,4,ink);r(20,top+10,2,4,ink);r(9,top+14,3,1,sd);r(21,top+14,3,1,sd);r(15,top+17,3,1,sd);sh([[7,7],[13,5],[16,7],[12,10],[9,11]],hc);sh([[20,6],[25,7],[26,12],[23,10]],hc);}
 }else{r(9,top+7,2,7,hl);r(20,top+6,2,8,hl);}
 if(p.long){if(!side){sh([[4,11],[8,12],[10,18],[7,21],[3,18]],hc);sh([[24,11],[28,12],[29,18],[25,21],[22,18]],hc);r(5,top+15,1,3,hl);r(26,top+15,1,3,hl);}else{sh([[23,11],[28,12],[29,19],[25,21],[21,17]],hc);r(26,top+15,1,3,hl);}}
 if(p.hat){
 const cap=p.role==='farmer'?'#d9b777':p.role==='healer'?'#f4dfd4':light,brim=p.role==='guard'?'#30394e':shirt;
 sh([[10,-1],[22,-1],[26,1],[28,5],[28,8],[4,8],[4,5],[7,1]],ink);sh([[10,0],[22,0],[25,2],[26,6],[6,6],[6,4],[8,2]],cap);r(10,top+1,11,1,cream);
 if(side){sh([[3,6],[22,6],[20,10],[2,10],[1,8]],ink);r(2,top+7,18,2,brim);}else{sh([[4,6],[28,6],[29,9],[3,9]],ink);r(5,top+7,22,1,brim);}
 if(p.role==='healer'&&!back){r(14,top+2,4,1,'#b85f69');r(15,top+1,2,3,'#b85f69');}
 }
 if(p.glasses&&!back){if(side){r(7,top+9,5,1,ink);r(7,top+13,5,1,ink);r(7,top+10,1,3,ink);r(11,top+10,1,3,ink);r(12,top+10,6,1,ink);}else{for(const x of [8,18]){r(x,top+9,6,1,ink);r(x,top+14,6,1,ink);r(x,top+10,1,4,ink);r(x+5,top+10,1,4,ink);}r(14,top+11,4,1,ink);}}
 // Original occupational clothing, hair silhouettes and accessories. All
 // directions use the same anchor and four walking poses as the player.
 if(p.leaderStyle){
  const t=p.leaderStyle,ac=p.accent,off=step===0?0:step>0?1:-1;
  const dot=(x,y,c)=>r(x,y,1,1,c);
  const band=(x,y,w,c)=>r(x,y,w,1,c);
  if(t==='grass'){
   if(!side){poly([[4,9],[8,7],[9,18],[8,24],[4,23],[2,19]],hc);poly([[24,8],[28,10],[30,19],[28,24],[24,21]],hc);band(4,13,2,hl);band(26,14,2,hl);}
   else {poly([[23,9],[28,10],[30,16],[29,22],[26,24],[23,19]],hc);r(27,13,1,5,hl);}
   const fx=side?23:24;dot(fx,9,'#F0E5CF');dot(fx-1,10,'#F0E5CF');dot(fx+1,10,'#F0E5CF');dot(fx,11,'#F0E5CF');dot(fx,10,'#D5B65D');dot(fx+2,12,ac);
   if(!back&&!side){r(14,25,4,8,'#F0E5CF');r(10,31,3,4,'#74503A');r(19,31,3,4,'#74503A');dot(11,30,ac);dot(20,30,ac);}
  }else if(t==='water'){
   poly([[8,7],[13,3],[20,4],[25,7],[21,8],[13,7],[9,10]],hc);band(13,5,6,hl);
   if(!back){band(side?9:9,27,side?8:14,ac);band(side?10:10,32,side?7:12,ac);if(!side)r(14,24,4,6,'#D9E5E9');}
   else{band(10,27,12,ac);band(11,29,10,'#82C4D5');}
  }else if(t==='venom'){
   if(!side){poly([[4,8],[8,8],[9,21],[5,23],[3,19]],hc);poly([[24,8],[28,9],[30,20],[26,24],[23,22]],hc);r(26,11,1,7,hl);}
   else{poly([[23,8],[28,10],[30,20],[25,23]],hc);r(26,11,1,7,hl);}
   if(!back&&!side){r(10,31,4,5,'#383540');r(11,32,2,3,'#A67BC3');r(19,31,4,5,'#383540');r(20,32,2,3,ac);band(10,31,4,'#CDD0D0');band(19,31,4,'#CDD0D0');}
   if(back){r(11,26,10,6,'#42334F');band(12,27,8,ac);}
  }else if(t==='rock'){
   if(!back){if(side){r(7,21,6,2,hc);r(12,20,3,3,hc);}else{poly([[9,20],[13,22],[19,22],[23,20],[22,23],[19,25],[13,25],[10,23]],hc);band(14,23,4,hl);}}
   const gx=side?7:9;band(gx,7,side?12:14,'#BCA487');r(gx,6,5,3,'#30303C');r(gx+1,7,3,1,'#A9BCC2');if(!side){r(18,6,5,3,'#30303C');r(19,7,3,1,'#A9BCC2');}
   if(!back&&!side){r(13,26,6,7,ac);r(9,30,4,5,'#90755C');r(19,30,4,5,'#90755C');}
   if(!side){r(5,26,3,5,ac);r(24,26,3,5,ac);}
  }else if(t==='fire'){
   poly([[5,11],[8,5],[6,3],[14,5],[17,1],[20,5],[25,3],[25,7],[29,9],[24,11]],hc);band(13,5,5,hl);dot(18,3,hl);band(8,8,5,hl);
   if(!back&&!side){r(13,27,6,6,'#343039');band(10,34,12,ac);r(19,35,3,4,'#D56635');r(10,25,4,2,'#30303C');r(18,25,4,2,'#30303C');dot(11,25,ac);dot(19,25,ac);}
   else{band(side?9:10,34,side?9:12,ac);}
  }else if(t==='ice'){
   poly([[7,8],[10,4],[15,3],[17,5],[22,3],[26,7],[24,9],[18,7],[12,7]],hc);band(12,5,5,hl);band(19,5,4,hl);
   poly([[6,23],[10,21],[13,23],[19,23],[22,21],[26,23],[25,27],[20,26],[12,26],[7,27]],ac);band(10,24,12,'#D4E7EC');
   if(!side){poly([[9,34],[13,34],[13,39],[8,39]],shirt);poly([[19,34],[23,34],[24,39],[19,39]],shirt);band(9,37,4,ac);band(19,37,4,ac);}
   if(!back&&!side)r(15,26,2,10,'#354957');
  }else if(t==='flying'){
   const yy=off>0?1:0;
   poly([[22,5],[27,5],[30,8],[30,14+yy],[27,20+yy],[24,17+yy],[26,11],[22,9]],hc);r(27,8,1,5,hl);band(23,6,4,ac);
   const gx=side?7:9;band(gx,7,side?12:14,'#5E6876');r(gx,5,5,3,'#30303C');r(gx+1,6,3,1,'#B9D7E7');if(!side){r(18,5,5,3,'#30303C');r(19,6,3,1,'#B9D7E7');}
   band(side?9:10,24,side?12:12,ac);poly([[20,24],[24,24],[28,27+yy],[27,30+yy],[23,29],[21,26]],ac);dot(27,28+yy,'#B5A1C8');
  }else if(t==='ghost'){
   const yy=off>0?1:0;
   if(back){poly([[10,10],[22,10],[24,20],[20,27+yy],[16,29+yy],[12,26+yy],[8,20]],hc);r(15,18,2,7,hl);band(14,20,4,ac);}
   else if(side){poly([[24,9],[28,10],[29,20],[27,27+yy],[23,25+yy],[22,18]],hc);r(26,14,1,8,hl);}
   else{poly([[4,10],[8,11],[10,25],[6,24],[3,18]],hc);poly([[24,10],[27,10],[30,18],[26,26],[23,23]],hc);}
   if(!side){poly([[8,28],[13,29],[13,39],[8,40],[6,36]],shirt);poly([[19,29],[24,28],[26,36],[24,40],[19,39]],shirt);band(8,37,5,ac);band(19,37,5,ac);}
   if(!back&&!side){r(13,25,2,9,'#82768F');r(18,25,2,9,'#82768F');band(11,34,10,ac);for(let k=0;k<4;k++)dot(10+k,28+k,ac);dot(14,31,ac);}
  }
 }
 // Original Paragon costume details: separate silhouettes, ceremonial badges,
 // direction-specific hair and cloth follow-through at the shared foot anchor.
 if(p.paragonStyle){
  const t=p.paragonStyle,gold='#D5AE72',pale='#F0DFCA',dark='#30303C',ac=p.accent;
  const sway=phase===1||phase===2?1:phase===3||phase===4?-1:0;
  const dot=(x,y,c)=>r(x,y,1,1,c);
  const badge=(x,y,c)=>{dot(x,y-1,c);dot(x-1,y,c);dot(x+1,y,c);dot(x,y+1,c);dot(x,y,'#F3D49A');};
  // Subtle pass-frame foot placement: each of the five atlas poses is distinct.
  if(phase===2||phase===4){const x=side?(phase===2?9:17):(phase===2?8:19);r(x,42,3,1,shoe);r(x,43,2,1,pl);}
  if(t==='veyra'){
   // Pinned bun, gold floral hairpiece and structured teal cape.
   if(back){poly([[9,4],[12,1],[20,1],[24,5],[25,11],[21,16],[12,16],[8,11]],dark);poly([[11,4],[15,2],[20,3],[23,7],[21,12],[13,13],[10,9]],hc);r(14,4,5,2,hl);badge(22,7,gold);}
   else if(side){poly([[20,4],[25,1],[29,5],[30,11],[26,16],[22,14]],dark);poly([[23,4],[27,3],[29,7],[27,13],[23,12]],hc);r(25,5,2,2,hl);badge(22,9,gold);r(23,11,1,4,gold);}
   else{poly([[7,8],[10,4],[17,3],[23,5],[26,10],[20,7],[14,9],[9,12]],hc);r(12,5,5,1,hl);badge(24,8,gold);r(25,10,1,4,gold);}
   if(back){poly([[8,24],[24,24],[29,37+sway],[26,40+sway],[6,40-sway],[3,37-sway]],dark);poly([[9,25],[23,25],[27,37+sway],[25,39+sway],[7,39-sway],[5,37-sway]],shirt);r(10,26,12,2,light);badge(16,29,gold);poly([[7,36-sway],[16,38],[25,36+sway],[25,38+sway],[16,39],[7,38-sway]],gold);}
   else if(side){poly([[21,24],[27,25],[30,37+sway],[25,39+sway],[21,34]],dark);poly([[22,25],[26,26],[29,37+sway],[25,37+sway],[22,32]],shirt);r(25,35+sway,3,1,gold);badge(23,28,gold);}
   else{poly([[7,24],[12,23],[11,29],[7,34],[3,33],[4,26]],shirt);r(5,25,6,1,gold);badge(9,27,gold);poly([[13,24],[19,24],[18,32],[15,33]],pale);r(12,25,1,10,gold);r(19,25,1,10,gold);r(10,34,12,2,'#282C39');r(15,34,3,2,gold);}
  }else if(t==='kael'){
   // Swept red hair, cropped martial jacket, wrapped cuffs and belt.
   poly([[5,10],[8,5],[6,3],[13,5],[16,1],[20,4],[25,2],[24,7],[29,9],[25,12],[20,7],[13,8],[9,12]],hc);r(12,5,5,1,hl);r(19,5,4,1,hl);dot(16,3,hl);r(8,8,3,1,hl);
   if(!side){r(5,27,3,3,pale);r(24,27,3,3,pale);r(5,31,3,3,dark);r(24,31,3,3,dark);}
   if(!back&&!side){poly([[13,24],[19,24],[20,33],[12,33]],dark);r(14,25,4,3,pale);r(11,25,1,8,gold);r(21,25,1,7,gold);badge(21,27,gold);r(10,34,12,2,dark);r(15,34,3,2,'#C6BDB0');r(9,35,3,4,'#725543');}
   else if(back){r(10,25,12,1,gold);badge(16,28,gold);r(10,34,12,2,dark);}
   else{r(9,26,8,1,gold);r(12,30,3,2,pale);r(10,34,9,2,dark);}
  }else if(t==='nyra'){
   // Violet long hair, lavender flower, glasses and a formal haori with notebook.
   if(back){poly([[6,11],[26,11],[28,21],[25,30+sway],[17,32+sway],[9,28],[4,21]],dark);poly([[7,12],[25,12],[26,22],[23,29+sway],[16,30+sway],[10,27],[6,21]],hc);r(11,15,2,10,hl);r(21,14,2,11,hl);}
   else if(side){poly([[22,9],[28,10],[30,20],[29,29+sway],[25,30+sway],[21,23]],hc);r(26,14,2,10,hl);}
   else{poly([[4,10],[8,12],[10,26],[7,29+sway],[3,25]],hc);poly([[24,10],[28,12],[30,25],[26,30+sway],[22,24]],hc);r(5,15,1,8,hl);r(26,15,1,8,hl);}
   badge(side?24:25,10,'#C4A2DD');dot(side?24:25,10,gold);r(side?25:26,12,1,4,ac);
   if(!side){poly([[6,26],[10,25],[12,34],[9,39+sway],[4,36]],light);poly([[22,25],[26,26],[28,36],[23,39-sway],[20,34]],light);r(6,34,4,1,ac);r(22,34,4,1,ac);}
   if(!back&&!side){poly([[12,24],[20,24],[18,33],[14,33]],'#EEE8E9');r(10,33,12,3,dark);r(15,33,3,2,gold);r(8,29,6,9,'#40334F');r(9,30,4,7,'#615072');badge(11,33,gold);}
   else if(side){r(8,30,6,8,'#40334F');r(9,31,4,6,'#615072');badge(11,33,gold);}
   else{r(10,34,12,2,'#40334F');r(13,35,6,3,ac);}
  }else if(t==='soren'){
   // Distinct silver temples, ivory formal coat and navy layered uniform.
   poly([[6,10],[8,5],[14,3],[21,4],[26,7],[28,11],[24,9],[19,7],[13,8],[9,12]],hc);r(11,5,7,1,hl);poly([[5,9],[9,8],[12,8],[10,12],[7,13]],'#C7D2DF');poly([[22,8],[26,9],[27,13],[24,12]],'#C7D2DF');
   if(!side){poly([[8,24],[12,24],[13,34],[11,40+sway],[6,39+sway],[5,33]],shirt);poly([[20,24],[24,24],[27,33],[26,39-sway],[21,40-sway],[19,34]],shirt);r(7,36,4,1,gold);r(21,36,4,1,gold);}
   if(!back&&!side){poly([[13,24],[19,24],[21,33],[11,33]],'#313D57');poly([[12,24],[14,24],[20,31],[19,33]],gold);badge(10,27,gold);r(10,34,12,2,'#313D57');r(15,34,3,2,gold);r(18,35,1,4,gold);}
   else if(back){r(10,26,12,2,'#D2C6B6');badge(16,30,gold);r(11,35,10,1,'#313D57');}
   else{r(10,26,9,1,gold);badge(12,28,gold);r(10,34,9,2,'#313D57');}
  }
 }
 // Directorate visual identity: a restrained silver split-diamond survey insignia,
 // cool slate field uniforms and rank-specific equipment, not legacy faction art.
 if(p.veilStyle){
  const t=p.veilStyle,ac=p.accent,dark='#263039',silver='#C9D6D4',sway=phase===1||phase===2?1:phase===3||phase===4?-1:0;
  const dot=(x,y,c)=>r(x,y,1,1,c);
  const insignia=(x,y)=>{dot(x,y-2,silver);dot(x-1,y-1,silver);dot(x+1,y-1,silver);dot(x-2,y,silver);dot(x+2,y,silver);dot(x-1,y+1,silver);dot(x+1,y+1,silver);dot(x,y+2,silver);};
  if(phase===2||phase===4){const x=side?(phase===2?9:17):(phase===2?8:19);r(x,42,3,1,shoe);r(x,43,2,1,pl);}
  if(t==='commander'){
   // Silver temples, structured high collar and long charcoal command coat.
   poly([[6,10],[8,5],[15,3],[22,4],[27,8],[26,11],[20,7],[14,8],[9,12]],hc);r(12,5,6,1,hl);
   poly([[5,9],[9,8],[11,10],[9,13],[6,13]],hl);if(!side)poly([[23,9],[26,9],[27,13],[24,12]],hl);
   if(!side){poly([[8,25],[13,25],[13,34],[11,40+sway],[6,39+sway],[5,33]],dark);poly([[19,25],[24,25],[27,33],[26,39-sway],[21,40-sway],[19,34]],dark);r(7,36,4,1,light);r(21,36,4,1,light);}
   if(!back&&!side){poly([[10,24],[14,22],[16,26],[19,22],[23,24],[20,29],[13,29]],light);r(15,27,2,8,'#9CABA9');r(10,34,12,2,dark);r(15,34,3,2,silver);insignia(21,28);}
   else if(back){r(10,25,12,2,light);insignia(16,29);r(11,35,10,1,ac);}
   else{r(9,24,10,2,light);insignia(13,28);r(10,34,9,2,dark);}
  }else if(t==='research-chief'){
   // Glasses, violet bob, laboratory coat and compact resonance tablet.
   if(!side){poly([[4,9],[8,9],[10,23],[6,25],[3,20]],hc);poly([[24,9],[28,10],[30,20],[26,25],[22,22]],hc);r(26,13,1,6,hl);}
   else{poly([[23,9],[28,10],[30,21],[26,25],[22,20]],hc);r(26,13,1,7,hl);}
   if(!side){poly([[8,27],[13,27],[13,36],[11,40+sway],[7,39+sway]],shirt);poly([[19,27],[24,27],[25,39-sway],[21,40-sway],[19,36]],shirt);r(9,36,3,1,ac);r(20,36,3,1,ac);}
   if(!back&&!side){poly([[12,24],[20,24],[18,34],[14,34]],'#49576B');r(11,25,2,6,'#F0EFDF');r(19,25,2,6,'#F0EFDF');insignia(21,28);r(8,30,6,8,dark);r(9,31,4,5,ac);dot(11,35,'#DCE7DF');}
   else if(side){r(8,30,6,8,dark);r(9,31,4,5,ac);}
   else{r(10,26,12,1,ac);insignia(16,30);}
  }else if(t==='security-captain'){
   // Close-cropped hair, armored-looking work vest and distinct rank bars.
   poly([[7,10],[8,5],[12,4],[21,4],[25,6],[27,10],[22,8],[10,8]],hc);r(11,5,10,1,hl);
   if(!back){if(side){r(7,20,6,2,hc);}else{poly([[9,20],[13,22],[19,22],[23,20],[22,23],[19,25],[13,25],[10,23]],hc);}}
   if(!side){r(4,25,5,5,dark);r(23,25,5,5,dark);r(5,26,3,1,ac);r(24,26,3,1,ac);r(5,28,3,1,ac);r(24,28,3,1,ac);}
   if(!back&&!side){r(11,26,10,7,dark);r(12,27,3,4,light);r(17,27,3,4,light);insignia(16,26);r(9,34,14,2,dark);r(15,34,3,2,silver);r(20,35,4,3,'#4B505B');}
   else if(back){r(10,26,12,7,dark);insignia(16,29);r(10,34,12,2,ac);}
   else{r(9,26,8,7,dark);r(10,27,6,1,ac);r(10,34,9,2,dark);}
  }else{
   // Shared survey uniform, two independently designed heads and field packs.
   if(t==='operative-male'){poly([[6,10],[9,5],[14,3],[21,5],[26,8],[25,11],[19,7],[12,9],[8,12]],hc);r(12,5,6,1,hl);}
   else{
    if(side){poly([[22,8],[27,9],[30,15],[29,22+sway],[26,24+sway],[23,18]],hc);r(26,13,1,6,hl);}
    else if(back){poly([[11,12],[21,12],[23,19],[21,26+sway],[16,29+sway],[12,25],[9,19]],hc);r(15,17,2,7,hl);r(14,19,4,1,ac);}
    else{poly([[4,10],[8,11],[9,20],[6,24],[3,20]],hc);poly([[24,10],[28,11],[30,20],[26,24],[23,20]],hc);r(26,12,1,6,hl);}
   }
   if(back){poly([[10,24],[22,24],[25,27],[24,35],[21,37],[11,37],[8,34],[8,27]],dark);r(11,25,10,3,light);r(11,29,10,5,shirt);insignia(16,31);r(14,35,4,1,ac);}
   else if(side){poly([[23,24],[28,25],[30,29],[29,36],[24,37],[21,33]],dark);r(24,26,4,3,light);r(25,30,3,4,shirt);r(25,34,3,1,ac);r(9,26,8,1,ac);r(10,34,9,2,dark);}
   else{r(10,25,2,8,dark);r(20,25,2,8,dark);r(14,25,4,2,ac);insignia(19,29);r(10,34,12,2,dark);r(15,34,3,2,silver);r(8,35,4,3,light);}
  }
 }
 // Occupational headgear, work clothes and carried equipment.
 if(p.jobStyle){
 const t=p.jobStyle,ac=p.accent,head=p.headgear,item=p.item,dk='#34343C',sway=phase===1||phase===2?1:phase===3||phase===4?-1:0;
 const dot=(x,y,c)=>r(x,y,1,1,c);
 if(phase===2||phase===4){const x=side?(phase===2?9:17):(phase===2?8:19);r(x,42,3,1,shoe);r(x,43,2,1,pl);}
 if(['cap','helmet','bucket','straw','beanie'].includes(head)){
 const cap=head==='helmet'?ac:head==='straw'?'#D4B47B':head==='bucket'?light:head==='beanie'?shirt:light;
 poly([[9,3],[22,3],[27,7],[28,12],[4,12],[4,8]],dk);poly([[10,4],[21,4],[25,7],[26,10],[6,10],[7,7]],cap);r(11,5,9,1,head==='helmet'?'#F5D99A':ac);
 if(head==='straw'||head==='bucket'){r(2,11,28,2,dk);r(3,11,26,1,cap);}
 else if(head!=='beanie'){r(side?1:4,11,side?20:24,2,dk);r(side?2:5,11,side?18:22,1,cap);}
 else{r(5,10,22,3,light);r(6,12,20,1,dk);r(14,2,4,2,ac);}
 if(head==='helmet'&&!back){r(side?6:14,8,4,3,dk);r(side?7:15,9,2,1,'#FFF1C7');}
 }else if(head==='bun'){poly([[21,4],[25,1],[29,4],[30,10],[27,13],[22,12]],dk);poly([[23,4],[26,3],[28,5],[28,9],[24,11],[22,8]],hc);r(25,4,2,2,hl);dot(23,9,ac);}
 else if(head==='pony'){poly([[22,6],[27,5],[30,9],[30,16+sway],[27,24+sway],[23,22+sway],[25,14],[22,10]],hc);r(27,9,1,7,hl);r(23,6,4,2,ac);}
 else if(head==='headband'){r(6,9,20,2,ac);r(7,11,18,1,shirt);if(side){r(25,10,3,2,ac);r(27,12,1,3,ac);}}
 else if(head==='goggles'){r(7,8,18,1,dk);r(8,6,6,4,dk);r(9,7,4,2,'#A8CDD4');if(!side){r(18,6,6,4,dk);r(19,7,4,2,'#A8CDD4');}}
 else if(head==='short'){poly([[7,8],[10,4],[17,3],[23,5],[26,9],[21,7],[13,8],[9,11]],hc);r(12,5,7,1,hl);}
 if(t==='snow-patrol'){poly([[6,23],[10,21],[13,23],[19,23],[22,21],[26,23],[25,27],[20,26],[12,26],[7,27]],ac);if(!side){r(9,35,4,3,shirt);r(19,35,4,3,shirt);}}
 if(t==='village-elder'){if(!back&&!side){r(10,24,3,10,ac);r(19,24,3,10,ac);}if(!side){r(9,35,4,4,shirt);r(19,35,4,4,shirt);}}
 if(['quarry-worker','miner','boatwright','workshop-specialist'].includes(t)&&!back){r(side?9:10,26,2,8,dk);if(!side)r(20,26,2,8,dk);r(side?10:12,30,side?7:8,4,light);}
 if(['dock-worker','harbor-clerk','gate-attendant'].includes(t)&&!back){r(side?9:10,26,side?8:12,1,ac);if(!side)r(19,28,3,2,ac);}
 if(['surveyor','tour-guide','ranger'].includes(t)&&!back&&!side){r(10,28,4,4,light);r(19,28,3,4,light);dot(21,27,ac);}
 if(['glassworker','kiln-artisan','stone-carver'].includes(t)){if(!side){r(5,29,3,3,ac);r(24,29,3,3,ac);}if(!back&&!side)r(11,31,10,4,light);}
 if(['shopkeeper','market-vendor','basket-weaver'].includes(t)&&!back&&!side){r(12,27,8,8,ac);r(13,33,6,1,shirt);}
 if(['gardener','caretaker'].includes(t)&&!back&&!side){r(10,26,2,9,ac);r(20,26,2,9,ac);r(12,30,8,5,shirt);}
 if(['kite-maker','lantern-keeper','archivist'].includes(t)){if(!side){r(9,34,4,4,shirt);r(19,34,4,4,shirt);}if(!back&&!side){r(12,24,2,8,ac);r(18,24,2,8,ac);}}
 const x=side?7:23,y=31+(sway>0?1:0);
 if(!back){
 if(['ledger','clipboard','book','map'].includes(item)){r(x-1,y-2,7,8,dk);r(x,y-1,5,6,item==='book'?shirt:ac);r(x+1,y,3,1,item==='book'?ac:'#F1E8D5');r(x+1,y+2,3,1,'#8A7867');}
 else if(item==='basket'||item==='tackle'){r(x,y-2,4,2,dk);r(x-1,y,7,6,dk);r(x,y+1,5,4,ac);r(x,y+2,5,1,'#967044');r(x+1,y+1,1,4,'#967044');}
 else if(item==='watering'){r(x-1,y,6,6,dk);r(x,y+1,4,4,'#6B989A');r(x+5,y+1,3,1,'#6B989A');r(x+6,y,1,2,'#6B989A');}
 else if(item==='rope'){r(x,y-1,5,7,dk);r(x+1,y,3,5,ac);r(x+2,y+1,1,3,'#765E43');}
 else if(['ore','pot','glass','lantern'].includes(item)){const body=item==='ore'?'#A3A3A1':item==='pot'?'#B97850':item==='glass'?'#9ECED0':'#F5CF80';poly([[x+1,y-2],[x+4,y-2],[x+6,y+1],[x+5,y+5],[x,y+5],[x-1,y+1]],dk);r(x+1,y,4,4,body);dot(x+2,y+1,'#F4E4C3');if(item==='lantern'){r(x+1,y-3,4,1,dk);r(x+1,y+4,4,1,dk);}}
 else if(item==='kite'){poly([[x+2,y-4],[x+6,y],[x+2,y+4],[x-2,y]],dk);poly([[x+2,y-3],[x+5,y],[x+2,y+3],[x-1,y]],ac);r(x+2,y+4,1,4,shirt);}
 else if(item==='radio'){r(x,y-1,4,7,dk);r(x+1,y,2,2,ac);r(x+3,y-4,1,4,dk);}
 else if(['cane','broom','chisel','pick','tool'].includes(item)){r(x+2,y-2,2,10,'#83674E');if(item==='cane')r(x,y-3,4,2,ac);else if(item==='broom')r(x,y+5,6,4,ac);else{r(x,y-3,6,2,dk);r(x+1,y-3,4,1,'#D0D0CA');}}
 }else if(item!=='pack'){r(20,31,4,5,dk);r(21,32,2,3,ac);}
 }
 if(p.trainerStyle){
 const u=p.uniform,head=p.headgear,ac=p.accent,dk=ink,sway=phase===1||phase===2?1:phase===3||phase===4?-1:0;
 if(phase===2||phase===4){const x=side?(phase===2?9:17):(phase===2?8:19);r(x,42,3,1,shoe);r(x,43,2,1,pl);}
 if(['redcap','visor','fieldhat','straw','widehat','helmet','beanie'].includes(head)){
 const cap=head==='redcap'?'#A63F45':head==='straw'?'#D5B77D':head==='helmet'?ac:head==='widehat'?'#4C4059':head==='visor'?ac:shirt;
 if(head==='visor'){r(5,10,22,3,dk);r(6,10,20,2,cap);r(side?1:4,12,side?19:24,1,light);}
 else{poly([[9,3],[22,3],[27,7],[28,11],[4,11],[4,8]],dk);poly([[10,4],[21,4],[25,7],[26,10],[6,10],[7,7]],cap);r(11,5,9,1,head==='redcap'?'#F2E8DB':light);
 if(['fieldhat','straw','widehat'].includes(head)){r(2,11,28,2,dk);r(3,11,26,1,ac);r(6,9,20,1,shirt);}
 else if(head==='beanie'){r(5,10,22,3,ac);r(6,12,20,1,dk);r(14,2,4,2,light);for(const x of [9,13,17,21])r(x,6,1,4,light);}
 else{r(side?1:4,11,side?20:24,2,dk);r(side?2:5,11,side?18:22,1,cap);}
 if(head==='redcap'&&!back){r(side?7:13,6,side?5:7,4,'#F2E8DB');r(side?8:15,7,2,2,shirt);}
 if(head==='helmet'&&!back){r(side?6:13,7,6,4,dk);r(side?7:14,8,4,2,'#FFF1C7');}}
 }else if(head==='pony'){poly([[22,6],[27,5],[30,9],[30,16+sway],[27,24+sway],[23,22+sway],[25,14],[22,10]],hc);r(27,9,1,7,hl);r(23,6,4,2,ac);}
 else if(head==='goggles'){poly([[7,8],[10,4],[17,3],[23,5],[26,9],[21,7],[13,8],[9,11]],hc);r(12,5,7,1,hl);if(back){r(7,9,18,2,dk);r(11,9,10,1,ac);}else{r(7,8,18,1,dk);r(8,6,6,4,dk);r(9,7,4,2,'#A8CDD4');if(!side){r(18,6,6,4,dk);r(19,7,4,2,'#A8CDD4');}}}
 else if(head==='headband'){r(6,9,20,2,ac);r(7,11,18,1,shirt);if(side)r(25,11,3,3,ac);}
 else if(head==='spikes'){poly([[5,10],[8,5],[11,6],[12,2],[16,6],[20,2],[23,6],[27,5],[29,12],[23,10],[18,8],[12,10]],hc);r(12,5,5,1,hl);r(21,6,4,1,hl);}
 if(u==='shorts'||u==='swim'){for(const x of (side?[9,17]:[9,20])){r(x,36,3,3,sk);r(x,39,3,1,sd);}if(u==='swim'){r(side?9:10,26,side?8:12,2,ac);if(!back&&!side){r(13,29,6,1,light);r(15,28,2,3,ac);}}else if(!back&&!side){r(13,25,6,7,ac);r(15,26,2,6,light);}}
 if(['pack','climb','scarf'].includes(u)){if(back){r(11,24,10,3,ac);r(12,29,8,2,light);}else if(!side){r(9,25,2,9,ac);r(21,25,2,9,ac);}if(u==='climb'){r(side?9:10,32,side?8:12,2,ac);if(!side)r(15,32,2,3,dk);}if(u==='scarf'){r(side?7:9,23,side?11:14,3,'#A94E4D');r(side?17:20,25,3,5,'#A94E4D');}}
 if(u==='vest'||u==='rock'){if(!back){r(side?9:12,25,side?5:8,8,dk);r(side?10:15,26,2,6,light);}if(!side)for(const x of [5,24]){r(x,28,3,3,sk);r(x,32,3,2,dk);}}
 if(u==='ace'){if(!back&&!side){r(10,25,2,9,ac);r(20,25,2,9,ac);r(13,24,6,2,'#EDE7D9');}else r(10,28,side?8:12,1,ac);r(10,34,12,1,ac);}
 if(u==='garden'){if(!back&&!side){r(11,29,10,6,ac);r(12,30,8,4,shirt);r(15,29,2,3,light);r(17,31,1,1,ac);}if(!side){r(5,32,3,3,shirt);r(24,32,3,3,shirt);}}
 if(u==='venom'){r(side?7:9,22,side?11:14,3,dk);if(!back&&!side){r(10,31,4,4,light);r(18,31,4,4,light);}if(!side){r(5,32,3,3,ac);r(24,32,3,3,ac);}}
 if(u==='fire'){r(side?9:10,26,side?8:12,2,ac);if(!back&&!side){r(11,30,2,5,light);r(19,30,2,5,light);}else r(10,32,side?8:12,1,ac);}
 if(u==='ice'){poly([[6,23],[10,21],[13,23],[19,23],[22,21],[26,23],[25,27],[20,26],[12,26],[7,27]],ac);if(!side){r(5,32,3,2,ac);r(24,32,3,2,ac);r(9,35,4,3,light);r(19,35,4,3,light);}r(10,34,12,1,ac);}
 if(u==='flight'){r(side?7:9,23,side?11:14,2,ac);if(back||side){poly([[19,23],[25,24],[30,28+sway],[29,31+sway],[24,29],[20,26]],shirt);r(24,25,4,1,light);}else{r(10,28,4,4,light);r(19,28,3,4,light);}}
 if(u==='cloak'){poly([[7,24],[12,24],[15,27],[19,24],[25,24],[27,34],[24,38],[19,36],[12,36],[8,38],[5,34]],dk);poly([[8,25],[12,25],[15,28],[19,25],[24,25],[25,34],[23,36],[19,34],[12,34],[9,36],[7,34]],shirt);if(!back){r(side?10:14,26,side?3:4,8,ac);r(side?11:16,28,1,1,light);}else r(10,29,12,1,light);}
 }
 // Resident-specific hair, casual clothing and age silhouettes.
 if(p.residentStyle){
  const hd=p.head,cl=p.clothes,ac=p.accent,sw=phase===1||phase===2?1:phase===3||phase===4?-1:0;
  const dot=(x,y,c)=>r(x,y,1,1,c);
  if(phase===2||phase===4){const x=side?(phase===2?9:17):(phase===2?8:19);r(x,41,4,2,shoe);r(x,43,3,1,pl);}
  if(hd==='messy'||hd==='wavy'){
   poly([[5,11],[7,7],[7,4],[12,6],[15,2],[18,6],[22,3],[23,6],[27,5],[29,10],[24,12],[20,8],[12,9],[8,12]],hc);
   r(12,5,4,1,hl);r(20,6,4,1,hl);
  }else if(hd==='pigtails'){
   const tail=(x)=>{poly([[x,12],[x+4,11],[x+6,15],[x+5,22+sw],[x+2,24+sw],[x,20]],ink);poly([[x+1,13],[x+4,13],[x+5,16],[x+4,21+sw],[x+2,22+sw],[x+1,19]],hc);r(x+1,13,3,2,ac);};
   if(!side)tail(1);tail(25);
  }else if(hd==='fringe'){
   poly([[5,10],[8,6],[15,4],[23,5],[27,9],[25,14],[20,10],[16,11],[13,14],[8,12]],hc);r(10,7,9,1,hl);r(18,8,5,1,hl);
  }else if(hd==='pony'||hd==='braid'){
   if(back){poly([[12,12],[20,12],[24,18],[22,25+sw],[17,30+sw],[12,27],[10,20]],ink);poly([[13,13],[20,13],[22,19],[20,25+sw],[17,28+sw],[13,26],[12,20]],hc);r(14,14,5,2,ac);if(hd==='braid')for(let y=18;y<26;y+=3)r(15,y,4,1,hl);}
   else{poly([[22,6],[27,5],[30,9],[30,16+sw],[27,25+sw],[23,23+sw],[25,14],[22,10]],ink);poly([[24,7],[27,7],[29,10],[29,16+sw],[27,23+sw],[25,22+sw],[26,14]],hc);r(24,7,4,2,ac);r(27,11,1,5,hl);if(hd==='braid')for(let y=15;y<22;y+=3)r(25,y,3,1,hl);}
  }else if(hd==='part'||hd==='crop'){
   poly([[6,10],[8,6],[13,4],[22,4],[26,7],[27,10],[22,8],[15,8],[11,11],[8,12]],hc);r(12,5,hd==='crop'?8:5,1,hl);
   if(hd==='part')r(17,6,1,3,hl);
  }else if(hd==='waves'||hd==='bob'){
   if(!side){poly([[4,10],[8,10],[9,20],[11,24],[6,25],[3,20]],hc);poly([[24,10],[28,10],[30,20],[27,25],[22,24],[24,19]],hc);r(5,14,1,7,hl);r(26,14,1,7,hl);}
   else{poly([[23,9],[28,10],[30,19],[27,25],[22,22]],hc);r(26,13,1,8,hl);}
   if(hd==='waves'){dot(7,23,hl);dot(25,24,hl);}else if(!back&&!side){r(6,9,8,2,hc);r(20,9,6,2,hc);}
  }else if(hd==='bald'){
   poly([[9,6],[14,5],[21,5],[24,8],[24,12],[20,11],[12,11],[8,12]],sk);r(11,6,9,1,sd);r(5,12,3,4,hc);r(24,12,3,4,hc);
   if(!back&&!side){r(10,21,4,1,sd);r(19,21,3,1,sd);}
  }else if(hd==='bun'){
   poly([[21,5],[25,1],[29,4],[30,10],[27,13],[22,12]],ink);poly([[23,4],[26,3],[28,5],[28,9],[24,11],[22,8]],hc);r(25,4,2,2,hl);dot(23,9,ac);
   if(!back&&!side){r(11,20,2,1,sd);r(20,20,2,1,sd);}
  }
  if(cl==='shorts'){for(const x of (side?[9,17]:[9,20])){r(x,36,4,3,sk);r(x,39,4,1,sd);}r(10,28,side?8:12,2,light);if(!back&&!side)r(13,31,6,3,ac);}
  if(['dress','denim','skirt','longskirt','country'].includes(cl)){
   const hem=cl==='longskirt'?41:cl==='dress'?39:cl==='denim'?37:40;
   const lx=side?8:7,rx=side?23:25;
   poly([[11,32],[21,32],[rx,hem-2],[rx-1,hem],[lx+1,hem],[lx,hem-2]],ink);
   poly([[12,33],[20,33],[rx-2,hem-2],[rx-2,hem-1],[lx+2,hem-1],[lx+2,hem-2]],cl==='dress'?shirt:pants);
   r(lx+3,hem-2,rx-lx-6,1,cl==='dress'?light:pl);
   if(cl==='dress'){r(10,32,12,2,ac);if(!back&&!side){dot(12,27,ac);dot(20,27,ac);}}
   if(cl==='denim'){r(10,33,12,1,pl);if(!back&&!side)r(15,34,2,2,ac);}
   if(cl==='country'){r(10,33,12,1,ac);if(!back&&!side){r(13,25,6,2,ac);r(14,27,4,1,light);}}
   if(cl==='longskirt'){r(10,33,12,1,light);if(!back&&!side){r(11,25,2,7,ac);r(19,25,2,7,ac);}}
  }
  if(cl==='hoodie'){if(back){poly([[9,23],[23,23],[22,29],[16,32],[10,29]],light);r(12,24,8,2,shirt);}else if(!side){r(13,24,6,2,ac);r(13,27,1,4,ac);r(18,27,1,4,ac);r(11,31,10,3,light);}else r(19,24,4,4,light);}
  if(['overshirt','cardigan','cityjacket','coat','linen'].includes(cl)){
   if(!back&&!side){r(13,25,6,8,ac);r(10,25,2,9,light);r(20,25,2,9,light);r(15,28,2,1,shirt);r(15,32,2,1,shirt);}
   else if(back){r(10,25,12,1,light);r(15,28,2,6,shirt);}
   else{r(9,26,7,1,light);r(12,29,2,5,ac);}
   if(cl==='cityjacket')r(10,34,12,1,ac);
   if(cl==='linen'&&!side){r(5,29,3,3,sk);r(24,29,3,3,sk);r(5,28,3,1,ac);r(24,28,3,1,ac);}
   if(cl==='coat'){poly([[20,28],[24,28],[27,36+sw],[25,39+sw],[20,38+sw]],ink);poly([[21,29],[23,29],[25,36+sw],[24,37+sw],[21,37+sw]],ac);if(!back&&!side)poly([[11,24],[13,24],[23,32],[22,34]],ac);}
   if(cl==='cardigan'&&!back){const x=side?6:26;r(x,32,2,11,'#785B48');r(x-2,31,4,2,ac);}
  }
  // Keep shorter residents on the common foot anchor.
  if(p.stature<1){const old=a.map(row=>row.slice()),scale=p.stature;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const ox=Math.floor(16+(x-16)/scale),oy=Math.floor(43+(y-43)/scale);a[y][x]=old[oy]?.[ox]??null;}}
 }
 return d==='right'?a.map(row=>row.slice().reverse()):a;
}
const roles=['resident','mother','researcher','labassistant','healer','shopkeeper','rival','leader','trainer','farmer','guard','sailor'];
const catalog=[...roles.flatMap((kind,i)=>[0,1,2].map(v=>({id:'generic-'+kind+'-'+v,kind,seed:i*119+v*37+5}))),...Object.keys(named).map(id=>({id,named:true}))];
function sheet(entry){const p=entry.named?namedProfile(entry.id):profile(entry),out=Array.from({length:192},()=>Array(160).fill(null));for(let row=0;row<4;row++)for(let c=0;c<5;c++){const q=pixels(p,directions[row],c);for(let y=0;y<H;y++)for(let x=0;x<W;x++)out[row*H+y][c*W+x]=q[y][x];}return out;}
// Named assets use published sheets; generic actors retain their deterministic individual palettes.
const imageCache=new Map(),frameCache=new Map(),LIMIT=384;
function namedImage(id){
 if(!named[id]||typeof root.Image!=='function')return null;
 if(!imageCache.has(id)){const im=new root.Image();imageCache.set(id,im);im.src='assets/npc-styles-hd/'+id+'.png?v='+(id.startsWith('npc-resident-')?'11.27.21-residents':id.startsWith('npc-trainer-')?'11.27.20-trainers':id.startsWith('npc-job-')?'11.27.19-jobs':id.startsWith('npc-veil-')?'11.27.18-veil':id.startsWith('npc-paragon-')?'11.27.17-paragon':id.startsWith('npc-gym-leader-')?'11.27.16-lineup':'11.25.3');}return imageCache.get(id);
}
// Fractional distance phase is shared with the player; integer atlas poses remain
// unchanged. Fall back to elapsed time only when no movement geometry is known.
function strideFor(n,now){
 if(!n.walking)return 0;
 if(Number.isFinite(n.gaitPhase))return ((n.gaitPhase%4)+4)%4;
 const motion=root.CRITTERS_ACTOR_VISUALS?.npcMotion(n,now);
 if(motion&&Number.isFinite(n.fromX)&&Number.isFinite(n.fromY)&&Number.isFinite(n.walkStart)){
  return root.CRITTERS_PLAYER_STYLES?.stridePhase(motion.distance,'walk')??((motion.distance*2%4+4)%4);
 }
 return Math.max(0,now-(n.walkStart||0))/85%4;
}
function phaseFor(n,now){return n.walking?1+Math.floor(strideFor(n,now)):0;}
function frameRect(d,phase){const row=Math.max(0,directions.indexOf(d)),col=Math.max(0,Math.min(4,Math.floor(phase)||0));return {sx:col*W,sy:row*H,sw:W,sh:H};}
function canvasFor(p,d,phase){
 const key=JSON.stringify([p.role,p.shirt,p.skin,p.hair,p.long,p.hat,p.pack,p.apron,p.glasses,p.leaderStyle,p.paragonStyle,p.veilStyle,p.jobStyle,p.trainerStyle,p.residentStyle,d,phase]);
 if(frameCache.has(key)){const a=frameCache.get(key);frameCache.delete(key);frameCache.set(key,a);return a;}
 const canvas=root.document.createElement('canvas');canvas.width=W;canvas.height=H;const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
 const q=pixels(p,d,phase);for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(q[y][x]){c.fillStyle=q[y][x];c.fillRect(x,y,1,1);}
 frameCache.set(key,canvas);if(frameCache.size>LIMIT)frameCache.delete(frameCache.keys().next().value);return canvas;
}
function draw(ctx,n,x,y,area='',now=0,id=null,reduced=false){
 const d=directions.includes(n.face)?n.face:'down',phase=phaseFor(n,now),im=id?namedImage(id):null;
 const styles=root.CRITTERS_PLAYER_STYLES,pose=styles?.stridePose(n.walking?'walk':'idle',strideFor(n,now),d,reduced)||{lift:0,tilt:0};
 ctx.save();ctx.translate(x,y-pose.lift);ctx.rotate(pose.tilt);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 if(im?.complete&&im.naturalWidth===160&&im.naturalHeight===192){
  const q=frameRect(d,phase),frame=styles?.smoothFrame(im,q);
  if(frame)ctx.drawImage(frame,-16,-44,32,48);else ctx.drawImage(im,q.sx,q.sy,q.sw,q.sh,-16,-44,32,48);
 }else{
  const p=(id&&namedProfile(id))||profile(n,area),raw=canvasFor(p,d,phase);
  const frame=styles?.smoothFrame(raw,{sx:0,sy:0,sw:W,sh:H})||raw;
  ctx.drawImage(frame,-16,-44,32,48);
 }
 ctx.restore();return true;
}
const api=Object.freeze({profile,namedProfile,pixels,sheet,catalog,directions,W,H,ANCHOR,SCALE,draw,phaseFor,strideFor,frameRect});
if(typeof module==='object'&&module.exports)module.exports=api;else root.CRITTERS_NPC_STYLES_HD=api;
})(typeof globalThis!=='undefined'?globalThis:this);
