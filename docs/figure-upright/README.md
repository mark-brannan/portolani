# A figure's note turns the sheet: a mockup

The Catalan Atlas was made to lie flat and be walked round, so many of its figures stand on their heads on a north-up
map. Here a figure's note has one more button, "Turn it upright", which turns the world and the sheet on it together
until that figure stands. Nothing on the page does this yet: the button is drawn into the pictures by `shoot.mjs`. The
turn itself is real, the page's own `bearing=` in the link.

| as laid, north up | turned to the figure |
| --- | --- |
| ![The Great Khan on his head, his note open with a "Turn it upright" button](khan-as-laid.jpg) | ![The Great Khan sitting upright, the button now "Turn it back"](khan-upright.jpg) |
| ![A court inside a ring of mountains, slanting upside down](gog-as-laid.jpg) | ![The same court standing upright, the sheet lying on a slant](gog-upright.jpg) |

Try the turn on the live page, without the button:
[the Khan as laid](https://mark-brannan.github.io/portolani/#map=5.2/39.887/111.679&overlay=catalan-atlas),
[the Khan upright](https://mark-brannan.github.io/portolani/#map=5.2/39.887/111.679&bearing=180&overlay=catalan-atlas),
[the court upright](https://mark-brannan.github.io/portolani/#map=4.9/47.315/118.425&bearing=225&overlay=catalan-atlas).

## What else turns

The figures and legends that faced the other way are now the ones upside down. Today's map turns too, with south at the
top for the Khan; its own names stay readable.

| as laid | turned to the Khan |
| --- | --- |
| ![Three pages of the atlas over East Asia, north up](wide-as-laid.jpg) | ![The same pages turned half round, Japan at the left](wide-upright.jpg) |

On a phone:

| as laid | turned |
| --- | --- |
| <img src="phone-as-laid.jpg" width="300" alt="The Khan upside down under his note on a phone"> | <img src="phone-upright.jpg" width="300" alt="The Khan upright above his note on a phone"> |

## If it is built

- 45 of the atlas's 187 notes record a figure that does not face the top of the sheet; one of the 1959 copy's 15 does
  too. Only those would have the button.
- The bearing is the sheet's `turn` plus the note's `up`. A whole chart's `up` (de la Cosa's) is subtracted instead
  (`drawnBearing` in `public/page.js`): the two are measured in opposite directions.
- A move of the map shuts the tile, so the note has to open again once the turn ends.
