// It is a map first: no landmark peak's drawing hides a coast. Each drawing is put on its own canvas and its pixels laid
// over the coast's own ink, so the test shares nothing with the rule that sized it (scripts/peaks.mjs peakSize). Offline,
// on the 50m coast.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCanvas, loadImage, GlobalFonts, Path2D } from '@napi-rs/canvas';
import { createScene, keptWater, panView, W, H } from '../scripts/scene.mjs';
import { coastNames, joinNames } from '../scripts/names.mjs';
import { rangesFromRegions } from '../scripts/ranges-file.mjs';
import { peaksOf, peakHeight, drawPeakTall, PEAK_INK } from '../scripts/peaks.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const GEO = dirname(fileURLToPath(import.meta.resolve('coastlines/data/ne-land-50m')));
const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
const MADE = {
  'geo/names-50m.json': joinNames(read(join(ROOT, 'test', 'fixtures', 'sea-names-50m.json')), coastNames(read(join(GEO, 'ne-admin-0-countries-50m.geojson')), read(join(GEO, 'ne-coastline-50m.geojson')))),
  'geo/peaks-10m.json': read(join(ROOT, 'test', 'fixtures', 'peaks-10m.json')),
  'geo/ranges-10m.json': rangesFromRegions(join(GEO, 'ne-geography-regions-polys-10m.geojson')),
};
const kept = new Map(), once = (p, make) => kept.get(p) ?? kept.set(p, make()).get(p);
const resolve = (p) => (p.startsWith('geo/') ? join(GEO, p.slice(4)) : join(ROOT, p));
const env = {
  createCanvas,
  readJSON: async (p) => MADE[p] ?? once(p, () => read(resolve(p))),
  loadImage: (p) => once(p, () => loadImage(resolve(p))),
  loadFont: async (family) => { GlobalFonts.registerFromPath(join(ROOT, 'test', 'fixtures', 'IMFeENrm28P.ttf'), family); },
};
const peaks = peaksOf(MADE['geo/peaks-10m.json']);
const PLAIN = { scale: 'off', atlas: false, names: false, kinds: ['mountain'], lakes: 'plain' };
const standing = (scene) => scene.mountains.filter((m) => m.peak);
const peakIn = (scene, name) => standing(scene).find((m) => m.peak.name === name);

const S = 240;
const inkOf = (m, draw) => {
  const g = createCanvas(S, S).getContext('2d');
  g.translate(S / 2 - m.x, S / 2 - m.y);
  draw(g);
  return g.getImageData(0, 0, S, S).data;
};
// the pixels of a peak's drawing that fall on the coast's line, and on a drawn lake
function hidden(m, data) {
  const drawing = inkOf(m, (g) => {
    if (!m.ink) return drawPeakTall(g, m.x, m.y, m.h, m.peak.elevation, '#000');
    g.translate(m.x, m.y + m.h / 2); g.scale(m.h / PEAK_INK.h, m.h / PEAK_INK.h); g.lineWidth = 1.1;
    for (const [kind, d] of PEAK_INK.layers) { const path = new Path2D(d); if (kind === 'p') g.fill(path); g.stroke(path); }
  });
  const coast = inkOf(m, (g) => {
    g.lineWidth = 2; g.beginPath();
    for (const line of data.coast) line.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  });
  const lakes = inkOf(m, (g) => {
    const [lon, lat] = data.proj.invert(m.x, m.y);
    for (const l of keptWater(data).lakes) if (lon > l.box.x0 - 5 && lon < l.box.x1 + 5 && lat > l.box.y0 - 5 && lat < l.box.y1 + 5) {
      g.beginPath();
      for (const ring of l.polys.flat()) { ring.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...data.proj.project(...p))); g.closePath(); }
      g.fill('evenodd');
    }
  });
  const on = (other) => { let n = 0; for (let i = 3; i < drawing.length; i += 4) if (drawing[i] > 40 && other[i] > 40) n++; return n; };
  return { coast: on(coast), lake: on(lakes) };
}

for (const zoom of [5, 6.2]) { // 6.2 is where the last of them come in, and the coast is nearest
  test(`no shipped peak hides a coast or a lake at zoom ${zoom}`, async () => {
    const todo = new Set(peaks.filter((p) => p.minZoom <= zoom + 1)), over = [], wet = [], all = todo.size;
    let stood = 0;
    for (const p of todo) {
      const { scene, data } = await createScene(env, { ...PLAIN, view: { lon: p.lon, lat: Math.max(-80, Math.min(80, p.lat)), zoom } });
      for (const q of [...todo]) {
        const [x, y] = data.proj.project(q.lon, q.lat);
        if (q !== p && !(x > 60 && x < W - 60 && y > 60 && y < H - 60)) continue;
        todo.delete(q);
        const m = standing(scene).find((o) => o.peak.lon === q.lon && o.peak.lat === q.lat);
        if (!m) continue;
        stood++;
        const { coast, lake } = hidden(m, data), size = `${q.name} (${Math.round(m.h)} px)`;
        if (coast) over.push(size);
        if (lake) wet.push(size);
      }
    }
    assert.ok(stood > all * 0.8, `${stood} of ${all} stood`);
    assert.deepEqual(over, [], `${over.length} of ${stood} hide a coast`);
    assert.deepEqual(wet, [], `${wet.length} of ${stood} stand on a lake`);
  });
}

test('Etna, a lone volcano by the sea, is scaled back, and Rainier, inland in the Cascades, keeps its full height', async () => {
  const sicily = await createScene(env, { view: { lon: 14.5, lat: 38, zoom: 6.5 } });
  const etna = peakIn(sicily.scene, 'Monte Etna');
  assert.ok(etna.h < 0.6 * peakHeight(3322), `Etna is ${etna.h.toFixed(0)} px`);
  assert.deepEqual(hidden(etna, sicily.data), { coast: 0, lake: 0 });
  const sound = await createScene(env, { view: { lon: -121.8, lat: 47, zoom: 6.5 } });
  assert.equal(peakIn(sound.scene, 'Mount Rainier').h, peakHeight(4392));
});

test('a lone mountain far inland is not drawn at the big size', async () => {
  const { scene } = await createScene(env, { ...PLAIN, view: { lon: 37.35, lat: -3, zoom: 7 } });
  const { h } = peakIn(scene, 'Mount Kilimanjaro');
  assert.ok(h > 40 && h <= 0.6 * peakHeight(5895) + 1e-6, `${h.toFixed(0)} px`);
});

test('a peak keeps its size as the map moves, its coast in the frame or out of it, and does not jump as it zooms in', async () => {
  const at = async (view) => peakIn((await createScene(env, { ...PLAIN, view })).scene, 'Monte Etna').h;
  const view = { lon: 14.5, lat: 37.8, zoom: 6.5 }, h = await at(view);
  for (const [dx, dy] of [[37, -11], [-300, 90], [650, 0], [-690, 0], [0, 380]]) assert.equal((await at(panView(view, dx, dy))).toFixed(2), h.toFixed(2), `moved ${dx}, ${dy}`);
  let last = h;
  for (const zoom of [6.6, 6.7, 6.8, 6.9, 7]) {
    const next = await at({ ...view, zoom });
    assert.ok(next >= last - 0.01 && next < last + 6, `${last.toFixed(1)} to ${next.toFixed(1)} px at zoom ${zoom}`);
    last = next;
  }
});
