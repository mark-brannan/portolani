// Landmark peaks: Natural Earth's 10m named summits (its geography regions' elevation points), each
// stood as PEAK_INK, a lone mountain in ink, with a tile on a click that gives its name, its height
// and region, the other name Natural Earth gives it and its Wikidata item.
// The page letters nothing beside it; the Signal K webapp letters its name (scene.mjs `peakNames`).
//
// Which peaks: every summit (`mountain` or `spot elevation`; not a pass, a depression or a plateau)
// with a name and a height, shown from Natural Earth's own min_zoom, counted in 256 px tiles as
// water.mjs's `shown` reads it. Where a town is on the summit, scene.mjs placePeaks stands it beside
// the town; a peak is never dropped for a town alone.

export const PEAK_STYLES = ['off', 'catalan']; // the page's chip: none, or a peak on each; 'catalan' stays only so saved links keep parsing, and the peak drawn is PEAK_INK
const SUMMITS = new Set(['mountain', 'spot elevation']);

// Where Natural Earth's wikidataid is another mountain's, by ne_id: the summit's own item, or null
// where none was found. Each was checked against the item's coordinates on Wikidata.
const WIKIDATA_FIXES = {
  1159105937: 'Q80344', // Mount Olympus, Greece: Natural Earth has the Washington peak's Q522586
  1159105461: 'Q3495742', // Mount Victoria, Myanmar (Nat Ma Taung): had the Papua New Guinea peak's
  1159106309: null, // Black Mountain, Alaska: had the Queensland one's
  1159108393: 'Q1149310', // La Soufrière, Guadeloupe: had Saint Vincent's
  1159107227: 'Q134108', // Gunung Merapi, Central Java: had a West Java mountain's
};

// The region a tile gives: the continent, and the subregion where that is land (Natural Earth's is
// sometimes a sea or an ocean). An island out in the open ocean has no continent there, its region
// being "Seven seas (open ocean)", so the ocean is all there is to name.
function regionOf({ region, subregion }) {
  if (region?.startsWith('Seven seas')) return subregion;
  return [region, /\b(Ocean|Sea)\b/.test(subregion ?? '') ? null : subregion].filter(Boolean).join(', ');
}

// The peaks the site ships, from Natural Earth's elevation points (GeoJSON): the named summits, as a
// FeatureCollection of points carrying only what the page reads (name, elevation in metres,
// min_zoom, and where there is one the other name, the region and the Wikidata item), in the file's
// order. build-preview.mjs writes it to geo/peaks-10m.json and checks
// test/fixtures/peaks-10m.json against it.
export function slimPeaks(points) {
  const summits = points.features.filter((f) => SUMMITS.has(f.properties.featurecla) && f.properties.name && f.properties.elevation > 0);
  return {
    type: 'FeatureCollection',
    features: summits.map((f) => ({
      type: 'Feature',
      properties: slimProperties(f.properties),
      geometry: { type: 'Point', coordinates: f.geometry.coordinates.map((v) => Math.round(v * 1e4) / 1e4) },
    })),
  };
}

function slimProperties(p) {
  const region = regionOf(p), wikidata = p.ne_id in WIKIDATA_FIXES ? WIKIDATA_FIXES[p.ne_id] : p.wikidataid;
  return { name: p.name, elevation: p.elevation, min_zoom: p.min_zoom, ...(p.name_alt && { alt: p.name_alt }), ...(region && { region }), ...(wikidata && { wikidata }) };
}

// The peaks from slimPeaks's file: { name, lon, lat, elevation, minZoom }, and alt, region and wikidata where the file has them.
export function peaksOf(geo) {
  return (geo?.features ?? []).map((f) => ({
    name: f.properties.name, lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1],
    elevation: f.properties.elevation, minZoom: f.properties.min_zoom ?? 0,
    alt: f.properties.alt, region: f.properties.region, wikidata: f.properties.wikidata,
  }));
}

// A peak's tile (page.js fillTile): its name; its height in metres and feet and its region, on one
// line; its other name; and a link to its Wikidata item, named by the item's id so no two read alike.
export function peakTile(p) {
  const m = Math.round(p.elevation), ft = Math.round(p.elevation / 0.3048);
  const height = `${m.toLocaleString('en')} m (${ft.toLocaleString('en')} ft)`;
  return {
    title: p.name,
    date: [height, p.region].filter(Boolean).join(' · '),
    ...(p.alt && { text: `Also called ${p.alt}.` }),
    ...(p.wikidata && { cited: { title: `Wikidata ${p.wikidata}`, url: `https://www.wikidata.org/wiki/${p.wikidata}` } }),
  };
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
