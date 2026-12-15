// Mockup candidates for a dedicated landmark peak sprite, drawn in code on a canvas (render.mjs draws them).
// Each is one tall mountain that dwarfs the Catalan hills (packs/vivid/mountains-a..c, 31 to 40 px tall on the
// chart), white above a snowline set by its height, in the hills' palette and ink. Coordinates are a sprite's own:
// foot at y = 0, summit at y = -60, x from -HALF to HALF.
import { createCanvas, Path2D } from '@napi-rs/canvas';

const INK = '#2a1d12', BODY = '#c89a68', LIT = '#dcb886', SHADE = '#8d5e36', GRASS = '#7fa35a';
const SNOW = '#fbf9f2', SNOW_SHADE = '#d9dee2', PAPER = '#e9d8b4';
const RES = 3; // canvas px per chart px, so the mockup's crops stay sharp

// The drawn height of a peak, in chart px, from its height in metres: 55 px at 1,000 m to 115 px at 4,400 m and over.
export const peakHeight = (m) => Math.round(Math.max(55, Math.min(115, 55 + ((m - 1000) * 60) / 3400)));
// The share of the mountain under snow: none below 1,500 m (Vesuvius), half from 4,200 m (Rainier, Mont Blanc).
export const snowShare = (m) => Math.max(0, Math.min(0.5, ((m - 1500) / 2700) * 0.5));

// One mountain's outline, a craggy cone; `s` scales it about its foot's middle, `dx` moves it
const cone = (s = 1, dx = 0) => [[-28, 0], [-22, -10], [-17, -19], [-13, -24], [-9, -33], [-6, -41], [-3, -50], [-1, -57], [1, -60],
  [3, -56], [6, -49], [8, -44], [11, -36], [15, -28], [19, -20], [23, -11], [28, 0]].map(([x, y]) => [x * s + dx, y * s]);
const summitOf = (pts) => pts.reduce((a, b) => (b[1] < a[1] ? b : a));
const pathOf = (pts) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
const lineOf = (pts) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); return p; };

// A canvas `w` by `h` chart px holding a drawing in sprite units `halfW` wide each side and 64 tall (60 above the foot,
// 4 of ground below it); `draw(g)` draws in those units.
function canvasFor(w, h, halfW, draw) {
  const c = createCanvas(Math.max(1, Math.round(w * RES)), Math.max(1, Math.round(h * RES))), g = c.getContext('2d');
  g.scale(c.width / (2 * halfW), c.height / 64); g.translate(halfW, 60);
  g.lineJoin = 'round'; g.lineCap = 'round';
  draw(g);
  c.scale = RES;
  return c;
}

// the snow above `share` of the mountain's height, its lower edge ragged, the shaded flank greyed
function snow(g, pts, share, ink = false) {
  if (share <= 0) return;
  const [sx, sy] = summitOf(pts), line = sy * (1 - share), foot = pts[0][1];
  g.save(); g.clip(pathOf(pts));
  const edge = [];
  for (let x = -40, i = 0; x <= 40; x += 3, i++) edge.push([sx + x, line + (i % 2 ? -1 : 1) * (2.2 + (i % 3)) * (foot - sy) / 60]);
  const cap = pathOf([[sx - 40, sy - 5], [sx + 40, sy - 5], ...edge.reverse()]);
  g.fillStyle = ink ? PAPER : SNOW; g.fill(cap);
  if (!ink) { // the shaded flank under snow, right of the ridge
    g.save(); g.clip(cap); g.fillStyle = SNOW_SHADE; g.fill(pathOf([[sx, sy], [sx + 40, sy], [sx + 40, 0], [sx + 4, 0]])); g.restore();
  }
  g.restore();
}

function mountain(g, pts, share) {
  const [sx, sy] = summitOf(pts), foot = pts[0][1], ridge = [[sx, sy], [sx + 1.5, sy * 0.55], [sx + 4, foot]];
  const body = pathOf(pts);
  g.fillStyle = BODY; g.fill(body);
  g.save(); g.clip(body);
  g.fillStyle = LIT; g.globalAlpha = 0.75; g.fill(pathOf([[pts[0][0], foot], ...pts.filter(([x, y]) => x <= sx), ...ridge.slice(1)]));
  g.fillStyle = SHADE; g.globalAlpha = 0.65; g.fill(pathOf([...ridge, [pts[pts.length - 1][0], foot], ...pts.filter(([x]) => x > sx).reverse()]));
  g.globalAlpha = 1; g.restore();
  snow(g, pts, share);
  g.strokeStyle = INK; g.globalAlpha = 0.8; g.lineWidth = 0.7;
  g.stroke(lineOf(ridge));
  const fis = (x0, y0, x1, y1) => g.stroke(lineOf([[sx + x0, y0], [sx + x1, y1]]));
  const k = (foot - sy) / 60; // fissures down the flanks, below the snow
  fis(-12 * k, -22 * k, -13 * k, -9 * k); fis(-6 * k, -30 * k, -5.5 * k, -16 * k); fis(9 * k, -26 * k, 8 * k, -12 * k); fis(14 * k, -16 * k, 14.5 * k, -5 * k);
  g.globalAlpha = 1; g.lineWidth = 1.1;
  g.stroke(lineOf(pts));
}

const grass = (g, half) => {
  const p = new Path2D(); p.moveTo(-half, 1); p.quadraticCurveTo(0, -4, half, 1); p.quadraticCurveTo(0, 6, -half, 1); p.closePath();
  g.fillStyle = GRASS; g.globalAlpha = 0.75; g.fill(p); g.globalAlpha = 1;
};

// the engraved peak: paper inside, ink outline, hatching down the shaded flank below the snow, the snow left as paper
function engraved(g, pts, share, lw = 1) {
  const [sx, sy] = summitOf(pts), foot = pts[0][1], body = pathOf(pts), k = (foot - sy) / 60;
  g.fillStyle = PAPER; g.fill(body);
  g.save(); g.clip(body);
  g.strokeStyle = INK; g.lineWidth = 0.55 * lw;
  const below = sy * (1 - share);
  for (let y = below + 2; y < foot - 1; y += 2.4 * k) g.stroke(lineOf([[sx + 2 + (y - sy) * 0.08, y], [sx + 40, y + 6]]));
  // the lit flank, sparser and shorter, so the snow above reads as the only blank paper
  for (let y = below + 4; y < foot - 1; y += 4.8 * k) g.stroke(lineOf([[sx - 40, y + 8], [sx - 40 + (y - sy) * 0.45, y + 4]]));
  g.restore();
  snow(g, pts, share, true);
  if (share > 0) { // the snowline, a broken hairline
    const line = sy * (1 - share);
    g.save(); g.clip(pathOf(pts)); g.lineWidth = 0.45 * lw; g.setLineDash([1.6, 1.4]);
    const edge = [];
    for (let x = -40, i = 0; x <= 40; x += 3, i++) edge.push([sx + x, line + (i % 2 ? -1 : 1) * (2.2 + (i % 3)) * k]);
    g.stroke(lineOf(edge)); g.restore();
  }
  g.strokeStyle = INK; g.lineWidth = 0.8 * lw; g.stroke(lineOf([[sx, sy], [sx + 1.5, sy * 0.55], [sx + 4, foot]]));
  g.lineWidth = 1.3 * lw; g.stroke(lineOf(pts));
}

const HALF_A = 32, HALF_B = 50, HALF_C = 30;
// the ink form a crowded peak takes (where today's PEAK_INK stands), the engraved peak at 30 px tall
const inkForm = (h) => { const hh = Math.max(30, h); return canvasFor((hh * 2 * HALF_C) / 64, hh, HALF_C, (g) => engraved(g, cone(), 0.3, 1.8)); };

export const CANDIDATES = [
  {
    id: 'a', label: 'A: snow-capped peak', aspect: (2 * HALF_A) / 64, ink: inkForm,
    sprite: (w, h, p) => canvasFor(w, h, HALF_A, (g) => { grass(g, 31); mountain(g, cone(), snowShare(p.elevation)); }),
  },
  {
    id: 'b', label: 'B: peak and foothills', aspect: (2 * HALF_B) / 64, ink: inkForm,
    sprite: (w, h, p) => canvasFor(w, h, HALF_B, (g) => {
      const share = snowShare(p.elevation);
      grass(g, 49);
      mountain(g, cone(0.5, -29), Math.max(0, share - 0.2)); mountain(g, cone(0.42, 32), Math.max(0, share - 0.25));
      mountain(g, cone(), share);
    }),
  },
  {
    id: 'c', label: 'C: engraved peak', aspect: (2 * HALF_C) / 64, ink: inkForm,
    sprite: (w, h, p) => canvasFor(w, h, HALF_C, (g) => engraved(g, cone(), Math.max(snowShare(p.elevation), 0.12))),
  },
];
