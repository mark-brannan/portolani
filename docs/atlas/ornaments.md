# The curated charts' own figures

A curated sheet whose chart has been read draws that chart's own roses, beasts and ships, each where the
chart puts it, in place of the seeded ones ([#146](https://github.com/mark-brannan/portolani/issues/146)),
unless the reader turns historical accuracy off. A chart read and found to draw none at sea is `bare`: its sheet
keeps the seeded figures, and their tiles say they are lent. A chart with beasts or ships listed but no rose keeps the
roses of the lines it draws. The figures live in `CURATED` in `scripts/atlas.mjs` as `{ kind, sprite, lon, lat }`.
A figure is drawn on its sheet's own ground: inside the sheet's extent and out of a smaller sheet's shadow (the frame
rule in [README.md](README.md)); a beast or a ship that its fit puts on land is left out.

A figure with no cropped sprite takes a **stand-in**: a sprite of the same kind in the sheet's style
(the Carta Marina's crops for the Carta Marina), chosen by the figure's place in its chart's list, so it
keeps its stand-in from any view. Where the style has none of that kind (the Carta Marina's roses) the stand-in
is one of the page's chosen roses or ships.

## Carte Pisane, Vesconte 1311

None. The Pisane and Dulcert draw hubs only (Dulcert's flags, kings and towns stand on land); no rose of
Vesconte's is known. Each is marked `bare`: its sheet keeps the seeded roses, beasts and ships, lent from later
charts, and says so where they are clicked (the hub's tile, a ship's or monster's), so the page is never plainer for
the reading (decisions.md, 2026-11-25). The Pisane and Dulcert
were read off their own scans in `packs/overlays` on 2026-11-16, by eye at a quarter size and in quadrants: their
seas hold hubs, rhumbs, flags and lettering. The 1311 chart has no scan ([centres.md](centres.md)); the overlay read
is the 1313 atlas's Tyrrhenian leaf, whose sea is bare and whose corner disc is quartered heraldry, no rose.
So Vesconte's sheet is also marked `unscanned`, and its tiles say that none is known, not that he drew none. The tiles' line that no chart before the Catalan Atlas of 1375
is known to carry a compass rose follows Wikipedia, [Catalan Atlas](https://en.wikipedia.org/wiki/Catalan_Atlas): "the
first compass rose known to have been used on such a chart" (read 2026-12-25).
[Each scan beside an empty-set render, kept as the reading's record](figure-sets-2026-11-16/).

## Angelino Dulcert, 1339

Dulcert's chart draws hubs, not roses, and no figure at sea. Its figures stand on land: kings, banners over cities,
towns, beasts, and mountain ranges painted in colour, with the Red Sea painted red.

### Figures on land

Read off the Commons scan at full size (16368 x 12176, `dulcert-1339.jpg` in scripts/sources.json) on 2026-12-09,
by eye on gridded crops at quarter size and full size; a figure's scan px is the middle of its box, about ±50 px, and
its lon, lat is where the sheet's fit (the similarity in `scripts/build-overlays.mjs`, 0.0042 °/px, turned 10.0°) puts
that. The sheet's extent is 25°W to 44°E, 18°N to 60°N. The figures cut are patches in
[docs/dulcert-1339](../dulcert-1339/README.md). Islands, lakes and rivers are geography, not figures, and are left out.

| | figure | scan px | lon, lat | sprite | on the map |
|---|---|---|---|---|---|
| F1 | the mountains walling Norway, the kingdom's black lion within | 3730, 1140 | 2.5, 55.5 | `dulcert-norway` | drawn (the lion and the range nearest it) |
| F2 | the gilt ring of mountains round Bohemia, Prague within | 6855, 2548 | 14.4, 50.6 | `dulcert-bohemia` | drawn |
| F3 | the Alps, a brown range forked like a Y | 5450, 4200 | 7.3, 46.8 | none | lettering of the Lombard towns runs between its arms; not cut |
| F4 | a brown range north of the Black Sea | 11750, 1420 | 35.4, 51.3 | none | not cut |
| F5 | a long brown range by the Caspian | 14300, 3600 | 44.4, 44.0 | none | off the sheet: east of its 44°E edge; not listed |
| F6 | the gilt outline of Ararat, Noah's ark on it ("archa de Noe") | 14750, 5000 | 45.2, 39.4 | none | off the sheet: east of its 44°E edge; not listed |
| F7 | a brown range in the Levant | 13450, 7450 | 38.1, 32.0 | none | not cut |
| F8 | the gilt mountains of Barca ("mons de barca") | 9930, 8602 | 22.6, 30.1 | none | not cut |
| F9 | a black roundel with a white bird, by Alexandria | 11800, 8620 | 30.4, 28.9 | none | not cut: about 200 px |
| F10 | the Atlas range, painted blue, from the Atlantic to its fork by Barca ("mos athlans") | 6200, 9200 | 6.8, 30.3 | none | not cut: 8,800 px long, a band across the sheet |
| F11 | Sijilmasa, a town in a round wall | 3420, 9530 | -5.0, 30.9 | none | not cut |
| F12 | the Red Sea, painted red, its mouth dark | 13000, 9900 | 34.4, 23.3 | `dulcert-red-sea` | drawn |
| F13 | the king of Mali, Rex Melly, enthroned with sceptre | 5520, 11095 | 2.6, 23.8 | `dulcert-musa` | drawn |
| F14 | a man leading a camel, by Organa | 7570, 10152 | 11.7, 26.0 | `dulcert-camel` | drawn |
| F15 | a man with a bird, in ink, uncoloured | 7050, 11250 | 8.8, 22.2 | none | not cut |
| F16 | a palm | 6200, 10150 | 6.1, 26.9 | none | not cut |
| F17 | the elephant with a castle on its back, by "hic sunt elefantes" | 11782, 10050 | 29.2, 23.6 | `dulcert-elephant` | drawn |
| F18 | the crescent banner of Nubia over its city | 9899, 10765 | 20.9, 22.1 | `dulcert-nubia` | drawn |
| F19 | the queen of Sheba, Regina Sabba, enthroned in a domed frame | 15145, 9985 | 43.2, 21.5 | `dulcert-sheba` | drawn |
| F20 | a gilt figure in a tent, by the east edge, faded and torn | 15650, 2000 | 51.2, 47.9 | none | off the sheet: east of its 44°E edge; not listed |
| F21 | the banner of Portugal, five blue shields, by "Portogallo" | 2482, 6770 | -6.8, 40.7 | `dulcert-portugal` | drawn |
| F22 | the banner of Castile and León, quartered | 2845, 7205 | -5.6, 39.1 | `dulcert-castile` | drawn |
| F23 | the banner of Aragon, red pales on faded gold, by Valencia | 3722, 6578 | -1.6, 40.6 | `dulcert-aragon` | drawn |
| F24 | Granada, its town and banner under the arc of the Sierra Nevada | 3245, 7342 | -4.1, 38.5 | `dulcert-granada` | drawn |
| F25 | the banner of Genoa, a red cross, by "Ianua" | 6138, 4668 | 9.8, 45.1 | `dulcert-genoa` | drawn |
| F26 | the lily of Florence, by "Florenza" | 6652, 4698 | 12.0, 44.7 | `dulcert-florence` | drawn |
| F27 | the banner of Naples, Anjou's lilies under a red label | 7306, 5570 | 14.0, 41.8 | `dulcert-naples` | drawn |
| F28 | the banner of Tunis, red with a white crescent | 6372, 7945 | 8.4, 34.6 | `dulcert-tunis` | drawn |

Banners over cities stand all over the sheet, some forty, each 150 to 300 px; eight are read above (F21 to F28), the
rest not one by one. Walled towns drawn as towers, and black hills, stand across Africa; none is cut. The names of
Aragon and Tunis for their banners are read from where they stand and from their arms, not from lettering on them.

The fit is laid by coasts from Finisterre to Jaffa, so the African interior, which the chart draws squeezed under
the Atlas, lands far north of the real places: Mali at 24°N. The sheet's extent reaches south to 18°N and east to 44°E to take
the kings and beasts in where the fit lays them.

## Catalan Atlas, sheet 5

| | figure | lon, lat | sprite | note |
|---|---|---|---|---|
| R1 | the rose | -20.2, 43.5 | `rose-catalan` | from centres.md, through the sheet 5 fit |
| S1 | ship at the foot, off Cape Bojador | -15.5, 26.1 | stand-in | placed by the cape, not read in pixels; no crop yet, so it stands in a Catalan ship (the junk, S5) |

The figures of sheets 6 to 12 are read below ([Figures, sheets 6 to 12](#figures-sheets-6-to-12)).

### Landmarks, sheet 5

Read off the Commons scan at full size (6454 x 15862, `Catalan_Atlas_BNF,_sheet_5.jpg` in scripts/sources.json)
on 2026-10-21, by eye, about ±40 px; each placed by its own lettering on the chart (Lumenegh by the Shannon,
Lixbona on the Tagus, Mogador, caua de guer, caua de Non, insula de legname, the Canaries by name). The sheet
is north up and takes one similarity, fitted by least squares from scan pixels to longitude and Mercator
latitude, as the Carta Marina's are:

| fit | landmarks | scale | turn | residual, RMS | worst |
|---|---|---|---|---|---|
| sheet 5 | L1 to L19 | 0.00331 °/px | 0° | 127 km | El Hierro, 284 km |

The chart strings the Canaries out west to east, about half again their true span, and sets Ireland a little
south and west, so those are the worst rows. The scan's corners land at 27.0°W to 5.6°W, 21.8°N to 59.7°N.

| | landmark | scan px | lon, lat | fit puts it at | off by |
|---|---|---|---|---|---|
| L1 | Shannon mouth | 4975, 4710 | -9.75, 52.58 | -10.5, 50.9 | 199 km |
| L2 | Cape Finisterre | 5425, 8290 | -9.27, 42.88 | -9.1, 42.8 | 21 km |
| L3 | Douro mouth, Porto | 5650, 9030 | -8.67, 41.14 | -8.3, 41.0 | 37 km |
| L4 | Mondego mouth | 5480, 9200 | -8.87, 40.15 | -8.9, 40.5 | 42 km |
| L5 | Tagus mouth, Lisbon | 5435, 9695 | -9.30, 38.68 | -9.0, 39.3 | 71 km |
| L6 | Cape Cantin | 5440, 12000 | -9.27, 32.55 | -9.0, 33.1 | 69 km |
| L7 | Mogador island | 5390, 12280 | -9.78, 31.50 | -9.2, 32.4 | 111 km |
| L8 | Cape Ghir | 5420, 12650 | -9.89, 30.63 | -9.1, 31.3 | 109 km |
| L9 | Cape Nun | 5200, 13190 | -11.08, 28.75 | -9.8, 29.8 | 169 km |
| L10 | Porto Santo | 3420, 11790 | -16.34, 33.07 | -15.7, 33.7 | 94 km |
| L11 | Madeira | 3210, 12000 | -16.95, 32.75 | -16.4, 33.1 | 68 km |
| L12 | Desertas | 3500, 12290 | -16.52, 32.50 | -15.4, 32.3 | 105 km |
| L13 | Selvagens | 3800, 12850 | -15.87, 30.14 | -14.4, 30.7 | 154 km |
| L14 | Lanzarote | 4080, 13450 | -13.63, 29.05 | -13.5, 29.0 | 12 km |
| L15 | Fuerteventura | 3850, 13820 | -14.02, 28.40 | -14.3, 28.0 | 55 km |
| L16 | Gran Canaria | 3200, 14020 | -15.60, 27.96 | -16.4, 27.4 | 104 km |
| L17 | Tenerife | 2750, 13900 | -16.60, 28.27 | -17.9, 27.7 | 142 km |
| L18 | La Gomera | 2390, 13990 | -17.23, 28.10 | -19.1, 27.5 | 197 km |
| L19 | El Hierro | 1900, 14180 | -18.00, 27.75 | -20.7, 26.9 | 284 km |

Left out of the fit: "Illa de Stillanda", Iceland, drawn east of Ireland at 5600, 1700, which the fit puts at
8.5°W 56.7°N, 1059 km from where it lies; Hy-Brasil, the round island west of Ireland, and the other islands
of legend; and the islands between Galicia and Madeira (insule de corvi marini, insula de brazi), which may be
the Azores but are too far from them to read as any one. The rose at 2000, 7950 lands at 20.4°W 43.6°N by this
fit, within centres.md's ±1° of R1.

The scan is cut into vertical strips and each strip drawn by its own fit, under the lattice and every ornament; how, with pictures: [docs/overlay/README.md](../overlay/README.md#warped-pieces).

## Catalan Atlas, sheets 6 to 12

The other seven map pages, read off the Commons scans at full size (`Catalan_Atlas_BNF,_sheet_N.jpg` in
scripts/sources.json) on 2026-10-29, by eye on gridded crops at a quarter to a fifth of full size, about ±100
px; each placed by its own lettering or, for an island, by its gilt shape. Scan px are the page's own; the build
adds the page's offset in the open atlas (`catalanPieces` in scripts/build-overlays.mjs). Sheets 6 to 8 are the
portolan part and take a similarity each, turn and all, as sheet 5 does; sheets 9 to 12, the mappa mundi east
of the Caspian, are laid level at the scale of the atlas as a whole, each centred through its own few places.
Sheet 10 (Central Asia, the Magi and the caravan to Cathay) has no place read: its lettering is upside down and
worn, so it is centred through the places of sheets 9 and 11.

| page | shows | landmarks | scale | turn | residual, RMS | worst |
|---|---|---|---|---|---|---|
| sheet 5 | Atlantic | L1 to L19 | 0.00331 °/px | 0° | 127 km | El Hierro, 284 km |
| sheet 6 | Mali | L1 to L9 | 0.00354 °/px | -12° | 130 km | Strait of Gibraltar, 217 km |
| sheet 7 | Italy | L1 to L7 | 0.00303 °/px | -8° | 72 km | Gulf of Sidra, its deepest point, 142 km |
| sheet 8 | Black Sea | L1 to L9 | 0.00260 °/px | -12° | 114 km | Gulf of Iskenderun, Ayas, 201 km |
| sheet 9 | Persia | L1 to L6 | 0.00312 °/px | 0° | 341 km | Shiraz, ciutat de Siras, 576 km |
| sheet 10 | Central Asia | none: centred through sheets 9 and 11 | 0.00312 °/px | 0° | | |
| sheet 11 | India | L1 to L3 | 0.00312 °/px | 0° | 605 km | Kollam, colombo, 862 km |
| sheet 12 | Cathay | L1 to L5 | 0.00312 °/px | 0° | 545 km | Hangzhou, ciutat de Cansay, 796 km |

### Figures, sheets 6 to 12

Read off the same scans at full size on 2026-11-02, by eye on gridded crops at half size or more; a figure's scan px
is the middle of its box, about ±50 px, and its lon, lat is where its page's fit (the table above) puts that, as for a
landmark. The figures are cut as patches in [docs/catalan-figures](../catalan-figures/README.md).

Sheets 6 to 8, the portolan part, draw no figure at sea: their seas hold banners, islands and lettering, and their
hubs are rhumb centres, not roses, as on Dulcert's chart. Their kings, the camel rider of the Sahara and the elephant of
Nubia stand on land. No sheet past 5 draws a rose. The mappa mundi draws its ships and beasts in the Caspian and the
Indian Ocean; the pearl fishers by sheet 10's ship and the two swimmers among sheet 12's islands are people, not
beasts, and are left out.

| | figure | sheet | scan px | lon, lat | sprite | on the map |
|---|---|---|---|---|---|---|
| S2 | ship in the Caspian, drawn upside down | 9 | 3405, 5325 | 50.6, 41.1 | `catalan-ship` | drawn |
| S3 | ship by the pearl fishers, drawn upside down | 10 | 4800, 2500 | 73.8, 46.6 | none | lands in Kazakhstan in the fit; not listed |
| S4 | a second hull there, above the lettering | 10 | 5250, 1250 | 75.2, 49.2 | none | lands in Kazakhstan in the fit; not listed |
| S5 | the junk off India, at the page's foot | 11 | 1190, 14405 | 81.2, 13.2 | `catalan-junk` | drawn |
| M1 | the siren holding her two tails | 12 | 1390, 14670 | 113.1, 15.8 | `catalan-siren` | drawn |
| M2 | green fish by the pearl fishers | 10 | 5180, 760 | 75.0, 50.2 | none | lands in Kazakhstan in the fit; not listed |
| M3 | red fish by the pearl fishers | 10 | 3090, 600 | 68.4, 50.5 | none | lands in Kazakhstan in the fit; not listed |
| M4 | red fish among the islands | 12 | 4970, 11580 | 124.3, 24.9 | none | off the sheet: east of its 120°E edge; not listed |
| M5 | red fish among the islands | 12 | 5760, 10960 | 126.7, 26.6 | none | off the sheet: east of its 120°E edge; not listed |

Sheet 10's sea, at the page's top, is the Indian Ocean by its own lettering ("En la mar indich en la qual son
peschadors e perles ..."), but its fit lays the page north up, centred through sheets 9 and 11, and puts that sea on
the steppe; so its four figures lie on land and are not listed among the sheet's figures (`scripts/atlas.mjs`), nor are
sheet 12's two fish east of the extent: the list, not the land or the edge, keeps them off. Either the page is drawn south up, as its upside-down
lettering suggests, or the chart sets the Indian Ocean there; the fit and this reading disagree, and both stand.

The Caspian ship is drawn because the scene reads a hole in the land as sea, as it draws it. The world's 50m land has
one hole, the Caspian, so no other figure gains water by the rule.

### Landmarks, sheet 6

Sheet 6: Iberia, the western Mediterranean, England and Mali.

| | landmark | scan px | lon, lat | fit puts it at | off by |
|---|---|---|---|---|---|
| L1 | Strait of Gibraltar | 520, 10470 | -5.60, 35.97 | -7.8, 36.8 | 217 km |
| L2 | Alborán island | 1603, 10521 | -3.03, 35.94 | -4.1, 36.0 | 95 km |
| L3 | Ibiza | 2925, 8935 | 1.43, 38.98 | 1.7, 39.6 | 71 km |
| L4 | Majorca | 3355, 8591 | 2.95, 39.62 | 3.4, 40.3 | 81 km |
| L5 | Minorca | 3677, 8419 | 4.10, 39.97 | 4.6, 40.5 | 78 km |
| L6 | Corsica | 5220, 7330 | 9.05, 42.15 | 10.8, 42.5 | 148 km |
| L7 | Sardinia | 5320, 8290 | 9.00, 40.05 | 10.4, 40.0 | 122 km |
| L8 | London, the city by the Thames | 1343, 4853 | -0.12, 51.51 | -0.8, 50.4 | 137 km |
| L9 | Thames mouth | 1712, 4853 | 0.90, 51.50 | 0.5, 50.2 | 149 km |

### Landmarks, sheet 7

Sheet 7: the central Mediterranean, Italy, Bohemia and the Baltic.

| | landmark | scan px | lon, lat | fit puts it at | off by |
|---|---|---|---|---|---|
| L1 | Corsica, east coast (drawn again) | 690, 7300 | 9.53, 42.20 | 10.0, 41.9 | 45 km |
| L2 | Sardinia, east coast (drawn again) | 930, 8100 | 9.70, 40.05 | 10.3, 40.1 | 54 km |
| L3 | Sicily, Marsala | 1873, 8987 | 12.43, 37.80 | 12.8, 37.7 | 34 km |
| L4 | Sicily, Cape Peloro | 2970, 8664 | 15.65, 38.27 | 16.2, 38.1 | 54 km |
| L5 | Sicily, Cape Passero | 2820, 9331 | 15.13, 36.69 | 15.5, 36.5 | 35 km |
| L6 | Gulf of Sidra, its deepest point | 3870, 11570 | 19.10, 30.30 | 17.7, 30.6 | 142 km |
| L7 | Prague, the city in Bohemia's ring of hills | 1290, 3080 | 14.42, 50.08 | 13.6, 50.5 | 76 km |

### Landmarks, sheet 8

Sheet 8: the eastern Mediterranean, the Black Sea and the Red Sea.

| | landmark | scan px | lon, lat | fit puts it at | off by |
|---|---|---|---|---|---|
| L1 | Rhodes | 1506, 8440 | 28.00, 36.20 | 28.2, 36.9 | 83 km |
| L2 | Cyprus | 3492, 8593 | 33.20, 35.10 | 33.2, 35.8 | 74 km |
| L3 | Gulf of Iskenderun, Ayas | 4321, 8746 | 35.90, 36.80 | 35.2, 35.1 | 201 km |
| L4 | Jerusalem | 4670, 9837 | 35.23, 31.78 | 35.5, 32.6 | 98 km |
| L5 | Alexandria | 2488, 10928 | 29.92, 31.20 | 29.4, 31.3 | 53 km |
| L6 | Head of the Gulf of Suez | 4540, 11365 | 32.55, 29.97 | 34.3, 29.4 | 186 km |
| L7 | Danube mouth | 1350, 4230 | 29.65, 45.20 | 30.0, 45.1 | 35 km |
| L8 | East end of the Black Sea, the Phasis | 5762, 5150 | 41.67, 42.15 | 40.8, 41.6 | 93 km |
| L9 | Bosporus | 1150, 6000 | 29.05, 41.20 | 28.6, 41.9 | 83 km |

### Landmarks, sheet 9

Sheet 9: Persia, the Caspian and the Persian Gulf.

| | landmark | scan px | lon, lat | fit puts it at | off by |
|---|---|---|---|---|---|
| L1 | Tabriz, taurís | 2072, 6582 | 46.29, 38.08 | 46.5, 38.0 | 17 km |
| L2 | Soltaniyeh, soldania | 3107, 6884 | 48.80, 36.43 | 49.7, 37.3 | 125 km |
| L3 | Shiraz, ciutat de Siras | 4100, 7877 | 52.53, 29.61 | 52.8, 34.8 | 576 km |
| L4 | Baghdad, Baldach | 820, 10255 | 44.36, 33.31 | 42.6, 28.5 | 564 km |
| L5 | Kish, insula de Quis | 4316, 11400 | 53.98, 26.53 | 53.5, 25.3 | 147 km |
| L6 | Hormuz, hormisdor | 5568, 10795 | 56.45, 27.10 | 57.4, 27.0 | 93 km |

### Landmarks, sheet 11

Sheet 11: India.

| | landmark | scan px | lon, lat | fit puts it at | off by |
|---|---|---|---|---|---|
| L1 | Kollam, colombo | 500, 13400 | 76.60, 8.90 | 79.1, 16.3 | 862 km |
| L2 | Ganges mouth, the river at finis Indie | 3487, 12650 | 88.90, 21.80 | 88.4, 18.5 | 370 km |
| L3 | ciutat de Cayna, at the end of Cathay | 3960, 12650 | 91.80, 22.30 | 89.9, 18.5 | 468 km |

### Landmarks, sheet 12

Sheet 12: Cathay.

| | landmark | scan px | lon, lat | fit puts it at | off by |
|---|---|---|---|---|---|
| L1 | Khanbaliq (Beijing), Chanbaleth | 2590, 7363 | 116.40, 39.90 | 116.8, 36.2 | 418 km |
| L2 | Yangzhou, Iangio | 4575, 8442 | 119.43, 32.39 | 123.0, 33.4 | 354 km |
| L3 | Fuzhou, fugio | 4402, 9003 | 119.30, 26.07 | 122.5, 31.9 | 721 km |
| L4 | Quanzhou, ciutat de Zayton | 2935, 11032 | 118.59, 24.90 | 117.9, 26.4 | 180 km |
| L5 | Hangzhou, ciutat de Cansay | 1554, 11161 | 120.15, 30.27 | 113.6, 26.0 | 796 km |

## Carta Marina, 1539

Read off the Commons scan at full size (5016 x 3715, `Carta_Marina.jpeg` in scripts/sources.json) on
2026-10-15, by eye, about ±30 px. The chart is not one similarity (Scandinavia is turned), so three are fitted
by least squares, from scan pixels to longitude and Mercator latitude, and each figure takes its own side's:

| fit | landmarks | scale | turn | residual, RMS | worst |
|---|---|---|---|---|---|
| west | Iceland, Faroes, Shetland, Orkney | 0.0113 °/px | 48° | 101 km | Shetland, 125 km |
| Norway | Lindesnes, Trondheim, Stad, Lofoten | 0.0107 °/px | -7° | 104 km | Stad, 143 km |
| Baltic | Åland, Stockholm, Gotland, Öland, Saaremaa, Riga, Danzig | 0.0100 °/px | 3° | 47 km | Åland and Danzig, 59 km |

The west fit's four landmarks lie in one narrow column of the scan, and the chart draws Iceland well east of
where it lies, so that fit is the weaker one. Figures at x < 1700 px take the west fit, x 1700 to 2700 the Norway fit and x > 2700 the Baltic fit.

The Norway fit is the Norwegian coast from Lindesnes to Lofoten, which lies inside the west strip (the west fit is turned
48° to hold Iceland, the Faroes, Shetland and Orkney, none of them Norway), 10° from the Baltic fit. Read off the
full-size scan on 2026-11-04, by eye, about ±40 px; each point is the coast where the chart's lettering stands, not the
lettering. Nordkapp (x 2780, past the strip's edge) is not a landmark: with it the fit's scale jumps from 0.0107 to
0.0140 °/px and its residual from 104 to 252 km, because the chart bends Finnmark east. The north of Norway beyond
Lofoten is drawn by the Baltic fit. See [the coast under each fit](carta-marina-norway-coast-by-fit.jpg).

### Landmarks, Norway

| | landmark | scan px | lon, lat | piece | fit puts it at | off by |
|---|---|---|---|---|---|---|
| L1 | Lindesnes, the south tip | 1975, 2660 | 7.05, 57.98 | norway | 6.5, 57.9 | 51 km |
| L2 | Trondheim, Nidrosia | 2085, 1395 | 10.40, 63.43 | norway | 9.3, 64.3 | 138 km |
| L3 | Stad | 1890, 1950 | 5.15, 62.19 | norway | 6.6, 61.7 | 143 km |
| L4 | Lofoten | 2350, 590 | 13.00, 67.90 | norway | 13.2, 67.6 | 36 km |

![The Carta Marina with its figures ringed: roses red, beasts blue, ships green; a thick ring has a cropped sprite](ornaments-carta-marina.jpg)

| | figure | scan px | fit | lon, lat | sprite | on the map |
|---|---|---|---|---|---|---|
| R1 | Mare Glaciale | 1521, 767 | west | -10.5, 65.8 | stand-in | drawn |
| R2 | "D", west of the Faroes | 1098, 1826 | west | -4.7, 60.7 | stand-in | drawn |
| R3 | North Sea | 1530, 2931 | west | 7.8, 58.3 | stand-in | lands on southern Norway in the fit; drawn, as a rose may stand on land |
| R4 | Bothnian Sea | 3361, 2006 | baltic | 20.6, 62.4 | stand-in | drawn |
| M1 | serpent-a | 1882, 1042 | norway | 7.6, 66.0 | `serpent-a` | drawn |
| M2 | whale-b | 2200, 436 | norway | 11.8, 68.3 | `whale-b` | drawn |
| M3 | cete-e | 1926, 654 | norway | 8.6, 67.6 | `cete-e` | drawn |
| M4 | pistrix-c | 455, 1350 | west | -13.6, 59.7 | `pistrix-c` | drawn |
| M5 | Balena and Orcha | 429, 1859 | west | -9.5, 57.6 | stand-in | drawn |
| M6 | spiny fish (K) | 351, 1547 | west | -12.7, 58.5 | stand-in | drawn |
| M7 | Ziphius | 1469, 1657 | west | -3.4, 62.7 | `ziphius` | drawn |
| M8 | whale by the Mare Glaciale rose | 1417, 1001 | west | -9.3, 64.7 | stand-in | drawn |
| M9 | spotted serpent | 1755, 1443 | norway | 5.8, 64.2 | `serpent-spotted` | drawn |
| M10 | lobster | 408, 2163 | west | -7.1, 56.3 | stand-in | drawn |
| M11 | Vermis 40 pe lo | 1796, 2268 | norway | 5.1, 60.1 | `vermis` | drawn |
| S1 | ship-a | 1260, 881 | west | -11.5, 64.5 | `ship-a` | drawn |
| S2 | ship-b | 2150, 758 | norway | 10.8, 67.0 | `ship-b` | drawn |
| S3 | ship | 214, 858 | west | -19.6, 60.6 | stand-in | drawn |
| S4 | ship | 429, 910 | west | -17.5, 61.3 | stand-in | drawn |
| S5 | ship | 845, 949 | west | -14.1, 62.8 | stand-in | drawn |
| S6 | ship | 617, 1332 | west | -12.5, 60.5 | stand-in | drawn |
| S7 | ship | 377, 650 | west | -20.1, 62.0 | stand-in | drawn |
| S8 | ship | 1001, 754 | west | -14.5, 64.0 | stand-in | drawn |
| S9 | ship, North Sea | 1191, 3339 | west | 8.7, 55.1 | stand-in | lands on Norway or Jutland in the fit; left out |
| S10 | Navis Svetica | 3210, 2727 | baltic | 19.5, 58.8 | `ship-svetica` | drawn |
| S11 | ship, Baltic | 3260, 3076 | baltic | 20.1, 57.0 | `ship-gotland` | drawn |
| S12 | ship, Baltic | 2974, 3234 | baltic | 17.4, 56.0 | `ship-oland` | drawn |

The Ziphius, the spotted serpent, the Vermis and the three Baltic ships were cut on 2026-12-26 ([docs/carta-marina](../carta-marina/README.md#the-figures-off-norway-and-in-the-baltic)).
The Vermis was read again then: the first reading, 1807, 2808, is the Dutch ship lettered "Hollandi", 540 px south of the worm.
Its place is the middle of its three big loops; the middle of its whole length, thin tail and all, falls ashore at Bergen in the fit.
The Ziphius was read again too, from 1378, 1612 on its shoulder to the middle of the pair it makes with the beast on its flank, since the map centres a beast on its crop.

Lake Vänern's ships are inland and left out. Every figure of the table lies on the sheet, whose extent runs from 25°W to
45°E (README.md, "The curated sheets"). Where the charts overlap, the default rule draws this sheet only from zoom 3.65
to 3.95; there it has room for its four roses and six beasts, the cropped ones first, so the Vermis and the ships wait for
zoom 5, where the overlap rules `smallest`, `cut` and `uncut` draw the sheet with every figure but S9.

The three fits cut the scan into three strips, each drawn by its fit, refitted from this table: [docs/overlay/README.md](../overlay/README.md#warped-pieces).

### Where the lines meet

The lines form no ring. Many of them converge in four places only, the middles of the four roses, and those four do not stand as
the nodes of one. Read off the same scan on 2026-12-26: every line inside a rose's disc is fitted to its ink at full
size, and the hub is the point nearest them all.

![The Carta Marina with the lines of each rose run out over the scan, and the nearest ring to the four dashed in black](carta-marina-lines.jpg)

| | hub, scan px | lines | they miss the hub by, RMS | worst | the fit puts it at | from the nearest ring's node |
|---|---|---|---|---|---|---|
| R1 | 1523.5, 768.4 | 18 | 0.6 px | 1.2 px | -10.5, 65.8 | 132 px |
| R2 | 1097.3, 1813.4 | 8 | 1.5 px | 3.5 px | -4.9, 60.7 | 144 px |
| R3 | 1538.3, 2940.0 | 20 | 1.1 px | 2.6 px | 7.9, 58.3 | 67 px |
| R4 | 3362.9, 2015.4 | 8, east of the join | 1.3 px | 3.1 px | 20.6, 62.4 | 56 px |

- **How sure.** The hubs are good to about 2 px. The scan is joined from nine sheets, and a join moves what it cuts:
  R4's lines west of the join through it meet 14 px from those east of it, so the hub is read from the east. Between
  roses the joins come to as much as 35 px: the lines R1 and R3 send to another rose pass its hub by 11 to 35 px.
- **No ring through the four.** The nearest ring of sixteen equal nodes misses them by 107 px RMS, three times the
  worst join. The nearest plain circle, whatever its nodes, misses them by 73 px RMS.
- **No other hub.** Every long straight line found at sea, by a line detector over the whole scan and by eye against the
  picture above, runs from one of the four roses. Two lines from one rose never meet again, so away from the roses at
  most four lines cross, one from each; a ring's node has sixteen or more.
- **What does join.** R1, R2 and R3 are tied by extra lines, drawn besides the sixteen even ones: R1 has one to R2 and
  one to R3, and R3 has one to each of them, both running on out its far side. The three alone come within 30 px (21 px RMS) of a ring
  round R2, but no lines meet at any of that ring's other nodes, and three roses put down at random come as close about
  one time in fifteen.

The map draws all four roses where the chart has them, but not the chart's lines. The sheet's lines run from a hub and
nodes of its own (the summary in [centres.md](centres.md)), and each rose stands off them: R4 by 1.7° on the map's page,
R3 by 3.1°, R2 by 8.5° and R1 by 15.5°. The table of figures keeps the by-eye places, which lie within 13 px of the hubs.

## Juan de la Cosa, 1500

Read off the Commons scan (2127 x 1163, `1500_map_by_Juan_de_la_Cosa_rotated.jpg`) on 2026-11-04, by eye at 2 to 5
times, about ±8 px, and placed through the three fits below, each figure by the strip it lies in. The chart draws no
beast at sea; its figures at sea are roses, ships and the four wind heads of the Atlantic, which are not a kind the page
draws. Only the ship inside the sheet's extent (README.md, "The curated sheets": 100°W to 20°E, 20°S to 65°N) is listed in
`scripts/atlas.mjs`, with the roses of the west ring; the rest are kept here and not drawn. The roses are placed by the
ring, not by the strip each lies in: a rose is at its ring's hub or a node of it, so it stands where the lines meet.

| | figure | scan px | piece | lon, lat | sprite | note |
|---|---|---|---|---|---|---|
| R1 | the west ring's hub, the rose with the Virgin and Child | 670, 563 | ring | -45.9, 21.0 | stand-in | drawn, as the sheet's big rose |
| R2 | the west ring's north-east node | 931, 320 | ring | -18.0, 44.2 | stand-in | drawn; the Catalan rose every view draws, at 20.2°W 43.5°N, stands 2° from it, so the two touch below about zoom 4 |
| R3 | the west ring's south-east node | 914, 829 | ring | -18.0, -6.4 | stand-in | drawn |
| R4 | the west ring's west node, the Caribbean | 311, 552 | ring | -85.3, 21.0 | stand-in | drawn |
| R5 | the west ring's east node, by the coast of Guinea | 1026, 577 | ring | -6.5, 21.0 | stand-in | drawn |
| S1 | ship with a red banner, South Atlantic | 1092, 880 | atlantic | 2.8, -17.8 | stand-in | drawn; a sketch about 40 px tall at this size, too faint to cut, so it stands in one of the fleet off India |
| S2 | ship off the Cape of Good Hope | 1354, 1057 | east | 27.4, -43.8 | none | east and south of the extent |
| S3 | ship by a red banner, south of Madagascar | 1553, 1012 | east | 55.7, -40.9 | none | east and south of the extent |
| S4 | the fleet off India, north ship | 1672, 651 | east | 76.7, 4.1 | `cosa-ship-a` | east of the extent |
| S5 | the fleet off India, middle ship | 1695, 689 | east | 79.5, -1.5 | `cosa-ship-b` | east of the extent |
| S6 | the fleet off India, south ship | 1645, 714 | east | 72.2, -4.4 | `cosa-ship-c` | east of the extent |
| S7 | the fleet off India, the upright ship by Ceylon | 1734, 672 | east | 85.1, 0.4 | `cosa-ship-d` | east of the extent |

The five roses' scan px are where their lines meet, within 2 px of one ring of 358.6 px
([centres.md](centres.md#juan-de-la-cosa-1500) has the fit; R5's lines, crowded by the castle beside it, fall short of the
bar set there). R1 was first read by eye at 615, 520, which is 70 px from its hub: that one reading was why the four
roses then known did not sit on a ring. The sheet before and after the reading: [zoom 3.5](cosa-ring/window-z3.5.jpg),
[the two goldens it moves](cosa-ring/goldens.jpg).

The east ring's roses (its hub at 1677, 605 and its nodes at 1684, 240, 1316, 593, 1412, 856 and 1928, 871) lie east of
the extent. The four ships off India are cut from the Museo Galileo's detail of the chart (`1500_map_by_Juan_de_la_Cosa-India.jpg`, 1287 x 1073, about
seven times the full scan's pixels there), so their places in the full scan are read through that detail's rose and
seated king. Three of the four are drawn west up, masts to the west, as the chart is read: their cuts are turned a
quarter clockwise so they stand upright, and the upright ship is kept as drawn
([docs/de-la-cosa-figures](../de-la-cosa-figures/README.md)). They are drawn on the map as the chart's own ships
wherever a stand-in of the de la Cosa style is wanted, and as seeded ships on every sheet.

### Landmarks, 1500

Read off the Commons scan (2127 x 1163, `1500_map_by_Juan_de_la_Cosa_rotated.jpg` in scripts/sources.json, the
one centres.md reads) on 2026-10-28, by eye at 3 to 4 times, about ±8 px. The scan is a photograph of the
chart at about 8 px a degree in the Old World and 13 in the New, so a coast is a hatched edge a few pixels wide and a cape is
where that edge turns; each landmark below is placed by its shape and its neighbours, not by lettering, which
is not legible at this size.

One similarity will not hold the chart: fitted to all fourteen rows it leaves 790 km RMS and Cape Santo
Agostinho 1738 km out, because the New World is drawn at a larger scale than the Old and Africa's east is
turned against its west. So it takes three, split at x = 880 scan px (the meridian line drawn down the
chart, west of the Canaries and the Cape Verde coast) and x = 1150 (east of Iberia), each
a similarity fitted by least squares from scan pixels to longitude and Mercator latitude, as the Carta
Marina's are:

| fit | landmarks | scale | turn | residual, RMS | worst |
|---|---|---|---|---|---|
| west, x 70 to 880 | L1 to L5 | 0.0780 °/px | 8° | 154 km | the Amazon mouth, 287 km |
| atlantic, x 880 to 1150 | L6 to L11 | 0.1307 °/px | -1° | 140 km | Gran Canaria, 254 km |
| east, x 1150 to 2060 | L12 to L14 | 0.1403 °/px | -5° | 406 km | Bab el Mandeb, 581 km |

The east fit has only the three landmarks it needs: the Red Sea is drawn too long and too far west for the
Cape, so it is the weakest of the three. The west and atlantic fits disagree by 1400 to 2000 km at their
seam, the two scales of the chart meeting in mid-ocean.

| | landmark | scan px | lon, lat | piece | fit puts it at | off by |
|---|---|---|---|---|---|---|
| L1 | Cape Maisí, Cuba | 405, 483 | -74.13, 20.22 | west | -74.0, 20.2 | 16 km |
| L2 | Cape Dame Marie, Hispaniola | 395, 508 | -74.43, 18.60 | west | -74.5, 18.3 | 32 km |
| L3 | Cape Engaño, Hispaniola | 485, 522 | -68.32, 18.61 | west | -67.4, 18.2 | 109 km |
| L4 | Amazon mouth, the Mar Dulce | 645, 770 | -50.00, 0.00 | west | -52.3, 1.1 | 287 km |
| L5 | Cape Santo Agostinho | 865, 928 | -34.95, -8.35 | west | -33.6, -8.7 | 150 km |
| L6 | Ireland, its middle | 995, 268 | -8.00, 53.40 | atlantic | -7.9, 52.7 | 77 km |
| L7 | Cape Finisterre | 988, 372 | -9.27, 42.88 | atlantic | -9.2, 43.7 | 91 km |
| L8 | Cape St Vincent | 995, 440 | -8.99, 37.02 | atlantic | -8.5, 36.9 | 48 km |
| L9 | Strait of Gibraltar | 1015, 455 | -5.60, 35.95 | atlantic | -5.9, 35.3 | 80 km |
| L10 | Gran Canaria | 930, 507 | -15.60, 27.96 | atlantic | -17.2, 29.8 | 254 km |
| L11 | Cape Verde | 940, 640 | -17.47, 14.72 | atlantic | -16.3, 13.7 | 171 km |
| L12 | Suez, the head of the Red Sea | 1365, 470 | 32.55, 29.97 | east | 36.0, 31.4 | 365 km |
| L13 | Bab el Mandeb | 1395, 625 | 43.40, 12.60 | east | 38.3, 11.0 | 581 km |
| L14 | Cape of Good Hope | 1295, 975 | 18.47, -34.36 | east | 20.1, -34.4 | 152 km |

Left out of the fit: the large coloured island north-west of Ireland at 925, 215, which may be Iceland;
the two orange islands at 1070, 442 and 1107, 412, which may be the Balearics or Sardinia and Corsica; and
the Asian coast east of the Red Sea, whose capes cannot be told apart at this size.

The fits cut the scan into three strips, each drawn by its fit, parting or overlapping where their scales disagree: [docs/overlay/README.md](../overlay/README.md#warped-pieces).
