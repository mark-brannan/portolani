# #199's eight views, #138's pinned rose and the landmark-peak zoom rules, re-rendered at main e06fc785

Default settings, Playwright (Chromium) against `npm run dev` at main e06fc785. Each picture's caption
carries the page hash it was taken at, so it opens live as `<site>/#map=zoom/lat/lon`.
Views: 1600x1000, left the 2026-11-05 render (main 3b5663f, `rerender-2026-11-05`), right main now.
Nothing was fixed or regenerated.

## #199's eight views

| # | hash | now, against the report |
|---|---|---|
| 1 | `#map=3.17/-18.526/-111.901` | still wrong: lines run one general way, no node or rose in view |
| 2 | `#map=4.33/39.525/-26.502` | reads right: no seam; a rose at the fan's hub and one near the Canaries; the sea monsters of 11-05 are gone |
| 3 | `#map=4.33/36.013/-0.489` | partly right: one rose, in the Atlantic; none over the Mediterranean, whose lines are long and sparse (11-05 had roses at the nodes) |
| 4 | `#map=6.14/40.474/7.400` | one hub rose, as on 11-05; still wrong as a Carte Pisane: no hand-lettered coast names, lines modern-clean |
| 5 | `#map=1.00/4.215/10.000` | still wrong: whole world, dense fans at the centre, grey scan tiles over Asia and Africa |
| 6 | `#map=2.00/40.899/173.403` | still wrong: sparse lines across the Pacific, no rose; grey scan tiles over south Asia |
| 7 | `#map=6.00/-9.000/-140.000` | reads right: lines and roses |
| 8 | `#map=5.67/-9.238/-139.742` | reads right now: lines and roses present (11-05: lines, no roses), so 7 and 8 now agree |

## The pinned Catalan rose (#138), at 20.2W 43.5N

`rose-zooms.jpg`: zoom 2, 4, 6 and 8 at `#map=<z>/43.500/-20.200`. A rose stands at the window centre
(the pin) at all four zooms: large at 2 (the world's lines fan from it), small at 4, 6 and 8. Whether it
is the Catalan sheet's own rose or a seeded one on a ring node that happens to fall there is not told by
a picture.

## Landmark-peak zoom rules, side by side

One picture per view, 800x500 panels: **shipped** (`min_zoom <= zoom + 1`, as `scripts/water.mjs` `shown`
reads it), **literal** (`min_zoom <= zoom`), **by height** (8000 m from z3, 6000 m z4, 4000 m z5, 3000 m z6,
2000 m z6.5, 1000 m z7, the rest z8; the rule of portolani#353). The literal and height panels are the
shipped build with `geo/peaks-10m.json` rewritten in the browser; no source changed. Peaks now stand as
small ink marks. The views' centres for Mediterranean, Genoa and Himalaya are this render's own picks.

Seen, not counted by script (the marks are small):

- `peaks-puget-z6-8.jpg` (`#map=6.80/47.800/-122.400`): the three rules differ by at most a mark; Rainier's area reads about the same in all three.
- `peaks-mediterranean-z6.jpg` (`#map=6.00/38.000/14.000`): shipped and by height show a few marks; literal shows the fewest.
- `peaks-genoa-z5.jpg` (`#map=5.00/44.400/8.900`): shipped one mark, literal none, by height about thirty across the Alps and Apennines.
- `peaks-himalaya-z5.jpg` (`#map=5.00/28.000/86.000`): by height the most marks, literal the fewest.

Reported, not judged.
