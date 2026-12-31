// The drawings of a note about ambition, after the solids of Jamnitzer and Stoer.
// Five solids, of which one stays. It takes root, opens, and its faces, which were
// its limits, are picked one by one and folded into paper planes.
//
// A drawing is <canvas data-engraving="many">, and in a note ![](engraving:many).
// Its height comes from site.css. It moves with the reading.

const DAY = {
  INK: '#252420',
  PAPER: '#f7f4ea',
  BLUE: '#8fa9c4',
  WARM: '#edbd55',
  RED: '#bc401f',
  GREEN: '#4d7a5c',
};
const NIGHT = {
  INK: '#f5ebd3',
  PAPER: '#151a2c',
  BLUE: '#6f93cf',
  WARM: '#ffb347',
  RED: '#e0704a',
  GREEN: '#7fae8c',
};
let night = false,
  { INK, PAPER, BLUE, WARM, RED, GREEN } = DAY;
function hour() {
  night = document.body.classList.contains('dark');
  ({ INK, PAPER, BLUE, WARM, RED, GREEN } = night ? NIGHT : DAY);
}
/** How strong the colour of a face is. By day it gathers in the shade, by night in the light. */
const wash = (tone, out) =>
  night
    ? out
      ? 0.78 - tone * 0.6
      : 1 - tone * 0.55
    : out
      ? 0.25 + tone * 0.75
      : 0.5 + tone * 0.5;
/** How much is cut into it. White lines on a dark page draw the light, not the shade. */
const cuts = (tone) => (night ? 0.6 - tone * 0.62 : tone);

const add = (a, b) => a.map((v, i) => v + b[i]),
  sub = (a, b) => a.map((v, i) => v - b[i]),
  mul = (a, k) => a.map((v) => v * k),
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ],
  unit = (a) => mul(a, 1 / Math.hypot(...a)),
  mix = (a, b, t) => a + (b - a) * t,
  clamp = (t, a = 0, b = 1) => Math.min(b, Math.max(a, t)),
  ease = (t) => {
    t = clamp(t);
    return t * t * (3 - 2 * t);
  },
  span = (t, a, b) => ease((t - a) / (b - a));
const turn = (p, o, k, a) => {
  const v = sub(p, o),
    c = Math.cos(a),
    s = Math.sin(a);
  return add(
    o,
    add(add(mul(v, c), mul(cross(k, v), s)), mul(k, dot(k, v) * (1 - c))),
  );
};
const random = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const f = (1 + Math.sqrt(5)) / 2;
// Turned so that it stands on one face.
const tilt = Math.atan2(f, 1),
  up = ([x, y, z]) => {
    const c = Math.cos(tilt),
      s = Math.sin(tilt);
    return [x * c - y * s, x * s + y * c, z];
  };
const signs = [-1, 1],
  corners = [],
  normals = [];
for (const a of signs)
  for (const b of signs) {
    for (const c of signs) corners.push([a, b, c]);
    corners.push([0, a / f, b * f], [a / f, b * f, 0], [a * f, 0, b / f]);
    normals.push([0, a * f, b], [a * f, b, 0], [a, 0, b * f]);
  }
const V = corners.map(up),
  N = normals.map((n) => unit(up(n)));
const faces = N.map((n) => {
  const vs = V.filter((v) => dot(v, n) > 1.37),
    m = mul(vs.reduce(add), 1 / 5),
    x = unit(sub(vs[0], m)),
    y = cross(n, x);
  return {
    n,
    m,
    pts: vs.sort(
      (p, q) =>
        Math.atan2(dot(sub(p, m), y), dot(sub(p, m), x)) -
        Math.atan2(dot(sub(q, m), y), dot(sub(q, m), x)),
    ),
  };
});
const base = faces.reduce((a, b) => (a.n[1] < b.n[1] ? a : b)),
  top = faces.reduce((a, b) => (a.n[1] > b.n[1] ? a : b));
const low = faces.filter((q) => q !== base && dot(q.n, base.n) > 0.3),
  high = faces.filter((q) => q !== top && !low.includes(q) && q !== base);
low.forEach((q) => (q.on = base));
low.forEach((q) => {
  const free = high.filter((h) => !h.on && dot(h.n, q.n) > 0.3);
  const y = [0, 1, 0];
  (free.find((h) => dot(cross(q.n, h.n), y) > 0) || free[0]).on = q;
});
top.on = high[0];
for (const q of faces)
  if (q.on) {
    const e = q.pts.filter((p) =>
      q.on.pts.some((o) => Math.hypot(...sub(o, p)) < 1e-6),
    );
    q.o = e[0];
    q.k = unit(sub(e[1], e[0]));
    const a = Math.acos(dot(q.n, q.on.n));
    q.a = dot(turn(q.n, [0, 0, 0], q.k, a), q.on.n) > 0.999 ? a : -a;
  }
/** Every face where it is when the solid is this open, from 0 to 1. */
const opened = (u, late = 0) => {
  const place = (face) => (p) => {
    let q = face;
    while (q.on) {
      const w =
        q === top
          ? span(u, 0, 0.45)
          : q.on === base
            ? span(u, 0.2, 1)
            : span(u, 0.06, 0.8);
      p = turn(p, q.o, q.k, q.a * w);
      q = q.on;
    }
    return p;
  };
  return faces.map((q) => ({ q, pts: q.pts.map(place(q)) }));
};

const hull = (P, size) => {
  const seen = {},
    out = [];
  P = P.map((p) => mul(unit(p), size));
  P.forEach((a, i) =>
    P.forEach((b, j) =>
      P.forEach((c, k) => {
        if (!(i < j && j < k)) return;
        let n = unit(cross(sub(b, a), sub(c, a)));
        let d = dot(n, a);
        if (d < 0) {
          n = mul(n, -1);
          d = -d;
        }
        if (P.some((p) => dot(n, p) > d + 1e-6)) return;
        const key = n.map((v) => Math.round(v * 100)).join();
        if (seen[key]) return;
        seen[key] = 1;
        const on = P.filter((p) => dot(n, p) > d - 1e-6),
          m = mul(on.reduce(add), 1 / on.length),
          x = unit(sub(on[0], m)),
          y = cross(n, x),
          g = (p) => Math.atan2(dot(sub(p, m), y), dot(sub(p, m), x));
        out.push({ pts: on.sort((p, q) => g(p) - g(q)) });
      }),
    ),
  );
  return out;
};
const signed = [];
for (const a of signs)
  for (const b of signs) for (const c of signs) signed.push([a, b, c]);
const others = [
  {
    list: hull(
      signed.filter((p) => p[0] * p[1] * p[2] > 0),
      1.75,
    ),
    wash: '#cf8064',
    x: -0.36,
    y: 0.1,
    s: 0.78,
  },
  { list: hull(signed, 1.6), wash: '#8bb097', x: -0.19, y: -0.2, s: 0.7 },
  {
    list: hull(
      [
        [1, 0, 0],
        [-1, 0, 0],
        [0, 1, 0],
        [0, -1, 0],
        [0, 0, 1],
        [0, 0, -1],
      ],
      1.65,
    ),
    wash: '#a596c2',
    x: 0.2,
    y: -0.21,
    s: 0.72,
  },
  {
    list: hull(
      signs.flatMap((a) =>
        signs.flatMap((b) => [
          [0, a, b * f],
          [a, b * f, 0],
          [a * f, 0, b],
        ]),
      ),
      1.7,
    ),
    wash: '#d6bf8c',
    x: 0.36,
    y: 0.12,
    s: 0.82,
  },
];
const PICK = [
  top,
  ...high.slice(1),
  high[0],
  ...low.filter((q) => q !== high[0].on),
  high[0].on,
  base,
];
/** Folds a sheet with five corners into a paper plane, as well as somebody can. */
const ortho = (w, u) => {
    w = unit(w);
    const x = unit(cross(u, w));
    return [x, cross(w, x), w];
  },
  put = (F, p) => add(add(mul(F[0], p[0]), mul(F[1], p[1])), mul(F[2], p[2]));
const spin = (p, a) => [
  p[0] * Math.cos(a) - p[1] * Math.sin(a),
  p[0] * Math.sin(a) + p[1] * Math.cos(a),
  p[2],
];
const heading = (deg, roll) => {
  const a = (deg * Math.PI) / 180,
    w = spin(unit([1, 0.12, 0.42]), a),
    u = spin(unit([-0.22, 0.8, 0.62]), a),
    F = ortho(w, u);
  return [
    add(mul(F[0], Math.cos(roll)), mul(F[1], Math.sin(roll))),
    sub(mul(F[1], Math.cos(roll)), mul(F[0], Math.sin(roll))),
    F[2],
  ];
};
const TRIES = [
  // across, down, heading, size, how well it is folded
  [0.14, 0.87, -34, 1, 0],
  [0.29, 0.93, 6, 0.95, 0.1],
  [0.4, 0.83, -58, 0.9, 0.12],
  [0.17, 0.62, 24, 0.95, 0.3],
  [0.31, 0.69, -6, 0.9, 0.42],
  [0.33, 0.47, 20, 0.86, 0.55],
  [0.62, 0.8, 14, 0.86, 0.5],
  [0.73, 0.64, -14, 0.8, 0.7],
  [0.45, 0.29, 30, 0.74, 0.8],
  [0.79, 0.45, 16, 0.7, 0.88],
  [0.88, 0.3, 24, 0.62, 0.95],
  [0, 0, 0, 0.72, 1],
];
const LOOP = [
  [0.5, 0.55],
  [0.6, 0.56],
  [0.68, 0.46],
  [0.665, 0.31],
  [0.645, 0.12],
  [0.55, 0.1],
  [0.545, 0.24],
  [0.54, 0.42],
  [0.75, 0.36],
  [0.9, 0.09],
];
const along = (t) => {
  const n = Math.min(2, Math.floor(t * 3)),
    u = t * 3 - n,
    P = LOOP.slice(n * 3, n * 3 + 4),
    v = 1 - u;
  return [0, 1].map(
    (i) =>
      v * v * v * P[0][i] +
      3 * v * v * u * P[1][i] +
      3 * v * u * u * P[2][i] +
      u * u * u * P[3][i],
  );
};

class Plate {
  constructor(canvas) {
    this.c = canvas;
    this.x = canvas.getContext('2d');
  }
  size() {
    const w = this.c.clientWidth,
      h = this.c.clientHeight,
      d = Math.min(2.5, devicePixelRatio || 1);
    this.w = w;
    this.h = h;
    if (
      this.c.width !== Math.round(w * d) ||
      this.c.height !== Math.round(h * d)
    ) {
      this.c.width = Math.round(w * d);
      this.c.height = Math.round(h * d);
    }
    this.x.setTransform(d, 0, 0, d, 0, 0);
    this.x.clearRect(0, 0, w, h);
    this.x.lineCap = this.x.lineJoin = 'round';
  }
  view(cx, cy, s, yaw, pitch) {
    this.v = {
      cx,
      cy,
      s,
      cy1: Math.cos(yaw),
      sy: Math.sin(yaw),
      cp: Math.cos(pitch),
      sp: Math.sin(pitch),
    };
  }
  cam([x, y, z]) {
    const v = this.v,
      X = x * v.cy1 + z * v.sy,
      Z = -x * v.sy + z * v.cy1;
    return [X, y * v.cp - Z * v.sp, y * v.sp + Z * v.cp];
  }
  at(p) {
    const v = this.v,
      [x, y, z] = this.cam(p),
      k = 9 / (9 - z);
    return [v.cx + x * v.s * k, v.cy - y * v.s * k];
  }
  path(pts, close) {
    const x = this.x;
    x.beginPath();
    pts.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p)));
    if (close) x.closePath();
  }
  /** Parallel cuts across a flat shape, closer together where there is less light. */
  cuts(pts, dir, gap, seed, from = 0.5) {
    const n = unit(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]))),
      d = unit(sub(dir, mul(n, dot(dir, n)))),
      s = cross(n, d),
      o = pts[0],
      P = pts.map((p) => [dot(sub(p, o), d), dot(sub(p, o), s)]),
      r = random(seed),
      x = this.x;
    const lo = Math.min(...P.map((p) => p[1])),
      hi = Math.max(...P.map((p) => p[1]));
    for (let y = lo + gap * from; y < hi; y += gap) {
      const j = y + (r() - 0.5) * gap * 0.22,
        h = [];
      P.forEach((a, i) => {
        const b = P[(i + 1) % P.length];
        if ((a[1] - j) * (b[1] - j) < 0)
          h.push(a[0] + ((b[0] - a[0]) * (j - a[1])) / (b[1] - a[1]));
      });
      if (h.length < 2) continue;
      h.sort((a, b) => a - b);
      const l = h[1] - h[0],
        a = h[0] + l * r() * 0.03,
        b = h[1] - l * r() * 0.07,
        q = (t) => this.at(add(o, add(mul(d, t), mul(s, j))));
      x.lineWidth = 0.55 + r() * 0.4;
      this.path([q(a), q(mix(a, b, 0.5)), q(b)]);
      x.stroke();
    }
  }
  face(pts, seed, scale = 1, colour = BLUE, ghost = 0) {
    const x = this.x,
      n = unit(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]))),
      m = mul(pts.reduce(add), 1 / pts.length),
      c = this.cam(n),
      e = sub([0, 0, 9], this.cam(m)),
      out = dot(c, e) > 0,
      flat = pts.map((p) => this.at(p));
    const light = unit([-0.55, 0.75, 0.5]),
      l = dot(out ? c : mul(c, -1), light),
      tone = clamp(0.5 - l * 0.55);
    if (ghost && !out) return;
    x.globalAlpha = 1;
    x.fillStyle = PAPER;
    this.path(flat, 1);
    x.fill();
    x.fillStyle = out ? colour : WARM;
    x.globalAlpha = wash(tone, out) * (1 - ghost);
    x.fill();
    x.globalAlpha = 1 - ghost;
    // The cuts stay where they are on the paper. Only their strength follows the light.
    x.strokeStyle = INK;
    const gap = (scale * 7.4) / this.v.s,
      d = sub(pts[1], pts[0]),
      facing = clamp((Math.abs(dot(c, unit(e))) - 0.16) / 0.34),
      cut = (a, ...how) => {
        x.globalAlpha = a * (1 - ghost);
        if (a > 0.01) this.cuts(...how);
      };
    const deep = cuts(tone);
    cut(
      ease((deep - 0.06) / 0.3) * mix(0.6, 1, facing),
      pts,
      d,
      gap,
      seed + 3,
      0.3,
    );
    cut(ease((deep - 0.3) / 0.26) * facing, pts, d, gap, seed + 5, 0.8);
    cut(
      ease((deep - 0.54) / 0.24) * facing,
      pts,
      sub(pts[3 % pts.length], pts[0]),
      gap * 0.8,
      seed + 9,
    );
    this.path(flat, 1);
    x.globalAlpha = 1 - ghost * 0.62;
    x.lineWidth = 1.5 - ghost * 0.7;
    x.stroke();
    x.globalAlpha = 1;
  }
  /** One flap of a folded sheet. Each edge has its own strength, so a crease can appear slowly. */
  flap(pts, edges, seed, gap) {
    const x = this.x,
      n = unit(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]))),
      m = mul(pts.reduce(add), 1 / pts.length),
      out = dot(n, sub([0, 0, 9], m)) > 0,
      flat = pts.map((p) => this.at(p));
    if (!Number.isFinite(n[0])) return;
    const tone = clamp(
        0.5 - dot(out ? n : mul(n, -1), unit([-0.55, 0.75, 0.5])) * 0.55,
      ),
      paint = (a) => {
        this.path(flat, 1);
        x.globalAlpha = a;
        x.fill();
      };
    x.fillStyle = x.strokeStyle = PAPER;
    x.globalAlpha = 1;
    this.path(flat, 1);
    x.fill();
    x.lineWidth = 0.7;
    x.stroke();
    x.fillStyle = out ? BLUE : WARM;
    paint(wash(tone, out));
    x.strokeStyle = INK;
    x.globalAlpha = clamp((cuts(tone) - 0.16) / 0.3);
    if (x.globalAlpha > 0.02)
      this.cuts(pts, sub(pts[1], pts[0]), gap / this.v.s, seed);
    edges.forEach((w, i) => {
      if (!w) return;
      x.globalAlpha = w;
      x.lineWidth = 0.6 + 0.9 * w;
      this.path([flat[i], flat[(i + 1) % flat.length]]);
      x.stroke();
    });
    x.globalAlpha = 1;
  }
  depth(pts) {
    return this.cam(mul(pts.reduce(add), 1 / pts.length))[2];
  }
  solid(list, colour, ghost) {
    list
      .map(({ pts }, i) => ({ pts, i, z: this.depth(pts) }))
      .sort((a, b) => a.z - b.z)
      .forEach(({ pts, i }) => this.face(pts, i * 31 + 7, 1, colour, ghost));
  }
  /** Something living: it grows from the point outwards. */
  branch(x0, y0, a, len, w, grow, r, leaf, down) {
    const x = this.x,
      steps = 7;
    let X = x0,
      Y = y0;
    const t = clamp(grow * 1.5),
      kids = [];
    for (let i = 0; i < steps; i++) {
      const na = a + (r() - 0.5) * 0.42,
        g = clamp(t * steps - i),
        X2 = X + ((Math.cos(na) * len) / steps) * g,
        Y2 = Y + ((Math.sin(na) * len) / steps) * g;
      if (g > 0) {
        x.strokeStyle = INK;
        x.lineWidth = Math.max(0.7, w * (1 - (i / steps) * 0.5));
        this.path([
          [X, Y],
          [X2, Y2],
        ]);
        x.stroke();
      }
      a = mix(na, down ? Math.PI / 2 : -Math.PI / 2, down ? 0.04 : 0.03);
      X = X2;
      Y = Y2;
      if (i > 1 || w < 4)
        kids.push([X, Y, (i % 2 ? 1 : -1) * (0.5 + r() * 0.5), i, r()]);
    }
    for (const [kx, ky, da, i, q] of kids) {
      const g = clamp((grow - 0.18 - i * 0.05) / 0.7);
      if (w > (down ? 1.2 : 1.7) && q > 0.3)
        this.branch(
          kx,
          ky,
          a + da,
          len * (0.42 + q * 0.22),
          w * 0.55,
          g,
          r,
          leaf,
          down,
        );
      else if (leaf && w < 4 && q > 0.62 && g > 0.35) {
        const s = 5.5 * clamp((g - 0.35) * 3),
          L = a + da;
        x.save();
        x.translate(kx, ky);
        x.rotate(L);
        x.beginPath();
        x.moveTo(0, 0);
        x.quadraticCurveTo(s, -s * 0.85, s * 2.1, 0);
        x.quadraticCurveTo(s, s * 0.85, 0, 0);
        x.fillStyle = q > 0.74 ? RED : GREEN;
        x.fill();
        x.lineWidth = 0.8;
        x.stroke();
        x.restore();
      }
    }
  }
}
const small = (p) => p.w < 700;
const plates = {
  many(p, t) {
    const m = small(p),
      g = span(t, 0.3, 0.95),
      W = Math.min(p.w, 1240) * (m ? 0.92 : 1),
      k = m ? Math.min(0.5, p.w / 760) : 1;
    others.forEach((o, i) => {
      p.view(
        p.w / 2 + o.x * W * (1 + g * 0.1),
        p.h * (0.52 + o.y * (m ? 1.45 : 1) * (1 + g * 0.12)),
        72 * o.s * k * mix(1, 0.86, g),
        0.5 + i * 1.3 + t * 0.8 * (i % 2 ? 1 : -1),
        0.32,
      );
      p.solid(o.list, o.wash, g);
    });
    p.view(
      p.w / 2,
      p.h * 0.53,
      72 * k * mix(0.72, m ? 1.3 : 1.12, g),
      mix(-1.1, 0.12, ease(t)),
      0.3,
    );
    p.solid(opened(0));
  },
  rooted(p, t) {
    const s = small(p) ? 50 : 70,
      cx = p.w * 0.5,
      cy = p.h * (small(p) ? 0.55 : 0.52),
      x = p.x;
    const k = (s / 70) * (small(p) ? 0.85 : 1);
    for (const [a, l, q] of [
      [-1.95, 190, 21],
      [-1.2, 215, 8],
      [-1.62, 170, 33],
    ])
      p.branch(
        cx + (a + 1.57) * 30,
        cy - s * 1.05,
        a,
        l * k,
        7 * k,
        span(t, 0.1, 1) * 1.15,
        random(q),
        true,
      );
    for (const [a, l, q, o] of [
      [2.35, 150, 4, -0.55],
      [1.65, 175, 15, 0],
      [0.85, 150, 27, 0.5],
    ])
      p.branch(
        cx + s * o,
        cy + s * 1.3,
        a,
        l * k,
        5.5 * k,
        span(t, 0, 0.85) * 1.15,
        random(q),
        false,
        true,
      );
    p.view(cx, cy, s, 0.12, 0.3);
    p.solid(opened(0));
  },
  open(p, t) {
    const s = small(p) ? 35 : 73;
    p.view(p.w * 0.5, p.h * 0.56, s, 0.12 + t * 0.35, mix(0.42, 0.98, ease(t)));
    p.solid(opened(mix(0, 0.8, ease(t))));
  },
  flight(p, t) {
    const W = p.w,
      H = p.h,
      m = small(p),
      s = m ? 33 : 62,
      x = p.x,
      wide = m ? W : Math.min(W, 1500),
      ox = (W - wide) / 2,
      items = [];
    const home = () => p.view(W * 0.5, H * (m ? 0.56 : 0.55), s, 0.47, 0.98),
      spread = opened(mix(0.8, 1, span(t, 0, 0.07)));
    faces.forEach((petal, i) => {
      const pts = spread[i].pts,
        n = PICK.indexOf(petal),
        [fx, fy, deg, size, skill] =
          m && n < 2
            ? [
                [0.21, 0.8, -34, 1, 0],
                [0.52, 0.95, 6, 0.95, 0.1],
              ][n]
            : TRIES[n],
        r = random(i * 97 + 13);
      for (let j = 0; j < 5; j++) r();
      const last = n === 11,
        g = last
          ? clamp((t - 0.6) / 0.17)
          : clamp((t - 0.07 - n * 0.044) / 0.42),
        goal = last ? along(clamp((t - 0.75) / 0.25)) : [fx, fy];
      if (g <= 0) {
        items.push({
          z: -1,
          draw: () => {
            home();
            p.face(pts, i * 31 + 7);
          },
        });
        return;
      }
      // What it was stays behind as a thin outline, like the solids at the start.
      items.push({
        z: -9,
        draw: () => {
          home();
          x.globalAlpha = 0.3 * clamp(g * 5);
          x.strokeStyle = INK;
          x.lineWidth = 0.8;
          p.path(
            pts.map((v) => p.at(v)),
            1,
          );
          x.stroke();
          x.globalAlpha = 1;
        },
      });
      home();
      const mid = mul(pts.reduce(add), 1 / 5),
        from = p.at(mid),
        C = pts.map((v) => sub(p.cam(v), p.cam(mid)));
      const fold = last ? span(g, 0.12, 1) : span(g, 0.24, 0.97),
        loose = last ? ease(g) : span(g, 0.05, 0.92),
        float = last ? 0 : Math.sin(clamp(g / 0.75) * Math.PI),
        way = span(g, 0.06, 1),
        out = [from[0] - W * 0.5, from[1] - H * 0.55];
      let turnTo = deg;
      if (last) {
        const q = clamp((t - 0.75) / 0.25),
          a = along(Math.max(0, q - 0.01)),
          b = along(Math.min(1, q + 0.01));
        turnTo =
          (Math.atan2(-(b[1] - a[1]) * H, (b[0] - a[0]) * wide) * 180) /
          Math.PI;
      }
      const F1 = heading(
        turnTo + (1 - loose) * (last ? 0 : (r() - 0.5) * 70),
        (1 - skill) * (r() - 0.5) * 1.5 + Math.sin(t * 8 + i) * 0.12,
      );
      const aim = heading(last ? 0 : deg, 0)[2];
      let k = 0,
        best = -9;
      C.forEach((v, j) => {
        const d = dot(unit(v), aim);
        if (d > best) {
          best = d;
          k = j;
        }
      });
      const q = [0, 1, 2, 3, 4].map((j) => C[(k + j) % 5]),
        nrm = mul(unit(cross(sub(q[1], q[0]), sub(q[2], q[0]))), -1),
        F0 = ortho(q[0], nrm),
        loc = q.map((v) => [dot(v, F0[0]), dot(v, F0[1]), dot(v, F0[2])]);
      const rock = Math.sin(g * 11 + n) * 0.55 * float * (1 - fold),
        F = ortho(
          add(add(mul(F0[2], 1 - loose), mul(F1[2], loose)), mul(F0[0], rock)),
          add(
            add(mul(F0[1], 1 - loose), mul(F1[1], loose)),
            mul(F0[2], rock * 0.8),
          ),
        ),
        bad = (1 - skill) * 1.35 + 0.08,
        j = () => (r() - 0.5) * bad;
      // Nose, wing edge, wing tip, along the body and under it.
      const nose = [j() * 0.3, j() * 0.2, 1.35 - bad * 0.35],
        side = (e) => ({
          mid: [e * (0.36 + j() * 0.3), 0.1 + j() * 0.35, 0.12 + j() * 0.3],
          tip: [e * (0.8 + j() * 0.55), 0.2 + j() * 0.75, -0.95 + j() * 0.6],
          body: [e * 0.09, 0.03, -0.95 + j() * 0.2],
        }),
        R = side(1),
        L = side(-1),
        keel = [j() * 0.25, -0.42 + j() * 0.2, -0.85 + j() * 0.3];
      const e = loc[1][0] > 0 ? 1 : -1,
        A = e > 0 ? R : L,
        B = e > 0 ? L : R,
        M = mul(add(loc[2], loc[3]), 0.5),
        v = 1 - fold,
        curl = 0.42 * (last ? Math.sin(g * Math.PI) * 0.4 : float);
      const book = ([a, , c]) => [
          a * 0.12,
          Math.abs(a) * 1.25 + 0.05,
          c * 1.08,
        ],
        w = (a, b, c) =>
          put(
            F,
            [0, 1, 2].map(
              (z) =>
                v * v * (a[z] + (z === 1 ? curl * a[0] * a[0] : 0)) +
                2 * v * fold * c[z] +
                fold * fold * b[z],
            ),
          );
      const N = w(loc[0], nose, [0, 0, loc[0][2] * 1.12]),
        a1 = w(loc[1], A.mid, book(loc[1])),
        a2 = w(loc[2], A.tip, book(loc[2])),
        b1 = w(loc[4], B.mid, book(loc[4])),
        b2 = w(loc[3], B.tip, book(loc[3])),
        ab = w(M, A.body, [0, 0.02, M[2]]),
        bb = w(M, B.body, [0, 0.02, M[2]]),
        K = w(M, keel, [0, -0.12, M[2]]);
      const X =
          out[0] * 0.35 * float +
          mix(from[0], ox + goal[0] * wide, last ? 1 : way),
        Y =
          mix(from[1], goal[1] * H, last ? 1 : way) -
          (last ? 0 : Math.sin(clamp(g / 0.6) * Math.PI) * H * 0.05) +
          (last ? 0 : Math.sin(g * 9 + n) * H * 0.012 * float),
        S =
          s *
          mix(
            9 / (9 - p.cam(mid)[2]),
            size * (m ? 1.05 : 1.08),
            span(g, 0.1, 1),
          );
      const X2 = last ? mix(from[0], X, span(t, 0.75, 0.8)) : X,
        Y2 = last ? mix(from[1], Y, span(t, 0.75, 0.8)) : Y;
      items.push({
        z: g,
        draw: () => {
          p.view(X2, Y2, S, 0, 0);
          if (n < 2 && g > 0.75) {
            x.globalAlpha = (g - 0.75) * 4;
            x.strokeStyle = INK;
            x.lineWidth = 0.75;
            const z = random(n + 3);
            for (let h = 0; h < 5; h++) {
              const l = S * (1.5 - h * 0.2);
              p.path([
                [X2 - l * 0.8 + h * 4, Y2 + S * (n ? 0.42 : 0.8) + h * 3],
                [
                  X2 + l * (0.7 + z() * 0.4) + h * 4,
                  Y2 + S * (n ? 0.42 : 0.8) + h * 3,
                ],
              ]);
              x.stroke();
            }
            x.globalAlpha = 1;
          }
          const c = clamp(fold * 2.6),
            parts = [
              [
                [N, a1, ab],
                [1, c * 0.8, c],
              ],
              [
                [a1, a2, ab],
                [1, 1, c * 0.8],
              ],
              [
                [N, bb, b1],
                [c, c * 0.8, 1],
              ],
              [
                [b1, bb, b2],
                [c * 0.8, 1, 1],
              ],
            ];
          if (fold > 0.06)
            parts.push(
              [
                [N, ab, K],
                [c, c, c],
              ],
              [
                [N, K, bb],
                [c, c, c],
              ],
            );
          parts
            .sort((u, v) => p.depth(u[0]) - p.depth(v[0]))
            .forEach(([h, edges], z) =>
              p.flap(h, edges, i * 31 + 7, m ? 4.5 : 5.5),
            );
        },
      });
    });
    if (t > 0.75) {
      x.strokeStyle = INK;
      x.lineWidth = 1.2;
      const q = clamp((t - 0.75) / 0.25);
      const P = [];
      for (let i = 0; i <= 120; i++) {
        const [a, b] = along((q * i) / 120);
        P.push([ox + a * wide, b * H]);
      }
      p.path(P);
      x.stroke();
    }
    items.sort((a, b) => a.z - b.z).forEach((i) => i.draw());
  },
};

/** How far along a drawing is, from its place on the screen. */
function progress(canvas) {
  const stay = canvas.closest('.stay'),
    box = (stay ?? canvas).getBoundingClientRect();
  return stay
    ? clamp((innerHeight * 0.45 - box.top) / (box.height - innerHeight * 0.62))
    : clamp(
        (innerHeight * 0.95 - box.top - box.height * 0.25) /
          (innerHeight * 0.72),
      );
}

/** Draws every engraving on whichever page is showing, and follows the reading. */
export function engrave() {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const all = new Map();
  let running = 0,
    before = 0;
  // They follow with a little weight, so the steps of a wheel never show.
  function draw(everything, passed) {
    let moving = false;
    for (const [canvas, it] of all) {
      if (!canvas.clientWidth) {
        it.t = undefined;
        continue;
      }
      const box = (canvas.closest('.stay') ?? canvas).getBoundingClientRect();
      const seen = box.bottom > -100 && box.top < innerHeight + 100;
      const goal = still.matches ? 1 : progress(canvas),
        was = it.t;
      it.t =
        was === undefined || !seen || still.matches
          ? goal
          : was + (goal - was) * (1 - Math.exp(-passed / 110));
      if (Math.abs(goal - it.t) < 0.0004) it.t = goal;
      else moving = true;
      // What is far away is only drawn once it comes closer.
      if (everything) it.stale = true;
      if (seen && (it.stale || it.t !== was)) {
        it.stale = false;
        it.plate.size();
        plates[canvas.dataset.engraving]?.(it.plate, it.t);
      }
    }
    return moving;
  }
  const step = (now) => {
    const passed = Math.min(50, now - before);
    before = now;
    running = draw(false, passed) ? requestAnimationFrame(step) : 0;
  };
  const wake = () => {
    if (running) return;
    before = performance.now() - 16;
    running = requestAnimationFrame(step);
  };
  const again = () => {
    hour();
    draw(true, 16);
  };
  // Also when a page is shown, and when the window changes.
  const sizes = new ResizeObserver(again);
  const find = () => {
    for (const canvas of all.keys())
      if (!canvas.isConnected) {
        sizes.unobserve(canvas);
        all.delete(canvas);
      }
    for (const canvas of document.querySelectorAll('canvas[data-engraving]'))
      if (!all.has(canvas)) {
        all.set(canvas, { plate: new Plate(canvas), stale: true });
        sizes.observe(canvas);
      }
  };
  const pages = new MutationObserver(find),
    light = new MutationObserver(again);
  pages.observe(document.querySelector('#main'), { childList: true });
  light.observe(document.body, { attributeFilter: ['class'] });
  addEventListener('scroll', wake, { passive: true });
  still.addEventListener('change', again);
  hour();
  find();
  return () => {
    cancelAnimationFrame(running);
    [sizes, pages, light].forEach((o) => o.disconnect());
    removeEventListener('scroll', wake);
    still.removeEventListener('change', again);
  };
}
