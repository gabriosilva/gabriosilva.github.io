export type PageKey =
  'home' | 'work' | 'notes' | 'about' | 'human' | 'new-york';
export const PATHS: Record<PageKey, string>;
export const ORDER: PageKey[];
export const NOTE_KEYS: PageKey[];
export function keyOf(path: string): PageKey | undefined;
