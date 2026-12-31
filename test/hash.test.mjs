// The URL hash as the page reads and writes it, in headless Chromium: the view round-trips, clamps and
// wraps; editing the hash redraws without a reload; Reset keeps only the view, its projection with it ;
// Copy link copies the URL, or selects it in a box when the clipboard is refused; the three drawer sliders
// (density, continents, regions) read from and write to the hash, as do the temporary sheets overlay and
// knobs (debug=, tune=); and the drawer's moods and tabs show every control. Each scenario opens a fresh page at a hash.
//
// Needs the built preview (`npm run build:preview` -> _site/), playwright-core and a Chromium
// (`npx playwright-core install chromium-headless-shell`); without them it skips, since `npm test`
// runs offline. CI sets HASH_REQUIRED=1 so that a skip there is a failure.
//
// Where the page and its labels disagree (mark-brannan/portolani#207) these pin what the page does today,
// with a `Mismatch:` comment.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const site = fileURLToPath(new URL('../_site/', import.meta.url));
const required = process.env.HASH_REQUIRED === '1';
let chromium = null;
try { ({ chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright-core')); } catch { /* not installed */ }
const skip = !existsSync(path.join(site, 'index.html')) ? 'no _site/: run `npm run build:preview`' : !chromium ? 'no playwright-core' : false;
if (skip && required) throw new Error(`hash test cannot run: ${skip}`);

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.ttf': 'font/ttf' };
let server, browser, base;

before(async () => {
  if (skip) return;
  server = createServer(async (req, res) => {
    let p = path.join(site, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (p.endsWith('/')) p = path.join(p, 'index.html');
    try { res.writeHead(200, { 'content-type': TYPES[path.extname(p)] ?? 'application/octet-stream' }).end(await readFile(p)); } catch { res.writeHead(404).end(); }
  }).listen(0);
  base = `http://localhost:${server.address().port}/`;
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });

// A fresh page at `hash`, once the scene is placed (#status ends in a total). `init` runs before the page's own script.
async function open(hash, { permissions = [], init } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'dark', permissions });
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}#${hash}`);
  await placed(page);
  return { page, errors, close: () => ctx.close() };
}
const placed = (page) => page.waitForFunction(() => /total \d+ ms\)$/.test(document.getElementById('status').textContent), null, { timeout: 90000 });
const hash = (page) => page.evaluate(() => location.hash);
const params = async (page) => new URLSearchParams((await hash(page)).slice(1));
const status = (page) => page.locator('#status').textContent();
const value = (page, id) => page.evaluate((i) => String(document.getElementById(i).value), id); // inputs and the chip groups alike
const text = (page, id) => page.locator(`#${id}`).textContent();
const openDrawer = (page) => page.locator('#open').click();
// a slider moved by the user: the page reads it and writes the hash at once
// the control's own tab is shown first: the drawer keeps one tab's pane open at a time
const reveal = (page, sel) => page.evaluate((q) => { const pane = document.querySelector(q)?.closest('[role=tabpanel]'); if (pane) document.getElementById(pane.getAttribute('aria-labelledby')).click(); }, sel);
const slide = async (page, id, v) => { await openDrawer(page); await reveal(page, `#${id}`); await page.locator(`#${id}`).fill(String(v)); };

// One page per scenario; a script error on the page fails it.
const scenario = (name, hashAt, body, opts) => test(name, { skip, timeout: 120000 }, async () => {
  const s = await open(hashAt, opts);
  try {
    await body(s.page);
    assert.deepEqual(s.errors, [], 'page errors');
  } finally { await s.close(); }
});

// ---------------------------------------------------------------- A. the hash and the view

scenario('map: the view round-trips through the hash', 'map=8.00/43.700/7.300', async (page) => {
  assert.match(await status(page), /^z8\.0: /);
  assert.equal(await hash(page), '#map=8.00/43.700/7.300', 'a load leaves the hash as it is');
  await slide(page, 'density', 1.5); // any write
  assert.equal((await params(page)).get('map'), '8.00/43.700/7.300', 'zoom 2 dp, lat and lon 3 dp');
});

scenario('map: a zoom past the top is clamped to 15, not rejected', 'map=99/40/5', async (page) => {
  assert.match(await status(page), /^z15\.0: /);
  await slide(page, 'density', 1.5);
  assert.equal((await params(page)).get('map'), '15.00/40.000/5.000');
});

scenario('map: a view that fails the pattern opens the default view', 'map=1.2.3/40/5', async (page) => {
  assert.match(await status(page), /^z5\.5: /);
  await slide(page, 'density', 1.5);
  assert.equal((await params(page)).get('map'), '5.48/40.265/-8.871');
});

scenario('map: longitude wraps', 'map=5/40/190', async (page) => {
  await slide(page, 'density', 1.5);
  assert.equal((await params(page)).get('map'), '5.00/40.000/-170.000');
});

scenario('hashchange: editing the hash redraws without a reload', 'map=5.48/40.265/7.000', async (page) => {
  await page.evaluate(() => { window.sameDocument = true; document.getElementById('status').textContent = ''; });
  await page.evaluate(() => { location.hash = 'map=5.48/40.265/7.000&ink=5a1a1a&density=1.5'; });
  await placed(page);
  assert.equal(await page.evaluate(() => window.sameDocument), true, 'the page reloaded');
  assert.equal(await value(page, 'ink'), '#5a1a1a');
  assert.equal(await value(page, 'density'), '1.5');
  assert.equal(await hash(page), '#map=5.48/40.265/7.000&ink=5a1a1a&density=1.5', 'a hash edit is not rewritten');
});

scenario('projection: the Charts drawer and the settings drawer hold one setting', 'map=2.00/30.000/10.000', async (page) => {
  await page.evaluate(() => document.getElementById('chartsDrawer').classList.add('open'));
  await page.locator('#projectionCharts .chip[data-value="miller"]').click();
  await placed(page);
  assert.equal(await hash(page), '#map=2.00/30.000/10.000&projection=miller');
  assert.equal(await value(page, 'projection'), 'miller', 'the settings chips follow');
  assert.equal(await value(page, 'projectionCharts'), 'miller');
  assert.equal(await page.evaluate(() => { const d = document.getElementById('chartsDrawer'); return d.lastElementChild.contains(document.getElementById('projectionCharts')); }), true, 'the projection is the last section of the Charts drawer');
});

scenario('reset: every control back to default, only the view and its projection kept', 'map=7.00/43.700/7.300&ink=5a1a1a&density=1.5&projection=miller', async (page) => {
  assert.equal(await value(page, 'projection'), 'miller');
  await page.evaluate(() => { document.getElementById('status').textContent = ''; });
  await openDrawer(page);
  await page.locator('#reset').click();
  await placed(page);
  assert.equal(await hash(page), '#map=7.00/43.700/7.300&projection=miller');
  assert.equal(await value(page, 'projection'), 'miller');
  assert.equal(await value(page, 'ink'), '#3b2a1a');
  assert.equal(await value(page, 'density'), '1');
});

scenario('copy link: the clipboard holds the page URL', 'map=7.00/43.700/7.300&density=1.5', async (page) => {
  await openDrawer(page);
  await page.locator('#copy').click();
  await page.waitForFunction(() => document.getElementById('shareNote').textContent !== '');
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), await page.evaluate(() => location.href));
  assert.equal(await page.locator('#shareUrl').isHidden(), true);
}, { permissions: ['clipboard-read', 'clipboard-write'] });

scenario('copy link: a refused clipboard selects the link in a box', 'map=7.00/43.700/7.300&density=1.5', async (page) => {
  await openDrawer(page);
  await page.locator('#copy').click();
  await page.waitForFunction(() => document.getElementById('shareNote').textContent !== '');
  assert.equal(await page.locator('#shareUrl').isVisible(), true);
  const box = await page.evaluate(() => { const u = document.getElementById('shareUrl'); return { value: u.value, focused: document.activeElement === u, selected: u.value.slice(u.selectionStart, u.selectionEnd) }; });
  const href = await page.evaluate(() => location.href);
  assert.deepEqual(box, { value: href, focused: true, selected: href });
}, { init: () => { navigator.clipboard.writeText = () => Promise.reject(new DOMException('refused', 'NotAllowedError')); } });

// ---------------------------------------------------------------- the drawer sliders

scenario('density: the slider round-trips', 'map=5.48/40.265/7.000', async (page) => {
  assert.equal((await params(page)).has('density'), false);
  await slide(page, 'density', 1.5);
  assert.equal((await params(page)).get('density'), '1.5');
  assert.equal(await text(page, 'densityOut'), '1.5');
});

scenario('density: an out-of-range hash falls back to 1', 'map=5.48/40.265/7.000&density=3', async (page) => {
  assert.equal(await value(page, 'density'), '1');
  assert.equal(await text(page, 'densityOut'), '1');
  await slide(page, 'continentsZoom', 3); // a write from another control
  assert.equal((await params(page)).has('density'), false);
});

scenario('density: a value between the steps', 'map=5.48/40.265/7.000&density=1.3', async (page) => {
  // Mismatch: the hash takes any real in [0, 2]; the slider shows the nearest step while the readout says 1.3,
  // and a change to any control reads every control, so the next write snaps it to the slider's 1.25.
  assert.equal(await value(page, 'density'), '1.25');
  assert.equal(await text(page, 'densityOut'), '1.3');
  await slide(page, 'continentsZoom', 3);
  assert.equal((await params(page)).get('density'), '1.25');
});

scenario('continents: the slider round-trips', 'map=5.48/40.265/7.000', async (page) => {
  await slide(page, 'continentsZoom', 3);
  assert.equal((await params(page)).get('continents'), '3');
  assert.equal(await text(page, 'continentsOut'), 'zoom 3 and out');
});

scenario('continents: 0 is off and 15 is always', 'map=2.00/30.000/10.000', async (page) => {
  await slide(page, 'continentsZoom', 0);
  assert.equal(await text(page, 'continentsOut'), 'off');
  assert.equal((await params(page)).get('continents'), '0');
  await page.locator('#continentsZoom').fill('15');
  assert.equal(await text(page, 'continentsOut'), 'always');
  assert.equal((await params(page)).get('continents'), '15');
});

scenario('continents: a hash number past the top clamps to 15', 'map=5.48/40.265/7.000&continents=99', async (page) => {
  assert.equal(await value(page, 'continentsZoom'), '15');
  assert.equal(await text(page, 'continentsOut'), 'always');
});

scenario('continents: no key is the default 6', 'map=5.48/40.265/7.000', async (page) => {
  assert.equal(await value(page, 'continentsZoom'), '6');
  assert.equal(await text(page, 'continentsOut'), 'zoom 6 and out');
});

// The slider at 1 writes continents=1 (or regionszoom=1), and a page opened at that hash reads 1 back.
for (const [id, key, out] of [['continentsZoom', 'continents', 'continentsOut'], ['regionsZoom', 'regionszoom', 'regionsOut']]) {
  scenario(`${key}: 1 round-trips through the hash`, 'map=5.48/40.265/7.000', async (page) => {
    await slide(page, id, 1);
    const written = (await hash(page)).slice(1);
    assert.equal(new URLSearchParams(written).get(key), '1');
    const again = await open(written);
    try {
      assert.equal(await value(again.page, id), '1');
      assert.equal(await text(again.page, out), 'zoom 1 and out');
      assert.equal(await hash(again.page), `#${written}`);
      assert.deepEqual(again.errors, [], 'page errors on the reopened link');
    } finally { await again.close(); }
  });
}

scenario('regions: the slider round-trips', 'map=5.48/40.265/7.000', async (page) => {
  await slide(page, 'regionsZoom', 9);
  assert.equal((await params(page)).get('regionszoom'), '9');
  assert.equal(await text(page, 'regionsOut'), 'zoom 9 and out');
});

// The region names' set: Today by default and left out of the hash; 1375 writes regionset=catalan-1375, and a page
// opened at that hash reads it back, its chips showing a name of the set.
scenario('regionset: the 1375 chip round-trips', 'map=4.00/40.000/16.000', async (page) => {
  assert.equal(await value(page, 'regionSet'), 'today');
  await openDrawer(page);
  await reveal(page, '#regionSet');
  await page.locator('#regionSet [data-value="catalan-1375"]').click();
  const written = (await hash(page)).slice(1);
  assert.equal(new URLSearchParams(written).get('regionset'), 'catalan-1375');
  const again = await open(written);
  try {
    assert.equal(await value(again.page, 'regionSet'), 'catalan-1375');
    assert.equal(await again.page.locator('#regions [data-value="latin"] .nm').textContent(), 'Melly');
    assert.deepEqual(again.errors, [], 'page errors on the reopened link');
  } finally { await again.close(); }
});

// ---------------------------------------------------------------- the drawer's layouts (#225)

// Every control in the drawer, by its element's id. Each layout shows all of them, each one element.
const CONTROLS = ['density', 'pick-monster', 'pick-ship', 'pick-rose', 'placement', 'townSize', 'pick-town', 'mountains', 'mountainWash', 'hills', 'pick-relief', 'trees',
  'pick-cartouche', 'titleMode', 'title', 'projection', 'names', 'rhumb', 'continentsZoom', 'regionSet', 'regions', 'regionsZoom', 'land', 'islands', 'seaTint',
  'rivers', 'lakes', 'reefs', 'playas', 'scale', 'scaleBorder', 'ink', 'parchment'];
const TAB_NAMES = ['Sea', 'Land', 'Margins'];
async function showsEveryControl(page, name) {
  for (const id of CONTROLS) {
    assert.equal(await page.locator(`#drawer [id="${id}"]`).count(), 1, `${name}: #${id} is one element`);
  }
}

scenario('drawer: moods over the tabs Sea · Land · Margins; each control is one element in a tab, and a family is a chip with its count', 'map=5.48/40.265/7.000', async (page) => {
  await openDrawer(page);
  assert.equal(await page.locator('#layout').count(), 0, 'the layout chips are retired');
  assert.deepEqual(await page.locator('#drawer .tabs [role=tab] > span').allTextContents(), TAB_NAMES);
  assert.equal(await page.locator('#drawer .moods .preset.all').count(), 1, 'All the things is its own full-width chip');
  assert.ok(await page.locator('#drawer .moods .preset.all .sample.crammed > *').count() > 50, 'crammed with small figures');
  await showsEveryControl(page, 'drawer');
  for (const [i, name] of TAB_NAMES.entries()) {
    await page.locator(`#tab-${i}`).click();
    assert.equal(await page.locator(`#tab-${i}`).getAttribute('aria-selected'), 'true');
    assert.equal(await page.locator('#drawer [role=tabpanel]:not([hidden])').count(), 1, `${name}: one pane shows`);
  }
  await page.locator('#tab-0').click();
  const chips = page.locator('#pick-monster .fam-chip');
  assert.ok(await chips.count() > 3, 'a chip per family');
  assert.match(await chips.first().locator('b').textContent(), /^\d+\/\d+$/, 'each shows its count');
  assert.equal(await page.locator('#pick-monster .fam-tray .thumb').first().isVisible(), true, 'the open family shows its pictures');
});

// Driven by real key presses, so a merge that drops the handler fails here (#294 was lost that way).
scenario('drawer: arrow keys move and choose inside a chip group and along the tabs, each one tab stop', 'map=5.48/40.265/7.000', async (page) => {
  await openDrawer(page);
  const focused = () => page.evaluate(() => { const b = document.activeElement; return [b.closest('[role=radiogroup], [role=tablist]')?.id, b.dataset.value ?? b.id]; });
  const stops = (sel) => page.evaluate((q) => [...document.querySelector(q).querySelectorAll('[role=radio], [role=tab]')].filter((b) => b.tabIndex === 0).map((b) => b.dataset.value ?? b.id), sel);

  for (const g of ['.moods', '.looks']) assert.equal((await stops(`#drawer ${g}`)).length, 1, `${g}: one tab stop on a fresh page`);
  await page.locator('#tab-0').focus();
  await page.keyboard.press('ArrowRight');
  assert.equal((await focused())[1], 'tab-1');
  assert.equal(await page.locator('#tab-1').getAttribute('aria-selected'), 'true', 'the arrow shows the tab it lands on');
  assert.deepEqual(await stops('#drawer .tabs'), ['tab-1']);

  await reveal(page, '#trees');
  const values = await page.locator('#trees .chip').evaluateAll((bs) => bs.map((b) => b.dataset.value));
  const at = async (v, why) => {
    assert.deepEqual(await focused(), ['trees', v], `${why}: the focus`);
    assert.equal(await value(page, 'trees'), v, `${why}: the choice`);
    assert.deepEqual(await stops('#trees'), [v], `${why}: one tab stop`);
  };
  await page.locator('#trees .chip').first().click();
  await at(values[0], 'a click');
  for (const [key, i] of [['ArrowRight', 1], ['ArrowDown', 2], ['Home', 0], ['ArrowLeft', values.length - 1], ['ArrowRight', 0], ['End', values.length - 1], ['ArrowUp', values.length - 2]]) {
    await page.keyboard.press(key);
    await at(values[i], key);
  }
  assert.equal((await params(page)).get('trees'), values.at(-2) === 'marina' ? null : values.at(-2), 'the link follows');
  await page.keyboard.press('Tab');
  assert.notEqual((await focused())[0], 'trees', 'Tab leaves the group');
});

scenario('drawer: Reset keeps the view, and an old layout= link opens the same drawer', 'map=7.00/43.700/7.300&layout=sheet', async (page) => {
  await slide(page, 'density', 1.5);
  assert.equal((await params(page)).has('layout'), false, 'no layout key is written');
  await page.evaluate(() => { document.getElementById('status').textContent = ''; });
  await page.locator('#reset').click();
  await placed(page);
  assert.equal(await hash(page), '#map=7.00/43.700/7.300', 'Reset keeps the view');
});

// The five moods, sparse to dense, and what each writes to the hash: its figures as a set, and every other key a
// mood sets (null where it is the default, which the hash leaves out). All the things' figures and seed are checked
// below. Each mood is a whole look, so a key the mood before it set is gone.
const HILLS = ['v:mountains-a', 'v:mountains-b', 'v:mountains-c'];
const AGUIAR_SCAN = ['venice', 'genoa', 'lisbon', 'lake', 'lake-moat', 'smina', 'jerusalem', 'ceuta', 'avignon'].map((t) => `s:town-aguiar-${t}`);
const AGUIAR_DRAWN = ['walled', 'walled-2', 'walled-3', 'hall', 'hall-2', 'hall-3', 'towers', 'towers-2', 'towers-3', 'hill', 'hill-2', 'hill-3', 'church', 'church-2', 'church-3', 'gate', 'gate-2', 'gate-3', 'venice', 'moat'].map((t) => `v:town-aguiar-${t}`);
// reefs and playas stay at their default, on, in every mood: none leaves them off (#337)
const PLAIN = { land: null, islands: null, seas: null, rivers: null, lakes: null, reefs: null, playas: null, mountains: null, mountainwash: null, trees: null, ink: null, parchment: null };
const MOODS = [
  ['Pilot’s chart', { ...PLAIN, sprites: ['p:rose'], density: '0', placement: 'historic', land: 'off', rivers: 'off', lakes: 'off', mountains: 'off', trees: 'off' }],
  ['Tasteful', { ...PLAIN, sprites: ['s:rose-catalan', 's:rose-catalan-small', 'v:rose-catalan', 'v:rose-catalan-small', 'v:cartouche-frame', 'v:merman', 'v:hippocampus', 'v:galley', 'v:caravel', ...HILLS, ...AGUIAR_SCAN],
    density: '0.5', placement: 'historic', islands: '1', seas: '1', mountains: 'off' }],
  ['Woodcut', { ...PLAIN, sprites: ['p:rose', 's:cartouche-dewit', 's:serpent-a', 's:whale-b', 's:pistrix-c', 's:cete-e', 's:ziphius', 's:serpent-spotted', 's:vermis', 's:pare-truie', 's:pare-boar', 's:pare-lion', 's:pare-calf', 's:pare-elephant', 's:pare-bear', 's:pare-seaman', 's:pare-bishop', 'd:debry-monster', 's:ship-a', 's:ship-b', 's:ship-svetica', 's:ship-gotland', 's:ship-oland', 's:ship-w-key', 's:ship-w-buss', 'd:debry-ship-a', 'd:debry-ship-b', 'd:debry-canoe', 'p:tower', 'p:tower-dome', 'p:house', 'p:church', 'p:castle', 'p:round-tower', 'p:tent'],
    density: null, placement: 'historic', land: 'off', rivers: 'marina', mountainwash: '0', trees: 'ink', ink: '1d1913', parchment: 'efe9dc' }], // density 1, lakes marina and the hatched mountains are the defaults
  ['Illuminated', { ...PLAIN, sprites: ['s:rose-aguiar', 's:rose-catalan', 's:rose-catalan-small', 's:rose-prunes', 's:rose-aguiar-b', 'k:rose-kitab', 'v:rose-fleurs', 'v:rose-fleurs-small', 'v:cartouche-frame', 'v:sea-dragon', 'v:sea-lion', 'v:dolphin', 'v:merman', 'v:hippocampus', 'v:walrus', 'v:galleon', 'v:caravel-heraldic', 'v:carrack', 'v:galley', 'v:caravel', ...HILLS, ...AGUIAR_SCAN, ...AGUIAR_DRAWN],
    density: '1.5', placement: 'historic', land: 'gilt', islands: '1', seas: '1', rivers: 'aguiar', lakes: 'aguiar' }],
  ['All the things', { ...PLAIN, density: '2' }],
];
scenario('drawer: Moods sets the existing controls at once, a whole look each', 'map=5.48/40.265/7.000', async (page) => {
  await openDrawer(page);
  const mood = (label) => page.locator('.moods .preset', { hasText: label });
  const checked = () => page.locator('.moods .preset').evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-checked')));
  assert.deepEqual(await checked(), MOODS.map(() => 'false'), 'a page with no mood chosen shows no mood on');
  for (const [i, [label, want]] of MOODS.entries()) {
    await page.evaluate(() => { document.getElementById('status').textContent = ''; });
    await mood(label).click();
    await placed(page);
    const q = await params(page);
    for (const [key, v] of Object.entries(want)) {
      if (key === 'sprites') assert.deepEqual(new Set(q.get('sprites').split(',')), new Set(v), `${label}: its figures`);
      else assert.equal(q.get(key), v, `${label}: ${key}`);
    }
    assert.equal(await value(page, 'density'), want.density ?? '1', `${label}: the slider shows its density`);
    if (want.placement) assert.equal(await page.locator('#placement [data-placement="historic"]').getAttribute('aria-checked'), 'true', `${label}: Historic shows on`);
    assert.deepEqual(await checked(), MOODS.map((_, j) => String(j === i)), `${label}: its chip alone shows on`);
  }
  const q = await params(page); // All the things
  assert.match(q.get('placement'), /^seed:-?\d+$/);
  assert.ok(q.get('sprites').split(',').length > 10, 'every figure on');
  assert.equal(await value(page, 'land'), 'ochre', 'the controls show the default styles again');
  assert.equal(await value(page, 'ink'), '#3b2a1a');
});

// The looks after a named chart, under the moods. Any look or mood worn after any other writes the link a fresh page
// writes, and lights its own chip alone. All the things takes a new seed at each click, so its seed is masked.
const LOOKS = ['Catalan Atlas, 1375', 'Genoese, c. 1320–50', 'Plain', 'Aguiar, 1492', 'Carta Marina, 1539'];
const everyLook = [...MOODS.map(([label]) => label), ...LOOKS];
const lookChip = (page, label) => page.locator('#drawer :is(.moods, .looks) .preset').filter({ has: page.locator('b', { hasText: new RegExp(`^${label.replaceAll('.', '\\.')}$`) }) });
const wear = async (page, label) => { await lookChip(page, label).click(); return (await hash(page)).replace(/seed:-?\d+/, 'seed:n'); };

scenario('looks: switching between any two, in either order, gives the link a fresh page gives', 'map=5.48/40.265/7.000', async (page) => {
  assert.deepEqual(await page.locator('#drawer .looks .preset b').allTextContents(), LOOKS);
  const fresh = {};
  for (const label of everyLook) {
    const at = await open('map=5.48/40.265/7.000');
    try { await openDrawer(at.page); fresh[label] = await wear(at.page, label); } finally { await at.close(); }
  }
  assert.equal(new Set(Object.values(fresh)).size, everyLook.length, 'each look has a link of its own');
  await openDrawer(page);
  // one walk through every ordered pair: a b a c a … then b c b …
  const walk = everyLook.flatMap((a, i) => [...everyLook.slice(i + 1).flatMap((b) => [a, b]), a]), pairs = new Set();
  let last = 'the default';
  for (const label of walk) {
    assert.equal(await wear(page, label), fresh[label], `${label} after ${last}`);
    assert.deepEqual(await page.locator('#drawer :is(.moods, .looks) .preset[aria-checked=true] b').allTextContents(), [label], `${label} after ${last}: its chip alone is lit`);
    pairs.add(`${last} > ${label}`);
    last = label;
  }
  assert.equal(pairs.size, everyLook.length * (everyLook.length - 1) + 1, 'every ordered pair, and the first from the default');
});

scenario('looks: each replaces the region names and the scale bar it finds', 'map=5.48/40.265/7.000&regionset=catalan-1375&regionstyle=plain&scale=beads&scaleborder=blank', async (page) => {
  await openDrawer(page);
  await wear(page, 'Plain');
  const q = await params(page);
  for (const k of ['regionset', 'regionstyle', 'scale', 'scaleborder']) assert.equal(q.get(k), null, k);
});

scenario('looks: a cartouche set to None stays None, also after a mood that lays its own', 'map=5.48/40.265/7.000', async (page) => {
  const cartouche = async () => (await params(page)).get('sprites').split(',').filter((k) => k.includes('cartouche'));
  await openDrawer(page);
  await wear(page, 'Plain');
  assert.equal((await cartouche()).length, 1, 'the default cartouche');
  await reveal(page, '#pick-cartouche');
  await page.locator('#pick-cartouche .none').click();
  for (const label of [...LOOKS, 'All the things']) { await wear(page, label); assert.deepEqual(await cartouche(), [], label); }
  await wear(page, 'Tasteful');
  assert.equal((await cartouche()).length, 1, 'the mood’s own');
  await reveal(page, '#density');
  await page.locator('#density').fill('1.5'); // the mood changed by hand: its cartouche is still the mood's
  await wear(page, 'Plain');
  assert.deepEqual(await cartouche(), [], 'None again');
  await wear(page, 'Tasteful');
  await reveal(page, '#pick-cartouche');
  const picked = page.locator('#pick-cartouche .thumb[data-key]').last();
  await picked.click();
  await wear(page, 'Plain');
  assert.equal((await cartouche()).length, 1, 'one picked over the mood’s is the reader’s');
});

scenario('looks: a mood opened from its link gives way to the default cartouche, as the mood clicked does', 'map=5.48/40.265/7.000&sprites=p:rose&land=off&rivers=off&lakes=off&mountains=off&trees=off&placement=historic&density=0', async (page) => {
  await openDrawer(page);
  assert.equal(await lookChip(page, 'Pilot’s chart').getAttribute('aria-checked'), 'true');
  await wear(page, 'Genoese, c. 1320–50');
  assert.match((await params(page)).get('sprites'), /cartouche/);
});

// Lozenges keep off the toolbar and the cartouche: under them the map is the one drawn with no lakes at all, on a wide
// window and on a phone, where the drawer's opening and closing moves the map under the toolbar.
const LAKES_WIDE = 'map=3.40/42.000/2.000&rivers=off&mountains=off&trees=off&lakes=', LAKES_PHONE = LAKES_WIDE.replace('42.000/2.000', '41.000/28.000');
scenario('looks: no lozenge stands under the toolbar or the cartouche, on a wide window or a phone', LAKES_WIDE + 'aguiar', async (page) => {
  // the canvas under each pinned element, and the whole of it in sight, as one number each
  const drawn = () => page.evaluate(() => {
    const c = document.getElementById('map'), r = c.getBoundingClientRect(), kx = c.width / r.width, ky = c.height / r.height;
    const sum = (b) => { const x0 = Math.max(0, b.left), y0 = Math.max(0, b.top); let h = 0; for (const v of c.getContext('2d').getImageData((x0 - r.left) * kx, (y0 - r.top) * ky, (b.right - x0) * kx, (b.bottom - y0) * ky).data) h = (h * 31 + v) | 0; return h; };
    const pinned = [document.querySelector('#where .row'), document.getElementById('cardCartouche')].map((e) => e.getBoundingClientRect()).filter((b) => b.width > 0);
    // on a wide window the cartouche is on the canvas itself, in the top right corner: its lower half, through which a lozenge shows
    if (pinned.length === 1) pinned.push({ left: r.left + 1262 / kx, top: r.top + 100 / ky, right: r.left + 1560 / kx, bottom: r.top + 205 / ky });
    return { pinned: pinned.map(sum), whole: sum({ left: r.left, top: r.top, right: Math.min(innerWidth, r.right), bottom: Math.min(innerHeight, r.bottom) }) };
  });
  const at = async (hash) => {
    await page.evaluate((h) => { document.getElementById('status').textContent = ''; location.hash = h; }, hash);
    await placed(page);
    return drawn();
  };
  const same = async (what, view) => {
    const wet = await drawn(), dry = await at(view + 'off');
    assert.deepEqual(wet.pinned, dry.pinned, what);
    assert.notEqual(wet.whole, dry.whole, `${what}: lozenges are drawn elsewhere`);
  };
  await same('a wide window', LAKES_WIDE);
  await page.setViewportSize({ width: 390, height: 844 });
  await at(LAKES_PHONE + 'aguiar');
  const redrawn = async () => { await page.evaluate(() => { document.getElementById('status').textContent = ''; }); await openDrawer(page); await placed(page); };
  await redrawn(); // the drawer opens: the map shrinks above it, and the lozenges are drawn again
  await redrawn(); // and closes
  await same('a phone', LAKES_PHONE);
});

scenario('sprites: a name this site lacks is said in the console; every look names only sprites it has', 'map=5.48/40.265/7.000', async (page) => {
  const said = [];
  page.on('console', (m) => { if (/no sprite/.test(m.text())) said.push(m.text()); });
  await page.reload();
  await placed(page);
  assert.deepEqual(said, [], 'a look names a sprite the packs lack');
  await page.evaluate(() => { document.getElementById('status').textContent = ''; location.hash = 'map=5.48/40.265/7.000&sprites=p:rose,v:no-such'; });
  await placed(page);
  assert.deepEqual(said, ['sprites=: no sprite v:no-such on this site']);
});

// ---------------------------------------------------------------- overlap, person, voyage line and other traditions

// docs/atlas/README.md, "The drawer"
scenario('sheets: the drawer names the chart under the view', 'map=6.14/40.000/7.400', async (page) => {
  const link = page.locator('#sheetLine a');
  await openDrawer(page);
  assert.match(await text(page, 'sheetLine'), /Carte Pisane, western circle/);
  assert.ok(await link.isVisible());
  assert.equal(await link.getAttribute('href'), 'https://gallica.bnf.fr/ark:/12148/btv1b52503226n');
  await page.evaluate(() => { document.getElementById('status').textContent = ''; location.hash = 'map=6.50/0.000/-140.000'; });
  await placed(page);
  assert.match(await text(page, 'sheetLine'), /PT6/);
  assert.equal(await link.count(), 0, 'a grid sheet follows no chart');
});

scenario('sheets: a sheet named for its chart does not name it twice', 'map=2.82/38.430/-25.468', async (page) => {
  await openDrawer(page);
  assert.match(await text(page, 'sheetLine'), /The world of the Catalan Atlas, 1375 \(Bibliothèque nationale de France\)/);
});

scenario('overlap: a rule round-trips, the default is left out, an unknown word is the default', 'map=6.14/40.474/7.400&overlap=cut', async (page) => {
  assert.equal(await value(page, 'overlap'), 'cut');
  await slide(page, 'density', 1.5);
  assert.equal((await params(page)).get('overlap'), 'cut');
  await page.evaluate(() => { location.hash = 'map=6.14/40.474/7.400&overlap=bogus'; });
  await placed(page);
  assert.equal(await value(page, 'overlap'), 'fit');
  await slide(page, 'density', 1.25);
  assert.equal((await params(page)).has('overlap'), false);
});

scenario('person: choosing a person\'s row writes person=, a link with it chooses that person, a malformed id is dropped', 'map=6.14/40.474/7.400', async (page) => {
  await page.locator('#people').click();
  await page.locator('#peopleList .head[data-head="The ancient world"]').click(); // the headings start shut
  const life = page.locator('#peopleList li[data-row]:not([hidden]) [data-person]').first();
  const id = await life.getAttribute('data-person');
  await life.click();
  assert.equal((await params(page)).get('person'), id);
  await page.evaluate((h) => { location.hash = h; }, `map=6.14/40.474/7.400&person=${id}`);
  await placed(page);
  assert.equal(await page.locator(`#peopleList [data-person="${id}"]`).getAttribute('aria-pressed'), 'true');
  await page.evaluate(() => { location.hash = 'map=6.14/40.474/7.400&person=Not%20An%20Id'; });
  await placed(page);
  assert.equal(await page.locator('#peopleList [aria-pressed="true"]').count(), 0);
});

scenario('person: moving a settings control keeps person= in the hash', 'map=6.14/40.474/7.400', async (page) => {
  await page.locator('#people').click();
  await page.locator('#peopleList .head[data-head="The ancient world"]').click();
  const life = page.locator('#peopleList li[data-row]:not([hidden]) [data-person]').first();
  const id = await life.getAttribute('data-person');
  await life.click();
  assert.equal((await params(page)).get('person'), id);
  await slide(page, 'density', 1.5); // any settings control rebuilds the style through readControls
  assert.equal((await params(page)).get('person'), id);
  assert.equal(await page.locator(`#peopleList [data-person="${id}"]`).getAttribute('aria-pressed'), 'true');
});

// The ochre wash is its own toggle over every mountain style; Colour was a style of its own, the hatched one washed,
// and the older `relief` named the drawn styles. Each older link opens the look it drew, and is written back in the new form.
for (const [old, mountains, wash, written] of [
  ['mountains=colour', 'ink', 'on', {}], ['relief=marina,engraved', 'ink', 'on', {}], ['relief=engraved', 'ink', 'off', { mountainwash: '0' }],
  ['mountains=ink', 'ink', 'off', { mountainwash: '0' }], ['mountains=shadow', 'shadow', 'off', { mountains: 'shadow', mountainwash: '0' }], ['mountains=me1937&mountainwash=0', 'me1937', 'off', { mountains: 'me1937', mountainwash: '0' }],
  ['mountains=me1954&mountainwash=1', 'me1954', 'on', { mountains: 'me1954', mountainwash: '1' }], ['mountains=bogus&relief=engraved', 'ink', 'off', { mountainwash: '0' }],
]) {
  scenario(`mountains: ${old} opens ${mountains} with the wash ${wash}`, `map=6.50/46.300/9.500&${old}`, async (page) => {
    assert.equal(await value(page, 'mountains'), mountains);
    assert.equal(await value(page, 'mountainWash'), wash);
    await page.mouse.move(400, 400); await page.mouse.wheel(0, -120); // the page rewrites the hash
    await page.waitForFunction(() => !/map=6\.50\//.test(location.hash) && !/relief=|mountains=(colour|ink)\b/.test(location.hash), null, { timeout: 60000 });
    const q = await params(page);
    assert.deepEqual({ mountains: q.get('mountains'), mountainwash: q.get('mountainwash') }, { mountains: null, mountainwash: null, ...written });
  });
}

scenario('people and voyages: the medallion and the dividers open their own drawers, the person chosen in theirs; an older timeline= link opens the same and writes no key', 'map=6.14/40.474/7.400&person=ibn-battuta&timeline=a', async (page) => {
  const isOpen = (id) => page.evaluate((i) => document.getElementById(i).classList.contains('open'), id);
  assert.equal(await page.locator('#timelinePanel').count(), 0, 'the one wide timeline is still on the page');
  await page.locator('#people').click();
  assert.equal(await isOpen('peoplePanel'), true, 'the medallion did not open the People drawer');
  await page.locator('#peopleList li.open[data-row="ibn-battuta"] #personCard').waitFor();
  await page.locator('#voyages').click();
  assert.equal(await isOpen('voyagesPanel'), true, 'the dividers did not open the Voyages drawer');
  assert.equal(await page.locator('#voyagesPanel #voyageWidth').count(), 1, 'the line weight is not in the Voyages drawer');
  await page.mouse.move(400, 400); await page.mouse.wheel(0, -120); // the page rewrites the hash
  await page.waitForFunction(() => !/timeline=/.test(location.hash), null, { timeout: 60000 });
});

scenario('sight, site, pictures, pictureat: a sight\'s deal round-trips; a name no tile has is dropped with its keys', 'map=6.14/40.474/7.400&sight=Tyre&site=1&pictures=0,2&pictureat=0:35.200,33.270,1.5', async (page) => {
  await placed(page);
  // a wheel turn on the map makes the page rewrite the hash, so what is read back is the writer's (a drawer control would drop the sight from it)
  await page.mouse.move(1180, 760); await page.mouse.wheel(0, -120);
  await page.waitForFunction(() => /sight=Tyre/.test(location.hash) && /pictureat=/.test(location.hash), null, { timeout: 90000 });
  const q = await params(page);
  assert.equal(q.get('sight'), 'Tyre');
  assert.equal(q.get('site'), '1');
  assert.equal(q.get('pictures'), '0,2');
  assert.equal(q.get('pictureat'), '0:35.200,33.270,1.5');
  await page.goto(`${base}#map=6.14/40.474/7.400&sight=Nowhere&site=1&pictures=0`);
  await page.reload();
  await placed(page);
  await slide(page, 'density', 1.25);
  const s = await params(page);
  for (const k of ['sight', 'site', 'pictures', 'pictureat']) assert.equal(s.has(k), false, `${k} is not written without a subject`);
});

scenario('voyagewidth, voyagedraw: a link\'s line weight and pen time round-trip; others fall back and are not written', 'map=6.14/40.474/7.400&voyagewidth=3.2&voyagedraw=4', async (page) => {
  await slide(page, 'density', 1.5);
  const q = await params(page);
  assert.equal(q.get('voyagewidth'), '3.2');
  assert.equal(q.get('voyagedraw'), '4');
  await page.evaluate(() => { location.hash = 'map=6.14/40.474/7.400&voyagewidth=9&voyagedraw=2.2'; });
  await placed(page);
  await slide(page, 'density', 1.25);
  const r = await params(page);
  assert.equal(r.has('voyagewidth'), false, 'a width off the four is the default');
  assert.equal(r.has('voyagedraw'), false, 'a time off the slider\'s steps is the default');
});

scenario('bearing: a turned world round-trips in the link, north up is no key, and the compass turns it back', 'map=4.00/22.000/-15.000&bearing=270', async (page) => {
  await slide(page, 'density', 1.5);
  assert.equal((await params(page)).get('bearing'), '270');
  await page.keyboard.press('Escape'); // the open drawer lies over the right gutter's compass
  await page.locator('#compass').click();
  await page.waitForFunction(() => !new URLSearchParams(location.hash.slice(1)).has('bearing'));
  await placed(page);
  assert.equal(await page.locator('#compass').isVisible(), true, 'north up with no sheet laid: the compass still shows, beside the walk-around buttons');
});

scenario('charts: charts=all is kept in the link and lists the other traditions', 'map=6.14/40.474/7.400&charts=all', async (page) => {
  await slide(page, 'density', 1.5);
  assert.equal((await params(page)).get('charts'), 'all');
  await page.waitForFunction(() => !document.getElementById('otherTraditions').hidden);
  assert.ok(await page.locator('#worldList li').count() > 0, 'a row per chart');
});

scenario('charts: charts=all in the query, not the hash, lists the other traditions and is then kept in the hash', 'map=6.14/40.474/7.400', async (page) => {
  await page.goto(`${base}?charts=all#map=6.14/40.474/7.400`);
  await placed(page);
  await slide(page, 'density', 1.5);
  assert.equal((await params(page)).get('charts'), 'all');
  await page.waitForFunction(() => !document.getElementById('otherTraditions').hidden);
  assert.ok(await page.locator('#worldList li').count() > 0, 'a row per chart');
});

// ---------------------------------------------------------------- under the hood (temporary): debug= and tune=

// the drawer open at its collapsed "Under the hood" section, opened
const hood = async (page) => { await openDrawer(page); await page.evaluate(() => { document.getElementById('hood').open = true; }); };
const chip = (page, id, v) => page.locator(`#${id} [data-value="${v}"]`).click();

scenario('debug: the sheets chips round-trip', 'map=6.14/40.474/7.400', async (page) => {
  assert.equal((await params(page)).has('debug'), false);
  assert.equal(await value(page, 'debug'), 'off');
  await hood(page);
  await chip(page, 'debug', 'sheets,rings');
  assert.equal((await params(page)).get('debug'), 'sheets,rings');
  await chip(page, 'debug', 'off');
  assert.equal((await params(page)).has('debug'), false);
});

scenario('debug: a hash names its layers in one order, and an unknown word is dropped', 'map=6.14/40.474/7.400&debug=rings,bogus,sheets', async (page) => {
  assert.equal(await value(page, 'debug'), 'sheets,rings');
  await slide(page, 'density', 1.5);
  assert.equal((await params(page)).get('debug'), 'sheets,rings');
});

scenario('debug: a bad value falls back to off and is not written back', 'map=6.14/40.474/7.400&debug=bogus', async (page) => {
  assert.equal(await value(page, 'debug'), 'off');
  await slide(page, 'density', 1.5);
  assert.equal((await params(page)).has('debug'), false);
});

scenario('tune: a link\'s knobs round-trip', 'map=6.14/40.474/7.400&tune=radius:0.5,reach:1.5,origin:zero,curated:0,roselines:0,roseshare:0.6,sheetroses:6', async (page) => {
  assert.deepEqual(await Promise.all(['tuneRadius', 'tuneReach', 'tuneOrigin', 'tuneCurated', 'tuneRoselines', 'tuneRoseshare', 'tuneSheetroses'].map((id) => value(page, id))), ['0.5', '1.5', 'zero', '0', '0', '0.6', '6']);
  assert.equal(await text(page, 'tuneRadiusOut'), '0.5 of sheet height');
  assert.equal(await text(page, 'tuneReachOut'), '1.5 × diagonal');
  await slide(page, 'density', 1.5);
  assert.equal((await params(page)).get('tune'), 'radius:0.5,reach:1.5,origin:zero,curated:0,roselines:0,roseshare:0.6,sheetroses:6');
});

scenario('tune: the sliders and chips write their knob, and only it', 'map=6.14/40.474/7.400', async (page) => {
  assert.equal((await params(page)).has('tune'), false);
  await hood(page);
  await page.locator('#tuneRadius').fill('0.5');
  assert.equal((await params(page)).get('tune'), 'radius:0.5');
  assert.equal(await text(page, 'tuneRadiusOut'), '0.5 of sheet height');
  await chip(page, 'tuneOrigin', 'zero');
  assert.equal((await params(page)).get('tune'), 'radius:0.5,origin:zero');
  await page.locator('#tuneRadius').fill('0.4'); // back to the default: left out
  await chip(page, 'tuneOrigin', 'rose');
  assert.equal((await params(page)).has('tune'), false);
});

scenario('tune: rose share and roses per sheet are the band\'s own until moved', 'map=6.14/40.474/7.400', async (page) => {
  assert.match(await text(page, 'tuneRoseshareOut'), /band's own/);
  await slide(page, 'density', 1.5); // a write from another control leaves them unset
  assert.equal((await params(page)).has('tune'), false);
  await hood(page);
  await page.locator('#tuneSheetroses').fill('2');
  assert.equal((await params(page)).get('tune'), 'sheetroses:2');
  assert.equal(await text(page, 'tuneSheetrosesOut'), '2');
});

scenario('tune: a bad or default value falls back and is not written back', 'map=6.14/40.474/7.400&tune=radius:9,reach:x,origin:north,curated:2,sheetroses:2.5,roseshare:0.4,junk', async (page) => {
  assert.equal(await value(page, 'tuneRadius'), '0.4');
  assert.equal(await value(page, 'tuneOrigin'), 'rose');
  assert.equal(await value(page, 'tuneCurated'), '1');
  await slide(page, 'density', 1.5);
  // roseshare:0.4 is in range, so it is kept: its default is each band's own, not 0.4
  assert.equal((await params(page)).get('tune'), 'roseshare:0.4');
});

scenario('reset: the sheets and the knobs go back to default with the rest', 'map=6.14/40.474/7.400&debug=sheets&tune=radius:0.5,origin:zero,sheetroses:2', async (page) => {
  await page.evaluate(() => { document.getElementById('status').textContent = ''; });
  await openDrawer(page);
  await page.locator('#reset').click();
  await placed(page);
  assert.equal(await hash(page), '#map=6.14/40.474/7.400');
  assert.deepEqual(await Promise.all(['debug', 'tuneRadius', 'tuneOrigin', 'tuneSheetroses'].map((id) => value(page, id))), ['off', '0.4', 'rose', '4']);
  assert.match(await text(page, 'tuneSheetrosesOut'), /band's own/);
});
