// Ornaments anchored to the earth: a moving frame draws the placed ornaments through the live
// projection. Offline, as the goldens are. Prints the frame cost at z5.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';
import { createScene, anchorScene, drawAnchored, linesAhead, movingInk, beastInk, viewProjection, paperSheet, W, H } from '../scripts/scene.mjs';
import { coastNames, joinNames } from '../scripts/names.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const GEO = dirname(fileURLToPath(import.meta.resolve('coastlines/data/ne-land-50m')));
const resolve = (p) => (p.startsWith('geo/') ? join(GEO, p.slice(4)) : join(ROOT, p));
const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
const names = joinNames(read(join(ROOT, 'test', 'fixtures', 'sea-names-50m.json')),
  coastNames(read(join(GEO, 'ne-admin-0-countries-50m.geojson')), read(join(GEO, 'ne-coastline-50m.geojson'))));
const env = {
  createCanvas,
  readJSON: async (p) => (p === 'geo/names-50m.json' ? names : p === 'geo/seas-50m.json' ? read(join(ROOT, 'test', 'fixtures', 'seas-50m.json')) : read(resolve(p))),
  loadImage: (p) => loadImage(resolve(p)),
  loadFont: async (family) => { GlobalFonts.registerFromPath(join(ROOT, 'test', 'fixtures', 'IMFeENrm28P.ttf'), family); },
};
const VIEW = { lon: 8.93, lat: 44.41, zoom: 5 };

test('anchored ornaments land where they were placed at the placed view, and slide with a pan', async () => {
  const { scene, data, bg } = await createScene(env, { view: VIEW, scale: 'off' });
  const a = anchorScene(scene, data);
  assert.ok(a.roses.length > 0 && a.rays.length > 0);
  const here = viewProjection(VIEW);
  for (const { o, at } of a.roses) {
    const [x, y] = here.project(...at);
    assert.ok(Math.hypot(x - o.x, y - o.y) < 0.5, 'a rose projects back to where it was placed');
  }
  // panned east by one degree, a rose sits left of where it was
  const east = viewProjection({ ...VIEW, lon: VIEW.lon + 1 });
  const [x] = east.project(...a.roses[0].at);
  assert.ok(x < a.roses[0].o.x - 10, 'the rose slid west with the earth');
  const g = createCanvas(W, H).getContext('2d');
  g.drawImage(paperSheet(bg, viewProjection(VIEW)), 0, 0);
  const before = g.getImageData(0, 0, W, H).data.slice();
  const times = [];
  for (let i = 0; i < 5; i++) { const t = performance.now(); drawAnchored(g, a, bg, { ...VIEW, lon: VIEW.lon + i * 0.2 }); times.push(performance.now() - t); }
  times.sort((p, q) => p - q);
  console.log(`# anchored frame at z5, median ${times[2].toFixed(0)} ms (node, napi canvas)`);
  const after = g.getImageData(0, 0, W, H).data;
  let moved = 0;
  for (let i = 0; i < after.length; i += 4) if (after[i] !== before[i]) moved++;
  assert.ok(moved > 1000, 'ornaments were drawn');

  const coast = a.names.filter((n) => Array.isArray(n.at[0]));
  assert.ok(coast.length > 0, 'the view has coast names');
  const h = createCanvas(W, H).getContext('2d');
  h.drawImage(paperSheet(bg, viewProjection(VIEW)), 0, 0);
  const blank = h.getImageData(0, 0, W, H).data.slice();
  drawAnchored(h, { ...a, towns: [], show: { ...a.show, rhumb: false, scale: "off", kinds: new Set(), names: true }, names: coast }, bg, VIEW);
  const inked = h.getImageData(0, 0, W, H).data;
  let drawn = 0;
  for (let i = 0; i < inked.length; i += 4) if (inked[i] !== blank[i]) drawn++;
  assert.ok(drawn > 100, 'a coast name is lettered in a moving frame');
});

// The paper's marks (mottling, grain, foxing) are the earth's, not the window's: panned by a whole
// number of px, the paper inside the rim's vignette is the same paper moved by that much; on the
// globe, where a pan turns the earth under the window, the paper is plain and the same everywhere.
test('the paper travels with the map as it pans; on the globe it is plain', async () => {
  const { bg } = await createScene(env, { view: VIEW, scale: 'off' });
  const DX = 64, k = viewProjection(VIEW).k, panned = { ...VIEW, lon: VIEW.lon + DX / k / (Math.PI / 180) };
  const pixels = (view) => paperSheet(bg, viewProjection(view)).getContext('2d').getImageData(0, 0, W, H).data.slice();
  const here = pixels(VIEW), there = pixels(panned);
  const diff = (shift) => { // mean channel difference over the middle, where the vignette is clear
    let sum = 0, n = 0;
    for (let y = H / 2 - 150; y < H / 2 + 150; y++) for (let x = W / 2 - 250; x < W / 2 + 250; x++) {
      const i = (y * W + x) * 4, j = (y * W + x - shift) * 4;
      for (let c = 0; c < 3; c++) { sum += Math.abs(here[i + c] - there[j + c]); n++; }
    }
    return sum / n;
  };
  assert.ok(diff(DX) < 0.5, `the same place on the paper is the same paper after the pan (${diff(DX).toFixed(2)})`);
  assert.ok(diff(0) > 2, `the same place on the window is not (${diff(0).toFixed(2)}): the paper moved`);
  const globe = (lon) => pixels({ ...VIEW, lon, projection: 'orthographic' });
  assert.deepEqual(globe(0), globe(40), 'the globe\'s paper does not change as it turns');
});

test('zoomed out from where they were placed, the finer winds fade first, then the eight winds, never brightening', () => {
  for (const across of [0.4, 1, 1.4, 2, Infinity]) for (const kind of [0, 1, 2]) {
    assert.equal(movingInk(kind, across, 0), movingInk(kind, across, -2), 'zoomed in, a ray keeps the ink it stopped with');
    let last = movingInk(kind, across, 0);
    for (let out = 0; out <= 4; out += 0.1) { const k = movingInk(kind, across, out); assert.ok(k >= 0 && k <= last + 1e-9); last = k; }
    assert.equal(last, 0, `a sheet ${across} windows wide, four levels out, draws no line of kind ${kind}`);
  }
  assert.ok(movingInk(0, 1.4, 1.5) > movingInk(1, 1.4, 1.5));
  assert.equal(movingInk(1, 360 / 281.25, 0), 1, 'the world sheet at zoom 2 keeps every line');
});

test('beasts placed close in are gone two levels out; the world band\'s stay', () => {
  assert.equal(beastInk(5, 0), 1);
  assert.equal(beastInk(5, 2), 0);
  assert.equal(beastInk(-1, 2), 1);
});

test('the lines a flight is bound for are those its landing draws, and none where the sheets are the same', async () => {
  const to = { lon: 12, lat: 25, zoom: 2 };
  const from = await createScene(env, { view: { ...VIEW, zoom: 5.5 }, scale: 'off' }), here = anchorScene(from.scene, from.data);
  const land = await createScene(env, { view: to, scale: 'off' }), there = anchorScene(land.scene, land.data);
  const ahead = linesAhead(to, here);
  assert.deepEqual(ahead.rayBands.map((r) => r.lines), there.rayBands.map((r) => r.lines));
  assert.equal(linesAhead(to, there), null);
  assert.equal(linesAhead(to, here, { rhumb: false }), null);
});

test('a flight over the same sheets lands with its lines and roses at the stop\'s ink', async () => {
  const at = { lon: 12, lat: 38, zoom: 2 }, to = { ...at, zoom: 3 };
  const from = await createScene(env, { view: at, scale: 'off' }), here = anchorScene(from.scene, from.data);
  const land = await createScene(env, { view: to, scale: 'off' }), there = anchorScene(land.scene, land.data);
  const ids = (a) => a.sheets.map((sh) => sh.id).sort();
  assert.deepEqual(ids(here), ids(there), 'both stops stand on the same sheets');
  assert.ok(here.rayBands.some((r) => movingInk(1, r.across, at.zoom - to.zoom) < 1), 'a narrow chart left its finer winds faint');
  const ahead = linesAhead(to, here);
  assert.equal(ahead.same, true);
  assert.deepEqual(ahead.rayBands.map((r) => r.lines), there.rayBands.map((r) => r.lines));
  // the last frame of the flight against the stop's own anchored frame, the lines and then the roses alone
  const frame = (a, kinds, rhumb, crossing) => {
    const g = createCanvas(W, H).getContext('2d'), none = { towns: [], names: [], monsters: [], ships: [], figures: [], mountains: [], late: { trees: [], worldNames: [], cities: [] } };
    drawAnchored(g, { ...a, ...none, show: { ...a.show, rhumb, kinds: new Set(kinds), names: false, scale: 'off' } }, land.bg, to, undefined, crossing);
    return g.getImageData(0, 0, W, H).data;
  };
  const crossing = { lines: ahead, share: 1 };
  assert.ok(Buffer.from(frame(here, [], true, crossing)).equals(Buffer.from(frame(there, [], true, null))), 'the lines do not jump');
  const lit = (d) => { let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i]; return n; };
  const faded = lit(frame(here, ['rose'], false, { lines: { ...ahead, same: false }, share: 1 }));
  assert.ok(lit(frame(here, ['rose'], false, crossing)) > faded, 'the roses are there on arrival');
});
