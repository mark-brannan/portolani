# "Draw it as…": presets after named charts (#106 piece 4), a mockup

Five chips, each a whole look after one chart, all in the settings drawer under the moods. The renders below are the
mockup's.

Each preset's figures come from that chart's own scan where the packs have them; where the packs have none from it
(towns on the Carta Marina and the Catalan Atlas), the code-drawn buildings closest to what the scan shows stand in.
Paper and ink are sampled from the scan by `sample-colours.mjs`, but for the Carta Marina's paper (below). The cartouche stays whatever was chosen, None included.

Each preset's figures and styles are the `LOOKS` list in `public/page.js`.

| Preset | Scan | Paper, ink (sampled) |
|---|---|---|
| Carta Marina, 1539 | [Carta_Marina.jpeg](https://commons.wikimedia.org/wiki/File:Carta_Marina.jpeg) | `#ded2af`, `#313428` |
| Catalan Atlas, 1375 | [sheet 5](https://commons.wikimedia.org/wiki/File:Catalan_Atlas_BNF,_sheet_5.jpg) | `#ccc4b5`, `#6a5b53` |
| Aguiar, 1492 | [Jorge_Aguiar_1492_MR.jpg](https://commons.wikimedia.org/wiki/File:Jorge_Aguiar_1492_MR.jpg) | `#eae9db`, `#596456` |
| Genoese, c. 1320–50 | [Mediterranean_chart_fourteenth_century2.jpg](https://commons.wikimedia.org/wiki/File:Mediterranean_chart_fourteenth_century2.jpg) | `#c1b6a6`, `#716751` |
| Plain | none | the defaults |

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

- The Carta Marina's paper samples dark olive, `#b3a787`: its sea is hatched blue nearly edge to edge. Its monsters bring
  that water with them, so on it they darkened twice; the look takes the plate's bare paper instead, `#ded2af`, the one
  its sprites are cut against (`CARTA_PAPER`, `scripts/build-packs.mjs`).
- The page's `parchment` colours the sea, so each preset's sampled paper shows there; the land keeps its tone.
- The Catalan Atlas's ship, junk and siren are few at density 0.5 and fall mostly off this view.
- The default placement put no monster or ship in this view, so the two sea presets use `placement=seeded`.
