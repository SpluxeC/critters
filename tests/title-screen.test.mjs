import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const html=read('index.html').toString();
const markup=html.match(/<section id="title"[^>]*>[\s\S]*?<\/section>/)?.[0]||'';
test('Critters title is subtitle-free and uses responsive original Hoshino art',()=>{
 assert.match(html,/<title>Critters<\/title>/);
 assert.match(markup,/<h1[^>]*>Critters<\/h1>/);
 assert.doesNotMatch(markup,/the beginning|menuSubtitle/i);
 assert.match(markup,/<source[^>]+media="\(orientation: landscape\)"[^>]+srcset="assets\/title\/hoshino-sunrise-landscape.webp"/);
 assert.match(markup,/<img[^>]+src="assets\/title\/hoshino-sunrise-portrait.webp"/);
 assert.match(html,/href="assets\/title\/title-screen.css\?v=2"/);
 for(const name of ['portrait','landscape']){
  const bytes=read('assets/title/hoshino-sunrise-'+name+'.webp');
  assert.equal(bytes.subarray(0,4).toString(),'RIFF');assert.equal(bytes.subarray(8,12).toString(),'WEBP');
 }
});
test('Title retains real New Adventure and Continue buttons, with Continue initially hidden',()=>{
 assert.match(markup,/<button[^>]*\bid="new"[^>]*>New Adventure<\/button>/);
 assert.match(markup,/<button[^>]*\bid="continue"[^>]*\bhidden[^>]*>Continue<\/button>/);
 const game=read('game.js').toString();
 assert.match(game,/\$\('new'\)\.onclick=/);
 assert.match(game,/\$\('continue'\)\.onclick=async/);
 assert.match(game,/if\(read\(\)\?\.name\)\$\('continue'\)\.hidden=false/);
});

test('Title animation has its own noninteractive canvas and reduced-motion fallback',()=>{
 assert.match(markup,/<canvas class="title-motion" aria-hidden="true"><\/canvas>/);
 assert.match(html,/src="assets\/title\/title-motion.js\?v=2" defer/);
 const css=read('assets/title/title-screen.css').toString(),js=read('assets/title/title-motion.js').toString();
 assert.match(css,/#title \.title-motion\s*\{[\s\S]*?pointer-events:none/);
 assert.match(css,/prefers-reduced-motion: reduce/);
 assert.match(js,/cancelAnimationFrame/);assert.match(js,/document.hidden/);
 assert.match(js,/portrait:\[/);assert.match(js,/landscape:\[/);
 assert.doesNotThrow(()=>new Function(js));
});

test('Title motion uses stronger regional movement and airborne petals',()=>{
 const js=read('assets/title/title-motion.js').toString();
 assert.match(js,/strength=kind==='cloud'\?3\.5:kind==='tree'\?3\.2:3\.8/);
 assert.match(js,/paintPetals\(\(now-epoch\)\/1000\)/);
});
