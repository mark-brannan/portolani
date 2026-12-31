// Renders mock.html to the PNGs beside it: all candidates, then each beside today.
// node docs/mockups/peak-tile/render.mjs   (needs playwright-core and its Chromium)
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright-core');
const dir = path.dirname(fileURLToPath(import.meta.url));
const page = await (await chromium.launch()).newPage({ deviceScaleFactor: 2, viewport: { width: 1340, height: 400 } });
for (const [file, q] of [['candidates.png', ''], ['candidate-a.png', '?c=1'], ['candidate-b.png', '?c=2'], ['candidate-c.png', '?c=3']]) {
  await page.goto(pathToFileURL(path.join(dir, 'mock.html')).href + q);
  await page.evaluate(() => document.fonts.ready);
  await page.locator('.grid').screenshot({ path: path.join(dir, file) });
  console.log(file);
}
await page.context().browser().close();
