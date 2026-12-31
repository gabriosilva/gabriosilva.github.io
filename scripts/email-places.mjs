// The drawings for the emails about new notes. Each is one place on one line,
// 512 wide with the ground at 96, and everything in it a believable size next to
// the rest. A quiet note gets a quiet place.
import { RESTING_BIRD } from '../components/site/bird.js';

export const INK = '#252420';
export const PAPER = '#f7f4ea';
const YELLOW = '#d99e25';
const RED = '#bc401f';

// Everything has an edge of paper, which only shows where an inbox is dark.
const flat = (d, color = INK) => `<path d="${d}" fill="${color}"/>`;
const solid = (d, color = INK) =>
  `<path d="${d}" fill="${color}" stroke="${PAPER}" stroke-width="3"/>${flat(d, color)}`;
const line = (d, width = 1.1, fill = 'none') =>
  `<path d="${d}" fill="none" stroke="${PAPER}" stroke-width="${width + 2}"/><path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${width}"/>`;
const box = (d, width) => line(d, width, PAPER);
const disc = (x, y, r, color = YELLOW) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
const ring = (x, y, r) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const arch = (x, w, h) =>
  `M${x} 96V${96 - h + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V96Z`;
const times = (n, draw) =>
  Array.from({ length: n }, (_, i) => draw(i)).join('');

const bird = (x, y, facing = 1, size = 1.5) =>
  `<g transform="translate(${x} ${y + 0.4}) scale(${facing * size} ${size})">${solid(RESTING_BIRD)}</g>`;
const hollow = (x, y, facing = 1, size = 1.5) =>
  `<g transform="translate(${x} ${y}) scale(${facing * size} ${size})"><path d="${RESTING_BIRD}" fill="${PAPER}" stroke="${INK}" stroke-width="${1.2 / size}"/></g>`;

/** Puts something on the ground at x, any size, with lines as thick as the rest. */
const put = (x, size, inside, facing = 1) =>
  `<g transform="translate(${x} ${96 - 96 * size}) scale(${facing * size} ${size})">${inside.replace(
    /stroke-width="([\d.]+)"/g,
    (_, width) => `stroke-width="${(width / size).toFixed(2)}"`,
  )}</g>`;

const DOG =
  line('M12 93C20 92 22 83 17 79', 2.4) +
  solid(
    'M-13 96V93L-11 92C-12 84 -13 78 -13 75C-17 76 -23 75 -23 72C-23 69 -18 69 -16 66C-14 60 -5 59 -2 64C2 65 3 73 0 77C8 80 14 87 14 96H-2L-4 90L-6 96Z',
  ) +
  `<path d="M-7 64C-3 65 -2 71 -5 75" fill="none" stroke="${PAPER}" stroke-width="1"/>` +
  disc(-13.5, 67.5, 0.9, PAPER);
const person = (x) =>
  solid(
    `M${x - 3} 96L${x - 5} 78Q${x - 5} 70 ${x} 70Q${x + 5} 70 ${x + 5} 78L${x + 3} 96Z`,
  ) +
  disc(x, 65, 5.4, PAPER) +
  disc(x, 65, 4.2, INK);

const PIANO =
  box('M14 96V44H82V96') +
  box('M11 40H85V45H11Z') +
  box('M8 66H88V74H8Z') +
  times(12, (i) =>
    i % 7 === 2 || i % 7 === 6 ? '' : flat(`M${12.6 + i * 6} 66h3.4v5h-3.4Z`),
  ) +
  line('M12 74V96M84 74V96M36 61L38 50H58L60 61M44 96V91M50 96V91') +
  bird(62, 40, -1);
const STOOL = line('M4 96L7 80M26 96L23 80') + solid('M1 76H29V81H1Z', RED);

const human =
  put(44, 0.72, DOG, -1) + put(399.6, 0.82, STOOL) + put(427.8, 0.82, PIANO);

const street =
  // The arcade
  box('M8 96V34H112V96M8 40H112') +
  times(4, (i) => flat(arch(14 + i * 24.5, 17, 42))) +
  line(times(4, (i) => `M${19 + i * 24.5} 47v-4h7v4`)) +
  // The clock
  box('M134 96V30H158V96Z') +
  solid('M130 30L146 14L162 30Z', RED) +
  line(`${ring(146, 42, 7)}M146 42V38M146 42H149`) +
  flat(arch(141, 10, 22)) +
  // The lamp
  line('M184 96V44Q184 38 190 38H196', 1.5) +
  solid('M190 38H202L200 45H192Z') +
  disc(196, 48, 2.6) +
  line(
    `${ring(222, 86, 9)}${ring(250, 86, 9)}M222 86L230 73H245L250 86M230 73L236 86L245 73M236 86H222M230 73L228 69M224.5 69H231.5M245 73L243.5 67H248.5`,
    1.3,
  ) +
  disc(300, 72, 24) +
  person(348) +
  put(378, 0.62, DOG) +
  // Up the steps
  line('M412 96V88H424V80H436V72H448V64H460V56', 1.3) +
  box('M460 96V56H504V96', 1.3) +
  flat(arch(473, 18, 28)) +
  hollow(486, 56, -1);

const windows = (x, y, across, down, dx, dy, w, h, color) =>
  times(across * down, (i) =>
    flat(
      `M${x + (i % across) * dx} ${y + Math.floor(i / across) * dy}h${w}v${h}h${-w}Z`,
      color,
    ),
  );
const TAXI =
  solid(
    'M0 91V83Q0 80 4 80L10 79L16 71H34L41 79L48 80.5Q51 81 51 85V91Z',
    YELLOW,
  ) +
  flat('M13.5 79L18 73.5H24V79ZM26.5 79V73.5H32.5L37 79Z', PAPER) +
  solid('M21 71V67.5H29V71Z') +
  times(7, (i) => flat(`M${13 + i * 4} ${i % 2 ? 84.5 : 82.5}h4v2h-4Z`)) +
  [11, 40]
    .map(
      (x) =>
        disc(x, 91, 6.5, PAPER) + disc(x, 91, 5, INK) + disc(x, 91, 1.6, PAPER),
    )
    .join('');
const pier = (x) =>
  box(`M${x - 13} 96V22H${x + 13}V96Z`) +
  line(`M${x - 15} 22H${x + 15}`, 1.6) +
  [-1.5, 9]
    .map((right) =>
      flat(
        `M${x + right - 7.5} 74V44Q${x + right - 7.5} 37 ${x + right - 3.75} 33Q${x + right} 37 ${x + right} 44V74Z`,
      ),
    )
    .join('');
/** A cable from one x to another, and what hangs from it down to the road. */
const cable = (from, to, count, height) => {
  const at = (t) => (from + (to - from) * t).toFixed(1);
  const y = (t) => height(t).toFixed(1);
  return (
    line(
      `M${from} 22${times(24, (i) => `L${at((i + 1) / 24)} ${y((i + 1) / 24)}`)}`,
      1.4,
    ) +
    line(
      times(
        count - 1,
        (i) => `M${at((i + 1) / count)} ${y((i + 1) / count)}V74`,
      ),
      0.7,
    )
  );
};
const slope = (t) => 22 + 52 * t;

const newYork =
  disc(391, 42, 15) +
  // A water tower on its roof
  box('M10 96V62H62V96M8 62H64') +
  windows(17, 69, 4, 2, 11.5, 13, 5, 7) +
  line('M24 62L27 46M48 62L45 46M25 55L47 47M47 55L25 47') +
  solid('M23 46V26H49V46Z') +
  solid('M20 26L36 13L52 26Z', RED) +
  // The one with the antenna
  box('M76 96V60H83V38H89V24H94V16H100V24H105V38H111V60H118V96') +
  line('M97 16V3') +
  line('M90 40V94M97 28V94M104 40V94M83 62V94M111 62V94', 0.9) +
  // A fire escape
  solid('M132 96V30H188V96Z', RED) +
  solid('M129 26H191V31H129Z') +
  windows(139, 38, 3, 3, 16, 19, 8, 10, PAPER) +
  `<path d="M146 50H175M146 69H175M146 46V50M175 46V50M160.5 46V50M146 65V69M175 65V69M160.5 65V69M150 69L170 50M150 88L170 69M150 88V91" fill="none" stroke="${INK}" stroke-width="1.3"/>` +
  put(204, 1, TAXI) +
  // The bridge, going out of the picture
  cable(330, 276, 6, slope) +
  cable(330, 452, 12, (t) => 22 + 184 * t * (1 - t)) +
  cable(452, 506, 6, slope) +
  line('M270 74H512M270 78H512', 1.2) +
  pier(330) +
  pier(452) +
  bird(300, 74, 1, 1.2) +
  hollow(392, 96, -1) +
  person(262);

/** By the name of the picture. The street is for any note without its own. */
// A note with drawings of its own can bring them along: the picture for
// limited-by-our-own-ambition was made with components/site/engravings.js.
export const NOTES = {
  street,
  'things-that-make-me-feel-human': human,
  'new-york': newYork,
};
