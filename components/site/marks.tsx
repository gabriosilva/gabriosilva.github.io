// Small drawn marks. Arrows are drawings because phones replace some arrow
// characters with emoji.

const ARROWS = {
  out: 'M2.5 9.5L9.5 2.5M4 2.5H9.5V8',
  on: 'M1 6H11M7 2L11 6L7 10',
  back: 'M11 6H1M5 2L1 6L5 10',
};

export const Arrow = ({ to }: { to: keyof typeof ARROWS }) => (
  <svg className="arrow" viewBox="0 0 12 12" aria-hidden="true">
    <path d={ARROWS[to]} />
  </svg>
);

const at = (radius: number, angle: number) =>
  `${(radius * Math.cos(angle)).toFixed(2)} ${(radius * Math.sin(angle)).toFixed(2)}`;

const TEETH = Array.from({ length: 18 }, (_, i) =>
  [
    [-0.3, 8.9],
    [-0.16, 11],
    [0.16, 11],
    [0.3, 8.9],
  ]
    .map(([o, r]) => at(r, ((i + o) / 18) * Math.PI * 2))
    .join('L'),
).join('L');

/** A small wheel, one turn for every sixteen seconds of music. */
export const Wheel = () => (
  <svg viewBox="-12 -12 24 24" aria-hidden="true">
    <g fill="none" stroke="currentColor" strokeWidth="1.1">
      <path d={`M${TEETH}Z`} />
      <path
        d="M-5.6 -2A6 6 0 0 1 2 -5.6M5.9 .8A6 6 0 0 1 -1 5.9"
        className="n"
        stroke="none"
      />
      <circle r="2" fill="currentColor" />
    </g>
  </svg>
);

const RAYS = Array.from({ length: 16 }, (_, i) => {
  const angle = (i * Math.PI) / 8;
  return `M${at(8.6, angle)}L${at(i % 4 ? 10.1 : 11, angle)}`;
}).join('');

/** The day and night button: the sun, and a shadow that crosses it. */
export const Eclipse = () => (
  <svg className="eclipse" viewBox="-12 -12 24 24" aria-hidden="true">
    <defs>
      <clipPath id="disc-edge">
        <circle r="6.7" />
      </clipPath>
    </defs>
    <path className="ticks" d={RAYS} />
    <circle className="body" r="6.4" />
    <g clipPath="url(#disc-edge)">
      <circle className="shadow" r="6.5" />
    </g>
  </svg>
);

/** One drawing in its two hours. The moving version replaces the picture. */
export const Hours = ({
  name,
  first = false,
}: {
  name: 'court' | 'engine' | 'letter';
  /** The drawing is the first thing people see on its page. */
  first?: boolean;
}) =>
  (['morning', 'night'] as const).map((hour) => (
    <span
      key={hour}
      className="drawing"
      data-hour={hour}
      data-art={name === 'court' ? undefined : name}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/drawings/${hour}-${name}.svg`}
        alt=""
        width={name === 'court' ? 1200 : 480}
        height={name === 'court' ? 400 : 480}
        loading={first && hour === 'morning' ? undefined : 'lazy'}
        fetchPriority={first && hour === 'morning' ? 'high' : undefined}
      />
    </span>
  ));
