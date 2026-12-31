# Landmark peak tile: notes from Natural Earth

A mockup for portolani#352, after the owner's comment on portolani#353 ("Ok for now but more notes
would be nice. Or even a PD image as an overlay (maybe)...defer."). The notes are mocked here. The
PD image is left out, as the comment defers it.

Natural Earth's elevation points carry fields that `scripts/peaks.mjs` `slimPeaks` drops today.
Three are mocked: `name_alt`, `region` (with `subregion`), and `wikidataid` as a link. Candidate B
also shows `comment`, and C shows `note`'s PeakBagger credit.

![all candidates](candidates.png)

| | What the tile adds | Picture |
|---|---|---|
| Today | the name, and the height in m and ft | first column |
| A. Notes as lines | "Also called …", the region, and "Read: Wikidata Q…", each on its own line | [candidate-a.png](candidate-a.png) |
| B. One meta line | "or …" under the title; height · region on one line; NE's comment; Wikipedia and Wikidata links | [candidate-b.png](candidate-b.png) |
| C. Gazetteer entry | labelled Also. / Where. / Height. lines; a source line (Natural Earth, PeakBagger, Q-id) | [candidate-c.png](candidate-c.png) |

B is the agent's pick. It adds the fewest lines over the four samples (table below) and keeps the
tile's current shape (title, meta line, text, links). Its Wikipedia link is what a reader is most
likely to follow.

Lines each candidate adds to today's two, rendered in `mock.html` (IM Fell English, 300 px tile):

| Sample | A | B | C |
|---|---|---|---|
| Mount Rainier | +2 | +1 | +3 |
| Denali | +3 | +3 | +4 |
| Monte Etna | +1 | +0 | +2 |
| Mount Taranaki | +3 | +2 | +3 |
| Total | +9 | +6 | +12 |

B ties A on Denali, the one sample with both an other name and a comment, and adds fewer on the rest.

The mock's Wikipedia link goes through Wikidata's sitelink
(`https://www.wikidata.org/wiki/Special:GoToLinkedPage/enwiki/<Q>`). That resolves only where the
item has an English Wikipedia article: 462 of the 530 summits with a `wikidataid` do (459 of 526
distinct ids, measured against the Wikidata API on 2026-12-15). For the other 68 the link opens
Wikidata's lookup form, not an article. The three samples with an id each have one. So the link needs one new
field: a build would fetch each id's `enwiki` title once from Wikidata (11 requests of 50 ids),
link the article by that title, and show only the Wikidata link where there is none.

## What the data holds (measured on the 632 summits the page ships)

| Field | Summits with it | Example |
|---|---|---|
| `region` | 632 | North America; Europe |
| `subregion` | 153 | Mediterranean Sea; New Zealand; Malay Archipelago |
| `wikidataid` | 530 | Q194057 (Mount Rainier) |
| `note` | 244 | always "From PeakBagger.com, with kind permission." |
| `name_alt` | 16 | Mt. McKinley; Mount Egmont; Krakatoa; Carstensz Pyramid |
| `comment` | 8 | "Highest point in N. America"; "Elevation updated from 3734m" |

Because only 16 summits have `name_alt`, most tiles gain only the region line and the link.
Rainier and Etna in the picture show that common case.

Two data faults a build would meet:
- Mount Olympus in Washington carries Q522586, which is the Greek Olympus. A build should check
  ids against the name, or hold a short list of corrections.
- `subregion` is sometimes a sea or an ocean. Pico del Teide reads "Africa, North Atlantic Ocean",
  and Etna reads "Europe, Mediterranean Sea". Showing `region` alone avoids this but loses
  "New Zealand".

## Cost of building it

Keeping `name_alt`, `region`, `subregion`, `wikidataid` and `comment` grows `geo/peaks-10m.json`
from 93,019 to 123,110 bytes (+30 kB uncompressed, measured with `slimPeaks` and the extra fields).
The build would change `slimPeaks`, `peaksOf` and `peakTile`, plus the `test/fixtures/peaks-10m.json`
fixture. It needs no page change because `fillTile` already draws `text`, `about` and `cited`
(B's link would be one `cited`, or two links in a new field). B also needs the `enwiki` titles
above, which this byte count leaves out.

## Regenerate

`node docs/mockups/peak-tile/render.mjs` writes the four PNGs from `mock.html`. It needs
playwright-core and its Chromium. Open `mock.html?c=2` to see one candidate beside today. The
lettering is IM Fell English from `downloads/`, and Georgia is used where that folder is missing.
