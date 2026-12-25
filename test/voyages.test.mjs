// The voyage records (readVoyage and problems in scripts/voyages.mjs): each one the index lists resolves, is well formed and keeps its sea
// legs at sea on the Natural Earth 50m coast, the index lists every record, and the paths are cut and
// sampled as the drawing needs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { legPath, splitAtSeam, problems, checkPerson, distanceKm, STEP_KM, readVoyage, voyageColours, settleInks, CONFIDENCES, MARKER_CONFIDENCES, CONFIDENCE_PHRASES, VOYAGE_PALETTE, reachPath, seaSamples, VOYAGE_DRAW, voyageDrawSeconds, VOYAGE_CONTRAST, VOYAGE_WIDTH, VOYAGE_WIDTHS, isBroken } from '../scripts/voyages.mjs';
import { viewProjection, voyageMarks, voyageView, CONTINENT_ZOOM_END, W, H } from '../scripts/scene.mjs';
import { loadLand, checkVoyage, voyageIds, readJSON } from '../scripts/check-voyages.mjs';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'voyages');
const INDEX = JSON.parse(readFileSync(join(DIR, 'index.json'), 'utf8'));
let land;
const landOnce = () => (land ??= loadLand());
const voyage = (id) => readVoyage(id, readJSON);

for (const id of INDEX) {
  test(`voyage ${id}: well formed, and every sea sample at sea`, async () => {
    assert.ok(existsSync(join(DIR, `${id}.json`)), `${id}: the index lists it but data/voyages/${id}.json is missing`);
    const v = await voyage(id);
    assert.equal(v.id, id, `${id}: the record's id is not its file name`);
    assert.deepEqual(problems(v), [], `${id}: schema problems`);
    const ashore = checkVoyage(v, landOnce()).filter((f) => f.where);
    assert.equal(ashore.length, 0, `${id}: ${ashore.length} sea samples on land, first: ${ashore.slice(0, 5).map((f) => `${f.what} at ${f.where.join(', ')}`).join('; ')}`);
  });
}

test('the index lists every voyage record', () => {
  const missing = voyageIds().filter((id) => !INDEX.includes(id));
  assert.deepEqual(missing, [], `in data/voyages/ but not in index.json: ${missing.join(', ')}`);
});

test('the Magellan Pacific crossing is cut at the seam of a map centred on 10° E', async () => {
  const v = await voyage('magellan');
  // the leg whose continuous longitude runs past 180: the one that crosses the date line
  const pacific = v.legs.find((leg) => legPath(leg).some(([lon]) => Math.abs(lon) > 180));
  assert.ok(pacific, 'no Magellan leg crosses the date line');
  assert.ok(splitAtSeam(legPath(pacific), 10).length > 1, 'the crossing is one stroke across the seam');
});

test('a rhumb leg keeps between its ends\' latitudes and is sampled about every STEP_KM', () => {
  const a = [-6.35, 36.78], b = [-16.25, 28.47];
  const path = legPath({ line: 'rhumb', points: [a, b] });
  assert.deepEqual(path[0], a);
  assert.deepEqual(path.at(-1).map((x) => Number(x.toFixed(6))), b);
  for (const [, lat] of path) assert.ok(lat >= b[1] - 1e-9 && lat <= a[1] + 1e-9, `${lat} outside ${b[1]}..${a[1]}`);
  const steps = path.slice(1).map((p, i) => distanceKm(path[i], p));
  assert.ok(Math.max(...steps) <= STEP_KM * 1.05, `a step of ${Math.max(...steps).toFixed(1)} km`);
  assert.ok(Math.min(...steps) >= STEP_KM * 0.8, `a step of ${Math.min(...steps).toFixed(1)} km`);
});

// Choosing a voyage: the view stays while any of its track is on the canvas, else it fits the whole track.
test('a voyage chosen in view keeps the view; one off screen is fitted, the short way round the date line', async () => {
  const leg = (points) => ({ line: 'rhumb', points });
  const atlantic = { legs: [leg([[-10, 40], [-30, 30]]), leg([[-30, 30], [-60, 15]])] };
  const lisbon = { lon: -9, lat: 38.7, zoom: 7.5, projection: 'mercator' };
  assert.equal(voyageView(atlantic, lisbon), null, 'the track starts in view, so the view should stay');
  assert.ok(voyageView(atlantic, lisbon, undefined, true), 'a name click frames the whole voyage even with part of it in view');
  const china = { lon: 120, lat: 25, zoom: 6, projection: 'mercator' };
  const to = voyageView(atlantic, china);
  assert.ok(to, 'none of the track is in view, so the view should move');
  const proj = viewProjection(to);
  for (const p of atlantic.legs.flatMap((l) => l.points)) {
    const [x, y] = proj.toPx(p);
    assert.ok(x >= 0 && x <= W && y >= 0 && y <= H, `${p} is off the fitted canvas at ${x.toFixed(0)}, ${y.toFixed(0)}`);
  }
  // across the date line: centred on the Pacific, not on the other side of the globe
  const pacific = { legs: [leg([[170, -10], [-170, -15]])] };
  const far = voyageView(pacific, { lon: 0, lat: 40, zoom: 6, projection: 'mercator' });
  assert.ok(Math.abs(Math.abs(far.lon) - 180) < 1, `centred on ${far.lon}`);
  assert.ok(far.zoom > 3, `zoom ${far.zoom}: framed the long way round`);
  // a real record: Magellan sets out from Sanlúcar, so a view on Seville stays, and one on the North Sea moves
  const magellan = await voyage('magellan');
  assert.equal(voyageView(magellan, { lon: -6, lat: 37, zoom: 7, projection: 'mercator' }), null);
  assert.ok(voyageView(magellan, { lon: 0, lat: 60, zoom: 9, projection: 'mercator' }));
});

test('on a phone a voyage is in view, and fitted, against the window, not the whole canvas', () => {
  const leg = (points) => ({ line: 'rhumb', points });
  const voy = { legs: [leg([[-10, 40], [-30, 30]]), leg([[-30, 30], [-60, 15]])] };
  const view = { lon: -9, lat: 38.7, zoom: 7.5, projection: 'mercator' };
  const right = { x0: W - 300, y0: 0, x1: W, y1: H }; // a phone shows a strip at the canvas's right edge
  assert.equal(voyageView(voy, view), null, 'the start is on the canvas');
  const to = voyageView(voy, view, undefined, false, right);
  assert.ok(to, 'the start is on the canvas but not in the window, so the view moves');
  const proj = viewProjection(to);
  for (const p of voy.legs.flatMap((l) => l.points)) {
    const [x, y] = proj.toPx(p);
    assert.ok(x >= right.x0 && x <= right.x1 && y >= 0 && y <= H, `${p} is outside the window at ${x.toFixed(0)}, ${y.toFixed(0)}`);
  }
});

test('the page and a headless render draw continent names to the same zoom', () => {
  const root = join(DIR, '..', '..');
  assert.match(readFileSync(join(root, 'public', 'page.js'), 'utf8'), /continentsZoom: CONTINENT_ZOOM_END,/, 'the page default is the shared constant');
  const html = readFileSync(join(root, 'public', 'index.html'), 'utf8');
  assert.equal(Number(html.match(/id="continentsZoom"[^>]*\bvalue="(\d+)"/)[1]), CONTINENT_ZOOM_END, "the slider's value is the shared constant");
});

// A minimal well-formed record to bend in the schema tests below.
const base = () => ({
  id: 'x', title: 't', short: 's', when: 'w', summary: 'm', who: ['a-b'], sources: [{ title: 't', url: 'u' }],
  legs: [{ from: 'a', to: 'b', mode: 'sea', line: 'rhumb', confidence: 'attested', source: 's', points: [[0, 0], [1, 1]] }],
  events: [{ kind: 'death', who: 'a-b', lon: 1, lat: 1, label: 'l', source: 's' }]
});
const alt = { lon: 2, lat: 2, place: 'Elsewhere', label: 'Died elsewhere', source: 'a chronicle' };

test('a voyage names each of its people once', () => {
  const v = base();
  v.who = ['a-b', 'a-b'];
  assert.ok(problems(v).includes('who: distinct slugs into people.json'));
});

test('a death may list alternative places, each with a position, a place, a label and a source', () => {
  const v = base();
  v.events[0].alternatives = [alt];
  assert.deepEqual(problems(v), []);
  v.events[0].alternatives = [{ ...alt, lon: 200 }, { ...alt, source: '' }, { lat: 1 }];
  const found = problems(v);
  assert.ok(found.some((p) => p.includes('alternative 0: lon and lat')), found.join('; '));
  assert.ok(found.some((p) => p.includes('alternative 1: a source')), found.join('; '));
  assert.ok(found.some((p) => p.includes('alternative 2: lon and lat')), found.join('; '));
  v.events[0].alternatives = [];
  assert.ok(problems(v).some((p) => p.includes('alternatives')));
});

test('alternatives belong to a death, not to a landfall', () => {
  const v = base();
  v.events.push({ kind: 'landfall', lon: 1, lat: 1, label: 'l', source: 's', alternatives: [alt] });
  assert.ok(problems(v).some((p) => p.includes('alternatives belong to a death')));
});

// readVoyage over files held in memory: { 'x': voyage, people, sources }
const files = (set) => (path) => {
  const name = path.replace(/^data\/voyages\/|\.json$/g, '');
  if (!(name in set)) throw new Error(`no ${path}`);
  return structuredClone(set[name]);
};
const raw = () => {
  const { events, sources, ...v } = base();
  return { ...v, sources: ['s1'], events: [] };
};
const shared = () => ({ people: { 'a-b': { name: 'A B', death: { lon: 1, lat: 1, date: 'd', label: 'l', source: 's' } } }, sources: { s1: { title: 't', url: 'https://u' } } });

test('a person\'s death lives once, in people.json, and joins every voyage that names them', async () => {
  const set = { x: raw(), y: { ...raw(), id: 'y' }, ...shared() };
  for (const id of ['x', 'y']) {
    const v = await readVoyage(id, files(set));
    assert.deepEqual(problems(v), []);
    assert.deepEqual(v.events, [{ kind: 'death', who: 'A B', lon: 1, lat: 1, date: 'd', label: 'l', source: 's' }]);
    assert.deepEqual(v.sources, [{ title: 't', url: 'https://u' }]);
  }
  set.x.events = [{ kind: 'death', who: 'a-b', lon: 1, lat: 1, label: 'l', source: 's' }];
  await assert.rejects(readVoyage('x', files(set)), /people\.json/);
});

test('a death without lon and lat is not drawn; a who that people.json lacks does not resolve', async () => {
  const set = { x: raw(), ...shared() };
  set.people['a-b'] = { name: 'A B', death: { date: 'd', text: 'nobody knows where' } };
  const v = await readVoyage('x', files(set));
  assert.deepEqual([v.events, problems(v), v.people], [[], [], [{ id: 'a-b', ...set.people['a-b'] }]]);
  set.people['a-b'] = {};
  assert.deepEqual((await readVoyage('x', files(set))).events, []);
  set.people = {};
  await assert.rejects(readVoyage('x', files(set)), /a-b is not in people\.json/);
});

test('a person record needs only its view; what else is there is checked, and a skull takes the name', async () => {
  const death = { lon: 1, lat: 1, date: 'd', label: 'l', source: 's' }, view = { lat: 1, lon: 1, zoom: 4 };
  assert.deepEqual(checkPerson('a-b', { view }), []);
  assert.deepEqual(checkPerson('a-b', { view, death }), []);
  assert.deepEqual(checkPerson('a-b', { view, death: { date: 'd', text: 'where is not recorded' } }), []);
  for (const v of [undefined, { lat: 1, lon: 1 }, { lat: 91, lon: 1, zoom: 4 }, { lat: 1, lon: 1, zoom: 7 }]) assert.ok(checkPerson('a-b', { view: v }).some((b) => b.includes('view:')), JSON.stringify(v));
  const full = {
    view, name: 'A B', aka: ['Ab'], bio: 'b', sources: ['s1'],
    images: [{ file: 'A_B.jpg', kind: 'life', author: 'a', date: '1600', licence: 'Public domain', note: 'n' }, { file: 'A_Book.djvu?page=2', kind: 'site', crop: [0, 0, 0.5, 1], turn: 90 }],
    born: { ...death, confidence: 'speculative', cite: 's1', alternatives: [{ lon: 2, lat: 2, place: 'p', label: 'l', source: 's' }] },
    death: { ...death, confidence: 'conventional', doubt: 'Nobody recorded where.' },
  };
  assert.deepEqual(checkPerson('a-b', full, { sources: { s1: {} } }), []);
  const bad = checkPerson('A B', { ...full, sources: ['s2'], born: { ...death, confidence: 'certain', cite: 's2' }, death: { lon: 1, date: 'd', doubt: '' },
    images: [{ kind: 'life', file: 'File:A.jpg' }, { kind: 'none', file: 'https://x/A.jpg' }, { kind: 'life', file: 'data:image/png;base64,AA' },
      { kind: 'life', file: 'a/A.jpg', crop: [0.5, 0, 0.2, 1], turn: 45 }] }, { sources: { s1: {} } });
  const drawn = checkPerson('a-b', { view, death: { lon: 1, lat: 1, alternatives: [{ date: 'x' }] } });
  for (const p of ['death: a label', 'death: a source', 'alternative 0: lon and lat', 'alternative 0: a place', 'alternative 0: a label', 'alternative 0: a source']) assert.ok(drawn.some((b) => b.includes(p)), p);
  for (const p of ['key: a lower-case slug', 'sources: s2 is not', 'born: confidence one of', 'born: cite s2 is not', 'death: lon and lat, together',
    'death: doubt, a string', 'image 1: kind one of', 'image 3: crop', 'image 3: turn',
    ...[0, 1, 2, 3].map((j) => `image ${j}: file, a bare Commons file name`)]) assert.ok(bad.some((b) => b.includes(p)), p);
  const set = { x: raw(), ...shared() };
  set.people['a-b'] = { death };
  assert.equal((await readVoyage('x', files(set))).events[0].who, 'a-b');
});

test('every person in people.json has a preset view, inside the world and at zoom 6 or wider, that Random person flies to', () => {
  for (const [id, p] of Object.entries(readJSON('data/voyages/people.json'))) {
    const v = p.view;
    assert.ok(v && Math.abs(v.lat) <= 85 && Math.abs(v.lon) <= 180 && v.zoom >= 1 && v.zoom <= 6, `${id}: ${JSON.stringify(v)}`);
  }
});

test('every record in people.json passes checkPerson against sources.json', () => {
  const people = readJSON('data/voyages/people.json'), sources = readJSON('data/voyages/sources.json');
  assert.deepEqual(Object.entries(people).flatMap(([id, p]) => checkPerson(id, p, { sources })), []);
});

test('a source is an id into sources.json, and one that is not there does not resolve', async () => {
  const set = { x: { ...raw(), sources: ['nowhere'] }, ...shared() };
  await assert.rejects(readVoyage('x', files(set)), /source nowhere/);
});

test('a shared leg is sameAs the leg its owner names, with its own dates and nothing else', async () => {
  const owner = { ...raw(), legs: [{ ...base().legs[0], id: 'a-b', dates: '1405' }] };
  const set = { x: owner, y: { ...raw(), id: 'y', legs: [{ sameAs: 'x/a-b', dates: '1413' }] }, ...shared() };
  const { id: _, ...leg } = owner.legs[0];
  assert.deepEqual((await readVoyage('y', files(set))).legs, [{ ...leg, dates: '1413' }]);
  set.y.legs = [{ sameAs: 'x/b-c' }];
  await assert.rejects(readVoyage('y', files(set)), /names no leg/);
  set.y.legs = [{ sameAs: 'x/a-b', source: 'other' }];
  await assert.rejects(readVoyage('y', files(set)), /only dates/);
});

test('every source in sources.json is named by a voyage, by a person, or as the cite of a birth or a death', async () => {
  // a person need not be named by a voyage: people.json holds people of note who sailed on none of ours
  const voyages = await Promise.all(INDEX.map((id) => readJSON(`data/voyages/${id}.json`)));
  const records = readJSON('data/voyages/people.json');
  const cited = new Set(Object.values(records).flatMap((p) => [...(p.sources ?? []), p.born?.cite, p.death?.cite]));
  const sources = Object.keys(readJSON('data/voyages/sources.json')).filter((s) => !cited.has(s) && !voyages.some((v) => v.sources.includes(s)));
  assert.deepEqual(sources, []);
});

test('an event and an alternative may carry text for its tile, and it must be a non-empty string', () => {
  const v = base();
  v.events[0].text = 'Flavour.';
  v.events[0].alternatives = [{ ...alt, text: 'Also flavour.' }];
  assert.deepEqual(problems(v), []);
  v.events[0].text = '';
  v.events[0].alternatives = [{ ...alt, text: 3 }];
  const found = problems(v);
  assert.ok(found.some((p) => p.includes('event 0: text')), found.join('; '));
  assert.ok(found.some((p) => p.includes('alternative 0: text')), found.join('; '));
});

test('a leg or an event may carry a doubt, a non-empty string; a shared leg brings its doubt', async () => {
  const v = base();
  v.legs[0].doubt = 'Who doubts it, and why.';
  v.events[0].doubt = 'Who doubts it, and why.';
  assert.deepEqual(problems(v), []);
  v.legs[0].doubt = '';
  v.events[0].doubt = 3;
  const found = problems(v);
  assert.ok(found.some((p) => p.startsWith('leg 0') && p.includes('doubt')), found.join('; '));
  assert.ok(found.some((p) => p.includes('event 0: doubt')), found.join('; '));
  const journey = await voyage('ibn-battuta-6');
  assert.match(journey.legs.find((l) => l.to === 'Quanzhou, by Khanbaliq').doubt ?? '', /Khanbaliq/);
});

test('a voyage\'s marks carry the tile a tap opens: the usual skull last, its alternatives fainter and first', async () => {
  const v = await voyage('zheng-he');
  const proj = viewProjection({ lon: 85, lat: 20, zoom: 1.5 });
  const marks = voyageMarks(v, proj, { x0: 0, y0: 0, x1: W, y1: H }).filter((m) => m.skull);
  const [usual] = marks.slice(-1);
  assert.equal(usual.tile.title, v.events.find((e) => e.kind === 'death').label);
  assert.ok(usual.tile.text.length > 0, 'the usual account has text');
  const alts = marks.slice(0, -1);
  assert.ok(alts.length >= 1 && alts.every((m) => m.tile.alternative && m.alpha < 1 && m.h < usual.h));
  assert.deepEqual(voyageMarks(null, proj, { x0: 0, y0: 0, x1: W, y1: H }), []);
});

test('Zheng He\'s skull stands at the middle of the Calicut–Malacca leg, the first homeward leg, since no source gives a place', async () => {
  const v = await voyage('zheng-he');
  const leg = v.legs.find((l) => l.from === 'Calicut' && l.to === 'Malacca');
  const path = legPath(leg), death = v.events.find((e) => e.kind === 'death');
  let total = 0;
  for (let i = 1; i < path.length; i++) total += distanceKm(path[i - 1], path[i]);
  let nearest = Infinity, along = 0, run = 0;
  for (let i = 1; i < path.length; i++) {
    const d = distanceKm(path[i], [death.lon, death.lat]);
    if (d < nearest) { nearest = d; along = run + distanceKm(path[i - 1], path[i]); }
    run += distanceKm(path[i - 1], path[i]);
  }
  assert.ok(nearest < STEP_KM, `the skull is ${nearest.toFixed(0)} km from the leg`);
  assert.ok(Math.abs(along / total - 0.5) < 0.03, `the skull is ${(100 * along / total).toFixed(0)}% along the leg`);
});

test('every event and death of every voyage links its tile to a source, and every voyage has a landing, death or fight to tap', async () => {
  for (const id of JSON.parse(readFileSync('data/voyages/index.json', 'utf8'))) {
    const { events } = await voyage(id);
    assert.ok(events.length, `${id}: no event`);
    for (const e of events) {
      assert.ok(e.cited?.url?.startsWith('https://'), `${id}: ${e.label} cites no source`);
      for (const a of e.alternatives ?? []) assert.ok(a.cited?.url, `${id}: ${a.label} cites no source`);
    }
  }
});

test('a cite resolves into sources.json; an alternative place takes its death\'s; one not there does not resolve; the mark\'s tile carries it', async () => {
  const set = { x: { ...raw(), events: [{ kind: 'landfall', lon: 1, lat: 1, label: 'l', source: 's', cite: 's1' }] }, ...shared() };
  set.people['a-b'].death = { ...set.people['a-b'].death, cite: 's1', alternatives: [alt] };
  const v = await readVoyage('x', files(set));
  assert.deepEqual(problems(v), []);
  assert.deepEqual(v.events.map((e) => [e.cite, e.cited, e.alternatives?.[0].cited]), [[undefined, { title: 't', url: 'https://u' }, undefined], [undefined, { title: 't', url: 'https://u' }, { title: 't', url: 'https://u' }]]);
  const proj = { toPx: ([lon, lat]) => [lon * 10, lat * 10] };
  assert.ok(voyageMarks(v, proj, { x0: -100, y0: -100, x1: 100, y1: 100 }).every((m) => m.tile.cited?.url === 'https://u'));
  const bad = { ...v, events: v.events.map((e) => ({ ...e, cited: { title: 't', url: 'javascript:alert(1)' }, ...(e.alternatives ? { alternatives: e.alternatives.map((a) => ({ ...a, cited: { title: 't', url: 'javascript:alert(1)' } })) } : {}) })) };
  assert.ok(problems(bad).filter((p) => p.includes('https url')).length >= 3, 'a non-https cite is a problem, on events and alternatives');
  set.x.events[0].cite = 'nowhere';
  await assert.rejects(readVoyage('x', files(set)), /source nowhere/);
});

test('every event of every voyage has text for its tile', async () => {
  for (const id of JSON.parse(readFileSync('data/voyages/index.json', 'utf8'))) {
    for (const e of (await voyage(id)).events ?? []) assert.ok(e.text, `${id}: ${e.label} has no text`);
  }
});

test('a place with a tile makes a mark where it stands, and none off the view', async () => {
  const { sightMarks } = await import('../scripts/scene.mjs');
  const rect = { x0: 0, y0: 0, x1: W, y1: H };
  const sights = [{ lon: 8.93, lat: 44.41, tile: { title: 'Genoa' } }, { lon: 150, lat: -30, tile: { title: 'Far' } }];
  const marks = sightMarks(sights, viewProjection({ lon: 8.93, lat: 44.41, zoom: 6 }), rect);
  assert.deepEqual(marks.map((m) => m.tile.title), ['Genoa']);
});

test('every place tile is keyed by a name the page lists', async () => {
  const { SIGHT_TILES } = await import('../scripts/sights.mjs');
  // the list is the page's own: each row opens `['Name', <view>(`, and so does each chart's city
  const listed = new Set([...readFileSync('public/page.js', 'utf8').matchAll(/\['([^']+)', (?:port|at|viewOfFrame|both|around)\(/g)].map((m) => m[1]));
  for (const name of Object.keys(SIGHT_TILES)) assert.ok(listed.has(name), `${name} is not a listed place`);
});

test('noteworthy ports: four eras in time order, six ports each, every one with a tile', async () => {
  const { SIGHT_TILES } = await import('../scripts/sights.mjs');
  const src = readFileSync('public/page.js', 'utf8');
  const eras = [...src.matchAll(/^ {2}\['(The [^']+)', \[\n([\s\S]*?)^ {2}\](?:, (?:'open'|null))?(?:, '[^']+')?\],$/gm)]
    .map(([, era, rows]) => [era, [...rows.matchAll(/^ {4}\['([^']+)', port\((?!.*CHARTMAKING)/gm)].map((m) => m[1])]);
  assert.deepEqual(eras.map(([era]) => era), ['The ancient world', 'The medieval Indian Ocean and Asia', 'The age of discovery', 'The modern world']);
  for (const [era, ports] of eras) {
    assert.equal(ports.length, 6, `${era} has ${ports.length} ports`);
    for (const name of ports) assert.ok(SIGHT_TILES[name], `${name} has no tile`);
  }
});

// every tile carries a date (a year, a century or a span, never a phrase) and its text, shown under its name in the list
test('every place tile has a date and a text', async () => {
  const { SIGHT_TILES } = await import('../scripts/sights.mjs');
  for (const [name, { date, text }] of Object.entries(SIGHT_TILES)) {
    assert.match(date, /^(c\. )?\d+(st|nd|rd|th)?(s|–\d+(st|nd|rd|th)?)?( c\.)?( (BC|AD))?$|^\d+(st|nd|rd|th)( c\.)?( AD)?$|^\d+(st|nd|rd|th)–\d+(st|nd|rd|th) c\.( AD)?$/, `${name}'s date is ${date}`);
    assert.ok(text?.length > 40, `${name} has no text`);
  }
});

test('the alternatives fixture is well formed, and a bad alternative is named for each thing it lacks', () => {
  const v = JSON.parse(readFileSync(join(DIR, '..', '..', 'test', 'fixtures', 'voyage-alternatives.json'), 'utf8'));
  assert.deepEqual(problems(v), []);
  const bad = structuredClone(v);
  bad.events[0].alternatives.push({ lon: 200, lat: 0, label: 'off the earth' });
  assert.deepEqual(problems(bad), ['event 0 alternative 2: lon and lat', 'event 0 alternative 2: a place', 'event 0 alternative 2: a source']);
});

test('voyage colours: the first red, each next the first free, a picked one kept', () => {
  const ids = ['columbus', 'drake', 'magellan', 'polo'];
  const c = voyageColours(ids);
  assert.deepEqual(ids.map((id) => c[id]), VOYAGE_PALETTE.slice(0, 4));
  const picked = voyageColours(ids, { columbus: '#1f4e8c' });
  assert.equal(picked.columbus, '#1f4e8c');
  assert.equal(picked.drake, VOYAGE_PALETTE[0], 'red is free, so the next one takes it');
  assert.equal(picked.magellan, VOYAGE_PALETTE[2], 'blue is picked, so it is skipped');
  assert.equal(Object.keys(voyageColours(VOYAGE_PALETTE.map((_, i) => `v${i}`).concat('extra'))).length, VOYAGE_PALETTE.length + 1);
});

// docs/spec/design.md, "colours stay with their voyages": the steps of the scenario, through settleInks as the page drives it
test('colours stay with their voyages: hiding one moves no other, a new one takes the first free, a former ink comes back when free', () => {
  const inks = (l) => Object.fromEntries(l.filter((v) => !v.hidden).map((v) => [v.id, v.colour ?? v.ink]));
  const [red, blue, green, purple] = VOYAGE_PALETTE;
  let list = settleInks([{ id: 'a' }, { id: 'b' }, { id: 'c' }]);
  assert.deepEqual(inks(list), { a: red, b: blue, c: green });
  list = settleInks(list.map((v) => (v.id === 'a' ? { ...v, hidden: true } : v)));
  assert.deepEqual(inks(list), { b: blue, c: green }, 'hiding the first moved another');
  list = settleInks([...list, { id: 'd' }], new Set(), new Set(['d']));
  assert.equal(inks(list).d, red, 'a voyage shown takes the first colour no shown voyage has');
  list = settleInks(list.map((v) => (v.id === 'a' ? { ...v, hidden: false } : v)), new Set(), new Set(['a']));
  assert.deepEqual(inks(list), { a: purple, b: blue, c: green, d: red }, 'its former red is taken, so it takes the first free');
  list = settleInks(list.map((v) => (v.id === 'd' ? { ...v, hidden: true } : v)));
  list = settleInks(list.map((v) => (v.id === 'a' ? { ...v, hidden: true } : v)));
  list = settleInks(list.map((v) => (v.id === 'a' ? { ...v, hidden: false } : v)), new Set(), new Set(['a']));
  assert.equal(inks(list).a, purple, 'its own former colour first while it is free');
  assert.equal(settleInks(list), list, 'a settled list settles to itself');
  const kept = settleInks([{ id: 'x', ink: green }, { id: 'y', ink: red }]);
  assert.deepEqual(inks(kept), { x: green, y: red }, 'a reload keeps every ink the link carries');
});

test('Heavy is the default weight; a voyage with a dashed or dotted leg is broken, and six broken voyages still draw in six inks', () => {
  assert.equal(VOYAGE_WIDTH, Math.max(...VOYAGE_WIDTHS));
  assert.ok(isBroken({ legs: [{ confidence: 'attested' }, { confidence: 'inferred' }] }));
  assert.ok(!isBroken({ legs: [{ confidence: 'attested' }] }));
  const ids = ['columbus', 'da-gama', 'dias', 'magellan', 'drake', 'polo'], c = voyageColours(ids, {}, new Set(ids));
  assert.equal(c.columbus, VOYAGE_CONTRAST[0]);
  assert.equal(new Set(Object.values(c)).size, ids.length, 'two broken voyages share an ink while inks are free');
  assert.equal(Object.values(c).filter((h) => VOYAGE_CONTRAST.includes(h)).length, VOYAGE_CONTRAST.length, 'the high-contrast inks go first');
});

// docs/spec/voyages.md, "choosing a voyage by its name adds it, in a colour of its own": broken voyages added one at a
// time, as the page adds them, each fresh: through the high-contrast palette (docs/spec/design.md, "a voyage with
// dashed or dotted legs takes a high-contrast colour"), a new colour each, and the first keeps its own
test('broken voyages added in turn cycle the high-contrast colours, each next a new one, none moved', () => {
  const broken = new Set(['a', 'b', 'c']), inks = (l) => l.map((v) => v.colour ?? v.ink);
  let list = [];
  const seen = [];
  for (const id of ['a', 'b', 'c']) { list = settleInks([...list, { id }], broken, new Set([id])); seen.push(inks(list)); }
  assert.deepEqual(seen.map((s) => s.at(-1)), [VOYAGE_CONTRAST[0], VOYAGE_CONTRAST[1], VOYAGE_CONTRAST[2]]);
  assert.deepEqual(seen.map((s) => s[0]), Array(3).fill(VOYAGE_CONTRAST[0]), 'the first voyage changed colour as others were added');
});

// The menu is chronological: the first number of `when` is the start year (BC negative). A voyage's own
// sub-voyages (columbus, columbus-2..4; zheng-he, zheng-he-1, -4, -5) stay together, ordered by their own
// dates, and the family sits where its first voyage starts.
test('the index is in chronological order of start year, sub-voyages together', () => {
  const year = (id) => {
    const when = JSON.parse(readFileSync(join(DIR, `${id}.json`), 'utf8')).when.replace(/(\d),(?=\d{3})/g, '$1');
    const n = Number(/\d+/.exec(when)[0]);
    return /\bBC\b/.test(when) ? -n : n;
  };
  const family = (id) => id.replace(/-\d+$/, '');
  const years = INDEX.map(year);
  const firstOf = new Map();
  INDEX.forEach((id, i) => { const f = family(id); firstOf.set(f, Math.min(firstOf.get(f) ?? Infinity, years[i])); });
  const seen = new Set();
  INDEX.forEach((id, i) => {
    const f = family(id);
    if (i && family(INDEX[i - 1]) === f) assert.ok(years[i] >= years[i - 1], `${id} (${years[i]}) is before ${INDEX[i - 1]} (${years[i - 1]})`);
    else {
      assert.ok(!seen.has(f), `${f}: its voyages are not together in the index`);
      if (i) assert.ok(firstOf.get(f) >= firstOf.get(family(INDEX[i - 1])), `${f} is listed after ${family(INDEX[i - 1])}`);
    }
    seen.add(f);
  });
});

// A migration (docs/voyages/README.md): no named people, each leg's reach and heads, its places waypoints with dates
test('a migration names nobody, gives each leg a reach and heads, and its waypoints dates; a voyage may not have waypoints', () => {
  const leg = { from: 'a', to: 'b', mode: 'sea', line: 'spline', confidence: 'conventional', source: 's', points: [[170, -10], [-170, -12]] };
  const m = { id: 'm', kind: 'migration', title: 't', short: 's', when: 'c. 900 BC', summary: 's', who: [], sources: [{ title: 't', url: 'https://u' }],
    legs: [{ ...leg, reach: [0, 0.8], heads: 'end' }, { ...leg, reach: [0.5, 0.5], heads: 'both' }, { ...leg, reach: [0, 0.2], heads: 'none', pause: true }],
    events: [{ kind: 'waypoint', lon: 170, lat: -10, date: 'c. 900 BC', label: 'l', source: 's' }] };
  assert.deepEqual(problems(m), []);
  const bad = structuredClone(m);
  bad.legs[0].reach = [0.9, 0.2]; bad.legs[1].heads = 'two'; bad.legs[2].pause = 'yes'; delete bad.events[0].date;
  assert.deepEqual(problems(bad), ['leg 0 (a → b): reach [from, to], 0 to 1, from no more than to', 'leg 1 (a → b): heads one of end,both,none',
    'leg 2 (a → b): pause, when given, true or false', 'event 0: a waypoint belongs to a migration and has a date']);
  assert.ok(problems({ ...m, kind: 'drift' }).includes('kind: one of voyage,migration'));
  assert.ok(problems({ ...m, kind: undefined }).includes('who: distinct slugs into people.json'), 'a voyage still names its people');
  assert.equal(seaSamples(m).length, 0, 'a migration runs island to island, so it is not held to the sea');
});

test('a migration leg\'s reach runs 0 to 1 along it and survives the cut at the seam', () => {
  const path = reachPath({ line: 'spline', points: [[170, -10], [-170, -12]] });
  assert.equal(path[0][2], 0); assert.equal(path.at(-1)[2], 1);
  assert.ok(path.every((p, i) => !i || p[2] >= path[i - 1][2]), 'the reach only grows');
  const pieces = splitAtSeam(path, 0); // the seam at 180
  assert.equal(pieces.length, 2);
  assert.ok(pieces.every((p) => p.every((q) => q.length === 3)));
  assert.equal(pieces[0][0][2], 0); assert.equal(pieces[1].at(-1)[2], 1);
});

test('a migration\'s waypoints are beads whose tile carries the date', async () => {
  const v = await voyage('lapita-expansion');
  const proj = viewProjection({ lon: 170, lat: -12, zoom: 3 });
  const marks = voyageMarks(v, proj, { x0: 0, y0: 0, x1: W, y1: H });
  assert.ok(marks.length >= 5 && marks.every((m) => m.bead && m.tile.date));
});

test('the pen takes 2.5 s by default; the slider offers 1 s to 5 s in half seconds, and a link with any other value draws at the default', () => {
  assert.deepEqual(VOYAGE_DRAW, { min: 1, max: 5, step: 0.5, seconds: 2.5 });
  for (const [text, s] of [[null, 2.5], ['', 2.5], ['1', 1], ['1.5', 1.5], ['5', 5], ['4.5', 4.5], ['0.5', 2.5], ['5.5', 2.5], ['1.25', 2.5], ['fast', 2.5]]) {
    assert.equal(voyageDrawSeconds(text), s, `voyagedraw=${text}`);
  }
});

test('a voyage with a dashed or dotted leg, shown, takes the first free high-contrast ink and keeps it', () => {
  const list = settleInks([{ id: 'plain', ink: VOYAGE_PALETTE[0] }, { id: 'one', ink: VOYAGE_CONTRAST[0] }, { id: 'two' }], new Set(['one', 'two']), new Set(['two']));
  assert.equal(list[2].ink, VOYAGE_CONTRAST[1], 'not the first free of the chart palette, and not one a shown voyage has');
  assert.equal(list[1].ink, VOYAGE_CONTRAST[0]);
  const old = settleInks([{ id: 'plain', ink: VOYAGE_PALETTE[0] }, { id: 'one', ink: VOYAGE_PALETTE[1] }], new Set(['one']));
  assert.equal(old[1].ink, VOYAGE_CONTRAST[0], 'an ink from an older link in blue gives way to the high-contrast palette');
});

test('one word for how sure: one list for legs, events, births and deaths, each with its fixed phrase', () => {
  assert.deepEqual(CONFIDENCES, ['attested', 'inferred', 'conventional', 'speculative']);
  assert.equal(MARKER_CONFIDENCES, CONFIDENCES);
  assert.deepEqual(CONFIDENCE_PHRASES, { attested: 'on record', inferred: 'reckoned from the record', conventional: 'the usual account', speculative: 'a guess' });
  const v = { id: 'x', title: 'X', short: 'X', when: '1500', summary: 'S', who: ['nobody'], sources: [{ title: 't', url: 'https://e.org' }], events: [],
    legs: [{ from: 'a', to: 'b', mode: 'sea', line: 'rhumb', confidence: 'speculative', source: 's', points: [[0, 0], [1, 1]] }] };
  assert.deepEqual(problems(v).filter((p) => /confidence/.test(p)), [], 'a speculative leg is well formed');
  assert.ok(!isBroken(v), 'a speculative leg is drawn as rings, not dashes');
});

test('a voyage with no colour picked takes the high-contrast palette when it is in the contrast set, and no blue', async () => {
  const { voyageColours, VOYAGE_CONTRAST, VOYAGE_PALETTE } = await import('../scripts/voyages.mjs');
  assert.equal(voyageColours(['columbus']).columbus, VOYAGE_PALETTE[0]);
  assert.equal(voyageColours(['drake', 'columbus'], {}, new Set(['columbus'])).columbus, VOYAGE_CONTRAST[0]);
  assert.equal(voyageColours(['drake', 'columbus', 'polo'], {}, new Set(['columbus'])).polo, VOYAGE_PALETTE[1], 'a voyage clear of the sheet keeps the chart palette');
  assert.equal(voyageColours(['columbus'], {}, new Set(['columbus'])).columbus, VOYAGE_CONTRAST[0], 'the first voyage in the contrast set takes its first colour, not red');
  assert.equal(voyageColours(['columbus'], { columbus: '#123456' }, new Set(['columbus'])).columbus, '#123456', 'a picked colour stays');
  for (const c of VOYAGE_CONTRAST) { // none in the blue hues, 190 to 255 degrees (purple starts at 265)
    const [r, g, b] = [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16)), max = Math.max(r, g, b), d = max - Math.min(r, g, b);
    const hue = d === 0 ? 0 : (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
    assert.ok(hue < 190 || hue > 255, `${c} is not blue`);
  }
});

test('a voyage\'s start year reads thousands commas: 1,000,000 BC is a million years ago, not one', async () => {
  const { voyageStart } = await import('../scripts/voyages.mjs');
  assert.deepEqual(['c. 1,000,000–700,000 BC', 'c. 63,000–48,000 BC', 'c. 8040–7510 BC', '1492', 'c. 1500 BC – c. 1200'].map(voyageStart), [-1000000, -63000, -8040, 1492, -1500]);
});
