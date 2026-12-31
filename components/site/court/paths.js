import WRITTEN from '../../../content/field-notes/written.json';

const written = WRITTEN.map((note) => note.slug);

// The pages that belong together, and their addresses.
export const PATHS = {
  home: '/',
  work: '/work/',
  notes: '/field-notes/',
  about: '/about/',
  human: '/field-notes/things-that-make-me-feel-human/',
  'new-york': '/field-notes/new-york/',
  ...Object.fromEntries(written.map((slug) => [slug, `/field-notes/${slug}/`])),
};
export const ORDER = ['home', 'work', 'notes', 'about'];
export const NOTE_KEYS = ['human', 'new-york', ...written];

export const keyOf = (path) =>
  Object.keys(PATHS).find((k) => PATHS[k] === path.replace(/\/?$/, '/'));
