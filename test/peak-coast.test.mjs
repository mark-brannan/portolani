// It is a map first: only a landmark peak's white cap may cross a coast. Each drawing is put on its own canvas and its pixels laid
// over the coast's own ink, so the test shares nothing with the rule that sized it (scripts/peaks.mjs bodyHull). Offline,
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
import { peaksOf, peakHeight, peakFoot, snowShare, drawPeakTall, PEAK_INK, PEAK_SIZE } from '../scripts/peaks.mjs';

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
const asked = (name) => peakHeight(peaks.find((p) => p.name === name));
const peakIn = (scene, name) => standing(scene).find((m) => m.peak.name === name);

const S = 240;
const inkOf = (m, draw) => {
  const g = createCanvas(S, S).getContext('2d');
  g.translate(S / 2 - m.x, S / 2 - m.y);
  draw(g);
  return g.getImageData(0, 0, S, S).data;
};
// the pixels of a peak's drawing that fall on the coast's line, below its snow (`coast`) and in it (`cap`), and on a drawn lake
function hidden(m, data) {
  const drawing = inkOf(m, (g) => {
    if (!m.ink) return drawPeakTall(g, m.x, m.y, m.h, m.peak.elevation, '#000');
    g.translate(m.x, m.y + m.h / 2); g.scale(m.h / PEAK_INK.h, m.h / PEAK_INK.h); g.lineWidth = 1.1;
    for (const [kind, d] of PEAK_INK.layers) { const path = new Path2D(d); if (kind === 'p') g.fill(path); g.stroke(path); }
  });
  const coast = inkOf(m, (g) => {
    g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath(); // no mitre: a spike of coast would reach px past itself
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
  const snow = m.ink ? 0 : Math.floor((peakFoot(m.y, m.h) - (60 * (1 - snowShare(m.peak.elevation)) * m.h) / 64 - m.y + S / 2)) * S * 4; // where the pixels under the snowline begin
  const on = (other, from = 0, to = drawing.length) => { let n = 0; for (let i = from + 3; i < to; i += 4) if (drawing[i] > 40 && other[i] > 40) n++; return n; };
  return { coast: on(coast, snow), cap: on(coast, 0, snow), lake: on(lakes) };
}

for (const zoom of [5, 6.2]) { // 6.2 is where the last of them come in, and the coast is nearest
  test(`no shipped peak hides a coast but by its white cap, nor a lake, at zoom ${zoom}`, async () => {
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

test('Etna, by the sea, puts only its white cap over the coast; Rainier, inland, stands at its full height', async () => {
  const sicily = await createScene(env, { view: { lon: 14.995, lat: 37.755, zoom: 6.2 } }), etna = peakIn(sicily.scene, 'Monte Etna');
  assert.ok(etna.h > 50 && etna.h < 70 && etna.h < asked('Monte Etna'), `Etna is ${etna.h.toFixed(0)} px`);
  const { coast, cap, lake } = hidden(etna, sicily.data);
  assert.deepEqual({ coast, lake }, { coast: 0, lake: 0 });
  assert.ok(cap > 0, 'the cap crosses it');
  const sound = await createScene(env, { view: { lon: -121.8, lat: 47, zoom: 6.5 } });
  assert.equal(peakIn(sound.scene, 'Mount Rainier').h, asked('Mount Rainier'));
});

test('a great mountain standing alone is drawn at the cap, and the Matterhorn small beside Mont Blanc', async () => {
  const kibo = await createScene(env, { ...PLAIN, view: { lon: 37.35, lat: -3, zoom: 7 } });
  assert.equal(peakIn(kibo.scene, 'Mount Kilimanjaro').h, PEAK_SIZE.max);
  const alps = await createScene(env, { ...PLAIN, view: { lon: 7.66, lat: 45.98, zoom: 7 } });
  assert.ok(peakIn(alps.scene, 'Matterhorn').h < 0.6 * peakIn(alps.scene, 'Mont Blanc').h);
});

test('a peak keeps its size as the map moves, its coast in the frame or out of it, and does not jump as it zooms in', async () => {
  const at = async (view) => peakIn((await createScene(env, { ...PLAIN, view })).scene, 'Monte Etna').h;
  const view = { lon: 14.5, lat: 37.8, zoom: 6.2 }, h = await at(view);
  for (const [dx, dy] of [[37, -11], [-300, 90], [650, 0], [-690, 0], [0, 380]]) {
    const next = await at(panView(view, dx, dy));
    assert.ok(Math.abs(next - h) < 1, `moved ${dx}, ${dy}: ${h.toFixed(1)} to ${next.toFixed(1)} px`);
  }
  let last = h;
  for (const zoom of [6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 7]) {
    const next = await at({ ...view, zoom });
    assert.ok(next >= last - 0.01 && next < last + 12, `${last.toFixed(1)} to ${next.toFixed(1)} px at zoom ${zoom}`);
    last = next;
  }
});
