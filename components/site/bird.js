// The birds over the court: one stroke, two wings. M-7 -2Q-2 -3 0 1Q2 -4 6 -4
// Every pose here has the same eight points, there along the top of the bird and
// back along the bottom, so any pose can turn into any other.
const FLYING = [-7, -2, -2, -3, 0, 1, 2, -4, 6, -4, 2, -4, 0, 1, -2, -3];
const RESTING = [
  -10, -1.5, -4, -4, 0, -8, 3.5, -13, 8.5, -8.5, 6.5, -0.5, 1, -0.5, -4, -0.5,
];
// How far each point follows a wingbeat.
const WING = [4.6, 1.2, -1, 1.2, 4.6, 1.2, -1, 1.2];
const GATHER = 760;
const FLY = 2700;
/** How long the bird on the arrow stays up. */
export const TURN = 2300;
const NS = 'http://www.w3.org/2000/svg';

const mix = (a, b, t) => a + (b - a) * t;
const clamp = (t) => Math.min(1, Math.max(0, t));
const inOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
const bezier = (a, b, c, d, t) =>
  (1 - t) ** 3 * a +
  3 * (1 - t) ** 2 * t * b +
  3 * (1 - t) * t ** 2 * c +
  t ** 3 * d;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function outline(p) {
  const at = (i) => `${p[i].toFixed(2)} ${p[i + 1].toFixed(2)}`;
  return `M${at(0)}Q${at(2)} ${at(4)}Q${at(6)} ${at(8)}Q${at(10)} ${at(12)}Q${at(14)} ${at(0)}Z`;
}
/** From one pose to the wings, `open` of the way there. */
const pose = (from, open, beat = 0, size = 1) =>
  from.map((p, i) =>
    mix(
      p,
      i % 2
        ? (FLYING[i] + WING[(i - 1) / 2] * beat) * size
        : FLYING[i] * size * (1 - 0.1 * beat),
      open,
    ),
  );

/** @type {[x: number, facing: 1 | -1, outlined: boolean][]} */
export const FLOCK = [
  [12, 1, false],
  [46, 1, true],
  [70, -1, false],
];
/** The one on the arrow. */
const RIDER = [0, -1, false];
export const RESTING_BIRD = outline(RESTING);

const busy = new WeakSet();
/** A bird stirs: up, two or three wingbeats, and back where it was. */
export function stir(bird, wait = 0) {
  if (busy.has(bird) || still()) return;
  busy.add(bird);
  const long = 900 + Math.random() * 350,
    high = 7 + Math.random() * 7;
  let began = 0;
  function frame(now) {
    began ||= now + wait;
    const t = clamp((now - began) / long),
      up = Math.sin(Math.PI * t),
      open = clamp(up * 2.6);
    bird.setAttribute(
      'd',
      outline(
        pose(RESTING, open, Math.sin(t * long * 0.021)).map((p, i) =>
          i % 2 ? p - high * up : p,
        ),
      ),
    );
    if (t < 1 && bird.isConnected) return requestAnimationFrame(frame);
    bird.setAttribute('d', RESTING_BIRD);
    busy.delete(bird);
  }
  requestAnimationFrame(frame);
}

/** The one on the arrow goes for a turn above it and lands again. */
export function circle(bird) {
  if (busy.has(bird) || still()) return false;
  busy.add(bird);
  let began = 0;
  function frame(now) {
    began ||= now;
    const t = clamp((now - began) / TURN),
      open = inOut(clamp(Math.min(t, 1 - t) * 9)),
      round = 2 * Math.PI * inOut(t),
      x = 21 * Math.sin(round),
      y = -15 * (1 - Math.cos(round));
    const flap = t < 0.35 || t > 0.8 ? 1 : 0.25;
    bird.setAttribute(
      'd',
      outline(
        pose(RESTING, open, Math.sin(t * TURN * 0.019) * flap, 1.15).map(
          (p, i) => p + (i % 2 ? y : x),
        ),
      ),
    );
    if (t < 1 && bird.isConnected) return requestAnimationFrame(frame);
    bird.setAttribute('d', RESTING_BIRD);
    busy.delete(bird);
  }
  requestAnimationFrame(frame);
  return true;
}

/** The line under the address leaves as a bird, and the resting ones follow. */
export function flyAway(form) {
  if (still()) return;
  const line = form.querySelector('.line'),
    box = line.getBoundingClientRect(),
    top = scrollY;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText =
    'position:fixed;inset:0;width:100%;height:100%;max-width:none;overflow:visible;pointer-events:none;z-index:50;stroke-linecap:round;stroke-linejoin:round';
  svg.style.color = getComputedStyle(line).color;
  const flat = [
    -0.5, 0, -0.25, 0, 0, 0, 0.25, 0, 0.5, 0, 0.25, 0, 0, 0, -0.25, 0,
  ].map((p) => p * box.width);
  const leaving = [
    {
      from: flat,
      x: box.left + box.width / 2,
      y: box.bottom - 0.5,
      nest: box.left + box.width * 0.42,
      big: 2.7,
      gather: GATHER,
      wait: 0,
      far: 330,
    },
  ];
  for (const [i, bird] of form
    .querySelectorAll('.flock path, .rider path')
    .entries()) {
    const at = bird.getBoundingClientRect(),
      x = at.left + at.width / 2,
      size = bird.getCTM().d,
      [, facing, hollow] = FLOCK[i] ?? RIDER;
    leaving.push({
      from: RESTING.map((p, j) => (j % 2 ? p : p * facing) * size),
      x,
      y: at.bottom,
      nest: x,
      big: 1.5,
      gather: 260,
      wait: 420 + ((i * 7) % 4) * 130,
      far: 90 + i * 45,
      hollow,
    });
  }
  for (const b of leaving) {
    b.path = document.createElementNS(NS, 'path');
    b.path.setAttribute('stroke', 'currentColor');
    b.path.setAttribute('fill', b.hollow ? 'none' : 'currentColor');
    svg.append(b.path);
  }
  document.body.append(svg);
  let began = 0;
  function frame(now) {
    began ||= now;
    // Walking to another page leaves the birds behind.
    if (!line.isConnected || !line.offsetParent) return svg.remove();
    let left = 0;
    for (const b of leaving) {
      const age = Math.max(0, now - began - b.wait),
        start = b.gather * 0.8,
        g = inOut(clamp(age / b.gather)),
        f = clamp((age - start) / FLY),
        away = f ** 1.35;
      if (f < 1) left++;
      const right = Math.min(b.nest + b.far, innerWidth - 26);
      const x = bezier(0, -46, 70, right - b.nest, away) + mix(b.x, b.nest, g),
        h = bezier(0, -70, -230, -Math.max(380, innerHeight * 0.62), away);
      // It beats hard to leave the ground, then in short bursts between glides.
      const rhythm = f < 0.4 ? 1 : clamp(Math.sin(f * 21) * 1.6 + 0.5),
        beat = Math.sin((age - start) / 62) * rhythm * clamp(f * 14);
      const points = pose(b.from, g, beat, mix(b.big, 1.05, away));
      b.path.setAttribute(
        'd',
        outline(
          points.map((p, i) =>
            i % 2 ? p + b.y + h - (scrollY - top) - 9 * g : p + x,
          ),
        ),
      );
      b.path.setAttribute('stroke-width', mix(1, mix(1.9, 1.2, away), g));
      b.path.style.opacity = clamp((1 - f) * 6);
    }
    if (left) requestAnimationFrame(frame);
    else svg.remove();
  }
  requestAnimationFrame(frame);
}
