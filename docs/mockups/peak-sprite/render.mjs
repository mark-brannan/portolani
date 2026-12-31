// Mockup: a dedicated landmark peak sprite, beside the hill sprites, at Puget z6.8 and the Mediterranean z6.
// Draws each view at the page's default look, once as today (the lone ink peak, peaks.mjs PEAK_INK) and once
// per candidate, then a close crop round the tallest peak. Not wired into the page or the scene.
//   node docs/mockups/peak-sprite/render.mjs   -> docs/mockups/peak-sprite/*.jpg, *-close.png, lineup.png
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCanvas, loadImage, GlobalFonts, Path2D } from '@napi-rs/canvas';
import { createScene, drawScene, W, H } from '../../../scripts/scene.mjs';
import { coastNames, joinNames } from '../../../scripts/names.mjs';
import { rangesFromRegions } from '../../../scripts/ranges-file.mjs';
import { CANDIDATES, peakHeight } from './peaks.mjs';
import { PEAK_INK, PEAK_INK_H } from '../../../scripts/peaks.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..', '..');
const GEO = dirname(fileURLToPath(import.meta.resolve('coastlines/data/ne-land-50m')));
const resolve = (p) => (p.startsWith('geo/') ? join(GEO, p.slice(4)) : join(ROOT, p));
const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
const fixture = (f) => read(join(ROOT, 'test', 'fixtures', f));
// the golden test's offline reads (test/golden.test.mjs), so this runs from a clean checkout
let made;
const names = () => made ??= joinNames(fixture('sea-names-50m.json'),
  coastNames(read(join(GEO, 'ne-admin-0-countries-50m.geojson')), read(join(GEO, 'ne-coastline-50m.geojson'))));
const images = new Map();
const env = {
  createCanvas,
  readJSON: async (p) => (p === 'geo/names-50m.json' ? names() : p === 'geo/seas-50m.json' ? fixture('seas-50m.json')
    : p === 'geo/playas-10m.json' ? fixture('playas-10m.json') : p === 'geo/peaks-10m.json' ? fixture('peaks-10m.json')
    : p === 'geo/ranges-10m.json' ? rangesFromRegions(resolve('geo/ne-geography-regions-polys-10m.geojson')) : read(resolve(p))),
  loadImage: (p) => images.get(p) ?? images.set(p, loadImage(resolve(p))).get(p),
  loadFont: async (family) => { GlobalFonts.registerFromPath(join(ROOT, 'test', 'fixtures', 'IMFeENrm28P.ttf'), family); },
};

// the page's default look (public/page.js DEFAULTS): colour relief and the Catalan hills, Carta Marina trees, plain rivers
const PAGE = { relief: ['marina'], trees: 'marina', rivers: 'plain', lakes: 'marina', land: 'ochre', regions: 'latin', scale: 'off' };
const VIEWS = {
  puget: { lon: -122.4, lat: 47.8, zoom: 6.8 }, // #353's Puget view: Rainier, Baker, Olympus, Golden Hinde
  med: { lon: 14.5, lat: 40, zoom: 6 }, // #353's Mediterranean view: Etna over Catania, Vesuvius by Naples
};

const meets = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
// an axis-aligned box against one of the scene's oriented boxes (scene.mjs obb), by scene.mjs obbOverlap's separating axes
const meetsObb = ({ x0, y0, x1, y1 }, o) => {
  const a = { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, ux: 1, uy: 0, hw: (x1 - x0) / 2, hh: (y1 - y0) / 2 }, dx = o.cx - a.cx, dy = o.cy - a.cy;
  return [[1, 0], [0, 1], [o.ux, o.uy], [-o.uy, o.ux]].every(([ax, ay]) => Math.abs(dx * ax + dy * ay)
    <= a.hw * Math.abs(ax) + a.hh * Math.abs(ay) + o.hw * Math.abs(o.ux * ax + o.uy * ay) + o.hh * Math.abs(-o.uy * ax + o.ux * ay));
};

// Stand each peak as `cand`'s sprite, highest first, at `peakHeight` of its elevation: centred on the summit or moved
// to the nearest clear spot (scene.mjs placePeaks's PEAK_SPOTS and PEAK_SHIFTS), clear of everything placePeaks keeps
// clear of (the scene's boxes: cartouche, roses, monsters, ships, cities, towns, names; today's peaks left out) and of
// the peaks already stood, its foot on land; failing that at 80% and then 60% of its size, as #353 tried the sprite
// smaller. A peak that finds no spot stands in the candidate's ink form where today's ink peak stands, its box the ink
// form's own size. The hill sprites under a peak give way to it.
function standPeaks(scene, cand) {
  const peaks = scene.mountains.filter((m) => m.peak), hills = scene.mountains.filter((m) => !m.peak);
  const todays = (b) => peaks.some((p) => b.cx === p.x && b.cy === p.y && b.hw === p.size / 2 && b.hh === p.h / 2);
  const taken = scene.boxes.filter((b) => !todays(b)), out = [];
  for (const p of [...peaks].sort((a, b) => b.peak.elevation - a.peak.elevation)) {
    const [sx, sy] = [p.x, p.y]; // today's ink mark, which placePeaks put on the summit or beside its town
    let stood = null;
    placing: for (const k of [1, 0.8, 0.6]) for (const shift of [0, 0.4, 0.8]) for (const [dx, dy] of [[0, 0], [0, -1], [-1, 0], [1, 0], [-1, -1], [1, -1]]) {
      const h = peakHeight(p.peak.elevation) * k, w = h * cand.aspect;
      const x = sx + dx * shift * w, y = sy + dy * shift * h, box = { x0: x - w / 2, y0: y - h / 2, x1: x + w / 2, y1: y + h / 2 };
      if (box.x0 < 8 || box.y0 < 8 || box.x1 > W - 8 || box.y1 > H - 8) continue;
      if (![[-0.35, 0.45], [0.35, 0.45], [0, 0.45]].every(([fx, fy]) => scene.field.isLand(x + fx * w, y + fy * h))) continue;
      if (taken.some((b) => meetsObb(box, b)) || out.some((o) => meets(box, o.box))) continue;
      stood = { x, y, w, h, box }; break placing;
    }
    if (stood) { out.push({ ...stood, peak: p.peak, sprite: true }); continue; }
    const img = cand.ink(p.h), w = img.width / (img.scale ?? 1), h = img.height / (img.scale ?? 1);
    out.push({ x: p.x, y: p.y, w, h, img, box: { x0: p.x - w / 2, x1: p.x + w / 2, y0: p.y - h / 2, y1: p.y + h / 2 }, peak: p.peak, ink: true });
  }
  const pad = (b, k) => ({ x0: b.x0 - k, x1: b.x1 + k, y0: b.y0 - k, y1: b.y1 + k });
  const kept = hills.filter((m) => { const r = m.size / 2; return !out.some((o) => meets(pad(o.box, 4), { x0: m.x - r, x1: m.x + r, y0: m.y - r * 0.5, y1: m.y + r * 0.5 })); });
  return { peaks: out, hills: kept };
}

// Draw the scene with today's peaks taken out, the hills that give way gone, and the candidate's peaks drawn in their
// place over the hills and under the towns and names (drawScene's step 5.5): each is put in as a mountain whose
// picture the context draws as it is, not multiplied, so a white cap stays white on the ochre land.
function drawWith(g, one, cand) {
  const { scene, data, bg } = one;
  if (!cand) { drawScene(g, scene, data, bg, { scale: 1, x: 0, y: 0 }); return scene.mountains.filter((m) => m.peak); }
  const { peaks, hills } = standPeaks(scene, cand);
  const own = new Set(), mountains = [...hills];
  for (const p of peaks) {
    const img = p.img ?? cand.sprite(p.w, p.h, p.peak);
    own.add(img);
    mountains.push({ sprite: { img, tinted: img, anchor: [0.5, 0.5] }, x: p.x, y: p.y, size: img.width / (img.scale ?? 1), peak: p.peak });
  }
  const draw = g.drawImage.bind(g);
  g.drawImage = (img, ...rest) => {
    if (!own.has(img)) return draw(img, ...rest);
    const op = g.globalCompositeOperation; g.globalCompositeOperation = 'source-over'; draw(img, ...rest); g.globalCompositeOperation = op;
  };
  drawScene(g, { ...scene, mountains }, data, bg, { scale: 1, x: 0, y: 0 });
  g.drawImage = draw;
  return peaks;
}

const crop = (src, cx, cy, cw, ch, k) => {
  const x = Math.max(0, Math.min(W - cw, cx - cw / 2)), y = Math.max(0, Math.min(H - ch, cy - ch / 2));
  const c = createCanvas(cw * k, ch * k), g = c.getContext('2d');
  g.imageSmoothingQuality = 'high'; g.drawImage(src, x, y, cw, ch, 0, 0, cw * k, ch * k);
  return c;
};
// rows of panels with a caption over each, on the page's parchment
function sheet(rows, caption) {
  const gap = 16, top = 30, pw = rows[0][0].c.width, ph = rows[0][0].c.height, cols = rows[0].length;
  const c = createCanvas(gap + cols * (pw + gap), gap + rows.length * (ph + top + gap)), g = c.getContext('2d');
  g.fillStyle = '#f4ecd9'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#3b2a1a'; g.font = '20px sans-serif'; g.textBaseline = 'bottom';
  rows.forEach((row, j) => row.forEach(({ c: p, label }, i) => {
    const x = gap + i * (pw + gap), y = gap + j * (ph + top + gap) + top;
    g.fillText(label, x, y - 6); g.drawImage(p, x, y);
  }));
  if (caption) console.log(caption);
  return c;
}

// today's ink peak (scene.mjs drawPeakInk), its foot at x, y
function drawInk(g, x, y) {
  const s = PEAK_INK_H / PEAK_INK.h;
  g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = 1.1; g.lineJoin = 'round'; g.strokeStyle = '#3b2a1a';
  for (const [kind, d] of PEAK_INK.layers) { const p = new Path2D(d); if (kind === 'p') { g.fillStyle = 'rgba(233,216,180,0.9)'; g.fill(p); } g.stroke(p); }
  g.restore();
}

const save = (c, file) => { writeFileSync(join(HERE, file), file.endsWith('.jpg') ? c.toBuffer('image/jpeg', 85) : c.toBuffer('image/png')); console.log(join('docs/mockups/peak-sprite', file), c.width, 'x', c.height); };

const LOOKS = [{ id: 'today', label: 'Today: the lone ink peak' }, ...CANDIDATES.map((c) => ({ id: c.id, label: c.label, cand: c }))];
const closes = {}, hillWidths = [];
for (const [name, view] of Object.entries(VIEWS)) {
  const one = await createScene(env, { view, ...PAGE });
  closes[name] = [];
  if (name === 'puget') for (const m of one.scene.mountains) if (!m.peak && m.sprite?.kind === 'mountain' && m.sprite.pack === 'vivid') hillWidths.push(m.size);
  for (const look of LOOKS) {
    const c = createCanvas(W, H), peaks = drawWith(c.getContext('2d'), one, look.cand);
    save(c, `${name}-${look.id}.jpg`);
    const top = peaks.reduce((a, b) => (b.peak.elevation > a.peak.elevation ? b : a));
    closes[name].push({ c: crop(c, top.x, top.y - 20, 420, 300, 1), label: `${look.label}, ${top.peak.name}` });
    console.log(`  ${name} ${look.id}: ${peaks.map((p) => `${p.peak.name} ${Math.round(p.peak.elevation)} m${p.ink ? ' (ink)' : ''}`).join(', ')}`);
  }
}
for (const [name, row] of Object.entries(closes)) save(sheet([row]), `${name}-close.png`);

// The lineup: today's ink peak and the three Catalan hill sprites at the size they stand at Puget z6.8, beside each
// candidate at four heights, all at chart size on the parchment, then enlarged 2x to read.
const hillSizes = hillWidths.sort((a, b) => a - b), hillW = hillSizes[Math.floor(hillSizes.length / 2)] ?? 30;
const hillImgs = await Promise.all(['a', 'b', 'c'].map((k) => loadImage(join(ROOT, 'packs', 'vivid', `mountains-${k}.svg`))));
const SAMPLES = [['Rainier', 4392], ['Etna', 3322], ['Olympus, WA', 2429], ['Vesuvius', 1281]];
{
  const k = 2, rowH = 150, cols = 1 + SAMPLES.length, colW = 190, left = 150;
  const c = createCanvas((left + cols * colW) * k, (rowH * (CANDIDATES.length + 1) + 30) * k), g = c.getContext('2d');
  g.scale(k, k); g.fillStyle = '#e9d8b4'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#3b2a1a'; g.font = '13px sans-serif'; g.textAlign = 'center';
  ['hills here', ...SAMPLES.map(([n, m]) => `${n} ${m.toLocaleString('en')} m`)].forEach((t, i) => g.fillText(t, left + i * colW + colW / 2, 20));
  const foot = (j) => 30 + (j + 1) * rowH - 18;
  g.textAlign = 'left';
  // row 0: today, the ink peak at every height, and the hills
  g.fillText('Today', 8, foot(0) - 40);
  hillImgs.forEach((img, i) => { g.globalCompositeOperation = 'multiply'; const w = hillW * [1.3, 1, 0.8][i], h = (w * img.height) / img.width; g.drawImage(img, left + 6 + i * 36 - w / 2 + 18, foot(0) - h - i * 0, w, h); });
  g.globalCompositeOperation = 'source-over';
  SAMPLES.forEach((_, i) => drawInk(g, left + (i + 1) * colW + colW / 2, foot(0)));
  CANDIDATES.forEach((cand, j) => {
    g.fillStyle = '#3b2a1a'; g.fillText(cand.label, 8, foot(j + 1) - 40, left - 12);
    hillImgs.forEach((img, i) => { g.globalCompositeOperation = 'multiply'; const w = hillW * [1.3, 1, 0.8][i], h = (w * img.height) / img.width; g.drawImage(img, left + 6 + i * 36 - w / 2 + 18, foot(j + 1) - h, w, h); });
    g.globalCompositeOperation = 'source-over';
    SAMPLES.forEach(([, m], i) => {
      const h = peakHeight(m), img = cand.sprite(h * cand.aspect, h, { elevation: m });
      // the sprite's foot is 4/64 of its height above its bottom edge
      g.drawImage(img, left + (i + 1) * colW + colW / 2 - (h * cand.aspect) / 2, foot(j + 1) - h * (60 / 64), h * cand.aspect, h);
    });
  });
  save(c, 'lineup.png');
}
