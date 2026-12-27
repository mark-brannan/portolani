# Tall mountains: how big a named peak stands

It is a map first: a mountain is as big as the ground round it allows, and hides no part of the coastline.

| Where the peak is | How it is drawn |
|---|---|
| well inland in a great range (Rainier) | full size, 47 to 97 px by its height |
| alone, however far inland (Kilimanjaro) | at most 0.6 of that, 28 to 58 px |
| near a coast, in a range or not (Etna) | the same limit, then smaller until 5 px of land shows between it and the coast's line |
| where not even 20 px would fit (a small island) | the lone ink peak, 26 px down to 12 px |
| where not even that would fit | not drawn until closer in |

"Great range" is Natural Earth's own rank, 1 to 3: the Himalayas, the Andes and the Cascades, not the Harz. "Well inland" is
the coast at least half as far off again as the drawing itself reaches, in px on the chart, so a peak grows into its full
size as the reader comes closer. The whole drawing counts, its grass and its outline too. A lake drawn on the chart is kept
clear of in the same way. The rule is `peakSize` in `scripts/peaks.mjs`; `test/peak-coast.test.mjs` lays every shipped
peak's drawing over the coast and finds none touching.

![Etna, Rainier, Teide and Taranaki, on main, as first built and now](coast.png)

![Halla-san, Montagne Pelée, Karisimbi and Kilimanjaro, on main, as first built and now](small.png)

## The full size, against Tolkien's maps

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

| `PEAK_SIZE` min to max | Times as tall as the range |
|---|---|
| 26 px, the lone ink peak (still the Signal K plugin's) | 1.4 |
| 55 to 115, the mockup ([#475](https://github.com/mark-brannan/portolani/pull/475)) | 2.8 to 5.8 |
| **47 to 97, the full size** | 2.4 to 4.9 |
| **28 to 58, the most any other peak takes** | 1.4 to 2.9 |
| 22 to 44, the maps' ratio | 1.1 to 2.2 |

The full size is a quarter of the way from the mockup to the maps.

Scans: [Wilderland](https://tolkiengateway.net/wiki/File:J.R.R._Tolkien_-_Map_of_Wilderland.jpg) (3029 px wide),
[the general map of Middle-earth](https://tolkiengateway.net/wiki/File:Christopher_Tolkien_-_General_Map_of_Middle-earth.png) (1920 px wide).
