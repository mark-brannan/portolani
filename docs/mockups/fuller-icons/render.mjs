#!/usr/bin/env node
// Both sets of toolbar icons on the served page, desktop and phone, and side by side enlarged. The page is not
// changed: the fuller set is put into its buttons here, in the browser. Needs a served page (npm run dev).
//
//   node docs/mockups/fuller-icons/render.mjs http://localhost:10611/ docs/mockups/fuller-icons

import { chromium } from 'playwright-core';
import path from 'node:path';
import { icons } from './icons.mjs';

const [base, out] = process.argv.slice(2);
const GLYPH = 38; // px, in the page's own 44 px button; today's glyphs are 28
const SCREENS = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
};
const CLIPS = { desktop: { x: 960, y: 0, width: 480, height: 200 }, phone: { x: 0, y: 0, width: 390, height: 200 } };
const placed = (page) => page.waitForFunction(() => /total \d+ ms\)$/.test(document.getElementById('status').textContent), null, { timeout: 120000 });
const swap = (page) => page.evaluate(({ icons, size }) => {
  for (const [id, svg] of Object.entries(icons)) {
    const button = document.getElementById(id);
    button.innerHTML = svg;
    Object.assign(button.firstElementChild.style, { width: `${size}px`, height: `${size}px` });
  }
}, { icons, size: GLYPH });

const browser = await chromium.launch();
const errors = [], rows = [];
for (const [name, screen] of Object.entries(SCREENS)) {
  const context = await browser.newContext({ ...screen, colorScheme: 'dark' });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}#map=3.40/42.000/2.000`);
  await placed(page);
  await page.waitForTimeout(1500); // the sprites' images
  const today = await page.evaluate((ids) => ids.map((id) => ({ title: document.getElementById(id).title, svg: document.getElementById(id).innerHTML })), Object.keys(icons));
  if (!rows.length) rows.push(...today.map((t, i) => ({ ...t, fuller: Object.values(icons)[i] })));
  await page.screenshot({ path: path.join(out, `${name}-today.png`), clip: CLIPS[name] });
  await swap(page);
  const boxes = await page.$$eval('#where .row button', (bs) => bs.map((b) => { const r = b.getBoundingClientRect(); return [b.id, r.width, r.height, b.firstElementChild.getBoundingClientRect().width]; }));
  console.log(name, JSON.stringify(boxes));
  await page.screenshot({ path: path.join(out, `${name}-fuller.png`), clip: CLIPS[name] });
  await context.close();
}

const sheet = await browser.newPage({ viewport: { width: 1060, height: 370 }, deviceScaleFactor: 2, colorScheme: 'dark' });
const line = (label, key, size) => `<div class="row"><b>${label}</b>${rows.map((r) => `<figure><button><i style="--g:${size}px">${r[key]}</i></button><figcaption>${r.title}</figcaption></figure>`).join('')}</div>`;
await sheet.setContent(`<style>body{margin:0;padding:22px;background:#e9d8b4;color:#3b2a1a;font:16px Georgia,serif}.row{display:flex;align-items:center;gap:20px;margin-bottom:14px}
  b{width:70px}figure{margin:0;text-align:center}button{width:132px;height:132px;padding:0;display:grid;place-items:center;border-radius:50%;background:#efe3c6;border:3px solid #b89a68;box-shadow:0 3px 14px rgb(0 0 0/.25)}
  i{display:block;line-height:0}i svg{width:var(--g);height:var(--g)}figcaption{margin-top:8px}</style>${line('Today', 'svg', 84)}${line('Fuller', 'fuller', GLYPH * 3)}`);
await sheet.screenshot({ path: path.join(out, 'side-by-side.png'), fullPage: true });
await browser.close();
console.log(errors.length ? `page errors: ${errors.join(' | ')}` : 'no page errors');
