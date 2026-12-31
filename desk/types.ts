import type { EntryKind } from '@/content/field-notes';

export const KINDS: EntryKind[] = [
  'Note',
  'Essay',
  'Study',
  'Visual',
  'Travel',
  'Project',
];

export type Draft = {
  id: string;
  /** With its emphasis, *like this*. */
  title: string;
  text: string;
  summary: string;
  /** For search results, when the summary says too little on its own. */
  description?: string;
  kind: EntryKind;
  /** YYYY-MM-DD */
  date: string;
  /** Its address, chosen when it is published. */
  slug: string;
  photos: Record<string, [number, number]>;
  /** The photograph shown beside it in the list. */
  cover: string;
  /** When it was last changed. */
  edited: string;
  /** It is already on the site, and this is a new version of it. */
  live: boolean;
};

export const plain = (title: string) =>
  title
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

export const slugOf = (title: string) =>
  plain(title)
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 70)
    .replace(/-$/, '');
