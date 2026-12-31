import { VISIBLE } from '@/content/field-notes';
import { isLive, publish } from '@/desk/publish';
import {
  addPhoto,
  allowed,
  getDraft,
  listDrafts,
  newDraft,
  published,
  removeDraft,
  reopen,
  saveDraft,
} from '@/desk/store';

const say = (error: unknown) =>
  Response.json(
    { error: error instanceof Error ? error.message : String(error) },
    { status: 400 },
  );

export async function GET(request: Request) {
  if (!allowed(request)) return new Response(null, { status: 403 });
  const written = await published();
  return Response.json({
    drafts: (await listDrafts()).map(({ text: _, ...note }) => note),
    published: [
      ...written.map(({ slug, title, date }) => ({
        slug,
        title,
        date,
        written: true,
      })),
      ...VISIBLE.filter((e) => !e.written).map(({ slug, title, date }) => ({
        slug,
        title,
        date,
        written: false,
      })),
    ].sort((a, b) => (a.date < b.date ? 1 : -1)),
  });
}

export async function POST(request: Request) {
  if (!allowed(request)) return new Response(null, { status: 403 });
  try {
    if (request.headers.get('content-type')?.startsWith('multipart/')) {
      const form = await request.formData();
      const photo = form.get('photo') as File;
      return Response.json(
        await addPhoto(
          String(form.get('id')),
          photo.name,
          Buffer.from(await photo.arrayBuffer()),
        ),
      );
    }
    const { act, id, slug, draft } = await request.json();
    switch (act) {
      case 'new':
        return Response.json({ id: await newDraft() });
      case 'open':
        return Response.json(await getDraft(id));
      case 'reopen':
        return Response.json({ id: await reopen(slug) });
      case 'save':
        return Response.json(await saveDraft(id, draft));
      case 'remove':
        await removeDraft(id);
        return Response.json({});
      case 'publish':
        return Response.json(await publish(id));
      case 'live':
        return Response.json({ live: await isLive(slug) });
    }
    throw new Error('Unknown request.');
  } catch (error) {
    return say(error);
  }
}
