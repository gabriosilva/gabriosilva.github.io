// The text of each entry. Kept apart from the list of entries, so that pages
// that only need titles and dates don't carry everything inside the notes.

import type { ComponentType } from 'react';
import { SHOW_DEMOS } from '.';

type Load = () => Promise<{ default: ComponentType }>;

const PUBLISHED: Record<string, Load> = {
  'things-that-make-me-feel-human': () =>
    import('./things-that-make-me-feel-human.mdx'),
  'a-tree-from-one-rule': () => import('./a-tree-from-one-rule.mdx'),
  'new-york': () => import('./new-york.mdx'),
};

const EXAMPLES: Record<string, Load> = SHOW_DEMOS
  ? {
      'will-it-clear': () => import('./will-it-clear.mdx'),
      'a-few-connections': () => import('./a-few-connections.mdx'),
      'a-window-a-little-light': () => import('./a-window-a-little-light.mdx'),
      'a-page-from-the-field': () => import('./a-page-from-the-field.mdx'),
      'a-note-can-be-this-short': () =>
        import('./a-note-can-be-this-short.mdx'),
    }
  : {};

export const LOAD = { ...PUBLISHED, ...EXAMPLES };
