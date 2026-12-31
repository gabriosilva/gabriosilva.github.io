import { notFound } from 'next/navigation';
import Engravings from '@/components/site/EngravingsStart';
import { NoteText } from '@/components/site/WrittenNote';
import Shell from '@/components/site/Shell';
import { getDraft } from '@/desk/store';
import { plain } from '@/desk/types';
import { curly } from '@/lib/curly';

export const dynamic = 'force-dynamic';

/** A draft on the real page, for the writing desk. */
export default async function Preview({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const draft = await getDraft((await params).id).catch(() => notFound());
  return (
    <Shell>
      <Engravings />
      <NoteText
        entry={{
          slug: draft.slug || 'draft',
          title: curly(plain(draft.title)) || 'Untitled',
          marked: curly(draft.title) || undefined,
          date: draft.date,
          kind: draft.kind,
          summary: draft.summary,
        }}
        text={draft.text}
        photos={draft.photos}
        at={`/write/photo/${draft.id}/`}
      />
    </Shell>
  );
}
