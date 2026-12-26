# Carta Marina comparisons

Sheets that set the scan of Olaus Magnus's Carta Marina (1539) beside what the chart draws in
code, so a review can judge the likeness. The scan is
[Carta_Marina.jpeg](https://upload.wikimedia.org/wikipedia/commons/e/ea/Carta_Marina.jpeg)
(5016 x 3715, public domain, sha256 `1fd3debb10d5f96ca117b0747c99dba8f17b9bc8d7543da68b03b19a1a7a0571`); crop boxes are in its px, as (x0,y0)-(x1,y1).

## buildings.png

Each row is a crop of the scan beside the buildings of `scripts/buildings.mjs`, both magnified 2x,
and under each building the same glyph at map size (18 px, the height a lesser place stands at
from zoom 9). The last strip is the chart itself: Genoa, a lesser place, at zoom 10 (8.7 E 44.3 N).

| Row | Scan crop | Drawn |
| --- | --- | --- |
| 1 | Svecia, (2860,2040)-(3080,2180): houses at Mo, Noral, Soderala | `house`, `church` |
| 2 | Vplandia, (2760,2460)-(3000,2600): churches, Arosia, round towers | `church`, `castle`, `round-tower` |
| 3 | Lappia, (3080,960)-(3320,1100): tents at Bircarli | `tent`, `house` |

## trees.png

Each row is a crop of the scan beside the trees of `scripts/trees.mjs`, both magnified 3x; the
last strip is the chart itself at map size (`trees=marina`, 15.5 E 59.5 N, zoom 9).

| Row | Scan crop | Drawn |
| --- | --- | --- |
| 1 | Svecia, (2850,2185)-(2950,2235): a row and a clump | `marina`: rows and a forest clump |
| 2 | Lappia, (2950,1085)-(3050,1135): a row of oval crowns | `marina`: ovals and conifers |
| 3 | Svecia, (2790,2160)-(2890,2210): Orsa's rows | `ink` |

## Hills and mountains

![Scan crops beside the drawn relief](relief.png)

`relief.png` sets two crops of the scan, shown at half size, beside the relief `scripts/relief.mjs`
draws, at map size (one map pixel to one sheet pixel), in both styles, `marina` and `engraved`:

| Row | Scan crop, scan px (x0,y0)-(x1,y1) | Drawn view, zoom/lat/lon | Map crop, px (x, y, w, h) |
| --- | --- | --- | --- |
| The Scandian spine | (2200,1500)-(3000,2100) | 5/63/13 | 520, 480, 400, 300 |
| Norvegia, the lesser hills | (1850,1950)-(2650,2550) | 10/61/9 | 420, 330, 400, 300 |

The drawn views are rendered with the continents and Latin regions on and rivers and lakes in the Carta Marina style.

## Monster and ship sprites as patches (#111)

The six Carta Marina sprites of the `scanned` pack are cut as patches: the whole crop, sea and swell
and ripples with it, its edge feathered, the paper divided out so the renderer's multiply sinks it
into the parchment. The paper divided out is the plate's own (a bright land patch, `#ded2af`), not the
mean of the crop's surroundings: a crop of open sea holds no paper, and dividing the sea out would take its
wash with it. They were cut by ink coverage, which dropped the sea round each figure. Every
crop box now reaches well below the figure so the bottom edge keeps the most water.

Rebuild everything here (the other sprites in the pack are untouched and rebuild byte-identical) with:

    node scripts/build-packs.mjs --only scanned --keep docs/carta-marina

`steps.png` is a row per sprite: the raw crop, the key (white where the sprite is opaque), the cut
multiplied onto parchment at 1:1, and the cut at the width the map draws it. `<id>.raw.png`,
`<id>.key.png` and `<id>.cut.png` are the three images behind it. The monster or ship keeps the size
and anchor it had; the extra water is drawn round it (`figure` in the build script is the old tight box).

The crop of each sprite is `source.crop` in its `pack.json`. In the raw, absent from the sprite:

| sprite | absent | why |
|---|---|---|
| serpent-a | the ship and boat at the top right | neighbouring figures; the cut fades into the sea |
| serpent-a | "GOTHI", "SOOPEDVM", a "D" | lettering |
| serpent-a | the coast corner at the foot | land |
| whale-b | the coast house, bottom right | a neighbour |
| pistrix-c | two letters of "STR&SIVE", left edge | lettering |
| cete-e | a "C" and the end of "CETE" | lettering |
| ship-a | an "L" by the foremast, "ANGLI" under the hull | lettering |
| ship-b | the islet "HUST" at the foot | land |
| ship-b | the end of "QUEDEFIORD", and "NA" | lettering |

The tiny boat under ship-b's hull stays: it is part of its water.

## The figures off Norway and in the Baltic

![Each figure's raw crop beside the sprite multiplied onto parchment, at twice the width the map draws it and at that width](steps-norway-baltic.png)

Six more figures the Carta Marina sheet draws ([docs/atlas/ornaments.md](../atlas/ornaments.md#carta-marina-1539)), cut as the six
above are. `steps-norway-baltic.png` is a row per sprite: the raw crop and the sprite multiplied onto parchment, at twice
the width the map draws it, then both at that width. Lettering is closed over with the sea's own wash (`clean` in the build
script), which takes the few water lines behind the letters with it and leaves the water whole.

| sprite | figure | crop, scan px | drawn at |
|---|---|---|---|
| `ziphius` | the Ziphius, and the spotted beast biting its flank | (1262, 1478)-(1677, 1836) | 4.5°W 62.5°N, by the Faroes |
| `serpent-spotted` | the red-spotted serpent with a lobster in its jaws | (1660, 1240)-(1925, 1658) | 5.8°E 64.2°N, off Trondheim |
| `vermis` | the worm of "Vermis 40 pe lo", a crab on its back | (1674, 2104)-(1946, 2386) | 5.1°E 60.1°N, off Bergen |
| `ship-svetica` | the "Navis Svetica", firing | (3140, 2550)-(3347, 2862) | 19.5°E 58.8°N, off Stockholm |
| `ship-gotland` | the ship east of Gotland, seen from its end | (3200, 3030)-(3336, 3190) | 20.1°E 57.0°N |
| `ship-oland` | the ship south of Öland | (2893, 3181)-(3085, 3322) | 17.4°E 56.0°N |

The beast on the Ziphius's flank and the crab on the worm's back stay: each overlaps its figure in the drawing, and cutting
it out would cut the figure too. In the raw, absent from the sprite:

| sprite | absent | why |
|---|---|---|
| ziphius | the whale's tail at the top left | a neighbour |
| ziphius | "ZIPHIVS", a "D", an "E" | lettering |
| serpent-spotted | the islet "FOSE" at the right | land |
| serpent-spotted | "D KANVTVS ALSON", an "E" | lettering |
| vermis | the coast of Norway and the islet under the tail | land |
| vermis | "VERMIS 40 PE LO", an "M" | lettering |
| ship-svetica | the islands at the left, the islet and coast at the top right | land |
| ship-svetica | "NAVIS SVETICA", "ALAN", an "L" | lettering |
| ship-gotland | the coast of Curland, bottom right | land |
| ship-oland | the ends of "VDDE" and "VTLEGIA", left edge | lettering |

![The Carta Marina sheet off Norway and in the Baltic, zoom 5.2: before above, after below](window-z5.jpg)

`window-z5.jpg` is the sheet under the overlap rule `smallest` (`#map=5.2/60.4/8&overlap=smallest`). The figures off Norway
stand where the Norway fit puts them; Bergen's town and name give way to the worm.

![The same sheet as the default overlap rule draws it, zoom 3.7: before above, after below](window-z3.7.jpg)

`window-z3.7.jpg` is the default view of the sheet (`#map=3.7/62/10`). It has room for six beasts there, so it draws the
Ziphius and the spotted serpent and leaves out the worm and the ships. Four of the chart's beasts lie so close together off
Norway that they overlap at this zoom.

![Each golden that changes, before at the left](goldens-norway-baltic.jpg)

`goldens-norway-baltic.jpg` is each golden that changes: the new sprites join the default ones, so the seeded beasts and
ships are drawn from a larger pool.

Still cut by ink, to follow: the Aguiar roses, cartouche, palms, scale, Aguiar towns, Paré monsters and
Master W ships (`docs/towns-aguiar` for the towns).
