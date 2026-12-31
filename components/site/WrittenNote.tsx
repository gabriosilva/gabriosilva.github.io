import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Children, isValidElement, type ReactNode } from 'react';
import * as runtime from 'react/jsx-runtime';
import { evaluate } from '@mdx-js/mdx';
import Shell from '@/components/site/Shell';
import Subscribe from '@/components/site/Subscribe';
import { Heading, Next } from '@/components/site/notes';
import { after, getEntry, type Entry } from '@/content/field-notes';
import { curly } from '@/lib/curly';
import { JsonLd, entryJsonLd } from '@/lib/seo';

/** Width and height of every photograph in a note, by file name. */
export type Photos = Record<string, [number, number]>;

/** ![](engraving:many) is one of the drawings in engravings.js. */
const ENGRAVING = 'engraving:';

type Node = { type: string; value?: string; children?: Node[] };

/** Straight quotes become curly ones, except in code. */
const typeset = () => (tree: Node) => {
  (function look(node: Node) {
    node.children?.forEach((child, i) => {
      if (child.type === 'text')
        child.value = curly(child.value ?? '', i === 0);
      else look(child);
    });
    // A short last word takes the one before it along to the next line.
    const last = node.children?.at(-1);
    if (node.type === 'paragraph' && last?.type === 'text')
      last.value = last.value?.replace(/ (\S{1,7})$/, '\u00a0$1');
  })(tree);
};

function parts(photos: Photos, at: string) {
  /** ![what is in it](file.jpg "caption"): on its own, the words are both. */
  const Photo = ({
    src = '',
    alt = '',
    title,
  }: {
    src?: string;
    alt?: string;
    title?: string;
  }) => {
    if (src.startsWith(ENGRAVING)) {
      const name = src.slice(ENGRAVING.length);
      const drawing = <canvas data-engraving={name} aria-hidden="true" />;
      // The last one waits on the screen while it happens.
      return name === 'flight' ? (
        <div className="stay">{drawing}</div>
      ) : (
        drawing
      );
    }
    const [width, height] = photos[src] ?? [];
    if (!width) return null;
    const large = src.replace(/(\.\w+)$/, '-large$1');
    const caption = curly(title ?? alt);
    return (
      <figure className={height > width ? 'tall' : undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          loading="lazy"
          src={`${at}${large}`}
          srcSet={
            width > 1000
              ? `${at}${src} ${Math.round(1000 * Math.min(1, width / height))}w, ${at}${large} ${width}w`
              : undefined
          }
          sizes="(max-width: 735px) 90vw, 770px"
          width={width}
          height={height}
          alt={alt}
        />
        {caption && <figcaption>{caption}</figcaption>}
      </figure>
    );
  };
  /** Photographs next to each other in one paragraph are shown together. */
  const Paragraph = ({ children }: { children?: ReactNode }) => {
    const all = Children.toArray(children).filter(
      (c) => typeof c !== 'string' || c.trim(),
    );
    const pictures =
      all.length > 0 && all.every((c) => isValidElement(c) && c.type === Photo);
    // Lines somebody broke by hand are set in the middle, one under the other.
    const broken = all.some((c) => isValidElement(c) && c.type === 'br');
    const first = all[0];
    if (
      pictures &&
      isValidElement<{ src: string }>(first) &&
      first.props.src.startsWith(ENGRAVING)
    )
      return <>{all}</>;
    return pictures ? (
      <div className={all.length > 1 ? 'photos several' : 'photos'}>{all}</div>
    ) : (
      <p className={broken ? 'lines' : undefined}>{children}</p>
    );
  };
  return { img: Photo, p: Paragraph };
}

/** A note as it reads on the page. The writing desk previews this same one. */
export async function NoteText({
  entry,
  text,
  photos,
  at,
}: {
  entry: Entry;
  text: string;
  photos: Photos;
  /** Where its photographs are. */
  at: string;
}) {
  // Plain Markdown, so a stray < or { in the text is only a character.
  const { default: Body } = await evaluate(text, {
    ...runtime,
    format: 'md',
    remarkPlugins: [typeset],
  });
  return (
    <article className="written">
      <Heading entry={entry} />
      <div className="text">
        <Body components={parts(photos, at)} />
      </div>
    </article>
  );
}

/** The page of a published note. */
export default async function WrittenNote({ slug }: { slug: string }) {
  const entry = getEntry(slug)!;
  const read = (file: string) =>
    readFile(join(process.cwd(), 'content/field-notes/written', file), 'utf8');
  return (
    <>
      <JsonLd data={entryJsonLd(entry)} />
      <Shell page={slug}>
        <NoteText
          entry={entry}
          text={await read(`${slug}.md`)}
          photos={JSON.parse(await read(`${slug}.json`))}
          at={`/field-notes/${slug}/`}
        />
        <Subscribe from={slug} />
        <Next slug={after(slug).slug} />
      </Shell>
    </>
  );
}
