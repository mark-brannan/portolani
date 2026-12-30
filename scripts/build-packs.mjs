// Pack build: crop public-domain scans into sprites and write each pack's pack.json.
// Usage: node scripts/build-packs.mjs [--only <packName>] [--keep <dir> [idPrefix]]
//   (needs ImageMagick 7 `magick` on PATH; network for the first run)
// `--only` builds just that pack and downloads just its scans; the other packs and ASSETS.md are
// left untouched.
// `--keep` also writes each sprite's working images into <dir>, for sprites whose id starts with
// idPrefix (all when omitted): `<id>.raw.png`, the crop as cut and deskewed from the scan with no
// background removal; `<id>.key.png`, the key between them, white where the sprite is opaque and
// black where it is not, after the levels, silhouette and masks and before the scan's colour is
// put back; and `<id>.cut.png`, the finished sprite laid on parchment at 1:1. They are the before,
// the middle and the after of the keying, kept so a crop can be judged and refined later
// (docs/towns-aguiar, docs/debry-virginia).
//
// scripts/sources.json is the sources manifest: every file, URL, sha256 and rights line. Scans are
// downloaded into downloads/ when missing, checked against it, and ASSETS.md is written from it.
//
// A sprite keeps the scan's own colour, with alpha = ink coverage. The RGB is the scan divided
// by its paper tone, so the renderer can composite with `multiply` and the source reds, greens and
// gilt land on our parchment as they sat on theirs. A pack with `colour: 'ink'` is written as
// black RGB instead, and the renderer fills it with the pack ink, so one ink setting retints it.
//
// Keying: crop -> darkness channel (luminance, or min(R,G,B) so gilt and colour wash count as ink)
// -> levels -> masks (saturation silhouette for coloured figures on hatched sea, a polygon drawn
// round a figure whose sea is printed in the same ink, circle for roses, rectangles erased for
// lettering) -> trim -> downscale. Line work on blank paper needs no mask: darkness alone keys it.
//
// Two keys (`key` on a pack, overridden per sprite). `patch`, the default: alpha is the figure's
// outline alone, the masks with their feathered edges, and everything inside stays, the water a
// ship sits in, the grass under a tree, the hatching round a village. The paper is divided out,
// so under the renderer's `multiply` it vanishes into our parchment and the figure lands on the
// map as it sat on the plate; the levels only seed a silhouette. `ink`: alpha is ink coverage from
// the levels, so paper and every wash lighter than the levels drop out; it thins colour and loses
// the surroundings (the scanned pack was cut this way, see #111), so it is for a pack drawn in ink
// alone, where nothing but line is wanted.

import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DL = join(ROOT, 'downloads');

const MANIFEST = JSON.parse(readFileSync(join(ROOT, 'scripts', 'sources.json'), 'utf8'));
const SOURCES = Object.fromEntries(MANIFEST.sources.map((s) => [s.id, { ...s, path: join(DL, s.file) }]));

// Download any scan that is missing, then refuse bytes that do not match the pinned sha256.
async function fetchSource(src) {
  mkdirSync(DL, { recursive: true });
  if (!existsSync(src.path)) {
    // the Art Institute of Chicago refuses a fetch without its own AIC-User-Agent header
    const ua = 'portolani-build/0.1 (https://github.com/mark-brannan/portolani)';
    const res = await fetch(src.url, { headers: { 'user-agent': ua, 'aic-user-agent': ua } });
    if (!res.ok) throw new Error(`${src.url}: ${res.status}`);
    const bytes = Buffer.from(await res.arrayBuffer());
    checkSha(src, bytes); // a bad fetch never reaches disk, so the next run retries it
    writeFileSync(src.path, bytes);
    return;
  }
  checkSha(src, readFileSync(src.path));
}

function checkSha(src, bytes) {
  const got = createHash('sha256').update(bytes).digest('hex');
  if (got !== src.sha256) throw new Error(`${src.file}: sha256 ${got} does not match the manifest (${src.sha256})`);
}

// Figures on the Carta Marina sit on hatched sea, so they take a saturation silhouette.
const SEA_FIGURE_LEVEL = [26, 56]; // woodcut line only; colour fills and sea hatching mostly drop out
const SEA_FIGURE = { sat: 24, close: 7, open: 5, dilate: 4, feather: 2, minArea: 900 };

// The Carta Marina's own paper (the mean of the bright land patch round Svecia), divided out of the sea figures: a crop
// of open sea holds no paper, so its surroundings would be taken for paper and the sea wash lost with it.
const CARTA_PAPER = '#ded2af';
const GENOESE_PAPER = '#a48c75'; // the vellum inside the Genoese chart's scale bar: the mean of the 80th to 90th percentile of its pixels by brightness (the brightest are specks)
const DEWIT_PAPER = '#e3dfc4'; // the paper inside the de Wit cartouche's tablet: the mean of the 80th to 90th percentile of its pixels by brightness (the brightest are specks)
const AGUIAR_PAPER = '#e9e6d2'; // the vellum inside the Aguiar 1492 rose's ring: the mean of the 80th to 90th percentile of its pixels by brightness
const AGUIAR_CHART_PAPER = '#d3cfbb'; // the vellum of the whole Aguiar 1492 chart, inside its small rose's ring: the mean of the 80th to 90th percentile of its pixels by brightness; the town sprites of the same scan share it
const PRUNES_PAPER = '#b4a38d'; // the vellum of Prunes 1559 inside the west rose's ring: the mean of the 80th to 90th percentile of its pixels by brightness (the brightest are specks)
const OLIVA_PAPER = '#ddd7bf'; // the vellum of the Oliva chart inside its big south-west rose's ring: the mean of the 80th to 90th percentile of its pixels by brightness; every Oliva sprite shares it
const KITAB_PAPER = '#c6c1b0'; // the paper of the Kitab-ı Bahriye Adriatic folio round its rose, east of it between the ring and 150 px out: the mean of the 80th to 90th percentile of its pixels by brightness
const PLANCIUS_PAPER = '#d5cdb2'; // the paper of the Plancius 1609 plate inside its rose's ring: the mean of the 80th to 90th percentile of its pixels by brightness; the ship shares it
const COSA_PAPER = '#d0d5b2'; // the vellum of the de la Cosa India detail (Museo Galileo's facsimile): the mean of the 80th to 90th percentile of its pixels by brightness; every de la Cosa ship shares it
// the vellum of Catalan Atlas sheets 9, 11 and 12, each round its figure's crop: the mean of the 80th to 90th percentile of its pixels by brightness
const CATALAN_PAPER = { 9: '#c4beb1', 11: '#b4ac9b', 12: '#beb3a0' };
const DULCERT_PAPER = '#d7d4d0'; // the skin of Dulcert's 1339 chart in the plain of Africa between Sijilmasa and Mali, (4350, 10150)-(4750, 10450): the mean of the 80th to 90th percentile of its pixels by brightness; every Dulcert figure shares it
const PARCHMENT = '#e9d8b4'; // the renderer's default paper, for the kept `.cut.png`
const argv = process.argv.slice(2), keepAt = argv.indexOf('--keep'), onlyAt = argv.indexOf('--only');
const keep = keepAt >= 0 ? join(ROOT, argv[keepAt + 1]) : null;
const keepPrefix = keepAt >= 0 && argv[keepAt + 2] && !argv[keepAt + 2].startsWith('--') ? argv[keepAt + 2] : '';
const only = onlyAt >= 0 ? argv[onlyAt + 1] : null;
if (keep) mkdirSync(keep, { recursive: true });

const CLEAN_DISK = 5; // px radius of the closing that removes scanned lettering
// Ink-alone sprites (Paré, Master W, the De Wit cartouche) take `key: 'ink'`: darkness levels key them, because nothing
// but line is wanted. A coloured plate never does: levels thin every wash and lose the surroundings, so it is a patch.
// The silhouette is taken from the ink itself (`ink`: alpha % that counts), which drops paper grain, stains and
// the faint lettering that shows through from the reverse; sizes are for ~600 dpi scans.
const PAPER_LEVEL = [20, 50];
const PAPER_FIGURE = { ink: 50, close: 14, open: 1, dilate: 8, feather: 4, minArea: 40000 };
const MASK_FEATHER = 6; // px blur on a polygon mask's edge, in scan pixels (`maskFeather` widens it)
const MAX_SCALE = 3; // a sprite is stored at most this many px wide per CSS px it is drawn (sizePx)
const EDGE_FEATHER = 6; // px, scan scale, of the fade at a crop's edge
const EDGE_PX = 3; // the narrowest that fade may be once drawn, in CSS px at sizePx: a big scan cut small keeps a soft edge
// A sprite ships as WebP: lossy colour at this quality, its alpha lossless, so the feathered edge and an ink key keep every step.
// A PNG of the same patch is four to five times the bytes, and every default sprite is fetched on a cold load.
const WEBP = ['-quality', '90', '-define', 'webp:alpha-quality=100', '-define', 'webp:use-sharp-yuv=true', '-define', 'webp:method=6'];

// One pack of scanned sprites; each sprite's `style` names the design family it belongs to, which
// the renderer offers as a setting (a rose set, a monster family, a town drawing).
const PACKS = [
  {
    name: 'scanned',
    title: 'Sprites cropped from scans: Olaus Magnus, Carta Marina 1539; Jorge de Aguiar 1492; Catalan Atlas 1375; Genoese chart c. 1320-1350; Frederik de Wit; Ambroise Paré, Des monstres; Master W with the Key, two ship engravings c. 1475-1490; a member of the Oliva family, portolan chart of the Mediterranean 1621-1665; Petrus Plancius, Tabula geographica (Acts and Epistles) 1609; Juan de la Cosa 1500; Angelino Dulcert 1339',
    licence: 'Public domain (PD-Art); scans via Wikimedia Commons (James Ford Bell Library; Beinecke Library, Yale; BnF Gallica btv1b55002481n; Library of Congress 2003630429; Royal Museums Greenwich). The pare-* sprites: Wellcome Collection, CC BY 4.0. Ships ship-w-*: Art Institute of Chicago 27881 (CC0) and Rijksmuseum RP-P-2014-30 (Public Domain Mark). The oliva sprites: Barry Lawrence Ruderman Antique Maps via Commons (PD-Art); the plancius sprites: National Library of Israel, Eran Laor Cartographic Collection (public domain); the cosa sprites: Museo Naval, Madrid, through the Museo Galileo facsimile (PD-Art); the dulcert sprites: BnF, Cartes et plans, GE B-696 (Gallica btv1b52503220z), public domain',
    ink: '#3b2a1a',
    sprites: [
      // Carta Marina figures are patches (#111): the whole crop, sea and swell and all. The plate's sea is hatched from
      // coast to coast, so a patch of it ends in the wide fade of `maskFeather` along an uneven outline, drawn in the open
      // water between the figure and its neighbours: a straight or a narrow edge reads as a pasted rectangle.
      // `figure` is a tight box round the subject: the manifest's sizePx and anchor are the figure's, with the extra
      // water round it; the map then sizes a monster or ship by its inked box, water included (`normalized`,
      // scripts/scene.mjs). `clean` takes lettering off the water and leaves its wash.
      // the sea serpent with the ship it coils round; the ship, boat and coast beside it fall outside the outline
      { id: 'serpent-a', kind: 'monster', style: 'carta-marina', scan: 'carta-marina', key: 'patch', paper: CARTA_PAPER, crop: [1640, 820, 2110, 1260], figure: [1698, 880, 2065, 1190], sizePx: 200, minClearancePx: 160, weight: 3,
        mask: [[1692, 900], [1755, 856], [1850, 848], [1915, 880], [1948, 950], [1952, 1050], [1975, 1112], [2050, 1122], [2080, 1146], [2064, 1170], [1990, 1206], [1900, 1226], [1780, 1222], [1704, 1190], [1690, 1100], [1692, 1000]], maskFeather: 12,
        clean: [[1748, 1121, 1828, 1142], [1676, 1005, 1722, 1025], [1896, 922, 1914, 942]], erase: [[2018, 1184, 2110, 1260], [2064, 1168, 2110, 1190]] },
      // the whale with its swell and the sea below; the heads either side, the wreck above and the coast fall outside the outline
      { id: 'whale-b', kind: 'monster', style: 'carta-marina', scan: 'carta-marina', key: 'patch', paper: CARTA_PAPER, crop: [1970, 300, 2410, 630], figure: [2040, 358, 2350, 532], sizePx: 190, minClearancePx: 150, weight: 2,
        mask: [[2016, 460], [2070, 415], [2140, 385], [2200, 345], [2270, 328], [2330, 338], [2368, 375], [2372, 440], [2362, 500], [2330, 548], [2290, 588], [2200, 602], [2090, 598], [2025, 575], [2004, 520]], maskFeather: 11,
        clean: [[2256, 337, 2278, 357]] },
      // the spiny sea-beast in its swell, with the water below; the lettering at its back cleaned off
      { id: 'pistrix-c', kind: 'monster', style: 'carta-marina', scan: 'carta-marina', key: 'patch', paper: CARTA_PAPER, crop: [300, 1180, 650, 1510], figure: [374, 1236, 566, 1432], sizePx: 150, minClearancePx: 130, weight: 2,
        mask: [[376, 1262], [430, 1216], [520, 1208], [596, 1222], [612, 1262], [600, 1290], [560, 1306], [556, 1380], [574, 1430], [556, 1468], [470, 1482], [380, 1476], [334, 1450], [330, 1390], [350, 1320]], maskFeather: 10,
        clean: [[300, 1325, 391, 1353], [300, 1353, 373, 1379], [362, 1284, 384, 1309], [556, 1395, 640, 1413]], erase: [[600, 1278, 650, 1340]] },
      // the whale that has seized a ship, with its ripples and the sea below; the lettering round it cleaned off
      { id: 'cete-e', kind: 'monster', style: 'carta-marina', scan: 'carta-marina', key: 'patch', paper: CARTA_PAPER, crop: [1710, 510, 2120, 830], figure: [1788, 572, 2046, 732], sizePx: 180, minClearancePx: 140, weight: 1,
        mask: [[1762, 640], [1800, 585], [1870, 548], [1950, 546], [2010, 575], [2064, 612], [2080, 670], [2066, 730], [2020, 772], [1980, 766], [1885, 764], [1850, 784], [1790, 780], [1754, 720]], maskFeather: 11,
        clean: [[1734, 666, 1776, 684], [1958, 590, 1978, 612], [2032, 613, 2075, 632]], erase: [[1890, 778, 1990, 830]] },
      // the three-master, bow and all, with the water round and under the hull; its lettering cleaned off
      { id: 'ship-a', kind: 'ship', style: 'carta-marina', scan: 'carta-marina', key: 'patch', paper: CARTA_PAPER, crop: [1120, 730, 1420, 1090], figure: [1203, 800, 1359, 1000], sizePx: 80, heading: 'right',
        mask: [[1172, 800], [1220, 766], [1300, 762], [1350, 790], [1380, 835], [1384, 900], [1366, 945], [1338, 975], [1326, 1030], [1270, 1050], [1200, 1040], [1165, 990], [1160, 890]], maskFeather: 10,
        clean: [[1206, 824, 1224, 842], [1241, 962, 1293, 980]] },
      // the smaller ship under sail and its tiny boat; the islet, the coast and the galley above fall outside the outline
      { id: 'ship-b', kind: 'ship', style: 'carta-marina', scan: 'carta-marina', key: 'patch', paper: CARTA_PAPER, crop: [2020, 660, 2260, 870], figure: [2085, 708, 2212, 802], sizePx: 64, heading: 'right',
        mask: [[2072, 730], [2110, 700], [2160, 694], [2200, 712], [2222, 745], [2212, 776], [2176, 798], [2140, 834], [2100, 842], [2066, 820], [2060, 770]], maskFeather: 8,
        clean: [[2140, 664, 2215, 702], [2197, 717, 2260, 735], [2190, 777, 2260, 792]], erase: [[2214, 760, 2260, 800]] },
      // The Carta Marina's figures off Norway and in the Baltic (docs/atlas/ornaments.md; docs/carta-marina). `clean` closes
      // lettering over with the sea's own wash, where an erased box would leave a hole of bare paper in the water.
      // the Ziphius and the spotted beast biting its flank, one drawing; the outline passes
      // under the whale's tail at top left and fades across the printed sheet's joint at the right
      { id: 'ziphius', kind: 'monster', style: 'carta-marina', scan: 'carta-marina', key: 'patch', paper: CARTA_PAPER, crop: [1230, 1450, 1730, 1870], figure: [1303, 1504, 1660, 1750], sizePx: 195, minClearancePx: 160, weight: 2,
        mask: [[1340, 1520], [1395, 1484], [1480, 1478], [1580, 1492], [1640, 1540], [1668, 1600], [1686, 1650], [1684, 1720], [1660, 1790], [1580, 1826], [1450, 1832], [1340, 1815], [1282, 1760], [1270, 1690], [1276, 1620], [1300, 1560]], maskFeather: 11,
        clean: [[1424, 1507, 1562, 1536], [1360, 1732, 1388, 1759], [1517, 1684, 1539, 1711]] },
      // the red-spotted serpent with the lobster in its jaws; the islets fall outside the outline
      { id: 'serpent-spotted', kind: 'monster', style: 'carta-marina', scan: 'carta-marina', key: 'patch', paper: CARTA_PAPER, crop: [1620, 1200, 1950, 1670], figure: [1674, 1258, 1880, 1598], sizePx: 125, minClearancePx: 150, weight: 2,
        mask: [[1664, 1330], [1700, 1280], [1760, 1240], [1830, 1232], [1890, 1250], [1908, 1320], [1904, 1420], [1872, 1475], [1862, 1560], [1848, 1620], [1760, 1636], [1684, 1632], [1662, 1590], [1660, 1480], [1662, 1400]], maskFeather: 10,
        clean: [[1813, 1445, 1835, 1467], [1862, 1562, 1912, 1596]] },
      // the Vermis off Bergen, with the crab on its back: the outline follows the coast close, so its
      // fade is the narrowest here
      { id: 'vermis', kind: 'monster', style: 'carta-marina', scan: 'carta-marina', key: 'patch', paper: CARTA_PAPER, crop: [1670, 2100, 1960, 2400], figure: [1750, 2200, 1945, 2308], sizePx: 160, minClearancePx: 130, weight: 1,
        mask: [[1726, 2180], [1770, 2140], [1830, 2128], [1862, 2146], [1882, 2172], [1876, 2204], [1890, 2214], [1942, 2214], [1942, 2238], [1908, 2256], [1868, 2264], [1858, 2290], [1872, 2316], [1876, 2350], [1830, 2374], [1760, 2376], [1714, 2350], [1704, 2280], [1708, 2220]], maskFeather: 6,
        clean: [[1690, 2305, 1890, 2328], [1755, 2203, 1778, 2225]], erase: [[1928, 2190, 1960, 2219]] },
      // the Navis Svetica, the Swedish great ship: the islands on either side fall outside the outline
      { id: 'ship-svetica', kind: 'ship', style: 'carta-marina', scan: 'carta-marina', key: 'patch', paper: CARTA_PAPER, crop: [3110, 2520, 3400, 2890], figure: [3150, 2572, 3338, 2780], sizePx: 80, heading: 'right',
        mask: [[3192, 2580], [3214, 2550], [3244, 2554], [3256, 2604], [3310, 2632], [3350, 2670], [3362, 2740], [3356, 2800], [3330, 2850], [3250, 2866], [3180, 2856], [3154, 2815], [3142, 2770], [3136, 2715], [3158, 2682], [3160, 2655], [3182, 2636]], maskFeather: 7,
        clean: [[3190, 2787, 3322, 2813], [3302, 2696, 3324, 2719], [3270, 2618, 3346, 2645], [3344, 2634, 3385, 2656]] },
      // the two small ships of the southern Baltic: off Gotland and south of Oland
      { id: 'ship-gotland', kind: 'ship', style: 'carta-marina', scan: 'carta-marina', key: 'patch', paper: CARTA_PAPER, crop: [3160, 2990, 3370, 3215], figure: [3240, 3061, 3290, 3137], sizePx: 40, heading: 'right',
        mask: [[3205, 3062], [3230, 3036], [3275, 3028], [3318, 3042], [3330, 3080], [3320, 3108], [3298, 3130], [3290, 3160], [3256, 3176], [3214, 3166], [3198, 3120]], maskFeather: 8,
        clean: [[3190, 3012, 3208, 3030]] },
      { id: 'ship-oland', kind: 'ship', style: 'carta-marina', scan: 'carta-marina', key: 'patch', paper: CARTA_PAPER, crop: [2870, 3150, 3110, 3345], figure: [2945, 3192, 3031, 3293], sizePx: 60, heading: 'right',
        mask: [[2930, 3215], [2960, 3188], [3010, 3186], [3050, 3200], [3078, 3240], [3072, 3290], [3040, 3312], [2980, 3314], [2925, 3302], [2906, 3265], [2912, 3235]], maskFeather: 7,
        clean: [[2893, 3214, 2915, 3231], [2893, 3181, 2922, 3192], [2930, 3150, 3070, 3182]] },
      // the Aguiar 1492 rose, a patch (#111): the whole disc inside its ring, wind names and petal inscriptions as drawn
      { id: 'rose-aguiar', kind: 'rose', style: 'aguiar', scan: 'aguiar', key: 'patch', paper: AGUIAR_PAPER, crop: [25, 50, 695, 720], figure: [55, 80, 665, 690], sizePx: 300, circle: [335, 331, 308], circleFeather: 4 },
      // the Catalan Atlas rose, a patch (#111), cut from BnF sheet 5 at full size (docs/catalan-rose), as a pair. The ring's
      // centre is (2060, 7998) on the sheet, its outer line r 690, and the eight wind names reach r 1320. The full sprite is
      // the whole rose with its names: its circle only cuts the crop's corners (the trefoil island, the chart's lettering).
      // The small one is the disc inside the ring, its circle 25 px outside the ring line so its feather falls past the rhumb
      // tips; it cuts the sea waves and the names round the ring, feathered (`circleFeather`) so there is no pale hole where
      // a name was. Both divide by the paper the map draws on (PARCHMENT), not the sheet's own vellum (#cdc2ae, darker), so
      // the renderer's multiply lands the scan's lapis, vermilion and gilt as they are and the vellum inside the ring comes
      // through as itself, a shade greyer than the parchment; divided by the vellum, every colour drew 14% lighter.
      { id: 'rose-catalan', kind: 'rose', style: 'aguiar', scan: 'catalan-atlas-5', key: 'patch', paper: PARCHMENT, crop: [660, 6598, 3460, 9398], sizePx: 300, circle: [1400, 1400, 1390], circleFeather: 18 },
      { id: 'rose-catalan-small', kind: 'rose', style: 'aguiar', scan: 'catalan-atlas-5', key: 'patch', paper: PARCHMENT, crop: [1285, 7223, 2835, 8773], sizePx: 110, circle: [775, 775, 715], circleFeather: 18 },
      // The Catalan Atlas's own ships and beast on sheets 6 to 12 (docs/atlas/ornaments.md; docs/catalan-figures), patches
      // divided by their own sheet's vellum, unlike the rose: divided by the map's parchment, the greyer vellum stayed in
      // the whole crop and drew it as a grey-blue square on the map. Each is the whole crop with the sea round it;
      // a polygon or an erased box cuts only a neighbouring figure, lettering or the land.
      // the junk off India, sheet 11: the polygon cuts the coast and its town at top left and the column of lettering
      // beside the stern; the sea runs to the foot of the page
      { id: 'catalan-junk', kind: 'ship', style: 'catalan', scan: 'catalan-atlas-11', key: 'patch', paper: CATALAN_PAPER[11], crop: [420, 13640, 1850, 15330], figure: [580, 13700, 1800, 15110], sizePx: 90, heading: 'left',
        mask: [[420, 14260], [905, 13640], [1785, 13640], [1785, 14470], [1840, 14520], [1840, 15330], [420, 15330]], maskFeather: 10 },
      // the ship in the Caspian, sheet 9, drawn upside down (the sheet is read from the far side), so turned a half turn; the
      // lettering above its hull, now below it, is past the crop, and the Mongol banner by its mast tips is erased
      { id: 'catalan-ship', kind: 'ship', style: 'catalan', scan: 'catalan-atlas-9', key: 'patch', paper: CATALAN_PAPER[9], crop: [2620, 4625, 4100, 5940], figure: [2760, 4750, 4050, 5900], turn: 180, sizePx: 90,
        erase: [[3930, 5780, 4100, 5940]] },
      // the siren in the Indian Ocean, sheet 12, holding her two tails: the polygon runs between her and the gilt and
      // painted islands round her, and under the block of lettering above. Below her tails it stops at the gilt island
      // there: the sea either side of it, taken down to the foot of the page, left the patch two legs and a bite.
      { id: 'catalan-siren', kind: 'monster', style: 'catalan', scan: 'catalan-atlas-12', key: 'patch', paper: CATALAN_PAPER[12], crop: [800, 14090, 1970, 15160], figure: [850, 14220, 1925, 15120], sizePx: 170, minClearancePx: 140, weight: 2,
        mask: [[822, 14310], [1000, 14190], [1044, 14190], [1044, 14250], [1300, 14250], [1306, 14100], [1910, 14100], [1910, 14400], [1955, 14440], [1955, 15142], [1060, 15142], [1000, 15115], [822, 15060]] },
      // Juan de la Cosa's own ships, 1500 (docs/atlas/ornaments.md; docs/de-la-cosa-figures): the Portuguese fleet off India,
      // cut from the Museo Galileo detail, about seven times the full chart scan's pixels there. Patches as the Catalan ones
      // are, but divided by the detail's own vellum, which is greener than the map's parchment. Three of the four ships are
      // drawn west up, masts to the west, as the chart is read; so those cuts are turned a quarter clockwise and stand
      // upright. Their sea is to the east of the hull in the scan, under it once turned, so each crop reaches furthest east.
      // the north ship: the polygon cuts the coast of India and its lettering at top right and the islet at bottom right
      { id: 'cosa-ship-a', kind: 'ship', style: 'de-la-cosa', scan: 'de-la-cosa-india', key: 'patch', paper: COSA_PAPER, crop: [290, 392, 650, 615], figure: [315, 398, 565, 600], turn: 90, sizePx: 72, heading: 'right',
        mask: [[290, 392], [572, 392], [572, 497], [650, 497], [650, 555], [622, 555], [622, 615], [290, 615]], maskFeather: 8 },
      // the middle ship with its long blue streamer: the polygon cuts the islet at top right and the south ship's masts at bottom left
      { id: 'cosa-ship-b', kind: 'ship', style: 'de-la-cosa', scan: 'de-la-cosa-india', key: 'patch', paper: COSA_PAPER, crop: [300, 600, 748, 965], figure: [320, 612, 660, 940], turn: 90, sizePx: 80, heading: 'right',
        mask: [[300, 600], [620, 600], [620, 632], [748, 632], [748, 965], [505, 965], [440, 875], [300, 822]], maskFeather: 8 },
      // the south ship, the largest: the polygon cuts the middle ship above it and the red square by its masts. The red islet
      // among its masts stays: an erase box there left a pale hole in the rigging
      { id: 'cosa-ship-c', kind: 'ship', style: 'de-la-cosa', scan: 'de-la-cosa-india', key: 'patch', paper: COSA_PAPER, crop: [40, 800, 540, 1073], figure: [55, 830, 425, 1035], turn: 90, sizePx: 80, heading: 'right',
        mask: [[40, 832], [300, 822], [440, 875], [505, 965], [540, 965], [540, 1073], [40, 1073]], maskFeather: 8 },
      // the ship drawn upright, north up, by Ceylon: kept as drawn; the polygon cuts the islet at top left and Ceylon at right
      { id: 'cosa-ship-d', kind: 'ship', style: 'de-la-cosa', scan: 'de-la-cosa-india', key: 'patch', paper: COSA_PAPER, crop: [735, 500, 995, 900], figure: [750, 525, 985, 760], sizePx: 72, heading: 'right',
        mask: [[805, 500], [958, 500], [958, 690], [995, 690], [995, 900], [735, 900], [735, 635], [805, 635]], maskFeather: 8,
        erase: [[972, 700, 995, 760]] },
      // Angelino Dulcert's own land figures, 1339 (BnF GE B-696; docs/atlas/ornaments.md; docs/dulcert-1339): patches as
      // the Catalan and de la Cosa ones are, the whole crop with the land, the hatching and the chart's rhumb lines round
      // each figure, divided by the chart's own skin. An erased box cuts only lettering standing clear of the figure, or a
      // neighbouring figure; lettering that touches a figure stays.
      // the king of Mali, Rex Melly, enthroned with sceptre and gold: the gloss at his left erased; his own label and the
      // line over his sceptre, which runs into its fleur, stay
      { id: 'dulcert-musa', kind: 'figure', style: 'dulcert', scan: 'dulcert-1339', key: 'patch', paper: DULCERT_PAPER, crop: [4960, 10580, 6080, 11610], sizePx: 200,
        erase: [[4960, 10580, 5290, 10660], [4960, 10660, 5188, 10745], [4960, 10745, 5100, 10830]] },
      // the queen of Sheba, Regina Sabba, enthroned in her domed frame: the crop stops at the throne's base, where lettering
      // runs across the frame; the first letter of her title outside the frame's right post erased
      { id: 'dulcert-sheba', kind: 'figure', style: 'dulcert', scan: 'dulcert-1339', key: 'patch', paper: DULCERT_PAPER, crop: [14770, 9470, 15520, 10500], sizePx: 200,
        erase: [[15475, 9590, 15520, 9780]] },
      // a man leading a camel by Organa, under the Atlas: the ORGENA heading below the camel erased
      { id: 'dulcert-camel', kind: 'figure', style: 'dulcert', scan: 'dulcert-1339', key: 'patch', paper: DULCERT_PAPER, crop: [7080, 9725, 8060, 10580], sizePx: 200,
        erase: [[7230, 10522, 7710, 10580]] },
      // the elephant with a castle on its back, in Nubia, whole from trunk to tail; the crop starts past the library stamp at
      // its left, and the lettering off the castle's right ("hic sunt elefantes") and the end of the scale bar above
      // the trunk are erased
      { id: 'dulcert-elephant', kind: 'figure', style: 'dulcert', scan: 'dulcert-1339', key: 'patch', paper: DULCERT_PAPER, crop: [11445, 9620, 12120, 10480], sizePx: 182,
        erase: [[11950, 9620, 12120, 9900], [11445, 9620, 11545, 9668]] },
      // the crescent banner of Nubia over its city; the crop stops at the NUBIA heading by the banner's tail
      { id: 'dulcert-nubia', kind: 'figure', style: 'dulcert', scan: 'dulcert-1339', key: 'patch', paper: DULCERT_PAPER, crop: [9620, 10330, 10178, 11200], sizePx: 151 },
      // the Red Sea, painted red, its mouth dark: the polygon runs round the sea and cuts the towns and lettering along its shores
      { id: 'dulcert-red-sea', kind: 'figure', style: 'dulcert', scan: 'dulcert-1339', key: 'patch', paper: DULCERT_PAPER, crop: [12480, 8470, 13520, 11330], sizePx: 200,
        mask: [[12540, 8470], [12990, 8470], [13060, 8840], [13165, 9150], [13165, 9350], [13250, 9732], [13360, 10287], [13420, 10500], [13520, 10500], [13520, 11330], [13300, 11330], [13180, 11240], [13165, 10760], [13100, 10640], [12990, 10480], [12900, 10300], [12760, 9954], [12730, 9560], [12730, 9280], [12640, 9066], [12560, 8700]], maskFeather: 12 },
      // Norway's black lion and the mountains walling it nearest, the west arm and part of each crossbar; the crop stops
      // short of the NORVEGIA heading
      { id: 'dulcert-norway', kind: 'figure', style: 'dulcert', scan: 'dulcert-1339', key: 'patch', paper: DULCERT_PAPER, crop: [3400, 760, 4095, 1640], sizePx: 188 },
      // the gilt ring of mountains round Bohemia, Prague within and the Elbe running out; the lettering at its edges stays:
      // erased, it left pale notches in the skin. No figure is drawn wider than 200 px, so this one is drawn a little under
      // the sheet's scale (235 px)
      { id: 'dulcert-bohemia', kind: 'figure', style: 'dulcert', scan: 'dulcert-1339', key: 'patch', paper: DULCERT_PAPER, crop: [6420, 2130, 7290, 2965], sizePx: 200 },
      // banners over cities, each the banner, its pole and its town glyph where it has one, with a margin; the chart's
      // rhumb lines across them stay
      // Portugal's five blue shields, by "Portogallo"
      { id: 'dulcert-portugal', kind: 'figure', style: 'dulcert', scan: 'dulcert-1339', key: 'patch', paper: DULCERT_PAPER, crop: [2350, 6650, 2612, 6890], sizePx: 71 },
      // Castile and León quartered, castle-red and lions; its long pole below the crop
      { id: 'dulcert-castile', kind: 'figure', style: 'dulcert', scan: 'dulcert-1339', key: 'patch', paper: DULCERT_PAPER, crop: [2700, 7080, 2990, 7330], sizePx: 78 },
      // Aragon's red pales on its faded gold, by Valencia; the foot of the name above it stays
      { id: 'dulcert-aragon', kind: 'figure', style: 'dulcert', scan: 'dulcert-1339', key: 'patch', paper: DULCERT_PAPER, crop: [3600, 6415, 3845, 6720], sizePx: 66 },
      // Granada: its town and red banner under the arc of the Sierra Nevada, its name beside
      { id: 'dulcert-granada', kind: 'figure', style: 'dulcert', scan: 'dulcert-1339', key: 'patch', paper: DULCERT_PAPER, crop: [2990, 7180, 3500, 7505], sizePx: 138 },
      // Genoa's red cross, by "Ianua"; the ITALIA heading above and the coast names below are past the crop
      { id: 'dulcert-genoa', kind: 'figure', style: 'dulcert', scan: 'dulcert-1339', key: 'patch', paper: DULCERT_PAPER, crop: [6000, 4565, 6275, 4770], sizePx: 74 },
      // Florence's red lily, by "Florenza"; under 50 px at the sheet's scale, so drawn at 55 to be found and tapped
      { id: 'dulcert-florence', kind: 'figure', style: 'dulcert', scan: 'dulcert-1339', key: 'patch', paper: DULCERT_PAPER, crop: [6575, 4590, 6730, 4805], sizePx: 55 },
      // Naples: Anjou's gold lilies on blue under a red label
      { id: 'dulcert-naples', kind: 'figure', style: 'dulcert', scan: 'dulcert-1339', key: 'patch', paper: DULCERT_PAPER, crop: [7182, 5485, 7430, 5655], sizePx: 67 },
      // Tunis: the red banner with its white crescent, inland of the coast
      { id: 'dulcert-tunis', kind: 'figure', style: 'dulcert', scan: 'dulcert-1339', key: 'patch', paper: DULCERT_PAPER, crop: [6200, 7820, 6545, 8070], sizePx: 93 },
      // Prunes 1559 (Library of Congress), the best 32-point rose of any chart checked for #52: whole crop with its
      // sea of parchment and the rhumb lines running off, a patch not a keyed ink, so the blue and red washes and the
      // gilt keep their tone. North is to the right on the scan, so the cut is turned a quarter anticlockwise.
      { id: 'rose-prunes', kind: 'rose', style: 'aguiar', scan: 'prunes', key: 'patch', paper: PRUNES_PAPER, crop: [5068, 2595, 7168, 4695], turn: -90, sizePx: 300, circle: [1050, 1050, 1020] },
      // a smaller rose from the whole Aguiar chart, a patch (#111): the whole disc inside its outer ring, wind names as drawn;
      // the crop is 20 px wider each side because the old one met the ring, and the circle feathers its edge outside the ring
      { id: 'rose-aguiar-b', kind: 'rose', style: 'aguiar', scan: 'aguiar-chart', key: 'patch', paper: AGUIAR_CHART_PAPER, crop: [4158, 2444, 4502, 2788], figure: [4178, 2464, 4482, 2768], sizePx: 110, circle: [172, 172, 165], circleFeather: 3 },
      // the de Wit cartouche as a patch (#111): the three putti, the scrollwork and the chart's rhumb lines and coast lettering round them
      // all stay, the edge feathered; `figure` is the old box, so the cartouche keeps its sizePx and anchor. Only the tablet's paper is
      // cleared (its scale bars and Dutch lettering), because the renderer letters the map's title there.
      { id: 'cartouche-dewit', kind: 'cartouche', style: 'dewit', scan: 'dewit', key: 'patch', paper: DEWIT_PAPER, crop: [150, 200, 1229, 1039], figure: [196, 250, 1229, 1039], sizePx: 340,
        erase: [[236, 764, 1142, 1010]], panel: [236, 764, 1142, 1010] },
      // land vignettes and a scale bar: the palms are not placed yet, the town is a town style, the scale bar the vivid one's source
      // the palms with the ground they stand on, a patch (#111): the crop runs 40 px lower than the old one, which cut the trunks
      // short of their roots. Coast lettering and rhumb lines stay as drawn; the polygon cuts only the red bars of the figure above
      // right, fading just outside the fronds
      { id: 'palms-aguiar', kind: 'tree', style: 'aguiar', scan: 'aguiar-chart', key: 'patch', paper: AGUIAR_CHART_PAPER, crop: [2520, 2945, 2740, 3290], figure: [2530, 2962, 2732, 3248], sizePx: 70,
        mask: [[2520, 2945], [2698, 2945], [2698, 2994], [2740, 2994], [2740, 3290], [2520, 3290]], maskFeather: 2 },
      // Towns: every town drawing on the chart, a patch (#111): the whole crop, its edge feathered, so the hatching, the
      // ground and the lagoon a town stands in come with it. `figure` is the old box round the town, so each keeps its
      // sizePx and anchor with the extra surroundings round it. `rotate` deskews a drawing that leans on the vellum
      // (degrees clockwise). Lettering and rhumb lines beside each stay as drawn; only the lake town's polygon cuts anything.
      // Venice in its lagoon halo, flag and pole above; the crop reaches the flag, the halo's hatching and the sea below
      { id: 'town-aguiar-venice', kind: 'town', style: 'aguiar', scan: 'aguiar-chart', key: 'patch', paper: AGUIAR_CHART_PAPER, crop: [2915, 690, 3170, 915], figure: [2930, 728, 3160, 888], sizePx: 84 },
      // Genoa under its mountain: the spires, a domed gate and the blue harbour mole, the hatching below
      { id: 'town-aguiar-genoa', kind: 'town', style: 'aguiar', scan: 'aguiar-chart', key: 'patch', paper: AGUIAR_CHART_PAPER, crop: [2745, 858, 2950, 1048], figure: [2762, 882, 2940, 1018], sizePx: 80 },
      // Lisbon on the Tagus: red roofs behind a wall on a green hill, the river below
      { id: 'town-aguiar-lisbon', kind: 'town', style: 'aguiar', scan: 'aguiar-chart', key: 'patch', paper: AGUIAR_CHART_PAPER, crop: [1806, 1458, 1972, 1596], figure: [1822, 1472, 1958, 1578], sizePx: 72, rotate: -4 },
      // the walled town in its lake: the crop stops just inside the lake's ring, so the ring stays the other sprite's
      { id: 'town-aguiar-lake', kind: 'town', style: 'aguiar', scan: 'aguiar-chart', key: 'patch', paper: AGUIAR_CHART_PAPER, crop: [2321, 2366, 2435, 2459], figure: [2326, 2372, 2430, 2452], sizePx: 72 },
      // the same town with its lake; the polygon runs just outside the ring and cuts the rivers that leave it
      { id: 'town-aguiar-lake-moat', kind: 'town', style: 'aguiar', scan: 'aguiar-chart', key: 'patch', paper: AGUIAR_CHART_PAPER, crop: [2290, 2334, 2464, 2494], figure: [2300, 2358, 2448, 2486], sizePx: 84,
        mask: [[2306, 2362], [2340, 2346], [2380, 2344], [2420, 2352], [2450, 2372], [2454, 2410], [2446, 2444], [2420, 2464], [2380, 2470], [2340, 2464], [2314, 2440], [2304, 2400]], maskFeather: 3 },
      // Smina on the Niger: a round walled town on a mound, leaning on the vellum, with its ground
      { id: 'town-aguiar-smina', kind: 'town', style: 'aguiar', scan: 'aguiar-chart', key: 'patch', paper: AGUIAR_CHART_PAPER, crop: [2918, 3072, 3084, 3214], figure: [2932, 3086, 3072, 3202], sizePx: 72, rotate: 6 },
      // Jerusalem, drawn lightly: a keep and a domed church inside a wall
      { id: 'town-aguiar-jerusalem', kind: 'town', style: 'aguiar', scan: 'aguiar-chart', key: 'patch', paper: AGUIAR_CHART_PAPER, crop: [4694, 1598, 4826, 1730], figure: [4708, 1612, 4815, 1714], sizePx: 72 },
      // a red gate tower on the Moroccan coast (Ceuta), with the ground it stands on
      { id: 'town-aguiar-ceuta', kind: 'town', style: 'aguiar', scan: 'aguiar-chart', key: 'patch', paper: AGUIAR_CHART_PAPER, crop: [1998, 1894, 2104, 2040], figure: [2010, 1908, 2092, 2012], sizePx: 56, rotate: 8 },
      // Avignon: the long red palace with its flag, drawn askew on the chart
      { id: 'town-aguiar-avignon', kind: 'town', style: 'aguiar', scan: 'aguiar-chart', key: 'patch', paper: AGUIAR_CHART_PAPER, crop: [2330, 1016, 2462, 1104], figure: [2342, 1026, 2452, 1086], sizePx: 48, rotate: -14 },
      // the Genoese scale bar: the old tight box is `figure`, the crop reaches a little past it so the edge feather falls on bare vellum, not on the bar's border
      { id: 'scale-genoese', kind: 'scale', style: 'genoese', scan: 'genoese', key: 'patch', paper: GENOESE_PAPER, crop: [3690, 3797, 4420, 3955], figure: [3708, 3815, 4400, 3940], sizePx: 260 },
      // The Oliva family chart (1621-1665), hand-painted on vellum: every sprite a patch, the whole crop with its rhumb lines and
      // lettering as drawn, its edge feathered, the vellum divided out.
      // the big rose of the south-west: the sixteen points, the fleur-de-lis north and the gilt boss, the circle feathered just outside its outer ring
      { id: 'rose-oliva', kind: 'rose', style: 'oliva', scan: 'oliva-chart', key: 'patch', paper: OLIVA_PAPER, crop: [2750, 7997, 5150, 10397], sizePx: 300, circle: [1200, 1200, 1170], circleFeather: 20 },
      // the small rose off Valencia, fleur-de-lis north; the coast name "Valentia" runs through its ring and stays as drawn
      { id: 'rose-oliva-small', kind: 'rose', style: 'oliva', scan: 'oliva-chart', key: 'patch', paper: OLIVA_PAPER, crop: [2484, 3238, 3284, 4038], sizePx: 110, circle: [400, 400, 392], circleFeather: 8 },
      // Mount Ararat with Noah's Ark on its summit and "arca de noe" inscribed on it, the rivers beside it; the crop stops short of "ASIA".
      // The chart draws the Levant and Caucasus figures on their sides, base to the east, so these three cuts are turned a quarter clockwise
      { id: 'mountain-oliva-ararat', kind: 'mountain', style: 'oliva', scan: 'oliva-chart', key: 'patch', paper: OLIVA_PAPER, crop: [13620, 2600, 15160, 4150], turn: 90, sizePx: 120 },
      // the Caucasus hills beside it: grey-gilt, green, orange, blue and green washed cones; only the Ark's prow at the right edge is erased
      { id: 'mountain-oliva-hills', kind: 'mountain', style: 'oliva', scan: 'oliva-chart', key: 'patch', paper: OLIVA_PAPER, crop: [12360, 2850, 13760, 4200], turn: 90, sizePx: 140,
        erase: [[13690, 3400, 13760, 3530]] },
      // Jerusalem: the painted (oxidised) city with its blue cross, the orange crosses beside it; "Jerusalem" lettering lies outside the crop
      { id: 'town-oliva-jerusalem', kind: 'town', style: 'oliva', scan: 'oliva-chart', key: 'patch', paper: OLIVA_PAPER, crop: [15330, 6430, 16170, 7560], turn: 90, sizePx: 64, only: ['Jerusalem'] },
      // a palm on the Barbary coast with its strip of ground; the chart draws it lying on its side, so the cut is turned a quarter clockwise
      { id: 'palms-oliva', kind: 'tree', style: 'oliva', scan: 'oliva-chart', key: 'patch', paper: OLIVA_PAPER, crop: [4060, 6930, 5150, 8000], turn: 90, sizePx: 70 },
      // Petrus Plancius, Tabula geographica ... Actis et Epistolis Apostolorum (1609), an engraving on toned paper: patches, the paper divided out.
      // the galleon off Crete, bow to the left, with the sea and the parallel round it; the crop reaches well below the hull for its water.
      // The "R" of "PARS" beside the stern and the top of "Persei Specula" below are erased
      { id: 'ship-plancius', kind: 'ship', style: 'plancius', scan: 'plancius-acts', key: 'patch', paper: PLANCIUS_PAPER, crop: [4558, 2945, 4905, 3365], figure: [4571, 2966, 4891, 3310], sizePx: 80, heading: 'left',
        erase: [[4884, 3060, 4905, 3150], [4815, 3292, 4905, 3365]] },
      // the rose between "Occidens" and "Oriens", fleur-de-lis north and the east ornament; the tail of "Occidens" and the head of "Meridies" erased
      { id: 'rose-plancius', kind: 'rose', style: 'plancius', scan: 'plancius-acts', key: 'patch', paper: PLANCIUS_PAPER, crop: [2840, 2835, 3250, 3245], sizePx: 110, circle: [205, 205, 203], circleFeather: 4,
        erase: [[2840, 3015, 2885, 3065], [3026, 3188, 3080, 3245]] },
      // Paré's sea monsters (Des monstres), black line on blank paper, with Master W's ships
      { id: 'pare-truie', kind: 'monster', style: 'pare', scan: 'pare-3289', key: 'ink', crop: [880, 440, 3030, 1640], sizePx: 190, minClearancePx: 150, weight: 3, level: PAPER_LEVEL, denoise: 3, silhouette: PAPER_FIGURE },
      { id: 'pare-boar', kind: 'monster', style: 'pare', scan: 'pare-3267', key: 'ink', crop: [520, 2100, 2500, 3260], sizePx: 180, minClearancePx: 140, weight: 3, level: PAPER_LEVEL, denoise: 3, silhouette: PAPER_FIGURE },
      { id: 'pare-lion', kind: 'monster', style: 'pare', scan: 'pare-3060', key: 'ink', crop: [670, 1220, 2350, 2230], sizePx: 180, minClearancePx: 140, weight: 2, level: PAPER_LEVEL, denoise: 3, silhouette: PAPER_FIGURE },
      { id: 'pare-calf', kind: 'monster', style: 'pare', scan: 'pare-3267', key: 'ink', crop: [580, 590, 2520, 1530], sizePx: 170, minClearancePx: 140, weight: 2, level: PAPER_LEVEL, denoise: 3, silhouette: PAPER_FIGURE },
      { id: 'pare-elephant', kind: 'monster', style: 'pare', scan: 'pare-3289', key: 'ink', crop: [790, 2410, 3020, 3560], sizePx: 180, minClearancePx: 140, weight: 2, level: PAPER_LEVEL, denoise: 3, silhouette: PAPER_FIGURE },
      { id: 'pare-bear', kind: 'monster', style: 'pare', scan: 'pare-3059', key: 'ink', crop: [980, 3140, 2980, 3860], sizePx: 200, minClearancePx: 150, weight: 1, level: PAPER_LEVEL, denoise: 3, silhouette: PAPER_FIGURE },
      { id: 'pare-seaman', kind: 'monster', style: 'pare', scan: 'pare-3060', key: 'ink', crop: [480, 2830, 2440, 3930], sizePx: 170, minClearancePx: 140, weight: 1, level: PAPER_LEVEL, denoise: 3, silhouette: PAPER_FIGURE },
      // the sea bishop is tall, so drawn narrower; a stain at his feet is outside the drawn outline
      { id: 'pare-bishop', kind: 'monster', style: 'pare', scan: 'pare-3059', key: 'ink', crop: [1400, 630, 2520, 2470], sizePx: 110, minClearancePx: 140, weight: 1, level: PAPER_LEVEL, denoise: 3, silhouette: PAPER_FIGURE,
        mask: [[1990, 630], [2110, 650], [2200, 800], [2250, 1000], [2240, 1180], [2290, 1220], [2380, 1240], [2500, 1250], [2500, 1340], [2420, 1440], [2330, 1500], [2260, 1500], [2260, 2080], [2190, 2110], [2180, 2280], [2210, 2400], [2160, 2450], [2040, 2450], [1980, 2420], [1940, 2450], [1830, 2450], [1780, 2380], [1800, 2250], [1780, 2160], [1690, 2150], [1680, 2060], [1600, 1980], [1480, 1900], [1405, 1840], [1405, 1770], [1500, 1700], [1560, 1580], [1650, 1400], [1690, 1250], [1800, 1150], [1840, 900], [1910, 660]] },
      // both ships sail bow to the left: the anchor and bowsprit are at the left end
      // engraved lines are finer than a woodcut's: no median, and levels set by the paper
      { id: 'ship-w-key', kind: 'ship', style: 'pare', scan: 'master-w-ship', key: 'ink', crop: [10, 20, 2110, 2990], sizePx: 84, heading: 'left', level: [40, 66], bolden: 2,
        // the plate mark at the crop's edge is not the ship's: a feathered inset cuts it. The waves fill the plate's foot and are the ship's water, so they stay
        mask: [[70, 40], [2090, 40], [2090, 2960], [70, 2960]], maskFeather: 40 },
      { id: 'ship-w-buss', kind: 'ship', style: 'pare', scan: 'master-w-buss', key: 'ink', crop: [60, 140, 1780, 2160], sizePx: 80, heading: 'left', level: [45, 76], bolden: 2,
        erase: [[1380, 140, 1540, 240]] }, // the WA monogram
    ],
  },
  {
    // de Bry after John White, The arrival of the Englishmen in Virginia (1590): a hand-coloured engraving,
    // so the pack keeps the scan's colour (the default). Ships, the sea monster, trees and palisaded villages.
    name: 'debry',
    key: 'patch',
    title: 'Sprites cropped from Theodor de Bry after John White, The arrival of the Englishmen in Virginia, Briefe and True Report, 1590 (hand-coloured)',
    licence: 'Public domain; Harvard University via the Public Domain Image Archive (Public Domain Worldwide, no additional rights)',
    ink: '#3b2a1a',
    sprites: [
      // every sprite is the whole crop, feathered at its edge; `erase` cuts only what is not the subject.
      // The two three-masted ships, both bows to the left, with the sea below and round the hull
      // (a wrecked hull above the stern is erased)
      { id: 'debry-ship-a', kind: 'ship', style: 'debry', scan: 'debry-virginia', crop: [1121, 1063, 1679, 1579], sizePx: 84, heading: 'left',
        erase: [[1505, 1000, 1690, 1096]] },
      { id: 'debry-ship-b', kind: 'ship', style: 'debry', scan: 'debry-virginia', crop: [1830, 990, 2215, 1480], sizePx: 72, heading: 'left' },
      // the sea monster at the foot of the plate, with the swell it rises from and the water below
      { id: 'debry-monster', kind: 'monster', style: 'debry', scan: 'debry-virginia', crop: [440, 1215, 1010, 1590], sizePx: 190, minClearancePx: 150, weight: 2 },
      // a dugout canoe with two paddlers, on its own water
      { id: 'debry-canoe', kind: 'ship', style: 'debry', scan: 'debry-virginia', crop: [170, 690, 310, 790], sizePx: 34, heading: 'left', erase: [[285, 755, 312, 792]] },
      // trees: the figure with the grass mound and shrubs it stands among; a tall neighbour above the poplar is erased
      { id: 'debry-tree-poplar', kind: 'tree', style: 'debry', scan: 'debry-virginia', crop: [76, 120, 262, 320], sizePx: 36, erase: [[195, 100, 270, 195]] },
      { id: 'debry-tree-poplars', kind: 'tree', style: 'debry', scan: 'debry-virginia', crop: [92, 345, 255, 528], sizePx: 44 },
      { id: 'debry-tree-broadleaf', kind: 'tree', style: 'debry', scan: 'debry-virginia', crop: [262, 200, 478, 378], sizePx: 56 },
      { id: 'debry-tree-grove', kind: 'tree', style: 'debry', scan: 'debry-virginia', crop: [1375, 405, 1590, 582], sizePx: 54, erase: [[1370, 400, 1445, 424]] },
      // the grapevine's leaf beside the conifer is erased
      { id: 'debry-tree-conifer', kind: 'tree', style: 'debry', scan: 'debry-virginia', crop: [1585, 450, 1690, 575], sizePx: 26, erase: [[1666, 440, 1700, 500]] },
      { id: 'debry-tree-palm', kind: 'tree', style: 'debry', scan: 'debry-virginia', crop: [2005, 405, 2110, 595], sizePx: 24 },
      // palisaded Algonquian villages with the land, shore and haystacks round them; the place-name lettering is outside the crop
      { id: 'debry-village-dasamonguepeuc', kind: 'town', style: 'debry', scan: 'debry-virginia', crop: [585, 296, 695, 385], sizePx: 44 },
      { id: 'debry-village-pasquenoke', kind: 'town', style: 'debry', scan: 'debry-virginia', crop: [1288, 150, 1406, 228], sizePx: 44 },
      { id: 'debry-village-roanoac', kind: 'town', style: 'debry', scan: 'debry-virginia', crop: [755, 602, 925, 702], sizePx: 48, erase: [[785, 693, 835, 702]] },
    ],
  },
  {
    // Piri Reis, Kitab-ı Bahriye (a later copy, Walters W.658, fol. 208a): the Adriatic, painted in colour and gilt,
    // so the pack keeps the scan's colour. The sheet's one whole rose; it has no town vignettes (docs/kitab-i-bahriye).
    name: 'kitab',
    key: 'patch',
    title: 'Sprites cropped from Piri Reis, Kitab-ı Bahriye, the Adriatic (Walters Art Museum W.658, fol. 208a; a later copy, painted and gilt)',
    licence: 'Public domain; Walters Art Museum, Baltimore, W.658 (Walters Art Museum license, type=2D), via Wikimedia Commons',
    colour: 'source',
    ink: '#3b2a1a',
    sprites: [
      // the thirty-two-point rose with its gilt boss, the rhumb lines round it and the fleur-de-lis north on its stem,
      // turned so the fleur points up (the page has Venice at the top, so north sits 45 degrees right of it). The circle
      // reaches past the fleur's tip; the erase boxes cut only the coast, its blue streams and the lettering to the west.
      { id: 'rose-kitab', kind: 'rose', style: 'kitab', scan: 'kitab-i-bahriye-adriatic', paper: KITAB_PAPER, crop: [788, 720, 1128, 1060], rotate: -45,
        // `figure` is the ring, centred on the crop, so the anchor sits on the rose's centre whatever the erase trims; drawn 100 px across, the whole sprite is about 220
        figure: [885, 817, 1031, 963], sizePx: 100,
        circle: [170, 170, 160], circleFeather: 6,
        erase: [[780, 712, 890, 845], [780, 845, 880, 940], [780, 940, 895, 1068]] },
    ],
  },
];

function magick(...args) {
  return execFileSync('magick', args.flat(), { encoding: 'utf8' }).trim();
}

// The anchor of a sprite cut wider than its figure: the figure's own anchor (centred across, a monster or
// ship 0.75 down, else centred), as a fraction of the finished sprite.
function figureAnchor(sprite, fig, ox, oy, tw, th) {
  const ay = sprite.kind === 'monster' || sprite.kind === 'ship' ? 0.75 : 0.5;
  const r = (v) => Math.round(Math.min(1, Math.max(0, v)) * 1000) / 1000;
  return [r(((fig[0] + fig[2]) / 2 - ox) / tw), r((fig[1] + ay * (fig[3] - fig[1]) - oy) / th)];
}

// A box [x0, y0, x1, y1] in the scan's pixels, in the frame of its crop turned `turn` degrees clockwise (a multiple of
// 90), as ImageMagick's -rotate turns it: origin at the turned crop's top left.
function turnBox([bx0, by0, bx1, by1], [x0, y0, x1, y1], turn) {
  const q = ((turn % 360) + 360) % 360;
  const at = (x, y) => (q === 90 ? [y1 - y, x - x0] : q === 180 ? [x1 - x, y1 - y] : q === 270 ? [y - y0, x1 - x] : [x - x0, y - y0]);
  const [[ax, ay], [bx, by]] = [at(bx0, by0), at(bx1, by1)];
  return [Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by)];
}

function buildSprite(sprite, colour, key, outDir, tmp) {
  const scan = SOURCES[sprite.scan];
  const [x0, y0, x1, y1] = sprite.crop;
  // `turn`: degrees clockwise (a multiple of 90) the cut is rotated by before anything else, for a scan
  // drawn on its side (Prunes 1559 has north to the right). `crop` stays in the scan's own pixels, so it
  // is what the manifest records; everything after the cut (circle, level, size) is in the turned crop, but for a
  // polygon, an erase box and `figure`, which stay in the scan's.
  // The turn is on the cut, not the scan: a 186 MP scan will not turn whole inside ImageMagick's limits.
  const turn = sprite.turn ?? 0, sideways = turn % 180 !== 0;
  if (turn % 90 !== 0) throw new Error(`${sprite.id}: turn must be a multiple of 90`);
  if (turn && (sprite.clean || sprite.rotate)) throw new Error(`${sprite.id}: a turned sprite takes no clean or rotate`);
  // a polygon or erase box is in the scan's own pixels, so its mask is drawn on the uncut crop and turned with it
  const cw0 = x1 - x0, ch0 = y1 - y0, turned = turn ? ['-rotate', String(turn)] : [];
  const w = sideways ? y1 - y0 : x1 - x0, h = sideways ? x1 - x0 : y1 - y0;
  const t = (n) => join(tmp, `${sprite.id}.${n}.png`);

  // `bolden` widens fine engraved lines (px, scan scale) that a large reduction would grey out
  const bolden = sprite.bolden ? ['-morphology', 'Erode', `Disk:${sprite.bolden}`] : [];
  // a scan whose pixels are in another RGB space (the manifest's `colorspace`, e.g. BnF's Adobe RGB) is turned into sRGB
  // first, since the profile is stripped from the sprite and the browser would read the numbers as sRGB, greyed
  const cs = scan.colorspace ? ['-set', 'colorspace', scan.colorspace, '-colorspace', 'sRGB'] : [];
  magick(`${scan.path}[0]`, '-crop', `${x1 - x0}x${y1 - y0}+${x0}+${y0}`, '+repage', '-alpha', 'off', cs, bolden, turn ? ['-rotate', String(turn)] : [], t('crop'));
  // deskew about the crop's centre; the corners fill from the edge pixels and fade out at the edge below
  if (sprite.rotate) magick(t('crop'), '-virtual-pixel', 'Edge', '-distort', 'SRT', String(sprite.rotate), t('crop'));
  // kept images carry no date chunks, so a rebuild with the same inputs is byte-identical
  if (keep && sprite.id.startsWith(keepPrefix)) magick(t('crop'), '-strip', '-define', 'png:exclude-chunk=all', join(keep, `${sprite.id}.raw.png`));

  // Lettering on the scan (wind names on a rose) is closed away from the colour image before keying:
  // a grayscale closing removes dark strokes thinner than the disk and keeps the petal wash beneath.
  for (const [cx0, cy0, cx1, cy1] of sprite.clean ?? []) {
    const cw = cx1 - cx0, ch = cy1 - cy0, at = `+${cx0 - x0}+${cy0 - y0}`;
    magick(t('crop'), '-crop', `${cw}x${ch}${at}`, '+repage', '-morphology', 'Close', `Disk:${CLEAN_DISK}`, t('closed'));
    magick('-size', `${cw}x${ch}`, 'xc:black', '-fill', 'white', '-draw', `rectangle 3,3 ${cw - 4},${ch - 4}`, '-blur', '0x2', t('cmask'));
    magick(t('closed'), t('cmask'), '-alpha', 'off', '-compose', 'CopyOpacity', '-composite', t('cpatch'));
    magick(t('crop'), t('cpatch'), '-geometry', at, '-compose', 'Over', '-composite', t('crop'));
  }

  // Ink = darkness. 'lum' for line work; 'min' (min of R,G,B) so gilt and colour count as ink too.
  const dark = sprite.dark === 'min'
    ? [t('crop'), '-separate', '-evaluate-sequence', 'min']
    : [t('crop'), '-colorspace', 'gray'];
  // a grainy scan's paper speckles are taken out with a median before the levels catch them
  const denoise = sprite.denoise ? ['-statistic', 'Median', `${sprite.denoise}x${sprite.denoise}`] : [];
  const [lo, hi] = sprite.level ?? [18, 64];
  // Keep the tone: alpha is continuous ink coverage, so shading, hatching and washes survive.
  magick(dark, denoise, '-level', `${lo}%,${hi}%`, '-negate', t('ink'));

  const masks = [];
  if (sprite.silhouette) {
    const s = sprite.silhouette;
    const seed = s.ink ? [t('ink'), '-threshold', `${s.ink}%`]
      : [t('crop'), '-colorspace', 'HSL', '-channel', 'G', '-separate', '+channel', '-threshold', `${s.sat}%`];
    magick(seed, '-morphology', 'Open', 'Disk:1.5', '-morphology', 'Close', `Disk:${s.close}`,
      // fill enclosed holes: flood the outside from a 1 px border, then everything not outside is figure
      '-bordercolor', 'black', '-border', '1', '-fill', 'red', '-draw', 'color 0,0 floodfill',
      '-fill', 'white', '+opaque', 'red', '-fill', 'black', '-opaque', 'red', '-shave', '1x1',
      '-morphology', 'Open', `Disk:${s.open}`,
      '-define', `connected-components:area-threshold=${s.minArea}`, '-define', 'connected-components:mean-color=true',
      '-connected-components', '8',
      '-morphology', 'Dilate', `Disk:${s.dilate}`, '-blur', `0x${s.feather}`, t('sil'));
    masks.push(t('sil'));
  }
  if (sprite.mask) {
    // the figure's outline, drawn by eye on the scan, for a figure on sea hatched in its own ink
    const pts = sprite.mask.map(([mx, my]) => `${mx - x0},${my - y0}`).join(' ');
    magick('-size', `${cw0}x${ch0}`, 'xc:black', '-fill', 'white', '-draw', `polygon ${pts}`, '-blur', `0x${sprite.maskFeather ?? MASK_FEATHER}`, turned, t('mask'));
    masks.push(t('mask'));
  }
  if (sprite.circle) {
    const [cx, cy, r] = sprite.circle;
    magick('-size', `${w}x${h}`, 'xc:black', '-fill', 'white', '-draw', `circle ${cx},${cy} ${cx + r},${cy}`, '-blur', `0x${sprite.circleFeather ?? 2}`, t('circle'));
    masks.push(t('circle'));
  }
  if (sprite.erase) {
    const draws = sprite.erase.flatMap(([ex0, ey0, ex1, ey1]) =>
      ['-draw', `rectangle ${ex0 - x0},${ey0 - y0} ${ex1 - x0},${ey1 - y0}`]);
    // erase boxes are in scan coordinates, so the mask turns with the crop
    const deskew = sprite.rotate ? ['-virtual-pixel', 'Edge', '-distort', 'SRT', String(sprite.rotate)] : [];
    magick('-size', `${cw0}x${ch0}`, 'xc:white', '-fill', 'black', draws, deskew, '-blur', '0x3', turned, t('erase'));
    masks.push(t('erase'));
  }

  // fade the last few px at the crop edge so no sprite shows a cut line. A patch's edge is that fade, so it is held to
  // EDGE_PX once drawn; a rose's circle is its edge, and an ink key's paper is clear, so those keep the scan-scale fade
  const fig = sprite.figure && turn ? turnBox(sprite.figure, sprite.crop, turn) : sprite.figure;
  const scanPerPx = (fig ? fig[2] - fig[0] : w) / sprite.sizePx;
  const edged = (sprite.key ?? key) === 'patch' && !sprite.circle;
  const f = edged ? Math.max(EDGE_FEATHER, Math.round(EDGE_PX * scanPerPx)) : EDGE_FEATHER;
  const edge = (n, px) => magick('-size', `${w - 2 * px}x${h - 2 * px}`, 'xc:white', '-bordercolor', 'black', '-border', String(px), '-blur', `0x${px / 2}`, t(n));
  edge('edge', f);

  // the patch key starts from the whole crop and lets the masks cut the figure's outline
  const cut = (edgeMask, out) => {
    let a = t('ink');
    if ((sprite.key ?? key) === 'patch') { magick('-size', `${w}x${h}`, 'xc:white', t('all')); a = t('all'); }
    for (const m of [...masks, edgeMask]) {
      magick(a, m, '-compose', 'multiply', '-composite', t(out));
      a = t(out);
    }
    return a;
  };
  const alpha = cut(t('edge'), 'alpha');
  // the trim is read with the scan-scale fade, so a wider fade changes how the edge looks, not the sprite's size or anchor
  const trimmed = f === EDGE_FEATHER ? alpha : (edge('edge0', EDGE_FEATHER), cut(t('edge0'), 'alpha0'));

  if (keep && sprite.id.startsWith(keepPrefix)) magick(alpha, '-strip', '-define', 'png:exclude-chunk=all', join(keep, `${sprite.id}.key.png`));

  // Trim box on the alpha, recorded so the manifest crop is the final sprite's footprint in the scan.
  const trim = turn ? `${w}x${h}+0+0` : magick(trimmed, '-fuzz', '3%', '-format', '%@', 'info:'); // a turned crop is kept whole
  const m = /^(\d+)x(\d+)\+(\d+)\+(\d+)$/.exec(trim);
  const [tw, th, tx, ty] = m.slice(1).map(Number);
  const file = `${sprite.id}.webp`;
  // Source colour: divide out the paper (the mean of the crop where there is no ink), so the
  // scan's paper reads as white under `multiply` and only the inks and washes carry tone.
  let rgb = ['-size', `${w}x${h}`, 'xc:black'];
  if (colour === 'source') {
    const paper = sprite.paper ?? magick(t('crop'), '(', trimmed, '-negate', '-threshold', '96%', ')', '-alpha', 'off',
      '-compose', 'CopyOpacity', '-composite', '-scale', '1x1!', '-alpha', 'off', '-format', '%[pixel:p{0,0}]', 'info:');
    magick(t('crop'), '(', '-size', `${w}x${h}`, `xc:${paper}`, ')', '-compose', 'DivideDst', '-composite', t('rgb'));
    rgb = [t('rgb')];
  }
  // Keyed at full size, then shrunk with Lanczos to MAX_SCALE x sizePx across when wider (the
  // renderer draws a sprite sizePx wide), so line work stays crisp and no scan-sized PNG is kept.
  // `figure` is the box round the subject alone, for a sprite whose crop holds water or ground round it: the
  // figure keeps its sizePx and its anchor, so the extra surroundings do not shrink it on the map.
  // a turned sprite's figure box, given in the scan's pixels, is taken into the turned crop's (its origin the crop's corner): `fig` above
  const sizePx = fig ? Math.round(sprite.sizePx * tw / (fig[2] - fig[0])) : sprite.sizePx;
  const most = MAX_SCALE * sizePx;
  const shrink = tw > most ? ['-filter', 'Lanczos', '-resize', `${most}x`] : [];
  magick(rgb, alpha, '-alpha', 'off', '-compose', 'CopyOpacity', '-composite',
    '-crop', `${tw}x${th}+${tx}+${ty}`, '+repage', shrink, '-strip', t('sprite'));
  magick(t('sprite'), WEBP, join(outDir, file));

  if (keep && sprite.id.startsWith(keepPrefix)) {
    // multiplied onto parchment, as the renderer draws it, so the kept `.cut.png` shows the true colours
    magick(join(outDir, file), '(', '+clone', '-alpha', 'off', '-fill', PARCHMENT, '-colorize', '100', ')', '+swap', '-compose', 'Multiply', '-composite',
      '-strip', '-define', 'png:exclude-chunk=all', join(keep, `${sprite.id}.cut.png`));
  }

  const entry = {
    id: sprite.id, kind: sprite.kind, style: sprite.style, file,
    anchor: fig ? figureAnchor(sprite, fig, turn ? 0 : x0 + tx, turn ? 0 : y0 + ty, tw, th) : [0.5, sprite.kind === 'monster' || sprite.kind === 'ship' ? 0.75 : 0.5],
    sizePx, bands: [0, 1],
    source: { url: scan.url, page: scan.page, crop: turn ? [x0, y0, x1, y1] : [x0 + tx, y0 + ty, x0 + tx + tw, y0 + ty + th] },
  };
  if (turn) entry.source.turn = turn;
  if (sprite.minClearancePx) entry.minClearancePx = sprite.minClearancePx;
  if (sprite.weight) entry.weight = sprite.weight;
  if (sprite.only) entry.only = sprite.only; // town names this sprite is drawn for alone
  if (sprite.heading) entry.heading = sprite.heading;
  if (sprite.heightPx) entry.heightPx = sprite.heightPx;
  else if (sprite.kind === 'town') entry.heightPx = fig ? Math.round(sprite.sizePx * th / (fig[3] - fig[1])) : sprite.sizePx; // a town stands at sizePx, flag to foot
  if (sprite.panel) {
    const [px0, py0, px1, py1] = sprite.panel;
    // panel in sprite-local fractions, for lettering
    entry.panel = [(px0 - x0 - tx) / tw, (py0 - y0 - ty) / th, (px1 - x0 - tx) / tw, (py1 - y0 - ty) / th]
      .map((v) => Math.round(Math.min(1, Math.max(0, v)) * 1000) / 1000);
  }
  return entry;
}

const ASSETS_HEAD = `# Assets

Generated by \`npm run packs\` from \`scripts/sources.json\`; edit the manifest, not this file. Downloaded into \`downloads/\` (not committed) and checked against the sha256 below. Crop boxes per sprite are in each \`packs/*/pack.json\`.

| File | URL | sha256 | Rights |
|---|---|---|---|
`;

function writeAssets() {
  const rows = MANIFEST.sources.map((s) => {
    const file = `\`${s.file}\`${s.note ? ` ${s.note}` : ''}`;
    return `| ${file} | ${s.url}${s.page ? ` — page ${s.page}` : ''} | \`${s.sha256}\` | ${s.rights} |`;
  });
  writeFileSync(join(ROOT, 'ASSETS.md'), `${ASSETS_HEAD}${rows.join('\n')}\n\n${MANIFEST.footer.join('\n\n')}\n`);
}

const tmp = mkdtempSync(join(tmpdir(), 'packs-'));
try {
  const packs = only ? PACKS.filter((p) => p.name === only) : PACKS;
  if (!packs.length) throw new Error(`--only ${only}: no such pack (${PACKS.map((p) => p.name).join(', ')})`);
  const used = new Set(packs.flatMap((p) => p.sprites.map((s) => s.scan)));
  for (const id of used) await fetchSource(SOURCES[id]);
  for (const pack of packs) {
    const outDir = join(ROOT, 'packs', pack.name);
    mkdirSync(outDir, { recursive: true });
    const colour = pack.colour ?? 'source';
    const sprites = pack.sprites.map((s) => buildSprite(s, colour, pack.key ?? 'patch', outDir, tmp));
    const manifest = { name: pack.name, title: pack.title, licence: pack.licence, colour, ink: pack.ink, sprites };
    // keep short numeric arrays (anchor, crop, panel) on one line
    const json = JSON.stringify(manifest, null, 2).replace(/\[\s+([-\d.,\s]+?)\s+\]/g, (_, xs) => `[${xs.split(/,\s*/).join(', ')}]`);
    writeFileSync(join(outDir, 'pack.json'), json + '\n');
    console.log(`${pack.name}: ${sprites.map((s) => s.id).join(', ')}`);
  }
  if (!only) writeAssets();
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
