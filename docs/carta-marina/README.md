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

The six Carta Marina sprites of the `scanned` pack are cut as patches: the figure with the sea and swell and
ripples round it, the paper divided out so the renderer's multiply sinks it into the parchment. The paper divided
out is the plate's own (a bright land patch, `#ded2af`), not the mean of the crop's surroundings: a crop of open
sea holds no paper, and dividing the sea out would take its wash with it.

The plate's sea is hatched from coast to coast, so a crop of it has no bare paper at its rim and shows as a pasted
rectangle however light the water. Each patch therefore ends in a wide fade (`maskFeather`, 8 to 12 scan px) along an
uneven outline (`mask`) drawn in the open water between the figure and its neighbours, and its crop box is wide enough
for the fade to fall outside the figure. Lettering on the water is closed away (`clean`), which leaves the sea's wash
where a hole would show the parchment.

Rebuild everything here (the other sprites in the pack rebuild byte-identical) with:

    node scripts/build-packs.mjs --only scanned --keep docs/carta-marina

`steps.png` is a row per sprite: the raw crop, the key (white where the sprite is opaque), the cut multiplied onto
parchment at 1:1, and the raw and the cut at the width the map draws them. `<id>.raw.png`, `<id>.key.png` and
`<id>.cut.png` are the three images behind it. The map sizes a monster or ship by its inked box, hatched water
included (`normalized`, `scripts/scene.mjs`), so more water draws the figure a little smaller.

The crop of each sprite is `source.crop` in its `pack.json`. In the raw, absent from the sprite:

| sprite | absent | why |
|---|---|---|
| all six, and the six below | the water past the outline | the fade: a straight edge of hatching reads as a pasted rectangle |
| serpent-a | the ship, the boat, the whirlpool, the islands and coast at the right and the foot | neighbours and land |
| serpent-a | "GOTHI", "5OOPEDVM", a "D", "HECEST HORRENDA CARIBDIS" | lettering |
| whale-b | the wreck above, the heads either side, the coast at the lower right | neighbours and land |
| whale-b | a "B", the end of "CETE" | lettering |
| pistrix-c | the ship at the right, the beast at the foot | neighbours |
| pistrix-c | "PISTR & SIVE PHISET", an "O", a "K", "NORVEGI" | lettering |
| cete-e | the fish below, the whale's tail above, the ship at the right | neighbours |
| cete-e | a "C", "CETE", "DANI" | lettering |
| ship-a | the compass rose at the top right, the beast it is moored to and the far end of its cable | neighbours |
| ship-a | two "L"s, "ANGLI" | lettering |
| ship-b | the islet "ROST", the coast, the galley above, the whirlpool below | land and neighbours |
| ship-b | "QVEDEFIORD", "LANGANES", "GALLEA PEREGRINA" | lettering |

The tiny boat under ship-b's hull stays: it is part of its water.

![Each golden the soft edges change, before at the left](goldens-soft-edges.jpg)

## The figures off Norway and in the Baltic

![Each figure's raw crop, key and cut, then the raw and the cut at the width the map draws them](steps-norway-baltic.png)

Six more figures the Carta Marina sheet draws ([docs/atlas/ornaments.md](../atlas/ornaments.md#carta-marina-1539)), cut as the six
above are, fade and all (`maskFeather` 6 to 11; the worm lies close along the coast, so its fade is the narrowest).
`steps-norway-baltic.png` has the columns of `steps.png`. Where a fade runs over the joint between two printed sheets
(the Ziphius, the spotted serpent, the "Navis Svetica"), the joint shows faintly in the water, as it does on the chart.

| sprite | figure | crop, scan px | drawn at |
|---|---|---|---|
| `ziphius` | the Ziphius, and the spotted beast biting its flank | (1252, 1461)-(1705, 1851) | 3.4°W 62.7°N, by the Faroes |
| `serpent-spotted` | the red-spotted serpent with a lobster in its jaws | (1643, 1217)-(1925, 1653) | 5.8°E 64.2°N, off Trondheim |
| `vermis` | the worm of "Vermis 40 pe lo", a crab on its back | (1694, 2119)-(1952, 2387) | 5.1°E 60.1°N, off Bergen |
| `ship-svetica` | the "Navis Svetica", firing | (3126, 2540)-(3374, 2878) | 19.5°E 58.8°N, off Stockholm |
| `ship-gotland` | the ship east of Gotland, seen from its end | (3186, 3016)-(3343, 3189) | 20.1°E 57.0°N |
| `ship-oland` | the ship south of Öland | (2896, 3175)-(3090, 3326) | 17.4°E 56.0°N |

The beast on the Ziphius's flank and the crab on the worm's back stay: each overlaps its figure in the drawing, and cutting
it out would cut the figure too. In the raw, absent from the sprite:

| sprite | absent | why |
|---|---|---|
| ziphius | the whale's tail at the top left, the serpent's tail and the ring at the edges | neighbours |
| ziphius | "ZIPHIVS", a "D", an "E" | lettering |
| serpent-spotted | the islet "FOSE" and the coast at the right | land |
| serpent-spotted | "D KANVTVS ALSON", an "E" | lettering |
| vermis | the coast of Norway and the islet under the tail | land |
| vermis | "VERMIS 40 PE LO", an "M" | lettering |
| ship-svetica | the islands at the left, the islet and coast at the top right | land |
| ship-svetica | "NAVIS SVETICA", "ALANDIA", an "L" | lettering |
| ship-gotland | the coast of Curland, bottom right | land |
| ship-gotland | an "H" | lettering |
| ship-oland | the coast at the foot and the top left | land |
| ship-oland | "MARE GOTICVM", "VDDE", "VTLEGIA" | lettering |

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
