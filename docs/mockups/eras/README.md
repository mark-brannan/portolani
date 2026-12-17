# Eras after the age of discovery, three ways

A mockup for the user's pick; it changes no default. The user, 2026-11-16: "the age of discovery unequivocally ends sometime in the 1600s but the following era's name is debatable. Age of colonization, age of reason, age of enlightenment, industrial revolution, victorian era, these could all perhaps be headings that follow."

## What the drawers show today

`DRAWER_ERAS` in `scripts/people.mjs` (spec: "time reads top to bottom", `docs/spec/design.md`): the age of discovery 1450 - 1650, then **the age of Enlightenment 1650 - 1800**, then **the modern world from 1800**. So the discovery era already ends in the 1600s; what is open is the name and breaks of what follows. The 1800-on "modern world" is the biggest bucket: 145 people and 70 voyages, from Lewis and Clark to Hokule'a. Render: `today.png`.

## The candidates

Everything up to the age of discovery is unchanged in every set. Counts are rows under each heading in the real data (people by birth, else first voyage; voyages by the year they set out).

| Set | Headings after 1650 | People | Voyages |
| --- | --- | --- | --- |
| today | Enlightenment 1650-1800 / modern world from 1800 | 68 / 145 | 35 / 70 |
| A | age of reason 1650-1800 / industrial revolution 1800-1837 / Victorian era 1837-1901 / modern world from 1901 | 68 / 25 / 83 / 37 | 35 / 20 / 37 / 13 |
| B | colonization 1650-1750 / Enlightenment 1750-1830 / industrial revolution 1830-1914 / modern world from 1914 | 23 / 65 / 114 / 11 | 15 / 39 / 44 / 7 |
| C | colonization 1650-1800 / industrial age 1800-1914 / modern world from 1914 | 68 / 134 / 11 | 35 / 63 / 7 |

What falls where, in short:

- **A** keeps today's 1650 and 1800 breaks and only renames and splits: reason holds Marquette and Jolliet, Bering, Cook, Bougainville; the industrial revolution holds Lewis and Clark, Flinders, Mungo Park; the Victorian era holds Livingstone, Burton and Speke, Franklin, Nansen; the modern world starts with Amundsen.
- **B** follows the user's list in order. Colonization is thin (La Salle, Kelsey, Bering's era); Cook and Bougainville fall under the Enlightenment; the industrial revolution (1830-1914) is the biggest bucket and holds Darwin, Livingstone, Franklin, Scott.
- **C** is the coarsest: three headings, so no one heading is small, but the industrial age mixes Lewis and Clark with Scott.

## Pictures

`today.png`, `a.png`, `b.png`, `c.png`: each is the People drawer (headings in the order and with the heading bar of the spec; the eras after 1650 opened to their first four rows, which is a mockup concession, the real drawer starts shut) beside the Voyages drawer (open always; from 1450 on, a sample of each heading's rows with the count of the rest). `<set>.html` is the page behind each picture.

Regenerate with `node docs/mockups/eras/make.mjs` (reads `data/voyages/`, `scripts/people.mjs`; needs a chromium for `playwright-core`).

## Caveats

- The breaks are mine (an agent's draft) drawn to the user's list; 1837 and 1901 are Victoria's reign, 1914 the war. "Industrial revolution" is conventionally c. 1760-1840 and overlaps the Enlightenment; B and C put it later to keep the headings sequential.
- A person's row takes its era from birth, so a long life sits where it began.
- Wherever Eurocentric names (colonization, Victorian) head a world timeline is a judgment the user makes by picking.
