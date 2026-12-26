# Tall mountains: how big a named peak stands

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
| **47 to 97, as built** | 2.4 to 4.9 |
| 22 to 44, the maps' ratio | 1.1 to 2.2 |

As built is a quarter of the way from the mockup to the maps.

Scans: [Wilderland](https://tolkiengateway.net/wiki/File:J.R.R._Tolkien_-_Map_of_Wilderland.jpg) (3029 px wide),
[the general map of Middle-earth](https://tolkiengateway.net/wiki/File:Christopher_Tolkien_-_General_Map_of_Middle-earth.png) (1920 px wide).

- `sizes.png`: the mockup's size, as built and the maps' ratio, round Rainier and round Etna.
- `zooms.png`: before and after in the Cascades at zooms 5, 6.8 and 8.
