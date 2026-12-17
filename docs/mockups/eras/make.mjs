// Mockup: candidate eras after the age of discovery, as the People and Voyages drawers would head their rows.
// Changes no default: it reads the real data and the real DRAWER_ERAS (set "today") and draws the rest from the sets
// below. Run from the repo root:  node docs/mockups/eras/make.mjs
// Writes docs/mockups/eras/<set>.html and <set>.png (needs playwright-core and a chromium, as scripts/render.mjs does).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DRAWER_ERAS, voyageYears, firstYear, yearsText, spanYears } from '../../../scripts/people.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const OUT = dirname(fileURLToPath(import.meta.url));
const EARLIER = DRAWER_ERAS.filter(([, from]) => from < 1650); // deep history .. the age of discovery, unchanged in every set

// Each set replaces today's last two eras (Enlightenment from 1650, the modern world from 1800).
export const SETS = {
  today: { title: 'Today (main)', note: 'what the drawers show now', eras: DRAWER_ERAS.filter(([, from]) => from >= 1650) },
  a: { title: 'A. Reason, then the Victorians', note: 'four headings; "reason" keeps the 1650 break', eras: [['The age of reason', 1650], ['The industrial revolution', 1800], ['The Victorian era', 1837], ['The modern world', 1901]] },
  b: { title: 'B. Colonization, Enlightenment, industry', note: 'four headings; the user\'s list in order, Cook falls under the Enlightenment', eras: [['The age of colonization', 1650], ['The age of Enlightenment', 1750], ['The industrial revolution', 1830], ['The modern world', 1914]] },
  c: { title: 'C. Three broad headings', note: 'fewest headings; two of the user\'s names', eras: [['The age of colonization', 1650], ['The industrial age', 1800], ['The modern world', 1914]] },
};

const people = JSON.parse(readFileSync(join(ROOT, 'data/voyages/people.json'), 'utf8'));
const ids = JSON.parse(readFileSync(join(ROOT, 'data/voyages/index.json'), 'utf8'));
const voyages = ids.map((id) => { const v = JSON.parse(readFileSync(join(ROOT, `data/voyages/${id}.json`), 'utf8')); return { id, name: v.short ?? v.name ?? id, when: v.when ?? '', who: v.who ?? [], y: voyageYears(v.when)[0] }; });
const rows = Object.entries(people).filter(([, p]) => p && typeof p === 'object').map(([id, p]) => {
  const vs = voyages.filter((v) => v.who.includes(id));
  return { id, name: p.name ?? id, years: yearsText(p, vs), y: firstYear(p, vs.map((v) => v.y)) };
}).filter((r) => Number.isFinite(r.y)).sort((a, b) => a.y - b.y);
voyages.sort((a, b) => a.y - b.y);

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const NOW = 2026;
// the People drawer's heading bar: log10(years ago + 500), as the spec has it
const lx = (y) => { const f = (t) => Math.log10(Math.max(0, NOW - t) + 500); return (f(-1e6) - f(y)) / (f(-1e6) - f(NOW)) ; };

function build(set) {
  const eras = [...EARLIER, ...set.eras];
  const eraOf = (y) => eras.reduce((n, [name, from]) => (y >= from ? name : n), eras[0][0]);
  const group = (list) => eras.map(([name]) => list.filter((r) => eraOf(r.y) === name));
  const pg = group(rows), vg = group(voyages);
  // each band: from its year to the next era's, the newest eras at the right end as in the drawer
  const bars = (i) => `<div class="bar">${eras.map(([, from], j) => { const a = 1 - lx(from), b = 1 - (j + 1 < eras.length ? lx(eras[j + 1][1]) : 1); return `<i class="${j === i ? 'on' : ''}" style="left:${((1 - a) * 100).toFixed(2)}%;width:${((a - b) * 100).toFixed(2)}%"></i>`; }).join('')}</div>`;
  const post = eras.map((_, i) => i).filter((i) => eras[i][1] >= 1450); // age of discovery onward
  const peopleHtml = eras.map((e, i) => {
    const show = post.includes(i) && i >= eras.findIndex(([, f]) => f >= 1650) ? pg[i].slice(0, 4) : [];
    const li = show.map((r) => `<li class="row">${esc(r.name)} <small>${esc(r.years)}</small></li>`).join('');
    const more = show.length && pg[i].length > show.length ? `<li class="more">and ${pg[i].length - show.length} more</li>` : '';
    return `<li class="era${show.length ? ' open' : ''}">${esc(e[0])} <small>${spanYears(e[1], eras[i + 1]?.[1])}</small><b class="ct">${pg[i].length}</b>${bars(i)}</li>${li}${more}`;
  }).join('');
  const voyHtml = eras.map((e, i) => {
    if (e[1] < 1450) return '';
    const sample = vg[i].length <= 7 ? vg[i] : [...vg[i].slice(0, 4), null, ...vg[i].slice(-2)];
    const li = sample.map((v) => v ? `<li class="row">${esc(v.name)} <small>${esc(v.when)}</small></li>` : `<li class="more">${vg[i].length - 6} more</li>`).join('');
    return `<li class="era open">${esc(e[0])} <small>${spanYears(e[1], eras[i + 1]?.[1])}</small><b class="ct">${vg[i].length}</b></li>${li}`;
  }).join('');
  const counts = eras.filter(([, f]) => f >= 1650).map(([n], i0) => { const i = eras.findIndex(([m]) => m === n); return `${n}: ${pg[i].length} people, ${vg[i].length} voyages`; });
  const html = `<!doctype html><meta charset=utf-8><title>${esc(set.title)}</title><style>
body{margin:0;background:#d8c7a0;font:13px Georgia,serif;color:#3b2a1a;padding:14px;width:1010px}
h1{font:italic 17px Georgia,serif;margin:0 0 2px}p.sub{margin:0 0 10px;color:#6b5636}
.cols{display:flex;gap:14px}.d{width:480px;background:#ece0c2;border:3px double #b89a68;border-radius:8px;padding:10px 14px}
h2{font:12px Georgia;letter-spacing:.08em;text-transform:uppercase;margin:0 0 6px;color:#6b5636}
ul{list-style:none;margin:0;padding:0 0 0 14px;border-left:1px solid #b89a68}
li.era{position:relative;margin:10px 0 3px;font:italic 12px/16px Georgia;color:#6b5636}li.era small{margin-left:6px;font-size:11px;opacity:.8}
li.era::before{content:"";position:absolute;left:-14px;top:8px;width:10px;height:1px;background:#b89a68}
.ct{float:right;font:11px Georgia;font-style:normal;font-weight:normal;color:#8a7552}
.bar{position:relative;height:6px;margin:4px 0 2px;background:#e2d5b4;border-radius:2px;clear:both}.bar i{position:absolute;top:0;bottom:0;background:#d4c6a2;border-right:1px solid #ece0c2}.bar i.on{background:#9a8a70}
li.row{margin:2px 0;font:13px/17px Georgia;color:#3b2a1a}li.row small{color:#8a7552;font-size:11px;margin-left:4px}li.more{font-size:11px;color:#8a7552;font-style:italic;margin:2px 0}
</style><h1>${esc(set.title)}</h1><p class=sub>${esc(set.note)}. ${esc(counts.join(' · '))}</p>
<div class=cols><div class=d><h2>People (headings shut; those after 1650 shown open, first four rows)</h2><ul>${peopleHtml}</ul></div><div class=d><h2>Voyages (headings open always; 1450 on, a sample)</h2><ul>${voyHtml}</ul></div></div>`;
  return { html, counts };
}

const { chromium } = await import(pathToFileURL(join(ROOT, 'node_modules/playwright-core/index.mjs')).href).catch(() => import('playwright-core'));
const browser = await chromium.launch();
for (const [key, set] of Object.entries(SETS)) {
  const { html, counts } = build(set);
  writeFileSync(join(OUT, `${key}.html`), html);
  const page = await browser.newPage({ viewport: { width: 1040, height: 800 }, deviceScaleFactor: 1 });
  await page.setContent(html);
  await page.screenshot({ path: join(OUT, `${key}.png`), fullPage: true });
  await page.close();
  console.log(key, counts.join(' | '));
}
await browser.close();
