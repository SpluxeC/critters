import assert from 'node:assert/strict';
import { chromium, devices } from 'playwright';

const url = process.env.CRITTERS_URL || 'http://127.0.0.1:8767/';
assert.equal(new URL(url).hostname, '127.0.0.1', 'use an isolated local test server');
const browser = await chromium.launch(process.env.CRITTERS_CHROMIUM_PATH ? {executablePath:process.env.CRITTERS_CHROMIUM_PATH} : {});
try {
 const context = await browser.newContext(devices['iPhone 13']);
 const page = await context.newPage();
 page.on('dialog', async dialog => {
  console.error('Game dialog:', dialog.message());
  await dialog.dismiss();
 });
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.locator('#new').tap();
 await page.locator('#playerName').fill('Startup QA');
 await page.locator('#begin').tap();
 const readSave = async () => {
  await page.locator('#game.show').waitFor({timeout:65000});
  return page.evaluate(() => JSON.parse(localStorage.getItem('critters-v1')));
 };
 const fresh = await readSave();
 assert.equal(fresh.hoshinoWorldVersion,1);
 assert.deepEqual(fresh.hoshinoPosition,{map:'fa185420-aec3-48b7-b031-61ac1a7bdb5c',x:8,y:6});
 console.log('New Adventure opens the starting home on iPhone 13 emulation.');
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#continue').tap();
 const restored = await readSave();
 assert.deepEqual(restored.hoshinoPosition,fresh.hoshinoPosition);
 assert.deepEqual(restored.party,fresh.party);
 assert.deepEqual(restored.inventory,fresh.inventory);
 console.log('Continue restored the same position, party and inventory.');
} finally { await browser.close(); }
