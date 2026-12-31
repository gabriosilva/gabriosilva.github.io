import type { Metadata } from 'next';
import WrittenNote from '@/components/site/WrittenNote';
import { getEntry } from '@/content/field-notes';
import { entryMeta } from '@/lib/seo';

export const metadata: Metadata = entryMeta(getEntry('limited-by-our-own-ambition')!);

export default function Page() {
  return <WrittenNote slug="limited-by-our-own-ambition" />;
}
