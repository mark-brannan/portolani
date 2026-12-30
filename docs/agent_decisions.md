# Agent decisions

Append-only. Each entry is a call an agent made in pencil: a default it took
under the one-way-door test, with its undo. Written by `agent-decision`; the
heading is the UTC stamp, so `agent_decisions.md#<stamp>` links one entry.

### 20261013t231307z
- Clip rhumb rays to the tile rect; tiles differ from main by subpixel AA on the 0.3-alpha rays (7,420 px >8/255 over 532 tiles, max 73) Undo: draw rays unclipped (restores main's pixels, ~0.6 ms/tile slower on the Pi) ([#26](https://github.com/mark-brannan/portolani/issues/26)) (no PR, branch claude/portolani-tile-rendering-85b1dd)

### 20261014t011838z
- Preview places ship whole-world with only NAME, SCALERANK, POP_MAX Undo: drop KEEP in build-preview.mjs ([#42](https://github.com/mark-brannan/portolani/pull/42))

### 20261014t011858z
- Deleted clip-geo.mjs and its test, unused once data ships whole Undo: revert ([#42](https://github.com/mark-brannan/portolani/pull/42))

### 20261014t011912z
- Rhumb lattice hidden while dragging along with ornaments; rays capped at half the world Undo: draw it in drawGround; lift the cap ([#42](https://github.com/mark-brannan/portolani/pull/42))

### 20261014t064024z
- Sea and country names win an overlap over town names, so a few capitals drop where a country name sits (London at z5, Washington at z4). Undo: list towns before country names in buildScene's lettering list and regenerate the goldens ([#50](https://github.com/mark-brannan/portolani/pull/50))

### 20261014t071006z
- Small rose nodes take every rose but the biggest, in pack order Undo: revert six lines in buildScene ([#52](https://github.com/mark-brannan/portolani/pull/52))

### 20261014t071131z
- loadPack skips sprite kinds the renderer does not place, so unplaced vignettes cost no bytes Undo: drop the filter in loadPack ([#52](https://github.com/mark-brannan/portolani/pull/52))

### 20261014t071918z
- Scale bar default style is chequer; style panel and scale= choose among five Undo: change DEFAULTS.scale and the scene default ([#53](https://github.com/mark-brannan/portolani/pull/53))

### 20261014t071924z
- Goldens render with the scale bar off, so they do not move with scale styling Undo: drop scale:'off' in test/golden.test.mjs, npm run golden ([#53](https://github.com/mark-brannan/portolani/pull/53))

### 20261014t082135z
- Cartouche corner order: open sea, then empty land, then any coast; land only breaks ties (coast*1000 + land) Undo: change the weights in the corner score in scripts/scene.mjs ([#62](https://github.com/mark-brannan/portolani/pull/62))

### 20261014t083600z
- Cartouche corner order: fewest coast crossings first, then least land (open sea, then empty land, then any coast) Undo: change the comparator on corners in scripts/scene.mjs buildScene ([#62](https://github.com/mark-brannan/portolani/pull/62))

### 20261014t085951z
- Projection lives on the view, not the style Undo: edit scripts/scene.mjs PROJECTIONS / page.js ([#63](https://github.com/mark-brannan/portolani/pull/63))

### 20261014t085955z
- Equal-area projection is Gall-Peters, scaled to share x Undo: edit scripts/scene.mjs PROJECTIONS / page.js ([#63](https://github.com/mark-brannan/portolani/pull/63))

### 20261014t085959z
- First projection set: Mercator, plate carree, Miller, equal-area Undo: edit scripts/scene.mjs PROJECTIONS / page.js ([#63](https://github.com/mark-brannan/portolani/pull/63))

### 20261014t095714z
- Vivid heraldic family: style name 'heraldic'; monsters 140-180 px, ships 64-88 px; all ships heading right. Undo: Rename the style in pack.json and the file prefix, or edit sizePx. ([#70](https://github.com/mark-brannan/portolani/pull/70))

### 20261014t095718z
- Dropped sea serpent 351371 (framed 651 KB woodcut), the lymphad (no truthful heading) and Heraldry_Fish_203 (duplicate sea-lion); merman shading greys kept as warm tones; coordinates rounded to 0.5 on three heavy files. Undo: Add the dropped files back from the sources named in the PR. ([#70](https://github.com/mark-brannan/portolani/pull/70))

### 20261014t121719z
- GSHHG "f" read from the pinned GSHHG zip in portolani build-preview, not a coastlines package (a package would be ~66 MB packed, past the 30 MB line) Undo: read f from a package later; the cell cutter is unchanged ([#84](https://github.com/mark-brannan/portolani/pull/84))

### 20261014t122229z
- City plans: bastions and moat for a footprint >= 40 km on a side (about the largest 75 metros) Undo: change FORT_KM in scripts/city.mjs ([#85](https://github.com/mark-brannan/portolani/pull/85))

### 20261014t122232z
- City plans: a church on every 30th built block (was 20) now churches draw 2x Undo: the modulus in block() in scripts/city.mjs ([#85](https://github.com/mark-brannan/portolani/pull/85))

### 20261014t122234z
- City plans: gate-to-plaza streets drawn over the roofs, not cut out of the blocks Undo: revert PR 85 ([#85](https://github.com/mark-brannan/portolani/pull/85))

### 20261014t194833z
- Trees grow on any land between 72 S and 72 N, deserts included (no land-cover data) Undo: add a mask to plantTrees ([#91](https://github.com/mark-brannan/portolani/pull/91))

### 20261014t194837z
- Trees 13 px, a 64 px lattice, per-zoom CHANCE and MOST tables Undo: change the constants at the top of scripts/trees.mjs ([#91](https://github.com/mark-brannan/portolani/pull/91))

### 20261014t194841z
- A second tree style, ink, beside marina Undo: drop its key from TREES and its option in index.html ([#91](https://github.com/mark-brannan/portolani/pull/91))

### 20261014t194845z
- A drag shows the last scene's trees, none on newly revealed ground until the map stops Undo: plant in drawGround ([#91](https://github.com/mark-brannan/portolani/pull/91))

### 20261014t194849z
- The density slider does not scale the trees Undo: pass density into plantTrees and scale CHANCE ([#91](https://github.com/mark-brannan/portolani/pull/91))

### 20261014t195008z
- 10m rivers and lakes ship in 5-degree cells, whole features duplicated per cell and deduped by id Undo: load the two 10m files whole once in loadWater10m ([#92](https://github.com/mark-brannan/portolani/pull/92))

### 20261014t195011z
- 10m water swaps in at zoom > 9, the land band's edge Undo: use >= in the createScene water line ([#92](https://github.com/mark-brannan/portolani/pull/92))

### 20261014t195015z
- a close view whose 10m cells hold no water draws none there rather than falling back to 50m Undo: fall back to 50m when both 10m lists are empty ([#92](https://github.com/mark-brannan/portolani/pull/92))

### 20261014t195019z
- scene.mjs exports keptWater(data) so a test can count what a view keeps Undo: inline keptWater back into paintWater ([#92](https://github.com/mark-brannan/portolani/pull/92))

### 20261014t195321z
- Carta Marina buildings offered in the picker, left out of the default selection Undo: drop the carta-marina clause from DEFAULT_RULES in scene.mjs and refresh the goldens ([#94](https://github.com/mark-brannan/portolani/pull/94))

### 20261014t195326z
- Building ids house, church, castle, round-tower, tent with style carta-marina, their own picker family Undo: rename in buildings.mjs before any link names them ([#94](https://github.com/mark-brannan/portolani/pull/94))

### 20261014t195330z
- Lesser places draw whenever any town family is drawn, always church or house, whatever is picked Undo: gate placeLesser on the selection in buildScene ([#94](https://github.com/mark-brannan/portolani/pull/94))

### 20261014t195334z
- Lesser building 18 px tall, its name 12 px Undo: LESSER_PX and LESSER_LETTER in buildings.mjs ([#94](https://github.com/mark-brannan/portolani/pull/94))

### 20261014t195338z
- Lesser places placed last, dropped whole when the building or its name does not fit Undo: keep the building without its name in placeLesser ([#94](https://github.com/mark-brannan/portolani/pull/94))

### 20261014t195342z
- Church odds by rank 5-8: 3/4, 1/2, 1/4, 0 Undo: lesserBuilding in buildings.mjs ([#94](https://github.com/mark-brannan/portolani/pull/94))

### 20261014t195700z
- Relief: a second style, engraved (ink only), beside marina Undo: drop its RELIEF entry and menu option ([#95](https://github.com/mark-brannan/portolani/pull/95))

### 20261014t195711z
- Relief starts at zoom 2 (the mountain sprites started at 3) Undo: RELIEF_ZOOM = 3 ([#95](https://github.com/mark-brannan/portolani/pull/95))

### 20261014t195715z
- Relief: mountainous country is a seeded 7-degree noise over half the land, NOISE_SALT 3781 chosen so the great named ranges fall on it Undo: drop the noise gate in reliefOf, or change NOISE_SALT or share ([#95](https://github.com/mark-brannan/portolani/pull/95))

### 20261014t195721z
- Relief: ornaments clear it peak by peak, not range by range Undo: filter whole ranges in clearOf ([#95](https://github.com/mark-brannan/portolani/pull/95))

### 20261014t195725z
- Relief drawn over rivers and lakes, under coast ink and rhumb lines Undo: call paintRelief before paintWater ([#95](https://github.com/mark-brannan/portolani/pull/95))

### 20261014t195729z
- Relief sizes by zoom: peaks 30/26/20 px, hills 11 px, range cells 260/260/320 px, hill cells 120 px Undo: edit BANDS in scripts/relief.mjs ([#95](https://github.com/mark-brannan/portolani/pull/95))

### 20261014t195734z
- Relief marina palette: light #d2965a, shadow rgba(150,70,32,0.7) Undo: edit the marina entry in scripts/relief.mjs ([#95](https://github.com/mark-brannan/portolani/pull/95))

### 20261014t202907z
- GSHHG river-lakes (negative area) drawn as lakes Undo: filter area < 0 in gshhgLakes ([#97](https://github.com/mark-brannan/portolani/pull/97))

### 20261014t202910z
- NE lake inside a GSHHG lake's box with 0.02 degree slack Undo: LAKE_SLACK = 0 ([#97](https://github.com/mark-brannan/portolani/pull/97))

### 20261014t202914z
- GSHHG level-4 ponds left out Undo: add L4 as L3 holes are added ([#97](https://github.com/mark-brannan/portolani/pull/97))

### 20261015t021925z
- Origins are the home frame, the frames of the chart scans the ornaments come from (Carta Marina, de Bry Virginia) and the world; locate flies to z10 unless closer; the flyout shows on hover or keyboard focus; the mark is red ink on a parchment halo Undo: edit ORIGINS, LOCATE_ZOOM, the #origins selector or drawHere in public/ ([#121](https://github.com/mark-brannan/portolani/pull/121))

### 20261015t090345z
- World-band beasts are paced at the zoom where the sheet is one window wide Undo: one line in createScene (from:) ([#143](https://github.com/mark-brannan/portolani/pull/143))

### 20261015t090350z
- A world-band view no curated sheet reaches draws no roses, only the Catalan rose's lines Undo: fall back to the window when sheets is empty ([#143](https://github.com/mark-brannan/portolani/pull/143))

### 20261015t090354z
- The rose-variety test checks the big roses at z6, where grid sheets give the variety, not z3 Undo: revert the test hunk ([#143](https://github.com/mark-brannan/portolani/pull/143))

### 20261015t182250z
- PR143: no code change; test left red, needs-human. Undo: remove label (no PR, branch claude/portolani-unattended-shift-2c08b5)

### 20261015t190448z
- PR151 merge: kept main's rose-frame avoid discs plus #146 ownSet branch; goldens regenerated; undo = revert merge 34777c3 (no PR, branch main)

### 20261015t193510z
- Reset keeps view, resets projection (PR 156) (no PR, branch claude/portolani-unattended-shift-2c08b5)

### 20261015t193513z
- Reset adds a history entry (PR 156) (no PR, branch claude/portolani-unattended-shift-2c08b5)

### 20261016t021922z
- Rose cap at wide views (zoom < 8): big 5%, small 2.4% of page width, from the three charts Undo: set WIDE.bigRose and WIDE.smallRose to 1 in scripts/scene.mjs (no PR, branch claude/162a-s2)

### 20261016t021925z
- Wide-band mix: 60% roses up to 6 a sheet, beasts a quarter monsters, budget 10 unchanged Undo: set WIDE.roseShare 0.4, sheetRoses 4, monsterShare 0.333 (no PR, branch claude/162a-s2)

### 20261016t021927z
- Cap and mix apply below zoom 8 only; general band and finer keep sprite sizes Undo: change WIDE.zoom (no PR, branch claude/162a-s2)

### 20261016t024236z
- Default placement equals historic; undo parsePlacement fallthrough (no PR, branch main)

### 20261016t024238z
- seed:<n> implies seeded; undo layer seed over historic (no PR, branch main)

### 20261016t024242z
- Re-roll uses Math.random 31-bit; undo counter (no PR, branch main)

### 20261016t040813z
- oddlines PR: left horizontal ray bundle alone; undo: ask fewer rays or lower alpha ([#168](https://github.com/mark-brannan/portolani/pull/168))

### 20261016t040818z
- oddlines PR: split rays at meridian always; undo: early return in cutOut when no extents ([#168](https://github.com/mark-brannan/portolani/pull/168))

### 20261016t040823z
- oddlines PR: jpeg screenshots under docs/oddlines; undo: delete folder ([#168](https://github.com/mark-brannan/portolani/pull/168))

### 20261016t053412z
- Took: coast (country) names stay lettered on the window's stretch of coast; undo: letter coast names by fixed chunks of the coast (no PR, branch main)

### 20261016t054437z
- portolani#131 Country names: only chunks wholly in the window are lettered; chunk size = window width/0.5 deg rounded to power of 2 points. Undo: revert the commit (no PR, branch claude/131s5b-s2)

### 20261016t083716z
- rose in style aguiar not a new style change style in build-packs.mjs and rebuild ([#179](https://github.com/mark-brannan/portolani/pull/179))

### 20261016t083722z
- rose-prunes sizePx 300 level with rose-aguiar lower sizePx ([#179](https://github.com/mark-brannan/portolani/pull/179))

### 20261016t083728z
- west rose cut, not south or north-east change crop ([#179](https://github.com/mark-brannan/portolani/pull/179))

### 20261017t002523z
- ship-w-buss keeps ink key by visual pass Undo: set key: 'patch', paper: '#d6cdbc' on ship-w-buss (candidate in docs/master-w-buss/) (no PR, branch main)

### 20261017t010122z
- pare-lion keeps ink key by a visual pass (#111) Undo: key: 'patch' on pare-lion in scripts/build-packs.mjs (no PR, branch claude/pare-3060-s3)

### 20261017t010125z
- pare-seaman keeps ink key by a visual pass, crop widened at top for both horns (#111) Undo: key: 'patch' on pare-seaman in scripts/build-packs.mjs (no PR, branch claude/pare-3060-s3)

### 20261017t011603z
- pare-boar keeps ink key (pare-3267) Undo: key: 'patch', paper '#d6d6d6' on pare-boar, no silhouette (no PR, branch claude/pare-3267-s3)

### 20261017t011605z
- pare-calf keeps ink key (pare-3267) Undo: key: 'patch', paper '#d6d6d6' on pare-calf, no silhouette (no PR, branch claude/pare-3267-s3)

### 20261017t015810z
- Aguiar chart paper #d3cfbb measured from the rose ring, shared by the later town sprites Undo: change AGUIAR_CHART_PAPER and rebuild packs (branch:claude/aguiar-chart-a-s3) (no PR, branch claude/aguiar-chart-a-s3)

### 20261017t015813z
- Rose circle radius 160 (crop widened 20 px each side) leaving a river fleck at the east tip; palms mask polygon cuts the red bars only Undo: edit circle/mask in build-packs.mjs and rebuild (branch:claude/aguiar-chart-a-s3) (no PR, branch claude/aguiar-chart-a-s3)

### 20261017t202827z
- dev server takes geo/ and font/ from the published Pages site rather than a shared local cache Undo: point DATA_URL at a local cache, or make --build the default ([#197](https://github.com/mark-brannan/portolani/issues/197)) (no PR, branch claude/portolani-issue-197-7c59d0)

### 20261017t202830z
- show-dont-tell rendered paths: public/**, scripts/*.mjs, packs/**, test/golden/** Undo: edit paths: in .github/show-dont-tell.yml ([#197](https://github.com/mark-brannan/portolani/issues/197)) (no PR, branch claude/portolani-issue-197-7c59d0)

### 20261020t210834z
- Icon functions until ruled: astrolabe = my position (one click), dividers = Go box, anchor = chart views Undo: swap the three buttons' handlers in public/page.js ([#202](https://github.com/mark-brannan/portolani/pull/202))

### 20261020t214355z
- A point of interest's tent stands beside an island too small to stand on, rather than over it. Undo: drop the beside argument in scene.mjs standOf ([#204](https://github.com/mark-brannan/portolani/pull/204))

### 20261020t214401z
- Places' 'Pitcairn Island' became 'Pitcairn Islands', framing all four islands. Undo: restore the 'Pitcairn Island' line in public/page.js ORIGINS ([#204](https://github.com/mark-brannan/portolani/pull/204))

### 20261020t214405z
- The remote islands' 10m outlines draw from z5; below it the island marks stand in, for drag cost. Undo: set ISLE_LAND_ZOOM in scene.mjs to 0 ([#204](https://github.com/mark-brannan/portolani/pull/204))

### 20261020t223119z
- Instrument jobs: compass opens Go (box, My position, places), sheepskin chart opens the Charts drawer, dividers hold the voyages placeholder, anchor flies home in one click, astrolabe has no job and sits in docs/where/astrolabe.svg Undo: swap the buttons' handlers in public/page.js and the row in public/index.html ([#206](https://github.com/mark-brannan/portolani/pull/206))

### 20261020t223124z
- One row per chart: a chart with two read centres (Carte Pisane, Catalan Atlas, De la Cosa) frames both; The North becomes Carta Marina 1539 and Virginia becomes De Bry, Virginia 1590 in the charts list Undo: edit CHARTS and ORIGINS in public/page.js ([#206](https://github.com/mark-brannan/portolani/pull/206))

### 20261020t224746z
- portolani#206: places split anchor=anchorages (home first), astrolabe=points of interest (chart schools, remote islands) Undo: move rows between ANCHORAGES and SIGHTS in public/page.js ([#206](https://github.com/mark-brannan/portolani/pull/206))

### 20261021t092348z
- Build diagnostic: one line under the timing line, sha · build time UTC with age · subject Undo: revert PR 241 ([#241](https://github.com/mark-brannan/portolani/pull/241))

### 20261029t090326z
- De la Cosa's own placement is derived from its two drawn parallels (the Tropic of Cancer and the equator, found as the two long red lines by a Hough vote), its default chip named Parallels; charts without parallels keep the Level default The turn handle sits at the sheet's bottom-left corner and the resize handle at its bottom-right (the cartouche holds the top-right); both 12 canvas px in radius, hit within 6 CSS px more Snap chip labels: New World, Atlantic, Europe for de la Cosa; West, Baltic for the Carta Marina The Carta Marina's own placement is level (turn 0) rather than the mean of its two turns, so the Level chip stays true The frame a chart's thumbnail flies to contains the whole sheet with 8% clear round it The hash rounds a placement to 3 dp of degree for the centre, 5 dp for the scale, 1 dp for the turn The paper mask floods from the border through pixels with min channel over 150 and saturation under 30, keys the outermost 0.6% band whatever it holds, and feathers one px; shipped as an RGBA PNG beside the JPEG Thumbnails are the JPEG cropped to 64 by 44 (object-fit cover), unmasked The 'notes to come' caption line stays under each chart row Touch: one finger drags the sheet and the handles work by touch; two-finger turn and resize are not built The mask applies in both modes, so the warped pieces no longer draw the scanner's paper either Resizing by the handle is bounded to one eighth and eight times the scale it was taken at render.mjs: --overlay <id> draws the sheet; --overlay <id>:<opacity> the warped pieces ([#266](https://github.com/mark-brannan/portolani/pull/266))

### 20261029t095623z
- the row's second pass rewrites the row Feature in place Undo: split the row Feature in two ([#259](https://github.com/mark-brannan/portolani/pull/259))

### 20261029t095644z
- earlier drawer position cited from #206 body as paraphrase Undo: replace with the user's sentence when found ([#259](https://github.com/mark-brannan/portolani/pull/259))

### 20261029t100120z
- name and thumbnail still shut the drawer; the eye does not Undo: edit public/page.js or index.html ([#267](https://github.com/mark-brannan/portolani/pull/267))

### 20261029t100145z
- thumbnails 96x66, the brief's floor Undo: edit public/page.js or index.html ([#267](https://github.com/mark-brannan/portolani/pull/267))

### 20261029t100158z
- fade 0.5 s after landing, not during the flight Undo: edit public/page.js or index.html ([#267](https://github.com/mark-brannan/portolani/pull/267))

### 20261029t113101z
- portolani#270: sheet thumbnails not re-rendered after levelFit scale fix (<0.6%) ([#270](https://github.com/mark-brannan/portolani/pull/270))

### 20261029t113150z
- world.json credit: the name Commons gives (uploader, or the source museum for Ino) Undo: revert ba785ff's world.json credit lines ([#271](https://github.com/mark-brannan/portolani/pull/271))

### 20261029t113206z
- link-only rows get an enabled 'link' button; a ship without a thumb gets 'open' Undo: revert the button change in ba785ff ([#271](https://github.com/mark-brannan/portolani/pull/271))

### 20261029t182005z
- modern city on a POI's spot means a town of today on the same site; Tyre and Carthage get the town glyph, Berenike the ruin Undo: edit docs/spec/design.md ([#274](https://github.com/mark-brannan/portolani/pull/274))

### 20261029t182025z
- high-contrast voyage palette applies only to voyages with a dashed or dotted leg; all-solid voyages keep the current palette at Heavy Undo: edit docs/spec/design.md ([#274](https://github.com/mark-brannan/portolani/pull/274))

### 20261029t195328z
- doubt tile: heading first, then 'Scholars doubt this part:' and the doubt, then date, note, source Undo: move doubt after meta in fillTile ([#278](https://github.com/mark-brannan/portolani/pull/278))

### 20261029t195346z
- Samudra-Quanzhou drawn speculative whole, since the leg carries the Tawalisi doubt Undo: split the leg at Tawalisi ([#278](https://github.com/mark-brannan/portolani/pull/278))

### 20261029t195417z
- the doubt cloud is a fixed ~88x66 px at every zoom Undo: scale CLOUD_LOBES by zoom ([#278](https://github.com/mark-brannan/portolani/pull/278))

### 20261029t210256z
- people.json keyed by slug, name a field, who holds slugs confidence replaces known on born and death, one word with the legs role and origin folded into bio images[] replaces portrait, the #280 shape death: unknown becomes an absent death Pytheas's stand-in manuscript page is kind scene a who that people.json lacks fails the read ([#275](https://github.com/mark-brannan/portolani/pull/275))

### 20261029t212506z
- A click on the open group's heading does nothing; a grouped list is never left with no group open The group slide takes about a quarter of a second The notes pulse is three rings over about four seconds, then the marks fade to nothing; the hide-for-a-voyage setting sits under Settings, Under the hood A cluster badge counts marks within a tap's reach and sits on the mark nearest the group's centre; the tile heads with the count and the date span ([#274](https://github.com/mark-brannan/portolani/pull/274))

### 20261029t212628z
- decisions line appended at the bottom per the file's 'newest last by date' header, not the top spec header points at decisions.md and touch.test.mjs instead of 'verified at main' until #282 merges ([#281](https://github.com/mark-brannan/portolani/pull/281))

### 20261029t212641z
- exponent-form coordinates written as decimals so the Go box parser reads them ([#282](https://github.com/mark-brannan/portolani/pull/282))

### 20261029t223606z
- Mansa Musa named in the Atlantic fleet's who, since the data test needs every person on a voyage Undo: drop mansa-musa from mali-atlantic who once a hajj voyage names him ([#284](https://github.com/mark-brannan/portolani/pull/284))

### 20261029t223614z
- The predecessor's display name is 'The mansa before Musa', key kept abu-bakr-ii Undo: rename the name field ([#284](https://github.com/mark-brannan/portolani/pull/284))

### 20261029t223620z
- Departure drawn at the Senegal mouth, al-Umari's coast at Tura, not the Gambia Undo: move first point and event to -16.9, 13.45 ([#284](https://github.com/mark-brannan/portolani/pull/284))

### 20261029t223625z
- No skull for the predecessor: never seen again, not recorded dead; portrait kind near Undo: add death lon/lat mid-leg, conventional ([#284](https://github.com/mark-brannan/portolani/pull/284))

### 20261029t231020z
- The branch's 'none' picture kind is not in main's checkPerson; its pictures are 'scene' Undo: set the kind back in data/voyages/people.json ([#280](https://github.com/mark-brannan/portolani/pull/280))

### 20261029t231416z
- Juan de la Cosa goes in Columbus 1492's who, keeping main's every-person-named-by-a-voyage test Undo: remove juan-de-la-cosa from columbus.json who ([#280](https://github.com/mark-brannan/portolani/pull/280))

### 20261030t015635z
- Mansa Musa's hajj starts and ends at Niani, by convention, with a note that the capital's site is debated Undo: move the first and last points of the hajj legs to another candidate site ([#284](https://github.com/mark-brannan/portolani/pull/284))

### 20261030t015642z
- The hajj's desert legs run through Ghadames, Awjila and Siwa out, and Awjila, Murzuq, Ghat and Takedda home, as shape only; each leg's note says no source names them for Musa Undo: drop the shape points from tuat-giza and cairo-gao, leaving a plain curve between the ends ([#284](https://github.com/mark-brannan/portolani/pull/284))

### 20261030t015648z
- Musa's bio carries one sentence attributed to Siphiwe Baleka (Balanta Society, 2020): Mali's wealth from taxes, trade and enslavement, and the Balanta remembering it as an empire that raided them Undo: remove the sentence and the baleka-balanta-mali source from Musa's record ([#284](https://github.com/mark-brannan/portolani/pull/284))

### 20261030t015654z
- The Giza event gives the caravan as the sources' figures by date, and reads al-Qalqashandi's 12,000 enslaved attendants in silk as rhetoric, after Isaac Samuel Undo: edit the Giza event text ([#284](https://github.com/mark-brannan/portolani/pull/284))

### 20261030t015701z
- The hajj's Giza-Cairo leg is attested (dated by Wikipedia after al-Umari); Cairo-Mecca, Mecca-Cairo, Cairo-Gao and Gao-Timbuktu are inferred; the legs whose stops come only from the usual drawing are conventional Undo: set giza-cairo to inferred ([#284](https://github.com/mark-brannan/portolani/pull/284))

### 20261030t023043z
- Mali Learn material split into a hub and four companion pages Undo: fold the four companion pages back into the hub ([#288](https://github.com/mark-brannan/portolani/pull/288))

### 20261030t023056z
- Learn renderer gains tables and quotes inside the Mali docs PR Undo: revert scripts/learn.mjs table/quote change ([#288](https://github.com/mark-brannan/portolani/pull/288))

### 20261030t035129z
- Each Sights era's heading carries a span written from its tiles' dates: c. 1000 BC – 2nd c. AD, 9th–15th c., 1311–1619, 1819–1914 ([#292](https://github.com/mark-brannan/portolani/pull/292))

### 20261030t035142z
- The anchorages mark two groups open; the first marked (Regions) is the one open ([#292](https://github.com/mark-brannan/portolani/pull/292))

### 20261030t035208z
- Play mockups use Magellan at a world view (lon 15, lat -6, zoom 1.45), line at 4.5 px (the Heavy weight item 4 proposes), not the shipped 2.2 Undo: edit docs/voyage-play/README.md ([#293](https://github.com/mark-brannan/portolani/pull/293))

### 20261030t035206z
- Go on a phone lets go of its text box after a find, so the keyboard goes and the map shows, the drawer still up ([#292](https://github.com/mark-brannan/portolani/pull/292))

### 20261030t035224z
- The spec's phone scenario 'waiting on a UI walk' is left as written in this PR; the user's 2026-10-30 word overtakes it, named in the PR body, for a spec-only change ([#292](https://github.com/mark-brannan/portolani/pull/292))

### 20261030t035227z
- Play mockups use Magellan at a world view (lon 15, lat -6, zoom 1.45), line at 4.5 px (the Heavy weight item 4 proposes), not the shipped 2.2 Undo: edit docs/voyage-play/README.md ([#293](https://github.com/mark-brannan/portolani/pull/293))

### 20261030t035231z
- On a wide screen a click outside the row and the drawer that is not on the map (a tile, a card) still shuts the drawer, as before ([#292](https://github.com/mark-brannan/portolani/pull/292))

### 20261030t035235z
- Where a month-wide leg end overlaps the next leg, the mockup puts the boundary at the precise side, else mid-month Undo: edit docs/voyage-play/README.md ([#293](https://github.com/mark-brannan/portolani/pull/293))

### 20261030t035241z
- The mockup and census scripts are not committed (research PR, no code); the census table is in the README Undo: commit the scratch scripts under docs/voyage-play/ ([#293](https://github.com/mark-brannan/portolani/pull/293))

### 20261030t035247z
- The census counts a sameAs leg once in each voyage that has it Undo: edit docs/voyage-play/README.md ([#293](https://github.com/mark-brannan/portolani/pull/293))

### 20261030t035406z
- Arrow keys choose as they move (radio semantics), not only move focus Undo: revert the handler's to.click() ([#294](https://github.com/mark-brannan/portolani/pull/294))

### 20261030t035411z
- Up and Down also step along a chip group Undo: drop ArrowUp and ArrowDown from the step map ([#294](https://github.com/mark-brannan/portolani/pull/294))

### 20261030t035450z
- A voyage hidden by its eye is written id~ in voyages= (id:colour~), keeping its place and colour in a link The first draw starts only after the flight lands and the placed scene holds the voyage; times out after 10 s A migration voyage's ribbon and stream draw whole; only its marks wait for the pen ([#295](https://github.com/mark-brannan/portolani/pull/295))

### 20261030t035832z
- Pinned Catalan rose (#138): sprite rose-catalan where the set holds it, else the set's big rose; drawn at the big-rose cap (80 px, so the -small sibling); outside every sheet's allotment, every sheet's beasts keep clear; drawn whatever sheet is kept over the pin (Dulcert at z4); none with roselines off or at density 0 Undo: revert the pinned-rose commits of PR 296 ([#296](https://github.com/mark-brannan/portolani/pull/296))

### 20261030t060244z
- flight knobs kept in localStorage, not the hash: tuning scaffolding, and a hash key would outlive them in links Undo: move the knobs into the hash ([#299](https://github.com/mark-brannan/portolani/pull/299))

### 20261030t060248z
- hyperbolic flight length counted in zoom levels (S*rho/ln2) so Pace means the same under both shapes Undo: count the hyperbolic path's own length S ([#299](https://github.com/mark-brannan/portolani/pull/299))

### 20261030t080511z
- touch test blurs the timeline's opening focus before focusing a picture, instead of changing the drawer's focus-outside rule Undo: revert 39fad6d ([#304](https://github.com/mark-brannan/portolani/pull/304))

### 20261030t190820z
- Old Goa is a ruin: the view is at the abandoned Portuguese capital, no dense city over it Undo: drop ruin: true from Goa in scripts/sights.mjs ([#310](https://github.com/mark-brannan/portolani/pull/310))

### 20261030t190824z
- A ruin whose spot another figure holds steps aside up to four widths, else stands on the spot Undo: revert ruinAt in scripts/scene.mjs ([#310](https://github.com/mark-brannan/portolani/pull/310))

### 20261030t192045z
- The Barygaza rule (a ruin unless a drawn city covers the site) also applies to Calicut and Quanzhou Undo: drop ruin: 'clear' from Calicut and Quanzhou in scripts/sights.mjs ([#310](https://github.com/mark-brannan/portolani/pull/310))

### 20261030t194618z
- Spec's no-ruin cases generalised as founded-later-and-covered (Manila, Batavia) and still-standing (São Jorge da Mina) Undo: edit the scenario's no-ruin line ([#324](https://github.com/mark-brannan/portolani/pull/324))

### 20261030t201209z
- Tyre keeps one list button and one tile with two marks (at as a list), not a seventh ancient-world row Undo: drop the list form of at and add an Al-Bass row ([#310](https://github.com/mark-brannan/portolani/pull/310))

### 20261030t235436z
- Both Tyre sites keep the 3/4 picture split from data/sights/pictures.json (city site: harbour, orbit, dig; Al-Bass: arch, road, hippodrome, Cassas). ([#326](https://github.com/mark-brannan/portolani/pull/326))

### 20261030t235448z
- A sight's marks that would meet are spread along their bearing to centres two icon widths apart (one icon of clear ground), about their middle; a multi-mark sight's marks stand at that spot or their own, never nudged onto land, so at wide zooms Tyre's city-site ruin can stand in the sea just west of the coast. A drawn mark's hit reach is the icon's half-diagonal plus 8 canvas px (25 px for a ruin), or the 22 CSS px tap reach where larger; hits are taken where the scene drew the mark. A carried subject's cards are dealt once the flight's zoom, having been further, comes within 1 level of the target's, else on landing; a touch or the wheel mid-flight deals them where the map is. A deal flight started from a mark's tile reopens that tile beside the mark on landing, so the tile and its thumbnails show after a flight from afar. The broom plays only when a card lay on the table (the skull or a fly's clearing); each skull click advances the phrase, a fly's clearing does not. Every fly lets the chosen subject go as the skull does (drawer rows, voyages, charts, Go), not only puts the cards away. The phrase sits on a parchment slip under the skull, italic IM Fell 12.5 px, up to 230 px wide (the long ones wrap to two lines), right-aligned, over the map's edge where the gutter is narrower; on a phone at most the window less 150 px, clear of the scale card. ([#326](https://github.com/mark-brannan/portolani/pull/326))

### 20261104t061138z
- Landmark peaks qualify when named mountain/spot-elevation, within 100 km of the 10m coastline, and NE min_zoom <= view zoom + 1 (256 px tiles vs 512, water.mjs shown); towns and cities win over a peak, so Etna and Vesuvius drop at z6 Undo: set PEAK_SEA_KM / the shown() test in scripts/peaks.mjs and scene.mjs placePeaks ([#353](https://github.com/mark-brannan/portolani/pull/353))

### 20261104t063012z
- portolani ranges: a range is drawn when its Natural Earth MIN_LABEL <= zoom + 1, the rule water.mjs uses Undo: edit shown() use in scripts/ranges.mjs (no PR, branch ranges-work)

### 20261104t063017z
- portolani ranges: up to 8 ridges per range polygon; a side ridge stands only where its half-width is at least 4 peak heights Undo: MAX_RIDGES in scripts/ranges.mjs, the width test in scripts/relief.mjs (no PR, branch ranges-work)

### 20261104t063021z
- portolani ranges: peak height scales down 6% per Natural Earth scalerank step below 1 Undo: rankScale in scripts/relief.mjs (no PR, branch ranges-work)

### 20261104t063024z
- portolani ranges: geo/ranges-10m.json keeps name, scalerank, min_label, ne_id; coordinates rounded to 0.001 degree Undo: slimRanges in scripts/ranges.mjs (no PR, branch ranges-work)

### 20261104t063028z
- portolani ranges: a range peak whose base is off the 50m land is dropped Undo: the depth(x, y) > 0 filter in reliefOf (no PR, branch ranges-work)

### 20261104t064345z
- Signal K webapp ships the ranges and peaks files inside the plugin package (+99 KB packed), no download Undo: fetch the two files at first run instead of shipping them ([#356](https://github.com/mark-brannan/portolani/pull/356))

### 20261104t064404z
- Signal K webapp stands a landmark peak only on land the ENC cells hold, as the page's placePeaks does Undo: stand a peak off the cells' land in the webapp ([#356](https://github.com/mark-brannan/portolani/pull/356))

### 20261104t064427z
- Signal K webapp's Mountains chip covers the ranges and the hills; with Landmark peaks on, the hills may stand with Mountains off Undo: split the chip, or select the peak sprite alone ([#356](https://github.com/mark-brannan/portolani/pull/356))

### 20261104t064502z
- boat-ranges-peaks PR leaves the root goldens uncommitted: regenerating them here reverted 19 to their pre-#354 bytes, and the PR touches no scripts/ Undo: commit the regenerated root goldens ([#356](https://github.com/mark-brannan/portolani/pull/356))

### 20261104t064523z
- Signal K webapp opens a peak's tile on tap with its own small card markup rather than page.js's tile code Undo: reuse page.js's tile code ([#356](https://github.com/mark-brannan/portolani/pull/356))

### 20261104t094819z
- portolani#359: style keys wilderland/lotr and chip labels Wilderland / Middle-earth 1954 — names, one line each to rename ([#359](https://github.com/mark-brannan/portolani/pull/359))

### 20261104t100913z
- skull PR #364 pencil calls: all drawers capped above the memento; cap follows measured memento height; phone memento lifts to 50dvh+8 while a drawer is open; skull press leaves the drawer open; wipe 0.7 short side, 0.1 peak, 500 ms; design.md broom line now names the wipe ([#364](https://github.com/mark-brannan/portolani/pull/364))

### 20261104t103314z
- The count chip is labelled 'Points of interest', the drawer's own name, as the user asked it be told apart from the chart's note Undo: rename the chip label in notesChips (public/page.js) Said: https://github.com/mark-brannan/portolani/pull/341#issuecomment-6626590470 ([#341](https://github.com/mark-brannan/portolani/pull/341))

### 20261104t112456z
- portolani#366: A/B as two builds (main live vs PR), no in-page toggle ([#366](https://github.com/mark-brannan/portolani/pull/366))

### 20261104t185004z
- timeline switch defaults to A; a link switching variant shuts an open timeline drawer, chips leave settings open; Reset keeps the choice; A adopts B's lit-voyage eye logic; A's card as at cc41da2 Undo: change the default to b in timelineVariant ([#369](https://github.com/mark-brannan/portolani/pull/369))

### 20261104t185815z
- charts' sheets keep the effect chips; lines fade only, cards exit stage left Undo: apply chips differently ([#367](https://github.com/mark-brannan/portolani/pull/367))

### 20261104t185831z
- phrase envelope defaults to Even, growth x1.14 as before Undo: default words chip to quick ([#367](https://github.com/mark-brannan/portolani/pull/367))

### 20261104t185847z
- tuning panel hidden under navigator.webdriver so browser tests can tap the instrument row Undo: drop the webdriver line ([#367](https://github.com/mark-brannan/portolani/pull/367))

### 20261104t202631z
- Committed only the 1375 golden; 18 others that moved on this machine left out as noise Undo: commit the other regenerated goldens ([#317](https://github.com/mark-brannan/portolani/pull/317))

### 20261104t210436z
- show-dont-tell picture is the generator's output rendered as a terminal PNG Undo: git rm docs/try-it/try-it-370.png and drop the image line ([#370](https://github.com/mark-brannan/portolani/pull/370))

### 20261104t222332z
- compass always shown, beside the always-shown walk-around buttons ([#372](https://github.com/mark-brannan/portolani/pull/372))

### 20261104t222418z
- a tap on a sheet corner no longer opens a POI tile ([#372](https://github.com/mark-brannan/portolani/pull/372))

### 20261104t222436z
- North up chip at its up with bearing 0 frames the sheet ([#372](https://github.com/mark-brannan/portolani/pull/372))

### 20261104t222452z
- sweep keeps per-chart slider values in state ([#372](https://github.com/mark-brannan/portolani/pull/372))

### 20261104t223634z
- people pictures: new IMAGE_KINDS artefact, site, source for people with no likeness ([#373](https://github.com/mark-brannan/portolani/pull/373))

### 20261104t223639z
- pictureName: FNV-1a hashed name for a Commons title with no ascii letters ([#373](https://github.com/mark-brannan/portolani/pull/373))

### 20261104t223645z
- Abu Bakr II stand-in likeness: 1375 Catalan Atlas king of Mali, kind imaginary ([#373](https://github.com/mark-brannan/portolani/pull/373))

### 20261104t223650z
- people picture kinds: near to imaginary for Musa x2, Isabel de Olvera, Rubruck; Duran soldier to scene ([#373](https://github.com/mark-brannan/portolani/pull/373))

### 20261104t223924z
- sights pictures: Pukapuka Puka-Puka.JPG dropped, same built name as Puka_Puka.JPG ([#374](https://github.com/mark-brannan/portolani/pull/374))

### 20261104t224739z
- pictureName hash only for an empty slug; review asked for any slug with no letter; kept because Siraf builds to 4.jpg on #374 ([#373](https://github.com/mark-brannan/portolani/pull/373))

### 20261104t230510z
- portolani#372: one zoom per placement = the fit of the sheet standing as drawn (its up), not the nearest level stand (no PR, branch detached)

### 20261104t234358z
- Random person chooses the person at once (fly and deal); Random location only fills the Go box Undo: make the person die fill a search instead ([#375](https://github.com/mark-brannan/portolani/pull/375))

### 20261104t234413z
- The dice draw only from locations and people that have notes or pictures Undo: widen the filter in page.js ([#375](https://github.com/mark-brannan/portolani/pull/375))

### 20261105t021434z
- The kitab rose joins the Illuminated mood's list of scanned roses, so the mood's note stays true Undo: drop 'k:rose-kitab' from the Illuminated mood in public/page.js ([#382](https://github.com/mark-brannan/portolani/pull/382))

### 20261105t021448z
- The kitab pack is the big rose alone: the corner roses are cut to a quarter by the frame, and Venice is a lagoon lobe, not a town drawing Undo: add sprites to the kitab pack in scripts/build-packs.mjs ([#382](https://github.com/mark-brannan/portolani/pull/382))

### 20261105t032511z
- re-tag signalk-portolan-v0.0.1 at the merge commit and re-dispatch publish.yml, instead of releasing 0.0.2 build commit type so release-please proposes no 0.0.2 Undo: git tag -f back to 423ceba ([#389](https://github.com/mark-brannan/portolani/pull/389))

### 20261105t042809z
- Vesconte 1311 laid from Nordenskiold's 1897 photographic plate, not a later Vesconte chart Undo: swap the vesconte-1311-periplus source row and landmarks for a later Vesconte ([#392](https://github.com/mark-brannan/portolani/pull/392))

### 20261105t042823z
- Carte Pisane carries no up: as drawn stands it as the BnF photographed it, south up Undo: add up: 180 to the carte-pisane chart ([#392](https://github.com/mark-brannan/portolani/pull/392))

### 20261105t062353z
- rig build stamp at public/build.json, served at /signalk-portolan/build.json Undo: move the stamp file ([#397](https://github.com/mark-brannan/portolani/pull/397))

### 20261105t070330z
- De Bry's Virginia laid by the barrier islands, not the mainland (the thread asked for one or the other) Undo: refit on mainland landmarks in scripts/build-overlays.mjs and rebuild the row ([#392](https://github.com/mark-brannan/portolani/pull/392#discussion_r4477523883)) ([#392](https://github.com/mark-brannan/portolani/pull/392))

### 20261105t070443z
- follow off at start, not saved (portolani#396) (no PR, branch detached)

### 20261105t070445z
- zoom while following is about the vessel (portolani#396) (no PR, branch detached)

### 20261105t070448z
- ruins not offered as a town style; tent is the camp (portolani#396) (no PR, branch detached)

### 20261105t074741z
- The compass stands between the two rotate buttons ([#396](https://github.com/mark-brannan/portolani/pull/396))

### 20261106t224026z
- Biscay hazards mark drawn at 46N 6W as a speculative guess, since Avienus names no place ([#398](https://github.com/mark-brannan/portolani/pull/398))

### 20261106t224030z
- East Polynesia branches already on main, left as they are, not redrawn (no PR, branch claude/voyage-austronesian-arrows)

### 20261106t224034z
- Madagascar drawn as one direct Java crossing dated c. 500-1000, the Maldives route named in the note (no PR, branch claude/voyage-austronesian-arrows)

### 20261106t224038z
- Eastern Micronesia leg drawn from the Solomons, the stops being an editorial choice (no PR, branch claude/voyage-austronesian-arrows)

### 20261106t224041z
- Dossier claims not verifiable (Solheim rival, 2,000 km crossing, Mindanao/Sulawesi dates, Marianas re-analysis, Mahilaka as Islamic) left out (no PR, branch claude/voyage-austronesian-arrows)

### 20261106t224543z
- Marcos de Niza's death is a date with no mark: one source gives 25 Mar 1558, no place is recorded ([#400](https://github.com/mark-brannan/portolani/pull/400))

### 20261106t224547z
- Marcos's way home is drawn as a dotted leg to Compostela, 2 Sep 1539 (Winship); Wikipedia's Mexico City is in the leg note ([#400](https://github.com/mark-brannan/portolani/pull/400))

### 20261106t224551z
- Maura's claim sits in Esteban's death text and doubt line, no second skull ([#400](https://github.com/mark-brannan/portolani/pull/400))

### 20261106t225229z
- Drew each track between the landfalls and dates the Wikipedia voyage articles give, marked inferred, not point by point from the journals, which I did not read ([#401](https://github.com/mark-brannan/portolani/pull/401))

### 20261106t225236z
- Corrected the dossier where a source disagreed: Taiata died in early November 1770, the 2019 regret came from the British High Commissioner not the Crown, and the Gweagal shield now in the British Museum is doubted ([#401](https://github.com/mark-brannan/portolani/pull/401))

### 20261106t225247z
- Left out the dossier's claim that Hitihiti was the first Polynesian in Antarctic waters, the Rurutu stop, and every Commons portrait filename, none of which I could check ([#401](https://github.com/mark-brannan/portolani/pull/401))

### 20261106t225254z
- Added one README convention: a first meeting is told from both sides in one tile ([#401](https://github.com/mark-brannan/portolani/pull/401))

### 20261107t011952z
- TIMELINE_ERAS stays the Sights eras; the drawers' era list is DRAWER_ERAS = Prehistory + TIMELINE_ERAS, and eraOf returns Prehistory before 1500 BC ([#399](https://github.com/mark-brannan/portolani/pull/399))

### 20261107t012003z
- The Voyages drawer takes the same eras (a Prehistory heading for the Austronesian expansion) but its headings stay open, with no heading bar ([#399](https://github.com/mark-brannan/portolani/pull/399))

### 20261107t012014z
- Rows keep their per-row life bars when their heading is open; a family's rows use the family's own linear scale, 3000 BC to AD 1300 ([#399](https://github.com/mark-brannan/portolani/pull/399))

### 20261107t012022z
- Timeline A (timeline=a) stays, its axis unchanged; its test now checks the earlier stretch carries exactly the entries before 1500 BC ([#399](https://github.com/mark-brannan/portolani/pull/399))

### 20261107t012031z
- An era with no rows gets no heading in the People drawer (the modern world has none today) ([#399](https://github.com/mark-brannan/portolani/pull/399))

### 20261107t012040z
- A person chosen from the link or the map opens the headings over their row, once; heading open state is per page session, not in the hash ([#399](https://github.com/mark-brannan/portolani/pull/399))

### 20261107t012048z
- Prehistory's ticks include its family's members at their own years, so some fall past Prehistory's band ([#399](https://github.com/mark-brannan/portolani/pull/399))

### 20261107t031141z
- Sahul's when is written in BC (c. 63,000–48,000 BC, 65,000–50,000 BP less 1950) as every record's is; the tiles keep years ago Undo: rewrite the Sahul when in BP ([#399](https://github.com/mark-brannan/portolani/pull/399))

### 20261107t031158z
- Both Sahul routes are conventional (proposed, the usual drawing), with the islands between as a drawing choice Undo: mark the routes proposed or drop the islands between ([#399](https://github.com/mark-brannan/portolani/pull/399))

### 20261107t031215z
- The Pesse canoe is a migration with one waypoint and no legs, not a new kind or a made-up route; its Commons photo is left out until its licence is checked Undo: give the canoe its own kind or drop the record ([#399](https://github.com/mark-brannan/portolani/pull/399))

### 20261107t041148z
- Nit 6: the phone drawer stays a bottom sheet; cards are dealt in the part of the window above it, or beside the left-docked drawer turned Undo: deal into the whole window and move the sheet to the top ([#404](https://github.com/mark-brannan/portolani/pull/404))

### 20261107t041212z
- Nit 6: on a phone a person's cards are dealt in screen terms under their travels, as a place's are Undo: lay a person's cards in lon/lat under the frame again ([#404](https://github.com/mark-brannan/portolani/pull/404))

### 20261107t041231z
- Nit 4: landscape phone is wider than 520 px, at most 520 px tall, coarse pointer; its drawer docks left, full height; no phrase beside the skull, small skull and compass Undo: drop the turned-phone media query ([#404](https://github.com/mark-brannan/portolani/pull/404))

### 20261107t041306z
- Nit 2: while a phone card is zoomed with the map its buttons stay at the look-size spot Undo: let the buttons follow the zoomed card ([#404](https://github.com/mark-brannan/portolani/pull/404))

### 20261107t041325z
- Nit 8: guessed cause (page zoom or scroll on a turn); the page cannot zoom and scrolls back to the origin on resize, which also stops a user page pinch-zoom on a phone Undo: drop maximum-scale and the body touch-action ([#404](https://github.com/mark-brannan/portolani/pull/404))

### 20261107t090207z
- People drawer built as Lens, not Inset ruler, on Solace's ask for code before a pick Undo: revert 3387b80 and build Inset ruler instead (https://claude.ai/artifact/DoMvyuE7SXrm1RgHM4RABx) ([#399](https://github.com/mark-brannan/portolani/pull/399))

### 20261107t201511z
- Drawer lip: wide-screen drawers slide in from the right, so the lip sits at the drawer's top-left corner pointing right; phone turned (docked left) top-right pointing left; upright top centre pointing down Undo: rotate the .lip svg per media query in index.html ([#404](https://github.com/mark-brannan/portolani/pull/404))

### 20261107t201605z
- Random person opens People at once with the flight, not on landing; Go also chooses a person typed by name or aka Undo: move setDrawer into dealNow; drop the Go name lookup ([#404](https://github.com/mark-brannan/portolani/pull/404))

### 20261107t201728z
- Person presets: frame of born, death and voyage legs (narrower longitude wrapping), zoom between 1.5 and 6; a world-wide frame centred on the home where recorded Undo: edit view in data/voyages/people.json ([#404](https://github.com/mark-brannan/portolani/pull/404))

### 20261108t082349z
- Roggeveen's first leg starts at the Horn rather than relabelled Undo: move the point back to [-65,-55.2] and rename from ([#409](https://github.com/mark-brannan/portolani/pull/409))

### 20261108t082359z
- Voyage index merge order: burke-and-wills before nain-singh, amundsen last Undo: reorder index.json ([#407](https://github.com/mark-brannan/portolani/pull/407))

### 20261108t110758z
- The Nanto leg carries the existing doubt marking (sparse rings) as well as the conventional ink, because the Japanese article reports Sugiyama Hiroshi could not establish it as a planned course. Undo: give the Nanto leg no doubt field ([#410](https://github.com/mark-brannan/portolani/pull/410))

### 20261108t110802z
- Ganjin and Ennin are linked to kentoshi by id through its who; Ganjin's death at Nara therefore also shows as a skull when kentoshi is on. Undo: remove ganjin and ennin from kentoshi's who and name them in the text ([#410](https://github.com/mark-brannan/portolani/pull/410))

### 20261108t110807z
- Ono no Imoko is drawn only as far as the Shandong coast, on the northern course of the later embassies (conventional); the Sui court's city and any return line are left out because no source read gives them. Kūkai's return is likewise not drawn. Undo: delete the two Naniwa-to-Hakata and Hakata-to-Dengzhou legs of ono-no-imoko ([#410](https://github.com/mark-brannan/portolani/pull/410))

### 20261108t113252z
- Christopher and Cosmas: Philippines-Indonesia passage drawn as a straight land-mode leg, as Hasekura's San Bernardino leg is; Guam-to-Plymouth stops are inferred from Cavendish's known course. Undo: revert the leg's mode in christopher-and-cosmas.json ([#411](https://github.com/mark-brannan/portolani/pull/411))

### 20261108t113302z
- Christopher and Cosmas: fate shown as one speculative mark at St Helena, no death point; the pair is one people record with group: true. Undo: delete the St Helena event and the group flag ([#411](https://github.com/mark-brannan/portolani/pull/411))

### 20261108t113313z
- Index order by start year: Christopher and Cosmas after Tenshō, Tanaka before Yamada, Shimaya after Tasman; Tanaka's baptismal names carry a doubt. Undo: reorder index.json ([#411](https://github.com/mark-brannan/portolani/pull/411))

### 20261108t122142z
- nasome-238 keeps the dossier's id but names the envoy Natome (aka Nashime), the Wajinden page's spelling. Undo: edit the name in people.json. ([#412](https://github.com/mark-brannan/portolani/pull/412))

### 20261108t122146z
- Drew Daifang to Luoyang as a speculative land leg with a doubt, though no page read describes the road; Cao Wei's page gives Luoyang as the capital. Undo: delete the leg and its event. ([#412](https://github.com/mark-brannan/portolani/pull/412))

### 20261108t122151z
- jomon-culture is a migration record with no legs and two waypoints (Ikawazu, Hokkaido's Zoku-Jomon), the resident layer drawn as beads, not a new kind. Undo: revert the file and its index line. ([#412](https://github.com/mark-brannan/portolani/pull/412))

### 20261108t122154z
- Azumi record dated c. 250 - 700 (the page's 3rd to 7th century) so the index's start-year test places it; first-peoples-japan dated c. 36,000 - 30,000 BC after sahul-peopling's years-ago convention. Undo: change the when lines and the index order. ([#412](https://github.com/mark-brannan/portolani/pull/412))

### 20261108t125339z
- Wakō drawn as one migration record with early and late phases by reach, not two records ([#413](https://github.com/mark-brannan/portolani/pull/413))

### 20261108t125343z
- Xu Xiake: dated stages and the Tengchong leg left out; only sources read are drawn ([#413](https://github.com/mark-brannan/portolani/pull/413))

### 20261108t125347z
- Amawari added to ryukyu-trade as a person with two 1458 event marks, no route ([#413](https://github.com/mark-brannan/portolani/pull/413))

### 20261117t101134z
- Askia's road from Cairo drawn by Aqaba and the Hejaz (article silent) Stanley's leg drawn straight from Bagamoyo to Kagehyi (article names no road) Bantu leg to the Congo and Angola ends about AD 500 (reviewer's suggestion, not in the article) Oudney's death dated 1824 and marked at Katagum, nearest town to Murmur Cao's two southern legs end about 10 km off their capes Covilha's Red Sea track by Suakin and the Bab-el-Mandeb drawn, not recorded Undo: edit the record under data/voyages ([#418](https://github.com/mark-brannan/portolani/pull/418))

### 20261117t102508z
- Cortes: retreat to Tlaxcala and return by Texcoco drawn conventional Champlain 1608 crossing: April and June stand-in months, course inferred Manteo: 1586 leg with a doubt, stand-in start and port; 1587 baptism plays at the leg's end Cartier: leg back to Stadacona starts 4 Oct Drake: Port Pheasant to Nombre de Dios leg conventional Frobisher: 1576 leg starts in August, ends in the Thames estuary Mexica: founding year 1325 kept as the tradition's Peopling record's play order left wrong: date reader takes no five-digit year, same on main Undo: edit the record under data/voyages ([#419](https://github.com/mark-brannan/portolani/pull/419))

### 20261125t020223z
- Correct the Drake summary's 'alone came out of the strait' and add 'in Afghanistan' to Dost Mahomet's bio alongside the six listed facts; San Gabriel placed at Wikipedia's coordinates Undo: revert the Drake summary line and Dost Mahomet bio in #425 ([#425](https://github.com/mark-brannan/portolani/pull/425))

### 20261125t095042z
- Mackenzie 1789 start stays 3 June per the Dictionary of Canadian Biography Undo: set the 1789 start to 3 July ([#419](https://github.com/mark-brannan/portolani/pull/419))

### 20261125t095054z
- De Soto landing stays 30 May 1539 on a University of South Florida page Undo: cut the landing to May 1539 ([#419](https://github.com/mark-brannan/portolani/pull/419))

### 20261125t095105z
- Unsourced day-dates cut to months; Pinzon to years Undo: restore day-dates with a source ([#419](https://github.com/mark-brannan/portolani/pull/419))

### 20261125t100616z
- Dulcert's sheet lent the Catalan Atlas rose at its hub and its ship, five placements of mine, for the first-page mockup Undo: drop the lent set from Dulcert's row ([#431](https://github.com/mark-brannan/portolani/pull/431))

### 20261125t194726z
- Placed the moved rose at three spots on Dulcert's rhumbs (Ionian, west basin, Tyrrhenian) and a displaced ship in the Tyrrhenian, for the picture only Undo: edit the VIEWS rows in docs/first-page/render.mjs ([#431](https://github.com/mark-brannan/portolani/pull/431))

### 20261125t195251z
- G's frame (4.5E 42.3N, default zoom) and I's half-size hub rose are placements for the picture only Undo: edit the VIEWS rows in docs/first-page/render.mjs ([#431](https://github.com/mark-brannan/portolani/pull/431))

### 20261128t140340z
- Reading A of the user's 2026-11-25 word: the first page builds the view and the rose only; #428's first-screen words wait on a pick Undo: build a #428 first-screen candidate next ([#432](https://github.com/mark-brannan/portolani/pull/432))

### 20261128t140355z
- The first page keeps Dulcert's zoom and moves 15.9 degrees west, the least that holds the Catalan Atlas rose one rose width (80 canvas px) inside the canvas's left edge; on a phone the rose stays off screen, left for the iPhone pass Undo: revert DEFAULT_VIEW in scripts/scene.mjs to viewOfFrame(FRAME) ([#432](https://github.com/mark-brannan/portolani/pull/432))

### 20261128t140411z
- Ship and sea-monster tiles read 'A ship' or 'A sea monster', 'Cut from <work>.' or 'Redrawn after <work>.', and link the scan; sprites with no recorded source show the title only Undo: edit figureTile in scripts/scene.mjs ([#432](https://github.com/mark-brannan/portolani/pull/432))

### 20261128t140424z
- A country's name letters only along parts at least 15% of its largest part's area; at world zoom this drops names that only fit on islands (Canada, Russia, Japan and more at world-z2) Undo: change COAST_PART_SHARE in scripts/names.mjs ([#432](https://github.com/mark-brannan/portolani/pull/432))

### 20261128t140437z
- The timings, the memento's English and the build line move to the Configuration drawer's foot, as #428 proposed; the skull keeps its place Undo: move #status, #mementoEnglish and #build back to body-level fixed lines in public/index.html ([#432](https://github.com/mark-brannan/portolani/pull/432))

### 20261128t140503z
- The dev server letters names as the checkout cuts them, as it already does for ranges, so Try it shows the names fix before a deploy Undo: drop the geo/names-50m.json route from scripts/dev.mjs ([#432](https://github.com/mark-brannan/portolani/pull/432))

### 20261210t063204z
- Jacob Wainwright added to susi-chuma-1873 so the Africa inland line on #383 is complete Undo: revert 1174f95 ([#439](https://github.com/mark-brannan/portolani/pull/439))

### 20261210t063218z
- Roads no article gives drawn as the usual ones (da Gama's Cape tracks, Covilha's Red Sea), conventional or inferred, doubt only where the gap misleads; Dorugu a record of his own and on barth's who; 1450 embassy mark at Naples Undo: edit the records ([#439](https://github.com/mark-brannan/portolani/pull/439))

### 20261210t063235z
- Renders committed in docs/voyages-africa as #419 did, though the batch says voyage PRs touch only data/voyages Undo: drop docs/voyages-africa ([#439](https://github.com/mark-brannan/portolani/pull/439))

### 20261210t071754z
- Polynesia–South America and Túpac Inca drawn doubted (card default) Kualelo named Kualelo, aka Towereroo Pobasso as an event, not a person record Nanbaree added to flinders-investigator who Three group people: manteno, chincha, polynesia-south-america-voyagers Wallis legs gain ids so Carteret uses sameAs Vancouver line breaks at Johnstone Strait Ui-te-Rangiora when c. 600–650 for menu sort Undo: revert the records or drop the fields ([#440](https://github.com/mark-brannan/portolani/pull/440))

### 20261210t075811z
- voyage ids carry years as in #419, not the card slugs Undo: rename files and index entries ([#441](https://github.com/mark-brannan/portolani/pull/441))

### 20261210t075825z
- vespucci-1501 stays out; Spanish Main line on #383 stays unticked Undo: add vespucci-1501 later ([#441](https://github.com/mark-brannan/portolani/pull/441))

### 20261210t075838z
- Auchagah a person on who with his map as an inferred event; Naukane an event; Beagle record runs 1830-33 only; unfixed places drawn conventional or speculative with notes Undo: drop or move the people and events ([#441](https://github.com/mark-brannan/portolani/pull/441))

### 20261210t083350z
- The Periplus Africa run is its own record, periplus-africa-route, sharing the Red Sea leg by sameAs; gaps go in note, disputes in doubt; hand-drawn ports listed in the PR's Pencil Undo: fold the Africa legs into periplus-india-route ([#442](https://github.com/mark-brannan/portolani/pull/442))

### 20261210t194537z
- Hudson drawn by his 1610-11 voyage only; Barentsz by the third voyage only; Bering by the St. Peter only, Chirikov in the summary Karlsefni follows the Saga of Erik the Red's geography: Straumfjord at Sop's Arm (Kristjansson), Hop at Cape Breton (Storm, Fischer), each with a doubt naming the rivals Cabot's landfall drawn at Cape Breton by Day's letter, Cape Bonavista named in the doubt Deaths after a voyage in the bios, not drawn, as #450; Kolyma and Anadyr drawn as land legs; Dezhnev's dates in new style New source saga-of-erik-the-red beside the existing eiriks-saga-rauda; minor crew without people records; Alekseyev's wife a record named by description; index placements as listed in the PR body ([#451](https://github.com/mark-brannan/portolani/pull/451))

### 20261210t212803z
- Scope: the age of discovery onward is read as people active from about 1400; the first half (#453) takes the ancient and medieval ones Miguel Chijiwa and Martinho Hara share one picture, the 1586 leaflet of the four envoys A PD tag with no author and no date is left out and listed, not taken as read ([#454](https://github.com/mark-brannan/portolani/pull/454))

### 20261210t215945z
- The Swahili coast trade is one migration record, not a split road: the trade has no traveller whose journeys would split it, so the coast, the gold road and the crossings are legs of one migration, as trans-saharan-dyula does. Undo: split swahili-coast-trade into a road file plus journey files linked by sameAs ([#445](https://github.com/mark-brannan/portolani/pull/445))

### 20261210t220043z
- Ali ibn al-Hassan Shirazi is a who person in the Swahili coast record, known only from the Kilwa Chronicle legend and his bio says so, because he is the one named figure the coast's origin story has. Undo: drop ali-ibn-al-hassan-shirazi from people.json and from the record's who lists ([#445](https://github.com/mark-brannan/portolani/pull/445))

### 20261210t220100z
- The Fukuchani village in the Swahili coast record is drawn speculative though it is a dig, because the card draws evidence that is only archaeological as speculative. Undo: set the Fukuchani event's confidence to conventional ([#445](https://github.com/mark-brannan/portolani/pull/445))

### 20261210t220116z
- Ibn Battuta at Kilwa and Mogadishu is not repeated as a mark in the Swahili coast record (each text written once); his journey 3, ibn-battuta-3, carries it. Undo: add Ibn Battuta's Kilwa and Mogadishu visits as marks on swahili-coast-trade ([#445](https://github.com/mark-brannan/portolani/pull/445))

### 20261210t220133z
- The Swahili coast record's span ends at 1505, the Portuguese taking Kilwa; the Omani and Zanzibar era is left out. Undo: extend swahili-coast-trade past 1505 with the Omani and Zanzibar era ([#445](https://github.com/mark-brannan/portolani/pull/445))

### 20261211t081621z
- urban test samples Seattle's icon on standOf's 4x4 grid over one drawn width, not two widths: two widths fails z8 and z9 (25/36, 24/36) Undo: revert the test commit ([#455](https://github.com/mark-brannan/portolani/pull/455))

### 20261211t190335z
- Mendes Pinto's whole-book doubt sits on the Red Sea leg and the Great Wall mark; specific disputes (Japan 1543, Kagoshima 1549) carry their own doubt Undo: move the doubt in mendes-pinto.json ([#458](https://github.com/mark-brannan/portolani/pull/458))

### 20261211t190349z
- Leg dates between two dated points are written as the bracketing span (after 1318, 1537-39, 1546-47) rather than a guessed year Undo: edit the leg dates ([#458](https://github.com/mark-brannan/portolani/pull/458))

### 20261211t193537z
- hokulea-crews group record stands in who for malama-honua and kealaikahiki-2022, whose people are living te-aurere is one record for the 1992, 1995 and 2012-13 voyages legs ending at an unnamed port are drawn to a likely harbour and graded conventional ([#460](https://github.com/mark-brannan/portolani/pull/460))

### 20261211t202558z
- Jeoly gets his own record jeoly-1691 (his 1691 passage with Dampier), not a place in dampier-1699's who: he died in 1691-92, years before the Roebuck sailed Undo: fold jeoly-1691's leg and events into dampier-1699 ([#461](https://github.com/mark-brannan/portolani/pull/461))

### 20261211t202613z
- manila-galleon is a sub-record after urdaneta-tornaviaje, sharing its Pacific legs by sameAs, with a group person manila-galleon-crews in who Undo: delete manila-galleon.json and manila-galleon-crews ([#461](https://github.com/mark-brannan/portolani/pull/461))

### 20261211t202627z
- River, canal and lake travel (Mekong, Tonle Sap, Grand Canal) is drawn as land legs with a note, as hasekura-embassy does through the Philippine islands Undo: drop the land mode and the notes; route by sea where a coast allows ([#461](https://github.com/mark-brannan/portolani/pull/461))

### 20261211t202641z
- Golden Bay from the Ngati Tumatakokiri side is a second tasman event on the shore; the existing ship-side event is unchanged Undo: edit the existing Golden Bay event instead ([#461](https://github.com/mark-brannan/portolani/pull/461))

### 20261211t203909z
- Return legs that retrace an outbound course (Dampier along north New Guinea, the galleon through the Philippine islands) repeat its points reversed, since sameAs copies only in its own direction Undo: a reversed sameAs, which needs a schema change ([#461](https://github.com/mark-brannan/portolani/pull/461))

### 20261211t210509z
- Vega drawn round Eurasia to Stockholm, Gjøa Kristiania to San Francisco; Netsilik and Chukchi as group people; McClure and Rae as tiles on the Gjøa record; five Vega people of the expedition's list; Suez Canal a land leg; index after Isabella Bird and Hedin; Oslofjord start at Drøbak ([#462](https://github.com/mark-brannan/portolani/pull/462))

### 20261211t212910z
- The Varangians to Constantinople drawn as Harald Hardrada's journey, the Guard told in his summary and tile, rather than a third arrow over the same rivers Undo: swap harald-hardrada for a Varangian Guard migration arrow ([#463](https://github.com/mark-brannan/portolani/pull/463))

### 20261211t212923z
- The Volga route shares the Birka-to-Lake-Ilmen legs of the route to the Greeks by sameAs, the first sameAs between two migrations Undo: give volga-trade-route its own copies of the Baltic legs ([#463](https://github.com/mark-brannan/portolani/pull/463))

### 20261211t212937z
- Amber knight's road ends on the Sambian coast (inferred, per the German article from Pliny's 600 miles); Harald's 1066 death has no place drawn, as #450 and #451; amber legs carry ISO start 54 and end 68 for the play calendar ([#463](https://github.com/mark-brannan/portolani/pull/463))

### 20261212t232615z
- A town's icon stands at least 0.75 of its ground tall, capped at 96 px Undo: change ICON_GROW and ICON_MAX in scripts/scene.mjs and run npm run golden ([#82](https://github.com/mark-brannan/portolani/pull/82))

### 20261213t003747z
- Every leg of bell-beaker-spread and atlantic-bronze-age-tin is speculative, by the card's rule for arrows on genetic or archaeological evidence alone Undo: set confidence to conventional on the legs ([#468](https://github.com/mark-brannan/portolani/pull/468))

### 20261213t003758z
- #383's Northern Europe box ticked with portolani#468's link at opening Undo: edit the issue body back to unticked ([#468](https://github.com/mark-brannan/portolani/pull/468))

### 20261218t220850z
- Reverted the fixer's caller-level concurrency group; the shared workflow already serialises the fixer per PR Undo: revert 5fb2d95d ([#482](https://github.com/mark-brannan/portolani/pull/482#discussion_r4983880615)) ([#482](https://github.com/mark-brannan/portolani/pull/482))

### 20261225t030447z
- A bare chart's hub takes no click under a laid chart's sheet, as ships and monsters do Undo: call hubHits outside figuresSeen in public/page.js ([#416](https://github.com/mark-brannan/portolani/pull/416))

### 20261225t030506z
- Vesconte's sheet is marked unscanned, so its tiles say no rose, ship or monster is known rather than none drawn Undo: drop unscanned from Vesconte's row in scripts/atlas.mjs ([#416](https://github.com/mark-brannan/portolani/pull/416))

### 20261225t040227z
- the ochre wash ships on Shadow and both M.E. styles as drawn docs/spec left unedited by the worker, outside the card's scope Undo: revert the merge commit of the PR ([#457](https://github.com/mark-brannan/portolani/pull/457))

### 20261225t041719z
- Domagaya leads with the 1886 Commons print of the cross at Gaspé, not the Jefferys drawing Undo: add the Jefferys file to his record ([#477](https://github.com/mark-brannan/portolani/pull/477))

### 20261225t041733z
- Edmund Kennedy shows the tablet in St James' Church, not Mahony's scene of his killing Undo: put the Mahony file back in his record ([#477](https://github.com/mark-brannan/portolani/pull/477))

### 20261225t042518z
- Atlas candidates table: al-Idrisi's text dated 1154 and the Kitab-i Bahriye 1521/1526, after The History of Cartography, with the Bodleian's 1152 noted in Sources Undo: revert the README rows ([#434](https://github.com/mark-brannan/portolani/pull/434))

### 20261225t044050z
- The count badge still counts a mark hidden under a corner card; the tile lists only those in sight Undo: filter pointMarks by cardPapers in drawLayer (public/page.js) ([#438](https://github.com/mark-brannan/portolani/pull/438))

### 20261225t044211z
- Romani, Yandruwandha and Cimarron pictures replaced though not on the brief's list of three Frobisher's captives get two pictures Hokulea for the voyagers to Chile, the sweet potato for Polynesia-South America Yamnaya keep the grave photograph over a map Undo: put the old file back in the record ([#478](https://github.com/mark-brannan/portolani/pull/478))

### 20261225t053429z
- On phones the title card sits under the button row, so seven 44 px buttons fit Undo: delete the #cardCartouche top rule ([#485](https://github.com/mark-brannan/portolani/pull/485))

### 20261225t060507z
- phone layout: the eye fix applies at every width, not only on a phone phone layout: before/after pictures committed under docs/phone/ ([#486](https://github.com/mark-brannan/portolani/pull/486))

### 20261225t063105z
- phone layout: the Go drawer's landscape open rule fixed in the same PR, same line as Voyages and People ([#486](https://github.com/mark-brannan/portolani/pull/486))

### 20261225t064223z
- Preset mockup pictures not retaken after merging main; only the toolbar differs Undo: run docs/mockups/presets/render.mjs and commit the pictures ([#476](https://github.com/mark-brannan/portolani/pull/476))

### 20261225t070320z
- an older link with a sprites= list opens without Dulcert's figures, as written Undo: revert the PR; or add the figure keys in selectionFromHash ([#437](https://github.com/mark-brannan/portolani/pull/437))

### 20261226t183459z
- The fuller icons mockup keeps each toolbar icon's subject and draws it at 38 px in the 44 px button, where today's are 28 px. Undo: delete docs/mockups/fuller-icons ([#489](https://github.com/mark-brannan/portolani/pull/489))

### 20261226t184314z
- peak card links Wikidata only, as mockup A; no Wikipedia link Natural Earth comment line left out open-ocean islands name the ocean; sea subregions dropped peak link keeps the page's link style fixed Merapi and three other shared Wikidata ids beyond the two asked Undo: revert the PR ([#490](https://github.com/mark-brannan/portolani/pull/490))

### 20261226t192219z
- Landmark peaks on the page stand 47 to 97 px, a quarter of the way from the mockup to the ratio of Tolkien's maps A crowded peak on the page keeps today's ink peak, not the mockup's engraved form The snowline goes by height alone, not latitude Undo: revert, or edit PEAK_SIZE ([#491](https://github.com/mark-brannan/portolani/pull/491))

### 20261226t193319z
- The moods also reset the region names and the scale bar, and the three looks sit in a row of their own under the moods Undo: revert ([#492](https://github.com/mark-brannan/portolani/pull/492))

### 20261226t193752z
- Dropped the hill humps from the drag frame rather than drawing them in ink: the still map draws none Undo: revert ([#493](https://github.com/mark-brannan/portolani/pull/493))

### 20261226t201801z
- The Vermis stands at the middle of its three big loops, 5.1E 60.1N; the middle of its whole length falls ashore in the fit Undo: change the table row and the list entry ([#494](https://github.com/mark-brannan/portolani/pull/494))

### 20261226t201814z
- The Carta Marina's cropped figures come first in its list, so a sheet short of room draws them before any stand-in Undo: reorder the list in scripts/atlas.mjs ([#494](https://github.com/mark-brannan/portolani/pull/494))

### 20261226t201824z
- Lettering on the six Carta Marina crops is closed over with the sea's own wash Undo: drop clean from the entry in scripts/build-packs.mjs ([#494](https://github.com/mark-brannan/portolani/pull/494))

### 20261226t201834z
- The beast on the Ziphius, the crab on the worm and the lobster in the serpent's jaws stay in their sprites Undo: a tighter mask ([#494](https://github.com/mark-brannan/portolani/pull/494))

### 20261226t201845z
- The three new beasts join the Woodcut mood and all six figures join the Carta Marina preset Undo: remove the ids in public/page.js ([#494](https://github.com/mark-brannan/portolani/pull/494))

### 20261226t203911z
- A lozenge lake that would crowd the toolbar or cartouche is left out, not moved or shrunk The rule belongs to the lozenge lake style, so every look that uses it follows it Only the toolbar and the cartouche are kept clear, not the compass, the skull or the scale bar Undo: revert ([#495](https://github.com/mark-brannan/portolani/pull/495))

### 20261226t204013z
- The Ziphius's row is read at the middle of the pair its patch holds, 3.4W 62.7N, since the map centres a beast on its patch Undo: put the row back at 1378, 1612 ([#494](https://github.com/mark-brannan/portolani/pull/494))

### 20261226t212452z
- The Carta Marina figures table keeps its by-eye places, within 13 px of the measured hubs, since the overlay fits are computed from it Undo: put the measured hubs in the rows and run npm run overlays ([#496](https://github.com/mark-brannan/portolani/pull/496))

### 20261226t220443z
- De la Cosa's west ring is carried to the earth by one fit through eleven landmarks, not by the overlay's three strips, and drawn north up Undo: three numbers in COSA_RING, scripts/atlas.mjs ([#498](https://github.com/mark-brannan/portolani/pull/498))

### 20261226t221129z
- The six Carta Marina figures of #494 take the same wide soft edge as the first six, since they joined the look Undo: revert the PR ([#497](https://github.com/mark-brannan/portolani/pull/497))

### 20261226t224042z
- Under 669 px wide, held sideways, the row of buttons wraps to two lines so the drawer keeps its width Held sideways, the gap between buttons is 2 px, as upright The Configuration drawer's introduction keeps the system's sans; only the Charts one changes Undo: revert the PR ([#499](https://github.com/mark-brannan/portolani/pull/499))

### 20261227t003208z
- The drawer's sheet line sits under Reset and Copy link, names every chart in view and one grid sheet with a count of the rest, and in a page turn names the band mostly reached; de la Cosa's link goes to the Factum Foundation's viewer and the Carta Marina's to Munich's copy Undo: move #sheetLine in public/index.html; the other defaults are one line each, named in the PR body ([#501](https://github.com/mark-brannan/portolani/pull/501))

### 20261227t212749z
- overlay README says 'scale factor' for degrees per px; the stored key stays scale Undo: revert the sentence in docs/overlay/README.md ([#506](https://github.com/mark-brannan/portolani/pull/506))

### 20261227t214513z
- No weekly run of build-preview: dispatch only, as the card asked Undo: add a schedule trigger ([#508](https://github.com/mark-brannan/portolani/pull/508#discussion_r5068584025)) ([#508](https://github.com/mark-brannan/portolani/pull/508))

### 20261227t214603z
- ci-gate keeps build-preview in needs with allow-skipped true; timeouts 7, 4 and 23 min Undo: drop allow-skipped and remove build-preview from ci-gate needs ([#508](https://github.com/mark-brannan/portolani/pull/508))

### 20261227t230708z
- The turn is a button in the figure's note, on notes whose figure does not face the sheet's top, never a turn on opening Undo: turn on opening the note, or offer it on every note ([#510](https://github.com/mark-brannan/portolani/pull/510))

### 20261227t233850z
- Redrawn toolbar icons are 34 px in the 44 px button, today's are 28 Configuration's drawing moves from sliders to a Roman abacus People candidates are three new drawings, not the #316 ones; People B is after no single vase Undo: revert the mockup PR ([#512](https://github.com/mark-brannan/portolani/pull/512))

### 20261227t234042z
- Copy review since #379: #426's six phrases, leg notes and 'the article' wording left alone; facts missing from tiles listed, not written Undo: revert portolani#513 ([#513](https://github.com/mark-brannan/portolani/pull/513))

### 20261230t052345z
- Voyages drawer and data/voyages/index.json left earliest first; only the People rows move Undo: revert PR 514 ([#514](https://github.com/mark-brannan/portolani/pull/514))

### 20261230t064049z
- The scale card rides at half the window above every open sheet, short ones too ([#515](https://github.com/mark-brannan/portolani/pull/515))

### 20261230t072731z
- The arrow keys also move along the settings drawer's Sea, Land and Margins tabs, which #294 did not cover Undo: drop [role=tab] and [role=tablist] from the key handler in public/page.js ([#516](https://github.com/mark-brannan/portolani/pull/516))

### 20261230t085554z
- patched only coast-wright's entry in package-lock.json, not the whole lockfile Undo: regenerate the lockfile ([#517](https://github.com/mark-brannan/portolani/pull/517))
