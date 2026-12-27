# Tall mountains: how big a named peak stands

It is a map first: a mountain stands as tall as it is great, as far as the coast allows, and only its white cap may cross
a coast.

| Where the peak is | How it is drawn |
|---|---|
| clear of a coast (Rainier, Kilimanjaro) | its own size, 26 to 120 px |
| near a coast (Etna, Teide) | the same, or as much of it as keeps everything below the snow 5 px off the coast's line; the white cap may cross |
| near a coast, too low for snow (under 1,500 m) | the same, and the whole drawing is kept off the line |
| where not even 20 px would fit (a small island) | the lone ink peak, 26 px down to 12 px |
| where not even that would fit | not drawn until closer in |

**Its own size** weighs two things alike: its height above the sea, and its topographic prominence, how far it stands above
the ground round it. It is their geometric mean, set so that Mount Rainier is 97 px (`peakHeight` in `scripts/peaks.mjs`):

| | Height | Prominence | Own size | Drawn |
|---|---|---|---|---|
| Kilimanjaro | 5,895 m | 5,895 m | 136, held to 120 px | 120 px |
| Rainier | 4,392 m | 4,030 m | 97 px | 97 px |
| Teide | 3,718 m | 3,715 m | 86 px | 57 px at zoom 7 |
| Etna | 3,322 m | 3,322 m | 77 px | 59 px at zoom 6.2 |
| Taranaki | 2,518 m | 2,308 m | 56 px | 56 px |
| Matterhorn, a shoulder of its range | 4,478 m | 1,043 m | 50 px | 50 px |

To find room by a coast the drawing may move a little, the summit staying under it, and it grows to its own size as the
reader comes closer. A lake drawn on the chart is kept clear of by the whole mountain. `test/peak-coast.test.mjs` lays every
shipped peak's drawing over the coast and finds nothing but white across it.

![Etna, Teide and Taranaki: on main, this branch before, and now](coast.png)

![Rainier, the Matterhorn and Kilimanjaro: on main, this branch before, and now](inland.png)

## Where the prominence comes from

`data/peaks/prominence.json`, fetched once from [Wikidata](https://www.wikidata.org/wiki/Property:P2660) (CC0 1.0) on
2026-12-26 by the ids Natural Earth's points carry, and written into the site's `geo/peaks-10m.json` by `slimPeaks`. Of the 632
summits, 358 have Wikidata's figure; 24 are the highest of their island, so their prominence is their height (Etna, Fuji);
250 have neither and are given 0.8 of their height, the median share among the rest. Two figures were left out because
Natural Earth gives one id to two mountains (a Mount Victoria and a Mount Olympus). Mont Agel, Mount Marcy and the Soufrière
Hills keep a prominence above Natural Earth's height for them, which is the figure that is wrong.

## The size, against Tolkien's maps

How much taller a named peak is drawn than the mountains of the range beside it, measured on the two maps the
mountain styles follow (`scripts/relief.mjs`), and on this chart. Measured by eye off a pixel grid laid over a scan, apex to
foot, so each height is good to a pixel or two. No artwork from either map is here.

| Map | Named peak | Height, px | Range beside it (median), px | Times as tall |
|---|---|---|---|---|
| Wilderland, 1937 | Mount Gundabad | 60 | Grey Mountains, 37 (10 peaks) | 1.6 |
| | Lonely Mountain | 44 | Grey Mountains, 37 | 1.2 |
| Middle-earth, 1954 | Mount Gundabad | 23 | Grey Mountains, 13 (10 peaks) | 1.8 |
| | Erebor, the Lonely Mountain | 18 | Grey Mountains, 13 | 1.4 |
| | Mount Doom, without its smoke | 18 | Ash Mountains, 17 (7 peaks) | 1.1 |
| | Mount Mindolluin | 29 | White Mountains, 13 (5 peaks) | 2.2 |

The median is 1.5, from 1.1 to 2.2. The Lonely Mountain has no range beside it, so it is set against the nearest one; the
low round hills just east of it on the 1937 map are 15 px, a third of it.

On this chart a range's peak is 19 px tall (the median within 250 px of a landmark peak, at zooms 5 to 8). A landmark peak's
box is `h` px and its summit stands 60/64 of that above its foot.

| Size on this chart | Times as tall as the range |
|---|---|
| 26 px, the least, and the lone ink peak (still the Signal K plugin's) | 1.3 |
| 55 to 115, the mockup ([#475](https://github.com/mark-brannan/portolani/pull/475)) | 2.8 to 5.8 |
| **97 px, Rainier** | 4.9 |
| **120 px, the most** | 6.0 |
| 22 to 44, the maps' ratio | 1.1 to 2.2 |

Scans: [Wilderland](https://tolkiengateway.net/wiki/File:J.R.R._Tolkien_-_Map_of_Wilderland.jpg) (3029 px wide),
[the general map of Middle-earth](https://tolkiengateway.net/wiki/File:Christopher_Tolkien_-_General_Map_of_Middle-earth.png) (1920 px wide).
