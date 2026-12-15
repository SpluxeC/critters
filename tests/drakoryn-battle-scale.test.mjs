import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('the Whitefire scale overrides target only Drakoryn’s 1v1 battle artwork', () => {
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const rules=[...html.matchAll(/#shade:has\(\.combatTop\) \.combatArena:not\(\.arena-doubles\) \.combatFigure\.(enemy|ally) \.combatSprite\[src="(assets\/critters\/drakoryn\/drakoryn-whitefire-(?:front|back)\.png)"\]\s*\{([^}]+)\}/g)];
 assert.deepEqual(rules.map(rule=>[rule[1],rule[2].split('-').at(-1)]),[['enemy','front.png'],['ally','back.png']]);
 for(const [,side,,body] of rules){
  const scale=Number(/\bscale:\s*([\d.]+)/.exec(body)?.[1]);
  assert.ok(scale >= (side==='enemy'?1.55:1.28));
  assert.match(body,/transform-origin:/);
 }
});
