// Draws the pictures for the emails into public/email: eight places along a
// line, eight choices for each, the signature, and a place for each note from
// email-places.mjs. Run it after changing one:
//   node scripts/email-pictures.mjs
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';
import { RESTING_BIRD } from '../components/site/bird.js';
import { INK, NOTES, PAPER } from './email-places.mjs';

const FLYING = 'M-7 -2Q-2 -3 0 1Q2 -4 6 -4';

// Everything has an edge of paper, which only shows where an inbox is dark.
const place = (x, y, sx, sy, inside) =>
  `<g transform="translate(${x} ${y}) scale(${sx} ${sy})">${inside}</g>`;
const solid = (d, color = INK, size = 1) =>
  `<path d="${d}" fill="${color}" stroke="${PAPER}" stroke-width="${3.4 / size}"/><path d="${d}" fill="${color}"/>`;
const line = (d, width = 1.1, size = 1) =>
  [
    [PAPER, width + 2],
    [INK, width],
  ]
    .map(
      ([color, w]) =>
        `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w / size}"/>`,
    )
    .join('');

const bird = (x, facing = 1, size = 1.7) =>
  place(x, 96.6, facing * size, size, solid(RESTING_BIRD, INK, size));
const hollow = (x, facing = 1, size = 1.7) =>
  place(
    x,
    96,
    facing * size,
    size,
    `<path d="${RESTING_BIRD}" fill="${PAPER}" stroke="${INK}" stroke-width="${1.3 / size}"/>`,
  );
const fly = (x, y) => place(x, y, 1.3, 1.3, line(FLYING, 1.5, 1.3));
const tree = (x, h) =>
  solid(
    `M${x} ${96 - h}q-14.4 ${h * 0.94} 0 ${h}q14.4 ${-h * 0.06} 0 ${-h}`,
    '#294c40',
  );
const disc = (x, y, r, color) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
const moon = (x, y, r) =>
  solid(
    `M${x} ${y - r}a${r} ${r} 0 1 0 ${r} ${r * 1.25}a${r * 0.86} ${r * 0.86} 0 0 1 ${-r} ${-r * 1.25}Z`,
    '#d99e25',
  );
const column = (x, h) => {
  const top = 96 - h;
  return line(
    `M${x - 11} ${top}H${x + 11}M${x - 9} ${top + 4}H${x + 9}` +
      [-7, -2.4, 2.4, 7].map((i) => `M${x + i} ${top + 4}V92`).join('') +
      `M${x - 9} 92H${x + 9}M${x - 11} 95.4V93.6H${x + 11}V95.4`,
  );
};
const arch = (x, h) =>
  line(
    [15, 10]
      .map((w) => `M${x - w} 96V${111 - h}a${w} ${w} 0 0 1 ${2 * w} 0V96`)
      .join(''),
  );
const ring = (x, y, r) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const wheel = (x, y, r) =>
  line(
    Array.from({ length: 14 }, (_, i) => {
      const at = (d) =>
        `${x + d * Math.cos((i * Math.PI) / 7)} ${y + d * Math.sin((i * Math.PI) / 7)}`;
      return `M${at(r)}L${at(r + 4)}`;
    }).join('') +
      ring(x, y, r) +
      ring(x, y, 4),
  );

const YELLOW = '#d99e25';
const RED = '#bc401f';
// Tuned so that any row holds together.
// prettier-ignore
const PLACES = [
  [tree(26, 78), tree(20, 56) + tree(42, 74), tree(30, 44), column(30, 70), arch(32, 62), bird(34), tree(38, 84) + fly(12, 30), ''],
  [bird(30), hollow(32), bird(36, -1), '', fly(30, 40), tree(30, 60), bird(18, 1, 1.5) + bird(48, -1, 1.5), fly(18, 58) + fly(42, 34)],
  [arch(32, 74), column(32, 84), tree(30, 70), arch(32, 56), wheel(32, 75, 16), column(20, 66) + column(46, 66), bird(32), ''],
  [disc(32, 26, 13, YELLOW), disc(34, 32, 10, RED), moon(28, 24, 12), disc(30, 22, 16, '#163cb8'), fly(16, 24) + fly(44, 40), disc(32, 28, 13, YELLOW) + bird(32), moon(30, 26, 11) + hollow(30, -1), disc(34, 24, 12, RED) + bird(28, -1)],
  [bird(34, -1), hollow(28, -1), '', bird(30, 1, 2), bird(16, 1, 1.4) + hollow(44, -1, 1.4), fly(34, 50), tree(32, 52), bird(34)],
  [arch(32, 64), tree(24, 74) + tree(44, 50), column(32, 76), '', wheel(32, 78, 13), arch(32, 82), tree(32, 82), column(32, 58)],
  [fly(26, 28) + fly(46, 46) + fly(14, 52), bird(30, -1), hollow(32), fly(32, 34), '', bird(20, 1, 1.5) + bird(46, 1, 1.5), bird(34, -1, 2), fly(22, 60)],
  [tree(36, 66), column(34, 72), tree(22, 84) + tree(42, 60), bird(30, -1), arch(32, 70), tree(34, 40), hollow(30, -1), tree(30, 76) + fly(50, 26)],
];

// The g of the favicon, and the rest of the name in the same hand.
const NAME =
  'M52 29C52 5 15 19 15 46C15 66 48 47 58 21C52 53 43 99 17 89C-6 80 52 60 84 34' +
  'M118 29C118 5 81 19 81 46C81 66 114 47 124 21C120 36 114 57 125 57C137 57 150 40 158 22' +
  'M172 -18C162 10 153 34 153 46C153 60 168 60 177 51C187 41 187 23 176 22C167 21 158 32 154 42' +
  'M206 21C203 35 199 46 196 57C200 41 211 20 226 23' +
  'M243 21C239 35 233 46 236 53C240 62 254 50 264 38' +
  'M294 21C277 15 262 36 266 49C270 62 293 57 299 41C303 28 298 19 286 20M301 33C310 34 318 28 324 20';
const signature =
  `<path d="${NAME}" fill="none" stroke="${PAPER}" stroke-width="14"/>` +
  disc(252, 1, 11, PAPER) +
  `<path d="${NAME}" fill="none" stroke="${INK}" stroke-width="4.6"/>` +
  disc(252, 1, 7.5, '#284bd6');

// Three times the size they are shown at.
const save = (name, [x, y, w, h], width, inside) =>
  sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${width * 3}" height="${Math.round((width * 3 * h) / w)}" stroke-linecap="round" stroke-linejoin="round">${inside}</svg>`,
    ),
  )
    .png({ compressionLevel: 9, palette: true })
    .toFile(`public/email/${name}.png`);

await mkdir('public/email', { recursive: true });
await Promise.all([
  save('gabrio', [-6, -28, 340, 130], 114, signature),
  ...Object.entries(NOTES).map(([name, place]) =>
    save(`note-${name}`, [0, 0, 512, 96], 512, place),
  ),
  ...PLACES.flatMap((choices, i) =>
    choices.map((drawing, j) =>
      save(`${i + 1}${'abcdefgh'[j]}`, [0, 0, 64, 96], 64, drawing),
    ),
  ),
]);
