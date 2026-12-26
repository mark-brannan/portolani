// Landmark peaks (scripts/peaks.mjs): which summits the site ships, and what a click on one finds.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { slimPeaks, peaksOf, peakTile } from '../scripts/peaks.mjs';
import { peakHits } from '../scripts/scene.mjs';

const read = (u) => JSON.parse(readFileSync(fileURLToPath(u), 'utf8'));
const fixture = read(new URL('./fixtures/peaks-10m.json', import.meta.url));
const names = new Set(peaksOf(fixture).map((p) => p.name));

test('the committed peaks are what slimPeaks reads off the coastlines elevation points', () => {
  const points = read(import.meta.resolve('coastlines/data/ne-geography-regions-elevation-points-10m'));
  assert.deepEqual(slimPeaks(points), fixture);
});

test('every named summit is kept, inland ones too; a pass or a depression is not', () => {
  for (const n of ['Mount Rainier', 'Mount Baker', 'Mount Olympus', 'Monte Etna', 'Vesuvio', 'Pico del Teide', 'Mont Blanc', 'Mount Everest', 'Denali']) assert.ok(names.has(n), n);
  const points = read(import.meta.resolve('coastlines/data/ne-geography-regions-elevation-points-10m')).features;
  const kinds = new Set(points.filter((f) => names.has(f.properties.name)).map((f) => f.properties.featurecla));
  assert.ok([...kinds].every((k) => k === 'mountain' || k === 'spot elevation'), [...kinds].join());
  assert.equal(fixture.features.length, points.filter((f) => (f.properties.featurecla === 'mountain' || f.properties.featurecla === 'spot elevation') && f.properties.name && f.properties.elevation > 0).length);
});

const peak = (name, lat) => peaksOf(fixture).find((p) => p.name === name && (lat == null || Math.abs(p.lat - lat) < 1));

test('a peak\'s tile gives its name and its height in metres and feet', () => {
  assert.deepEqual(peakTile({ name: 'Mount Rainier', elevation: 4392 }), { title: 'Mount Rainier', date: '4,392 m (14,409 ft)' });
});

test('a peak\'s tile adds its region to the height\'s line, its other name, and a link named by its Wikidata id', () => {
  assert.deepEqual(peakTile(peak('Denali')), {
    title: 'Denali', date: '6,194 m (20,322 ft) · North America', text: 'Also called Mt. McKinley.',
    cited: { title: 'Wikidata Q130018', url: 'https://www.wikidata.org/wiki/Q130018' },
  });
  assert.deepEqual(peakTile(peak('Monte Etna')), { title: 'Monte Etna', date: '3,322 m (10,899 ft) · Europe' });
});

test('no two peaks share a Wikidata id', () => {
  const ids = peaksOf(fixture).map((p) => p.wikidata).filter(Boolean);
  assert.deepEqual(ids.filter((q, i) => ids.indexOf(q) !== i), []);
  assert.equal(peak('Mount Olympus', 40).wikidata, 'Q80344');
  assert.equal(peak('Mount Olympus', 48).wikidata, 'Q522586');
});

test('a region is never a sea beside a continent', () => {
  assert.equal(peak('Pico del Teide').region, 'Africa');
  assert.equal(peak('Mount Taranaki').region, 'Oceania, New Zealand');
  assert.equal(peak('Piton des Neiges').region, 'Indian Ocean'); // no continent: the ocean is all there is
  assert.deepEqual(peaksOf(fixture).filter((p) => /,.*\b(Ocean|Sea)\b|Seven seas/.test(p.region)).map((p) => p.name), []);
});

test('a click anywhere on a peak\'s drawing, or just off it, takes the peak', () => {
  const proj = { toPx: ([lon, lat]) => [lon * 10, lat * 10] }, tile = { title: 'Mount Baker' };
  const [m] = peakHits([{ at: [50, 40], w: 90, h: 55, tile }], proj, { x0: 0, y0: 0, x1: 1600, y1: 1000 });
  const inside = (x, y) => x > m.hit[0][0] && x < m.hit[1][0] && y > m.hit[0][1] && y < m.hit[2][1];
  assert.equal(m.tile, tile);
  assert.ok(inside(500 - 45 - 7, 400 - 27 - 7) && inside(500 + 45 + 7, 400 + 27 + 7), 'the whole sprite and a margin');
  assert.ok(!inside(500 + 45 + 10, 400));
  assert.deepEqual(peakHits([{ at: [500, 40], w: 90, h: 55, tile }], proj, { x0: 0, y0: 0, x1: 1600, y1: 1000 }), []); // off the window
});
