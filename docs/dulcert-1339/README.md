# Angelino Dulcert's land figures: patches from the chart of 1339

Angelino Dulcert's chart (Majorca, 1339; BnF, Cartes et plans, GE B-696, Gallica btv1b52503220z, public domain) draws
no figure at sea. Its figures stand on land: banners over cities, kings, a beast or two, and mountain ranges painted in
colour, with the Red Sea painted red. Where each lies, and which fall on the sheet's extent, is in
[docs/atlas/ornaments.md](../atlas/ornaments.md#angelino-dulcert-1339). Sixteen are cut into the `scanned` pack, kind
`figure`, style `dulcert`, each a patch as the Catalan figures are ([docs/catalan-figures](../catalan-figures/README.md)):
the whole crop with the land, the chart's rhumb lines and any lettering touching the figure, its edge feathered, divided
by the chart's own skin (`DULCERT_PAPER` in scripts/build-packs.mjs) so the renderer's multiply sinks the patch into
the parchment.

| sprite | figure | crop, scan px | drawn at |
|---|---|---|---|
| `dulcert-portugal` | the banner of Portugal | (2350, 6650)-(2612, 6890) | 71 px |
| `dulcert-castile` | the banner of Castile and León | (2700, 7080)-(2990, 7330) | 78 px |
| `dulcert-aragon` | the banner of Aragon | (3600, 6415)-(3845, 6720) | 66 px |
| `dulcert-granada` | Granada under the Sierra Nevada | (2990, 7180)-(3500, 7505) | 138 px |
| `dulcert-genoa` | the banner of Genoa | (6000, 4565)-(6275, 4770) | 74 px |
| `dulcert-florence` | the lily of Florence | (6575, 4590)-(6730, 4805) | 55 px |
| `dulcert-naples` | the banner of Naples | (7182, 5485)-(7430, 5655) | 67 px |
| `dulcert-tunis` | the banner of Tunis | (6200, 7820)-(6545, 8070) | 93 px |
| `dulcert-norway` | Norway's lion in its mountains | (3400, 760)-(4095, 1640) | 188 px |
| `dulcert-bohemia` | the mountains round Bohemia | (6420, 2130)-(7290, 2965) | 200 px |
| `dulcert-red-sea` | the Red Sea | (12480, 8470)-(13520, 11330) | 200 px |
| `dulcert-musa` | the king of Mali, Rex Melly | (4960, 10580)-(6080, 11610) | 200 px |
| `dulcert-camel` | a man leading a camel, by Organa | (7080, 9725)-(8060, 10580) | 200 px |
| `dulcert-elephant` | the elephant with a castle | (11445, 9620)-(12120, 10480) | 182 px |
| `dulcert-nubia` | the banner of Nubia over its city | (9620, 10330)-(10178, 11200) | 151 px |
| `dulcert-sheba` | the queen of Sheba, Regina Sabba | (14770, 9470)-(15520, 10500) | 200 px |

Scan px are the full-size Commons scan's (16368 x 12176, `dulcert-1339.jpg` in scripts/sources.json). Each is drawn
at the width its crop has at the sheet's own scale (0.0042° a scan px) at zoom 5.5, crop width x 0.27, but no wider
than 200 px and no narrower than 55: Bohemia and the four figures past 200 are drawn smaller than the sheet's scale,
Florence larger. The chart is north up, so no cut is turned. The figures are drawn on Dulcert's sheet where the chart
puts them, on by default; each opens a tile.

![Each figure's raw crop beside the sprite multiplied onto parchment, at twice the width the map draws it and at that width](steps.jpg)

`steps.jpg`, one row per sprite: the raw crop and the sprite multiplied onto parchment (`#e9d8b4`), at twice the
sprite's `sizePx` and then at it. `<id>.raw.jpg` is the raw crop at the width `steps.jpg` shows it; the build's key
and cut images are not kept here, to keep the folder small. The build:

    node scripts/build-packs.mjs --only scanned --keep docs/dulcert-1339 dulcert-

## In the raw but not in the sprite, and why

Each banner is cut as the banner, its pole and its town glyph, with a margin; the coast round it is not taken.

`dulcert-portugal`: nothing. "Portogallo" to the left and the town and its name to the right are past the crop.

`dulcert-castile`: nothing in the crop; the banner's long pole runs on below it, past the crop, and the river at the
bottom right stays.

`dulcert-aragon`: nothing. The foot of the name above the banner stays.

`dulcert-granada`: nothing in the crop. The arc of mountains runs on down to the left past the crop's foot and east past
its right edge, and the fan of coast names below the town is past it.

`dulcert-genoa`: nothing in the crop. The ITALIA heading above, "Ianua" and the coast names below, and the town to the
left are past it.

`dulcert-florence`: nothing in the crop. Pisa's red banner to the left and the coast names to the right are past it.

`dulcert-naples`, `dulcert-tunis`: nothing.

`dulcert-norway`: the rest of the range walling Norway, east of the lion, and the NORVEGIA heading: past the crop, which
keeps the lion and the mountains nearest it so the figure is drawn no wider than 200 px.

`dulcert-bohemia`: nothing. The lettering at the ring's edges stays: erase boxes there left pale notches in the skin.

`dulcert-red-sea`:

- the towns and lettering along both shores ("assion gaber" and the town by it on the east shore, "chof" and its town
  and the vertical "flum" lettering on the west, Sinai's green hills at the top right): land, other figures and
  lettering, cut by the polygon, which runs about 70 px off the sea where the shore is clear and close in where a town
  or a name touches it;
- kept: the vertical name in the notch between the sea's two heads at the top, and the town and "mad" at the west
  shore near the mouth, which touch the sea; and the pale repaired skin by the mouth at the bottom right, which is the
  sheet's own.

`dulcert-musa`: the gloss at his left ("Iste rex sarracenus ... habundancia"): lettering clear of the figure, erased.
His own label "Rex Melly" and the gloss over his sceptre stay: the line over it runs into the sceptre's fleur.

`dulcert-camel`: the ORGENA heading under the camel: lettering, erased.

`dulcert-elephant`: the start of "hic sunt elefantes" off the castle's right: lettering clear of the figure, erased with
the bare skin above it; the rest of the line is past the crop. The end of the scale bar at the top left: not the
figure, erased. The whole beast is in, trunk to tail, with every tower of the castle. The red library
stamp on the skin in front of it is past the crop's left edge.

`dulcert-nubia`: nothing in the crop. The NUBIA heading starts at the banner's tail, so the crop stops there.

`dulcert-sheba`: the first letter of "Regina Sabba" by the frame's right post: lettering, erased, and the patch's right
edge steps in a little there; and the frame's posts below the throne's base, with the lettering across them: the crop
stops at the base.
