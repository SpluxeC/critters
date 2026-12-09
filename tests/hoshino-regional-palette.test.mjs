import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const c=vm.createContext({});vm.runInContext(readFileSync(new URL('../hoshino-environment-art.js',import.meta.url),'utf8'),c);
const art=c.CRITTERS_ENVIRONMENT_ART;
test('material aliases share exact palettes across transitions',()=>{for(const [a,b] of [['yard','grass'],['stone','road'],['beach','sand'],['bridge','wood'],['door','wood']])assert.equal(art.materialPalette(a),art.materialPalette(b));});
test('regional material colors retain distinct base tones and shadow/highlight ordering',()=>{const lum=h=>{const n=parseInt(h.slice(1),16);return .2126*(n>>16)+.7152*((n>>8)&255)+.0722*(n&255);};const keys=Object.keys(art.PALETTES);assert.equal(new Set(keys.map(k=>art.materialPalette(k)[0])).size,keys.length);for(const k of keys){const [base,shadow,light]=art.materialPalette(k);assert(lum(shadow)<lum(base)&&lum(base)<lum(light),k);}});
test('all fourteen themes have distinct valid accents and night shading is bounded',()=>{assert.equal(Object.keys(art.THEME_ACCENTS).length,14);assert.equal(new Set(Object.values(art.THEME_ACCENTS)).size,14);assert.equal(art.lightPalette('Day',false,0).shade,null);assert.match(art.lightPalette('Night',false,.52).shade,/0\.406\)$/);assert.match(art.lightPalette('Night',true,.52).shade,/0\.104\)$/);});
