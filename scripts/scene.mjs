// Portolani mockup scene: placement (buildScene) and draw order (drawScene), independent of where
// it runs. A host (scripts/render.mjs in Node, public/page.js in a browser) supplies an
// environment: createCanvas(w, h), readJSON(path), loadImage(path), loadFont(). Paths are logical:
// `geo/<file>.geojson`, a coastlines data file, `geo/<band>/<cell>.json`, a detail cell cut by
// scripts/build-preview.mjs (close views only), and `packs/<pack>/<file>`. Which of the coastlines
// files and cells a view draws its land, coast, rivers and lakes from is coastlines' provider's
// choice (`coastlines/provider`), not this module's. Land, wash, coast and
// lattice are drawn in lon/lat through coast-wright, so any view or projection draws the same way.
// A view is a centre, zoom and projection, { lon, lat, zoom, projection }, on a W x H canvas; the
// projection is one of PROJECTIONS, Mercator when left out.

import { sheetsFor, sheetPlace, bandsAt, roseSheet, WINDOW_DEG, inShadow, territory, cutOut, overlapRule, OVERLAP_RULES, DEFAULT_OVERLAP, WORLD_BAND, TURN as ATLAS_TURN, BANDS as ATLAS_BANDS, ROSE as ATLAS_ROSE, ORIGINS as ATLAS_ORIGINS, CURATED } from './atlas.mjs';
import { fill, trace, limn, rhumb, place, letter, geojsonPolygons, geojsonRings } from 'coast-wright';
import { provider } from 'coastlines/provider';
import catalogue from 'coastlines/catalogue.json' with { type: 'json' };
import { islandInfo, ISLAND_KM2 } from './island.mjs';
import { islesOf } from './isles.mjs';
import { cityPlan, drawCity, drawHouses, pxRings, insideRings } from './city.mjs';
import { urbanKey } from './urban.mjs';
import { RIVERS, LAKES, RIVER_STYLES, LAKE_STYLES, waterOf, shown, boxOf } from './water.mjs';
import { REEFS, REEF_STYLES, reefsOf } from './reefs.mjs';
import { PLAYAS, PLAYA_STYLES, playasOf } from './playas.mjs';
import { peaksOf, peakTile, peakInkSvg, peakTallSvg, peakHeight, roomFor, moved, peakFoot, drawPeakTall, bodyHull, PEAK_LEAST, TALL_HULL, INK_HULL, PEAK_STYLES, PEAK_INK, PEAK_INK_H } from './peaks.mjs';
import { RELIEF_STYLES, reliefOf, clearOf, drawRelief } from './relief.mjs';
import { rangesOf } from './ranges.mjs';
import { TREES, TREE_STYLES, plantTrees, plantPalms, inLake, tracePath, hexA } from './trees.mjs';
import { POIS, POI_ZOOM } from './pois.mjs';
import { depthOf, hasDepth, paintDepth } from './depth.mjs';
export { SIGHT_TILES } from './sights.mjs'; // the page's tiles for its places; here so the module ships with the scene
import { RUIN, BUILDINGS, LESSER_RANK, LESSER_PX, LESSER_LETTER, lesserBuilding } from './buildings.mjs';
import { legPath, reachPath, isMigration, splitAtSeam, DASHES, isBroken, ringed, CONFIDENCE_PHRASES, VOYAGE_PALETTE, VOYAGE_WIDTH, VOYAGE_WIDTHS, VOYAGE_DRAW, voyageDrawSeconds, voyageColours, settleInks, readVoyage, chronological, voyageLink, calendarOf, penOn, playedOn, dayText, playDateText, playPace, isLong, vaguer, VOYAGE_PLAY, voyagePlaySeconds } from './voyages.mjs';
export { CONFIDENCE_PHRASES, isBroken, legPath, VOYAGE_PALETTE, VOYAGE_WIDTH, VOYAGE_WIDTHS, VOYAGE_DRAW, voyageDrawSeconds, voyageColours, settleInks, readVoyage, chronological, voyageLink, calendarOf, penOn, playedOn, dayText, playDateText, playPace, isLong, vaguer, VOYAGE_PLAY, voyagePlaySeconds };
import { loadOverlay, drawOverlay, drawSheet } from './overlays.mjs';
import { PEOPLE_FILE, PERSON_RED, personMarks, withPerson, peopleOf, whoOf } from './people.mjs';
import { frameBox, fromCentre, RAD, wrapLon, mercLat, mercDeg } from './frame-box.mjs';
import { insideRing } from './ring.mjs';
import { mulberry32 } from './rng.mjs';
export { insideRing };
import { noteMarks, pickMark, markClear, tileSpot, groupMarks, dateSpan, readDate, NOTE_SETS } from './notes.mjs';
export { noteMarks, pickMark, markClear, tileSpot, groupMarks, dateSpan, readDate };
export const noteCount = (id) => NOTE_SETS[id]?.notes.length ?? 0; // how many notes a chart carries, for its Notes chip
const record = (id) => catalogue.find((r) => r.id === id); // a coastlines catalogue record by its id

let env;
const createCanvas = (w, h) => env.createCanvas(w, h);

// ---------------------------------------------------------------- style

const STYLE = {
  parchment: '#e9d8b4',
  rim: '#c9ad7a',
  land: '#dcc49c',
  ink: '#3b2a1a',
  windGreen: '#4f6b3a',
  windRed: '#8c2f1e',
  rubricBlue: '#2f4a86', // the atlas's blue rubric, alternating with the red in its lettered realms
  gilt: '#b58a3c',
  // period pigments for the land treatments (LANDS)
  red: '#a8432e',
  green: '#6b8a4a',
  greenEdge: '#3f5a2e',
  ochre: '#c47f2c',
  gold: '#c9a13b',
  rose: '#c98a7f', // with red and green, the lakes drawn as lozenges (water.mjs)
  terracotta: '#b8613f', // town footprints
  coastWidth: 1.5,
  washWidth: 5,
  rhumbAlpha: 0.3,
  rhumbWidth: 0.75,
  landMode: 'islands', // one of LANDS, set by createScene
  rivers: 'off', // one of RIVER_STYLES, set by createScene
  lakes: 'off', // one of LAKE_STYLES, set by createScene
  reefs: 'off', // one of REEF_STYLES, set by createScene
  playas: 'off', // one of PLAYA_STYLES, set by createScene
  relief: [], // the drawn styles of RELIEF_STYLES, mixed per range, set by createScene
  reliefWash: false, // the Carta Marina's ochre wash laid over every drawn style, set by createScene
  mountainSprites: false, // the Catalan sprites are selected, and stand on the hills; set by createScene
  islands: false, // the small islands washed in the three pigments, set by createScene
  scaleBorder: 'bordered', // one of SCALE_BORDERS, set by createScene
  trees: 'off', // one of TREE_STYLES, set by createScene
  depth: true, // the sea's depth drawn where the provider serves it (depth.mjs), set by createScene
  sea: '#2f4a5a', // the depth wash and contours
  // How much of the map's growth within a band each kind of ornament takes (docs/atlas, "What size an
  // ornament is"): 1 is ink on the map and grows with it, 0 holds a fixed pixel size, 0.5 the square root.
  // A rhumb line's stroke is 0 and its reach 1; the lines are geography. Tuned by eye, a number per kind.
  sizeFactor: { rose: 0.5, monster: 0, ship: 0, town: 0.5, names: 0, mountain: 1, figure: 0.5 },
  font: 'IM Fell English',
  fonts: ['IM Fell English', 'Georgia', 'serif'], // the stack names are lettered in; the first is loaded
};

const W = 1600, H = 1000;
const FRAME = { lonMin: -6, lonMax: 20, latMin: 34, latMax: 46 };
const MARGIN = 2; // degrees beyond FRAME whose features the scene keeps
const DETAIL = { lon: 8.93, lat: 44.41, scale: 2 }; // Genoa; window clamped to the scene
// Whole world at the far end; 50m data holds to about z9. Close in, coastlines' provider draws the
// view from the finest band of cells it has passed (geo/<dir>/<xi>_<yi>.json), the cells within the
// band's margin of its frame, a couple of screens at the band's first zoom, so a pan stays on loaded
// cells; a band whose index the site lacks is skipped and the one below it drawn instead. Measured
// vertex spacing (median, m): 50m 7,650; NE 10m 1,574; GSHHG h 707.
const ZOOM = { min: 1, max: 15 };
const URBAN_PX = 56; // screen px a built-up area's long side reaches before it is drawn

// Land treatments after the period charts: 'gilt' (today's wash), 'green' (Oliva, c.1590), 'ochre'
// with a dotted shoal line off the coast (Benincasa, 1466) and 'islands' (Beccari, 1403): an ochre
// coast wash and every island under ISLAND_KM2 filled red, green or gold, each keeping its colour.
export const LANDS = ['off', 'islands', 'gilt', 'green', 'ochre'];
export const SCALE_BORDERS = ['bordered', 'blank', 'transparent'];
const LAND_WASH = { gilt: STYLE.gilt, green: STYLE.green, ochre: STYLE.ochre, islands: STYLE.ochre };
const SHOAL_OFFSET = 4, SHOAL_GAP = 6; // px seaward of the coast, and between dots
let tintPolys = null; // the seas to tint, or null
// Rivers and lakes (water.mjs), as coastlines' provider serves them for the view: the 50m files from
// far out, and close in Natural Earth 10m with its regional supplements, cut into cells (cutWater),
// then GSHHG's lakes too, those no Natural Earth file has (Dian Chi at Kunming, Lago Mascardi at
// Bariloche), each Natural Earth lake that is one of them left out by the provider so a lake is
// drawn once. A lake or river is drawn where its box meets the view widened by WATER_PX.
let water = null;
const WATER_PX = 64; // a lozenge and its tributaries reach past the lake they stand for
// The first zoom of the 10m land's cells: from there the lesser places are drawn as buildings.
const DETAIL_ZOOM = record('ne-10m-land').zoom.min;
const isArea = (f) => /Polygon$/.test(f.geometry?.type ?? '');
// Rejects when the provider drew a view's layer from a band below the one it chose, because a cell
// could not be read: the scene is then made again at the next stop, rather than kept with the
// coarser data under the finer band's name.
async function whole(g, cv, ...layers) {
  for (const layer of layers) if (!(await g.loaded(cv, layer))) throw new Error(`${layer}: a cell of ${g.bandFor(cv, layer)} could not be read`);
}
// A Natural Earth river or lake as waterOf makes it, once per feature: a whole file's and a cell's
// features are the provider's same objects from view to view.
const neWater = new WeakMap();
const neOf = (f, kind) => neWater.get(f) ?? neWater.set(f, waterOf(kind === 'rivers' ? { features: [f] } : null, kind === 'lakes' ? { features: [f] } : null)[kind][0]).get(f);
async function loadWater(view, lakesOn) {
  const g = coast(), cv = coastView(view);
  const [w, shoreFeatures] = await Promise.all([collect(g.features(cv, 'water')), lakesOn ? collect(g.features(cv, 'lakeshore')) : []]);
  await whole(g, cv, 'water', ...(lakesOn ? ['lakeshore'] : []));
  // below the 10m water's cells the provider's water is the 50m rivers alone, and the lakes their own file
  const lakeFeatures = g.bandFor(cv, 'water') === 'ne-50m-rivers-lake-centerlines' ? (lakesOn ? await collect(g.features(cv, 'lakes')) : []) : w.filter(isArea);
  const rivers = w.filter((f) => !isArea(f)).map((f) => neOf(f, 'rivers'));
  // a GSHHG lake's pieces in several cells are one lake, its pieces and shores joined; its key, GSHHG's
  // number, keeps its colour from view to view
  const gshhg = new Map(), ne = [];
  for (const f of lakeFeatures) {
    if (typeof f.id === 'string' && f.id.startsWith('gshhg-')) {
      const [x0, y0, x1, y1] = f.bbox;
      const l = gshhg.get(f.id) ?? gshhg.set(f.id, { id: f.id, key: `gshhg-${f.id.split(':')[1]}`, polys: [], shore: [], box: { x0, y0, x1, y1 }, minZoom: 0 }).get(f.id);
      l.polys.push(f.geometry.coordinates);
    } else ne.push(neOf(f, 'lakes'));
  }
  for (const f of shoreFeatures) gshhg.get(f.id)?.shore.push(f.geometry.coordinates);
  return { rivers, lakes: [...ne, ...gshhg.values()] };
}

// Reefs and playas (reefs.mjs, playas.mjs): Natural Earth's 10m files, each whole (460 KB and about
// 150 KB), read when its style is on. A site or a coastlines without either file (the reefs from the
// catalogue, the playas at geo/playas-10m.json, which build-preview.mjs writes) draws none of it,
// and the rest of the map as before.
let ground = null;
const GROUND_PX = 16; // a mark at the edge of the view survives
const missing = (e) => { if (!/404|ENOENT/.test(String(e?.code ?? e?.message ?? e))) throw e; return null; };
async function loadGround(reefsOn, playasOn) {
  const [reefs, playas] = await Promise.all([reefsOn && record('ne-10m-reefs') ? loadGeo('ne-10m-reefs').catch(missing) : null,
    playasOn ? env.readJSON('geo/playas-10m.json').catch(missing) : null]);
  return { reefs: reefsOf(reefs), playas: playasOf(playas) };
}
// The landmark peaks (peaks.mjs) at geo/peaks-10m.json, which build-preview.mjs writes (about 40 KB),
// read when the mountain sprites are selected and `peaks` is on; a site without the file stands none.
let peaks = null;
const peaksRead = new WeakMap(); // the file's read, once per environment
// The mountain ranges (ranges.mjs) at geo/ranges-10m.json, which build-preview.mjs writes, read when a
// drawn mountain style is selected; a site without the file guesses its ranges from the land.
let ranges = null;
const rangesRead = new WeakMap();

// Per-run tuning; `density` scales how much ornament is placed (1 = the committed mockup).
// `hillShare`: the share of the hill sprites that fit which stand, all of them from density 1.
// `budget`: the ornaments (roses, monsters and ships together) one window holds at density 1, shared out among
// the sheets in view by territory (#147; counts in docs/measurements.md). 10 = 4 roses + 4 monsters + 2 ships,
// the per-window caps the sheets used to carry; `ROSE_SHARE` of it goes to roses, the rest
// to beasts, two monsters to a ship. A new kind takes its share from these, so the total stays the budget.
export const BUDGET = 10, ROSE_SHARE = 0.4, SHEET_ROSES = 4;
// `roseShare` and `sheetRoses`, null by default, stand in for the band's own (the `tune=` knobs, TUNE_KNOBS).
const TUNE = { budget: BUDGET, monsterMax: 4, shipMax: 2, townGap: 48, hillShare: 1, roseShare: null, sheetRoses: null };
// A sheet's allotment: its territory in windows times the budget, whole and the same from any view.
const allotment = (sh) => Math.round(TUNE.budget * territory(sh, sh.from));
// The world and overview bands (a sheet paced below zoom 8) follow the world charts of the portolan tradition,
// measured in docs/ornaments-at-wide-views.md: many small roses, few beasts and those mostly ships.
export const WIDE = { zoom: 8, roseShare: 0.6, sheetRoses: 6, monsterShare: 0.25 };
// At every view, no rose wider than `big` of the page (a chart's own is 5% of its width), its ring ones `small`.
export const ROSE_CAP = { big: 0.05, small: 0.024 };
const wide = (sh) => sh.from < WIDE.zoom;
const sheetRoseMax = (sh) => TUNE.sheetRoses ?? (wide(sh) ? WIDE.sheetRoses : SHEET_ROSES);
const roseQuota = (sh) => Math.min(sheetRoseMax(sh), Math.round((TUNE.roseShare ?? (wide(sh) ? WIDE.roseShare : ROSE_SHARE)) * allotment(sh)));

const CELL = 16;             // clearance field cell, px
const MONSTER_GAP = 220;     // min centre spacing between monsters, px
const RHUMB_NODES = 16;
const RHUMB_RAYS = 32;

// ---------------------------------------------------------------- utilities

const mercY = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const kOf = (zoom) => (512 * 2 ** zoom) / (2 * Math.PI); // px per radian of longitude

// A projection is cylindrical or azimuthal. Cylindrical: x is longitude, the same in each, and y is
// f(lat) in radians of longitude, with inv its inverse and max the y of the map's top edge. Rhumb
// lines are straight only on Mercator, which is why he drew it; on the others they bow toward the
// poles. Azimuthal: about the view's centre, north up; r(c) is the radius, in radians of longitude at
// the centre, of a point c radians away, inv its inverse, and cap the distance past which a point
// is refused: the globe's far side, the equidistant's antipode (every bearing meets there) and the
// stereographic's far reaches, which run off to infinity. The scale at the centre is the same in all.
const PROJECTIONS = {
  mercator: { f: mercY, inv: mercLat, max: Math.PI }, // Web Mercator's square, to 85.05 degrees
  'plate-carree': { f: (lat) => lat * RAD, inv: (y) => y / RAD, max: Math.PI / 2 },
  miller: {
    f: (lat) => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * RAD)),
    inv: (y) => (2.5 * Math.atan(Math.exp(0.8 * y)) - 0.625 * Math.PI) / RAD,
    max: 1.25 * Math.log(Math.tan(0.45 * Math.PI)),
  },
  // Gall-Peters: equal-area, true scale at 45 degrees; here scaled so x matches the others
  'equal-area': { f: (lat) => 2 * Math.sin(lat * RAD), inv: (y) => Math.asin(y / 2) / RAD, max: 2 },
  orthographic: { r: Math.sin, inv: Math.asin, cap: Math.PI / 2 }, // the globe as seen from afar
  'azimuthal-equidistant': { r: (c) => c, inv: (r) => r, cap: Math.PI - 15 * RAD }, // distance and bearing true from the centre
  stereographic: { r: (c) => 2 * Math.tan(c / 2), inv: (r) => 2 * Math.atan(r / 2), cap: 150 * RAD }, // conformal, the polar chart's
};
const projectionOf = (view) => PROJECTIONS[Object.hasOwn(PROJECTIONS, view.projection) ? view.projection : 'mercator'];
const POLE = 90 - 1e-4; // an azimuthal centre stops a hair short of the pole, where a bearing means nothing

// Great-circle moves, in degrees: the point `d` radians from (lon, lat) on bearing `az` (radians,
// clockwise from north), and the bearing from one point toward another.
function destination([lon, lat], az, d) {
  const p1 = lat * RAD, sd = Math.sin(d), cd = Math.cos(d);
  const p2 = Math.asin(Math.sin(p1) * cd + Math.cos(p1) * sd * Math.cos(az));
  return [lon + Math.atan2(Math.sin(az) * sd * Math.cos(p1), cd - Math.sin(p1) * Math.sin(p2)) / RAD, p2 / RAD];
}
function bearing([lon1, lat1], [lon2, lat2]) {
  const p1 = lat1 * RAD, p2 = lat2 * RAD, dl = (lon2 - lon1) * RAD;
  return Math.atan2(Math.sin(dl) * Math.cos(p2), Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl));
}
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// The view's projection centred on it; longitudes are measured from its centre, so any seam is behind
// it. `seam` is what every coast-wright call takes: the centre longitude and, on an azimuthal
// projection, the `visible` predicate that refuses the far side; `rim` is the px radius of what it
// shows, null on a cylindrical projection. `toPx` is the same projection as coast-wright's
// `project([lon, lat])` takes it, returning [px, py].
// A view's `bearing` is the compass direction at the top of the canvas, degrees clockwise from north
// (270 is west up): the world turned on the canvas about its centre, everything drawn through the
// projection turning with it (docs/spec/design.md, "The world turned to the chart").
function makeProjection(view, w = W, h = H) {
  const p = northUp(view, w, h), b = view.bearing ?? 0;
  return b ? turned(p, b, w, h) : p;
}
// canvas px offsets (dx, dy) of a north-up drawing turned to `bearing`, and back
const turn = (bearing, dx, dy) => { const c = Math.cos(bearing * RAD), s = Math.sin(bearing * RAD); return [dx * c + dy * s, dy * c - dx * s]; };
const unturn = (bearing, dx, dy) => { const c = Math.cos(bearing * RAD), s = Math.sin(bearing * RAD); return [dx * c - dy * s, dy * c + dx * s]; };
function turned(p, bearing, w, h) {
  const fwd = ([x, y]) => { const [dx, dy] = turn(bearing, x - w / 2, y - h / 2); return [w / 2 + dx, h / 2 + dy]; };
  return {
    ...p, bearing,
    x: (lon, lat) => fwd(p.project(lon, lat))[0],
    y: (lat, lon) => fwd(p.project(lon, lat))[1],
    project: (lon, lat) => fwd(p.project(lon, lat)),
    toPx: (ll) => fwd(p.toPx(ll)),
    invert: (px, py) => { const [dx, dy] = unturn(bearing, px - w / 2, py - h / 2); return p.invert(w / 2 + dx, h / 2 + dy); },
  };
}
function northUp(view, w, h) {
  const P = projectionOf(view), k = kOf(view.zoom), lonCenter = view.lon;
  if (!P.cap) {
    const y0 = P.f(view.lat);
    // x(lon) and y(lat), for the cylindrical case
    const x = (lon) => w / 2 + fromCentre(lon - lonCenter) * RAD * k;
    const y = (lat) => h / 2 - (P.f(lat) - y0) * k;
    return {
      k, zoom: view.zoom, lonCenter, lat: view.lat, y0, x, y, seam: { centralMeridian: lonCenter }, rim: null,
      project: (lon, lat) => [x(lon), y(lat)],
      toPx: ([lon, lat]) => [x(lon), y(lat)],
      // a point past the map's top or bottom edge inverts to the edge's latitude
      invert: (px, py) => [lonCenter + (px - w / 2) / k / RAD, P.inv(Math.max(-P.max, Math.min(P.max, y0 - (py - h / 2) / k)))],
    };
  }
  const p1 = view.lat * RAD, sp1 = Math.sin(p1), cp1 = Math.cos(p1), cosCap = Math.cos(P.cap), rimR = P.r(P.cap);
  // the point's offset from the centre, in radians of longitude at the centre, east and north
  const offset = (lon, lat) => {
    const p = lat * RAD, dl = (lon - lonCenter) * RAD, cp = Math.cos(p), sp = Math.sin(p), cdl = Math.cos(dl);
    const cosc = sp1 * sp + cp1 * cp * cdl, sinc = Math.sqrt(Math.max(0, 1 - cosc * cosc));
    const m = sinc < 1e-12 ? 1 : P.r(Math.acos(Math.max(-1, Math.min(1, cosc)))) / sinc;
    return [cp * Math.sin(dl) * m, (cp1 * sp - sp1 * cp * cdl) * m];
  };
  const x = (lon, lat) => w / 2 + offset(lon, lat)[0] * k;
  const y = (lat, lon) => h / 2 - offset(lon, lat)[1] * k;
  const visible = (lon, lat) => {
    const p = lat * RAD;
    return sp1 * Math.sin(p) + cp1 * Math.cos(p) * Math.cos((lon - lonCenter) * RAD) > cosCap;
  };
  return {
    k, zoom: view.zoom, lonCenter, lat: view.lat, x, y, visible, seam: { centralMeridian: lonCenter, visible }, rim: rimR * k, cap: P.cap,
    project: (lon, lat) => { const [ox, oy] = offset(lon, lat); return [w / 2 + ox * k, h / 2 - oy * k]; },
    toPx: ([lon, lat]) => { const [ox, oy] = offset(lon, lat); return [w / 2 + ox * k, h / 2 - oy * k]; },
    // a point past the rim inverts to the rim
    invert: (px, py) => {
      const ox = (px - w / 2) / k, oy = (h / 2 - py) / k, d = Math.hypot(ox, oy);
      if (d < 1e-12) return [lonCenter, view.lat];
      const rho = Math.min(d, rimR), c = P.inv(rho), sc = Math.sin(c), cc = Math.cos(c);
      const lat = Math.asin(Math.max(-1, Math.min(1, cc * sp1 + (oy / d) * sc * cp1)));
      return [lonCenter + Math.atan2((ox / d) * sc, cp1 * cc - sp1 * (oy / d) * sc) / RAD, lat / RAD];
    },
  };
}

// The view that covers a lon/lat frame, centred on it.
function viewOfFrame(frame) {
  const y0 = (mercY(frame.latMin) + mercY(frame.latMax)) / 2;
  const k = Math.max(W / ((frame.lonMax - frame.lonMin) * RAD), H / (mercY(frame.latMax) - mercY(frame.latMin)));
  return { lon: (frame.lonMin + frame.lonMax) / 2, lat: mercLat(y0), zoom: Math.log2((k * 2 * Math.PI) / 512) };
}
// The view panned the least that puts [lon, lat] `pad` px or more inside `rect` (canvas px), or the view as it is.
function holdPoint(view, [lon, lat], pad, rect = { x0: 0, y0: 0, x1: W, y1: H }) {
  const [x, y] = makeProjection(view).project(lon, lat);
  const into = (v, lo, hi) => Math.max(0, lo + pad - v) - Math.max(0, v - (hi - pad));
  const dx = into(x, rect.x0, rect.x1), dy = into(y, rect.y0, rect.y1);
  return dx || dy ? panView(view, dx, dy) : view;
}

// Zoom within ZOOM, longitude wrapped, projection one of PROJECTIONS, and the centre kept far
// enough from the poles that the canvas stays on the map, or centred on the equator once the
// whole map is shorter than the canvas; an azimuthal centre goes anywhere short of the poles.
// `held`, a latitude the view already stands at, widens that limit to keep it: a view past the limit
// (a projection change at a far-out zoom, docs/spec/design.md "the map's projection changes under the
// sheet") stays where it is and may move back toward the map, never further out.
function clampView({ lon, lat, zoom, projection, bearing }, held = null) {
  zoom = Math.min(ZOOM.max, Math.max(ZOOM.min, zoom));
  projection = Object.hasOwn(PROJECTIONS, projection) ? projection : 'mercator';
  const P = PROJECTIONS[projection], b = wrapBearing(bearing), turnHeld = b ? { bearing: b } : {};
  if (P.cap) return { lon: wrapLon(lon), lat: Math.max(-POLE, Math.min(POLE, lat)), zoom, projection, ...turnHeld };
  const half = (Math.abs(Math.sin(b * RAD)) * W + Math.abs(Math.cos(b * RAD)) * H) / 2; // the canvas's reach north and south, turned
  const room = Math.max(0, P.max - half / kOf(zoom)), h = Number.isFinite(held) ? Math.max(-P.max, Math.min(P.max, P.f(Math.max(-POLE, Math.min(POLE, held))))) : 0;
  const lo = Math.min(-room, h), hi = Math.max(room, h), y = P.f(lat); // a latitude inside the limit is kept as it is, not round-tripped
  return { lon: wrapLon(lon), lat: y < lo ? P.inv(lo) : y > hi ? P.inv(hi) : lat, zoom, projection, ...turnHeld };
}
// a bearing in [0, 360), a hair from north read as north
const wrapBearing = (b) => { const d = ((Number(b) || 0) % 360 + 360) % 360; return d < 1e-6 || d > 360 - 1e-6 ? 0 : d; };

// The view moved so the map follows a drag of (dx, dy) canvas px. On an azimuthal projection the
// centre rolls along a great circle, a radian per k px; the move is read in the view centred on the
// way's midpoint, so that the reverse drag comes back to the same view (north-up bearings converge
// otherwise). A drag over a pole has no north-up answer, so it stops at the pole.
function panView(view, dx, dy) {
  [dx, dy] = unturn(view.bearing ?? 0, dx, dy); // the drag as the north-up drawing takes it
  const P = projectionOf(view), k = kOf(view.zoom);
  if (!P.cap) return clampView({ ...view, lon: view.lon - dx / k / RAD, lat: P.inv(P.f(view.lat) + dy / k) }, view.lat);
  const d = Math.min(Math.PI, Math.hypot(dx, dy) / k), az = Math.atan2(-dx, dy), c = [view.lon, view.lat];
  if (d < 1e-12) return clampView(view);
  let b = az, mid, err = Infinity;
  for (let i = 0; i < 24 && Math.abs(err) > 1e-13; i++) { // the bearing from the centre to the midpoint, from which the centre lies on az + 180
    mid = destination(c, b, d / 2);
    err = wrapAngle(az + Math.PI - bearing(mid, c));
    b += err;
  }
  const [lon, lat] = Math.abs(err) < 1e-9 ? destination(mid, az, d / 2) : destination(c, az, d);
  if (Math.abs(fromCentre(lon - view.lon)) > 90) return clampView({ ...view, lat: Math.sign(view.lat) * POLE }); // past the pole
  return clampView({ ...view, lon, lat });
}

// The view zoomed by `factor` about canvas point (px, py), which keeps its place on the map.
function zoomView(view, factor, px, py) {
  [px, py] = unturn(view.bearing ?? 0, px - W / 2, py - H / 2).map((d, i) => d + (i ? H : W) / 2); // the point as the north-up drawing takes it
  if (view.bearing) return clampView({ ...zoomView({ ...view, bearing: 0 }, factor, px, py), bearing: view.bearing });
  const P = projectionOf(view), k = kOf(view.zoom), ox = px - W / 2, oy = py - H / 2;
  const zoom = Math.min(ZOOM.max, Math.max(ZOOM.min, view.zoom + Math.log2(factor))), k2 = kOf(zoom);
  if (!P.cap) {
    const lon = view.lon + (ox / k - ox / k2) / RAD;
    return clampView({ ...view, lon, lat: P.inv(P.f(view.lat) - oy / k + oy / k2), zoom }, view.lat);
  }
  const proj = makeProjection(view), at = proj.invert(px, py);
  if (Math.hypot(ox, oy) / k >= P.r(P.cap)) return clampView({ ...view, zoom }); // off the map: about the centre
  // the centre that puts `at` back under (px, py): `at` lies c2 from it on the pointer's screen angle, a
  // spherical triangle with the pole solved for the centre's latitude (two roots; the one that lands
  // `at` nearest the pointer wins) and then its longitude
  const ang = Math.atan2(ox, -oy), rho2 = Math.hypot(ox, oy) / k2;
  if (rho2 >= P.r(P.cap)) return clampView({ ...view, zoom });
  const c2 = P.inv(rho2), sc2 = Math.sin(c2), cc2 = Math.cos(c2);
  const R = Math.hypot(cc2, sc2 * Math.cos(ang)), delta = Math.atan2(sc2 * Math.cos(ang), cc2);
  const sArg = Math.max(-1, Math.min(1, Math.sin(at[1] * RAD) / R));
  let c = [view.lon, view.lat], best = Infinity;
  for (const phi of [Math.asin(sArg) - delta, Math.PI - Math.asin(sArg) - delta]) {
    const lat = wrapAngle(phi);
    if (Math.abs(lat) > Math.PI / 2) continue; // a latitude past a pole is the other root
    const dl = Math.atan2(Math.sin(ang) * sc2 * Math.cos(lat), cc2 - Math.sin(lat) * Math.sin(at[1] * RAD));
    const cand = [at[0] - dl / RAD, lat / RAD];
    const [qx, qy] = makeProjection({ ...view, lon: cand[0], lat: cand[1], zoom }).project(...at);
    const e = Math.hypot(qx - px, qy - py);
    if (e < best) { best = e; c = cand; }
  }
  if (best > 1) return clampView({ ...view, zoom }); // no north-up centre keeps it there (it wants a pole): about the centre
  return clampView({ ...view, lon: c[0], lat: c[1], zoom });
}

// The lon/lat frame a projection paints on the canvas, widened by `margin` degrees (frame-box.mjs).
const frameOf = (proj, margin) => frameBox(proj, W, H, 0, margin);
// Whether a projection shows a point: all of them on a cylindrical one, the near side on an azimuthal.
const shows = (proj, lon, lat) => !proj.visible || proj.visible(lon, lat);
// At any of a longitude's 360-degree copies, so a frame may run past the antimeridian.
const SHIFTS = [-360, 0, 360];
const nearLL = (f, lon, lat) => lat > f.latMin && lat < f.latMax && SHIFTS.some((s) => lon + s > f.lonMin && lon + s < f.lonMax);
const meetsLL = (f, b) => b.y1 > f.latMin && b.y0 < f.latMax && SHIFTS.some((s) => b.x1 + s > f.lonMin && b.x0 + s < f.lonMax);

// Oriented boxes for overlap tests: centre, unit axis u, half-extents.
function obb(cx, cy, angle, hw, hh) {
  return { cx, cy, ux: Math.cos(angle), uy: Math.sin(angle), hw, hh };
}
function obbOverlap(a, b) {
  const axes = [[a.ux, a.uy], [-a.uy, a.ux], [b.ux, b.uy], [-b.uy, b.ux]];
  const dx = b.cx - a.cx, dy = b.cy - a.cy;
  for (const [ax, ay] of axes) {
    const ra = a.hw * Math.abs(a.ux * ax + a.uy * ay) + a.hh * Math.abs(-a.uy * ax + a.ux * ay);
    const rb = b.hw * Math.abs(b.ux * ax + b.uy * ay) + b.hh * Math.abs(-b.uy * ax + b.ux * ay);
    if (Math.abs(dx * ax + dy * ay) > ra + rb) return false;
  }
  return true;
}
const obbInside = (o, m = 4) => {
  const ex = o.hw * Math.abs(o.ux) + o.hh * Math.abs(o.uy), ey = o.hw * Math.abs(o.uy) + o.hh * Math.abs(o.ux);
  return o.cx - ex >= m && o.cx + ex <= W - m && o.cy - ey >= m && o.cy + ey <= H - m;
};
// The parchment patch under the scale bar, roughly: what mountains and relief keep clear of.
const SCALE_BAR_BOX = obb(300, H - 90, 0, 270, 70);
// The corners an ornament can stand in: top or bottom (t, b) then left or right (l, r). The cartouche and the
// scale bar each keep to one, wherever the coast runs; the defaults are here, the one place to change them.
const CORNERS = ['tl', 'tr', 'bl', 'br'];
const DEFAULT_CARTOUCHE_CORNER = 'tr', DEFAULT_SCALE_CORNER = 'bl';
const cornerOf = (c, dflt) => (CORNERS.includes(c) ? c : dflt);
// the scale bar's keep-clear box in a corner
// `lift` raises it clear of a cartouche in the same corner (scalePlace)
const scaleBox = (c, lift = 0) => obb(c[1] === 'l' ? 300 : W - 300, c[0] === 'b' ? H - 90 - lift : 90 + lift, 0, 270, 70);

// ---------------------------------------------------------------- data

// Where the site keeps a catalogue record's whole file: the catalogue's `data/<file>` under geo/
// (build-preview.mjs writes it there; render.mjs and the tests read it from the package's data/).
const sitePath = (p) => (p.startsWith('data/') ? `geo/${p.slice('data/'.length)}` : p);
const loadGeo = (id) => env.readJSON(sitePath(record(id).sources.find((s) => s.kind === 'file').url));

// coastlines' provider over this environment's files: one per environment, as it keeps the indexes and
// cells it has read. A view for it is the frame a scene paints and its scale at the centre, in metres
// per px of a 512 px web-mercator world, which the provider turns back into the scene's zoom.
let coastEnv = null, coastProvider = null;
const coast = () => (coastEnv === env ? coastProvider : (coastEnv = env, coastProvider = provider({ read: (p) => env.readJSON(sitePath(p)) })));
// The first page: FRAME at its zoom, moved the least that holds the Catalan Atlas rose, where its lines meet, a rose's
// width inside the canvas (docs/decisions.md, 2026-11-25).
const HOME_ROSE_PAD = ROSE_CAP.big * W;
const DEFAULT_VIEW = holdPoint(viewOfFrame(FRAME), [ATLAS_ROSE.lon, ATLAS_ROSE.lat], HOME_ROSE_PAD);
const WEB_MERCATOR_R = 6378137;
const coastView = (view, f = frameOf(makeProjection(view), 0)) => ({
  lat: view.lat, resolution: (2 * Math.PI * WEB_MERCATOR_R * Math.cos(view.lat * RAD)) / (512 * 2 ** view.zoom),
  lonMin: f.lonMin, lonMax: f.lonMax, latMin: f.latMin, latMax: f.latMax,
});
const WORLD_VIEW = { lat: 0, resolution: (2 * Math.PI * WEB_MERCATOR_R) / 512, lonMin: -180, lonMax: 180, latMin: -90, latMax: 90 }; // zoom 0
const collect = async (features) => { const out = []; for await (const f of features) out.push(f); return out; };

// The whole world, parsed once per data set, each shape with its lon/lat box; coast lines also
// split into short runs, which is what a frame drawn while dragging walks.
const worlds = new WeakMap();
async function loadWorld() {
  // the urban footprints (scripts/urban.mjs) are optional: a site without them draws every town as an icon;
  // so are the 50m urban areas, which wash the built-up ground of a town without a footprint
  const missing = (e) => { if (!/404|ENOENT|no urban/.test(String(e?.code ?? e?.message ?? e))) throw e; return null; };
  // the land and coast of the whole world, as the provider serves a world view: the 50m files
  // the island index (scripts/isles.mjs) is optional too: without it the islands 50m lacks go unmarked; so are
  // the remote islands 50m drops, drawn from Natural Earth 10m (scripts/isles.mjs isleLand) from ISLE_LAND_ZOOM on:
  // without them Pitcairn, Ducie and Oeno are marks, not land, until the 10m band
  const [landFeatures, coastFeatures, placesGeo, namesGeo, urban, urbanGeo, islesIndex, isleLand] = await Promise.all(
    [collect(coast().features(WORLD_VIEW, 'land')), collect(coast().features(WORLD_VIEW, 'coastline')), loadGeo('ne-50m-populated-places'), env.readJSON('geo/names-50m.json'),
      env.readJSON('geo/urban-10m.json').catch(missing), loadGeo('ne-50m-urban-areas').catch(missing),
      env.readJSON('geo/isles.json').catch(missing), env.readJSON('geo/isles-land.json').catch(missing)]);
  const landGeo = { type: 'FeatureCollection', features: landFeatures }, coastGeo = { type: 'FeatureCollection', features: coastFeatures };
  const worldKey = landFeatures[0] ?? landFeatures; // the provider's own Feature, the same object while it keeps the file
  let world = worlds.get(worldKey);
  if (world) return world;
  const extra = isleLand?.land ?? [];
  const land = [...geojsonPolygons(landGeo), ...extra].map((poly, i, all) => ({ poly: Object.assign(poly, { isl: islandInfo(poly) }), box: boxOf(poly[0]),
    ...(i >= all.length - extra.length && { isle: true }) }));
  const lines = [...geojsonRings(coastGeo).map((line) => ({ line })), ...extra.flat().map((line) => ({ line, isle: true }))]
    .map((l) => ({ ...l, box: boxOf(l.line) }));
  const runs = lines.flatMap(({ line, isle }) => coastRuns(line).map((run) => ({ run, box: boxOf(run), ...(isle && { isle }) })));
  const places = placesGeo.features
    .filter((f) => f.properties.SCALERANK <= 4)
    .map(({ properties: p, geometry: { coordinates: [lon, lat] } }) => {
      const rings = urban?.[urbanKey(p.NAME, lon, lat)];
      return { name: p.NAME, rank: p.SCALERANK, pop: p.POP_MAX, area: p.MAX_AREAKM, lon, lat, ...(rings && { urban: rings, ubox: boxOf(rings.flat()) }) };
    });
  // the lesser places, drawn close in as buildings (buildings.mjs)
  const lesser = placesGeo.features.filter((f) => f.properties.SCALERANK > 4 && f.properties.SCALERANK <= LESSER_RANK)
    .map(({ properties: p, geometry: { coordinates: [lon, lat] } }) => ({ name: p.NAME, rank: p.SCALERANK, pop: p.POP_MAX, lon, lat }));
  // seas at a point, countries along each stretch of their coast (scripts/names.mjs)
  const names = namesGeo.features.map(({ properties: p, geometry: g }) => {
    const pts = g.type === 'Point' ? [g.coordinates] : g.coordinates;
    return { text: p.name, at: g.coordinates, land: p.land, kind: p.kind, rank: p.rank, min: p.min, box: boxOf(pts) };
  });
  // the built-up areas washed under the towns: a town's own 10m footprint, the ground its city plan's lots
  // stand on, and the coarse 50m areas only where no footprint lies
  const footprints = places.filter((p) => p.urban).map((p) => ({ poly: p.urban, box: p.ubox }));
  const urbanAreas = [...footprints, ...(urbanGeo ? geojsonPolygons(urbanGeo).map((poly) => ({ poly, box: boxOf(poly[0]) }))
    .filter((u) => !footprints.some((t) => meets(t.box, u.box))) : [])];
  const isles = islesOf(islesIndex).map((i) => ({ ...i, box: { x0: i.lon, x1: i.lon, y0: i.lat, y1: i.lat } }));
  world = { land, lines, runs, places, lesser, names, urban: urbanAreas, isles };
  worlds.set(worldKey, world);
  return world;
}

// The detail world around a view: the land and coast of the band coastlines' provider draws it from,
// each piece boxed once, with the 50m places; the 50m world itself where the provider would draw the
// view from its whole file.
const detailPieces = new WeakMap(); // a piece's coordinates -> what the scene keeps of it
const piece = (key, make) => detailPieces.get(key) ?? detailPieces.set(key, make()).get(key);
const featurePolys = (f) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : []);
// A provider's `depth` layer (an ENC's, signalk/), sorted by class; null for a provider without one, as coastlines' is
async function depthLayer(g, cv) {
  try { const d = depthOf(await collect(g.features(cv, 'depth'))); return hasDepth(d) ? d : null; } catch { return null; }
}
async function loadDetail(coarse, view) {
  const g = coast(), cv = coastView(view);
  const band = record((await g.pending(cv, 'land')).band);
  if (!band?.grid) return coarse;
  const [landFeatures, coastFeatures] = await Promise.all([collect(g.features(cv, 'land')), collect(g.features(cv, 'coastline'))]);
  await whole(g, cv, 'land', 'coastline');
  const depth = STYLE.depth ? await depthLayer(g, cv) : null;
  // each piece carries its island's area and colour from the cut (a cell without them works one out from the piece)
  const land = landFeatures.flatMap((f) => featurePolys(f).map((poly) => piece(poly, () => ({
    poly: Object.assign(poly, { isl: f.properties?.km2 !== undefined ? { km2: f.properties.km2, hue: f.properties.hue } : islandInfo(poly) }), box: boxOf(poly[0]) }))));
  const coastPieces = coastFeatures.flatMap((f) => geojsonRings(f)).map((line) => piece(line, () => ({ line, box: boxOf(line), runs: coastRuns(line).map((run) => ({ run, box: boxOf(run) })) })));
  const f = frameOf(makeProjection(view), band.grid.marginDeg);
  return {
    land, lines: coastPieces.map(({ line, box }) => ({ line, box })), runs: coastPieces.flatMap((p) => p.runs),
    ...(depth && { depth }), places: coarse.places, lesser: coarse.lesser, names: coarse.names, urban: coarse.urban, isles: band.zoom.min < MARKS_END ? coarse.isles.filter((i) => nearLL(f, i.lon, i.lat)) : [], detail: { ...f, band: band.id }, // the lon/lat frame the loaded cells cover, and whose
  };
}

// Whether a moving view can be drawn from `world`: 50m always; a band's cells only while the
// provider would still choose that band for the view and it sits inside the frame they were loaded
// for, so a long drag or a zoom across a band edge shows the 50m coast rather than an empty sea or a
// coarser cell.
function covers(world, view) {
  if (!world.detail) return true;
  const d = world.detail, f = frameOf(makeProjection(view), 0);
  if (coast().bandFor(coastView(view, f), 'land') !== d.band) return false;
  return f.latMin >= d.latMin && f.latMax <= d.latMax && SHIFTS.some((s) => f.lonMin + s >= d.lonMin && f.lonMax + s <= d.lonMax);
}


// The islands a world's land lacks (scripts/isles.mjs), worked out once per world: an index record
// is drawn where no land polygon holds its centre, nor, for an atoll, an islet within its ring. An
// islet of the remote islands' outlines (`isle`) does not stand for its atoll: 10m holds a motu or two
// of a rim, and the ring says more.
// The GSHHG "h" band and those after it hold every island in the index, so a view drawn from them
// marks none (loadDetail).
const MARKS_END = record('gshhg-h-land').zoom.min;
// The remote islands' outlines are drawn from this zoom on, where Pitcairn is a couple of px across;
// before it the marks stand for them, at less cost than some two thousand outlines under a pixel each.
const ISLE_LAND_ZOOM = 5;
const drawnAt = (zoom) => (l) => !l.isle || zoom >= ISLE_LAND_ZOOM;
const lacking = [new WeakMap(), new WeakMap()]; // before ISLE_LAND_ZOOM, and from it
function islesLacking(world, zoom) {
  const outlined = zoom >= ISLE_LAND_ZOOM, cache = lacking[+outlined];
  if (!cache.has(world)) {
    const holds = (i) => world.land.some(({ poly, box, isle }) => !(isle && (i.atoll || !outlined)) && SHIFTS.some((s) => {
      const lon = i.lon + s;
      if (i.atoll && Math.hypot(((box.x0 + box.x1) / 2 - lon) * Math.cos(i.lat * RAD), (box.y0 + box.y1) / 2 - i.lat) * KM_DEG < i.km) return true;
      return lon > box.x0 && lon < box.x1 && i.lat > box.y0 && i.lat < box.y1 && insideRing(poly[0], lon, i.lat);
    }));
    cache.set(world, (world.isles ?? []).filter((i) => !holds(i)));
  }
  return cache.get(world);
}
const KM_DEG = 6371.0088 * RAD;
// Where `proj` draws an island mark: px centre and radius, its true size never under MARK_MIN px
// (a dot) or ATOLL_MIN px (a ring round its lagoon), or null when it is behind the horizon.
const MARK_MIN = 1.5, ATOLL_MIN = 2.5;
function markOf(proj, i) {
  if (!shows(proj, i.lon, i.lat)) return null;
  const [x, y] = proj.project(i.lon, i.lat), r = Math.hypot(...proj.project(i.lon, i.lat + i.km / KM_DEG).map((v, j) => v - [x, y][j]));
  return { x, y, r: Math.max(i.atoll ? ATOLL_MIN : MARK_MIN, r), atoll: i.atoll };
}

// What a view keeps of the world: the shapes with a point within MARGIN degrees of its frame.
function viewData(world, view) {
  const proj = makeProjection(view);
  const f = frameOf(proj, MARGIN);
  const near = ([lon, lat]) => nearLL(f, lon, lat);
  // or that holds the view's centre, so a view far inland keeps the land it sits on
  const centre = (l) => SHIFTS.some((s) => insideRing(l.poly[0], view.lon + s, view.lat));
  const drawn = drawnAt(view.zoom);
  const land = world.land.filter((l) => drawn(l) && meetsLL(f, l.box) && (l.poly.some((ring) => ring.some(near)) || centre(l))).map((l) => l.poly);
  const coastLL = world.lines.filter((l) => drawn(l) && meetsLL(f, l.box) && l.line.some(near)).map((l) => l.line); // [lon, lat] lines
  // px, for placement; a line is broken where it jumps the seam behind the view
  const coast = coastLL.flatMap((line) => {
    const out = [[]];
    for (const [lon, lat] of line) {
      const cur = out[out.length - 1];
      if (!shows(proj, lon, lat)) { if (cur.length) out.push([]); continue; }
      const p = proj.project(lon, lat), prev = cur[cur.length - 1];
      if (prev && Math.hypot(p[0] - prev[0], p[1] - prev[1]) > Math.PI * proj.k) out.push([p]); else cur.push(p);
    }
    return out.filter((l) => l.length > 1);
  });
  const shown = (p) => nearLL(f, p.lon, p.lat) && shows(proj, p.lon, p.lat);
  const places = world.places.filter(shown).map((p) => ({ ...p, xy: proj.project(p.lon, p.lat) }));
  const lesser = [...(view.zoom < POI_ZOOM ? [] : POIS.filter((p) => !world.places.some((q) => Math.hypot((q.lon - p.lon) * Math.cos(p.lat * RAD), q.lat - p.lat) < 0.3)).map((p) => ({ ...p, poi: true, rank: 0, pop: 0 }))),
    ...(view.zoom < DETAIL_ZOOM ? [] : world.lesser)].filter(shown).map((p) => ({ ...p, xy: proj.project(p.lon, p.lat) }));
  // names worth showing at this zoom (Natural Earth's min_label), most important first
  const names = world.names.filter((n) => n.min <= view.zoom + 1 && meetsLL(f, n.box))
    .sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'sea' ? -1 : 1) || a.rank - b.rank);
  const urban = world.urban.filter((u) => meetsLL(f, u.box)).map((u) => u.poly);
  const isles = islesLacking(world, view.zoom).filter((i) => nearLL(f, i.lon, i.lat));
  return { proj, land, coastLL, coast, places, lesser, names, urban, isles };
}

// Two packs draw the same designs two ways: `vivid` as vectors, `scanned` as crops of the scans.
// A third, `debry`, is one hand-coloured plate's own ships, monster, trees and villages; a fourth,
// `kitab`, the rose of a Kitab-ı Bahriye folio. A sprite's `style` names its design family; a scene
// picks a rendering, then a style for each kind.
const PACK_NAMES = ['vivid', 'scanned', 'debry', 'kitab'];
async function readManifests(environment = env) {
  const ms = await Promise.all(PACK_NAMES.map((n) => environment.readJSON(`packs/${n}/pack.json`)));
  return Object.fromEntries(PACK_NAMES.map((n, i) => [n, ms[i]]));
}

// The sprites of one kind and style a rendering draws: its own pack's, else the other pack's, so a
// design drawn only one way still shows; `plain` draws no pictures.
function spritesOf(manifests, rendering, kind, style) {
  if (rendering === 'plain') return [];
  for (const name of rendering === 'scanned' ? ['scanned', 'vivid'] : ['vivid', 'scanned']) {
    const m = manifests[name], found = m.sprites.filter((s) => s.kind === kind && s.style === style);
    if (found.length) return found.map((s) => ({ ...s, pack: name, colour: m.colour ?? 'source' }));
  }
  return [];
}

// What a scene draws, chosen from the manifests before any picture is fetched. A style no pack has
// falls back to the default family; ships follow the monster style, or the default family's ships.
// Empty roses or no cartouche mean the shapes drawn in code (PLAIN); no town sprites, the tower.
// Mountains have one family so far, `catalan`; they are fetched only when the kind is shown.
function chooseSprites(manifests, { rendering = 'vivid', rose = 'aguiar', monster = 'carta-marina', town = 'tower' } = {}) {
  const pick = (kind, style, fallback) => {
    const found = spritesOf(manifests, rendering, kind, style);
    return found.length || !fallback ? found : spritesOf(manifests, rendering, kind, fallback);
  };
  return {
    roses: pick('rose', rose, 'aguiar'),
    cartouche: pick('cartouche', 'dewit')[0] ?? null, // the cartouche follows the rendering
    monsters: pick('monster', monster, 'carta-marina'),
    ships: pick('ship', monster, 'carta-marina'),
    towns: town === 'tower' ? [] : pick('town', town),
    mountains: pick('mountain', 'catalan'),
    tower: town === 'tower' || !pick('town', town).length,
    towers: ['tower'],
  };
}

// The share of a big rose's width that the best clear sea must reach, or the roses may stand on open land.
const LAND_ROSE = 0.25, LAND_ROSE_TOWN = 60; // and how far, px, a rose on land keeps from a place
const POI_ROOM = 90; // px a rose or a beast keeps clear of a point of interest
const TOWER_H = 16.5; // a tower's own height, in its drawing units, foot at y = 0

// The towers drawn in code, for the smallest towns: each a list of layers in SVG path data (absolute
// M L H V Q Z only), painted in order, `p` filled with parchment, `r` with the wind red, `k` with
// ink, `s` stroked only; every layer but `k` is stroked in ink. `w` is the half-width, for the icon's
// box. The same layers draw the page's picker glyphs (towerGlyph). The pennant (`f`) is red for a
// chief town, ink otherwise.
const TOWERS = [
  // square, three merlons, an arched door, a pennant
  { id: 'tower', w: 5, layers: [
    ['p', 'M-4 0V-9H-5V-12H-3V-10.5H-1V-12H1V-10.5H3V-12H5V-9H4V0Z'],
    ['s', 'M-1.5 0V-3Q-1.5 -4.5 0 -4.5Q1.5 -4.5 1.5 -3V0M0 -12V-16.5'],
    ['f', 'M0 -16.5L4.5 -15.2L0 -14Z'],
  ] },
  // a round drum under a hat band and a red cone, a slit window
  { id: 'tower-round', w: 4.4, layers: [
    ['p', 'M-3.5 0.4Q0 1.3 3.5 0.4V-9.4H-3.5Z'],
    ['p', 'M-4.2 -9.4H4.2V-10.6H-4.2Z'],
    ['r', 'M-4.2 -10.6L0 -16.5L4.2 -10.6Z'],
    ['s', 'M-1.2 0.7V-1.6Q-1.2 -2.8 0 -2.8Q1.2 -2.8 1.2 -1.6V0.7M0 -5V-7.2'],
  ] },
  // a gate between two towers under red cones, a pennant on the left
  { id: 'tower-gate', w: 8, layers: [
    ['p', 'M-4 0V-6.6H-2.9V-5.6H-1.6V-6.6H-0.5V-5.6H0.5V-6.6H1.6V-5.6H2.9V-6.6H4V0Z'],
    ['k', 'M-2 0V-2.6Q-2 -4.4 0 -4.4Q2 -4.4 2 -2.6V0Z'],
    ['p', 'M-8 0V-10H-4V0Z'], ['p', 'M4 0V-10H8V0Z'],
    ['r', 'M-8.6 -10L-6 -14.4L-3.4 -10Z'], ['r', 'M3.4 -10L6 -14.4L8.6 -10Z'],
    ['s', 'M-6 -5V-7M6 -5V-7M-6 -14.4V-16.5'],
    ['f', 'M-6 -16.5L-2.6 -15.5L-6 -14.6Z'],
  ] },
  // a church: the nave under a red roof, a belfry and its needle spire
  { id: 'tower-spire', w: 6.8, layers: [
    ['p', 'M-6.4 0V-6H1V0Z'],
    ['r', 'M-6.8 -6L-5.2 -8.8H1V-6Z'],
    ['p', 'M1 0V-10.2H5.2V0Z'],
    ['r', 'M0.6 -10.2L3.1 -16.5L5.6 -10.2Z'],
    ['s', 'M-4.6 -1.2V-3.6M-2.4 -1.2V-3.6M2.3 -6.2V-7.8Q3.1 -8.8 3.9 -7.8V-6.2M2.4 0V-2Q3.1 -3 3.8 -2V0'],
  ] },
  // a square keep, a drum and a red dome under a finial, Levantine
  { id: 'tower-dome', w: 4.8, layers: [
    ['p', 'M-4.4 0V-8H4.4V0Z'],
    ['p', 'M-4.8 -8H4.8V-8.9H-4.8Z'],
    ['p', 'M-3 -8.9V-10.4H3V-8.9Z'],
    ['r', 'M-3.5 -10.4Q-3.5 -14.6 0 -15.2Q3.5 -14.6 3.5 -10.4Z'],
    ['s', 'M0 -15.2V-16.5M-1.3 0V-2.4Q-1.3 -3.6 0 -3.6Q1.3 -3.6 1.3 -2.4V0M-2.6 -5V-6.4M2.6 -5V-6.4'],
  ] },
  ...BUILDINGS, // the Carta Marina's house, church, castle, round tower and tent (buildings.mjs)
];
const TOWER_BY_ID = new Map([...TOWERS, RUIN].map((t) => [t.id, t]));

// Sprites by key, `<pack>/<id>`, since ids repeat across packs (scanned/serpent-a, vivid/serpent-a).
// The shapes drawn in code are the pseudo-pack `plain`: its rose set, its cartouche frame, the tower.
const PLAIN_SPRITES = [
  { id: 'rose', kind: 'rose', style: 'plain' },
  { id: 'cartouche', kind: 'cartouche', style: 'plain' },
  ...TOWERS.map((t) => ({ id: t.id, kind: 'town', style: t.style ?? 'tower' })),
].map((s) => ({ ...s, key: `plain/${s.id}`, pack: 'plain', file: null }));
// A land figure is drawn only where a chart's set lists it, so one cut but on no set is neither offered, chosen nor fetched: a chip that changes nothing is not shown.
const LISTED_FIGURES = new Set(CURATED.flatMap((c) => (c.ornaments ?? []).filter((f) => f.kind === 'figure' && f.sprite).map((f) => f.sprite)));
const spriteList = (manifests) => [
  ...PACK_NAMES.flatMap((pack) => manifests[pack].sprites.filter((s) => s.kind !== 'figure' || LISTED_FIGURES.has(s.id)).map((s) => ({ ...s, key: `${pack}/${s.id}`, pack, colour: manifests[pack].colour ?? 'source' }))),
  ...PLAIN_SPRITES,
];

// Every sprite a page can offer, each { key, pack, id, kind, style, file, ... }: only the manifests are read.
async function listSprites(environment) {
  return spriteList(await readManifests(environment));
}

// The selection a scene draws when given none, by rule so sprites added to a pack join their family:
// the vivid Aguiar roses and cartouche, the monsters of the scanned Carta Marina, Paré and Catalan families and
// the drawn heraldic one, every ship, every town (the towers and the Carta Marina's buildings included),
// every rose and every mountain. A decoration added to the packs is on unless the rule says otherwise.
const DEFAULT_RULES = [
  (s) => s.kind === 'rose',
  (s) => s.pack === 'vivid' && s.kind === 'cartouche',
  (s) => s.kind === 'monster' && ((s.pack === 'scanned' && ['carta-marina', 'pare', 'catalan'].includes(s.style)) || s.pack === 'debry' || (s.pack === 'vivid' && s.style === 'heraldic')),
  (s) => s.kind === 'ship',
  (s) => s.kind === 'town',
  (s) => s.kind === 'mountain',
  (s) => s.kind === 'figure', // a chart's own land figures, drawn only on that chart's sheet (Dulcert's)
];
function defaultSprites(list) {
  const keys = list.filter((s) => DEFAULT_RULES.some((rule) => rule(s))).map((s) => s.key);
  const cartouche = keys.find((k) => list.find((s) => s.key === k).kind === 'cartouche');
  return keys.filter((k) => list.find((s) => s.key === k).kind !== 'cartouche' || k === cartouche); // one cartouche
}

// What a selection of keys draws, in chooseSprites's shape; unknown keys are ignored. `towers` are
// the ids of the towers drawn in code it takes, `tower` whether it takes any.
// The first selected cartouche is the one; plain/rose and plain/cartouche are the PLAIN shapes.
function selectSprites(manifests, keys) {
  const want = new Set(keys), chosen = spriteList(manifests).filter((s) => want.has(s.key));
  const of = (kind) => chosen.filter((s) => s.kind === kind).flatMap((s) => (s.pack !== 'plain' ? [s] : kind === 'rose' ? PLAIN.filter((p) => p.kind === 'rose') : []));
  return {
    roses: of('rose'),
    cartouche: chosen.find((s) => s.kind === 'cartouche' && s.pack !== 'plain') ?? (want.has('plain/cartouche') ? PLAIN.find((s) => s.kind === 'cartouche') : null),
    monsters: of('monster'), ships: of('ship'), towns: of('town'), mountains: of('mountain'), figures: of('figure'),
    tower: TOWERS.some((t) => want.has(`plain/${t.id}`)),
    towers: TOWERS.filter((t) => want.has(`plain/${t.id}`)).map((t) => t.id),
  };
}

// The styles the packs offer, for a page's settings: only the manifests are read.
async function listStyles(environment) {
  const ms = Object.values(await readManifests(environment));
  const of = (...kinds) => [...new Set(ms.flatMap((m) => m.sprites.filter((s) => kinds.includes(s.kind)).map((s) => s.style)))];
  return { rose: of('rose'), monster: of('monster', 'ship'), town: ['tower', ...of('town')] };
}

// A chosen sprite with its picture: a source-colour pack is drawn as scanned; an ink pack is filled
// with the ink of the day.
async function withImage(s) {
  if (s.plain) return s; // drawn in code: no picture
  const img = await env.loadImage(`packs/${s.pack}/${s.file}`);
  return normalized({ ...s, img, tinted: s.colour === 'source' ? img : tintOf(img, STYLE.ink) });
}

// Sizes within a kind are set by the ink, not by the file or the manifest, so drawings cut from
// different charts with different margins and detail stand together. A sprite's footprint is the
// geometric mean of its inked box's sides; a monster or ship is drawn so its footprint is its kind's
// (FOOTPRINT), its long side at most LONG_SIDE of that; a town stands so its footprint at size 1 is
// FOOTPRINT.town, and keeps `grandeur`, the footprint its manifest's `heightPx` gave it, to rank it
// against its family-mates (townVariant).
const FOOTPRINT = { monster: 140, ship: 76, town: 40 };
const LONG_SIDE = 1.5;
function normalized(s) {
  const target = FOOTPRINT[s.kind];
  if (!target) return s;
  const [iw, ih] = inkBox(s.tinted), f = Math.sqrt(iw * ih), { width: W0, height: H0 } = s.img;
  if (s.kind === 'town') return { ...s, heightPx: (target * H0) / f, grandeur: ((s.heightPx ?? TOWN_H) * f) / H0 };
  return { ...s, sizePx: Math.min((target * W0) / f, (LONG_SIDE * target * W0) / Math.max(iw, ih)) };
}

// The inked box of a picture, its sides in the picture's own px: where it darkens the sheet by
// more than 0.3 (alpha times darkness), so a scan's pale wash does not count; drawn at most 256 px a side.
const inkBoxes = new WeakMap(); // by picture: a picture is loaded once and measured once
function inkBox(img) {
  if (!inkBoxes.has(img)) inkBoxes.set(img, measureInk(img));
  return inkBoxes.get(img);
}
function measureInk(img) {
  const k = Math.min(1, 256 / Math.max(img.width, img.height)), w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k));
  const g = createCanvas(w, h).getContext('2d');
  g.drawImage(img, 0, 0, w, h);
  const a = g.getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (dark(a, (y * w + x) * 4) > 0.3) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? [img.width, img.height] : [(x1 - x0 + 1) / k, (y1 - y0 + 1) / k];
}
const dark = (a, i) => (a[i + 3] / 255) * (1 - (0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2]) / 255);

// An ink mask filled with the pack ink, alpha kept: ready to composite with `multiply`. A picture keeps its last
// tint, so a stop in the same ink draws the sprites tinted at the one before.
const tints = new WeakMap();
function tintOf(img, ink) {
  if (tints.get(img)?.ink !== ink) tints.set(img, { ink, tinted: tint(img, ink) });
  return tints.get(img).tinted;
}
function tint(img, ink) {
  const c = createCanvas(img.width, img.height);
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = ink;
  g.fillRect(0, 0, img.width, img.height);
  return c;
}

// ---------------------------------------------------------------- clearance field

const traceLand = (g, data, polys = data.land) => trace(g, polys, data.proj.toPx, { ...data.proj.seam });
// The canvas outside an azimuthal projection's rim, as a path (even-odd); nothing on a cylindrical one.
function beyondRim(g, proj) {
  g.beginPath();
  if (!proj.rim) return;
  g.rect(-W, -H, 3 * W, 3 * H);
  g.arc(W / 2, H / 2, proj.rim, 0, 2 * Math.PI);
}

// Chamfer distance (1, sqrt2), in px, from every cell of a cols x rows grid of CELL px to the
// nearest cell where `seed(i)` holds.
function chamfer(cols, rows, seed) {
  const INF = 1e9, d = new Float32Array(cols * rows);
  for (let i = 0; i < cols * rows; i++) d[i] = seed(i) ? 0 : INF;
  const D = Math.SQRT2;
  const relax = (i, j, w) => { if (d[j] + w < d[i]) d[i] = d[j] + w; };
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = y * cols + x;
    if (x > 0) relax(i, i - 1, 1);
    if (y > 0) { relax(i, i - cols, 1); if (x > 0) relax(i, i - cols - 1, D); if (x < cols - 1) relax(i, i - cols + 1, D); }
  }
  for (let y = rows - 1; y >= 0; y--) for (let x = cols - 1; x >= 0; x--) {
    const i = y * cols + x;
    if (x < cols - 1) relax(i, i + 1, 1);
    if (y < rows - 1) { relax(i, i + cols, 1); if (x < cols - 1) relax(i, i + cols + 1, D); if (x > 0) relax(i, i + cols - 1, D); }
  }
  for (let i = 0; i < d.length; i++) d[i] *= CELL;
  return d;
}

// Px from every point of the canvas to the nearest of `polys` (lon/lat, each filled even-odd), 0
// inside one, at CELL px as the clearance field is.
function distanceTo(data, polys) {
  const cols = Math.ceil(W / CELL), rows = Math.ceil(H / CELL);
  const g = createCanvas(cols, rows).getContext('2d');
  g.scale(1 / CELL, 1 / CELL);
  for (const poly of polys) fill(g, [poly], data.proj.toPx, { color: '#000', ...data.proj.seam });
  const px = g.getImageData(0, 0, cols, rows).data;
  const d = chamfer(cols, rows, (i) => px[i * 4 + 3] > 40);
  return (x, y) => d[Math.min(rows - 1, Math.max(0, Math.floor(y / CELL))) * cols + Math.min(cols - 1, Math.max(0, Math.floor(x / CELL)))];
}

// The island marks as circles, each MARK_CLEAR px wider than drawn and at least `min` px in radius.
const MARK_CLEAR = 4;
function traceMarks(g, data, min) {
  g.beginPath();
  for (const i of data.isles ?? []) {
    const m = markOf(data.proj, i);
    if (m) { const r = Math.max(min, m.r + MARK_CLEAR); g.moveTo(m.x + r, m.y); g.arc(m.x, m.y, r, 0, 2 * Math.PI); }
  }
}

// Land rasterised at CELL px, the island marks with it; chamfer distance (1, sqrt2) from every sea cell to land, in px.
// Outside the cells a caller charts (`coverage`, [[w, s, e, n], ...]: an ENC's, signalk/), the sea is not charted
// water, whatever coarser world is drawn there, so nothing may stand at sea there: it counts as land in the
// clearance field, painted onto `g` (in canvas px)
function uncharted(g, data) {
  if (!data.coverage?.length) return;
  const m = createCanvas(Math.ceil(W / 4), Math.ceil(H / 4)), mg = m.getContext('2d');
  mg.scale(1 / 4, 1 / 4);
  mg.fillStyle = '#000'; mg.fillRect(0, 0, W, H);
  mg.globalCompositeOperation = 'destination-out';
  const N = 16, edge = (a, b, t) => a + (b - a) * t;
  for (const [w, s, e, n] of data.coverage) {
    const ring = [[w, s, e, s], [e, s, e, n], [e, n, w, n], [w, n, w, s]].flatMap(([x0, y0, x1, y1]) => Array.from({ length: N }, (_, i) => data.proj.project(edge(x0, x1, i / N), edge(y0, y1, i / N))));
    mg.beginPath(); ring.forEach(([x, y], i) => (i ? mg.lineTo(x, y) : mg.moveTo(x, y))); mg.closePath(); mg.fill();
  }
  g.drawImage(m, 0, 0, W, H);
}
function clearanceField(data) {
  const cols = Math.ceil(W / CELL), rows = Math.ceil(H / CELL);
  const c = createCanvas(cols, rows);
  const g = c.getContext('2d');
  g.scale(1 / CELL, 1 / CELL);
  g.fillStyle = '#000';
  traceLand(g, data);
  g.fill('evenodd');
  beyondRim(g, data.proj); g.fill('evenodd');
  g.strokeStyle = '#000';
  g.lineWidth = CELL; // keeps islands smaller than a cell
  for (const line of data.coast) { g.beginPath(); line.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
  traceMarks(g, data, CELL * 0.6); g.fill(); // an island mark is land too, kept like an island smaller than a cell
  uncharted(g, data);
  const px = g.getImageData(0, 0, cols, rows).data;

  const d = chamfer(cols, rows, (i) => px[i * 4 + 3] > 40);
  // px from each land cell to the sea; past an azimuthal rim, which counts as land above so nothing
  // stands at sea there, is no ground to stand on either, so it counts as sea here
  const rim = data.proj.rim, beyond = (i) => rim && Math.hypot(((i % cols) + 0.5) * CELL - W / 2, (Math.floor(i / cols) + 0.5) * CELL - H / 2) > rim;
  const inland = chamfer(cols, rows, (i) => px[i * 4 + 3] <= 40 || beyond(i));

  const cellAt = (x, y) => Math.min(cols - 1, Math.max(0, Math.floor(y / CELL))) * cols + Math.min(cols - 1, Math.max(0, Math.floor(x / CELL)));
  const at = (x, y) => d[cellAt(x, y)];
  const depth = (x, y) => inland[cellAt(x, y)];
  const cells = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) cells.push({ x: (x + 0.5) * CELL, y: (y + 0.5) * CELL, land: d[y * cols + x] });
  // gradient points away from land; the coast tangent is its perpendicular
  const grad = (x, y) => [at(x + CELL, y) - at(x - CELL, y), at(x, y + CELL) - at(x, y - CELL)];

  // exact land at FINE px, for landward tests and sprite footprints
  const FINE = 4, fc = Math.ceil(W / FINE), fr = Math.ceil(H / FINE);
  const f = createCanvas(fc, fr), fg = f.getContext('2d');
  fg.scale(1 / FINE, 1 / FINE);
  traceLand(fg, data);
  fg.fill('evenodd');
  beyondRim(fg, data.proj); fg.fill('evenodd');
  traceMarks(fg, data, 0); fg.fill();
  uncharted(fg, data);
  const fpx = fg.getImageData(0, 0, fc, fr).data;
  const isLand = (x, y) => {
    const cx = Math.floor(x / FINE), cy = Math.floor(y / FINE);
    return cx >= 0 && cy >= 0 && cx < fc && cy < fr && fpx[(cy * fc + cx) * 4 + 3] > 127;
  };
  // does an ellipse inscribed in a w x h box touch land or leave the frame?
  const footprintBlocked = (x, y, w, h) => {
    const rx = w * 0.46, ry = h * 0.46;
    if (x - rx < 0 || y - ry < 0 || x + rx > W || y + ry > H) return true;
    for (let dy = -ry; dy <= ry; dy += 5) for (let dx = -rx; dx <= rx; dx += 5) {
      if ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) <= 1 && isLand(x + dx, y + dy)) return true;
    }
    return false;
  };
  return { at, depth, cells, grad, isLand, footprintBlocked };
}

// ---------------------------------------------------------------- placement

// How names are lettered, the same when placed and when drawn so both lay them out alike: a
// coast is lettered along its stretch inside the canvas.
const letterOptions = (data) => ({
  fonts: STYLE.fonts, ...data.proj.seam,
  visible: (lon, lat) => { if (!shows(data.proj, lon, lat)) return false; const x = data.proj.x(lon, lat), y = data.proj.y(lat, lon); return x >= 0 && x <= W && y >= 0 && y <= H; },
});

// World-view lettering, hand-set: [Latin, English, lon, lat]. Zoom levels are whole: continents are
// spaced capitals below zoom 5.5, regions italic below zoom 7. A set of region names is a list of
// { name, reading, lon, lat, zoom }: `name` lettered under the Latin chip (the set's own spelling), `reading`
// under English, `zoom` an optional band [from, to) inside the Regions slider's end. Today's set is REGIONS; a
// period's is one file, data/names/<id>.json (docs/period-names/README.md), read when it is chosen.
const CONTINENTS = [
  ['EVROPA', 'EUROPE', 14, 50], ['AFRICA', 'AFRICA', 20, 7], ['ASIA', 'ASIA', 90, 48],
  ['AMERICA SEPTENTRIONALIS', 'NORTH AMERICA', -100, 45], ['AMERICA MERIDIONALIS', 'SOUTH AMERICA', -60, -12],
  ['TERRA AVSTRALIS', 'AUSTRALIA', 134, -25],
];
const REGIONS = [
  ['Hispania', 'Iberia', -3.5, 40], ['Gallia', 'Gaul', 2.5, 46.2], ['Germania', 'Germany', 10, 51],
  ['Italia', 'Italy', 12.2, 43], ['Grecia', 'Greece', 22, 39.6], ['Natolia', 'Anatolia', 33, 39],
  ['Syria', 'Syria', 38, 35], ['Egiptus', 'Egypt', 29.5, 27], ['Libya', 'Libya', 17, 29],
  ['Barbaria', 'Maghreb', 4, 31], ['Arabia', 'Arabia', 44, 24], ['Thracia', 'Thrace', 26, 42.3],
].map(([name, reading, lon, lat]) => ({ name, reading, lon, lat }));
// The sets of region names a scene can letter: 'today' is REGIONS, any other is data/names/<id>.json.
export const REGION_SETS = ['today', 'catalan-1375'];
// The drawer's chip samples, a name of each set in each language (`latin` the set's own spelling, `english` its reading);
// test/region-sets.test.mjs holds each one to a region its set letters.
export const REGION_SAMPLES = { today: { latin: 'Hispania', english: 'Iberia' }, 'catalan-1375': { latin: 'Melly', english: 'Mali Empire' } };
export const regionsOfToday = () => REGIONS;
const regionSets = new WeakMap(); // environment -> id -> the promise of its names, read once
function regionNamesOf(id, environment) {
  if (!REGION_SETS.includes(id) || id === 'today') return REGIONS;
  if (!regionSets.has(environment)) regionSets.set(environment, new Map());
  const sets = regionSets.get(environment);
  // a set the site lacks letters today's names, so a missing file never stops the map; the failure is said and
  // forgotten, so the next draw tries the file again rather than keep today's names for the session
  if (!sets.has(id)) {
    sets.set(id, environment.readJSON(`data/names/${id}.json`).then((d) => d.names).catch((e) => {
      sets.delete(id);
      console.warn(`region names ${id}: ${e?.message ?? e}; lettering today's names`);
      return REGIONS;
    }));
  }
  return sets.get(id);
}
// The combination lettering of a period's region names: sizes in px (the plain lettering is 22, the capitals of the
// rubric candidate 30), the reading's size, its letter spacing and the gap between it and the name.
const REGION_LETTERING = { realm: 26, kingdom: 21, sub: 10, subSpacing: 1.6, gap: 1 };
// The tile a click on a lettered region opens: the atlas's legend where it has one, else a placeholder; always the reading
// and the sheet the realm is on, and our note where there is one.
const regionTile = (r) => ({
  title: `${r.name} · ${r.reading}`,
  date: r.sheet ? `Catalan Atlas, sheet ${r.sheet}` : 'Catalan Atlas',
  // a realm the atlas gives no legend reads our note in its place; the placeholder is for one with neither
  text: r.legend ? `The atlas's legend: \u201c${r.legend}\u201d` : r.note ?? `The atlas letters ${r.name}, which we read as ${r.reading}. Its own words for this realm are not yet written up.`,
  about: r.legend ? r.note : undefined,
});
export const CONTINENT_ZOOM_END = 6; // the page's Continents slider default is this too (public/page.js DEFAULTS), so a page with no settings and a headless render draw the same names
const REGION_ZOOM_END = 7; // continents: zoom < CONTINENT_ZOOM_END, regions overlap them to there; regions: zoom < REGION_ZOOM_END (they meet a continent's box and make way)

// The continent and region names to letter, each with the box it reserves: measured with the font and
// spacing they are drawn in, so later names and towns make way. A name off the canvas or meeting an
// earlier box is dropped. `continents` is 'latin', 'english' or false; `regions` 'latin', 'english' or 'off'.
function placeWorldNames(data, ctx, boxes, { continents, regions, regionNames = REGIONS, regionStyle = 'plain', continentsEnd = CONTINENT_ZOOM_END, regionsEnd = REGION_ZOOM_END }) {
  const z = data.proj.zoom, out = [];
  const lang = regions === 'latin' ? 0 : 1;
  const put = (text, lon, lat, size, spacing, italic, under = null) => {
    if (!shows(data.proj, lon, lat)) return;
    const [x, y] = data.proj.project(lon, lat);
    ctx.font = `${italic ? 'italic ' : ''}${size}px "${STYLE.font}"`;
    ctx.letterSpacing = `${spacing}px`;
    const w = ctx.measureText(text).width;
    ctx.letterSpacing = '0px'; // left set, every later name would measure too wide
    // a name whose anchor is in frame but whose letters run past the edge slides in; one whose anchor is out stays out
    // a reading under the name makes the box taller, and the name sits in its upper part
    let sw = 0;
    if (under?.sub) { ctx.font = `${under.subSize}px "${STYLE.font}"`; ctx.letterSpacing = `${REGION_LETTERING.subSpacing}px`; sw = ctx.measureText(under.sub).width; ctx.letterSpacing = '0px'; }
    const lift = under?.sub ? (under.subSize + under.gap) / 2 : 0;
    const hw = Math.max(w, sw) / 2, hh = size * 0.5 + lift, m = 4;
    if (x < m || x > W - m || y < m || y > H - m || 2 * hw > W - 2 * m) return;
    const box = obb(Math.min(W - m - hw, Math.max(m + hw, x)), Math.min(H - m - hh, Math.max(m + hh, y)), 0, hw, hh);
    if (boxes.some((b) => obbOverlap(b, box))) return;
    boxes.push(box);
    const rec = { text, x: box.cx, y: box.cy - lift, size, spacing, italic, r: Math.max(box.hw, box.hh) + 2, box };
    if (under?.sub) Object.assign(rec, { sub: under.sub, subSize: under.subSize, subDy: size * 0.5 + under.gap + under.subSize * 0.5 });
    out.push(rec);
    return rec;
  };
  if (continents && z < continentsEnd) {
    for (const c of CONTINENTS) { const text = c[continents === 'latin' ? 0 : 1], size = text.length > 12 ? 22 : 30; put(text, c[2], c[3], size, size * 0.6, false); }
  }
  if (regions !== 'off' && z < regionsEnd) {
    // 'combination' (a period's names only): the atlas's italic spelling, in its alternating red and blue, a realm
    // larger than a kingdom and both between the plain lettering's size and the rubric capitals', a small English
    // reading under the spelling, and a tile with the region's text on a click (REGION_LETTERING)
    const rubric = regionStyle === 'combination' && regionNames !== REGIONS;
    for (const [i, r] of regionNames.entries()) {
      const [from = -Infinity, to = Infinity] = r.zoom ?? [];
      if (z < from || z >= to) continue;
      if (!rubric) { put(lang === 0 ? r.name : r.reading, r.lon, r.lat, 22, 1, true); continue; }
      const { realm, kingdom, sub: subSize, gap } = REGION_LETTERING, size = from === 0 ? realm : kingdom;
      const placed = put(lang === 0 ? r.name : r.reading, r.lon, r.lat, size, 0.8, true, lang === 0 ? { sub: r.reading.toUpperCase(), subSize, gap } : { gap: 0 });
      if (placed) Object.assign(placed, { color: i % 2 ? STYLE.rubricBlue : STYLE.windRed, tile: regionTile(r) });
    }
  }
  return out;
}

// A country's stretch of coast cut into chunks at fixed points along it (every N points from the
// stretch's start, N a power of two taken from the window's width in degrees), so the chunk a name is
// lettered on belongs to the world, not to the window: a drag keeps the name where it stood. The
// stretches are evenly spaced points (scripts/names.mjs); a chunk shares its end point with the next.
function coastChunks(n, proj, boxOf) {
  const pts = n.at, widthDeg = (W * 180) / (Math.PI * proj.k);
  const step = Math.max(8, 2 ** Math.round(Math.log2(widthDeg / 0.5)));
  // only a chunk wholly in the window is lettered: the name sits on the middle of what shows of a
  // chunk, so one cut by the edge would slide with it
  const inside = (at) => at.every(([lon, lat]) => { if (!shows(proj, lon, lat)) return false; const [x, y] = proj.project(lon, lat); return x >= 0 && x <= W && y >= 0 && y <= H; });
  if (pts.length <= step * 1.5) return inside(pts) ? [n] : [];
  const out = [];
  for (let i = 0; i < pts.length - 2; i += step) {
    const at = pts.slice(i, Math.min(pts.length, i + step + 1));
    if (at.length >= 3 && inside(at)) out.push({ ...n, at, box: boxOf(at) });
  }
  return out;
}

// The name a view is about, for an automatic cartouche title. Of the seas, countries, towns and
// hand-set continents and regions the scene letters (a town only where its name is lettered), the
// highest score wins. Each kind of name is the subject at a zoom (a sea or a country from Natural
// Earth's min_label, a town from its scalerank), and scores less the farther the view is from it.
// A point scores more the nearer the frame's centre; a country by how much of its coast is in frame.
// `lang` 0 Latin, 1 English, for the hand-set names.
function viewTitle(data, towns, lang, pois = [], regionNames = REGIONS) {
  const z = data.proj.zoom, half = Math.hypot(W, H) / 2;
  const fit = (s) => Math.exp(-(((z - s) / 1.6) ** 2));
  const central = ([x, y]) => (x < 0 || y < 0 || x > W || y > H ? 0 : 1 - Math.hypot(x - W / 2, y - H / 2) / half);
  const at = (lon, lat) => (shows(data.proj, lon, lat) ? central(data.proj.project(lon, lat)) : 0);
  const scored = [
    ...CONTINENTS.map((c) => ({ text: c[lang], score: at(c[2], c[3]) * fit(2) })),
    ...regionNames.map((r) => ({ text: lang === 0 ? r.name : r.reading, score: at(r.lon, r.lat) * fit(4.6) })),
    ...towns.map((t) => ({ text: t.name, score: central([t.x, t.y]) * fit(7 + t.rank) })),
    ...pois.map((t) => ({ text: t.name, score: 1.5 * central([t.x, t.y]) * fit(7) })), // a curated place outweighs a sea round it
    ...data.names.map((n) => {
      if (n.kind === 'sea') return { text: n.text, score: at(...n.at) * fit(n.min + 1.5) };
      // the stretch's points are 0.1 degrees apart: its length in the frame, against the frame's width
      const pts = n.at.map(([lon, lat]) => at(lon, lat)), inFrame = pts.filter((v) => v > 0);
      const share = Math.min(1, (inFrame.length * 0.1 * RAD * data.proj.k) / W);
      return { text: n.text, score: share * (inFrame.reduce((s, v) => s + v, 0) / (inFrame.length || 1)) * fit(n.min + 2) };
    }),
  ];
  return scored.reduce((a, b) => (b.score > a.score ? b : a), { text: '', score: 0 }).text;
}

// The sprite a town draws from its family. A family of variants named `-port`, `-levant`, `-fort` and
// `-small` (Martines) draws a chief town (scalerank 2 or less) as a Levantine city east of 20E and
// south of 38N and as a port elsewhere, a scalerank 3 town as a fort and a lesser one small. Any
// other family is cut by grandeur into thirds, the grandest drawings for the most populous towns
// (townGrandeur), and the town's own number `i` picks among a third's sprites.
function townVariant(family, p, i) {
  if (!family.length) return null;
  const want = p.rank > 3 ? 'small' : p.rank > 2 ? 'fort' : p.lon > 20 && p.lat < 38 ? 'levant' : 'port';
  const named = family.find((s) => s.id.endsWith(`-${want}`));
  if (named) return named;
  const ranked = [...family].sort((a, b) => (b.grandeur ?? 0) - (a.grandeur ?? 0)), n = ranked.length;
  const g = townGrandeur(p), t = g >= 0.4 ? 0 : g >= SMALL_TOWN ? 1 : 2; // 0 the grandest third: about 3 million and over
  const third = ranked.slice(Math.floor((t * n) / 3), Math.max(Math.floor((t * n) / 3) + 1, Math.floor(((t + 1) * n) / 3)));
  return third[i % third.length];
}

// Where a town falls between a market town (0) and a megacity (1), from its population: the span
// townScale draws by population, whichever way the scene sizes its towns.
const SMALL_TOWN = 0.15; // grandeur under about 700,000 people
const townGrandeur = (p) => (townScale(p, 'population') - 0.75) / (1.8 - 0.75);

// How big a town stands. `area` (the default) on a log scale of Natural Earth's MAX_AREAKM, the
// LandScan footprint of its metropolitan area, so a sprawling metro stands over a dense small city;
// `population` on a log scale of POP_MAX, the fallback where a place has no area; `rank` the chief
// towns (scalerank 2 or less) a quarter bigger. The red lettering of the chief towns follows the rank.
function townScale(p, by = 'area') {
  if (by === 'rank') return p.rank <= 2 ? 1.25 : 1;
  if (by === 'area' && p.area > 0) return Math.min(1.8, Math.max(0.7, 1 + 0.5 * Math.log10(p.area / 500))); // 500 km2 stands at 1
  return Math.min(1.8, Math.max(0.75, 1 + 0.4 * Math.log10(Math.max(1, p.pop) / 1e6))); // a million stands at 1
}

// A town with an urban footprint whose projected extent (the square root of its area) reaches
// CITY_PX is drawn as a city plan over it (city.mjs) rather than as an icon; Seattle's icon stands
// through z9.
const CITY_PX = 400;
// Closing in, a town's icon stands at least ICON_GROW of its ground (footprint) tall, so it grows with
// the land under it rather than shrinking against it, up to ICON_MAX px; a town with an urban
// footprint is then about CITY_PX * ICON_GROW tall as its city plan takes over.
const ICON_GROW = 0.75, ICON_MAX = 96;
const ringArea = (r) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return Math.abs(a / 2); };
// FNV-1a leaves its low bits poor (bit 0 is just the parity of the letters), so towns pick by a
// murmur3-finalised hash: every bit of the name reaches every bit of the pick.
const townPick = (text) => {
  let h = seedOf(text);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
};
const seedOf = (text) => { let h = 2166136261; for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0), 16777619); return h | 0; };
// Sutherland-Hodgman: a ring cut to a lon/lat box, so a clip traces only the coast near a city.
function cutRing(ring, b) {
  let pts = ring;
  for (const [axis, v, keep] of [[0, b.x0, 1], [0, b.x1, -1], [1, b.y0, 1], [1, b.y1, -1]]) {
    const out = [], inside = (q) => (keep > 0 ? q[axis] >= v : q[axis] <= v);
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], c = pts[(i + 1) % pts.length], ia = inside(a), ic = inside(c);
      if (ia) out.push(a);
      if (ia !== ic) { const t = (v - a[axis]) / (c[axis] - a[axis]), q = [a[0] + t * (c[0] - a[0]), a[1] + t * (c[1] - a[1])]; q[axis] = v; out.push(q); }
    }
    if (out.length < 3) return null;
    pts = out;
  }
  return pts;
}
// A town's ground on screen, as the side of a square of its area in px: its urban footprint where
// it has one (the measure CITY_PX reads), else its metro area (MAX_AREAKM); 0 with neither. The
// metro area is km2, so it takes the px per km east-west (kmPxAt) and north-south (the projection's
// own y against latitude, which equals the east-west scale only where the projection is conformal).
const kmPxAt = (proj, lon, lat) => {
  const d = 1e-4, [ax, ay] = proj.project(lon - d, lat), [bx, by] = proj.project(lon + d, lat);
  return (Math.hypot(bx - ax, by - ay) / (2 * d * RAD)) * 1000 / (EARTH_R * Math.cos(lat * RAD));
};
function footprint(p, proj) {
  if (!p.urban) {
    if (!(p.area > 0)) return { extent: 0 };
    const d = 1e-4, ns = (proj.project(p.lon, p.lat - d)[1] - proj.project(p.lon, p.lat + d)[1]) / (2 * d * RAD) * 1000 / EARTH_R;
    return { extent: Math.sqrt(p.area * kmPxAt(proj, p.lon, p.lat) * Math.abs(ns)) };
  }
  const rings = p.urban.map((ring) => ring.map(([lon, lat]) => proj.project(lon, lat)));
  return { rings, extent: Math.sqrt(rings.reduce((a, r) => a + ringArea(r), 0)) };
}
// Where a town's icon of height `th` (anchored at its foot) stands: its place where the icon's box is
// on land, else the nearest point within reach whose box is most on land, inside the town's own
// footprint where it has one, so a waterfront city stands over its built-up ground rather than on
// its shore. With `beside` (a point of interest), an island too small to stand on, one the icon would
// only hide, keeps the icon at its side: its west edge BESIDE_PX east of the place, its middle level with it.
const BESIDE_PX = 3;
function standOf(p, th, w, field, rings, beside = false) {
  const [x0, y0] = p.xy, rs = rings && pxRings(rings);
  const dry = (x, y) => {
    let n = 0;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if (field.isLand(x + w * ((i + 0.5) / 4 - 0.5) * 2, y - th * (j + 0.5) / 4)) n++;
    return n / 16;
  };
  let best = dry(x0, y0), at = [x0, y0];
  if (best >= 0.9) return at;
  const reach = th * 1.2, step = th / 8;
  const tries = [];
  for (let dy = -reach; dy <= reach; dy += step) for (let dx = -reach; dx <= reach; dx += step) if (Math.hypot(dx, dy) <= reach) tries.push([dx, dy]);
  tries.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
  for (const [dx, dy] of tries) {
    const x = x0 + dx, y = y0 + dy;
    if (x < 8 || y < 8 || x > W - 8 || y > H - 8 || (rs && !insideRings(rs, x, y - th * 0.15))) continue;
    const v = dry(x, y);
    if (v > best + 0.05) { best = v; at = [x, y]; }
    if (best >= 0.9) break;
  }
  return beside && best < 0.5 ? [x0 + w + BESIDE_PX, y0 + th / 2] : at;
}

function cityOf(p, proj, landPolys) {
  if (!p.urban) return null;
  const { rings, extent } = footprint(p, proj);
  if (extent < CITY_PX) return null;
  const b = boxOf(rings.flat());
  if (b.x1 < 0 || b.y1 < 0 || b.x0 > W || b.y0 > H) return null;
  const kmPx = kmPxAt(proj, p.lon, p.lat);
  // the land about it, each ring cut to the footprint's box (a little wider) on its nearest copy
  const u = p.ubox, lb = { x0: u.x0 - 0.02, y0: u.y0 - 0.02, x1: u.x1 + 0.02, y1: u.y1 + 0.02 };
  const land = [];
  for (const poly of landPolys) for (const ring of poly) {
    const rb = boxOf(ring);
    for (const sh of SHIFTS) {
      if (rb.x1 + sh < lb.x0 || rb.x0 + sh > lb.x1 || rb.y1 < lb.y0 || rb.y0 > lb.y1) continue;
      const cut = cutRing(sh ? ring.map(([x, y]) => [x + sh, y]) : ring, lb);
      if (cut) land.push([cut]);
    }
  }
  // the same land in px, even-odd, so the plan keeps its walled core on dry ground
  const landPx = pxRings(land.map(([ring]) => ring.map(([lon, lat]) => proj.project(lon, lat))));
  const onLand = (x, y) => insideRings(landPx, x, y);
  const plan = cityPlan({ rings, x: p.xy[0], y: p.xy[1], extent, zoom: proj.zoom, kmPx, rnd: mulberry32(seedOf(p.name)), w: W, h: H, onLand });
  return { rings, poly: p.urban, box: b, plan, land, extent, lagoon: plan.lagoon };
}

// The order a view tries its monsters or ships in: a weighted shuffle (Efraimidis-Spirakis, key
// u^(1/weight)), seeded by the view's bucket (castSeed), so a big selection shows all of itself
// across the map while one view always draws the same scene.
// A null seed (an older caller) keeps the plain order: heaviest first, as listed among equals.
function castOrder(sprites, seed, weight = (s) => s.weight ?? 1) {
  if (seed == null) return [...sprites].sort((a, b) => weight(b) - weight(a));
  const rnd = mulberry32(seed);
  return sprites.map((s) => ({ s, k: rnd() ** (1 / weight(s)) })).sort((a, b) => b.k - a.k).map((e) => e.s);
}
// A coarse bucket of the view: the whole zoom and the centre floored to about one view's width of
// degrees. A short pan keeps the cast; a long move or a zoom meets new ones.
function castSeed(view) {
  const z = Math.round(view.zoom), span = (360 * W) / (512 * 2 ** z);
  return (Math.imul(z + 1, 73856093) ^ Math.imul(Math.floor(view.lon / span), 19349663) ^ Math.imul(Math.floor(view.lat / span), 83492791)) | 0;
}

// The Catalan sprites, stood on the hills relief.mjs found: each at most a few of the hump's heights
// wide, so smaller than a mountain, starting one further along the set each time so a cluster mixes
// them; only where the box clears `blocked` (names, towns, roses, the cartouche, the scale bar,
// built-up land) and the sprites already stood, and the land round it holds (half its width and a
// margin from the sea and the frame's edge). Under density 1 only TUNE.hillShare of them stand, the
// first in the humps' seeded order, so the clusters thin out whole; none at density 0.
const HILL_MARGIN = 16, HILL_SIZE = 4.5;
// The first sprite a hump tries is picked by where the hump stands on the earth, not by its place in the
// view's list, so a short drag leaves each hill with the sprite it had (#131).
function placeHillSprites(humps, sprites, blocked, field, proj) {
  if (!sprites.length || TUNE.hillShare <= 0) return [];
  const out = [];
  humps.forEach((hump) => {
    const n = townPick(proj.invert(hump.x, hump.y).map((v) => v.toFixed(3)).join(' '));
    const cap = hump.h * HILL_SIZE;
    for (let k = 0; k < sprites.length; k++) {
      const sprite = sprites[(n + k) % sprites.length], w = Math.min(sprite.sizePx, cap), h = (w * sprite.img.height) / sprite.img.width, x = hump.x, y = hump.y - h / 2;
      const box = { x0: x - w / 2, y0: y - h / 2, x1: x + w / 2, y1: y + h / 2 };
      if (x < w / 2 + HILL_MARGIN || y < h / 2 + HILL_MARGIN || x > W - w / 2 - HILL_MARGIN || y > H - h / 2 - HILL_MARGIN || field.depth(x, y) < w / 2 + HILL_MARGIN || [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].some(([dx, dy]) => !field.isLand(x + dx * w, y + dy * h)) || blocked(box.x0, box.y0, box.x1, box.y1) || out.some((o) => meets(box, o.box))) continue;
      out.push({ sprite, x, y, size: w, box });
      break;
    }
  });
  return out.slice(0, Math.round(out.length * TUNE.hillShare)).map(({ box, ...m }) => m);
}

// The landmark peaks (peaks.mjs) a view stands, highest first, each as PEAK_INK, a lone mountain in ink PEAK_INK_H
// tall (growPeaks then stands the tall one where there is room), on land, inside the frame and clear of `blocked`
// (which may let it stand on a city's wash) and of the peaks already stood. It is centred on the summit, or, where a town or a city is there, moved by up to PEAK_SHIFTS of its
// size (the summit near the drawing) to the first spot of PEAK_SPOTS that is clear, so a town on the summit (Catania
// under Etna, Naples by Vesuvius) does not lose the peak. Each keeps its name, height and lon/lat for its tile, and
// `h`, its drawn height.
const PEAK_MARGIN = 8, PEAK_SHIFTS = [0.4, 1, 1.6];
const PEAK_SPOTS = [[0, 0], [0, -1], [-1, 0], [1, 0], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]];
function placePeaks(blocked, field, proj) {
  if (!peaks?.length) return [];
  const w = (PEAK_INK_H * 2 * PEAK_INK.w) / PEAK_INK.h, h = PEAK_INK_H, out = [];
  for (const p of peaks.filter((q) => shown(q, proj.zoom) && shows(proj, q.lon, q.lat)).sort((a, b) => b.elevation - a.elevation)) {
    const [px, py] = proj.project(p.lon, p.lat);
    if (!Number.isFinite(px) || !Number.isFinite(py) || !field.isLand(px, py)) continue;
    placing: for (const shift of PEAK_SHIFTS) for (const [dx, dy] of PEAK_SPOTS) {
      const x = px + dx * shift * w, y = py + dy * shift * h, box = { x0: x - w / 2, y0: y - h / 2, x1: x + w / 2, y1: y + h / 2 };
      if (box.x0 < PEAK_MARGIN || box.y0 < PEAK_MARGIN || box.x1 > W - PEAK_MARGIN || box.y1 > H - PEAK_MARGIN) continue;
      if (!field.isLand(x, y) || blocked(box) || out.some((o) => meets(box, o.box))) continue;
      out.push({ ink: true, x, y, size: w, h, box, peak: { name: p.name, elevation: p.elevation, prominence: p.prominence, lon: p.lon, lat: p.lat } });
      break placing;
    }
  }
  return out;
}
// Each peak placePeaks stood, the greatest first, grown into the tall mountain once the names are lettered, so no name
// is lost to it. Its height is peakHeight's, or as much of it as the coast near the summit leaves (read past the frame, so
// a pan does not change it): only its white cap may cross a coast, the rest stays COAST_CLEAR px off, and all of it stays off
// a drawn lake. That height is the most any of PEAK_STANDS allows: the drawing moved, in shares of its height, so that the summit
// stays under it and near its axis. The mountain then takes the first of those, or of PEAK_MOVES, that is on the same
// land and clear of `blocked` and of the other peaks; failing that at 95% and on down PEAK_SCALES. One with no room for
// PEAK_LEAST px stays in ink, moved by INK_MOVES and shrunk clear of the coast in turn; with no room for INK_LEAST px it is
// not drawn at this zoom. `blocked` leaves out the peaks' own boxes.
const PEAK_SCALES = [1, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6, 0.55, 0.5, 0.45, 0.4];
const PEAK_STANDS = [0, -0.15, -0.3, -0.45].flatMap((dy) => [0, 0.12 - 0.25 * dy, 0.25 * dy - 0.12].map((dx) => [dx, dy])); // half way out to the flank at that level
const movesBy = (shifts, spots) => shifts.flatMap((s) => spots.map(([dx, dy]) => [dx * s, dy * s]));
const SIDES = [[0, -1], [-1, 0], [1, 0], [-1, -1], [1, -1]], STEEP = [[0, -1], [-0.25, -1], [0.25, -1]]; // steep: over a town on the summit
const PEAK_MOVES = [...movesBy([0.3, 0.45, 0.6], SIDES), ...movesBy([0.65, 0.75], STEEP)], INK_MOVES = movesBy([0, 0.3, 0.6, 0.9], SIDES);
const COAST_CLEAR = 5, INK_CLEAR = 3, LAKE_CLEAR = 2; // px of land seen between a mountain below its snow, or a peak in ink, and the coast's line, or a lake's shore
const INK_LEAST = 12;
function growPeaks(stood, blocked, field, data) {
  const lakes = drawnLakes(data);
  const dry = (x0, y0, x1, y1) => [0.25, 0.5, 0.75, 1].every((t) => field.isLand(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)) && !inLake(lakes, data.proj.invert(x1, y1));
  stood.sort((a, b) => peakHeight(b.peak) - peakHeight(a.peak));
  const gone = new Set(); // the peaks dropped so far: their boxes block no other
  const grow = (p) => {
    const { peak } = p, [sx, sy] = data.proj.project(peak.lon, peak.lat), body = bodyHull(peak.elevation), most = peakHeight(peak);
    const shores = shoresNear(data, lakes, sx, sy, 2 * most);
    // the tallest it may stand with its middle at x, y, or, given a move, with its middle that share of its height off x, y
    const sizeAt = (x, y, move) => roomFor(moved(TALL_HULL, move), x, y, shores.lakes, LAKE_CLEAR, roomFor(moved(body, move), x, y, shores.coast, COAST_CLEAR, most));
    const inkAt = (x, y) => roomFor(INK_HULL, x, y, shores.lakes, LAKE_CLEAR, roomFor(INK_HULL, x, y, shores.coast, INK_CLEAR, PEAK_INK_H));
    // the first clear spot round mx, my for a drawing `h` px tall and `wide` times as wide, `fits` saying how tall one may be
    // there; once found it grows there towards `over`, a height that fitted nowhere, so no step between scales shows
    const stand = (moves, mx, my, h, over, wide, fits, ink) => {
      const at = ([dx, dy], tall) => {
        const x = mx + dx * tall, y = my + dy * tall, w = tall * wide, box = { x0: x - w / 2, y0: y - tall / 2, x1: x + w / 2, y1: y + tall / 2 };
        return !blocked(box) && !stood.some((o) => o !== p && !gone.has(o) && meets(box, o.box)) && dry(sx, sy, x, y) && fits(x, y) >= tall - 1e-6 && { ink, x, y, size: w, h: tall, box };
      };
      for (const move of moves) {
        let spot = at(move, h);
        if (!spot) continue;
        for (let low = h, high = over; high - low > 0.1;) { const mid = (low + high) / 2, next = at(move, mid); if (next) [spot, low] = [next, mid]; else high = mid; }
        return Object.assign(p, spot);
      }
      return null;
    };
    const tall = Math.max(PEAK_LEAST, ...PEAK_STANDS.map((move) => sizeAt(sx, sy, move)));
    const moves = sizeAt(sx, sy) < tall ? [...PEAK_STANDS, ...PEAK_MOVES] : [[0, 0], ...PEAK_MOVES]; // the little moves are for a coast
    for (const [i, scale] of PEAK_SCALES.entries()) if (tall * scale >= PEAK_LEAST && stand(moves, sx, sy, tall * scale, tall * (PEAK_SCALES[i - 1] ?? 1), 1, sizeAt, false)) return true;
    const { x, y } = p, small = Math.max(INK_LEAST, inkAt(x, y));
    return !!stand(INK_MOVES, x, y, small, small, (2 * PEAK_INK.w) / PEAK_INK.h, inkAt, true);
  };
  const kept = stood.filter((p) => grow(p) || !gone.add(p));
  stood.splice(0, stood.length, ...kept);
}
// The shores within `reach` px of a point, as lines in px: the coast with the island marks, and the drawn lakes' own
function shoresNear(data, lakes, x, y, reach) {
  const near = (pts) => meets({ x0: x - reach, y0: y - reach, x1: x + reach, y1: y + reach }, boxOf(pts));
  const cut = (line) => line.slice(1).flatMap((p, i) => (near([line[i], p]) ? [[line[i], p]] : []));
  const px = (ring) => ring.filter(([lon, lat]) => shows(data.proj, lon, lat)).map(([lon, lat]) => data.proj.project(lon, lat));
  const marks = (data.isles ?? []).map((i) => markOf(data.proj, i)).filter(Boolean)
    .map((m) => Array.from({ length: 17 }, (_, i) => [m.x + m.r * Math.cos((i * Math.PI) / 8), m.y + m.r * Math.sin((i * Math.PI) / 8)]));
  const by = lakes.filter(({ box: b }) => near(px([[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]])));
  return { coast: [...data.coast, ...marks].filter(near).flatMap(cut), lakes: by.flatMap((l) => l.shore ?? l.polys.flat()).map(px).filter(near).flatMap(cut) };
}

// A name coast-wright placed, as an oriented box from its corners.
const placedBox = ({ box: [c0, c1, c2] }) => obb((c0[0] + c2[0]) / 2, (c0[1] + c2[1]) / 2, Math.atan2(c1[1] - c0[1], c1[0] - c0[0]),
  Math.hypot(c1[0] - c0[0], c1[1] - c0[1]) / 2, Math.hypot(c2[0] - c1[0], c2[1] - c1[1]) / 2);

// The stand-ins for the places that have a tile (the page's `sights`: { name, lon, lat, ruin, site }) and nothing of their
// own drawn: a lesser place with no name, from POI_ZOOM on, where the tile opens on a tap. A ruin where the sight says
// so (`ruin`, a fact about the place that its position cannot give), else the plain tower. A ruin gives way only to a
// city the map draws over the site (ruinAt); any other placeLesser drops where a town or another mark is already drawn there. `site` is the mark's place
// in its tile's `at`, carried to the drawn mark so a tap on it opens that mark's tile. The marks of one sight that would
// meet are spread apart first (spreadMarks), so they keep their order on the earth at every zoom; a sight's several marks
// stand where that puts them (`held`), not nudged onto dry land as a lone mark is, and are placed as one (heldMarks).
function standIns(sights, data, view) {
  if (!Array.isArray(sights) || view.zoom < POI_ZOOM) return [];
  const out = sights.filter((s) => Number.isFinite(s.lon) && Number.isFinite(s.lat) && !POIS.some((p) => p.name === s.name))
    .map((s) => ({ name: s.name, lon: s.lon, lat: s.lat, xy: data.proj.project(s.lon, s.lat), building: s.ruin ? 'ruin' : 'tower', ...(s.ruin && { ruin: true }), ...(Number.isInteger(s.site) && { site: s.site }), poi: true, mark: true, rank: 0, pop: 0 }))
    .filter((s) => s.xy.every(Number.isFinite));
  for (const name of new Set(out.map((s) => s.name))) {
    const group = out.filter((s) => s.name === name);
    if (group.length < 2) continue;
    const width = 2 * markHalfWidth(TOWER_BY_ID.get(group[0].building)), spread = spreadMarks(group.map((s) => s.xy), width);
    group.forEach((s, k) => { if (spread) s.xy = spread[k]; s.held = true; }); // each where the spread puts it, or on its own spot: never nudged onto land, which could bring two together
  }
  return out.filter((s) => shows(data.proj, s.lon, s.lat)); // spread with any off the window, so a pan moves none
}
// A point of interest's mark, half its width in canvas px (placeLesser draws it at 1.7 times LESSER_PX)
const markHalfWidth = (shape) => shape.w * ((LESSER_PX * 1.7) / TOWER_H);
// The marks of one sight, [[x, y], ...] in canvas px, spread along the line through them (their true bearing: Tyre's
// two sites lie west and east) about their middle until each stands at least one icon `width` clear of the next, so
// two marks a few px apart at a wide zoom are drawn side by side in their order on the earth rather than thrown about
// by the clearance (ruinAt). Null when they already stand that far apart.
export function spreadMarks(xys, width) {
  const gap = 2 * width; // centre to centre: one icon, then one icon of clear ground
  let far = [xys[0], xys[0]], d = 0;
  for (const a of xys) for (const b of xys) { const e = Math.hypot(b[0] - a[0], b[1] - a[1]); if (e > d) { d = e; far = [a, b]; } }
  // the axis from the westmost of the farthest pair, so a pair due north and south runs south to north
  const [a, b] = far[0][0] <= far[1][0] ? far : [far[1], far[0]];
  const u = d > 1e-9 ? [(b[0] - a[0]) / d, (b[1] - a[1]) / d] : [1, 0];
  const mid = [xys.reduce((t, p) => t + p[0], 0) / xys.length, xys.reduce((t, p) => t + p[1], 0) / xys.length];
  const along = xys.map((p, k) => ({ k, t: (p[0] - mid[0]) * u[0] + (p[1] - mid[1]) * u[1] })).sort((p, q) => p.t - q.t || p.k - q.k);
  if (along.every((p, i) => i === 0 || p.t - along[i - 1].t >= gap)) return null;
  const ts = along.map((p) => p.t);
  for (let i = 1; i < ts.length; i++) ts[i] = Math.max(ts[i], ts[i - 1] + gap);
  const shift = (along.reduce((t, p) => t + p.t, 0) - ts.reduce((t, v) => t + v, 0)) / ts.length; // the middle stays put
  const out = new Array(xys.length);
  along.forEach((p, i) => { const t = ts[i] + shift; out[p.k] = [mid[0] + u[0] * t, mid[1] + u[1] * t]; });
  return out;
}

// The lesser places (buildings.mjs), after every other name: each a church or a house LESSER_PX tall
// whatever the zoom, standing on its land (standOf, on the clearance field), its name small above it;
// kept only where the building and its name both clear the towns, names and ornaments placed before.
// The points of interest (pois.mjs) are placed first of all the names (`poi`), so no sea or country takes their ground.
function placeLesser(data, field, boxes, ctx, towns, names, poi, cityBoxes = new Set()) {
  const out = [], opts = letterOptions(data), k = poi ? 1.7 : 1, s = (LESSER_PX * k) / TOWER_H; // a point of interest stands bigger
  const list = data.lesser.filter((l) => !!l.poi === poi).sort((a, b) => !!b.ruin - !!a.ruin || a.rank - b.rank || b.pop - a.pop), done = new Set();
  for (const p of list) {
    if (done.has(p)) continue;
    if (p.held) { // a sight's several marks, placed together so they keep their bearing to each other (heldMarks)
      const group = list.filter((q) => q.held && q.name === p.name);
      group.forEach((q) => done.add(q));
      out.push(...heldMarks(group, s, k, boxes, cityBoxes, towns));
      continue;
    }
    const [px, py] = p.xy;
    if (px < 8 || py < 8 || px > W - 8 || py > H - 8) continue;
    if (!p.ruin && towns.some((t) => Math.hypot(t.x - px, t.y - py) < TUNE.townGap / 2)) continue;
    const shape = TOWER_BY_ID.get(p.building ?? lesserBuilding(p.rank, seedOf(p.name))), top = (shape.top ?? TOWER_H) * s, hw = shape.w * s;
    // a ruin gives way only where the map draws a city over the site at this zoom: its built-up ground, or its town
    // mark standing on the site; beside a town drawn near it where there is room, else it gives way (ruinAt). A living
    // town the map does not draw there never hides it (a mark of the plain tower or a lettered place keeps the rule below)
    if (p.ruin) {
      const site = obb(px, py, 0, 0.5, 0.5); // the site itself, a point
      if (towns.some((t) => (t.city ? insideRings(pxRings(t.city.rings), px, py) : t.icon && obbOverlap(t.icon, site)))) continue;
      const ruin = ruinAt(p, standOf(p, top, hw, field, null, poi), top, hw, boxes, cityBoxes, k, towns);
      if (ruin) out.push(ruin);
      continue;
    }
    const [x, y] = standOf(p, top, hw, field, null, poi);
    const icon = obb(x, y - top / 2, 0, hw, top / 2);
    if (!obbInside(icon) || boxes.some((b) => obbOverlap(b, icon))) continue;
    if (p.mark) { // a stand-in for a place with a tile: the glyph alone, no lettering
      boxes.push(icon);
      out.push({ x, y, h: LESSER_PX * k, tower: shape.id, name: p.name, rank: p.rank, label: icon, poi: true, mark: true, ...('site' in p && { site: p.site }) });
      continue;
    }
    const n = { text: p.name, at: data.proj.invert(x, y - top - 5), size: Math.round(LESSER_LETTER * (poi ? 1.4 : 1)) };
    const [q] = place(ctx, [n], data.proj.toPx, opts);
    const box = q && placedBox(q);
    if (!box || !obbInside(box) || boxes.some((b) => obbOverlap(b, box))) continue;
    boxes.push(icon, box);
    names.push({ ...n, x: box.cx, y: box.cy, r: Math.max(box.hw, box.hh), box });
    out.push({ x, y, h: LESSER_PX * k, tower: shape.id, name: p.name, rank: p.rank, label: box, ...(p.poi && { poi: true }) });
  }
  return out;
}

// The marks of one sight (`held`, where spreadMarks put them), placed as one: all on their spots, or all moved by the
// same step to the nearest spot within four half-widths where every one stands clear of the boxes placed, along the
// line through them (their bearing) first and any way round after, so they never turn, spread or swap. A ruin's mark gives way only where the map draws a city
// over its own site (placeLesser's rule); with no room anywhere along the line, ruins stand on their spots all the same
// (a town's mark on one leaves that one out, as ruinAt does), and plain marks are left out together, never one alone.
function heldMarks(group, s, k, boxes, cityBoxes, towns) {
  const pts = group.map((p) => p.xy);
  let far = [pts[0], pts[0]], d = 0;
  for (const a of pts) for (const b of pts) { const e = Math.hypot(b[0] - a[0], b[1] - a[1]); if (e > d) { d = e; far = [a, b]; } }
  const [a, b] = far[0][0] <= far[1][0] ? far : [far[1], far[0]], u = d > 1e-9 ? [(b[0] - a[0]) / d, (b[1] - a[1]) / d] : [1, 0];
  const marks = group.filter((p) => {
    if (!p.ruin) return true;
    const [px, py] = p.xy, site = obb(px, py, 0, 0.5, 0.5);
    return !towns.some((t) => (t.city ? insideRings(pxRings(t.city.rings), px, py) : t.icon && obbOverlap(t.icon, site)));
  }).map((p) => {
    const shape = TOWER_BY_ID.get(p.building), top = (shape.top ?? TOWER_H) * s, hw = shape.w * s;
    return { p, top, hw, icon: (x, y) => obb(x, y - top / 2, 0, hw, top / 2) };
  });
  if (!marks.length) return [];
  const step = Math.max(...marks.map((m) => m.hw)) / 2;
  // a lone mark's rules hold for each: inside the map, clear of the boxes placed, and a plain (not ruin) mark not crowding a town
  const clear = (b, m, [x, y]) => obbInside(b) && !boxes.some((o) => !(m.p.ruin && cityBoxes.has(o)) && obbOverlap(o, b))
    && (m.p.ruin || !towns.some((t) => Math.hypot(t.x - x, t.y - y) < TUNE.townGap / 2));
  const drawn = (m, x, y, icon) => ({ x, y, h: LESSER_PX * k, tower: m.p.building, name: m.p.name, rank: m.p.rank, label: icon, poi: true, mark: true, ...('site' in m.p && { site: m.p.site }) });
  // along the line first, nearest first, then any way round within the same reach: every mark by the same step
  const steps = [];
  for (let n = 0; n <= 8; n++) for (const t of n ? [n * step, -n * step] : [0]) steps.push([u[0] * t, u[1] * t]);
  for (let r = step; r <= 8 * step; r += step) for (let q = 0; q < 12; q++) steps.push([Math.cos(q * Math.PI / 6) * r, Math.sin(q * Math.PI / 6) * r]);
  for (const [dx, dy] of steps) {
    const at = marks.map((m) => [m.p.xy[0] + dx, m.p.xy[1] + dy]);
    const icons = marks.map((m, i) => m.icon(...at[i]));
    if (!icons.every((b, i) => clear(b, marks[i], at[i]))) continue;
    boxes.push(...icons);
    return marks.map((m, i) => drawn(m, ...at[i], icons[i]));
  }
  if (!marks.every((m) => m.p.ruin)) return [];
  return marks.flatMap((m) => {
    const icon = m.icon(...m.p.xy);
    if (towns.some((t) => t.icon && obbOverlap(t.icon, icon))) return [];
    boxes.push(icon);
    return [drawn(m, ...m.p.xy, icon)];
  });
}

// A ruin's icon at [x, y], or the nearest spot within two widths of it clear of the boxes placed (a city's plan is no
// obstacle), else at [x, y] all the same, unless a town's mark is what leaves no room, when it gives way (null); the box
// pushed so what comes after keeps clear of it.
function ruinAt(p, [x0, y0], top, hw, boxes, cityBoxes, k, towns = []) {
  const clear = (x, y) => { const b = obb(x, y - top / 2, 0, hw, top / 2); return obbInside(b) && !boxes.some((o) => !cityBoxes.has(o) && obbOverlap(o, b)) && b; };
  let x = x0, y = y0, icon = clear(x, y);
  for (let r = hw / 2; !icon && r <= hw * 4; r += hw / 2) for (let a = 0; a < 12 && !icon; a++) {
    const [dx, dy] = [Math.cos(a * Math.PI / 6) * r, Math.sin(a * Math.PI / 6) * r];
    if ((icon = clear(x0 + dx, y0 + dy))) [x, y] = [x0 + dx, y0 + dy];
  }
  if (!icon) {
    icon = obb(x0, y0 - top / 2, 0, hw, top / 2);
    if (towns.some((t) => t.icon && obbOverlap(t.icon, icon))) return null;
    [x, y] = [x0, y0];
  }
  boxes.push(icon);
  return { x, y, h: LESSER_PX * k, tower: 'ruin', name: p.name, rank: p.rank, label: icon, poi: true, ...(p.mark && { mark: true }), ...('site' in p && { site: p.site }) };
}

// The roses of the atlas's sheets (docs/atlas/README.md, "An atlas of sheets"): each sheet's big rose on
// its circle's centre, then small roses on its nodes, the cardinal ones first, up to three, each where
// the sea round it is clear. Which sprite a sheet takes is picked by the sheet's place on the earth (sheetSeed), so a
// sheet draws the same roses from any view. Returns what buildScene's window placement does: roseDraws, centre, nodes.
// a sheet with fewer than this many of its 17 sites in clear sea is land's, and its roses may stand on land
// A sheet's seed: a hash of its place on the earth (atlas.mjs sheetPlace), never of its band number or name, so the same
// sheet draws the same roses, beasts and ships in any run and a renumbering of the bands changes none of them
// (docs/atlas/README.md, "Which beasts, which ships"); a `seed:` placement salts it.
const sheetSeed = (sh, world) => seedOf(sheetPlace(sh)) ^ (world.salt | 0);
const SHEET_SEA_SITES = 4, SHEET_NODE_ORDER = [0, 4, 8, 12, 2, 6, 10, 14, 1, 3, 5, 7, 9, 11, 13, 15];
function placeSheetRoses(data, world, { bigSizePx, smallSize, roses }) {
  const roseDraws = [], held = {}, bareHubs = [], at = (n) => { const [x, y] = data.proj.project(n.lon, n.lat); return { x, y }; };
  for (const sh of world.sheets) {
    const fp = sheetFrame(sh), seed = sheetSeed(sh, world);
    // `onLand`: a sheet with no clear sea to hold its big rose lets its roses stand on land, clear of the places
    const clear = (lon, lat, size, onLand = false) => {
      const [x, y] = fp.project(lon, lat), r = size * 0.46;
      if (onLand && world.placesLL.some((p) => Math.hypot(...fp.project(p.lon, p.lat).map((v, i) => v - [x, y][i])) < LAND_ROSE_TOWN)) return false;
      if ((!onLand && !world.seaAt(lon, lat)) || POIS.some((p) => Math.hypot(...fp.project(p.lon, p.lat).map((v, i) => v - [x, y][i])) < POI_ROOM)) return false;
      for (let i = 0; i < 8; i++) {
        const [a, b] = fp.invert(x + r * Math.cos((i * Math.PI) / 4), y + r * Math.sin((i * Math.PI) / 4));
        if (!(Math.abs(a) <= 540) || (!onLand && !world.seaAt(a, b))) return false;
      }
      return true;
    };
    // a rose is held to a chart's share of the page, never the sprite's own size
    const capBig = (px) => Math.min(px, ROSE_CAP.big * W), capSmall = (px) => Math.min(px, ROSE_CAP.small * W);
    const set = roseSet(roses, world.seed == null ? null : seed), big = { ...set.big, sizePx: capBig(bigSizePx) };
    const ring = set.ring.map((s) => ({ ...s, sizePx: capSmall(s.sizePx) }));
    const c = sh.circle;
    const sites = [c, ...c.nodes];
    const onLand = sites.filter((q, i) => clear(q.lon, q.lat, i ? capSmall(smallSize) : big.sizePx)).length < SHEET_SEA_SITES;
    // what is kept is decided in the frame; the page's projection only says where it falls and whether it is seen
    const put = (sprite, n) => { held[sh.id] = (held[sh.id] ?? 0) + 1; if (shows(data.proj, n.lon, n.lat)) { const [fx, fy] = fp.project(n.lon, n.lat); roseDraws.push({ sprite, ...at(n), lon: n.lon, lat: n.lat, fx, fy, size: sprite.sizePx, sheet: sh.name, sheetId: sh.id, band: sh.inked }); } };
    // a rose is the hub of the lines drawn, so a chart's own roses replace the network's only where its set lists
    // them; a set with no rose keeps the roses of the network it draws. One at the sheet's own hub is its big rose
    if (ownSet(world, sh) && ownFigures(sh, 'rose').length) {
      // a chart's own roses are inside the sheet's allotment, like every other ornament of it
      for (const f of ownFigures(sh, 'rose').slice(0, allotment(sh))) { const r = figureSprite(sh, roses, f.lon === c.lon && f.lat === c.lat ? [big] : ring, f); put({ ...r, sizePx: capBig(r.sizePx) }, f); }
      continue;
    }
    // a smaller kept sheet's ground is its own: no rose of this sheet is placed there
    const clear2 = (lon, lat, size, land) => !inShadow(sh, lon, lat) && clear(lon, lat, size, land);
    const quota = roseQuota(sh);
    const lent = quota > 0 && clear2(c.lon, c.lat, big.sizePx, onLand);
    if (lent) put(big, c);
    // a bare chart (atlas.mjs) drew only the point where its lines meet: the hub is a point of interest saying so, rose
    // or none, and where a rose stands on it its tile says the rose is lent from a later chart
    if (sh.bare && world.historical !== false && !inShadow(sh, c.lon, c.lat)) bareHubs.push({ lon: c.lon, lat: c.lat, source: sh.source, unscanned: sh.unscanned, lent, band: sh.inked });
    let n = 0;
    for (const i of SHEET_NODE_ORDER) {
      const node = c.nodes[i], sprite = ring[n % ring.length];
      if (n < sheetRoseMax(sh) - 1 && (held[sh.id] ?? 0) < quota && clear2(node.lon, node.lat, sprite.sizePx, onLand)) { put(sprite, node); n++; }
    }
  }
  // The pinned rose (#138): wherever the Catalan rose's lines run, the rose is drawn at their hub, the one
  // node of the network every view shares, whichever sheet the overlap rule keeps over it. Where its own
  // chart already draws it there, that one stands. It is the chart's own sprite where the set holds it,
  // else the set's big rose, held to the big cap like every chart's own rose; it is no sheet's, so it
  // takes nothing from any sheet's allotment, and every sheet's generated beasts keep clear of it (a chart's own drawn figures stay where the chart puts them). Density 0 draws no
  // ornament, so no pinned rose either.
  const pin = ATLAS_ROSE, pinned = (r) => Math.abs(r.lon - pin.lon) < 1e-6 && Math.abs(r.lat - pin.lat) < 1e-6;
  // a chart's own rose at the hub is the pinned rose: it belongs to no band, so a page turn neither fades it nor draws it twice
  const own = world.roseLines ? roseDraws.filter(pinned) : [];
  if (own.length) { for (const r of own.slice(1)) roseDraws.splice(roseDraws.indexOf(r), 1); own[0].pinned = true; delete own[0].band; }
  if (world.roseLines && TUNE.budget > 0 && !roseDraws.some(pinned) && shows(data.proj, pin.lon, pin.lat)) {
    const own = roses.find((s) => s.id === 'rose-catalan') ?? roses.find((s) => s.sizePx === bigSizePx);
    roseDraws.push({ sprite: { ...own, sizePx: Math.min(own.sizePx, ROSE_CAP.big * W) }, ...at(pin), lon: pin.lon, lat: pin.lat, size: Math.min(own.sizePx, ROSE_CAP.big * W), sheet: null, pinned: true });
  }
  const pts = world.sheets.flatMap((sh) => [sh.circle, ...sh.circle.nodes]).map(at);
  return { roseDraws, held, bareHubs, centre: pts[0], nodes: pts.slice(1) };
}

// Where a sheet is placed: Mercator at its band's first zoom, centred on the sheet, whatever the page's
// projection, zoom or window. Placement is a function of the sheet and the land alone.
const sheetFrame = (sh) => makeProjection({ lon: sh.circle.lon, lat: sh.circle.lat, zoom: [WORLD_BAND, ...ATLAS_BANDS].find((b) => b.band === sh.band).from });
// A sheet's beasts are placed at the zoom that paces them (`from`), so the room they are given is the room
// they take where they are spaced; in the world band that is the zoom at which the sheet is one window wide.
const beastFrame = (sh) => makeProjection({ lon: sh.circle.lon, lat: sh.circle.lat, zoom: sh.from });

// The monsters and ships of the atlas's sheets (docs/atlas/README.md): each sheet seeds a jittered grid of
// sites over its own extent, ranks them by the open sea round them, and takes its beasts from the top,
// the cast picked by the sheet's place on the earth (sheetSeed), so a sheet draws the same beasts from any view. Monsters stand in
// the clearest water; ships in coastal water, heading along the coast. The sea they are placed against is the 50m land, whatever the view has loaded.
const SHEET_BEAST_PROBE = 24; // px between the rings a site's clearance is read at
function placeSheetBeasts(data, world, sprites, roseDraws, held) {
  const monsters = [], ships = [], figures = [];
  // each sheet is placed against its own roses alone: a neighbour in the view must not change what it holds
  for (const sh of world.sheets) {
    // its roses, placed in the sheet's frame, as discs in the beasts' frame; a size is screen px in either
    const rf = sheetFrame(sh), bf = beastFrame(sh);
    const avoid = roseDraws.filter((r) => r.sheetId === sh.id || r.pinned).map((r) => { const [x, y] = bf.project(...(r.pinned ? [r.lon, r.lat] : rf.invert(r.fx, r.fy))); return { x, y, r: r.size / 2 + (r.size > 200 ? 0 : 10) }; });
    // a chart's own beasts and ships replace the seeded ones where its set lists any, or is empty (a chart that draws
    // none): a set of land figures alone (Dulcert's) keeps the seeded sea, as a set with no rose keeps the network's roses
    const atSea = ownSet(world, sh) && (!sh.ornaments.length || sh.ornaments.some((f) => f.kind === 'monster' || f.kind === 'ship'));
    const mine = atSea ? ownBeastsOf(sh, world, sprites, held[sh.id] ?? 0) : placeBeastsOf(sh, world, sprites, avoid, held[sh.id] ?? 0);
    // the page's projection only says where a beast falls and whether it is seen
    const at = (b) => { const [x, y] = data.proj.project(b.lon, b.lat); return { ...b, x, y }; };
    for (const m of mine.monsters) if (shows(data.proj, m.lon, m.lat)) monsters.push(at(m));
    for (const m of mine.ships) if (shows(data.proj, m.lon, m.lat)) ships.push(at(m));
    for (const m of ownSet(world, sh) ? ownLandFigures(sh, sprites.figures ?? []) : []) if (shows(data.proj, m.lon, m.lat)) figures.push(at(m));
  }
  return { monsters, ships, figures };
}
// One sheet's own land figures (kings, banners, a city, a range: Dulcert's; ornaments.md), each where its chart draws it.
// Only a figure cut from the chart is drawn: a land figure has no stand-in, and it is outside the sheet's allotment, which
// paces the beasts at sea. Density 0 draws no ornament, so no land figure either.
const ownLandFigures = (sh, chosen) => TUNE.budget <= 0 ? [] : ownFigures(sh, 'figure').flatMap((f) => {
  const sprite = f.sprite && chosen.find((s) => s.id === f.sprite);
  return sprite ? [{ sprite, lon: f.lon, lat: f.lat, size: sprite.sizePx, flip: false, sheet: sh.name, band: sh.inked, name: f.name }] : [];
});
// Historical accuracy (on unless `historical: false`): a curated sheet whose chart has been read draws that
// chart's own figures (docs/atlas/ornaments.md) in place of the seeded ones, each where the chart puts it,
// on the sheet's own ground: inside its extent, out of a smaller sheet's shadow. A sheet with an empty set
// draws none.
// A seeded figure on a bare chart's sheet (atlas.mjs) is lent: { lent: the chart, unscanned }, which its tile names
const lentBy = (sh, world) => (sh.bare && world.historical !== false ? { lent: chartName(sh.source), unscanned: sh.unscanned } : {});
const chartName = (source) => source.replace(/, (\d{4})$/, ' ($1)').replace(/, \w+ circle$/, '');
const ownSet = (world, sh) => world.historical !== false && !!sh.ornaments;
const ownFigures = (sh, kind) => sh.ornaments.filter((f) => f.kind === kind && f.lon >= sh.extent.west && f.lon <= sh.extent.east && f.lat >= sh.extent.south && f.lat <= sh.extent.north && !inShadow(sh, f.lon, f.lat));
// A figure's own sprite where the chosen sprites hold it; with none cropped (or not chosen), a stand-in of
// the same kind in the sheet's style, by the figure's place among its chart's figures of that kind, so a
// figure keeps its stand-in from any view; a style with none of that kind
// stands in the chosen sprites of the kind.
const figureSprite = (sh, chosen, fallback, f) => {
  const own = f.sprite && chosen.find((s) => s.id === f.sprite);
  if (own) return own;
  const styled = chosen.filter((s) => s.style === sh.style), standIns = styled.length ? styled : fallback;
  return standIns[sh.ornaments.filter((o) => o.kind === f.kind).indexOf(f) % standIns.length];
};
// One sheet's own beasts and ships, each in the sea where its chart draws it; one the fit puts on land is left out.
function ownBeastsOf(sh, world, sprites, roses) {
  // the chart's own figures count against the sheet's allotment, roses first, then monsters, then ships
  let room = Math.max(0, allotment(sh) - roses);
  const take = (kind, set) => !set.length ? [] : ownFigures(sh, kind).map((f) => ({ f, sprite: figureSprite(sh, set, set, f) })).filter(({ f }) => world.seaAt(f.lon, f.lat))
    .slice(0, room).map(({ f, sprite }) => ({ sprite, lon: f.lon, lat: f.lat, size: sprite.sizePx, flip: false, ...(kind === 'ship' && { tilt: 0 }), sheet: sh.name, band: sh.inked }));
  const monsters = take('monster', sprites.monsters);
  room -= monsters.length;
  return { monsters, ships: take('ship', sprites.ships) };
}
// One sheet's beasts, in the sheet's frame. `avoid` are its roses as discs {x, y, r} in frame px.
function placeBeastsOf(sh, world, sprites, avoid, roses) {
  const fp = beastFrame(sh), seaAt = world.seaAt, monsters = [], ships = [];
  const ringClear = (x, y, r, rx = r, ry = r) => {
    for (let i = 0; i < 8; i++) {
      const [a, b] = fp.invert(x + rx * Math.cos((i * Math.PI) / 4), y + ry * Math.sin((i * Math.PI) / 4));
      if (!(Math.abs(a) <= 540) || !seaAt(a, b)) return false;
    }
    return true;
  };
  const clearance = (x, y, max) => {
    for (let r = SHEET_BEAST_PROBE; r <= max; r += SHEET_BEAST_PROBE) if (!ringClear(x, y, r)) return r - SHEET_BEAST_PROBE;
    return max;
  };
  const taken = [...avoid];
  const free = (x, y, r) => taken.every((o) => Math.hypot(o.x - x, o.y - y) >= o.r + r) && !POIS.some((p) => Math.hypot(...fp.project(p.lon, p.lat).map((v, i) => v - [x, y][i])) < POI_ROOM);
  const e = sh.extent, rnd = mulberry32(sheetSeed(sh, world));
  const [y0, y1] = [e.south, e.north].map((v) => Math.log(Math.tan(Math.PI / 4 + (v * RAD) / 2)) / RAD);
  // sites a monster-gap apart at the sheet's pacing zoom, one window of 360 / 2^z * 3.125 degrees across
  const win = WINDOW_DEG / 2 ** sh.from, step = win * (MONSTER_GAP / W);
  const cols = Math.max(1, Math.round((e.east - e.west) / step)), rows = Math.max(1, Math.round((y1 - y0) / step));
  const sites = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const lon = e.west + ((c + 0.2 + 0.6 * rnd()) * (e.east - e.west)) / cols, my = y0 + ((r + 0.2 + 0.6 * rnd()) * (y1 - y0)) / rows;
    const lat = (2 * Math.atan(Math.exp(my * RAD)) - Math.PI / 2) / RAD;
    // a smaller curated sheet's ground is its own: no beast of this sheet stands there
    if (!seaAt(lon, lat) || inShadow(sh, lon, lat)) continue;
    const [x, y] = fp.project(lon, lat);
    sites.push({ lon, lat, x, y, c: clearance(x, y, 240) });
  }
  sites.sort((a, b) => b.c - a.c);
  // what the roses leave of the sheet's allotment: a third of it ships, the rest monsters
  const beasts = Math.max(0, allotment(sh) - roses), monsterQuota = wide(sh) ? Math.floor(WIDE.monsterShare * beasts) : beasts - Math.floor(beasts / 3), shipQuota = beasts - monsterQuota, seed = world.seed == null ? null : sheetSeed(sh, world);
  const mine = [];
  for (const sprite of castOrder(sprites.monsters, seed)) {
    if (mine.length >= monsterQuota) break;
    const aspect = sprite.img.height / sprite.img.width;
    for (const s of sites) {
      const size = Math.min(sprite.sizePx, s.c * 2 * 0.85);
      if (size < sprite.sizePx * 0.65) break;
      if (!free(s.x, s.y, size * 0.5) || !ringClear(s.x, s.y, size * 0.46, size * 0.46, size * aspect * 0.46)) continue;
      monsters.push({ sprite, lon: s.lon, lat: s.lat, size, flip: mine.length % 2 === 1, sheet: sh.name, band: sh.inked, ...lentBy(sh, world) }); mine.push(s);
      taken.push({ x: s.x, y: s.y, r: size * 0.5 }); sites.splice(sites.indexOf(s), 1);
      break;
    }
  }
  let shipsHere = 0;
  for (const sprite of castOrder(sprites.ships, seed == null ? null : seed ^ 0x5eed, () => 1)) {
    if (shipsHere >= shipQuota) break;
    const half = sprite.sizePx / 2, aspect = sprite.img.height / sprite.img.width;
    // coastal: clear sea for the hull, land within 72 px but none within 24
    const s = sites.find((q) => q.c >= half && free(q.x, q.y, half) && ringClear(q.x, q.y, half, half, half * aspect) && !ringClear(q.x, q.y, 72));
    if (!s) continue;
    // along the coast: perpendicular to the mean direction of the land at 72 px
    let lx = 0, ly = 0;
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8, [p, q] = fp.invert(s.x + 72 * Math.cos(a), s.y + 72 * Math.sin(a));
      if (!seaAt(p, q)) { lx += Math.cos(a); ly += Math.sin(a); }
    }
    let tx = -ly, ty = lx;
    const back = tx < 0;
    if (back) { tx = -tx; ty = -ty; }
    const flip = back !== (sprite.heading === 'left');
    ships.push({ sprite, lon: s.lon, lat: s.lat, size: sprite.sizePx, flip, tilt: Math.max(-0.26, Math.min(0.26, Math.atan2(ty, tx))), sheet: sh.name, band: sh.inked, ...lentBy(sh, world) });
    taken.push({ x: s.x, y: s.y, r: half }); sites.splice(sites.indexOf(s), 1); shipsHere++;
  }
  return { monsters, ships };
}

// `sprites`: what chooseSprites chose, with pictures.
function buildScene(data, sprites, ctx, world = {}) {
  const field = clearanceField(data);
  // a rose set: the biggest is the centre rose, the rest the ring's; a set of one serves both, small at 110 px
  const roses = sprites.roses;
  // the view's seed picks the centre rose from the whole set, so a selection shows each of its roses
  // across the map; drawn at the biggest size in the set, the rest ring it. No seed (an older caller):
  // the biggest, as before
  const bigSizePx = Math.max(...roses.map((s) => s.sizePx));
  const { big: bigRose, smallRoses, ring: ringRoses } = roseSet(roses, world.seed);
  const smallSize = Math.max(...smallRoses.map((s) => s.sizePx));
  const cartoucheSprite = sprites.cartouche;
  const occupied = []; // discs {x, y, r} that later ornaments keep clear of
  // From the zoom the atlas has sheets for, the roses and the lines belong to the sheets the view overlaps,
  // not to the window: a sheet's big rose stands on its circle's centre, small roses on its nodes, wherever
  // the window is. A site is kept or dropped by the sea round it, never by what the window shows.
  const sheetRoses = world.sheets ? placeSheetRoses(data, world, { bigSizePx, smallSize, roses }) : null;
  // `viewBeasts`: the roses and lines are the sheets', the beasts the view's own, on the water the view charts (signalk/)
  const sheetBeasts = sheetRoses && !world.viewBeasts ? placeSheetBeasts(data, world, sprites, sheetRoses.roseDraws, sheetRoses.held) : null;
  const edge = (x, y) => Math.min(x, y, W - x, H - y);
  // Roses stand in open water. Where the water is heavily constrained (no clear sea in the middle of the
  // frame to hold half a big rose) they may stand on open land, clear of the coast by the same measure.
  // `built`, while they are placed there, is the px to the nearest built-up area.
  let landOk = false, built = null;
  const open = (x, y) => (landOk ? Math.max(field.at(x, y), field.depth(x, y)) : field.at(x, y));
  const free = (x, y) => Math.min(open(x, y), edge(x, y), built ? built(x, y) : Infinity, ...occupied.map((o) => Math.hypot(x - o.x, y - o.y) - o.r));
  const roseBlocked = (x, y, size) => (landOk ? x - size * 0.46 < 0 || y - size * 0.46 < 0 || x + size * 0.46 > W || y + size * 0.46 > H : field.footprintBlocked(x, y, size, size));

  // Cartouche: in the corner it is set to (top right unless told otherwise), however the coast runs.
  const cw = cartoucheSprite.sizePx, ch = cw * cartoucheSprite.img.height / cartoucheSprite.img.width, m = 22;
  const cartoucheCorner = cornerOf(world.cartouchePos, DEFAULT_CARTOUCHE_CORNER);
  // where the scale bar stands in the same corner, the cartouche sits beyond it; the bar is lifted clear (scalePlace)
  const cartouche = world.pinned === false ? { x: -4 * W, y: -4 * H, w: cw, h: ch }
    : { x: cartoucheCorner[1] === 'l' ? m : W - m - cw, y: cartoucheCorner[0] === 't' ? m : H - m - ch, w: cw, h: ch };
  if (world.pinned !== false) occupied.push({ x: cartouche.x + cw / 2, y: cartouche.y + ch / 2, r: Math.hypot(cw, ch) / 2 });

  let centre, nodes, roseDraws, bareHubs = [];
  // Lattice centre: the clearest open-sea cell in the middle of the frame; the big rose sits on it.
  if (!sheetRoses) {
    const central = field.cells.filter((c) => c.x > W * 0.25 && c.x < W * 0.75 && c.y > H * 0.25 && c.y < H * 0.8);
    landOk = Math.max(...central.map((c) => free(c.x, c.y))) < bigRose.sizePx * LAND_ROSE;
  }
  // the built-up areas whose long side on screen is at least half the URBAN_PX that washes them: roses on
  // land and the relief keep clear of them
  const urban = landOk || reliefWanted() ? indexOf(data).urban.filter((u) => Math.max(u.box.x1 - u.box.x0, u.box.y1 - u.box.y0) * 2 >= URBAN_PX) : [];
  // on land the towns are still to be placed, so the roses keep clear of their places for now, and of
  // the built-up areas, whose city plans and washes they would cover
  const places = new Set();
  if (landOk) for (const { xy: [x, y] } of data.places) if (x > -LAND_ROSE_TOWN && x < W + LAND_ROSE_TOWN && y > -LAND_ROSE_TOWN && y < H + LAND_ROSE_TOWN) { const o = { x, y, r: LAND_ROSE_TOWN }; places.add(o); occupied.push(o); }
  // a point of interest is lettered whatever the view, so the roses and the beasts keep clear of it, on sea too
  for (const { xy: [x, y] } of data.lesser.filter((l) => l.poi && !l.mark)) occupied.push({ x, y, r: POI_ROOM });
  if (landOk && urban.length) built = distanceTo(data, urban.map((u) => u.poly));
  if (sheetRoses) {
    ({ centre, nodes, roseDraws, bareHubs } = sheetRoses);
    for (const r of roseDraws) occupied.push({ x: r.x, y: r.y, r: r.size / 2 + (r.size > 200 ? 0 : 10) });
  } else {
    const central = field.cells.filter((c) => c.x > W * 0.25 && c.x < W * 0.75 && c.y > H * 0.25 && c.y < H * 0.8);
    centre = central.reduce((a, b) => (free(b.x, b.y) > free(a.x, a.y) ? b : a));
    const bigSize = Math.min(bigRose.sizePx, 2 * 0.95 * free(centre.x, centre.y));
    roseDraws = [{ sprite: bigRose, x: centre.x, y: centre.y, size: bigSize }];
    occupied.push({ x: centre.x, y: centre.y, r: bigSize / 2 });

    // Circle radius: the one that puts the most nodes in water clear enough for a small rose.
    const ring = (R) => Array.from({ length: RHUMB_NODES }, (_, i) => {
      const a = (i * 2 * Math.PI) / RHUMB_NODES;
      return { x: centre.x + R * Math.cos(a), y: centre.y + R * Math.sin(a) };
    });
    const roseRoom = smallSize / 2 + 6;
    nodes = []; let bestCount = -1;
    for (let R = Math.round(H * 0.36); R <= H * 0.62; R += 8) {
      const n = ring(R), count = n.filter((p) => free(p.x, p.y) >= roseRoom).length;
      if (count >= bestCount) { bestCount = count; nodes = n; }
    }

    // Small roses: the clearest lattice nodes that hold the sprite, each rose of the pack in turn.
    const nodeRank = nodes.map((n) => ({ ...n, c: free(n.x, n.y) })).filter((n) => n.c >= roseRoom).sort((a, b) => b.c - a.c);
    for (const n of nodeRank) {
      if (roseDraws.length >= 4) break;
      const sprite = ringRoses[(roseDraws.length - 1) % ringRoses.length];
      if (free(n.x, n.y) < roseRoom || roseBlocked(n.x, n.y, sprite.sizePx)) continue;
      roseDraws.push({ sprite, x: n.x, y: n.y, size: sprite.sizePx });
      occupied.push({ x: n.x, y: n.y, r: sprite.sizePx / 2 + 10 });
    }

  }
  // a rose drawn no bigger than its `-small` sibling's own size is drawn as that sibling, when the set has it:
  // the full drawing's outer work (the Catalan rose's wind names) would leave its star too small to read
  roseDraws = roseDraws.map((r) => {
    const sib = roses.find((s) => s.pack === r.sprite.pack && s.id === `${r.sprite.id}-small`);
    return sib && r.size <= sib.sizePx ? { ...r, sprite: sib } : r;
  });

  if (places.size) occupied.splice(0, occupied.length, ...occupied.filter((o) => !places.has(o)));
  built = null;

  // Towns, lower scalerank first, >= TUNE.townGap apart. The selected town sprites fall into families
  // by pack and style, and the tower is one when chosen; each town keeps one family, picked by its
  // name, save that the tower, plain at its first size, stands only for the smallest towns (SMALL_TOWN).
  // A sprite whose manifest names towns (`only`: Venice's halo of rays) is kept out of its family's
  // pool and drawn for those towns alone.
  const boxes = [obb(cartouche.x + cw / 2, cartouche.y + ch / 2, 0, cw / 2, ch / 2)];
  for (const r of roseDraws) boxes.push(obb(r.x, r.y, 0, r.size * 0.42, r.size * 0.42));
  // the sheets' beasts were fixed before the lettering, so names and towns give way to them
  for (const m of sheetBeasts?.monsters ?? []) boxes.push(obb(m.x, m.y, 0, m.size * 0.45, m.size * (m.sprite.img.height / m.sprite.img.width) * 0.45));
  for (const sh of sheetBeasts?.ships ?? []) boxes.push(obb(sh.x, sh.y, 0, sh.size / 2, sh.size / 2));
  const worldNames = placeWorldNames(data, ctx, boxes, { continents: world.continents ?? false, regions: world.regions ?? 'off', regionNames: world.regionNames, regionStyle: world.regionStyle, continentsEnd: world.continentsEnd, regionsEnd: world.regionsEnd });
  // a chart's own land figures: names and towns give way to them, and, past the beasts in `boxes`, so do the hills (occupied);
  // a continent's or region's name, lettered across the land, does not
  for (const f of sheetBeasts?.figures ?? []) boxes.push(obb(f.x, f.y, 0, f.size / 2, (f.size * (f.sprite.img.height / f.sprite.img.width)) / 2));
  const special = new Map((sprites.towns ?? []).flatMap((s) => (s.only ?? []).map((name) => [name, s])));
  const families = [...(sprites.towns ?? []).filter((s) => !s.only).reduce((m, s) => m.set(`${s.pack}/${s.style}`, [...(m.get(`${s.pack}/${s.style}`) ?? []), s]), new Map()).values()];
  if (sprites.tower ?? !families.length) families.push(null); // null: the towers drawn in code
  const towerIds = sprites.towers?.length ? sprites.towers : ['tower'];
  const towns = [];
  const sorted = families.length || special.size ? [...data.places].sort((a, b) => a.rank - b.rank || b.pop - a.pop) : [];
  // cities first: they are ground, drawn under the ornaments, and their boxes make the icons and names give way
  const cities = new Set(), cityBoxes = new Set();
  for (const p of sorted) {
    const c = cityOf(p, data.proj, data.land);
    if (!c) continue;
    const { x0, y0, x1, y1 } = { x0: Math.max(0, c.box.x0), y0: Math.max(0, c.box.y0), x1: Math.min(W, c.box.x1), y1: Math.min(H, c.box.y1) };
    const box = obb((x0 + x1) / 2, (y0 + y1) / 2, 0, (x1 - x0) / 2, (y1 - y0) / 2);
    towns.push({ x: p.xy[0], y: p.xy[1], size: townScale(p, world.townSize), red: p.rank <= 2, name: p.name, rank: p.rank, labelY: Math.max(40, c.box.y0 - 4), city: c, box });
    boxes.push(box); cityBoxes.add(box);
    cities.add(p);
  }
  for (const p of sorted) {
    const [px, py] = p.xy;
    if (cities.has(p) || px < 8 || py < 8 || px > W - 8 || py > H - 8) continue;
    if (towns.some((t) => !t.city && Math.hypot(t.x - px, t.y - py) < TUNE.townGap)) continue;
    if (!families.length && !special.has(p.name)) continue; // only the named towns' own drawings chosen
    const fit = townGrandeur(p) < SMALL_TOWN || families.every((f) => !f) ? families : families.filter(Boolean);
    // the town's own drawing, whatever the view: its family and variant follow from its name, so a
    // zoom or a pan never redraws it as another (townVariant)
    const pick = townPick(p.name), family = fit[pick % fit.length], size = townScale(p, world.townSize);
    const sprite = special.get(p.name) ?? (family && townVariant(family, p, pick >>> 8)), tower = !sprite && TOWER_BY_ID.get(towerIds[(pick >>> 8) % towerIds.length]);
    const base = (sprite ? townHeight(sprite) : TOWER_H) * size, ground = footprint(p, data.proj);
    const th = Math.max(base, Math.min(ICON_MAX, ICON_GROW * ground.extent));
    const [x, y] = standOf(p, th, sprite ? ((th / 2) * sprite.img.width) / sprite.img.height : (th * tower.w) / TOWER_H, field, ground.rings);
    const icon = sprite
      ? obb(x, y - th / 2, 0, ((th / 2) * sprite.img.width) / sprite.img.height, th / 2)
      : obb(x, y - th / 2, 0, (th * tower.w) / TOWER_H, th / 2); // the tower, its widest part
    if (boxes.some((b) => obbOverlap(b, icon))) continue;
    towns.push({ x, y, size, h: th, family, red: p.rank <= 2, name: p.name, rank: p.rank, labelY: y - th - 6, icon, ...(p.quiet && { quiet: true }), ...(sprite ? { sprite } : { tower: tower.id }) });
    boxes.push(icon);
  }
  // the landmark peaks (peaks.mjs), in ink, after the towns and before the names, so a name gives way to the ink mark
  const barCorner = cornerOf(world.scalePos, DEFAULT_SCALE_CORNER);
  const bar = world.scaleBar ? scaleBox(barCorner, world.pinned !== false && barCorner === cartoucheCorner ? cartouche.h + 10 : 0) : null;
  // (the ink mark may stand on a city's wash, as a tower does, but never on a town, a city's plan or a name)
  const peakBoxes = new Map(); // each peak's own box among `boxes`
  const pinned = [boxes[0], bar]; // the cartouche and the scale bar, which lie on the window over the map
  const peakBlocked = ({ x0, y0, x1, y1 }, stops = () => true) => {
    const b = obb((x0 + x1) / 2, (y0 + y1) / 2, 0, (x1 - x0) / 2, (y1 - y0) / 2);
    return [...boxes, ...(bar ? [bar] : [])].some((o) => !peakBoxes.has(o) && stops(o) && obbOverlap(o, b));
  };
  const peakSprites = world.peaks ? placePeaks((box) => peakBlocked(box), field, data.proj) : [];
  for (const p of peakSprites) { const b = obb(p.x, p.y, 0, p.size / 2, p.h / 2); boxes.push(b); peakBoxes.set(b, p); }
  // each peak's name beside it, right or else left, in the chart's italic, when asked for (`peakNames`), clear of
  // what is placed and of the scale bar; the names after give way to it
  const peakNames = [];
  const letterPeaks = () => { if (world.peakNames) for (const p of peakSprites) {
    ctx.font = `italic ${PEAK_NAME_SIZE}px "${STYLE.font}"`;
    const tw = ctx.measureText(p.peak.name).width;
    for (const side of [1, -1]) {
      const x = p.x + side * (p.size / 2 + 4 + tw / 2), y = p.y + p.h * 0.2, box = obb(x, y, 0, tw / 2 + 2, PEAK_NAME_SIZE / 2 + 1);
      if (!obbInside(box) || boxes.some((b) => obbOverlap(b, box)) || (bar && obbOverlap(bar, box))) continue;
      boxes.push(box); peakNames.push({ text: p.peak.name, x, y, box });
      break;
    }
  } };
  if (world.peaks === 'ink') letterPeaks();

  // Names, lettered by coast-wright: seas, then the metros (a town of size 1 or more, or a city),
  // then countries along their coasts, then the other towns above their towers; a country once, on
  // its longest stretch that fits. Earlier names win an overlap, so a country, which has other
  // stretches to go to, gives way to a metro, which has nowhere else; a name that meets an
  // ornament or leaves the canvas is dropped.
  const named = (n) => ({ ...n, size: n.kind === 'sea' ? (n.rank <= 1 ? 22 : n.rank <= 3 ? 18 : 15) : n.rank <= 2 ? 17 : 14 });
  const townName = (t) => ({ text: t.name, at: data.proj.invert(t.x, t.labelY), size: t.rank <= 1 ? 17 : t.rank <= 2 ? 15 : 13, red: t.red, own: t.box, plate: !!t.city });
  const metro = (t) => t.city || t.size >= 1;
  const lettering = [
    ...data.names.filter((n) => n.kind === 'sea').map(named),
    ...towns.filter((t) => metro(t) && !t.quiet).map(townName),
    ...data.names.filter((n) => n.kind !== 'sea').flatMap((n) => (n.kind === 'coast' ? coastChunks(n, data.proj, boxOf) : [n])).map(named),
    ...towns.filter((t) => !metro(t) && !t.quiet).map(townName),
  ];
  const opts = letterOptions(data);
  const names = [];
  const pois = placeLesser(data, field, boxes, ctx, towns, names, true, cityBoxes);
  for (const n of lettering) {
    if (n.kind === 'coast' && names.some((m) => m.kind === 'coast' && m.text === n.text)) continue; // once a view
    if (n.water && names.some((m) => m.water && m.text === n.text)) continue; // a cell's water, once a view
    const [p] = place(ctx, [n], data.proj.toPx, opts);
    if (!p) continue;
    const box = placedBox(p); // coast-wright's corners, as an oriented box
    // a city's name sits on its own plan; seas and coasts are lettered over any city's water
    if (!obbInside(box) || boxes.some((b) => b !== n.own && !(n.kind && cityBoxes.has(b)) && obbOverlap(b, box))) continue;
    if (n.water && bar && obbOverlap(bar, box)) continue; // a cell's water is lettered clear of the scale bar
    boxes.push(box);
    names.push({ ...n, x: box.cx, y: box.cy, r: Math.max(box.hw, box.hh), box });
  }
  const lesser = [...pois, ...(families.length ? placeLesser(data, field, boxes, ctx, towns, names, false) : [])];
  // the names all placed, each peak takes its full size where it finds room
  if (world.peaks !== 'ink') {
    growPeaks(peakSprites, (box) => peakBlocked(box, (o) => !pinned.includes(o)), field, data); // a mountain slides under what is pinned rather than shrink beside it
    for (const [b, p] of peakBoxes) { if (peakSprites.includes(p)) Object.assign(b, obb(p.x, p.y, 0, p.size / 2, p.h / 2)); else { boxes.splice(boxes.indexOf(b), 1); peakBoxes.delete(b); } }
    letterPeaks();
  }
  for (const b of boxes.slice(1 + roseDraws.length + (sheetBeasts ? sheetBeasts.monsters.length + sheetBeasts.ships.length : 0)).filter((b) => !cityBoxes.has(b))) occupied.push({ x: b.cx, y: b.cy, r: Math.max(b.hw, b.hh) * 0.6 });
  // hills and mountains (relief.mjs), seeded once: each range takes one of the mountain styles selected
  // and the Catalan sprites stand on the hills; all clear of what is placed so far and of the built-up
  // areas washed on the land
  const blocked = (x0, y0, x1, y1, counts = () => true) => {
    const b = obb((x0 + x1) / 2, (y0 + y1) / 2, 0, (x1 - x0) / 2, (y1 - y0) / 2);
    return boxes.some((o) => counts(o) && obbOverlap(o, b)) || (bar && obbOverlap(bar, b)) || urban.some((u) => meets({ x0, y0, x1, y1 }, u.box)) || onLake(x0, y0, x1, y1);
  };
  // a drawn lake is water: no mountain or hill stands on it, at its box's corners, edge middles or centre
  const lakes = drawnLakes(data);
  const onLake = (x0, y0, x1, y1) => lakes.length > 0 && [x0, (x0 + x1) / 2, x1].some((x) => [y0, (y0 + y1) / 2, y1].some((y) => inLake(lakes, data.proj.invert(x, y))));
  // a range's peak behind a landmark peak stays, its foot no lower, and the landmark is drawn over it; one in front,
  // and any hill under it, gives way
  const behind = (y1) => (o) => !peakBoxes.has(o) || peakBoxes.get(o).ink || y1 > peakFoot(o.cy, 2 * o.hh);
  const relief = reliefWanted() ? clearOf(reliefFor(data.proj, data.land), blocked, (x0, y0, x1, y1) => blocked(x0, y0, x1, y1, behind(y1))) : null;
  const mountains = [...peakSprites.map(({ box, ...m }) => m), ...(relief ? placeHillSprites(relief.humps, sprites.mountains ?? [], blocked, field, data.proj) : [])];

  // Monsters: farthest-first on the open-water field, >= MONSTER_GAP apart, in the view's cast order
  // (heavier sprites tend to come first).
  const monsterSprites = castOrder(sprites.monsters, world.seed);
  const monsters = sheetBeasts ? sheetBeasts.monsters : [];
  for (const sprite of sheetBeasts ? [] : monsterSprites) {
    if (monsters.length >= TUNE.monsterMax) break;
    const aspect = sprite.img.height / sprite.img.width;
    const ranked = field.cells
      .filter((c) => c.land > 0 && monsters.every((mo) => Math.hypot(mo.x - c.x, mo.y - c.y) >= MONSTER_GAP))
      .map((c) => ({ ...c, c: free(c.x, c.y) }))
      .sort((a, b) => b.c - a.c);
    for (const cand of ranked) {
      const size = Math.min(sprite.sizePx, cand.c * 2 * 0.85);
      if (size < sprite.sizePx * 0.65) break; // farthest-first: nothing clearer remains
      if (field.footprintBlocked(cand.x, cand.y, size, size * aspect)) continue;
      if (boxes.some((b) => obbOverlap(b, obb(cand.x, cand.y, 0, size * 0.45, size * aspect * 0.45)))) continue;
      monsters.push({ sprite, x: cand.x, y: cand.y, size, flip: monsters.length % 2 === 1 });
      occupied.push({ x: cand.x, y: cand.y, r: size * 0.5 });
      break;
    }
  }

  // Ships: coastal water, spread out, heading along the nearest coast; in the view's cast order, all alike.
  const shipSprites = castOrder(sprites.ships, world.seed == null ? null : world.seed ^ 0x5eed, () => 1);
  const ships = sheetBeasts ? sheetBeasts.ships : [];
  for (const sprite of sheetBeasts ? [] : shipSprites) {
    if (ships.length >= TUNE.shipMax) break;
    const cand = field.cells
      .filter((c) => c.land >= 24 && c.land <= 72 && free(c.x, c.y) >= sprite.sizePx * 0.5 &&
        !field.footprintBlocked(c.x, c.y, sprite.sizePx, sprite.sizePx * sprite.img.height / sprite.img.width) &&
        boxes.every((b) => !obbOverlap(b, obb(c.x, c.y, 0, sprite.sizePx / 2, sprite.sizePx / 2))))
      .map((c) => ({ ...c, spread: Math.min(...occupied.map((o) => Math.hypot(o.x - c.x, o.y - c.y) - o.r)) }))
      .sort((a, b) => b.spread - a.spread)[0];
    if (!cand) continue;
    const [gx, gy] = field.grad(cand.x, cand.y);
    let tx = -gy, ty = gx;
    const back = tx < 0;
    if (back) { tx = -tx; ty = -ty; }
    const flip = back !== (sprite.heading === 'left'); // a sprite drawn bow-left is mirrored to sail right
    const tilt = Math.max(-0.26, Math.min(0.26, Math.atan2(ty, tx)));
    ships.push({ sprite, x: cand.x, y: cand.y, size: sprite.sizePx, flip, tilt });
    occupied.push({ x: cand.x, y: cand.y, r: sprite.sizePx * 0.6 + 120 });
  }

  // automatic, the typed title stands in where the view has no name in it
  const title = world.pinTitle?.toUpperCase() || (world.autoTitle && viewTitle(data, towns.filter((t) => names.some((n) => n.text === t.name)), world.regions === 'english' ? 1 : 0, lesser.filter((l) => l.poi), world.regionNames).toUpperCase()) || world.title || 'PORTOLANI';
  return { field, boxes, occupied, centre, nodes, sheets: world.sheets, roseDraws, bareHubs, towns, lesser, names, peakNames, worldNames, monsters, ships, figures: sheetBeasts?.figures ?? [], mountains, relief, cartouche: { ...cartouche, sprite: cartoucheSprite, title }, cartouchePos: cartoucheCorner };
}

// ---------------------------------------------------------------- drawing

// The paper under the map. Every mark in it (the mottling, the fibre grain, the foxing) is fixed to the
// earth, so it travels with the map as it pans, turns and zooms; only the rim's vignette stays on the
// window, as the frame. On a cylindrical projection the map is the projection's plane, scaled and
// moved, so the marks are painted in that plane: world tiles PAPER_TILE px wide at zoom level n,
// each seeded by its place (wrapping round the world with the map), and drawn through the same
// scale, offset and turn as the land. Between levels the tiles of n and n + 1 are cross-faded, so the
// spots keep their size on screen as the map zooms. An azimuthal projection has no such plane (a pan
// turns the globe under the window), so there the paper is plain, with a grain too fine to read as a
// spot. `paintPaper` paints the window's paper for a view, and `paperSheet` keeps it as a canvas: every
// repaint of the parchment (the ground, the cartouche's panel, the scale bar's) is one of the two.
const PAPER_TILE = 512, PAPER_RES = 256, PAPER_SEED = 1539, PAPER_TILES_KEPT = 192;
const MOTTLE = [[64, 0.22], [16, 0.12]]; // cell, plane px, and how strongly it's multiplied in: the soft blotches and the finer cloud
const paperHash = (...xs) => {
  let h = PAPER_SEED;
  for (const x of xs) { h = Math.imul(h ^ (x | 0), 0x9e3779b1); h ^= h >>> 15; }
  h = Math.imul(h ^ (h >>> 13), 0x85ebca6b);
  return (h ^ (h >>> 16)) >>> 0;
};
const wrapIndex = (i, n) => ((i % n) + n) % n;

function makePaper(tone) {
  const rnd = mulberry32(PAPER_SEED);
  const grain = createCanvas(PAPER_RES, PAPER_RES), gg = grain.getContext('2d'), gi = gg.createImageData(PAPER_RES, PAPER_RES);
  for (let i = 0; i < PAPER_RES * PAPER_RES; i++) { const v = 235 + rnd() * 20; gi.data.set([v, v, v * 0.98, 255], i * 4); }
  gg.putImageData(gi, 0, 0);
  const vignette = createCanvas(W, H), vgc = vignette.getContext('2d');
  const vg = vgc.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, Math.hypot(W, H) * 0.55);
  vg.addColorStop(0, hexA(STYLE.rim, 0));
  vg.addColorStop(0.7, hexA(STYLE.rim, 0.45));
  vg.addColorStop(1, hexA('#8a6a3a', 0.75));
  vgc.fillStyle = vg; vgc.fillRect(0, 0, W, H);
  return { tone, grain, vignette, tiles: new Map(), sheet: null, key: null, plain: null };
}

// Foxing: the rust spots a world tile's seed puts in it, in plane px from its corner
function foxing(n, i, j) {
  const rnd = mulberry32(paperHash(n, wrapIndex(i, 2 ** n), j, 7)), spots = [];
  for (let s = Math.floor(rnd() * 4); s > 0; s--) {
    const x = rnd() * PAPER_TILE, y = rnd() * PAPER_TILE, r = 3 + rnd() * 9;
    for (let k = 3 + Math.floor(rnd() * 4); k > 0; k--) spots.push([x + (rnd() - 0.5) * r * 2.5, y + (rnd() - 0.5) * r * 2.5, r * (0.3 + rnd() * 0.8)]);
  }
  return spots;
}

// One world tile's paper: the tone, the mottling multiplied in, and the foxing over it, the tile's own
// spots and those of its neighbours that reach over its edge. The mottling's lattice is the world's, so
// two tiles agree where they meet.
function paperTile(paper, n, i, j) {
  const key = `${n}/${wrapIndex(i, 2 ** n)}/${j}`;
  let c = paper.tiles.get(key);
  if (c) { paper.tiles.delete(key); paper.tiles.set(key, c); return c; }
  const R = PAPER_RES, f = R / PAPER_TILE;
  c = createCanvas(R, R);
  const g = c.getContext('2d');
  g.fillStyle = paper.tone; g.fillRect(0, 0, R, R);
  const PAD = 2; // lattice points past each edge, so a smoothing filter wider than bilinear still agrees at the seam
  for (const [cell, alpha] of MOTTLE) {
    const per = PAPER_TILE / cell, across = 2 ** n * per, side = per + 1 + 2 * PAD;
    const n0 = createCanvas(side, side), ng = n0.getContext('2d'), img = ng.createImageData(side, side);
    for (let b = 0; b < side; b++) for (let a = 0; a < side; a++) {
      const v = 200 + (paperHash(n, wrapIndex(i * per + a - PAD, across), j * per + b - PAD, cell) / 4294967296) * 55;
      img.data.set([v, v * 0.97, v * 0.9, 255], (b * side + a) * 4);
    }
    ng.putImageData(img, 0, 0);
    const px = cell * f; // a lattice cell in tile px; pixel centre a lands on the tile's lattice line a - PAD
    g.save();
    g.globalCompositeOperation = 'multiply'; g.globalAlpha = alpha;
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(n0, -(PAD + 0.5) * px, -(PAD + 0.5) * px, side * px, side * px);
    g.restore();
  }
  g.save(); g.scale(f, f);
  for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
    for (const [sx0, sy0, sr] of foxing(n, i + di, j + dj)) {
      const sx = sx0 + di * PAPER_TILE, sy = sy0 + dj * PAPER_TILE;
      if (sx + sr < 0 || sy + sr < 0 || sx - sr > PAPER_TILE || sy - sr > PAPER_TILE) continue;
      const fg = g.createRadialGradient(sx, sy, 0, sx, sy, sr);
      fg.addColorStop(0, 'rgba(150,100,45,0.32)');
      fg.addColorStop(0.6, 'rgba(160,110,50,0.18)');
      fg.addColorStop(1, 'rgba(160,110,50,0)');
      g.fillStyle = fg;
      g.beginPath(); g.arc(sx, sy, sr, 0, Math.PI * 2); g.fill();
    }
  }
  g.restore();
  paper.tiles.set(key, c);
  if (paper.tiles.size > PAPER_TILES_KEPT) paper.tiles.delete(paper.tiles.keys().next().value);
  return c;
}

// Paint the window's paper for `proj`, the projection the map is drawn through, onto `g` in window px,
// within `rect` ({ x0, y0, x1, y1 }) or the whole window. A moving frame paints straight onto the map's
// canvas: a sheet painted and then copied each frame costs a second pass over the window.
function paintPaper(g, paper, proj, rect = null) {
  if (!anchoredPaper(proj)) {
    const c = paperSheet(paper, null), r = rect ?? { x0: 0, y0: 0, x1: W, y1: H };
    g.drawImage(c, r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0, r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0);
    return;
  }
  g.save();
  if (rect) { g.beginPath(); g.rect(rect.x0, rect.y0, rect.x1 - rect.x0, rect.y1 - rect.y0); g.clip(); }
  const z = Math.log2((proj.k * 2 * Math.PI) / 512), n = Math.max(0, Math.floor(z)), t = Math.max(0, z - n);
  const turned = proj.bearing ? Math.hypot(W, H) / 2 : 0, hx = turned || W / 2, hy = turned || H / 2;
  // level m's frame: plane px of level m (512 * 2^m round the world) onto the window; returns the plane rect it shows
  const frame = (m) => {
    const km = (512 * 2 ** m) / (2 * Math.PI), s = proj.k / km, cx = proj.lonCenter * RAD * km, cy = -proj.y0 * km;
    g.translate(W / 2, H / 2); if (proj.bearing) g.rotate(-proj.bearing * RAD); g.scale(s, s); g.translate(-cx, -cy);
    return { x0: cx - hx / s, x1: cx + hx / s, y0: cy - hy / s, y1: cy + hy / s };
  };
  g.globalCompositeOperation = 'source-over';
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'low'; // bilinear: the tiles are smooth, and a moving frame paints them twice
  for (const [m, alpha] of [[n, 1], [n + 1, t]]) {
    if (alpha < 1 / 64) continue; // too faint to see: a pass saved
    g.save();
    const r = frame(m);
    g.globalAlpha = alpha;
    for (let j = Math.floor(r.y0 / PAPER_TILE); j * PAPER_TILE < r.y1; j++) for (let i = Math.floor(r.x0 / PAPER_TILE); i * PAPER_TILE < r.x1; i++) {
      g.drawImage(paperTile(paper, m, i, j), i * PAPER_TILE, j * PAPER_TILE, PAPER_TILE + 0.5, PAPER_TILE + 0.5); // half a px over, so no hairline shows between tiles
    }
    g.restore();
  }
  g.save();
  const r = frame(n);
  g.globalAlpha = 0.5; g.globalCompositeOperation = 'multiply';
  g.fillStyle = grainOf(g, paper); g.fillRect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0);
  g.restore();
  // the vignette toward the rim: the frame, which stays on the window
  g.globalCompositeOperation = 'multiply';
  g.drawImage(paper.vignette, 0, 0);
  g.restore();
}
const anchoredPaper = (proj) => proj && !proj.cap && Number.isFinite(proj.y0);
const grainOf = (g, paper) => (paper.grainPattern ??= g.createPattern(paper.grain, 'repeat')); // a pattern serves any context, so one per paper

// The window's paper (W x H) as a canvas, for `proj`; with no projection, the plain paper (a phone card's).
// The last one painted is kept, so a stop's ground, cartouche and scale bar share one.
function paperSheet(paper, proj) {
  if (!anchoredPaper(proj)) {
    if (paper.plain) return paper.plain;
    const c = createCanvas(W, H), g = c.getContext('2d');
    g.fillStyle = paper.tone; g.fillRect(0, 0, W, H);
    g.globalAlpha = 0.5; g.globalCompositeOperation = 'multiply';
    g.fillStyle = grainOf(g, paper); g.fillRect(0, 0, W, H);
    g.globalAlpha = 1; g.drawImage(paper.vignette, 0, 0);
    return (paper.plain = c);
  }
  const key = [proj.k.toPrecision(12), wrapLon(proj.lonCenter).toFixed(9), proj.y0.toFixed(12), proj.bearing ?? 0].join(); // to a hair, so a view wrapped or clamped on its way is the same view
  if (paper.key === key) return paper.sheet;
  const c = (paper.sheet ??= createCanvas(W, H)), g = c.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  paintPaper(g, paper, proj);
  paper.key = key;
  return c;
}

// ---------------------------------------------------------------- culling

// The scene-px rectangle a view paints, padded so strokes and antialiasing at the edge survive.
function viewRect(g, view, pad = 16) {
  const s = view.scale;
  return { x0: view.x - pad, y0: view.y - pad, x1: view.x + g.canvas.width / s + pad, y1: view.y + g.canvas.height / s + pad };
}
const disc = (r, x, y, rad) => x + rad > r.x0 && x - rad < r.x1 && y + rad > r.y0 && y - rad < r.y1;
const meets = (r, b) => b.x1 > r.x0 && b.x0 < r.x1 && b.y1 > r.y0 && b.y0 < r.y1;

// Coast split into short runs so a view walks only its own.
const COAST_RUN = 64;
function coastRuns(line) {
  const runs = [];
  for (let i = 0; i < line.length - 1; i += COAST_RUN) runs.push(line.slice(i, i + COAST_RUN + 2)); // one shared segment keeps every join
  return runs;
}

// The houses standing in the washes `ws` (a footprint and its ramp in), within the scene-px
// rectangle `r`: one to a cell of a HOUSE_GAP lattice anchored at 0N 0E, so it is fixed to the
// map, set off in its cell by its own hash; standing on land, wholly in a footprint and off every
// city plan.
// x, y, width and seed per house, as drawHouses takes them; a house is as solid as its wash is in.
const HOUSE_GAP = 9;
const housesMemo = new WeakMap();
function housesIn(ws, data, field, plans, r) {
  const [ax, ay] = data.proj.project(0, 0), G = HOUSE_GAP, out = [], seen = new Set();
  const memo = housesMemo.get(data) ?? new Map();
  housesMemo.set(data, memo);
  for (const { u, ramp } of ws) {
    if (ramp < 0.35) continue;
    let rs = memo.get(u.poly);
    if (!rs) memo.set(u.poly, rs = pxRings(u.poly.map((ring) => ring.map(([lon, lat]) => data.proj.project(lon, lat)))));
    const x0 = Math.max(u.box.x0, r.x0 - G), x1 = Math.min(u.box.x1, r.x1 + G), y0 = Math.max(u.box.y0, r.y0 - G), y1 = Math.min(u.box.y1, r.y1 + G);
    for (let j = Math.floor((y0 - ay) / G); j <= Math.ceil((y1 - ay) / G); j++) for (let i = Math.floor((x0 - ax) / G); i <= Math.ceil((x1 - ax) / G); i++) {
      const key = `${i},${j}`;
      if (seen.has(key)) continue;
      const h = seedOf(key) >>> 0, f = (k) => ((h >>> k) & 1023) / 1024;
      const x = ax + (i + 0.15 + 0.7 * f(0)) * G, y = ay + (j + 0.25 + 0.6 * f(10)) * G;
      // the house's box, a stroke and a wobble wide, by its corners and the middles of its sides
      const w = G * (0.5 + 0.2 * f(5)), bx0 = x - w * 0.65 - 1.5, bx1 = x + w * 1.3 + 1.5, by0 = y - w * 1.45 - 1.5, by1 = y + 1.5;
      const rim = [[bx0, by1], [x, by1], [bx1, by1], [bx1, y - w], [bx1, by0], [x, by0], [bx0, by0], [bx0, y - w]];
      if (f(20) > 0.45 + 0.5 * ramp || !field?.isLand(x, y) || !rim.every(([cx, cy]) => insideRings(rs, cx, cy))) continue;
      if (plans.some((t) => insideRings(t.city.px ??= pxRings(t.city.rings), x, y))) continue;
      seen.add(key);
      out.push(x, y, w, f(15));
    }
  }
  return out;
}

// Land and coast runs with px bounding boxes.
const indexes = new WeakMap();
function indexOf(data) {
  let ix = indexes.get(data);
  if (ix) return ix;
  const px = (ring) => ring.map(([lon, lat]) => data.proj.project(lon, lat));
  const land = data.land.map((poly) => ({ poly, box: boxOf(px(poly[0])) }));
  const coast = data.coastLL.flatMap(coastRuns).map((run) => ({ run, box: boxOf(px(run)) }));
  const urban = (data.urban ?? []).map((poly) => ({ poly, box: boxOf(px(poly.flat())) })); // a footprint's pieces are rings of one poly
  ix = { land, coast, urban };
  indexes.set(data, ix);
  return ix;
}

// A sheet's width in windows at `zoom`. A band's sheets are one to two windows wide; the world band's may be far narrower.
// A grid sheet is measured by its band's width, whatever it is clipped to at the date line; a curated or world sheet by its extent.
const sheetWindows = (sh, zoom) => (zoom == null ? Infinity : (sh.curated || sh.band === WORLD_BAND.band ? sh.extent.east - sh.extent.west : ATLAS_BANDS.find((b) => b.band === sh.band).width) / (WINDOW_DEG / 2 ** zoom));
// The ink of a ray of `kind` (0 a wind) from a sheet `across` windows wide, 0 to 1: a sheet seen narrower than a window
// (a curated chart in the world band) packs its ring and every line from it onto less of the page, so its half and quarter winds fade out between one window wide and half of one. The eight winds always stay.
const FINER = [0.5, 1];
const finerInk = (kind, across = Infinity) => (kind === 0 ? 1 : Math.max(0, Math.min(1, (across - FINER[0]) / (FINER[1] - FINER[0]))));
// The same ray's ink in a moving frame `out` zoom levels wider than the stop that placed it: its sheet shrinks, so the
// finer winds fade by the rule above at the live width, and the eight winds over the halving after. Lines of no sheet
// (`across` infinite) fade as those of one two windows wide. Zoomed in, a ray keeps the stop's ink.
export function movingInk(kind, across, out) {
  if (!(out > 0)) return finerInk(kind, across);
  const placed = Number.isFinite(across) ? across : 2, live = placed / 2 ** out;
  return kind === 0 ? Math.max(0, Math.min(1, (2 * live) / Math.min(placed, FINER[0]) - 1)) : Math.min(finerInk(kind, across), finerInk(kind, live));
}
// The ink of a beast, a ship, a land figure, a hill or a tree `out` zoom levels wider than its stop: shrunk, they crowd into a blot.
// Those of the world band stand on one page at every zoom, so they stay.
export const beastInk = (band, out) => (band === WORLD_BAND.band ? 1 : Math.max(0, Math.min(1, 1.5 - out)));

// Each node's rays as rhumb lines in [lon, lat], with px boxes for culling; reaching past the
// scene's far corner from any node.
const lattices = new WeakMap();
function latticeOf(scene, data) {
  let rays = lattices.get(scene);
  if (rays) return rays;
  rays = [];
  // Mercator radians at the equator, in degrees; never past half the world, where a ray would lap itself
  const reach = Math.min(180, (Math.hypot(W, H) * 1.5 / data.proj.k) * 180 / Math.PI);
  // a sheet's lines reach its page diagonal; a window's, past the scene's far corner
  const origins = scene.sheets
    ? scene.sheets.flatMap((sh) => { const across = sheetWindows(sh, scene.zoom); return [sh.circle, ...sh.circle.nodes].filter((n) => !inShadow(sh, n.lon, n.lat)).map((n) => ({ lon: n.lon, lat: n.lat, reach: sh.reach, shadow: sh.shadow, band: sh.inked, across })); })
    : [scene.centre, ...scene.nodes].map((n) => { const [lon, lat] = data.proj.invert(n.x, n.y); return { lon, lat, reach }; });
  // The Catalan Atlas rose's lines run at every zoom, beside the network of the sheets or the window
  // (docs/atlas/README.md, "Zoom bands"), as one more hub of the view's band: the reach of the sheet that
  // holds the rose at this zoom. The balance between hubs asked for in #199 is not written yet.
  // In the world band the rose is a node of the world's ring, whose lines are already there. `roseLines` false
  // (the `roselines` knob) leaves the rose to whatever sheet it falls in.
  if (scene.roseLines !== false && !origins.some((o) => Math.abs(o.lon - ATLAS_ROSE.lon) < 1e-9 && Math.abs(o.lat - ATLAS_ROSE.lat) < 1e-9)) origins.push({ lon: ATLAS_ROSE.lon, lat: ATLAS_ROSE.lat, reach: scene.roseReach ?? 180 });
  // A line runs its whole reach: it is never cut where another sheet lies (#199), except under the `cut`
  // overlap rule, where it stops at the edge of a smaller chart over its sheet (the sheet's shadow).
  const cut = scene.overlap === 'cut';
  for (const { lon, lat, reach, shadow, band, across } of origins) {
    for (let k = 0; k < RHUMB_RAYS; k++) {
      const kind = k % 4 === 0 ? 0 : k % 2 === 1 ? 1 : 2; // wind, quarter (red), half (green)
      const fine = finerInk(kind, across);
      if (fine <= 0) continue;
      const ray = rhumb([lon, lat], 90 + (k * 360) / RHUMB_RAYS, reach * Math.cos(lat * Math.PI / 180));
      for (const line of cutOut(ray, cut ? shadow : null)) rays.push({ kind, line, band, fine, across: across ?? Infinity, box: boxOf(line.map(([a, b]) => data.proj.project(a, b))) });
    }
  }
  lattices.set(scene, rays);
  return rays;
}

// The `plain` rendering: no images, so a rose and a cartouche frame drawn in code, in the ink of the day.
const PLAIN = [
  { id: 'rose-plain-large', kind: 'rose', sizePx: 300 },
  { id: 'rose-plain-small', kind: 'rose', sizePx: 110 },
  { id: 'cartouche-plain', kind: 'cartouche', sizePx: 340, panel: [0.034, 0.665, 0.953, 0.994] },
].map((s) => ({ ...s, pack: 'plain', key: `plain/${s.kind}`, plain: true, anchor: [0.5, 0.5], img: { width: 1031, height: 784 }, weight: 1 }));

function drawPlainRose(g, x, y, size) {
  const R = size / 2, w = Math.max(1, size / 150);
  g.save();
  g.translate(x, y);
  g.lineJoin = 'miter';
  g.strokeStyle = STYLE.ink;
  g.lineWidth = w;
  for (const r of [R, R * 0.86]) { g.beginPath(); g.arc(0, 0, r, 0, 2 * Math.PI); g.stroke(); }
  // 32 points: 4 cardinal, 4 inter-cardinal (red), 8 half-winds (green), 16 quarter-winds
  const ranks = [[4, 0, 0.8, STYLE.ink], [4, 45, 0.62, STYLE.windRed], [8, 22.5, 0.46, STYLE.windGreen], [16, 11.25, 0.32, STYLE.ink]];
  for (const [n, off, len, col] of ranks) {
    for (let i = 0; i < n; i++) {
      const step = 360 / n, a = ((i * step + off) % 360 - 90) * RAD, half = (step / 2) * 0.55 * RAD, r = R * len;
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(0, 0); g.lineTo(Math.cos(a - half) * r * 0.22, Math.sin(a - half) * r * 0.22);
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a + half) * r * 0.22, Math.sin(a + half) * r * 0.22);
      g.closePath(); g.fill();
    }
  }
  g.fillStyle = STYLE.parchment;
  g.beginPath(); g.arc(0, 0, R * 0.05, 0, 2 * Math.PI); g.fill(); g.stroke();
  g.restore();
}

// A double rule round the lettered panel.
function drawPlainFrame(g, c) {
  const [px0, py0, px1, py1] = c.sprite.panel;
  const x = c.x + px0 * c.w, y = c.y + py0 * c.h, w = (px1 - px0) * c.w, h = (py1 - py0) * c.h;
  g.save();
  g.strokeStyle = STYLE.ink;
  g.lineWidth = 2;
  g.strokeRect(x - 4, y - 4, w + 8, h + 8);
  g.lineWidth = 0.75;
  g.strokeRect(x - 8, y - 8, w + 16, h + 16);
  g.restore();
}

// A rose's north points where the world's does: turned with the map's bearing.
const roseTurn = (proj) => -(proj.bearing ?? 0) * RAD;
function drawSprite(g, s, x, y, size, { flip = false, rot = 0, anchor = s.anchor } = {}) {
  if (s.plain) {
    if (s.kind !== 'rose') return;
    if (!rot) { drawPlainRose(g, x, y, size); return; }
    g.save(); g.translate(x, y); g.rotate(rot); drawPlainRose(g, 0, 0, size); g.restore();
    return;
  }
  const w = size, h = (size * s.img.height) / s.img.width;
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  if (flip) g.scale(-1, 1);
  g.globalCompositeOperation = 'multiply';
  g.drawImage(s.tinted, -w * anchor[0], -h * anchor[1], w, h);
  g.restore();
}

const TOWN_H = 30; // px a town sprite stands at size 1, flag to foot, before normalized() sets it from the ink
const townHeight = (s) => s.heightPx ?? TOWN_H;
function drawTower(g, t) {
  const s = t.h / TOWER_H, shape = TOWER_BY_ID.get(t.tower) ?? TOWERS[0];
  const fills = { p: hexA(STYLE.parchment, 0.9), r: STYLE.windRed, k: STYLE.ink, f: t.red ? STYLE.windRed : STYLE.ink };
  g.save();
  g.translate(t.x, t.y);
  g.scale(s, s);
  g.lineWidth = 1.1; g.lineJoin = 'round';
  g.strokeStyle = STYLE.ink;
  for (const [kind, d] of shape.layers) {
    tracePath(g, d);
    if (kind !== 's') { g.fillStyle = fills[kind]; g.fill(); }
    if (kind !== 'k' && kind !== 'f') g.stroke();
  }
  g.restore();
}

const PEAK_NAME_SIZE = 15; // px, a landmark peak's lettered name (`peakNames`)

// A landmark peak in ink (peaks.mjs PEAK_INK), its middle at x, y and `h` px tall, drawn as a tower is.
function drawPeakInk(g, x, y, h) {
  const s = h / PEAK_INK.h;
  g.save();
  g.translate(x, y + h / 2);
  g.scale(s, s);
  g.lineWidth = 1.1; g.lineJoin = 'round';
  g.strokeStyle = STYLE.ink;
  for (const [kind, d] of PEAK_INK.layers) {
    tracePath(g, d);
    if (kind === 'p') { g.fillStyle = hexA(STYLE.parchment, 0.9); g.fill(); }
    g.stroke();
  }
  g.restore();
}

// A tower as an SVG glyph for a page's picker, the parchment and red as the default chart's.
function towerGlyph(id) {
  const shape = TOWER_BY_ID.get(id);
  if (!shape) return '';
  const fill = { p: '#e9d8b4', r: '#8c2f1e', k: 'currentColor', f: '#8c2f1e', s: 'none' };
  const paths = shape.layers.map(([kind, d]) => `<path d="${d}" fill="${fill[kind]}"${kind === 'k' || kind === 'f' ? '' : ' stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"'}/>`);
  const w = Math.max(...TOWERS.map((t) => t.w)) + 1;
  return `<svg viewBox="${-w} -17.5 ${2 * w} 19">${paths.join('')}</svg>`;
}

// Dots a few px seaward of the coast, a stand-in for shoals until there is data for them. Both
// sides of each run get dots; the land is painted over the landward ones.
function paintShoals(g, data, coast) {
  const { x, y, k } = data.proj;
  g.save();
  g.fillStyle = hexA(STYLE.red, 0.85);
  g.beginPath();
  for (const run of coast) {
    let left = 0, prev = null;
    for (const [lon, lat] of run) {
      if (!shows(data.proj, lon, lat)) { prev = null; left = 0; continue; } // behind the horizon
      const p = [x(lon, lat), y(lat, lon)];
      if (prev && Math.hypot(p[0] - prev[0], p[1] - prev[1]) > Math.PI * k) { prev = null; left = 0; } // across the seam, in any bearing
      if (prev) {
        const dx = p[0] - prev[0], dy = p[1] - prev[1], len = Math.hypot(dx, dy);
        if (len > 0) {
          for (let d = SHOAL_GAP - left; d <= len; d += SHOAL_GAP) {
            const t = d / len, cx = prev[0] + dx * t, cy = prev[1] + dy * t;
            for (const sgn of [1, -1]) {
              const ox = cx - (dy / len) * SHOAL_OFFSET * sgn, oy = cy + (dx / len) * SHOAL_OFFSET * sgn;
              g.moveTo(ox + 1.2, oy); g.arc(ox, oy, 1.2, 0, 2 * Math.PI);
            }
          }
          left = (left + len) % SHOAL_GAP;
        }
      }
      prev = p;
    }
  }
  g.fill();
  g.restore();
}

// The treatment of the land, after the parchment: the Red Sea tint and shoals (both under the land,
// which hides what falls on shore), a flat tint, a landward wash along the coast, and the islands.
function paintLand(g, data, land, coast, relief) {
  const { toPx, seam } = data.proj;
  const mode = STYLE.landMode;
  if (tintPolys) {
    trace(g, tintPolys, toPx, { ...seam });
    g.save(); g.fillStyle = hexA(STYLE.red, 0.5); g.fill('evenodd');
    // a hair beyond the polygon, which is generalised and stops short of the shore
    g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = hexA(STYLE.red, 0.5); g.stroke(); g.restore();
  }
  if (mode === 'ochre') paintShoals(g, data, coast);
  fill(g, land, toPx, { color: STYLE.land, ...seam });
  g.save();
  traceLand(g, data, land);
  g.clip('evenodd');
  const wash = LAND_WASH[mode];
  for (const [wd, a] of wash ? [[STYLE.washWidth * 2, 0.3], [STYLE.washWidth * 1.3, 0.3], [STYLE.washWidth * 0.7, 0.35]] : []) {
    limn(g, coast, toPx, { color: hexA(wash, a), alpha: 1, width: wd, lineCap: 'round', oneStroke: true, ...seam });
  }
  if (mode === 'green') limn(g, coast, toPx, { color: STYLE.greenEdge, alpha: 0.8, width: 3.5, lineCap: 'round', oneStroke: true, ...seam });
  g.restore();
  if (STYLE.islands) {
    const pigments = [STYLE.red, STYLE.green, STYLE.gold];
    for (const [hue, pigment] of pigments.entries()) {
      const isles = land.filter((p) => p.isl.km2 < ISLAND_KM2 && p.isl.hue === hue);
      if (isles.length) fill(g, isles, toPx, { color: pigment, alpha: 0.92, ...seam });
    }
  }
  paintMarks(g, data);
  paintGround(g, data);
  paintWater(g, data);
  paintRelief(g, data, relief);
  const palette = { ink: STYLE.ink, parchment: STYLE.parchment };
  if (data.trees) TREES[STYLE.trees]?.(g, { proj: data.proj, palette }, data.trees); // a drag's frame has none
  if (data.palms?.length) (TREES[STYLE.trees] ?? TREES.marina)(g, { proj: data.proj, palette }, data.palms); // the points of interest's own, whatever the trees
}

// The islands the drawn land lacks, the way period charts drew those too small to draw: an ink dot
// for an island, an ink ring round parchment for an atoll.
function paintMarks(g, data) {
  const marks = (data.isles ?? []).map((i) => markOf(data.proj, i)).filter(Boolean);
  if (!marks.length) return;
  g.save();
  g.fillStyle = STYLE.ink; g.beginPath();
  for (const m of marks) if (!m.atoll) { g.moveTo(m.x + m.r, m.y); g.arc(m.x, m.y, m.r, 0, 2 * Math.PI); }
  g.fill();
  g.beginPath();
  for (const m of marks) if (m.atoll) { g.moveTo(m.x + m.r, m.y); g.arc(m.x, m.y, m.r, 0, 2 * Math.PI); }
  g.fillStyle = STYLE.parchment; g.fill();
  g.strokeStyle = STYLE.ink; g.lineWidth = 1.2; g.stroke();
  g.restore();
}

// Playas on the land, then reefs, each in its chosen style, under the water and the coast's ink.
function paintGround(g, data) {
  const playa = PLAYAS[STYLE.playas], reef = REEFS[STYLE.reefs];
  if (!(playa || reef) || !ground) return;
  const paint = { proj: data.proj, palette: { ink: STYLE.ink, red: STYLE.red } };
  const kept = keptGround(data);
  if (playa) playa(g, paint, kept.playas);
  if (reef) reef(g, paint, kept.reefs);
}
// The reefs and playas a view draws: those worth showing at its zoom whose box meets it.
export function keptGround(data) {
  if (!ground) return { reefs: [], playas: [] };
  const f = frameOf(data.proj, GROUND_PX / data.proj.k / RAD), zoom = data.proj.zoom;
  const kept = (list) => list.filter((w) => shown(w, zoom) && meetsLL(f, w.box));
  return { reefs: kept(ground.reefs), playas: kept(ground.playas) };
}

// Rivers, then lakes over them, each in its chosen style, on the land and under the coast's ink.
function paintWater(g, data) {
  const river = RIVERS[STYLE.rivers], lake = LAKES[STYLE.lakes];
  if (!(river || lake) || !water) return;
  const paint = { proj: data.proj, palette: { ink: STYLE.ink, pigments: [STYLE.red, STYLE.rose, STYLE.green], seedOf }, clear: data.clear };
  const kept = keptWater(data);
  if (river) river(g, paint, kept.rivers.filter((r) => !(lake && r.inLake)));
  if (lake) lake(g, paint, kept.lakes);
}
// The rivers and lakes a view draws: those worth showing at its zoom whose box meets it.
export function keptWater(data) {
  if (!water) return { rivers: [], lakes: [] };
  const f = frameOf(data.proj, WATER_PX / data.proj.k / RAD), zoom = data.proj.zoom;
  const kept = (list) => list.filter((w) => shown(w, zoom) && meetsLL(f, w.box));
  return { rivers: kept(water.rivers), lakes: kept(water.lakes) };
}
const drawnLakes = (data) => (STYLE.lakes !== 'off' ? keptWater(data).lakes : []);
// Hills and mountains (relief.mjs) for a view's land, and drawn over the water in the chosen style.
// Mountains in the style chosen, hills where the Catalan sprites are selected. A drag draws them from
// the placed scene (drawLate), and at the stop they are placed afresh.
const reliefWanted = () => STYLE.relief.length > 0 || STYLE.mountainSprites;
const reliefFor = (proj, land) => reliefOf({ proj, land, ranges, createCanvas, w: W, h: H, styles: STYLE.relief, hills: STYLE.mountainSprites });
function paintRelief(g, data, relief) {
  if (relief) drawRelief(g, { proj: data.proj, palette: { ink: STYLE.ink, land: STYLE.land, parchment: STYLE.parchment, wash: STYLE.reliefWash } }, relief);
}
const paintCoast = (g, data, coast) =>
  limn(g, coast, data.proj.toPx, { color: STYLE.ink, alpha: 1, width: STYLE.coastWidth, oneStroke: true, ...data.proj.seam });

// Parchment, land, water and coast for any view: what a drag draws each frame. The ornaments and the
// lattice follow (drawAnchored), with the relief, trees, names and city plans (IN_DRAG); the stop places and draws the scene whole (drawScene).
// `clear`: the boxes a lozenge keeps off (water.mjs), those of the scene last placed, so none comes or goes at the stop.
function drawGround(g, world, view, bg, clear = []) {
  const proj = makeProjection(view);
  const f = frameOf(proj, 16 / proj.k / RAD); // 16 px, so strokes at the edge survive
  const data = { proj, clear, isles: islesLacking(world, view.zoom).filter((i) => nearLL(f, i.lon, i.lat)) };
  const drawn = drawnAt(view.zoom);
  const land = world.land.filter((l) => drawn(l) && meetsLL(f, l.box)).map((l) => l.poly);
  const coast = world.runs.filter((c) => drawn(c) && meetsLL(f, c.box)).map((c) => c.run);
  paintPaper(g, bg, proj);
  paintLand(g, data, land, coast, null);
  paintCoast(g, data, coast);
}

// ---------------------------------------------------------------- scale bar

const EARTH_R = 6371008.8, NM = 1852; // metres
const NM_STEPS = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
const SCALE_MIN_ZOOM = 3; // below this the Mercator scale varies too much across the view to quote one

// A period ladder, true east-west at the latitude of the view's centre (in any of PROJECTIONS),
// drawn in screen pixels. The styles follow the scales on four charts: SCALE_STYLES.chevron the
// Genoese chart c.1320-50, ribbon Martines 1584, beads Prunes 1559, ruled Beccari 1403, and
// chequer a plain red and green ladder.
const SCALE_BAR_H = 36;
const ring = (g, x, y, r, c) => { g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI); g.strokeStyle = c; g.stroke(); };
const rule = (g, x0, y0, x1, y1, c, w) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
const SCALE_STYLES = {
  // two rows of chequered divisions
  chequer(g, x0, y0, n, seg) {
    const bh = SCALE_BAR_H / 4, y = y0 + SCALE_BAR_H / 4;
    for (let i = 0; i < n; i++) for (let row = 0; row < 2; row++) {
      g.fillStyle = (i + row) % 2 ? STYLE.windGreen : STYLE.windRed;
      g.fillRect(x0 + i * seg, y + row * bh, seg, bh);
    }
    g.strokeStyle = STYLE.ink; g.lineWidth = 1.25; g.strokeRect(x0, y, n * seg, 2 * bh);
    rule(g, x0, y + bh, x0 + n * seg, y + bh, STYLE.ink, 0.75);
  },
  // framed ladder: bands of red chevrons and green tufts, red ticks with rings, a dotted line between
  chevron(g, x0, y0, n, seg) {
    const L = n * seg, bandH = 10, cells = n * 2, cw = L / cells, yb = y0 + SCALE_BAR_H - bandH;
    for (const by of [y0, yb]) {
      rule(g, x0, by, x0 + L, by, STYLE.windRed, 1); rule(g, x0, by + bandH, x0 + L, by + bandH, STYLE.windRed, 1);
      for (let i = 0; i < cells; i++) {
        const cx = x0 + i * cw, cy = by + bandH / 2;
        if (i % 2 === 0) {
          g.beginPath(); g.moveTo(cx + cw * 0.1, by + 1); g.lineTo(cx + cw * 0.65, by + 1); g.lineTo(cx + cw * 0.95, cy);
          g.lineTo(cx + cw * 0.65, by + bandH - 1); g.lineTo(cx + cw * 0.1, by + bandH - 1); g.lineTo(cx + cw * 0.4, cy); g.closePath();
          g.fillStyle = STYLE.windRed; g.fill();
        } else {
          g.beginPath(); g.ellipse(cx + cw / 2, cy, cw * 0.38, bandH * 0.36, 0, 0, 2 * Math.PI);
          g.fillStyle = hexA(STYLE.windGreen, 0.55); g.fill();
        }
      }
    }
    const ym = y0 + SCALE_BAR_H / 2;
    g.lineWidth = 1.25;
    for (let i = 0; i <= n; i++) {
      const x = x0 + i * seg;
      rule(g, x, y0 + bandH, x, yb, STYLE.windRed, 1.25);
      if (i % 2 === 0) { g.lineWidth = 1.25; ring(g, x, ym, 3, STYLE.windRed); }
    }
    g.fillStyle = STYLE.ink;
    for (let i = 0; i < n; i++) for (let d = 1; d < 5; d++) { g.beginPath(); g.arc(x0 + i * seg + (seg * d) / 5, ym, 0.9, 0, 2 * Math.PI); g.fill(); }
    rule(g, x0, y0, x0, y0 + SCALE_BAR_H, STYLE.windRed, 1.25); rule(g, x0 + L, y0, x0 + L, y0 + SCALE_BAR_H, STYLE.windRed, 1.25);
  },
  // a scroll: red-ruled strip, ticks and a dotted line, green ribbon tails curling off both ends
  ribbon(g, x0, y0, n, seg) {
    const L = n * seg, top = y0 + 4, bot = y0 + 22, tail = 18;
    for (const side of [-1, 1]) {
      const ex = side < 0 ? x0 : x0 + L;
      g.beginPath(); g.moveTo(ex, top + 4); g.bezierCurveTo(ex + side * tail, top, ex + side * tail, bot + 8, ex, bot + 8);
      g.lineTo(ex, bot - 2); g.bezierCurveTo(ex + side * (tail - 6), bot - 2, ex + side * (tail - 6), top + 8, ex, top + 8); g.closePath();
      g.fillStyle = hexA(STYLE.windGreen, 0.75); g.fill(); g.strokeStyle = STYLE.windRed; g.lineWidth = 1; g.stroke();
    }
    g.beginPath(); g.rect(x0, top, L, bot - top); g.fillStyle = hexA(STYLE.parchment, 0.85); g.fill();
    g.strokeStyle = STYLE.windRed; g.lineWidth = 1.75; g.stroke();
    rule(g, x0, bot + 5, x0 + L, bot + 5, STYLE.windGreen, 3);
    for (let i = 0; i <= n; i++) rule(g, x0 + i * seg, top, x0 + i * seg, bot, STYLE.windRed, i % 2 ? 1 : 1.5);
    for (let i = 0; i < n * 2; i++) rule(g, x0 + (i + 0.5) * (seg / 2) , top, x0 + (i + 0.5) * (seg / 2), top + 5, STYLE.windRed, 1);
    g.fillStyle = STYLE.ink;
    for (let i = 0; i < n; i++) for (let d = 1; d < 5; d++) { g.beginPath(); g.arc(x0 + i * seg + (seg * d) / 5, (top + bot) / 2 + 3, 0.9, 0, 2 * Math.PI); g.fill(); }
  },
  // a thin ladder: two red rails, a ring on every division, a small crenellated cap at each end
  beads(g, x0, y0, n, seg) {
    const L = n * seg, ym = y0 + SCALE_BAR_H / 2, hh = 6;
    rule(g, x0, ym - hh, x0 + L, ym - hh, STYLE.windRed, 1.25); rule(g, x0, ym + hh, x0 + L, ym + hh, STYLE.windRed, 1.25);
    g.lineWidth = 1.25;
    for (let i = 0; i <= n; i++) { const x = x0 + i * seg; rule(g, x, ym - hh, x, ym - 3.6, STYLE.windRed, 1.25); rule(g, x, ym + 3.6, x, ym + hh, STYLE.windRed, 1.25); g.lineWidth = 1.25; ring(g, x, ym, 3.6, STYLE.windRed); }
    for (let i = 0; i < n * 2; i++) { g.lineWidth = 1; ring(g, x0 + (i + 0.5) * (seg / 2), ym, 1.6, STYLE.windRed); }
    for (const [ex, side] of [[x0, -1], [x0 + L, 1]]) {
      g.fillStyle = STYLE.ink;
      g.fillRect(ex + (side < 0 ? -12 : 0), ym - hh - 3, 12, 2 * hh + 6);
      for (let k = 0; k < 3; k++) g.fillRect(ex + (side < 0 ? -12 : 0) + k * 5, ym - hh - 8, 2.5, 5);
      g.fillStyle = STYLE.windRed; g.fillRect(ex + (side < 0 ? -9 : 3), ym - 2, 6, 4);
    }
  },
  // red rules above and below, a ring and dot on each division, hairlines between
  ruled(g, x0, y0, n, seg) {
    const L = n * seg, ym = y0 + SCALE_BAR_H / 2, hh = 12;
    for (const sgn of [-1, 1]) for (let k = 0; k < 3; k++) rule(g, x0, ym + sgn * (hh - k * 2.5), x0 + L, ym + sgn * (hh - k * 2.5), STYLE.windRed, 0.9);
    for (let i = 0; i <= n; i++) {
      const x = x0 + i * seg;
      rule(g, x, ym - hh, x, ym + hh, STYLE.windRed, 1);
      g.beginPath(); g.arc(x, ym, 3.4, 0, 2 * Math.PI); g.fillStyle = STYLE.parchment; g.fill(); g.lineWidth = 1.1; g.strokeStyle = STYLE.windRed; g.stroke();
      g.beginPath(); g.arc(x, ym, 1.1, 0, 2 * Math.PI); g.fillStyle = STYLE.windRed; g.fill();
    }
    for (let i = 0; i < n; i++) for (let d = 1; d < 4; d++) { g.beginPath(); g.arc(x0 + i * seg + (seg * d) / 4, ym, 0.8, 0, 2 * Math.PI); g.fillStyle = STYLE.ink; g.fill(); }
  },
};
// a picture from a pack, its divisions fixed: the pack's `bar` is the run of the divisions across the
// picture, as fractions of its width; it is scaled whole, so its height follows its length
SCALE_STYLES.genoese = (g, x0, y0, n, seg, sprite) => {
  const [b0, b1] = sprite.bar, w = (n * seg) / (b1 - b0), h = (w * sprite.img.height) / sprite.img.width;
  g.save(); g.globalCompositeOperation = 'multiply';
  g.drawImage(sprite.tinted, x0 - b0 * w, y0 + SCALE_BAR_H - h, w, h);
  g.restore();
};
SCALE_STYLES.genoese.height = (n, seg, sprite) => ((n * seg) / (sprite.bar[1] - sprite.bar[0])) * sprite.img.height / sprite.img.width;
const SCALE_PICTURES = { genoese: 'scale-genoese' }; // style -> sprite id in the vivid pack
const SCALE_NAMES = Object.keys(SCALE_STYLES);

// Where the scale bar stands: its corner, how far it is lifted off the edge to clear a cartouche in the same corner,
// and its gap to both edges of its corner when a caller asks for one (`scaleGap`, px), else SCALE_GAP's
const scalePlace = (o) => {
  const pos = cornerOf(o.scalePos, DEFAULT_SCALE_CORNER);
  const shared = o.show.kinds.has('cartouche') && o.cartouche && (o.cartouchePos ?? DEFAULT_CARTOUCHE_CORNER) === pos;
  return { pos, lift: shared ? o.cartouche.h + 10 : 0, gap: o.scaleGap };
};
const SCALE_GAP = { side: 14, end: 22 }; // px from the left or right edge, and from the top or bottom
let scaleHit = null; // the rectangle the scale bar was last drawn in, in canvas px, for the page to pick it up
const scaleRect = () => scaleHit;
function drawScaleBar(g, data, bg, view, w, h, style = 'genoese', sprite = null, place = { pos: 'bl', lift: 0 }) {
  const proj = data.proj;
  scaleHit = null; // not drawn, not grabbable
  if (!(style in SCALE_STYLES) || proj.zoom < SCALE_MIN_ZOOM || (style in SCALE_PICTURES && !sprite)) return;
  const lat = proj.invert(view.x + w / 2 / view.scale, view.y + h / 2 / view.scale)[1];
  const pxPerNm = ((proj.k * NM) / (EARTH_R * Math.cos(lat * RAD))) * view.scale;
  const target = Math.min(w * 0.25, 360); // longest bar, px
  const fixed = sprite?.divisions;
  const step = [...NM_STEPS].reverse().find((n) => n * pxPerNm * (fixed ?? 4) <= target) ?? NM_STEPS[0]; // sub-divides a nautical mile when zoomed far in, so the bar stays within `target`
  const seg = step * pxPerNm, n = fixed ?? Math.max(4, Math.min(8, 2 * Math.floor(target / seg / 2)));
  const every = n % 2 ? 1 : 2; // which divisions are numbered
  // a picture taller than the ladder grows upward from the same foot
  const barH = Math.max(SCALE_BAR_H, SCALE_STYLES[style].height?.(n, seg, sprite) ?? 0);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.font = `22px "${STYLE.font}"`;
  // the chart is blank where a scale sits: the parchment is repainted over the map beneath it
  const pad = 14;
  const pw = n * seg + 24 + g.measureText('nautical miles').width + 2 * pad + 20, ph = barH + 22 + 5 + 2 * pad;
  const gx = place.gap ?? SCALE_GAP.side, gy = place.gap ?? SCALE_GAP.end;
  const px = place.pos[1] === 'r' ? w - gx - pw : gx, py = place.pos[0] === 'b' ? h - gy - ph - place.lift : gy + place.lift;
  const x0 = px + pad + 20, top = py + 22 + 5 + pad, y0 = top + barH - SCALE_BAR_H;
  scaleHit = { x: px, y: py, w: pw, h: ph };
  const sx = Math.max(0, view.x + px / view.scale), sy = Math.max(0, view.y + py / view.scale);
  const border = STYLE.scaleBorder; // blank: the parchment alone; transparent: the map shows through; bordered: parchment and a double rule
  if (border !== 'transparent') {
    if (typeof bg === 'function') bg(px, py, pw, ph); // a painter of the window's paper, a moving frame's
    else g.drawImage(bg, sx, sy, Math.min(W - sx, pw / view.scale), Math.min(H - sy, ph / view.scale), px, py, pw, ph);
  }
  if (border === 'bordered') {
    g.strokeStyle = hexA(STYLE.windRed, 0.7); g.lineWidth = 1; g.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1);
    g.strokeRect(px + 3.5, py + 3.5, pw - 7, ph - 7);
  }
  SCALE_STYLES[style](g, x0, y0, n, seg, sprite);
  g.fillStyle = STYLE.ink; g.textAlign = 'center'; g.textBaseline = 'bottom';
  for (let i = 0; i <= n; i += every) g.fillText(String(+(i * step).toFixed(2)), x0 + i * seg, top - 5);
  g.textAlign = 'left'; g.fillText('nautical miles', x0 + n * seg + 24, y0 + SCALE_BAR_H);
  g.restore();
}

// The cartouche, lettered in its cleared panel. `bgPart` repaints the parchment (x0, y0, x1, y1) under the panel.
function drawCartouche(g, c, bgPart) {
  const [px0, py0, px1, py1] = c.sprite.panel;
  const pw = (px1 - px0) * c.w, ph = (py1 - py0) * c.h;
  g.save();
  g.beginPath(); g.rect(c.x + px0 * c.w, c.y + py0 * c.h, pw, ph); g.clip();
  bgPart(c.x + px0 * c.w, c.y + py0 * c.h, c.x + px1 * c.w, c.y + py1 * c.h);
  g.restore();
  if (c.sprite.plain) drawPlainFrame(g, c); else drawSprite(g, c.sprite, c.x, c.y, c.w, { anchor: [0, 0] });
  g.save();
  g.fillStyle = STYLE.ink;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const font = (fpx) => { g.font = `${fpx}px "${STYLE.font}"`; g.letterSpacing = `${fpx * 0.12}px`; };
  if (c.fit?.pw !== pw || c.fit.ph !== ph || c.fit.title !== c.title || c.fit.font !== STYLE.font) { // fitted once: the panel, the title and the font hold from frame to frame
    let fpx = ph * 0.62;
    font(fpx);
    while (fpx > 6 && g.measureText(c.title).width > pw * 0.86) { fpx -= 1; font(fpx); }
    c.fit = { pw, ph, title: c.title, font: STYLE.font, fpx };
  }
  const { fpx } = c.fit;
  font(fpx);
  g.fillText(c.title, c.x + (px0 * c.w) + pw / 2 + fpx * 0.06, c.y + py0 * c.h + ph * 0.54);
  g.restore();
}

// Where the cards repaint the paper, so nothing of the map shows: the cartouche's lettered panel (`c` null when it is not
// drawn), and the whole scale bar unless its border is transparent. [{ x, y, w, h }] in canvas px, for the page's clicks.
function cardPapers(c) {
  const [px0, py0, px1, py1] = c?.sprite.panel ?? [];
  return [c && { x: c.x + px0 * c.w, y: c.y + py0 * c.h, w: (px1 - px0) * c.w, h: (py1 - py0) * c.h }, STYLE.scaleBorder !== 'transparent' && scaleHit].filter(Boolean);
}

// ---------------------------------------------------------------- voyages

// A leg's dense path, made once per leg: a moving frame redraws the overlay every frame
const legPaths = new WeakMap();
const pathOf = (leg) => legPaths.get(leg) ?? legPaths.set(leg, legPath(leg)).get(leg);
// A round cap grows each dash by the stroke's width, so the pattern gives it back to read as DASHES says
const capped = (dash, w) => dash.map((d, i) => (i % 2 ? d + w : Math.max(0.01, d - w)));
const VOYAGE_HALO = 3.3, VOYAGE_END = 2.8, SKULL_H = 16, SKULL_ALT_H = 13, WAYPOINT_H = 14, POT_H = 12; // a migration's waypoint is a small ink pot (drawPot), its tile carrying the date

// The voyages, each through any projection: each leg cut at the seam and stroked in its colour (the chart's
// red by default) at its width over a parchment halo, dashed by its confidence; then its events, a death as a
// skull and crossbones, and the other places an account puts that death as fainter skulls on a thin dashed
// line to it, in the voyage's colour. No lettering: a click or tap on a mark opens its tile (voyageMarks).
// `rect` culls the legs (padded, so a stroke at the edge survives); `eventRect` is the view itself: a mark is
// drawn only when the whole of it is in view, so a tile never opens on half a mark.
// Every track is drawn before any mark, so no line crosses a skull.
function drawVoyages(g, voyages, proj, rect, eventRect = rect, moving = false) {
  for (const v of voyages ?? []) if (isMigration(v.voyage)) drawRibbon(g, v, proj, rect, moving);
  for (const v of voyages ?? []) (isMigration(v.voyage) ? drawStream : drawTrack)(g, v, proj, rect);
  for (const v of voyages ?? []) if (!(v.reveal < 1)) for (const m of doubtMarks(v, proj, eventRect)) drawCloud(g, m, v.colour ?? STYLE.windRed);
  for (const v of voyages ?? []) if (!(v.reveal < 1)) drawEvents(g, v, proj, eventRect); // marks wait for the pen
    else if (v.played) drawEvents(g, { ...v, voyage: { ...v.voyage, events: v.played } }, proj, eventRect); // played on its calendar: the events the pen has reached
}
// A note's mark on a laid chart's figure: a small ringed dot in ink over a parchment disc, at `alpha`. Drawn only while
// the notes announce themselves or the user keeps them shown (page.js), never as part of the scene: the scan is the thing.
export function drawNoteMark(g, m) {
  g.save();
  g.fillStyle = STYLE.parchment; g.globalAlpha = 0.85; g.beginPath(); g.arc(m.x, m.y, 7, 0, 2 * Math.PI); g.fill();
  g.globalAlpha = 1; g.strokeStyle = g.fillStyle = STYLE.ink; g.lineWidth = 1.4;
  g.beginPath(); g.arc(m.x, m.y, 6, 0, 2 * Math.PI); g.stroke();
  g.beginPath(); g.arc(m.x, m.y, 2, 0, 2 * Math.PI); g.fill();
  g.restore();
}
// The notes announcing themselves (docs/spec/design.md, "A chart's notes get their moment"): a ring swells out from each
// note's spot and fades, `rings` times over `ms`, the last ring fainter as it goes; no dot or mark is drawn at any
// moment, only the moving rings, so nothing sits on the art. With reduced motion one still ring shows at each note and
// fades steadily over `ms`. The timing waits on the user's look at the PR that built it.
export const NOTE_PULSE = { ms: 4000, rings: 3, from: 2, reach: 40, still: 0.35 };
// The pulse `t` ms in: { alpha, ring, n } for the rings, `ring` the swell of the ring now, 0 to 1, `n` which turn; or null once it is over.
export function notePulse(t, reduced = false) {
  const p = NOTE_PULSE;
  t = Math.max(0, t); // a frame's time can fall just before the pulse began
  if (t >= p.ms) return null;
  if (reduced) return { alpha: 1 - t / p.ms, ring: p.still, n: 0, whole: true }; // `whole`: the new looks show complete, as the design line has it
  const each = p.ms / p.rings, last = (p.rings - 1) * each;
  return { alpha: t < last ? 1 : 1 - (t - last) / each, ring: (t % each) / each, n: Math.floor(t / each) };
}
// Mockup (#272): the candidate looks for the pulse, each on the shipped timing, picked on the page by ?pulse=<name>.
// rings, the shipped one; hand, a loop drawn round the figure with a pen; lamp, a warm glow over the figure; rhumbs,
// a wind rose's rays in the portolan's ink, green and red.
export const NOTE_PULSE_STYLES = ['hand', 'lamp', 'rhumbs', 'rings'];
const pulseRng = (m, n) => { // the same hand for a note's nth loop, every frame, wherever the view puts it: seeded by its title
  let h = 2166136261;
  for (const c of String(m.tile?.title ?? m.tile?.name ?? m.tile?.label ?? '')) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  let s = h ^ ((n + 1) * 83492791);
  return () => { s = (Math.imul(s, 1103515245) + 12345) | 0; return ((s >>> 8) & 0xffff) / 0x10000; };
};
// A loop drawn round the note as with a pen: drawn on over the first half of its turn, held, then faded; a little
// squashed, tilted and overshooting where it closes, thin at both ends and full in the middle, a new loop each turn.
function drawHandLoop(g, m, u, alpha, n, whole) {
  const rnd = pulseRng(m, n), R = 22 + rnd() * 5, squash = 0.8 + rnd() * 0.12, tilt = rnd() * Math.PI;
  const start = rnd() * 2 * Math.PI, sweep = 2 * Math.PI * (1.1 + rnd() * 0.08), ph1 = rnd() * 6, ph2 = rnd() * 6;
  const drawn = whole ? 1 : Math.min(1, u / 0.5), a = (whole || u < 0.7 ? 1 : Math.max(0, 1 - (u - 0.7) / 0.3)) * alpha;
  if (!(a > 0) || !(drawn > 0)) return;
  const N = Math.max(2, Math.round(72 * drawn)), pts = [];
  for (let k = 0; k <= N; k++) {
    const f = (k / N) * drawn, th = start + sweep * f;
    const r = R * (1 + 0.05 * Math.sin(3 * th + ph1) + 0.03 * Math.sin(5 * th + ph2) + 0.09 * f);
    const x = r * Math.cos(th), y = r * squash * Math.sin(th);
    pts.push([m.x + x * Math.cos(tilt) - y * Math.sin(tilt), m.y + x * Math.sin(tilt) + y * Math.cos(tilt), f]);
  }
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  g.globalAlpha = 0.5 * a; g.strokeStyle = STYLE.parchment; g.lineWidth = 6;
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
  g.globalAlpha = 0.95 * a; g.strokeStyle = STYLE.windRed;
  for (let k = 1; k < pts.length; k++) {
    g.lineWidth = 0.7 + 2.8 * Math.pow(Math.sin(Math.PI * pts[k][2]), 0.6); // the pen's pressure: light at the ends
    g.beginPath(); g.moveTo(pts[k - 1][0], pts[k - 1][1]); g.lineTo(pts[k][0], pts[k][1]); g.stroke();
  }
  g.restore();
}
// A warm lamp's glow over the figure, swelling and dying each turn: the scan lightened under it, not covered.
function drawLampGlow(g, m, u, alpha, whole) {
  const a = (whole ? 1 : Math.pow(Math.sin(Math.PI * u), 1.2)) * alpha, R = 42;
  if (!(a > 0)) return;
  g.save(); g.globalCompositeOperation = 'screen';
  const grad = g.createRadialGradient(m.x, m.y, 0, m.x, m.y, R);
  grad.addColorStop(0, `rgba(255,232,170,${0.9 * a})`); grad.addColorStop(0.45, `rgba(250,214,140,${0.55 * a})`); grad.addColorStop(1, 'rgba(250,214,140,0)');
  g.fillStyle = grad; g.beginPath(); g.arc(m.x, m.y, R, 0, 2 * Math.PI); g.fill();
  g.restore();
}
// A wind rose's rays sent out from the note, as the rhumbs leave a portolan's rose: the eight winds in ink, the half
// winds in green, the quarter winds in red, each a thin line over a parchment halo, reaching out and fading each turn.
function drawRhumbRays(g, m, u, alpha, whole) {
  const a = (whole ? 1 : Math.pow(1 - u, 0.8)) * alpha, r0 = 5, reach = 8 + (whole ? 1 : u) * 44;
  if (!(a > 0)) return;
  g.save(); g.lineCap = 'round';
  for (const halo of [true, false]) for (let i = 0; i < 16; i++) {
    const th = (i * Math.PI) / 8 - Math.PI / 2, kind = i % 4 === 0 ? 0 : i % 2 === 0 ? 1 : 2;
    const len = reach * [1, 0.8, 0.6][kind], x = Math.cos(th), y = Math.sin(th);
    g.globalAlpha = (halo ? 0.5 : 0.95) * a;
    g.strokeStyle = halo ? STYLE.parchment : [STYLE.ink, STYLE.greenEdge, STYLE.windRed][kind];
    g.lineWidth = halo ? 3.6 : [1.6, 1.3, 1.1][kind];
    g.beginPath(); g.moveTo(m.x + x * r0, m.y + y * r0); g.lineTo(m.x + x * (r0 + len), m.y + y * (r0 + len)); g.stroke();
  }
  g.restore();
}
// One ring of the pulse at swell `u` (0 to 1) round a note's spot: in the chart's red over a parchment halo, so it
// reads on a dark scan as on a pale one, widening and fading as it goes; `alpha` fades the whole pulse out.
// `look` (mockup, #272) swaps the ring for another candidate; `n` is which turn of the pulse this is; `whole` shows the new looks complete (reduced motion).
export function drawNoteRing(g, m, u, alpha = 1, look = 'rings', n = 0, whole = false) {
  if (look === 'hand') return drawHandLoop(g, m, u, alpha, n, whole);
  if (look === 'lamp') return drawLampGlow(g, m, u, alpha, whole);
  if (look === 'rhumbs') return drawRhumbRays(g, m, u, alpha, whole);
  const p = NOTE_PULSE, r = p.from + u * p.reach, a = Math.max(0, 1 - u) * alpha;
  if (!(a > 0)) return;
  g.save();
  g.globalAlpha = 0.55 * a; g.strokeStyle = STYLE.parchment; g.lineWidth = 5;
  g.beginPath(); g.arc(m.x, m.y, r, 0, 2 * Math.PI); g.stroke();
  g.globalAlpha = 0.95 * a; g.strokeStyle = STYLE.windRed; g.lineWidth = 2.4;
  g.beginPath(); g.arc(m.x, m.y, r, 0, 2 * Math.PI); g.stroke();
  g.restore();
}
// The line a sheet's placement was fitted to (overlays.json `line` on a snap, `sheetLine` for the chart's own; scripts/
// fit-lines.mjs), drawn by the page over the sheet when the placement's chip is clicked (docs/spec/design.md, "A chip
// shows what it was fitted to"): it draws itself from one end to the other over `draw` ms, holds `hold` ms, then fades
// over `fade` ms to `faint` of its strength, and stays so while the sheet lies there. With reduced motion it shows whole,
// then fades the same. The timing waits on the user's look at the PR that built it.
export const FIT_LINE = { draw: 1400, hold: 1000, fade: 900, faint: 0.25, width: 3.5, ring: 8, ink: '#1f57a8' }; // azurite: no scan draws its coasts in it
// The line `t` ms after its chip was clicked: { drawn, alpha }, `drawn` how much of it is drawn, 0 to 1.
export function fitLineAt(t, reduced = false) {
  const p = FIT_LINE;
  t = Math.max(0, t);
  const drawn = reduced ? 1 : Math.min(1, t / p.draw), since = t - (reduced ? 0 : p.draw) - p.hold;
  return { drawn, alpha: since <= 0 ? 1 : since >= p.fade ? p.faint : 1 - ((1 - p.faint) * since) / p.fade };
}
// Whether the line is still moving at `t` (drawing or fading), so the page keeps painting frames.
export const fitLineMoving = (t, reduced = false) => t < (reduced ? 0 : FIT_LINE.draw) + FIT_LINE.hold + FIT_LINE.fade;
// The line through `proj`, `drawn` of each part from its first point, at `alpha`: azurite blue over a parchment halo, so
// it reads on a dark scan as on a pale one, and apart from the scan's own reds and greens. A part of one point is a place inland: a ring round it, drawn on as a hand
// would. A part is broken where it passes out of the projection's sight.
export function drawFitLine(g, line, proj, { drawn = 1, alpha = 1, scale = 1 } = {}) {
  if (!(alpha > 0) || !(drawn > 0) || !line?.length) return;
  const p = FIT_LINE;
  const runs = [], rings = [];
  for (const part of line) {
    if (part.length === 1) {
      const [lon, lat] = part[0];
      if (!proj.visible || proj.visible(lon, lat)) { const q = proj.project(lon, lat); if (q.every(Number.isFinite)) rings.push(q); }
      continue;
    }
    let run = [];
    for (const [lon, lat] of part) {
      const q = (!proj.visible || proj.visible(lon, lat)) && proj.project(lon, lat);
      if (q && q.every(Number.isFinite)) run.push(q); else if (run.length) { runs.push(run); run = []; }
    }
    if (run.length > 1) runs.push(run);
  }
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [colour, width, a] of [[STYLE.parchment, p.width * 2.2, 0.6], [p.ink, p.width, 1]]) {
    g.strokeStyle = colour; g.lineWidth = width * scale; g.globalAlpha = a * alpha;
    g.beginPath();
    for (const pts of runs) {
      let left = drawn * pts.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) : 0), 0);
      g.moveTo(...pts[0]);
      for (let i = 1; i < pts.length && left > 0; i++) {
        const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], d = Math.hypot(x1 - x0, y1 - y0), u = d > left ? left / d : 1;
        g.lineTo(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u); left -= d;
      }
    }
    for (const [x, y] of rings) { g.moveTo(x, y - p.ring * scale); g.arc(x, y, p.ring * scale, -Math.PI / 2, -Math.PI / 2 + Math.min(drawn, 0.9999) * 2 * Math.PI); } // a whole turn exactly draws nothing in some canvases
    g.stroke();
  }
  g.restore();
}
// The count badge on the mark nearest a group's centre (notes.mjs groupMarks): a small disc in the chart's red, at the
// mark's upper right, the count in parchment on it.
export function drawBadge(g, m, n) {
  const off = Math.max(6, m.h * 0.45), x = m.x + off, y = m.y - off, text = String(n);
  g.save();
  g.font = `bold 11px "${STYLE.font}"`;
  const r = Math.max(7.5, g.measureText(text).width / 2 + 4);
  g.fillStyle = STYLE.windRed; g.strokeStyle = STYLE.parchment; g.lineWidth = 1.6;
  g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI); g.fill(); g.stroke();
  g.fillStyle = STYLE.parchment; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, x, y + 0.5);
  g.restore();
}
// A mark's glyph at [x, y], as the map draws it: a skull, a birth's ring, a waypoint's pot, an event's ring; a place
// (which draws nothing of its own on the map) as an event's ring. For the lines of a grouped tile.
export function drawMarkGlyph(g, m, x, y) {
  g.save();
  if (m.skull) drawSkull(g, x, y, 15);
  else if (m.birth) drawBirth(g, x, y);
  else if (m.bead) drawPot(g, x, y);
  else { g.beginPath(); g.arc(x, y, 4, 0, 2 * Math.PI); g.strokeStyle = STYLE.ink; g.lineWidth = 1.6; g.stroke(); }
  g.restore();
}
// A migration (voyages.mjs): under it a light, wide, soft-edged ribbon in its ink, one width all along, no edge
// line, the long pause fainter; over it a stream of chevrons pointing the way it went, shrinking as the leg's reach
// runs toward the front, and an ink chevron at each front (a two-headed leg has one at each end, and its chevrons
// point out from its middle); the pause has a dotted trail and no chevrons. The chevrons follow the line weight.
// Played (`reveal`, `legReveal`, `played`, as drawTrack reads them), the ribbon and the stream run only as far as the
// pen on each leg, and where a leg's pen stands an outrigger canoe sails in place of its front chevron.
const MIGRATION = { ribbon: 30, blur: 7, alpha: 0.22, pauseAlpha: 0.1, step: 17, first: 8, big: 8, small: 3.5, twoWay: 4.5, head: 8, canoe: 16 };
const reachPaths = new WeakMap();
const reachOf = (leg) => reachPaths.get(leg) ?? reachPaths.set(leg, reachPath(leg)).get(leg);
// A leg's reach path cut at `u`, the share of its samples the pen has drawn (1, the whole), the cut's last point where the
// pen stands, between two samples; null when the pen has not set out on it
function reachCut(leg, u = 1) {
  const full = reachOf(leg);
  if (!(u < 1)) return full;
  if (!(u > 0) || full.length < 2) return null;
  const x = Math.min(full.length - 1, u * full.length), i = Math.floor(x), t = x - i, p = full[i], q = full[i + 1];
  return q && t > 0 ? [...full.slice(0, i + 1), p.map((c, k) => c + (q[k] - c) * t)] : full.slice(0, i + 1);
}
// Each leg's share drawn: legReveal where the play gives it (page.js), else `reveal` counted along the legs in order
function legShares(voyage, reveal = 1, legReveal) {
  if (legReveal) return voyage.legs.map((_, i) => legReveal[i] ?? 1);
  if (!(reveal < 1)) return voyage.legs.map(() => 1);
  let left = Math.max(0, reveal) * voyage.legs.reduce((n, leg) => n + reachOf(leg).length, 0);
  return voyage.legs.map((leg) => { const n = reachOf(leg).length, u = n ? Math.min(1, Math.max(0, left / n)) : 1; left -= n; return u; });
}
// a path's pieces in canvas px, [x, y, share of the way along], cut at the seam and culled to rect
const pathPieces = (path, proj, rect) => (path ? splitAtSeam(path, proj.lonCenter, proj.visible)
  .map((p) => p.map((q) => [...proj.toPx(q), q[2]])).filter((px) => meets(rect, boxOf(px))) : []);
const streamPieces = (leg, proj, rect, u = 1) => pathPieces(reachCut(leg, u), proj, rect);
// The ribbons are drawn once into a canvas the size of their box on the device and blurred onto the map, so the
// blur is the same at any zoom and costs only what is in view. A moving frame skips the blur and strokes the ribbon
// straight onto the map, soft-edged again at the stop: measured on the CPU canvas, the blur costs about 12 ms a frame
// at 1x and 58 ms at 2x for a ribbon across two thirds of the sheet.
function drawRibbon(g, { voyage, colour = STYLE.windRed, reveal = 1, legReveal }, proj, rect, moving = false) {
  const m = g.getTransform(), sx = Math.hypot(m.a, m.b) || 1;
  const cw = g.canvas?.width ?? W * sx, ch = g.canvas?.height ?? H * sx, u = legShares(voyage, reveal, legReveal);
  for (const pause of [false, true]) {
    const pieces = voyage.legs.flatMap((leg, i) => (!!leg.pause === pause ? streamPieces(leg, proj, rect, u[i]) : []));
    if (!pieces.length) continue;
    if (moving) {
      g.save(); g.strokeStyle = colour; g.lineWidth = MIGRATION.ribbon; g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash([]);
      g.globalAlpha = pause ? MIGRATION.pauseAlpha : MIGRATION.alpha;
      for (const px of pieces) { g.beginPath(); px.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
      g.restore();
      continue;
    }
    const b = boxOf(pieces.flat()), pad = (MIGRATION.ribbon / 2 + 3 * MIGRATION.blur) * sx;
    const corners = [[b.x0, b.y0], [b.x1, b.y0], [b.x0, b.y1], [b.x1, b.y1]].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);
    const x0 = Math.max(0, Math.floor(Math.min(...corners.map((c) => c[0])) - pad)), y0 = Math.max(0, Math.floor(Math.min(...corners.map((c) => c[1])) - pad));
    const x1 = Math.min(cw, Math.ceil(Math.max(...corners.map((c) => c[0])) + pad)), y1 = Math.min(ch, Math.ceil(Math.max(...corners.map((c) => c[1])) + pad));
    if (x1 - x0 < 1 || y1 - y0 < 1) continue;
    const off = createCanvas(x1 - x0, y1 - y0), o = off.getContext('2d');
    o.setTransform(m.a, m.b, m.c, m.d, m.e - x0, m.f - y0);
    o.strokeStyle = colour; o.lineWidth = MIGRATION.ribbon; o.lineCap = 'round'; o.lineJoin = 'round';
    for (const px of pieces) { o.beginPath(); px.forEach(([x, y], i) => (i ? o.lineTo(x, y) : o.moveTo(x, y))); o.stroke(); }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    g.filter = `blur(${MIGRATION.blur * sx}px)`; g.globalAlpha = pause ? MIGRATION.pauseAlpha : MIGRATION.alpha;
    g.drawImage(off, x0, y0);
    g.restore();
  }
}
// a chevron at x, y pointing along dx, dy, its arms `s` px back, over a parchment halo
function chevron(g, x, y, dx, dy, s, colour, alpha, width) {
  const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
  const pts = [[x - dx * s - dy * s, y - dy * s + dx * s], [x, y], [x - dx * s + dy * s, y - dy * s - dx * s]];
  for (const [style, w, a] of [[STYLE.parchment, width + 2.8, 0.6], [colour, width, alpha]]) {
    g.strokeStyle = style; g.lineWidth = w; g.globalAlpha = a;
    g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.stroke();
  }
}
// The point `len` px along a piece, with the way it runs there: [x, y, share, dx, dy]. Returns a walker that
// resumes from the last segment, so asking for increasing lengths walks the piece once.
function alongWalker(px) {
  let i = 1, run = 0;
  return (len) => {
    for (; i < px.length; i++) {
      const [ax, ay, af] = px[i - 1], [bx, by, bf] = px[i], d = Math.hypot(bx - ax, by - ay);
      if (run + d >= len && d > 0) { const t = (len - run) / d; return [ax + (bx - ax) * t, ay + (by - ay) * t, af + (bf - af) * t, bx - ax, by - ay]; }
      run += d;
    }
    return null;
  };
}
const pieceLength = (px) => px.reduce((sum, p, i) => (i ? sum + Math.hypot(p[0] - px[i - 1][0], p[1] - px[i - 1][1]) : 0), 0);
// the way into the end of a piece (or out of its start, `atStart`), read over the last few px so a dense path still points true
function endWay(px, atStart) {
  const pts = atStart ? px : [...px].reverse(), [x, y] = pts[0];
  const far = pts.find((p) => Math.hypot(p[0] - x, p[1] - y) >= 6) ?? pts.at(-1);
  return [x - far[0], y - far[1]];
}
function drawStream(g, { voyage, colour = STYLE.windRed, width = VOYAGE_WIDTH, reveal = 1, legReveal, played }, proj, rect) {
  const k = width / VOYAGE_WIDTH, M = MIGRATION, u = legShares(voyage, reveal, legReveal), heads = [];
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash([]);
  for (const [i, leg] of voyage.legs.entries()) {
    const [r0, r1] = leg.reach ?? [0, 1], both = leg.heads === 'both', pieces = streamPieces(leg, proj, rect, u[i]);
    // the pen on a leg under way, where drawTrack rings its pen: the end of the cut, when that end is in view
    if (played && reveal < 1 && u[i] > 0 && u[i] < 1 && pieces.length) {
      const px = pieces.at(-1), cut = reachCut(leg, u[i]).at(-1);
      if (px.at(-1)[2] === cut[2]) heads.push([px.at(-1)[0], px.at(-1)[1], ...endWay(px, false)]);
    }
    for (const px of pieces) {
      const L = pieceLength(px), along = alongWalker(px);
      if (leg.pause) {
        g.fillStyle = colour; g.globalAlpha = 0.45;
        for (let len = 6; len < L; len += 9) { const p = along(len); if (p) { g.beginPath(); g.arc(p[0], p[1], 1.3 * Math.sqrt(k), 0, 2 * Math.PI); g.fill(); } }
        continue;
      }
      for (let len = M.first; len < L - 4; len += M.step) {
        const p = along(len);
        if (!p) break;
        const [x, y, f, dx, dy] = p;
        if (both) chevron(g, x, y, f < 0.5 ? -dx : dx, f < 0.5 ? -dy : dy, M.twoWay * k, colour, 0.55, width);
        else chevron(g, x, y, dx, dy, (M.big + (M.small - M.big) * (r0 + (r1 - r0) * f)) * k, colour, 0.9, width);
      }
      // an ink chevron at a front: the leg's own end (or both ends), not where the seam or the horizon cut it
      if ((leg.heads === 'end' || both) && px.at(-1)[2] === 1) chevron(g, px.at(-1)[0], px.at(-1)[1], ...endWay(px, false), M.head * k, STYLE.ink, 0.9, width);
      if (both && px[0][2] === 0) chevron(g, px[0][0], px[0][1], ...endWay(px, true), M.head * k, STYLE.ink, 0.9, width);
    }
  }
  for (const [x, y, dx, dy] of heads) if (disc(rect, x, y, 2 * M.canoe)) drawCanoe(g, x, y, dx, dy, M.canoe, colour);
  g.restore();
}
// An outrigger canoe at [x, y], `s` px from its middle to bow or stern, sailing along dx, dy and kept upright whichever
// way it goes: an ink hull with upswept ends, the float below it on two booms, and a crab-claw sail, its two spars rising
// from a foot on the hull and the edge between their tips hollowed, filled in the voyage's ink over parchment. Over a
// parchment halo, as the chevrons are, so it reads over the ribbon and a scan alike.
export function drawCanoe(g, x, y, dx, dy, s = MIGRATION.canoe, colour = STYLE.windRed) {
  const a = Math.atan2(dy, dx);
  g.save();
  g.translate(x, y); g.rotate(a); if (Math.cos(a) < 0) g.scale(1, -1);
  g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash([]);
  const hull = () => { g.beginPath(); g.moveTo(-s, -0.42 * s); g.quadraticCurveTo(-0.62 * s, 0.32 * s, 0, 0.3 * s); g.quadraticCurveTo(0.62 * s, 0.32 * s, s, -0.42 * s); g.quadraticCurveTo(0, 0.02 * s, -s, -0.42 * s); g.closePath(); };
  const rig = () => { g.beginPath(); g.moveTo(-0.35 * s, 0.22 * s); g.lineTo(-0.42 * s, 0.68 * s); g.moveTo(0.3 * s, 0.22 * s); g.lineTo(0.26 * s, 0.68 * s); g.moveTo(-0.7 * s, 0.7 * s); g.lineTo(0.55 * s, 0.7 * s); };
  const sail = () => { g.beginPath(); g.moveTo(0.12 * s, 0.02 * s); g.quadraticCurveTo(-0.55 * s, -0.55 * s, -0.78 * s, -1.75 * s); g.quadraticCurveTo(-0.08 * s, -1.05 * s, 0.62 * s, -1.6 * s); g.quadraticCurveTo(0.52 * s, -0.62 * s, 0.12 * s, 0.02 * s); g.closePath(); };
  g.strokeStyle = STYLE.parchment; g.globalAlpha = 0.7; g.lineWidth = 4.2;
  hull(); g.stroke(); rig(); g.stroke(); sail(); g.stroke();
  g.globalAlpha = 1; g.fillStyle = STYLE.parchment; sail(); g.fill();
  g.globalAlpha = 0.55; g.fillStyle = colour; g.fill();
  g.globalAlpha = 0.95; g.strokeStyle = STYLE.ink; g.lineWidth = 1.3; g.stroke();
  g.lineWidth = 1.4; rig(); g.stroke();
  g.fillStyle = STYLE.ink; hull(); g.fill();
  g.restore();
}
// A settlement's mark, where a migration's waypoint stands: a small Lapita-like pot at [x, y], `h` px across, in ink over
// a parchment halo, its rim straight, its shoulder sharp, and a band of stamped zigzag round the shoulder in parchment.
export function drawPot(g, x, y, h = POT_H, alpha = 1) {
  g.save(); g.translate(x, y); g.lineJoin = 'round'; g.lineCap = 'round'; g.setLineDash([]);
  g.beginPath(); g.moveTo(-0.3 * h, -0.4 * h); g.lineTo(0.3 * h, -0.4 * h); g.quadraticCurveTo(0.32 * h, -0.16 * h, 0.5 * h, -0.04 * h);
  g.quadraticCurveTo(0.4 * h, 0.4 * h, 0, 0.4 * h); g.quadraticCurveTo(-0.4 * h, 0.4 * h, -0.5 * h, -0.04 * h); g.quadraticCurveTo(-0.32 * h, -0.16 * h, -0.3 * h, -0.4 * h); g.closePath();
  g.globalAlpha = 0.65 * alpha; g.strokeStyle = STYLE.parchment; g.lineWidth = 2.6; g.stroke();
  g.globalAlpha = 0.9 * alpha; g.fillStyle = STYLE.ink; g.fill();
  g.globalAlpha = 0.85 * alpha; g.strokeStyle = STYLE.parchment; g.lineWidth = Math.max(0.8, h / 14);
  g.beginPath();
  for (let j = 0; j <= 6; j++) { const px = -0.36 * h + (0.72 * h * j) / 6, py = j % 2 ? 0.13 * h : 0.02 * h; if (j) g.lineTo(px, py); else g.moveTo(px, py); }
  g.stroke();
  g.restore();
}
// `reveal` (0 to 1, unset for the whole line) draws only that share of the track from its start, by samples, which lie
// STEP_KM apart, so the pen runs at an even pace along the line whatever the legs' lengths.
// `played` (the play button's pen, page.js) rings the pen where it stands, still or running.
function drawTrack(g, { voyage, colour = STYLE.windRed, width = VOYAGE_WIDTH, alpha: dim = 1, reveal = 1, played }, proj, rect) {
  g.save();
  g.lineCap = 'round'; g.lineJoin = 'round';
  const end = Math.max(VOYAGE_END, width * 1.25);
  let left = reveal < 1 ? Math.max(0, reveal) * voyage.legs.reduce((n, leg) => n + pathOf(leg).length, 0) : Infinity, pen = voyage.legs[0]?.points[0];
  for (const leg of voyage.legs) {
    const full = pathOf(leg), k = Math.min(full.length, Math.ceil(left)), whole = k >= full.length;
    left -= full.length;
    if (k < 1) break;
    pen = [wrapLon(full[k - 1][0]), full[k - 1][1]];
    const pieces = splitAtSeam(whole ? full : full.slice(0, k), proj.lonCenter, proj.visible).map((p) => p.map(proj.toPx)).filter((px) => meets(rect, boxOf(px)));
    if (ringed(leg)) speculative(g, pieces, colour);
    else for (const [style, w, alpha, dash] of [[STYLE.parchment, width + VOYAGE_HALO, 0.6, []], [colour, width, 0.9, capped(DASHES[leg.confidence] ?? [], width)]]) {
      g.strokeStyle = style; g.lineWidth = w; g.globalAlpha = alpha * dim; g.setLineDash(dash);
      for (const px of pieces) { g.beginPath(); px.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
    }
    g.setLineDash([]); g.globalAlpha = 0.9 * dim; g.fillStyle = colour;
    for (const p of whole ? [leg.points[0], leg.points.at(-1)] : [leg.points[0]]) {
      if (proj.visible && !proj.visible(...p)) continue;
      const [x, y] = proj.toPx(p);
      if (disc(rect, x, y, end + 1)) { g.beginPath(); g.arc(x, y, end, 0, 2 * Math.PI); g.fill(); }
    }
  }
  if (played && reveal < 1 && pen && (!proj.visible || proj.visible(...pen))) { // the pen: an open ring in the voyage's ink
    const [x, y] = proj.toPx(pen), r = end + 6;
    if (disc(rect, x, y, r + 2)) {
      g.setLineDash([]); g.globalAlpha = 0.9 * dim;
      g.fillStyle = STYLE.parchment; g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI); g.fill();
      g.strokeStyle = colour; g.lineWidth = 2; g.stroke();
      g.fillStyle = colour; g.beginPath(); g.arc(x, y, end, 0, 2 * Math.PI); g.fill();
    }
  }
  g.restore();
}
function drawEvents(g, { voyage, colour = STYLE.windRed, width = VOYAGE_WIDTH, alpha: dim = 1 }, proj, eventRect) {
  const at = (lon, lat) => (Number.isFinite(lon) && Number.isFinite(lat) && (!proj.visible || proj.visible(lon, lat)) ? proj.toPx([lon, lat]) : null);
  g.save();
  for (const e of voyage.events ?? []) { // the tie from each alternative to the usual skull first, so both skulls sit on it
    if ((e.kind !== 'death' && e.kind !== 'birth') || !Array.isArray(e.alternatives)) continue;
    const p = at(e.lon, e.lat);
    for (const a of e.alternatives) {
      const q = at(a?.lon, a?.lat);
      if (!p || !q || !meets(eventRect, { x0: Math.min(p[0], q[0]), y0: Math.min(p[1], q[1]), x1: Math.max(p[0], q[0]), y1: Math.max(p[1], q[1]) })) continue;
      g.save(); g.strokeStyle = colour; g.globalAlpha = 0.75 * dim; g.lineWidth = 1.3; g.setLineDash([5, 3]);
      g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); g.restore();
    }
  }
  for (const m of voyageMarks(voyage, proj, eventRect)) {
    g.save(); g.globalAlpha = m.alpha * dim;
    if (m.skull) drawSkull(g, m.x, m.y, m.h);
    else if (m.birth) drawBirth(g, m.x, m.y, colour);
    else if (m.bead) drawPot(g, m.x, m.y, Math.max(9, (POT_H * width) / VOYAGE_WIDTH), m.alpha * dim);
    else { g.beginPath(); g.arc(m.x, m.y, 3, 0, 2 * Math.PI); g.strokeStyle = STYLE.ink; g.lineWidth = 1.4; g.stroke(); }
    g.restore();
  }
  g.restore();
}

// The marks of a voyage's events in view, in the order they are drawn (a disputed death's other places first,
// smaller and fainter, so the usual account sits on top): { x, y, h, alpha, skull, tile } in canvas px, and `bead` on a migration's waypoint (drawn as a settlement's pot, drawPot).
// A mark is listed only when the whole of it is in view. Its `tile` is what a click or tap on it shows, in
// the page's popover: the heading, the date, the text, the source and, on a death, the place it is set at.
// No lettering is drawn beside a mark; the tile carries it.
export function voyageMarks(voyage, proj, rect) {
  const out = [];
  const add = (p, h, alpha, skull, tile, mark = {}) => {
    if (proj.visible && !proj.visible(p.lon, p.lat)) return;
    const [x, y] = proj.toPx([p.lon, p.lat]);
    if (disc(rect, x, y, -h / 2)) out.push({ x, y, h, alpha, skull, tile, ...mark });
  };
  for (const e of voyage?.events ?? []) {
    const tile = { title: e.label, date: e.date, confidence: e.confidence, doubt: e.doubt, text: e.text, note: e.note, source: e.source, cited: e.cited, who: e.who };
    const alpha = e.doubt && e.kind !== 'death' ? 0.5 : 1; // a doubted event at half its ink; a death's doubt only opens its tile
    if (e.kind === 'birth') {
      for (const a of e.alternatives ?? []) add(a, SKULL_ALT_H, 0.75, false, { title: a.label, date: e.date, confidence: a.confidence, text: a.text, source: a.source, cited: a.cited, who: e.who, place: a.place, alternative: true }, { birth: true });
      add(e, SKULL_H, 1, false, tile, { birth: true }); continue;
    }
    if (e.kind === 'waypoint') { add(e, WAYPOINT_H, alpha, false, tile, { bead: true }); continue; }
    if (e.kind !== 'death') { add(e, SKULL_H, alpha, false, tile); continue; }
    for (const a of e.alternatives ?? []) add(a, SKULL_ALT_H, 0.75, true, { title: a.label, date: e.date, confidence: a.confidence, text: a.text, source: a.source, cited: a.cited, who: e.who, place: a.place, alternative: true });
    add(e, SKULL_H, alpha, true, tile);
  }
  return out;
}

// ---------------------------------------------------------------- doubted legs
// A leg scholars doubt (its `doubt`, docs/voyages/README.md) is drawn as a speculative stroke: sparse open rings
// along the path and no line between, over a faint parchment band. Near it, on empty ground of its own medium
// (land for a land leg, sea for a sea leg), a thought cloud with a broken edge trails small separate puffs toward
// the route; a tap on the cloud opens the leg's tile, which opens with the doubt. No lettering and no icon.
const RING_R = 2.6, RING_W = 1.4, RING_EVERY = 16, BAND_W = 6;
const CLOUD_LOBES = [[-13, 2, 8], [-5, -7, 9], [7, -7, 8.5], [14, 2, 7.5], [5, 8, 8], [-6, 8, 7.5]].map((l) => l.map((n) => n * 1.8));
const CLOUD_HW = 44, CLOUD_HH = 33, CLOUD_GAP = 8; // the cloud's half extent, px, and the room kept round it
// f(point) every `step` px along a px path, from half a step in
function along(pts, step, f) {
  let walked = 0, next = step / 2;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], d = Math.hypot(bx - ax, by - ay);
    while (walked + d >= next) { const t = (next - walked) / (d || 1); f([ax + (bx - ax) * t, ay + (by - ay) * t]); next += step; }
    walked += d;
  }
}
function speculative(g, pieces, colour) {
  g.save(); g.setLineDash([]);
  g.strokeStyle = STYLE.parchment; g.lineWidth = BAND_W; g.globalAlpha = 0.35;
  for (const px of pieces) { g.beginPath(); px.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
  g.strokeStyle = colour; g.lineWidth = RING_W; g.globalAlpha = 0.85;
  for (const px of pieces) along(px, RING_EVERY, ([x, y]) => { g.beginPath(); g.arc(x, y, RING_R, 0, 2 * Math.PI); g.stroke(); });
  g.restore();
}
// The puffs from the cloud's edge toward the route, 3 to 5 as the room allows, shrinking as they go: [x, y, r]
const PUFF_GAP = 18, TRAIL = 100; // px between puffs; the least px from a cloud's centre to its leg, room for the trail
function puffs([x, y], [tx, ty]) {
  const L = Math.hypot(tx - x, ty - y) || 1, ux = (tx - x) / L, uy = (ty - y) / L, s0 = 1 / Math.hypot(ux / CLOUD_HW, uy / CLOUD_HH) + 10, s1 = Math.max(s0 + 40, L - 12);
  const n = Math.max(3, Math.min(5, Math.floor((s1 - s0) / 14) + 1)), sizes = [6.5, 5.2, 4.2, 3.2, 2.4].slice(5 - n), gap = Math.min(PUFF_GAP, (s1 - s0) / (n - 1));
  return sizes.map((r, i) => { const s = s0 + gap * i, o = (i % 2 ? -1 : 1) * (5 - i); return [x + ux * s - uy * o, y + uy * s + ux * o, r]; });
}
function drawCloud(g, { x, y, to }, colour) {
  g.save(); g.lineCap = 'round';
  g.fillStyle = STYLE.parchment; g.globalAlpha = 0.85;
  for (const [dx, dy, r] of CLOUD_LOBES) { g.beginPath(); g.arc(x + dx, y + dy, r + 2, 0, 2 * Math.PI); g.fill(); }
  g.strokeStyle = colour; g.globalAlpha = 0.9; g.lineWidth = 2.2; g.setLineDash([7, 5]); // the broken edge
  for (const [dx, dy, r] of CLOUD_LOBES) { const a = Math.atan2(dy, dx); g.beginPath(); g.arc(x + dx, y + dy, r, a - 1.35, a + 1.35); g.stroke(); } // each lobe's outer arc, so it reads as one cloud
  g.setLineDash([]); g.lineWidth = 1.6;
  for (const [px, py, r] of puffs([x, y], to)) { // the trail, small separate clouds drifting toward the leg
    g.fillStyle = STYLE.parchment; g.globalAlpha = 0.85; g.beginPath(); g.arc(px, py, r + 1.5, 0, 2 * Math.PI); g.fill();
    g.globalAlpha = 0.9; g.beginPath(); g.arc(px - r * 0.35, py, r * 0.75, Math.PI * 0.55, Math.PI * 1.75); g.arc(px + r * 0.35, py - r * 0.1, r * 0.8, Math.PI * 1.2, Math.PI * 2.45); g.stroke();
  }
  g.restore();
}
// The tile a doubted or speculative leg opens: its ends, its dates, how sure, the doubt, then its note and source
const legTile = (leg) => ({ title: `${leg.from} to ${leg.to}`, date: leg.dates, confidence: leg.confidence, doubt: leg.doubt, text: leg.note, source: leg.source });
// The clouds of a voyage in view, through any projection: { x, y, h, to, tile } in canvas px, `to` the point of
// the route the trail drifts to. A cloud is listed only when the whole of it is in view.
export function doubtMarks(v, proj, rect) {
  const out = [];
  for (const c of v?.clouds ?? []) {
    if (proj.visible && !(proj.visible(...c.at) && proj.visible(...c.to))) continue;
    const [x, y] = proj.toPx(c.at);
    if (disc(rect, x, y, -CLOUD_HW)) out.push({ x, y, h: 2 * CLOUD_HW, to: proj.toPx(c.to), tile: c.tile });
  }
  return out;
}
// Where each doubted leg's cloud stands, found once a view is placed: the free spot nearest the leg's middle in
// view, on the leg's own medium (field.isLand), inside the frame and clear of what the scene placed (its boxes
// and discs: names, towns, roses, the cartouche, beasts, hills), of every voyage's track and marks, and of the
// clouds before it, TRAIL px or more from the leg so the puffs have room, the puffs too clear of boxes and sprites.
// Tried so first, then without the room the scene keeps round its ornaments, then clear of the sprites alone, then
// anywhere clear of the tracks; a leg with no spot even then, or none of it in view, has no cloud. Kept in
// [lon, lat] so a moving frame carries it. Returns the scene's voyages, each doubted one with its `clouds`.
function placeDoubts(scene, data) {
  const voyages = scene.voyages ?? [], proj = data.proj, field = scene.field;
  if (!voyages.some((v) => v.voyage.legs.some(ringed))) return voyages;
  const pxOf = (leg) => splitAtSeam(pathOf(leg), proj.lonCenter, proj.visible).map((p) => p.map(proj.toPx));
  const track = [];
  for (const v of voyages) {
    for (const leg of v.voyage.legs) for (const px of pxOf(leg)) along(px, 6, (p) => track.push(p));
    for (const m of voyageMarks(v.voyage, proj, { x0: 0, y0: 0, x1: W, y1: H })) track.push([m.x, m.y]);
  }
  const placed = [], hw = CLOUD_HW + CLOUD_GAP, hh = CLOUD_HH + CLOUD_GAP;
  const sprites = [...(scene.monsters ?? []), ...(scene.ships ?? []), ...(scene.mountains ?? [])].map((m) => ({ x: m.x, y: m.y, r: m.size / 2 }));
  const inside = (x, y) => x - hw > 0 && y - hh > 0 && x + hw < W && y + hh < H;
  const medium = (x, y, land) => { // every point of the cloud's ellipse on the leg's medium
    for (let dy = -hh; dy <= hh; dy += 6) for (let dx = -hw; dx <= hw; dx += 6) {
      if ((dx * dx) / (hw * hw) + (dy * dy) / (hh * hh) <= 1 && field.isLand(x + dx, y + dy) !== land) return false;
    }
    return true;
  };
  const clearOfTrack = (x, y) => track.every(([tx, ty]) => Math.abs(tx - x) > hw || Math.abs(ty - y) > hh);
  const clearOfClouds = (x, y) => placed.every((o) => !obbOverlap(o, obb(x, y, 0, hw, hh)));
  const clearOfBoxes = (x, y) => { const b = obb(x, y, 0, hw, hh); return (scene.boxes ?? []).every((o) => !obbOverlap(o, b)); };
  const clear = (discs, k) => (x, y) => discs.every((o) => Math.max(Math.abs(o.x - x) - hw, Math.abs(o.y - y) - hh) > o.r * k);
  const clearOfRoom = clear(scene.occupied ?? [], 0.7), clearOfSprites = clear(sprites, 0.8);
  // the trail too keeps off the scene's boxes and sprites, so no puff sits on a town or a ship
  const trailOff = (trail, boxes) => trail.every(([x, y, r]) => sprites.every((o) => Math.hypot(o.x - x, o.y - y) > o.r * 0.8 + r) && (!boxes || (scene.boxes ?? []).every((o) => !obbOverlap(o, obb(x, y, 0, r, r)))));
  const tiers = [(x, y, land, trail) => medium(x, y, land) && clearOfBoxes(x, y) && clearOfSprites(x, y) && clearOfRoom(x, y) && trailOff(trail(), true),
    (x, y, land, trail) => medium(x, y, land) && clearOfBoxes(x, y) && clearOfSprites(x, y) && trailOff(trail(), true),
    (x, y, land, trail) => medium(x, y, land) && clearOfSprites(x, y) && trailOff(trail(), false), () => true];
  return voyages.map((v) => {
    const clouds = [];
    for (const leg of v.voyage.legs) {
      if (!ringed(leg)) continue;
      const shown = [];
      for (const px of pxOf(leg)) along(px, 4, (p) => { if (p[0] >= 0 && p[1] >= 0 && p[0] <= W && p[1] <= H) shown.push(p); });
      if (!shown.length) continue;
      const [mx, my] = shown[Math.floor(shown.length / 2)], cands = [];
      for (let d = hw + 24; d <= 360; d += 16) for (let k = 0; k < 32; k++) { const a = (k * Math.PI) / 16; cands.push([mx + d * Math.cos(a), my + d * Math.sin(a) * 0.8]); }
      const ok = cands.filter(([x, y]) => inside(x, y) && clearOfTrack(x, y) && clearOfClouds(x, y) && shown.every(([px, py]) => Math.hypot(px - x, py - y) >= TRAIL));
      const nearest = (x, y) => shown.reduce((b, p) => (Math.hypot(p[0] - x, p[1] - y) < Math.hypot(b[0] - x, b[1] - y) ? p : b));
      const spot = tiers.reduce((got, fits) => got ?? ok.find(([x, y]) => fits(x, y, leg.mode === 'land', () => puffs([x, y], nearest(x, y)))), null);
      if (!spot) continue;
      const near = nearest(...spot);
      placed.push(obb(spot[0], spot[1], 0, hw, hh));
      clouds.push({ at: proj.invert(...spot), to: proj.invert(...near), tile: legTile(leg) });
    }
    return clouds.length ? { ...v, clouds } : v;
  });
}

// The marks of the astrolabe's points of interest and the chart-making sites in view: { x, y, h, tile } in canvas
// px, for the same tile as a voyage's mark. They draw nothing of their own (the place is already lettered).
export function sightMarks(sights, proj, rect) {
  const out = [];
  for (const { lon, lat, tile } of sights) {
    if (proj.visible && !proj.visible(lon, lat)) continue;
    const [x, y] = proj.toPx([lon, lat]);
    if (disc(rect, x, y, 0)) out.push({ x, y, h: SIGHT_H, tile });
  }
  return out;
}
const SIGHT_H = 20; // the reach of a place, canvas px, as a mark's height
// The marks a scene drew for the places with a tile (its `lesser` with `mark`), where it drew them (a sight's several
// marks spread apart, a ruin moved clear of a town), held to the earth: { at: [lon, lat], h, name, site }, `at` the
// icon's middle and `h` its reach, the icon's half-diagonal and MARK_MARGIN, so a tap anywhere on it or just off it takes it
const MARK_MARGIN = 8;
export const drawnMarks = (scene, data) => (scene.lesser ?? []).filter((l) => l.mark && l.label)
  .map((l) => ({ at: data.proj.invert(l.label.cx, l.label.cy), h: 2 * (Math.hypot(l.label.hw, l.label.hh) + MARK_MARGIN), name: l.name, site: l.site ?? null }));
// The landmark peaks a scene stood (its `mountains` with `peak`), held to the earth: { at: [lon, lat], w, h, tile },
// `at` the drawing's middle, `w` and `h` its drawn size, `tile` its name and height (peaks.mjs peakTile)
export const drawnPeaks = (scene, data) => (scene.mountains ?? []).filter((m) => m.peak)
  .map((m) => ({ at: data.proj.invert(m.x, m.y), w: m.size, h: m.h, tile: peakTile(m.peak) }));
// The peaks' marks to hit in `proj`'s px: the whole drawn sprite and MARK_MARGIN round it (`hit`, a box, so a tap
// anywhere on the drawing takes it), as a pickMark mark { x, y, h, hit, area, tile }
export const peakHits = (drawn, proj, rect) => drawn.flatMap(({ at, w, h, tile }) => boxHit(at, w / 2 + MARK_MARGIN, h / 2 + MARK_MARGIN, tile, proj, rect));
// One box mark to hit in `proj`'s px, half-sides `hw` and `hh` round `at`, as a pickMark mark { x, y, h, hit, area, tile }
// in a list: none where `at` is out of sight or the box is off `rect`
function boxHit(at, hw, hh, tile, proj, rect) {
  if (proj.visible && !proj.visible(...at)) return [];
  const [x, y] = proj.toPx(at);
  if (!disc(rect, x, y, hw)) return [];
  return [{ x, y, h: 2 * Math.hypot(hw, hh), hit: [[x - hw, y - hh], [x + hw, y - hh], [x + hw, y + hh], [x - hw, y + hh]], area: 4 * hw * hh, tile }];
}
// A bare hub's tile (a sheet whose chart has no rose, drawn with its lines meeting at a point): why there is no rose, and,
// where a rose is drawn on it, that the rose is `lent`; of an `unscanned` chart (atlas.mjs) it says only what is known.
// The first rose on a chart is the Catalan Atlas's: docs/atlas/ornaments.md names the source.
export const hubTile = ({ source, unscanned }, lent) => ({ note: true, title: `${chartName(source)}: no rose${unscanned ? ' known' : ''}`, drawn: unscanned ? 'The point where the lines meet.' : 'Only the point where the lines meet.', real: 'No chart before the Catalan Atlas of 1375 is known to carry a compass rose; ' + (unscanned ? 'of this one only a tracing of its lines has been read here.' : 'the chartmaker marked only the point where the lines meet.') + (lent ? ' The rose drawn here is lent from a later chart.' : '') });
const HUB_HIT = 48; // half the side of a bare hub's hit box, canvas px: as big as a small rose
// The bare hubs of a placed scene (anchorScene's), as pickMark marks in `proj`'s px: a box on the hub. As with figureHits, a
// hub whose sheet the frame at `zoom` does not ink (bandInk) is no mark, and with the roses hidden no tile speaks of one.
export function hubHits(anchored, proj, rect, zoom) {
  const roses = anchored?.show?.kinds.has('rose'), inkOf = bandInk(anchored?.bands, zoom, anchored?.turn);
  return (anchored?.hubs ?? []).filter((h) => inkOf(h.band) > 0)
    .flatMap((h) => boxHit([h.lon, h.lat], HUB_HIT, HUB_HIT, hubTile(h, h.lent && roses), proj, rect));
}
// The places' marks to hit, { x, y, h, tile } in `proj`'s px, for `spots` [{ lon, lat, tile }] (sightMarks'): the one
// drawn for each (`drawn`, drawnMarks), by name and mark, where the scene drew one; else where the place is (a place
// lettered on the chart, or a stand-in left out for want of room)
export function sightHits(spots, drawn, proj, rect) {
  return spots.flatMap((spot) => {
    const m = drawn.find((d) => d.name === spot.tile.title && d.site === (spot.tile.site ?? null));
    if (!m) return sightMarks([spot], proj, rect);
    if (proj.visible && !proj.visible(...m.at)) return [];
    const [x, y] = proj.toPx(m.at);
    return disc(rect, x, y, 0) ? [{ x, y, h: m.h, tile: spot.tile }] : [];
  });
}

// A drawn ornament's tile: what such a figure is on a chart, then, where the pack records it, the work it was cut from and
// its scan, and the Learn page that says more. Placeholder copy, in the Learn pages' words where they have them
// (docs/learn): every figure that could take a note has one (docs/decisions.md, 2026-10-29).
const FIGURE_FROM = { 'carta-marina': 'Olaus Magnus, Carta Marina, 1539', catalan: 'the Catalan Atlas, 1375', 'de-la-cosa': 'Juan de la Cosa, 1500',
  plancius: 'Petrus Plancius, Tabula geographica, 1609', dulcert: 'Angelino Dulcert\'s chart, Majorca, 1339', pare: 'Ambroise Paré, Des monstres', debry: 'Theodor de Bry after John White, 1590' };
const LEARN = { monsters: { url: 'learn/sea-monsters-and-ships.html', title: 'Sea monsters and ships' }, roses: { url: 'learn/rhumb-lines.html', title: 'Rhumb lines and wind roses' },
  charts: { url: 'learn/portolan-charts.html', title: 'What a portolan chart was' }, makers: { url: 'learn/charts-and-makers.html', title: 'The charts and makers behind the ornaments' } };
export const FIGURE_COPY = {
  monster: { title: 'A sea monster', learn: LEARN.monsters,
    text: 'Sea monsters are beings from folklore, imagined at great size, often shown threatening ships or spouting water. Some may rest on real animals, such as whales and giant squid. Chartmakers drew them in open water as ornament.' },
  ship: { title: 'A ship', learn: LEARN.monsters, text: 'Chartmakers drew the ships of their own day in open water, as ornament: a sign that the sea is sailed.' },
  rose: { title: 'A compass rose', learn: LEARN.roses,
    text: 'A rose stands where the chart\'s lines meet and names their directions: the 16 winds of the mariner\'s compass, 32 from about 1450. The Catalan Atlas of 1375 was the first chart to draw one.' },
  mountain: { title: 'Hills', learn: LEARN.charts, text: 'A portolan chart is about the coast and leaves the inland nearly blank. Where its maker drew hills they say that high ground is there, and are no survey of it.' },
  figure: { title: 'A figure of the chart', learn: LEARN.charts,
    text: 'Some chartmakers put figures on the land: a banner over a city, a ruler, a beast, a range of mountains. Each stands where its chart puts it, which is not always where the place lies.' },
  cartouche: { title: 'The cartouche', learn: LEARN.makers, text: 'A cartouche is a decorated frame for a chart\'s title. This one holds the map\'s title.' },
  scale: { title: 'The scale bar', learn: LEARN.charts, text: 'A portolan chart carries a linear scale bar, on the old charts marked in portolan miles. This one measures the view in the unit written beside it.' },
};
// A chart's own land figure takes the name its chart's set gives it (atlas.mjs) as its title.
export function figureTile(s, kind = s.kind, { name, lent, unscanned } = {}) {
  const from = s.id?.startsWith('ship-w-') ? 'Master W with the Key, about 1475 to 1490' : s.id?.startsWith('mountains-') ? 'Jorge de Aguiar, 1492' : FIGURE_FROM[s.style];
  const made = !from ? null : s.pack === 'vivid' ? `Redrawn after ${from}.` : `Cut from ${from}.`;
  const none = kind === 'ship' ? 'ships at sea' : 'sea monsters';
  const note = lent && `${unscanned ? `No ${none} are known on ${lent}` : `${lent} drew no ${none}`}; this one is lent.`;
  const about = [note, made].filter(Boolean).join(' ') || null;
  return { ...(FIGURE_COPY[kind] ?? { title: 'An ornament' }), ...(kind === 'figure' && name && { title: name }), about, ...(s.source?.page && { cited: { url: s.source.page, title: 'The scan' } }) };
}
// The ornaments a placed scene drew (anchorScene's roses, hills, land figures, sea monsters and ships), as pickMark marks in
// `proj`'s px: the figure's box, at the size it is drawn in `proj` (grown as drawAnchored grows it), is the place to click. A figure the frame at `zoom` does not ink
// (bandInk) is no mark; a hill that is a named peak has its own tile (peakHits). A town's glyph is its place, not an
// ornament, and takes none here.
export function figureHits(anchored, proj, rect, zoom) {
  const show = anchored?.show?.kinds, inkOf = bandInk(anchored?.bands, zoom, anchored?.turn), grow = anchored?.k && proj.k ? proj.k / anchored.k : 1;
  const kinds = [['rose', anchored?.roses, 0.5], ['mountain', (anchored?.mountains ?? []).filter(({ o }) => !o.peak), 0.5], ['figure', anchored?.figures, 0.5], ['monster', anchored?.monsters, 0.5], ['ship', anchored?.ships, 0.6]];
  return kinds.flatMap(([kind, list, up]) => (show?.has(kind) ? list ?? [] : []).flatMap(({ o, at }) => {
    if (inkOf(o.band) <= 0 || (proj.visible && !proj.visible(...at))) return [];
    const img = o.sprite?.img, [x, y] = proj.toPx(at), s = grow ** STYLE.sizeFactor[kind], w = o.size * s, h = o.ink ? o.h * s : img ? (w * img.height) / img.width : w;
    if (!(w > 0 && h > 0)) return [];
    const x0 = x - w / 2, x1 = x + w / 2, y0 = y - h * up, y1 = y + h * (1 - up);
    if (x1 < rect.x0 || x0 > rect.x1 || y1 < rect.y0 || y0 > rect.y1) return [];
    return [{ x, y: (y0 + y1) / 2, h, hit: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], area: w * h, tile: figureTile(o.sprite ?? {}, kind, o) }];
  }));
}

// A birth: a ring round a dot in the person's red over a parchment disc, a placeholder the design will come back to
// (the mockups of #161 tried a star, a sun and this ring); lighter than a skull, so a coast of them is not a field of pins.
function drawBirth(g, x, y, colour = PERSON_RED) {
  const alpha = g.globalAlpha;
  g.save();
  g.fillStyle = STYLE.parchment; g.globalAlpha = 0.9 * alpha; g.beginPath(); g.arc(x, y, 9, 0, 2 * Math.PI); g.fill();
  g.globalAlpha = alpha; g.strokeStyle = g.fillStyle = colour; g.lineWidth = 2.4;
  g.beginPath(); g.arc(x, y, 6, 0, 2 * Math.PI); g.stroke();
  g.beginPath(); g.arc(x, y, 2.2, 0, 2 * Math.PI); g.fill();
  g.restore();
}

// A skull and crossbones `h` px tall centred on x, y, in ink over a parchment disc so it reads on the lattice
function drawSkull(g, x, y, h) {
  g.save();
  const alpha = g.globalAlpha; // a faint skull is the same skull at the caller's alpha
  g.translate(x, y); g.scale(h / 18, h / 18); // drawn in an 18-unit box, -9 to 9
  g.fillStyle = STYLE.parchment; g.globalAlpha = 0.85 * alpha;
  g.beginPath(); g.arc(0, 0, 12, 0, 2 * Math.PI); g.fill();
  g.globalAlpha = alpha; g.fillStyle = g.strokeStyle = STYLE.ink; g.lineCap = 'round';
  for (const s of [-1, 1]) { // the bones, crossed under the jaw, a knob either side of each end
    const a = [-6.5 * s, 3.5], b = [6.5 * s, 8.5], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], n = [-u[1], u[0]];
    g.lineWidth = 2; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke();
    for (const [e, out] of [[a, -1], [b, 1]]) for (const k of [-1, 1]) {
      g.beginPath(); g.arc(e[0] + out * u[0] * 0.5 + k * n[0], e[1] + out * u[1] * 0.5 + k * n[1], 1.3, 0, 2 * Math.PI); g.fill();
    }
  }
  g.beginPath(); g.arc(0, -3.5, 5.5, 0, 2 * Math.PI); g.fill(); // cranium
  g.beginPath(); g.roundRect(-3.4, 0.5, 6.8, 4, 1.2); g.fill(); // jaw
  g.fillStyle = g.strokeStyle = STYLE.parchment;
  for (const sx of [-2.2, 2.2]) { g.beginPath(); g.ellipse(sx, -3.4, 1.55, 1.85, 0, 0, 2 * Math.PI); g.fill(); } // sockets
  g.beginPath(); g.moveTo(0, -1.2); g.lineTo(-0.9, 0.6); g.lineTo(0.9, 0.6); g.closePath(); g.fill(); // nose
  g.lineWidth = 0.7; g.lineCap = 'butt';
  for (const tx of [-1.15, 1.15]) { g.beginPath(); g.moveTo(tx, 1.9); g.lineTo(tx, 4.5); g.stroke(); } // three teeth between two gaps
  g.beginPath(); g.moveTo(-3.4, 2.4); g.lineTo(3.4, 2.4); g.stroke();
  g.restore();
}

// The clip a city's plan is drawn through: its urban footprint, and the land within it (a lagoon city's water too).
const cityClip = (t, data) => (cg) => {
  cg.beginPath();
  for (const ring of t.city.rings) ring.forEach(([x, y], i) => (i ? cg.lineTo(x, y) : cg.moveTo(x, y)));
  cg.clip('evenodd');
  if (t.city.lagoon) return; // a lagoon city stands over its water
  cg.beginPath();
  traceLand(cg, data, t.city.land);
  cg.clip('evenodd');
};
// The ink each placed band's ornaments are drawn at, as a function of a band number (docs/atlas/README.md, "The page
// turn"): `bands` the bands placed, `zoom` the zoom drawn at. One band placed is at full ink whatever the zoom, so a move
// that leaves its band draws it until the stop places the next. Two placed (the stop fell inside a turn's span) take
// the turn's inks at `zoom`, so a zoom inside the span fades one into the other; past both, the nearer stays whole.
// Whatever belongs to no band (the pinned rose and its lines, `band` undefined) is at full ink.
export function bandInk(bands, zoom, turn) {
  if (!bands || bands.length < 2) return () => 1;
  // past both bands' zooms, the nearer whole; the incoming band, bands[1], is numbered by the edge's zoom
  const at = new Map(bandsAt(zoom, turn).map(({ band, alpha }) => [band.band, alpha]));
  if (!bands.some((b) => at.get(b) > 0)) { const near = zoom < bands[1] ? bands[0] : bands[1]; return (b) => (b == null || b === near ? 1 : 0); }
  return (b) => (b == null ? 1 : at.get(b) ?? 0);
}

function drawScene(g, scene, data, bg, view) {
  g.save();
  g.setTransform(view.scale, 0, 0, view.scale, -view.x * view.scale, -view.y * view.scale);
  // Only what meets the view is traced or drawn; a view skips the rest of the scene.
  const r = viewRect(g, view), idx = indexOf(data), paper = paperSheet(bg, data.proj);
  const land = idx.land.filter((l) => meets(r, l.box)).map((l) => l.poly);
  const coast = idx.coast.filter((c) => meets(r, c.box)).map((c) => c.run);
  const bgPart = (x0, y0, x1, y1) => {
    x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0));
    x1 = Math.min(W, Math.ceil(x1)); y1 = Math.min(H, Math.ceil(y1));
    if (x1 > x0 && y1 > y0) g.drawImage(paper, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
  };

  // 1. parchment
  bgPart(r.x0, r.y0, r.x1, r.y1);

  // 1.1 the sea's depth, in the parchment, under everything else (depth.mjs)
  if (data.depth) paintDepth(g, data.depth, data.proj, r, data.mPerPx, { ink: STYLE.ink, sea: STYLE.sea, font: STYLE.font });

  // 2. land
  paintLand(g, data, land, coast, scene.relief && { ...scene.relief, humps: [] });

  // 2.1 the warped pieces of a chart's scan laid over the land and sea, under the lattice and every ornament (overlays.mjs)
  for (const o of scene.overlays) if (o.mode === 'pieces') drawOverlay(g, o, data.proj, o.opacity, { w: W, h: H });

  // 3. rhumb lattice: 16 nodes on a circle plus the centre, 32 rhumb lines each, in three inks
  const rays = latticeOf(scene, data);
  const inks = [STYLE.ink, STYLE.windRed, STYLE.windGreen]; // by kind: wind, quarter-wind, half-wind
  const show = scene.show ?? { kinds: new Set(KINDS), names: true, rhumb: true };
  const inkOf = bandInk(scene.bands, scene.zoom, scene.turn), faded = (o) => inkOf(o.band);
  for (const band of show.rhumb ? [...new Set(rays.map((ray) => ray.band))] : []) {
    const a = inkOf(band);
    if (a <= 0) continue;
    for (const [kind, ink] of inks.entries()) {
      const mine = rays.filter((ray) => ray.band === band && ray.kind === kind && meets(r, ray.box));
      for (const fine of new Set(mine.map((ray) => ray.fine))) {
        const lines = mine.filter((ray) => ray.fine === fine).map((ray) => ray.line);
        limn(g, lines, data.proj.toPx, { color: ink, alpha: STYLE.rhumbAlpha * a * fine, width: STYLE.rhumbWidth, oneStroke: true, ...data.proj.seam });
      }
    }
  }

  // 3.2 an azimuthal projection's rim: the horizon, or where the chart stops
  if (data.proj.rim) {
    g.save(); g.beginPath(); g.arc(W / 2, H / 2, data.proj.rim, 0, 2 * Math.PI);
    g.strokeStyle = STYLE.ink; g.lineWidth = 2; g.stroke();
    g.beginPath(); g.arc(W / 2, H / 2, data.proj.rim + 5, 0, 2 * Math.PI); g.lineWidth = 0.8; g.stroke(); g.restore();
  }

  // 3.5 cities, over their urban footprint and on land only (a lagoon city over its water too),
  // under the coast and the ornaments
  for (const t of scene.towns) {
    if (!t.city || !meets(r, t.city.box)) continue;
    drawCity(g, t.city.plan, r, {
      ink: STYLE.ink, parchment: STYLE.parchment,
      clip: cityClip(t, data),
    });
  }

  // 4. coast
  paintCoast(g, data, coast);

  // 4.5 town footprints: a city's built-up area, washed terracotta and edged in ink once its long
  // side passes URBAN_PX on screen, the wash coming in over the next half doubling of zoom; on land
  // only, as the footprint is coarser than the coast and would otherwise spill over the water.
  // Under a city plan the wash is light and its edge kept, so the built-up ground still reads as
  // one; elsewhere it is fuller and little houses stand in it, HOUSE_GAP apart on a lattice fixed
  // to the map, so a pan keeps them where they were.
  const plans = scene.towns.filter((t) => t.city), planned = new Set(plans.map((t) => t.city.poly));
  const under = (u) => planned.has(u.poly) || plans.some((t) => u.box.x0 < t.city.box.x1 && u.box.x1 > t.city.box.x0 && u.box.y0 < t.city.box.y1 && u.box.y1 > t.city.box.y0);
  const washes = idx.urban.map((u) => {
    const ramp = Math.min(1, 2 * (Math.max(u.box.x1 - u.box.x0, u.box.y1 - u.box.y0) * view.scale / URBAN_PX - 1)), plan = under(u);
    return { u, ramp, plan, a: ramp * (plan ? 0.3 : 0.62) };
  }).filter(({ u, a }) => a > 0 && meets(r, u.box));
  if (washes.length) {
    g.save(); g.beginPath(); traceLand(g, data, land); g.clip('evenodd');
    for (const { u, a } of washes) {
      fill(g, [u.poly], data.proj.toPx, { color: STYLE.terracotta, alpha: a, ...data.proj.seam });
      g.save(); g.beginPath(); trace(g, [u.poly], data.proj.toPx, { ...data.proj.seam });
      g.globalAlpha = Math.min(1, a * 1.5); g.strokeStyle = STYLE.ink; g.lineWidth = 0.8 / view.scale; g.stroke(); g.restore();
    }
    // clear of the town icons, which stand over them
    const icons = [...scene.towns.filter((t) => !t.city), ...(scene.lesser ?? [])].map((t) => {
      const hw = (t.sprite ? (t.h * t.sprite.img.width) / t.sprite.img.height : t.h * 0.6) / 2 + 4;
      return { x0: t.x - hw, x1: t.x + hw, y0: t.y - t.h - 4, y1: t.y + 6 };
    }).concat((scene.lesser ?? []).map(({ label: b }) => ({ x0: b.cx - b.hw - 3, x1: b.cx + b.hw + 3, y0: b.cy - b.hh - 3, y1: b.cy + b.hh + 3 }))); // and a lesser place's name
    const pts = housesIn(washes.filter((w) => !w.plan), data, scene.field, plans, r), clear = [];
    for (let i = 0; i < pts.length; i += 4) if (!icons.some((b) => pts[i] > b.x0 && pts[i] < b.x1 && pts[i + 1] > b.y0 && pts[i + 1] < b.y1)) clear.push(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]);
    drawHouses(g, clear, { ink: STYLE.ink });
    g.restore();
  }

  // 5. roses
  const spriteIn = (s, x, y, size) => disc(r, x, y, Math.hypot(size, (size * s.img.height) / s.img.width));
  const inked = (o, draw) => { const a = faded(o); if (a <= 0) return; g.globalAlpha = a; draw(); g.globalAlpha = 1; };
  for (const d of show.kinds.has('rose') ? scene.roseDraws : []) if (spriteIn(d.sprite, d.x, d.y, d.size)) inked(d, () => drawSprite(g, d.sprite, d.x, d.y, d.size, { anchor: [0.5, 0.5], rot: roseTurn(data.proj) }));

  // 5.5 mountains, inland, under the towns and names
  for (const m of show.kinds.has('mountain') ? scene.mountains ?? [] : []) {
    if (m.peak) { if (disc(r, m.x, m.y, m.h)) (m.ink ? drawPeakInk(g, m.x, m.y, m.h) : drawPeakTall(g, m.x, m.y, m.h, m.peak.elevation, STYLE.ink)); continue; }
    if (spriteIn(m.sprite, m.x, m.y, m.size)) drawSprite(g, m.sprite, m.x, m.y, m.size, { anchor: [0.5, 0.5] });
  }

  // 6. towns
  for (const t of scene.towns) {
    if (t.city) continue;
    if (!t.sprite) { if (disc(r, t.x, t.y - t.h / 2, t.h * 0.75)) drawTower(g, t); continue; }
    const h = t.h, w = (h * t.sprite.img.width) / t.sprite.img.height;
    if (disc(r, t.x, t.y - h / 2, Math.hypot(w, h) / 2)) drawSprite(g, t.sprite, t.x, t.y, w, { anchor: [0.5, 1] });
  }
  for (const t of scene.lesser ?? []) if (disc(r, t.x, t.y - t.h / 2, t.h * 0.75)) drawTower(g, t);

  // 7. names, in ink, the chief towns in red; the continents and regions first, under them. Those
  // have their own settings, so they are drawn whether or not the other names are.
  g.save();
  g.fillStyle = STYLE.ink; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const w of scene.worldNames) {
    if (!disc(r, w.x, w.y, w.r)) continue;
    letterWorldName(g, w, w.x, w.y);
  }
  g.restore();
  const shown = show.names ? scene.names.filter((n) => disc(r, n.x, n.y, n.r)) : [];
  // a city's name on a parchment plate, so it reads over the roofs
  for (const n of shown.filter((n) => n.plate)) {
    const { cx, cy, hw, hh } = n.box;
    g.fillStyle = hexA(STYLE.parchment, 0.92); g.fillRect(cx - hw - 4, cy - hh - 1, 2 * hw + 8, 2 * hh + 2);
    g.strokeStyle = hexA(STYLE.windRed, 0.7); g.lineWidth = 0.75; g.strokeRect(cx - hw - 4, cy - hh - 1, 2 * hw + 8, 2 * hh + 2);
  }
  const opts = letterOptions(data);
  letter(g, shown.filter((n) => !n.red), data.proj.toPx, { ...opts, color: STYLE.ink });
  letter(g, shown.filter((n) => n.red), data.proj.toPx, { ...opts, color: STYLE.windRed });
  if (show.kinds.has('mountain') && scene.peakNames?.length) {
    g.save();
    g.font = `italic ${PEAK_NAME_SIZE}px "${STYLE.font}"`; g.fillStyle = STYLE.ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const n of scene.peakNames) if (disc(r, n.x, n.y, n.box.hw)) g.fillText(n.text, n.x, n.y);
    g.restore();
  }

  // 7.9 a chart's own land figures (Dulcert's kings, banners and city), 8. monsters, 9. ships
  for (const f of show.kinds.has('figure') ? scene.figures ?? [] : []) if (spriteIn(f.sprite, f.x, f.y, f.size)) inked(f, () => drawSprite(g, f.sprite, f.x, f.y, f.size, { anchor: [0.5, 0.5] }));
  for (const m of show.kinds.has('monster') ? scene.monsters : []) if (spriteIn(m.sprite, m.x, m.y, m.size)) inked(m, () => drawSprite(g, m.sprite, m.x, m.y, m.size, { flip: m.flip, anchor: [0.5, 0.5] }));
  for (const s of show.kinds.has('ship') ? scene.ships : []) if (spriteIn(s.sprite, s.x, s.y, s.size)) inked(s, () => drawSprite(g, s.sprite, s.x, s.y, s.size, { flip: s.flip, rot: s.flip ? -s.tilt : s.tilt, anchor: [0.5, 0.6] }));

  // the voyages over the ornaments, under the cartouche
  // 9.1 the charts' sheets, each whole and opaque, over everything on the map, the last laid on top (overlays.mjs); their notes are drawn nowhere, found by the cursor (page.js)
  for (const o of scene.overlays) if (o.mode === 'sheet') drawSheet(g, o, data.proj, o.sheet);
  // a voyage rides over the sheets, wherever they lie (docs/spec/design.md, "A laid sheet and what the user flies to next")
  drawVoyages(g, scene.voyages, data.proj, r, viewRect(g, view, 0));

  // 10. cartouche, lettered in its cleared panel
  const c = scene.cartouche;
  if (show.kinds.has('cartouche') && meets(r, { x0: c.x, y0: c.y, x1: c.x + c.w, y1: c.y + c.h })) drawCartouche(g, c, bgPart);
  g.restore();
  drawScaleBar(g, data, paper, view, W, H, show.scale, scene.scaleSprite, scalePlace(scene));
  // 11. the atlas's sheets in red, over everything, when asked for
  if (scene.debug?.length) {
    g.save();
    g.setTransform(view.scale, 0, 0, view.scale, -view.x * view.scale, -view.y * view.scale);
    drawSheetsDebug(g, scene.sheets, scene.debug, data.proj, viewRect(g, view, 0));
    g.restore();
  }
}

// The atlas's sheets in red (`debug=` in the page's hash, docs/atlas/under-the-hood.md), to see the grid the roses
// and lines stand on: `sheets` strokes each extent, walked edge by edge through the projection so it bows where the
// projection does, letters its name (and a curated sheet's source) inside its top-left corner, and dashes a curated
// sheet's shadows; `rings` adds each hidden circle, its hub a hollow dot and its sixteen nodes filled, hollow in
// shadow. It is drawn only: nothing is placed, cleared or ruled by it. `rect` is the view; a name whose corner is out
// of it is lettered at the top-left of what is seen of the sheet, below any name already there.
const DEBUG_RED = '#d00', DEBUG_STEPS = 32, DEBUG_RING = 64;
export const DEBUG_LAYERS = ['sheets', 'rings'];
function drawSheetsDebug(g, sheets, debug, proj, rect) {
  if (!sheets?.length) return;
  const pad = { x0: rect.x0 - 20, y0: rect.y0 - 20, x1: rect.x1 + 20, y1: rect.y1 + 20 };
  const stroke = (path, dash = []) => {
    g.setLineDash(dash);
    for (const piece of splitAtSeam(path, proj.lonCenter, proj.visible)) {
      const px = piece.map(proj.toPx);
      if (!meets(pad, boxOf(px))) continue;
      g.beginPath(); px.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    }
  };
  // an extent's outline, south edge west to east, then up the east edge, back along the north and down the west
  const edges = (e) => {
    const corners = [[e.west, e.south], [e.east, e.south], [e.east, e.north], [e.west, e.north], [e.west, e.south]], path = [corners[0]];
    for (let k = 1; k < corners.length; k++) {
      const [p, q] = [corners[k - 1], corners[k]];
      for (let i = 1; i <= DEBUG_STEPS; i++) path.push([p[0] + ((q[0] - p[0]) * i) / DEBUG_STEPS, p[1] + ((q[1] - p[1]) * i) / DEBUG_STEPS]);
    }
    return path;
  };
  const dot = (lon, lat, rad, filled) => {
    if (proj.visible && !proj.visible(lon, lat)) return;
    const [x, y] = proj.toPx([lon, lat]);
    if (!disc(pad, x, y, rad)) return;
    g.beginPath(); g.arc(x, y, rad, 0, 2 * Math.PI);
    if (filled) g.fill(); else g.stroke();
  };
  g.save();
  g.strokeStyle = g.fillStyle = DEBUG_RED; g.globalAlpha = 1; g.lineWidth = 1.5; g.lineJoin = 'round';
  g.font = `12px "${STYLE.font}"`; g.textAlign = 'left'; g.textBaseline = 'top';
  const lettered = [];
  for (const sh of sheets) {
    if (debug.includes('sheets')) {
      stroke(edges(sh.extent));
      for (const e of sh.shadow ?? []) stroke(edges(e), [6, 4]);
      g.setLineDash([]);
      // the name inside the top-left corner, or the top-left of what is seen of the sheet
      const [nx, ny] = proj.toPx([sh.extent.west, sh.extent.north]), box = boxOf(edges(sh.extent).map(proj.toPx));
      const w = Math.max(...[sh.name, sh.source ?? ''].map((t) => g.measureText(t).width)), h = sh.source ? 28 : 14, x = Math.max(nx, rect.x0) + 4;
      let y = Math.max(ny, rect.y0) + 4;
      while (lettered.some((l) => x < l.x1 && l.x0 < x + w && y < l.y1 && l.y0 < y + h)) y += 16;
      if ((!proj.visible || proj.visible(sh.extent.west, sh.extent.north)) && x < Math.min(box.x1, rect.x1) - 4 && y < Math.min(box.y1, rect.y1) - 4) {
        // haloed in parchment, so a name reads over the land and the lines
        g.save(); g.strokeStyle = STYLE.parchment; g.lineWidth = 3; g.lineJoin = 'round';
        for (const [t, dy] of [[sh.name, 0], [sh.source, 14]]) if (t) { g.strokeText(t, x, y + dy); g.fillText(t, x, y + dy); }
        g.restore();
        lettered.push({ x0: x, x1: x + w, y0: y, y1: y + h });
      }
    }
    if (debug.includes('rings')) {
      const c = sh.circle, cy = mercDeg(c.lat), R = mercDeg(c.nodes[0].lat) - cy, ring = [];
      for (let i = 0; i <= DEBUG_RING; i++) {
        const b = (i * 2 * Math.PI) / DEBUG_RING;
        ring.push([c.lon + R * Math.sin(b), (2 * Math.atan(Math.exp((cy + R * Math.cos(b)) * RAD)) - Math.PI / 2) / RAD]);
      }
      stroke(ring);
      g.setLineDash([]);
      dot(c.lon, c.lat, 4, false);
      for (const n of c.nodes) dot(n.lon, n.lat, 3, !inShadow(sh, n.lon, n.lat));
    }
  }
  g.restore();
}

// The phone layout's cards: the cartouche and the scale bar on canvases of their own, set by the page
// beside the map rather than on the sea. The cartouche card is the cartouche's own size; the scale
// card is SCALE_CARD_W x SCALE_CARD_H, the bar at the bottom left of it as on the sheet.
const SCALE_CARD_W = 700, SCALE_CARD_H = 170;
function drawCartoucheCard(g, c, bg) {
  g.clearRect(0, 0, c.w, c.h);
  const paper = paperSheet(bg, null);
  drawCartouche(g, { ...c, x: 0, y: 0 }, (x0, y0, x1, y1) => g.drawImage(paper, x0 + 22, y0 + 22, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0)); // the parchment from the sheet's corner
}
function drawScaleCard(g, proj, bg, style, sprite) {
  g.clearRect(0, 0, SCALE_CARD_W, SCALE_CARD_H);
  drawScaleBar(g, { proj }, paperSheet(bg, null), { scale: 1, x: 0, y: (H - SCALE_CARD_H) / 2 }, W, SCALE_CARD_H, style, sprite);
}

// ---------------------------------------------------------------- anchored to the earth

// A placed scene's ornaments as longitude and latitude, so a moving frame can draw them through the
// live projection. Placement is unchanged: once a view, at release. The late drawings (lateOf) join
// them at the zooms IN_DRAG names; the town washes and houses are left out of a moving frame, and the
// release draws them.
// The roses a page or a sheet draws from `roses`: the biggest as `big` (the first of a seeded order under a `seed`),
// the rest as `smallRoses`, taken one per node; mixed sets ring the smaller roses, a set of big ones rings them at
// 110 px. `ring` takes them in a seeded order too, so a selection of many shows more of itself.
function roseSet(roses, seed) {
  const bigSizePx = Math.max(...roses.map((s) => s.sizePx));
  const picked = seed == null ? roses.find((s) => s.sizePx === bigSizePx) : castOrder(roses, seed, () => 1)[0];
  const big = { ...picked, sizePx: bigSizePx };
  const rest = roses.filter((s) => s !== picked), small = rest.filter((s) => s.sizePx < bigSizePx);
  const smallRoses = small.length ? small : rest.length ? rest.map((s) => ({ ...s, sizePx: 110 })) : [{ ...big, sizePx: 110 }];
  return { big, smallRoses, ring: seed == null ? smallRoses : castOrder(smallRoses, seed ^ 0x5bd1e995, () => 1) };
}

// Rays grouped for a moving frame, by band, by ink (finerInk) and by their sheet's width, each group's lines by wind (black, red, green)
function rayGroups(rays) {
  const groups = new Map();
  for (const { band, fine, across, kind, line } of rays) {
    const key = `${band}/${fine}/${across}`;
    if (!groups.has(key)) groups.set(key, { band, fine, across, lines: [[], [], []] });
    groups.get(key).lines[kind].push(line);
  }
  return [...groups.values()];
}
// Whether the lines of `from` (the anchored scene in hand), drawn in a moving frame at `zoom`, have the ink a stop there gives the same sheets
const landsInked = (from, zoom) => {
  const out = from.zoom - zoom;
  return from.rayBands.every(({ across }) => [0, 1].every((kind) => movingInk(kind, across, out) === finerInk(kind, across / 2 ** out)));
};
const sheetIds = (sheets) => (sheets ?? []).map((sh) => sh.id).sort().join();
// The rhumb lines a stop at `view` will draw, worked out alone, with no placement, so a flight can fade them in on its
// way (drawAnchored's `crossing`). `opts` are createScene's `overlap`, `tune`, `rhumb`. Null where there is nothing to
// cross to: no lines asked for, or `from` (the anchored scene in hand) already stands on the same sheets and its lines
// arrive at the stop's ink. `sheets` are the ids of the sheets it lands on: a rose on one of them stays.
export function linesAhead(view, from, opts = {}) {
  if (opts.rhumb === false) return null;
  const at = clampView(view), knobs = tuneOf(opts.tune), overlap = overlapRule(opts.overlap), turned = bandsAt(at.zoom, knobs.turn);
  const sheets = placedSheets(at, turned, knobs, overlap);
  if (sheetIds(sheets) === sheetIds(from?.sheets) && landsInked(from, at.zoom)) return null;
  const rays = latticeOf({ sheets, zoom: at.zoom, overlap, roseLines: knobs.roselines === 1, roseReach: roseReachAt(at.zoom, knobs, overlap) }, { proj: makeProjection(at) });
  const inkOf = bandInk(turned.map(({ band }) => band.band), at.zoom, knobs.turn);
  return { zoom: at.zoom, sheets: new Set(sheets.map((sh) => sh.id)), rayBands: rayGroups(rays).map((r) => ({ ...r, ink: inkOf(r.band) })) };
}

function anchorScene(scene, data) {
  const ll = (o) => ({ o, at: data.proj.invert(o.x, o.y) }), rays = latticeOf(scene, data);
  return {
    k: data.proj.k, show: scene.show, scaleSprite: scene.scaleSprite, cartouche: scene.cartouche, cartouchePos: scene.cartouchePos, scalePos: scene.scalePos, scaleGap: scene.scaleGap, voyages: scene.voyages, overlays: scene.overlays,
    rays, sheets: scene.sheets, debug: scene.debug,
    zoom: scene.zoom, rayBands: rayGroups(rays), // a page turn's two networks are told by band (bandInk); the pinned rose's lines are band undefined
    bands: scene.bands, turn: scene.turn,
    roses: scene.roseDraws.map(ll), hubs: scene.bareHubs ?? [], mountains: (scene.mountains ?? []).map(ll),
    towns: [...scene.towns.filter((t) => !t.city), ...(scene.lesser ?? [])].map(ll),
    monsters: scene.monsters.map(ll), ships: scene.ships.map(ll), figures: (scene.figures ?? []).map(ll),
    names: scene.names.filter((n) => !n.plate),
    late: lateOf(scene, data, ll),
  };
}

// A continent's or region's name at [x, y]: in ink, or its own colour, and the small reading under it where it has one.
function letterWorldName(g, w, x, y) {
  g.fillStyle = w.color ?? STYLE.ink;
  g.font = `${w.italic ? 'italic ' : ''}${w.size}px "${STYLE.font}"`;
  g.letterSpacing = `${w.spacing}px`;
  g.fillText(w.text, x + w.spacing / 2, y); // the trailing space of the last letter, taken back
  if (!w.sub) return;
  g.fillStyle = hexA(STYLE.ink, 0.72);
  g.font = `${w.subSize}px "${STYLE.font}"`;
  g.letterSpacing = `${REGION_LETTERING.subSpacing}px`;
  g.fillText(w.sub, x + REGION_LETTERING.subSpacing / 2, y + w.subDy);
}

// The late drawings (those once drawn only at the stop) as a moving frame holds them: kept as
// longitude and latitude where they stand on the earth, drawn through the live projection like the
// ornaments. IN_DRAG says at which whole zooms (the view's zoom, rounded down) each is drawn in a drag;
// a layer left out at a zoom waits for the stop. Every late layer is in at every zoom: mountains and
// trees that blink out under the hand read as broken, and that is worse than a frame over 16.7 ms
// (docs/measurements.md, "A frame while dragging", has what each one costs).
const LATE = ['relief', 'trees', 'worldNames', 'cities'];
const EVERY_ZOOM = Array.from({ length: 31 }, (_, z) => z);
const IN_DRAG = { relief: new Set(EVERY_ZOOM), trees: new Set(EVERY_ZOOM), worldNames: new Set(EVERY_ZOOM), cities: new Set(EVERY_ZOOM) };
function lateOf(scene, data, ll) {
  return {
    // the peaks alone: a hump is never drawn as a shape, only stood on by a Catalan sprite, one of the ornaments
    relief: scene.relief && { peaks: scene.relief.peaks.map(ll) },
    trees: [...(data.trees ?? []), ...(data.palms ?? [])].map((s) => ({ s, at: [s.lon, s.lat] })),
    worldNames: scene.worldNames.map(ll),
    // a city's plan is in the px of the view it was placed in; a frame draws it there, moved and grown about its centre
    cities: scene.towns.filter((t) => t.city).map((t) => ({ t, data, at: data.proj.invert((t.city.box.x0 + t.city.box.x1) / 2, (t.city.box.y0 + t.city.box.y1) / 2), c: [(t.city.box.x0 + t.city.box.x1) / 2, (t.city.box.y0 + t.city.box.y1) / 2] })),
  };
}
// Where a point of the earth falls in the live projection (null off the page by `pad` px, or past the horizon).
function framing(a, view) {
  const proj = makeProjection(clampView(view)), grow = proj.k / a.k, f = STYLE.sizeFactor;
  const at = ([lon, lat], pad) => {
    if (proj.visible && !proj.visible(lon, lat)) return null;
    const [x, y] = proj.project(lon, lat);
    return x > -pad && x < W + pad && y > -pad && y < H + pad ? [x, y] : null;
  };
  return { proj, grow, at, scaled: (kind) => grow ** f[kind] };
}
// What `draw` paints on `g`, at `k` of its ink, 0 to 1. The peaks and the relief's hatching set an alpha of their own,
// which would overwrite one set here, so in between it is painted whole on a canvas aside and laid down faint.
let aside = null;
function fainter(g, k, draw) {
  if (k <= 0) return;
  if (k >= 1) { draw(g); return; }
  const c = (aside ??= createCanvas(W, H)), o = c.getContext('2d');
  o.clearRect(0, 0, W, H);
  o.save(); draw(o); o.restore();
  g.save(); g.globalAlpha = k; g.drawImage(c, 0, 0); g.restore();
}
// The late layers named in `layers` (a subset of LATE), for a view; exported so the drag can be timed layer by layer.
function drawLate(g, a, view, layers = LATE.filter((l) => IN_DRAG[l].has(Math.floor(view.zoom))), fr = framing(a, view)) {
  const { proj, at, scaled } = fr, late = a.late, standing = beastInk(undefined, (a.zoom ?? view.zoom) - view.zoom), palette = { ink: STYLE.ink, parchment: STYLE.parchment, land: STYLE.land, wash: STYLE.reliefWash };
  if (layers.includes('relief') && late.relief && standing > 0) {
    const s = scaled('mountain'), live = { peaks: [], humps: [] };
    for (const { o, at: ll } of late.relief.peaks) {
      const p = at(ll, o.w * s);
      if (p) live.peaks.push({ ...o, x: p[0], y: p[1], w: o.w * s, h: o.h * s });
    }
    fainter(g, standing, (o) => drawRelief(o, { proj, palette }, live));
  }
  if (layers.includes('trees') && standing > 0) {
    const stands = late.trees.filter(({ at: ll }) => at(ll, 60)).map(({ s }) => s);
    if (stands.length) fainter(g, standing, (o) => (TREES[STYLE.trees] ?? TREES.marina)(o, { proj, palette }, stands));
  }
  if (layers.includes('cities')) for (const { t, data, at: ll, c } of late.cities) {
    const p = at(ll, 400);
    if (!p) continue;
    const s = fr.grow, r = { x0: c[0] - p[0] / s, y0: c[1] - p[1] / s, x1: c[0] + (W - p[0]) / s, y1: c[1] + (H - p[1]) / s };
    g.save();
    g.translate(p[0], p[1]); g.scale(s, s); g.translate(-c[0], -c[1]);
    drawCity(g, t.city.plan, r, { ink: STYLE.ink, parchment: STYLE.parchment, clip: cityClip(t, data) });
    g.restore();
  }
  if (layers.includes('worldNames') && late.worldNames.length) {
    g.save();
    g.fillStyle = STYLE.ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const { o: w, at: ll } of late.worldNames) {
      const p = at(ll, 200);
      if (!p) continue;
      letterWorldName(g, w, p[0], p[1]);
    }
    g.restore();
  }
}

// One moving frame of the anchored ornaments over the ground, through `view`'s projection; the
// cartouche and the scale bar stay on the window. `crossing`, in a flight, is { lines, share }: the lines it is bound
// for (linesAhead) and how far they have taken over from those placed, 0 to 1.
function drawAnchored(g, a, bg, view, layers, crossing = null) {
  const fr = framing(a, view), { proj, at, scaled } = fr, show = a.show;
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  for (const o of a.overlays) if (o.mode === 'pieces') drawOverlay(g, o, proj, o.opacity, { w: W, h: H }); // the pieces first, as at a stop
  const inks = [STYLE.ink, STYLE.windRed, STYLE.windGreen];
  const inkOf = bandInk(a.bands, view.zoom, a.turn);
  const out = (a.zoom ?? view.zoom) - view.zoom, left = crossing?.lines ? 1 - crossing.share : 1;
  const inkedAt = (k, draw) => { if (k <= 0) return; g.globalAlpha = k; draw(); g.globalAlpha = 1; };
  const inked = (o, draw) => inkedAt(inkOf(o.band) * beastInk(o.band, out), draw);
  // a rose stands only where lines meet, so it goes as its band's eight winds do; a flight keeps it where the landing
  // draws it again: on a sheet it lands on, and the pinned rose, whose lines run at every zoom
  const roseInk = (o) => {
    const back = crossing?.lines && (o.pinned || crossing.lines.sheets.has(o.sheetId)) ? crossing.share : 0;
    const own = a.rayBands.filter((r) => r.band === o.band), on = own.length ? own : a.rayBands; // the pinned rose, in the world band, is a node of its ring
    return on.length ? inkOf(o.band) * (left * Math.max(...on.map((r) => movingInk(0, r.across, out))) + back) : 1;
  };
  const rule = ({ across, lines }, k, wider) => {
    for (const [kind, ink] of inks.entries()) {
      const alpha = k * movingInk(kind, across, wider);
      if (alpha > 0.01 && lines[kind].length) limn(g, lines[kind], proj.toPx, { color: ink, alpha: STYLE.rhumbAlpha * alpha, width: STYLE.rhumbWidth, oneStroke: true, ...proj.seam });
    }
  };
  if (show.rhumb) {
    for (const r of a.rayBands) rule(r, inkOf(r.band) * left, out);
    if (crossing?.lines) for (const r of crossing.lines.rayBands) rule(r, r.ink * crossing.share, crossing.lines.zoom - view.zoom);
  }
  if (proj.rim) {
    g.beginPath(); g.arc(W / 2, H / 2, proj.rim, 0, 2 * Math.PI);
    g.strokeStyle = STYLE.ink; g.lineWidth = 2; g.stroke();
    g.beginPath(); g.arc(W / 2, H / 2, proj.rim + 5, 0, 2 * Math.PI); g.lineWidth = 0.8; g.stroke();
  }
  drawLate(g, a, view, layers, fr);
  if (show.kinds.has('rose')) for (const { o, at: ll } of a.roses) {
    const size = o.size * scaled('rose'), p = at(ll, size);
    if (p) inkedAt(roseInk(o), () => drawSprite(g, o.sprite, p[0], p[1], size, { anchor: [0.5, 0.5], rot: roseTurn(proj) }));
  }
  if (show.kinds.has('mountain') && a.mountains.length) fainter(g, beastInk(undefined, out), (m) => {
    for (const { o, at: ll } of a.mountains) {
      const size = o.size * scaled('mountain'), p = at(ll, size);
      if (!p) continue;
      if (o.ink) drawPeakInk(m, p[0], p[1], o.h * scaled('mountain'));
      else if (o.peak) drawPeakTall(m, p[0], p[1], o.h * scaled('mountain'), o.peak.elevation, STYLE.ink);
      else drawSprite(m, o.sprite, p[0], p[1], size, { anchor: [0.5, 0.5] });
    }
  });
  for (const { o: t, at: ll } of a.towns) {
    const h = t.h * scaled('town'), p = at(ll, h * 2);
    if (!p) continue;
    if (t.sprite) drawSprite(g, t.sprite, p[0], p[1], (h * t.sprite.img.width) / t.sprite.img.height, { anchor: [0.5, 1] });
    else drawTower(g, { ...t, x: p[0], y: p[1], h });
  }
  if (show.names) {
    const onMap = (n) => (Array.isArray(n.at[0]) ? n.at.some((p) => at(p, 200)) : at(n.at, 200)); // a coast name's `at` is a run of points, a sea name's one
    const shown = a.names.filter(onMap), opts = letterOptions({ proj });
    letter(g, shown.filter((n) => !n.red), proj.toPx, { ...opts, color: STYLE.ink });
    letter(g, shown.filter((n) => n.red), proj.toPx, { ...opts, color: STYLE.windRed });
  }
  if (show.kinds.has('figure')) for (const { o: f, at: ll } of a.figures ?? []) {
    const size = f.size * scaled('figure'), p = at(ll, size);
    if (p) inked(f, () => drawSprite(g, f.sprite, p[0], p[1], size, { anchor: [0.5, 0.5] }));
  }
  if (show.kinds.has('monster')) for (const { o: m, at: ll } of a.monsters) {
    const size = m.size * scaled('monster'), p = at(ll, size);
    if (p) inked(m, () => drawSprite(g, m.sprite, p[0], p[1], size, { flip: m.flip, anchor: [0.5, 0.5] }));
  }
  if (show.kinds.has('ship')) for (const { o: s, at: ll } of a.ships) {
    const size = s.size * scaled('ship'), p = at(ll, size);
    if (p) inked(s, () => drawSprite(g, s.sprite, p[0], p[1], size, { flip: s.flip, rot: s.flip ? -s.tilt : s.tilt, anchor: [0.5, 0.6] }));
  }
  for (const o of a.overlays) if (o.mode === 'sheet') drawSheet(g, o, proj, o.sheet); // the sheets, then the voyages over them, as at a stop
  drawVoyages(g, a.voyages, proj, { x0: 0, y0: 0, x1: W, y1: H }, undefined, true); // the notes' marks are the page's (drawNoteMark), as at a stop
  g.restore();
  const paper = (x0, y0, x1, y1) => paintPaper(g, bg, proj, { x0, y0, x1, y1 }); // the window's paper, painted where a panel clears it
  if (show.kinds.has('cartouche')) drawCartouche(g, a.cartouche, paper);
  drawScaleBar(g, { proj }, (px, py, pw, ph) => paper(px, py, px + pw, py + ph), { scale: 1, x: 0, y: 0 }, W, H, show.scale, a.scaleSprite, scalePlace(a));
  if (a.debug?.length) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); drawSheetsDebug(g, a.sheets, a.debug, proj, { x0: 0, y0: 0, x1: W, y1: H }); g.restore(); }
}

// ---------------------------------------------------------------- setup

// Load data and packs, place the ornaments, paint the parchment. `opts`: ink and parchment
// colours (hex), density and view; defaults reproduce the committed mockup. `sprites` is the
// selection drawn, a list of keys (listSprites; defaultSprites when left out), and may mix packs,
// families and the shapes drawn in code; the town families it holds take turns among the towns,
// sized by `townSize`, 'area' (the default), 'population' or 'rank' (TOWN_SIZES). The older `rendering` (one of
// RENDERINGS) with the `rose`, `monster` and `town` styles (listStyles; town 'tower' is drawn in code)
// still choose a selection when `sprites` is left out; such a caller keeps rank sizing by default and the
// unshuffled monster and ship order, so old links and callers draw as they did.
// `kinds` (the ornament kinds drawn, of KINDS), `names` and `rhumb` (booleans), `scale` (a SCALE_NAMES entry, or 'off'),
// `continents` (boolean) and `regions` ('off', 'latin' or 'english'); the continents follow the regions' language, Latin when those are off.
// `regionSet`: a REGION_SETS entry, whose names the regions are lettered in: 'today' (the default) or a period's, as 'catalan-1375'.
// `regionStyle` ('combination' or 'plain'): a period's names in the atlas's italic, alternating red and blue, with an English reading under each and a tile on click, or in plain ink; today's names are always plain.
// `land`: a LANDS entry, the land treatment ('islands' by default); `seaTint` (boolean) tints the Red Sea, the Persian Gulf and the Black and Caspian Seas red.
// `rivers` and `lakes`: a RIVER_STYLES and a LAKE_STYLES entry (water.mjs), each 'off' by default; `reefs` a REEF_STYLES entry (reefs.mjs, 'crosses' by default) and `playas` a PLAYA_STYLES one (playas.mjs, 'salt' by default); `trees` a TREE_STYLES entry (trees.mjs), 'off' by default.
// `historical` (default true) and `seed` (an integer: keys every seeded placement on it, see parsePlacement).
// `relief`: a RELIEF_STYLES entry or a list of them (relief.mjs), none by default; with several each range takes one, by its seed.
// `reliefWash` (boolean, off by default) lays the Carta Marina's ochre wash over every one of them ('marina' is 'engraved' washed).
// The mountain sprites in the selection join them: one more style, stood along the ranges that take it.
// `autoTitle` (boolean, on by default) letters the cartouche with the name the view is about (viewTitle), in capitals;
// `title` is its lettering when that is off, or when the view has no name in it. `pinTitle` is a name the caller says
// the view is about (a place flown to), lettered in capitals whatever the scoring finds.
// `voyages`: the voyages drawn over the ornaments, in order, as [{ id, colour, width }]: `id` names data/voyages/<id>.json
// (docs/voyages/README.md); `colour` (hex) defaults by voyageColours, the first the chart's red; `width` (px) to VOYAGE_WIDTH.
// None by default. The older `voyage` (one id, or 'off') still draws that one. A voyage's `alpha` (0 to 1) dims it.
// `person`: a person's id in data/voyages/people.json (scripts/people.mjs): their voyages drawn in the chart's red, lit, every
// other voyage dimmed to DIMMED, and their birth marked (their death too, where no voyage of theirs carries it). None by default.
// `personLit: false` keeps the birth's mark but draws the voyages as listed, none lit and none dimmed (the page).
// `overlays`: [{ id, mode, sheet, opacity }], charts' scans laid over the map, bottom to top (the older `overlay`, one of them,
// still lays that one); each `id` names an entry of packs/overlays/overlays.json
// (docs/overlay/README.md). `mode` 'sheet' (the default) lays the whole scan, opaque, over everything on the map at
// `sheet` ({ lon, lat, scale, turn }; the chart's own placement when left out); 'pieces' warps its pieces onto today's
// coast at `opacity` (0 to 1), over the land and under the lattice and the ornaments. None by default; an id the site
// lacks draws nothing.
// `kinds` defaults to DEFAULT_KINDS, every kind. A kind left out is still
// placed when the lattice needs it (a rose, the cartouche's corner), only not drawn.
// `debug`: a list of DEBUG_LAYERS ('sheets', 'rings'), the atlas's sheets drawn in red over everything; none by default.
// `tune`: { name: value } of TUNE_KNOBS, knobs fixed in the code exposed for a while (docs/atlas/under-the-hood.md);
// a knob left out, out of range or malformed keeps its default, which is the code's own.
// A grid sheet's hidden circle is 0.8 of its height across, 0.4 a radius (docs/atlas/README.md, "The fallback grid"),
// so every node is inside the sheet and inside the window at the band's first zoom.
export const SHEET_RADIUS = 0.4;
// Degrees of rhumb line from a node: the sheet's diagonal on the page, times `k` (the `reach` knob).
const sheetReach = (e, k = 1) => Math.min(180, k * Math.hypot(e.east - e.west, mercDeg(e.north) - mercDeg(e.south)));
// The knobs (`tune=` in the page's hash, `tune` here), while the roses and rhumb lines are worked on: each its default,
// the constant it stands in for (null where each band keeps its own, ROSE_SHARE or WIDE.roseShare, SHEET_ROSES or
// WIDE.sheetRoses), and the values it takes, a range (`int`: whole numbers) or a list.
export const TUNE_KNOBS = {
  radius: { def: SHEET_RADIUS, min: 0.25, max: 0.8 }, // a grid sheet's hidden circle, of the sheet's height
  reach: { def: 1, min: 0.5, max: 2 }, // times a sheet's diagonal, the reach of its lines and the Catalan rose's
  origin: { def: 'rose', of: Object.keys(ATLAS_ORIGINS) }, // the point the grids count from
  curated: { def: 1, of: [0, 1] }, // 0: grid cells everywhere, the world band still one sheet
  roselines: { def: 1, of: [0, 1] }, // the Catalan rose's lines at every zoom
  roseshare: { def: null, min: 0, max: 1 }, // of a sheet's allotment, to roses
  sheetroses: { def: null, min: 1, max: 8, int: true }, // the most roses a sheet holds
  turn: { def: ATLAS_TURN, min: 0, max: 1 }, // the page turn's span in zoom levels, centred on a band edge; 0 a hard swap
};
// A knob's value from text or a number, or undefined where it is out of range or malformed.
function knobValue(name, v) {
  const k = TUNE_KNOBS[name];
  if (!k || v == null || v === '') return undefined;
  if (k.of) return k.of.find((o) => String(o) === String(v));
  const n = Number(v);
  return Number.isFinite(n) && n >= k.min && n <= k.max && (!k.int || Number.isInteger(n)) ? n : undefined;
}
// Every knob: its value in `tune` ({ name: value }), or its default where left out or bad.
export const tuneOf = (tune) => Object.fromEntries(Object.entries(TUNE_KNOBS).map(([name, k]) => [name, knobValue(name, tune?.[name]) ?? k.def]));
// A link's `tune=` text, comma-separated `name:value`: the knobs it sets away from their defaults, as `tune`
// (createScene's option), and the canonical text to write back, those knobs alone, in TUNE_KNOBS order.
export function parseTune(text) {
  const given = Object.fromEntries((text ?? '').split(',').map((p) => p.split(':')).filter((p) => p.length === 2));
  const tune = Object.fromEntries(Object.entries(tuneOf(given)).filter(([name, v]) => v !== TUNE_KNOBS[name].def));
  return { tune, text: Object.entries(tune).map(([n, v]) => `${n}:${v}`).join(',') };
}
// A link's `debug=` text: words of DEBUG_LAYERS, comma-separated; any other is dropped.
export function parseDebug(text) {
  const debug = DEBUG_LAYERS.filter((d) => (text ?? '').split(',').includes(d));
  return { debug, text: debug.join(',') };
}
// Whether a point of the earth is sea, by the world's land and not the window's. A hole in the land is water, as it is
// drawn: the Caspian, where the Catalan Atlas puts a ship (docs/atlas/ornaments.md). The world's 50m land has that one
// hole and no other (test/sea-at.test.mjs), so no other placement gains water by it.
export function seaAtOf(world) {
  const inLand = (poly, lon, lat) => insideRing(poly[0], lon, lat) && !poly.slice(1).some((hole) => insideRing(hole, lon, lat));
  return (lon, lat) => !world.land.some(({ poly, box }) => lat > box.y0 && lat < box.y1 && SHIFTS.some((s) => lon + s > box.x0 && lon + s < box.x1 && inLand(poly, lon + s, lat)));
}
// The ornament placement a link names (`placement=` in the page's hash): none is the default, which draws each
// curated sheet's own figures where the chart has read them; `historic` says the same outright; `seeded` draws the
// seeded figures of every sheet; `seed:<n>` is seeded with the whole arrangement keyed on the integer n, so a
// re-roll that keeps its n in the link keeps its arrangement. Anything else reads as none. Returns the
// createScene options `{ historical, seed }` and the canonical text to write back.
export function parsePlacement(text) {
  const m = /^seed:(-?\d{1,10})$/.exec(text ?? '');
  if (m && Number.isSafeInteger(Number(m[1]))) { const n = Number(m[1]) | 0; return { historical: false, seed: n, text: `seed:${n}` }; }
  if (text === 'seeded') return { historical: false, text };
  if (text === 'historic') return { historical: true, text };
  return { historical: true, text: '' };
}
export async function createScene(environment, opts = {}) {
  env = environment;
  const { ink = '#3b2a1a', depth = true, continentsZoom, regionsZoom, scaleBorder = 'bordered', parchment: tone = '#e9d8b4', density = 1, rendering = 'vivid', rose = 'aguiar', monster = 'carta-marina', town = 'tower', townSize, names = true, rhumb: rhumbOn = true, scale = 'genoese', continents = false, regions = 'off', regionSet = 'today', regionStyle = 'combination', title = 'PORTOLANI', autoTitle = true, pinTitle, land: landMode = 'islands', islands, seaTint = false, rivers = 'off', lakes = 'off', reefs = 'crosses', playas = 'salt', peaks: peaksOn = true, relief = [], reliefWash = false, trees = 'off', historical = true, seed: pickedSeed, cartouchePos, scalePos, overlap: overlapPick, scaleGap, peakNames = false, waterNames = [], places: cellPlaces = [], atlas = true, coverage = null } = opts;
  const overlap = overlapRule(overlapPick); // how overlapping curated charts are drawn (atlas.mjs, OVERLAP_RULES)
  const legacy = ['rendering', 'rose', 'monster', 'town'].some((k) => opts[k] !== undefined);
  const townBy = townSize ?? (legacy ? 'rank' : 'area');
  // `pinned` (default true): the cartouche and the scale bar are drawn on the sheet, pinned to the window.
  // False, for a phone, leaves both off the sheet; the page draws them on cards (drawCartoucheCard, drawScaleCard).
  const pinned = opts.pinned !== false;
  const kinds = new Set(opts.kinds ?? DEFAULT_KINDS);
  if (!pinned) kinds.delete('cartouche');
  const show = { kinds, names, rhumb: rhumbOn, scale: pinned ? scale : 'off' };
  const view = clampView(opts.view ?? DEFAULT_VIEW);
  STYLE.ink = ink;
  STYLE.parchment = tone;
  STYLE.landMode = LANDS.includes(landMode) ? landMode : 'islands';
  STYLE.islands = islands ?? STYLE.landMode === 'islands'; // the islands are their own choice; left out, 'islands' as the land treatment still means them
  STYLE.scaleBorder = SCALE_BORDERS.includes(scaleBorder) ? scaleBorder : 'bordered';
  for (const [k, v, of] of [['rivers', rivers, RIVER_STYLES], ['lakes', lakes, LAKE_STYLES], ['reefs', reefs, REEF_STYLES], ['playas', playas, PLAYA_STYLES], ['trees', trees, TREE_STYLES]]) STYLE[k] = of.includes(v) ? v : 'off';
  STYLE.relief = [relief].flat().filter((r) => r !== 'off' && RELIEF_STYLES.includes(r));
  STYLE.reliefWash = reliefWash === true;
  STYLE.depth = depth !== false;
  const knobs = tuneOf(opts.tune), debug = DEBUG_LAYERS.filter((d) => [opts.debug ?? []].flat().includes(d));
  TUNE.budget = BUDGET * density;
  TUNE.roseShare = knobs.roseshare; TUNE.sheetRoses = knobs.sheetroses;
  TUNE.monsterMax = Math.round(TUNE.budget * (1 - (knobs.roseshare ?? ROSE_SHARE)) * 2 / 3);
  TUNE.shipMax = Math.round(TUNE.budget * (1 - (knobs.roseshare ?? ROSE_SHARE)) / 3);
  TUNE.townGap = 48 / density;
  TUNE.hillShare = Math.min(1, density);

  const t0 = performance.now();
  // only the sprites the settings choose are fetched, whichever kinds are shown, never a whole pack;
  // PLAIN stands in for roses and cartouche with shapes drawn in code. A picture scale bar comes
  // from the vivid pack whatever the selection.
  const sprites = readManifests().then(async (manifests) => {
    const chosen = opts.sprites ? selectSprites(manifests, opts.sprites)
      : legacy ? chooseSprites(manifests, { rendering, rose, monster, town })
      : selectSprites(manifests, defaultSprites(spriteList(manifests)));
    // in a host that sets skipFailed (the browser) a picture that will not load is left out, with a warning, so one bad file never blanks the map; the next render asks again. Headless runs keep the throw
    const orSkip = (s) => withImage(s).catch((e) => { if (!env.skipFailed) throw e; console.warn(`${s.pack}/${s.id}: skipped, ${e.message}`); return null; });
    const all = async (list) => (await Promise.all(list.map(orSkip))).filter(Boolean);
    const picture = scale in SCALE_PICTURES && manifests.vivid.sprites.find((s) => s.id === SCALE_PICTURES[scale]);
    const [roses, monsters, ships, towns, mountains, cartouche, scaleSprite, figures] = await Promise.all([
      all(chosen.roses), all(chosen.monsters), all(chosen.ships), all(chosen.towns), all(show.kinds.has('mountain') ? chosen.mountains : []),
      chosen.cartouche && orSkip(chosen.cartouche), picture && orSkip({ ...picture, pack: 'vivid', colour: manifests.vivid.colour ?? 'source' }),
      all(show.kinds.has('figure') ? chosen.figures ?? [] : []),
    ]);
    return {
      roses: roses.length ? roses : PLAIN.filter((s) => s.kind === 'rose'), cartouche: cartouche || PLAIN.find((s) => s.kind === 'cartouche'),
      monsters, ships, towns, tower: chosen.tower, towers: chosen.towers, mountains, figures, scaleSprite: scaleSprite || null,
    };
  });
  const [, coarse, chosen, regionNames] = await Promise.all([env.loadFont(STYLE.font), loadWorld(), sprites, regions === 'off' ? REGIONS : regionNamesOf(regionSet, env)]);
  const { scaleSprite, ...placed } = chosen;
  STYLE.mountainSprites = placed.mountains.length > 0;
  // the landmark peaks are drawn in code, with the mountains' kind; they need no mountain sprite. `peaks: 'ink'` keeps every one in ink (PEAK_INK)
  const peaksWanted = peaksOn !== false && peaksOn !== 'off' && show.kinds.has('mountain');
  if (peaksWanted && !peaksRead.has(env)) peaksRead.set(env, env.readJSON('geo/peaks-10m.json').catch(missing).then(peaksOf).catch((e) => { peaksRead.delete(env); throw e; })); // a failed read is not kept
  const rangesWanted = STYLE.relief.length > 0;
  if (rangesWanted && !rangesRead.has(env)) rangesRead.set(env, env.readJSON('geo/ranges-10m.json').catch(missing).then(rangesOf));
  const waterOn = STYLE.rivers !== 'off' || STYLE.lakes !== 'off';
  const [seas, waterLoaded, groundLoaded, peaksLoaded, rangesLoaded, world, person] = await Promise.all([ // independent reads, side by side
    seaTint ? env.readJSON('geo/seas-50m.json') : null,
    waterOn ? loadWater(view, STYLE.lakes !== 'off') : null,
    STYLE.reefs !== 'off' || STYLE.playas !== 'off' ? loadGround(STYLE.reefs !== 'off', STYLE.playas !== 'off') : null,
    peaksWanted ? peaksRead.get(env) : null,
    rangesWanted ? rangesRead.get(env) : null,
    loadDetail(coarse, view), loadPerson(opts.person),
  ]);
  tintPolys = seas ? geojsonPolygons(seas) : null;
  if (waterOn) water = waterLoaded;
  ground = groundLoaded;
  peaks = peaksLoaded;
  ranges = rangesLoaded;
  const named = opts.voyages ?? (opts.voyage ? [{ id: opts.voyage }] : []);
  const asked = opts.overlays ?? (opts.overlay ? [opts.overlay] : []);
  const [drawn, overlaid] = await Promise.all([loadVoyages(withPerson(named, person?.record ?? null, opts.voyageWidth ?? named[0]?.width, opts.personLit ?? true)), Promise.all(asked.map((o) => loadOverlay(o.id, env)))]);
  const voyages = person ? [...drawn, { voyage: person.marks, colour: PERSON_RED, width: VOYAGE_WIDTH }] : drawn;
  const overlays = asked.flatMap((o, i) => {
    const l = overlaid[i], pieces = o.mode === 'pieces', opacity = Number(o.opacity ?? (pieces ? 0.6 : 1)); // a sheet whole unless faded
    return l ? [{ ...l, mode: pieces ? 'pieces' : 'sheet', sheet: o.sheet ?? l.sheet, clipX: pieces && Number.isFinite(o.clip) ? Math.max(0, Math.min(1, o.clip)) * W : null, opacity: Number.isFinite(opacity) ? Math.max(0, Math.min(1, opacity)) : pieces ? 0.6 : 1 }] : [];
  });
  const tLoad = performance.now();

  const data = viewData(world, view);
  withCellData(data, view, cellPlaces, waterNames);
  if (coverage) data.coverage = coverage;
  if (STYLE.depth && world.depth) Object.assign(data, { depth: world.depth, mPerPx: (2 * Math.PI * WEB_MERCATOR_R * Math.cos(view.lat * RAD)) / (512 * 2 ** view.zoom) });
  data.lesser.push(...standIns(opts.sights, data, view));
  // the atlas's sheets at every zoom: the curated sheets alone in the world band, then curated and grid sheets.
  // The Catalan rose's lines reach as far as those of the sheet that holds it at this zoom.
  // `from` paces a sheet's beasts: the first zoom of its band, or in the world band, where the earth is one page,
  // the zoom at which the sheet is one window wide.
  // Inside a page turn's span both bands' sheets are placed, each whole, and drawn at the ink of the turn (bandInk).
  const turned = bandsAt(view.zoom, knobs.turn);
  // `atlas: false` lays no sheet: the roses, monsters and ships are placed on the view's own water. `atlas: 'roses'` lays the
  // sheets for the roses and rhumb lines alone, the beasts on the view's own water, as a chart whose sea is its cells' needs
  const sheets = atlas === false ? null : placedSheets(view, turned, knobs, overlap);
  const roseReach = roseReachAt(view.zoom, knobs, overlap);
  const scene = { ...buildScene(data, placed, createCanvas(10, 10).getContext('2d'), { sheets, viewBeasts: atlas === 'roses', historical, roseLines: knobs.roselines === 1, seaAt: sheets && seaAtOf(coarse), placesLL: world.places, continents: continents && (regions === 'english' ? 'english' : 'latin'), regions, regionNames, regionStyle, title, autoTitle, pinTitle,
    continentsEnd: zoomEnd(continentsZoom, CONTINENT_ZOOM_END), regionsEnd: zoomEnd(regionsZoom, REGION_ZOOM_END),
    scaleBar: scale in SCALE_STYLES && view.zoom >= SCALE_MIN_ZOOM && pinned, pinned, cartouchePos, scalePos, peaks: peaksWanted && (peaksOn === 'ink' ? 'ink' : true), peakNames, townSize: townBy, seed: legacy ? null : pickedSeed == null ? castSeed(view) : pickedSeed | 0, salt: legacy || pickedSeed == null ? 0 : pickedSeed | 0 }), show, scaleSprite, voyages, overlays, roseReach, roseLines: knobs.roselines === 1, debug, overlap, scalePos: cornerOf(scalePos, DEFAULT_SCALE_CORNER), scaleGap, zoom: view.zoom, turn: knobs.turn, bands: turned.map(({ band }) => band.band) };
  scene.voyages = placeDoubts(scene, data);
  // what a lake's lozenge keeps off (water.mjs); the page adds its own buttons to it
  const c = scene.cartouche;
  data.clear = show.kinds.has('cartouche') ? [{ x0: c.x, y0: c.y, x1: c.x + c.w, y1: c.y + c.h }] : [];
  data.trees = TREES[STYLE.trees] ? plantTrees({ proj: data.proj, isLand: scene.field.isLand, scene, lakes: STYLE.lakes !== 'off' && water ? water.lakes : [], w: W, h: H }) : [];
  data.palms = plantPalms({ proj: data.proj, isLand: scene.field.isLand, scene, w: W, h: H,
    pois: scene.lesser.filter((l) => l.poi).map((l) => ({ x: l.x, y: l.y, palms: POIS.find((p) => p.name === l.name)?.palms ?? 0 })) });
  if (!parchments.has(tone)) parchments.set(tone, makePaper(tone));
  const bg = parchments.get(tone);
  return { scene, data, bg, proj: data.proj, world, coarse, view, timing: { load: tLoad - t0, place: performance.now() - tLoad } };
}
// A caller's own places and water names (`places`, `waterNames`: an ENC's built-up and sea areas, signalk/), joined
// to the view's: a place { name, lon, lat, area } stands a town and is not lettered (`quiet`); a water name
// { text, at: [lon, lat], km2, box } is lettered as a sea is, the larger first, once a view, where its area is
// at least WATER_NAME_PX across on the canvas.
const WATER_NAME_PX = 60;
function withCellData(data, view, places, waterNames) {
  if (!places.length && !waterNames.length) return;
  const proj = data.proj, f = frameOf(proj, MARGIN), shown = (lon, lat) => nearLL(f, lon, lat) && shows(proj, lon, lat);
  data.places.push(...places.filter((p) => shown(p.lon, p.lat)).map((p) => ({ rank: 3, pop: 0, area: 0, ...p, quiet: true, xy: proj.project(p.lon, p.lat) })));
  const across = ({ x0, y0, x1, y1 }) => { const a = proj.project(x0, y0), b = proj.project(x1, y1); return Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])); };
  const water = waterNames.filter((n) => meetsLL(f, n.box) && shown(...n.at) && across(n.box) >= WATER_NAME_PX).sort((a, b) => b.km2 - a.km2)
    .map((n) => {
      // coast-wright sets a point's name above it: the point is moved down so the name's middle is on it
      const rank = n.km2 >= 1000 ? 1 : n.km2 >= 100 ? 3 : 5, size = rank <= 1 ? 22 : rank <= 3 ? 18 : 15, [x, y] = proj.project(...n.at);
      return { text: n.text, at: proj.invert(x, y + size * 0.45), kind: 'sea', rank, min: 0, box: n.box, water: true };
    });
  data.names = [...data.names.filter((n) => n.kind === 'sea'), ...water, ...data.names.filter((n) => n.kind !== 'sea')];
}

// How far the Catalan rose's lines reach at a zoom: as those of the sheet that holds it there.
const roseReachAt = (zoom, knobs, overlap) => sheetReach(roseSheet(zoom, { origin: ATLAS_ORIGINS[knobs.origin], curated: knobs.curated === 1, overlap }).extent, knobs.reach);
// The sheets a stop places (docs/atlas/README.md, "The page turn"): those of every band `turned` (bandsAt) over the view,
// each with `id`, `reach`, `from` and `inked`, the band whose ink its figures and lines take (bandInk). Outside a span
// that is its own band; inside one, the two bands' sheets each fade with their band, except a curated chart both bands
// carry (de la Cosa at the turn at 4, the world band's and band 4's): placed once, from the incoming band, and inked
// whole, `inked` undefined like the pinned rose, since its two copies would draw the same figures over each other at
// 1 - t and t and dip to 3/4 ink at the midpoint, where the spec's crossfade sums to 1.
// The knobs: `curated` 0 leaves grid cells everywhere but the world band, which is one sheet either way.
export function placedSheets(view, turned, knobs, overlap) {
  const origin = ATLAS_ORIGINS[knobs.origin];
  const all = turned.flatMap(({ band }) => sheetsFor(view, { radius: knobs.radius, curated: knobs.curated === 1 || band === WORLD_BAND, overlap, origin, band })).map((sh) => ({ ...sh, id: `${sh.band}/${sh.name}`, inked: sh.band, reach: sheetReach(sh.extent, knobs.reach),
    from: sh.band === WORLD_BAND.band ? Math.log2(WINDOW_DEG / (sh.extent.east - sh.extent.west)) : ATLAS_BANDS.find((b) => b.band === sh.band).from }));
  const last = new Map(all.filter((sh) => sh.curated).map((sh) => [sh.name, sh]));
  const twice = new Set(all.filter((sh) => sh.curated && last.get(sh.name) !== sh).map((sh) => sh.name));
  return all.filter((sh) => !sh.curated || !twice.has(sh.name) || last.get(sh.name) === sh).map((sh) => (twice.has(sh.name) ? { ...sh, inked: undefined } : sh));
}
// The voyages a link names, loaded, coloured and sized: one the site lacks, or 'off', is left out, so a missing overlay never stops the map
async function loadVoyages(list) {
  const items = (Array.isArray(list) ? list : []).filter((v) => /^[a-z][a-z0-9-]*$/.test(v?.id ?? '') && v.id !== 'off');
  const hex = (c) => (/^#[0-9a-f]{6}$/i.test(c ?? '') ? c.toLowerCase() : null);
  const loaded = await Promise.all(items.map((v) => readVoyage(v.id, (path) => env.readJSON(path)).catch(() => null)));
  const broken = new Set(items.filter((v, i) => isBroken(loaded[i])).map((v) => v.id));
  const colours = voyageColours(items.map((v) => v.id), Object.fromEntries(items.filter((v) => hex(v.colour)).map((v) => [v.id, hex(v.colour)])), broken);
  return items.map((v, i) => loaded[i] && { id: v.id, voyage: loaded[i], colour: colours[v.id], width: Number.isFinite(v.width) && v.width > 0 && v.width <= 12 ? v.width : VOYAGE_WIDTH,
    ...(Number.isFinite(v.alpha) && v.alpha >= 0 && v.alpha < 1 && { alpha: v.alpha }) }).filter(Boolean);
}
// The person a link names (an id in data/voyages/people.json), with their birth (and a death no voyage of theirs
// carries) as marks; null for none, or an id the site lacks
async function loadPerson(id) {
  if (!/^[a-z][a-z0-9-]*$/.test(id ?? '')) return null;
  try {
    const [people, sources, who] = await Promise.all([env.readJSON(PEOPLE_FILE), env.readJSON('data/voyages/sources.json'), whoOf(env.readJSON)]);
    const record = peopleOf(people, who).find((p) => p.id === id);
    return record ? { record, marks: personMarks(record, sources) } : null;
  } catch { return null; }
}
// A zoom slider's value as the zoom a name stops at: unset keeps `dflt`, 0 or less is off, the top is always, N draws at zoom N and out
// (zoom <= N: the layers test zoom < end, so the end sits a hair past N).
const zoomEnd = (n, dflt) => (n == null ? dflt : n <= 0 ? -Infinity : n >= ZOOM.max ? Infinity : n + 1e-9);
const parchments = new Map(); // by tone, each its paper (makePaper): the same seed paints the same world

export const RENDERINGS = ['vivid', 'scanned', 'plain'];
export const REGION_LANGS = ['off', 'latin', 'english'];
export const REGION_STYLES = ['plain', 'combination']; // a period's region names in plain ink, or as the atlas letters them
export const KINDS = ['rose', 'ship', 'monster', 'cartouche', 'mountain', 'figure']; // figure: a chart's own land figures, drawn on its sheet alone
export const DEFAULT_KINDS = KINDS;
export const PROJECTION_NAMES = Object.keys(PROJECTIONS);
export const viewProjection = (view) => makeProjection(clampView(view));

// Where to go for a voyage just chosen: null while any of its track is on the canvas of `view` (the view stays) unless
// `always`, which frames the whole voyage whatever is in view; else the view that fits its whole track with a margin of `pad` of the track's span on each side, in the view's projection.
// The track's longitudes are read round the globe, so a track across the date line is framed the short way.
export const VOYAGE_FIT_PAD = 0.1;
// `rect` is the part of the canvas the window shows ({ x0, y0, x1, y1 } in canvas px; the whole canvas by default): on a phone the
// canvas is cropped to the window, so "in view" and the fit both use it, and the track is centred in it.
export function voyageView(voyage, view, pad = VOYAGE_FIT_PAD, always = false, rect = { x0: 0, y0: 0, x1: W, y1: H }) {
  const proj = viewProjection(view), pts = (voyage?.legs ?? []).flatMap(pathOf);
  if (!pts.length) return null;
  if (!always) for (const [lon, lat] of pts) {
    if (proj.visible && !proj.visible(lon, lat)) continue;
    const [x, y] = proj.toPx([lon, lat]);
    if (x >= rect.x0 && x <= rect.x1 && y >= rect.y0 && y <= rect.y1) return null;
  }
  // the longitudes as an arc: the circle less its widest gap
  const lons = [...new Set(pts.map(([lon]) => ((lon % 360) + 360) % 360))].sort((a, b) => a - b);
  let gap = 360 - lons.at(-1) + lons[0], west = lons[0];
  for (let i = 1; i < lons.length; i++) if (lons[i] - lons[i - 1] > gap) { gap = lons[i] - lons[i - 1]; west = lons[i]; }
  const span = 360 - gap, lats = pts.map(([, lat]) => lat);
  const latMin = Math.max(-80, Math.min(...lats)), latMax = Math.min(80, Math.max(...lats));
  const dLon = Math.max(span, 0.5) * pad, yMin = mercY(latMin), yMax = mercY(latMax), dY = Math.max(yMax - yMin, 0.01) * pad;
  const rw = rect.x1 - rect.x0, rh = rect.y1 - rect.y0;
  const k = Math.min(rw / ((Math.max(span, 0.5) + 2 * dLon) * RAD), rh / (Math.max(yMax - yMin, 0.01) + 2 * dY));
  const dx = (rect.x0 + rect.x1 - W) / 2, dy = (rect.y0 + rect.y1 - H) / 2; // the window's centre off the canvas's, which the view's centre is
  return clampView({ lon: west + span / 2 - dx / (k * RAD), lat: mercLat((yMin + yMax) / 2 + dy / k), zoom: Math.log2((k * 2 * Math.PI) / 512), projection: view.projection });
}
export const TOWN_SIZES = ['area', 'population', 'rank'];
export { RIVER_STYLES, LAKE_STYLES, REEF_STYLES, PLAYA_STYLES, TREE_STYLES, RELIEF_STYLES, PEAK_STYLES, peakInkSvg, peakTallSvg };
export const MAX_ZOOM = ZOOM.max;
export { OVERLAP_RULES, DEFAULT_OVERLAP };
export { paperSheet, CORNERS, DEFAULT_CARTOUCHE_CORNER, DEFAULT_SCALE_CORNER, scaleRect, cardPapers, SCALE_CARD_W, SCALE_CARD_H, drawCartoucheCard, drawScaleCard, anchorScene, drawAnchored, towerGlyph, SCALE_NAMES, readManifests, listStyles, listSprites, defaultSprites, selectSprites, chooseSprites, drawScene, drawGround, drawLate, LATE, IN_DRAG, covers, panView, zoomView, clampView, viewOfFrame, holdPoint, HOME_ROSE_PAD, DEFAULT_VIEW, ZOOM, DETAIL_ZOOM, W, H, DETAIL };
