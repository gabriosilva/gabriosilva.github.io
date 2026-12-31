import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ENTRIES, formatDate, getEntry } from '@/content/field-notes';
import { LOAD } from '@/content/field-notes/load';
import { pageMeta } from '@/lib/seo';

// The first versions of the notes that now have a page of their own, kept for
// the experiments in them: the ferry and the folding paper.

type Params = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return ENTRIES.filter((e) => e.composed && !e.written).map((e) => ({
    slug: e.slug,
  }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const entry = getEntry((await params).slug);
  if (!entry) return {};
  return pageMeta({
    title: `${entry.title}, first version`,
    description: entry.summary,
    path: `/experiments/${entry.slug}/`,
    noindex: true,
  });
}

export default async function FirstVersion({ params }: Params) {
  const entry = getEntry((await params).slug);
  if (!entry) notFound();
  const { default: Body } = await LOAD[entry.slug]();
  return (
    <main id="main" className="page prose">
      <header className="entry-head">
        <p className="meta">
          Field notes · {entry.kind} ·{' '}
          <time dateTime={entry.date}>{formatDate(entry.date, 'long')}</time>
        </p>
        <h1>{entry.title}</h1>
      </header>
      <Body />
    </main>
  );
}
