#!/usr/bin/env node
// One contact-sheet row per icon: today's and the redrawn one enlarged, then both at real size on the served page
// with that one button changed and no other. Also the whole row on a phone. The page's files are not changed: each
// drawing is put into its button here, in the browser. Needs a served page (npm run dev).
//
//   node docs/mockups/antique-icons/render.mjs http://localhost:10511/ docs/mockups/antique-icons

import { chromium } from 'playwright-core';
import path from 'node:path';
import { icons, people } from './icons.mjs';

const [base, out] = process.argv.slice(2);
const GLYPH = 34; // px, in the page's own 44 px button; today's glyphs are 28
const VIEW = '#map=3.40/42.000/2.000';
const ROWS = [
  ['open', icons.open, 'configuration', 'an abacus'], ['go', icons.go, 'find', 'an ivory compass'], ['sights', icons.sights, 'locations', 'a gold drop'],
  ['voyages', icons.voyages, 'voyages', 'the fuller ship, aged'], ['people', people.A, 'people-a', 'A, a head on a coin'], ['people', people.B, 'people-b', 'B, a helmsman'],
  ['people', people.C, 'people-c', 'C, a crew at the oars'], ['charts', icons.charts, 'charts', 'the same skin, inked'], ['anchor', icons.anchor, 'anchorages', 'a wooden anchor'],
];
const ALL = { ...icons, people: people.B }; // the set as picked

const put = (page, set) => page.evaluate(({ set, size }) => {
  for (const [id, svg] of Object.entries(set)) {
    const button = document.getElementById(id);
    button.innerHTML = svg;
    if (size) Object.assign(button.firstElementChild.style, { width: `${size}px`, height: `${size}px` });
  }
}, { set, size: GLYPH });
const open = async (browser, screen, errors) => {
  const page = await (await browser.newContext({ ...screen, colorScheme: 'dark' })).newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}${VIEW}`);
  await page.waitForFunction(() => /total \d+ ms\)$/.test(document.getElementById('status').textContent), null, { timeout: 120000 });
  await page.waitForTimeout(1500); // the sprites' images
  return page;
};
const uri = (png) => `data:image/png;base64,${png.toString('base64')}`;

const browser = await chromium.launch();
const errors = [];

const desktop = await open(browser, { viewport: { width: 1440, height: 900 } }, errors);
const strip = await desktop.$eval('#where .row', (row) => { const r = row.getBoundingClientRect(); return { x: Math.floor(r.x) - 8, y: Math.floor(r.y) - 8, width: Math.ceil(r.width) + 16, height: 60 }; });
const today = await desktop.$$eval('#where .row button', (bs) => Object.fromEntries(bs.map((b) => [b.id, { title: b.title, svg: b.innerHTML }])));
const todayStrip = await desktop.screenshot({ clip: strip });
const strips = [];
for (const [id, svg] of ROWS) {
  await put(desktop, { [id]: svg });
  strips.push(await desktop.screenshot({ clip: strip }));
  await desktop.evaluate(([id, svg]) => { document.getElementById(id).innerHTML = svg; }, [id, today[id].svg]);
}
await put(desktop, ALL);
await desktop.screenshot({ path: path.join(out, 'desktop-all.png'), clip: { x: 960, y: 0, width: 480, height: 200 } });

const phone = await open(browser, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, errors);
const phoneClip = { x: 0, y: 0, width: 390, height: 130 };
await phone.screenshot({ path: path.join(out, 'phone-today.png'), clip: phoneClip });
await put(phone, ALL);
await phone.screenshot({ path: path.join(out, 'phone-all.png'), clip: phoneClip });

const sheet = await browser.newPage({ viewport: { width: 860, height: 900 }, colorScheme: 'dark' });
const big = (svg, size) => `<span class="big"><i style="--g:${size * 3}px">${svg}</i></span>`;
await sheet.setContent(`<style>body{margin:0;background:#e9d8b4;color:#3b2a1a;font:15px Georgia,serif}
  .row{display:grid;grid-template-columns:140px 140px ${strip.width}px;align-items:center;gap:20px;padding:12px 18px;width:max-content}
  figure{margin:0;text-align:center}.big{width:132px;height:132px;display:grid;place-items:center;border-radius:50%;background:#efe3c6;border:3px solid #b89a68;box-sizing:border-box;margin:auto}
  i{display:block;line-height:0}i svg{width:var(--g);height:var(--g)}figcaption{margin-top:5px;white-space:nowrap}img{display:block}.real p{margin:0 0 4px}.real p+img+p{margin-top:12px}</style>
  ${ROWS.map(([id, svg, name, what], i) => `<div class="row" id="r-${name}"><figure>${big(today[id].svg, 28)}<figcaption>${today[id].title}, today</figcaption></figure><figure>${big(svg, GLYPH)}<figcaption>${what}</figcaption></figure>
    <div class="real"><p>Real size, today</p><img src="${uri(todayStrip)}"><p>Real size, this one changed</p><img src="${uri(strips[i])}"></div></div>`).join('')}`);
for (const [, , name] of ROWS) await (await sheet.$(`#r-${name}`)).screenshot({ path: path.join(out, `row-${name}.png`) });
await browser.close();
console.log(errors.length ? `page errors: ${errors.join(' | ')}` : 'no page errors');
