// Landmark peaks: Natural Earth's 10m named summits (its geography regions' elevation points), each
// stood as one tall mountain, snow-capped where high, sized by its height and its prominence (`peakHeight`) and kept to
// what the coast leaves it (`bodyHull`), or as PEAK_INK where there is no room or a chart asks for ink, with a tile on a click that gives its name and height.
// The page letters nothing beside it; the Signal K webapp letters its name (scene.mjs `peakNames`).
//
// Which peaks: every summit (`mountain` or `spot elevation`; not a pass, a depression or a plateau)
// with a name and a height, shown from Natural Earth's own min_zoom, counted in 256 px tiles as
// water.mjs's `shown` reads it. Where a town is on the summit, scene.mjs placePeaks stands it beside
// the town; a peak is never dropped for a town alone.

export const PEAK_STYLES = ['off', 'catalan']; // the page's chip: none, or a peak on each; 'catalan' stays so saved links keep parsing
const SUMMITS = new Set(['mountain', 'spot elevation']);

// The peaks the site ships, from Natural Earth's elevation points (GeoJSON): the named summits, as a
// FeatureCollection of points carrying only what the page reads (name, elevation in metres, min_zoom,
// and the prominence in metres where `known`, data/peaks/prominence.json's list, has it), in the file's order. build-preview.mjs writes it to geo/peaks-10m.json and checks
// test/fixtures/peaks-10m.json against it.
export function slimPeaks(points, known = []) {
  const at = (name, [lon, lat]) => [name, lon, lat].join('|'), prominence = new Map(known.map((p) => [at(p.name, [p.lon, p.lat]), p.prominence]));
  const summits = points.features.filter((f) => SUMMITS.has(f.properties.featurecla) && f.properties.name && f.properties.elevation > 0);
  return {
    type: 'FeatureCollection',
    features: summits.map((f) => {
      const { name, elevation, min_zoom } = f.properties, coordinates = f.geometry.coordinates.map((v) => Math.round(v * 1e4) / 1e4), stands = prominence.get(at(name, coordinates));
      return { type: 'Feature', properties: { name, elevation, min_zoom, ...(stands && { prominence: stands }) }, geometry: { type: 'Point', coordinates } };
    }),
  };
}

// The peaks from slimPeaks's file: { name, lon, lat, elevation, prominence, minZoom }, `prominence` undefined where none is known.
export function peaksOf(geo) {
  return (geo?.features ?? []).map((f) => ({
    name: f.properties.name, lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1],
    elevation: f.properties.elevation, prominence: f.properties.prominence, minZoom: f.properties.min_zoom ?? 0,
  }));
}

// A peak's tile: its name, and its height in metres and feet.
export function peakTile(p) {
  const m = Math.round(p.elevation), ft = Math.round(p.elevation / 0.3048);
  return { title: p.name, date: `${m.toLocaleString('en')} m (${ft.toLocaleString('en')} ft)` };
}

// A landmark peak in ink: a lone pointed mountain, in the
// towers' idiom (scene.mjs TOWERS: SVG path layers, foot at y = 0, `p` filled with parchment and
// stroked in ink, `s` stroked only), PEAK_INK_H px tall on the chart.
export const PEAK_INK = { w: 9, h: 16, layers: [
  ['p', 'M-9 0L-4.5 -10L-1.5 -16L2 -9.5L9 0Z'],
  ['s', 'M-1.5 -16L-2.5 -9L-0.5 -3M3 -7.5L4.5 -2M-5 -7L-6.5 -2M0.5 -12L1.5 -8'],
] };
export const PEAK_INK_H = 26;
// PEAK_INK as SVG for a page's chip, in a 28 by 18 box, its foot on the box's floor
export const peakInkSvg = (paper = '#e9d8b4') => `<g transform="translate(14 17)" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round">${PEAK_INK.layers
  .map(([kind, d]) => `<path d="${d}" fill="${kind === 'p' ? paper : 'none'}"/>`).join('')}</g>`;

// The tall mountain: one peak in the Catalan hills' ochre, white above a snowline, drawn in code because a snowcap
// multiplied onto the land as the sprites are would vanish. It is layers of { pts, closed, fill, stroke, alpha, width,
// curve } in a box PEAK_BOX units square: x from -32 to 32, the summit at y = -60, the foot at 0 and a little ground below.

// How tall a peak is drawn where nothing is in its way, px: by its height above the sea and how far it stands above the
// ground round it (its topographic prominence) alike, their geometric mean, so Rainier stands out and the Matterhorn, a
// shoulder of Monte Rosa, does not. Set by Rainier: `px` tall at its own height and prominence, held between `min` and
// `max`. A peak of unknown prominence is given the median share of its height, PROMINENCE_SHARE.
export const PEAK_SIZE = { elevation: 4392, prominence: 4030, px: 97, min: 26, max: 120 };
export const PROMINENCE_SHARE = 0.8;
export function peakHeight({ elevation, prominence = PROMINENCE_SHARE * elevation }) {
  const s = PEAK_SIZE;
  return Math.max(s.min, Math.min(s.max, s.px * Math.sqrt((elevation / s.elevation) * (prominence / s.prominence))));
}
const PEAK_BOX = 64;
const FOOT = 60, SUMMIT = [1, -60];
// The y of the foot of a peak `h` px tall whose middle is at y
export const peakFoot = (y, h) => y - h / 2 + (FOOT * h) / PEAK_BOX;
// The share of the mountain under snow: none to 1,500 m, half from 4,200 m.
export const snowShare = (metres) => Math.max(0, Math.min(0.5, ((metres - 1500) / 2700) * 0.5));

const LEFT = [[-28, 0], [-22, -10], [-17, -19], [-13, -24], [-9, -33], [-6, -41], [-3, -50], [-1, -57], SUMMIT]; // the lit flank, foot to summit
const RIGHT = [SUMMIT, [3, -56], [6, -49], [8, -44], [11, -36], [15, -28], [19, -20], [23, -11], [28, 0]]; // the shaded one, summit to foot
const OUTLINE = [...LEFT, ...RIGHT.slice(1)];
const RIDGE = [SUMMIT, [2.5, -33], [5, 0]];
// where a run of points that climbs or falls all the way stands at height y
function xAt(run, y) {
  for (let i = 1; i < run.length; i++) {
    const [a, b] = [run[i - 1], run[i]];
    if ((y - a[1]) * (y - b[1]) <= 0) return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]);
  }
  return run.at(-1)[0];
}
// The snow's ragged lower edge, left flank to right, about `share` of the way down
function snowEdge(share) {
  const line = -60 * (1 - share), out = [[xAt(LEFT, line), line]];
  for (let x = -39, i = 0; x <= 41; x += 3, i++) {
    const y = line + (i % 2 ? -1 : 1) * (2.2 + (i % 3));
    if (y > -58 && x > xAt(LEFT, y) && x < xAt(RIGHT, y)) out.push([x, y]);
  }
  return [...out, [xAt(RIGHT, line), line]];
}
const above = (run, y) => run.filter((p) => p[1] < y);

const LIT = '#dcb886', BODY = '#c89a68', SHADE = '#8d5e36', GRASS = '#7fa35a', SNOW = '#fbf9f2', SNOW_SHADE = '#d9dee2';
function tallLayers(share, ink) {
  const layers = [
    { pts: [[-31, 1], [0, -4], [31, 1], [0, 6], [-31, 1]], curve: true, fill: GRASS, alpha: 0.75 },
    { pts: OUTLINE, closed: true, fill: BODY },
    { pts: [...LEFT, ...RIDGE.slice(1)], closed: true, fill: LIT, alpha: 0.75 },
    { pts: [...RIGHT, ...RIDGE.slice(1).reverse()], closed: true, fill: SHADE, alpha: 0.65 },
  ];
  if (share > 0) {
    const edge = snowEdge(share), line = edge[0][1], mid = xAt(RIDGE, line);
    layers.push({ pts: [...above(LEFT, line), ...above(RIGHT.slice(1), line), ...edge.slice().reverse()], closed: true, fill: SNOW });
    layers.push({ pts: [...above(RIGHT, line), ...edge.filter(([x]) => x > mid).reverse(), [mid, line]], closed: true, fill: SNOW_SHADE });
  }
  for (const pts of [RIDGE, [[-11, -22], [-12, -9]], [[-5, -30], [-4.5, -16]], [[10, -26], [9, -12]], [[15, -16], [15.5, -5]]]) layers.push({ pts, stroke: ink, alpha: 0.8, width: 0.7 });
  return [...layers, { pts: OUTLINE, stroke: ink, width: 1.1 }];
}

// Draw a mountain `elevation` metres high in a box `h` px square whose middle is at x, y, its lines in `ink`.
export function drawPeakTall(g, x, y, h, elevation, ink) {
  const s = h / PEAK_BOX;
  g.save();
  g.translate(x, peakFoot(y, h)); g.scale(s, s);
  g.lineJoin = 'round'; g.lineCap = 'round';
  for (const { pts, closed, curve, fill, stroke, alpha = 1, width } of tallLayers(snowShare(elevation), ink)) {
    g.beginPath(); g.moveTo(...pts[0]);
    if (curve) for (let i = 1; i < pts.length; i += 2) g.quadraticCurveTo(...pts[i], ...pts[i + 1]);
    else for (const p of pts.slice(1)) g.lineTo(...p);
    if (closed) g.closePath();
    g.globalAlpha = alpha;
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = width; g.stroke(); }
  }
  g.restore();
}

// The tall mountain as SVG for a page's chip, in a 28 by 18 box, its foot on the box's floor
export function peakTallSvg() {
  const paths = tallLayers(0.4, 'currentColor').map(({ pts, closed, curve, fill = 'none', stroke = 'none', alpha = 1, width = 0 }) => {
    const d = curve ? `M${pts[0]}` + pts.slice(1).map((p, i) => `${i % 2 ? ' ' : 'Q'}${p}`).join('') : `M${pts.join('L')}${closed ? 'Z' : ''}`;
    return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width * 1.6}" opacity="${alpha}"/>`;
  });
  return `<g transform="translate(14 17) scale(0.27)" stroke-linejoin="round" stroke-linecap="round">${paths.join('')}</g>`;
}

// ---------------------------------------------------------------- the room a drawing has

// A drawing's outline, foot and stroke with it, as the half planes of its convex hull: [nx, ny, s], where a point is
// off a drawing `h` px tall when nx * dx + ny * dy > s * h for one of them, dx and dy from its box's middle.
// It is read off the drawing's own layers, so a redrawn mountain needs no new outline.
function hullOf(pts) {
  const sorted = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list) => list.reduce((out, p) => {
    while (out.length > 1 && (out.at(-1)[0] - out.at(-2)[0]) * (p[1] - out.at(-2)[1]) - (out.at(-1)[1] - out.at(-2)[1]) * (p[0] - out.at(-2)[0]) <= 0) out.pop();
    return [...out, p];
  }, []).slice(0, -1);
  const ring = [...half(sorted), ...half(sorted.reverse())];
  return ring.map((a, i) => {
    const b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l];
    return [...n, n[0] * a[0] + n[1] * a[1]];
  });
}
// points in a drawing's own units as shares of its height, `foot` units from its box's middle down to y = 0, grown by half its line
const shares = (pts, units, foot, line) => pts.flatMap(([x, y]) => [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([i, j]) => [(x + i * line / 2) / units, (y + foot + j * line / 2) / units]));
const tallHull = (pts) => hullOf(shares(pts, PEAK_BOX, FOOT - PEAK_BOX / 2, 1.1));
export const TALL_HULL = tallHull(tallLayers(0, '').flatMap((l) => l.pts));
// The outline of all of a mountain `metres` high but its white cap: what may not cross a coast. The snowline is never
// under the box's middle, so the middle is always inside it, as roomFor needs.
export function bodyHull(metres) {
  const line = -60 * (1 - snowShare(metres)), pts = tallLayers(0, '').flatMap((l) => l.pts);
  return tallHull([...pts.filter(([, y]) => y >= line), [xAt(LEFT, line), line], [xAt(RIGHT, line), line]]);
}
export const INK_HULL = hullOf(shares(PEAK_INK.layers.flatMap(([, d]) => [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])])), PEAK_INK.h, PEAK_INK.h / 2, 1.1));

// A hull whose drawing has its middle dx, dy (shares of its height) off the point it is sized from. The point must lie in the hull.
export const moved = (hull, [dx, dy] = [0, 0]) => hull.map(([nx, ny, s]) => [nx, ny, s + nx * dx + ny * dy]);

// The tallest a drawing of outline `hull` may stand with its middle at x, y and stay `clear` px off every one of
// `lines` (shores, in px), up to `most`. Each line is read every WALK px, well inside any `clear`.
const WALK = 2;
export function roomFor(hull, x, y, lines, clear, most = Infinity) {
  let room = most;
  const read = (dx, dy) => {
    let off = -Infinity;
    for (const [nx, ny, s] of hull) off = Math.max(off, (nx * dx + ny * dy - clear) / s);
    room = Math.min(room, Math.max(0, off));
  };
  for (const line of lines) {
    for (let i = 1; i < line.length; i++) {
      const ax = line[i - 1][0] - x, ay = line[i - 1][1] - y, bx = line[i][0] - x, by = line[i][1] - y, far = room + clear;
      if ((ax > far && bx > far) || (ax < -far && bx < -far) || (ay > far && by > far) || (ay < -far && by < -far)) continue;
      const n = Math.ceil(Math.hypot(bx - ax, by - ay) / WALK) || 1;
      for (let k = 0; k <= n; k++) read(ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n);
    }
  }
  return room;
}

export const PEAK_LEAST = 20; // px, the smallest that still reads as a mountain; under it a peak is drawn in ink
