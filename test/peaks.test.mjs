// Landmark peaks (scripts/peaks.mjs): which summits the site ships, and what a click on one finds.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { slimPeaks, peaksOf, peakTile, peakHeight, roomFor, bodyHull, moved, snowShare, PEAK_SIZE, TALL_HULL } from '../scripts/peaks.mjs';
import { peakHits } from '../scripts/scene.mjs';

const read = (u) => JSON.parse(readFileSync(fileURLToPath(u), 'utf8'));
const fixture = read(new URL('./fixtures/peaks-10m.json', import.meta.url));
const known = read(new URL('../data/peaks/prominence.json', import.meta.url)).peaks;
const names = new Set(peaksOf(fixture).map((p) => p.name));

test('the committed peaks are what slimPeaks reads off the coastlines elevation points', () => {
  const points = read(import.meta.resolve('coastlines/data/ne-geography-regions-elevation-points-10m'));
  assert.deepEqual(slimPeaks(points, known), fixture);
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

test('every prominence on file is a shipped peak\'s, one each, and no more than its height bar the three Natural Earth has too low', () => {
  const by = new Map(peaksOf(fixture).map((p) => [[p.name, p.lon, p.lat].join('|'), p]));
  assert.equal(new Set(known.map((p) => [p.name, p.lon, p.lat].join('|'))).size, known.length);
  const over = known.filter((k) => { const p = by.get([k.name, k.lon, k.lat].join('|')); assert.ok(p, k.name); assert.equal(p.prominence, k.prominence); return k.prominence > 1.1 * p.elevation; });
  assert.deepEqual(over.map((p) => p.name).sort(), ['Mont Agel', 'Mount Marcy', 'Soufrière Hills Volcano']);
});

test('a peak is sized by its height and its prominence alike, between the two ends, and only a high one has snow', () => {
  const { min, max, px, elevation, prominence } = PEAK_SIZE, h = (e, p) => peakHeight({ elevation: e, prominence: p });
  assert.equal(h(elevation, prominence), px);
  assert.ok(h(4478, 1043) < 0.6 * h(4392, 4030), 'the Matterhorn, a shoulder, under Rainier');
  assert.ok(h(3000, 2000) > h(2000, 2000) && h(3000, 2000) > h(3000, 1000));
  assert.deepEqual([h(300, 100), h(8848, 8848)], [min, max]);
  assert.equal(h(2500, undefined), h(2500, 2000)); // unknown: the median share
  assert.equal(snowShare(1281), 0);
  assert.ok(snowShare(4392) > snowShare(2429) && snowShare(8848) <= 0.5);
});

test('a snowy mountain has more room by a coast above it than one with no snow; below it, the same', () => {
  const north = [[[-500, -30], [500, -30]]], south = [[[-500, 30], [500, 30]]], room = (metres, lines) => roomFor(bodyHull(metres), 0, 0, lines, 5, 200);
  assert.ok(room(4400, north) > 1.5 * room(1400, north));
  assert.equal(room(1400, north), roomFor(TALL_HULL, 0, 0, north, 5, 200));
  assert.equal(room(4400, south).toFixed(6), room(1400, south).toFixed(6));
  // moved up by a share of its height it stands further from the shore below, and its room still grows with no jump
  assert.ok(roomFor(moved(TALL_HULL, [0, -0.3]), 0, 0, south, 5, 200) > 1.5 * room(1400, south));
});

test('the room for a mountain is what its outline leaves to the nearest shore, the gap kept', () => {
  const south = [[[-500, 60], [500, 60]]], h = roomFor(TALL_HULL, 0, 0, south, 0);
  assert.ok(h > 100 && h < 140, `${h.toFixed(0)} px over a shore 60 px south`); // the foot is a little under half the height below the middle
  assert.ok(roomFor(TALL_HULL, 0, 0, south, 5) < h);
  assert.ok(roomFor(TALL_HULL, 0, 0, [[[-500, -500], [500, 500]]], 0) < 1); // a shore through the middle leaves none
  assert.equal(roomFor(TALL_HULL, 0, 0, [], 5, 97), 97);
});
