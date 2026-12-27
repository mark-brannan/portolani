#!/usr/bin/env node
// The paper and the ink of a chart's scan, as the named-chart presets take them (docs/mockups/presets/).
// Paper: the median of the pixels between the 80th and the 95th percentile of lightness, in the middle 80 %
// of the sheet (the margins are mounts and rulers). Ink: the median of the darkest 2 % whose saturation is
// under 0.35, so a red or blue wash is not taken for ink, and none of the black mount (lightness under 20). Also writes a small preview of each scan.
//
//   node docs/mockups/presets/sample-colours.mjs <out-dir> <scan>...

import { loadImage, createCanvas } from '@napi-rs/canvas';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';

const [out, ...scans] = process.argv.slice(2);
const hex = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[s.length >> 1]; };
const medianRgb = (px) => [0, 1, 2].map((i) => median(px.map((p) => p[i])));

for (const file of scans) {
  const img = await loadImage(file);
  const w = 1200, h = Math.round(img.height * w / img.width);
  const c = createCanvas(w, h), g = c.getContext('2d');
  g.drawImage(img, 0, 0, w, h);
  await writeFile(path.join(out, `${path.basename(file).replace(/\.[^.]+$/, '')}.preview.jpg`), c.toBuffer('image/jpeg', 80));
  const { data } = g.getImageData(Math.round(w * 0.1), Math.round(h * 0.1), Math.round(w * 0.8), Math.round(h * 0.8));
  const px = [];
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], gr = data[i + 1], b = data[i + 2], max = Math.max(r, gr, b), min = Math.min(r, gr, b);
    px.push([r, gr, b, 0.299 * r + 0.587 * gr + 0.114 * b, max ? (max - min) / max : 0]);
  }
  px.sort((a, b) => a[3] - b[3]);
  const paper = medianRgb(px.slice(Math.round(px.length * 0.8), Math.round(px.length * 0.95)));
  const lit = px.filter((p) => p[3] >= 20), ink = medianRgb(lit.slice(0, Math.round(lit.length * 0.02)).filter((p) => p[4] < 0.35));
  console.log(`${path.basename(file)}\tpaper ${hex(paper)}\tink ${hex(ink)}`);
}
