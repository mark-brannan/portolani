// Hills and mountains after the period charts, drawn in code: a ground layer in the shape water.mjs
// set, a table of styles (RELIEF), a placement (reliefOf) and a pick by zoom (BANDS). Everything is
// in pixels after projection, so a pen stays one width at every zoom.
//
// The mountains stand on Natural Earth's mountain ranges (ranges.mjs): each range's ridges run along
// its Range/mtn polygon and the peaks heap along them, the great ranges from afar and the rest
// closer in. A view with no range in frame guesses, as the chart once did everywhere: the land is
// read for its distance from the sea, a range is seeded in a lon/lat cell, climbs to the inland
// ridge and runs along it, and a slow seeded noise over lon/lat says which country is mountainous.
// Hills are seeded on that same noise from HILL_ZOOM. The distance field is laid on the map's own
// pixel grid and every seed comes from its cell, so a pan does not reshuffle the land.
//
// Mountains are the ranges, drawn in the style selected (RELIEF_STYLES; several mix per range by
// seed). Hills are the clusters between them, which come back as humps for the scene to stand the
// Catalan Atlas's sprites on (the scene draws the sprites, not the humps). A hill sits
// on the foothill ground of the same noise as the ranges, inland and lower than a range, which
// stands in for elevation, the data holding none.

import { hatch, pen } from 'coast-wright';
import { frameBox } from './frame-box.mjs';
import { mulberry32 } from './rng.mjs';
import { chamfer, rangesIn, ridgesOf } from './ranges.mjs';

const RAD = Math.PI / 180;
const CELL = 16; // distance field cell, px
const PAD = 384; // px of land read beyond the view, so a range's distance from the sea is the same wherever it sits on screen
const SEED_PAD = 140; // px beyond the view where a range may still be seeded and reach into it
const DEEP = 120; // px from the sea past which land counts as equally deep
const NOISE_DEG = 7; // the mountainous country's grain, degrees
// The noise's seed: chosen so the Alps, Pyrenees, Scandes, Carpathians, Caucasus, Apennines,
// Highlands, Rockies, Himalaya and Andes all fall on mountainous ground.
const NOISE_SALT = 3781;
const HILL_ZOOM = 9;
// From each zoom: the range cell (px), a peak's height (px) and the share of the land that is mountainous.
const BANDS = [
  { zoom: 0, cell: 260, peak: 30, share: 0.5 },
  { zoom: 5, cell: 260, peak: 26, share: 0.5, hillCell: 140, hill: 9 },
  { zoom: HILL_ZOOM, cell: 320, peak: 20, share: 0.5, hillCell: 120, hill: 11 },
];
export const RELIEF_ZOOM = 2; // from here the land is big enough to hold a range

// ---------------------------------------------------------------- seeds

const hash = (...n) => n.reduce((h, v) => Math.imul(h ^ (v | 0), 16777619), 2166136261) | 0;
const mod = (a, n) => ((a % n) + n) % n;

// Value noise over lon/lat, 0..1, smooth across NOISE_DEG cells; the same at every zoom.
function noise(lon, lat) {
  const n = Math.round(360 / NOISE_DEG), u = lon / NOISE_DEG, v = lat / NOISE_DEG;
  const i = Math.floor(u), j = Math.floor(v), s = (t) => t * t * (3 - 2 * t), fu = s(u - i), fv = s(v - j);
  const at = (a, b) => mulberry32(hash(NOISE_SALT, mod(a, n), b))();
  return (at(i, j) * (1 - fu) + at(i + 1, j) * fu) * (1 - fv) + (at(i, j + 1) * (1 - fu) + at(i + 1, j + 1) * fu) * fv;
}

// ---------------------------------------------------------------- distance from the sea

// The land of `polys` (lon/lat) rasterised at CELL px over the view and PAD round it, on the map's
// own pixel grid, and each land cell's chamfer distance (1, sqrt2) to the nearest sea cell, in px,
// up to DEEP. Outside the raster counts as land, which PAD keeps from mattering.
function depthField({ proj, land, createCanvas, w, h }) {
  const { k, lonCenter } = proj;
  // the screen position of the map's pixel origin, so the cells sit still under a pan
  const ox = w / 2 - lonCenter * RAD * k, oy = proj.y(0, lonCenter);
  const x0 = Math.floor((-PAD - ox) / CELL) * CELL + ox, y0 = Math.floor((-PAD - oy) / CELL) * CELL + oy;
  const cols = Math.ceil((w + 2 * PAD) / CELL) + 1, rows = Math.ceil((h + 2 * PAD) / CELL) + 1;
  const c = createCanvas(cols, rows), g = c.getContext('2d');
  g.setTransform(1 / CELL, 0, 0, 1 / CELL, -x0 / CELL, -y0 / CELL);
  g.fillStyle = '#000';
  g.beginPath();
  for (const poly of land) for (const ring of poly) {
    let prev = null;
    ring.forEach(([lon, lat], i) => {
      if (proj.visible && !proj.visible(lon, lat)) { prev = null; return; } // behind an azimuthal horizon
      const px = proj.x(lon, lat), py = proj.y(lat, lon);
      if (!i || prev === null || Math.hypot(px - prev[0], py - prev[1]) > Math.PI * k) g.moveTo(px, py); else g.lineTo(px, py); // a jump is the seam, in any bearing
      prev = [px, py];
    });
    g.closePath();
  }
  g.fill('evenodd');
  const alpha = g.getImageData(0, 0, cols, rows).data, inside = new Uint8Array(cols * rows);
  for (let i = 0; i < inside.length; i++) inside[i] = alpha[i * 4 + 3] > 40 ? 1 : 0;
  const d = chamfer(inside, cols, rows, false); // outside the raster counts as land
  // a cell's distance is to its centre; land cells are at least half a cell deep
  return (px, py) => {
    const cx = Math.floor((px - x0) / CELL), cy = Math.floor((py - y0) / CELL);
    if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) return 0;
    const v = d[cy * cols + cx];
    return v ? Math.min(DEEP, (v - 0.5) * CELL) : 0;
  };
}

// ---------------------------------------------------------------- placement

const bandOf = (zoom) => BANDS.findLast((b) => zoom >= b.zoom);

// The lon/lat cells of `px` screen px at the whole zoom, on Mercator rows, that a view and `pad`
// round it meets, each with its own random stream; a cell is the same cell under any pan.
function cellsOf(proj, w, h, px, pad, salt) {
  const zi = Math.floor(proj.zoom), deg = (px * 360) / (512 * 2 ** zi), row = deg * RAD, n = Math.round(360 / deg);
  // clamped, as Mercator is: a view's top row in another projection can reach past the pole, and the loop below would never end
  const merc = (lat) => Math.log(Math.tan(Math.PI / 4 + (Math.max(-85, Math.min(85, lat)) * RAD) / 2));
  const { lonMin, lonMax, latMin, latMax } = frameBox(proj, w, h, pad);
  const out = [], i0 = Math.floor(lonMin / deg), i1 = Math.min(Math.floor(lonMax / deg), i0 + n - 1); // never a cell twice round the world
  for (let i = i0; i <= i1; i++) {
    for (let j = Math.floor(merc(latMin) / row); j <= Math.floor(merc(latMax) / row); j++) {
      const rnd = mulberry32(hash(salt, zi, mod(i, n), j));
      const lon = (i + 0.1 + 0.8 * rnd()) * deg, lat = (2 * Math.atan(Math.exp((j + 0.1 + 0.8 * rnd()) * row)) - Math.PI / 2) / RAD;
      if (proj.visible && !proj.visible(lon, lat)) continue; // the far side of a globe
      out.push({ lon, lat, rnd, key: rnd() });
    }
  }
  return out.sort((a, b) => a.key - b.key); // a stable order, so two ranges contest a ridge the same way every time
}

// A range's spine: from the seed, up to the deepest cell near it, then each way along the ridge in
// steps of `step` px, turning at most 35 degrees a step toward the deeper side, until the land
// grows too shallow or the spine reaches `half` px each way.
function spineOf(depth, x, y, { step, min, half, heading, rnd }) {
  for (let i = 0; i < 6; i++) { // climb
    let best = [x, y, depth(x, y)];
    for (let a = 0; a < 8; a++) {
      const nx = x + Math.cos((a * Math.PI) / 4) * CELL, ny = y + Math.sin((a * Math.PI) / 4) * CELL, v = depth(nx, ny);
      if (v > best[2] + 1) best = [nx, ny, v];
    }
    if (best[0] === x && best[1] === y) break;
    [x, y] = best;
  }
  if (depth(x, y) < min) return null;
  // the ridge runs where the land stays deepest; on a plateau, the seed's own heading
  let dir = heading, deepest = -1;
  for (let a = 0; a < 16; a++) {
    const t = heading + (a * Math.PI) / 16, v = depth(x + Math.cos(t) * 40, y + Math.sin(t) * 40) + depth(x - Math.cos(t) * 40, y - Math.sin(t) * 40);
    if (v > deepest + 2) [dir, deepest] = [t, v];
  }
  const walk = (t) => {
    const pts = [];
    let px = x, py = y;
    for (let s = step; s <= half; s += step) {
      let next = null;
      const wander = (rnd() - 0.5) * 0.5; // where the land is all alike, the range still bends
      for (const turn of [wander, -0.3, 0.3, -0.6, 0.6]) {
        const u = t + turn, nx = px + Math.cos(u) * step, ny = py + Math.sin(u) * step, v = depth(nx, ny);
        if (!next || v > next[3] + 4) next = [nx, ny, u, v];
      }
      if (next[3] < min) break;
      [px, py, t] = next;
      pts.push([px, py]);
    }
    return pts;
  };
  return [...walk(dir + Math.PI).reverse(), [x, y], ...walk(dir)];
}

// A peak standing on its base at (x, y), `w` wide and `h` high, its crags from `rnd`.
function peakOf(x, y, w, h, rnd) {
  return { x, y, w, h, lean: (rnd() - 0.5) * 0.25, jag: [rnd(), rnd(), rnd(), rnd(), rnd(), rnd()] };
}

// A ridge's peaks, heaped: one on each point of `kept` ([x, y, swell, rnd], swell 0..1 the tallest,
// rnd the point's own random stream or none for `rnd`), with peaks behind to either side, more of
// them where it swells, and there a lower one in front.
function heap(kept, P, shared) {
  const mine = [];
  for (const [x, y, swell, own] of kept) {
    const rnd = own ?? shared;
    const ph = P * swell * (0.85 + 0.3 * rnd());
    mine.push(peakOf(x + (rnd() - 0.5) * P * 0.3, y, ph * (1.7 + 0.4 * rnd()), ph, rnd));
    for (const side of [-1, 1]) {
      if (rnd() > swell * 0.85) continue;
      const bh = ph * (0.7 + 0.25 * rnd());
      mine.push(peakOf(x + side * ph * (0.7 + 0.3 * rnd()), y - ph * (0.3 + 0.25 * rnd()), bh * 1.8, bh, rnd));
    }
    if (swell > 0.9 && rnd() < 0.5) {
      const fh = ph * (0.55 + 0.15 * rnd());
      mine.push(peakOf(x + (rnd() - 0.5) * P * 1.2, y + ph * 0.35, fh * 1.7, fh, rnd));
    }
  }
  return mine;
}

// A great range stands taller than a lesser one, by Natural Earth's scalerank (1 the greatest).
const rankScale = (rank) => 1 - 0.06 * (Math.min(6, Math.max(1, rank)) - 1);

// The ranges' spines in a view, in px: each ridge of each range shown (ranges.mjs) projected and cut
// at the seam, then stepped along from its start every `step` px, so a pan moves every point with the
// map. A side ridge stands only where it is far enough from its neighbours to read as its own ridge.
// Each spine is { id, pts: [[x, y, swell], ...], scale }.
function rangeSpines(view, P, step) {
  const { proj, w, h } = view, k = proj.k, out = [];
  const box = frameBox(proj, w, h, SEED_PAD);
  const inFrame = (x, y) => x > -SEED_PAD && x < w + SEED_PAD && y > -SEED_PAD && y < h + SEED_PAD;
  for (const r of rangesIn(view.ranges, proj.zoom, box)) {
    ridgesOf(r, view.createCanvas).forEach((ridge, ri) => {
      if (ri > 0 && ridge.width * k < P * 4) return;
      const runs = [[]];
      for (const [lon, lat, depth] of ridge.pts) {
        if (proj.visible && !proj.visible(lon, lat)) { runs.push([]); continue; }
        const x = proj.x(lon, lat), y = proj.y(lat, lon), run = runs.at(-1), prev = run.at(-1);
        if (prev && Math.hypot(x - prev[0], y - prev[1]) > Math.PI * k * 0.5) runs.push([]);
        runs.at(-1).push([x, y, Math.min(1, depth / ridge.width)]);
      }
      runs.filter((run) => run.length).forEach((run, ui) => {
        const len = [0];
        for (let i = 1; i < run.length; i++) len.push(len[i - 1] + Math.hypot(run[i][0] - run[i - 1][0], run[i][1] - run[i - 1][1]));
        const L = len.at(-1), pts = [];
        // a ridge shorter than a step stands one peak, midway
        const marks = L < step ? [L / 2] : Array.from({ length: Math.floor(L / step) + 1 }, (_, i) => i * step + (L - Math.floor(L / step) * step) / 2);
        let j = 0;
        for (const s of marks) {
          while (j < run.length - 2 && len[j + 1] < s) j++;
          const a = run[j], b = run[Math.min(j + 1, run.length - 1)], t = len[j + 1] > len[j] ? (s - len[j]) / (len[j + 1] - len[j]) : 0;
          const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, depth = a[2] + (b[2] - a[2]) * t;
          // each point its own stream, so a point cut at the frame's edge leaves the rest as they were
          if (inFrame(x, y)) pts.push([x, y, 0.6 + 0.4 * Math.sqrt(Math.max(0, depth)), mulberry32(hash(r.id, ri, ui, Math.round(s / step)))]);
        }
        if (pts.length) out.push({ id: hash(r.id, ri, ui), pts, scale: rankScale(r.rank) });
      });
    });
  }
  return out;
}

// What a view holds: { peaks, humps }, each { x, y, w, h, style, ... } in screen px, its base at
// (x, y); a peak's `style` is one of `view.styles`, a hump (a hill, only when `view.hills`) is
// 'marina'. `view` is { proj, land, ranges, createCanvas, w, h, styles, hills }: the projection, the
// land in lon/lat, the mountain ranges (ranges.mjs's rangesOf; none falls back to the land's
// distance from the sea), a canvas maker, the canvas size, the styles the mountains are drawn in
// (RELIEF_STYLES; none draws no mountain) and whether hills are wanted.
//
// The mountains run along the ranges in frame. A view with none of them in frame (or no ranges at
// all) guesses its ranges as it always has: seeded in lon/lat cells on the mountainous ground of the
// noise, each climbing to the inland ridge and running along it.
export function reliefOf(view) {
  const { proj, w, h } = view, band = bandOf(proj.zoom);
  const styles = view.styles ?? [];
  const styleOf = (key, of) => of[Math.floor(key * 1e9) % of.length];
  if (proj.zoom < RELIEF_ZOOM || !view.land.length || !(styles.length || view.hills)) return { peaks: [], humps: [] };
  const depth = depthField(view), P = band.peak, min = P * 0.9;
  const peaks = [], spines = [];
  const near = (x, y, r) => spines.some((s) => s.some(([sx, sy]) => Math.hypot(sx - x, sy - y) < r));
  // the ranges in frame, the greatest first; a point at sea (a polygon past the coast) stands nothing
  for (const s of view.ranges?.length ? rangeSpines(view, P, P * 0.8) : []) {
    const kept = s.pts.filter(([x, y]) => depth(x, y) > 0 && !near(x, y, P * 2.2));
    if (!kept.length) continue;
    spines.push(kept);
    const style = styles.length && styleOf(mulberry32(s.id)(), styles), mine = heap(kept, P * s.scale);
    if (style) peaks.push(...mine.map((p) => ({ ...p, style })));
  }
  if (!spines.length) for (const c of cellsOf(proj, w, h, band.cell, SEED_PAD, 1)) {
    if (noise(c.lon, c.lat) < 1 - band.share) continue;
    const sx = proj.x(c.lon, c.lat), sy = proj.y(c.lat, c.lon);
    if (depth(sx, sy) < min) continue;
    const half = Math.min(band.cell * 0.5, 20 + depth(sx, sy) * 1.2) * (0.6 + 0.5 * c.rnd());
    const spine = spineOf(depth, sx, sy, { step: P * 0.8, min, half, heading: c.rnd() * Math.PI, rnd: c.rnd });
    if (!spine || spine.length < 2 || near(spine[Math.floor(spine.length / 2)][0], spine[Math.floor(spine.length / 2)][1], P * 3.5)) continue;
    const kept = spine.filter(([x, y]) => !near(x, y, P * 2.2));
    if (kept.length < 2) continue;
    spines.push(kept);
    const style = styles.length && styleOf(c.key, styles);
    // tallest midway, lower toward the ends
    const mine = heap(kept.map(([x, y], i) => [x, y, 0.6 + 0.4 * Math.sin(Math.PI * (kept.length > 1 ? i / (kept.length - 1) : 0.5))]), P, c.rnd);
    if (style) peaks.push(...mine.map((p) => ({ ...p, style })));
  }
  const humps = [];
  if (band.hillCell && view.hills) {
    const H = band.hill;
    for (const c of cellsOf(proj, w, h, band.hillCell, SEED_PAD / 2, 2)) {
      if (noise(c.lon, c.lat) < 0.8 - band.share) continue;
      const x = proj.x(c.lon, c.lat), y = proj.y(c.lat, c.lon);
      if (depth(x, y) < H * 2 || near(x, y, P * 2.2) || humps.some((m) => Math.hypot(m.x - x, m.y - y) < H * 5)) continue;
      // one to three humps in a row, the middle one the biggest
      const n = [1, 2, 2, 3, 3][Math.floor(c.rnd() * 5)];
      for (let i = 0; i < n; i++) {
        const hh = H * (i === Math.floor(n / 2) ? 1 : 0.75) * (0.85 + 0.3 * c.rnd()), hx = x + (i - (n - 1) / 2) * H * 1.6;
        if (depth(hx, y) >= H) humps.push({ x: hx, y: y + (c.rnd() - 0.5) * H * 0.3, w: hh * 2.2, h: hh, lean: (c.rnd() - 0.5) * 0.2, style: 'marina' });
      }
    }
  }
  return { peaks, humps };
}

// The peaks and humps whose box (x0, y0, x1, y1) is not `blocked`: kept clear of names, towns and
// the other ornaments. `peakBlocked`, when given, is the test for the peaks alone.
export const clearOf = (relief, blocked, peakBlocked = blocked) => {
  const free = (stop) => (p) => !stop(p.x - p.w / 2, p.y - p.h, p.x + p.w / 2, p.y);
  return { ...relief, peaks: relief.peaks.filter(free(peakBlocked)), humps: relief.humps.filter(free(blocked)) };
};

// ---------------------------------------------------------------- drawing

// A peak's outline (base left, up the lit side to the apex, down the shadow side), its shadow
// (right of the crest line) and its crest, in px. The flanks break at a shoulder or two, as the
// Carta Marina's crags do.
function peakShape({ x, y, w, h, lean, jag }) {
  const a = lean, j = (i, s) => (jag[i] - 0.5) * s;
  // up the lit side: a foothill shoulder, a step, the summit's rounded crag; down the shadow side
  // the same, steeper
  const at = (u, v) => [x + u * w, y - v * h];
  const left = [at(-0.5, 0), at(-0.38 + j(0, 0.06), 0.28 + j(1, 0.1)), at(-0.27, 0.34 + j(1, 0.08)), at(-0.16 + a * 0.5, 0.72 + j(2, 0.1)),
    at(a - 0.07, 0.96), at(a, 1)];
  const right = [at(a, 1), at(a + 0.06, 0.95), at(a + 0.12 + j(3, 0.05), 0.68 + j(4, 0.1)), at(0.2 + j(4, 0.05), 0.5),
    at(0.27, 0.46 + j(5, 0.1)), at(0.37 + j(5, 0.05), 0.24), at(0.5, 0)];
  const crest = [at(a, 1), at(a + 0.02 + j(2, 0.04), 0.62), at(0.04 + j(3, 0.06), 0.3), at(0.08, 0)];
  return { outline: [...left, ...right.slice(1)], lit: left, h, w, flanks: [...left, ...right.slice(1)], shadow: [...right, ...crest.slice().reverse().slice(0, -1)], crest, slope: Math.atan2(h, w * (0.5 - a)) };
}

// A rounded hump, a little lopsided, its shadow the right shoulder.
function humpShape({ x, y, w, h, lean }) {
  const top = (t) => [x + Math.cos(Math.PI * (1 - t)) * w / 2 + Math.sin(Math.PI * t) * lean * w, y - Math.sin(Math.PI * t) * h];
  const arc = Array.from({ length: 13 }, (_, i) => top(i / 12));
  const crest = [top(0.55), [x + w * 0.18, y - h * 0.35], [x + w * 0.12, y]];
  return { outline: arc, flanks: arc, shadow: [...arc.slice(7), ...crest.slice().reverse().slice(0, -1)], crest, slope: Math.atan2(h, w * 0.4) };
}

// coast-wright's hatch takes lon/lat; a shape already in px goes through as it is, with
// `centralMeridian: null`: px have no antimeridian, so no shape is cut at one.
const asIs = ([lon, lat]) => [lon, lat];

// After the Middle-earth map (mapeffects.co, "Tolkien mountains"): the shadow a flat ink fill that stops flat
// at the base, only a narrow strip of the left flank left lit, and a halo of paper round every peak, so one
// standing in front of another's shadow keeps its edge. The light stays on the left, as the other looks.
// `wash`, the Carta Marina's ochre (WASH), colours the lit strip in place of the paper; the halo stays paper.
function flatPeak(g, s, { ink, width, paper, halo, lit, wash }) {
  const path = (pts) => { g.beginPath(); pen(g, [pts], { close: true }); };
  path(s.outline); g.fillStyle = paper; g.strokeStyle = paper; g.lineWidth = halo * 2; g.stroke(); g.fill();
  path(s.outline); g.fillStyle = ink; g.fill();
  if (s.lit) { // the lit strip: the left flank and the same flank drawn in, wide at the base, none at the apex
    const base = s.lit[0][1];
    const inner = s.lit.map(([x, y]) => [x + s.w * lit * Math.min(1, Math.max(0, 1 - (base - y) / s.h)), y]).reverse();
    path([...s.lit, ...inner.slice(1)]); g.fillStyle = wash?.light ?? paper; g.fill();
  }
  g.beginPath(); pen(g, [s.flanks]); g.strokeStyle = ink; g.lineWidth = width; g.stroke();
}

// After Tolkien's Wilderland map (1937) and Christopher Tolkien's Middle-earth map (1954), pen alone: a sharp apex,
// flanks that break in two or three straight pitches, no rounded crag. The shadow is the whole
// right flank, back to a crest line that runs down from the apex.
function sharpShape({ x, y, w, h, lean, jag }) {
  const a = lean * 0.6, j = (i, s) => (jag[i] - 0.5) * s, at = (u, v) => [x + u * w, y - v * h];
  const left = [at(-0.5, 0), at(-0.34 + j(0, 0.08), 0.3 + j(1, 0.12)), at(-0.24 + j(1, 0.04), 0.42), at(-0.1 + a + j(2, 0.06), 0.74 + j(2, 0.08)), at(a, 1)];
  const right = [at(a, 1), at(a + 0.09 + j(3, 0.04), 0.7 + j(4, 0.1)), at(0.17 + j(4, 0.06), 0.48 + j(5, 0.08)), at(0.3 + j(5, 0.06), 0.26), at(0.5, 0)];
  const crest = [at(a, 1), at(a + 0.03 + j(3, 0.04), 0.6), at(0.03 + j(4, 0.04), 0.28), at(0.06, 0)];
  return { outline: [...left, ...right.slice(1)], lit: left, h, w, flanks: [...left, ...right.slice(1)], shadow: [...right, ...crest.slice().reverse().slice(0, -1)], crest, slope: Math.atan2(h, w * (0.5 - a)) };
}

// The foothill ridgelets Christopher Tolkien trails off a range: short wavy spurs below and beside a
// peak, each a sawtooth of a few bumps running away from the range, in px. Seeded from the peak's
// own crags, so they sit still under a pan.
function spursOf({ x, y, w, h, jag }) {
  const rnd = mulberry32(hash(...jag.map((v) => v * 1e6)));
  const spurs = [], n = Math.floor(rnd() * 3); // none, one or two
  for (let i = 0; i < n; i++) {
    const side = rnd() < 0.65 ? -1 : 1; // more on the lit side, where the Misty Mountains' western foothills fan out
    const sx = x + side * w * (0.4 + 0.3 * rnd()), sy = y + h * (0.1 + 0.3 * rnd());
    const dir = 0.15 + 0.4 * rnd(), len = w * (0.45 + 0.35 * rnd()), bumps = 2 + Math.floor(rnd() * 2), amp = h * (0.11 + 0.07 * rnd());
    const pts = [];
    for (let k = 0; k <= bumps * 2; k++) {
      const t = k / (bumps * 2), up = k % 2 ? amp * (0.7 + 0.6 * rnd()) : 0;
      pts.push([sx + side * len * t * Math.cos(dir), sy + len * t * Math.sin(dir) * 0.5 - up]);
    }
    spurs.push(pts);
  }
  return spurs;
}

// A pen peak: paper under it (it hides what stands behind), the shadow flank hatched densely in
// strokes running down the slope and darkest under the crest, the flanks inked, then its spurs: each a
// wavy line with short strokes under its right side. `wash` (WASH) lays the ochre in place of the paper,
// its shadow flank the red-brown under the hatching, as the Carta Marina's.
function penPeak(g, s, { ink, width, paper, hatching, spur, wash }) {
  g.beginPath(); pen(g, [s.outline], { close: true }); g.fillStyle = wash?.light ?? paper; g.fill();
  if (wash) { g.beginPath(); pen(g, [s.shadow], { close: true }); g.fillStyle = wash.shade; g.fill(); }
  g.fillStyle = ink;
  // solid from the apex down most of the flank, as the Misty Mountains' east wall prints, breaking into
  // strokes toward the base
  g.save(); g.beginPath(); pen(g, [s.shadow], { close: true }); g.clip();
  const top = s.shadow[0][1];
  if (hatching.solid) g.fillRect(s.outline[0][0] - s.w, top - 2, s.w * 3, s.h * hatching.solid + 2);
  // the strokes run from the ridge down the flank and stop short of the foot (hatching.foot of the height)
  g.beginPath(); g.rect(s.outline[0][0] - s.w, top - 2, s.w * 3, s.h * hatching.foot + 2); g.clip();
  hatch(g, [[s.shadow]], asIs, { angle: s.slope + hatching.turn, gap: hatching.gap, color: ink, width: hatching.width, alpha: hatching.alpha, centralMeridian: null });
  g.restore();
  g.strokeStyle = ink; g.lineWidth = width;
  g.beginPath(); pen(g, [s.flanks]); g.stroke();
  g.lineWidth = width * 0.75;
  g.beginPath(); pen(g, [s.crest]); g.stroke();
  if (!spur) return;
  // the skirt: strokes sloping away from the lit flank's foot, the western foothills' fan
  g.lineWidth = width * 0.5;
  g.beginPath();
  for (const [i, f] of [0.2, 0.42, 0.64].entries()) {
    const k = 1 + i * 0.5, [bx, by] = s.lit[Math.min(s.lit.length - 2, Math.floor(f * s.lit.length))];
    g.moveTo(bx - s.w * 0.02, by + s.h * 0.02); g.lineTo(bx - s.w * (0.12 + 0.06 * k), by + s.h * (0.1 + 0.05 * k));
  }
  g.stroke();
  for (const pts of s.spurs) {
    g.lineWidth = width * 0.7;
    g.beginPath(); pen(g, [pts]); g.stroke();
    g.lineWidth = width * 0.55;
    g.beginPath();
    for (let i = 1; i < pts.length; i += 2) { // under each bump's right side, two strokes down the slope
      const [bx, by] = pts[i], [nx, ny] = pts[i + 1] ?? pts[i];
      for (const f of [0.3, 0.65]) { const px = bx + (nx - bx) * f, py = by + (ny - by) * f; g.moveTo(px, py); g.lineTo(px + spur * 0.5, py + spur); }
    }
    g.stroke();
  }
}

// Each shape back to front: washed, its shadow side darker and hatched with short ink strokes down
// the slope, then the flanks and crest inked. `wash` null leaves the paper showing (an engraving).
function drawShapes(g, shapes, lookOf) {
  g.save();
  g.lineJoin = 'round'; g.lineCap = 'round';
  for (const s of shapes) {
    const { ink, light, shade, hatching, width, flat, penned, wash } = lookOf(s.style);
    if (flat) { flatPeak(g, s, { ink, width, wash, ...flat }); continue; }
    if (penned) { penPeak(g, s, { ink, width, hatching, wash, ...penned }); continue; }
    if (light) { g.beginPath(); pen(g, [s.outline], { close: true }); g.fillStyle = light; g.fill(); }
    if (shade) { g.beginPath(); pen(g, [s.shadow], { close: true }); g.fillStyle = shade; g.fill(); }
    hatch(g, [[s.shadow]], asIs, { angle: s.slope + 0.35, gap: hatching.gap, color: ink, width: hatching.width, alpha: hatching.alpha, centralMeridian: null });
    g.strokeStyle = ink; g.lineWidth = width;
    g.beginPath(); pen(g, [s.flanks]); g.stroke();
    g.lineWidth = width * 0.7;
    g.beginPath(); pen(g, [s.crest]); g.stroke();
  }
  g.restore();
}

const byDepth = (relief) => [
  ...relief.peaks.map((p) => ({ y: p.y, shape: () => (SHARP.has(p.style) ? { ...sharpShape(p), spurs: spursOf(p), style: p.style } : { ...peakShape(p), style: p.style }) })),
  ...relief.humps.map((p) => ({ y: p.y, shape: () => ({ ...humpShape(p), style: p.style }) })),
].sort((a, b) => a.y - b.y).map((s) => s.shape());

// The Carta Marina's wash: the lit side ochre-brown, the shadow side red-brown.
const WASH = { light: '#d2965a', shade: 'rgba(150, 70, 32, 0.7)' };

// The styles' pens: the palette is { ink, land, parchment } (the scene's ink, land tint and paper).
const LOOKS = {
  // Carta Marina, 1539: craggy ranges and humped hills washed ochre-brown, the shadow side red-brown
  // and hatched in ink; the hatched style with the wash on
  marina: ({ ink }) => ({ ink, ...WASH, hatching: { gap: 2.4, width: 0.7, alpha: 0.8 }, width: 1.1 }),
  // the same in ink alone, as the uncoloured prints were
  engraved: ({ ink, land }) => ({ ink, light: land, shade: null, hatching: { gap: 2.2, width: 0.7, alpha: 0.9 }, width: 1.1 }),

  // after the Middle-earth map: flat ink shadows, a narrow lit side, a paper halo round each peak
  shadow: ({ ink, land, parchment }) => ({ ink, light: null, shade: null, hatching: null, width: 1.1, flat: { paper: parchment ?? land, halo: 2, lit: 0.16 } }),
  // after Tolkien's own Wilderland map (1937), pen alone: sharp stacked peaks, the east flank hatched
  // nearly solid, foothill ridgelets trailing off the range
  me1937: ({ ink, land, parchment }) => ({ ink, width: 0.9, hatching: { gap: 1.7, width: 0.7, alpha: 0.9, solid: 0.8, foot: 1, turn: 0.5 }, penned: { paper: parchment ?? land, spur: 2.2 } }),
  // after Christopher Tolkien's 1954 map of Middle-earth: a hairline peak, the east flank hatched in a few strokes
  // from the ridge that stop short of the foot, the west flank blank, no halo, no spurs
  me1954: ({ ink, land, parchment }) => ({ ink, width: 0.8, hatching: { gap: 1.9, width: 0.75, alpha: 0.95, solid: 0, foot: 0.8, turn: 0.6 }, penned: { paper: parchment ?? land, spur: 0 } }),
};

// the styles drawn with the sharp pen profile, their peaks trailing spurs
const SHARP = new Set(['me1937', 'me1954']);

export const RELIEF_STYLES = ['off', ...Object.keys(LOOKS)];

// A style with the ochre wash laid on (palette.wash): the hatched one is the Carta Marina's own, the
// others keep their pen and take the ochre where they leave the paper showing.
const washed = (style, palette) => (style === 'engraved' ? LOOKS.marina(palette) : { ...LOOKS[style](palette), wash: WASH });

// Draw what reliefOf placed, each peak and hump in its own style, back to front; `data` is { proj, palette },
// the palette's `wash` true for the ochre wash over every style.
export function drawRelief(g, data, relief) {
  const { palette } = data;
  drawShapes(g, byDepth(relief), (style) => (!LOOKS[style] ? LOOKS.marina(palette) : palette.wash && style !== 'marina' ? washed(style, palette) : LOOKS[style](palette)));
}
