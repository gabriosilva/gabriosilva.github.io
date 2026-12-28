// The back of a lab print from the early 2000s, as it looks after being
// pulled off the sheet it was stuck to: resin-coated paper (smooth, bright,
// barely yellowed), the paper maker's name printed over and over in pale
// grey, the lab's order line along one edge, and whatever held it down,
// either double-sided tape or glue stick, with bits of the sheet's surface
// torn off on it. Each print its own way, by its seed.

const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const PAPERS = [
  // rows across the sheet, every other one shifted along
  { name: 'FUJICOLOR CRYSTAL ARCHIVE PAPER', angle: 0, size: 1.8, gap: 7 },
  // a slant
  { name: 'KODAK ROYAL PAPER', angle: -28, size: 2, gap: 6 },
];

const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);

export default function PrintBack({ w, h, seed }: { w: number; h: number; seed: number }) {
  const r = random(seed);
  const at = (lo: number, hi: number) => lo + r() * (hi - lo);
  const W = 100;
  const H = (100 * h) / w;
  const paper = PAPERS[Math.floor(r() * PAPERS.length)];
  const len = paper.name.length * paper.size * 0.62;
  const tile = { w: len + paper.gap, h: paper.size * 6.2 };

  // The lab's line: order, frame, and the colour corrections the printer used.
  const order = String(Math.floor(at(10, 9999))).padStart(4, '0');
  const frame = String(Math.floor(at(1, 37))).padStart(2, '0');
  const fix = () => signed(Math.round(at(-2.4, 2.4)));
  const lab = `${order}  N  ${fix()} ${fix()} ${fix()}  <${frame}>`;

  const taped = r() < 0.5;
  type Piece = { x: number; y: number; a: number; l: number; t: number; torn: number[][] };
  const pieces: Piece[] = [];
  const strokes: { d: string; wd: number; bits: number[][] }[] = [];

  if (taped) {
    // Double-sided tape: a bit near each of a few corners, or two along the top.
    const spots: [number, number][] = [
      [at(14, 24), at(10, 18)],
      [W - at(14, 24), at(10, 18)],
      [W - at(14, 24), H - at(10, 18)],
      [at(14, 24), H - at(10, 18)],
    ];
    const keep = spots.filter(() => r() > 0.2);
    (keep.length >= 2 ? keep : spots.slice(0, 2)).forEach(([x, y]) => {
      const l = at(11, 17);
      const t = at(6.5, 8.5);
      // the sheet's surface came away on the tape, more on some than others
      const torn: number[][] = [];
      const n = 1 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) torn.push([at(-l / 3, l / 3), at(-t / 3, t / 3), at(l / 3.5, l / 1.6), at(t / 2.5, t / 1.1)]);
      pieces.push({ x, y, a: at(-14, 14), l, t, torn });
    });
  } else {
    // Glue stick, run along the edges or across, in a few strokes.
    const n = 2 + Math.floor(r() * 2);
    for (let i = 0; i < n; i++) {
      const across = r() < 0.5;
      const x0 = at(8, 50);
      const y0 = at(8, H - 8);
      const x1 = Math.min(W - 8, x0 + at(22, 45));
      const y1 = y0 + at(-8, 8);
      const v0 = at(8, H - 40);
      const v1 = Math.min(H - 8, v0 + at(20, 38));
      const vx = at(10, W - 10);
      const d = across
        ? `M${x0} ${y0} Q${(x0 + x1) / 2} ${y0 + at(-5, 5)} ${x1} ${y1}`
        : `M${vx} ${v0} Q${vx + at(-5, 5)} ${(v0 + v1) / 2} ${vx + at(-6, 6)} ${v1}`;
      const bits: number[][] = [];
      const k = Math.floor(r() * 3);
      for (let j = 0; j < k; j++) {
        const f = at(0.1, 0.9);
        bits.push(
          across
            ? [x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, at(2.5, 6), at(1.5, 3)]
            : [vx, v0 + (v1 - v0) * f, at(1.5, 3), at(2.5, 6)],
        );
      }
      strokes.push({ d, wd: at(5, 8), bits });
    }
  }

  const s = Math.floor(r() * 1000);
  const tape = (p: Piece) => {
    const l = p.l / 2;
    const t = p.t / 2;
    const zig = Array.from({ length: 6 }, (_, k) => `${l + (k % 2 ? 0.5 : -0.3)} ${-t + (k * p.t) / 5}`).join(' L');
    return `M${-l} ${-t} L${zig} L${-l} ${t} Z`;
  };
  const onTape = pieces.flatMap((p) =>
    p.torn.map(([dx, dy, rx, ry], i) => (
      <ellipse
        key={`${p.x}-${i}`}
        cx={dx}
        cy={dy}
        rx={rx}
        ry={ry}
        transform={`translate(${p.x} ${p.y}) rotate(${p.a})`}
      />
    )),
  );
  const onGlue = strokes.flatMap((st, i) =>
    st.bits.map(([x, y, rx, ry], j) => <ellipse key={`g${i}-${j}`} cx={x} cy={y} rx={rx} ry={ry} />),
  );
  // Torn off onto the tape stops at the tape's edge.
  const torn = (extra: number) => (
    <>
      <g filter="url(#bk-rag)" stroke="#fff" strokeWidth={extra}>
        {onGlue}
      </g>
      <g clipPath="url(#bk-tape)">
        <g filter="url(#bk-rag)" stroke="#fff" strokeWidth={extra}>
          {onTape}
        </g>
      </g>
    </>
  );

  return (
    <svg className="print-back" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        {/* resin-coated paper: almost no tooth, a faint orange-peel */}
        <filter id="bk-peel" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves={2} seed={s} />
          <feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.43  0 0 0 0 0.4  0 0 0 -0.3 0.13" />
        </filter>
        {/* factory print: crisp, a touch unevenly inked */}
        <filter id="bk-print" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={1} seed={s + 1} result="n" />
          <feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.6 -0.15" result="a" />
          <feComposite in="SourceGraphic" in2="a" operator="in" />
        </filter>
        {/* the lab's dot-matrix ink */}
        <filter id="bk-dots" x="-5%" y="-40%" width="110%" height="180%">
          <feTurbulence type="fractalNoise" baseFrequency="3.2" numOctaves={1} seed={s + 2} result="n" />
          <feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 2.2 -0.15" result="a" />
          <feComposite in="SourceGraphic" in2="a" operator="in" result="d" />
          <feGaussianBlur in="d" stdDeviation="0.05" />
        </filter>
        {/* torn paper: a ragged outline, fuzzy with pulled fibres */}
        <filter id="bk-rag" x="-30%" y="-30%" width="160%" height="160%">
          <feTurbulence type="fractalNoise" baseFrequency="0.35" numOctaves={3} seed={s + 3} result="n1" />
          <feDisplacementMap in="SourceGraphic" in2="n1" scale="3.2" xChannelSelector="R" yChannelSelector="G" result="r1" />
          <feTurbulence type="fractalNoise" baseFrequency="3" numOctaves={2} seed={s + 4} result="n2" />
          <feDisplacementMap in="r1" in2="n2" scale="0.9" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        {/* the sheet's fibres, lit, on what tore off */}
        <filter id="bk-fibre" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="5 3" numOctaves={3} seed={s + 5} />
          <feDiffuseLighting lightingColor="#fff" surfaceScale="0.2">
            <feDistantLight azimuth="45" elevation="58" />
          </feDiffuseLighting>
          <feColorMatrix values="0 0 0 0 0.4  0 0 0 0 0.34  0 0 0 0 0.24  -0.6 0 0 0 0.5" />
        </filter>
        {/* dried glue: a thin film, a little shiny, edges gone amber */}
        <filter id="bk-glue" filterUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
          <feTurbulence type="fractalNoise" baseFrequency="1.4 0.5" numOctaves={3} seed={s + 6} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="1.1" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="bk-lift" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0.12" dy="0.18" stdDeviation="0.15" floodColor="rgb(80 60 30)" floodOpacity="0.4" />
        </filter>
        <pattern
          id="bk-mark"
          width={tile.w}
          height={tile.h}
          patternUnits="userSpaceOnUse"
          patternTransform={`rotate(${paper.angle}) translate(${at(0, tile.w)} ${at(0, tile.h)})`}
        >
          <text className="print-back-mark" x="0" y={paper.size} fontSize={paper.size} textLength={len} lengthAdjust="spacingAndGlyphs">
            {paper.name}
          </text>
          <text
            className="print-back-mark"
            x={-tile.w / 2}
            y={paper.size * 4.1}
            fontSize={paper.size}
            textLength={len}
            lengthAdjust="spacingAndGlyphs"
          >
            {paper.name}
          </text>
          <text
            className="print-back-mark"
            x={tile.w / 2}
            y={paper.size * 4.1}
            fontSize={paper.size}
            textLength={len}
            lengthAdjust="spacingAndGlyphs"
          >
            {paper.name}
          </text>
        </pattern>
        <radialGradient id="bk-age" cx="50%" cy="50%" r="75%">
          <stop offset="0.55" stopColor="rgb(214 190 140)" stopOpacity="0" />
          <stop offset="1" stopColor="rgb(214 190 140)" stopOpacity="0.22" />
        </radialGradient>
        <linearGradient id="bk-sheen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.8" stopColor="#fff" stopOpacity="0.12" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <clipPath id="bk-tape">
          {pieces.map((p, i) => (
            <path key={i} d={tape(p)} transform={`translate(${p.x} ${p.y}) rotate(${p.a})`} />
          ))}
        </clipPath>
        <mask id="bk-torn">
          <g fill="#fff">{torn(0)}</g>
        </mask>
        <mask id="bk-rim">
          <g fill="#fff">{torn(0.5)}</g>
        </mask>
      </defs>

      <rect width={W} height={H} fill="#f4f2ec" />
      <rect width={W} height={H} filter="url(#bk-peel)" />
      <g filter="url(#bk-print)">
        <rect width={W} height={H} fill="url(#bk-mark)" />
      </g>
      <text className="print-back-lab" x="5" y={H - 3.2} fontSize="1.9" filter="url(#bk-dots)">
        {lab}
      </text>
      <rect width={W} height={H} fill="url(#bk-age)" />

      {/* glue stick: the film it dried to */}
      {strokes.map((st, i) => (
        <g key={i} filter="url(#bk-glue)">
          <path d={st.d} fill="none" stroke="rgb(214 188 120 / 0.16)" strokeWidth={st.wd + 0.8} strokeLinecap="round" />
          <path d={st.d} fill="none" stroke="rgb(250 246 232 / 0.32)" strokeWidth={st.wd} strokeLinecap="round" />
          <path
            d={st.d}
            fill="none"
            stroke="rgb(250 246 232 / 0.35)"
            strokeWidth={st.wd * 0.6}
            strokeLinecap="round"
            transform={`translate(${st.wd * 0.2} ${st.wd * 0.12})`}
          />
        </g>
      ))}

      {/* double-sided tape, its film yellowed, one end cut and one torn */}
      {pieces.map((p, i) => {
        const l = p.l / 2;
        const t = p.t / 2;
        return (
          <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${p.a})`}>
            <path
              d={tape(p)}
              fill="rgb(236 222 168 / 0.42)"
              stroke="rgb(190 160 90 / 0.35)"
              strokeWidth="0.15"
            />
            <path d={`M${-l} ${-t * 0.6} L${l} ${-t * 0.6}`} stroke="rgb(255 255 255 / 0.45)" strokeWidth={p.t * 0.12} />
          </g>
        );
      })}

      {/* what tore off the sheet with it */}
      <g filter="url(#bk-lift)">
        <rect width={W} height={H} fill="rgb(252 250 244)" mask="url(#bk-rim)" />
        <g mask="url(#bk-torn)">
          <rect width={W} height={H} fill="#eee7d7" />
          <rect width={W} height={H} filter="url(#bk-fibre)" />
        </g>
      </g>

      <rect width={W} height={H} fill="url(#bk-sheen)" />
    </svg>
  );
}
