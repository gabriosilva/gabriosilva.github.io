import type { MetadataRoute } from 'next';
import { VISIBLE } from '@/content/field-notes';
import { imagesOf } from '@/lib/seo';
import { SITE } from '@/content/site';

export const dynamic = 'force-static';

/** When the pages themselves last changed in a way worth reading again. */
const REVISED = '2026-12-29';

export default function sitemap(): MetadataRoute.Sitemap {
  const page = (path: string, priority: number, lastModified?: string) => ({
    url: `${SITE.url}${path}`,
    priority,
    lastModified,
  });
  // The list of notes changes with every new one.
  const newest = [REVISED, ...VISIBLE.map((e) => e.updated ?? e.date)]
    .sort()
    .at(-1);
  return [
    page('/', 1, REVISED),
    page('/work/', 0.9, REVISED),
    page('/about/', 0.8, REVISED),
    page('/field-notes/', 0.7, newest),
    ...VISIBLE.map((e) => ({
      ...page(`/field-notes/${e.slug}/`, 0.6, e.updated ?? e.date),
      images: imagesOf(e.slug).map((i) => i.url),
    })),
  ];
}
