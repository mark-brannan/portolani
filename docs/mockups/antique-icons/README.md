# The toolbar's icons, each after a real object, a mockup

One row per icon, the People icon's three candidates included. In each row: today's icon and the redrawn one, enlarged three
times, then the toolbar on the page at real size, before and after that one icon changes. Nothing here is wired to the page.

| Button | Today, redrawn, and on the page | Drawn after |
|---|---|---|
| Configuration | ![configuration](row-configuration.png) | A Roman bronze pocket abacus, beads sliding in slots: [Museo Nazionale Romano, inv. 65054](https://exhibits.museogalileo.it/archimedes/object/PortableCounterAbacus.html) |
| Find | ![find](row-find.png) | A mariner's compass in turned ivory, c. 1570, seen from above: [Royal Museums Greenwich, NAV0276](https://www.rmg.co.uk/collections/objects/rmgc-object-42488) |
| Locations | ![locations](row-locations.png) | The gold drops of a Greek necklace, c. 330–300 BC, for the shape and metal: [The Met, 06.1217.13](https://www.metmuseum.org/art/collection/search/247593). The beaded edge is after Greek goldwork in general. The outline is today's pin, all gold |
| Famous voyages | ![voyages](row-voyages.png) | No one object: the ship of [the fuller set](../fuller-icons/README.md), line for line, in the charts' pigments |
| People, A | ![people, A](row-people-a.png) | A bronze coin of Ithaca, 370–300 BC, the head of Odysseus in a sailor's conical cap: [Harvard Art Museums, 168060](https://harvardartmuseums.org/collections/object/168060). That coin is worn; the face is drawn new |
| People, B | ![people, B](row-people-b.png) | Greek black-figure painting. The disc and the steering oar are after [the Dionysus Cup](https://en.wikipedia.org/wiki/Dionysus_Cup), 540–530 BC; the helmsman is on no one vase |
| People, C | ![people, C](row-people-c.png) | The rowed ships of Greek Geometric vases, 8th century BC, such as [British Museum 1899,0219.1](https://www.britishmuseum.org/collection/object/G_1899-0219-1), in the row's gold |
| Charts | ![charts](row-charts.png) | A portolan chart's goat skin. The outline is today's; the coasts, rhumb lines and stained edge are heavier |
| Anchorages | ![anchorages](row-anchorages.png) | A Roman wooden anchor from Lake Nemi, AD 35, with a lead stock and iron tips: [Royal Museums Greenwich's model, ZBA4816](https://www.rmg.co.uk/collections/objects/rmgc-object-539690) |

## All of them at once, with People B

| | Today | Redrawn |
|---|---|---|
| Phone, 390 px wide at 3 pixels to the point | <img src="phone-today.png" width="390" alt="phone, today"> | <img src="phone-all.png" width="390" alt="phone, redrawn"> |

On the desktop at real size: ![desktop, redrawn](desktop-all.png)

The buttons stay 44 px. The redrawn icons are 34 px inside them, where today's are 28 px.

`icons.mjs` holds the drawings, all original SVG. `render.mjs` makes the pictures from a served page.
