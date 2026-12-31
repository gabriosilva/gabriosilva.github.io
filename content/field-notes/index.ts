// The field notes' table of contents. To add an entry:
// 1. write content/field-notes/<slug>.mdx
// 2. add it to PUBLISHED below (newest first)
// 3. add its file to load.ts, next to this one
// Examples to copy from live in EXAMPLES and only show up in development.
// See WRITING.md for the blocks you can use inside an entry.

import WRITTEN from './written.json';

export type EntryKind =
  'Note' | 'Essay' | 'Study' | 'Visual' | 'Travel' | 'Spread' | 'Project';

export type Entry = {
  slug: string;
  title: string;
  /** The title with its emphasis, *like this*. */
  marked?: string;
  date: string; // YYYY-MM-DD
  updated?: string; // YYYY-MM-DD of the last significant revision
  kind: EntryKind;
  summary: string;
  /** For search results, when the summary says too little on its own. */
  description?: string;
  /** Set for you on every entry in EXAMPLES; never write it by hand. */
  demo?: boolean;
  /** Which small picture to show on the field-notes card. */
  art?: 'pulse' | 'ramp' | 'window' | 'spread' | 'ferry' | 'tree' | 'none';
  /** A photo for the field-notes card and the share preview. */
  image?: { src: string; alt: string; width: number; height: number };
  /** The entry contains something to play with; listed under Experiments. */
  experiment?: string;
  /** Has a page of its own in app/(site)/field-notes. */
  composed?: boolean;
  /** Written on the writing desk (npm run write), as plain Markdown. */
  written?: boolean;
  /** Still at its address, but not listed anywhere or offered to search. */
  hidden?: boolean;
};

/**
 * Whether example entries are part of the site. They are on the development
 * server, so there is always something to copy from; in a production build
 * they are left out of the pages, the lists, the feeds and the code.
 * To preview a build with them: NEXT_PUBLIC_SHOW_DEMOS=1 npm run build
 */
export const SHOW_DEMOS =
  process.env.NODE_ENV !== 'production' ||
  process.env.NEXT_PUBLIC_SHOW_DEMOS === '1';

/** What is on the live site: add your own entries here, newest first. */
const PUBLISHED: Entry[] = [
  {
    slug: 'things-that-make-me-feel-human',
    title: 'Things that make me feel human',
    date: '2026-11-23',
    updated: '2026-12-29',
    composed: true,
    kind: 'Note',
    summary: 'A list of things that make me feel alive, and human.',
    description:
      'Playing piano, breaking things apart, little dogs and drawing. A short note by Gabrio Lina, with a recording of Second Improvisation.',
    art: 'none',
  },
  {
    slug: 'a-tree-from-one-rule',
    title: 'A tree from one rule',
    date: '2026-11-15',
    hidden: true,
    kind: 'Study',
    summary: 'A little experiment with trees.',
    art: 'tree',
    experiment: 'A fractal tree',
  },
  {
    slug: 'new-york',
    title: 'New York',
    date: '2026-11-14',
    updated: '2026-12-29',
    composed: true,
    kind: 'Travel',
    summary:
      'A few pictures from a recent trip to NYC, in the order they happened: Times Square on the first night, streets by day, and the skyline after dark.',
    image: {
      src: '/field-notes/new-york/12-skyline-night.jpg',
      alt: 'The Lower Manhattan skyline just after sunset, with the first windows lit.',
      width: 1000,
      height: 667,
    },
    art: 'ferry',
    experiment: 'A ferry across the East River',
  },
];

/**
 * Examples of each kind of entry, to copy from when writing a new one. They
 * only exist while SHOW_DEMOS is true, here and in load.ts, so a production
 * build never bundles them. To publish one, move it up into
 * PUBLISHED (and rewrite its text in your own voice).
 */
const EXAMPLES: Entry[] = SHOW_DEMOS
  ? [
      {
        slug: 'will-it-clear',
        title: 'Will it clear the last block?',
        date: '2026-11-14',
        kind: 'Study',
        summary:
          'A sketch that answers its own question, if you let the ball go.',
        art: 'ramp',
        experiment: 'Ball, ramp and block',
      },
      {
        slug: 'a-few-connections',
        title: 'A few connections, a rhythm',
        date: '2026-11-14',
        kind: 'Study',
        summary: 'How a pause at each stop changes the route a signal takes.',
        art: 'pulse',
        experiment: 'Pulses and connections',
      },
      {
        slug: 'a-window-a-little-light',
        title: 'A window, a little light',
        date: '2026-11-14',
        kind: 'Visual',
        summary:
          'An illustrated fragment. Move the light; notice what stays the same.',
        art: 'window',
        experiment: 'Light through a window',
      },
      {
        slug: 'a-page-from-the-field',
        title: 'A page from the field',
        date: '2026-11-14',
        kind: 'Spread',
        summary:
          'What a field-notebook spread looks like here: pieces placed by hand, responding when touched.',
        art: 'spread',
      },
      {
        slug: 'a-note-can-be-this-short',
        title: 'A note can be this short',
        date: '2026-11-14',
        kind: 'Note',
        summary: 'One observation, a question, nothing else.',
        art: 'none',
      },
    ]
  : [];

export const ENTRIES: Entry[] = [
  ...(WRITTEN as Entry[]).map((e) => ({
    ...e,
    composed: true,
    written: true,
  })),
  ...PUBLISHED,
  ...EXAMPLES.map((e) => ({ ...e, demo: true })),
].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

/** What the site lists, and what search engines and feeds are told about. */
export const VISIBLE = ENTRIES.filter((e) => !e.demo && !e.hidden);

/** The note to read after this one: the one before it in time, then around. */
export const after = (slug: string) =>
  VISIBLE[(VISIBLE.findIndex((e) => e.slug === slug) + 1) % VISIBLE.length];

export const getEntry = (slug: string) => ENTRIES.find((e) => e.slug === slug);

export function formatDate(iso: string, style: 'short' | 'long' = 'short') {
  const d = new Date(`${iso}T12:00:00Z`);
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: style === 'short' ? 'short' : 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
