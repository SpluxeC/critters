import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('the Whitefire scale overrides target only Drakoryn’s 1v1 battle artwork', () => {
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const rules=[...html.matchAll(/#shade:has\(\.combatTop\) \.combatArena:not\(\.arena-doubles\) \.combatFigure\.(enemy|ally) \.combatSprite\[src="(assets\/critters\/drakoryn\/drakoryn-whitefire-(?:front|back)\.png)"\]\s*\{([^}]+)\}/g)];
 assert.deepEqual(rules.map(rule=>[rule[1],rule[2].split('-').at(-1)]),[['enemy','front.png'],['ally','back.png']]);
 assert.match(html,/\.combatArena:not\(\.arena-doubles\):has\(\.combatFigure\.ally \.combatSprite\[src="assets\/critters\/drakoryn\/drakoryn-whitefire-back\.png"\]\) \.combatSide\.enemies\{\s*translate:0 -12dvh;/);
 assert.match(html,/--whitefire-rear-drop:clamp\(64px,12dvh,120px\);/);
 for(const [,side,,body] of rules){
  const scale=Number(/\bscale:\s*([\d.]+)/.exec(body)?.[1]);
  assert.equal(scale,side==='enemy'?2.12:1.72);
  assert.match(body,/transform-origin:/);
  if(side==='ally')assert.match(body,/translate:0 var\(--whitefire-rear-drop,0px\);/);
  else assert.doesNotMatch(body,/translate:/);
 }
});
