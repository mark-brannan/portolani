// Landmark peaks (scripts/peaks.mjs): which summits the site ships, and what a click on one finds.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { slimPeaks, peaksOf, peakTile, peakHeight, peakSize, roomFor, snowShare, PEAK_SIZE, TALL_HULL } from '../scripts/peaks.mjs';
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

test('a peak\'s tile gives its name and its height in metres and feet', () => {
  assert.deepEqual(peakTile({ name: 'Mount Rainier', elevation: 4392 }), { title: 'Mount Rainier', date: '4,392 m (14,409 ft)' });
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

test('a higher mountain stands taller, within the two ends, and only a high one has snow', () => {
  const { min, max, low, high } = PEAK_SIZE;
  assert.ok(peakHeight(4392) > peakHeight(2429) && peakHeight(2429) > peakHeight(1281));
  assert.deepEqual([peakHeight(300), peakHeight(low), peakHeight(high), peakHeight(8848)], [min, min, max, max]);
  assert.equal(snowShare(1281), 0);
  assert.ok(snowShare(4392) > snowShare(2429) && snowShare(8848) <= 0.5);
});

test('a peak is big only well inland in a great range; the rest are held smaller and shrink clear of the coast', () => {
  const full = peakHeight(4400), far = 1000;
  assert.equal(peakSize(4400, far, true), full);
  assert.ok(peakSize(4400, far, false) < 0.7 * full); // no great range round it
  assert.ok(peakSize(4400, 1.1 * full, true) < full); // it would fit, but the coast is close
  for (const room of [0, 15, 30, 60, 90, 140]) for (const great of [true, false]) assert.ok(peakSize(4400, room, great) <= room);
  // no jump as the room grows with the zoom
  for (let room = 0; room < 200; room++) assert.ok(peakSize(4400, room + 1, true) - peakSize(4400, room, true) <= 1);
});

test('the room for a mountain is what its outline leaves to the nearest shore, the gap kept', () => {
  const south = [[[-500, 60], [500, 60]]], h = roomFor(TALL_HULL, 0, 0, south, 0);
  assert.ok(h > 100 && h < 140, `${h.toFixed(0)} px over a shore 60 px south`); // the foot is a little under half the height below the middle
  assert.ok(roomFor(TALL_HULL, 0, 0, south, 5) < h);
  assert.ok(roomFor(TALL_HULL, 0, 0, [[[-500, -500], [500, 500]]], 0) < 1); // a shore through the middle leaves none
  assert.equal(roomFor(TALL_HULL, 0, 0, [], 5, 97), 97);
});
