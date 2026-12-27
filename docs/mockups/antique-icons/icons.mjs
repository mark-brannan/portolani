// The toolbar's icons redrawn after real objects: a mockup, wired to nothing. All original SVG.
// Light falls from the upper left on all of them. The objects are named in README.md.

import { icons as fuller } from '../fuller-icons/icons.mjs';

const INK = '#3a230c';
const stops = (list) => list.map(([at, colour, opacity = 1]) => `<stop offset="${at}" stop-color="${colour}" stop-opacity="${opacity}"/>`).join('');
const linear = (id, list, [x1, y1, x2, y2] = [0, 0, 1, 1]) => `<linearGradient id="an-${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(list)}</linearGradient>`;
const radial = (id, list, [cx, cy, r] = [0.5, 0.5, 0.5]) => `<radialGradient id="an-${id}" cx="${cx}" cy="${cy}" r="${r}">${stops(list)}</radialGradient>`;
const icon = (defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-16 -16 32 32" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round"><defs>${defs.join('')}</defs>${body}</svg>`;
const around = (n, draw, from = 0) => Array.from({ length: n }, (_, i) => draw(from + (i * 360) / n, i)).join('');

const GOLD = [[0, '#f8e6ab'], [0.3, '#deb04c'], [0.62, '#a97420'], [0.82, '#d2a245'], [1, '#6e4711']];
const BRONZE = [[0, '#d8b673'], [0.35, '#a47a39'], [0.7, '#6f4f22'], [1, '#46300f']];

function abacus() {
  const bead = (x, y) => `<circle cx="${x}" cy="${y}" r="1.75" fill="url(#an-b-bead)" stroke="${INK}" stroke-width="0.6"/>`;
  const column = (x, up, down) => `<path d="M${x}-8V-4.4M${x}-.8V7.8" stroke="#1f1206" stroke-width="1.5"/>${bead(x, up)}${down.map((y) => bead(x, y)).join('')}`;
  return icon([linear('b-plate', BRONZE), radial('b-bead', [[0, '#fff3c6'], [0.45, '#e2b550'], [1, '#8a5a16']], [0.35, 0.3, 0.75])],
    `<rect x="-15" y="-11.4" width="30" height="22.8" rx="1.6" fill="url(#an-b-plate)" stroke="${INK}" stroke-width="1.1"/>
    <rect x="-13.3" y="-9.7" width="26.6" height="19.4" rx="0.8" fill="none" stroke="#f0d696" stroke-width="0.5" opacity="0.7"/>
    <path d="M-14 6.4C-12.4 8 -12.8 9.6 -11 10.4H-14ZM9.6-10.6C11.6-9.4 13-9.8 14.2-7.4V-10.6Z" fill="#6f9a80" opacity="0.75"/>
    ${column(-10, -4.6, [7.4, 3.8])}${column(-5, -7.8, [7.4])}${column(0, -7.8, [7.4, 3.8, 0.2])}${column(5, -4.6, [7.4, 0.2])}${column(10, -7.8, [3.8])}`);
}

function compass() {
  const point = (turn, length, half, light, dark) => `<g transform="rotate(${turn})"><path d="M0-${length}L-${half}-${half}L0 0Z" fill="${light}"/><path d="M0-${length}L${half}-${half}L0 0Z" fill="${dark}"/></g>`;
  return icon([
    linear('c-ivory', [[0, '#fffaea'], [0.45, '#ecdcb6'], [0.8, '#c6ad78'], [1, '#927646']]), linear('c-lip', [[0, '#a98f5e'], [0.5, '#e8d8b0'], [1, '#fff8e4']]),
    radial('c-card', [[0, '#fbf2da'], [0.75, '#efdfba'], [1, '#cdb482']]),
  ], `<circle r="15.2" fill="url(#an-c-ivory)" stroke="${INK}" stroke-width="0.9"/><circle r="13.5" fill="none" stroke="#8a6d3c" stroke-width="0.45"/>
    <circle r="12" fill="#5a2416" stroke="${INK}" stroke-width="0.6"/><circle r="10.9" fill="url(#an-c-lip)" stroke="${INK}" stroke-width="0.4"/>
    <circle r="9.8" fill="url(#an-c-card)" stroke="${INK}" stroke-width="0.5"/>
    ${around(8, (a) => `<path d="M0-8.9-1.3-6.2H1.3Z" transform="rotate(${a})" fill="#5c7a45"/>`, 22.5)}
    ${around(4, (a) => point(a, 7.8, 1.7, '#b04a34', '#7a2519'), 45)}${around(4, (a) => point(a, a === 0 ? 7 : 9.2, 2, '#4a4152', '#241a26'))}
    <path d="M0-10C1.1-8.9 1-7.6 0.5-6.6H-0.5C-1-7.6-1.1-8.9 0-10ZM0.6-6.8C1.2-8.2 2.6-8.4 2.9-7.3 2.4-7.5 1.8-6.6 0.9-6.2ZM-0.6-6.8C-1.2-8.2-2.6-8.4-2.9-7.3-2.4-7.5-1.8-6.6-0.9-6.2Z" fill="#241a26"/>
    <circle r="1.5" fill="#c99a3c" stroke="${INK}" stroke-width="0.5"/>`);
}

function pin() {
  const outline = 'M0 14C-3 9-10 3.5-10-3A10 10 0 0 1 10-3C10 3.5 3 9 0 14Z'; // today's pin, unchanged
  // grains of gold along the inside of the edge: the round head, then down each side to the point
  const head = Array.from({ length: 15 }, (_, i) => { const a = Math.PI * (1 + i / 14); return [8.1 * Math.cos(a), -3 + 8.1 * Math.sin(a)]; });
  const side = [[7.7, -0.6], [6.6, 1.7], [5.1, 3.9], [3.5, 6], [2, 8.1], [0.8, 10.2]].flatMap(([x, y]) => [[x, y], [-x, y]]);
  const grain = ([x, y], r = 0.78) => `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r}"/>`;
  return icon([linear('p-gold', GOLD), linear('p-boss', [...GOLD].reverse().map(([, c], i) => [GOLD[i][0], c])), radial('p-grain', [[0, '#fff6d0'], [0.5, '#e6bb58'], [1, '#93621a']], [0.35, 0.3, 0.75])],
    `<path d="${outline}" fill="url(#an-p-gold)" stroke="#5a3a0c" stroke-width="1.4"/>
    <g fill="url(#an-p-grain)" stroke="#6e4711" stroke-width="0.25">${[...head, ...side].map((at) => grain(at)).join('')}</g>
    <circle cy="-3.2" r="4.4" fill="url(#an-p-boss)" stroke="#5a3a0c" stroke-width="0.9"/><circle cy="-3.2" r="2.3" fill="#5a3a0c"/>
    <path d="M-1.7-1.9A2.1 2.1 0 0 0 1.9-2.3" fill="none" stroke="#e9c878" stroke-width="0.5"/>`);
}

// The fuller ship as it was drawn, in the charts' own pigments: verdigris water, brick-red pennants, tanned sails.
function ship() {
  const aged = {
    '#58b2cf': '#9fb596', '#22789f': '#5f8573', '#0f4166': '#2f5148', '#0c3554': '#27413a', '#e4f6fa': '#efe3c6',
    '#e24a34': '#a8432e', '#9c1d14': '#74281a', '#fffdf2': '#f3e6c6', '#efe0bb': '#e2cea0', '#b99f72': '#a98a58', '#fbf2d8': '#eedcb4',
    '#b87440': '#a06a36', '#86481f': '#6f431d', '#3c1a0b': '#3a230c', '#d59a58': '#bb8443', '#85481f': '#6f431d', '#e8b84a': '#cf9f42',
  };
  return Object.entries(aged).reduce((svg, [from, to]) => svg.replaceAll(from, to), fuller.voyages).replaceAll('fi-v-', 'an-v-');
}

// People, candidate A: a voyager's head on a coin, in the sailor's conical cap
function coin() {
  return icon([linear('m-coin', BRONZE), linear('m-head', [[0, '#fbe9b4'], [0.45, '#dcae50'], [1, '#93641f']])],
    `<path d="M-1-15C5.4-15.6 11.4-12.4 14-7 16.2-1.6 15.4 5.6 11.4 10.2 7 15 .4 16-5.4 14.2-11.4 12-15.2 6.6-15.2.2-15.2-7.4-9.4-14.2-1-15Z" fill="url(#an-m-coin)" stroke="${INK}" stroke-width="1"/>
    <path d="M-14.4 2.6C-12.6 4.4-13 8.4-9.6 10.6-7 12.6-4 12.4-2.6 14.4-9 14-14.2 9-14.4 2.6ZM8.4-12.2C11.4-10.6 13.6-7.6 14.2-3.6 12.4-5.4 11.8-8.4 8.4-12.2Z" fill="#6f9a80" opacity="0.8"/>
    <circle r="12.6" fill="none" stroke="#ecd08a" stroke-width="0.8" stroke-dasharray="0.1 1.75"/>
    <g fill="url(#an-m-head)" stroke="${INK}" stroke-width="0.85">
      <path d="M-5.6-1.6C-6.4 1.4-6 4-4.2 5.6-4 7.6-4.8 9-6.6 10.2-2.6 12 2 11.8 4.6 10.4 3.4 9.4 3 8.4 3.2 7.4 5.2 7.8 6.8 6.6 6.6 4.6L7 2.8 6.6 1.8 8 .8 6.2-2.4Z"/>
      <path d="M-7.6-.8C-6.4-5-3.4-9.6.4-11.6 3.8-9.2 6.4-6 7.6-2.4 3-3.4-3-2.8-7.6-.8Z"/></g>
    <path d="M-3.8 1C-3 3.4-1.4 6 .8 7.2 2.2 7.8 3.4 7.6 4.6 7.2 6 6.8 6.6 5.8 6.4 4.8 5.2 5.2 4 5 3.4 4.2 2 4.4 .8 3.4 .2 1.6-.8 2-1.6 1.4-1.8-.6-3-.4-3.8 0-3.8 1Z" fill="#7a5220"/>
    <path d="M3.2-.2C4-.8 5-.7 5.6-.1" fill="none" stroke="${INK}" stroke-width="0.8"/><circle cx="4.5" cy=".6" r=".55" fill="${INK}"/>`);
}

// People, candidate B: a helmsman leaning on the steering oar, black on red clay
function helmsman() {
  return icon([radial('h-clay', [[0, '#d98a4e'], [0.7, '#c46831'], [1, '#96481f']], [0.4, 0.35, 0.75])],
    `<circle r="15.2" fill="#1d120b"/><circle r="13.3" fill="url(#an-h-clay)"/>
    <g fill="#1d120b" stroke="#1d120b">
      <path d="M-13.2 2.6C-8 6.6-1 7.6 6 6.4 9 5.6 10.4 3 9.8-.4 11.8 1.4 12.6 3 12.6 4.2 11.4 8.6 8.4 11 5 11.4-3 12.4-9 11.6-12.2 5.4Z" stroke-width="0.4"/>
      <path d="M9.8-.4C9.4-3 10.8-4.6 12.2-3.8" fill="none" stroke-width="1.3"/>
      <circle cx="-.9" cy="-8.6" r="2.1" stroke="none"/><path d="M-3-9.4C-2.6-11.6.6-12 1.4-9.4Z" stroke-width="0.4"/><path d="M.2-7.4 1.2-5.8-1.4-6.4Z" stroke-width="0.5"/>
      <path d="M-3.6-6C-1.8-6.8.2-6.4 1-5L.4.2-4.4.4Z" stroke-width="0.6"/>
      <path d="M-4.4.2.6 0 1.6 2.6-6 3Z" stroke-width="0.6"/>
      <path d="M-4.4 2.4-7 5.6M.4 2.2 2.8 6.6" fill="none" stroke-width="1.9"/>
      <path d="M.2-4.8 3.8-3 6.4-3.4M-1.8-4.4 1.6-1.2 5.4-1.6" fill="none" stroke-width="1.3"/>
      <path d="M4.6-6.4 9 8.6" fill="none" stroke-width="1.1"/><path d="M7.6 6.6 9.6 6 11 10 9.4 10.8Z" stroke-width="0.5"/></g>
    <path d="M-3.8-3.8.6-4.2M-4-1.4.4-1.8M-10.6 5.2C-6 7.8 0 8.8 6.6 7.8" fill="none" stroke="#e0a066" stroke-width="0.5"/>
    <path d="M5-5 8.6 7.6" stroke="#e0a066" stroke-width="0.25"/>`);
}

// People, candidate C: a crew at the oars, in the row's gold, after the painted ships of early Greek vases
function crew() {
  // a wedge for a torso and a chin on the head, as those painters drew a man
  const rower = (x) => `<path d="M${x + 0.9} 4 ${x - 3.4}-3 ${x + 2.2}-3.6Z"/><path d="M${x - 1.5}-3.6V-4.8C${x - 3.3}-6 ${x - 3}-9 ${x - 0.7}-9 ${x + 1.1}-9 ${x + 1.5}-7.8 ${x + 1.4}-6.9L${x + 1.9}-6.3 ${x + 1.4}-5.9 ${x + 1.5}-4.5 ${x}-4.8V-3.6Z"/>`;
  const oar = (x) => `M${x + 1.4}-3 ${x + 4.2}-.4 ${x - 1.8} 11.8`;
  const seats = [-7, 0, 7];
  const oars = seats.map(oar).join('');
  return icon([linear('r-gold', GOLD)],
    `<g transform="scale(0.92)"><path d="${oars}" fill="none" stroke="${INK}" stroke-width="2.3"/>
    <g fill="url(#an-r-gold)" stroke="${INK}" stroke-width="1">${seats.map(rower).join('')}
      <path d="M-13.6-9.6C-15.8-5-14.6 1.6-11.6 3H11.2C14 1.8 14.8-3 11.4-7.4 15.6-5.2 16.6 1.6 13.4 5.2 12 6.8 9.6 7.2 7 7.2H-11L-15.8 7-13 4.8C-16.2 1-16.4-5.4-13.6-9.6Z"/></g>
    <path d="${oars}" fill="none" stroke="#dcae50" stroke-width="0.9"/>
    <path d="M-9.4 5H11.4" stroke="#5a3a0c" stroke-width="0.6"/><circle cx="-11.6" cy="5" r=".8" fill="#5a3a0c"/></g>`);
}

function skin() {
  const outline = 'M-15.6-1.4C-15.7-3.2-13-3.8-12.2-5.2C-12.6-7.6-13.6-10.4-13.4-12.8C-13.2-13.8-10.2-14-9.6-13.2C-9-11.4-8.4-9.6-7.4-9C-5.4-8.2-3.6-9.6-1.4-9C.6-8.4 2.4-8.8 4.2-9.6C5.4-10.4 5.8-12.2 6.6-13.2C7.8-14 10.6-14 11.8-13.4C13.2-12.6 13.8-11.6 13.4-10.2C12.6-8.6 13.4-6.4 14.2-4.8C15-2.6 13.2 0 13.4 2.4C13.6 4.6 15.4 7.2 15.4 10C15.4 12.4 15.2 13.8 13.2 14C11.4 14.2 9.8 13.6 9.4 11.8C9 9.8 8 8.8 6 8.8C3.6 8.8 1.8 9.8-.4 9.6C-2.6 9.4-4.4 8.8-6 9.6C-7.4 10.4-8.2 12.4-8.6 13.8C-9.6 14.4-12.2 14.4-12.8 13.4C-13.4 12-12 9.6-11.8 7C-11.8 5.2-12.4 3.8-13 3C-14.4 2.6-15.4 1.6-15.6-1.4Z'; // today's skin, unchanged
  const north = 'M-12.6-4.4C-11-2.6-9.6-3.2-9-4.6S-6.6-6.6-5.2-5.8-3.4-3.6-2.2-2.4M-2.2-2.4C-1.4-3.4-3-5.2-3-6.2S-.4-6.2.8-4.8 3-3 3.6-4.4 5.2-6.8 7-6 10.8-5.6 13.6-6.6';
  const south = 'M-12.4 4.4C-9 3.4-6 4.6-3.4 4.2S0 6.6 2.4 6.2 7 4.4 9 5.2 12 4.6 13.4 3.4';
  const spokes = (from, colour) => `<path d="${[0, 90, 180, 270].map((a) => { const t = ((a + from) * Math.PI) / 180; return `M0 0L${(30 * Math.sin(t)).toFixed(1)} ${(-30 * Math.cos(t)).toFixed(1)}`; }).join('')}" stroke="${colour}"/>`;
  return icon([radial('k-hide', [[0, '#f5e7c2'], [0.55, '#e8d09a'], [0.85, '#c79a5a'], [1, '#8f6230']], [0.46, 0.44, 0.62]), `<clipPath id="an-k-clip"><path d="${outline}"/></clipPath>`],
    `<path d="${outline}" fill="url(#an-k-hide)" stroke="#5a3a1a" stroke-width="1"/>
    <g clip-path="url(#an-k-clip)"><g stroke-width="0.5" opacity="0.85">${spokes(0, INK)}${spokes(45, '#4f7a3a')}${spokes(22.5, '#a8432e')}${spokes(67.5, '#a8432e')}</g>
      <path d="${north}${south}" fill="none" stroke="#7fa08c" stroke-width="2" opacity="0.45"/>
      <path d="${north}${south}" fill="none" stroke="${INK}" stroke-width="0.8"/></g>
    <ellipse cx="-6.8" cy="1.2" rx="1.3" ry="0.9" fill="#a8432e"/><ellipse cx="7.8" cy="1.4" rx="1.6" ry="0.8" fill="#c99a3a" stroke="${INK}" stroke-width="0.3"/>
    <circle r="3.5" fill="#f5e7c2" stroke="${INK}" stroke-width="0.6"/>${around(4, (a) => `<path d="M0-3.3.8-.8 0 0Z" fill="#8a6418" transform="rotate(${a})"/><path d="M0-3.3-.8-.8 0 0Z" fill="#e0b04a" transform="rotate(${a})"/>`)}`);
}

function anchor() {
  const arm = (flip) => `<g transform="scale(${flip} 1)"><path d="M-.6 13.8C5 11.8 9 7.4 10.8.6L13.6 1.6C12.6 8.4 8 14 1.2 15.4Z" fill="url(#an-a-wood)" stroke="${INK}" stroke-width="0.95"/>
    <path d="M9.2 4.6C10 3.2 10.4 1.8 10.8.6 11.4-1 12.6-2.6 14-3.6 14.4-1.2 14.2 2.4 12.8 5.6Z" fill="url(#an-a-iron)" stroke="${INK}" stroke-width="0.9"/></g>`;
  return icon([
    linear('a-wood', [[0, '#d29a58'], [0.5, '#93602c'], [1, '#553413']]), linear('a-shank', [[0, '#d9a566'], [0.45, '#a06a32'], [1, '#5c3815']], [0, 0, 1, 0]),
    linear('a-iron', [[0, '#a79a86'], [0.5, '#6a5f50'], [1, '#3a332a']]), linear('a-lead', [[0, '#d4cbb8'], [0.45, '#9a917e'], [1, '#5c5546']], [0, 0, 0, 1]),
  ], `<g transform="scale(0.95)"><circle cy="-12.4" r="2.5" fill="none" stroke="${INK}" stroke-width="2.4"/><circle cy="-12.4" r="2.5" fill="none" stroke="#d8b478" stroke-width="1.3"/>
    ${arm(1)}${arm(-1)}
    <path d="M-1.6-10.4H1.6L2 13.2 0 15.6-2 13.2Z" fill="url(#an-a-shank)" stroke="${INK}" stroke-width="0.95"/>
    <path d="M-1.6 8.6 1.8 9.8M-1.8 11 1.8 12.2" stroke="${INK}" stroke-width="0.6"/>
    <path d="M-9.6-7.6H9.6L9.2-4.2H-9.2Z" fill="url(#an-a-lead)" stroke="${INK}" stroke-width="0.95"/>
    <path d="M-2.2-8.2 2.2-3.6M2.2-8.2-2.2-3.6" stroke="${INK}" stroke-width="2.2"/><path d="M-2.2-8.2 2.2-3.6M2.2-8.2-2.2-3.6" stroke="#d8b478" stroke-width="1.2"/></g>`);
}

// Keyed by the id of the button each would sit in (public/index.html, #where .row)
export const icons = { open: abacus(), go: compass(), sights: pin(), voyages: ship(), charts: skin(), anchor: anchor() };
export const people = { A: coin(), B: helmsman(), C: crew() };
