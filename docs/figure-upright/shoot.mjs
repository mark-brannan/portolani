// Renders docs/figure-upright/: node docs/figure-upright/shoot.mjs <out dir> [port], with npm run dev serving this checkout.
// CHROME=<path to chrome> if playwright's own browser is not installed. ONLY=<name>,<name> draws those pictures alone.
// The page is today's; only the chip in the tile is put there by this script, and the turn is the link's own `bearing=`.
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { NOTE_SETS } from '../../scripts/notes.mjs';

const [OUT, PORT = 10341] = process.argv.slice(2), ONLY = process.env.ONLY?.split(',');
const atlas = JSON.parse(readFileSync(new URL('../../packs/overlays/overlays.json', import.meta.url), 'utf8')).overlays.find((o) => o.id === 'catalan-atlas');
const D = { width: 1280, height: 860 }, P = { width: 390, height: 844 };
const RAD = Math.PI / 180, mercDeg = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2)) / RAD, latOf = (m) => (2 * Math.atan(Math.exp(m * RAD)) - Math.PI / 2) / RAD;

const note = (id) => NOTE_SETS['catalan-atlas'].notes.find((n) => n.id === id);
// The bearing that stands a note's figure upright: the note's `up` is clockwise from the sheet's top, so it is added to the
// sheet's turn (a chart's own `up`, page.js drawnBearing, is taken away from it).
const uprightBearing = (n) => (atlas.sheet.turn + n.up) % 360;
function link(n, zoom, bearing) {
  const { lon, lat, scale } = atlas.sheet, [px, py] = n.at.px;
  const at = [lon + (px - atlas.width / 2) * scale, latOf(mercDeg(lat) - (py - atlas.height / 2) * scale)];
  return `#map=${zoom}/${at[1].toFixed(3)}/${at[0].toFixed(3)}${bearing ? `&bearing=${bearing}` : ''}&overlay=catalan-atlas`;
}

const TURN = '<svg viewBox="0 0 28 18" aria-hidden="true"><circle cx="14" cy="8.4" r="1.9" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M14 10.3v4M11.6 12h4.8" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><path d="M9.4 14.6A6.9 6.9 0 1 1 18.6 14.6M21.4 14.6H18.6V11.8" fill="none" stroke="#8c2f1e" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
async function shoot(name, id, { zoom, turned = false, tile = true, vp = D }) {
  if (ONLY && !ONLY.includes(name)) return;
  const n = note(id), hash = link(n, zoom, turned ? uprightBearing(n) : 0), phone = vp === P;
  const ctx = await browser.newContext({ viewport: vp, colorScheme: 'dark', deviceScaleFactor: phone ? 2 : 1, hasTouch: phone, isMobile: phone });
  const p = await ctx.newPage();
  await p.goto(`http://localhost:${PORT}/${hash}`);
  await p.waitForLoadState('networkidle', { timeout: 180000 });
  await p.waitForTimeout(8000);
  if (tile) {
    const spot = [vp.width / 2, vp.height / 2];
    for (let i = 0; i < 12 && await p.locator('#tile').isHidden(); i++) { // a click before the scan has landed finds no note
      if (phone) await p.touchscreen.tap(...spot); else await p.mouse.click(...spot);
      await p.waitForTimeout(5000);
    }
    if (await p.locator('#tile').isHidden()) { await p.screenshot({ path: `${OUT}/failed.png` }); throw new Error(`${name}: no tile opened`); }
    const title = await p.textContent('#tile .tile-title');
    if (title !== n.title) throw new Error(`${name}: the tile is ${title}, not ${n.title}`);
    await p.evaluate(([glyph, on]) => {
      const b = Object.assign(document.createElement('button'), { type: 'button', className: 'chip' });
      b.innerHTML = `${glyph}${on ? 'Turn it back' : 'Turn it upright'}`;
      b.setAttribute('aria-pressed', String(on));
      b.style.margin = '0 0 8px';
      document.querySelector('#tile .tile-title').after(b);
    }, [TURN, turned]);
    await p.waitForTimeout(300);
  }
  await p.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 82 });
  console.log(name, hash);
  await ctx.close();
}
await shoot('khan-as-laid', 'great-khan', { zoom: 5.2 });
await shoot('khan-upright', 'great-khan', { zoom: 5.2, turned: true });
await shoot('gog-as-laid', 'gog-and-magog', { zoom: 4.9 });
await shoot('gog-upright', 'gog-and-magog', { zoom: 4.9, turned: true });
await shoot('wide-as-laid', 'great-khan', { zoom: 3.6, tile: false });
await shoot('wide-upright', 'great-khan', { zoom: 3.6, turned: true, tile: false });
await shoot('phone-as-laid', 'great-khan', { zoom: 4.6, vp: P });
await shoot('phone-upright', 'great-khan', { zoom: 4.6, turned: true, vp: P });
await browser.close();
