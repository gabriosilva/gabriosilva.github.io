import type { Metadata } from 'next';
import Shell from '@/components/site/Shell';
import Subscribe from '@/components/site/Subscribe';
import { Arrow } from '@/components/site/marks';
import { Beside, When, pathOf, titleOf } from '@/components/site/notes';
import { VISIBLE } from '@/content/field-notes';
import { JsonLd, fieldNotesJsonLd, pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  title: 'Field notes',
  description:
    'Gabrio Lina’s field notes: photographs from New York, an improvisation on the piano, little dogs and other things worth writing down.',
  path: '/field-notes/',
});

export default function FieldNotesPage() {
  return (
    <>
      <JsonLd data={fieldNotesJsonLd(VISIBLE)} />
      <Shell page="notes">
        <h1 className="section-title">
          Field <em>notes</em>
        </h1>
        <Subscribe from="list" />
        {VISIBLE.map((entry) => (
          <a key={entry.slug} className="entry" href={pathOf(entry)}>
            <When entry={entry} />
            <h2>
              {titleOf(entry)}{' '}
              <span>
                <Arrow to="on" />
              </span>
            </h2>
            <div>
              <Beside entry={entry} />
            </div>
          </a>
        ))}
      </Shell>
    </>
  );
}
