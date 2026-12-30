import type { Metadata } from 'next';
import Shell from '@/components/site/Shell';
import Subscribe from '@/components/site/Subscribe';
import { Heading, Next } from '@/components/site/notes';
import { NEW_YORK } from '@/content/new-york';
import { getEntry } from '@/content/field-notes';
import { JsonLd, entryJsonLd, entryMeta } from '@/lib/seo';

const entry = getEntry('new-york')!;

export const metadata: Metadata = entryMeta(entry);

export default function Page() {
  return (
    <>
      <JsonLd data={entryJsonLd(entry)} />
      <Shell page="new-york">
        <article>
          <div className="travel">
            <Heading entry={entry} />
            <p>
              A few pictures I took from a recent trip to NYC, amazing city tbh.
            </p>
          </div>
          <div id="river" />
          <div className="walk">
            {NEW_YORK.map((photo) => (
              <figure key={photo.id}>
                <a href={`/field-notes/new-york/${photo.id}-large.jpg`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    loading="lazy"
                    src={`/field-notes/new-york/${photo.id}-large.jpg`}
                    srcSet={`/field-notes/new-york/${photo.id}.jpg ${photo.small}w, /field-notes/new-york/${photo.id}-large.jpg ${photo.width}w`}
                    sizes="(max-width: 735px) 90vw, 540px"
                    width={photo.width}
                    height={photo.height}
                    alt={photo.alt}
                  />
                </a>
                <figcaption>
                  <small>{photo.time}</small>
                  {photo.caption}
                </figcaption>
              </figure>
            ))}
          </div>
        </article>
        <Subscribe from="new-york" />
        <Next slug="things-that-make-me-feel-human" />
      </Shell>
    </>
  );
}
