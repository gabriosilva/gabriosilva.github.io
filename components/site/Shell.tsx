import type { ReactNode } from 'react';
import Engine from '@/components/site/court/Engine';
import {
  NOTE_KEYS,
  PATHS,
  type PageKey,
} from '@/components/site/court/paths.js';
import { Arrow, Eclipse, Wheel } from '@/components/site/marks';
import { SITE } from '@/content/site';

const NAV: [PageKey, string][] = [
  ['home', 'Home'],
  ['work', 'Work'],
  ['notes', 'Field notes'],
  ['about', 'About'],
];

/** Everything around a page. The moving parts find their places by these ids. */
export default function Shell({
  page,
  children,
}: {
  /** Leave out for a page that stands alone. */
  page?: PageKey;
  children: ReactNode;
}) {
  const section = page && NOTE_KEYS.includes(page) ? 'notes' : page;
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header>
        <nav aria-label="Main">
          {NAV.map(([key, label]) => (
            <a
              key={key}
              href={PATHS[key]}
              aria-current={key === section ? 'page' : undefined}
            >
              {label}
            </a>
          ))}
        </nav>
        {page && (
          <div className="right">
            <button
              id="listen"
              type="button"
              aria-pressed="false"
              aria-label="Play Second Improvisation"
            >
              <span id="mini">
                <Wheel />
              </span>
              <span className="label">Second Improvisation</span>
            </button>
            <button
              id="hour"
              type="button"
              data-next="moon"
              aria-label="Switch to night"
            >
              <Eclipse />
              <span className="label">Night</span>
            </button>
          </div>
        )}
      </header>
      {page && (
        <>
          <canvas
            id="disc"
            hidden
            tabIndex={-1}
            role="slider"
            aria-label="Music box disc, position in the recording"
            aria-valuemin={0}
            aria-valuemax={471}
            aria-valuenow={0}
          />
          <div id="column" hidden />
        </>
      )}
      <main id="main" tabIndex={-1}>
        <div className="page" id={page && `p-${page}`}>
          {children}
        </div>
      </main>
      <footer>
        <div>
          <a href={SITE.links.github} rel="me">
            GitHub <Arrow to="out" />
          </a>
          <a href={SITE.links.linkedin} rel="me">
            LinkedIn <Arrow to="out" />
          </a>
        </div>
        {/* Only where this browser has already subscribed. */}
        <p className="listed">
          You’re on the list.{' '}
          <button type="button" data-another>
            Use another email
          </button>
        </p>
      </footer>
      {page && <Engine />}
    </>
  );
}
