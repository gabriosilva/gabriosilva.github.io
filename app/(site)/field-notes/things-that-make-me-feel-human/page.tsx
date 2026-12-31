import type { Metadata } from 'next';
import Shell from '@/components/site/Shell';
import Subscribe from '@/components/site/Subscribe';
import { Wheel } from '@/components/site/marks';
import { Heading, Next, Print } from '@/components/site/notes';
import { after, getEntry } from '@/content/field-notes';
import { JsonLd, entryJsonLd, entryMeta } from '@/lib/seo';

const entry = getEntry('things-that-make-me-feel-human')!;

const SCRAPS = [
  [
    'keyboard-apart.jpg',
    1000,
    750,
    'breaking things apart (and getting caught)',
    'An electronic keyboard opened up on a wooden floor, with a fork and a screwdriver nearby and bare feet at the bottom.',
  ],
  [
    'dog-computer.jpg',
    640,
    640,
    'little dogs',
    'A small curly black dog with its paws on a laptop keyboard and a mouse.',
  ],
  [
    'room-drawing.webp',
    468,
    680,
    'drawing something',
    'A pen drawing of a small room: a wardrobe with a calendar for May, a desk with a screen saying hello, a chair and a door.',
  ],
] as const;

export const metadata: Metadata = entryMeta(entry);

export default function Page() {
  return (
    <>
      <JsonLd data={entryJsonLd(entry)} />
      <Shell page="human">
        <article>
          <section className="personal">
            <div>
              <Heading entry={entry} />
              <p>
                Playing piano, breaking things apart (and getting caught),
                little dogs, and drawing something.
              </p>
            </div>
            <Print />
          </section>
          <button className="record" type="button" data-play>
            <span>
              Second <em>Improvisation</em>
            </span>
            <span className="wheel">
              <Wheel />
            </span>
          </button>
          <section className="scraps">
            {SCRAPS.map(([file, width, height, caption, alt]) => (
              <figure key={file}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  loading="lazy"
                  src={`/field-notes/things-that-make-me-feel-human/${file}`}
                  width={width}
                  height={height}
                  alt={alt}
                />
                <figcaption>{caption}</figcaption>
              </figure>
            ))}
          </section>
        </article>
        <Subscribe from="human" />
        <Next slug={after(entry.slug).slug} />
      </Shell>
    </>
  );
}
