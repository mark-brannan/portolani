# Mockup: a dedicated landmark peak sprite

Three candidates for a sprite of its own for the landmark peaks (#352), next to the hill sprites at #353's two views, Puget z6.8 and the Mediterranean z6. Each view uses the page's default look. Today every peak is the lone ink peak (`PEAK_INK`, 26 px), smaller than the hills around it. The candidates are drawn in code, stand 55 to 115 px tall by height, and are white above a snowline that also goes by height. None of this is wired into the page.

- `lineup.png`: today's ink peak, the three Catalan hill sprites at the size they stand at Puget, and each candidate at Rainier, Etna, Olympus (WA) and Vesuvius heights. Enlarged 2x.
- `puget-close.png`, `med-close.png`: today and each candidate round the tallest peak in view (Rainier, Etna).
- `puget-*.jpg`, `med-*.jpg`: the whole view, `today` and then `a`, `b` and `c`.

| | What it is | Ink form, for a peak a town crowds |
|---|---|---|
| A | One tall Catalan peak in the hills' ochre, lit left and shaded right, on their grass wash, with no trees. White cap, its shaded side grey. | C at 30 px |
| A | One tall Catalan peak in the hills' ochre, white-capped, no trees. | C at 30 px |
| B | A, flanked by two lower peaks, so it reads as a range. About 1.6 times as wide. | C at 30 px |
| C | Today's ink peak grown to sprite size, hatched below the snowline. | itself at 30 px |
Placement works as today's: highest peak first, centred on the summit or moved to the nearest clear spot. If no spot is clear it tries 80% and then 60% of the size, and after that it falls back to the ink form. The hill sprites under a peak give way to it. At these two views only Troglav falls back to ink, in every candidate.

A build would need one thing the scene doesn't have yet: a snowcap drawn without the sprites' `multiply`, since a multiplied white disappears into the ochre land. These candidates are drawn as code, as the ink peak and the towers are, so they get around that.

To regenerate: `node docs/mockups/peak-sprite/render.mjs`.
