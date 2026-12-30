// Dulcert's own land figures on his sheet (docs/atlas/ornaments.md, docs/dulcert-1339). Offline.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';
import { createScene, anchorScene, viewProjection, figureHits, DEFAULT_VIEW, KINDS, W, H } from '../scripts/scene.mjs';
import { CURATED } from '../scripts/atlas.mjs';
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

const DULCERT = CURATED.find((c) => c.source === 'Dulcert, 1339');

test("Dulcert's set is his land figures, each cut from his chart and named, inside his sheet", () => {
  const own = DULCERT.ornaments;
  assert.ok(own.length >= 6, 'six or more figures');
  for (const id of ['musa', 'camel', 'nubia', 'elephant', 'red-sea', 'sheba']) assert.ok(own.some((f) => f.sprite === `dulcert-${id}`), `his Africa: ${id}`);
  for (const f of own) {
    assert.equal(f.kind, 'figure');
    assert.match(f.sprite, /^dulcert-/);
    assert.ok(f.name, `${f.sprite} is named for its tile`);
    const e = DULCERT.extent;
    assert.ok(f.lon >= e.west && f.lon <= e.east && f.lat >= e.south && f.lat <= e.north, `${f.sprite} lies on the sheet`);
  }
});

test("the first page draws Dulcert's own figures, keeps the lent ships and beasts, and each figure opens a tile", async () => {
  const { scene, data } = await createScene(env, { view: DEFAULT_VIEW, scale: 'off', kinds: KINDS });
  const figures = scene.figures.filter((f) => f.sheet === DULCERT.name && f.x > 0 && f.x < W && f.y > 0 && f.y < H);
  assert.ok(figures.length >= 3, `${figures.length} of Dulcert's figures on the first page`);
  assert.ok(scene.ships.length + scene.monsters.length > 0, 'a set of land figures leaves the sea its ships and beasts');
  const anchored = anchorScene(scene, data), proj = viewProjection(DEFAULT_VIEW);
  const hits = figureHits(anchored, proj, { x0: 0, y0: 0, x1: W, y1: H }, DEFAULT_VIEW.zoom).filter((m) => /^Cut from Angelino Dulcert/.test(m.tile.about ?? '')); // a lent beast names him too
  assert.ok(hits.length >= figures.length, 'every drawn figure is a mark');
  for (const m of hits) assert.ok(m.tile.title && m.tile.title !== 'A figure of the chart', 'its tile takes its own name');
});

test('with the figure kind off, none is drawn', async () => {
  const { scene } = await createScene(env, { view: DEFAULT_VIEW, scale: 'off', kinds: KINDS.filter((k) => k !== 'figure') });
  assert.equal((scene.figures ?? []).length, 0);
});

test('at density 0 no land figure is drawn', async () => {
  const { scene } = await createScene(env, { view: DEFAULT_VIEW, scale: 'off', kinds: KINDS, density: 0 });
  assert.equal((scene.figures ?? []).length, 0);
});

test("a figure's tap box grows with the view as its sprite does", async () => {
  const { scene, data } = await createScene(env, { view: DEFAULT_VIEW, scale: 'off', kinds: KINDS });
  const anchored = anchorScene(scene, data), rect = { x0: -1e6, y0: -1e6, x1: 1e6, y1: 1e6 };
  const width = (view) => figureHits(anchored, viewProjection(view), rect, DEFAULT_VIEW.zoom).filter((m) => /^Cut from Angelino Dulcert/.test(m.tile.about ?? '')).map((m) => m.hit[1][0] - m.hit[0][0]);
  const near = { ...DEFAULT_VIEW, zoom: DEFAULT_VIEW.zoom + 1 }, at = width(DEFAULT_VIEW), grown = width(near);
  assert.ok(at.length && at.length === grown.length);
  const k = viewProjection(near).k / viewProjection(DEFAULT_VIEW).k;
  for (const [i, w] of at.entries()) assert.ok(Math.abs(grown[i] / w - k ** 0.5) < 1e-6, `grown by ${grown[i] / w}, not ${k ** 0.5}`);
});
