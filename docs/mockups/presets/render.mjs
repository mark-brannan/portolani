#!/usr/bin/env node
// One render per named-chart preset (#106 piece 4): the page at ?ui=presets, the Mediterranean in view, each
// "Draw it as…" chip clicked in turn, the map and the drawer shot. Needs a served page (npm run dev).
//
//   node docs/mockups/presets/render.mjs http://localhost:10611/ docs/mockups/presets

import { chromium } from 'playwright-core';
import path from 'node:path';

const [base, out] = process.argv.slice(2);
const VIEW = 'map=3.40/42.000/2.000';
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const placed = (page) => page.waitForFunction(() => /total \d+ ms\)$/.test(document.getElementById('status').textContent), null, { timeout: 120000 });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }); // light: the page has no dark mode
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`${base}?ui=presets#${VIEW}`);
await placed(page);
const labels = await page.$$eval('.presets.charts .preset b', (bs) => bs.map((b) => b.textContent));
await page.screenshot({ path: path.join(out, 'today.png') });
for (const [i, label] of labels.entries()) {
  await page.evaluate(() => { document.getElementById('status').textContent = ''; });
  await page.locator('#open').click();
  await page.locator('.presets.charts .preset').nth(i).click();
  await placed(page);
  await page.waitForTimeout(1500); // the sprites' images
  const checked = await page.locator('.presets.charts .preset').nth(i).getAttribute('aria-checked');
  const hash = await page.evaluate(() => location.hash);
  await page.screenshot({ path: path.join(out, `${slug(label)}-drawer.png`) });
  await page.locator('#open').click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(out, `${slug(label)}.png`) });
  console.log(`${label}\tchecked=${checked}\t${hash}`);
}
console.log(errors.length ? `page errors: ${errors.join(' | ')}` : 'no page errors');
await browser.close();
