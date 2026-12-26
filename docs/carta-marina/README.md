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
| all six | the water past the outline | the fade: a straight edge of hatching reads as a pasted rectangle |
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

Still cut by ink, to follow: the Aguiar roses, cartouche, palms, scale, Aguiar towns, Paré monsters and
Master W ships (`docs/towns-aguiar` for the towns).
