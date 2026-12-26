// The toolbar row's icons in a fuller, semi-realistic style: a mockup, wired to nothing. Keyed by the id of the
// button each one would sit in (public/index.html, #where .row). Light falls from the upper left on all of them.

const stops = (list) => list.map(([at, colour, opacity]) => `<stop offset="${at}" stop-color="${colour}"${opacity === undefined ? '' : ` stop-opacity="${opacity}"`}/>`).join('');
const linear = (id, [x1, y1, x2, y2], list) => `<linearGradient id="fi-${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(list)}</linearGradient>`;
const radial = (id, [cx, cy, r], list) => `<radialGradient id="fi-${id}" cx="${cx}" cy="${cy}" r="${r}">${stops(list)}</radialGradient>`;
// inset: how far a square-cornered drawing is drawn in, so its corners stay inside the round button
const icon = (defs, body, inset = 0) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-inset} ${-inset} ${64 + 2 * inset} ${64 + 2 * inset}" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round"><defs>${defs.join('')}</defs>${body}</svg>`;

const DIAGONAL = [0, 0, 1, 1], ACROSS = [0, 0, 1, 0], DOWN = [0, 0, 0, 1];
const BRASS = [[0, '#fff3bf'], [0.3, '#f0c050'], [0.6, '#b97d1c'], [0.82, '#e3b04a'], [1, '#6d4510']];
const SHADOW = [[0, '#1d1208', 0.55], [0.6, '#1d1208', 0.25], [1, '#1d1208', 0]];
const ball = (light, mid, dark) => [[0, '#ffffff'], [0.18, light], [0.6, mid], [1, dark]];

function sliders() {
  const row = (y, x, knob) => `<rect x="11" y="${y - 2.6}" width="42" height="5.2" rx="2.6" fill="#24100a"/><rect x="12" y="${y - 1.5}" width="40" height="3" rx="1.5" fill="url(#fi-s-rail)"/>`
    + `<ellipse cx="${x + 1.2}" cy="${y + 2.2}" rx="7.4" ry="6.6" fill="#140804" opacity="0.45"/><circle cx="${x}" cy="${y}" r="6.6" fill="url(#fi-s-${knob})" stroke="#2a130a" stroke-width="0.8"/>`;
  return icon([
    linear('s-wood', DIAGONAL, [[0, '#a8653a'], [0.45, '#7a3f20'], [1, '#43200f']]), linear('s-brass', DIAGONAL, BRASS),
    linear('s-rail', DOWN, [[0, '#fff0b8'], [0.5, '#dba63c'], [1, '#855711']]),
    radial('s-red', [0.34, 0.3, 0.75], ball('#ff9a80', '#cf3524', '#6d120c')), radial('s-ivory', [0.34, 0.3, 0.75], ball('#fffaf0', '#ecdcb4', '#9a7f4c')),
    radial('s-blue', [0.34, 0.3, 0.75], ball('#93cdf2', '#2472ad', '#0d335c')),
  ], `<rect x="4" y="4" width="56" height="56" rx="9" fill="url(#fi-s-brass)" stroke="#4a2c0a" stroke-width="1"/>
    <rect x="7.4" y="7.4" width="49.2" height="49.2" rx="6.4" fill="url(#fi-s-wood)" stroke="#3a1a0c" stroke-width="0.8"/>
    <path d="M9 23C22 20 38 27 55 22M9 40C24 44 40 36 55 41M10 54C24 51 40 56 54 52" fill="none" stroke="#3a1a0c" stroke-width="0.8" opacity="0.45"/>
    ${row(17, 23, 'red')}${row(32, 42, 'ivory')}${row(47, 19, 'blue')}`, 6);
}

function compass() {
  const point = (turn, length, half, light, dark) => `<g transform="rotate(${turn} 32 32)"><path d="M32 ${32 - length}L${32 - half} ${32 - half}L32 32Z" fill="${light}"/><path d="M32 ${32 - length}L${32 + half} ${32 - half}L32 32Z" fill="${dark}"/></g>`;
  const ticks = Array.from({ length: 24 }, (_, i) => `<path d="M32 11.6V13.8" transform="rotate(${i * 15} 32 32)"/>`).join('');
  return icon([
    linear('c-rim', DIAGONAL, BRASS), linear('c-bevel', [1, 1, 0, 0], BRASS),
    radial('c-card', [0.42, 0.38, 0.62], [[0, '#fffdf4'], [0.7, '#f6ead0'], [0.9, '#d9c294'], [1, '#8d6f3c']]),
    linear('c-glass', DIAGONAL, [[0, '#ffffff', 0.85], [1, '#ffffff', 0]]),
  ], `<circle cx="32" cy="32" r="30" fill="url(#fi-c-rim)" stroke="#4a2c0a" stroke-width="1"/>
    <circle cx="32" cy="32" r="25.6" fill="url(#fi-c-bevel)"/><circle cx="32" cy="32" r="22.4" fill="url(#fi-c-card)" stroke="#4a2c0a" stroke-width="0.9"/>
    <g stroke="#5b4426" stroke-width="0.9">${ticks}</g>
    ${[45, 135, 225, 315].map((turn) => point(turn, 13, 2.8, '#8fb6cc', '#4a7f9e')).join('')}${[0, 90, 180, 270].map((turn) => point(turn, 17, 3.6, '#e6bd5c', '#a87420')).join('')}
    <path d="M44.6 15.6 35.8 34.2 29.9 30.4Z" fill="#3a2010" opacity="0.28"/>
    <g transform="rotate(32 32 32)"><path d="M32 10.6 28 32H32Z" fill="#f0634a"/><path d="M32 10.6 36 32H32Z" fill="#a81f14"/><path d="M32 53.4 28 32H32Z" fill="#4d7ba6"/><path d="M32 53.4 36 32H32Z" fill="#173a5e"/></g>
    <circle cx="32" cy="32" r="3.2" fill="url(#fi-c-rim)" stroke="#4a2c0a" stroke-width="0.7"/>
    <path d="M12.6 32A19.4 19.4 0 0 1 41 14.8C30 15.6 18 21.6 12.6 32Z" fill="url(#fi-c-glass)"/>`);
}

function pin() {
  return icon([
    radial('p-red', [0.34, 0.24, 0.85], [[0, '#ffb09c'], [0.22, '#f0563f'], [0.6, '#c8281a'], [1, '#6a0d0a']]),
    radial('p-eye', [0.4, 0.34, 0.7], [[0, '#ffffff'], [0.65, '#f3ead6'], [1, '#b39a72']]), radial('p-shade', [0.5, 0.5, 0.5], SHADOW),
    linear('p-sea', DIAGONAL, [[0, '#8ccbe0'], [1, '#2f7ea6']]), linear('p-land', DIAGONAL, [[0, '#a9c878'], [1, '#5b8a3c']]), linear('p-sand', DIAGONAL, [[0, '#fbeec6'], [1, '#d6b878']]),
    linear('p-shine', DOWN, [[0, '#ffffff', 0.8], [1, '#ffffff', 0]]),
  ], `<path d="M3 45 22 39V56L3 62Z" fill="url(#fi-p-land)"/><path d="M22 39 42 45V62L22 56Z" fill="url(#fi-p-sea)"/><path d="M42 45 61 39V56L42 62Z" fill="url(#fi-p-sand)"/>
    <path d="M22 45C27 44 28 50 33 50S38 55 42 55V62L22 56Z" fill="url(#fi-p-land)"/><path d="M42 50C47 50 50 47 53 48S58 46 61 45" fill="none" stroke="#b8552e" stroke-width="1.2" stroke-dasharray="2 2"/>
    <path d="M22 39V56M42 45V62" stroke="#24485a" stroke-width="0.8" opacity="0.55"/><path d="M3 45 22 39 42 45 61 39V56L42 62 22 56 3 62Z" fill="none" stroke="#3b3a22" stroke-width="1"/>
    <ellipse cx="36" cy="53" rx="10" ry="3.6" fill="url(#fi-p-shade)"/>
    <path d="M32 53C29 42 14.5 34 14.5 19.6A17.5 17.5 0 0 1 49.5 19.6C49.5 34 35 42 32 53Z" fill="url(#fi-p-red)" stroke="#560a07" stroke-width="1"/>
    <circle cx="32" cy="20" r="7.4" fill="#560a07" opacity="0.55"/><circle cx="32.4" cy="20.5" r="6.6" fill="url(#fi-p-eye)"/>
    <path d="M18 18C18.6 10.6 25 5.4 32.6 5.2C27 8 22 12 20.6 20C20.2 22 17.9 20.8 18 18Z" fill="url(#fi-p-shine)"/>`, 5);
}

function ship() {
  const sail = (d, id) => `<path d="${d}" fill="url(#fi-v-${id})" stroke="#6b5232" stroke-width="0.9"/>`;
  return icon([
    linear('v-sail', ACROSS, [[0, '#b99f72'], [0.25, '#efe0bb'], [0.62, '#fffdf2'], [1, '#cdb587']]), linear('v-mizzen', ACROSS, [[0, '#c9b183'], [0.7, '#fbf2d8'], [1, '#c2a878']]),
    linear('v-hull', DOWN, [[0, '#b87440'], [0.45, '#86481f'], [1, '#3c1a0b']]), linear('v-castle', DOWN, [[0, '#d59a58'], [1, '#85481f']]),
    linear('v-sea', DOWN, [[0, '#58b2cf'], [0.5, '#22789f'], [1, '#0f4166']]), linear('v-flag', ACROSS, [[0, '#e24a34'], [1, '#9c1d14']]),
  ], `<g stroke="#4a2a12" fill="none"><path d="M28 5V42M47 11V40M12 17V36" stroke-width="2"/><path d="M47 12 62 34M28 7 47 14M28 8 12 20" stroke-width="0.6"/><path d="M52 38 63 32" stroke-width="1.8"/></g>
    <path d="M28 4C32 1.6 35 6.4 41 3.6C38 7 36 8.6 28 8Z" fill="url(#fi-v-flag)"/><path d="M47 10.4C50 8.8 52 12 56 10C54 13 52 13.6 47 13.2Z" fill="url(#fi-v-flag)"/>
    ${sail('M11.6 17.4C15.6 22 17.4 28 16.6 34.2L4.4 31.6C8.6 27.6 10.6 22.6 11.6 17.4Z', 'mizzen')}
    ${sail('M19.4 11.4C25 13 31.6 13 37.2 11.4C41.4 18.4 41.6 28 37.6 35.4C31 38.4 24.4 38.2 17.8 35.2C22 28 22.4 18.6 19.4 11.4Z', 'sail')}
    ${sail('M41.6 16.4C45.6 17.4 49.6 17.4 53 16.2C56.6 21.6 57 28.6 54.4 34C50 36.2 45.4 36.2 40.8 34.2C43.6 28.6 43.8 22.2 41.6 16.4Z', 'sail')}
    <path d="M25.4 13C27.4 20.6 27 29.6 24.4 36.6M32 13C34.6 20.6 34.2 29.6 31.4 36.8M46.4 17.6C48.6 23 48.4 30 46.6 35.2" fill="none" stroke="#9a7f52" stroke-width="0.7" opacity="0.6"/>
    <path d="M18.6 11H38M41 15.8H53.8" stroke="#4a2a12" stroke-width="1.8"/>
    <path d="M4 34.6 18.6 37.4V45H6.4Z" fill="url(#fi-v-castle)" stroke="#3c1a0b" stroke-width="0.9"/>
    <path d="M5.6 41C20 45.4 42 44.4 57.4 36.4C56.6 45 52 52.6 46 57H16C10.4 53 6.6 47 5.6 41Z" fill="url(#fi-v-hull)" stroke="#3c1a0b" stroke-width="1"/>
    <path d="M7 44.6C21 48.8 42 47.8 55.8 41.2" fill="none" stroke="#e8b84a" stroke-width="1.5"/><path d="M9.4 49C22 52.4 40 51.6 53 46.6" fill="none" stroke="#2c1207" stroke-width="0.9" opacity="0.7"/>
    <path d="M8.2 38.4H9.8M12.6 39.2H14.2" stroke="#2c1207" stroke-width="2"/>
    <path d="M1.6 53C6 49.6 9.6 55 14.6 52.4S23 55.4 28.4 52.8S37 55.6 42.4 52.8S51.4 55 55.6 51.8S60.6 52.6 62.4 51.6C61 57.4 50 62.6 32 62.6S3.4 58.6 1.6 53Z" fill="url(#fi-v-sea)" stroke="#0c3554" stroke-width="0.8"/>
    <path d="M4 54.2C7.4 52.2 10 56 14.8 54S23.4 57 28.6 54.4S37.2 57 42.4 54.4S51.4 56.4 56 53.4M13 59C18 57.4 22 60 27 58.6M36 59.4C41 57.8 45 59.6 49 57.8" fill="none" stroke="#e4f6fa" stroke-width="1.1" opacity="0.85"/>`, 3);
}

function chart() {
  return icon([
    linear('h-paper', DIAGONAL, [[0, '#fff6da'], [1, '#e0c48c']]), linear('h-sea', DIAGONAL, [[0, '#a5dae4'], [1, '#3f8fb0']]), linear('h-land', DIAGONAL, [[0, '#c5d68a'], [1, '#6c9440']]),
    linear('h-roll', ACROSS, [[0, '#a17a40'], [0.35, '#fff3d0'], [0.7, '#dcbc80'], [1, '#7e5a28']]), linear('h-fall', ACROSS, [[0, '#3b2410', 0.5], [0.14, '#3b2410', 0], [0.86, '#3b2410', 0], [1, '#3b2410', 0.5]]),
    radial('h-shade', [0.5, 0.5, 0.5], SHADOW),
  ], `<ellipse cx="33" cy="56" rx="29" ry="5" fill="url(#fi-h-shade)"/>
    <path d="M9 11C22 14 42 14 55 11V52C42 55 22 55 9 52Z" fill="url(#fi-h-paper)" stroke="#6b4a1e" stroke-width="1"/>
    <path d="M12 15.4C24 17.6 40 17.6 52 15.4V48.4C40 50.8 24 50.8 12 48.4Z" fill="url(#fi-h-sea)"/>
    <g stroke="#1f5876" stroke-width="0.6" opacity="0.55"><path d="M36 34 12 20M36 34 24 16.8M36 34V17M36 34 52 19M36 34 12 34M36 34 52 40M36 34 44 49.6M36 34 28 50"/></g>
    <path d="M12 15.4C22 17.2 30 17.4 38 17C38 20 34 20.6 33 23S27 24.4 25.6 27.6 21 28.4 20.4 32 15 33.4 12 33Z" fill="url(#fi-h-land)" stroke="#3f5a22" stroke-width="0.9"/>
    <path d="M52 41C48 40 46.4 43 43 43.4S39.6 47 36.4 47.6 34 49.6 33.4 50.2C40 50.2 46 49.6 52 48.4Z" fill="url(#fi-h-land)" stroke="#3f5a22" stroke-width="0.9"/>
    <path d="M17 44C19 41.4 23.4 42 23.4 44.4S18 47 17 44Z" fill="url(#fi-h-land)" stroke="#3f5a22" stroke-width="0.8"/>
    <path d="M25 40C30 42 41 40 47.6 27" fill="none" stroke="#b3261a" stroke-width="1.7" stroke-dasharray="0.1 3.2"/>
    <path d="M45.4 22.4 49.8 26.8M49.8 22.4 45.4 26.8" stroke="#b3261a" stroke-width="2"/>
    <path d="M36 25.4 37.9 32.1 44.6 34 37.9 35.9 36 42.6 34.1 35.9 27.4 34 34.1 32.1Z" fill="#f2c654" stroke="#6b4a1e" stroke-width="0.8"/><path d="M36 25.4V34L37.9 32.1ZM44.6 34H36L37.9 35.9ZM36 42.6V34L34.1 35.9ZM27.4 34H36L34.1 32.1Z" fill="#a06a1a"/>
    <path d="M9 11C22 14 42 14 55 11V52C42 55 22 55 9 52Z" fill="url(#fi-h-fall)"/>
    ${[3.4, 51.8].map((x) => `<rect x="${x}" y="8" width="8.8" height="47.6" rx="3.6" fill="url(#fi-h-roll)" stroke="#6b4a1e" stroke-width="1"/><ellipse cx="${x + 4.4}" cy="10" rx="3.8" ry="1.9" fill="#c79f5e" stroke="#6b4a1e" stroke-width="0.8"/><path d="M${x + 2.6} 10.2Q${x + 4.4} 8.6 ${x + 6} 10" fill="none" stroke="#6b4a1e" stroke-width="0.6"/>`).join('')}`, 6);
}

function anchor() {
  const rope = (d) => `<path d="${d}" fill="none" stroke="#5a3a14" stroke-width="5"/><path d="${d}" fill="none" stroke="#dcb06a" stroke-width="3.6"/><path d="${d}" fill="none" stroke="#8a5e26" stroke-width="3.4" stroke-dasharray="0.9 2.3" stroke-linecap="butt"/><path d="${d}" fill="none" stroke="#fff0c4" stroke-width="0.8" opacity="0.6"/>`;
  return icon([
    linear('a-steel', ACROSS, [[0, '#dfe9ef'], [0.35, '#8ea4b2'], [0.7, '#4c6272'], [1, '#22323e']]), linear('a-arms', DIAGONAL, [[0, '#d3e0e8'], [0.4, '#7c93a2'], [0.75, '#41566a'], [1, '#1d2b38']]),
    linear('a-wood', DOWN, [[0, '#cf8d50'], [0.5, '#8a4c22'], [1, '#48210e']]),
  ], `${rope('M30 8C18 5 12 14 19 23S40 28 43 34')}
    <circle cx="32" cy="8.6" r="5.4" fill="none" stroke="#1d2b38" stroke-width="4.6"/><circle cx="32" cy="8.6" r="5.4" fill="none" stroke="url(#fi-a-arms)" stroke-width="3"/>
    <path d="M29.4 13H34.6L36.2 54H27.8Z" fill="url(#fi-a-steel)" stroke="#1d2b38" stroke-width="1"/>
    <path d="M4.4 35.4 17 34.4 14.6 39.4C17.6 46.6 23.6 50.6 32 51.2C40.4 50.6 46.4 46.6 49.4 39.4L47 34.4 59.6 35.4 56 47 53.4 43.6C49.6 53 41.6 58.8 32 61.4C22.4 58.8 14.4 53 10.6 43.6L8 47Z" fill="url(#fi-a-arms)" stroke="#1d2b38" stroke-width="1.1"/>
    <path d="M12.4 41C16 49.6 22.6 54 32 55.2C38 54.6 43 52.4 46.4 48.8" fill="none" stroke="#f1f8fb" stroke-width="1.2" opacity="0.7"/>
    <rect x="13" y="16.4" width="38" height="6.4" rx="3" fill="url(#fi-a-wood)" stroke="#3a1a0c" stroke-width="1"/><path d="M16 18.2H47" stroke="#f3c48c" stroke-width="0.9" opacity="0.7"/>
    <g fill="url(#fi-a-steel)" stroke="#1d2b38" stroke-width="0.7"><rect x="18" y="15.8" width="3" height="7.6" rx="0.8"/><rect x="43" y="15.8" width="3" height="7.6" rx="0.8"/><rect x="28.6" y="15.4" width="6.8" height="8.4" rx="1.2"/></g>
    ${rope('M25.6 33C30 37 38 37.6 43 34M43 34C47 30.4 50 27 55 28.6')}`);
}

export const icons = { open: sliders(), go: compass(), sights: pin(), voyages: ship(), charts: chart(), anchor: anchor() };
