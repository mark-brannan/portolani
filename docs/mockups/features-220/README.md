# Features not built yet, costed (#220)

[The list of features portolani does not have](https://github.com/mark-brannan/portolani/issues/220), checked against main on 2026-12-27, with a mockup of each one that looks worth having. Nothing here is wired to the page.

Sessions are guesses. Every other number was measured on the mockup.

## Worth having

| | Feature | Sessions | What sets the cost |
|---|---|---|---|
| 1 | Keyboard, and words for a screen reader | ½ | the page already has the view and the towns it needs |
| 2 | Save picture | ½ | the scale bar does not grow with the picture, and has to |
| 3 | Printed sheet, with a frame | 1 | laying out A3 and the degrees round the edge |
| 4 | Distance and course | 1 | a tap already opens a place's card, so it needs its own button |
| 5 | Night chart | 1 | cards, drawers and laid scans each need a night form |
| 6 | Scale bar units | ½ | the drawn Genoese bar has five fixed divisions |
| 7 | Names in the local script | 2 | fonts, and towns whose name is disputed |

### 1. Keyboard, and words for a screen reader

![a focus ring round the chart, and the words a screen reader says](keys.jpg)

Today only Escape works on the map, and a screen reader hears one fixed label whatever is in view.

### 2. Save picture

![a Save picture chip beside Copy link](save.jpg)

The picture has no buttons in it, which also answers the list's "clean frame". At twice the page's size it is 3200 × 2000 and 7.3 MB.

### 3. Printed sheet, with a frame

![an A3 sheet: the chart inside a double rule with degrees along it](print.jpg)

A3 on its side. The map inside the sheet, at about 310 dots to the inch, is 4800 × 3000, 13.6 MB, under a second to make; the whole sheet, with its rules and degrees, was not measured at that size. SVG or PDF would need every drawing call written a second time, so it is not costed here.

### 4. Distance and course

![Valletta to Cape Malea, 413 nautical miles, 086°](distance.jpg)

The course is a rhumb line, one steady compass bearing, like the lines on the chart. It is measured from true north.

### 5. Night chart

![the same chart in light ink on dark parchment](night.jpg)

This is the page's own chart with its colours inverted and dimmed. Dark paper and light ink from today's colour settings do not do it: the land stays bright and the names on it vanish.

### 6. Scale bar units

![four scale bars: nautical miles, kilometres, statute miles, leagues](units.jpg)

The league here is the later one of three nautical miles. The Genoese mile is left out until its length has a source.

### 7. Names in the local script

![the eastern Mediterranean with town names in Arabic, Greek and Hebrew](scripts.jpg)

- **Data:** Natural Earth has the names. For ten languages they add 5 KB to the towns file, compressed.
- **Fonts:** IM Fell English has none of these letters. Arabic adds 108 KB; Greek, Hebrew and Cyrillic 6 to 14 KB each.
- **Disputed names:** one name per town takes a side in places such as Nicosia, shown here in Greek alone. The names are Natural Earth's, unchecked.

## The rest of the list

| Feature | Now |
|---|---|
| Rotation | built: the compass and the two quarter-turn buttons |
| Style of one chart | built: "Draw it as…" in the settings |
| Scan overlay with opacity | built |
| Notes at places | built |
| Card placement on a phone | built: the cartouche and the scale bar sit on cards beside the map |
| Degrees and minutes in the Go box | asked for on 2026-10-30 ([spec](../../spec/design.md), "Go reads a position however it is written"), not built; ½ session |
| Follow me | the Signal K webapp follows the vessel; the page does not |
| Clean frame | the Signal K webapp hides its toolbars; on the page, Save picture answers it |
| Frame and neatline | in the printed sheet above |
| Graticule | the printed sheet's edge carries the degrees; no grid on the page |
| Period spelling | the regions of 1375 are lettered; towns are not |
| Colour-blind-safe palette | voyages have a high-contrast palette, not tested for colour blindness |
| Heading and track, own marks and route, GPX or KML import, AIS or live feed, range ring, position readout, offline, SVG or PDF, magnetic variation, minimum lettering size, font, own caption | not built, and no mockup here |

## Making the pictures

`node docs/mockups/features-220/render.mjs <served page> docs/mockups/features-220`, with the page served by `npm run dev`. It prints the picture sizes and times above.
