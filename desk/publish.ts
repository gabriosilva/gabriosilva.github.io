import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Entry } from '@/content/field-notes';
import { getEntry } from '@/content/field-notes';
import { curly } from '@/lib/curly';
import {
  SITE,
  WRITTEN,
  folder,
  getDraft,
  keep,
  largeOf,
  published,
  removeDraft,
  run,
  safe,
} from './store';
import { plain, slugOf } from './types';

const git = async (...args: string[]) =>
  (await run('git', args, { cwd: SITE })).stdout.trim();

const page = (slug: string) => `import type { Metadata } from 'next';
import WrittenNote from '@/components/site/WrittenNote';
import { getEntry } from '@/content/field-notes';
import { entryMeta } from '@/lib/seo';

export const metadata: Metadata = entryMeta(getEntry('${slug}')!);

export default function Page() {
  return <WrittenNote slug="${slug}" />;
}
`;

let busy = false;

/** Puts a note on the site: its files, a full build to be sure, then git. */
export async function publish(id: string) {
  if (busy) throw new Error('Already publishing.');
  busy = true;
  try {
    return await go(id);
  } finally {
    busy = false;
  }
}

async function go(id: string) {
  const draft = await getDraft(id);
  const title = curly(plain(draft.title));
  const slug = safe(draft.slug || slugOf(draft.title));
  if (!title) throw new Error('It needs a title first.');
  if (!draft.text.trim()) throw new Error('There’s nothing written yet.');
  if (!draft.summary.trim())
    throw new Error('It needs one line about it, for the list and for search.');
  if (!/^\d{4}-\d\d-\d\d$/.test(draft.date))
    throw new Error('It needs a date.');
  const list = await published();
  if (!draft.live && (getEntry(slug) || list.some((e) => e.slug === slug)))
    throw new Error(`There’s already a note at /field-notes/${slug}/.`);

  // Nothing else may travel to the site together with the note.
  if ((await git('branch', '--show-current')) !== 'main')
    throw new Error('The site’s folder isn’t on its main branch.');
  if (await git('status', '--porcelain'))
    throw new Error(
      'There are other changes in the site’s folder that aren’t published yet. Those come first.',
    );
  await git('fetch', '-q', 'origin', 'main');
  if (
    (await git('rev-parse', 'HEAD')) !== (await git('rev-parse', 'FETCH_HEAD'))
  )
    throw new Error(
      'This copy of the site and the published one are different. They need to match first.',
    );
  await keep(`Before publishing: ${title}`);

  const words = join('content/field-notes/written', `${slug}.md`);
  const sizes = join('content/field-notes/written', `${slug}.json`);
  const pictures = join('public/field-notes', slug);
  const route = join('app/(site)/field-notes', slug);
  const paths = [
    'content/field-notes/written.json',
    words,
    sizes,
    pictures,
    route,
  ];
  // Only the photographs that are really in the note, and the one for the list.
  const used = Object.keys(draft.photos).filter(
    (file) => draft.text.includes(`](${file}`) || file === draft.cover,
  );
  const cover = used.includes(draft.cover) ? draft.photos[draft.cover] : null;
  const before = list.find((e) => e.slug === slug);
  const today = new Date().toLocaleDateString('sv-SE');
  const entry: Entry = {
    slug,
    title,
    ...(draft.title.includes('*')
      ? { marked: curly(draft.title.replace(/\s+/g, ' ').trim()) }
      : {}),
    date: draft.date,
    ...(before && today > draft.date ? { updated: today } : {}),
    kind: draft.kind,
    summary: curly(draft.summary.trim()),
    ...(draft.description?.trim()
      ? { description: curly(draft.description.trim()) }
      : {}),
    ...(cover
      ? {
          image: {
            src: `/field-notes/${slug}/${draft.cover}`,
            alt: altOf(draft.text, draft.cover) || title,
            width: cover[0],
            height: cover[1],
          },
        }
      : {}),
  };
  let done = false;
  try {
    for (const dir of [pictures, route, 'content/field-notes/written'])
      await mkdir(join(SITE, dir), { recursive: true });
    if (draft.live) {
      await rm(join(SITE, pictures), { recursive: true });
      await mkdir(join(SITE, pictures));
    }
    for (const file of used)
      for (const name of [file, largeOf(file)])
        await copyFile(
          join(folder(id), safe(name)),
          join(SITE, pictures, name),
        );
    await writeFile(join(SITE, words), draft.text.trim() + '\n');
    await writeFile(
      join(SITE, sizes),
      JSON.stringify(
        Object.fromEntries(used.map((f) => [f, draft.photos[f]])),
        null,
        2,
      ) + '\n',
    );
    await writeFile(join(SITE, route, 'page.tsx'), page(slug));
    await writeFile(
      WRITTEN,
      JSON.stringify([entry, ...list.filter((e) => e.slug !== slug)], null, 2) +
        '\n',
    );
    await build();
    await git(
      'add',
      '--',
      ...paths.filter((p) => used.length || p !== pictures),
    );
    await run(
      'git',
      [
        ...['-c', 'user.name=Gabrio Lina'],
        '-c',
        'user.email=20153552+gabriosilva@users.noreply.github.com',
        ...['commit', '-qm', `${before ? 'Revise' : 'Publish'} “${title}”`],
      ],
      { cwd: SITE },
    );
    try {
      await git('push', '-q', 'origin', 'HEAD:main');
    } catch (error) {
      await git('reset', '-q', '--soft', 'HEAD~1');
      console.error(error);
      throw new Error(
        'GitHub didn’t take it, so nothing was published. The reason is in the terminal.',
      );
    }
    done = true;
  } finally {
    // If anything went wrong, the site's folder goes back to how it was.
    if (!done) {
      await git('reset', '-q', '--', ...paths).catch(() => {});
      await git('checkout', '-q', '--', 'content/field-notes/written.json');
      for (const path of [words, sizes, pictures, route])
        await rm(join(SITE, path), { recursive: true, force: true });
      if (before) await git('checkout', '-q', '--', words, sizes, route);
      if (before) await git('checkout', '-q', '--', pictures).catch(() => {});
    }
  }
  await removeDraft(id);
  return { slug, title };
}

const altOf = (text: string, file: string) =>
  text.match(
    new RegExp(`!\\[([^\\]]*)\\]\\(${file.replace(/\./g, '\\.')}`),
  )?.[1];

/** The same build GitHub makes, so a note that would break it never leaves. */
async function build() {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([name]) => !/^(__NEXT|NEXT_|TURBOPACK|NODE_|PORT|HOSTNAME)/.test(name),
    ),
  );
  await run('npm', ['run', 'build'], {
    cwd: SITE,
    maxBuffer: 1 << 26,
    env: { ...env, NODE_ENV: 'production' },
  }).catch((error) => {
    console.error(error.stdout, error.stderr);
    throw new Error(
      'The site didn’t build with this note in it, so nothing was published. The reason is in the terminal.',
    );
  });
}

/** Whether the live site already shows the note exactly as it was built here. */
export async function isLive(slug: string) {
  const article = (html: string) =>
    html.match(/<article[\s\S]*?<\/article>/)?.[0];
  const [here, there] = await Promise.all([
    readFile(join(SITE, 'out/field-notes', safe(slug), 'index.html'), 'utf8'),
    fetch(`https://gabriolina.com/field-notes/${slug}/?${Date.now()}`, {
      cache: 'no-store',
    }).then((r) => (r.ok ? r.text() : '')),
  ]);
  return Boolean(article(here)) && article(here) === article(there);
}
