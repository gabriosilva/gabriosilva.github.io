import { FLOCK, RESTING_BIRD } from '@/components/site/bird.js';

/**
 * One quiet line for hearing about new notes. Pages travel into one another as
 * plain HTML, so listen-for-subscribers.js waits for this form on the document.
 */
export default function Subscribe({ from }: { from: string }) {
  const note = `subscribe-${from}`;
  return (
    <form className="subscribe ph-no-capture" data-subscribe>
      <svg className="flock" viewBox="0 -30 140 31" aria-hidden="true">
        {FLOCK.map(([x, facing, outlined]) => (
          <g key={x} transform={`translate(${x}) scale(${facing} 1)`}>
            <path
              d={RESTING_BIRD}
              className={outlined ? 'hollow' : undefined}
            />
          </g>
        ))}
      </svg>
      <p className="ask">
        Want the <em>next</em> one?
      </p>
      <div>
        <div className="line">
          <input
            type="email"
            name="email"
            required
            maxLength={200}
            autoComplete="email"
            autoCapitalize="off"
            spellCheck={false}
            aria-label="Your email"
            aria-describedby={note}
            placeholder="you@somewhere.com"
          />
          <button type="submit">
            Let me know{' '}
            <span className="perch">
              {/* The bird sits at the start of the shaft, its beak just past the end. */}
              <svg className="arrow" viewBox="0 0 26 12" aria-hidden="true">
                <path d="M1 6H25M21 2L25 6L21 10" />
              </svg>
              <svg
                className="rider"
                viewBox="-8.5 -12 18.5 12"
                aria-hidden="true"
              >
                {/* It looks at the words. */}
                <g transform="scale(-1 1)">
                  <path d={RESTING_BIRD} />
                </g>
              </svg>
            </span>
          </button>
        </div>
        {/* People never see or reach this one; bots fill it in. */}
        <input
          className="trap"
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
        />
        <small id={note} role="status">
          Now and then, by email or <a href="/field-notes/feed.xml">RSS</a>.
        </small>
      </div>
    </form>
  );
}
