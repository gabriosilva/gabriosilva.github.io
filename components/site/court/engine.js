// The moving parts of the site: the court, the door in its floor, the machine
// behind it, and the ways of getting from one page to another.
import { gallery } from './arcade.js';
import { NOTES } from './recording.js';
import { NOTE_KEYS, ORDER, PATHS, keyOf } from './paths.js';

/** Runs once, when all the pages are in the document. */
export function start(titlesOf) {
  const $ = (s) => document.querySelector(s),
    END = 471,
    START = 8.2,
    TAU = Math.PI * 2;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get() {
      try {
        return sessionStorage.hour;
      } catch {}
    },
    set(v) {
      try {
        sessionStorage.hour = v;
      } catch {}
    },
  };
  let hour =
      new URLSearchParams(location.search).get('hour') ||
      store.get() ||
      'morning',
    C;
  let time = 64,
    heard = false,
    held = false,
    last = performance.now();
  const audio = new Audio();
  // Nothing of the recording is downloaded until someone reaches for it.
  audio.preload = 'none';
  audio.src = '/audio/second-improvisation.m4a';
  const warm = () => {
    if (audio.preload === 'none') {
      audio.preload = 'auto';
      audio.load();
    }
  };
  const palette = () =>
    hour === 'night'
      ? {
          paper: '#151a2c',
          ink: '#f5ebd3',
          blue: '#8cd1ff',
          red: '#fa724d',
          gold: '#f9ca68',
          green: '#5e9f86',
          violet: '#38314d',
          sheet: '#d9cba6',
          hole: '#151a2c',
          wood: '#3a3350',
          tile: '#233553',
          disc: '#202a44',
          brass: '#f9ca68',
          lit: '#f9ca68',
          lit2: '#f9ca68',
          steel: '#46698a',
          moss: '#2c4a49',
          plum: '#40385c',
        }
      : {
          paper: '#f7f4ea',
          ink: '#191e29',
          blue: '#144799',
          red: '#c94729',
          gold: '#efb847',
          green: '#336958',
          violet: '#b6a0bb',
          sheet: '#e9dfc2',
          hole: '#23222a',
          wood: '#8b4a33',
          tile: '#dfdfc6',
          disc: '#e4d7b2',
          brass: '#b98a3c',
          lit: '#144799',
          lit2: '#efb847',
          steel: '#6f8fa6',
          moss: '#7f9a83',
          plum: '#b6a0bb',
        };
  function sheet(el) {
    const r = el.getBoundingClientRect(),
      k = Math.min(devicePixelRatio || 1, 2),
      w = Math.round(r.width * k),
      h = Math.round(r.height * k);
    if (el.width !== w || el.height !== h) {
      el.width = w;
      el.height = h;
    }
    const g = el.getContext('2d');
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, r.width, r.height);
    return [g, r.width, r.height];
  }
  const circle = (g, x, y, r, f, s, w = 1.3) => {
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    if (f) {
      g.fillStyle = f;
      g.fill();
    }
    if (s) {
      g.strokeStyle = s;
      g.lineWidth = w;
      g.stroke();
    }
  };
  const seg = (g, x, y, u, v, c, w = 1) => {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(u, v);
    g.strokeStyle = c;
    g.lineWidth = w;
    g.stroke();
  };
  const wrap = () => {
    time = Math.max(0, Math.min(END - 0.1, time));
  };

  // One unit of radius is one tooth, so any two wheels that touch will mesh.
  const DISC = 128;
  // Red is kept for middle C and yellow for the coat and the notes being played.
  // [name, driven by, teeth, direction from that wheel in degrees, colour, spokes, layer]
  const TRAIN = [
    ['p', 'disc', 26, -38, 'steel', 0, 1],
    ['east', 'p', 620, -20, 'moss', 10, 1],
    ['west', 'disc', 900, 158, 'plum', 12, 1],
    ['nw', 'west', 380, -75, 'disc', 8, 1],
    ['s', 'east', 300, 95, 'disc', 8, 1],
    ['s2', 's', 90, 190, 'steel', 6, 1],
    ['e2', 'east', 520, 10, 'plum', 10, 1],
    ['n', 'nw', 210, -5, 'steel', 7, 1],
    ['sw', 'west', 240, 55, 'moss', 7, 1],
    ['w2', 'west', 700, 200, 'moss', 12, 1],
    ['ne', 'e2', 430, -85, 'disc', 9, 1],
    ['se', 's', 210, 38, 'plum', 6, 1],
    // Behind them, driven from the same axles.
    ['ea', '=east', 150, 0, 'steel', 6, 0],
    ['eb', 'ea', 232, 172, 'plum', 8, 0],
    ['ec', 'eb', 58, 75, 'steel', 0, 0],
    ['ed', 'ec', 150, 30, 'disc', 7, 0],
    ['ee', 'ea', 190, -60, 'disc', 7, 0],
    ['ef', 'ea', 260, 48, 'moss', 8, 0],
    ['wa', '=west', 210, 0, 'steel', 6, 0],
    ['wb', 'wa', 270, -14, 'moss', 8, 0],
    ['wc', 'wb', 64, -62, 'steel', 0, 0],
    ['wd', 'wc', 170, 220, 'disc', 7, 0],
    ['we', 'wa', 300, 75, 'disc', 9, 0],
    ['wf', 'wb', 96, 62, 'plum', 6, 0],
    ['wg', 'wa', 260, 190, 'plum', 8, 0],
  ];
  const wheels = { disc: { x: 0, y: 0, n: DISC, sign: 1 } };
  for (const [id, by, n, deg, colour, spokes, layer] of TRAIN) {
    if (by[0] === '=') {
      const p = wheels[by.slice(1)];
      wheels[id] = {
        axle: p,
        x: p.x,
        y: p.y,
        n,
        colour,
        spokes,
        layer,
        ratio: p.ratio,
      };
      continue;
    }
    const p = wheels[by],
      q = (deg * Math.PI) / 180;
    wheels[id] = {
      from: p,
      n,
      q,
      colour,
      spokes,
      layer,
      x: p.x + (p.n + n) * Math.cos(q),
      y: p.y + (p.n + n) * Math.sin(q),
      ratio: (-(p.ratio || 1) * p.n) / n,
    };
  }
  // A tooth on one wheel always meets a gap on the next.
  const turnOf = (w, phi) =>
    w.axle
      ? turnOf(w.axle, phi)
      : w.from
        ? w.q +
          Math.PI +
          ((w.q - turnOf(w.from, phi)) * w.from.n) / w.n -
          Math.PI / w.n
        : phi;
  const mix = (a, b, t) =>
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.round(
          parseInt(a.slice(i, i + 2), 16) * (1 - t) +
            parseInt(b.slice(i, i + 2), 16) * t,
        )
          .toString(16)
          .padStart(2, '0'),
      )
      .join('');
  const cuts = {},
    teeth = (n) => {
      if (cuts[n]) return cuts[n];
      const p = new Path2D();
      for (let i = 0; i < n; i++)
        for (const [o, s] of [
          [-0.31, -1.9],
          [-0.17, 1.7],
          [0.17, 1.7],
          [0.31, -1.9],
        ]) {
          const a = ((i + o) / n) * TAU;
          p.lineTo((n + s) * Math.cos(a), (n + s) * Math.sin(a));
        }
      p.closePath();
      return (cuts[n] = p);
    };
  const ringOf = (p, x, y, r) => {
    p.moveTo(x + r, y);
    p.arc(x, y, r, 0, TAU);
  };
  const forms = {};
  // Seen from very far away a wheel loses its teeth and its smallest holes.
  function form(w, tiny) {
    const key = w.n + '/' + w.spokes + tiny;
    if (forms[key]) return forms[key];
    const n = w.n,
      body = new Path2D(),
      detail = new Path2D();
    if (tiny) ringOf(body, 0, 0, n);
    else body.addPath(teeth(n));
    if (!w.spokes) {
      for (let i = 0; i < 5; i++)
        ringOf(
          body,
          n * 0.56 * Math.cos((i * TAU) / 5),
          n * 0.56 * Math.sin((i * TAU) / 5),
          n * 0.15,
        );
      ringOf(body, 0, 0, n * 0.1);
      return (forms[key] = { body, detail });
    }
    const rim = n - (12 + n * 0.075),
      hub = Math.max(12, n * 0.13),
      arms = new Path2D(),
      a = 4 + n * 0.026,
      b = 3 + n * 0.017;
    ringOf(body, 0, 0, rim);
    // Lightening holes around the rim, and braced arms on the large wheels.
    const holes = Math.round(n / 11),
      mid = (rim + n - 3) / 2;
    if (n > 140 && !tiny)
      for (let i = 0; i < holes; i++) {
        const q = ((i + 0.5) * TAU) / holes;
        ringOf(body, mid * Math.cos(q), mid * Math.sin(q), (n - rim) * 0.2);
      }
    for (let i = 0; i < w.spokes; i++) {
      const q = (i * TAU) / w.spokes,
        c = Math.cos(q),
        z = Math.sin(q),
        at = (x, y) => [x * c - y * z, x * z + y * c],
        x0 = hub * 0.92,
        x1 = rim + 1;
      arms.moveTo(...at(x0, -a));
      arms.lineTo(...at(x1, -b));
      arms.lineTo(...at(x1, b));
      arms.lineTo(...at(x0, a));
      arms.closePath();
      if (n > 140 && !tiny) {
        const bays = Math.max(4, Math.round((x1 - x0) / (a * 2.4)));
        for (let j = 0; j < bays; j++) {
          const u = x0 + ((x1 - x0) * (j + 0.12)) / bays,
            v = x0 + ((x1 - x0) * (j + 0.88)) / bays,
            h = (x) => (a + ((b - a) * (x - x0)) / (x1 - x0)) * 0.66;
          // Triangular openings, alternating sides.
          const flip = j % 2 ? 1 : -1;
          arms.moveTo(...at(u, h(u) * flip));
          arms.lineTo(...at(v, h(v) * flip));
          arms.lineTo(...at((u + v) / 2, -h((u + v) / 2) * flip));
          arms.closePath();
        }
      }
    }
    const cap = new Path2D();
    ringOf(cap, 0, 0, hub);
    for (let i = 0; i < w.spokes; i++) {
      const q = ((i + 0.5) * TAU) / w.spokes;
      ringOf(
        cap,
        hub * 0.68 * Math.cos(q),
        hub * 0.68 * Math.sin(q),
        hub * 0.1,
      );
    }
    ringOf(cap, 0, 0, hub * 0.3);
    ringOf(detail, 0, 0, n - 5);
    ringOf(detail, 0, 0, rim + 3);
    return (forms[key] = { body, arms, cap, detail });
  }
  function wheel(g, w, a, lw, tiny) {
    const f = form(w, tiny),
      back = w.layer === 0,
      fill = back ? mix(C[w.colour], C.paper, 0.62) : C[w.colour],
      ink = back ? mix(C.ink, C.paper, 0.58) : C.ink;
    g.save();
    g.translate(w.x, w.y);
    g.rotate(a);
    g.fillStyle = fill;
    g.strokeStyle = ink;
    g.lineWidth = lw;
    if (f.arms) {
      g.fill(f.arms, 'evenodd');
      g.stroke(f.arms);
    }
    g.fill(f.body, 'evenodd');
    g.stroke(f.body);
    if (f.cap) {
      g.fill(f.cap, 'evenodd');
      g.stroke(f.cap);
    }
    g.lineWidth = lw * 0.5;
    g.stroke(f.detail);
    g.restore();
  }
  const reach = (n) => 27 + ((n - 36) / 62) * 90;
  // The window in the middle of the disc holds the whole machine again, K times smaller.
  const HOLE = 22,
    WORLD = 2100,
    K = WORLD / HOLE,
    LOGK = Math.log(K);
  const tracks = {};
  for (const [s, d, n] of NOTES) {
    const a = (s / END) * TAU,
      z = Math.max(0.0075, (Math.min(d, 5) / END) * TAU),
      r = reach(n),
      p = (tracks[n] ??= new Path2D());
    p.moveTo(r * Math.cos(a), r * Math.sin(a));
    p.arc(0, 0, r, a, a + z);
  }
  function face(p, reachOf) {
    if (reachOf > DISC - 4) {
      p.fillStyle = C.disc;
      p.fill(teeth(DISC));
      p.strokeStyle = C.ink;
      p.lineWidth = 0.75;
      p.stroke(teeth(DISC));
      circle(p, 0, 0, DISC - 5.5, null, C.ink, 0.4);
    } else circle(p, 0, 0, DISC, C.disc);
    p.lineCap = 'round';
    for (const n in tracks)
      if (reach(+n) < reachOf + 2) {
        p.lineWidth = n === '60' ? 1.55 : 1.05;
        p.strokeStyle = n === '60' ? C.red : C.ink;
        p.stroke(tracks[n]);
      }
  }
  const plates = {};
  function print(k, hr) {
    const old = plates[hr];
    if (old && old.k === k) return old.el;
    const el = document.createElement('canvas');
    el.width = el.height = Math.ceil(268 * k);
    const p = el.getContext('2d');
    p.scale(k, k);
    p.translate(134, 134);
    face(p, 200);
    plates[hr] = { k, el };
    return el;
  }
  // Someone out with a dog. They walk as fast as the wheel turns, so they stay where they are.
  function walkers(g, flat) {
    const walked = (time / END) * DISC,
      col = (c) => flat || c,
      ink = col(C.ink),
      step = (walked * TAU) / 2,
      trot = walked * TAU * 1.5;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (const p of [0, Math.PI]) {
      const f = 2.7 * Math.sin(step + p),
        up = Math.max(0, Math.cos(step + p)) * 0.7;
      g.beginPath();
      g.moveTo(0, -8.4);
      g.lineTo(f * 0.55 + 0.5, -4.4 - up * 0.3);
      g.lineTo(f, -0.5 - up);
      g.lineTo(f + 1.1, -0.4 - up);
      g.strokeStyle = ink;
      g.lineWidth = 1.35;
      g.stroke();
    }
    const sway = Math.sin(step * 2) * 0.12;
    g.beginPath();
    g.moveTo(-1.2, -14.1 + sway);
    g.quadraticCurveTo(1.3, -14.9 + sway, 1.7, -13.2 + sway);
    g.lineTo(2.5, -7.1);
    g.lineTo(-2.5, -7.1);
    g.closePath();
    g.fillStyle = col(C.gold);
    g.fill();
    if (!flat) {
      g.strokeStyle = C.ink;
      g.lineWidth = 0.45;
      g.stroke();
    }
    circle(g, 0.5, -16.1 + sway, 1.65, ink);
    g.beginPath();
    g.moveTo(0.6, -12.8 + sway);
    g.lineTo(2.6, -10.4);
    g.lineTo(4.4, -10.2);
    g.strokeStyle = ink;
    g.lineWidth = 0.95;
    g.stroke();
    g.beginPath();
    g.moveTo(4.4, -10.2);
    g.quadraticCurveTo(7, -6, 11.9, -5.1);
    g.lineWidth = 0.3;
    g.stroke();
    for (const [x, p] of [
      [8.2, 0],
      [9, Math.PI],
      [11.6, Math.PI],
      [12.3, 0],
    ])
      seg(
        g,
        x,
        -2.6,
        x + 0.8 * Math.sin(trot + p),
        -0.35 - Math.max(0, Math.cos(trot + p)) * 0.35,
        ink,
        0.8,
      );
    g.beginPath();
    g.ellipse(10.2, -3.3, 2.9, 1.45, -0.06, 0, TAU);
    g.fillStyle = ink;
    g.fill();
    for (const [x, y, r] of [
      [8, -3.9, 1],
      [9.4, -4.4, 1],
      [11, -4.5, 1],
      [12.6, -4.7, 1.15],
      [13.6, -6, 1.35],
      [12.8, -6.5, 0.9],
      [14.9, -5.6, 0.72],
      [12.7, -5.6, 0.85],
    ])
      circle(g, x, y, r, ink);
    g.beginPath();
    g.moveTo(7.6, -3.8);
    g.quadraticCurveTo(6, -4.6 + 0.35 * Math.sin(trot), 6.6, -6.1);
    g.lineWidth = 0.95;
    g.strokeStyle = ink;
    g.stroke();
  }

  // The same curve as a CSS cubic-bezier: slow to leave, very soft to land.
  const curve = (x1, y1, x2, y2) => (x) => {
    let a = 0,
      b = 1;
    for (let i = 0; i < 22; i++) {
      const t = (a + b) / 2;
      3 * x1 * t * (1 - t) ** 2 + 3 * x2 * t * t * (1 - t) + t ** 3 < x
        ? (a = t)
        : (b = t);
    }
    const t = (a + b) / 2;
    return 3 * y1 * t * (1 - t) ** 2 + 3 * y2 * t * t * (1 - t) + t ** 3;
  };
  const ease = curve(0.62, 0, 0.12, 1);
  // The recording begins with 8.6 seconds of silence. The journey fits inside it.
  const LEAVE = 1.3,
    TRIP = 7.3;

  const PALETTES = {};
  {
    const was = hour;
    for (const h of ['morning', 'night']) {
      hour = h;
      PALETTES[h] = palette();
    }
    hour = was;
  }
  const other = (h) => (h === 'night' ? 'morning' : 'night');
  let view = {},
    depth = null,
    rush = null,
    pace = 0,
    shade = document.createElement('canvas');
  const frameOf = (w, h, low = 0) => {
    const near = Math.min(
        (w * 0.4) / DISC,
        (h * 0.53 - 14) / 154,
        (h * 0.43) / DISC,
        2.5,
      ),
      base = Math.hypot(w / 2, Math.max(h * 0.53, h * 0.47 + low)) / WORLD;
    return {
      near,
      base,
      far: Math.max(base, Math.min(0.33, w / 1500)),
      at: (s) => Math.log(s / base) / LOGK,
    };
  };
  function world(g, scale, hr, o) {
    C = PALETTES[hr];
    const { w, h, X, Y, px, near, phi } = o,
      big = Math.hypot(w / 2, Math.max(Y, h - Y)) / scale;
    const L = -X / scale,
      Q = (w - X) / scale,
      T = -Y / scale,
      B = (h - Y) / scale,
      lw = Math.min(1, scale * 1.5) / scale;
    const seen = (o) => {
      const dx = Math.max(L - o.x, 0, o.x - Q),
        dy = Math.max(T - o.y, 0, o.y - B);
      return Math.hypot(dx, dy) < o.n + 3;
    };
    if (big > DISC - 3)
      for (const layer of [0, 1])
        for (const [id] of TRAIN) {
          const o = wheels[id];
          if (o.layer === layer && seen(o))
            wheel(g, o, turnOf(o, phi), lw, scale < 0.1);
        }
    if (DISC * scale < 0.6) return;
    g.save();
    g.rotate(phi);
    const k = near * px * 2;
    if (scale <= near * 2) {
      g.imageSmoothingQuality = 'high';
      g.drawImage(print(k, hr), -134, -134, 268, 268);
    } else face(g, big);
    g.restore();
    if (scale > 0.05) {
      const SW = 44,
        SH = 112,
        z = near * px;
      shade.width = Math.ceil(SW * z);
      shade.height = Math.ceil(SH * z);
      const q = shade.getContext('2d');
      q.scale(z, z);
      q.translate(10, 0);
      q.scale(1.5, -6);
      walkers(q, hr === 'night' ? '#050914' : '#33264f');
      g.save();
      g.beginPath();
      g.arc(0, 0, DISC - 1.5, 0, TAU);
      g.clip();
      g.globalAlpha = hr === 'night' ? 0.72 : 0.46;
      g.drawImage(shade, -10.5, -DISC + 0.8, SW, SH);
      g.restore();
      const grow =
        1 + 1.6 * Math.max(0, Math.min(1, Math.log(near / scale) / 2));
      if (Math.abs(slip) < 0.3)
        for (const [s, d, n, v] of NOTES) {
          if (s > time) break;
          const age = time - s,
            z =
              Math.min(1, age / 0.07) *
              Math.max(0, 1 - Math.max(0, age - Math.min(d, 2.5)) / 0.45);
          if (z <= 0) continue;
          const size = (1.3 + 1.7 * v) * z * grow;
          circle(g, 0, -reach(n), size + 0.7, C.disc);
          circle(
            g,
            0,
            -reach(n),
            size,
            n === 60 ? C.red : C.gold,
            hr === 'night' ? null : C.ink,
            0.5,
          );
        }
      if (big > DISC - 4) {
        g.save();
        g.translate(0, -DISC - 1.6);
        g.scale(1.25, 1.25);
        walkers(g);
        g.restore();
      }
    }
    // Inside the window it is the other hour.
    circle(g, 0, 0, HOLE + 2.6, C.disc, C.ink, 0.6);
    g.save();
    g.beginPath();
    g.arc(0, 0, HOLE, 0, TAU);
    g.clip();
    g.fillStyle = PALETTES[other(hr)].paper;
    g.fill();
    g.scale(1 / K, 1 / K);
    world(g, scale / K, other(hr), o);
    g.restore();
    C = PALETTES[hr];
    circle(g, 0, 0, HOLE, null, C.ink, 0.6);
  }
  let slip = 0,
    slip0 = 0;
  function draw() {
    const [g, w, h] = sheet($('#disc')),
      low = under(),
      f = frameOf(w, h - low, low),
      X = w / 2,
      Y = (h - low) * 0.53;
    if (depth === null) depth = f.at(f.far);
    // Crossing a window: the world inside becomes the world.
    while (depth >= 1) {
      depth--;
      if (rush) (rush.a--, rush.b--);
      hour = other(hour);
      light();
    }
    while (depth < 0) {
      depth++;
      if (rush) (rush.a++, rush.b++);
      hour = other(hour);
      light();
    }
    const scale = f.base * K ** depth;
    view = { X, Y, scale };
    g.fillStyle = PALETTES[hour].paper;
    g.fillRect(0, 0, w, h);
    g.save();
    g.translate(X, Y);
    g.scale(scale, scale);
    world(g, scale, hour, {
      w,
      h,
      X,
      Y,
      px: Math.min(devicePixelRatio || 1, 2),
      near: f.near,
      phi: -Math.PI / 2 - (time / END) * TAU,
    });
    g.restore();
    C = PALETTES[hour];
  }
  // The hour in the machine is always the opposite of the hour in the court.
  hour = other(hour);
  const figure = $('.front'),
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    smooth = (t) => t * t * (3 - 2 * t),
    part = (t, a, b) => smooth(clamp((t - a) / (b - a))),
    lerp = (a, b, t) => a + (b - a) * t;
  let way = 'door';
  let open = 0,
    cam = 0,
    openTo = 0,
    trip = null,
    wait = 0,
    machineAt = null;
  const COURT = {
    morning: {
      line: '#191e29',
      trim: '#191e29',
      stone: '#e9dfc2',
      dim: '#c9b995',
      leaf: '#a64727',
      leaf2: '#8b3820',
      shade: '#172035',
      deep: '#22303a',
      brass: '#a64727',
      metal: '#2b2323',
    },
    night: {
      line: '#0f1626',
      trim: '#f0deb0',
      stone: '#1f2538',
      dim: '#3a4157',
      leaf: '#c0643a',
      leaf2: '#93492b',
      shade: '#0b1122',
      deep: '#0c1322',
      brass: '#ffab4f',
      metal: '#f4ce85',
    },
  };
  // The original drawing, kept as it is. Copies of it are only used once the view begins to move.
  const art = {};
  for (const h of ['morning', 'night'])
    fetch('/drawings/' + h + '-court.svg')
      .then((r) => r.text())
      .then(async (source) => {
        const el = figure.querySelector('.drawing[data-hour=' + h + ']');
        const moving = el.querySelector('img') ? performance.now() / 1000 : 0;
        el.innerHTML = source
          .replaceAll('id="', 'id="' + h + '-')
          .replaceAll('url(#', 'url(#' + h + '-');
        const svg = el.firstElementChild;
        svg.setCurrentTime(moving);
        if (still) svg.pauseAnimations();
        const doc = new DOMParser().parseFromString(source, 'image/svg+xml');
        doc.querySelector('animateTransform').parentElement.remove();
        const picture = async (x, y, w, hh, k) => {
          const root = doc.documentElement;
          root.setAttribute('viewBox', [x, y, w, hh].join(' '));
          root.setAttribute('width', w * k);
          root.setAttribute('height', hh * k);
          root.setAttribute('preserveAspectRatio', 'none');
          const url = URL.createObjectURL(
              new Blob([new XMLSerializer().serializeToString(doc)], {
                type: 'image/svg+xml',
              }),
            ),
            img = new Image();
          img.src = url;
          await img.decode();
          const el = document.createElement('canvas');
          el.width = w * k;
          el.height = hh * k;
          el.getContext('2d').drawImage(img, 0, 0, w * k, hh * k);
          URL.revokeObjectURL(url);
          return { el, x, y, w, h: hh, k };
        };
        art[h] = {
          svg,
          wide: await picture(0, 0, 1200, 481, 2),
          close: await picture(420, 200, 330, 281, 8),
        };
      });
  const poly = (g, p) => {
    g.beginPath();
    p.forEach((a) => g.lineTo(...a));
    g.closePath();
  };
  const shape = (g, p, f, s, w = 1.4) => {
    poly(g, p);
    if (f) {
      g.fillStyle = f;
      g.fill();
    }
    if (s) {
      g.strokeStyle = s;
      g.lineWidth = w;
      g.lineJoin = 'round';
      g.stroke();
    }
  };
  const put = (g, a) => g.drawImage(a.el, a.x, a.y, a.w, a.h);
  // The floor's own perspective, from the original drawing.
  const at = (j, y) => [600 + (y - 210) * j * 0.755, y];
  const TILE = [at(-1, 350), at(0, 350), at(0, 400), at(-1, 400)];
  const DX = 537,
    BASE = 376,
    DW = 27,
    DH = 140;
  const WAYS = {
    door: {
      c: [DX, BASE - 5 - DH / 2],
      box: [DW * 2, DH],
      open: 3.3,
      start: 2.6,
      trip: 4.75,
      q: 1,
      m: 0.0021,
    },
  };
  const softRise = curve(0.45, 0, 0.2, 1);
  // The stone sides of a hole between two lines of the floor. A plumb line stays vertical in this drawing.
  function shaft(g, c, j0, j1, depth = 60) {
    const under = (j, y, d) => {
      const p = at(j, y);
      return [p[0], p[1] + (d * (y - 210)) / 166];
    };
    g.fillStyle = c.deep;
    g.fillRect(400, 340, 400, 70);
    for (const j of [j0, j1])
      if (j)
        shape(
          g,
          [
            under(j, 350, 0),
            under(j, 400, 0),
            under(j, 400, depth),
            under(j, 350, depth),
          ],
          c.dim,
          c.line,
          0.8,
        );
    shape(
      g,
      [
        under(j0, 350, 0),
        under(j1, 350, 0),
        under(j1, 350, depth),
        under(j0, 350, depth),
      ],
      c.stone,
      c.line,
      0.8,
    );
    for (let k = 1; k * 11 < depth; k++) {
      const l = under(j0, 350, k * 11),
        r = under(j1, 350, k * 11);
      seg(g, ...l, ...r, c.line, 0.5);
      for (const j of [j0, j1])
        if (j)
          seg(
            g,
            ...under(j, 350, k * 11),
            ...under(j, 400, k * 11),
            c.line,
            0.5,
          );
    }
    for (let k = 0; k * 11 < depth; k++)
      for (let x = j0 + (k % 2 ? 0.17 : 0.34); x < j1; x += 0.34)
        seg(
          g,
          ...under(x, 350, k * 11),
          ...under(x, 350, k * 11 + 11),
          c.line,
          0.5,
        );
    const f = g.createLinearGradient(0, 350, 0, 398);
    f.addColorStop(0, 'rgba(12,16,32,.12)');
    f.addColorStop(1, 'rgba(12,16,32,.92)');
    g.fillStyle = f;
    g.fillRect(400, 340, 400, 70);
  }
  const ways = {
    door(g, o, pic, c, through, e, zoom) {
      const sink = part(o, 0, 0.1),
        slide = part(o, 0.08, 0.29),
        rise = o >= 0.78 ? 1 : softRise(clamp((o - 0.25) / 0.53)),
        turn = part(o, 0.8, 1);
      // How far below the floor the platform still is, measured where the door stands.
      const low = 208 * (1 - rise),
        row = (y) => (y - 210) / (BASE - 210);
      if (rise < 1) {
        g.save();
        poly(g, TILE);
        g.clip();
        shaft(g, c, -1, 0);
        if (slide < 1) {
          // The tile drops, then slides under its neighbour. Near rows move further than far ones.
          const k = 0.755 * 1.06 * slide,
            d = (7 * sink) / (BASE - 210);
          g.save();
          g.transform(1, 0, -k, 1 + d, 210 * k, -210 * d);
          poly(g, TILE);
          g.clip();
          put(g, pic);
          g.restore();
          const at2 = ([x, y]) => [x - k * (y - 210), y + d * (y - 210)];
          shape(
            g,
            TILE.map(at2),
            'rgba(12,16,32,' + 0.28 * sink + ')',
            c.line,
            1.1,
          );
        } else {
          // The same piece of floor comes up as a platform, with the door standing on it.
          const d = low / (BASE - 210);
          g.save();
          g.transform(1, 0, 0, 1 + d, 0, -210 * d);
          poly(g, TILE);
          g.clip();
          put(g, pic);
          g.restore();
          shape(
            g,
            TILE.map(([x, y]) => [x, y + low * row(y)]),
            'rgba(12,16,32,' + 0.6 * (1 - rise) + ')',
            c.line,
            1.1,
          );
        }
        g.restore();
        shape(
          g,
          TILE,
          null,
          c.line,
          1.1 * clamp(o * 12) * clamp((1 - rise) * 12),
        );
      }
      if (!rise) return;
      const L = DX - DW,
        Q = DX + DW,
        F = BASE - 5,
        T = F - DH;
      // The shadow grows with the part above the floor. It only reaches the platform once that is level.
      const S = 74 * rise,
        wide = (74 * (BASE + S - 210)) / (BASE - 210),
        cast = [
          [L - 10, BASE],
          [Q + 10, BASE],
          [Q + 10 - 150 * rise, BASE + S],
          [Q + 10 - 150 * rise - wide, BASE + S],
        ];
      g.save();
      g.beginPath();
      g.rect(0, 0, 1200, 481);
      TILE.slice()
        .reverse()
        .forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
      g.closePath();
      g.clip();
      g.globalAlpha = 0.66;
      shape(g, cast, c.shade);
      g.restore();
      const level = clamp((rise - 0.93) / 0.07);
      if (level) {
        g.save();
        poly(g, TILE);
        g.clip();
        g.globalAlpha = 0.66 * level;
        shape(g, cast, c.shade);
        g.restore();
      }
      // The eye starts where the court's is, and lines up with the doorway as we walk to it.
      const near = smooth(clamp(e * 1.6)),
        vx = lerp(600, DX, near),
        vy = lerp(210, F - DH / 2, near),
        far = 400 / zoom,
        from = (p, z) => {
          const s =
            z < 0 ? Math.min(7, far / Math.max(1, far + z)) : far / (far + z);
          return [vx + (p[0] - vx) * s, vy + (p[1] - vy) * s];
        };
      g.save();
      if (rise < 1) {
        g.beginPath();
        g.rect(380, 0, 320, BASE);
        TILE.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
        g.closePath();
        g.clip();
      }
      g.translate(0, low);
      // Step: a slab a little deeper than the frame, its top visible because it is below the eye.
      const a = 12,
        b = -11,
        W0 = DW + 17,
        base = [
          [DX - W0, BASE],
          [DX + W0, BASE],
        ],
        lid = [
          [DX - W0, F],
          [DX + W0, F],
        ],
        out = (p, z) => {
          const s = 400 / (400 + z);
          return [600 + (p[0] - 600) * s, 210 + (p[1] - 210) * s];
        };
      shape(
        g,
        [out(lid[0], b), out(lid[1], b), out(lid[1], a), out(lid[0], a)],
        c.dim,
        c.trim,
        1.2,
      );
      shape(
        g,
        [out(lid[0], b), out(lid[1], b), out(base[1], b), out(base[0], b)],
        c.stone,
        c.trim,
        1.4,
      );
      shape(
        g,
        [
          [L - 10, F],
          [L - 10, T - 10],
          [Q + 10, T - 10],
          [Q + 10, F],
        ],
        c.stone,
        c.trim,
        1.6,
      );
      for (const x of [L - 7.4, L - 4.8, L - 2.4, Q + 2.4, Q + 4.8, Q + 7.4])
        seg(g, x, F - 3, x, T - 6, c.trim, 0.75);
      shape(
        g,
        [
          [L - 13, T - 10],
          [L - 13, T - 14],
          [Q + 13, T - 14],
          [Q + 13, T - 10],
        ],
        c.stone,
        c.trim,
        1.4,
      );
      shape(
        g,
        [
          [L - 13, T - 14],
          [L - 17, T - 20],
          [Q + 17, T - 20],
          [Q + 13, T - 14],
        ],
        c.dim,
        c.trim,
        1.4,
      );
      shape(
        g,
        [
          [L - 18, T - 20],
          [L - 18, T - 25],
          [Q + 18, T - 25],
          [Q + 18, T - 20],
        ],
        c.stone,
        c.trim,
        1.6,
      );
      for (let i = 0; i < 7; i++)
        seg(g, Q - 6 + i * 2.2, T - 15, Q - 1 + i * 2.2, T - 19, c.trim, 0.7);
      const mouth = [
        [L, T],
        [Q, T],
        [Q, F],
        [L, F],
      ];
      if (turn) {
        // The frame has thickness: from here you see the inside of its left side, and the sill.
        const deep = 20 * (1 - smooth(clamp(e / 0.7))),
          rear = mouth.map((p) => from(p, deep));
        g.save();
        poly(g, mouth);
        g.clip();
        through(rear);
        if (deep > 0.1) {
          shape(g, [mouth[0], mouth[3], rear[3], rear[0]], c.dim, c.trim, 0.9);
          shape(
            g,
            [mouth[3], mouth[2], rear[2], rear[3]],
            c.stone,
            c.trim,
            0.9,
          );
          shape(g, [mouth[1], mouth[2], rear[2], rear[1]], c.dim, c.trim, 0.9);
          shape(g, [mouth[0], mouth[1], rear[1], rear[0]], c.dim, c.trim, 0.9);
        }
        g.restore();
      }
      shape(g, mouth, null, c.trim, 1.3);
      // The leaf turns towards us on its left hinge, in the same perspective as the floor.
      const q = turn * 1.78,
        on = (u, v) =>
          from(
            [L + DW * 2 * u * Math.cos(q), T + v * DH],
            -DW * 2 * u * Math.sin(q),
          ),
        front = on(1, 0.5)[0] > L;
      shape(
        g,
        [on(0, 0), on(1, 0), on(1, 1), on(0, 1)],
        front ? c.leaf : c.leaf2,
        c.trim,
        1.5,
      );
      for (const [v0, v1] of [
        [0.06, 0.46],
        [0.54, 0.94],
      ]) {
        shape(
          g,
          [on(0.16, v0), on(0.84, v0), on(0.84, v1), on(0.16, v1)],
          null,
          c.trim,
          0.9,
        );
        shape(
          g,
          [
            on(0.24, v0 + 0.03),
            on(0.76, v0 + 0.03),
            on(0.76, v1 - 0.03),
            on(0.24, v1 - 0.03),
          ],
          null,
          c.trim,
          0.55,
        );
      }
      circle(g, ...on(0.92, 0.5), 1.8, c.stone, c.trim, 0.7);
      g.restore();
      // Whatever is still down in the shaft stands in its shade.
      if (rise < 1) {
        g.save();
        poly(g, TILE);
        g.clip();
        const f = g.createLinearGradient(0, BASE - 2, 0, 400);
        f.addColorStop(0, 'rgba(12,16,32,0)');
        f.addColorStop(
          1,
          'rgba(12,16,32,' + 0.75 * Math.min(1, (1 - rise) * 3) + ')',
        );
        g.fillStyle = f;
        g.fillRect(380, BASE - 2, 320, 30);
        g.restore();
      }
    },
  };
  function spinner(g, c, svg) {
    g.save();
    g.translate(600, 151);
    g.rotate((svg.getCurrentTime() / 96) * TAU);
    seg(g, 0, 0, 0, -66, c.metal, 2);
    circle(g, 0, -66, 10, c.brass, c.metal, 1.3);
    g.restore();
    circle(g, 600, 151, 15, c.brass, c.metal, 1.4);
  }
  // Everything at once: the court, what has opened in it, and the machine on the other side.
  function scene(g, w, h, box, e, whole) {
    const c = COURT[other(hour)],
      a = art[other(hour)],
      W = WAYS[way],
      px = Math.min(devicePixelRatio || 1, 2);
    if (!a) return;
    const low = whole ? under() : 0,
      v = h - low;
    const s0 = Math.max(box.w / 1200, box.h / 400),
      sx1 = Math.max(s0 * 1.5, W.box[0] ? (1.14 * w) / W.box[0] : 0),
      sy1 = (1.2 * (v + 2 * low)) / W.box[1],
      k = way === 'door' ? Math.max(sx1, sy1) : 0;
    const sx = s0 * ((k || sx1) / s0) ** e,
      sy = s0 * ((k || sy1) / s0) ** e,
      R = (k || sy1) / s0,
      p = (1 - R ** -e) / (1 - 1 / R);
    const ox = lerp(box.x + box.w / 2 + (W.c[0] - 600) * s0, w / 2, p),
      oy = lerp(box.y + box.h / 2 + (W.c[1] - 200) * s0, v / 2, p);
    const X0 = ox - W.c[0] * sx,
      Y0 = oy - W.c[1] * sy;
    g.save();
    if (whole) {
      const f = smooth(clamp(e / 0.3)),
        l = Math.max(X0, lerp(box.x, 0, f)),
        t = Math.max(Y0, lerp(box.y, 0, f)),
        r = Math.min(X0 + 1200 * sx, lerp(box.x + box.w, w, f)),
        b = Math.min(Y0 + 481 * sy, lerp(box.y + box.h, h, f));
      g.beginPath();
      g.rect(l, t, r - l, b - t);
      g.clip();
    }
    g.translate(X0, Y0);
    g.scale(sx, sy);
    if (whole) {
      g.imageSmoothingQuality = 'high';
      put(g, a.wide);
      if (sy * px > 2) put(g, a.close);
      spinner(g, c, a.svg);
    }
    const T = g.getTransform();
    ways[way](
      g,
      open,
      a.close,
      c,
      (hole) => {
        const f = frameOf(w, v, low),
          from = Math.max(0.05, W.m * W.box[0] * s0),
          to = whole && machineAt ? machineAt : f.near,
          m = from * (to / from) ** e,
          q = lerp(W.q, 1, smooth(e)),
          x = lerp(ox, w / 2, e),
          y = lerp(oy, v * 0.53, e);
        g.save();
        poly(g, hole);
        g.clip();
        g.setTransform(px, 0, 0, px, 0, 0);
        g.fillStyle = PALETTES[hour].paper;
        g.fillRect(0, 0, w, h);
        g.translate(x, y);
        g.scale(m, m * q);
        world(g, m, hour, {
          w,
          h: h / q,
          X: x,
          Y: y / q,
          px,
          near: f.near,
          phi: -Math.PI / 2 - (time / END) * TAU,
        });
        g.restore();
      },
      e,
      sy / s0,
    );
    g.restore();
  }
  // Safari on iPhone shows the page behind its floating bar. Tall things have to reach the glass.
  const under = () =>
    matchMedia('(pointer:coarse)').matches
      ? clamp(screen.height - innerHeight, 0, 190)
      : 0;
  const inner = () => cam === 1,
    top0 = () => Math.round($('header').getBoundingClientRect().bottom);
  const move = (to, seconds, curve) => {
    trip = { a: cam, b: to, t: 0, d: still ? 0.001 : seconds, curve };
  };
  const softly = curve(0.62, 0, 0.12, 1),
    gravity = curve(0.62, 0, 0.26, 1),
    back = curve(0.5, 0, 0.2, 1);
  function goIn(delay, seconds) {
    if (cam === 0) {
      depth = null;
      machineAt = null;
    }
    openTo = 1;
    wait = still ? 0 : delay;
    trip = null;
    const W = WAYS[way];
    wait
      ? (later = () =>
          move(1, seconds || W.trip, way === 'door' ? softly : gravity))
      : move(1, seconds || W.trip, way === 'door' ? softly : gravity);
  }
  let later = null;
  function comeOut(quick) {
    later = null;
    wait = 0;
    if (cam === 0) return;
    if (cam === 1) machineAt = view.scale;
    move(0, quick || 4.6, back);
  }
  function drift(dt) {
    const r = $('#disc').getBoundingClientRect(),
      f = frameOf(r.width, r.height - under(), under()),
      stop = f.at(f.near);
    pace +=
      ((audio.paused || still || held ? 0 : 1) - pace) * Math.min(1, dt / 2.5);
    depth +=
      ((pace * dt) / 34) *
      (1 - 0.78 * Math.exp(-(((depth - stop) / 0.13) ** 2)));
  }
  let shown = '';
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!held) {
      if (!audio.paused) time = audio.currentTime;
      else if (!still && !heard)
        time = time + dt >= END - 6 ? START : time + dt;
    }
    if (wait > 0 && (wait -= dt) <= 0) {
      wait = 0;
      later?.();
      later = null;
    }
    // Nothing closes until we are back in the court.
    const W = WAYS[way];
    if (openTo > open) open = still ? 1 : Math.min(1, open + dt / W.open);
    else if (openTo < open && cam === 0)
      open = still ? 0 : Math.max(0, open - dt / (W.open * 0.85));
    if (trip) {
      trip.t = Math.min(1, trip.t + dt / trip.d);
      cam = lerp(trip.a, trip.b, trip.curve(trip.t));
      if (trip.t === 1) {
        cam = trip.b;
        trip = null;
        if (cam === 1) {
          const r = $('#disc').getBoundingClientRect(),
            f = frameOf(r.width, r.height - under(), under());
          depth = f.at(machineAt || f.near);
          pace = 0;
        } else machineAt = null;
      }
    }
    if (slip0) {
      slipT = Math.min(1, slipT + dt / 7.3);
      slip = held ? 0 : slip0 * (1 - softly(slipT));
      if (slipT === 1 || held) slip = slip0 = 0;
    }
    wrap();
    const heardAt = time;
    time += slip;
    const big = $('#disc'),
      small = $('#near'),
      t = top0();
    big.style.top = scrollY + t + 'px';
    big.style.height = innerHeight - t + under() + 'px';
    big.hidden = cam === 0;
    document.body.classList.toggle('away', cam > 0);
    document.body.classList.toggle('inside', inner());
    big.tabIndex = inner() ? 0 : -1;
    $('#enter').hidden = cam !== 0 || open < 1;
    mini();
    if (!figure.offsetParent && cam === 0);
    else if (inner()) {
      drift(dt);
      draw();
    } else if (cam > 0) {
      const [g, w, h] = sheet(big),
        r = figure
          .querySelector('.drawing:not([hidden])')
          .getBoundingClientRect();
      scene(
        g,
        w,
        h,
        { x: r.left, y: r.top - t, w: r.width, h: r.height },
        cam,
        true,
      );
    } else {
      const [g, w, h] = sheet(small);
      if (open > 0) scene(g, w, h, { x: 0, y: 0, w, h }, 0, false);
    }
    time = heardAt;
    const key = hour + (cam > 0.5);
    if (key !== shown) {
      shown = key;
      light();
    }
    requestAnimationFrame(frame);
  }
  let slipT = 0;
  const go = (t) => {
    time = t;
    wrap();
    if (heard) audio.currentTime = time;
  };
  function state() {
    $('#listen').setAttribute('aria-pressed', !audio.paused);
    $('#listen').setAttribute(
      'aria-label',
      (audio.paused ? 'Play' : 'Pause') + ' Second Improvisation',
    );
  }
  const leave = () => {
    openTo = 0;
    comeOut();
  };
  $('#listen').onclick = () => {
    if (!audio.paused) {
      audio.pause();
      if (here !== 'home') open = openTo = 0;
      return leave();
    }
    // Away from the court the music simply plays. The door will be open when they walk back.
    if (here !== 'home') {
      if (!heard || time > END - 2) {
        heard = true;
        time = START;
      }
      warm();
      audio.currentTime = time;
      audio.play().catch(() => {});
      open = openTo = 1;
      return;
    }
    const first = !heard || time > END - 2;
    if (first) {
      const was = time;
      heard = true;
      time = still ? START : LEAVE;
      slip0 = slip = was - time;
      slipT = 0;
    }
    warm();
    audio.currentTime = time;
    if (cam === 0)
      figure.scrollIntoView({
        block: 'nearest',
        behavior: still ? 'auto' : 'smooth',
      });
    // Wait for the sound itself, so the landing meets the first note.
    const begin = () => {
      if (first) slipT = 0;
      goIn(open > 0.9 ? 0 : WAYS[way].start);
    };
    audio.play().then(
      () => {
        if (!audio.paused) begin();
      },
      (e) => {
        if (e.name !== 'AbortError') begin();
      },
    );
  };
  // Some phones forget where to start until the recording has begun to arrive.
  audio.addEventListener('loadedmetadata', () => {
    if (heard && Math.abs(audio.currentTime - time) > 0.4)
      audio.currentTime = time;
  });
  audio.onplay = audio.onpause = state;
  audio.onended = () => {
    state();
    leave();
  };
  // Home brings you back to the court while the music goes on. What opened stays open.
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') comeOut();
  });
  $('#enter').onclick = () => goIn(0);
  $('#enter').style.cssText =
    'left:calc(50% + (510 - 600)/400*var(--h));width:calc(54/400*var(--h));top:57%;height:36%';
  new ResizeObserver(() =>
    figure.style.setProperty('--h', figure.clientHeight + 'px'),
  ).observe(figure);
  // The New York panorama is drawn when its page is opened, in the light of that hour.
  let shore = '';
  function river() {
    const node = $('#river'),
      h = other(hour);
    if (page('new-york').hidden || shore === h) return;
    shore = h;
    node.innerHTML = gallery(h === 'night');
    const photos = node.querySelectorAll('image'),
      src = '/field-notes/new-york/' + photos[0].getAttribute('href');
    photos.forEach((el, i) => {
      for (const [a, v] of Object.entries({
        href: src,
        x: [-390, -195, -1225][i],
        y: 0,
        width: 1420,
        height: 450,
      }))
        el.setAttribute(a, v);
    });
  }
  document.querySelectorAll('[data-art]').forEach(async (el) => {
    const k = el.dataset.art,
      h = el.dataset.hour,
      t = await (await fetch('/drawings/' + h + '-' + k + '.svg')).text(),
      id = k + h + '-';
    el.innerHTML = t
      .replaceAll('id="', 'id="' + id)
      .replaceAll('url(#', 'url(#' + id)
      .replaceAll('href="#', 'href="#' + id);
    const v = el.querySelector('svg');
    v.removeAttribute('width');
    v.removeAttribute('height');
    if (k === 'letter') prepare(v);
    if (still) v.pauseAnimations();
  });
  document
    .querySelectorAll('[data-play]')
    .forEach((b) => (b.onclick = () => $('#listen').click()));
  document.querySelectorAll('#listen,[data-play]').forEach((b) => {
    b.addEventListener('pointerenter', warm);
    b.addEventListener('focus', warm);
  });
  function mini() {
    document.querySelectorAll('#mini,.wheel').forEach((m) => {
      m.querySelector('g').setAttribute(
        'transform',
        'rotate(' + (-((time / 16) * 360) % 360).toFixed(2) + ')',
      );
      m.querySelector('.n').setAttribute(
        'stroke',
        audio.paused ? 'none' : C.red,
      );
    });
  }
  // The column that passes close to us, drawn like the ones in the court.
  const PILLAR = (h) => {
    const k = h === 'night' ? '#efe2bb' : '#312b27',
      v = h === 'night' ? '#242839' : '#ece0bd',
      l = (d, w) =>
        `<path d="${d}" fill="none" stroke="${k}" stroke-width="${w}"/>`,
      r = (x, y, w, hh) =>
        `<rect x="${x}" y="${y}" width="${w}" height="${hh}" fill="${v}"/>`;
    let s = `<path d="M-21 271L-17 28H17L21 271Z" fill="${v}"/>`;
    for (let i = 0; i < 20; i++) {
      const x = 20 * Math.sin((i / 19) * Math.PI - Math.PI / 2);
      s += l(`M${x * 0.8} 30Q${x * 0.93} 180 ${x} 270`, 0.18 + i * 0.032);
    }
    s +=
      l('M-21 269L-17 28M17 28L21 269', 0.8) +
      r(-28, 270, 56, 15) +
      r(-34, 285, 68, 16) +
      l(
        'M-28 270H28V285H-28ZM-34 285H34V302H-34ZM-28 276H28M-28 281H28M-33 290H34',
        0.75,
      ) +
      l('M-22 265H22', 0.7);
    for (let i = 0; i < 24; i++) s += l(`M${i * 0.8 + 3} 291l4.4 8`, 0.42);
    return `<svg viewBox="-40 0 80 301">${s}</svg>`;
  };
  // First the compass lines, then the letter itself.
  let built = 0;
  function build() {
    const h = $('#p-about h1');
    clearTimeout(built);
    h.classList.remove('build');
    void h.offsetWidth;
    h.classList.add('build');
    built = setTimeout(() => h.classList.remove('build'), 3200);
  }
  function prepare(svg) {
    const letter = [...svg.children].find(
      (e) => e.tagName === 'path' && e.getAttribute('stroke') === 'none',
    );
    letter.classList.add('letter');
    let n = 0;
    svg.querySelectorAll('path[fill=none]').forEach((p) => {
      if (p.closest('g[transform^="rotate"]')) return;
      p.setAttribute('pathLength', 1);
      p.classList.add('line');
      p.style.animationDelay =
        (0.5 + Math.min(n++, 16) * 0.035).toFixed(2) + 's';
    });
  }
  // Walking from one page to the next.
  const stride = curve(0.5, 0, 0.22, 1),
    page = (p) => $('#p-' + p);
  const isNote = (p) => NOTE_KEYS.includes(p),
    section = (p) => (isNote(p) ? 'notes' : p);
  const hashed = () => keyOf(location.pathname);
  let here = hashed(),
    step = null;
  function mark() {
    document
      .querySelectorAll('nav a')
      .forEach((a) =>
        keyOf(a.pathname) === section(here)
          ? a.setAttribute('aria-current', 'page')
          : a.removeAttribute('aria-current'),
      );
    document.title = titlesOf[here];
  }
  function arrive() {
    [...ORDER, ...NOTE_KEYS].forEach((p) => (page(p).hidden = p !== here));
    mark();
  }
  const travellers = (p) =>
    p === 'home'
      ? [figure]
      : [...page(p).querySelectorAll('.instrument,.entry>div')];
  function settle() {
    if (!step) return;
    cancelAnimationFrame(step.id);
    for (const p of [step.from, step.to]) {
      const e = page(p);
      e.classList.remove('old', 'new');
      e.style.cssText = '';
      travellers(p).forEach((t) => {
        t.style.transform = '';
        t.style.opacity = '';
      });
      figure
        .querySelectorAll('.drawing,#near')
        .forEach((t) => (t.style.transform = ''));
    }
    page(step.from).hidden = true;
    $('#column').hidden = true;
    document.body.classList.remove('walking');
    step = null;
  }
  function walk(to) {
    settle();
    if (to === here) return;
    const pair = titles(here, to);
    if (pair) return lift(to, pair);
    const from = here,
      a = page(from),
      lead = a.querySelector('h1'),
      was = lead.getBoundingClientRect().top,
      b = page(to),
      dir =
        Math.sign(ORDER.indexOf(section(to)) - ORDER.indexOf(section(from))) ||
        1;
    here = to;
    b.hidden = false;
    river();
    a.classList.add('old');
    b.classList.add('new');
    document.body.classList.add('walking');
    mark();
    // Keep the page we are leaving exactly where it was, even if it had been scrolled.
    scrollTo(0, 0);
    a.style.top = was - lead.getBoundingClientRect().top + 'px';
    step = { from, to };
    const t0 = performance.now();
    if (still) {
      settle();
      $('#main').focus({ preventScroll: true });
      if (to === 'home' && !audio.paused) goIn(0);
      return;
    }
    if (to === 'about') build();
    const box = $('#column'),
      top = top0(),
      H = innerHeight - top,
      vw = document.documentElement.clientWidth,
      small = vw < 736,
      k = Math.max(
        vw * 0.0037,
        (H + under() * 0.72 + 12) / (small ? 271 : 235),
      ),
      thick = small ? 1.42 : 1,
      W = 80 * k * thick,
      shown = cam > 0.5 ? hour : other(hour);
    box.style.top = scrollY + top + 'px';
    box.style.height = H + under() + 'px';
    box.innerHTML = PILLAR(shown);
    box.hidden = false;
    const col = box.firstChild;
    if (thick > 1) {
      col.setAttribute('preserveAspectRatio', 'none');
      col.style.height = 301 * k + 'px';
    }
    col.style.width = W + 'px';
    col.style.bottom = (small ? under() * 0.28 : -36 * k) + 'px';
    const left = $('#main').getBoundingClientRect().left,
      width = $('#main').offsetWidth;
    const tick = (now) => {
      const t = clamp((now - t0) / 1250),
        p = stride(t),
        late = clamp((now - t0) / 1650),
        q = stride(late);
      const x =
          dir > 0
            ? lerp(vw + W * 0.55, -W * 0.55, p)
            : lerp(-W * 0.55, vw + W * 0.55, p),
        edge = x - left;
      col.style.transform = `translateX(${x - W / 2}px)`;
      // One page on each side of the column.
      const L = `inset(-200vh ${width - edge}px -200vh -50vw)`,
        R = `inset(-200vh -50vw -200vh ${edge}px)`;
      a.style.clipPath = dir > 0 ? L : R;
      b.style.clipPath = dir > 0 ? R : L;
      // Only the drawings travel. The words stay where they are.
      for (const [name, s] of [
        [from, -p * 0.9],
        [to, 1 - q],
      ])
        for (const el of travellers(name)) {
          if (name === 'home')
            figure
              .querySelectorAll('.drawing,#near')
              .forEach(
                (n) =>
                  (n.style.transform = `scale(${1 + 0.16 * Math.abs(s)}) translateX(${s * dir * 6.4}%)`),
              );
          else if (el.className === 'instrument') {
            const d = s * dir * 230;
            el.style.transform = `translateX(${d}px) rotate(${((d / (el.offsetWidth * 0.43)) * 180) / Math.PI}deg)`;
          } else el.style.transform = `translateX(${s * dir * 120}px)`;
        }
      if (late < 1) step.id = requestAnimationFrame(tick);
      else {
        settle();
        $('#main').focus({ preventScroll: true });
        if (to === 'home' && !audio.paused) goIn(0.55, 4);
      }
    };
    tick(t0);
  }
  // From inside the machine, first back through the door, then onwards.
  let onwards = 0;
  // Opening a note. You don't walk to it, you pick it up: the title you touched becomes the page.
  history.scrollRestoration = 'manual';
  addEventListener('pagehide', () => {
    history.scrollRestoration = 'auto';
  });
  const placed = {};
  let viaMenu = false;
  function titleIn(p, id) {
    if (p === id) return page(p).querySelector('h1');
    const a = page(p).querySelector(
      ['.index a', 'a.entry', 'a.next']
        .map((q) => `${q}[href="${PATHS[id]}"]`)
        .join(),
    );
    return a && (a.querySelector('h3,h2') || a.querySelector('strong'));
  }
  function titles(from, to) {
    const id = isNote(to) ? to : isNote(from) ? from : null;
    if (!id) return;
    const a = titleIn(from, id),
      b = titleIn(to, id);
    return a && b && [a, b];
  }
  // Each word is its own piece, so a long title can break into new lines on its way.
  function words(el) {
    if (!el.words) {
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT),
        list = [];
      while (w.nextNode()) list.push(w.currentNode);
      el.whole = el.innerHTML;
      el.words = [];
      for (const t of list) {
        const f = document.createDocumentFragment();
        for (const bit of t.data.split(/(\s+)/)) {
          if (!bit.trim()) f.append(bit);
          else {
            const s = document.createElement('span');
            s.className = 'word';
            s.textContent = bit;
            f.append(s);
            el.words.push(s);
          }
        }
        t.replaceWith(f);
      }
    }
    return el.words;
  }
  // Once a title lands it goes back to being plain text, exactly as it was.
  function join(el) {
    if (el.words) {
      el.innerHTML = el.whole;
      el.words = null;
    }
  }
  const spot = (w) => {
    const r = w.getBoundingClientRect();
    return {
      x: r.left,
      y: r.top + r.height / 2,
      s: parseFloat(getComputedStyle(w).fontSize),
    };
  };
  let lifting = null;
  function drop() {
    if (!lifting) return;
    lifting.moves.forEach((m) => m.cancel());
    clearTimeout(lifting.end);
    const e = page(lifting.from);
    e.classList.remove('old');
    e.style.cssText = '';
    e.hidden = page(here) !== e;
    lifting.title.style.visibility = '';
    join(lifting.title);
    join(lifting.into);
    document.body.classList.remove('lifting');
    lifting = null;
  }
  function lift(to, [ta, tb]) {
    const from = here,
      a = page(from),
      b = page(to),
      menu = viaMenu;
    here = to;
    placed[from] = scrollY;
    later = null;
    document.body.classList.add('lifting');
    const start = words(ta).map(spot),
      lead = a.querySelector('h1'),
      was = lead.getBoundingClientRect().top;
    b.hidden = false;
    river();
    a.classList.add('old');
    mark();
    scrollTo(0, isNote(to) || menu ? 0 : placed[to] || 0);
    a.style.top = '0px';
    a.style.top = was - lead.getBoundingClientRect().top + 'px';
    const moves = [],
      go = (el, k, o) => moves.push(el.animate(k, { fill: 'both', ...o })),
      soft = 'cubic-bezier(.45,0,.12,1)',
      opening = isNote(to),
      end = words(tb).map(spot);
    lifting = { moves, from, title: ta, into: tb };
    ta.style.visibility = 'hidden';
    const after = () => {
      drop();
      $('#main').focus({ preventScroll: true });
      if (to === 'home' && menu && !audio.paused) goIn(0.55, 4);
    };
    if (still) return after();
    go(a, { opacity: [1, 0] }, { duration: 260, easing: 'ease-out' });
    tb.words.forEach((w, i) => {
      const p = start[Math.min(i, start.length - 1)],
        q = end[i];
      go(
        w,
        {
          transform: [
            `translate(${p.x - q.x}px,${p.y - q.y}px) scale(${p.s / q.s})`,
            'none',
          ],
        },
        { duration: 820, delay: i * 22, easing: soft },
      );
    });
    // Everything around the title arrives quietly, once there is room for it.
    const hold = new Set();
    for (let e = tb; e && e !== b; e = e.parentElement) hold.add(e);
    const around = [];
    (function look(n) {
      for (const c of n.children) {
        if (c === tb) continue;
        hold.has(c) ? look(c) : around.push(c);
      }
    })(b);
    around.forEach((e, i) => {
      if (!e.classList.contains('print'))
        go(
          e,
          { opacity: [0, 1] },
          {
            duration: 480,
            delay: opening ? 380 + Math.min(i, 6) * 45 : 260,
            easing: 'ease-out',
          },
        );
    });
    const print = opening && b.querySelector('.print');
    if (print) {
      // The photograph is laid on the page, and then the dog comes to look at it.
      go(
        print,
        {
          opacity: [0, 1, 1],
          translate: ['26px -46px', '18px -32px', '0 0'],
          rotate: ['6deg', '4deg', '0deg'],
          scale: [1.09, 1.06, 1],
        },
        { duration: 900, delay: 420, easing: 'cubic-bezier(.3,0,.1,1)' },
      );
      go(
        print.querySelector('.dog'),
        {
          opacity: [0, 1, 1],
          translate: ['34% 26%', '26% 18%', '0 0'],
          rotate: ['14deg', '10deg', '0deg'],
        },
        { duration: 720, delay: 1230, easing: 'cubic-bezier(.3,.1,.1,1)' },
      );
    }
    lifting.end = setTimeout(after, opening ? (print ? 2000 : 1400) : 1050);
  }
  function route() {
    const to = hashed();
    clearInterval(onwards);
    drop();
    setTimeout(() => (viaMenu = false));
    if (to === 'home' && here === 'home') return comeOut();
    if (cam > 0) {
      comeOut(1.7);
      onwards = setInterval(() => {
        if (cam === 0) {
          clearInterval(onwards);
          walk(hashed());
        }
      }, 16);
    } else {
      later = null;
      if (wait > 0) {
        wait = 0;
        openTo = 1;
      }
      walk(to);
    }
  }
  // Every page has its own address, and its links work without any of this.
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href]');
    if (
      !a ||
      a.target ||
      a.hash ||
      a.origin !== location.origin ||
      e.defaultPrevented ||
      e.button ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    )
      return;
    const to = keyOf(a.pathname);
    if (!to) return;
    e.preventDefault();
    if (to === hashed()) {
      if (to === 'home' && here === 'home') comeOut();
      return;
    }
    viaMenu = !!a.closest('nav');
    // _N tells the framework's router that this entry isn't its own.
    history.pushState({ _N: true }, '', PATHS[to]);
    route();
  });
  // Called by the first script on the page (see app/(site)/layout.tsx).
  window.onWalkBack = () => {
    if (!hashed() || location.hash) return;
    route();
    dispatchEvent(new Event('page:back'));
  };
  // Take hold of any wheel. They all turn the same recording.
  {
    const el = $('#disc');
    let grip,
      from,
      deep = false,
      gap = 0;
    const fingers = new Map(),
      spread = () => {
        const [a, b] = [...fingers.values()];
        return Math.hypot(a[0] - b[0], a[1] - b[1]);
      };
    const zoom = (d) => {
      slip = slip0 = 0;
      depth += d;
    };
    el.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        zoom(
          -Math.max(-120, Math.min(120, e.deltaY)) *
            (e.ctrlKey ? 0.004 : 0.0006),
        );
      },
      { passive: false },
    );
    const point = (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left - view.X) / view.scale,
        y = (e.clientY - r.top - view.Y) / view.scale,
        k = deep ? K : 1;
      return [x * k, y * k];
    };
    el.onpointerdown = (e) => {
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      if (fingers.size === 2) {
        gap = spread();
        if (held) {
          held = false;
          go(time);
        }
        return;
      }
      deep = false;
      deep = Math.hypot(...point(e)) < HOLE;
      const [x, y] = point(e),
        near = (o) => {
          const d = Math.hypot(x - o.x, y - o.y);
          return d < o.n + 4 && d > o.n * 0.08;
        };
      grip = near(wheels.disc)
        ? wheels.disc
        : TRAIN.map((t) => wheels[t[0]]).filter((o) => o.layer && near(o))[0];
      if (!grip) return;
      held = true;
      from = [x, y];
      el.setPointerCapture(e.pointerId);
    };
    el.onpointermove = (e) => {
      if (fingers.has(e.pointerId))
        fingers.set(e.pointerId, [e.clientX, e.clientY]);
      if (fingers.size === 2) {
        const now = spread();
        if (gap && now) zoom(Math.log(now / gap) / LOGK);
        gap = now;
        return;
      }
      if (!held) return;
      const p = point(e),
        a =
          Math.atan2(p[1] - grip.y, p[0] - grip.x) -
          Math.atan2(from[1] - grip.y, from[0] - grip.x);
      time -=
        (Math.atan2(Math.sin(a), Math.cos(a)) / (grip.ratio || 1) / TAU) * END;
      wrap();
      from = p;
    };
    el.onpointerup = el.onpointercancel = (e) => {
      fingers.delete(e.pointerId);
      if (held) {
        held = false;
        go(time);
      }
    };
    el.onkeydown = (e) => {
      const s = { ArrowRight: 5, ArrowLeft: -5 }[e.key];
      if (s) {
        e.preventDefault();
        go(time + s);
      }
    };
  }
  // The button is a small eclipse. It shows the hour you would go to.
  function eclipse(now, label) {
    const b = $('#hour');
    b.dataset.next = now === 'night' ? 'sun' : 'moon';
    b.querySelector('.label').textContent = label;
  }
  function light() {
    river();
    const now = cam > 0.5 ? hour : other(hour),
      label = now === 'night' ? 'Morning' : 'Night';
    document.body.classList.toggle('dark', now === 'night');
    C = PALETTES[hour];
    $('meta[name=theme-color]').content = PALETTES[now].paper;
    document
      .querySelectorAll('.drawing')
      .forEach((d) => (d.hidden = d.dataset.hour !== other(hour)));
    $('#hour').setAttribute('aria-label', 'Switch to ' + label.toLowerCase());
    eclipse(now, label);
  }
  $('#hour').onclick = () => {
    const turn = () => {
      hour = other(hour);
      store.set(cam > 0.5 ? hour : other(hour));
      light();
    };
    // The light in the whole page changes together with the button.
    if (still || step || lifting || !document.startViewTransition)
      return turn();
    document.documentElement.classList.add('turning');
    document
      .startViewTransition(turn)
      .finished.finally(() =>
        document.documentElement.classList.remove('turning'),
      );
  };
  arrive();
  light();
  state();
  document.body.classList.add('on');
  requestAnimationFrame(frame);
}
