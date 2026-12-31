import { execFile } from 'node:child_process';
import {
  copyFile,
  mkdir,
  readFile,
  readdir,
  rename,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { promisify } from 'node:util';
import sharp from 'sharp';
import type { Entry } from '@/content/field-notes';
import type { Draft } from './types';

// Drafts live beside the site's folder, not in it: the site's repository is
// public. They have a history of their own, which never leaves this computer.

export const run = promisify(execFile);
export const SITE = process.cwd();
export const DRAFTS =
  process.env.DRAFTS ?? resolve(SITE, '../field-notes-drafts');
export const WRITTEN = join(SITE, 'content/field-notes/written.json');
const ME = [
  '-c',
  'user.name=Gabrio Lina',
  '-c',
  'user.email=20153552+gabriosilva@users.noreply.github.com',
];

const real = (path: string) =>
  stat(path).then(
    () => true,
    () => false,
  );
const today = () => new Date().toLocaleDateString('sv-SE');

/** Only names made by this desk ever reach the disk. */
export function safe(name: string) {
  if (!/^[a-z0-9][a-z0-9-]*(\.(jpg|webp))?$/.test(name))
    throw new Error('That name can’t be used.');
  return name;
}
export const folder = (id: string) => join(DRAFTS, safe(id));

/** Keeps a version of all drafts: now, or if the last one is getting old. */
export async function keep(words: string, minutes = 0) {
  const git = (...args: string[]) => run('git', ['-C', DRAFTS, ...ME, ...args]);
  if (!(await real(join(DRAFTS, '.git')))) {
    await mkdir(DRAFTS, { recursive: true });
    await git('init', '-q');
  }
  if (minutes) {
    const last = await git('log', '-1', '--format=%ct').then(
      (r) => Number(r.stdout) * 1000,
      () => 0,
    );
    if (Date.now() - last < minutes * 60_000) return;
  }
  await git('add', '-A');
  await git('commit', '-qm', words).catch(() => {});
}

export async function getDraft(id: string): Promise<Draft> {
  const at = folder(id);
  const [note, text] = await Promise.all([
    readFile(join(at, 'note.json'), 'utf8'),
    readFile(join(at, 'note.md'), 'utf8'),
  ]);
  return { ...JSON.parse(note), id, text };
}

/** Written next to the old file and then swapped, so a note is never cut short. */
async function put(path: string, data: string) {
  await writeFile(`${path}.new`, data);
  await rename(`${path}.new`, path);
}

const FIELDS = [
  'title',
  'summary',
  'description',
  'kind',
  'date',
  'slug',
  'cover',
] as const;

export async function saveDraft(id: string, changes: Partial<Draft>) {
  const { text, ...note } = await getDraft(id);
  for (const field of FIELDS)
    if (typeof changes[field] === 'string')
      Object.assign(note, { [field]: changes[field] });
  note.edited = new Date().toISOString();
  await put(join(folder(id), 'note.md'), changes.text ?? text);
  await put(join(folder(id), 'note.json'), JSON.stringify(note, null, 2));
  await keep('Writing', 10);
  return getDraft(id);
}

async function create(note: Omit<Draft, 'id' | 'edited'>) {
  const id = `${today()}-${Date.now().toString(36)}`;
  await mkdir(folder(id), { recursive: true });
  const { text, ...rest } = note;
  await writeFile(join(folder(id), 'note.md'), text);
  await writeFile(
    join(folder(id), 'note.json'),
    JSON.stringify({ ...rest, id, edited: new Date().toISOString() }, null, 2),
  );
  return id;
}

export const newDraft = () =>
  create({
    title: '',
    text: '',
    summary: '',
    kind: 'Note',
    date: today(),
    slug: '',
    photos: {},
    cover: '',
    live: false,
  });

export async function listDrafts() {
  await mkdir(DRAFTS, { recursive: true });
  const all = await readdir(DRAFTS, { withFileTypes: true });
  const drafts = await Promise.all(
    all
      .filter((d) => d.isDirectory() && !d.name.startsWith('.'))
      .map((d) => getDraft(d.name).catch(() => null)),
  );
  return drafts
    .filter((d) => d !== null)
    .sort((a, b) => (a.edited < b.edited ? 1 : -1));
}

export const published = async () =>
  JSON.parse(await readFile(WRITTEN, 'utf8')) as Entry[];

/** Opens a published note again, as a draft of its next version. */
export async function reopen(slug: string) {
  const open = (await listDrafts()).find((d) => d.live && d.slug === slug);
  if (open) return open.id;
  const entry = (await published()).find((e) => e.slug === safe(slug));
  if (!entry) throw new Error('That note isn’t on the site.');
  const at = join(SITE, 'content/field-notes/written', slug);
  const photos = JSON.parse(await readFile(`${at}.json`, 'utf8'));
  const id = await create({
    title: entry.marked ?? entry.title,
    text: await readFile(`${at}.md`, 'utf8'),
    summary: entry.summary,
    description: entry.description ?? '',
    kind: entry.kind,
    date: entry.date,
    slug,
    photos,
    cover: entry.image ? basename(entry.image.src).replace('-large.', '.') : '',
    live: true,
  });
  for (const file of Object.keys(photos))
    for (const name of [file, largeOf(file)])
      await copyFile(
        join(SITE, 'public/field-notes', slug, name),
        join(folder(id), name),
      );
  return id;
}

/** The last version stays in the drafts' history. */
export async function removeDraft(id: string) {
  const { title } = await getDraft(id);
  await keep('Writing');
  await rm(folder(id), { recursive: true });
  await keep(`Put away: ${title || 'untitled'}`);
}

export const largeOf = (file: string) => file.replace(/(\.\w+)$/, '-large$1');

/**
 * A photograph in the two sizes the site uses. Drawing it again also leaves
 * behind what a phone writes into it, such as where it was taken.
 */
export async function addPhoto(id: string, name: string, data: Buffer) {
  const draft = await getDraft(id);
  let source = data;
  if (/\.(heic|heif)$/i.test(name)) {
    const file = join(tmpdir(), `desk-${Date.now()}`);
    await writeFile(`${file}.heic`, data);
    await run('sips', [
      ...['-s', 'format', 'jpeg', '-s', 'formatOptions', '95'],
      `${file}.heic`,
      '--out',
      `${file}.jpg`,
    ]);
    source = await readFile(`${file}.jpg`);
    await rm(`${file}.heic`);
    await rm(`${file}.jpg`);
  }
  const { hasAlpha } = await sharp(source).metadata();
  const base =
    name
      .replace(/\.\w+$/, '')
      .normalize('NFD')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$|-large$/g, '')
      .slice(0, 40)
      .replace(/-$/, '') || 'photo';
  const end = hasAlpha ? 'webp' : 'jpg';
  let file = `${base}.${end}`;
  for (let n = 2; draft.photos[file]; n++) file = `${base}-${n}.${end}`;
  const size = async (side: number, to: string) => {
    const picture = sharp(source)
      .rotate()
      .resize(side, side, { fit: 'inside', withoutEnlargement: true });
    return (
      hasAlpha
        ? picture.webp({ quality: 84 })
        : picture.jpeg({ quality: 82, mozjpeg: true })
    ).toFile(join(folder(id), safe(to)));
  };
  await size(1000, file);
  const { width, height } = await size(2000, largeOf(file));
  // Read again: something may have been written while the photograph was drawn.
  const { text: _, ...note } = await getDraft(id);
  note.photos[file] = [width, height];
  note.cover ||= file;
  await put(join(folder(id), 'note.json'), JSON.stringify(note, null, 2));
  return { file, draft: await getDraft(id) };
}

/** Only this computer, and only the desk itself, may ask for anything. */
export function allowed(request: Request) {
  const host = request.headers.get('host') ?? '';
  const origin = request.headers.get('origin');
  return (
    /^(localhost|127\.0\.0\.1):\d+$/.test(host) &&
    (request.method === 'GET' || origin === `http://${host}`)
  );
}
