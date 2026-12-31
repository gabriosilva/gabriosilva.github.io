import type { ReactNode } from 'react';
import { PATHS } from '@/components/site/court/paths.js';
import { Arrow } from '@/components/site/marks';
import { formatDate, getEntry, type Entry } from '@/content/field-notes';

/** Titles that carry some emphasis. */
const TITLES: Record<string, ReactNode> = {
  'things-that-make-me-feel-human': (
    <>
      Things that make me feel <em>human</em>
    </>
  ),
};

/** *Like this* becomes emphasis. */
const emphasised = (title: string) =>
  title
    .split(/\*([^*]+)\*/)
    .map((part, i) => (i % 2 ? <em key={i}>{part}</em> : part));

export const titleOf = (entry: Entry) =>
  TITLES[entry.slug] ?? (entry.marked ? emphasised(entry.marked) : entry.title);
export const pathOf = (entry: Entry) => `/field-notes/${entry.slug}/`;

export const When = ({ entry }: { entry: Entry }) => (
  <small>
    <time dateTime={entry.date}>{formatDate(entry.date)}</time>
    {'\u3000 /\u3000 '}
    {entry.kind}
  </small>
);

const HUMAN = '/field-notes/things-that-make-me-feel-human/';

/* eslint-disable @next/next/no-img-element */
export const Print = () => (
  <div className="print">
    <img
      src={`${HUMAN}piano.jpg`}
      width={1000}
      height={743}
      alt="Gabrio as a child, in a yellow and navy shirt, playing an electronic keyboard."
    />
    <img
      className="dog"
      src={`${HUMAN}dog-cutout.webp`}
      width={491}
      height={640}
      alt="A little black dog leaning over the photograph."
    />
  </div>
);

/** What goes beside each entry in the list. */
export function Beside({ entry }: { entry: Entry }) {
  if (entry.slug === 'things-that-make-me-feel-human') return <Print />;
  if (entry.slug === 'new-york')
    return (
      <img
        src="/field-notes/new-york/08-fire-escapes.jpg"
        width={667}
        height={1000}
        alt="A red-brick building in New York covered in black zig-zag fire escapes."
      />
    );
  return entry.image ? (
    <img
      src={entry.image.src}
      width={entry.image.width}
      height={entry.image.height}
      alt={entry.image.alt}
    />
  ) : null;
}

export const Heading = ({ entry }: { entry: Entry }) => (
  <>
    <a className="back" href={PATHS.notes}>
      <Arrow to="back" /> Field notes
    </a>
    <When entry={entry} />
    <h1>{titleOf(entry)}</h1>
  </>
);

export function Next({ slug }: { slug: string }) {
  const entry = getEntry(slug);
  if (!entry) return null;
  return (
    <a className="next" href={pathOf(entry)}>
      Next field note{' '}
      <strong>
        {titleOf(entry)} <Arrow to="on" />
      </strong>
    </a>
  );
}
