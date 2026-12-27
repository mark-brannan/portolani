#!/usr/bin/env node
// The mockups of README.md, made on the served page as it stands: nothing in the page is changed. What a feature would
// add is drawn here, over the page's own chart. Needs a served page (npm run dev) and, for scripts.jpg, the network.
//
//   node docs/mockups/features-220/render.mjs http://localhost:10622/ docs/mockups/features-220 [name,...]

import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const [base, out, only] = process.argv.slice(2);
const wanted = (name) => !only || only.split(',').includes(name);
const VIEW = 'map=5.60/38.400/18.500', SCREEN = { width: 1280, height: 800 };
const FONT = 'https://cdn.jsdelivr.net/npm/@fontsource/';
const SCRIPT_FONTS = [
  ['amiri/files/amiri-arabic-400-normal.woff2', 'U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFF'],
  ['gfs-didot/files/gfs-didot-greek-400-normal.woff2', 'U+0370-03FF'],
  ['frank-ruhl-libre/files/frank-ruhl-libre-hebrew-400-normal.woff2', 'U+0590-05FF'],
  ['old-standard-tt/files/old-standard-tt-cyrillic-400-normal.woff2', 'U+0400-04FF'],
];
const TOWNS = path.join(path.dirname(fileURLToPath(import.meta.resolve('coastlines/data/ne-land-50m'))), 'ne-populated-places-50m.geojson');
const TEN = { ZH: 'CHN', JA: 'JPN', KO: 'KOR PRK', HI: 'IND', FA: 'IRN' }; // with NAME_IN's five, the ten languages the towns file is sized for
const NAME_IN = { AR: 'DZA EGY IRQ JOR KWT LBN LBY MAR MRT OMN PSX QAT SAU SDN SYR TUN ARE YEM', EL: 'GRC CYP', HE: 'ISR', RU: 'RUS', UK: 'UKR' };

const browser = await chromium.launch();
const errors = [];
const placed = (page) => page.waitForFunction(() => /total \d+ ms\)$/.test(document.getElementById('status').textContent), null, { timeout: 180000 });
async function open(hash, screen = SCREEN, before = null) {
  const context = await browser.newContext({ viewport: screen, colorScheme: 'dark' }), page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  if (before) await before(page);
  await page.goto(`${base}#${hash}`);
  await placed(page);
  await page.waitForTimeout(2000); // the sprites' images
  return page;
}
const shot = (page, name, opts = {}) => page.screenshot({ path: path.join(out, `${name}.jpg`), type: 'jpeg', quality: 82, ...opts });

if (wanted('save')) {
  const page = await open(VIEW);
  await page.click('#open');
  await page.waitForTimeout(700);
  await page.evaluate(() => {
    const chip = document.getElementById('copy').cloneNode(false);
    chip.id = 'savePicture'; chip.title = 'Save the chart as a picture, without the buttons';
    chip.innerHTML = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2v8M5 7l3 3 3-3M2.5 11v2.5h11V11"/></svg>Save picture';
    document.getElementById('copy').after(chip);
    document.getElementById('shareNote').textContent = 'Saved: portolani-adriatic-sea.png';
  });
  await shot(page, 'save');
  await page.context().close();
}

// The chart drawn again at `scale` times the page's pixels, as Save picture and the printed sheet would
const redraw = (page, scale, sheet) => page.evaluate(async ([scale, sheet, view]) => {
  const { createScene, drawScene, scaleRect, W, H, viewProjection } = await import('./scene.mjs');
  window.bar ??= scaleRect(); // where the page drew its scale bar, before a draw without one forgets it
  const once = new Map(), keep = (p, f) => once.get(p) ?? once.set(p, f()).get(p);
  const env = {
    skipFailed: true, createCanvas: (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }),
    readJSON: (p) => keep(p, () => fetch(p).then((r) => { if (!r.ok) throw new Error(p); return r.json(); })),
    loadImage: (p) => keep(p, async () => { const i = new Image(); i.src = p; await i.decode(); return i; }), loadFont: async () => {},
  };
  const made = await createScene(env, { view, continents: true, regions: 'latin', land: 'ochre', rivers: 'plain', lakes: 'marina', relief: ['engraved'], reliefWash: true, trees: 'marina', scale: 'off', title: 'IONIAN SEA' });
  const t0 = performance.now(), c = env.createCanvas(W * scale, H * scale);
  drawScene(c.getContext('2d'), made.scene, made.data, made.bg, { scale, x: 0, y: 0 });
  const saved = async (of) => {
    const t1 = performance.now(), blob = await new Promise((ok) => of.toBlob(ok, 'image/png'));
    return { px: `${of.width} x ${of.height}`, drawMs: Math.round(t1 - t0), encodeMs: Math.round(performance.now() - t1), MB: +(blob.size / 1e6).toFixed(1) };
  };
  if (!sheet) return saved(c);
  // the sheet: A3 on its side laid out at `mm` units to the millimetre and drawn `u` times larger, so the map keeps its own pixels: 392 mm wide inside a double rule and a scale of degrees
  const mm = 4, u = c.width / (392 * mm), p = env.createCanvas(Math.round(420 * mm * u), Math.round(297 * mm * u)), g = p.getContext('2d'), mw = 392 * mm, mh = (mw * H) / W, x0 = 14 * mm, y0 = 22 * mm, ink = '#3b2a1a';
  g.fillStyle = '#e9d8b4'; g.fillRect(0, 0, p.width, p.height); g.scale(u, u);
  g.drawImage(c, x0, y0, mw, mh);
  const from = document.getElementById('map'), b = window.bar, k = mw / W; // the page's own scale bar: drawScene does not scale it with the chart
  g.drawImage(from, b.x, b.y, b.w, b.h, x0 + b.x * k, y0 + b.y * k, b.w * k, b.h * k);
  const proj = viewProjection(view), f = mw / W, band = 4 * mm;
  g.strokeStyle = g.fillStyle = ink; g.lineWidth = 1.5;
  g.strokeRect(x0, y0, mw, mh); g.strokeRect(x0 - band, y0 - band, mw + 2 * band, mh + 2 * band);
  g.lineWidth = 5; g.strokeRect(x0 - band - 7, y0 - band - 7, mw + 2 * band + 14, mh + 2 * band + 14);
  g.font = '21px "IM Fell English"'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const [w, n] = proj.invert(0, 0), [e, s] = proj.invert(W, H);
  const xs = [], ys = [];
  for (let d = Math.ceil(w); d <= e; d++) xs.push([d, x0 + proj.x(d, view.lat) * f]);
  for (let d = Math.ceil(s); d <= n; d++) ys.push([d, y0 + proj.y(d, view.lon) * f]);
  for (const [d, x] of xs) for (const y of [y0 - band, y0 + mh]) { if (d % 2 === 0) g.fillRect(x, y, Math.min(proj.k * f * Math.PI / 180, x0 + mw - x), band / 3); }
  for (const [d, y] of ys) for (const x of [x0 - band, x0 + mw + (band * 2) / 3]) { const top = Math.max(y0, y0 + proj.y(d + 1, view.lon) * f); if (d % 2 === 0) g.fillRect(x, top, band / 3, y - top); }
  for (const [d, x] of xs) if (d % 2 === 0 && x > x0 + 20 && x < x0 + mw - 30) { g.fillText(`${d}°`, x, y0 - band - 24); }
  g.textAlign = 'right'; g.font = 'italic 24px "IM Fell English"'; g.fillText('portolani.app', x0 + mw + band, y0 + mh + band + 40);
  p.id = 'sheet'; Object.assign(p.style, { position: 'fixed', inset: '0', zIndex: 99, width: '1260px' });
  document.body.append(p);
  return saved(p);
}, [scale, sheet, { zoom: 5.6, lat: 38.4, lon: 18.5 }]);
if (wanted('print')) {
  const page = await open(VIEW, { width: 1260, height: 891 });
  for (const scale of [1, 2]) console.log(`picture at ${scale}x`, JSON.stringify(await redraw(page, scale, false)));
  console.log('A3 sheet, the map in it at 3x', JSON.stringify(await redraw(page, 3, true)));
  await shot(page, 'print');
  await page.context().close();
}

if (wanted('distance')) {
  const page = await open(VIEW);
  const said = await page.evaluate(async ({ from, to }) => {
    const { viewProjection } = await import('./scene.mjs'), map = document.getElementById('map'), r = map.getBoundingClientRect();
    const proj = viewProjection({ zoom: 5.6, lat: 38.4, lon: 18.5 }), c = Object.assign(document.createElement('canvas'), { width: map.width, height: map.height }), g = c.getContext('2d');
    Object.assign(c.style, { position: 'fixed', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, pointerEvents: 'none', zIndex: 5 }); // over the map, in its own pixels
    document.body.append(c);
    const RAD = Math.PI / 180, merc = (l) => Math.log(Math.tan(Math.PI / 4 + (l * RAD) / 2)); // the rhumb line, as the chart's own lines are
    const dLat = (to[1] - from[1]) * RAD, dLon = (to[0] - from[0]) * RAD, dm = merc(to[1]) - merc(from[1]), course = Math.atan2(dLon, dm);
    const q = Math.abs(dm) > 1e-9 ? dLat / dm : Math.cos(from[1] * RAD), nm = Math.hypot(dLat, q * dLon) * 6371008.8 / 1852;
    const [a, b] = [proj.toPx(from), proj.toPx(to)], label = `${Math.round(nm)} nautical miles, ${String(Math.round(((course / RAD) + 360) % 360)).padStart(3, '0')}°`;
    g.lineCap = 'round';
    for (const [c, w] of [['#e9d8b4', 7], ['#8c2f1e', 2.6]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); }
    for (const p of [a, b]) { g.beginPath(); g.arc(...p, 8, 0, 7); g.fillStyle = '#e9d8b4'; g.fill(); g.lineWidth = 2.6; g.stroke(); g.beginPath(); g.arc(...p, 2.5, 0, 7); g.fillStyle = '#8c2f1e'; g.fill(); }
    g.font = '26px "IM Fell English"'; const w = g.measureText(label).width + 28, x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2 + 44;
    g.fillStyle = '#f3e7cc'; g.fillRect(x - w / 2, y - 22, w, 44); g.strokeStyle = '#8c2f1e'; g.lineWidth = 1.2; g.strokeRect(x - w / 2, y - 22, w, 44); g.strokeRect(x - w / 2 + 3, y - 19, w - 6, 38);
    g.fillStyle = '#3b2a1a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, x, y + 1);
    return label;
  }, { from: [14.51, 35.9], to: [23.0, 36.4] }); // Valletta to Cape Malea
  console.log('distance', said);
  await shot(page, 'distance');
  await page.context().close();
}

if (wanted('units')) {
  const page = await open(VIEW);
  await page.evaluate(() => {
    const NM = 1852, px = 58, units = [['Nautical miles', 1852], ['Kilometres', 1000], ['Statute miles', 1609.344], ['Leagues, 3 nautical miles', 5556]];
    const perNm = px / 50; // 50 nautical miles to a division
    const bar = ([name, m], i) => {
      const step = [10, 20, 25, 50, 100, 200].reduce((a, s) => (Math.abs((s * m * perNm) / NM - px) < Math.abs((a * m * perNm) / NM - px) ? s : a)), seg = (step * m * perNm) / NM;
      const cells = Array.from({ length: 4 }, (_, k) => `<rect x="${12 + k * seg}" y="${k % 2 ? 31 : 25}" width="${seg}" height="6" fill="#3b2a1a"/>`).join('');
      const nums = [0, 2, 4].map((k) => `<text x="${12 + k * seg}" y="18" text-anchor="middle">${k * step}</text>`).join('');
      return `<button type="button" role="radio" aria-checked="${!i}"><svg width="310" height="42">${nums}<rect x="12" y="25" width="${4 * seg}" height="12" fill="#e9d8b4" stroke="#3b2a1a"/>${cells}</svg><span>${name}</span></button>`;
    };
    const box = Object.assign(document.createElement('div'), { id: 'unitsMock', innerHTML: `<h2>Scale bar, measured in</h2>${units.map(bar).join('')}` });
    box.insertAdjacentHTML('afterbegin', '<style>#unitsMock{position:fixed;left:24px;top:24px;z-index:9;width:340px;padding:16px;background:#f3e7cc;border:1px solid #8a7350;border-radius:8px;font:17px "IM Fell English",serif;color:#3b2a1a}#unitsMock h2{font-size:20px;font-weight:400;margin:0 0 10px}#unitsMock button{display:block;width:100%;text-align:left;margin:8px 0 0;padding:6px 10px;font:inherit;color:inherit;background:#fbf4e2;border:1px solid #b89a68;border-radius:12px}#unitsMock button[aria-checked=true]{outline:3px solid #8c2f1e}#unitsMock svg{display:block;font-size:14px}</style>');
    document.body.append(box);
  });
  await shot(page, 'units', { clip: { x: 0, y: 0, width: 640, height: 440 } });
  await page.context().close();
}

if (wanted('keys')) {
  const page = await open(VIEW);
  await page.evaluate(() => {
    const names = 'Chart of the Adriatic Sea, zoom 5.6, north up. Towns in view: Rome, Naples, Palermo, Tunis, Tripoli, Athens.';
    const d = Object.assign(document.createElement('div'), { innerHTML: `<div style="position:fixed;inset:5px;border:4px solid #1f57a8;box-shadow:inset 0 0 0 3px #f3e7cc;z-index:8;pointer-events:none"></div>
      <div style="position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:9;width:640px;padding:12px 18px;background:#14100bee;color:#f3e7cc;border-radius:8px;font:18px/1.4 system-ui,sans-serif">
      <small style="opacity:.75">A screen reader says</small><br>${names}<br><small style="opacity:.75">Keys: arrows move the chart, + and − zoom, Home goes to the first view</small></div>` });
    document.body.append(d);
  });
  await shot(page, 'keys');
  await page.context().close();
}

if (wanted('scripts')) {
  const page = await open('map=5.60/34.500/27.500&rhumb=0', SCREEN, async (p) => {
    await p.addInitScript(([fonts, at]) => { for (const [file, unicodeRange] of fonts) { const f = new FontFace('IM Fell English', `url(${at}${file})`, { unicodeRange }); document.fonts.add(f); f.load(); } }, [SCRIPT_FONTS, FONT]);
    await p.route('**/geo/ne-populated-places-50m.geojson', async (route) => {
      const g = JSON.parse(readFileSync(TOWNS, 'utf8')), had = {}; // the whole file: the served one keeps NAME alone
      for (const { properties: q } of g.features) for (const [lang, of] of Object.entries(NAME_IN)) if (of.split(' ').includes(q.ADM0_A3)) {
        had[lang] = (had[lang] ?? 0) + 1; q.NAME = q[`NAME_${lang}`];
      }
      console.log('towns named in their own script', JSON.stringify(had));
      await route.fulfill({ json: g });
    });
  });
  await shot(page, 'scripts');
  await page.context().close();
}

if (wanted('night')) {
  const page = await open(VIEW);
  await page.addStyleTag({ content: '#map{filter:invert(1) hue-rotate(180deg) brightness(.72) sepia(.35)} #where .row button,#turns button,#sweep{filter:brightness(.45)}' });
  await shot(page, 'night');
  await page.context().close();
}

// What local names would add to the towns file the site serves (build-preview.mjs keeps four fields of it), and what their fonts weigh
if (wanted('sizes')) {
  const { features } = JSON.parse(readFileSync(TOWNS, 'utf8')), countries = Object.entries({ ...NAME_IN, ...TEN });
  const size = (local) => gzipSync(JSON.stringify(features.map(({ type, properties: q, geometry }) => {
    const lang = local && countries.find(([, of]) => of.split(' ').includes(q.ADM0_A3))?.[0];
    return { type, properties: { NAME: q.NAME, SCALERANK: q.SCALERANK, POP_MAX: q.POP_MAX, MAX_AREAKM: q.MAX_AREAKM, ...(lang && { LOCAL: q[`NAME_${lang}`] }) }, geometry };
  }))).length;
  console.log('towns file, gzipped bytes', JSON.stringify({ today: size(false), withLocalNames: size(true) }));
  for (const [file] of SCRIPT_FONTS) console.log('font bytes', file, (await (await fetch(FONT + file)).arrayBuffer()).byteLength);
}

await browser.close();
console.log(errors.length ? `page errors: ${errors.join(' | ')}` : 'no page errors');
