# "Draw it as…": presets after named charts (#106 piece 4), a mockup

Five chips at the top of the `?ui=presets` drawer, each a whole look after one chart. A mockup for the user's pick of
which charts and what each sets; the default drawer and every default are untouched. Try it: `?ui=presets`, open the
drawer, "Draw it as…" is the first row.

Each preset's figures come from that chart's own scan where the packs have them; where the packs have none from it
(towns on the Carta Marina and the Catalan Atlas), the code-drawn buildings closest to what the scan shows stand in.
Paper and ink are sampled from the scan with `sample-colours.mjs` (paper: the 80th to 95th lightness percentile of the
middle 80 % of the sheet; ink: the darkest 2 % that is not a coloured wash or the black mount). The cartouche stays
whatever was chosen.

| Preset | Scan | Figures | Styles | Paper, ink (sampled) |
|---|---|---|---|---|
| Carta Marina, 1539 | [Carta_Marina.jpeg](https://commons.wikimedia.org/wiki/File:Carta_Marina.jpeg) | its four monsters and two ships (scanned), a plain rose, its house, church, castle, round tower and tent | density 1.5, figures scattered, coloured islands, double-line rivers, hatched lakes, ruled salt flats, colour mountains, green crowns | `#b3a787`, `#313428` |
| Catalan Atlas, 1375 | [sheet 5](https://commons.wikimedia.org/wiki/File:Catalan_Atlas_BNF,_sheet_5.jpg) (and sheets 9, 11, 12 for the figures) | its gilt roses, ship, junk and siren (scanned), the hill drawings, tower, domed tower and tent | density 0.5, figures scattered, coloured islands, coloured seas, the realms of 1375 in red and blue, plain rivers and lakes, no mountain wash, no trees | `#ccc4b5`, `#6a5b53` |
| Aguiar, 1492 | [Jorge_Aguiar_1492_MR.jpg](https://commons.wikimedia.org/wiki/File:Jorge_Aguiar_1492_MR.jpg) | its two roses, the nine scanned towns and twenty redrawn ones, the hill drawings; no creatures, as the chart has none | density 0.5, coloured seas (its Red Sea is red), wiggled rivers, lozenge lakes, no mountain wash, no trees | `#eae9db`, `#596456` |
| Genoese, c. 1320–50 | [Mediterranean_chart_fourteenth_century2.jpg](https://commons.wikimedia.org/wiki/File:Mediterranean_chart_fourteenth_century2.jpg) | none: the chart has no roses, only the rhumb hubs | density 0, coloured islets, the chevron scale, no rivers, lakes, relief, trees or peaks | `#c1b6a6`, `#716751` |
| Plain | none | the code-drawn rose and towers | no washes, relief, trees or peaks; plain rivers and lakes; the default paper and ink | default |

## Renders

One per preset, Europe and the Mediterranean at zoom 3.4 (`render.mjs`, against `npm run dev`). Each `-drawer.png`
shows the same look with the drawer open and its chip checked; only the Carta Marina's is kept here:

![the drawer](carta-marina-1539-drawer.png)

Today's default, for comparison: ![today](today.png)

Carta Marina, 1539: ![Carta Marina](carta-marina-1539.png)

Catalan Atlas, 1375: ![Catalan Atlas](catalan-atlas-1375.png)

Aguiar, 1492: ![Aguiar](aguiar-1492.png)

Genoese, c. 1320–50: ![Genoese](genoese-c-1320-50.png)

Plain: ![Plain](plain.png)

## Seen in the renders

- The Carta Marina's sampled paper is dark olive: its sea is hatched blue nearly edge to edge, so even the lighter
  pixels are sea. A sample from the land alone would be lighter.
- The page's `parchment` colours the sea; the land keeps its own tone. So each preset's sampled paper shows in the sea.
- The Catalan Atlas's ship, junk and siren are few at density 0.5 and fall mostly off this view.
- With the default placement (the charts' own places) no monster or ship fell in this view, so the two presets with
  sea figures scatter them (`placement=seeded`).
