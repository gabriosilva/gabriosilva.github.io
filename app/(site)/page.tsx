import type { Metadata } from 'next';
import Shell from '@/components/site/Shell';
import { Hours } from '@/components/site/marks';
import { pathOf, titleOf } from '@/components/site/notes';
import { VISIBLE, formatDate } from '@/content/field-notes';
import { SITE } from '@/content/site';
import { JsonLd, homeJsonLd, pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  title: `${SITE.name} — ${SITE.role}`,
  description: SITE.description,
  path: '/',
  absoluteTitle: true,
});

export default function Home() {
  return (
    <>
      <JsonLd data={homeJsonLd()} />
      <Shell page="home">
        <section className="opening wide">
          <div className="intro">
            <h1>
              hello!! I’m Gabrio, <br />
              and I like <em>exploring stuff.</em>
            </h1>
          </div>
          <figure className="front">
            <Hours name="court" first />
            <canvas id="near" />
            <button id="enter" type="button" hidden aria-label="Go back in" />
          </figure>
        </section>
        <section className="index">
          <h2>Field notes</h2>
          <div>
            {VISIBLE.map((entry) => (
              <a key={entry.slug} href={pathOf(entry)}>
                <h3>{titleOf(entry)}</h3>
                <small>
                  <time dateTime={entry.date}>
                    {formatDate(entry.date).replace(/ \d{4}$/, '')}
                  </time>
                </small>
              </a>
            ))}
          </div>
        </section>
      </Shell>
    </>
  );
}
